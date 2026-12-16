@AGENTS.md

# vector-field-tool

Teaching tool for differential-equations courses. Claude answers students' questions by calling MCP
tools; every number comes from deterministic code in `lib/core`. The AI only translates language to
parameters and results to explanations. README.md (English, public-facing) has run / tunnel /
deploy steps; the docs/ notes are Chinese.
The docs/ deliverables are numbered by round, `docs/round-NN-{summary,decisions,open-questions}.md`;
`docs/ROUNDS.md` maps every number to its letter code, dates and closing tag (tags and commit prefixes
keep the letter codes). Round 1 (P0, 2026-09-02): the skeleton handoff. Round 2 (NIGHT, stages A-E,
2026-09-02): the overnight build. Round 3 (S/F/G, 2026-09-03): sandbox spike, differential forms,
bilingual labels, interaction. Round 4 (H): deploy readiness, cost caps, and the math-first
re-decisions listed below. Round 5 (I-L, 2026-09-08/09): dy/dt notation and the equal-scale toggle;
the equilibria / uniqueness / non-autonomous / second-order math with three review-and-fix rounds; the
website: URL state, /embed, /help, presets, touch gestures, PNG export, metadata; the call-first
rule in every tool description and widget l-1. Round 6 (M-O, 2026-09-09): English by default with the
language only from the URL, trimmed copy with folded caveats and the reorganized /help, the kernel
freeze below; trajectory removal / undo / long-press delete, initial-value inputs, solution queries and
the `query_solution` tool; widget o-1. Round 7 (PQR, 2026-09-15): the professor's second-order
feedback, the time-series view, operations. Round 8 (S, 2026-09-15): the change log. Round 9 (T-W,
2026-09-18): symbolic parameters in the web shell and the link, parameter sliders with live
recomputation, nullclines / eigen-directions / separatrices, lecture mode; widget t-1. Round 10 (Y,
2026-09-18): polish after T-W (the "siny" guardrail, ln, lecture mode keeps positions, the beats box,
the 50 ms budget; widget y-1). Round 11 (Z, 2026-09-28): the four planar presets that write a second-order
equation as a system renamed to carry the equation and y = x' (twins linked); the Both view (phase
plane + solution graph side by side, linked, the switch above the pictures); the widget gains the
solution graph (z-1); docs numbered by round. Round 12 (AA, 2026-10-25): power series and solution
formulas, the class's power-series unit: a new EXACT module lib/series (BigInt rationals; the power
series about an ordinary point of a linear equation with polynomial coefficients, step by step, with
the split u = a0 u1 + a1 u2 + up, proven termination, the radius lower bound, the Frobenius series at a
regular singular point; the constant-coefficient split u = u_h + u_p with undetermined coefficients
and resonance), the web shell's "Series and solution formula" panel with sliders and its chart, the
preset chapter "Power series and solution formulas", and two text-only MCP tools (power_series,
solution_formula; no widget change, still z-1). Round 13 (AB, 2026-11-05): eigenvalues and
eigen-directions: the switch "Eigenvalues & eigen-directions" (`aids=e`) adds a panel (EXACT for a
constant-coefficient linear system or second-order equation, new module lib/eigen on lib/series'
rationals: matrix, characteristic equation, surd / complex eigenvalues, integer eigenvectors, type
with an exact center, general solution; the kernel's linearization per equilibrium otherwise; "none"
and "not applicable" said with the reason), whole eigen-lines for linear systems, the
complex-eigenvalue picture (Re ξ, Im ξ and an open arc, a closed ellipse only for an exact center),
SNAPPING of the preview and the click to eigen-lines / separatrices / a node's segment (12 px, Alt:
none, snapped starts keep all digits in `traj`), the preset chapter "Linear systems and
eigenvalues", the tools' exact eigen block and `showEigen`; widget z-2. The two independent reviews
of round 13 (all findings fixed): letters (ξ / η, never v = x' or a student's parameter), Re ξ / Im ξ
of a linearization share one factor, a center that only rounding made is not certified, per-surface
notes, no exact reading during a server render or for a field with t, a checkpoint inside lib/series'
qpMul, stale snap state, the homoclinic loop cut halfway. Round 14 (AC, 2026-12-11): the Hurricane &
Ocean Current Simulator, a full-screen classroom presentation at /hurricane (lib/ocean +
components/ocean; nothing else changed, widget still z-2). Round 15 (AD, 2026-12-14): the simulator's
LECTURE MODE, /hurricane?loc=en&mode=lecture&scene=9, three scenes 9 -> 7 -> 6 for a 3-minute slot of a
student talk on complex eigenvalues (lib/ocean/lecture + components/ocean/LectureSimulator; the full
simulator and its keys 1-9 unchanged, widget still z-2). Round 16 (AE, 2026-12-15): /hurricane REBUILT
from the course's slides as a white, simple OCEAN-CURRENT LAB: four experiments (drag, latitude,
hemisphere, explore), all closed form, the velocity plane beside eigenvalues / u over time / position;
the storm simulator and its lecture mode removed, the old lecture links still open (lib/ocean/
experiments + components/ocean/OceanLab; widget still z-2). Round 17 (AF, 2026-12-15): /hurricane now
serves the FINAL slides "Ekman's equation: how wind moves the ocean": two new views before the round-16
simulator, the EKMAN SPIRAL (depth as the variable, a 3D water column drawn to scale from Theorem 1,
latitude / wind / friction A or the slides' three A(z) profiles / a depth to probe, the surface and
total-flow cards, slide 8's table, Q answers) and WIND STOPS (slide 11: a layer of depth H, modes
cos(mu_n z) e^(lambda_n t), the column on a clock beside the eigenvalues, the slowest mode handed to
explore); a bare /hurricane still opens drag (slide 14: Space, 7, 6), drag recolored k = 0 orange /
k = 0.03 blue (lib/ocean/ekman + ekman-lab, components/ocean/EkmanSpiral / WindStops / draw3d; widget
still z-2). Round 18 (AG, 2026-12-15): the Ekman views upgraded at the site owner's request: a drag to
the right turns the near side right (it was reversed; up and down unchanged); the water column is ONE
RIGID BODY AT ONE SCALE (the rim is always 5 cm/s, the column 200 m; no slider and no camera changes its
size, only the person's own zoom); both views gain the WORLD (Earth / Mars / Moon: the spin f), Wind
stops also how long the wind blew (the clock starts at -T) and a SEA TILT, the only place where gravity
acts (a flat sea has no g in the equation: never add a g slider that moves nothing); three columns
(lib/ocean/worlds + column, components/ocean/EkmanParts; widget still z-2). Round 19 (AH, 2026-12-16):
the ROTATION is a slider (0 to 2 x the Earth's) with the Earth, Mars and the Moon as presets (their air and
ocean are supposed; the wind's pull is always the Earth's air's); the sea shows SPEED RINGS instead of one
fixed rim: the dark disc is always 5 cm/s and a faster current adds rings outside it, sliding in, so no
current leaves the sea and no number changes in place (this supersedes round 18's "the rim is always
5 cm/s"; the body's size on the screen and its 200 m still never change); the Ekman depth d is explained
and drawn on the spiral view only; a preset glides the picture there (lib/ocean/column rings + ekman-lab
glide, components/ocean/EkmanParts; widget still z-2).
Repository: <https://github.com/Qscxds/vector-field-tool>.

The consolidated current engineering record is `docs/ENGINEERING-RECORD.md`: architecture, the
2026-09-10 fixes and validation, and all 16 original docs in full. Historical entries retain their
then-current status; use the current section for superseding decisions. Widget version is now z-2 (round 13).

## Module map

- `lib/core/` pure math kernel: `parse` (mathjs AST whitelist -> compiled system, eval never throws;
  `variables: "xy" | "ty"` — in "ty" mode t is the horizontal coordinate and x is rejected with
  ParseError code `x_in_first_order`; a pasted left-hand side gives `lhs_in_expression` with a
  mode-aware message ("dy/dt =" in "ty", "x' =" / "y' =" in "xy"), checked on the RAW g / M / N by
  `assertNoLeftHandSide` before slope-field wraps them; a bare "y =" followed by "?" is a
  comparison typo and gets a "write ==" hint instead; `roundingBound` is the running rounding-error
  bound of each component from the expression's OWN terms plus an underflow flag, the yardstick for
  "this residual is zero as far as floating point can tell"),
  `field` (grid sampling), `integrate` (RK4 + adaptive Dormand-Prince, shared stop rules; blow-up
  is decided by the POSITION only, never by speed; 'reached_equilibrium' applies only to autonomous
  systems (including the ty coordinate mode), relative to the
  problem's reference speed; the adaptive step is capped at h*L <= 1 so sinks are actually
  reached; box exits and arc-length stops are cut exactly (on the chord of the last step: not a point
  of the solution; `outside` is the accepted state beyond the box); statuses completed / left_box /
  reached_equilibrium / blew_up / singular / domain_edge / arc_length / max_steps; optional
  `checkpoint` for wall-clock budgets), `jacobian` (+ `jacobianWithError`), `classify` (trace/det
  classification; `caveat` is a key: center / nonHyperbolic / notFinite / repeatedRoot; optional
  `zeroFloor` = the numerical error of the Jacobian, never a box-wide statistic), `equilibria`
  (damped Newton on the row-equilibrated Jacobian + truncated pseudo-inverse step when it is
  numerically rank-deficient, difference step shrinking with the Newton step; seeded from a grid,
  the |F| minima of a scan, the domain's edge (bisection) and a sign-change quadtree, every cap
  reported in `seeding`; a root is accepted
  by a LOCAL test only: Newton step below the location tolerance (1e-13 x box, never below
  8 eps |p|), or residual at the rounding floor of the expression's own terms, never a residual
  tolerance from the box and NEVER an extrapolated geometric tail of an exhausted run; a
  vanishing test (end-to-end decrease of |F(p + d e) - F(p)| over offsets that resolve the point)
  drops points where the field is discontinuous into `singularPoints`; an underflow plateau
  (exp(x) at x < -745) is reported once as `underflowPlateau`, a field exactly 0 on >= 25% of the
  scan as `region_of_equilibria`; every point carries its `resolution`; duplicates merge within
  the resolution each run achieved, never a fraction of the box; a
  continuum needs a count signal AND a shape signal AND connectedness (the field vanishes between
  neighbours), else `multiple_non_hyperbolic`; classification uses PER-ENTRY Jacobian errors from
  a step relative to the box and adapted to the function (no absolute 1e-6), and
  a repeated root decided within error always carries `repeatedRoot`), `slope-field` (first-order base: `FirstOrderSpec` explicit `dy/dt = g(t, y)`
  or differential `M dt + N dy = 0`; `toSystem` returns a SystemSpec with `variables: "ty"` (the
  student's t is the horizontal coordinate x of the reduced planar system), constant solutions
  checked along whole lines,
  singular points M = N = 0), `detect-form` (numerical probes for the eight textbook forms, each
  returned with a verdict consistent / borderline / inconsistent / untestable, the measured
  relative deviation, the threshold, sample counts; Bernoulli exponents snap to fractions with
  denominator <= 6 when the identity still holds), `exact` (potential by two-path Simpson with a
  path-independence check whose failure is reported, level values), `query` (`querySolution`:
  both directions integrated under the caller's stop box; a time target is ABSOLUTE and answered
  by re-integrating from the start to exactly t*, an unreachable t* is `stopped_before_target`
  with the leg's status saying why; a coordinate target x = c / y = c brackets every sign change
  of the stored polyline and solves the crossing time by Brent IN TIME, every trial re-integrated
  from the accepted bracket-left state, never interpolated; a target exactly at the end of the span or
  on the border is no sign change: `endsOnTarget` (the gap measured in time, the t axis of a first-order
  equation read off the clock) decides it, and a direction that left the box ends where the solution
  meets the border (`withSolvedExit`), never at the integrator's chord cut; a pass and a return WITHIN
  one step (a ball at half its height) are found at the coordinate's turning points, and a turning
  point ON the value is ONE hit, its error measured by a run with `REFINEMENT` times smaller
  tolerances; a LIMIT is not reached (`sidesOf`: where coordinate = value is a constant solution, only
  a failure of uniqueness, `lipschitzProbe`, lets another solution arrive; in an equation with t a
  solution that stays within the integrator's noise of the value until the end has not been shown to
  pass it); re-integrations (`revisit`) run without stop rules; errors are ESTIMATES:
  `TOLERANCE_SAFETY` (10) x (atol + rtol |p|) plus |dp/dt| x the time error (the final bracket width;
  at a turning point how long the coordinate stays within the tolerance);
  `timeUncertainty(hit)` = max(bracket, position error / speed) is what the shells display; the
  note is always a key: ok / not_reached_in_span / stopped_before_target /
  possibly_more_beyond_span (>= 3 hits in a COMPLETED direction) / target_is_start),
  `turning-points` (2026-12-16, for `query` only: where a coordinate turns around INSIDE an accepted
  step: `rateOverStep` the quartic through its rate at five places, `turningTimes` its sign changes,
  `dwellTime` / `turningShift` the time errors there; it says only WHERE to look, every state that is
  decided on or reported is integrated).
- `lib/series/` (round 12, pure like lib/core and in lib/architecture.test.ts's PURE_DIRS, but OUTSIDE
  the frozen kernel: new EXACT machinery the user asked for, nothing of lib/core changed) the
  power-series and solution-formula mathematics. `rational` (Q and Gaussian rationals on BigInt;
  `fromNumber` reads a double as its SHORTEST decimal, so 0.1 is 1/10 and a slider's 0.37 is 37/100;
  no BigInt literals: tsconfig targets ES2017; `mul` cancels CROSSWISE (gcd(a.n, b.d), gcd(b.n, a.d))
  and skips a factor 1, so no gcd of a full product of thousand-digit numbers; also `hexSize`, `lnAbs`
  (logs beyond the double range) and `SeriesTooExpensive`), `poly` (dense polynomials over Q: Taylor shift, falling factorials, `pgcd`:
  a MODULAR coprimality test first (three primes below 2^31; degree 0 mod p proves coprimality by
  Gauss's lemma; a prime dividing a denominator or a leading coefficient is skipped), then the exact
  monic remainder sequence: (t + pi)^16 against (t^2 + 1)^8 took 1.3 s), `quasi` (quasi-polynomials sum e^(lambda t) P(t) with Gaussian-rational lambda:
  what undetermined coefficients handle; `asPolynomial` is the series path's view), `linear-form`
  (the validated mathjs AST read EXACTLY as (u0 U + u1 U' + u2 U'' + free) / den: products, quotients
  by a polynomial or one exponential, integer powers, exp/sin/cos/sinh/cosh of a LINEAR argument;
  refusals with a reason key and the fragment: nonlinear, unsupportedFunction, nonIntegerPower,
  piecewise, divisionByNonPolynomial, divisionByZero, notFinite, tooComplex (degree / exponentials),
  tooManyDigits (`MAX_RATIONAL_HEX_DIGITS`, estimated BEFORE an integer power; a constant base by the
  logarithms of its numerator and denominator), invalidArgument (an n mathjs refuses in round(a, n)),
  noSecondDerivative (k x'' at k = 0: not "nonlinear"), each naming the STUDENT'S fragment, never a
  computed value; pi, e and function values enter as the rational of their double and set
  `approximate`; round(a) and round(a, n) are mathjs's own (mathjs.round below 2^53, so the series
  solves the equation the picture integrates); a constant base takes any whole power exactly (0 and
  ±1 by the exponent's exact parity); any whole exponent beyond 2^53 is refused as exponentTooLarge
  (the picture computes it as a double: (−1)^(10^21 + 1) is +1 there); the caller's checkpoint runs
  through the whole walk; `structurallyLinear` = the same linearity rules by the shape alone, no
  arithmetic), `equation` (`linearEquation(mode, text, params, checkpoint?, reduction?)`: first order through the "ty" whitelist as D y' - A y = B, second order through
  lib/core/second-order's normalization AFTER reduceSecondOrder's checks, whose NUMERICAL refusals
  (`NUMERICAL_REDUCTION_CODES`: zero_coefficient, i.e. t x'' + ... the Frobenius case, internal,
  not_affine, undefined_at_samples: (t^2 - 2) x'' + x = 0 is refused by the picture's sampled check
  and is an ordinary point here) are tolerated and decided exactly; a non-constant denominator is
  cleared; a polynomial factor common to every coefficient and the right-hand side (the gcd of ALL the
  polynomial parts of their quasi-polynomial terms: t x'' + t x = t sin(t) is x'' + x = sin(t)) is
  cancelled (`commonFactor`, announced in the derivation, with "its zeros are not singular" only when
  that holds for the reduced equation); a leading coefficient c e^(lambda t) (never zero) is divided
  out (`dividedExponential`: e^t x'' + e^t x = 0 is x'' + x = 0); `approximate` =
  `approximateConstant` (pi, e, a function value) or `approximateLiteral` (a literal's TEXT says more
  than its double, `inexactLiteral`: 0.5000000000000000001 and 1e-400 yes, 1e18 no), each with its own
  note; `reduction` = an outcome of reduceSecondOrder on the same text with the reduced system
  (`ReductionOutcome`), so its sampling is paid once (the page's own; computeSeriesPanel runs it once
  otherwise and hands the reduced system to the reference integration too);
  `readableAsLinearSecondOrder` = parse + x'' present + structurallyLinear, no arithmetic (what a
  link may afford); `secondOrderSyntaxPasses` = reduceSecondOrder's SYNTAX checks without its
  sampling (no budget, seconds on (t − 1)…(t − 20) x''), a pre-filter: when it passes,
  computeSeriesPanel skips the kernel's sampling and a reference integration reduces lazily; when it
  fails, reduceSecondOrder itself gives the verdict and the picture's sentence; only a NEGATIVE
  CONSTANT leading coefficient is negated, so (1 - t^2) x''
  stays as written), `power-series` (`polynomialOde`, `powerSeries(ode, center)`: terms c s^m u^(j)
  with offset delta = j - m, low equations n < from, the recurrence a_{n+r} = sum N_delta(n)
  a_{n+delta} / Q_r(n), coefficients as vectors over (a0, a1, 1), `provenDegree` = a window of
  r - delta_min zero coefficients in the homogeneous region, singular points = zeros of
  P_r / gcd(P_r, P_0, .., G), the radius = distance to the nearest (a guaranteed LOWER bound; kinds
  infinite / finite / lowerBound, the last when a root could not be located: `rootFreeRadius`, a
  Cauchy-type root-free disc, still a guaranteed bound); `SeriesTooExpensive` is thrown BEFORE a
  Taylor shift whose size (hex digits of t0 x degree) is out of reach (t0 = 1e-300); at a
  singular center the classification regular / irregular, the indicial equation and, for a
  HOMOGENEOUS equation with RATIONAL indicial roots, the Frobenius series (the larger root always;
  the smaller when the gap is not an integer or the recurrence leaves a_N free, decided AT n = N
  whatever the number of terms shown; else "logEqual" / "logInteger", never expanded; "undecided"
  when N > `FROBENIUS_GAP_CAP` 200 or the digit cap comes first) converging up to the nearest OTHER
  singular point; a numeric distance is the radius only when its PROVEN bound is positive and within
  `CERTIFIED_FRACTION` 1e-9 of it (a numeric root whose double IS t0 proves nothing), else
  lowerBound = max(proven, root-free); conjugate numeric roots
  within that fraction are one pair), `roots` (Yun's square-free split, exact linear and quadratic
  roots, rational candidates filtered by the rational root theorem and verified exactly, Durand-Kerner
  on the Fujiwara-scaled polynomial for what is left with every root accepted by a backward-stability
  residual test, else kind "unlocated"; a numeric root carries a PROVEN inclusion radius `error`
  (`inclusionRadii`: Weierstrass / Braess-Hadeler n|W_i|, W_i exact in Gaussian integers from the
  doubles' binary values), every `Distance` a proven `lower` and its logarithm `ln` (distances are
  computed from logarithms of exact rationals and compared by ln, so a singular point at 10^400 is
  never mistaken for none); the nearer root of a real pair off its center is at |o² − w²| / (|o| + w)
  with an exact numerator (t0 = 1.4142135623730951 is 5.1e-17 from √2, not 0), and only that branch
  is named (`branch`); `rootFreeRadius` / `rootFreeRadiusLn` work on the exact coefficients'
  logarithms; checkpoints), `decompose` (`constantCoefficientOde`, `solutionFormula`: the
  characteristic polynomial and its discriminant decide the case exactly; undetermined
  coefficients solved exactly per exponent mu with multiplicity s = resonance, one part per mu,
  under the checkpoint and the digit cap (SeriesTooExpensive: 16-digit frequencies against t^40 ran
  21 s); `nearResonance` = the exponent mu with |chi(mu)| <= `NEAR_RESONANCE_FRACTION` 1e-12 of
  sum |P_j| |mu|^j, which makes the panel REFUSE an approximate equation (x'' + 2 x = cos(sqrt(2) t):
  a 16-digit frequency, the exact formula's coefficients near 1e15) with an explanation ("frequency"
  for an oscillation, "exponent" otherwise), never an exact one; `growthRate` (max |Re r|) and
  `termScale` (the size of the formula's separate terms) for the check; the homogeneous
  basis is ANCHORED at t0 (e^(r (t - t0)), ...: the constants stay of the size of the initial values
  at t0 = 800); `constantsFor(sol, t0, initial)`: exact constants when t0 = 0 or the right-hand side
  is a polynomial and the roots allow it, floating point otherwise (6 digits shown);
  `particularResidualIsZero` substitutes u_p EXACTLY, exponent by exponent from the P_j; the first
  conversion of u_p to doubles (`numericParts`, cached) and the exact u_p(t0) run on the checkpoint;
  a complex pair with an irrational beta still has exact constants when C2's numerator is 0; the damping words only for P2 > 0, P1 >= 0,
  P0 > 0, without introducing letters), `notation` (language-free FORMULAS: text / sub / sup / frac /
  sum runs, `plain` Unicode, `fillFormula` fills a label template with formulas; a rational of more
  than 16 digits prints rounded and sets ctx.rounded, beyond the double range through
  `rationalDecimal` (1·10¹⁶⁰⁰, never Infinity or 0; half away from zero with the carry), except a
  terminating decimal of at most 12 significant digits, which prints exactly (1.0000000001), and a
  rounded value that would read as an exact integer keeps its zeros (1.00000, 1.00000·10⁶, a rounded
  constant −1.00000·10⁷: 1 + 10⁻¹⁷ is not 1; `keepZeros` / `roundedNumber`); an expansion point
  prints EXACTLY when it is a terminating decimal of at most 17 digits (`exactNum`: t0 =
  0.3333333333333333, never 0.333333, whose statements would be about another point; printed from the
  exact BigInt digits, never through a double); an exact rational radius that does not print exactly
  is rounded DOWN in the guaranteed interval; a
  coefficient that PRINTS as 1 is left out; a negative single term of an exponential stands in front
  (−(1/2)e⁻³ᵗ); `tMultiple` prints a terminating decimal of at most `EXACT_DECIMAL_DIGITS` 12
  significant digits exactly (1.00000001t), else rounds to ctx.digits, which `distinctDigits` raises
  until different exponents, frequencies and coefficients print differently; `decimalDirected` /
  `decimalDown` for guarantees (a proven bound prints rounded DOWN, a compared range rounded inward;
  BigInt mantissa digits, no floating loop near 10^308) and `decimalLn` for a value given by its
  logarithm (beyond the double range); surds round through logarithms; `pointsFormula` "t ≈ a ± bi",
  a part below the inclusion radius printed as 0, a unit imaginary part as i; plain() brackets a
  fraction before cos / sin),
  `chart` (`numericalSolution`: the kernel's integrateAdaptive at rtol 1e-10 / atol 1e-12 as the
  reference (options `atol`, the caller's `reduced` system; without one a second-order reference
  evaluates the student's E(t, x, x', x'') DIRECTLY, x'' = −E0 / a with E0 and the coefficient a of x''
  split structurally by dual numbers on the expression tree (`affineInXdd`: no E(1) − E(0)
  cancellation, one evaluation per call), and never calls the kernel's reduceSecondOrder, which takes
  no budget and spends minutes simplifying (t − 1)…(t − 24)(x'' + x) = 0); `holdAtEquilibrium` holds a leg that
  stopped where the field is EXACTLY zero (drawing only, never the check; a slow start is not held); `sampleCurve` / `clipPolyline` cut a curve 20 chart heights off the chart;
  `checkFormula`: deviation <= 1e-6 of the solution's size, with the range actually `covered`, ends
  within 16 eps snapped to the range, null for a single point).
- `lib/eigen/` (round 13, pure, in PURE_DIRS, OUTSIDE the frozen kernel) `linear-system`
  (`readLinearSystem(source)`: a planar system's f, g through the "xy" whitelist and lib/series'
  `linearFormOf` with x, y as unknown slots 0 and 1, every coefficient and the constant part a real
  CONSTANT (else timeDependent), or a second-order equation through `linearEquation` +
  `constantCoefficientOde` with a constant right-hand side, phase plane A = [[0, 1], [−P0/P2,
  −P1/P2]], b = (0, G/P2); the page's reduction is reused, otherwise `secondOrderSyntaxPasses`
  pre-filters; failures nonlinear (with the student's fragment) / timeDependent / tooComplex /
  other / parse. `analyzeLinear`: tr, det, disc = (a − d)² + 4bc exactly; √disc = scale·√m (square
  factors of primes ≤ `SQUARE_FREE_LIMIT` 10000 pulled out), numbers r + s√m; the type from the
  EXACT signs (an exact `center`); eigenvectors (2b, (d − a) ± √disc) or (λ − d, c) made primitive
  integers with the first non-zero component positive (complex: ξ of α + iβ, β > 0, re / im);
  generalized η for a degenerate node checked exactly; the equilibrium point / line / plane / none;
  rotation ccw iff c > 0; `borderline` (approximate systems only: tr, det, disc non-zero within
  `NEAR_ZERO_FRACTION` 1e-12 of the matrix scale, or EXACTLY zero by a cancellation of non-zero
  terms, `exactZero`; a trace only where it decides the type) and `centerByRounding` (then no closed
  ellipse, no certified center); `eigenvalueNumbers` (decimals without cancellation, Vieta for the
  small root); `numericLinear` = the doubles the picture draws and snaps to), `geometry`
  (`numericEigen` of a kernel equilibrium (complex: ξ = (1, (d − a)/(2b) + i√(−disc)/(2b)), Re ξ and
  Im ξ with ONE factor), `rotationAids`, `rotationArc` (e^(αs/β)(re cos s − im sin s), open at most
  `ARC_OPEN_ANGLE` 3π/2 and `ARC_MAX_GROWTH` 4, closed only for an exact center), `eigenLines`,
  `eigenSegments` (exact for a linear system, the kernel's otherwise), `snapTargets` / `snapPoint`
  (`SNAP_THRESHOLD_PX` 12; lines: the foot of the perpendicular in world coordinates; segments: the
  drawn half-length `EIGEN_HALF_FRACTION` of lib/phase-aids; branches: up to `branchExtent` = the
  first strict local minimum of the chord speed after it rose that is at most `BRANCH_SLOW_FRACTION`
  0.1 of the fastest speed before it (a shallow dip past a center is not an equilibrium), near the
  saddle only unless the separatrices are drawn, the point re-integrated from the branch's start by
  an injected `locate`)). `components/eigen-read.ts` (`readEigen`, `useHydrated`): the web shell
  and the widget read exactly never during the server render, never for a field that mentions t,
  always within `EIGEN_BUDGET_MS` 500 ("budget" is said, never silently nothing).
- `lib/labels-eigen.ts` (round 13) the words of the eigen features: `eigenDerivation` (a lib/labels-
  series Derivation: matrix form + equilibrium (found from x' = 0, y' = 0 in the student's
  coordinates), characteristic equation + tr / det + discriminant, eigenvalues with decimals for
  fractions, roots and rounded values, eigenvectors ξ (ξ = Re ξ + i·Im ξ, i√15 never √15i; a vector
  longer than `HUGE_VECTOR_DIGITS` 9 digits prints scaled, in decimals, after "≈"), type, general
  solution in the student's notation ((x(t), y(t)) or x(t), offsets, symbolic λ / ξ / η / α / β /
  Re ξ / Im ξ with "as above" when not rational); `eigenLetters(params)`: the matrix, identity,
  Jacobian and constants letters avoid the student's parameter names (rule 9; ξ, η are Greek and
  can never be one); `surface` "web" | "widget" | "text": notes about drawn lines and snapping only
  where there is a picture and a pointer, the formula-panel note only on the web; notes: exact center
  vs the list's "center or weak spiral", approximate, borderline (non-zero or exact-zero), rounded;
  the numerical version per equilibrium with the reason it is not linear; time-dependent, budget and
  no-equilibrium sentences), `snapHint` (canvas, a few words), `snapSentence` (under the picture; "="
  only before a value printed exactly, "≈" otherwise; Alt for a mouse, zoom in for a finger),
  `eigenText` (plain, the tools: surface "text"). All sentences are lib/labels' `eigen` section.
  `components/EigenPanel.tsx` draws the Derivation (web and widget, `compact`).
- `lib/labels-series.ts` (round 12) the derivations as steps of formulas, word for word the same in
  the panel and the tools: `seriesDerivation` (equation, ordinary point, ansatz, substitute and
  shift with k the index before the shift, collect, recurrence, coefficients, split, radius, the
  chosen initial values; singular: the point and the Frobenius step), `formulaDerivation`
  (equation, split, characteristic equation and discriminant, roots, homogeneous solution and its
  behavior, damping words, particular solution with the trial and resonance (several forcing terms:
  their own unknowns, x_p1, x_p2 and a superposition line), constants, solution in the anchored
  (t - t0) form, steady state only when u_h decays and every forcing exponent has real part 0, the
  check: u_p substituted EXACTLY, then the formula against the numerical solution near t0 naming the
  range actually compared, homogeneous variants that never name an x_p, the cancellation variant
  that claims no comparison), `derivationText` (plain text),
  `seriesLetters` (a, n, k, C, r,
  A, B skip the student's parameter names: a parameter a makes the coefficients c_n). All sentences
  are lib/labels' `series` section (both languages, placeholders take formulas).
- `lib/series-panel.ts` (round 12) the panel's state and ONE computation shared by the web shell and
  the MCP tools: `SeriesSettings` {kind series / formula / null, terms 1..30, center, initial},
  `computeSeriesPanel(L, input)` -> off / unavailable (an explanation, never an error) / ok
  {derivation, chart, check}; offered in modes first and second only (`seriesModeOf`); it parses
  ONCE under the caller's checkpoint (a parse failure is `parseMessage`, which the tools turn into
  isError); `SeriesTooExpensive` becomes the tooExpensive explanation; the formula path refuses near
  resonance (only when the near-resonant exponent itself looks like a rounded double, `looksRounded`:
  an unrelated pi elsewhere never refuses an exactly typed frequency), a u_p(t0) beyond floating point
  (`formulaOverflow` with the t0 advice only where moving t0 helps, else `formulaOverflowFixed`) and a
  formula past the digit cap (tooExpensiveFormula); the check window is |t - t0| <= min(1,
  `CHECK_GROWTH` 8 / max |Re r|), its reference's atol scaled to the solution (a solution of size
  1e-7 is checked to 1e-17), and no comparison is made when the terms exceed `CANCELLATION_LIMIT`
  1e9 times the solution's size taken from the reference; a cancelling formula's chart shows the
  numerical solution instead (chartCancellation); `chart: false` (the tools) skips the chart and its
  reference integration; the check's floating-point work and the chart run on `afterBudget`
  (checkpoint / quiet / spent: a budget spent there keeps the derivation, with the exact part of its
  check, and drops only what was cut); a series chart reaches 2.5 radii around t0 when the radius is
  finite and is left out below `MIN_CHART_ULPS` 1024 ulps of t0 or when nothing shows inside the
  value range, else the picture's t range; captions and legends name only what shows inside the
  chart. The panel's controls and results never use the symbol t₀ (the form has its own): "Expand
  about t =", "x(2) =", "Power series about t = 2", "from the expansion point".
  `components/SeriesPanel.tsx` (controls in the form column with sliders for t0, the highest power
  and the initial values; the result under the pictures), `components/SeriesChart.tsx`
  (drawTimeSeries with no kept curves and the new optional `extras` / `bands`, absent everywhere
  else so the widget is pixel-identical), `components/MathText.tsx` (formulas as HTML).
- `lib/ocean/` (round 14, rewritten in round 16, Ekman added in round 17, worlds and the fixed scale in
  round 18; pure like lib/core and in lib/architecture.test.ts's PURE_DIRS, OUTSIDE the frozen kernel;
  no Math.random, no clock) the /hurricane page's mathematics. Round 18, changed in round 19: `worlds` (`WORLDS`: the
  rotation as a multiple of the Earth's (`spin` 1 / 0.972 / 0.0365, from the sidereal days of NASA's fact
  sheets) and g of the Earth, Mars and the Moon; no air density any more: every world's wind pulls like the
  Earth's), `column` (the 3D body: `DISC_SPEED` 5 cm/s is the DARK DISC, `COLUMN_DEPTH` 200 m; round 19:
  `rimSpeed(strongest)` = what the sea's rim stands for, 5 cm/s or the fastest current of the settings,
  `speedRings(rim, radiusEm)` the numbered rings every 5 / 10 / 50 ... cm/s with their fading, sliding in
  continuously (a rim stepping through 5, 10, 20 drew a faster current SHORTER in 31% of the pairs of wind
  settings), `spiralArrows(d, bottom)` an arrow at every fifth of d; `columnFrame` fits the ball around the
  body, so every camera has the same scale;
  `orbitBy` / `zoomBy` / `wheelZoom` (a touchpad's pinch by s zooms by s), `handStep` (the pointers as a
  pure state machine: a mouse turns at once, a finger after 6 px, two fingers only zoom until all are
  up), `project`, `tipName` (an arrow's name goes round with it and stays inside the picture, without a
  jump; `sharedLine`: a current along the wind has its name beside its arrow), `depthStep`). Round 17: `ekman` (SI units, z up, 0 at the surface; the wind blows
  north: `windStress(tau)` = i tau; `coriolisSI` exactly 0 at the equator; Theorem 1 `spiralAt` = tau /
  (rho A m) e^{m z}, m = (1 + i sign f)/d, d = `ekmanDepth` sqrt(2A/|f|), `angleRightOfWind` unwrapped
  (45 deg + z/d rad, signed: negative = left in the south); Theorem 2 `transport` tau/(i rho f); the slides'
  three `PROFILES` A(z) by `solveProfile` (RK4 upward from the deep exact exponential, step 0.25 m to
  800 m, scaled so rho A W'(0) = tau, M by Simpson + the exact tail; `profileAt`); the wind-stop layer
  (`modeK` = A pi^2/(4H^2), `modeMu`, `modeEigen` -(2n+1)^2 k - i f, the initial state = the layer's
  steady current `layerSteadyAt` (it vanishes at -H) after an endless wind, or what a wind of T
  seconds made from rest (round 18: each mode times `windShare` 1 - e^{lambda_n T}; t < 0 is the wind at
  work), `modeCoefficient` -2 tau/(rho H lambda_n), `slopeCurrentAt` (round 18: the current a tilted sea
  keeps going, (g s/f)(1 - cosh mz / cosh mH), downhill on the equator),
  `layerSeries` / `seriesAt` (200 terms + the closed-form tail W_s minus the partial sum: exact at t = 0
  at every depth; later the tail, under 3.5% of the surface current, is damped like mode 200, which
  fades by e within 10.1 s for every slider setting, so it is an approximation only in the first
  seconds after the stop; the time factors e^{lambda_n t} are cached per series for the last t asked,
  once per frame, same values), `windStopAt`, round 19 `layerPeak(p, sec)` (the wind's fastest current on
  the wind-stop clock: the steady one after an endless wind, which the clock starts with, else the largest
  of the seconds the wind blows; always at the surface and within the first turn, see its comment) and
  `slopePeak` (a tilted sea's fastest, below the surface in a deep layer),
  `modeAmplitude`)), `ekman-lab` (views `VIEW_ORDER`
  spiral, stops, drag, latitude, hemisphere, explore; `labEntry` / `labQuery` (?view=, else
  oceanEntry: a bare link opens drag); `EkmanControls` lat / A / wind (m/s; `windStressFromSpeed` =
  1.2 * 0.0013 * U^2) / profile / probe / H / spin (round 19: the rotation, 0..2 times the Earth's, step
  0.01; `coriolisOf`) / world (the last PRESET: its own rotation lies between the slider's steps, `presetOf`
  says whether the slider still stands on it, and its gravity pulls on a tilted sea until the slider
  reaches or passes 1.00, which is the Earth again) / blow (hours, Infinity = until steady; the slider's
  last step, `blowToSlider` / `blowFromSlider`) / tilt (cm per 100 km) with `RANGES` and `snapControls`;
  `spiralModel` (null at the equator; rows 0, d, 2d, pi d or, for a profile, 0 / 40 / 80 / 160 m; the
  slides' case `REFERENCE` drawn dashed beside any other (`isReference`)),
  `stopsModel` (per hour on screen: kh, fh, period, three `modes` with lambda and e-folding time,
  `at(depth, hours)` (at 0 inside the layer the closed-form W_s, which the series equals), `amplitude`;
  H 20..200 m; round 19: `strongest` = no current on this clock is faster (`layerPeak` plus `slopePeak`):
  THE SCALE FOLLOWS THE SETTINGS, NEVER THE CLOCK; `stopsModel(c, g)` takes a gravity on its way),
  `modesFrame` (the eigenvalue picture's axes per hour: Im ±`modesImHalf(f)`, 0.7 up to the Earth's fastest
  f and wider beyond, Re to `modesReach` in 1-2-2.5-5 steps), `exploreFromStops` (k snapped,
  null beyond explore's 0.1 /h and unless the rotation is exactly the Earth's); round 19 `Gliding` /
  `glidingOf` / `glideStep` (a picture on its way to new settings: the rotation, the gravity and the wind
  move, never the scale, so every frame is the true picture of some settings; 0.9 s from the Earth to the
  Moon; latitude and friction follow the hand); `ekmanReducer` (one clock for stops from `clockStart`
  (-T, or 0 after an endless wind) to `STOPS_END` 48 h, rate, camera / orbit / zoom; a new duration
  stands at the stop, paused); `labKeyCommand` (wraps oceanKeyCommand: 1-4 / 9 7 6 open an experiment from
  any view, arrows step through the six views, Space / R / [ ] drive the stops clock, Q / Esc the
  spiral's answers)). Round 16, the one-layer simulator:
  the slab ocean AFTER the wind stops on an f-plane, u' = f v - k u, v' = -f u - k v, t in hours,
  u, v in m/s, f, k in 1/h, positions in km (3.6 km/h per m/s), w = u + i v, eigenvalues -k +- f i
  with eigenvectors (1, i) / (1, -i). Every current starts at (u, v) = (1, 0) at t = 0, so all of it is
  the closed form w = e^{-(k + i f) t} and its integral; nothing is integrated numerically. `physics`
  (OMEGA 0.262516 rad/h, `coriolis` exactly 0 at the equator, `classifyFlow` spiralSink /
  spiralSource / center / starSink / starSource / frozen with rotation, period, half-life; phi1 by a
  14-term series below |z| 0.1; `freeVelocity` / `freeDisplacement`, `inertialPeriod`, `eigenvalues`,
  `turnsAfter`), `experiments` (round 16: the deck's live experiment as pure state. `EXPERIMENTS`
  drag (k 0 vs 0.03 at 30N, mark 24 h, end 48), latitude (15 / 30 / 60N, k 0.01, mark 24, end 48),
  hemisphere (+-30, k 0.03, mark 6, end 24), explore (sliders k 0..0.1 step 0.001 and latitude
  -90..90, `snapK` / `snapLat`, no mark, end 72); `oceanEntry` (?view=, and the old
  ?mode=lecture&scene=9|7|6 links open drag / latitude / hemisphere; default drag), `oceanQuery`;
  `oceanReducer` (goto / next / back / restart / togglePlay / toggleAnswer / closeAnswer / tick / seek /
  rate / chart / controls; entering an experiment = t 0, paused, answer hidden; the explore sliders
  survive), `advanceClock` (a frame that reaches or steps over the mark stops EXACTLY on it; the end
  stops; Space at the end replays), `oceanKeyCommand` (1-4 and the slides' 9 / 7 / 6, arrows and
  PageUp / PageDown, Space, R, Q, Esc, F, E / T / P for the chart, [ ]; no modifiers, no repeats,
  nothing while typing, a slider keeps its arrows, Space / Enter left to a focused button);
  `currentFacts`, `currentAt`, `sampleTimes` (integer-indexed, ends exactly at t), the boxes
  `VELOCITY_BOX` +-1.2, `timeBox`, `complexBox`, `positionBox`; `experimentAnswer`), `format`
  (`fixed` with a true minus and no negative zero, `trimFixed`). Tests derive every expectation by hand
  (R(24) = e^-0.72 = 0.487, the periods 46.24 / 23.93 / 13.82 h, 0.787 at 24 h, the hour-6 table
  u -0.004, v -+0.835, 12.86 km east / 12.29 km south). `lib/labels-ocean.ts` (round 16) the words:
  experiment names / titles / subtitles, latitudes, lambda, one turn, the class line, the answers.
  `lib/labels-ekman.ts` (round 17) the Ekman views' words (`cmText` two significant digits and
  1.2 × 10⁻⁵ below 0.01 cm/s, right / left of the wind, the table rows, the cards, the answers with the
  root 1 + i / 1 − i, lambda per hour, the one-layer line with a signed f), every sentence in lib/labels'
  `ekman` section. Round 17 components: `EkmanSpiral.tsx`, `WindStops.tsx`, `draw3d.ts` (`drawColumn`:
  the water column, sea surface, depth axis, fading arrows, the spiral of their tips,
  probe ring, the surface arrow with its number; round 19: the dark 5 cm/s disc and the speed rings with
  their numbers, the wind's and the total flow's arrows of a fixed length with OPEN heads (a direction
  only: their units are not cm/s), the Ekman depth on the spiral view only (darker water down to d, a ring
  and a name at d, the arrow there with "37% remains"), names and marks that give way to each other
  (`taken` / `clear`, no words over words), dashed the slides' case or the current at the stop, dotted the tilted sea's current, below the
  layer still water or, under a tilted sea, the sea floor (gravity would push free water there too);
  `drawModes`: slide 11's eigenvalue picture
  in `modesFrame` with numbers per hour, the labels on the far side of the axis from the points).
  Layout of both Ekman views (round 18): `.oc-headstack` (title, questions or subtitle, the equation's
  row, the symbols: one block) over `.oc-main-3d`, three columns controls | column | numbers (one column
  at <= 860 px, the symbols then after the numbers). NO CONTROL MAY CHANGE THE CANVAS'S SIZE (the disc
  would grow or shrink with it): words above or under it that change with the variables stand in
  `ui.tsx`'s `Hold`, as tall as their tallest variant; `EkmanParts.tsx` the rotation slider with its
  three presets (`RotationControl`), `useGlide` (one rAF loop while the picture lags behind the controls;
  words and numbers beside the picture show the new settings at once), the button rows and
  the bar over the column (3D / from above, the zoom); one camera and one set of controls for both
  views. `ui.tsx` (PlotCanvas with an optional drag for the orbit and zoom by wheel, touchpad or two
  fingers, Slider with a note, focus helpers, the root font size), shared with OceanLab. Drag's currents are rust
  (k = 0, "orange" in the slides' notes) and the new tone blue (k = 0.03, triangle marker).
  `components/ocean/` (browser only, round 16): `OceanLab.tsx` (white, laid out like the course's
  slides: the question as the title, the model on the right, the velocity plane (u, v) left, a
  switch Eigenvalues / u over time / Position right with the table of the numbers at the current t
  and the answer; ONE rAF clock; the bottom bar: Play, t, the timeline with the mark, rate,
  Show the answer, Restart), `charts.ts` (canvas: frame with lib/render ticks, the slides' teal circle /
  rust diamond / navy square markers, coincident markers nested, start dot, hemisphere arrows),
  `styles.ts` (`OC_CSS`, oc- prefix, sizes in em of a root size from the window).
  `app/hurricane/page.tsx` a thin server page reading ?loc= and ?view= (`labEntry`). Every string
  is in lib/labels' `ocean` and `ekman` sections; not part of app/mcp or the widget. Since round 17
  OceanLab is the shell of all six views (navigation in two groups, one key handler, one rAF clock for
  the view on screen, the URL). The round 14-15 storm
  simulator (particles, cloud, globe, keys 1-9, lecture mode) was removed in round 16.
- `lib/render/` pure geometry: `viewport` (`fitViewport` equal-scale by default, `equalScale: false`
  returns the entered box unchanged so it fills the canvas; cursor-anchored `zoomAt`, `panBy`,
  `resetViewport`), `arrows`, `ticks` (round 12: `chooseTicks` counts with an integer index, at most
  1000 ticks and 100 decimals; a range a few ulps wide used to loop forever), `axis-names` (where
  the axis names go without covering the
  tick numbers), `color` (the magnitude ramp; round Z2.4 `CURVE_PALETTE` / `curveColor`: one color
  per kept curve of the WEB SHELL, the same in both pictures, no marker or overlay color, the first
  two the old forward / backward colors), `contours` (marching squares).
- `lib/scene.ts` the data contract: every visual tool returns a `Scene` as structuredContent (with
  `locale`, `system`, `firstOrder.spec` for analysis and `firstOrderSpec` for queries so clients can
  recompute without fabricating an analysis); the widget and the web shell only
  ever consume a Scene.
- `lib/labels.ts` ALL student/user-facing text as keyed tables `LABELS.zh` / `LABELS.en` with an
  identical key set (tested), `labels(locale)`, `fill()`, number formatting (the language never
  comes from the browser: the old `localeFromLanguageTag()` was deleted in round R). English is
  American spelling. The kernel returns keys; presentation looks them up.
  Placeholder convention `{hv}`: the range templates (`shownRange*`, `featuresBox` /
  `featuresBoxDetail`, `xRangeError`, `equalScaleDetail`) take `{hv}`, the student-facing name of the horizontal coordinate: "x" for a planar
  system, "t" for a first-order scene (`system.variables === "ty"`); both shells fill it via
  `horizontalName()`.
- `lib/labels-trajectory.ts` the mode-aware "last trajectory" text shared by both shells:
  planar = direction + tEnd; explicit first order = direction + the END POINT's t (tEnd is the
  parameter of the reduced system, not the t coordinate); differential form = the two sides by
  status only (no natural direction, no t number). Since round M the shells FOLD long caveats
  (`Folded` = short line + full detail behind an info toggle: `equilibriumDetail`,
  `constantSolutionFolded`, `timeDependentFolded`, `formFolded`, `formatEigenvalues` for the
  "±0.9682i" shorthand); folding is display only, the Scene and the tool summaries keep every word.
- `lib/labels-query.ts` the query wording shared by the tool summary and the widget
  (`queryTargetText` (kind y reads x' on a second-order scene), `queryLines` at 6 fixed digits
  (a first-order hit is a point (t, y) with no parameter uncertainty; an exact time gets no
  bracket), `queryNoteText` for the note keys, differential-form aware).
- `lib/coordinate-names.ts` (round P) the student-facing names of a picture's coordinates from a
  Scene or a mode: (t, y), (x, y) or (x, x'); the canvas axis names, the range templates' `{hv}` /
  `{vv}`, the PNG footer and both shells read them here. `Scene.axes` (filled by every tool and by
  the hook) tells a reader of structuredContent the same thing, plus whether the kernel's t /
  tEnd fields are the student's t or a differential form's own parameter.
- `lib/time-series.ts` (round Q; round Z2 renamed the picture "solution graph" for students) the
  solution graph's pure helpers: `ViewKind` phase / time / both (`VIEW_KINDS`, `showsPhase`,
  `showsTime`), `defaultView` (round Z2.1: a second-order equation opens on BOTH pictures, an
  autonomous planar system on the phase plane, a non-autonomous one on the solution graph, a
  first-order picture never offers the switch), `seriesOf` / `seriesName` (x(t), y(t); x(t) and
  x'(t) on request), `timeSeriesBox` (the chosen t range across, the union of the drawn
  components' entered ranges up, never equal-scale), `seriesCurves` (both legs of a kept curve
  against `TrajectoryView.times`, the backward leg reversed, the start once), `seriesHits`,
  `parseTimeRange`. `components/drawTimeSeries.ts` draws it (grid, legend by LINE STYLE, crimson
  diamond hits, dashed t₀ line; round Z2.4: kept curve i in `curveColor(i)`, x(t) solid and the
  second component dotted, the hovered curve emphasized, the phase plane's preview in the preview
  color), shared by `components/TimeSeriesCanvas.tsx` (its only interaction is reporting the curve
  under the pointer through lib/linked-views; a click does nothing and the cursor stays the
  arrow: a point (t, x) fixes no initial value) and `exportTimeSeriesPng`; the footer is
  `exportTimeSeriesFooterText` (`exportDualFooterText` for the "both" PNG). The curves are the SAME
  kept curves as the phase plane (one store, one Clear / Undo / link) computed by the same rule
  (t₀ ± CLICK_TSPAN, or the t range through `traceSpans`): a wider t range shows blank and a note
  says so. Round Z4: the widget has the solution graph too (trace_trajectory and query_solution
  legs carry `times`, thinned by the same index rule as `points`; `widgetTimeRange` = the extent
  of the tool's own curves' clock, else the default span from the snapshot time).
- `lib/linked-views.ts` (round Z2.4, pure) what links the two pictures: ONE hovered index (the
  kept curve under the pointer in either picture; pair i of the phase plane = entry i of the graph
  = `curveColor(i)`), `nearestSeriesCurve` (8 screen px, lib/trajectory-hit's threshold) and
  `reduceGraphPointer`, the solution graph's pointer machine whose only action is a hover (a click
  emits nothing; tested).
- `lib/params.ts` (rounds T, U) the pure state of the web shell's PARAMETER AREA. The kernel always
  took `params`; the web form could not define any. `discoverParams(mode, expressions)` = the free
  symbols of the mode's expressions (`freeSymbols` / `freeSymbolsSecondOrder`, static helpers in
  lib/core/parse and second-order: parsed, never evaluated; null = does not parse right now, so the
  rows stay while the student types) filtered by the compiler's own name rule
  (`parameterNameProblem`, exported from parse.ts; v / xd / xdd reserved in second-order mode). A
  multi-letter name made only of the mode's variable letters ("ty" in sin(ty)) is NOT a parameter
  (the kernel's "did you mean t*y" error stays); a two-letter name with a variable letter ("ky") is
  listed but its pending row says how it was read; round Y, the THIRD guardrail: a one-argument
  function glued to variable letters (siny, cost, sqrty, sinhx; the kernel's `gluedFunctionCall`,
  longest function name first, letters x / y / t plus v in second-order mode; min / max / pow /
  atan2 never match) is NOT a parameter ("siny" used to become siny = 1 and draw dy/dt = 1 without
  a word): the compiler's unknown-symbol error says Did you mean "sin(y)"?. The guardrails decide
  what is LISTED, never what a row may SERVE: `freeParamNames` (no guardrails) is what
  `resolveParams` and the removal rule use, so a parameter called "cost" added by hand, or given
  by a link's p, still reaches the compiler. `ParamState` rows: "auto" rows follow the
  equation (added pending at 1, removed when unused, their values and sliders REMEMBERED and
  restored), "manual" rows stay; a value is text with the last valid number in force;
  `removeParamRow` REFUSES while the equation uses the name (never a silent reset);
  `resolveParams` gives the compiler only used, valid rows (undefined when none, so a
  parameter-free page compiles exactly as before). ONE set for all four modes. Sliders (round U):
  `SliderState` per row, `defaultSliderRange` (0..2|v|, about 100 round steps), `snapToSlider`
  (step grid, no binary noise), `parseSliderRange` / `sliderRangeProblem` (at most 10000 steps),
  only SHOWN sliders travel. Text for every surface: `paramsInUse` / `sceneParams` (a second-order
  scene reads the names from the student's equation) and lib/labels `withParams` /
  `paramsSentence` / `withSceneParams`: every tool summary, result line, PNG footer and the
  widget's summary say "... with k = 0.8, L = 2", never an empty "with".
- `lib/feature-schedule.ts` (round U) WHEN the expensive results are recomputed during a slider
  drag: `featurePolicy(dragging, lastCostMs, measurements)` = recompute for every value while the
  last features computation cost at most 50 ms (25 until round Y; the classification line then follows the slider:
  spiral -> node at b = w is seen while dragging), else debounce by the shells' 250 ms with the last
  results kept and marked stale; a page's first 3 measurements are COLD and judged against 150 ms
  (found on the production build: a cold first measurement locked the whole first drag into the
  debounce). `Deferred` + `requestDeferred` / `flushDeferred` / `isStale`: the debounce as a state
  machine with an injected clock (the hook owns the timer). Outside a drag nothing is deferred.
- `lib/phase-aids.ts` (round V; round 13: `EigenLine`, `RotationAid`, `EIGEN_HALF_FRACTION` 0.11
  moved here from drawScene, and every `Separatrix` keeps its `start` and `times` so a point of it
  can be re-integrated) three optional overlays from EXISTING machinery, outside the
  kernel: `computeNullclines` (marching squares of lib/render/contours over the visible box; a sign
  change that is not a zero, the pole of 1/x or a jump, is dropped by a residual check against the
  cell's own corner values), `eigenDirections` (2x2 closed form on the kernel's Jacobian, decided
  by the kernel's OWN classification: two for saddle / node, ONE for a degenerate node, every
  direction for a star = none drawn, none for complex or non-hyperbolic), `separatrices` (four
  branches per saddle with integrateAdaptive, unstable forward / stable backward, offset RELATIVE
  to the box: 1e-3 of its diagonal). `Scene.aids` carries them (the hook fills it only while a
  switch is on; no tool does); drawScene draws them with a legend whose names are the student's
  (`nullclineNames`: x' = 0 / y' = 0; x' = 0 / x'' = 0; dy/dt = 0; N = 0 / M = 0); families and
  kinds differ by LINE STYLE, never hue alone. `eigenDirectionLines` (lib/labels) words them for
  an equilibrium's ⓘ.
- `lib/lecture.ts` (round W) LECTURE MODE as pure presentation: `equilibriumLine`,
  `constantSolutionLine`, `constantSolutionTag` (canvas), `lectureNotices`, `lectureQueryShort`
  decide what a line prints. Round Y rule: POSITIONS STAY, EVIDENCE IS HIDDEN. Lecture mode shows an
  equilibrium's coordinates and a constant solution's value to 3 significant digits (`lecturePoint`,
  `LECTURE_POSITION_DIGITS`; round W had hidden them) and hides the evidence (eigenvalues, tr/det,
  deviations, thresholds, resolutions, ranges, a query's numbers); it keeps conclusions and
  caveats in SHORT form (`caveatShort`, `uniquenessShort`, `warningShort`, `queryNoteShort` in
  lib/labels); every line keeps an ⓘ whose first entry is the whole normal line. RED LINE (tested):
  "center or weak spiral (linearization cannot tell)" is never shortened, a repeated-root caveat is
  never suppressed, the "!" of a uniqueness failure stays on the line and on the canvas tag in
  every mode. It never changes a Scene, is in no dependency list of anything computed (switching
  recomputes nothing) and is unknown to app/mcp, lib/scene.ts, the widget page and lib/core (a
  source check in lib/lecture.test.ts).
- `lib/interactive.ts` pure helpers for the interactive shells: `computeFeatures` for a box,
  `featuresBoxFor` (the features-box rule below), `tracePreview` (hover: fixed ON-SCREEN length,
  2 canvas diagonals, steps only a safety cap) and `traceFixed` (click: stops at 20x the original
  problem domain, never at the view edge).
- `lib/trajectory-store.ts` the kept trajectories as a pure store: the STARTS are the single source
  of truth, curves are derived by an injected trace; add / delete / clear with an undo history of
  `HISTORY_LIMIT` 20; at most `MAX_TRAJECTORIES` 20 curves (round R: `addTrajectory` refuses the
  21st, `atCapacity` says so, and lib/url-state's `MAX_TRAJECTORY_STARTS` is this same constant so
  a page and a link always hold each other); a system change or a new seed array resets to the
  seeds, a `retraceKey` change (the web shell passes the snapshot t AND the entered range, round R,
  because the far stop box is 20x that range) re-traces the CURRENT starts, so a cleared start never
  comes back (the N.1 bug).
- `lib/trajectory-hit.ts` point-to-polyline distance in SCREEN pixels (`HIT_THRESHOLD_PX` 8,
  zoom-independent), `nearestFixedTrajectory`, `clickAction` (a click within the threshold removes
  that pair, otherwise it adds; long press and mouse share this one rule).
- `lib/undo-key.ts` `isUndoKey` (Ctrl/Cmd+Z outside inputs, selects, textareas and contenteditable).
- `lib/initial-value.ts` `parseInitialValue` / `parseDecimal` for the initial-value inputs (finite
  decimals within `MAX_ABS_VALUE` from url-state so an added start always round-trips through
  `traj`).
- `lib/query-panel.ts` pure helpers of the web shell's query panel: `queryKindsFor` (t / y on a
  first-order picture, t / x / y on a planar one), `kernelQueryKind` (the student's t on a
  first-order picture is the coordinate kind "x", the time kind exists only on planar pictures),
  `parseQueryValue`, `errorDigits` / `roundToError` (2 significant digits of the error),
  `queryHitText`, `trajectoryOptionText`, `selectedTrajectoryIndex` (the newest addition is
  preselected; a click cannot both select and remove a curve).
- `components/VectorFieldCanvas.tsx` draws a Scene on a base + overlay canvas; data props only,
  never calls lib/core; draws the axis names (t or x from `scene.system.variables`, and y);
  reports pointer/wheel as world/screen coordinates (round 13: plus `event.altKey`, and a
  `snapMarker` ring on the overlay). Touch pointers go through `lib/gestures.ts`
  (pure state machine, every event carries its time: pinch = distance ratio -> `onWheelZoom` about
  the midpoint, one-finger pan, tap -> hover preview that stays, double tap (300 ms / 30 px) ->
  reset, long press (500 ms, < 8 px) -> keep); mouse and pen keep the original handlers.
  `components/drawScene.ts` is the base-layer drawing shared with `components/exportScenePng.ts`
  (2x PNG, white footer strip with the one-line text of `lib/export-footer.ts`: equation, displayed
  range at 3 significant digits, `t = t0` when time-dependent, origin; canvas drawing is browser
  only and not unit-tested, the footer text and file name are; the footer prints "entered ... ·
  shown ..." when the two ranges differ; query hits are drawn as a filled diamond with a white halo
  and a coordinate label). `components/Info.tsx` the one disclosure control of both shells: `Info`
  (a real "ⓘ" button with aria-expanded / aria-controls, Escape closes, 44 px hit area by negative
  margins, panel is a block span so it is valid inside <p> / <li>) and `FoldedLine`; display only,
  whatever it hides is still in the Scene and the tool summary word for word.
  `components/useInteractiveScene.ts` the interaction state shared by both shells (home box,
  viewport with `equalScale` (default true; false fills the canvas with the entered box and the
  web shell shows a persistent not-to-scale warning), resampled field, debounced features, rAF
  hover preview, click-to-keep / click-to-remove through `lib/trajectory-store` and
  `lib/trajectory-hit`; round 13: input `linear` (lib/eigen numericLinear or null) and, with the
  eigen switch, the aids `eigenLines` / `rotations`, the separatrices traced for snapping at a
  nonlinear saddle even when not drawn (not during a slider drag), output `snap` and `snapByTouch`
  (the snap is recomputed where the pointer rests whenever the targets change or Alt is pressed or
  released, and cleared by a view reset), handlers `onHoverWorld(…, noSnap)` /
  `onClickWorld(p, noSnap)` (Alt), removal of a kept curve before snapping, a snapped start added as
  `{x, y, precise: true}`; inputs `retraceKey`, `query` + `queryStart` (the query is kept on the scene
  only while a kept trajectory still starts there), `secondOrder` pass-through; outputs `highlight`,
  `cursor`, `addTrajectory`, `deleteTrajectory`, `clearTrajectories`, `clearOwnTrajectories` (round R: the
  widget's Clear, keeps a tool's own curves), `ownCount`, `atCapacity` (the hover hint then says the
  cap instead of previewing), `undo`, `canUndo`; rounds U / V: inputs `dragging`, `traceSpans`
  (lib/time-series `traceSpans`: a kept curve of a planar picture follows the time-series view's t
  range, capped at `MAX_TRACE_TSPAN` 500, never less than CLICK_TSPAN) and `aids`, output
  `featuresPending`). A parameter VALUE is part of `retraceKey`, never of `systemKey`: the kept
  curves stay and are re-traced. Features-box rule: at the home view (not zoomed or panned) the
  features are computed for the ENTERED range in both equal-scale modes, so the toggle or a canvas
  of another aspect ratio never changes what is listed (the equal-scale margin only carries
  arrows); after a zoom or pan they are computed for the visible box. `Scene.featuresBox` says which.
- `base-url.ts` public origin: explicit `BASE_URL` beats every Vercel variable (tested); Vercel
  production without it warns at startup (custom domains need it or the widget is blank).
- `app/mcp/route.ts` the /mcp endpoint (do not touch casually); `app/mcp/server.ts` widget
  resource + ping + `WIDGET_VERSION` (z-1 since round Z4: the solution graph, the view switch and the per-curve colors in the widget; y-1 in round Y: the English domain-edge canvas tags; t-1 in round T: the summary names the parameter values); `app/mcp/tools.ts` the six analysis tools
  (`locale` is optional and defaults to en since round M; analyze_first_order's t range is
  tMin/tMax since round P2 (xMin/xMax still read as the same), and its expressions use t and y
  only; analyze_second_order's x' range is xpMin/xpMax; `query_solution`
  since round N: mode first / diff / system / second, t0 for first-order pictures; for planar ones x0,
  y0 and t0 = the START TIME (default 0, no alias since round P); for second x0 = x(t0), xp0 = x'(t0),
  xpMin/xpMax for the x' range, `target { kind: "t" | "x" | "y", value }` (kind y is the velocity x' in
  mode second), tSpan default 20 max 1000,
  stop box 20x the view like the shells, Scene kind "query_solution" + `Scene.query`; its description
  says value-at-time / time-of-value questions must call it, never a closed form); `app/mcp/budget.ts` (2 s wall-clock budget per call via kernel checkpoints) and
  `app/mcp/rate-limit.ts` (per-process sliding window, best effort only on serverless).
- `app/widget/page.tsx` MCP Apps widget (round 13, z-2: on analyze_system scenes the switch
  "Eigenvalues & eigen-directions", reset from `Scene.showEigen` on every tool result, the exact
  reading from scene.system or scene.secondOrder.equation, snapping, the snap sentence and a compact
  EigenPanel; compiles the Scene's equation locally, falls back to the
  static picture if compiling is blocked; round Z4: on a planar or second-order scene the same
  three-way view switch as the web shell, the solution graph STACKED under the phase plane (the
  widget is narrow), one color per kept curve in both pictures (the tool's own curve is group 0),
  the linked hover / preview / query hits; its "no click" and "no curve yet" sentences are the
  widget variants, since it has no Initial value inputs); `app/page.tsx` home.
- `lib/url-state.ts` the web shell's URL state (pure): `AppState` (mode first / diff / system /
  second, g f M N eq, the ENTERED box, `locale | null` = no loc in the link (English), equalScale, density,
  arrowMode, snapshotT, trajectoryStarts, and since round Q `view` (phase / time / null = the
  default rule) and `timeRange` of the time-series view; since rounds T-W `params`
  (`p=k:0.8,L:2`, read BEFORE the expressions, which are validated with them; a free name without a
  value is not an error, the page lists it as pending), `sliders` (`sl=b:0:2:0.01`), `aids`
  (`aids=n,e,s`; e and s are unused on a first-order picture) and `lecture` (`lecture=1`); a bad
  p / sl entry is dropped as a WHOLE and reported as `p:name` / `sl:name`) with `DEFAULT_STATE`; `encodeState` (short names,
  defaults omitted, readable parentheses; tmin/tmax for first-order pictures, xmin/xmax for planar
  ones, where tmin/tmax and `view` are the time-series view's and are reported as unused on a
  first-order link); `decodeState(query, fallback)` never throws: 4096-char query cap, 200-char expressions
  validated through the SAME parser whitelist as the page (compileScalar "ty" / "xy",
  reduceSecondOrder), finite bounded numbers, per-field fallback with reason keys rendered by the
  shell; `buildShareUrl`, `queryFromSearchParams`. Round 13: a start marked `precise` (snapped)
  is written with all its digits (String(n)) and a decoded start with more than 6 significant digits
  is marked again (`isPreciseStart`); ordinary starts keep 6 digits. A link is a public attack surface: no relaxation,
  with ONE exception (round 12): an eq that reduceSecondOrder refuses only for a
  `NUMERICAL_REDUCTION_CODES` reason passes when lib/series' `readableAsLinearSecondOrder` accepts
  it (static checks only, NEVER the exact reading: decoding runs on the server for every request and
  exact arithmetic on a hostile 40-character link took minutes; a Frobenius equation travels in a
  link; the page shows the picture's message and the series panel). Round 12
  also added `ser` (ps / sol), `sn`, `sc`, `si` (modes first and second only, else unusedInMode).
- `components/VectorFieldApp.tsx` the shared application body of `app/vector-field/page.tsx` and
  `app/embed/page.tsx` (both thin async server components that decode `searchParams`, so the
  first render shows the linked state). Props `{ initial, embed?, controls?, urlProblems? }`.
  Keeps the address bar in sync (history.replaceState, 500 ms debounce, only when the state
  compiles, never on hover, entered range not the zoomed view; not in embed mode), "Copy link"
  with a selected read-only fallback, the ignored-parameters notice, a `<select>` of presets with
  one `<optgroup>` per chapter, fixed trajectory starts passed to the hook as
  `initialTrajectoryStarts` (the hook exposes `trajectoryStarts`), a vf- prefixed `<style>` layout
  (two columns, one column below 800 px) and, round Z2, a picture column with up to TWO picture
  slots (`.vf-pictures` / `.vf-picture`: side by side when two of 340 px fit, stacked otherwise and
  below 800 px), each slot measured by its own callback-ref ResizeObserver (measured at once on
  mount) and sizing its canvas from it (width clamped 300..900, height = round(width * 0.72));
  the three-way view switch (Phase plane / Solution graph / Both, `data-view-switch`) sits right
  above the pictures in every mode and on /embed, a caption above each picture names its
  coordinates in the student's notation (`pictureCaptions`, kept in lecture mode), the phase
  plane gets `trajectoryColors` / `starts` / `highlightColor`, the graph gets `highlightIndex` /
  `preview` and reports its hover through the hook's `hoverTrajectory`; "Download PNG" exports the
  phase plane, the graph or both (`exportDualPng`). Round R: the picture follows the form through
  `useDeferredValue` (`shown`): the inputs read `form`, everything computed reads `shown`, and a
  "Computing…" note floats over the picture while they differ (a slow equilibria search no longer
  hides the typed text; the kernel is not faster). The cap notice and the disabled Add button at
  `MAX_TRAJECTORIES`; the "Report a problem" link at the bottom (`lib/report-issue.ts`: a GitHub
  new-issue URL with title + body only, the body = page link, browser name, three prompt lines in
  the student's language, computed at click time; nothing is tracked).
- `app/embed/` the embeddable route for the course site (Google Sites iframes): same parameters,
  compact top bar (language + Help in a new tab + "Open full page"), `controls=0` hides the form, robots noindex.
- `.github/workflows/ci.yml` (round R) runs the three gates (typecheck, test, build) on Node 24 for
  every push to main and every pull request; no deploy step (Vercel builds main itself). The README
  badge points at it.
  HEADERS RULE: `next.config.ts` sends `Content-Security-Policy: frame-ancestors *` for source
  `/embed` ONLY. Never add X-Frame-Options or frame-ancestors to any other route: `/widget` is
  rendered inside the MCP host sandbox and any such header blanks it.
- Site pages: `app/page.tsx` (home) and `app/help/page.tsx` are thin server components reading
  `?loc=` (`app/site-locale.ts`) and rendering `components/HomeContent.tsx` /
  `components/HelpContent.tsx` inside `components/SitePage.tsx` (language toggle in component
  state only, footer, copy button with a read-only fallback). ALL their copy lives in
  `lib/site-text.ts` (zh / en, identical key structure, tested), never in the components; the
  help page's function list is `ALLOWED_FUNCTIONS` from the parser, never retyped. The home
  page's "What's new" (round S) renders `lib/changelog.ts`: a typed array of entries (ISO date,
  bilingual title and points, optional bilingual `action` = what the reader must do, drawn in the
  amber `.site-action` box), newest `HOME_NEWS_COUNT` (3) first. MAINTENANCE: every round APPENDS
  one entry at the end of `CHANGELOG` and touches no rendering code; a widget version bump gets an
  `action` telling MCP users to remove and re-add the connector. The same reconnect notice
  (`home.mcpReconnect` = `help.claude.reconnect`, one constant per language) stands at the head of
  the home page's Claude paragraph and of the help page's Claude section. Metadata:
  `app/layout.tsx` (metadataBase from `base-url.ts`, title template, OG / twitter defaults),
  per-page `metadata` exports (`/embed` is noindex with no OG card), `app/opengraph-image.tsx`
  (next/og, drawn at build time), `app/icon.svg`, `app/robots.ts` (disallow /embed, /mcp),
  `app/sitemap.ts`.
- `app/vector-field/presets.ts` the preset library: `PRESET_GROUPS` (chapters) and `PRESETS` of
  `{ id, group, mode: AppMode, name, note, expressions, box, starts?, params?, sliders?, timeRange? }`
  (round T: logistic, newton, damped2, beats and lotka are written with parameters; round U:
  damped2 opens with a slider on b, beats with one on g and t in [0, 70]; round Z1: the four planar
  presets whose x' is exactly y (harmonic, damped, vdp, resonance) carry the original second-order
  equation and "y = x'" in their NAME, open their note with the reduction, and point at their
  second-order twin through `twin` (rendered as a link-like button under the note; the label says
  "the same equation" only where the kernel systems agree, "related" for resonance <-> beats);
  round Z2: `view` (those four open with both pictures)) with hand-derived honest notes;
  `presetState`, `presetUrl` (a shareable link per preset), `presetsByGroup`. Tests check
  compilation per mode, both languages, unique ids, link round trips, derived key features and
  the Z1.1 rule for every system preset whose f is "y".
- `scripts/smoke.mjs` HTTP smoke test against a running server (`npm run smoke`; 28 checks, 9
  tools, the widget URI version; round 13: the exact eigen block and `showEigen`). The mock host
  has the scenarios `linear_eigen` and `second_eigen`. `scripts/mock-host/` (`serve.mjs`, `host.html`, `sandbox.html`)
  the two-origin mock MCP Apps host (`npm run mock-host -- --mcp <url>`): the sandbox page is served
  by URL on its own origin with the CSP built from `_meta.ui.csp`, no eval; scenarios for ping and
  the visual tools (analyze_first_order, analyze_system, analyze_second_order, trace_trajectory,
  query_solution); diagnostic hooks (`mock.readText()`, `?inspect=1`) exist only
  here. Build with `BASE_URL=http://localhost:<port>` first so the absolute-asset check is real.

## Architecture rules (long-lived, do not change)

1. `lib/core/` and `lib/render/` are pure: no React, Next.js or MCP imports, no `Math.random`, and
   no clock (budgets are injected as a `checkpoint` callback). Enforced by `lib/architecture.test.ts`.
2. Rendering components only receive data props and do not know who is calling them.
3. The web shell and the MCP shell share the same core, the same components and the same hook.
   Never write a second copy.
4. Stateless: no database, no accounts, no login, no secrets. One McpServer per request.
5. Honesty over confidence: purely imaginary pairs are `center_or_weak_spiral` with a caveat, never
   a center; det ~ 0 is `non_hyperbolic` with a caveat; a repeated root decided inside the tolerance
   band carries `repeatedRoot`; detected equation forms are "numerically behaves like", never "is",
   always with the measured deviation and a caveat, and borderline cases are said to be borderline;
   a failed self-check (path independence of the potential) is reported, never hidden. Caveats are
   full sentences in both languages, read to students verbatim.
6. Mathematical fidelity first: no conclusion may depend on the view, on a parameter, or on the
   luck of sampling. Speed is not evidence of blow-up; a preview's length is measured on screen;
   a trajectory extends by the solution's rule, not the view's; verdicts carry deviations, not
   just yes/no; exact rationals are reported when they fit; failures are stated.
7. Test expectations come from derivation, never from running the code. A failing test is never
   fixed by loosening a tolerance; record it in open-questions and mark it instead.
8. Every user-visible string lives in `lib/labels.ts` (or `detect-form.ts` / `NO_FORM_NOTE` for the
   form evidence) in BOTH languages. No hard-coded Chinese or English in tools, pages or components.
9. **The student's vocabulary only (round P, the professor's rule).** Every symbol, coordinate,
   number and term a student sees must exist in the problem the student wrote down. The reduction
   of every mode to the kernel's planar system x' = f(x, y), y' = g(x, y) is an implementation
   detail, not a vocabulary: on a first-order picture the horizontal coordinate is t (never x) and
   the kernel's integration parameter is never printed as t (on a differential form it is not t at
   all: report end points, not "reached t = …"); on a second-order picture the second coordinate
   is x' (never y), the reduction is shown as "let v = x'", and an equilibrium (c, 0) is the
   constant solution x ≡ c; a first-order picture shows "solution curves" and a phase plane
   "trajectories"; "equilibrium point" / "constant solution" / "singular point of the direction
   field" are three different things; no kernel option, threshold, enum key or mechanism name
   (rtol, tSpan, step budget, cell cap, xd, s, …) reaches a student, and advice for the model
   (tool parameters, relay instructions) lives in the tool descriptions or tool-only sentences,
   never in a shared label. The names of the kernel's fields in structuredContent are declared in
   `Scene.axes`; the descriptions tell the model to relay the text summary only. Mode-dependent
   words go through `lib/coordinate-names.ts`, `pictureModeOf` / `curveWords` /
   `equalScaleTexts` / `featuresBoxDetail` in `lib/labels.ts` and `statusPictureOf` /
   `statusSentence` in `lib/labels-trajectory.ts`; a new surface must use them, and
   `lib/labels.test.ts` keeps a no-lone-y test over every second-order key.
   **Symbols the tool writes itself, the tool explains itself (round Z, Z1.1; the professor's "it is
   unclear what is y here").** Whatever the tool fills into the equation box BY ITSELF (a preset, an
   example, an autocompletion) must say what every symbol it introduced stands for. When a student
   writes x' = y, the y is the student's choice; when a preset writes x' = y, the y is ours and is
   defined on the spot: a preset that is a second-order equation written as a system carries the
   original equation and "y = x'" in its NAME and opens its note with the reduction (let y = x', the
   velocity); such a preset and its second-order twin point at each other (`twin`). Planar presets
   whose x and y really are two unknown functions (Lotka-Volterra, saddle, star node) say nothing.
   `app/vector-field/presets.test.ts` enforces it for every system preset whose x' is exactly y.

## Kernel freeze (decided 2026-09-09, round M)

Round T (2026-09-18) added three STATIC helpers to the kernel and nothing numerical:
`parameterNameProblem` (the name rule `validateParams` already applied, now exported and used by
it), `freeSymbols` (parse.ts) and `freeSymbolsSecondOrder` (second-order.ts): the text is parsed,
never evaluated, no threshold exists in them. Rounds U-W did not touch lib/core: sliders reuse the
integrator and the classifier, the overlays live in lib/phase-aids.ts, lecture mode in lib/lecture.ts.
Round Y (2026-09-18) made two more static kernel changes, explicitly authorized: the whitelist alias
`ln` = the one-argument `log` (the natural logarithm; its rounding bound is log's), and
`gluedFunctionCall` with the Did you mean "sin(y)"? hint in the two unknown-symbol messages. No
numerical mechanism and no threshold changed.

2026-09-10 narrow exception explicitly authorized by the user: fix the non-autonomous zero-speed
stop using the existing static `mentionsTime` rule, with derived integration and query regressions.
No numerical threshold is changed; the freeze continues for unrelated numerical mechanisms.

2026-12-16 narrow exception explicitly authorized by the user ([core-fix]): two old errors of
`querySolution`. A target exactly at the end of the span was "not reached" (the stored t had stopped at
19.999999999999996 for 20), and one on the border of the stop box was answered with the chord's cut point
(y(60) = 20.214 for e^3 = 20.086). No threshold is changed and no numerical mechanism added: the end counts
within the crossing search's own time resolution, the exit is solved by that same search, and
`integrate.ts` only reports the accepted state outside the box. Away from those two places (and the exit
point a direction out of the box reports) every answer is bit-identical; the freeze continues.

The same day, a second narrow exception explicitly authorized by the user ([core-fix]): four more old
errors of `querySolution`. (A) Two crossings inside one step were missed: a ball thrown up at 10 m/s "never
reached" 4 or 5 m. (B) A limit was said to be reached, several times, from rounding: y = 20 for dy/dt =
-2(y - 20). (C) The ± was a whole step wide: 77.311 ± 12.7. (D) A re-integration over part of a step
stopped for "equilibrium": zeros of x'' + 0.3x' + x = 0 off by up to 0.7. New: lib/core/turning-points.ts
and the five constants of `query.ts` below. No existing threshold is changed, no other kernel function is
touched, and where a direction ends is bit-identical. What (B) gives up, in equations that mention t only:
crossings of a value within about 1e-8 of the solution's limit are not reported (the integrator's noise is
as large). The freeze continues.

`lib/core` gets NO new numerical machinery and NO threshold changes. The constants below were chosen
by agents during the J rounds (equilibria / uniqueness / non-autonomous / second-order and the three
review-and-fix rounds); they are unverified heuristics that may only change when a real classroom
failure drives it, with a derived test for that failure. The extreme-box open questions
(`docs/round-05-open-questions.md`: sin(1/y), the 637 roots of sin(100y), K >= 1e9 systems, half-widths
>= 1.5e5) stay as they are.

- `uniqueness.ts`: `LIPSCHITZ_MAX_LEVELS` 60 most offset levels per side; `LIPSCHITZ_FIRST_FRACTION`
  1e-2 first offset as a fraction of the scale; `LIPSCHITZ_SHRINK` 4 offset divisor per level;
  `UNBOUNDED_EXPONENT` 0.25 quotient-growth exponent alpha at or above which the side is unbounded;
  `BORDERLINE_EXPONENT` 0.1 alpha at or above which it is at least borderline; `LEVEL_OFF_EXPONENT`
  0.05 change per level below which the descent stops as bounded; `TAIL_LEVELS` 4 levels the exponent
  is fitted over; `MIN_LEVELS` 3 usable levels for any verdict but untestable; `ROUNDING_GUARD` 0.1
  rounding-floor fraction of the quotient that ends the descent; `FLOOR_WINDOW` 4 levels the rounding
  floor is estimated over; `POSITION_GUARD` 1e6 eps of |center| below which offsets are not
  representable; `RESOLUTION_FACTOR` 10 multiple of a point's resolution at which a probe starts.
- `slope-field.ts` (vanishing ladder of a constant solution): `VANISH_MAX_LEVELS` 60, `VANISH_SHRINK`
  4, `VANISH_EXPONENT_MIN` 0.05 (M vanishes when |M| falls like delta^beta with beta at least this),
  `VANISH_TAIL` 6 levels fitted, `VANISH_MIN_LEVELS` 3, `UNDERFLOW_MIN_LEVELS` 2 usable levels before
  an underflow counts as measured, `VANISH_POSITION_GUARD` 1e3 eps of |c|, `UNDERFLOW_REACH` 1e60
  factor of the smallest normal within which an exact 0 is an underflow and not a coincidence,
  `PRECISION_REACH` 1e6 factor of the rounding bound within which a value is the rounding floor,
  `RESIDUAL_SAFETY` 10 allowed excess of |M(t, c)| over the vanishing law's prediction, `N_FLOOR`
  1e3 eps of |N| below which N counts as zero on the line, `LOCATE_ITERATIONS` 200,
  `MIN_USABLE_PROBES` 2 / `PROBES_NOTED` 3 probes a constant solution needs / below which the shells
  say how many, `CANDIDATE_CAP_PER_SAMPLE` 4, `PROBE_FRACTIONS` / `DEFAULT_PROBES` the
  irrational-looking t probes.
- `equilibria.ts`: `COLLINEAR_RATIO` 1e-6, `CURVE_LOCAL_RATIO` 0.02, `CURVE_FRACTION` 0.8,
  `CURVE_MIN_POINTS` 6 continuum shape thresholds (H2.7); `CONNECTED_FRACTION` 0.8 (deprecated) and
  `COMPONENT_NEIGHBOURS` 4 connectedness; `SEED_GRID_MIN` 12 / `SEED_GRID_MAX` 32 Newton seed grid;
  `SCAN_GRID_DEFAULT` 64 and `SCAN_SEED_CAP` 400 the |F| scan; `EDGE_CELL_CAP` 256 edge cells
  bisected; `REFINE_MAX_DEPTH` 12, `REFINE_CELL_CAP` 1024, `REFINE_VISIT_CAP` 8192,
  `REFINE_ROOT_CAP` 128 the sign-change quadtree; `NEWTON_STEP_TOL` 1e-13 of the box stops Newton;
  `SINGULAR_SCALED_DET` 1e-8 scaled determinant below which the pseudo-inverse step is used;
  `SINGULAR_DET_NOISE_FACTOR` 2 and `SINGULAR_DET_FLOOR` 16 eps the noise-based determinant tolerance;
  `ABORT_RADIUS` 1e-6 of the box abandons a run heading into a found root; `LOCATION_RELATIVE_TOL`
  1e-9 merges two converged points; `VANISHING_MIN_EXPONENT` 0.1 beta below which the field is
  discontinuous at the point (singular, not an equilibrium); `VANISHING_DELTA_FACTOR` 1e3 first
  offset as a multiple of stepTol; `VANISHING_RESOLUTION_FACTOR` (= 10) smallest offset relative to
  the point's resolution; `ROUNDING_FLOOR_FACTOR` 4 residual within this factor of the rounding bound
  is at the floor; `EXTENDED_ITERATIONS` 10 x maxIterations for a run still closing in;
  `POOR_DECREASE` 0.9 full step compared with the half step; `JACOBIAN_NOISE_FRACTION` 0.5 no step
  verdict above this noise; `JACOBIAN_WIDEN_FRACTION` 0.1 FD step widened until row noise is below
  it; `FD_QUANTIZATION_FRACTION` 1e-4 FD step never below eps |p| / this; `POLISH_ITERATIONS` 20;
  `REGION_ZERO_FRACTION` 0.25 of the scan exactly 0 means region_of_equilibria; `CORNER_NUDGE` 2^-20
  inward sign witness at a non-finite corner.
- `jacobian.ts`: `JACOBIAN_TRUNCATION_TARGET` 1e-7 truncation fraction the step is shrunk to;
  `JACOBIAN_STEP_HALVINGS` 20 most quarterings; `ROUNDING_SAFETY` 4 factor on the rounding bound;
  `EDGE_HALVINGS` 1000 deepest step halving for a column at a domain edge at coordinate 0.
- `query.ts` (2026-12-16): `REFINEMENT` 100 how many times smaller the tolerances of the run are that
  measures the error at a turning point; `WELL_KNOWN` 1e-3 of the coordinate's size the two runs must
  agree to for a touch; `TURN_STEPS` 4 stored points within the tolerance of the value beyond which the
  solution rests there and does not turn; `STANDSTILL` 1e-10 relative noise of a difference; `APPROACH`
  1000 times as far a solution must have been from a value it rests on.
- `classify.ts`: no numerical constants of its own (`zeroFloor` is the Jacobian's per-entry error).
- `detect-form.ts`: `TOL_ALGEBRAIC` 1e-8 identities evaluated directly; `TOL_DERIVATIVE` 1e-6
  identities with estimated derivatives; `MIN_SAMPLES` 5 usable samples for a verdict.
- `time-dependence.ts`: `PROBE_TIMES` 0, 0.7183, 1.4142, 3.1416, -2.7183 and the `FX` / `FY`
  irrational-looking box fractions.
- `second-order.ts`: `AFFINITY_REL_TOL` 1e-9 affinity of E in x''; `XDD_PROBES` the eight x''
  values; `CONSTANT_REL_TOL` 1e-12 "same constant at every sample"; `CROSS_CHECK_REL_TOL` 1e-12
  F == -E0/a; `DISPLAY_DIGITS` 12; `MIN_FINITE_POINTS` 3; `SAMPLE_POINTS` the nine generic points.
- `lib/phase-aids.ts` (OUTSIDE lib/core, frozen all the same since round Y): `NULLCLINE_RESIDUAL_FRACTION`
  0.25, the fraction of a cell's largest |corner value| that |f| at a contour segment's midpoint
  may reach for the segment to count as a zero (what keeps the pole of 1/x and a jump from being
  drawn as nullclines); an unverified heuristic like the J-round ones, to change only when a real
  classroom failure drives it, with a derived test. Its siblings are display choices, not
  thresholds: `NULLCLINE_GRID` 80, `SEPARATRIX_OFFSET_FRACTION` 1e-3 of the box diagonal,
  `SEPARATRIX_TSPAN` 100.
- `lib/eigen/` (round 13, OUTSIDE lib/core; no kernel decision changed): display and interaction
  choices only. `SQUARE_FREE_LIMIT` 10000 (how far a radicand is simplified; exact either way),
  `NEAR_ZERO_FRACTION` 1e-12 (when an APPROXIMATE system's tr / det / disc is flagged borderline;
  the conclusion is not changed), `SNAP_THRESHOLD_PX` 12, `ARC_OPEN_ANGLE` 3π/2, `ARC_MAX_GROWTH`
  4, `ARC_SAMPLES` 96, `HUGE_VECTOR_DIGITS` 9 (lib/labels-eigen: when an exact vector prints in
  decimals), the web shell's and widget's `EIGEN_BUDGET_MS` 500 (components/eigen-read), and the
  `branchExtent` rule (a new heuristic: a separatrix branch snaps only up to its first strict local
  speed minimum after the speed rose that is at most `BRANCH_SLOW_FRACTION` 0.1 of the fastest
  speed before it; it decides no mathematics, only how far the pointer may snap). lib/series'
  `qpMul` / `qpMulPoly` take the reader's checkpoint (round 13, the second review): same results,
  only a budget can now stop one large product.
- `lib/series/` (round 12, OUTSIDE lib/core; the exact module adds no threshold to any kernel
  decision): caps and display choices only. `MAX_SHOWN_TERMS` 30, `COMPUTED_TERMS` 60 coefficients
  (a polynomial of degree up to ~55 can be proven), `MAX_DEGREE` 40 / `MAX_EXPONENTS` 24 /
  `MAX_INTEGER_POWER` 40 / `MAX_RATIONAL_HEX_DIGITS` 1000 (the linear-form reader refuses bigger
  input as tooComplex), `TERMINATION_MARGIN` 20 coefficients past the shown ones (the proof window),
  `MAX_COEFFICIENT_HEX_DIGITS` 1000 (the expansion stops there, exact, and says so),
  `FROBENIUS_GAP_CAP` 200, `MAX_EXACT_DIGITS` 16 / `ROUNDED_DIGITS` 6 / `EXACT_DECIMAL_DIGITS` 12
  (display), `CHART_SAMPLES` 400, `OFF_CHART_HEIGHTS` 20, `SERIES_CHART_RADII` 2.5, `MIN_CHART_ULPS`
  1024, `CHECK_HALF_WIDTH` 1 and `CHECK_GROWTH` 8 (the formula check's window around t0),
  `CANCELLATION_LIMIT` 1e9 (no comparison claimed beyond it; measured: 1e9 still compares to a tenth
  of the tolerance), `CERTIFIED_FRACTION` 1e-9 (how a proven
  radius is worded), `GCD_TEST_PRIMES` (a proof, not a tolerance); the only tolerances are those of
  the formula CHECK against the numerical
  solution (`REFERENCE_RTOL` 1e-10, `REFERENCE_ATOL` 1e-12, `CHECK_RELATIVE_TOL` 1e-6 of the
  solution's own size), which decide no mathematics: a failed check is reported in the derivation,
  and `NEAR_RESONANCE_FRACTION` 1e-12, which only decides whether an APPROXIMATE equation's formula
  is withheld with an explanation (an exact equation is never refused by it).

## Stack decisions

- No mcp-handler. `@modelcontextprotocol/sdk` 1.x + `WebStandardStreamableHTTPServerTransport`
  directly, because `@modelcontextprotocol/ext-apps` only supports sdk 1.x (ext-apps#702 open).
- `/mcp` accepts POST only; GET and DELETE return 405. Unknown `mcp-protocol-version` headers
  (Claude sends 2026-07-28) are downgraded, not rejected. One log line per request.
- Public endpoint cost control = hard caps per request, not a distributed limiter: parameter bounds
  (density <= 60, tSpan <= 1000, box <= 1e6, expressions <= 200 chars for f/g/expr/M/N), a 2 s
  budget per call, and an in-process 240/min speed bump.
- Widget: Next page self-fetched at resource-read time with `<base href>` injected (allowed via
  `csp.baseUriDomains`). Public origin from `base-url.ts` feeds `assetPrefix`. NEVER rewrite asset
  URLs at request time: the Turbopack runtime matches chunks by stripping its build-time base path
  from script URLs. On Vercel with a custom domain, BASE_URL MUST be set and the project redeployed.
- `app/layout.tsx` patches `history.pushState/replaceState` inside iframes (Next's post-hydration
  replaceState throws SecurityError cross-origin; React 19 would unmount everything). Do not remove.
- Changing the widget means bumping `WIDGET_VERSION` in `app/mcp/server.ts`, and the user must
  remove and re-add the connector in Claude (it keeps the widget resource address from when the connector was added: disconnecting and reconnecting is NOT enough), and append a lib/changelog.ts entry whose `action` says so.
- Local compute in the sandbox works WITHOUT `unsafe-eval`: mathjs `compile()` builds closures, no
  code strings (S spike, `docs/round-03-decisions.md`). `new Function` is blocked there; never depend on it.
- Tools take `locale` (`zh` | `en`, optional, default `en` since round M; H2.9 had it REQUIRED, but
  the isError of a forgotten locale reached the student, whereas the default only costs an English
  summary): the model sets `zh` when the student writes Chinese. The site is English by default and
  NEVER reads `navigator.language`: only `?loc=zh` (or the visitor's pick, kept in component state,
  no localStorage, written into the link) gives Chinese. The widget follows `scene.locale`, else en.
- Tunnel dev: `$env:BASE_URL = "https://<tunnel>"; npm run dev` (PowerShell); cloudflared, not free
  ngrok. Vercel Deployment Protection is intentionally OFF.
- SDK 1.30 reports zod schema violations as `isError` tool results (not JSON-RPC errors); our own
  input errors (inverted box, unparsable expression, budget, rate limit) are also `isError` results.

## Working rules

- Tool descriptions are the prompt Claude sees: what it computes, WHEN to use it, expression syntax
  (`x*y` not `xy`), the locale rule, and "never compute this yourself". Tune them from real conversations.
- Notation for students (the professor's convention): a first-order equation is always written
  `dy/dt = g(t, y)` or `M(t, y) dt + N(t, y) dy = 0`; a planar system is `x' = f(x, y), y' = g(x, y)`.
  Never mix the two in one sentence, and never show a student `dy/dx`.
- Commit messages use stage prefixes (`[H2] integrate: ...`, `[H2-fix] ...`); one module
  (implementation + tests) per commit; `npm test` green at every commit. Use explicit paths with
  `git add`, never `git add -A` (review agents leave scratch tests under `lib/**/__probe__/`, which
  is gitignored and excluded from tsconfig / the vitest gate).
- Commands: `npm run dev`, `npm test`, `npm run typecheck`, `npm run build`, `npm run smoke`.
  For a full gate run all of tsc, vitest and build.
- PERFORMANCE CONCLUSIONS COME FROM THE PRODUCTION BUILD (`npm run build` + `next start`), never from
  `next dev` (round U: dev is about twice as slow, double-invokes effects, and HID the cold-start
  bug that locked a whole first slider drag into the debounce). Measure with a yield that a hidden
  tab does not throttle (MessageChannel, not setTimeout), and say in the round's summary which
  build a number came from.
- WIDGET CHANGES ARE BATCHED. Every `WIDGET_VERSION` bump costs every MCP user a remove-and-re-add
  of the connector, so: at most one bump per round, collect widget-visible changes (canvas labels
  drawn by the shared drawScene, shared label strings the widget prints, the widget page itself)
  and ship them together, and do not bump at all unless the widget really changed. A change that
  only touches the web shell (parameters, sliders, overlays, lecture mode) never needs one.
- LINKED PICTURES (round Z2.4). The phase plane and the solution graph are linked by DATA, never by
  one drawing knowing about the other: kept curve i is pair i of `trajectories` (lib/labels-trajectory
  groupTrajectories), entry i of the graph's `curves` and `curveColor(i)` in both; one hovered index
  (the hook's `hoveredIndex`, set by the phase plane's own hover or by the graph through
  `hoverTrajectory`) emphasizes it in both; the phase plane's `overlay` preview is drawn on the
  graph as `preview`; the store (add / delete / undo / clear) and the query hits are shared already.
  The solution graph takes NO click (a point (t, x) fixes no initial value): its pointer machine
  (lib/linked-views) has no add or delete action, the cursor stays the arrow, and its caption says
  where to add a curve. Per-curve colors and start dots are options of drawScene
  (`trajectoryColors`, `starts`); both shells pass them since round Z4 (widget z-1), a Scene drawn
  without them keeps blue forward / orange backward.
- Adversarial reviews run on a frozen tag, never on a moving main. The H round's review (6 lenses,
  3 refuters per finding) confirmed 14/14 verified findings; all are fixed in `[H2-fix]` commits
  with derived tests. Every relative tolerance in the kernel is relative to magnitudes actually
  measured (never to an absolute 1 or 1e-8): review items C6, C7, C8 were all absolute floors.
- Reply to the user in Chinese. Keep code, comments, commit messages and paths in English. The SITE
  and the README are English by default (zh only via `?loc=zh`); `docs/*.md` and this file stay Chinese
  working notes.
