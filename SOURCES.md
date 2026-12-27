# 材料来源与复验

本项目是独立的强化学习实验教材。文中“原书”指张伟楠、沈键、俞勇的[《动手学强化学习》](https://hrl.boyuai.com/)。感谢原作者与[上游代码仓库](https://github.com/boyu-ai/Hands-on-RL)的贡献者。这里的练习、试读意见及实验结论由本项目负责。

## 哪些材料来自哪里

| 材料 | 来源及范围 | 核对方法 |
| --- | --- | --- |
| 原书正文、原图、排版公式及课件 | 请查阅[原书网站](https://hrl.boyuai.com/)和[官方课件](https://hrl.boyuai.com/slides/)。这些材料的使用条件应向相应权利人确认 | 上游 README 单独说明了[代码版的用途](https://github.com/boyu-ai/Hands-on-RL/tree/4a151a4bfeafd3061c0e0ef59bece25ca8fb2bf8) |
| [随书单摆](course/rl_pendulum.py) | 以 [Gym 0.18.3 的单摆](https://github.com/openai/gym/blob/0.18.3/gym/envs/classic_control/pendulum.py)和[初始随机流](https://github.com/openai/gym/blob/0.18.3/gym/utils/seeding.py)为数值参照，改写为只依赖 NumPy 的教学模型。另见[许可](LICENSES/Gym-0.18.3.txt) | 对照初始观测、力矩裁剪、报酬、先更新角度再限速的时序以及每局 200 步的边界 |
| [摆杆实验模型](research/pendulum/models.py) | 改自[上游第 18 章](https://github.com/boyu-ai/Hands-on-RL/blob/4a151a4bfeafd3061c0e0ef59bece25ca8fb2bf8/第18章-离线强化学习.ipynb)中的 SAC 和 CQL 实现。提取成模块，显式绑定设备，允许调整均匀采样的范围与密度 | 文件头有修改说明。上游代码的[许可文本](https://github.com/boyu-ai/Hands-on-RL/blob/4a151a4bfeafd3061c0e0ef59bece25ca8fb2bf8/LICENSE)为 Apache-2.0。默认采用实际力矩密度。采集旧日志及 A、B、C 组显式复现上游的旧密度，D、E 组采用修正密度。比较时请读[科研篇第 4 章](research/第4章-复现与基线选择.ipynb) |
| 论文、算法与论文中的数字 | 各章在相关小节或参考文献中指向原始工作。[科研篇第 2 章](research/第2章-文献与问题定位.ipynb)取自 [TD3 论文表 2](https://proceedings.mlr.press/v80/fujimoto18a/fujimoto18a.pdf#page=8)的几项数值只供练习复算差值 | 区分论文报告、教学构造与本地重跑。引用原始研究结果时请直接引用原论文 |
| 十个交互关卡、实时驾驶场、各章图与数值练习 | 关卡在浏览器本地运行，图表可从对应单元格重新生成。练习中的服务、机器人与测试任务均为教学模型 | 先看每项任务中能看到什么、何时决策、怎样计分。网页和同名 Notebook 可能采用不同的动作空间与时间尺度 |

## 复验记录

| 数据 | 生成方式与可复核范围 |
| --- | --- |
| [迷宫主实验](research/maze_results.csv)、[对照](research/maze_control.csv)与[曲线](research/maze_curves.png) | 运行[动态迷宫实验](research/01-changing-maze.ipynb)。主实验 240 条记录使用种子 10–29，四组对照 80 条记录使用种子 30–49。核对种子、条件、状态指纹和抵达次数，耗时随设备和负载变化。详见[短报告](research/01-review.md) |
| [摆杆回放](research/pendulum/replay.npz)、[第一批评估](research/pendulum/pilot.csv)与[订正后的对照](research/pendulum/density.csv) | 从新目录用绝对路径调用[复验脚本](research/pendulum/reproduce.py)，保留同目录模型和进阶篇的单摆模块。回放含 4,000 条仿真转移。保持采集日志不变。A、B、C 三组共 120 条，D、E 两组共 80 条。每组使用两个相同编号的训练种子，每次训练后在 20 个共同起点评估。数据只支持这次小预算对照 |
| [科研篇第 9 章](research/第9章-独立复核与写作.ipynb)的下载材料 | 在本地运行第 9.6–9.7 节，按选择的配置生成报告、121 行记录和复核说明。自由输入的判断不写进下载包。静态预览可直接读示例表格 |

## 如何引用一次结果

引用教材中的实验时，写清篇名、章节、小节、所用版本或提交、配置和结果来源。重跑时另存输出，报告会改变结论的差异。若复用了上游代码，同时保留相应出处、修改说明和许可。本文只记录来源与复验范围，具体许可应查阅所用版本随附的许可文件。

## 选读、试读和离线阅读

[前沿选读](course/README.md#从本章走到一篇新论文)标明本次选读日期，保留原始预印本链接。第 13 章的放置计数与第 22 章的分组概率都是教学构造，未复现相应论文的大规模机器人或语言模型训练。试读由智能体在教材和浏览器上完成，范围包括决策反例、交互和结果核对，未测量真人的学习增益。

阅读版从各章保存的文字和图片生成。网页仅使用本地的样式、数学字体、已排版的公式和脚本，KaTeX 的许可与字体声明见[许可说明](LICENSE.md)。交互入口共用项目篇的关卡和策略，试读页从 Notebook 抽取同一题面与折页答案。
