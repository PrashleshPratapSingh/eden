const test=require("node:test"),assert=require("node:assert/strict");
global.window={};require("./policy");
const Habitat=require("./survival");
const create=()=>new Habitat(1,window.edenModel.weights);
test("founders differ, offspring inherit bounded mutations and cost energy",()=>{
  const w=create(),p=w.agents[0];
  assert.notDeepEqual(p.weights,w.agents[1].weights);
  w.tick=32;p.energy=90;w.food.clear();w.reproduce(p);
  const child=w.archive[8];
  assert.equal(child.parent,0);assert.equal(child.generation,1);
  assert.equal(p.energy,46);assert.equal(child.energy,38);
  assert.notDeepEqual(p.weights,child.weights);
  assert.ok(p.weights.every((x,i)=>Math.abs(x-child.weights[i])<=.120001));
  assert.ok(Math.abs(child.size-p.size)<=.080001);
  assert.ok(Math.abs(child.lifespan-p.lifespan)<=12);
});
test("starvation and aging remove agents, never erase their identities",()=>{
  const w=create();w.plan=()=>8;w.agents[0].energy=.01;w.agents[1].lifespan=1;
  w.step();assert.equal(w.archive[0].action,"Starvation");
  assert.equal(w.archive[1].action,"Old age");
  assert.equal(w.agents[0].uid,2);assert.equal(w.deaths,2);
});
test("drought prevents all growth for 60 turns, soil rule controls exhaustion",()=>{
  const w=create();w.food.clear();w.dryUntil=60;
  for(let i=1;i<=60;i++){w.tick=i;w.grow()}
  assert.equal(w.food.size,0);
  w.tick=61;w.grow();assert.ok(w.food.size>0);
  for(const renewable of [false,true]){
    w.renewable=renewable;
    for(let i=0;i<4;i++)w.record(w.agents[0],"found fruit");
    assert.equal(w.barren.get(34),renewable?91:Infinity);
  }
});
test("seeded seasons, genealogy and terminal replay",()=>{
  for(const renewable of [false,true]){
    const w=create(),other=create();w.renewable=other.renewable=renewable;
    for(let t=0;t<1500;t++){
      w.step();other.step();
      assert.equal(w.agents.length,8+w.births-w.deaths);
      assert.equal(w.archive.length,8+w.births);
      assert.equal(new Set(w.agents.map(a=>a.p)).size,w.agents.length);
      assert.ok(w.agents.every(a=>!w.food.has(a.p)&&a.energy>0&&a.energy<=100));
    }
    assert.deepEqual(w.history,other.history);assert.deepEqual(w.archive,other.archive);
    for(const a of w.archive.slice(8)){
      const parent=w.archive[a.parent];
      assert.ok(parent.children.includes(a.uid));assert.equal(parent.root,a.root);
      assert.equal(parent.generation+1,a.generation);
    }
    assert.ok(w.births>0&&w.deaths>0);
    if(!renewable)assert.equal(w.agents.length,0);
    console.log({renewable,turn:w.tick,births:w.births,deaths:w.deaths,turn800:w.history[800]});
  }
});
