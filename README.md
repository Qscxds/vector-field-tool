# vector-field-tool

[![CI](https://github.com/Qscxds/vector-field-tool/actions/workflows/ci.yml/badge.svg)](https://github.com/Qscxds/vector-field-tool/actions/workflows/ci.yml)

A vector field teaching tool for differential-equations courses. Live site: <https://tools.studycase.net>.
Repository: <https://github.com/Qscxds/vector-field-tool> (public).

It draws slope fields and phase portraits in the browser and, through an MCP endpoint, lets Claude
answer students' questions about differential equations by calling the same computation kernel.
Every number comes from deterministic code in `lib/core`; the AI only translates language to
parameters and results to explanations. The site is English by default; Chinese is one click away
(`?loc=zh`).

## What it does

- **Slope fields** for a first-order equation written as `dy/dt = g(t, y)` or as a differential form
  `M(t, y) dt + N(t, y) dy = 0` (the second draws undirected line elements), with constant solutions
  checked along whole lines and their stability, and direction-field singular points where M = N = 0.
- **Phase portraits** of a planar system `x' = f(x, y), y' = g(x, y)`: arrows, hover to preview the
  solution curve through a point, click to keep a trajectory (it extends by the solution's own rule
  to 20 times the entered range, never cut at the view edge).
- **Curve management** (a kept curve is a "solution curve" on a first-order picture and a
  "trajectory" on a phase plane; the buttons follow the picture): click a kept curve (within 8
  screen pixels; it highlights on hover) to remove it, `Undo` / Ctrl+Z for the last 20 add / remove /
  clear steps, "Clear …" for all, long press on touch. Every change is written into the link's
  `traj` parameter. At most 20 curves are kept (the same limit as a link); the page says so and
  refuses the 21st until one is removed.
- **Initial-value inputs**: enter `t₀, y₀` (first-order), `x₀, y₀` (system) or `x(t₀), x'(t₀)`
  (second-order) and press "Add …" to keep the curve through an exact point instead of clicking
  near it.
- **Solution queries**: pick a kept curve and ask for its value at `t = 2.5`, or for every point
  where it reaches `y = 0.5` (`x = …` too for a system, `x' = …` for a second-order equation).
  Each crossing is solved along the numerical solution by re-integration (in time for a system,
  along the curve's own parameter for a differential form), never by interpolating the drawn
  polyline; every hit carries an error estimate and is marked on the canvas. A target that is
  never reached says so, with where and why each direction (each side of the start, for a
  differential form) stopped (left the box, blew up, span ended); a periodic-looking solution says
  more crossings may exist beyond the integrated span.
- **Second-order equations** `x'' = F(t, x, x')` (t is the independent variable), entered as a full equation (`x'' + 0.5*x' + x = 0`) or
  as the right-hand side: reduced with `v = x'` to the planar system `x' = v, v' = F(t, x, v)` and analyzed as one; the phase plane is (x, x').
- **Solution graph** for planar systems and second-order equations: the kept curves' `x(t)`, `y(t)`
  (for a second-order equation `x(t)`, with an optional `x'(t)` overlay) against t, the solution on
  the (t, x) plane, with a legend, its own t range (`tmin` / `tmax` in the link) and the query hits
  marked on the curves. Never equal-scale; the curves are the same kept curves as the phase plane.
- **Both pictures at once**: a three-way switch right above the pictures (Phase plane / Solution
  graph / Both; `view=phase|time|both` in the link) shows the phase plane and the solution graph
  side by side (stacked when the frame is narrow), each with a caption naming its coordinates in
  the student's notation ("Phase plane — horizontal x, vertical x' (velocity)"). A second-order
  equation opens with both, an autonomous planar system with the phase plane, a non-autonomous
  one with the solution graph. The two are linked: one kept curve has one color in both (a dot
  marks its initial point), hovering a curve in either picture emphasizes it in both, the phase
  plane's preview shows in the graph too, and a click on the graph adds nothing (a point (t, x)
  fixes no initial value; the caption says where to add one). "Download PNG" exports both.
- **Symbolic parameters and sliders**: write `k*y*(1 - y/L)`, `-k*(y - Ta)` or
  `x'' + 2*b*x' + w^2*x = 0` and every name that is not a variable, `pi`, `e` or a function appears
  by itself in the Parameters area under the expression (one set for all four equation types). The
  values travel in the link (`p=k:0.8,L:2`), and every result line, tool summary, PNG footer and
  widget summary says which values the picture was computed for. Each parameter can show a slider
  (`sl=b:0:2:0.01` in the link); dragging recomputes the field, the kept curves and the
  classification live (expensive analyses are debounced, with the last results marked stale), so
  the stable spiral of the damped oscillator is seen to become a stable node at `b = w`, and the
  beats of `x'' = -x + F*cos(g*t)` grow as `g` approaches 1.
- **Nullclines, eigenvalues & eigen-directions, separatrices** (`aids=n,e,s` in the link, all off by default): the
  two nullcline families (the equilibria are where they cross), the eigen-directions of hyperbolic
  equilibria with real eigenvalues (a degenerate node has one) and the four separatrix branches of
  every saddle, with a legend; told apart by line style, not hue alone.
- **Eigenvalues and eigenvectors** (the `e` switch, planar systems and second-order equations): a
  section below the pictures. A linear system with constant coefficients (a constant-coefficient
  second-order equation included) is read EXACTLY from the text (`lib/eigen`, on the exact
  rationals of `lib/series`): matrix form, equilibrium, characteristic equation and discriminant,
  eigenvalues (surds kept as √, complex pairs as α ± βi), whole-number eigenvectors ξ (ξ = Re ξ + i·Im ξ
  for a complex pair, a generalized eigenvector for a degenerate node), the type (an exact center is
  called a center) and the general solution. Any other system is linearized at each equilibrium
  found (numerically, the kernel's Jacobian); no equilibrium, a non-autonomous equation or a
  first-order picture says why there is no eigenvalue. The picture draws a linear system's whole
  eigen-lines (each is a solution) and, for complex eigenvalues, the arrows Re ξ, Im ξ and a piece of
  the linearized orbit showing the sense of rotation (a closed ellipse only for an exact center).
  **Snapping**: within 12 screen pixels of an eigen-line, of a saddle's separatrix (near the saddle,
  or along the whole branch while separatrices are shown) or of a node's drawn segment, the preview
  and the click start on it and a sentence says what was snapped to; Alt held: no snap. A snapped
  start keeps all its digits in `traj`. The preset chapter "Linear systems and eigenvalues" opens
  with the switch on.
- **Lecture mode** (`lecture=1`, also on `/embed`): for projecting in class. Positions stay,
  evidence is hidden: the coordinates of equilibria and the values of constant solutions are shown
  to 3 significant digits, while eigenvalues, trace / determinant, deviations, thresholds and the
  range lines are hidden; the text is enlarged, and the qualitative conclusions and every caveat
  stay in short form ("center or weak spiral" is never shortened to
  "center"; the "!" of a uniqueness failure stays in every mode); each line's ⓘ opens its full text.
  Display only: nothing is recomputed, and what the MCP tools return is untouched.
- **Power series and solution formulas** (round 12; first-order `dy/dt = g(t, y)` and second-order
  pictures, `ser=ps|sol&sn=&sc=&si=` in the link): the equation written out step by step under the
  pictures. *Power series*: about an ordinary point t₀ of a linear equation with polynomial
  coefficients, the substitution, the index shift, the coefficient of each power, the recurrence
  relation, the coefficients as exact fractions, the split `u = a₀u₁ + a₁u₂ (+ u_p)` with a basis
  series called a polynomial only when the recurrence proves it, and the guaranteed radius of
  convergence (a lower bound); at a regular singular point the indicial equation and the Frobenius
  series (rational exponents, homogeneous equations; a second solution with a logarithm is named,
  not expanded). *Solution formula*: for constant coefficients, `u = u_h + u_p` with the
  characteristic equation and its discriminant, the roots, the trial solution of undetermined
  coefficients (the factor t at resonance), the constants from the initial values, and a check
  against the numerical solution. A chart draws the partial sum next to the numerical solution (with
  the interval where convergence is guaranteed) or the curves u, u_h, u_p; t₀, the highest power,
  the initial values and every parameter slider recompute it live (drag l in the Legendre preset to
  see which basis series becomes a polynomial). All arithmetic is exact (BigInt rationals, in
  `lib/series/`); the preset chapter "Power series and solution formulas" opens with the panel on.
- **Equilibria with honest classification**: Jacobian, eigenvalues, trace/determinant class, and a
  caveat wherever the linearization cannot decide (purely imaginary eigenvalues are "center or weak
  spiral", never "center"; a near-zero determinant is "non-hyperbolic"; a repeated root decided within
  numerical error says so). Continua of equilibria and singular points of the field (where it is
  discontinuous) are reported as such, never as isolated equilibria.
- **Uniqueness-failure detection**: a constant solution such as `y = 0` of `dy/dt = sqrt(y)` is
  flagged where the Lipschitz condition fails, with the measured evidence.
- **Non-autonomous snapshots**: when `t` appears in a system, the picture is the field at one snapshot
  time; equilibria and stability are not claimed for a moving field.
- **Equation-type probes** for first-order equations: separable, autonomous, linear in y,
  homogeneous, Bernoulli (with a fitted rational exponent), exact, integrating factor in t or y — each
  with a verdict (consistent / borderline / inconsistent / untestable), the measured deviation and the
  threshold. "Numerically behaves like", never "is".
- **Exact equations** draw the implicit solution curves of the potential; a failed path-independence
  self-check is stated, never hidden.
- **Shareable links**: the whole state of the page lives in the URL (`/vector-field?...`), with a
  "Copy link" button; 24 presets grouped by chapter, each a link (five of them written with
  parameters, two opening with a slider). The four planar presets that are second-order equations
  written as systems say so and "y = x'" in their names, open their notes with the reduction, and
  link to the same equation written as a second-order equation (and back).
- **`/embed` for Google Sites** and other course pages: the same parameters, a compact top bar,
  `controls=0` to hide the form. Only this route sends `Content-Security-Policy: frame-ancestors *`.
- **PNG export** at 2x with a one-line footer (equation, entered and displayed ranges when they
  differ, snapshot time, origin).
- **Touch**: pinch to zoom, one-finger pan, tap to preview, long press to keep, double tap to reset.
- **Ekman's equation: how wind moves the ocean** at `/hurricane`, a classroom demo that follows the
  course's final slides. **Ekman spiral**: the steady wind's current `A W'' = i f W`, `ρ A W'(0) = τ`,
  `W → 0` deep down (`W = u + iv`, `d = √(2A/|f|)`), drawn to scale in a 3D water column you can turn,
  zoom or see from above; the rotation Ω (0 to twice the Earth's, with the Earth, Mars and the Moon as
  presets, supposing Mars and the Moon had an ocean and air like the Earth's), the latitude, the wind speed
  U₁₀ (|τ| = ρₐ C_D U₁₀²), the friction A (or one of the slides' three profiles A(z)) and a depth to look at
  are the variables; the column is always 200 m deep and the dark disc on the sea always 5 cm/s, a faster
  current adds numbered rings outside it, the Ekman depth d is marked on the column, and the slides' case is
  drawn dashed beside any other, so every slider visibly changes the picture; the surface current
  (45° to the right of the wind in the north) and the total flow (90°, for any friction) are two cards,
  and the slides' table gives 0, d, 2d, πd. **Wind stops**: a layer of depth H, modes `cos(μₙ z) e^(λₙ t)`
  with `λₙ = −(2n+1)² k − i f`, `k = Aπ²/(4H²)`; the column turns and fades on a clock beside the
  eigenvalues. The wind can have blown for 1–72 hours instead of until steady (the clock then starts with
  it), and the sea can be tilted, which is where gravity comes in: it keeps a current going that never
  fades.
  **Simulator**: the slides' one-layer model `u' = f v − k u`, `v' = −f u − k v` (the slowest mode) with
  four experiments, **drag** (k = 0 orange vs. 0.03 blue), **latitude**, **hemisphere** and **explore**;
  a bare `/hurricane` opens drag, Space plays, 7 and 6 open latitude and hemisphere (the slides' keys),
  1–4 also work. ←/→ step through the views, Q shows answers, F goes full screen. Link a view with
  `?view=spiral|stops|drag|latitude|hemisphere|explore`.
- **Report a problem**: a link at the bottom of the page (and of `/embed`) opens a new GitHub issue
  prefilled with the page's link, the browser's name and three prompt lines. Nothing is tracked.

## Notation conventions (the professor's)

- A first-order equation is always `dy/dt = g(t, y)` or `M(t, y) dt + N(t, y) dy = 0`. The
  independent variable is `t`; writing `x` in a first-order equation is rejected with a hint. Enter
  only the right-hand side (a pasted `dy/dt =` is rejected with a hint). Students never see `dy/dx`.
- A planar system is `x' = f(x, y), y' = g(x, y)`; `t` is time and may appear in f or g.
- A second-order equation uses `x`, `x'`, `x''` and `t`, with `x''` appearing linearly.
- Expressions: write the product (`x*y`, `t*y`, never `xy`), powers with `^`; functions
  `sin cos tan asin acos atan atan2 sinh cosh tanh exp log log10 sqrt abs sign pow min max floor
  ceil round`, constants `pi` and `e`, other constants through `params`, piecewise with
  `x > 0 ? 1 : -1`. Note that a fractional power of a negative number is undefined here
  (`y^(2/3)` is NaN for y < 0; write `abs(y)^(2/3)` for the real branch).

## Local development

Requires Node >= 20.9 (24 recommended; Vercel's default).

```bash
npm install
npm run dev          # http://localhost:3000 (the app is at /vector-field)
npm test             # vitest: 1461 tests (1459 pass, 2 marked it.fails with derived expectations)
npm run typecheck    # tsc --noEmit
npm run build        # production build
npm run smoke        # HTTP smoke test against a running server (default http://localhost:3000/mcp)
npm run mock-host    # two-origin mock MCP Apps host for exercising the widget without Claude
```

GitHub Actions (`.github/workflows/ci.yml`) runs `npm ci`, the typecheck, the tests and the build
on Node 24 for every push to `main` and every pull request; it never deploys (Vercel builds `main`
on its own). The badge at the top of this file shows the last run.

The smoke test checks `initialize`, `tools/list`, one call per tool, the error shape of invalid
input, the widget resource's HTML and CSP, and that GET returns 405. Start a server in another
terminal first (`npm run dev` or `npm run build && npm start`). Without `BASE_URL` the widget's
asset URLs are relative and the "absolute asset URLs" check reports SKIP.

A manual tool call:

```bash
curl -s -X POST http://localhost:3000/mcp -H "content-type: application/json" -H "accept: application/json, text/event-stream" -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"analyze_first_order","arguments":{"M":"2*t*y","N":"t^2 + y^2","xMin":-2,"xMax":2,"yMin":-2,"yMax":2}}}'
```

The response is SSE (`event: message` + `data: {...}`). The endpoint is stateless: no session header.

## Deployment (Vercel)

1. Import the repository; the framework is detected as Next.js. The first deployment (no custom
   domain yet) needs no environment variable.
2. Turn **Deployment Protection off** (Settings → Deployment Protection → Vercel Authentication →
   Disabled). Intentional: there are no secrets and no user data, and Claude must reach the endpoint.
3. Try `https://<project>.vercel.app/mcp` in Claude first.
4. **After binding a custom domain, set `BASE_URL=https://tools.<your-domain>` in the project's
   Production environment and redeploy.** Without it nothing fails visibly, but the widget inside
   Claude is blank: `base-url.ts` feeds the public origin to Next's `assetPrefix`, to the widget's
   `<base href>` and to its CSP, and Vercel's own variables still point at `xxx.vercel.app`. The
   build and function logs print a `[base-url] BASE_URL is not set ...` warning in that case.
5. If the domain sits behind Cloudflare, use a DNS-only record (no proxy), so the MCP responses and
   the widget assets are served unchanged.
6. Point the Claude connector at `https://tools.<your-domain>/mcp`. After every widget version bump the connector must be REMOVED and added again (Claude keeps the widget resource address from when the connector was added; disconnecting and reconnecting is not enough).

Pushing to `main` deploys production. Afterwards run `npm run smoke -- https://tools.<your-domain>/mcp`.

## Connecting Claude (MCP)

Claude (web or desktop) → Settings → Connectors → Add custom connector: URL
`https://tools.studycase.net/mcp`, authentication None. (Team/Enterprise plans: only an Owner can add
one; the Free plan allows one connector.) For local testing Claude connects from Anthropic's cloud,
so run a public tunnel with cloudflared (not free ngrok, whose warning page blanks the widget):

```bash
cloudflared tunnel --url http://localhost:3000
$env:BASE_URL = "https://xxxx.trycloudflare.com"; npm run dev     # PowerShell; restart when the tunnel URL changes
```

- Tools: `analyze_system`, `trace_trajectory` (planar systems only), `sample_field`,
  `analyze_first_order` (`expr` or `M` + `N`; the t range is `tMin` / `tMax`), `analyze_second_order`
  (`equation`; the x' range is `xpMin` / `xpMax`), `query_solution` (an initial point plus a target
  `{ kind: "t" | "x" | "y", value }`: the numerical solution's value at a time, or every time it
  reaches a coordinate value, with error estimates and the stop status of both directions; in mode
  `second` the kind `y` means the velocity x' and the result names it x'), `power_series` (`mode`
  `first` with `expr` or `second` with `equation`, the center `t0`, `terms` 1..30, the initial
  values `y0` or `x0` / `xp0`: the power series of a linear equation with polynomial coefficients,
  step by step in exact fractions, the split into basis series, a guaranteed lower bound for the
  interval of convergence, or at a singular point its type and indicial equation),
  `solution_formula` (the same inputs without `terms`: the split u = u_h + u_p of a
  constant-coefficient equation, characteristic roots, undetermined coefficients with resonance,
  the constants from the initial values and a check against the numerical solution), plus `ping`
  for the transport. `analyze_system` and `analyze_second_order` end their text with the exact
  eigen-analysis whenever the system is linear with constant coefficients; their optional
  `showEigen` opens the widget with the eigen switch on (and, for a nonlinear system, lists the
  eigenvectors of the linearization at each equilibrium). `power_series` and `solution_formula` are text tools: no widget, and their
  `structuredContent` is the same derivation as plain strings, not a Scene. Every description
  starts with the call-first rule ("call this tool before answering"); `query_solution`'s says that "value at a time" and "when does it reach" questions
  must call it and are never answered from a closed form. Every Scene in `structuredContent`
  carries `axes` (what the kernel's `.x` / `.y` / `t` fields mean on that picture) and every
  description tells the model to relay the text summary, never the kernel names.
- Locale rule: `locale` is optional and defaults to `en`; the description asks the model for `zh`
  when the student writes in Chinese. Error messages (parameter bounds, unparsable expressions, the
  2 s budget, the rate limit) are always English: they are for the model.
- Widget version: changing the widget means bumping `WIDGET_VERSION` in `app/mcp/server.ts`, and
  every user must **remove and re-add the connector** in Claude (it caches the widget resource address from when the connector was added; disconnecting and reconnecting is not enough; it caches the tool list with
  the old resource URI; the widget silently goes blank otherwise). The current version is `z-2` (round 13: the eigen switch, the eigen-directions, snapping and the eigenvalue section; `z-1`, round Z4, brought the widget's solution graph, the three-way view switch and one color per kept curve in both pictures). Widget changes are batched: one bump per round at most, none unless the widget really changed. Every bump also gets an entry in `lib/changelog.ts` (the home page's "What's new") whose `action` line tells users to remove and re-add the connector.
- Say "use analyze_system on x' = x - x*y, y' = x*y - y" to see the phase-portrait widget; "dy/dt = y,
  y(0) = 1, what is y(2)?" should call `query_solution` and mark the hit in the widget; "find the
  power-series solution of x'' - t x = 0 about t = 0" should call `power_series` and relay its
  steps (a₃ = (1/6)a₀, convergence for every t); "solve x'' + 3x' + 2x = 0 with x(0) = 1,
  x'(0) = 0 and split it into its homogeneous and particular parts" should call
  `solution_formula` (x(t) = 2e⁻ᵗ − e⁻²ᵗ); "use ping with hello" tests the transport alone.
  Inside the widget a kept trajectory can be removed by clicking it and restored with `Undo` / Ctrl+Z, as on the web page; for a planar system or a
  second-order equation the widget has the same Phase plane / Solution graph / Both switch, the
  curves the tools return carry the time of every point (`times`, thinned like the points), and
  the two pictures are linked as on the web page.

### The three sandbox pitfalls

Claude renders the widget on its own sandbox origin, so the page runs under someone else's origin.
Each of these blanks the widget silently:

1. Asset URLs and the Turbopack prefix must both be our public origin (`assetPrefix` from
   `BASE_URL`; never rewrite URLs at request time).
2. `<base href>` needs the CSP to allow it: the resource declares its origin in
   `_meta.ui.csp.baseUriDomains`.
3. `history.replaceState` throws a SecurityError inside the iframe; `app/layout.tsx` swallows it
   with an inline script that runs only when embedded. Do not remove it.

Local computation in the sandbox needs no `unsafe-eval`: mathjs `compile()` builds closures.

### Cost caps of the public endpoint

`/mcp` is public and unauthenticated. Per-request caps replace a distributed rate limiter: density
<= 60, tSpan <= 1000, box edges <= 1e6, expressions <= 200 characters, 20000 integration steps per
direction, a 2 s wall-clock budget per call (returned as a readable `isError`), and an in-process
240 calls/min speed bump per instance (best effort on serverless).

## Troubleshooting

- **Widget missing or blank**: `BASE_URL` set and equal to the connector's origin? Reconnect after a
  widget version bump. Then Claude desktop → Help → Troubleshooting → Enable Developer Mode,
  Ctrl+Shift+I on the inner iframe. Also: `/_next/*` 403, free ngrok, Deployment Protection on.
  `ping` tells the transport apart from rendering.
- **Picture but no zoom / hover, with a "local recomputation unavailable" note**: expression
  compilation failed in the sandbox; the server's static picture is still correct.
- **`widget fetch failed for <url>`**: the server cannot reach its own public origin; check the
  tunnel, `x-forwarded-host`, `BASE_URL`.
- **A tool returns `isError`**: the text names the parameter or expression (`xy` → write `x*y`; `x`
  in a first-order equation → write `t`; a pasted `dy/dt =` → right-hand side only). Schema
  violations are `isError` results too, never a 500.

## Development notes

`docs/*.md` and `CLAUDE.md` are internal working notes and are kept in Chinese (decisions, open
questions, review rounds; code, comments and commit messages are English). The deliverables of every
round are numbered `docs/round-NN-{summary,decisions,open-questions}.md`; `docs/ROUNDS.md` maps the
numbers to the letter codes that git tags and commit prefixes still use. Architecture in one line: one pure computation kernel
(`lib/core`, `lib/render`), one data contract (`lib/scene.ts`), two shells (the web page and the
MCP Apps widget) sharing the same components and interaction hook; all user-facing text lives in
`lib/labels.ts` and `lib/site-text.ts` in both languages.

The consolidated [engineering record](docs/ENGINEERING-RECORD.md) contains the current architecture,
the latest fixes and validation, and the full text of all 16 earlier stage records with source hashes.

## License

No license file yet (the repository is public, but no license has been chosen).
