"use strict";
// 与实验场共用地图、动力学和两位驾驶员。不根据画面中的轨迹反推行动。
(() => {
  const get = id => document.getElementById(id);
  const controls=[get("left"),get("right")];
  let trails, selected, frame, timer;
  const pause=()=>{
    if (timer) clearInterval(timer);
    timer=null;
    get("play").textContent=selected===null?"回看前七拍":"重新播放";
  };
  const show=t=>{
    const history=trails[selected??0], end=selected===null?7:history.length-1;
    frame=Math.max(0,Math.min(t,end));
    const s=history[frame], pic=get("maze");
    pic.innerHTML=env.view(s,history.slice(0,frame+1));
    if(!get("explain").hidden && frame===7){
      pic.innerHTML+=rect(307,170,58,54,"none",6,'stroke="#ffd36b" stroke-width="5"');
    }
    pic.setAttribute("aria-label","机器人在第 "+(1+Math.floor(s.pos/11))+" 行，第 "+(s.pos%11+1)+" 列。已经踩到 "+s.hits+" 次尖刺。");
    get("tick").textContent="第 "+frame+" 拍";
    get("step").max=end;
    get("step").value=frame;
    get("stepout").textContent=frame+" / "+end;
    if(frame===end)pause();
  };
  let env;
  const replay=start=>{
    pause();
    get("explain").hidden=true;
    get("wall").setAttribute("aria-expanded","false");
    show(start);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      show(+get("step").max);
      return;
    }
    get("play").textContent="暂停";
    timer=setInterval(()=>show(frame+1),240);
  };
  const hideTest=()=>{
    get("test").hidden=true;
    get("explain").hidden=true;
    get("wall").setAttribute("aria-expanded","false");
  };
  get("wall").addEventListener("click",()=>{
    pause();
    const s=structuredClone(trails[1][7]);
    const before=env.pick(s,2);
    delete s.known[26];
    const after=env.pick(s,2);
    const names=env.actions(s);
    get("explain").hidden=!get("explain").hidden;
    get("wall").setAttribute("aria-expanded",String(!get("explain").hidden));
    get("explain").textContent="仍用记地图的驾驶员。保留第 3 行第 5 列的墙，他会"+names[before]+"。只删去对这堵墙的记忆，他就"+names[after]+"。墙还在，改变的是驾驶员知道的事。这只检验第 8 拍。";
    show(7);
  });
  const reset=()=>{
    hideTest();
    pause();
    const vision=+get("vision").value;
    const all=vision===16;
    env=newWorld(3,{...presets(labs[3]),vision},1);
    trails=[playOut(env,1),playOut(env,2)];
    selected=null;
    show(7);
    controls.forEach((btn,k)=>{
      btn.setAttribute("aria-pressed","false");
      btn.textContent=all?labs[3].bots[k]:["←　向左","向右　→"][k];
    });
    get("ask").innerHTML=all?"看得更远，<br>还需要记忆吗？":"第 8 拍，<br>向左还是向右？";
    get("lead").textContent=all?
      "从起点起，两位驾驶员都能看见整张地图。一位只看眼前，一位还会记下经过的格子。再猜一次，他们会在哪里分开？":
      "两位驾驶员在前七拍走了同一条路。右边是尖刺，左边是来路。每走一格花 1 分，踩到尖刺多花 3 分。你愿意退回去吗？";
    get("outcome").textContent=all?"选一位驾驶员，回看他走过的整条路。":"先选方向，再看两位驾驶员分别走到了哪里。";
  };
  for(const [k,button] of controls.entries()){
    button.addEventListener("click",()=>{
      const all=+get("vision").value===16;
      hideTest();
      get("test").hidden=all;
      selected=k;
      controls.forEach((btn,j)=>btn.setAttribute("aria-pressed",String(k===j)));
      const result=summary(env,trails[k]);
      const why=all?"这次两条路线完全重合。视野扩大，前七拍也变了。":
        ["他把一堵刚离开视野的墙又当成通路，在相邻两格间来回走。","他记得下方的墙，踩两次尖刺也能到达。"][k];
      get("outcome").textContent="跟着“"+labs[3].bots[k]+"”走，"+result.t+" 拍"+(result.won?"到达":"超时，另罚 40")+"，总代价 "+result.score+"。"+why;
      replay(all?0:7);
    });
  }
  get("vision").addEventListener("change",reset);
  get("step").addEventListener("input",ev=>{pause();show(+ev.target.value);});
  get("play").addEventListener("click",()=>{
    if(timer)pause();
    else replay(frame===+get("step").max?0:frame);
  });
  document.addEventListener("visibilitychange",()=>{if(document.hidden)pause();});
  reset();
})();
