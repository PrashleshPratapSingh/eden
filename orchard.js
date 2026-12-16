"use strict";
const N=16, names=["Pip","Moss","Luna","Kite","Sol","Clover","Fig","Nova"];
const colors=["#ffad78","#a3ed81","#bbadff","#72dcef","#ffdb67","#65e6b3","#fc93ac","#94baff"];
const dist=(p,q)=>Math.abs(p%N-q%N)+Math.abs((p>>4)-(q>>4));
function neighbors(p){
  return [p-N,p-1,p+1,p+N].filter(q=>q>=0&&q<256&&dist(p,q)===1);
}
class Orchard {
  constructor(seed=42){
    this.seed=seed;
    this.tick=this.meals=this.gifts=this.yields=0;
    this.food=new Set();
    this.log=[]; this.events=[];
    this.agents=[34,45,84,91,163,172,211,220].map((p,i)=>({
      p,prev:p,id:i,energy:50+this.rand()*40,eaten:0,action:"Exploring",trail:[p]
    }));
    while(this.food.size<21)this.grow();
  }
  rand(){
    this.seed=(Math.imul(1664525,this.seed)+1013904223)>>>0;
    return this.seed/4294967296;
  }
  grow(){
    const p=Math.floor(this.rand()*256);
    if(!this.agents.some(a=>a.p===p))this.food.add(p);
  }
  record(a,verb,b){
    this.events.push({a,b,verb});
    this.log.unshift([this.tick,a.id,verb+(b?" "+names[b.id]:"")]);
    this.log.length=Math.min(6,this.log.length);
  }
  plan(a){
    const options=neighbors(a.p).filter(q=>!this.agents.some(b=>b.p===q));
    if(!options.length)return a.p;
    if(a.action==="Yielding"){a.action="Detour";return options[Math.floor(this.rand()*options.length)];}
    const seen=[...this.food].filter(p=>Math.abs(p%16-a.p%16)<=2&&Math.abs((p>>4)-(a.p>>4))<=2);
    const target=seen.sort((p,q)=>dist(a.p,p)-dist(a.p,q))[0];
    a.action=seen.length?"Tracking fruit":"Exploring";
    const score=q=>this.rand()-(seen.length?dist(q,target)*3:a.trail.includes(q)?2:0);
    return options.map(q=>[q,score(q)]).sort((x,y)=>y[1]-x[1])[0][0];
  }
  step(){
    this.tick++; this.events=[];
    const agents=this.agents, moves=agents.map(a=>this.plan(a));
    agents.forEach((a,i)=>{
      a.prev=a.p;
      if(moves.indexOf(moves[i])!==moves.lastIndexOf(moves[i])){
        this.yields++; a.action="Yielding";
        if(moves.indexOf(moves[i])===i)this.record(a,"yielded to",agents[moves.lastIndexOf(moves[i])]);
      }else a.p=moves[i];
      a.trail=[a.p,...a.trail.slice(0,6)];
      a.energy=Math.max(0,a.energy-(a.prev===a.p?0.4:1.4));
      if(this.food.delete(a.p)){
        a.energy=Math.min(100,a.energy+19); a.eaten++; this.meals++;
        a.action="Eating"; this.record(a,"found fruit");
      }
    });
    // Disjoint pairs prevent a single donor giving twice in one tick.
    const busy=new Set();
    for(const a of agents){
      if(busy.has(a))continue;
      const b=agents.find(b=>!busy.has(b)&&dist(a.p,b.p)===1&&a.energy-b.energy>=10);
      if(!b)continue;
      busy.add(a); busy.add(b); a.energy-=5; b.energy+=5;
      this.gifts++; a.action="Sharing"; b.action="Receiving"; this.record(a,"shared 5 with",b);
    }
    if(this.food.size<26)this.grow();
  }
}
if(typeof module!=="undefined")module.exports={Orchard,dist};

