const {test}=require("node:test"),assert=require("node:assert/strict");
const {Orchard,dist}=require("./orchard");
test("replay, occupancy, movement and long-run harvest",()=>{
  for(let seed=1;seed<=12;seed++){
    const a=new Orchard(seed), b=new Orchard(seed);
    for(let i=0;i<1000;i++){
      a.step();b.step();
      assert.equal(new Set(a.agents.map(x=>x.p)).size,8);
      for(const x of a.agents){
        assert.ok(x.p>=0&&x.p<256&&dist(x.p,x.prev)<=1);
        assert.ok(x.energy>=0&&x.energy<=100&&!a.food.has(x.p));
      }
    }
    assert.deepEqual(a,b);
    assert.ok(a.meals>500&&a.yields>0&&a.gifts>0);
    assert.equal(a.meals,a.agents.reduce((n,x)=>n+x.eaten,0));
  }
});
test("two contestants stay put and detour",()=>{
  const w=new Orchard(1);
  w.food=new Set([35]);w.agents[1].p=36;
  w.step();assert.equal(w.yields,2);assert.ok(w.food.has(35));
  assert.equal(w.agents[0].p,34);assert.equal(w.agents[1].p,36);
  w.step();assert.ok(w.agents.slice(0,2).some(a=>a.p!==a.prev));
});
test("one nearby gift conserves energy after movement costs",()=>{
  const w=new Orchard(1);
  w.agents=w.agents.slice(0,2);
  w.agents[1].p=37;w.food.clear();
  w.agents[0].energy=80;w.agents[1].energy=20;
  w.plan=a=>a.id?36:35;w.step();
  assert.equal(w.gifts,1);
  assert.equal(w.agents[0].energy,73.6);
  assert.equal(w.agents[1].energy,23.6);
});
test("a fruit outside local vision cannot change the decision",()=>{
  const w=new Orchard(1),other=new Orchard(1);
  w.food=new Set([37]);other.food.clear();
  assert.equal(w.plan(w.agents[0]),other.plan(other.agents[0]));
});
