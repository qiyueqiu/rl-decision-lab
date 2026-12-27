"""在当前解释器的独立内核中顺序复跑四篇。默认输入，不写回 Notebook。"""
import argparse
import csv
import io
import json
import os
from pathlib import Path
import re
import sys
import tempfile
import time
import base64
import traceback

import nbformat
from nbclient import NotebookClient
from PIL import Image, ImageChops

ROOT = Path(__file__).resolve().parents[1]
PARTS = {"p": ("projects", 10), "m": ("math", 8), "r": ("research", 9), "c": ("course", 23)}


def chapter(key):
    folder, count = PARTS[key[0]]
    if int(key[1:]) not in range(1, count + 1):
        raise ValueError(f"章节不存在 {key}")
    [f] = (ROOT / folder).glob(f"第{int(key[1:])}章-*.ipynb")
    return f


def stdout(cell):
    s = "".join(o.text for o in cell.get("outputs", []) if o.get("name") == "stdout")
    return re.sub(r"\r\n", "\n", s).strip()


def images(cell):
    for out in cell.get("outputs", []):
        png = out.get("data", {}).get("image/png")
        if png:
            with Image.open(io.BytesIO(base64.b64decode(png))) as im:
                yield im.convert("RGBA")


def check(key):
    path = chapter(key)
    before = nbformat.read(path, as_version=4)
    nbformat.validate(before)
    fresh = nbformat.read(path, as_version=4)
    for c in fresh.cells:
        if c.cell_type == "code":
            c.outputs, c.execution_count = [], None
    NotebookClient(fresh, kernel_name="rl-local-check", timeout=360,
                   resources={"metadata": {"path": str(path.parent)}}).execute()
    nbformat.validate(fresh)
    cells = figures = 0
    different = []
    for i, (c, b) in enumerate(zip(fresh.cells, before.cells), 1):
        if c.cell_type != "code":
            continue
        cells += 1
        if c.execution_count != cells:
            raise RuntimeError(f"单元格 {i} 执行顺序异常")
        if stdout(c) != stdout(b):
            different.append(f"text-{i}")
        actual, stored = list(images(c)), list(images(b))
        if len(actual) != len(stored):
            raise RuntimeError(f"单元格 {i} 输出图数量有变化 {len(actual)} vs {len(stored)}，类型 {[list(o.get('data',{})) for o in c.outputs]}")
        for x, y in zip(actual, stored):
            figures += 1
            if x.size != y.size or any(channel.getbbox() for channel in ImageChops.difference(x,y).split()):
                different.append(f"figure-{i}")
    return cells, figures, " ".join(different)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("chapters", nargs="*", help="如 p3 m5 r4 c5，留空表示全部")
    parser.add_argument("--report", type=Path, help="写入一个新的 CSV 报告")
    parser.add_argument("--strict", action="store_true", help="要求文字和图像像素也一致")
    args = parser.parse_args()
    keys = args.chapters or [k+str(i) for k, (_,n) in PARTS.items() for i in range(1,n+1)]
    if args.report and args.report.exists():
        parser.error("报告文件已存在，请换一个文件名")
    results = []
    with tempfile.TemporaryDirectory(prefix="rl-read-") as d:
        kernel = Path(d)/"kernels"/"rl-local-check"
        kernel.mkdir(parents=True)
        spec = dict(language="python",display_name="RL local check",
                    argv=[sys.executable,"-m","ipykernel_launcher","-f","{connection_file}"])
        (kernel/"kernel.json").write_text(json.dumps(spec), encoding="utf-8")
        os.environ.update(JUPYTER_PATH=d, IPYTHONDIR=str(Path(d)/"ipython"),
                          PYTHONUTF8="1", MPLBACKEND="module://matplotlib_inline.backend_inline",
                          OMP_NUM_THREADS="1", OPENBLAS_NUM_THREADS="1",
                          MKL_NUM_THREADS="1", CUDA_VISIBLE_DEVICES="", PYTHONDONTWRITEBYTECODE="1")
        for key in keys:
            start = time.monotonic()
            try:
                cells, count, diff = check(key.lower())
                status = "ok"
            except Exception as exc:
                traceback.print_exc()
                status,cells,count,diff = "error",0,0,type(exc).__name__
            results.append((key,status,cells,count,diff,round(time.monotonic()-start,2)))
            print(*results[-1],flush=True)
    if args.report:
        with args.report.open("x",newline="",encoding="utf-8") as out:
            writer = csv.writer(out,lineterminator="\n")
            writer.writerow(["lesson","status","cells","figures","differences","seconds"])
            writer.writerows(results)
    n_ok=sum(r[1]=="ok" for r in results)
    print(f"{n_ok}/{len(results)} executed. {sum(r[2] for r in results)} cells, "
          f"{sum(r[3] for r in results)} figures, {sum(bool(r[4]) for r in results)} lessons to compare.")
    return int(n_ok != len(keys) or (args.strict and any(r[4] for r in results)))


if __name__ == "__main__":
    sys.exit(main())
