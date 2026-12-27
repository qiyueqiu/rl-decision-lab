"""从可公开的四篇书稿构建静态阅读站，无执行单元格、远程请求或隐私笔记。"""
from __future__ import annotations
import argparse
import base64
import hashlib
import html
import json
from pathlib import Path, PurePosixPath
import posixpath
import re
import shutil
import subprocess
import sys
from urllib.parse import quote, unquote, urlsplit

from bs4 import BeautifulSoup
from markdown_it import MarkdownIt
from pygments import highlight
from pygments.formatters import HtmlFormatter
from pygments.lexers import PythonLexer

from layout import home, shell, trial, PARTS, REPO, VERSION, navlist

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
md = MarkdownIt("commonmark", {"html": True, "linkify": False}).enable("table").enable("strikethrough")
esc = html.escape
title_case = re.compile(r"第(\d+)章-(.+)\.ipynb$")
QUESTIONS = dict(line.split(" ", 1) for line in (HERE/"questions.txt").read_text(encoding="utf-8").splitlines() if line)
DOCS = {"LEARNING-PLAN.md":"plan.html","PREREQUISITES.md":"basics.html","SOURCES.md":"sources.html",
        "CONTRIBUTING.md":"contribute.html","LICENSE.md":"license.html","RUNNING.md":"run.html",
        "CHANGELOG.md":"versions.html","research/01-review.md":"research/brief.html"}
EXTRA = ("research/maze_control.csv","research/maze_results.csv","research/maze_curves.png",
         "research/pendulum/pilot.csv","research/pendulum/density.csv","research/pendulum/replay.npz",
         "research/pendulum/reproduce.py","research/pendulum/models.py","course/rl_pendulum.py",
         "LICENSES/Apache-2.0.txt","LICENSES/CC-BY-4.0.txt","LICENSES/Gym-0.18.3.txt",
         "LICENSES/KaTeX-MIT.txt","LICENSES/KaTeX-OFL.txt",
         "CITATION.cff","requirements.txt","requirements-full.txt","requirements-check.txt","tools/check_lessons.py")
MATH = re.compile(r'\$\$(.+?)\$\$|(?<!\\)\$([^$\n]+?)\$', re.S)
routes = {"README.md":"index.html", **DOCS}
catalog={}
cases={}
formulas=[]
search=[]
saved={}
counts={"chapters":0,"cells":0,"figures":0}


def rel(page, target):
    return posixpath.relpath(target, str(PurePosixPath(page).parent))


def slug(title):
    return re.sub(r'[^\w一-龥\- ]+', '', title.strip().lower()).replace(' ', '-')


def source_map():
    for letter,(directory,name,limit) in PARTS.items():
        entries=[]
        for file in (ROOT/directory).glob("第*章-*.ipynb"):
            m=title_case.fullmatch(file.name)
            if not m:
                raise ValueError(file.name)
            i=int(m[1])
            src=file.relative_to(ROOT).as_posix()
            page=f"{directory}/{i:02d}.html"
            key=letter+str(i)
            routes[src]=page
            entries.append((i, key, m[2], QUESTIONS[key], page, src))
        entries.sort()
        if [x[0] for x in entries]!=list(range(1,limit+1)):
            raise ValueError(f"请检查 {directory} 的章号")
        catalog[letter]=entries
        routes[directory+"/README.md"]=directory+"/index.html"
    if len(QUESTIONS)!=sum(map(len,catalog.values())):
        raise ValueError("章首提问与目录不一致")
    routes['research/01-changing-maze.ipynb']='research/replication.html'


def markdown(text, src):
    def marker(match):
        i=len(formulas)
        formulas.append([src, (match[1] or match[2]).strip(), bool(match[1])])
        return f'KATEXPLACE{i}HOLDER'
    # 数学中的竖线、反斜线和星号必须在解析列表和表格前保留。
    text=MATH.sub(marker,text)
    text=re.sub(r'(</summary>)\n(?!\n)',r'\1\n\n',text)
    text=re.sub(r'(?<!\n)\n(</details>)',r'\n\n\1',text)
    return md.render(text)


def adapt(markup, src, page, key, label):
    doc=BeautifulSoup(markup,"html.parser")
    headings=[]
    for tag in doc.select('script,style,object,embed,iframe,form'):
        raise ValueError(f"不允许嵌入的标签 {src}: {tag.name}")
    for tag in doc.find_all(True):
        if any(k.lower().startswith("on") for k in tag.attrs):raise ValueError(src)
    for tag in doc.select("a[href], img[src]"):
        attr='href' if tag.name=='a' else 'src'
        url=urlsplit(tag[attr])
        # 本站在在线和离线两种方式下使用同一组书页。
        if tag[attr] in ("https://qiyueqiu.github.io/rl-decision-lab/","https://qiyueqiu.github.io/rl-decision-lab/trial.html"):
            tag[attr]=rel(page,"trial.html" if url.path.endswith("trial.html") else "index.html")
            continue
        if url.scheme and url.scheme not in ['https','http']:raise ValueError(tag[attr])
        if url.scheme or url.netloc:
            if tag.name=='img':raise ValueError('插图需要在本地')
            tag['rel']='noopener noreferrer'
            continue
        dest=posixpath.normpath(posixpath.join(posixpath.dirname(src), unquote(url.path))) if url.path else src
        if dest in routes:dest=routes[dest]
        elif dest not in EXTRA and not re.fullmatch(r'assets/figures/[0-9a-f]{20}[.]png',dest) and dest not in ['projects/实验场.html','projects/驾驶场.html']:
            raise ValueError(f"{src} 缺少 {dest}")
        tag[attr]=(rel(page,dest) if url.path else '')+('#'+unquote(url.fragment) if url.fragment else '')
    for tb in doc.select('table'):
        frame=doc.new_tag("div",attrs={'class':'table','tabindex':'0'})
        tb.wrap(frame)
    seen=set()
    for h in doc.select('h2,h3,h4'):
        text=h.get_text(" ",strip=True)
        text=re.sub(r'KATEXPLACE(\d+)HOLDER',lambda m:formulas[int(m[1])][1],text)
        anchor=slug(text)
        while anchor in seen:anchor+='-2'
        seen.add(anchor)
        h['id']=anchor
        if h.name=='h2' and not h.find_parent('details'):headings.append((anchor,text))
    if key:
        search.append([label, page, QUESTIONS[key], ' '.join(t for _,t in headings)])
    for p in doc.select("p"):
        if p.find('em',recursive=False) and p.get_text(strip=True).startswith('图 '):
            p['class']='caption'
    return str(doc),headings


def div_code(cell,number):
    code="".join(cell["source"])
    hidden=cell.get('metadata',{}).get('jupyter',{}).get('source_hidden',False)
    count=len(code.strip().splitlines())
    open_now=' open' if count<=16 and not hidden else ''
    body=highlight(code,PythonLexer(),HtmlFormatter(nowrap=True))
    heading='展开核对程序' if hidden else f"代码 {number}"
    return f'''<section class="example"><details class="code"{open_now}><summary>{heading}<span>Python · {count} 行</span></summary>
    <button class="copy" type="button">复制</button><pre tabindex="0"><code>{body}</code></pre></details>'''


def notebook(src,page,key,label):
    n=json.loads((ROOT/src).read_text(encoding='utf-8'))
    parts=[]
    number=0
    for i,c in enumerate(n['cells']):
        raw="".join(c['source'])
        if c['cell_type']=='markdown':
            if 'transfer' in c.get('metadata',{}).get('tags',[]):
                card=re.fullmatch(r'### 再试一题　([^\n]+)\n\n([^\n]+)\n\n<details>\n<summary>.*?</summary>\n\n([^\n]+)\n\n</details>',raw.strip())
                if not card or not key or key in cases:raise ValueError(f"请检查迁移题 {src}")
                cases[key]=(*card.groups(),page,label)
            if i==0:raw=re.sub(r'^# [^\n]*\n?', '',raw,count=1)
            if i==len(n['cells'])-1 and 'README.md' in raw and ('上一章' in raw or '下一章' in raw or '目录' in raw) and len(raw)<320:continue
            parts.append(markdown(raw,src))
        elif c['cell_type']=='code':
            number+=1
            if key:counts["cells"]+=1
            parts.append(div_code(c,number))
            for o in c.get('outputs',[]):
                if o['output_type']=='error':raise ValueError(f"{src} 出错")
                if o.get('name')=='stderr':raise ValueError(f"{src} 有旧日志")
                data=o.get('data',{})
                if 'image/png' in data:
                    if key:counts['figures']+=1
                    content=base64.b64decode("".join(data['image/png']))
                    fn='assets/figures/'+hashlib.sha256(content).hexdigest()[:20]+'.png'
                    out=OUT/fn
                    out.parent.mkdir(exist_ok=True,parents=True)
                    out.write_bytes(content)
                    title=f"{label}，第 {number} 个代码单元的运行图"
                    parts.append(f'<button type="button" class="picture" aria-label="放大图像"><img loading="lazy" alt="{esc(title)}" src="{rel(page,fn)}"></button>')
                else:
                    text="".join(o.get("text",data.get('text/plain',[]))).strip('\n')
                    if text:parts.append('<pre class="result" tabindex="0">'+esc(text)+'</pre>')
            parts.append("</section>")
    return adapt("\n".join(parts),src,page,key,label)


def docpage(src,page):
    text=(ROOT/src).read_text(encoding='utf-8')
    label,_,body=text.partition('\n')
    label=label.lstrip('# ').strip()
    content,heads=adapt(markdown(body,src),src,page,None,label)
    search.append([label,page,""," ".join(t for _,t in heads)])
    return label,content,heads


def math_html():
    p=subprocess.run(['node',str(HERE/'math.cjs')],input=json.dumps(formulas),stdout=subprocess.PIPE,encoding='utf-8',check=True)
    return json.loads(p.stdout)


def assets():
    asset=OUT/'assets'
    asset.mkdir(exist_ok=True)
    for name in ['reader.css','reader.js','intro.js','mark.svg']:
        shutil.copyfile(HERE/name,asset/name)
    pkg=HERE/'node_modules/katex'
    css=(pkg/'dist/katex.min.css').read_text(encoding='utf-8')
    (asset/'katex.min.css').write_text(css,encoding='utf-8')
    shutil.copytree(pkg/'dist/fonts',asset/'fonts')
    if (pkg/'LICENSE').read_bytes()!=(ROOT/'LICENSES/KaTeX-MIT.txt').read_bytes():
        raise ValueError('请复查 KaTeX 许可')
    for filename in EXTRA:
        dest=OUT/filename
        dest.parent.mkdir(exist_ok=True,parents=True)
        shutil.copyfile(ROOT/filename,dest)
    source=ROOT/'projects'
    for name in ['实验场.html','驾驶场.html']:
        dest=OUT/'projects'/name
        dest.parent.mkdir(parents=True, exist_ok=True)
        markup=(source/name).read_text(encoding='utf-8')
        if name=='实验场.html':
            markup=markup.replace('<div class="links">','<div class="links"><a href="../index.html">阅读站</a>')
        else:
            markup=markup.replace('<nav>','<nav><a href="../index.html" style="color:white">阅读站</a>',1)
        dest.write_text(markup,encoding='utf-8')
    lab_assets=OUT/'projects/lab'
    lab_assets.mkdir()
    for script in ("city.js","core.js","flight.js","policy.js","routes.js","studio.css","studio.js","workshop.js"):
        shutil.copyfile(source/'lab'/script,lab_assets/script)
    path=OUT/'projects/lab/studio.js'
    s=path.read_text(encoding='utf-8')
    s,n=re.subn(r'(\$\("lesson"\)\.href=).*?;',r'\1String(number).padStart(2,"0")+".html";',s)
    if n!=1:raise ValueError("需要更新实验场章节出口")
    path.write_text(s,encoding='utf-8')
    (OUT/'.nojekyll').touch()


def build():
    source_map()
    assets()
    for group,entries in catalog.items():
        for i,key,t,q,page,src in entries:
            counts["chapters"]+=1
            content,heads=notebook(src,page,key,PARTS[group][1]+f' · {i} '+t)
            saved[page]=shell(page,t,content,heads,catalog,group,i,src,q)
    for src,page in routes.items():
        if src=='README.md':continue
        if src=='research/01-changing-maze.ipynb':
            label="动态迷宫的复验记录"
            content,heads=notebook(src,page,None,label)
        elif src.endswith('.md'):
            label,content,heads=docpage(src,page)
        else:continue
        group=next((k for k,(directory,*_) in PARTS.items() if page==directory+'/index.html'),None)
        saved[page]=shell(page,label,content,heads,catalog,group,None,src,None)
    saved['index.html']=home(catalog)
    if set(cases)!=set(QUESTIONS):raise ValueError("每章应有一道迁移题")
    saved['trial.html']=trial(cases)
    search.append(['独立试读','trial.html','先做决定，再揭晓依据','不看提示 迁移 反例'])
    (OUT/'assets/index.js').write_text('window.bookIndex='+json.dumps(search,ensure_ascii=False)+';\n',encoding='utf-8')
    rendered=math_html()
    for page,body in saved.items():
        body=re.sub(r'KATEXPLACE(\d+)HOLDER',lambda m:rendered[int(m[1])],body)
        dest=OUT/page
        dest.parent.mkdir(exist_ok=True,parents=True)
        dest.write_text(body,encoding='utf-8')
    print(f"{VERSION} · {len(saved)} pages · {len(formulas)} formula occurrences · {counts}")


if __name__=="__main__":
    arg=argparse.ArgumentParser(description=__doc__)
    arg.add_argument("target",type=Path,help="输出目录，必须是新建或空目录")
    OUT=arg.parse_args().target.resolve()
    OUT.mkdir(exist_ok=True,parents=True)
    if any(OUT.iterdir()):arg.error('请给一个空目录')
    build()
