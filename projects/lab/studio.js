"use strict";
let recipe,lab, number, options, env, seed, actor=0, historyTape, at, branch, timer, testingBatch=0;
function stop(){
  clearInterval(timer);
  timer=null;
}
function newRun(){
  stop();
  env=newWorld(number,options,seed);
  at=0;
  historyTape=[structuredClone(env.start)];
  branch=null;
  $("results").replaceChildren();
  draw();
}
function rewind(pos){
  stop();
  at=clamp(pos,0,historyTape.length-1);
  draw();
}
function setPilot(i){
  actor=i;
  stop();
  draw();
}
function takeOver(){
  if(at<historyTape.length-1){
    branch=historyTape;
    historyTape=historyTape.slice(0,at+1);
  }
  setPilot(0);
}
function act(a){
  const s=historyTape[at];
  if(s.done||!env.actions(s)[a])return;
  if(at<historyTape.length-1)takeOver();
  if(actor!==0)setPilot(0);
  stop();
  historyTape.push(moved(env,s,a));
  at++;
  draw();
}
function advance(replay=false){
  const s=historyTape[at];
  if(at<historyTape.length-1){
    at++;
  }else if(!replay&&!s.done){
    if(actor===0)actor=2;
    const choice=actor===3?playRule(env,number,s,recipe):{a:env.pick(s,actor),by:actor};
    historyTape.push(moved(env,s,choice.a,choice.by));
    at++;
  }
  if(historyTape[at].done||(replay&&at===historyTape.length-1))stop();
  draw();
}
function automatic(replay=false){
  if(timer&&!replay){stop();draw();return;}
  stop();
  if(replay)at=0;
  else if(historyTape[at].done)newRun();
  if(actor===0&&!replay)actor=2;
  timer=setInterval(()=>advance(replay),lab.speed||510);
  draw();
}
function paintControls(){
  $("pilot").innerHTML=["自己玩",...lab.bots,...($("include").checked?["我的规则"]:[])].map((v,i)=>
    `<button data-pilot="${i}">${v}</button>`).join("");
  $("settings").innerHTML=lab.settings.map(x=>`<label>${x.label}
    <select data-setting="${x.id}">${x.choices.map(([v,label],i)=>
      `<option value="${i}" ${v===options[x.id]?"selected":""}>${label}</option>`).join("")}</select></label>`).join("");
}
function draw(){
  const s=historyTape[at];
  $("seed").textContent=`关卡 ${seed}`;
  $("art").innerHTML=`<svg viewBox="0 0 800 440" role="img" aria-label="${lab.name} 第 ${s.t} 拍">
    ${env.view(s,historyTape.slice(0,at+1),branch,actor)}</svg>`;
  $("stats").innerHTML=env.stats(s).map(([k,v])=>`<span>${k}<strong>${v}</strong></span>`).join("");
  $("status").textContent=s.note;
  $("status").toggleAttribute("data-end",!!s.done);
  const labels=env.actions(s);
  const buttons=$("actions");
  if(buttons.childElementCount!==labels.length){
    buttons.innerHTML=labels.map((v,i)=>`<button data-choice="${i}"></button>`).join("");
  }
  Array.from(buttons.children).forEach((b,i)=>{
    b.disabled=!!s.done||!labels[i];
    b.innerHTML=`<kbd>${i+1}</kbd>${labels[i]||"不可用"}`;
  });
  for(const b of $("pilot").children)b.setAttribute("aria-pressed",Number(b.dataset.pilot)===actor);
  $("method").textContent=actor===0?lab.manual:actor===3?(s.done?"已按自选条件完成本局。":recipeNote(s)):lab.info[actor-1];
  $("extra").textContent=env.help||lab.extra;
  $("play").textContent=timer?"暂停":s.done?"再演示":actor?"自动运行":"自动演示";
  $("step").disabled=!!s.done;
  $("back").disabled=!at;
  $("fork").disabled=!!s.done||(!actor&&at===historyTape.length-1);
  $("repeat").disabled=historyTape.length===1;
  $("seek").max=historyTape.length-1;
  $("seek").value=at;
  $("time").textContent=`${at} / ${historyTape.length-1} 拍`;
  $("branch").textContent="";
  if(branch){
    const k=historyTape.findIndex((v,i)=>v.action!==branch[i]?.action);
    const other=branch[Math.min(at,branch.length-1)];
    const note=other.done?"已结束":other.t+" 拍";
    $("branch").textContent=(k<0?"还没走到分歧处。":`第 ${k} 拍开始分歧。`)+
       `旧路线（${note}）${env.stats(other).map(([a,b])=>a+" "+b).join("，")}。`;
  }
}
function revealLevel(){
  const places=$("places"),active=places.querySelector("[aria-current]");
  if(!active||places.scrollWidth<=places.clientWidth)return;
  const row=places.getBoundingClientRect(),item=active.getBoundingClientRect();
  if(item.left<row.left||item.right>row.right){
    places.scrollLeft+=(item.left+item.right-row.left-row.right)/2;
  }
}
function chooseLevel(){
  const id=Number(location.hash.match(/^#p(\d+)$/)?.[1])||1;
  number=labs[id]?id:1;
  lab=labs[number];
  seed=1;
  options=presets(lab);
  actor=0;
  document.title=lab.name+" · 强化学习实验场";
  $("places").innerHTML=labs.map((l,i)=>`<a href="#p${i}" ${i===number?'aria-current="page"':""}>
    ${icon(i)}${l.name}</a>`).join("");
  revealLevel();
  $("title").textContent=lab.name;
  $("lesson").href=String(number).padStart(2,"0")+".html";
  $("goal").textContent=lab.goal;
  $("question").textContent=lab.ask;
  newRun();
  setupRecipe();
  paintControls();
  draw();
}
function compare(fresh){
  stop();draw();
  const tests=fresh?seq(20,i=>100000+20*testingBatch+i):[seed];
  const batch=testingBatch;
  if(fresh)testingBatch++;
  const custom=$("include").checked;
  const titles=custom?[...lab.bots,"我的规则"]:lab.bots;
  const trials=titles.map(()=>[]);
  const left=custom?1:0,right=left+1;
  let tapes;
  for(const id of tests){
    const game=newWorld(number,options,id);
    tapes=[playOut(game,1),playOut(game,2)];
    if(custom)tapes.push(runRule(game,number,recipe));
    tapes.forEach((one,j)=>trials[j].push(summary(game,one)));
  }
  const lead=fresh?`另测第 ${batch+1} 批，关卡 ${tests[0]} 至 ${tests.at(-1)}。每种策略从头各跑一次。`:
    `关卡 ${seed}。各策略从起点出发，当前的手动进度暂时保留。`;
  const unit=lab.unit;
  let table=`<output>${lead}${unit}，${lab.lower?"越低越好":"越高越好"}。</output>
    <table><thead><tr><th>操作者</th><th>达标</th><th>平均拍数</th><th>平均${unit}</th><th>最差${unit}</th></tr></thead><tbody>`;
  trials.forEach((entries,i)=>{
    const scores=entries.map(e=>e.score);
    const poorest=lab.lower?Math.max(...scores):Math.min(...scores);
    table+=`<tr><td>${titles[i]}</td><td>${entries.filter(e=>e.won).length} / ${entries.length}</td>
      <td>${mean(entries.map(e=>e.t)).toFixed(1)}</td><td>${mean(scores).toFixed(2)}</td>
      <td>${poorest.toFixed(2)}</td></tr>`;
  });
  table+="</tbody></table>";
  if(fresh){
    const diffs=tests.map((id,i)=>(lab.lower?-1:1)*(trials[right][i].score-trials[left][i].score));
    const worst=best(seq(20),i=>-diffs[i]);
    const win=diffs.filter(x=>x>1e-8).length,loss=diffs.filter(x=>x< -1e-8).length;
    table+=`<p>按${unit}与${titles[left]}比较，${titles[right]}胜 ${win} 关，平 ${20-win-loss} 关，负 ${loss} 关。
      <button data-load="${tests[worst]}">打开相对表现最差的一关</button></p>`;
  }else{
    const diff=tapes[left].findIndex((v,i)=>v.action!==tapes[right][i]?.action);
    const same=number===7&&tapes[left].at(-1).paid!==tapes[right].at(-1).paid?
      "派车序列相同，成本差来自屏幕日费。把日费调成免费再比较一次。":
      "行动序列相同。试着改一个条件，找出两种策略会作出不同选择的局面。";
    table+=diff<0?same:
      `第 ${diff} 拍第一次分歧。${titles[left]}选择“${env.actions(tapes[left][diff-1])[tapes[left][diff].action]}”，${titles[right]}选择“${env.actions(tapes[right][diff-1])[tapes[right][diff].action]}”。 <button data-jump="${diff-1}">回到分歧前接手</button>`;
    $("results").tapes=[tapes[left],tapes[right]];
  }
  $("results").innerHTML=table;
}
$("results").onclick=e=>{
  const d=e.target.dataset;
  if(d.load){seed=Number(d.load);actor=0;newRun();}
  if(d.jump){
    const [a,b]=$("results").tapes;
    branch=a;
    at=Number(d.jump);
    historyTape=b.slice(0,at+1);
    setPilot(0);
  }
  if(d.load||d.jump)$("art").scrollIntoView({block:"center"});
};
$("settings").onchange=e=>{
  const key=e.target.dataset.setting;
  options[key]=lab.settings.find(v=>v.id===key).choices[Number(e.target.value)][0];
  newRun();
};
$("art").onclick=e=>{
  const cell=e.target.closest("[data-cell]");
  if(cell&&lab.edit&&lab.edit(options,Number(cell.dataset.cell),env))newRun();
};
$("pilot").onclick=e=>{
  const i=e.target.dataset.pilot;
  if(i!=null){if(at<historyTape.length-1)takeOver();setPilot(Number(i));}
};
$("actions").onclick=e=>{
  const b=e.target.closest("[data-choice]");
  if(b)act(Number(b.dataset.choice));
};
$("step").onclick=()=>{stop();advance();};
$("back").onclick=()=>rewind(at-1);
$("play").onclick=()=>automatic();
$("fork").onclick=takeOver;
$("seek").oninput=e=>rewind(Number(e.target.value));
$("repeat").onclick=()=>automatic(true);
$("another").onclick=()=>{seed=seed>=100000?1:seed+1;newRun();};
$("defaults").onclick=()=>{
  options=presets(lab);actor=0;newRun();setupRecipe();paintControls();draw();
};
$("recipe").onchange=e=>{
  stop();
  if(e.target.id==="sense")$("threshold").value=readings[number][+$("sense").value][1];
  if(!$("threshold").checkValidity())$("threshold").value=readings[number][+$("sense").value][1];
  readRecipe();
  if(!$("include").checked&&actor===3)actor=0;
  $("results").replaceChildren();
  paintControls();
  draw();
};
$("tryRule").onclick=()=>{
  if(!$("threshold").reportValidity())return;
  readRecipe();$("include").checked=true;paintControls();actor=3;newRun();automatic();
};
$("reset").onclick=newRun;
$("compareHere").onclick=()=>compare(false);
$("compareNew").onclick=()=>compare(true);
$("help").onclick=()=>{stop();draw();$("instructions").showModal();};
window.addEventListener("keydown",e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.repeat||$("instructions").open||["INPUT","SELECT"].includes(e.target.tagName))return;
  if(e.code==="Space"&&!["BUTTON","SUMMARY"].includes(e.target.tagName)){e.preventDefault();automatic();}
  if(/^[1-9]$/.test(e.key))act(Number(e.key)-1);
  const key=lab.keys?.[e.key];
  if(key!==undefined){e.preventDefault();act(key);}
});
window.addEventListener("hashchange",chooseLevel);
window.addEventListener("resize",revealLevel);
document.addEventListener("visibilitychange",()=>{if(document.hidden){stop();draw();}});
chooseLevel();
$("offline-help").remove();
