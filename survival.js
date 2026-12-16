"use strict";
const Base=typeof module==="undefined"?Orchard:require("./orchard").Orchard;
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
class Habitat extends Base {
  constructor(seed,policy){
    super(seed,policy);
    this.archive=[];this.deaths=0;this.births=0;this.history=[];
    this.dryUntil=0;this.barren=new Map();this.harvests=new Map();
    this.agents=this.agents.map(a=>this.create(a.p,null,60+this.random()%25));
    this.log=[];this.sample();
  }
  get season(){return Math.floor(this.tick/80)%4}
  get drought(){return this.tick<this.dryUntil}
  mutate(x,scale){return x+(this.random()/2147483648-1)*scale}
  create(p,parent,energy){
    const uid=this.archive.length, root=parent?.root??uid;
    const size=clamp(this.mutate(parent?.size??1,parent ? .08 : .28),.6,1.5);
    const lifespan=Math.round(clamp(this.mutate(parent?.lifespan??200,parent?12:45),125,275));
    const weights=(parent?.weights??this.weights).map(v=>clamp(this.mutate(v,.12),-3,3));
    const a={uid,id:uid,root,parent:parent?.uid??null,generation:parent?parent.generation+1:0,
      size,lifespan,weights,cost:.55+.42*size*size+.001*(lifespan-125),nutrition:8+5*size,
      energy,p,prev:p,trail:[p],born:this.tick,lastBirth:this.tick,children:[],eaten:0,action:"Born"};
    if(parent)parent.children.push(uid);
    this.archive.push(a);
    return a;
  }
  record(a,verb,b){
    this.events.push({a,verb,b});
    if(verb==="found fruit"){
      const count=(this.harvests.get(a.p)||0)+1;
      this.harvests.set(a.p,count);
      this.barren.set(a.p,!this.renewable&&count>=4?Infinity:this.tick+30);
    }
    if(verb.includes("shared"))this.note(a,"gave 5 to #"+b.uid);
  }
  note(a,msg){this.log.unshift([this.tick,a.uid,msg]);this.log.length=Math.min(8,this.log.length)}
  grow(){
    // Base constructor calls this before soil and season state exist.
    if(!this.barren)return super.grow();
    if(this.tick<=this.dryUntil)return;
    const attempts=[2.6,1.8,1.25,.55][this.season];
    const count=Math.floor(attempts)+Number(this.random()/4294967296<attempts%1);
    for(let i=0;i<count&&this.food.size<38;i++){
      const p=this.random()%256;
      if((this.barren.get(p)||0)<=this.tick&&!this.agents.some(a=>a.p===p))this.food.add(p);
    }
  }
  reproduce(a){
    if(this.tick-a.lastBirth<32||a.energy<84||this.agents.length>=48)return;
    const cells=[a.p-16,a.p+16,a.p%16?a.p-1:-1,a.p%16<15?a.p+1:-1]
      .filter(q=>q>=0&&q<256&&!this.food.has(q)&&!this.agents.some(b=>b.p===q));
    if(!cells.length)return;
    const child=this.create(cells[this.random()%cells.length],a,38);
    a.energy-=44;a.lastBirth=this.tick;
    this.agents.push(child);this.births++;this.note(a,"parent of #"+child.uid);
  }
  sample(){
    this.history.push([this.tick,this.agents.length,this.food.size,
      new Set(this.agents.map(a=>a.root)).size]);
  }
  step(){
    if(!this.agents.length)return;
    this.agents.forEach((a,i)=>a.id=i);
    super.step();
    this.agents=this.agents.filter(a=>{
      if(a.energy>0&&this.tick-a.born<a.lifespan)return true;
      a.died=this.tick;a.action=a.energy<=0?"Starvation":"Old age";
      this.note(a,a.action);this.deaths++;return false;
    });
    for(const a of [...this.agents])this.reproduce(a);
    this.sample();
  }
}
if(typeof module!=="undefined")module.exports=Habitat;

