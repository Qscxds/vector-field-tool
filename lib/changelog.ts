/**
 * The site's change log (round S): one typed entry per round, both languages, newest shown first
 * on the home page ("What's new", the latest HOME_NEWS_COUNT entries). Data only: the rendering
 * lives in components/HomeContent.tsx and never changes when an entry is added.
 *
 * Maintenance: every round APPENDS one entry at the end of CHANGELOG (the date decides the order,
 * so appending is enough); nothing else is edited. Dates are ISO (yyyy-mm-dd) and are rendered as
 * written: never a relative time, which drifts. `action` is what the reader must DO (a widget
 * version bump means removing and re-adding the connector); it is rendered set apart from the
 * points so it cannot be missed.
 */
import type { Locale } from "./labels";

export type ChangelogEntry = {
  /** ISO date yyyy-mm-dd. */
  date: string;
  title: Record<Locale, string>;
  points: Record<Locale, string[]>;
  /** Something the reader must do; rendered in the highlighted box. */
  action?: Record<Locale, string>;
};

/** How many entries the home page shows. */
export const HOME_NEWS_COUNT = 3;

export const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Append at the END; the order shown is by date, newest first. */
export const CHANGELOG: readonly ChangelogEntry[] = [
  {
    date: "2026-09-15",
    title: {
      zh: "二阶方程记号、时间序列视图、术语统一、运维",
      en: "Second-order notation, time-series view, terminology, operations",
    },
    points: {
      zh: [
        "二阶方程现在按 F(t, x, x') 输入，自变量是 t；受迫方程如 x'' = -x + cos(t) 可以直接用。",
        "二阶模式的坐标轴和标签改用 x'，不再出现内部的 y；平衡点写成 (x, x') = (…)。",
        "新增时间序列视图（x 对 t），右端含 t 时默认打开它。",
        "微分形式 M dt + N dy = 0：以前报告为 t 的数值其实是曲线的内部参数，已修正。",
        "术语按模式区分：解曲线与轨线，常数解、平衡点与奇点。",
        "轨线条数上限会明确提示；嵌入页有「使用说明」链接；每页都有「报告问题」链接。",
      ],
      en: [
        "Second-order equations now take F(t, x, x'); the independent variable is t. Forced equations like x'' = -x + cos(t) work.",
        "Axes and labels in second-order mode now use x' instead of the internal y. Equilibria read (x, x') = (…).",
        "New time-series view (x against t), the default when t appears on the right-hand side.",
        "Differential form M dt + N dy = 0: values that were reported as t were in fact an internal curve parameter. Fixed.",
        "Terminology now follows the mode: solution curve vs trajectory, constant solution vs equilibrium point vs singular point.",
        "The trajectory limit is now announced, embeds have a Help link, and every page has a \"Report a problem\" link.",
      ],
    },
    action: {
      zh: "MCP 用户必须删除连接器后重新添加。Claude 会缓存添加连接器时的 widget 资源地址，已有的连接会静默地无法渲染。请删除连接器，再重新添加 https://tools.studycase.net/mcp。",
      en: "MCP users must remove and re-add the connector. Claude caches the widget resource address from when the connector was added, so an existing connection will silently fail to render. Remove the connector and add https://tools.studycase.net/mcp again.",
    },
  },
  {
    date: "2026-09-18",
    title: {
      zh: "参数与滑块、零斜线 / 特征方向 / 分界线、讲课模式",
      en: "Parameters and sliders, nullclines / eigen-directions / separatrices, lecture mode",
    },
    points: {
      zh: [
        "方程里可以直接写字母参数了，例如 k*y*(1 - y/L)、-k*(y - Ta)。写下的名字会自动出现在表达式下面的「参数」区，填上取值即可；四种方程类型共用一组参数。",
        "参数取值编进链接（&p=k:0.8,L:2），可以把「k = 0.8、L = 2 的 logistic」作为直达链接放进讲义；结果区、导出的 PNG 和 Claude 读到的摘要都会写明这张图用的是哪组参数。",
        "每个参数可以打开一个滑块，拖动时方向场、曲线、平衡点及其分类实时重算：阻尼振子 x'' + 2*b*x' + w^2*x = 0 拖动 b 过 w，稳定螺旋点在 b = w 处变成稳定结点；受迫振子在时间序列视图里把 g 拖向 1，振幅越来越大。滑块也编在链接里。",
        "时间序列视图里的曲线现在跟随你填的 t 范围（不再固定只算到 t₀ ± 50），足够看到一整个拍的包络。",
        "「在图上显示」新增三个开关：零斜线（两族曲线的交点就是平衡点）、特征方向（稳定 / 不稳定方向；退化结点只有一条）、鞍点的分界线（把相平面分成命运不同的区域）。默认关闭，用线型而不只靠颜色区分。",
        "讲课模式（右上角按钮，链接里是 lecture=1，嵌入页同样支持）：投屏时隐藏特征值、坐标、偏差等具体数值并放大文字，保留分类名和短句形式的注意事项——「中心或弱螺旋」绝不会缩成「中心」；每一行仍可点 ⓘ 展开全部内容。",
        "五个预设改写成带参数的形式（Logistic、牛顿冷却、阻尼振子、受迫 / 拍频、Lotka–Volterra），打开就能看到参数区和滑块怎么用。",
      ],
      en: [
        "Equations may now contain letters for constants, for example k*y*(1 - y/L) or -k*(y - Ta). Every name you write appears by itself in the Parameters area under the expression; give it a value. The four equation types share one set of parameters.",
        "The parameter values are part of the link (&p=k:0.8,L:2), so \"the logistic equation with k = 0.8, L = 2\" can go into a handout as a direct link; the results, the exported PNG and the summary Claude reads all say which values the picture was computed for.",
        "Every parameter can show a slider, and dragging it recomputes the field, the curves, the equilibria and their classification live: drag b past w on the damped oscillator x'' + 2*b*x' + w^2*x = 0 and the stable spiral becomes a stable node at b = w; drag g toward 1 on the forced oscillator, in the time-series view, and the amplitude grows. Sliders are part of the link too.",
        "In the time-series view the curves now follow the t range you enter (no longer only t₀ ± 50), long enough to see a whole envelope of the beats.",
        "\"Show on the picture\" has three new switches: nullclines (the equilibria are where the two families cross), eigen-directions (stable and unstable; a degenerate node has only one) and the separatrices of saddles (they divide the phase plane into regions with different fates). Off by default, and told apart by line style, not by color alone.",
        "Lecture mode (the button at the top right; lecture=1 in a link, and the embedded page takes it too): for projecting, it hides the specific numbers (eigenvalues, coordinates, deviations) and enlarges the text, keeping the classification names and every caveat in short form: \"center or weak spiral\" is never shortened to \"center\". Every line can still be opened in full with its ⓘ.",
        "Five presets are now written with parameters (Logistic, Newton cooling, Damped oscillator, Forced oscillator / beats, Lotka–Volterra), so opening one shows what the Parameters area and the sliders are for.",
      ],
    },
    action: {
      zh: "MCP 用户必须删除连接器后重新添加。这一版 widget 的摘要会写明参数取值，widget 资源地址变了；Claude 会缓存添加连接器时的地址，已有的连接会静默地无法渲染。请删除连接器，再重新添加 https://tools.studycase.net/mcp。",
      en: "MCP users must remove and re-add the connector. The widget's summary now names the parameter values, so the widget resource address changed; Claude caches the address from when the connector was added, so an existing connection will silently fail to render. Remove the connector and add https://tools.studycase.net/mcp again.",
    },
  },
  {
    date: "2026-09-18",
    title: {
      zh: "小修：siny 这类漏括号、ln、讲课模式保留位置、拍频的纵轴",
      en: "Polish: a missing parenthesis like siny, ln, lecture mode keeps positions, the beats' vertical axis",
    },
    points: {
      zh: [
        "漏写括号不再被当成参数：以前一阶方程里写 siny，会悄悄多出一个参数 siny = 1，图按 dy/dt = 1 画。现在 siny、cost、sqrty、sinhx 这类「函数名紧跟变量」会报错并提示「是不是想写 sin(y)？」。k、Ta、sigma 这样的参数名照旧。",
        "可以写 ln 了：ln(y) 和 log(y) 是同一个函数（自然对数）；log10 以 10 为底。",
        "讲课模式改为「位置保留，证据隐藏」：平衡点的坐标和常数解的值重新显示（最多 3 位有效数字，如 (3, 2)、(3.14, 0)），特征值、迹与行列式、偏差、阈值和范围行仍然隐藏；每行的 ⓘ 照旧展开全部内容。",
        "预设「受迫振子 / 拍频」的纵轴从 ±3 改为 ±20：把 g 拖到 1（共振）时曲线不再跑出画面（t ≤ 70 内最大到 16.9）。",
        "拖动滑块时分类「每个值都更新」的条件放宽了一倍，较慢的电脑上也能连续看到螺旋点变成结点。",
        "英文界面里定义域边界上的常数解，标签从 “domain edge, left” 改为 “domain edge, solutions leave”（原来的 left 容易读成「左边」）。",
        "帮助页补了两句实话：零斜线靠符号变化找出来，相切型的零点画不出来；单摆两个鞍点之间稳定与不稳定流形重合，图上只见一条，工具不对这种连接做数值判定。",
      ],
      en: [
        "A missing parenthesis is no longer taken for a parameter: writing siny in a first-order equation used to add a parameter siny = 1 silently and draw the picture of dy/dt = 1. Names like siny, cost, sqrty and sinhx (a function glued to a variable) now give an error that asks \"Did you mean sin(y)?\". Parameter names such as k, Ta and sigma work as before.",
        "You can write ln: ln(y) and log(y) are the same function, the natural logarithm; log10 is base 10.",
        "Lecture mode now keeps positions and hides evidence: the coordinates of equilibria and the values of constant solutions are shown again (to at most 3 significant digits, such as (3, 2) and (3.14, 0)), while eigenvalues, trace and determinant, deviations, thresholds and the range lines stay hidden; each line's ⓘ still opens everything.",
        "The preset \"Forced oscillator / beats\" now has a vertical axis of ±20 instead of ±3: dragging g to 1 (resonance) no longer takes the curve out of the picture (it reaches 16.9 within t ≤ 70).",
        "While a slider is dragged, the condition for updating the classification at every value is twice as generous, so slower computers also show the spiral turning into a node continuously.",
        "In English, a constant solution on the edge of the domain is now tagged \"domain edge, solutions leave\" instead of \"domain edge, left\" (which read like a direction).",
        "The help page says two more honest things: nullclines are found from sign changes, so a zero where the function only touches zero cannot be drawn; and between the pendulum's two saddles the stable and unstable manifolds coincide, so only one line is seen, and the tool makes no numerical judgement on such connections.",
      ],
    },
    action: {
      zh: "MCP 用户必须删除连接器后重新添加。上面那个英文标签也画在 widget 的图上，所以 widget 资源地址变了；Claude 会缓存添加连接器时的地址，已有的连接会静默地无法渲染。请删除连接器，再重新添加 https://tools.studycase.net/mcp。（今天的两次更新只需要重新添加一次。）",
      en: "MCP users must remove and re-add the connector. The English tag above is also drawn on the widget's picture, so the widget resource address changed; Claude caches the address from when the connector was added, so an existing connection will silently fail to render. Remove the connector and add https://tools.studycase.net/mcp again. (Today's two updates need only one re-add.)",
    },
  },
  {
    date: "2026-09-28",
    title: {
      zh: "四个「写成系统」的预设改名并写明 y = x'；新增「两张一起」视图，视图切换移到图的正上方；widget 新增解的图像",
      en: "Four presets renamed to state y = x'; new Both view, the view switch moved above the pictures; the widget gains the solution graph",
    },
    points: {
      zh: [
        "预设「简谐振子」「阻尼振子（系统）」「Van der Pol」「受迫振子 x' = y, y' = −x + sin t」改名为「简谐振子 x'' = −x（写成系统，y = x'）」「阻尼振子 x'' + 0.5x' + x = 0（写成系统，y = x'）」「Van der Pol x'' = (1 − x²)x' − x（写成系统，y = x'）」「受迫振子 x'' = −x + sin t（写成系统，y = x'）」；四条说明的第一句改为降阶「令 y = x'（速度），得 x' = y、y' = …」；说明下面新增一条可点的链接，切到同一个方程的二阶写法，四个二阶预设也新增指回系统写法的链接。",
        "视图切换从左栏的单选钮改为图正上方的三个按钮「相平面 / 解的图像 / 两张一起」；新增「两张一起」：两张图并排（窗口窄时上下堆叠）。默认视图改为：二阶方程 → 两张一起，自治平面系统 → 相平面，非自治平面系统 → 解的图像；链接新增 view=both，旧链接的 view=phase / view=time 不变。",
        "每张图上方新增一行坐标说明：相平面「横轴 x，纵轴 x'（速度）」（平面系统写「纵轴 y」），解的图像「横轴 t，纵轴 x」（画了 x'(t) 时「纵轴 x 与 x'」）；讲课模式下保留。",
        "固定曲线改为每条一个颜色，两张图相同；相平面上不再用蓝色 / 橙色区分向前 / 向后，改为在初值点画同色小圆点。鼠标放到任一张图的曲线上，两张图里它都加粗；相平面的预览曲线同时画在解的图像里；查询到的点两张图都标。解的图像上点击不再有任何反应（鼠标不变手型），说明行写明用「初值」或在相平面上点添加曲线。",
        "「时间序列」改名「解的图像」；两张一起时「下载 PNG」改为导出两张图并排的一张图片；嵌入页支持 view=both；帮助页嵌入高度改为 1200 / 900 并补了两张图时的高度；参数区空提示在二阶模式下改为 k*x。",
        "widget 新增解的图像、同样的三选一按钮、联动和每曲线一色；trace_trajectory 和 query_solution 返回的曲线新增每个点的时刻 times（与点同步抽稀，每条最多 1000 个）。",
      ],
      en: [
        "The presets \"Harmonic oscillator\", \"Damped oscillator (system)\", \"Van der Pol\" and \"Forced oscillator x' = y, y' = −x + sin t\" are renamed \"Harmonic oscillator x'' = −x (as a system, y = x')\", \"Damped oscillator x'' + 0.5x' + x = 0 (as a system, y = x')\", \"Van der Pol x'' = (1 − x²)x' − x (as a system, y = x')\" and \"Forced oscillator x'' = −x + sin t (as a system, y = x')\"; the first sentence of their notes is now the reduction \"let y = x' (the velocity), so x' = y, y' = …\"; a clickable link under each note switches to the same equation written as a second-order equation, and the four second-order presets get the link back to the system.",
        "The view switch moved from a radio button in the form to three buttons right above the pictures, Phase plane / Solution graph / Both; Both is new: the two pictures side by side (stacked in a narrow window). The default view changed to: a second-order equation → Both, an autonomous planar system → Phase plane, a non-autonomous planar system → Solution graph; links gain view=both, and view=phase / view=time in old links are unchanged.",
        "A caption is added above each picture naming its coordinates: the phase plane \"horizontal x, vertical x' (velocity)\" (\"vertical y\" for a planar system), the solution graph \"horizontal t, vertical x\" (\"vertical x and x'\" with x'(t) drawn); kept in lecture mode.",
        "Kept curves now have one color each, the same in both pictures; the phase plane no longer colors forward blue and backward orange, and instead marks the initial point with a dot of the curve's color. Pointing at a curve in either picture emphasizes it in both; the phase plane's preview curve is drawn in the solution graph too; a query's points are marked in both. A click on the solution graph now does nothing (the pointer stays an arrow), and its caption says to add a curve under Initial value or by clicking the phase plane.",
        "\"Time series\" is renamed \"Solution graph\"; with both pictures shown, Download PNG now exports the two pictures side by side as one file; the embedded page takes view=both; the embed heights on the help page changed to 1200 / 900 with the heights for two pictures added; the empty parameter area's example reads k*x in second-order mode.",
        "The widget gains the solution graph, the same three-way switch, the same linkage and one color per curve; the curves returned by trace_trajectory and query_solution gain the time of every point (times, thinned with the points, 1000 per leg at most).",
      ],
    },
    action: {
      zh: "MCP 用户必须删除连接器后重新添加。widget 有了解的图像，资源地址变了；Claude 会缓存添加连接器时的地址，已有的连接会静默地无法渲染。请删除连接器，再重新添加 https://tools.studycase.net/mcp。",
      en: "MCP users must remove and re-add the connector. The widget gained the solution graph, so the widget resource address changed; Claude caches the address from when the connector was added, so an existing connection will silently fail to render. Remove the connector and add https://tools.studycase.net/mcp again.",
    },
  },
  {
    date: "2026-10-25",
    title: {
      zh: "新增「级数与解的公式」面板：幂级数解一步步写出来，常系数方程拆成齐次解 + 特解，拖动滑块看每一步怎么变",
      en: "New Series and solution formula panel: power-series solutions step by step, constant-coefficient equations split into homogeneous + particular, sliders to watch every step change",
    },
    points: {
      zh: [
        "一阶方程和二阶方程的左栏新增「级数与解的公式」：选「幂级数」，工具在展开点 t₀ 处设解为 Σ aₙ (t − t₀)ⁿ，写出代入、平移指标、合并同次幂、递推公式、精确分数的系数、把级数拆成两个基本解（以及右端带来的部分）、保证收敛的范围，并把部分和与数值解画在同一张图上。要求方程线性、系数和右端是 t 的多项式。",
        "二阶方程的展开点若是奇点（例如 Bessel 方程 t x'' + x' + t x = 0 的 t = 0），会说明是正则还是非正则奇点、写出指标方程；正则奇点且指标根为有理数时展开 Frobenius 级数，第二个解需要对数项时如实说明而不展开。",
        "选「解的公式」：常系数线性方程拆成 x = xₕ + xₚ（一阶方程同理）：特征方程与判别式、特征根、齐次解及其走向、待定系数法的试探解（共振时乘 t）、由初值定出的常数、最终的解，并与数值解核对；图上画出解和它的两部分。",
        "展开点、最高次数、初值都有滑块，参数滑块同样驱动面板：例如 Legendre 预设里把 l 拖到 3，多项式解从 x₁ 换成 x₂；受迫振子预设里把 b 拖过 4，特征根从复根变成实根。面板设置写进链接（ser、sn、sc、si）。",
        "预设新增一章「幂级数与解的公式」，共 7 个：Airy、Legendre（l 带滑块）、Hermite（m 带滑块）、受迫阻尼振子、共振 x'' + w²·x = cos t，以及两个一阶方程（幂级数为 e^(t²) 的那个，和带常数输入的线性方程，k 带滑块）。",
        "Claude 连接器新增两个只返回文字的工具 power_series 和 solution_formula（与网页面板同一套计算和措辞）；widget 没有变化，仍是 z-1，不需要重新添加连接器。",
      ],
      en: [
        "First-order and second-order equations get a new \"Series and solution formula\" panel in the form: with Power series, the tool writes the solution about t₀ as Σ aₙ (t − t₀)ⁿ and shows the substitution, the index shift, the collected powers, the recurrence relation, the coefficients as exact fractions, the split into two basic solutions (plus the part from the right-hand side) and where convergence is guaranteed, and draws the partial sum next to the numerical solution. It needs a linear equation whose coefficients and right-hand side are polynomials in t.",
        "When the expansion point of a second-order equation is a singular point (t = 0 for Bessel's equation t x'' + x' + t x = 0), the panel says whether it is regular or irregular singular and gives the indicial equation; at a regular singular point with rational indicial roots it expands the Frobenius series, and when the second solution needs a logarithm it says so instead of expanding it.",
        "With Solution formula, a linear equation with constant coefficients is split into x = xₕ + xₚ (likewise for a first-order equation): the characteristic equation and its discriminant, the roots, the homogeneous solution and how it behaves, the trial solution of undetermined coefficients (multiplied by t at resonance), the constants from the initial values, the solution, and a check against the numerical solution; the chart draws the solution and its two parts.",
        "The expansion point, the highest power and the initial values have sliders, and the parameter sliders drive the panel too: in the Legendre preset drag l to 3 and the polynomial solution moves from x₁ to x₂; in the forced oscillator preset drag b past 4 and the characteristic roots turn from complex to real. The panel's settings are part of the link (ser, sn, sc, si).",
        "A new preset chapter \"Power series and solution formulas\" with seven presets: Airy, Legendre (with a slider on l), Hermite (a slider on m), a forced damped oscillator, the resonance x'' + w²·x = cos t, and two first-order equations (the one whose power series is e^(t²), and a linear one with a constant input and a slider on k).",
        "The Claude connector gains two text-only tools, power_series and solution_formula (the same computation and wording as the panel); the widget did not change (still z-1), so the connector does not need to be re-added.",
      ],
    },
  },
  {
    date: "2026-11-05",
    title: {
      zh: "特征值与特征向量：常系数线性系统精确计算，图上画出特征方向，鼠标靠近时自动贴靠；复特征值画出 Re ξ、Im ξ 和旋转方向",
      en: "Eigenvalues and eigenvectors: exact for linear systems with constant coefficients, eigen-directions drawn in the picture with the pointer snapping to them; complex eigenvalues drawn with Re ξ, Im ξ and the sense of rotation",
    },
    points: {
      zh: [
        "平面系统和二阶方程的「在图上显示」里，开关「特征值与特征方向」打开后，图的下方出现「特征值与特征向量」一节。常系数线性系统（包括常系数的二阶方程）精确计算：矩阵 A、特征方程与判别式、特征值（无理数保留 √，复数写成 α ± βi）、特征向量、类型和通解；其他系统在每个平衡点线性化（数值计算）。没有平衡点或方程含 t 时，会说明没有可用的特征值；一阶方程会说明不适用。",
        "鼠标贴靠：靠近线性系统的特征直线、鞍点的分界线或结点处的短线段时，预览和点击的起点自动吸到线上，图下方有一句话说明；按住 Alt 可以暂时不贴靠。线性系统的整条特征直线都会画出来，因为整条直线都是解。",
        "复特征值：在平衡点画出特征向量 ξ 的实部 Re ξ、虚部 Im ξ 两根箭头和一段表示旋转方向的螺线；只有线性系统的精确中心才画闭合椭圆，数值上的「中心或弱螺旋」仍不会画成闭合曲线。",
        "预设新增一章「线性系统与特征值」，共 6 个：直线解、无理特征值、平衡点不在原点、退化结点、螺旋点、中心。",
        "Claude 连接器：analyze_system 和 analyze_second_order 遇到常系数线性系统时，文字结果里附上精确的特征值分析；新参数 showEigen 让 widget 打开时就显示特征方向。widget 升级到 z-2。",
      ],
      en: [
        "Under \"Show on the picture\" of a planar system or a second-order equation, the switch \"Eigenvalues & eigen-directions\" adds a section \"Eigenvalues and eigenvectors\" below the pictures. A linear system with constant coefficients (a constant-coefficient second-order equation included) is computed exactly: the matrix A, the characteristic equation and its discriminant, the eigenvalues (roots kept as √, complex pairs as α ± βi), the eigenvectors, the type and the general solution; any other system is linearized at each equilibrium (numerically). With no equilibrium, or an equation that contains t, the section says there is no eigenvalue to give; a first-order equation says that they do not apply.",
        "Snapping: near a linear system's eigen-line, a saddle's separatrix or the short segment at a node, the preview and the click start on the line, and a sentence under the picture says so; hold Alt to keep the pointer from snapping. A linear system's eigen-lines are drawn whole, because each whole line is a solution.",
        "Complex eigenvalues: the equilibrium gets two arrows Re ξ and Im ξ, the real and imaginary parts of the eigenvector ξ, and a piece of spiral showing the sense of rotation; only an exact center of a linear system gets a closed ellipse, and a numerical \"center or weak spiral\" is still never drawn as a closed curve.",
        "A new preset chapter \"Linear systems and eigenvalues\" with six presets: straight-line solutions, irrational eigenvalues, an equilibrium off the origin, a degenerate node, a spiral and a center.",
        "Claude connector: analyze_system and analyze_second_order add the exact eigen-analysis to their text when the system is linear with constant coefficients; the new parameter showEigen opens the widget with the eigen-directions on. The widget is now z-2.",
      ],
    },
    action: {
      zh: "MCP 用户必须删除连接器后重新添加。widget 升级到 z-2（特征方向、贴靠和特征值一节），资源地址变了；Claude 会缓存添加连接器时的地址，已有的连接会静默地无法渲染。请删除连接器，再重新添加 https://tools.studycase.net/mcp。",
      en: "MCP users must remove and re-add the connector. The widget is now z-2 (eigen-directions, snapping and the eigenvalue section), so the widget resource address changed; Claude caches the address from when the connector was added, so an existing connection will silently fail to render. Remove the connector and add https://tools.studycase.net/mcp again.",
    },
  },
  {
    date: "2026-12-11",
    title: {
      zh: "新增「飓风与洋流模拟器」：全屏课堂演示，飓风推动海水、惯性旋转、方程与特征值同步",
      en: "New Hurricane & Ocean Current Simulator: a full-screen classroom presentation of a hurricane pushing the ocean, inertial circles, and the equation and eigenvalues in step",
    },
    points: {
      zh: [
        "新页面 /hurricane（首页有入口）：16:9 全屏，左边 60% 是真实世界（成千上万个随海流运动、按流速着色并留下渐隐尾迹的粒子，沿预设路线移动的半透明旋转飓风云团，橙色浮标及其轨迹、速度箭头和风的推力箭头），右边 40% 是数学世界（浮标的方程 u′ = f v − k u + Fₓ(t)、v′ = −f u − k v + F_y(t)，速度相图，复平面上的特征值 λ = −k ± f i，稳定性分类，速度随时间变化）；底部是时间轴和参数。所有视图由同一个时钟驱动。",
        "三个阶段：飓风到来之前海水静止（u = v = 0）；经过时方程是非齐次的，推力项 Fₓ(t)、F_y(t) 以珊瑚色高亮并随推力减弱淡出；离开后是齐次方程，海水继续旋转并慢慢减速。第 6 小时自动暂停并提问：浮标的速度朝南，为什么它在出发点的东南方？此时读数为东向速度 −0.004 m/s、北向速度 −0.835 m/s、速度 0.835 m/s、东向位移 12.86 km、北向位移 −12.29 km。",
        "拖动摩擦系数 k：特征值在复平面上向左移动，相图里的圆变成螺旋，地图上的海流变慢；k 键自动扫过 0 → 0.15。纬度可以在小地球上点选或用按钮切换（90°N 11.97 h、60°N 13.82 h、30°N 23.93 h、赤道没有有限周期、南半球逆时针），f = 2Ω sin φ。",
        "对比模式：有摩擦与无摩擦（k = 0 对 k = 0.03）、北半球与南半球（特征值集合相同而旋转方向相反，复平面上特征向量的标签互换）、15°N / 30°N / 60°N 三个浮标同时释放数圈数。",
        "演示键：1 飓风之前、2 经过、3 离开、4 无摩擦、5 有摩擦、6 南北半球、7 多纬度、8 特征值联动、9 有无摩擦对比；空格暂停 / 继续，R 重置，F 全屏，H 隐藏控制条，Q 提问 / 答案，←/→ 逐小时，? 快捷键表。中英文切换；网页的其余部分、Claude 连接器和 widget 都没有变化。",
      ],
      en: [
        "A new page, /hurricane (linked from the home page): a full-screen 16:9 stage with the real world on the left 60% (thousands of particles carried by the current, colored by speed with fading trails, a semi-transparent rotating hurricane cloud moving along a preset route, an orange buoy with its track, velocity arrow and wind-push arrow) and the mathematics on the right 40% (the buoy's equation u′ = f v − k u + Fₓ(t), v′ = −f u − k v + F_y(t), the velocity phase portrait, the eigenvalues λ = −k ± f i in the complex plane, the stability classification, velocity against time); the timeline and the parameters at the bottom. One clock drives every view.",
        "Three phases: before the hurricane the sea is at rest (u = v = 0); while it passes the equation is nonhomogeneous, with the push terms Fₓ(t), F_y(t) highlighted in coral and fading as the push dies out; after it leaves the equation is homogeneous and the water keeps turning while it slows down. At hour 6 the clock pauses with a question: the buoy's velocity points south, so why is it southeast of where it started? The readout then shows eastward velocity −0.004 m/s, northward velocity −0.835 m/s, speed 0.835 m/s, eastward displacement 12.86 km, northward displacement −12.29 km.",
        "Drag the friction k: the eigenvalues move left in the complex plane, the circle in the phase portrait becomes a spiral and the currents on the map slow down; the K key sweeps k from 0 to 0.15. The latitude is picked on a small globe or with buttons (90°N 11.97 h, 60°N 13.82 h, 30°N 23.93 h, no finite period at the equator, counterclockwise in the south), with f = 2Ω sin φ.",
        "Comparison mode: friction against none (k = 0 vs k = 0.03), north against south (the same set of eigenvalues and the opposite turning, with the eigenvector labels swapping in the complex plane), and three buoys released together at 15°N / 30°N / 60°N to count the turns.",
        "Presentation keys: 1 before, 2 passing, 3 leaving, 4 no friction, 5 friction, 6 north vs. south, 7 three latitudes, 8 eigenvalues, 9 friction vs. none; Space pause / resume, R reset, F full screen, H hide the controls, Q question / answer, ←/→ an hour back or forward, ? the key list. English and Chinese; the rest of the site, the Claude connector and the widget are unchanged.",
      ],
    },
  },
  {
    date: "2026-12-14",
    title: {
      zh: "飓风模拟器新增课堂模式：三关看懂复特征值的实部、虚部和旋转方向",
      en: "Lecture mode for the hurricane simulator: three scenes on the real part, the imaginary part and the direction of rotation",
    },
    points: {
      zh: [
        "新链接 /hurricane?loc=en&mode=lecture&scene=9（普通模式顶栏也有入口）：按 9 → 7 → 6 三关演示，每关都从 (u, v) = (1, 0) m/s 出发，同一个时钟、同一个比例尺。速度相图 (u, v) 和复平面上的特征值占满画面，海面缩成可以折叠（S）的小图。",
        "9 实部：k = 0 与 k = 0.03，周期都是 23.93 h，第 24 小时速度 1.000 与 0.487 m/s，相图上画出半径 R = U e^(−kt) 的圆。7 虚部：15°、30°、60°N，k = 0.01，周期 46.24 / 23.93 / 13.82 h，第 24 小时速度都是 0.787 m/s。6 方向：南北 30°，特征值都是 −0.03 ± 0.2625i，初始切线 v′(0) = −fU 方向相反，第 6 小时北向速度 −0.835 与 +0.835 m/s。",
        "进入每一关时 t = 0 并暂停；空格播放，时钟精确停在 24 / 24 / 6 h，再按空格继续；Q 出题（暂停），再按 Q 揭晓公式和数值；←/→ 或 PgUp/PgDn 换关，R 重置，F 全屏。中英文都有；普通模式的 1–9 键和第 6 小时的提问没有变化。",
      ],
      en: [
        "A new link, /hurricane?loc=en&mode=lecture&scene=9 (also linked from the full simulator's top bar), walks through three scenes in the order 9 → 7 → 6, every run starting from (u, v) = (1, 0) m/s on one clock and at one scale. The velocity phase portrait (u, v) and the eigenvalues in the complex plane fill the screen; the sea is a small strip that S folds away.",
        "9, the real part: k = 0 and k = 0.03 both have the period 23.93 h, and at hour 24 the speeds are 1.000 and 0.487 m/s, with rings of radius R = U e^(−kt) in the phase portrait. 7, the imaginary part: 15°, 30° and 60° N with k = 0.01 have the periods 46.24 / 23.93 / 13.82 h, and all three speeds are 0.787 m/s at hour 24. 6, the direction: at 30° N and 30° S the eigenvalues are both −0.03 ± 0.2625i, yet the initial tangents v′(0) = −fU point opposite ways, and at hour 6 the northward velocity is −0.835 and +0.835 m/s.",
        "Each scene opens at t = 0, paused; Space plays, the clock stops exactly at 24 / 24 / 6 h and Space goes on; Q asks the scene's question (and pauses), Q again reveals the formula and the numbers; ←/→ or PgUp/PgDn change the scene, R resets, F goes full screen. English and Chinese; the full simulator's keys 1–9 and its hour-6 question are unchanged.",
      ],
    },
  },
  {
    date: "2026-12-15",
    title: {
      zh: "飓风页面重做：按课件整理成简洁的洋流实验",
      en: "The hurricane page rebuilt as a simple ocean-current lab that follows the course's slides",
    },
    points: {
      zh: [
        "/hurricane 换成白底、和课件同一套配色的实验页：飓风走后 u′ = fv − ku，v′ = −fu − kv，特征值 λ = −k ± if，每股海流都从正东 1 m/s 出发。粒子、云、小地球和原来的 1–9 场景都去掉了。",
        "三个实验各问一个问题：阻尼（30°N，k = 0 与 0.03：哪股先慢下来？第 24 小时 1.000 与 0.487 m/s）、纬度（15°、30°、60°N：哪股转得最快？一圈 46.24 / 23.93 / 13.82 h）、半球（南北 30°：同样的特征值能不能反向旋转？第 6 小时 v = −0.835 与 +0.835 m/s，向东 12.86 km、向南 12.29 km）；第四个是自由探索（k 和纬度两个滑块）。",
        "左边是速度相图 (u, v)，右边可以切换特征值、u 随时间、浮标位置三张图，下面是当前时刻的数值表；时钟精确停在 24 / 24 / 6 h，Q 显示答案。按键：1–4（课件里的 9 / 7 / 6 也行）、←/→、空格、R、Q、F、E / T / P、[ ]。原来的课堂模式链接仍能打开对应的实验。",
      ],
      en: [
        "/hurricane is now a white page in the slides' colors: after the wind stops, u′ = fv − ku, v′ = −fu − kv with eigenvalues λ = −k ± if, and every current starts at 1 m/s due east. The particles, the cloud, the globe and the old scenes 1–9 are gone.",
        "Three experiments, each with one question: drag (30° N, k = 0 vs. 0.03: which current slows down? 1.000 vs. 0.487 m/s at hour 24), latitude (15°, 30°, 60° N: which turns fastest? one turn takes 46.24 / 23.93 / 13.82 h), hemisphere (30° N vs. 30° S: can identical eigenvalues give opposite turns? v = −0.835 vs. +0.835 m/s at hour 6, 12.86 km east and 12.29 km south); a fourth, explore, has sliders for k and the latitude.",
        "The velocity plane (u, v) on the left; on the right a switch between the eigenvalues, u over time and the buoy's position, with a table of the numbers at the current time. The clock stops exactly at 24 / 24 / 6 h and Q shows the answer. Keys: 1–4 (or the slides' 9 / 7 / 6), ←/→, Space, R, Q, F, E / T / P, [ ]. The old lecture-mode links still open the matching experiment.",
      ],
    },
  },
  {
    date: "2026-12-15",
    title: {
      zh: "Ekman 方程：深度成了变量，螺旋画成三维",
      en: "Ekman's equation: depth is a variable and the spiral is drawn in 3D",
    },
    points: {
      zh: [
        "/hurricane 改为服务课件《Ekman's equation: how wind moves the ocean》。新视图「Ekman 螺旋」：一根水柱按定理 1 的公式按比例画成三维（可拖动旋转，也可俯视），每个深度一支箭头；纬度、风速（|τ| = ρₐ C_D U₁₀²）、摩擦 A 和要查看的深度都是滑块，表层流和总输运两张卡片、课件第 8 页的深度表（30°N、A = 0.1、8 m/s：3.6 / 1.3 / 0.49 / 0.16 cm/s，45° / 102° / 160° / 225°）随之变化。水柱固定画到 200 m 深，课件第 8 页的情形用虚线画在同一比例上，所以每个滑块都看得出变化：A 越大螺旋越深，纬度越高越浅，风越小箭头越短。",
        "课件第 10 页的三种摩擦剖面 A(z)（各深度相同、越深越弱、越深越强）也能切换：表层偏角 45.0° / 52.7° / 35.8°，总输运都是 90.0°（定理 2）。Q 显示两个问题的答案；南半球改为偏左。",
        "新视图「风停之后」（第 11 页）：深度 H 的一层水，模态 cos(μₙ z) e^(λₙ t)，λₙ = −(2n+1)² k − i f；三维水柱随时间转动并衰减（H 以下是静止的水），复平面按每小时的真实刻度画出 λ₀、λ₁、λ₂ 和 Im λ = −f 这条线（纬度移动这条线，A 和 H 沿线移动三个点），表格给出每个模态的衰减时间和此刻的大小；最慢的 n = 0 就是模拟器的模型，一键用同样的 k 和纬度打开自由探索。",
        "单层模拟器保留在「模拟器」一组里，第 14 页的流程不变：打开 /hurricane 就是阻尼实验，空格播放，7 与 6 打开纬度与半球；阻尼实验改成课件讲稿说的颜色：k = 0 橙色，k = 0.03 蓝色。←/→ 在六个视图之间切换。",
      ],
      en: [
        "/hurricane now serves the slides \"Ekman's equation: how wind moves the ocean\". A new view, Ekman spiral, draws a water column in 3D to scale from Theorem 1's formula (drag to turn it, or look from above), one arrow per depth; the latitude, the wind (|τ| = ρₐ C_D U₁₀²), the friction A and a depth to look at are sliders, and two cards (surface current, total flow) and slide 8's table (30° N, A = 0.1, 8 m/s: 3.6 / 1.3 / 0.49 / 0.16 cm/s at 45° / 102° / 160° / 225°) follow them. The column is always drawn 200 m deep and slide 8's case is drawn dashed at the same scale, so every slider visibly changes the picture: a larger A reaches deeper, a higher latitude stays shallower, a weaker wind gives shorter arrows.",
        "Slide 10's three friction profiles A(z) (the same at every depth, weaker with depth, stronger with depth) can be switched: the surface current turns 45.0° / 52.7° / 35.8°, the total flow 90.0° in all three (Theorem 2). Q shows the answers to the two questions; south of the equator everything turns left.",
        "A new view, Wind stops (slide 11): a layer of depth H, modes cos(μₙ z) e^(λₙ t) with λₙ = −(2n+1)² k − i f; the 3D column turns and fades over time (still water below H), the complex plane shows λ₀, λ₁, λ₂ per hour on the line Im λ = −f (the latitude moves the line, A and H move the points along it), and a table gives each mode's fading time and size now. The slowest mode, n = 0, is the simulator's model, and one button opens explore with the same k and latitude.",
        "The one-layer simulator stays as the Simulator group and slide 14's flow is unchanged: /hurricane opens on drag, Space plays, 7 and 6 open latitude and hemisphere. Drag now uses the colors of the slide's notes: k = 0 orange, k = 0.03 blue. ←/→ step through all six views.",
      ],
    },
  },
  {
    date: "2026-12-15",
    title: {
      zh: "Ekman 视图：把海洋搬到火星和月球，圆盘按固定比例画",
      en: "The Ekman views: an ocean on Mars or the Moon, drawn at one fixed scale",
    },
    points: {
      zh: [
        "两个 Ekman 视图都能换星球：地球、火星或月球。方程里变的是自转 f；风的拉力保持不变。月球 27 天才转一圈，所以同样的拉力在那里推出的表层流约是地球上的五倍（北纬 30°：18.9 cm/s，地球上 3.6 cm/s），深度 d 从 52 m 变成 274 m；偏角仍然是 45° 和 90°。",
        "「风停之后」多了两个变量。风吹了多久（1–72 小时）：时钟从起风开始，先看风把海流吹起来，再看它衰减。海面倾斜：海面水平时重力不会把水推向旁边，方程里没有 g；海面北边低一点，重力就维持一股不衰减的海流（点线），风吹出的模态衰减之后剩下的就是它。",
        "三维水柱现在是一个固定比例的整体：圆盘边缘永远是 5 cm/s，深度永远是 200 m，拖动和滑块都不改变它的大小；比例尺画在圆盘上，箭头旁边直接写着数值。滚轮、双指或 − + 可以缩放。左右拖动的方向反过来了：向右拖，靠近自己的一面向右转。",
        "两个视图都改成三栏（变量、水柱、数值），拖滑块时图不再上下移动；窄窗口里顶栏的副标题不再被切掉。",
      ],
      en: [
        "Both Ekman views can move to another world: the Earth, Mars or the Moon. What changes in the equation is the spin f; the wind's pull stays the same. The Moon takes 27 days for one turn, so the same pull drives a surface current about five times as fast there (30° N: 18.9 cm/s, 3.6 cm/s on the Earth) and the depth d grows from 52 m to 274 m; the angles are still 45° and 90°.",
        "Wind stops has two more variables. How long the wind blew (1–72 hours): the clock starts with the wind, so you see it build the current and then the current fade. Sea tilt: on a flat sea gravity pushes nothing sideways and g is not in the equation; with the sea a little lower in the north, gravity keeps a current going that never fades (dotted), and it is what remains when the wind's modes are gone.",
        "The 3D water column is now one body at one fixed scale: its rim is always 5 cm/s and its depth always 200 m, and neither dragging nor a slider changes its size; the scale is drawn on the disc and each arrow carries its number. The wheel, two fingers or − + zoom. Dragging left and right is reversed: drag to the right and the near side turns to the right.",
        "Both views now have three columns (variables, water column, numbers), so a slider no longer moves the picture up or down, and the subtitle in the top bar is no longer cut off in a narrow window.",
      ],
    },
  },
  {
    date: "2026-12-16",
    title: {
      zh: "Ekman 视图：自转成了滑块，海流更快就添刻度圈",
      en: "The Ekman views: the rotation is a slider, and a faster current adds rings",
    },
    points: {
      zh: [
        "两个 Ekman 视图里，自转 Ω 是一个滑块，从 0 到地球的 2 倍；地球、火星、月球是三个预设（假设火星和月球也有海洋，空气和地球一样）。转得越慢，海水越晚被转开，螺旋越深，表层流越快：北纬 30°、8 m/s 的风，地球上 d = 52 m、3.6 cm/s；自转减半是 74 m、5.1 cm/s；月球上是 274 m、19 cm/s。偏角始终是 45° 和 90°。点预设时画面会滑过去。",
        "海面上的刻度改成圈：深色圆盘永远是 5 cm/s，海流更快时圆盘往里收，外面添上更大的圈，所以海流的箭头不再伸出海面。风和总输运只表示方向，改用空心箭头，数值写在旁边。",
        "Ekman 深度 d 有了解释，也画进了图里：d 以上的海水颜色较深，d 处的箭头标着「剩 37%」。d 只出现在螺旋视图；「风停之后」的水有底，那里的尺子是层深 H。",
      ],
      en: [
        "In both Ekman views the rotation Ω is a slider, from 0 to twice the Earth's, with the Earth, Mars and the Moon as presets (supposing Mars and the Moon had an ocean, and air like the Earth's). The slower the rotation, the later the water is turned aside, so the spiral reaches deeper and the surface current is faster: at 30° N with a wind of 8 m/s, d = 52 m and 3.6 cm/s on the Earth, 74 m and 5.1 cm/s at half its rotation, 274 m and 19 cm/s on the Moon. The angles stay 45° and 90°. A preset glides the picture there.",
        "The scale on the sea is now made of rings: the dark disk is always 5 cm/s, and a faster current draws it in and adds larger rings outside it, so no current leaves the sea. The wind and the total flow only show a direction; they have open arrowheads and their numbers beside them.",
        "The Ekman depth d is explained and drawn: the water above d is darker, and the arrow at d says \"37% remains\". It stands on the spiral view only; after the wind stops the water has a bottom, and the layer's depth H is the ruler there.",
      ],
    },
  },
];

/** The newest `count` entries, newest first (same date: the later entry in the array first). */
export function latestEntries(count = HOME_NEWS_COUNT, entries: readonly ChangelogEntry[] = CHANGELOG): ChangelogEntry[] {
  return entries
    .map((entry, index) => ({ entry, index }))
    .sort((a, b) => (a.entry.date < b.entry.date ? 1 : a.entry.date > b.entry.date ? -1 : b.index - a.index))
    .slice(0, count)
    .map((x) => x.entry);
}
