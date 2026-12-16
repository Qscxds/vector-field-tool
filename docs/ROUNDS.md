# 轮次对照表

交付物按轮次编号：`docs/round-NN-summary.md`（总结）、`round-NN-decisions.md`（决定记录）、`round-NN-open-questions.md`（遗留问题）；第 1 轮只有一份交接文档。编号从 2026-09-28（第 11 轮）起统一改名，此前每轮用字母代号；**git tag 和提交前缀仍用代号**（历史不能改写），下表是两者的对照。以后每轮顺延：第 12 轮的交付物是 `round-12-*.md`。

| 轮次 | 原代号 | 日期 | 收尾 tag | 交付物 | 这一轮做了什么 |
|---|---|---|---|---|---|
| 1 | P0 | 2026-09-02 | `p0-verified` | [round-01-handoff.md](round-01-handoff.md) | 骨架：Next.js + MCP 端点 + `ping` 工具 + widget 在 Claude 里渲染出来；技术栈选型验证 |
| 2 | NIGHT（A–E 段） | 2026-09-02 | `night-final` | [summary](round-02-summary.md) · [decisions](round-02-decisions.md) · [open-questions](round-02-open-questions.md) | 夜跑：纯计算内核（解析、采样、积分、平衡点、分类）、六个工具、渲染、网页壳、widget |
| 3 | S/F/G | 2026-09-02/03 | `g-widget-done` | [summary](round-03-summary.md) · [decisions](round-03-decisions.md) · [open-questions](round-03-open-questions.md) | 推 GitHub、沙箱探针、微分形式 + 类型识别 + 恰当方程隐式解、双语文案、等比视口、缩放平移、悬停预览、widget 本地计算 |
| 4 | H | 2026-09-02/03 | `h2-reviewed` | [summary](round-04-summary.md) · [decisions](round-04-decisions.md) · [open-questions](round-04-open-questions.md) | 上线准备（Vercel、成本上限）、按数学优先重新拍板十条、对抗式审查 14 条修复 |
| 5 | I–L | 2026-09-08/09 | `l-mcp-done` | [summary](round-05-summary.md) · [decisions](round-05-decisions.md) · [open-questions](round-05-open-questions.md) | 记号改为 dy/dt、等比开关；平衡点 / 唯一性 / 非自治 / 二阶的数学（三轮审查修复）；网站：URL 状态、/embed、/help、预设、触屏、PNG、元数据；工具描述的 call-first 规则；widget l-1 |
| 6 | M–O | 2026-09-09 | `o-mcp-done` | [summary](round-06-summary.md) · [decisions](round-06-decisions.md) · [open-questions](round-06-open-questions.md) | 英文默认、文案精简与折叠、/help 重排、内核冻结；轨线删除 / 撤销 / 长按、初值输入、解的查询与 `query_solution`；widget o-1 |
| 7 | PQR | 2026-09-15 | `r-ops-done` | [summary](round-07-summary.md) · [decisions](round-07-decisions.md) · [open-questions](round-07-open-questions.md) | 教授第一次反馈：二阶记号 (t, x, x')、同类漏洞普查；时间序列视图；运维（上限、CI、报告问题） |
| 8 | S | 2026-09-15 | `s-changelog-done` | [summary](round-08-summary.md) | 首页更新说明（changelog）、MCP 重新添加提示、视图控件清理 |
| 9 | T–W | 2026-09-18 | `w-lecture-done` | [summary](round-09-summary.md) · [decisions](round-09-decisions.md) · [open-questions](round-09-open-questions.md) | 符号参数与链接、参数滑块与实时重算、零斜线 / 特征方向 / 分界线、讲课模式；widget t-1 |
| 10 | Y | 2026-09-18 | `y-polish-done` | [summary](round-10-summary.md) | T–W 遗留小修：siny 护栏、ln、讲课模式保留位置、拍频纵轴、50 ms 预算；widget y-1 |
| 11 | Z | 2026-09-28 | 见 round-11-summary | [summary](round-11-summary.md) · [decisions](round-11-decisions.md) · [open-questions](round-11-open-questions.md) | 四个「写成系统」的预设改名并写明 y = x'（孪生互链）；新增「两张一起」视图并联动，视图切换移到图的正上方；widget 新增解的图像（z-1）；交付物按轮次改名 |
| 12 | AA | 2026-10-25 | 见 round-12-summary | [summary](round-12-summary.md) · [decisions](round-12-decisions.md) · [open-questions](round-12-open-questions.md) | 幂级数与解的公式：新的精确模块 lib/series（常点的幂级数推导、拆成基本解、收敛半径下界、正则奇点的 Frobenius 级数；常系数方程拆成齐次解 + 特解，含共振）；网页「级数与解的公式」面板（滑块、图）；预设新增一章；两个只返回文字的 MCP 工具（widget 不变，仍 z-1） |
| 13 | AB | 2026-11-05 | 见 round-13-summary | [summary](round-13-summary.md) · [decisions](round-13-decisions.md) · [open-questions](round-13-open-questions.md) | 特征值与特征方向：常系数线性系统的精确特征值分析（新模块 lib/eigen：矩阵、特征方程、√ 与复数特征值、整数特征向量、类型、通解），其他系统逐个平衡点线性化；复特征值画 a、b 与旋转方向；指针贴靠特征直线 / 分界线 / 结点短线段；预设新增一章；工具附精确特征值分析与 showEigen；widget z-2 |
| 14 | AC | 2026-12-11 | 见 round-14-summary | [summary](round-14-summary.md) · [decisions](round-14-decisions.md) · [open-questions](round-14-open-questions.md) | 飓风与洋流模拟器（/hurricane）：全屏 16:9 课堂演示，粒子海流、飓风三阶段、浮标与相图联动（第 6 小时读数与设计逐位相同）、复平面特征值、纬度与小地球、三种对比、演示键 1–9；新的纯模块 lib/ocean（widget 不变，仍 z-2） |
| 15 | AD | 2026-12-14 | 见 round-15-summary | [summary](round-15-summary.md) · [decisions](round-15-decisions.md) · [open-questions](round-15-open-questions.md) | 模拟器的课堂模式（/hurricane?mode=lecture&scene=9）：9 → 7 → 6 三关验证实部、虚部大小、旋转方向；相图与复平面优先、精确停在 24 / 24 / 6 h、每关一问（Q 出题、再按揭晓）；新的纯模块 lib/ocean/lecture（普通模式 1–9 不变，widget 仍 z-2） |
| 16 | AE | 2026-12-15 | 见 round-16-summary | [summary](round-16-summary.md) · [decisions](round-16-decisions.md) · [open-questions](round-16-open-questions.md) | /hurricane 按课件重做成简洁的洋流实验：阻尼、纬度、半球、自由探索四个实验，全部用闭式解；速度相图 + 特征值 / u(t) / 位置 + 数值表 + 答案；风暴模拟器和课堂模式整体删除，旧链接仍可打开（lib/ocean/experiments + components/ocean/OceanLab，widget 仍 z-2） |
| 17 | AF | 2026-12-15 | 见 round-17-summary | [summary](round-17-summary.md) · [decisions](round-17-decisions.md) · [open-questions](round-17-open-questions.md) | /hurricane 服务最终版课件《Ekman's equation》：新视图「Ekman 螺旋」（深度是变量，三维水柱按定理 1 按比例画，纬度 / 风速 / 摩擦 A 或三种 A(z) / 查看深度，表层流与总输运、第 8 页的深度表）和「风停之后」（第 11 页的模态与特征值，一键交给模拟器）；第 14 页的模拟器保留（Space、7、6），阻尼实验改为橙 / 蓝（lib/ocean/ekman + ekman-lab，widget 仍 z-2） |
| 18 | AG | 2026-12-15 | 见 round-18-summary | [summary](round-18-summary.md) · [decisions](round-18-decisions.md) · [open-questions](round-18-open-questions.md) | Ekman 视图升级：左右拖拽反向；圆盘按固定比例画（边缘永远 5 cm/s，大小只随使用者的缩放变）；星球（地球 / 火星 / 月球）、风吹了多久、海面倾斜（重力）三个新变量；两个视图改成三栏；顶栏副标题不再被切（lib/ocean/worlds + column，widget 仍 z-2） |
| 19 | AH | 2026-12-16 | 见 round-19-summary | [summary](round-19-summary.md) · [decisions](round-19-decisions.md) · [open-questions](round-19-open-questions.md) | Ekman 视图：自转 Ω 成为滑块（0–2 倍地球），地球 / 火星 / 月球是三个预设（假设它们有海洋和地球那样的空气）；海面改用刻度圈：深色圆盘永远 5 cm/s，海流更快就在外面添圈，海流的箭头不再伸出海面；Ekman 深度 d 有了解释并只标在螺旋视图上；点预设时画面滑过去（lib/ocean/column 的 rimSpeed / speedRings，ekman-lab 的 glideStep，widget 仍 z-2） |

另有 [ENGINEERING-RECORD.md](ENGINEERING-RECORD.md)（2026-09-10 的集中工程记录，不属于任何一轮；它收录了第 1–6 轮 16 份记录的全文，改名说明见其「历史记录索引」一节）。
