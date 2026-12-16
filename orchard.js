"use strict";
const names=["Pip","Moss","Luna","Kite","Sol","Clover","Fig","Nova"];
const colors=["#ffad78","#a3ed81","#bbadff","#72dcef","#ffdb67","#65e6b3","#fc93ac","#94baff"];
const dist=(p,q)=>Math.abs(p%16-q%16)+Math.abs((p>>4)-(q>>4));
function next(p,d){
  const q=p+[-16,-1,1,16][d];
  return p>=0&&q>=0&&q<256&&dist(p,q)===1?q:-1;
}
class Orchard {
  constructor(seed=1,weights=globalThis.edenModel.weights){
    this.seed=(seed*2654435761+12345678)|1;
    this.weights=weights;
    this.tick=this.meals=this.gifts=this.yields=0;
    this.food=new Set();
    this.log=[]; this.events=[];
    this.agents=[34,45,84,91,163,172,211,220].map((p,i)=>({
      p,prev:p,id:i,energy:40+this.random()%50,eaten:0,action:"Ready",trail:[p]
    }));
    while(this.food.size<21)this.grow();
  }
  random(){
    let x=this.seed;
    x^=x<<13;x^=x>>>17;x^=x<<5;
    this.seed=x;return x>>>0;
  }
  grow(){
    const p=this.random()%256;
    if(this.food.size<26&&!this.agents.some(a=>a.p===p))this.food.add(p);
  }
  record(a,verb,b){
    this.events.push({a,b,verb});
    this.log.unshift([this.tick,a.id,verb+(b?" "+names[b.id]:"")]);
    this.log.length=Math.min(6,this.log.length);
  }
  probabilities(a){
    const w=a.weights??this.weights, probs=Array(9).fill(0);
    probs[8]=1;
    for(let d=0;d<4;d++){
      const q=next(a.p,d),b=this.agents.find(b=>b.p===q);
      const x=[1,a.energy/100,this.food.has(q),this.food.has(next(q,d)),
        q===a.prev,!!b,b?b.energy/100:0,q<0];
      let move=0,give=0;
      for(let h=0;h<4;h++){
        const v=Math.tanh(x.reduce((sum,f,k)=>sum+f*w[h*8+k],0));
        move+=v*w[32+h];give+=v*w[36+h];
      }
      if(q>=0&&!b)probs[d]=Math.exp(move);
      if(b&&a.energy>=5&&b.energy<=95)probs[d+4]=Math.exp(give);
    }
    const total=probs.reduce((a,b)=>a+b);
    return probs.map(x=>x/total);
  }
  plan(a){
    const probs=this.probabilities(a);
    let u=(this.random()>>>8)/16777216;
    for(let i=0;i<8;i++){
      if(u<probs[i])return i;
      u-=probs[i];
    }
    return 8;
  }
  step(){
    this.tick++;this.events=[];
    const agents=this.agents,actions=agents.map(a=>this.plan(a));
    const moves=agents.map((a,i)=>actions[i]<4?next(a.p,actions[i]):a.p);
    const busy=new Set();
    for(const a of agents)a.action="Waiting";
    for(const a of agents){
      const k=actions[a.id];
      if(k<4||k>=8)continue;
      const b=agents.find(b=>b.p===next(a.p,k-4));
      if(!b||busy.has(a)||busy.has(b))continue;
      busy.add(a);busy.add(b);a.energy-=5;b.energy+=5;
      this.gifts++;a.action="Sharing";b.action="Receiving";this.record(a,"shared 5 with",b);
    }
    agents.forEach((a,i)=>{
      a.prev=a.p;
      if(moves.indexOf(moves[i])!==moves.lastIndexOf(moves[i])){
        this.yields++;a.action="Yielding";
        if(moves.indexOf(moves[i])===i)this.record(a,"yielded to",agents[moves.lastIndexOf(moves[i])]);
      }else{
        a.p=moves[i];
        if(a.p!==a.prev&&!busy.has(a))a.action="Moving";
      }
      a.trail=[a.p,...a.trail.slice(0,6)];
      a.energy=Math.max(0,a.energy-(a.cost??1));
      if(this.food.delete(a.p)){
        a.energy=Math.min(100,a.energy+(a.nutrition??12));a.eaten++;this.meals++;
        a.action="Eating";this.record(a,"found fruit");
      }
    });
    this.grow();
  }
}
if(typeof module!=="undefined")module.exports={Orchard,dist};
