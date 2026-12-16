const test=require("node:test"),assert=require("node:assert/strict");
global.window={};
require("./policy");
const weights=window.edenModel.weights;
const Society=require("./society");
const {fit,validate,progress,study}=require("./research");
const create=()=>new Society(1,weights);
test("v0.5 reliable contacts outrank unfamiliar ones until memory is disabled",()=>{
  const w=create(),[a,b,c]=w.agents;
  w.remember(a,b,false,"miss");w.remember(a,c,true,"hit");
  assert.equal(w.partner(a,[b,c]),c);
  w.rules.memory=false;
  assert.equal(w.partner(a,[b,c]),b);
  assert.equal(a.notes[0][1],c.uid);
});
test("v0.6 initially blank signaling tables learn a useful code",()=>{
  const w=create();
  assert.deepEqual(w.speaker,[[0,0],[0,0]]);
  progress(w,180);
  assert.ok(w.metrics.calls>100&&w.metrics.wins/w.metrics.calls>.75);
  const b=w.fork("signals");
  progress(b,60);
  assert.equal(b.metrics.calls,w.metrics.calls);
});
test("v0.7 swaps conserve inventory and crafting consumes both products",()=>{
  const w=create(),[a,b]=w.agents;
  assert.equal(w.barter(a,b),true);
  assert.deepEqual(a.stock,[1,1]);assert.deepEqual(b.stock,[1,1]);
  assert.equal(w.barter(a,b),false);
  const energy=a.energy;w.craft(a);
  assert.equal(a.energy,energy+6);assert.deepEqual(a.stock,[0,0]);
});
test("v0.8 each fork owns its memory, agents and RNG and retains internal links",()=>{
  const w=progress(create(),60),b=w.fork(),c=w.fork("trade");
  assert.notEqual(b.archive[0],w.archive[0]);
  assert.equal(b.archive[b.agents[0].uid],b.agents[0]);
  const n=w.metrics.trades;
  progress(w,120);progress(b,120);progress(c,120);
  assert.deepEqual(b,w);
  assert.equal(c.metrics.trades,n);assert.ok(w.metrics.trades>n);
  const dry=w.fork("drought");
  dry.food.clear();progress(dry,60);
  assert.equal(dry.food.size,0);
});
test("v0.9 forecast uses disjoint validation seeds and paired trials reproduce",()=>{
  const rows=fit(weights,501,24),holdout=fit(weights,801,6);
  assert.ok(holdout.every(r=>r.seed>=801));
  const v=validate(rows,holdout);
  assert.equal(v.n,60);assert.ok(v.error<v.baseline);
  assert.deepEqual(study(weights,"trade"),study(weights,"trade"));
  assert.ok(study(weights,"same").every(t=>t.difference===0));
});
test("v1.0 long run retains inventory, energy and population invariants",()=>{
  const w=create();
  for(let t=0;t<1600&&w.agents.length;t++){
    w.step();
    assert.ok(w.agents.every(a=>a.energy>0&&a.energy<=100&&a.stock.every(n=>n>=0)));
    assert.equal(w.agents.length,w.archive.length-w.deaths);
    assert.equal(w.history.at(-1)[0],w.tick);
  }
});
