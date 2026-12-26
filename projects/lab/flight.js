"use strict";

addLab(1,{
  name:"火箭着陆",bots:["高度规则","倒推策略"],unit:"得分",speed:460,
  goal:"24 拍内落上平台。触地时下降速率不超过 2，成功后比谁更省油。",
  manual:"每拍选一次。发动机点火用一格油，抵消 4 单位速率。先更新速度，再下降。",
  info:["离地不超过 28 且下降速率大于 2 时点火。它没有预留故障前的刹车时间。",
        "用已知重力、指令队列与停机时段，从触地或第 24 拍倒推每个动作的得分。"],
  ask:"重力变大时，多带四格油和提前一拍点火，哪一个能救回同一趟飞行？",
  settings:[setting("g","星球重力",[[1,"月湾  +1"],[2,"青岩  +2"],[3,"重星  +3"]]),
    setting("fuel","初始燃料",[[6,"6 格"],[10,"10 格"],[14,"14 格"]],1),
    setting("jam","发动机故障",[[0,"无"],[1,"第 6 拍"],[2,"第 6、7 拍"]]),
    setting("lag","响应延迟",[[0,"立即"],[1,"慢一拍"]])],
  build(c,seed){
    const rand=random(seed), initial=66+Math.floor(22*rand()),velocity=2+Math.floor(5*rand());
    const disabled=t=>t>=5&&t<5+c.jam;
    const start={t:0,h:initial,v:velocity,f:c.fuel,b:0,p:0,note:"平台就在正下方。滑行还是点火？"};
    const score=s=>s.win?100+s.f:-s.v-s.h;
    function dynamics(s,a){
      const burn=disabled(s.t)?0:Math.min(s.f,c.lag?s.p:a);
      const v=Math.max(0,s.v+c.g-4*burn);
      const h=Math.max(0,s.h-v);
      return {h,v,f:s.f-burn,p:c.lag?a:0,b:burn,win:h===0&&v<=2,done:h===0||s.t===23};
    }
    const memo=new Map();
    function value(s,a){
      const y=dynamics(s,a);
      if(y.done)return score(y);
      y.t=s.t+1;
      const id=[y.h,y.v,y.f,y.p,y.t].join("/");
      if(!memo.has(id))memo.set(id,Math.max(value(y,0),value(y,1)));
      return memo.get(id);
    }
    const stars=many(82,()=>dot(rand()*800,rand()*300,rand()*1.5+.5,"#ffffff99"));
    const ship=path("M-11 4L-24 24L-23 35L-10 27Z M11 4L24 24L23 35L10 27Z",coral)+
      path("M0 -43Q-17 -23 -12 25H12Q17 -23 0 -43Z",snow,ink,2)+
      path("M-9 -26Q-6 -37 0 -43Q6 -37 9 -26Z","#eb623d")+rect(-11,25,22,7,"#91adbd",2)+
      dot(0,-8,10,"#356986")+dot(0,-8,7,"#92deeb")+dot(-2,-11,3,snow)+
      line(-11,21,-20,34,ink,3)+line(11,21,20,34,ink,3);
    const moon=dot(0,0,71,"#ffeed0")+dot(0,0,81,"#fff3d014")+
      dot(-21,5,21,"#e9c7a1")+dot(-7,33,7,"#e9c7a1")+dot(23,-29,10,"#e9c7a1");
    return {
      start,limit:24,score,actions:()=>["滑行","点火"],
      help:"每拍先加重力。停机时指令失效且不耗油。软着陆得 100 加余油，失败扣余高和速率。",
      pick:(s,k)=>k===1?+(s.h<=28&&s.v>2):+(value(s,1)>value(s,0)),
      step(s,a){
        Object.assign(s,dynamics(s,a));
        s.note=s.done?(s.win?"软着陆成功！":"未能软着陆。")+` 得分 ${score(s)}，可回到触地前几拍再试。`:
          (disabled(s.t)?"发动机停机":s.b?"点火成功":"继续滑行")+
          (c.lag?`。下一拍已排入${a?"点火":"滑行"}。`:"。");
      },
      stats:s=>[["高度",s.h],["下降速率",s.v],["燃料",s.f],["本拍",s.t+"/24"]],
      view(s,hist){
        const y=352-s.h*3.25;
        return sky("#112849",["","#639db3","#56a898","#c77d75"][c.g])+stars+
          place(610,106,moon,.93)+
          path("M0 297L116 190 173 238 256 175 343 263 396 236 480 260 602 165 712 224 757 199 800 230V440H0Z","#568099")+
          path("M185 232L256 175L303 222L258 201L250 215L233 206Z M552 205L602 165L650 191L599 181L588 194Z","#bfdae0")+
          path("M0 311L180 248L311 314L544 290L755 240L800 261V440H0Z","#315a73")+
          path("M0 336L175 300L242 364L443 405L662 330L800 312V440H0Z","#173b54")+
          path("M0 409L175 385H591L800 367V440H0Z","#112e43")+
          rect(302,386,196,13,"#678497",2)+rect(303,382,194,6,amber,2)+
          many(10,i=>line(318+18*i,387,312+18*i,394,ink,3))+
          [309,491].map(x=>line(x,379,x,366,snow,3)+dot(x,363,5,coral)).join("")+
          many(9,i=>line(49,383-i*32.5,70,383-i*32.5,"#cfeef2",2)+label(85,389-i*32.5,10*i,16,snow,"start"))+
          line(45,y+31,285,y+31,amber,2,"5 7")+
          hist.slice(0,-1).map(e=>dot(400,352-e.h*3.25,3,"#d4f8fa8c")).join("")+
          place(400,y,(s.b&&s.h?path("M-10 33Q-12 53 0 75Q12 52 10 33Z",coral)+path("M-6 33L0 62L6 33Z",amber):"")+ship,.9)+
          mark(130,55,`重力 +${c.g} / 拍`,162)+
          label(748,301,"剩余燃料",18,snow,"end")+
          many(c.fuel,i=>rect(747-12*i,314,9,22,i<s.f?amber:"#14354c",2))+
          (c.jam?mark(673,385,disabled(s.t)?"本拍停机":`第 ${c.jam===1?"6":"6、7"} 拍停机`,160,disabled(s.t)?coral:ink):"")+
          (s.done?mark(398,95,s.win?"着陆成功":"任务结束",170,s.win?mint:amber,ink):"");
      }
    };
  }
});

addLab(2,{
  name:"弯道赛车",bots:["看脚下","看前方"],unit:"赛分",speed:330,
  goal:"跟随领航线跑完一圈。积累 3 格侧滑就出界，30 拍内完赛算达标。",
  manual:"转向由车载系统负责。你选择刹车、巡航或加速，速度每拍最多改一档。蓝色影车按脚下路况驾驶。",
  info:["只按当前弯道的安全速度调节，速度低就加速，高就减速。",
        "每拍向前读若干段限速，按每拍最多降一档的制约预测下一次入弯。"],
  settings:[setting("shape","赛道形状",[[2,"双弯"],[3,"山路"],[4,"连续弯"]],1),
    setting("grip","天气",[[0,"晴朗"],[1,"雨天"],[2,"结冰"]]),
    setting("look","预看距离",[[2,"2 段"],[5,"5 段"],[9,"9 段"]],1)],
  keys:{ArrowUp:2,ArrowDown:0},
  ask:"提前减速可以保住完赛率。预看得越远，圈速就一定越好吗？换一条赛道再判断。",
  build(c,seed){
    const rand=random(seed+37);
    const phase=rand()*6.28, wave=.12+rand()*.09, road=48;
    function point(t){
      const angle=t*Math.PI*2/road-.5*Math.PI;
      const r=1+wave*Math.cos(c.shape*angle+phase)+.055*Math.sin(angle*5-phase);
      return [400+252*r*Math.cos(angle),222+135*r*Math.sin(angle)];
    }
    const linePoints=seq(road*4+1,i=>point(i/4));
    function heading(t){
      const a=point(t-.2),b=point(t+.2);
      return Math.atan2(b[1]-a[1],b[0]-a[0]);
    }
    const turns=seq(road,i=>{
      const a=heading(i+1)-heading(i);
      return Math.abs(Math.atan2(Math.sin(a),Math.cos(a)));
    });
    const limit=i=>i>=road?4:Math.max(1,(turns[i]>.33?2:turns[i]>.15?3:4)-c.grip);
    const start={t:0,x:0,v:2,slide:0,note:"路边橙色表示急弯。先看下一段限速，再选油门。"};
    function drive(s,a){
      s.v=clamp(s.v+a-1,1,4);
      let peak=0;
      for(let i=0;i<s.v&&s.x<road;i++){
        peak=Math.max(peak,s.v-limit(s.x));
        s.x++;
      }
      s.slide=Math.max(0,s.slide+(peak>0?peak:-1));
      s.win=s.x===road&&s.slide<3;
      s.done=s.win||s.slide>=3;
      s.note=s.win?`完赛！共 ${s.t+1} 拍。${s.t+1<ghost.length-1?"比影车更快。":""}`:
        s.slide>=3?"侧滑出界。回看刚才几段的入弯速度。":
        peak?`最快超过安全速度 ${peak} 档。下一拍谨慎减速。`:"轮胎抓地稳定。";
    }
    function controller(s,k){
      let target=limit(s.x);
      if(k===2){
        for(let i=1;i<=c.look;i++){
          // 估算抵达第 i 段前还来得及减几次速
          const brakes=Math.floor(i/Math.max(1,s.v+1));
          target=Math.min(target,limit(s.x+i)+brakes);
        }
      }
      return 1+Math.sign(target-s.v);
    }
    const ghost=[start];
    while(!ghost.at(-1).done&&ghost.length<=30){
      const s={...ghost.at(-1)};
      drive(s,controller(s,1));s.t++;ghost.push(s);
    }
    const car=(p,col,k)=>{
      const a=heading(p.x),[x,y]=point(p.x);
      return place(x-Math.sin(a)*k,y+Math.cos(a)*k,
        rect(-14,-9,29,18,col,5,`stroke="${ink}" stroke-width="2"`)+rect(-6,-7,12,14,ink,3)+
        rect(3,-6,3,12,"#97d8ef",1)+rect(11,-6,3,4,snow)+rect(11,2,3,4,snow),1,180*a/Math.PI);
    };
    return {
      start,limit:30,pick:controller,step:drive,
      score:s=>s.win?130-s.t:s.x,actions:()=>["刹车","巡航","加速"],
      help:"每拍开过与速度相同的段数。按这几段中的最大超速档数累积侧滑，没超速减一格。完赛得 130 减拍数，未完赛按进度计。",
      stats:s=>[["路段",s.x+"/48"],["速度",s.v],["侧滑",s.slide+"/3"],["用时",s.t+" 拍"]],
      view(s){
        const opponent=ghost[Math.min(s.t,ghost.length-1)];
        const rnd=random(seed+27);
        return rect(0,0,800,440,["#b1dcaf","#91c7bc","#cae4ea"][c.grip])+
          many(35,i=>tree(i%2?rnd()*148:652+rnd()*148,54+rnd()*400,.45+rnd()*.4))+
          track(linePoints,"#f4f7e9",55)+track(linePoints,"#425965",47)+
          track(linePoints,"#c5d2ca",1.5,"9 9")+
          many(road,i=>turns[i]>.33?track(seq(5,k=>point(i+k/4)),coral,5):"")+
          place(...point(0),many(10,i=>rect(-5+(i%2)*5,-21+4*i,6,5,snow)),1,heading(0)*180/Math.PI)+
          car(opponent,"#89ddf9",10)+car(s,amber,-10)+
          rect(267,169,266,104,ink,12)+label(400,201,"前方 5 段的安全速度",18,snow)+
          many(5,i=>rect(291+i*45,217,38,39,i===0?amber:"#39566b",6)+
            label(310+i*45,244,s.x+i<road?limit(s.x+i):"—",22,i===0?ink:snow))+
          mark(106,53,"黄车  你的路线",157)+mark(695,53,opponent.done?(opponent.win?"影车完赛":"影车已出界"):"蓝车  影车",156);
      }
    };
  }
});
