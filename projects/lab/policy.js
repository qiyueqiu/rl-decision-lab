"use strict";
// 只列出行动当时能够取得的量。每行给出显示名、初始阈值、读数方法。
const readings=[
  [],
  [["下降速率",6,s=>s.v],["高度",25,s=>s.h],["剩余燃料",4,s=>s.f],["排队的点火指令",1,s=>s.p]],
  [["速度",3,s=>s.v],["侧滑格数",1,s=>s.slide],["已过路段",24,s=>s.x]],
  [["当前行（从 0 起）",2,s=>Math.floor(s.pos/11)],["当前列（从 0 起）",4,s=>s.pos%11],
    ["已踩到的尖刺",1,s=>s.hits],["走过的拍数",12,s=>s.t]],
  [["上次门将位置",1,s=>s.t?s.guard:-1],["进球数",3,s=>s.goals],["已踢球数",4,s=>s.t]],
  [["已用查询次数",2,s=>s.t],["右岛票数",1,s=>s.seen.filter(v=>v===1).length],
    ["左岛票数",1,s=>s.seen.filter(v=>v===0).length],["已经花费",1,s=>s.bill]],
  [["纵向位置（向下增大）",220,s=>s.y],["已移列数",4,s=>s.t],["累计纵移",120,s=>s.travel]],
  [["A 站库存",3,s=>s.x],["B 站库存",3,s=>6-s.x-Math.abs(s.u)],
    ["上单方向与数量",1,s=>s.u],["已过时段",4,s=>s.t]],
  [["已运行测试数",1,s=>s.t],["剩余候选数",2,s=>seq(4).filter(i=>s.mask&(1<<i)).length]],
  [["东口干道队长",3,s=>s.q[1]],["西口支路队长",2,s=>s.q[2]],["公交已到站",1,s=>+!!s.arrival],["已过拍数",5,s=>s.t]],
  [["搬运车电量",5,s=>s.battery],["已知待取数量",1,s=>s.targets.length],
    ["车上样品数",1,s=>s.cargo.length],["尚未送达的消息",3,s=>s.queue.length]]
];
// 负数表示沿用指定自动策略。直接动作在这一拍不可用时回退到第二种策略。
function playRule(world,id,s,recipe){
  const hit=readings[id][recipe.read][2](s)>=recipe.threshold;
  const option=hit?recipe.yes:recipe.no;
  if(option<0)return {a:world.pick(s,-option),by:-option};
  if(!world.actions(s)[option])return {a:world.pick(s,2),by:2};
  return {a:option,by:0};
}
function runRule(world,id,recipe){
  const trail=[structuredClone(world.start)];
  while(!trail.at(-1).done){
    const s=trail.at(-1),choice=playRule(world,id,s,recipe);
    trail.push(moved(world,s,choice.a,choice.by));
  }
  return trail;
}
function setupRecipe(){
  const suggestions=[[0,0],[1,0],[0,2],[-2,-1],[2,0],[-2,0],[-2,-1],[1,3],[-2,1],[2,3],[1,2]];
  const actions=number===6?["右上 / 顶抓","直行 / 侧抓","右下 / 自动抓"]:env.actions(env.start);
  const choices=[...lab.bots.map((text,i)=>[-i-1,text]),...actions.map((text,i)=>[i,text])];
  $("sense").innerHTML=readings[number].map(([key],i)=>`<option value="${i}">${key}</option>`).join("");
  $("threshold").value=readings[number][0][1];
  for(const [i,name] of ["yes","no"].entries()){
    $(name).innerHTML=choices.map(([k,text])=>`<option value="${k}">${text}</option>`).join("");
    $(name).value=suggestions[number][i];
  }
  $("customNotes").textContent=[
    "","指令读数为 1 表示有待执行的点火指令。","速度以档位表示。","行从上到下，列从左到右编号。",
    "左、中、右分别为 0、1、2。尚未开球时为 −1。","工具用过后不能重复查询。",
    "抓取时启用斜线后的动作。","上单正数送 A，负数送 B。首次手动派车或选择屏幕策略收日费。",
    "直接测试和提交用诊断员的完整记录，不会自动补全错误的补丁。","已到站记为 1，未到为 0。","观测值只含调度台已接收的消息。"
  ][number]+" 若动作不可用，改用"+lab.bots[1]+"。";
  $("recipe").open=false;
  $("include").checked=false;
  readRecipe();
}
function readRecipe(){
  const n=$("threshold").valueAsNumber;
  recipe={read:+$("sense").value,threshold:Number.isFinite(n)?n:0,yes:+$("yes").value,no:+$("no").value};
}
function recipeNote(s){
  const val=readings[number][recipe.read][2](s);
  const field=val>=recipe.threshold?"yes":"no";
  return `${readings[number][recipe.read][0]}为 ${+val.toFixed(3)}，${field==="yes"?"达到":"低于"} ${recipe.threshold}，选“${$(field).selectedOptions[0].textContent}”。`;
}
