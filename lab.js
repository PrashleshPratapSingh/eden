"use strict";
const $=id=>document.getElementById(id);
let seed=1,world,twin,focus=0,playing=true,speed=1,phase=0,last=performance.now(),forkTick;
let rows=[],trials=[],runType,worker,waiting=false,roster="";
const fullName=a=>names[a.root]+" #"+a.uid;
const seasons=["Spring","Summer","Autumn","Winter"];
function start(){
  world=new Society(seed,edenModel.weights);
  twin=null;focus=0;phase=0;playing=true;roster="";
  report();
}
function advance(){
  world.step();
  if(twin)twin.step();
  if(!world.agents.length&&!twin?.agents.length)playing=false;
}
function showPeople(){
  const w=world,a=w.archive[focus];
  const key=w.agents.map(a=>a.uid).join(",");
  if(key!==roster){
    roster=key;
    $("person").innerHTML=w.agents.map(a=>'<option value="'+a.uid+'">'+fullName(a)+'</option>').join("");
  }
  $("person").value=focus;
  const descendants=names.map((name,i)=>w.agents.filter(x=>x.root===i).length);
  const lineage=descendants.map((n,i)=>n?'<span title="'+names[i]+': '+n+'" style="flex:'+n+';background:'+colors[i]+'"></span>':"").join("");
  const bonds=Object.entries(a.relations).sort((x,y)=>y[1].visits-x[1].visits);
  const friends=bonds.slice(0,3).map(([id,r])=>fullName(w.archive[id])+" · "+r.visits+" contacts · "+Math.round(r.trust*100)+"% trust");
  $("profile").innerHTML='<h3 style="color:'+colors[a.root]+'">'+fullName(a)+'</h3>'+
    '<p>Generation '+a.generation+" · "+a.action+" · "+Math.ceil(a.energy)+" energy<br>"+
    (a.skill?"Herbalist":"Grain grower")+" · "+a.stock[0]+" grain · "+a.stock[1]+" herbs · "+a.trades+" trades<br>"+
    (a.parent===null?"Founder":"Parent "+fullName(w.archive[a.parent]))+" · "+a.children.length+" offspring</p>"+
    '<small>'+descendants.filter(Boolean).length+' FAMILIES &middot; '+descendants[a.root]+' FROM '+names[a.root].toUpperCase()+'</small><div class="bars">'+lineage+'</div>'+
    "<small>FAMILIAR PARTNERS</small><p>"+(friends.join("<br>")||"No contacts yet.")+"</p>"+
    "<small>LAST MEMORY</small><p>"+(a.notes.length?"Turn "+a.notes[0][0]+" · "+a.notes[0][2]+" with "+fullName(w.archive[a.notes[0][1]]):"No memories yet.")+"</p>";
}
function report(){
  const w=world,m=w.metrics;
  $("time").textContent="SEED "+seed+" · TURN "+w.tick;
  $("weather").textContent=w.agents.length?seasons[w.season]+" · Year "+(1+Math.floor(w.tick/320)):"Extinct · restart to play";
  $("food").textContent=w.food.size+" fruit";
  $("play").textContent=playing?"Pause":"Play";
  $("play").disabled=$("step").disabled=!w.agents.length&&!twin?.agents.length;
  $("split").disabled=!w.agents.length;
  $("counts").innerHTML=["Living","Born","Deaths","Trades"].map((key,i)=>"<div><small>"+key+"</small><b>"+[w.agents.length,w.births,w.deaths,m.trades][i]+"</b></div>").join("");
  if(w.agents.length&&w.archive[focus].died)focus=w.agents[0].uid;
  showPeople();
  const symbol=r=>r[0]===r[1]?"undecided":r[0]>r[1]?"○":"△";
  $("signals").innerHTML="<small>LEARNED SIGNALS</small><h3>"+m.wins+" / "+m.calls+" successes</h3>"+
    "<p>A scout knows which of two caches has food. A partner sees only a symbol and guesses. Both gain 2 energy on a hit or lose up to 0.5 on a miss.</p>"+
    "<p>Preferred call for cache A: "+symbol(w.speaker[0])+"<br>Preferred call for cache B: "+symbol(w.speaker[1])+"</p>"+
    "<p>The population shares two learning tables. The symbols start without a meaning. Each attempt updates the value of the chosen calls and guesses.</p>";
  const stocks=[0,1].map(i=>w.agents.reduce((sum,a)=>sum+a.stock[i],0));
  $("market").innerHTML="<small>VILLAGE STORES</small><h3>"+stocks[0]+" grain · "+stocks[1]+" herbs</h3><p>"+m.trades+" exchanges · "+m.crafts+" meals prepared</p><p>Founders start with two goods. Each apple yields one extra unit of the family specialty. When neighbors have different specialties and spare stock they swap one for one.</p><p>One grain plus one herb makes a meal worth 6 energy. Prices and trade rules are fixed.</p>";
  $("notes").innerHTML="<small>RECENT ENCOUNTERS</small><br>"+(w.ledger.slice(0,4).map(([t,i,j,msg])=>"<span>"+t+" · #"+i+" + #"+j+"</span> "+msg).join("<br>")||"Watching for neighbors…");
  $("comparison").hidden=$("close").hidden=!twin;
  if(twin){
    for(const [id,u] of [["a",w],["b",twin]])$(id).textContent=u.agents.length+" living · "+u.births+" births · "+u.metrics.trades+" trades";
    const turns=Math.max(w.tick,twin.tick)-forkTick;
    for(const [id,branch] of [["curveA",w],["curveB",twin]]){
      const step=Math.max(1,Math.ceil(turns/500)),points=[];
      for(let dt=0;dt<turns;dt+=step)points.push([800*dt/turns,124-2.5*(branch.history[forkTick+dt]?.[1]??0)]);
      points.push([800,124-2.5*branch.agents.length]);
      $(id).setAttribute("points",points.join(" "));
    }
    const delta=twin.agents.length-w.agents.length;
    $("diff").textContent="Forked at turn "+forkTick+" · "+(Math.max(w.tick,twin.tick)-forkTick)+" turns later, the copy has "+(delta===0?"the same population":Math.abs(delta)+(delta>0?" more":" fewer")+" living creatures")+".";
  }
  const observation=m.trades>=12?["trade",m.crafts+" meals have been made from complementary goods. Does removing barter reduce the population?"]:
    m.calls>=10?["signals",m.wins+" successful shared searches in "+m.calls+" attempts. What happens without this food source?"]:
    ["drought","The orchard currently holds "+w.food.size+" apples. What if new growth stopped for 60 turns?"];
  $("insight").textContent=observation[1];
  $("suggest").dataset.rule=observation[0];
  if(rows.length){
    const forecast=w.agents.length?predict(rows,observe(w)):0;
    $("prediction").innerHTML="<strong>"+forecast.toFixed(1)+"</strong>predicted living at turn "+(w.tick+40)+"<p>Currently "+w.agents.length+" alive. The model looks for seven similar moments in past runs.</p>";
  }
}
$("play").onclick=()=>{playing=!playing;report()};
$("step").onclick=()=>{playing=false;advance();phase=1;report()};
$("speed").onclick=()=>{speed=speed===1?4:speed===4?12:1;$("speed").textContent=speed+"×"};
$("reset").onclick=start;$("new").onclick=()=>{seed++;start()};
$("person").onchange=e=>{focus=+e.target.value;report()};
document.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{
  for(const other of document.querySelectorAll("[data-tab]")){
    other.classList.toggle("on",other===b);
    $(other.dataset.tab).hidden=other!==b;
  }
});
$("split").onclick=()=>{
  forkTick=world.tick;twin=world.fork($("rule").value);
  $("intervention").textContent=$("rule").selectedOptions[0].textContent;
  report();$("comparison").scrollIntoView({block:"nearest"});
};
$("close").onclick=()=>{twin=null;report()};
const loc=p=>[p%16*50+25,(p>>4)*50+25],positions=new Map();
function draw(w,canvas){
  const ctx=canvas.getContext("2d");
  const dot=(x,y,r,col)=>{ctx.fillStyle=col;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()};
  ctx.fillStyle=w.drought?"#764f38":["#305844","#42633c","#695334","#345562"][w.season];
  ctx.fillRect(0,0,800,800);
  for(let p=0;p<256;p++){
    const [x,y]=loc(p);
    ctx.fillStyle=p%2===(p>>4)%2?"#ffffff08":"#00000009";ctx.fillRect(x-24,y-24,48,48);
    if(w.food.has(p)){
      dot(x,y,12,"#6d3c2b");dot(x,y-1,10,"#ff7953");dot(x-3,y-4,3,"#ffdfab");dot(x+5,y-13,4,"#c0ee7c");
    }else if(p%5===0){dot(x-3,y,3,"#ffffff22");dot(x+4,y-4,2,"#ffffff33")}
  }
  const coords=new Map();
  for(const a of w.agents){
    const t=Math.min(1,phase*1.5),[u,v]=loc(a.prev),[x,y]=loc(a.p);
    coords.set(a.uid,[u+(x-u)*t,v+(y-v)*t]);
  }
  if(canvas===$("map")){positions.clear();coords.forEach((point,k)=>positions.set(k,point))}
  for(const [a,b,kind] of w.contacts){
    if(!coords.has(a)||!coords.has(b))continue;
    ctx.strokeStyle=kind==="Barter"?"#79ffce":"#fff2a7";ctx.lineWidth=4;
    ctx.beginPath();ctx.moveTo(...coords.get(a));ctx.lineTo(...coords.get(b));ctx.stroke();
  }
  for(const a of w.agents){
    const [x,y]=coords.get(a.uid);
    const r=(12+a.size*5)*Math.min(1,.62+(w.tick-a.born)/32);
    dot(x,y+5,r+2,"#13282a66");dot(x,y,r+3,a.uid===focus?"white":"#123625");dot(x,y,r,colors[a.root]);
    for(const s of [-1,1]){dot(x+s*r*.32,y,2.6,"#112d25");dot(x+s*4,y-r-2,5,"#a4de61")}
    ctx.fillStyle="#152c24";ctx.fillRect(x-15,y+r+3,30,4);ctx.fillStyle=a.energy<20?"#ff9864":"#cbef91";ctx.fillRect(x-15,y+r+3,a.energy*.3,4);
  }
}
$("map").onclick=e=>{
  const f=800/e.target.clientWidth;
  for(const [id,[x,y]] of positions)if(Math.hypot(e.offsetX*f-x,e.offsetY*f-y)<26){
    focus=id;document.querySelector('[data-tab="people"]').click();report();break;
  }
};
function frame(now){
  if(playing){
    phase+=Math.min(100,now-last)*speed/420;
    if(phase>=1){while(phase>=1){phase--;advance()}report()}
  }
  last=now;draw(world,$("map"));
  if(twin){$("left").getContext("2d").drawImage($("map"),0,0);draw(twin,$("right"))}
  requestAnimationFrame(frame);
}
start();requestAnimationFrame(frame);

const questions={trade:"Does barter support more creatures?",memory:"Do remembered partners improve survival?",signals:"Do shared caches support more creatures?",drought:"Does a drought reduce population?",soil:"Does limited soil reduce population?"};
$("question").innerHTML=Object.entries(questions).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join("");
function receive({data}){
  if(data.type==="model"){
    rows=data.rows;
    const c=data.check;
    $("validation").textContent="Mean absolute error on "+c.n+" held-out snapshots: "+c.error.toFixed(2)+" creatures. Predicting no change: "+c.baseline.toFixed(2)+".";
    report();return;
  }
  trials=data.trials;runType=data.change;
  const avg=key=>trials.reduce((s,r)=>s+r[key],0)/trials.length;
  const diff=avg("difference"),fewer=trials.filter(t=>t.difference<0).length;
  const peak=Math.max(1,...trials.map(t=>Math.abs(t.difference)));
  $("result").textContent=questions[runType]+" At turn 180, originals averaged "+avg("control").toFixed(2)+" living creatures and copies averaged "+avg("variant").toFixed(2)+". The copy had fewer in "+fewer+" of 12 pairs. "+(diff<0?"This run favors the original.":diff>0?"This run favors the changed rule.":"The averages tied.")+" Test another rule before drawing conclusions.";
  const caveats={trade:"Barter unlocks extra food energy by design.",signals:"This removes the food source along with the signals. It does not isolate communication.",memory:"This disables trust-based matching while preserving the shared code.",soil:"Soil exhaustion may take longer than 120 turns.",drought:"Growth resumes halfway through the experiment."};
  $("result").textContent+=" "+caveats[runType];
  $("bars").innerHTML="Seed · copy minus original"+trials.map(t=>'<div>'+t.seed+'<span style="width:'+Math.abs(t.difference)*100/peak+'%;background:'+(t.difference<0?"#ac6550":"#418269")+'"></span>'+(t.difference>0?"+":"")+t.difference+"</div>").join("");
  $("save").hidden=false;$("run").disabled=$("question").disabled=false;waiting=false;
}
function offline(){
  if(!rows.length) setTimeout(()=>{
    const data=fit(edenModel.weights,501,24);
    receive({data:{type:"model",rows:data,check:validate(data,fit(edenModel.weights,801,6))}});
  },50);
  worker=null;
  if(waiting)$("run").onclick();
}
try{worker=new Worker("scientist.js");worker.onmessage=receive;worker.onerror=offline}catch{offline()}
$("run").onclick=()=>{
  waiting=true;$("save").hidden=true;$("bars").textContent="";
  $("run").disabled=$("question").disabled=true;
  $("result").textContent="Simulating 12 matched pairs…";
  const change=$("question").value;
  if(worker)worker.postMessage(change);
  else setTimeout(()=>receive({data:{type:"study",change,trials:study(edenModel.weights,change)}}),25);
};
$("suggest").onclick=()=>{
  if(waiting)return;
  $("question").value=$("suggest").dataset.rule;
  $("run").click();$("result").scrollIntoView({block:"nearest"});
};
$("save").onclick=()=>{
  const csv=["rule,seed,control,variant,difference",...trials.map(r=>[runType,r.seed,r.control,r.variant,r.difference].join(","))].join("\n");
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));a.download="eden-"+runType+".csv";a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
