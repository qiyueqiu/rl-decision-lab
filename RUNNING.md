# 运行与复核

第一次阅读可直接使用静态页面。运行 Python 实验时，请先把完整目录解压。不要为了本教材改动其他课程的环境。下面的命令均从书稿根目录开始。

## 选一个环境

使用单独的 Python 3.10 或 3.11。只学项目、数学和科研篇的正式章节时，用 `requirements.txt` 代替下面的 `requirements-full.txt` 即可。两个清单都包含内核。若已有 JupyterLab 或支持 Notebook 的编辑器，可跳过安装界面，直接选择环境里的 Python。

**Windows**　在命令提示符执行。

~~~bat
py -3.11 -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements-full.txt jupyterlab
.venv\Scripts\python.exe -m jupyterlab
~~~

**Linux 和 macOS**　若本机只有 Python 3.10，把第一行改为 `python3.10`。

~~~sh
python3.11 -m venv .venv
.venv/bin/python -m pip install -r requirements-full.txt jupyterlab
.venv/bin/python -m jupyterlab
~~~

打开任一章，从第一个代码格开始。文件中的 `hrl` 是保存时的内核名。若没有同名内核，在当前会话中选择刚准备的解释器。部分阅读器会隐藏输入格，点击省略号即可展开。出现输入框时先选一个动作，也可以回车看示范。工作目录应是 Notebook 所在的文件夹。

## 从新内核核对结果

用刚选定的解释器运行以下命令。Windows 可将 `python` 换为 `.venv\Scripts\python.exe`，Linux 或 macOS 换为 `.venv/bin/python`。

~~~sh
python -m pip install -r requirements-check.txt
python tools/check_lessons.py p3 m5 r4
python tools/check_lessons.py --report run.csv
~~~

字母 p、m、r、c 分别代表项目、数学、科研和进阶。第一条复跑命令只需要轻量依赖。第二条会从头执行全部 50 章，要求完整依赖和一个尚不存在的报告名。脚本从当前解释器启动内核，用默认输入运行，核对图像数量、标准输出和像素，保留原文件。运行异常、图像缺失会报错。随机训练、渲染器和数值库可能造成差异，报告按单元格列出差异，`--strict` 会把差异也视为失败。

若绘图只显示文字，核对内核中实际安装的 IPython 与依赖清单是否一致，然后重启内核。首次运行进阶第 4 章时，应能看到两张回放与评估图。不同平台的小数误差可能在交互训练中被放大，应重新读本机逐种子的结果，再判断结论适用范围。

## 单独复验数据

- [迷宫](research/01-changing-maze.ipynb)是独立实验附件，运行后写入新的 `maze-run-` 子目录，保留随书记录。
- [摆杆](research/pendulum/reproduce.py)的训练需要完整环境。保留脚本、[模型](research/pendulum/models.py)和[单摆](course/rl_pendulum.py)的相对位置。在另一个空目录中，用上述解释器以绝对路径调用脚本。它会生成一份回放和两份逐局表，拒绝覆盖已存在的数据。科研第 4 章只读取随书版本。
- 本书的单摆只模拟倒立摆任务。它不提供通用环境注册和动画接口。原书课程其他环境的版本要求仍按各自说明处理。

## v0.2.0 在哪些环境里跑过

下表记录默认输入下的独立内核复跑。每个章节从头执行。图像比较逐像素检查 RGBA，文字比较核对标准输出。保存的插图用作一次实验的记录。手动输入、训练种子或运行环境变化时应重新读数。

| 环境 | 实际覆盖 | 结果 |
| --- | --- | --- |
| Linux x86-64，Python 3.10.20，CPU PyTorch 2.7.0 | 50 章，406 个代码单元，72 张图 | 文字和像素与保存输出一致。环境不含 Gym |
| 原生 Windows x86-64，Python 3.11.9，CPU PyTorch 2.7.0 | 同样的 50 章 | 全部执行完成。进阶第 4 章有文字与图像差异。进阶第 9、10、13、20、21 章有图像像素差异，标准输出相同 |
| Linux x86-64，Python 3.10.20，CPU PyTorch 2.2.2 | 进阶篇 23 章，174 个代码单元，34 张图 | 全部执行完成。第 9 章图像有差异。第 13 章的预测数值和图像有差异，两个动作序列的累计奖励估计从 5.61、0.86 变为 5.59、0.88 |
| macOS，Apple Silicon 和 Intel 的 Python 3.11 目标 | 仅核对预编译依赖是否可解析 | 完整清单分别选择 PyTorch 2.7.0 和 2.2.2。没有在 Mac 上执行 Notebook |

[进阶第 4 章](course/第4章-噪声网络与Rainbow算法.ipynb)图 4-2 是在线训练，末次的“优先减均匀”在两套环境下依次为 (10.0, 318.4) 与 (−52.4, 337.9)。原有训练步数、梯度更新数、初始评估和图像数量都通过核对。只有两对训练种子，不能据此宣布一种方法稳定胜出。

[随书单摆](course/rl_pendulum.py)与旧版数值环境做了 7,200 次单步对照，另从空目录重新生成回放和两份逐局表，三个文件在本次 Linux 复核中与保存的文件逐字节一致。这项核对覆盖教材使用的数值行为。原书其他 Gym 任务仍按各自的环境要求运行。
