"use strict";
// 两站库存共六辆，z 的符号是实际去向，u 的符号是调度员上次下单的方向。
function allowedOrders(x,u){
  return [-2,-1,0,1,2].filter(a=>a>=-x&&a<=6-x-Math.abs(u));
}
function dispatchBike(x,z,a,da,db){
  const A=x+Math.min(0,a)+Math.max(0,z);
  const B=6-A-Math.abs(a);
  const useA=Math.min(A,da),useB=Math.min(B,db);
  return [A-useA+useB,da+db-useA-useB];
}
function poissonRow(rate){
  let p=[Math.exp(-rate)];
  for(let i=1;i<6;i++)p.push(p[i-1]*rate/i);
  p.push(Math.max(0,1-sum(p)));
  return p;
}
const schedules=new Map();
function bikePolicy(rates,p,screen){
  const key=JSON.stringify([rates,p,screen]);
  if(schedules.has(key))return schedules.get(key);
  const idx=(x,z)=>5*x+2+z;
  const plan=[];
  let future=Array(35).fill(0);
  for(let t=7;t>=0;t--){
    const [pa,pb]=rates[t].map(poissonRow);
    const now=[];
    plan[t]=[];
    for(let u=-2;u<=2;u++){
      for(let x=0;x<=6-Math.abs(u);x++){
        let cost=Infinity;
        for(const a of allowedOrders(x,u)){
          let q=.35*Math.abs(a);
          // 当日需求超过六辆的部分给所有动作加同一常数，选动作时略去
          for(const [z,weight] of screen?[[u,1]]:[[u,1-p],[-u,p]]){
            if(weight===0)continue;
            for(let i=0;i<=6;i++)for(let j=0;j<=6;j++){
              const [next,miss]=dispatchBike(x,z,a,i,j);
              let value=future[idx(next,a)];
              if(screen)value=(1-p)*value+p*future[idx(next,-a)];
              q+=weight*pa[i]*pb[j]*(miss+value);
            }
          }
          if(q<cost-1e-10){cost=q;plan[t][idx(x,u)]=a;}
        }
        now[idx(x,u)]=cost;
      }
    }
    future=now;
  }
  const decide=s=>plan[s.t][idx(s.x,screen?s.z:s.u)];
  schedules.set(key,decide);
  return decide;
}

addLab(7,{
  name:"共享单车调度",bots:["看订单","看屏幕"],unit:"成本",lower:true,speed:720,
  goal:"八个时段服务两个站点。总成本包括缺车、搬运和屏幕日费，控制在 10 以内算达标。",
  manual:"手动调度可看屏幕。先发新单，旧单随后到货，最后顾客租车并骑到对站。库存不够就按实际能搬的数量出发。",
  info:["只记上次派车的方向，按折返概率平均两种后果，倒推八个时段的最小期望成本。",
        "开局付一次日费。每次派车前都能读到在途车辆的实际去向，按同一需求模型重新规划。"],
  ask:"若上次订单能准确预告这批车的去向，屏幕还值多少钱？小额日费的盈亏请用本章 §7.7 的期望值核对。",
  settings:[setting("map","站点布局",[[0,"住宅到园区"],[1,"反向通勤"],[2,"两处商圈"]]),
    setting("weather","天气",[[1,"晴天"],[.6,"下雨"],[1.3,"舒适"]]),
    setting("event","临时活动",[[0,"无"],[1,"A 站演出"],[2,"B 站球赛"]]),
    setting("back","货车折返",[[0,"0%"],[.1,"10%"],[.25,"25%"],[.5,"50%"],[1,"100%"]],2),
    setting("fee","屏幕日费",[[0,"免费"],[.01,"0.01"],[.15,"0.15"],[1,"1"]],1)],
  build(c,seed){
    const rand=random(seed);
    const base=[[3.5,.3],[3.2,.4],[2,.7],[1,1],[1,1],[.7,2],[.4,3.2],[.3,3.5]];
    const rates=base.map((r,t)=>r.map((_,i)=>{
      const ordinary=c.map===2?1.6:r[c.map===1?1-i:i];
      return c.weather*ordinary+(i+1===c.event&&t===4?4:0);
    }));
    // 逆变换使用固定个数的随机数，方便换天气后重新比较
    function arrival(u,rate){
      let k=0,p=Math.exp(-rate),cdf=p;
      while(cdf<u){k++;p*=rate/k;cdf+=p;}
      return k;
    }
    const demand=rates.map(r=>r.map(rate=>arrival(rand(),rate)));
    const turns=seq(8,()=>rand()<c.back);
    const plans=[bikePolicy(rates,c.back,false),bikePolicy(rates,c.back,true)];
    const start={x:3,z:0,u:0,t:0,miss:0,moved:0,paid:0,screen:false,note:"初始两站各三辆。站内和路上的车加起来始终是六辆。"};
    const score=s=>s.miss+.35*s.moved+s.paid;
    function bicycle(x,y,col){
      return place(x,y,dot(-10,2,7,"none",`stroke="${col}" stroke-width="3"`)+dot(10,2,7,"none",`stroke="${col}" stroke-width="3"`)+
        path("M-10 2L-4 -8L0 2H-10M0 2L7 -8L10 2M-7 -8H7L4 -12H9","none",col,2.5));
    }
    return {
      start,limit:8,score,
      actions:()=>["送 B 两辆","送 B 一辆","不动","送 A 一辆","送 A 两辆"],
      help:"少租一辆损失 1，搬一辆花 0.35。货车折返时把车送回原站。临时活动在第 5 段增加该站需求。手动或屏幕策略首次行动时收日费。",
      pick:(s,k)=>plans[k-1](s)+2,
      step(s,a,k){
        const t=s.t,legal=allowedOrders(s.x,s.u);
        const send=clamp(a-2,legal[0],legal.at(-1));
        if(k!==1)s.paid=c.fee;
        s.screen=k!==1;
        const [x,miss]=dispatchBike(s.x,s.z,send,...demand[t]);
        s.x=x;s.u=send;s.z=turns[t]?-send:send;
        s.miss+=miss;s.moved+=Math.abs(send);
        s.note=`第 ${t+1} 段实际派 ${Math.abs(send)} 辆。A、B 需求为 ${demand[t].join("、")}，缺 ${miss} 辆。`;
        if(t===7){s.done=true;s.win=score(s)<=10;s.note+=s.win?"当日达标。":"成本超出目标。";}
      },
      stats:s=>[["时段",s.t+"/8"],["缺车",s.miss],["搬运",s.moved],["总成本",score(s).toFixed(2)]],
      view(s,hist,branch,actor){
        const air=random(seed+19), cargo=Math.abs(s.z);
        const shown=actor===0||actor===2||(actor===3&&s.screen);
        const dest=shown?s.z:s.u;
        const current=rates[Math.min(s.t,7)];
        return sky(c.weather<1?"#709cae":"#a5dce1","#e7f1dd")+
          many(15,i=>{
            const high=45+air()*83,x=i*57-15;
            return rect(x,202-high,51,high,["#73acae","#579ba3","#9bc1ba"][i%3],4)+
              many(6,j=>rect(x+9+j%3*13,213-high+16*Math.floor(j/3),6,10,"#dbebd6",1));
          })+
          rect(0,193,800,247,"#84bba4")+rect(0,231,800,76,"#46616b")+
          line(0,270,800,270,"#d6e1cb",3,"20 12")+
          many(2,i=>place(156+488*i,226,
            rect(-108,-105,216,145,ink,10)+label(0,-67,`${"AB"[i]} 站   ${i?6-s.x-cargo:s.x} 辆`,26,snow)+
            many(i?6-s.x-cargo:s.x,j=>bicycle(-57+57*(j%3),-29+39*Math.floor(j/3),mint))))+
          place(400,251,rect(-46,-21,92,45,amber,6)+dot(-26,24,10,ink)+dot(26,24,10,ink)+
            label(0,8,dest?(dest>0?"← ":"")+cargo+" 辆"+(dest<0?" →":""):"空车",19))+
          mark(400,184,shown?"实际去向":"上次订单",143)+
          (c.weather<1?many(72,i=>{const x=air()*800,y=air()*200;return line(x,y,x-6,y+9,"#f5faf7aa",2);}):"")+
          rect(20,328,760,92,"#17394a",8)+label(43,365,s.done?"今日行程结束":"预计下段需求",19,mint,"start")+
          label(43,399,s.done?"回放派车记录":`A ${current[0].toFixed(1)}    B ${current[1].toFixed(1)}`,21,snow,"start")+
          many(8,t=>many(2,i=>rect(277+61*t+17*i,399-8*rates[t][i],13,8*rates[t][i],i?amber:mint,2))+
            (s.t===t?rect(271+t*61,402,42,4,snow,2):""));
      }
    };
  }
});

// 两个路口的主干道按先来先走。末班车在开局时排在西口第五辆。
addLab(9,{
  name:"微型交通城",bots:["本地队列","协调放行"],unit:"总等待",lower:true,speed:545,
  goal:"调度 12 拍，让末班车准点穿过东口，并减少整个路网的等待。",
  manual:"每处路口可放干道或支路。绿灯图案指示上一拍的选择。末班车按队列次序前进，不能插队。",
  info:["两处独立决策，放行排队较长的一路。没有考虑下游空间、事故与公交位置。",
        "先估计下一拍会送到东口的车数。为公交优先放行，故障时先疏通支路，公交通过后按队列长度决策。"],
  settings:[setting("lanes","干道通行量",[[1,"每拍 1 辆"],[2,"每拍 2 辆"],[3,"每拍 3 辆"]],1),
    setting("space","路段容量",[[3,"3 辆"],[6,"6 辆"],[12,"12 辆"]],1),
    setting("gap","东口事故",[[0,"无"],[2,"第 3、4 拍"],[4,"第 3 至 6 拍"]],1),
    setting("bypass","支路接入",[[0,"独立离场"],[1,"西支路并入"]]),
    setting("deadline","公交期限",[[5,"第 5 拍"],[7,"第 7 拍"],[9,"第 9 拍"]],1)],
  ask:"把西侧支路接入干道，再缩小路段容量。两个路口各自多放车，全城就会少等待吗？",
  build(c,seed){
    const r=random(seed);
    const arrivals=seq(12,i=>[r()<.75?1:0,r()<.53?1:0,r()<.45?1:0]);
    const start={t:0,q:[6,2,2+Math.floor(4*r()),2+Math.floor(4*r())],west:5,east:0,arrival:0,total:0,exits:0,
      note:"公交在西口第 5 位。东口先出车，西口刚放行的车下一拍才能出东口。"};
    const closed=t=>2<=t&&t<2+c.gap;
    function flow(s,a){
      const [w,e,u,v]=s.q;
      const exit=(a&1)&&!closed(s.t)?Math.min(e,c.lanes):0;
      const westSide=a&2?0:Math.min(u,1);
      const eastSide=a&1?0:Math.min(v,1);
      const transfer=a&2?Math.min(w,c.lanes,c.space-e+exit):0;
      return {exit,westSide,eastSide,transfer};
    }
    return {
      start,limit:12,actions:()=>["两处支路","东干西支","西干东支","两处干道"],score:s=>s.total,
      help:"每拍支路各放 1 辆。并入模式将西支路的车送到西口干道队尾。拥堵时图示只画队首几辆，数字是总数。东口事故只封干道。协调策略优先公交，未必让总等待最小。",
      pick(s,k){
        const [w,e,u,v]=s.q;
        if(k===1)return 2*Number(w>=u)+Number(e>=v);
        const east=!closed(s.t)&&e>0&&(s.east||s.west||e>=v||e===c.space);
        const available=c.space-e+(east?Math.min(c.lanes,e):0);
        const west=available>0&&w>0&&(s.west||w>=u);
        return 2*Number(!!west)+Number(!!east);
      },
      step(s,a){
        const [w,e,u,v]=s.q;
        const {exit,westSide,eastSide,transfer}=flow(s,a);
        const [dw,du,dv]=arrivals[s.t];
        if(s.east){
          s.east=Math.max(0,s.east-exit);
          if(!s.east)s.arrival=s.t+1;
        }
        if(s.west){
          if(transfer>=s.west){s.east=e-exit+s.west;s.west=0;}
          else s.west-=transfer;
        }
        const next=[w-transfer+dw+c.bypass*westSide,e-exit+transfer,u-westSide+du,v-eastSide+dv];
        const departed=exit+eastSide+(1-c.bypass)*westSide;
        if(sum(s.q)+dw+du+dv!==sum(next)+departed||next[1]>c.space)throw Error("流量不守恒");
        s.q=next;s.total+=sum(next);s.exits+=departed;
        s.note=`转入东口 ${transfer} 辆，离场 ${departed} 辆。`+
          (s.arrival?`公交第 ${s.arrival} 拍到站。`:s.west?`公交在西口第 ${s.west} 位。`:`公交在东口第 ${s.east} 位。`);
        if(s.t===11){
          s.done=true;s.win=!!s.arrival&&s.arrival<=c.deadline;
          s.note+=(s.win?"公交准时。":"公交超时。")+"比较总等待时也要核对到站时间。";
        }
      },
      stats:s=>[["拍数",s.t+"/12"],["公交到站",s.arrival||"途中"],["期限",c.deadline],["总等待",s.total]],
      view(s){
        const [w,e,u,v]=s.q;
        const building=(x,y,k)=>place(x,y,rect(5,7,72,48,"#4a8580",4)+rect(0,0,72,48,"#fcf4d8",4)+
          rect(5,4,62,37,k%2?"#8eaeb8":"#bc8a67",4)+rect(34,8,23,16,"#d8e8e4",2));
        function cars(n,x,y,angle,pos){
          return place(x,y,many(Math.min(n,angle?4:7),j=>place(-j*27,0,rect(-11,-8,22,16,j+1===pos?amber:snow,4)+
            rect(2,-6,5,12,j+1===pos?"#8a4823":"#4b8491",2))),1,angle);
        }
        function crossing(x,t,q,side,name){
          const dir=s.action===undefined?null:!!(s.action&t);
          return rect(x-40,0,80,440,"#426070")+line(x,0,x,440,"#bdc9c6",2,"14 14")+
            rect(x-48,157,96,13,ink,3)+dot(x-24,164,5,dir===null?snow:dir?mint:coral)+
            dot(x+24,164,5,dir===null?snow:dir?coral:mint)+
            mark(x,45,name+"  "+q+" 辆",137)+cars(side,x+20,292,-90,0)+mark(x,417,"支路 "+side,122);
        }
        return rect(0,0,800,440,"#94c7ac")+
          many(3,i=>building(32+284*i,68,i)+building(32+284*i,324,i+1))+
          tree(155,110)+tree(448,104)+tree(735,400)+
          crossing(238,2,w,u,"西口")+crossing(566,1,e,v,"东口")+
          rect(0,174,800,100,"#42596b")+line(0,224,800,224,"#ced4c9",2,"14 14")+
          cars(w,182,203,0,s.west)+cars(e,510,203,0,s.east)+
          label(63,257,"干道 →",20,snow)+label(407,257,`容量 ${e}/${c.space}`,19,mint)+
          (closed(s.t)?mark(685,206,"事故封闭",126,coral,ink):label(691,210,"出口 →",20,snow))+
          mark(400,39,s.arrival?`公交第 ${s.arrival} 拍到站`:`公交在${s.west?"西":"东"}口第 ${s.west||s.east} 位`,171,amber,ink)+
          (c.bypass?path("M259 302V247H180","none",amber,4)+path("M179 247L193 238V256Z",amber):"");
      }
    };
  }
});

addLab(10,{
  name:"多机器人探险",bots:["顺序执行","穿插补能"],unit:"任务分",speed:370,
  goal:"让侦察员找样品、搬运车取货、补能车送电。共用一条指令通道，48 拍内把样品全部带回基地。",
  manual:"每拍只发一条指令。选侦察时，侦察员沿自己探明的路线最多走一格。搬运车和补能车只用传回的地图，每次最多走两格。",
  info:["先等所有样品坐标传回，再派搬运车。等车完全没电才让补能车追上去。",
        "一收到样品坐标就尝试取货。来回路程超过余电时优先补能，通信中断期间尝试使用一次信标。"],
  settings:[setting("count","目标数量",[[1,"一份"],[2,"两份"]],1),
    setting("power","初始电量",[[4,"4 格"],[9,"9 格"],[16,"16 格"]],1),
    setting("range","侦察半径",[[1,"1 格"],[2,"2 格"],[3,"3 格"]],1),
    setting("delay","共享延迟",[[0,"无"],[3,"3 拍"],[7,"7 拍"]],1),
    setting("outage","失联",[[0,"无"],[6,"第 5–10 拍"],[12,"第 5–16 拍"]])],
  ask:"让样品更远、通信更慢。应该先等齐坐标再行动，还是边找边搬？哪一种情况下信标值得用？",
  build(c,seed){
    const w=9,h=6,dock=18,rand=random(seed),cells=seq(w*h);
    const terrain=cells.map(i=>i%w===0||Math.floor(i/w)===2||i%w===w-1?0:+(rand()<.19));
    const distance=(i,j)=>Math.abs(i%w-j%w)+Math.abs(Math.floor(i/w)-Math.floor(j/w));
    const far=cells.filter(i=>i%w>=5&&terrain[i]===0&&route(dock,i,w,h,j=>terrain[j]?Infinity:1).length);
    const samples=seq(c.count,()=>far.splice(Math.floor(rand()*far.length),1)[0]);
    const pathTo=(i,j,known)=>route(i,j,w,h,v=>known[v]===0?1:Infinity);
    const start={t:0,scout:dock,van:dock,charger:dock,battery:c.power,found:{},map:{},queue:[],
      targets:[],collected:[],cargo:[],delivered:0,boost:1,note:"黄旗是基地。侦察员探查相邻格，样品只有在消息传回后才会显示。"};
    function scan(s){
      for(const i of cells)if(distance(i,s.scout)<=c.range)s.found[i]=terrain[i];
    }
    function receive(s,data){
      Object.assign(s.map,data);
      s.targets=samples.filter(i=>s.map[i]===0&&!s.collected.includes(i));
    }
    scan(start);receive(start,start.found);
    function explore(s){
      let choice=[],worth=-Infinity;
      for(const i of cells){
        if(s.found[i]!==0)continue;
        const extra=cells.filter(j=>s.found[j]===undefined&&distance(i,j)<=c.range).length;
        if(!extra)continue;
        const trail=pathTo(s.scout,i,s.found);
        if(!trail.length)continue;
        const v=extra/trail.length+.14*(i%w);
        if(v>worth){choice=trail;worth=v;}
      }
      if(choice.length)s.scout=choice[0];
      scan(s);
    }
    function nearest(s){
      const paths=s.targets.map(i=>pathTo(s.van,i,s.map)).filter(a=>a.length);
      return best(paths,a=>-a.length)||[];
    }
    const silent=t=>t>=4&&t<4+c.outage;
    const point=i=>[61+i%w*64,61+Math.floor(i/w)*63];
    return {
      start,limit:48,actions:()=>["侦察","取样","送电","返航","信标","等待"],
      score:s=>s.delivered*100+s.cargo.length*25-s.t,
      help:"车的位置始终可见，延迟和失联只影响地图传回。信标可立即取回一次地图。搬运车每格耗一格电，可载多份，补能车每次会合充至 24 格。每份交付加 100，在途加 25，每拍扣 1。",
      pick(s,k){
        if(k===1&&s.targets.length+s.collected.length<c.count)return 0;
        const there=nearest(s);
        const home=pathTo(s.van,dock,s.map);
        if(k===2&&s.boost&&silent(s.t)&&!there.length&&s.t>6)return 4;
        if(!there.length&&!s.cargo.length)return 0;
        if(!s.battery&&s.van!==dock)return 2;
        if(there.length){
          const back=pathTo(there.at(-1),dock,s.map);
          if(k===2&&s.battery<Math.min(24,there.length+back.length))return 2;
          if(!s.battery)return 2;
          return 1;
        }
        if(s.cargo.length&&s.battery<home.length&&k===2&&s.battery<24)return 2;
        return 3;
      },
      step(s,a){
        let note="";
        if(a===0){explore(s);note="侦察员继续探路。";}
        if(a===1||a===3){
          const travel=a===1?nearest(s):pathTo(s.van,dock,s.map);
          const walk=travel.slice(0,Math.min(2,s.battery));
          if(walk.length){
            s.van=walk.at(-1);s.battery-=walk.length;
            note=`搬运车走了 ${walk.length} 格。`;
          }else note=s.battery?"没有可用路线。":"搬运车没电了。";
          if(s.targets.includes(s.van)){
            s.cargo.push(s.van);s.collected.push(s.van);
            s.targets=s.targets.filter(i=>i!==s.van);note+="已装载一份样品。";
          }
          if(s.van===dock&&s.cargo.length){
            s.delivered+=s.cargo.length;s.cargo=[];note+="样品已交付。";
          }
        }
        if(a===2){
          const way=pathTo(s.charger,s.van,s.map);
          if(way.length)s.charger=way[Math.min(2,way.length)-1];
          if(s.charger===s.van){s.battery=24;note="已会合，电池充至 24 格。";}
          else note="补能车正在追赶搬运车。";
        }
        if(a===4){
          if(s.boost){receive(s,s.found);s.boost--;note="信标已送达全部已探查地图。";}
          else note="信标已用完。";
        }
        if(a===5)note="等待了一拍。";
        if(a===0)s.queue.push({due:s.t+1+c.delay,data:{...s.found}});
        if(!silent(s.t)){
          while(s.queue.length&&s.queue[0].due<=s.t+1)receive(s,s.queue.shift().data);
        }
        s.win=s.delivered===c.count;s.done=s.win;
        s.note=s.win?`第 ${s.t+1} 拍交付了全部样品！`:note+`已知待取 ${s.targets.length} 份，${silent(s.t+1)?"下一拍失联。":"通信可用。"}`;
      },
      stats:s=>[["拍数",s.t+"/48"],["余电",s.battery],["载货",s.cargo.length],["已交付",s.delivered+"/"+c.count]],
      view(s){
        return rect(0,0,800,440,"#17344a")+
          cells.map(i=>place(...point(i),rect(-30,-29,60,58,s.map[i]===1?"#183044":s.map[i]===0?"#679c99":"#25495e",5)+
            (s.map[i]===1?path("M-25 13L-3 -17L24 13Z","#4c6676"):"")+
            (s.map[i]===undefined?dot(0,0,3,"#507789"):"")+
            (i===dock?path("M-20 11V-19L9 -10L-20 -1",amber,amber,3):"")+
            (s.targets.includes(i)?path("M0 -16L17 0L0 16L-17 0Z",amber,snow,3):""))).join("")+
          [s.scout,s.van,s.charger].map((x,i)=>place(...point(x),bot([-13,12,0][i],[-7,-7,14][i],[mint,amber,coral][i],.62))).join("")+
          many(3,i=>bot(639,80+62*i,[mint,amber,coral][i],.85)+label(667,87+62*i,["侦察员","搬运车","补能车"][i],19,snow,"start"))+
          label(619,288,`信标　${s.boost} 次`,19,snow,"start")+
          label(619,327,`消息　${s.queue.length} 份`,19,snow,"start")+
          mark(687,385,silent(s.t)?"地图中断":"地图可传",150,silent(s.t)?coral:mint,ink);
      }
    };
  }
});
