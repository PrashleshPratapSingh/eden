const {test}=require("node:test"),assert=require("node:assert/strict");
const {Orchard,dist}=require("./orchard");
global.window={};
require("./policy");
const model=window.edenModel;
const create=(seed=1,w=model.weights)=>new Orchard(seed,w);
test("seeded playback, bounded movement and occupancy",()=>{
  for(let seed=1;seed<=12;seed++){
    const a=create(seed), b=create(seed);
    for(let i=0;i<300;i++){
      a.step();b.step();
      assert.equal(new Set(a.agents.map(x=>x.p)).size,8);
      for(const x of a.agents){
        assert.ok(x.p>=0&&x.p<256&&dist(x.p,x.prev)<=1);
        assert.ok(x.energy>=0&&x.energy<=100&&!a.food.has(x.p));
      }
    }
    assert.deepEqual(a,b);
    assert.equal(a.meals,a.agents.reduce((n,x)=>n+x.eaten,0));
  }
});
test("collision rejects both agents",()=>{
  const w=create();
  w.food=new Set([35]);w.agents[1].p=36;
  w.plan=a=>[2,1][a.id]??8;
  w.step();assert.equal(w.yields,2);assert.ok(w.food.has(35));
  assert.equal(w.agents[0].p,34);assert.equal(w.agents[1].p,36);
});
test("even a large energy difference cannot trigger an unchosen gift",()=>{
  const w=create();
  w.agents=w.agents.slice(0,2);
  w.agents[1].p=35;w.food.clear();
  w.agents[0].energy=80;w.agents[1].energy=20;
  w.plan=()=>8;w.step();
  assert.equal(w.gifts,0);
  assert.ok(w.probabilities(w.agents[0])[6]>0);
  w.plan=a=>a.id?8:6;w.step();
  assert.equal(w.gifts,1);
  assert.deepEqual(w.agents.map(a=>a.energy),[73,23]);
});
test("food beyond two cells is hidden",()=>{
  const w=create(),other=create();
  w.food=new Set([37]);other.food.clear();
  assert.deepEqual(w.probabilities(w.agents[0]),other.probabilities(other.agents[0]));
});
test("browser policies reproduce GPU evaluation within sampling tolerance",()=>{
  for(const i of [0,Math.floor(model.history.length/2),model.history.length-1]){
    const n=Math.min(128,model.worlds/2);
    let meals=0,gifts=0;
    for(let j=0;j<n;j++){
      const w=create(j,model.snapshots[i]);
      for(let k=0;k<96;k++)w.step();
      meals+=w.meals;gifts+=w.gifts;
    }
    const row=model.history[i];
    console.log(row,meals/n/8,gifts/n/8);
    assert.ok(Math.abs(row[2]-meals/n/8)<.55);
    assert.ok(Math.abs(row[3]-gifts/n/8)<.2);
  }
});
