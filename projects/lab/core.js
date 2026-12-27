"use strict";
// 每一关由一组设置和一个编号决定。策略只能改变行为，不能改变天气、需求等外部随机数。
const labs = [];
const addLab = (id,lab) => { labs[id]=lab; };
const $ = id => document.getElementById(id);
const clamp = (x,a,b) => Math.min(b,Math.max(a,x));
const seq = (n,fn=i=>i) => Array.from({length:n},(_,i)=>fn(i));
const sum = a => a.reduce((x,y)=>x+y,0);
const mean = a => sum(a)/a.length;
const best = (xs,f) => {
  let chosen=null,score=-Infinity;
  for(const x of xs) {
    const y=f(x);
    if(y>score) {chosen=x; score=y;}
  }
  return chosen;
};
function random(seed) {
  let h=seed>>>0;
  return ()=>{
    // 用单独的混合步骤分散相邻关卡的早期读数
    h=(h+0x6D2B79F5)>>>0;
    let t=Math.imul(h^(h>>>15),h|1);
    t^=t+Math.imul(t^(t>>>7),t|61);
    return ((t^(t>>>14))>>>0)/4294967296;
  };
}
const setting=(id,label,choices,index=0)=>({id,label,choices,index});
function presets(lab){
  return Object.fromEntries(lab.settings.map(v=>[v.id,v.choices[v.index][0]]));
}
function newWorld(id,config,seed){
  return labs[id].build(config,Math.imul(seed+id*771,2654435761)>>>0);
}
// step 只修改一个副本。回放和接管都从这个副本所记录的同一时刻出发。
function moved(world,state,action,who=0){
  if(state.done||!Number.isInteger(action)||!world.actions(state)[action])throw Error("没有这个动作 "+action);
  const s=structuredClone(state);
  s.action=action;
  world.step(s,action,who);
  s.t++;
  if(!s.done && s.t>=world.limit) {s.done=true;s.note="时间用完了，试着提前一拍改变动作。";}
  return s;
}
function playOut(world,who){
  let s=structuredClone(world.start);
  const trail=[s];
  while(!s.done){
    const a=world.pick(s,who);
    s=moved(world,s,a,who);
    trail.push(s);
  }
  return trail;
}
function summary(world,trail){
  const s=trail.at(-1);
  return {score:world.score(s),won:!!s.win,t:s.t};
}

// 画面中的格子与轨迹直接使用模拟器坐标。
const ink="#123547", snow="#f6fbfa", mint="#87e1c8", amber="#ffcb69", coral="#fa7951";
const line=(x,y,u,v,color=ink,width=2,dash="")=>
  `<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" stroke="${color}" stroke-linecap="round" stroke-width="${width}" stroke-dasharray="${dash||'none'}"/>`;
const rect=(x,y,w,h,color,r=0,other="")=>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}" ${other}/>`;
const dot=(x,y,r,color,other="")=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" ${other}/>`;
const path=(d,fill,stroke="none",w=1,other="")=>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${other}/>`;
const label=(x,y,txt,size=22,color=ink,anchor="middle",weight=600)=>
  `<text x="${x}" y="${y}" fill="${color}" text-anchor="${anchor}" font-weight="${weight}" font-size="${size}">${txt}</text>`;
const place=(x,y,shape,scale=1,angle=0)=>`<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">${shape}</g>`;
const many=(n,f)=>seq(n,f).join("");
const grad=(id,from,to)=>`<defs><linearGradient id="${id}" x2="0%" y2="100%"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs>`;
const sky=(from,to)=>grad("sky",from,to)+rect(0,0,800,440,"url(#sky)");
const track=(pts,color,width=4,dash="")=>pts.length<2?"":path("M"+pts.map(p=>p.join(",")).join(" L"),"none",color,width,`stroke-dasharray="${dash||'none'}"`);
function tree(x,y,k=1){
  return place(x,y,rect(-3,-18,6,18,"#885f44")+path("M0 -58L-17 -27H-10L-21 -12H21L10 -27H17Z","#19736b")+path("M0 -58L17 -27H10L21 -12H0Z","#125655"),k);
}
function bot(x,y,c=mint,k=1,tag=""){
  return place(x,y,dot(0,5,20,"#15374833")+rect(-17,-15,34,30,c,9,`stroke="${ink}" stroke-width="2"`)+rect(-13,-8,26,14,ink,6)+dot(-6,-1,2.8,snow)+dot(6,-1,2.8,snow)+line(0,-16,0,-22,ink,3)+dot(0,-23,4,c)+(tag?label(0,10,tag,14):""),k);
}
function mark(x,y,t,w=126,c=ink,text=snow){
  return rect(x-w/2,y-24,w,35,c,7)+label(x,y,t,18,text);
}
function cellsNear(i,w,h){
  return [i-w,i+1,i+w,i-1].map((v,k)=>v<0||v>=w*h||(k===1&&v%w===0)||(k===3&&i%w===0)?-1:v);
}
function route(start,goal,w,h,price){
  const prev=new Map(),cost=new Map([[start,0]]),queue=new Set([start]);
  while(queue.size){
    const i=best(queue,v=>-cost.get(v));
    queue.delete(i);
    if(i===goal)break;
    for(const j of cellsNear(i,w,h)){
      if(j<0)continue;
      const d=cost.get(i)+price(j);
      if(d<(cost.get(j)??Infinity)){cost.set(j,d);prev.set(j,i);queue.add(j);}
    }
  }
  if(!cost.has(goal))return [];
  const order=[];
  for(let j=goal;j!==start;j=prev.get(j))order.push(j);
  return order.reverse();
}
const pictograms=[
  "", "M5 14L3 12L8 9L12 9Q18 1 22 2Q22 8 15 13V17L11 21L10 17ZM3 21L7 17M15 8L16 7",
  "M3 16V11L6 5H18L21 11V19H17V16H7V19H3ZM4 11H20M7 13H8M16 13H17",
  "M8 3H21V21H3V3M3 9H9V15H15V9H21M14 3V6M9 15V21",
  "M2 4H22V20H2ZM12 5V19M3 9H6V15H3M21 9H18V15H21M12 9A3 3 0 1 1 11.9 9",
  "M4 17L3 4L10 6L16 3L21 6V20L15 17L9 20L4 17M9 20L10 6M16 3L15 17",
  "M3 21H14M5 20L8 9L14 4L19 9M16 9H22V14M16 9V14M12 20L9 10M7 8L10 10",
  "M9 16A3.5 3.5 0 1 1 8.99 15.9M22 16A3.5 3.5 0 1 1 21.99 15.9M5.5 16L10 8L14 16H5.5M14 16L17 9L19 16M17 9L15 5H19M8 8H12",
  "M8 6L2 12L8 18M16 6L22 12L16 18M14 3L10 21",
  "M8 3H16V18H8ZM12 18V22M12 6V7M12 10V11M12 14V15M4 6H8M16 6H20",
  "M5 7H19Q21 7 21 9V19H3V9Q3 7 5 7ZM12 7V2M10 2H14M8 12V14M16 12V14M3 12H1M21 12H23"
];
const icon=i=>`<svg viewBox="0 0 24 24" aria-hidden="true">${path(pictograms[i],"none","currentColor",1.9)}</svg>`;
