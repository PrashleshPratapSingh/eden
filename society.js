"use strict";
const Life = typeof module==="undefined" ? Habitat : require("./survival");
const distance = typeof module==="undefined" ? dist : require("./orchard").dist;
const blank = ()=>[[0,0],[0,0]];

class Society extends Life {
  constructor(seed,weights){
    super(seed,weights);
    this.startSeed=seed;
    this.renewable=true;
    this.rules={memory:true,signals:true,trade:true};
    this.speaker=blank();
    this.listener=blank();
    this.metrics={meetings:0,calls:0,wins:0,trades:0,crafts:0};
    this.ledger=[];
    this.contacts=[];
    this.pulse=[];
    this.climate=seed;
  }
  create(p,parent,energy){
    const a=super.create(p,parent,energy);
    a.relations={};
    a.notes=[];
    a.skill=parent ? parent.skill : a.uid%2;
    a.stock=[0,0];
    if(!parent)a.stock[a.skill]=2;
    a.trades=0;
    return a;
  }
  remember(a,b,success,what){
    if(!this.rules.memory)return;
    const r=a.relations[b.uid]??={visits:0,trust:.5,good:0};
    r.visits++;
    r.trust=.75*r.trust+.25*Number(success);
    r.good+=Number(success);
    a.notes.unshift([this.tick,b.uid,what]);
    if(a.notes.length>6)a.notes.pop();
  }
  record(a,verb,b){
    super.record(a,verb,b);
    if(verb==="found fruit"){
      a.stock[a.skill]++;
    }else if(verb.includes("shared")){
      this.remember(b,a,true,"Received energy");
    }
  }
  partner(a,candidates){
    const trust=b=>this.rules.memory?(a.relations[b.uid]?.trust??.5):.5;
    return candidates.sort((x,y)=>trust(y)-trust(x)||x.uid-y.uid)[0];
  }
  choose(row){
    if(row[0]===row[1]||this.random()%10===0)return this.random()%2;
    return Number(row[1]>row[0]);
  }
  collaborate(a,b){
    // One scout sees which of two caches is ripe. Only the symbol reaches the other.
    const ripe=this.random()%2;
    const call=this.choose(this.speaker[ripe]);
    const answer=this.choose(this.listener[call]);
    const win=ripe===answer;
    for(const [row,k] of [[this.speaker[ripe],call],[this.listener[call],answer]])
      row[k]+=.22*(Number(win)-row[k]);
    this.metrics.calls++;
    this.metrics.wins+=Number(win);
    for(const actor of [a,b])actor.energy=clampEnergy(actor.energy+(win?2:-.5));
    this.ledger.unshift([this.tick,a.uid,b.uid,"Call "+(call?"△":"○")+(win?" · found food":" · missed")]);
    return win;
  }
  barter(a,b){
    if(a.skill===b.skill)return false;
    const x=a.skill,y=b.skill;
    // Both partners retain a matching unit so they can craft after exchanging.
    if(a.stock[x]<2||b.stock[y]<2)return false;
    a.stock[x]--;b.stock[y]--;a.stock[y]++;b.stock[x]++;
    a.trades++;b.trades++;this.metrics.trades++;
    this.ledger.unshift([this.tick,a.uid,b.uid,"Swapped grain and herbs"]);
    return true;
  }
  craft(a){
    if(a.stock[0]&&a.stock[1]&&a.energy<=94){
      a.stock[0]--;a.stock[1]--;a.energy+=6;this.metrics.crafts++;
    }
  }
  meet(){
    this.contacts=[];
    const used=new Set();
    for(const a of this.agents){
      if(used.has(a))continue;
      const b=this.partner(a,this.agents.filter(b=>b!==a&&!used.has(b)&&distance(a.p,b.p)<=2));
      if(!b)continue;
      used.add(a);used.add(b);
      this.metrics.meetings++;
      const traded=this.rules.trade&&this.barter(a,b);
      const win=this.rules.signals&&this.collaborate(a,b);
      const event=traded?"Barter":win?"Shared cache":this.rules.signals?"Missed cache":"Encounter";
      this.contacts.push([a.uid,b.uid,event]);
      this.remember(a,b,traded||win,event);
      this.remember(b,a,traded||win,event);
    }
    this.ledger.length=Math.min(12,this.ledger.length);
  }
  grow(){
    if(!this.barren)return super.grow();
    // Calendar-indexed weather is shared across divergent universes.
    let r=(Math.imul(this.tick,747796405)+Math.imul(this.climate,2891336453))>>>0;
    function draw(){r=(Math.imul(1664525,r)+1013904223)>>>0;return r/4294967296}
    if(this.tick<=this.dryUntil)return;
    const attempts=[2.1,1.3,.95,.4][this.season];
    const count=Math.floor(attempts)+Number(draw()<attempts%1);
    for(let i=0;i<count&&this.food.size<38;i++){
      const p=Math.floor(draw()*256);
      if((this.barren.get(p)||0)<=this.tick&&!this.agents.some(a=>a.p===p))this.food.add(p);
    }
  }
  step(){
    if(!this.agents.length)return;
    // Contact before movement. No agent can spend energy already lost to starvation.
    if(this.tick%3===0)this.meet();
    else this.contacts=[];
    for(const a of this.agents)this.craft(a);
    super.step();
    this.pulse.push([this.tick,this.agents.length,this.food.size,this.metrics.trades,this.metrics.wins]);
  }
  fork(change="same"){
    const copy=Object.assign(Object.create(Society.prototype),structuredClone(this));
    if(change==="drought")copy.dryUntil=copy.tick+60;
    else if(change==="soil")copy.renewable=false;
    else if(Object.hasOwn(copy.rules,change))copy.rules[change]=false;
    else if(change!=="same")throw Error("Unknown intervention");
    return copy;
  }
}
function clampEnergy(x){return Math.max(.01,Math.min(100,x))}
if(typeof module!=="undefined")module.exports=Society;
