"use strict";
(() => {
  const one=selector=>document.querySelector(selector);
  const all=selector=>Array.from(document.querySelectorAll(selector));
  const root=document.documentElement.dataset.base;
  const dialog=one("#search"), query=one("#query");
  const normal=s=>s.toLowerCase().replace(/[\s.、\-·_第章]+/g,"");
  function matches(){
    const parts=query.value.trim().split(/\s+/).map(normal);
    const rows=window.bookIndex.filter(item=>parts.every(p=>normal(item.join(" ")).includes(p)));
    one(".match").textContent=rows.length?"找到 "+rows.length+" 项 · 按回车打开首项":"没有找到相关章节，请试试算法名或减少关键词。";
    const wrap=one(".matches");
    wrap.replaceChildren();
    for(const [title,link,hint] of rows){
      const a=document.createElement("a");
      a.href=root+link;
      a.textContent=title;
      if(hint){
        const line=document.createElement("small");
        line.textContent=hint;
        a.append(line);
      }
      wrap.append(a);
    }
    wrap.scrollTop=0;
  }
  query.addEventListener("input",matches);
  query.addEventListener("keydown",ev=>{
    if(ev.isComposing)return;
    if(ev.key==="Enter"){
      ev.preventDefault();
      one(".matches a")?.click();
    }
    if(ev.key==="ArrowDown"){
      ev.preventDefault();
      one(".matches a")?.focus();
    }
  });
  one(".matches").addEventListener("keydown",ev=>{
    if(!["ArrowDown","ArrowUp"].includes(ev.key))return;
    ev.preventDefault();
    (ev.key==="ArrowDown"?ev.target.nextElementSibling:ev.target.previousElementSibling||query)?.focus();
  });
  function find(){
    closeTree();
    matches();
    dialog.showModal();
    query.focus();
    query.select();
  }
  one("#find").addEventListener("click",find);
  document.addEventListener("keydown",ev=>{
    if((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==="k"){
      ev.preventDefault();
      if(!one("dialog[open]"))find();
    }
    if(ev.key==="Escape"&&one("body.drawer"))closeTree();
  });
  for(const d of all("dialog")) d.addEventListener("click",ev=>{
    if(ev.target!==d)return;
    const r=d.getBoundingClientRect();
    if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)d.close();
  });
  const chapter=one(".chapter");
  try {
    const key="rl-reader/latest";
    if (chapter) localStorage.setItem(key,chapter.dataset.page);
    const recent=window.bookIndex.find(row=>row[1]===localStorage.getItem(key));
    if(recent&&one("#resume")){
      const link=one("#resume");
      link.hidden=false;
      link.href=root+recent[1];
      link.textContent="继续读　"+recent[0]+" →";
    }
  }catch{ /* 阅读不依赖本地存储。 */ }
  const panel=one("#panel");
  function closeTree(){
    if(!panel||!document.body.classList.contains("drawer"))return;
    document.body.classList.remove("drawer");
    one("#veil").hidden=true;
    one("#open").setAttribute("aria-expanded","false");
    one("#open").focus();
  }
  function center(){
    const link=one(".tree [aria-current]");
    if(link)panel.scrollTop+=link.getBoundingClientRect().top-panel.getBoundingClientRect().top-panel.clientHeight*.4;
  }
  if (panel){
    center();
    one("#open").addEventListener("click",()=>{
      document.body.classList.add("drawer");
      one("#veil").hidden=false;
      one("#open").setAttribute("aria-expanded","true");
      one("#shut").focus();
      center();
    });
    one("#shut").addEventListener("click",closeTree);
    one("#veil").addEventListener("click",closeTree);
    panel.addEventListener("keydown",ev=>{
      if(!document.body.classList.contains("drawer")||ev.key!=="Tab")return;
      const focus=all("#panel button,#panel summary,#panel a").filter(el=>el.getClientRects().length);
      if(!ev.shiftKey&&ev.target===focus.at(-1)){ev.preventDefault();focus[0].focus();}
      if(ev.shiftKey&&ev.target===focus[0]){ev.preventDefault();focus.at(-1).focus();}
    });
    window.matchMedia("(max-width:880px)").addEventListener("change",closeTree);
  }
  for(const btn of all("button.copy")){
    btn.addEventListener("click",async()=>{
      const el=btn.parentElement.querySelector("code");
      try{await navigator.clipboard.writeText(el.textContent);btn.textContent="已复制";}
      catch{
        const range=document.createRange();
        range.selectNodeContents(el);
        const sel=window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        btn.textContent="已选中，请复制";
      }
      setTimeout(()=>btn.textContent="复制",2200);
    });
  }
  for(const btn of all(".picture")){
    btn.addEventListener("click",()=>{
      const image=btn.querySelector("img");
      const dest=one("#zoom img");
      dest.src=image.src;
      dest.alt=image.alt;
      one("#zoom").showModal();
    });
  }
  function hash(){
    let el;
    try{el=document.getElementById(decodeURIComponent(location.hash.slice(1)));}catch{return;}
    if(!el)return;
    let reveal=false;
    for(let p=el.parentElement;p;p=p.parentElement){
      if(p.tagName==="DETAILS"&&!p.open){p.open=true;reveal=true;}
    }
    if(reveal)el.scrollIntoView();
  }
  hash();
  window.addEventListener("hashchange",hash);
  const toc=all(".toc nav a");
  const sections=toc.map(a=>document.getElementById(decodeURIComponent(a.hash.slice(1))));
  function position(){
    const h=document.documentElement.scrollHeight-innerHeight;
    one("#progress").style.transform="scaleX("+Math.min(1,Math.max(0,scrollY/(h||1)))+")";
    const active=sections.findLastIndex(el=>el&&el.getBoundingClientRect().top<140);
    toc.forEach((el,i)=>el.classList.toggle("now",i===active));
  }
  let dirty=false;
  function update(){
    if(dirty)return;
    dirty=true;
    requestAnimationFrame(()=>{position();dirty=false;});
  }
  position();
  window.addEventListener("scroll",update,{passive:true});
  window.addEventListener("resize",update);
  window.addEventListener("load",update);
})();

// 每次打开时只在本页打乱题目，展开依据以后才显示章名。
(() => {
  const get=id=>document.getElementById(id);
  if(!get("pick"))return;
  const deck=Array.from(document.querySelectorAll("#current .task"));
  const shuffle=()=>{
    for(let i=deck.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [deck[i],deck[j]]=[deck[j],deck[i]];
    }
  };
  let index=0;
  const reveal=get("reveal");
  const display=()=>{
    const card=deck[index];
    card.hidden=false;
    card.querySelector(".key").hidden=true;
    get("deck").textContent="本轮 "+(index+1)+" / "+deck.length;
    reveal.setAttribute("aria-expanded","false");
    reveal.textContent="核对思路";
    get("again").textContent=index===deck.length-1?"再来一轮 ↻":"换一道 →";
  };
  get("again").addEventListener("click",()=>{
    const old=deck[index];
    old.hidden=true;
    index=(index+1)%deck.length;
    if(index===0){
      shuffle();
      if(old===deck[0])[deck[0],deck[1]]=[deck[1],deck[0]];
    }
    display();
    if(get("pick").getBoundingClientRect().top<70)get("pick").scrollIntoView();
  });
  reveal.addEventListener("click",()=>{
    const key=deck[index].querySelector(".key");
    key.hidden=!key.hidden;
    reveal.textContent=key.hidden?"核对思路":"收起依据";
    reveal.setAttribute("aria-expanded",String(!key.hidden));
  });
  shuffle();
  display();
  get("pick").hidden=false;
})();
