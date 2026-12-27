"""在独立教材仓库中，用当前提交和验证过的静态站制作可离线展开的版本包。"""
from datetime import datetime,timezone
import argparse
import hashlib
from pathlib import Path
import posixpath
import re
import subprocess
from urllib.parse import unquote
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

from layout import REPO, VERSION, ZIP
from check import check

ROOT=Path(__file__).resolve().parent.parent


def git(*args):
    return subprocess.check_output(["git",*args],cwd=ROOT)


def bundle(site,out):
    if not (ROOT/'CITATION.cff').exists() or f'version: "{VERSION[1:]}"' not in (ROOT/'CITATION.cff').read_text(encoding='utf8'):
        raise ValueError('请检查教材仓库和版本号')
    if git('status','--porcelain','--untracked-files=no').strip():
        raise ValueError('请先提交要发布的修订')
    files={}
    stamp=int(git("show","-s","--format=%ct","HEAD"))
    when=datetime.fromtimestamp(stamp,timezone.utc).timetuple()[:6]
    for row in git("ls-tree","-r","-z","HEAD").split(b'\0'):
        if not row:continue
        info,path=row.split(b'\t',1)
        mode,kind,oid=info.split()
        name=path.decode()
        if kind!=b'blob' or mode not in (b'100644',b'100755'):raise ValueError(name)
        if name.startswith(('original/','read/','.github/')) or Path(name).name in ('studies.md','research-roadmap.md','AGENTS.md','CLAUDE.md'):
            raise ValueError('请检查公开范围 '+name)
        files[name]=git("cat-file","blob",oid.decode())
    check(site)
    if sum(p.endswith('.ipynb') for p in files)!=51:raise ValueError('检查章节数')
    for p in sorted(site.rglob('*')):
        if p.is_symlink():raise ValueError(p)
        if not p.is_file():continue
        name="read/"+p.relative_to(site).as_posix()
        data=p.read_bytes()
        if p.suffix=='.html':
            def source(m):
                target=unquote(m[1])
                if target not in files:raise ValueError(target)
                return 'href="'+posixpath.relpath(target,posixpath.dirname(name))+'"'
            text=re.sub('href="'+re.escape(f'{REPO}/blob/{VERSION}/')+'([^"]+)"',source,data.decode())
            text=text.replace('href="'+ZIP+'">下载离线版','href="'+posixpath.relpath("README.md",posixpath.dirname(name))+'">离线包说明')
            data=text.encode()
        files[name]=data
    out.mkdir(exist_ok=True,parents=True)
    packet=out/f"rl-decision-lab-{VERSION}.zip"
    sums=out/"SHA256SUMS.txt"
    if packet.exists() or sums.exists():raise FileExistsError('请选新的输出位置')
    with ZipFile(packet,'x') as z:
        for name,data in sorted(files.items()):
            info=ZipInfo("rl-decision-lab/"+name,when)
            info.create_system=3
            info.external_attr=0o100644<<16
            z.writestr(info,data,compress_type=ZIP_DEFLATED,compresslevel=9)
    with ZipFile(packet) as z:
        if z.testzip() or len(files)!=len(z.namelist()):raise ValueError('归档核对失败')
    digest=hashlib.sha256(packet.read_bytes()).hexdigest()
    sums.write_text(f"{digest}  {packet.name}\n",encoding='utf-8')
    print(digest,packet.stat().st_size,len(files))


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site",type=Path,help="本次从干净副本新生成的阅读站目录")
    parser.add_argument("out",type=Path,help="生成压缩包和校验文件的目录")
    args=parser.parse_args()
    bundle(args.site.resolve(),args.out.resolve())
