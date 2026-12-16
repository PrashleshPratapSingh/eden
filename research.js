"use strict";
const Population=typeof module==="undefined"?Society:require("./society");
function observe(w){
  const n=w.agents.length;
  const total=f=>w.agents.reduce((v,a)=>v+f(a),0);
  return [n/16,w.food.size/25,total(a=>a.energy)/(100*Math.max(n,1)),
    w.season/3,new Set(w.agents.map(a=>a.root)).size/8,
    total(a=>a.trades)/(10*Math.max(n,1)),w.tick%80/80];
}
function progress(w,turns){
  for(let i=0;i<turns&&w.agents.length;i++)w.step();
  return w;
}
function fit(weights,first,n){
  const rows=[];
  for(let seed=first;seed<first+n;seed++){
    const w=new Population(seed,weights);
    for(let t=0;t<400&&w.agents.length;t+=40){
      const x=observe(w),initial=w.agents.length;
      progress(w,40);
      rows.push({x,initial,y:w.agents.length,seed});
    }
  }
  return rows;
}
function predict(rows,x){
  const nearest=rows.map(r=>[r.x.reduce((s,a,i)=>s+(a-x[i])**2,0),r.y])
    .sort((a,b)=>a[0]-b[0]).slice(0,7);
  return nearest.reduce((sum,r)=>sum+r[1],0)/nearest.length;
}
function validate(rows,test){
  let error=0,baseline=0;
  for(const {x,y,initial} of test){
    error+=Math.abs(predict(rows,x)-y);baseline+=Math.abs(initial-y);
  }
  return {error:error/test.length,baseline:baseline/test.length,n:test.length};
}
function study(weights,change){
  const trials=[];
  for(let seed=101;seed<=112;seed++){
    const a=progress(new Population(seed,weights),60);
    const b=a.fork(change);
    progress(a,120);progress(b,120);
    trials.push({seed,control:a.agents.length,variant:b.agents.length,
      difference:b.agents.length-a.agents.length});
  }
  return trials;
}
if(typeof module!=="undefined")module.exports={observe,progress,fit,predict,validate,study};
