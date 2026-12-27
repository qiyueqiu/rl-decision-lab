"""复核离线文件、站内链接、图片、公式和章节结构。"""
from collections import Counter
from pathlib import Path
import re
import sys
from urllib.parse import urlsplit, unquote
from bs4 import BeautifulSoup

def check(folder):
    root=Path(folder).resolve()
    anchors={}
    refs=[]
    errors=[]
    counts=Counter()
    for path in sorted(root.rglob("*.html")):
        name=path.relative_to(root).as_posix()
        raw=path.read_text(encoding="utf-8")
        doc=BeautifulSoup(raw,"html.parser")
        counts["pages"]+=1
        if not doc.title or 'KATEXPLACE' in raw or doc.select_one('.katex-error'):
            errors.append(f"{name} 未渲染完成")
        for node in doc.select('img'):
            if not node.has_attr('alt'):
                errors.append(f"{name} 插图缺少说明")
        counts['equations']+=len(doc.select('.katex'))
        ids=[x['id'] for x in doc.select('[id]')]
        anchors[path]=set(ids)
        if len(ids)!=len(set(ids)):errors.append(f"{name} 出现重复锚点")
        if re.fullmatch(r"\w+/\d\d\.html",name):
            counts['chapters']+=1
            if len(doc.select('article'))!=1 or len(doc.select('main h1'))!=1:
                errors.append(f"{name} 缺少题目或正文")
            counts["code"]+=len(doc.select('article .example'))
            counts["pictures"]+=len(doc.select('article .picture'))
        for tag in doc.select('[href],[src]'):
            attr='href' if tag.has_attr('href') else 'src'
            url=tag[attr]
            parsed=urlsplit(url)
            if parsed.scheme in ["http","https"] and tag.name=="a":continue
            if parsed.scheme or parsed.netloc:
                errors.append(f"{name} 引用了非本地资源 {url[:90]}")
                continue
            dest=(path.parent/unquote(parsed.path)).resolve() if parsed.path else path
            refs.append((name,url,dest,unquote(parsed.fragment)))
    for name,url,dest,anchor in refs:
        if not dest.is_relative_to(root) or not dest.is_file():
            errors.append(f"{name} 路径缺失 {url}")
        elif anchor and anchor not in anchors.get(dest,set()):
            if dest.name=="实验场.html" and re.fullmatch(r'p([1-9]|10)',anchor):continue
            errors.append(f"{name} 锚点缺失 {url}")
    css=root/'assets/katex.min.css'
    for url in re.findall(r'url\(([^)]+)\)',css.read_text(encoding='utf-8')):
        if not (css.parent/url.strip("'\"")).is_file():errors.append(f"缺少数学字体 {url}")
    print(dict(counts),len(refs),"local references")
    if counts['chapters']!=50 or not counts['equations']:errors.append("章节或公式缺失")
    if errors:raise SystemExit('\n'.join(dict.fromkeys(errors)))

if __name__=='__main__':check(sys.argv[1])
