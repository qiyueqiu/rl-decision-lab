# 强化学习决策实验室

[下载离线版 ZIP](https://github.com/qiyueqiu/rl-decision-lab/releases/download/v0.1.0/rl-decision-lab-v0.1.0.zip) · [先试一道题](LEARNING-PLAN.md#先试一道题) · [四篇目录](#四篇共-50-章) · [运行条件](#阅读与运行) · [版本说明](CHANGELOG.md)

**第 8 拍，往左还是往右？** 让两位驾驶员各开一遍图中的小车，前七步完全相同。他们看得一样远，但一位只看眼前，另一位会记下见过的墙。前面有尖刺，后面有一条走过的路。你会怎么选？

![迷宫第一关第七拍，机器人停在上方走廊，右边有尖刺，左边是已经走过的格子。](projects/maze.png)

这是一套面向学过强化学习基础的中文实验教材。四篇共 50 章。你可以先玩、提出解释，再用可重复的实验检验自己的判断。每章都有完整代码和保存的结果。

## 先试十分钟

1. **接手这一局。** 下载并解压完整目录，双击 `projects/实验场.html`，保留同目录的 `lab/` 文件夹。选择“会变化的迷宫”，保持第 1 关的默认设置。点“比较这一关”，再点“回到分歧前接手”，试试你刚才选的方向。无需安装 Python。
2. **换一个条件。** 将视野半径调成全图，先猜两个策略还会不会分歧。想看怎样区分“从没看见”和“看见却忘了”，读[项目第 3 章](projects/第3章-会变化的迷宫.ipynb)中的两段录像。网页与课堂小例子采用不同的地图和步数上限。
3. **自己设计一次。** 从[夜班巡检](LEARNING-PLAN.md#夜班巡检)的题面开始，先别展开解法。口述你保留的状态、最简单的规则，以及什么结果会让你放弃它。可以把编码、运行和画图交给智能体。

## 四篇共 50 章

| 从哪里开始 | 要学会的判断 | 试读 |
| --- | --- | --- |
| [项目篇 · 10 章](projects/README.md) | 规则变了，要重新选动作、补充观测，还是改变任务？ | [火箭着陆](projects/第1章-火箭着陆.ipynb) |
| [进阶篇 · 23 章](course/README.md) | 现有算法在哪里失效，如何设计一项可检验的改进？ | [两个评论家都可能错](course/第5章-TD3算法.ipynb) |
| [数学伴学篇 · 8 章](math/README.md) | 学过的数学在哪些条件下能用，改变前提会怎样？ | [两票赞成值多少](math/第5章-信息与推断.ipynb) |
| [科研篇 · 9 章](research/README.md) | 哪些对照能排除另一种解释，结论能推广多远？ | [封路后规划有用吗](research/第1章-从现象到可检验的假设.ipynb) |

也可以看[学习计划和实验索引](LEARNING-PLAN.md)，按问题选课。四篇分别编号，正式研究与工程交付独立进行。

## 阅读与运行

GitHub 的 [Notebook 预览](https://docs.github.com/en/repositories/working-with-files/using-files/working-with-non-code-files#working-with-jupyter-notebook-files-on-github)只显示已保存的内容。想输入参数或生成复核材料，请在本地 Jupyter 中选择相应的 Python 内核，按顺序运行。篇内 HTML 链接在预览中可能显示源码或提示页，下载后从文件管理器打开。实时驾驶入口是 `projects/驾驶场.html`。

| 想做什么 | Linux 上用 Python 3.10 复跑时的环境 |
| --- | --- |
| 运行项目、数学和科研篇的正式章节 | Python 3.10、Jupyter 内核、NumPy 1.26.4、Matplotlib 3.8.4。见[轻量依赖](requirements.txt)。这 27 章不依赖 PyTorch 或 Gym。科研篇保留随书数据的相对路径 |
| 运行进阶篇 | 在轻量依赖上另加 PyTorch 2.7.0。第 4–7 章还依赖 Gym 0.18.3 的旧版倒立摆环境 |
| 重新采集科研篇的摆杆数据 | 使用含 Gym 0.18.3 和 PyTorch 的独立环境。在空目录执行复验脚本。只读随书记录时可跳过采集 |

已有 Jupyter 的读者，可以在独立的 Python 3.10 环境中用 `python -m pip install -r requirements.txt` 准备轻量依赖，再在编辑器中选择这个环境。文件里保存的 `hrl` 是本地内核名。其他名字也可以，按实际解释器来选。从 Notebook 所在目录启动，注意输入提示，直接回车可以查看默认示例。

**旧版环境的限制**　Gym 0.18.3 的可选依赖声明会让部分安装工具报错。四个倒立摆章节在单独的 Linux 环境中复验过，构建前只调整了安装元数据，使用 PyTorch 2.7.0 CPU 版、SciPy 1.13.1、Pillow 8.2.0、pyglet 1.5.15 和 cloudpickle 1.6.0。请勿直接在日常环境降级。其余 46 章可独立运行。只是想理解这四章的读者可以先看保存的结果。

## 来源与反馈

本教材由 [@qiyueqiu](https://github.com/qiyueqiu) 独立维护，编写与试读使用了智能体辅助。前置知识可查阅张伟楠、沈键、俞勇的[《动手学强化学习》](https://hrl.boyuai.com/)。此处提供[原书 21 章官方链接](PREREQUISITES.md)，原书网页图文不随包分发。

新增代码采用 Apache-2.0，自编教学文字与自制图表采用 CC BY 4.0。混合 Notebook、随附数据与外部材料请分别查阅[许可范围](LICENSE.md)。

[材料来源与复验](SOURCES.md) · [引用信息](CITATION.cff) · [勘误与参与](CONTRIBUTING.md) · [反馈问题](https://github.com/qiyueqiu/rl-decision-lab/issues)
