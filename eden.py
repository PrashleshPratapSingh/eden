"""EDEN 01: independent tabular learners in a four-grove world."""
import json
from pathlib import Path
import numpy as np

N = 4

def train(seed, rounds=8000):
    rng = np.random.default_rng(seed)
    scout = np.zeros((N, N))
    seeker = np.zeros_like(scout)
    for t in range(rounds):
        food = rng.integers(N)
        epsilon = max(.04, 1 - t / (rounds * .65))

        def choose(row):
            if rng.random() < epsilon:
                return rng.integers(N)
            return (row + rng.random(N)*1e-10).argmax()

        signal = choose(scout[food])
        visit = choose(seeker[signal])
        # Each gets one portion of the two-portion harvest on success.
        reward = float(food == visit)
        for table, state, action in [(scout, food, signal), (seeker, signal, visit)]:
            table[state, action] += .08 * (reward - table[state, action])
    return scout.argmax(1), seeker.argmax(1)


def score(sender, receiver):
    return float(np.mean(receiver[sender] == np.arange(N)))


def experiment(count=32):
    pairs = [train(i) for i in range(count)]
    return [dict(seed=i, scout=s.tolist(), seeker=r.tolist(),
                 paired=score(s, r),
                 scrambled=float(np.mean([score((s+k)%N,r) for k in range(N)])),
                 stranger=float(np.mean([score(s,other) for j,(_,other) in enumerate(pairs) if j!=i])))
            for i,(s,r) in enumerate(pairs)]


if __name__ == '__main__':
    data = experiment()
    for key in ('paired','scrambled','stranger'):
        print(key, np.mean([x[key] for x in data]))
    print('perfect',sum(x['paired']==1 for x in data))
    Path('results.json').write_text(json.dumps(data,indent=2))
    Path('lab.html').write_text(Path('template.html').read_text(encoding='utf8').replace('/*DATA*/',json.dumps(data)),encoding='utf8')
