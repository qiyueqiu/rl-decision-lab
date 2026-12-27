# 强化学习决策实验室

[在线阅读](https://qiyueqiu.github.io/rl-decision-lab/) · [抽一道迁移题](https://qiyueqiu.github.io/rl-decision-lab/trial.html) · [下载离线版 ZIP](https://github.com/qiyueqiu/rl-decision-lab/releases/download/v0.2.0/rl-decision-lab-v0.2.0.zip) · [先试一道题](LEARNING-PLAN.md#先试一道题) · [四篇目录](#四篇共-50-章) · [运行条件](#阅读与运行) · [版本说明](CHANGELOG.md)

**第 8 拍，往左还是往右？** 让两位驾驶员各开一遍图中的小车，前七步完全相同。他们看得一样远，但一位只看眼前，另一位会记下见过的墙。前面有尖刺，后面有一条走过的路。你会怎么选？

![迷宫第一关第七拍，机器人停在上方走廊，右边有尖刺，左边是已经走过的格子。](projects/maze.png)

这是一套面向学过强化学习基础的中文实验教材。四篇共 50 章。你可以先玩、提出解释，再用可重复的实验检验自己的判断。每章都有完整代码和保存的结果，小结前另有一道能迁移到新场景的练习。

## 先试十分钟

1. **接手这一局。** [直接进入迷宫](https://qiyueqiu.github.io/rl-decision-lab/projects/实验场.html#p3)，也可以下载并解压完整目录，双击 `projects/实验场.html`，保留同目录的 `lab/` 文件夹。选择“会变化的迷宫”，保持第 1 关的默认设置。点“比较这一关”，再点“回到分歧前接手”，试试你刚才选的方向。无需安装 Python。
2. **换一个条件。** 将视野半径调成全图，先猜两个策略还会不会分歧。想看怎样区分“从没看见”和“看见却忘了”，读[项目第 3 章](projects/第3章-会变化的迷宫.ipynb)中的两段录像。网页与课堂小例子采用不同的地图和步数上限。
3. **自己设计一次。** 从[夜班巡检](LEARNING-PLAN.md#夜班巡检)的题面开始，先别展开解法。口述你保留的状态、最简单的规则，以及什么结果会让你放弃它。可以把编码、运行和画图交给智能体。

## 四篇共 50 章

| 从哪里开始 | 要学会的判断 | 试读 |
| --- | --- | --- |
| [项目篇 · 10 章](projects/README.md) | 规则变了，要重新选动作、补充观测，还是改变任务？ | [火箭着陆](projects/第1章-火箭着陆.ipynb) |
| [进阶篇 · 23 章](course/README.md) | 现有算法在哪里失效，如何设计一项可检验的改进？ | [两个评论家都可能错](course/第5章-TD3算法.ipynb) |
| [数学伴学篇 · 8 章](math/README.md) | 学过的数学在哪些条件下能用，改变前提会怎样？ | [两票赞成值多少](math/第5章-信息与推断.ipynb) |
| [科研篇 · 9 章](research/README.md) | 哪些对照能排除另一种解释，结论能推广多远？ | [封路后规划有用吗](research/第1章-从现象到可检验的假设.ipynb) |

也可以看[学习计划和实验索引](LEARNING-PLAN.md)，按问题选课。沿用原有七个单元的[前沿选读](course/README.md#从本章走到一篇新论文)把近期工作对应到可核对的实验。四篇分别编号，正式研究与工程交付独立进行。

## 阅读与运行

直接在线阅读或下载上方的完整离线包，解压后打开 `read/index.html`。书页、公式、章节检索、五十道随机迁移题和十个关卡都能在浏览器离线使用。文件夹里的 `course`、`projects`、`math` 和 `research` 保存对应的源 Notebook。GitHub 自动生成的源码包只包含阅读站的[构建材料](reader/README.md)。

GitHub 的 [Notebook 预览](https://docs.github.com/en/repositories/working-with-files/using-files/working-with-non-code-files#working-with-jupyter-notebook-files-on-github)只显示已保存的内容。想输入参数或生成复核材料，请在本地 Jupyter 中选择相应的 Python 内核，按顺序运行。篇内 HTML 链接在预览中可能显示源码或提示页，下载后从文件管理器打开。实时驾驶入口是 `projects/驾驶场.html`。

在单独的 Python 3.10 或 3.11 环境中选择一条路径。已有 Jupyter 或编辑器的读者只需让它使用对应的 Python 解释器。每章从头运行，出现输入框时可以直接回车使用默认示例。

| 想做什么 | 如何准备 |
| --- | --- |
| 打开阅读站、玩十关和驾驶场 | 只需要浏览器，离线版保留完整目录 |
| 运行项目、数学和科研篇 27 章 | `python -m pip install -r requirements.txt` |
| 运行所有 50 章或重新采集摆杆数据 | `python -m pip install -r requirements-full.txt`，默认可在 CPU 上运行 |
| 批量复核结果 | 在所选环境另装 `requirements-check.txt`，运行 `python tools/check_lessons.py p3 m5 r4`。不指定章节时复核全部 50 章 |

进阶第 4–7 章和科研篇复验使用[随书单摆](course/rl_pendulum.py)。数值模型、初值和计时约定沿用旧版实验，无需安装 Gym。复跑请保留目录结构。环境核对方法、不同系统的测试范围以及重现数据的步骤见[运行说明](RUNNING.md)。

## 来源与反馈

本教材由 [@qiyueqiu](https://github.com/qiyueqiu) 独立维护，编写与试读使用了智能体辅助。前置知识可查阅张伟楠、沈键、俞勇的[《动手学强化学习》](https://hrl.boyuai.com/)。此处提供[原书 21 章官方链接](PREREQUISITES.md)，原书网页图文不随包分发。

新增代码采用 Apache-2.0，自编教学文字与自制图表采用 CC BY 4.0。混合 Notebook、随附数据与外部材料请分别查阅[许可范围](LICENSE.md)。

[材料来源与复验](SOURCES.md) · [引用信息](CITATION.cff) · [勘误与参与](CONTRIBUTING.md) · [反馈问题](https://github.com/qiyueqiu/rl-decision-lab/issues)
