"use strict";

addLab(5,{
  name:"工具寻宝",bots:["多数票","算净收益"],unit:"净分",speed:700,
  goal:"在左岛或右岛找到宝箱。每件工具只能用一次，猜中得 10 分，再扣去查询费。",
  manual:"每次可以付费找一条线索，也能直接选岛。仪表只显示已收到的消息。没有查询机会时必须作答。",
  info:["按地图、向导、声呐的次序查到预算用完，再按多数决定。平票选左岛。",
        "枚举两处宝藏与三件工具的所有结果。每次按已知消息重算概率，再比较现在作答与继续查的期望净分。"],
  ask:"给向导和地图设同一条消息来源。哪种策略会为同一条信息付两次钱？",
  settings:[setting("queries","查询上限",[[1,"1 次"],[2,"2 次"],[3,"3 次"]],2),
    setting("copy","向导",[[0,"独立判断"],[1,"照抄地图"]]),
    setting("precision","声呐准确率",[[.6,"60%"],[.85,"85%"],[.96,"96%"]],1),
    setting("price","声呐费用",[[.2,"0.2 分"],[1.2,"1.2 分"],[3,"3 分"]],1)],
  build(c,seed){
    const r=random(seed),truth=+(r()>.5),acc=[.72,.78,c.precision],fees=[.35,.55,c.price];
    const toolNames=["地图","向导","声呐"],sides=["左岛","右岛"];
    const answers=acc.map(v=>r()<v?truth:1-truth);
    if(c.copy)answers[1]=answers[0];
    const possible=[];
    for(let x=0;x<16;x++){
      const where=x>>3,signals=[x&1,(x>>1)&1,(x>>2)&1];
      if(c.copy&&signals[0]!==signals[1])continue;
      let p=.5;
      signals.forEach((v,i)=>{if(i!==1||!c.copy)p*=v===where?acc[i]:1-acc[i];});
      possible.push({where,signals,p});
    }
    // 策略只读已付费的消息，不查看当局真相
    function worth(rows,unused,left){
      const weight=sum(rows.map(x=>x.p));
      if(!weight)return {score:0};
      const right=sum(rows.filter(x=>x.where===1).map(x=>x.p))/weight;
      const choices=[{a:3,score:10*(1-right)},{a:4,score:10*right}];
      if(left)for(const j of unused){
        let score=-fees[j];
        for(const v of [0,1]){
          const next=rows.filter(x=>x.signals[j]===v);
          if(next.length)score+=sum(next.map(x=>x.p))/weight*worth(next,unused.filter(k=>k!==j),left-1).score;
        }
        choices.push({a:j,score});
      }
      return best(choices,v=>v.score);
    }
    const start={t:0,seen:[-1,-1,-1],bill:0,note:"两座岛各有一半机会。每条线索可能指错方向。"};
    const score=s=>10*Number(!!s.win)-s.bill;
    return {
      start,score,limit:4,help:"地图准确率 72%，独立向导 78%。若照抄，向导的判断与地图始终相同。找对岛即达标。",
      actions:s=>[...toolNames.map((v,i)=>s.seen[i]===-1&&s.t<c.queries?v+" −"+fees[i]:null),...sides],
      pick(s,k){
        const unused=[0,1,2].filter(i=>s.seen[i]<0);
        if(k===1){
          if(s.t<c.queries)return unused[0];
          return 3+Number(sum(s.seen.map(x=>x<0?0:x===1?1:-1))>0);
        }
        const available=possible.filter(x=>s.seen.every((v,i)=>v<0||x.signals[i]===v));
        return worth(available,unused,c.queries-s.t).a;
      },
      step(s,a){
        if(a>=3){
          s.done=true;s.win=a-3===truth;
          s.note=`${s.win?"找到了！":"扑空了。"}宝箱在${sides[truth]}，这一局净得 ${score(s).toFixed(2)} 分。`;
        }else{
          s.seen[a]=answers[a];s.bill+=fees[a];
          s.note=`${toolNames[a]}指向${sides[answers[a]]}。${s.t+1===c.queries?"已经用完查询次数。":"还值得再买一条吗？"}`;
        }
      },
      stats:s=>[["已查",s.seen.filter(x=>x>=0).length+"/"+c.queries],["花费",s.bill.toFixed(2)],["净分",s.done?score(s).toFixed(2):"待揭晓"]],
      view(s){
        const island=(x,i)=>place(x,151,
          path("M-121 26Q-91 -66 -15 -44Q48 -90 113 -2Q157 69 34 83Q-92 96 -121 26Z","#4cabb1")+
          path("M-109 19Q-86 -60 -9 -34Q42 -79 102 -4Q134 60 34 71Q-88 86 -109 19Z","#f6d495")+
          path("M-86 3Q-61 -44 4 -27Q58 -50 81 8Q65 38 8 51Q-46 46 -86 3Z","#82c49d")+
          tree(-43,12,1.2)+tree(-16,-5,1)+tree(44,8,1.45)+
          (s.done&&truth===i?rect(-20,4,44,32,"#b74d2e",6,`stroke="${ink}" stroke-width="3"`)+
            rect(-19,6,42,11,amber,4)+rect(-5,13,13,12,"#ffed87",3):dot(0,20,17,ink)+label(0,28,s.done?"×":"?",24,snow))+
          mark(0,113,sides[i],108));
        return sky("#134f70","#147e8a")+
          many(70,i=>place(23+(i*47)%770,20+((i*119)%390),path("M0 0q7 -7 14 0t14 0","none","#8bd6d554",2)))+
          island(196,0)+island(604,1)+
          place(400,164,path("M-31 10H31L19 25H-20Z",snow)+line(0,10,0,-45,snow,3)+path("M-5 -41L-27 2H-5Z",amber)+path("M5 -37L27 3H5Z",coral))+
          many(3,i=>place(152+248*i,352,
            rect(-111,-39,222,103,"#10324b",12)+label(-85,1,toolNames[i],21,snow,"start")+
            label(85,1,fees[i]+" 分",18,amber,"end")+
            label(0,41,s.seen[i]<0?"未查询":sides[s.seen[i]],22,s.seen[i]<0?"#b2c8d4":mint)));
      }
    };
  }
});

addLab(6,{
  name:"桌面绕障",bots:["对准物体","留出余量"],unit:"得分",
  goal:"夹爪每拍向右走一列。绕开红色杯子，在第九拍选合适的抓法取出零件。",
  manual:"每拍可以沿前进方向偏上、直行或偏下。末端碰到杯子立即失败。关节从上方越过桌面，不参与碰撞。",
  info:["忽略障碍，只让夹爪逐步靠近零件所在的行。能侧抓时优先侧抓。",
        "从当前实际位置向后枚举可达点，排除会碰杯的线段。每拍按新位置重新规划，未来的误差按零处理。"],
  settings:[setting("cups","障碍数量",[[1,"1 个"],[2,"2 个"],[3,"3 个"]],1),
    setting("noise","运动误差",[[0,"无"],[10,"±10"],[22,"±22"]],1),
    setting("margin","预留距离",[[0,"0"],[9,"9"],[18,"18"]],1),
    setting("grip","零件周围",[[0,"开阔"],[1,"狭窄"]])],
  keys:{ArrowUp:0,ArrowRight:1,ArrowDown:2},
  ask:"误差增大时，预留距离越多越好吗？哪条通道会被保守的规划器放弃？",
  build(c,seed){
    const rnd=random(seed),goalY=[160,220,280][Math.floor(rnd()*3)],step=60;
    const cups=seq(c.cups,i=>[[310,220+Math.floor(rnd()*81)-40],
        [546,170+Math.floor(rnd()*110)],[423,rnd()<.5?104:336]][i]);
    const tape=seq(8,()=>Math.round(c.noise*(2*rnd()-1)));
    const xAt=t=>80+80*Math.min(t,8);
    const nextY=(y,a,noise)=>clamp(y+(a-1)*step+noise,52,358);
    function clearance(t,y,ny){
      // 末端沿线段移动。杯半径 28，夹爪半径 14。
      const dx=80,dy=ny-y;
      return Math.min(...cups.map(([cx,cy])=>{
        const u=clamp(((cx-xAt(t))*dx+(cy-y)*dy)/(dx*dx+dy*dy),0,1);
        return Math.hypot(cx-xAt(t)-u*dx,cy-y-u*dy)-42;
      }));
    }
    function choosePath(s){
      const cache=new Map();
      function plan(t,y){
        if(t===8)return {value:Math.abs(y-goalY)<=(c.grip?19:42)?100:-Math.abs(y-goalY)};
        const key=t*500+y;
        if(cache.has(key))return cache.get(key);
        const options=[1,0,2].map(a=>{
          const ny=nextY(y,a,0),space=clearance(t,y,ny);
          const value=space<=c.margin?-500+space:plan(t+1,ny).value-Math.abs(ny-y)*.02;
          return {a,value};
        });
        const chosen=best(options,o=>o.value);
        cache.set(key,chosen);
        return chosen;
      }
      return plan(s.t,s.y).a;
    }
    return {
      start:{t:0,y:220,travel:0,note:"白色虚线指向零件所在行。夹爪移动途中也可能碰杯。"},
      limit:9,actions:s=>s.t>=8?["顶抓","侧抓"]:["右上","直行","右下"],
      help:"每步横移 80，主动纵移 60，另加运动误差。顶抓允许偏差 19。侧抓允许 42，但狭窄时禁用。成功加 100，纵向位移每 10 扣 1。",
      score:s=>(s.win?100:0)-s.travel/10,
      pick(s,k){
        if(s.t===8)return c.grip?0:1;
        return k===1?best([1,0,2],a=>-Math.abs(nextY(s.y,a,0)-goalY)):choosePath(s);
      },
      step(s,a){
        if(s.t===8){
          s.done=true;
          s.win=!(a===1&&c.grip)&&Math.abs(s.y-goalY)<=(a===0?19:42);
          s.note=s.win?"抓到了零件！回看哪一拍给误差留了余量。":a===1&&c.grip?"侧面有挡板。改用顶抓需要更精确地对准。":"超出抓取范围。回到前一列再调整一次。";
          return;
        }
        const y=nextY(s.y,a,tape[s.t]),gap=clearance(s.t,s.y,y);
        s.travel+=Math.abs(y-s.y);s.y=y;
        if(gap<=0){s.done=true;s.note="运动途中碰到了杯子。别只看两个端点。";}
        else s.note=s.t===7?`已对齐最后一列。纵向相差 ${Math.abs(y-goalY)}，${c.grip?"侧面有挡板。":"周围开阔。"}`:
          `本拍运动误差 ${tape[s.t]}。最近通过杯边时还剩 ${gap.toFixed(1)}。`;
      },
      stats:s=>[["列",Math.min(8,s.t)+"/8"],["纵向偏差",Math.abs(s.y-goalY)],["累计纵移",s.travel],["余量",c.margin]],
      view(s,hist){
        // 滑台跟随夹爪横移，伸缩臂朝向目标
        const x=xAt(s.t),y=s.y,base=400+.55*(x-400);
        const jx=(base+x)/2,jy=(410+y)/2;
        const arm=(thick,fill)=>line(base,410,jx,jy,fill,thick)+line(jx,jy,x,y,fill,.64*thick);
        return rect(0,0,800,440,"#c5dbd9")+
          many(9,i=>line(xAt(i),25,xAt(i),383,"#afc8c9",2))+
          many(6,i=>line(26,40+60*i,775,40+60*i,"#afc8c9",2))+
          line(29,goalY,774,goalY,snow,3,"6 8")+
          rect(699,goalY-21,42,42,amber,6,`stroke="${ink}" stroke-width="2"`)+
          (c.grip?rect(748,goalY-45,9,90,ink):"")+label(720,goalY-36,"零件",19)+
          cups.map(([u,v])=>dot(u,v,42+c.margin,"#ec79531b",'stroke="#bf5b39" stroke-dasharray="4 5"')+
            dot(u,v,28,coral,'stroke="#973f25" stroke-width="3"')+dot(u,v,18,"#ba462b")).join("")+
          track(hist.map(e=>[xAt(e.t),e.y]),"#157469",5,"6 8")+
          line(46,410,758,410,"#6f9aa5",10)+line(46,410,758,410,ink,2)+arm(22,"#1d45608a")+arm(9,"#eff9f8ba")+
          dot(jx,jy,14,ink)+dot(jx,jy,7,snow)+dot(base,410,27,ink)+dot(base,410,16,"#67939e")+
          dot(x,y,14,s.win?amber:mint,`stroke="${ink}" stroke-width="3"`)+
          place(x,y,path("M-5 -8L-9 3L-4 7M5 -8L9 3L4 7","none",ink,3));
      }
    };
  }
});

const patchModels=new Map();
function clampPatch(i,x){return clamp(x,Math.floor(i/2),8+i%2);}
function plausible(mask,x,target){
  return seq(4).reduce((left,i)=>left+((mask&(1<<i))&&clampPatch(i,x)===clampPatch(target,x)?1<<i:0),0);
}
function learnTester(c){
  const key=[c.budget,c.fee,c.check].join("/");
  if(patchModels.has(key))return patchModels.get(key);
  const rnd=random(2516),states=new Map();
  function row(mask,n){
    const id=mask*4+n;
    if(!states.has(id))states.set(id,Array(7).fill(0));
    return states.get(id);
  }
  const allowed=n=>n?[0,1,2,3,4,5,6]:[3,4,5,6];
  const greedy=(mask,n)=>best(allowed(n),i=>row(mask,n)[i]);
  for(let ep=0;ep<9000;ep++){
    let mask=15,n=c.budget;
    const target=Math.floor(rnd()*4);
    while(true){
      const legal=allowed(n);
      const a=rnd()<.4?legal[Math.floor(rnd()*legal.length)]:greedy(mask,n);
      const q=row(mask,n);
      if(a>=3){
        const reward=(c.check===0||a-3===target)?10:0;
        q[a]+=.07*(reward-q[a]);
        break;
      }
      const next=plausible(mask,[4,-2,12][a],target);
      const targetQ=-c.fee+row(next,n-1)[greedy(next,n-1)];
      q[a]+=.07*(targetQ-q[a]);
      n--;mask=next;
    }
  }
  patchModels.set(key,greedy);
  return greedy;
}

addLab(8,{
  name:"修复小程序",bots:["固定流程","学习策略"],unit:"净分",speed:680,
  goal:"确定计费程序的上下限。提交一次，隐藏验收全过得 10 分，每次诊断扣费。",
  manual:"可以先问几个输入的正确输出，再从四个候选中选择。公开样例 4 对四种程序都成立。",
  info:["总是先测 −2，再测 12，次数不足时提交仍可能成立的第一项。",
        "用独立的 9000 个训练任务做表格 Q 学习。诊断员根据候选集合决定何时提交，执行员依交接记录选补丁。"],
  ask:"训练考核只看公开示例，为什么会学出立刻提交的策略？改用隐藏考核后，交接不完整又会怎样？",
  settings:[setting("budget","诊断上限",[[1,"1 次"],[2,"2 次"],[3,"3 次"]],1),
    setting("fee","单次费用",[[.5,"0.5 分"],[2,"2 分"],[5,"5 分"]]),
    setting("check","训练考核",[[1,"完整边界"],[0,"只看 4"]]),
    setting("share","自动交接",[[1,"传完整记录"],[0,"只传末条"]])],
  build(c,seed){
    const goal=Math.floor(random(seed)()*4);
    const probes=[4,-2,12],patches=seq(4,i=>`[${Math.floor(i/2)}, ${8+i%2}]`);
    const tests=["测试 4","测试 −2","测试 12"];
    const policy=learnTester(c);
    const start={t:0,mask:15,records:[],note:"输入小于下限就返回下限，高于上限就返回上限。哪次测试能排除两个候选？"};
    return {
      start,limit:c.budget+1,
      score:s=>10*Number(s.win)-c.fee*s.records.length,
      help:"交接设置只影响自动提交。截短时，执行员只按末条记录选首个相容补丁。训练假设交接完整，最终都用真实边界验收。",
      actions:s=>[...tests.map(t=>s.records.length<c.budget?t:null),...patches],
      pick(s,k){
        const n=c.budget-s.records.length;
        if(k===1&&n>0&&s.records.length<2)return 1+s.records.length;
        const a=k===2?policy(s.mask,n):3;
        if(a<3)return a;
        if(c.share&&k===2)return a;
        const last=s.records.at(-1);
        const mask=!c.share&&last?last.mask:s.mask;
        return 3+seq(4).find(i=>mask&(1<<i));
      },
      step(s,a){
        if(a<3){
          const mask=plausible(15,probes[a],goal),out=clampPatch(goal,probes[a]);
          s.mask&=mask;
          s.records.push({input:probes[a],out,mask});
          s.note=`输入 ${probes[a]} 时应输出 ${out}。诊断员还保留 ${seq(4).filter(i=>s.mask&(1<<i)).length} 项。`;
        }else{
          s.pick=a-3;s.done=true;s.win=goal===s.pick;
          const failure=[-5,0,1,5,8,9,15].find(x=>clampPatch(s.pick,x)!==clampPatch(goal,x));
          s.note=s.win?`补丁 ${patches[goal]} 通过了全部验收。`:
            `输入 ${failure} 应返回 ${clampPatch(goal,failure)}，你的版本返回 ${clampPatch(s.pick,failure)}。正确区间是 ${patches[goal]}。`;
        }
      },
      stats:s=>[["查询次数",s.records.length],["已花费",(s.records.length*c.fee).toFixed(1)],["隐藏验收",s.done?(s.win?"通过":"失败"):"待提交"]],
      view(s){
        return rect(0,0,800,440,"#193748")+
          rect(32,33,736,75,"#25485a",8)+many(3,i=>dot(57+i*21,70,6,[coral,amber,mint][i]))+
          label(147,78,"收费金额  =  限制到区间 ( 输入, 下限, 上限 )",22,snow,"start")+
          label(50,159,"诊断员的记录",21,mint,"start")+label(449,159,"候选补丁",21,mint,"start")+
          label(50,204,"公开示例    4     →    4",21,snow,"start")+
          many(3,i=>label(50,253+47*i,s.records[i]?`查询 ${i+1}      ${s.records[i].input}     →    ${s.records[i].out}`:
            i<c.budget?"· · · · · · · · · · · · · · · · · ·":"",20,s.records[i]?snow:"#76909c","start"))+
          many(4,i=>rect(439,180+i*56,317,46,s.pick===i?(s.win?mint:coral):"#25485a",6)+
            label(465,211+i*56,patches[i],22,s.pick===i?ink:snow,"start")+
            label(726,211+i*56,s.pick===i?"已提交":(s.mask&(1<<i)?"相容":"排除"),19,s.pick===i?ink:(s.mask&(1<<i)?amber:"#bdd3d7"),"end"));
      }
    };
  }
});
