"""Windows CUDA trainer. Run from the EDEN directory."""
import argparse
import ctypes as c
import json
import os
from pathlib import Path
import time

import numpy as np

Ptr = c.c_void_p


def check(code):
    if code:
        raise RuntimeError(f"CUDA call failed with status {code}")


def compile_source():
    from importlib.metadata import distribution
    package = distribution("nvidia-cuda-nvrtc-cu12")
    dll = next(package.locate_file(f) for f in package.files
               if f.name.startswith("nvrtc64_") and f.name.endswith(".dll") and ".alt." not in f.name)
    with os.add_dll_directory(str(dll.parent.resolve())):
        builtins = c.WinDLL(str(next(dll.parent.glob("nvrtc-builtins*.dll")).resolve()))
        rtc = c.WinDLL(str(dll.resolve()))
        program = Ptr()
        check(rtc.nvrtcCreateProgram(c.byref(program), Path("evolve.cu").read_bytes(),
                                     b"evolve.cu", 0, None, None))
        options = (c.c_char_p * 1)(b"--gpu-architecture=compute_75")
        status = rtc.nvrtcCompileProgram(program, 1, options)
        size = c.c_size_t()
        if status:
            rtc.nvrtcGetProgramLogSize(program, c.byref(size))
            log = c.create_string_buffer(size.value)
            rtc.nvrtcGetProgramLog(program, log)
            raise RuntimeError(log.value.decode())
        check(rtc.nvrtcGetPTXSize(program, c.byref(size)))
        code = c.create_string_buffer(size.value)
        check(rtc.nvrtcGetPTX(program, code))
        rtc.nvrtcDestroyProgram(c.byref(program))
        return code


class GPU:
    def __init__(self, worlds):
        self.worlds = worlds
        self.driver = d = c.WinDLL("nvcuda.dll")
        check(d.cuInit(0))
        ctx, module = Ptr(), Ptr()
        check(d.cuCtxCreate_v2(c.byref(ctx), 0, 0))
        name = c.create_string_buffer(128)
        check(d.cuDeviceGetName(name, 128, 0))
        self.name = name.value.decode()
        print(self.name, flush=True)
        check(d.cuModuleLoadData(c.byref(module), compile_source()))
        self.roll, self.grad = Ptr(), Ptr()
        check(d.cuModuleGetFunction(c.byref(self.roll), module, b"rollout"))
        check(d.cuModuleGetFunction(c.byref(self.grad), module, b"gradient"))
        self.w, self.noise, self.out, self.g = Ptr(), Ptr(), Ptr(), Ptr()
        for ptr, count in [(self.w,40),(self.noise,worlds*4*40),
                           (self.out,worlds*8*3),(self.g,40)]:
            check(d.cuMemAlloc_v2(c.byref(ptr), c.c_size_t(count*4)))

    def launch(self, kernel, blocks, threads, *args):
        params = (Ptr * len(args))(*(c.addressof(x) for x in args))
        check(self.driver.cuLaunchKernel(kernel, blocks,1,1, threads,1,1, 0,None,params,None))

    def read(self, ptr, shape):
        a = np.empty(shape, np.float32)
        check(self.driver.cuMemcpyDtoH_v2(Ptr(a.ctypes.data), ptr, c.c_size_t(a.nbytes)))
        return a

    def batch(self, weights, seed, noise=None):
        train = noise is not None
        for ptr, a in [(self.w,weights),(self.noise,noise)]:
            if a is not None:
                check(self.driver.cuMemcpyHtoD_v2(ptr, Ptr(a.ctypes.data), c.c_size_t(a.nbytes)))
        self.launch(self.roll, self.worlds//64,64,self.w,self.noise,self.out,
                    c.c_uint(seed),c.c_float(.18 if train else 0))
        if train:
            self.launch(self.grad,40,256,self.out,self.noise,self.g,c.c_int(self.worlds*4))
            return self.read(self.g,40)
        return self.read(self.out,(self.worlds*8,3)).mean(0)


def run(args):
    if args.worlds < 64 or args.worlds % 64 or args.worlds > 16384:
        raise ValueError("worlds must be a multiple of 64 up to 16384")
    gpu = GPU(args.worlds)
    rng = np.random.default_rng(args.seed)
    w = rng.normal(0,.25,40).astype(np.float32)
    m, v = np.zeros_like(w), np.zeros_like(w)
    history, snapshots = [], []
    start = time.monotonic()
    for generation in range(args.generations+1):
        if generation:
            noise = rng.standard_normal((args.worlds*4,40),dtype=np.float32)
            grad = gpu.batch(w,int(rng.integers(1,2**32)),noise)
            m = .9*m + .1*grad
            v = .999*v + .001*grad**2
            w += .035*(m/(1-.9**generation))/(np.sqrt(v/(1-.999**generation))+1e-7)
            np.clip(w,-2,2,out=w)
        if generation%5==0 or generation==args.generations:
            score,food,gifts = gpu.batch(w,12345678)
            row = [generation,*[round(float(x),4) for x in (score,food,gifts)]]
            history.append(row)
            snapshots.append(w.tolist())
            print(row, round(time.monotonic()-start,2), flush=True)
            payload = dict(device=gpu.name,worlds=args.worlds,seed=args.seed,
                           history=history,snapshots=snapshots,weights=w.tolist(),done=generation==args.generations)
            tmp = Path("policy.tmp")
            tmp.write_text("window.edenModel="+json.dumps(payload,allow_nan=False)+";")
            for attempt in range(10):
                try:
                    tmp.replace("policy.js")
                    break
                except PermissionError:
                    if attempt==9:
                        raise
                    time.sleep(.05)
        if generation<args.generations:
            time.sleep(args.delay)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--seed",type=int,default=7)
    parser.add_argument("--worlds",type=int,default=2048)
    parser.add_argument("--generations",type=int,default=300)
    parser.add_argument("--delay",type=float,default=.25)
    run(parser.parse_args())

