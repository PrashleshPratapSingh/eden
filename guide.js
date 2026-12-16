"use strict";
(()=>{
  const get=id=>document.getElementById(id);
  const label=n=>String(n).padStart(2,"0");
  const frames=[],results=[];
  let trial=0,turn=60,first,playing=false,elapsed=0,previous=0;
  const snapshot=(w,initial)=>({
    actors:w.agents.map(a=>({uid:a.uid,p:a.p,prev:a.prev,skill:a.skill})),
    fruit:[...w.food],trades:w.metrics.trades-initial.trades,
    meals:w.metrics.crafts-initial.meals,births:w.births-initial.births,deaths:w.deaths-initial.deaths,
    swaps:w.ledger.filter(e=>e[0]===w.tick-1&&e[3].startsWith("Swapped"))
      .map(([,i,j])=>[w.archive[i],w.archive[j]].map(a=>({uid:a.uid,p:a.p,name:names[a.root]+" #"+a.uid})))
  });
  function load(i){
    trial=i;frames.length=0;
    const original=progress(new Society(101+i,edenModel.weights),60);
    const copy=original.fork("trade");
    const base={trades:original.metrics.trades,meals:original.metrics.crafts,births:original.births,deaths:original.deaths};
    for(let t=60;t<=180;t++){
      if(t>60){original.step();copy.step()}
      frames[t]=[snapshot(original,base),snapshot(copy,base)];
    }
    first=frames.findIndex((f,t)=>t>60&&f[0].swaps.length);
    get("first").disabled=first<0;
    get("trialName").textContent="TRIAL "+label(i+1)+" / 12";
    get("trialRows").querySelectorAll("button").forEach((b,j)=>b.setAttribute("aria-pressed",String(i===j)));
    seek(60);
  }
  const xy=p=>[25+p%16*50,25+(p>>4)*50];
  const texture=document.createElement("canvas");
  texture.width=texture.height=800;
  const grass=texture.getContext("2d");
  grass.fillStyle="#345947";grass.fillRect(0,0,800,800);
  for(let p=0;p<256;p++){
    const [x,y]=xy(p);
    grass.fillStyle=(p%2===(p>>4)%2)?"#ffffff06":"#00000007";
    grass.fillRect(x-25,y-25,49,49);
    if(p%3===0){
      grass.strokeStyle="#72996c88";grass.lineWidth=3;
      grass.beginPath();grass.moveTo(x-7,y);grass.lineTo(x-3,y+6);grass.lineTo(x+2,y-4);grass.stroke();
    }
  }
  function draw(id,f,t){
    const c=get(id).getContext("2d");
    const dot=(x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()};
    c.drawImage(texture,0,0);
    for(const p of f.fruit){
      const [x,y]=xy(p);
      dot(x,y+2,12,"#652f22");dot(x,y,11,"#ff805e");dot(x-3,y-3,4,"#ffcf92");dot(x+6,y-11,5,"#bcea74");
    }
    for(const a of f.actors){
      const [x0,y0]=xy(a.prev),[x1,y1]=xy(a.p),x=x0+t*(x1-x0),y=y0+t*(y1-y0);
      dot(x,y+6,20,"#12201f66");dot(x,y,20,"#132f21");
      dot(x,y,17,a.skill?"#89ded1":"#ffc36a");
      for(const k of [-1,1]){dot(x+5*k,y,2.9,"#103222");dot(x+4*k,y-18,5,"#b0dd78")}
    }
    for(const pair of f.swaps){
      const points=pair.map(a=>xy(a.p));
      c.strokeStyle="#fff9ca";c.lineWidth=4;c.setLineDash([7,6]);c.beginPath();c.moveTo(...points[0]);c.lineTo(...points[1]);c.stroke();c.setLineDash([]);
      for(const point of points){c.beginPath();c.arc(...point,26,0,Math.PI*2);c.stroke()}
    }
  }
  function paint(t=1){
    const [a,b]=frames[turn];
    draw("viewA",a,t);draw("viewB",b,t);
  }
  function update(){
    const [a,b]=frames[turn];
    for(const [id,f] of [["A",a],["B",b]]){
      get("living"+id).textContent=f.actors.length+" alive";
      get("totals"+id).textContent=f.trades+(f.trades===1?" trade":" trades")+" · "+f.meals+(f.meals===1?" meal":" meals");
    }
    get("watch").textContent=playing?"Ⅱ Pause":turn===180?"↻ Replay":"▶ Play";
    get("moment").textContent=turn+" / 180";get("scrub").value=turn;
    let heading,body;
    const delta=a.actors.length-b.actors.length;
    if(turn===60){
      heading="BEFORE THE SPLIT";
      body="Both orchards have "+a.actors.length+" creatures. Press Play and watch the meal counts. Only the left orchard can make new trades.";
    }else if(turn===180){
      heading="FINAL COUNT";
      body=(delta===0?"Both finished level.":Math.abs(delta)+" more "+(Math.abs(delta)===1?"creature":"creatures")+" alive at the end "+(delta>0?"with":"without")+" trade.")+" With trade: "+a.births+" births, "+a.deaths+" deaths. Without: "+b.births+" births, "+b.deaths+" deaths.";
    }else if(a.swaps.length){
      heading="TRADE AT TURN "+turn;
      body=a.swaps[0].map(a=>a.name).join(" and ")+" swapped grain for herbs. The white circles mark the trading partners.";
    }else{
      heading="TURN "+turn;
      body="Since the split, the trading families cooked "+a.meals+" meals. The other families cooked "+b.meals+". They can still use supplies they held at the split.";
    }
    get("eventTime").textContent=heading;get("eventText").textContent=body;
  }
  function seek(n){
    playing=false;turn=n;elapsed=0;update();paint();
  }
  function animate(now){
    if(!playing)return;
    elapsed+=Math.min(150,now-previous);previous=now;
    if(elapsed>=175){
      elapsed-=175;turn++;
      if(turn===180)playing=false;
      update();
    }
    paint(playing&&turn>60?Math.min(1,elapsed/120):1);
    if(playing)animation=requestAnimationFrame(animate);
  }
  let animation;
  get("watch").onclick=()=>{
    if(playing){seek(turn);return}
    if(turn===180)seek(60);
    playing=true;previous=performance.now();update();cancelAnimationFrame(animation);animation=requestAnimationFrame(animate);
  };
  get("first").onclick=()=>seek(first);
  get("another").onclick=()=>load((trial+1)%12);
  get("finish").onclick=()=>seek(180);
  get("scrub").oninput=e=>seek(Number(e.target.value));
  function resultsView(){
    const max=Math.max(...results.flatMap(r=>[r.control,r.variant]));
    const wins=results.filter(r=>r.control>r.variant).length;
    const avg=k=>(results.reduce((s,r)=>s+r[k],0)/results.length).toFixed(2);
    get("finding").textContent="Trading orchards ended with more creatures in "+wins+" of 12 trials.";
    get("explain").textContent="The trading orchards averaged "+avg("control")+" creatures at the end, compared with "+avg("variant")+" without trade. Try trial 04 to see the exception.";
    get("trialRows").innerHTML=results.map((r,i)=>'<button aria-label="Replay trial '+(i+1)+', '+r.control+' with trade, '+r.variant+' without trade"><span>'+label(i+1)+'</span><span><b style="width:'+r.control*100/max+'%"></b><b style="width:'+r.variant*100/max+'%"></b></span><span>'+r.control+' / '+r.variant+'</span></button>').join("");
    get("trialRows").querySelectorAll("button")[trial].setAttribute("aria-pressed","true");
    get("trialRows").querySelectorAll("button").forEach((b,i)=>b.onclick=()=>{
      load(i);get("guide").scrollIntoView();get("watch").focus({preventScroll:true});
    });
  }
  load(0);
  // Fit the other trials after the first paint so the controls are immediately usable.
  function more(){
    const seed=101+results.length;
    const a=progress(new Society(seed,edenModel.weights),60),b=a.fork("trade");
    results.push({control:progress(a,120).agents.length,variant:progress(b,120).agents.length});
    if(results.length<12)setTimeout(more,0);else resultsView();
  }
  setTimeout(more,0);
})();
