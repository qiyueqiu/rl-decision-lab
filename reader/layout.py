"""阅读版共用版式和三道迁移题。"""
from html import escape as e
from urllib.parse import quote

PARTS = {"p": ("projects","项目篇",10), "c": ("course","进阶篇",23),
         "m": ("math","数学伴学篇",8), "r": ("research","科研篇",9)}
REPO = "https://github.com/qiyueqiu/rl-decision-lab"
VERSION = "v0.2.0"
BOOK = "强化学习决策实验室"
ZIP = f"{REPO}/releases/download/{VERSION}/rl-decision-lab-{VERSION}.zip"
BLURB = {"p":"在规则里找出值得学的决定", "c":"从算法的失效条件推导改法",
         "m":"用学过的数学解释一次实验", "r":"让一条证据支撑恰当的结论"}


def navlist(catalog, group, num, prefix):
    links=[]
    for k,(directory,name,_) in PARTS.items():
        lines = "".join(f'<li><a href="{prefix}{page}"'+(' aria-current="page"' if (k,i)==(group,num) else '')+
                        f'><b>{i:02}</b><span>{e(t)}</span></a></li>' for i,_,t,_,page,_ in catalog[k])
        links.append(f'<details {"open" if k==group else ""}><summary>{name}</summary><a class="group" '
                     f'href="{prefix}{directory}/index.html">{name}导读 ↗</a><ol>{lines}</ol></details>')
    return '<nav class="tree" aria-label="篇章目录">'+"".join(links)+'</nav>'


def frame(page, title, inner, intro=False):
    pre = "../" if "/" in page else ""
    js = ['assets/index.js','assets/reader.js']
    if intro:js += ['projects/lab/core.js', 'projects/lab/routes.js','assets/intro.js']
    scripts = ''.join(f'<script defer src="{pre}{j}"></script>' for j in js)
    name = e(title)+" · "+BOOK if title else BOOK
    return f'''<!doctype html>
<html lang="zh-Hans" data-base="{pre}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{name}</title><meta name="theme-color" content="#fbfcfa">
<link rel="icon" href="{pre}assets/mark.svg" type="image/svg+xml">
<link rel="stylesheet" href="{pre}assets/katex.min.css">
<link rel="stylesheet" href="{pre}assets/reader.css">{scripts}
</head>
<body>
<a class="skip" href="#main">跳到正文</a>
<header class="sitebar"><div>
<a class="brand" href="{pre}index.html"><img src="{pre}assets/mark.svg" width="35" height="35" alt="">{BOOK}</a>
<nav aria-label="主导航"><a href="{pre}index.html#book">四篇目录</a><a href="{pre}plan.html">学习计划</a>
<a href="{pre}trial.html">试读题</a><a href="{pre}projects/实验场.html">实验场</a></nav>
<button type="button" class="find" id="find" aria-label="查找章节"><svg width="19" height="19" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg><span>查找章节</span><kbd>Ctrl K</kbd></button>
<a class="source" href="{REPO}">GitHub ↗</a>
</div><div id="progress"></div></header>
{inner}
<footer><div><span>{BOOK}　{VERSION}</span>
<nav aria-label="更多资料"><a href="{pre}basics.html">前置知识</a><a href="{pre}run.html">运行说明</a><a href="{ZIP}">下载离线版</a>
<a href="{pre}sources.html">资料来源</a><a href="{pre}license.html">许可</a>
<a href="{pre}LICENSES/KaTeX-MIT.txt">KaTeX</a><a href="{pre}contribute.html">勘误</a></nav></div></footer>
<dialog id="search" aria-label="查找章节"><form method="dialog"><input type="search" placeholder="搜索标题、问题或算法名" autocomplete="off" aria-label="查找章节" id="query"><button>关闭</button></form>
<div class="match" aria-live="polite"></div><div class="matches"></div></dialog>
<dialog id="zoom" aria-label="放大图像"><form method="dialog"><button>关闭</button></form><img alt=""></dialog>
</body></html>'''


def home(catalog):
    books = ''
    for k, (folder,name,_) in PARTS.items():
        lines="".join(f'<li><a href="{page}"><b>{i:02}</b><strong>{e(t)}</strong><span>{e(q)}</span><i>→</i></a></li>'
                      for i,_,t,q,page,_ in catalog[k])
        books+=f'''<section class="part" id="{folder}"><div class="title"><h3>{name}</h3><span>{BLURB[k]}</span>
        <a href="{folder}/index.html">导读与路线 →</a></div><ol>{lines}</ol></section>'''
    parts="".join(f'<a href="#{folder}">{name} <small>{total:02}</small></a>' for folder,name,total in PARTS.values())
    return frame("index.html","",f'''<main class="front" id="main">
    <section class="hero">
    <div class="challenge"><a class="series" href="projects/03.html">项目篇　/　03　会变化的迷宫</a>
    <h1 id="ask">第 8 拍，<br>向左还是向右？</h1>
    <p id="lead">两位驾驶员在前七拍走了同一条路。右边是尖刺，左边是来路。每走一格花 1 分，踩到尖刺多花 3 分。你愿意退回去吗？</p></div>
    <div class="board">
    <div class="monitor"><span><i></i> 第 1 关 · <span id="tick">第 7 拍</span></span>
    <label>视野<select id="vision" aria-label="视野"><option value="2">两格</option><option value="16">全图</option></select></label></div>
    <svg id="maze" viewBox="0 0 800 440" role="img" aria-label="机器人停在上方走廊，出口在右侧"></svg>
    <div class="scrub"><button type="button" id="play">回看前七拍</button><input type="range" aria-label="回放到第几拍" id="step" min="0" max="7" value="7"><output id="stepout">7 / 7</output></div>
    <div class="legend"><span><i></i>眼前</span><span><i></i>看过</span><span><i></i>未知</span><span><i></i>尖刺</span></div></div>
    <div class="answer"><div class="turns">
    <button id="left" type="button">←　向左</button><button id="right" type="button">向右　→</button></div>
    <p id="outcome" aria-live="polite">先选方向，再看两位驾驶员分别走到了哪里。</p>
    <div id="test" hidden><button id="wall" type="button" aria-expanded="false" aria-controls="explain">试一试，只忘一堵墙会怎样？</button><p id="explain" hidden></p></div>
    <div class="nextlab"><a href="projects/实验场.html#p3">自己开一局 ↗</a><a href="projects/03.html">读这一章 →</a></div></div>
    <noscript>交互需要 JavaScript。全部章节可直接阅读。</noscript>
    </section>
    <section class="book" id="book"><div class="shelf"><h2>四篇目录</h2><a id="resume" hidden>继续阅读</a></div>
    <p>一套写给学过强化学习基础的读者的中文实验教材。先对一个问题作判断，再看实验。需要补课可以查阅<a href="basics.html">原书的 21 章</a>。<a href="plan.html">安排十二周学习</a>　<a href="trial.html">不看提示，试一道题 →</a></p>
    <nav class="chapters" aria-label="跳到分篇">{parts}</nav>{books}</section>
    <section class="credit" id="阅读与运行"><h2>阅读与运行</h2>
    <p>全书可以<a href="{ZIP}">离线阅读</a>。浏览器显示已保存的实验结果，打开<a href="projects/实验场.html">实验场</a>还能操作十个项目。需要改参数、重跑训练或推导一个新猜想时，可以交给智能体，自己决定问题怎样定义、需要什么证据、何时改变判断。<a href="run.html">运行说明 →</a></p></section>
    </main>''',True)


def shell(page,t,content,heads,catalog,group,i,src,q):
    pre="../" if "/" in page else ""
    here=PARTS[group][1] if group else '阅读资料'
    name=(f'{here} · 第 {i} 章　' if i else '')+t
    tree=navlist(catalog,group,i,pre)
    if not group:tree='<nav class="guide" aria-label="阅读资料">'+''.join(f'<a href="{pre}{dest}">{label}</a>' for dest,label in
        [('plan.html','学习计划'),('trial.html','试读题'),('basics.html','前置知识'),('run.html','运行说明'),('sources.html','资料来源'),('versions.html','版本记录')])+'</nav>'+tree
    navi='<aside class="panel" id="panel"><div class="handle">篇章目录<button type="button" id="shut">收起</button></div>'+tree+'</aside>'
    toc=''.join(f'<a href="#{e(a)}">{e(txt)}</a>' for a,txt in heads)
    if toc:toc='<strong>本页内容</strong>'+toc
    links=[(f'{REPO}/blob/{VERSION}/{quote(src)}', '查看 Notebook ↗' if src.endswith('ipynb') else '查看源文件 ↗'),
           (pre+'run.html','运行说明'), (ZIP,'下载离线版 ↓')]
    if group=='p' and i:links.insert(0,(f'实验场.html#p{i}','进入实验场 →'))
    ops=''.join(f'<a href="{href}">{label}</a>' for href,label in links)
    crumb=(f'<a href="index.html">{here}</a>　/　第 {i:02} 章' if i else f'<a href="{pre}index.html#book">四篇目录</a>　/　{here}')
    go=''
    if i:
        for d,word in [(-1,'上一章'),(1,'下一章')]:
            j=i+d
            if 1<=j<=len(catalog[group]):
                _,_,label,_,dest,_=catalog[group][j-1]
                go+=f'<a href="{pre}{dest}"><span>{word}</span>{e(label)}</a>'
            else:go+=f'<a href="index.html"><span>{here}</span>回到导读</a>'
    question=f'<p class="question">{e(q)}</p>' if q else ''
    return frame(page,name,f'''<div class="reading"><button id="veil" type="button" aria-label="关闭章节目录" hidden></button>{navi}
    <main id="main" class="chapter" data-page="{page}" data-label="{e(name)}"><div class="crumb"><button type="button" id="open" aria-controls="panel" aria-expanded="false">☰ 目录</button>{crumb}</div>
    <h1>{e(t)}</h1>{question}<div class="quick">{ops}</div>
    <article>{content}</article>
    <nav class="pager" aria-label="翻页">{go}</nav></main>
    <aside class="toc"><nav aria-label="本页内容">{toc}</nav><div class="tools">{ops}<a href="#main">回页首 ↑</a></div></aside></div>''')


def trial(cases):
    cards=[]
    for title,q,a,page,label in cases.values():
        cards.append(f"""<section class="task" hidden><h3>{e(title)}</h3><p>{e(q)}</p>
        <div hidden class="key"><p>{e(a)}</p><a href="{e(page)}">回读{e(label)} →</a></div></section>""")
    return frame("trial.html","独立试读",'''<main id="main" class="trial">
    <a class="series" href="plan.html">十二周学习计划　/　独立试读</a>
    <h1>换个问题，你会怎么选？</h1>
    <p>先给出一个决定和能让你改主意的条件。想好再打开折页。这里没有计分，也不收集答案。</p>
    <section class="practice" id="pick" hidden><div class="row"><span>不看章名</span>
    <span id="deck"></span></div><div id="current" aria-live="polite">'''+''.join(cards)+'''</div>
    <div class="playcase"><button type="button" id="reveal" aria-expanded="false" aria-controls="current">核对思路</button>
    <button type="button" id="again">换一道 →</button></div></section>
    <p>也可以从下面三道题开始。每题都可以再改变一个条件。</p>
    <article>
    <h2>01　山路上的提示牌</h2>
    <p>两台小车先后到了岔路口，位置和电量相同。甲经过传感器时见过“前方有路障”，乙经过时没见到提示。路障可以移走，提示只闪一次。谁先探路？你最想补一条什么信息？</p>
    <details><summary>已经决定，检查依据</summary>
    <p>先问两车去的是不是同一段路，乙是否真的读到了一次“畅通”。如果目的地、路段、出发时刻和探测能力都相同，双方能共享记录，把甲换成乙并不会改变那块路障。旧消息的时间和可靠性比车号更有用。若两车各去不同的支路，提示准确而且短时有效，可以先去明确畅通的那条。若传感器离线，没提示就不能当作“畅通”。</p>
    <p>换个条件。必须先找到一条能走的路，与必须尽快消除哪条路封闭的不确定性，两种目标一定选同一条吗？<a href="course/12.html">回看进阶第 12 章</a></p></details>
    <h2>02　码头的预报</h2>
    <p>货船可以花 7 小时绕行。直接走通常只需 4 小时，有四分之一的概率因封航而总共花 16 小时。花 1 小时等预报能准确得知当天是否封航，之后两条路仍可选。只求平均耗时最短，你等不等？</p>
    <details><summary>已经算过，核对决策顺序</summary>
    <p>直接走的平均耗时是 0.75 × 4 + 0.25 × 16 = 7 小时，和绕行相同。等到预报，通航就直走，封航就绕行，平均为 1 + 0.75 × 4 + 0.25 × 7 = 5.75 小时。因此最多值得等 2.25 小时。先观察再选择，才有这笔收益。</p>
    <p>换个条件。合同要求任何时候都在 7 小时内送到。等预报后遇到封航要 8 小时，原来的决定还成立吗？<a href="math/02.html">回看数学第 2 章</a></p></details>
    <h2>03　谁学会了捷径</h2>
    <p>甲、乙两个导航器各训练一次，甲在同一批 100 张地图上平均少走 3 步。开发者说改过的损失使训练更可靠。若只能再花一笔预算，你希望他多画几张地图，还是重新训练？</p>
    <details><summary>已经分配预算，核对结论</summary>
    <p>若要判断两份已经冻结的导航器在哪些地图表现好，可以增加独立地图。若主张关乎训练过程，当前每种做法只有一次训练。优先在多个独立种子上成对训练，各对使用相同的测试地图，比较每对的平均差和失败次数。两种方法只改损失，并预先说清“可靠”指什么。</p>
    <p>换个条件。所有地图都是把一张底图旋转得到的。即使训练重复了十次，能据此断言适合新地形吗？<a href="research/06.html">回看科研第 6 章</a></p></details>
    </article><p><a href="plan.html#陌生场景">隔几天，再换一道陌生题 →</a></p></main>''')
