"use strict";

addLab(3,{
  name:"会变化的迷宫",bots:["只看眼前","记住地图"],unit:"代价",lower:true,speed:360,
  goal:"从左侧到达旗帜。避开尖刺和周期闸门，在 36 拍内找到出口。",
  manual:"每次走一格。闸门只在进入时检查，撞墙或等待也计时。数字键或方向键移动。",
  info:["只使用这一拍看见的障碍。未知格按可通行估算，每次都重求最短路。",
        "把走过的地方和见过的墙记在地图上。闸门会变化，每拍只信当前可见的灯。"],
  ask:"给直路加一堵墙，保留一条回头路。哪种视野下，记忆能消除来回打转的现象？",
  settings:[setting("vision","视野半径",[[1,"1 格"],[2,"2 格"],[16,"全图"]],1),
    setting("period","闸门换向",[[2,"每 2 拍"],[4,"每 4 拍"],[0,"一直通行"]],1),
    setting("hazard","尖刺代价",[[0,"无损失"],[3,"多付 3"],[8,"多付 8"]],1),
    setting("brush","编辑地图",[[0,"关闭"],[1,"点击画墙"],[2,"点击放尖刺"]])],
  keys:{ArrowRight:0,ArrowDown:1,ArrowLeft:2,ArrowUp:3},
  edit(c,i,env){
    if(!c.brush||[22,27,32].includes(i))return false;
    if(!c.edits)c.edits={};
    c.edits[i]=env.tiles[i]===c.brush?0:c.brush;
    return true;
  },
  build(c,seed){
    const rnd=random(seed),w=11,h=6,goal=32,gate=27;
    const tiles=seq(w*h,i=>{
      const r=rnd();
      if([22,27,32].includes(i))return 0;
      if(c.edits?.[i]!==undefined)return c.edits[i];
      // 留出最下方和两侧的一条绕行路
      if(i%w===0||i%w===10||i>=55)return 0;
      return r<.21?1:r<.32?2:0;
    });
    const start={pos:22,t:0,cost:0,hits:0,known:{},note:"虚线格还没看见。绿色闸门可通行，尖刺会增加代价。"};
    const canPass=t=>!c.period||Math.floor(t/c.period)%2===1;
    const near=(s,i)=>Math.abs(s.pos%w-i%w)+Math.abs(Math.floor(s.pos/w)-Math.floor(i/w))<=c.vision;
    function observe(s){
      tiles.forEach((v,i)=>{if(near(s,i))s.known[i]=v;});
    }
    observe(start);
    const point=i=>[80+(i%w)*64,75+Math.floor(i/w)*61];
    const names=["向右","向下","向左","向上","等一拍"];
    return {
      start,tiles,limit:36,actions:()=>names,score:s=>s.cost+(s.win?0:40),
      help:c.brush?"编辑时显示底图，再点同一格清除。起点、出口、闸门固定。切回关闭后按设定视野游玩。":"每拍付 1，未到达另付 40。打开编辑就能布置关卡，换关保留手改的格子。策略看不到遮挡区的底图。",
      pick(s,k){
        const adjacent=cellsNear(s.pos,w,h);
        const plan=route(s.pos,goal,w,h,i=>{
          const v=k===1&&!near(s,i)?undefined:s.known[i];
          if(v===1)return Infinity;
          if(i===gate&&near(s,i)&&!canPass(s.t))return 1+c.period-s.t%c.period;
          return 1+(v===2?c.hazard:0);
        });
        if(!plan.length||plan[0]===gate&&!canPass(s.t))return 4;
        return [1,2,3,0].indexOf(adjacent.indexOf(plan[0]));
      },
      step(s,a){
        const next=cellsNear(s.pos,w,h)[[1,2,3,0][a]];
        s.cost++;
        if(a===4)s.note="等待一拍。留意闸门现在的颜色。";
        else if(next<0||tiles[next]===1)s.note="撞上了墙，留在原地。";
        else if(next===gate&&!canPass(s.t))s.note="闸门关着。等一拍还是绕路？";
        else{
          s.pos=next;s.note="又看清了几格。沿直路走还是绕开障碍？";
          if(tiles[next]===2){s.cost+=c.hazard;s.hits++;s.note=`踩到尖刺，多付 ${c.hazard}。`;}
          if(next===goal){s.done=true;s.win=true;s.note=`已到达。共走 ${s.t+1} 拍，踩到 ${s.hits} 次尖刺。`;}
        }
        observe(s);
      },
      stats:s=>[["已用",s.t+"/36"],["看过",Object.keys(s.known).length+" 格"],["尖刺",s.hits+" 次"],["总代价",s.cost+(s.done&&!s.win?40:0)]],
      view(s,hist){
        const grid=many(w*h,i=>{
          const sight=near(s,i), memory=i in s.known, known=sight||memory||c.brush;
          let tile=rect(-30,-28,60,56,known?(sight||c.brush?"#9ad7c1":"#598b87"):"#284d60",5);
          if(!known)tile+=rect(-24,-22,48,44,"none",4,'stroke="#527180" stroke-dasharray="4 6"');
          if(known&&tiles[i]===1)tile+=rect(-30,-28,60,56,"#0e2d43",5)+rect(-29,-29,58,45,"#44647a",5)+
            line(-22,-22,22,-22,"#738d9b",2);
          if(known&&tiles[i]===2)tile+=many(3,j=>place(j*13-13,0,path("M-8 9L0 -12L8 9Z","#f75f43",ink,2)));
          if(i===gate&&known)tile+=many(3,j=>rect(-20+15*j,-26,10,52,sight||c.brush?(canPass(s.t)?"#26a775":coral):"#9bafa8",3));
          if(i===goal)tile+=line(-9,15,-9,-19,snow,4)+path("M-8 -20L18 -13L-8 -4Z",amber);
          if(i===22)tile+=dot(0,0,14,"none",'stroke="white" stroke-width="3"');
          if(c.brush)tile+=rect(-30,-28,60,56,"transparent",2,`data-cell="${i}"`);
          return place(...point(i),tile);
        });
        return rect(0,0,800,440,"#15374b")+grid+
          (c.brush?"":track(hist.map(v=>point(v.pos)),"#f0b846",5,"7 8"))+
          bot(...point(s.pos),amber,1)+label(49,30,c.brush?"编辑中 · 点击同类标记即可擦除":"北 ↑",17,snow,"start")+
          label(750,30,"出口在右侧 ⚑",17,snow,"end");
      }
    };
  }
});

addLab(4,{
  name:"双人传球",bots:["固定战术","自博弈"],unit:"进球",speed:630,
  goal:"每拍打一轮配合，连续挑战三支守门队。每队四球，十二次进攻打进六球就达标。",
  manual:"选择传左翼、自己射或传右翼。门将先封一路，同时揭晓。上一球的防守方向可以透露对手的习惯。",
  info:["总是执行你在战术栏指定的打法。被盯住也不变招。",
    "射手和门将在训练场反复对战。双方针对对手过去的出招频率做最佳回应，比赛时从历代射手中等概率抽一位。"],
  settings:[setting("fixed","固定战术",[[0,"传左翼"],[1,"自己射"],[2,"传右翼"]]),
    setting("skill","队员专长",[[0,"均衡"],[1,"强中锋"],[2,"强双翼"]]),
    setting("rounds","自博弈轮数",[[1,"1"],[6,"6"],[60,"60"]],2),
    setting("adaptive","末队记忆",[[1,"上一球"],[4,"近四球"],[8,"近八球"]],1)],
  ask:"只练克制上一位门将的打法，能打完整个联赛吗？保留更多代的射手再试。",
  build(c,seed){
    const rand=random(seed), dice=seq(12,()=>[rand(),rand()]), phase=Math.floor(rand()*3);
    const precision=[[.82,.82,.82],[.56,.97,.56],[.92,.52,.92]][c.skill];
    const moves=[0,1,2],offense=[1,1,1],defense=[1,1,1],team=[];
    // 两边同时根据过去的统计做回应，防守方最想挡住预计得分最多的方向
    for(let t=0;t<c.rounds;t++){
      const kick=best(moves,a=>precision[a]*(sum(defense)-defense[a]));
      const block=best(moves,a=>precision[a]*offense[a]);
      offense[kick]++;defense[block]++;team.push(kick);
    }
    const freq=moves.map(a=>team.filter(v=>v===a).length);
    const actions=["传左翼","自己射","传右翼"];
    const clubs=["守中队","轮换队","跟招队"];
    const start={t:0,goals:0,history:[],shots:[0,0,0],last:1,guard:1,note:"第一场对守中队。中锋与两翼的空门命中率见草地。"};
    return {
      start,limit:12,actions:()=>actions,score:s=>s.goals,
      help:`训练阵容中，左、中、右射手各有 ${freq.join("、")} 位。守中队固定守中，轮换队顺次换位，跟招队盯最近最常射的一路。`,
      pick(s,k){return k===1?c.fixed:team[Math.floor(dice[s.t][1]*team.length)];},
      step(s,a){
        const round=Math.floor(s.t/4), seen=s.history.slice(-c.adaptive);
        const guard=round===0?1:round===1?(s.t+phase)%3:best(moves,i=>seen.filter(v=>v===i).length);
        s.history.push(a);s.last=a;s.guard=guard;
        const goal=guard!==a&&dice[s.t][0]<precision[a];
        s.goals+=+goal;s.shots[round]+=+goal;
        s.note=`${clubs[round]}守${["左","中","右"][guard]}，${actions[a]}${goal?"进球！":guard===a?"被扑出。":"打偏了。"}`;
        if(s.t===11){
          s.done=true;s.win=s.goals>=6;
          s.note+=s.win?"联赛达标！":"联赛结束。试试换掉对手最熟悉的一招。";
        }else if(s.t%4===3)s.note+=`下一场对${clubs[round+1]}。`;
      },
      stats:s=>[["第几球",s.t+"/12"],...s.shots.map((x,i)=>[clubs[i],x+" 球"])],
      view(s){
        const pos=[230,400,570],guard=pos[s.guard];
        const teamShape=pos.map((x,i)=>place(x,275+(i===1?28:0),
          dot(0,0,26,"#133c51")+dot(0,0,21,i===1?amber:snow)+label(0,6,["左","中","右"][i],18)+
          label(0,53,Math.round(precision[i]*100)+"%",20,snow))).join("");
        return rect(0,0,800,440,"#217669")+
          many(10,i=>rect(i*80,0,40,440,"#27806e"))+
          rect(86,66,628,332,"none",0,'stroke="#b9e3d9" stroke-width="3"')+
          rect(174,70,452,112,"none",0,'stroke="#b9e3d9" stroke-width="3"')+
          path("M325 182Q400 266 475 182","none","#b9e3d9",3)+
          rect(212,16,376,53,"#163544",3,'stroke="#e1f6ee" stroke-width="6"')+
          many(19,i=>line(220+20*i,19,220+20*i,66,"#93bbbd",1))+
          many(3,i=>line(217,28+i*15,584,28+i*15,"#93bbbd",1))+
          many(3,i=>dot(pos[i],136,7,"#fcf6dd"))+
          (s.t?track([[400,300],[pos[s.last],277],[pos[s.last],78]],amber,4,"8 8"):"")+
          bot(guard,97,coral,1.35)+teamShape+
          dot(s.t?pos[s.last]:425,s.t?122:288,10,snow,`stroke="${ink}" stroke-width="4"`)+
          mark(400,407,`${s.done?"全场结束":"下一球对"+clubs[Math.floor(s.t/4)]}   ${s.goals} 球`,236);
      }
    };
  }
});
