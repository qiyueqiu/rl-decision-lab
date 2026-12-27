# 在本地生成阅读版

公开的四篇 Notebook 和 Markdown 是正文源文件。构建时只读取已保存的输出，不在浏览器执行 Python。所有公式预先排版，搜索与互动从本地脚本载入，离线打开无需服务器。阅读器尝试在当前浏览器保存最近一页的路径，不保存试读答案。禁用存储时其他功能仍可用。

在仓库根目录使用独立的 Python 3.10 以上环境、Node.js 20 以上和 npm。先按[运行说明](../RUNNING.md)复核修订过的章节。再执行下列命令。

~~~sh
python -m pip install -r reader/requirements.txt
npm ci --prefix reader --ignore-scripts
python reader/build.py site
python reader/check.py site
~~~

输出目录须为空。打开生成的 site/index.html。复核首页的第 8 拍、只删去一堵墙的记忆、全图对照、实验场返回正文、章节搜索和窄屏下的公式。最后一项脚本检查站内路径、锚点和排版资源，交互仍须在浏览器中实际验证。

新增一章时同步修改分篇目录、学习计划、layout.py 的章数、questions.txt 的提问与检查脚本。新增附录需在 build.py 中列出要公开的文件和路由。脚本仅用于本项目维护者已审阅的输入。

各章小结前的迁移题来自带有 transfer 标签的 Markdown 单元格。阅读版复用题面和折页答案，打开试读题时只在浏览器内重排，揭晓后才显示出处。题目和答案各写成一个自然段，在题面内避免放入方法名或章名。重建后检查一轮共 50 道，没有重复或丢失。

发布前从已审阅的干净提交重建页面。确认 site 中没有临时材料，再用 `python reader/pack.py site dist` 制作包含源码和阅读版的 ZIP 及校验文件。源码取自本仓库当前提交，离线版的“查看 Notebook”改为同包相对路径。若浏览器把本地 Notebook 显示为文本，请在 Jupyter 中打开。打包脚本不会推送、变更仓库设置或发布版本。
