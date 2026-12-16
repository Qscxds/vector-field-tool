/**
 * All student- and user-facing text, in two languages, looked up by key. The kernel returns keys
 * (classification names, caveat keys, statuses); the presentation layer (MCP tool summaries, web
 * shell, widget) picks a locale and reads the table. Mathematical symbols, variable names and
 * expressions are never translated.
 *
 * lib/labels.test.ts asserts that both tables have exactly the same keys, so adding a string to one
 * language without the other fails the build.
 */
import type { CaveatKey, Classification } from "./core/classify";
import type { OdeForm } from "./core/detect-form";
import type { IntegrationStatus } from "./core/integrate";
import type { QueryNote } from "./core/query";
import type { EquilibriumSolution } from "./core/slope-field";
import type { Complex, Locale } from "./core/types";
import { hasFractionalPower, PROBES_NOTED, type FirstOrderSpec } from "./core/slope-field";
import { BORDERLINE_EXPONENT, UNBOUNDED_EXPONENT, type UniquenessVerdict } from "./core/uniqueness";
import { paramsText, sceneParams, type ParamEntry } from "./params";
import { eigenDirections } from "./phase-aids";
import type { Equilibrium } from "./core/equilibria";
import type { Scene } from "./scene";

export type { Locale };
export const LOCALES: readonly Locale[] = ["zh", "en"];

/** Round 13: the keys of the eigen section (lib/labels-eigen fills them, some with formulas). */
export type EigenLabelKey =
  | "title"
  | "titleExact"
  | "titleNumeric"
  | "stepMatrix"
  | "stepCharacteristic"
  | "stepEigenvalues"
  | "stepEigenvectors"
  | "stepType"
  | "stepSolution"
  | "stepAt"
  | "matrixForm"
  | "matrixFormAffine"
  | "matrixFormSecond"
  | "matrixFormSecondAffine"
  | "equilibriumOrigin"
  | "equilibriumOriginSecond"
  | "equilibriumPoint"
  | "equilibriumPointSecond"
  | "equilibriumConstant"
  | "equilibriumLine"
  | "equilibriumLineSecond"
  | "equilibriumPlane"
  | "equilibriumNone"
  | "equilibriumNoneSecond"
  | "characteristic"
  | "traceDet"
  | "discriminant"
  | "discPositive"
  | "discNegative"
  | "discZero"
  | "characteristicSecond"
  | "discriminantName"
  | "eigenvalueRepeated"
  | "complexParts"
  | "eigenvectorOf"
  | "eigenvectorOnly"
  | "eigenvectorOnlyZero"
  | "generalized"
  | "eigenvectorEvery"
  | "eigenvectorComplex"
  | "complexReIm"
  | "typeSaddle"
  | "typeNode"
  | "typeStar"
  | "typeDegenerate"
  | "typeSpiral"
  | "typeCenter"
  | "typeCenterRounded"
  | "typeZero"
  | "stable"
  | "unstable"
  | "ccw"
  | "cw"
  | "solutionNoEquilibrium"
  | "solutionPlane"
  | "solutionWithValues"
  | "solutionWithValuesSecond"
  | "solutionWithVectors"
  | "solutionComplexValues"
  | "solutionComplexValuesSecond"
  | "noteLines"
  | "noteRotationClosed"
  | "noteRotationOpen"
  | "noteStar"
  | "noteCenterExact"
  | "noteZeroNoSnap"
  | "noteFormulaPanel"
  | "noteApproximate"
  | "noteBorderline"
  | "noteBorderlineZero"
  | "noteRounded"
  | "noteVectorDecimal"
  | "notLinear"
  | "notLinearSecond"
  | "notConstant"
  | "notReadableSize"
  | "budgetNote"
  | "notReadable"
  | "notReadableParse"
  | "jacobianNotFinite"
  | "numericVector"
  | "numericVectorOnly"
  | "numericComplex"
  | "numericUndecided"
  | "timeDependent"
  | "timeDependentSecond"
  | "noEquilibrium"
  | "linearizedOnly"
  | "linearizedOnlyText"
  | "hintLine"
  | "hintSegment"
  | "hintBranchStable"
  | "hintBranchUnstable"
  | "toward"
  | "awayFrom"
  | "snapLine"
  | "snapSegment"
  | "snapBranchStable"
  | "snapBranchUnstable"
  | "snapAlt"
  | "snapTouch"
  | "firstOrderNotApplicable"
  | "legendEigenLine"
  | "legendRotation"
  | "switchHint";

/** Round 12: the keys of the series / solution-formula section (lib/labels-series fills them with formulas). */
export type SeriesLabelKey =
  | "legend"
  | "kindAria"
  | "kindOff"
  | "kindSeries"
  | "kindFormula"
  | "kindHint"
  | "center"
  | "centerFormula"
  | "terms"
  | "termsAria"
  | "initialValues"
  | "initialAt"
  | "sliderOf"
  | "numberProblem"
  | "unavailableMode"
  | "fixEquationFirst"
  | "chartSeriesBoth"
  | "chartSeriesOnly"
  | "chartNumericalOnly"
  | "chartBand"
  | "chartFormula"
  | "legendNumerical"
  | "legendPartialSum"
  | "legendBand"
  | "failNonlinear"
  | "failUnsupportedFunction"
  | "failNonIntegerPower"
  | "failPiecewise"
  | "failDivision"
  | "failDivisionByZero"
  | "failNotFinite"
  | "failTooComplex"
  | "seriesNotPolynomialCoefficient"
  | "seriesNotPolynomialRhs"
  | "formulaNotConstant"
  | "approximateNote"
  | "roundedNote"
  | "digitsCap"
  | "tooExpensive"
  | "seriesTitle"
  | "stepEquation"
  | "linearForm"
  | "cleared"
  | "cancelledFactor"
  | "stepOrdinary"
  | "stepSingular"
  | "ordinaryConstant"
  | "ordinaryAt"
  | "shifted"
  | "stepAnsatz"
  | "ansatz"
  | "derivatives"
  | "stepSubstitute"
  | "substituteIntro"
  | "stepCollect"
  | "collectAll"
  | "collectSeparately"
  | "lowLine"
  | "lowLineDirect"
  | "generalLine"
  | "stepRecurrence"
  | "recurrence"
  | "freeCoefficients2"
  | "freeCoefficients1"
  | "stepCoefficients"
  | "stepSplit"
  | "split2"
  | "split1"
  | "polynomialNote"
  | "particularNote"
  | "initialMeaning2"
  | "initialMeaning1"
  | "shownThrough"
  | "stepRadius"
  | "radiusInfinite"
  | "radiusFinite"
  | "radiusNote"
  | "radiusBound"
  | "frobeniusRadiusBound"
  | "stepInitial"
  | "initialLine"
  | "singularTitle"
  | "singularLine"
  | "regularSingular"
  | "irregularSingular"
  | "stepFrobenius"
  | "frobeniusAnsatz"
  | "frobeniusRoot"
  | "frobeniusFree"
  | "frobeniusSecondSeries"
  | "frobeniusSecondLucky"
  | "frobeniusLogEqual"
  | "frobeniusLogInteger"
  | "frobeniusUndecided"
  | "frobeniusRadius"
  | "frobeniusRadiusInfinite"
  | "frobeniusForcing"
  | "frobeniusNotRational"
  | "formulaTitle"
  | "stepSplitF"
  | "splitIntro"
  | "homogeneousOnly"
  | "stepCharacteristic"
  | "characteristic"
  | "discriminant"
  | "casePositive"
  | "caseZero"
  | "caseNegative"
  | "singleRoot"
  | "stepHomogeneous"
  | "homogeneous"
  | "homogeneous1"
  | "behaviorDecay"
  | "behaviorGrow"
  | "behaviorOscillate"
  | "behaviorLinear"
  | "behaviorConstant"
  | "dampingUndamped"
  | "dampingUnder"
  | "dampingCritical"
  | "dampingOver"
  | "stepParticular"
  | "particularTry"
  | "trialCoefficients"
  | "trialCoefficient"
  | "resonance"
  | "multiplicity1"
  | "multiplicity2"
  | "particularFound"
  | "superposition"
  | "checkResidualFailed"
  | "checkExactOnly"
  | "formulaNearResonance"
  | "formulaOverflow"
  | "formulaRhsNotQuasi"
  | "formulaNotConstantNoSeries"
  | "stepConstants"
  | "constants"
  | "constantsApprox"
  | "stepSolution"
  | "steadyState"
  | "checkOk"
  | "checkFailed"
  | "checkOkHomogeneous"
  | "checkFailedHomogeneous"
  | "checkExactOnlyHomogeneous"
  | "checkUnresolvable"
  | "checkUnresolvableHomogeneous"
  | "failTooManyDigits"
  | "cancelledFactorPlain"
  | "formulaNearResonanceExponent"
  | "tooExpensiveFormula"
  | "budgetExceeded"
  | "formulaNotConstantDivided"
  | "formulaNotConstantDividedNoSeries"
  | "roundedNoteDistinct"
  | "approximateLiteralNote"
  | "formulaRhsNotQuasiDivided"
  | "dividedExponential"
  | "failInvalidArgument"
  | "failNoSecondDerivative"
  | "centerName"
  | "centerFormulaName"
  | "formulaOverflowFixed"
  | "chartCancellation"
  | "failExponentTooLarge"
  | "preparedEquation"
  | "prepCleared"
  | "prepCommon"
  | "prepDivided"
  | "prepJoin";

/** Round 16 (AE): the ocean-current lab at /hurricane (lib/ocean/experiments, components/ocean/OceanLab). */
export type OceanLabelKey =
  | "brand"
  | "brandSub"
  | "expDrag"
  | "expLatitude"
  | "expHemisphere"
  | "expExplore"
  | "titleDrag"
  | "titleLatitude"
  | "titleHemisphere"
  | "titleExplore"
  | "subDrag"
  | "subLatitude"
  | "subHemisphere"
  | "subExplore"
  | "startsEast"
  | "modelLead"
  | "modelEquations"
  | "modelEigen"
  | "modelCoriolis"
  | "modelSymbols"
  | "twoSentences"
  | "switchLanguage"
  | "fullscreen"
  | "home"
  | "experimentsAria"
  | "play"
  | "pause"
  | "replay"
  | "restart"
  | "slower"
  | "faster"
  | "rate"
  | "clock"
  | "stoppedAt"
  | "hoursValue"
  | "timelineAria"
  | "answerShow"
  | "answerHide"
  | "answerHeading"
  | "keysHint"
  | "keysHintExplore"
  | "chartVelocity"
  | "chartsAria"
  | "chartEigen"
  | "chartTime"
  | "chartPosition"
  | "axisU"
  | "axisV"
  | "axisRe"
  | "axisIm"
  | "axisT"
  | "axisX"
  | "axisY"
  | "noteVelocity"
  | "noteArrows"
  | "noteEigen"
  | "noteTime"
  | "notePosition"
  | "colCurrent"
  | "colLambda"
  | "colPeriod"
  | "colSpeed"
  | "colU"
  | "colV"
  | "tableAt"
  | "currentK"
  | "currentBoth"
  | "latNorth"
  | "latSouth"
  | "latEquator"
  | "lambdaPair"
  | "lambdaImag"
  | "lambdaDouble"
  | "noTurn"
  | "sliderK"
  | "sliderLat"
  | "perHour"
  | "kindSpiralSink"
  | "kindSpiralSource"
  | "kindCenter"
  | "kindStarSink"
  | "kindStarSource"
  | "kindFrozen"
  | "stableAsym"
  | "stableNoDecay"
  | "unstable"
  | "rotCw"
  | "rotCcw"
  | "rotNone"
  | "classLine"
  | "ansDrag"
  | "ansLatitude"
  | "periodAt"
  | "listSep"
  | "ansHemisphere"
  | "ansHemispherePosition";

/** Round 17 (AF): the Ekman views of /hurricane (lib/labels-ekman, components/ocean). */
export type EkmanLabelKey =
  | "viewsAria"
  | "viewSpiral"
  | "viewStops"
  | "simulatorGroup"
  | "titleSpiral"
  | "question1"
  | "question2"
  | "questionNumber"
  | "steadyLead"
  | "steadyEquation"
  | "steadyConditions"
  | "steadyDepth"
  | "steadySymbols"
  | "sliderA"
  | "valueA"
  | "sliderWind"
  | "sliderWindSpeed"
  | "valueWind"
  | "stressNote"
  | "tauNote"
  | "profileAria"
  | "profileConstant"
  | "profileWeaker"
  | "profileStronger"
  | "profileFormulaWeaker"
  | "profileFormulaStronger"
  | "sliderDepth"
  | "valueDepth"
  | "cameraAria"
  | "view3d"
  | "viewAbove"
  | "zoomAria"
  | "zoomIn"
  | "zoomOut"
  | "zoomValue"
  | "zoomReset"
  | "sliderSpin"
  | "valueSpin"
  | "spinNone"
  | "spinPresetsAria"
  | "spinNoteSecond"
  | "spinNoteHour"
  | "spinNoteNone"
  | "turnDays"
  | "worldEarth"
  | "worldMars"
  | "worldMoon"
  | "supposeMars"
  | "supposeMoon"
  | "dragHint"
  | "canvasWind"
  | "canvasSurface"
  | "canvasTotal"
  | "canvasNorth"
  | "canvasEast"
  | "canvasUnit"
  | "canvasDepthTick"
  | "canvasD"
  | "canvasDBeyond"
  | "canvasDLeft"
  | "canvasStill"
  | "canvasWindStopped"
  | "canvasNoSolution"
  | "canvasFloor"
  | "note3d"
  | "steadyEquationProfile"
  | "sliderLatitude"
  | "dirEast"
  | "dirWest"
  | "ghostNote"
  | "tableNoteConstant"
  | "cardSurface"
  | "cardTotal"
  | "cardSurfaceValue"
  | "cardTotalValue"
  | "cardSlides"
  | "cardTimes"
  | "sideRight"
  | "sideLeft"
  | "depthLine"
  | "probeLine"
  | "equatorNote"
  | "tableCaption"
  | "colDepth"
  | "colSpeedCm"
  | "colAngleRight"
  | "colAngleLeft"
  | "rowDepth"
  | "rowDepthTag"
  | "tagD"
  | "tag2d"
  | "tagPid"
  | "angleDeg"
  | "angleOpposite"
  | "answerHeading"
  | "answer1Constant"
  | "answer1Profile"
  | "answer2"
  | "rootNorth"
  | "rootSouth"
  | "answerShow"
  | "answerHide"
  | "titleStops"
  | "stopsBottomStill"
  | "stopsBottomFloor"
  | "stopsWindEndless"
  | "stopsWindFromRest"
  | "stopsWindFinite"
  | "stopsLead"
  | "stopsEquation"
  | "stopsConditions"
  | "stopsLeadWind"
  | "stopsConditionsWind"
  | "stopsEquationTilt"
  | "stopsSymbolsTilt"
  | "stopsEigen"
  | "stopsSymbols"
  | "sliderH"
  | "sliderBlow"
  | "valueBlow"
  | "blowForever"
  | "blowNote"
  | "blowNoteOver"
  | "blowNoteForever"
  | "sliderTilt"
  | "valueTilt"
  | "tiltFlat"
  | "tiltNoteFlat"
  | "tiltNote"
  | "tiltNoteEquator"
  | "markStop"
  | "chartModes"
  | "canvasStable"
  | "canvasGrows"
  | "canvasReLambda"
  | "canvasImLambda"
  | "canvasMinusF"
  | "lambdaN"
  | "tickK"
  | "tickMk"
  | "noteModes"
  | "colMode"
  | "colLambdaHour"
  | "colFades"
  | "colSize"
  | "rowTilt"
  | "fadesNever"
  | "modeName"
  | "hoursValue"
  | "lambdaMinus"
  | "lambdaPlus"
  | "oneLayerLine"
  | "oneLayerEquator"
  | "openSimulator"
  | "simulatorOutOfRange"
  | "simulatorEarthOnly"
  | "noteStops3d"
  | "keysHintSpiral"
  | "keysHintStops";

export type LabelTable = {
  classification: Record<Classification, string>;
  /**
   * Full sentences per stability value; the domain-edge ones take `{side}` (the side where the
   * equation is defined, from `side`), and a domain-edge line whose sign pattern changes with t
   * uses `edge_varies` instead of `varies` (which speaks of two sides). Fill through stabilitySentence.
   */
  stability: Record<EquilibriumSolution["stability"] | "edge_varies", string>;
  /** Short tags for the constant-solution line label drawn on the canvas. */
  stabilityShort: Record<EquilibriumSolution["stability"], string>;
  /** The side of a horizontal line, as a word for the `{side}` placeholder. */
  side: Record<NonNullable<EquilibriumSolution["domainEdge"]>, string>;
  status: Record<IntegrationStatus, string>;
  warning: Record<"none_found" | "possible_continuum" | "multiple_non_hyperbolic" | "hit_limit" | "region_of_equilibria", string>;
  caveat: Record<CaveatKey, string>;
  /**
   * Round W (lecture mode): the caveats that are not already part of a classification's name, as
   * short phrases. The center and non-hyperbolic caveats have none on purpose: "center or weak
   * spiral (linearization cannot tell)" and "non-hyperbolic equilibrium (linearization is inconclusive)" say it.
   */
  caveatShort: Record<"repeatedRoot" | "notFinite" | "domainEdge", string>;
  /** Round W: the two speaking uniqueness verdicts as short phrases; "unbounded" keeps its "!" in every mode. */
  uniquenessShort: Record<"unbounded" | "borderline", string>;
  /** Round W: the search warnings in short form (lecture mode; the full sentence is behind the ⓘ). */
  warningShort: Record<"none_found" | "possible_continuum" | "multiple_non_hyperbolic" | "hit_limit" | "region_of_equilibria", string>;
  /** Round W: a query's note in a few words (lecture mode). */
  queryNoteShort: Record<Exclude<QueryNote, "ok">, string>;
  form: Record<OdeForm, string>;
  /**
   * Uniqueness of solutions at a constant solution ({y}, {alpha}) or an equilibrium ({point},
   * {alpha}). There is deliberately NO sentence for a bounded result: the probe cannot prove the
   * Lipschitz condition, so nothing is claimed; the structured result still carries the verdict.
   */
  uniqueness: Record<"unbounded" | "borderline" | "unboundedPoint" | "borderlinePoint", string>;
  /** Tool summary fragments. `{name}` placeholders are filled by `fill`. */
  tool: Record<
    | "systemHeader" | "singularSamples" | "singularPoint" | "equilibriumLine" | "eigenvaluesUnavailable" | "note"
    | "trajectoryHeader" | "forward" | "backward" | "trajectoryLine" | "sampleFieldLine" | "widgetDraws"
    | "firstOrderHeader" | "differentialUndirected" | "directionSingular" | "truncated" | "constantSolution"
    | "noConstantAutonomous" | "noConstantGeneral" | "noConstantUntestable" | "formsHeader" | "formLine" | "formBorderlineLine" | "formsCaveat"
    | "formsInconsistentLine" | "formsUntestableLine" | "exactImplicit" | "exactPathCheckFailed" | "listSeparator"
    | "parenOpen" | "parenClose"
    | "nonUniqueTrajectory"
    | "timeDependent" | "timeDependentTrajectory" | "secondOrderReduced"
    | "timeDependenceMeasured" | "timeDependenceNoChange" | "timeDependenceDomainMoves" | "timeDependenceUntested"
    | "underflowPlateau"
    | "constantSolutionProbes" | "constantSolutionPlateau" | "zeroPlateau" | "scanResolution" | "fractionalPowerHint" | "noConstantAllZero"
    | "formsExcludedLine" | "tracedBoth" | "tracedForward" | "tracedBackward"
    | "identicallyZero"
    | "queryHeaderFirst" | "queryHeaderSystem" | "queryTargetT" | "queryTargetX" | "queryTargetY"
    | "queryHitFirst" | "queryHitSystem" | "queryAccuracy" | "queryNotReached" | "queryStoppedBefore"
    | "queryMoreBeyond" | "queryTargetIsStart" | "queryLeg" | "stoppedNonAutonomous" | "refineCapped"
    // Second-order mode (round P): the student's problem has t, x and x'; the kernel's y never shows.
    | "secondOrderHeader" | "timeDependentSecond" | "pointSecond" | "queryHeaderSecond" | "queryTargetXp" | "queryHitSecond"
    // First-order pictures (round P2.1): the kernel's integration parameter is never printed as t.
    | "queryLegFirst" | "queryLegDiff" | "sideOne" | "sideOther" | "completedDiff" | "maxStepsDiff" | "reachedSingularDiff" | "queryMoreBeyondDiff"
    // Round P2.3: the phase-plane equilibrium of a second-order equation is a constant solution.
    | "equilibriaSecondNote"
    // Round P2 sweep: differential-form and second-order wordings of shared sentences, and the
    // tool-only advice that must not reach a web page.
    | "blewUpDiff" | "queryNotReachedDiff" | "stabilityReadingDiff" | "queryStoppedBeforeTool"
    | "reachedEquilibriumSecond" | "blewUpSecond" | "stoppedNonAutonomousSecond" | "timeDependentTrajectorySecond"
    | "blewUpFirst" | "timeError"
    // Round T: the values of the symbolic parameters, after the equation or as a sentence of their own.
    | "withParams" | "paramsLine",
    string
  >;
  /** Web shell and widget interface strings. */
  ui: Record<
    | "title" | "tagline" | "help" | "details" | "presets" | "type" | "typeSystem" | "typeExplicit" | "typeDifferential"
    | "fLabel" | "gLabel" | "gExplicitLabel" | "mLabel" | "nLabel" | "xMin" | "xMax" | "yMin" | "yMax"
    | "density" | "arrowLength" | "arrowUnit" | "arrowScaled" | "clearTrajectories" | "syntaxHint"
    | "fixErrorHint" | "singularNote" | "equilibriaHeading" | "constantSolutionsHeading" | "singularHeading"
    | "formsHeading" | "implicitHeading" | "lastTrajectory" | "toward" | "language"
    | "interactionHint" | "hoverUndefined" | "connectedWaiting" | "computing" | "connected" | "notConnected"
    | "notRenderedByHost" | "localComputeUnavailable" | "rangeError" | "xRangeError" | "yRangeError" | "exprError"
    | "featuresBox" | "featuresBoxDetail" | "leftFarBox"
    | "tMin" | "tMax" | "syntaxHintFirstOrder" | "xInFirstOrder" | "lhsInExpression"
    // Round P2.4: what an angle in the picture means differs by mode, so the equal-scale texts do too.
    | "equalScale" | "equalScaleDetailFirst" | "equalScaleDetailSystem" | "equalScaleDetailSecond"
    | "equalScaleWarningFirst" | "equalScaleWarningPlane" | "shownRangeEqual" | "shownRangeFilled"
    // Round P2.5: a first-order picture shows solution curves, a phase plane shows trajectories.
    | "lastSolution" | "clearSolutions" | "querySolutionCurve" | "queryNoSolution" | "clickToRemoveSolution" | "holdToRemoveSolution" | "addTrajectory"
    // Round P2 sweep: the query header with a start time, the initial-value legend of an autonomous
    // second-order equation, the reduction's internal-check failure, the too-long link.
    | "queryHeaderAt" | "initialValueSecondAutonomous" | "secondOrderInternal" | "urlQueryTooLong"
    | "featuresBoxDetailFirst" | "featuresBoxDetailSecond"
    // Round Q: the time-series view of a planar system / second-order equation.
    | "view" | "viewPhase" | "viewTime" | "timeFrom" | "timeTo" | "showVelocity" | "timeSeriesScaleNote"
    | "timeSeriesEmpty" | "timeSeriesSpanNote" | "shownTimeRange" | "exportTimeRange" | "timeRangeError"
    // Round Z2: the "both" view, the caption above each picture (the student's notation), why the solution graph takes no clicks.
    | "viewBoth" | "captionPhaseSecond" | "captionPhaseSystem" | "captionGraphOne" | "captionGraphTwo" | "graphNoClick"
    // Round Z4: the same two sentences for the widget, which has no Initial value inputs.
    | "graphNoClickWidget" | "timeSeriesEmptyWidget"
    // Round R: the kept-curve cap, the widget's own Clear, the computing note, the problem report.
    | "trajectoryCap" | "trajectoryCapHint" | "clearOwn"
    | "reportProblem" | "reportTitle" | "reportPage" | "reportBrowser" | "reportDid" | "reportExpected" | "reportSaw"
    | "lhsInExpressionSystem" | "towardT" | "trajectorySides"
    | "equilibriaTruncated" | "singularitiesTruncated"
    | "nonUniqueTrajectory"
    | "timeDependentNote" | "timeDependentShort" | "snapshotT"
    | "typeSecond" | "secondOrderLabel" | "secondOrderReduced" | "syntaxHintSecondOrder"
    | "singularitiesContinuum"
    | "secondOrderNotAffine" | "secondOrderZeroCoefficient" | "secondOrderNoEquation" | "secondOrderDoubleEquals"
    | "secondOrderTooManyEquals" | "secondOrderOtherPrime" | "secondOrderHigherDerivative" | "secondOrderPlaceholderTyped"
    | "secondOrderUndefinedAtSamples" | "secondOrderUnknownSymbol"
    | "copyLink" | "copied" | "copyLinkFallback" | "urlProblems"
    | "urlReasonQueryTooLong" | "urlReasonTooLong" | "urlReasonInvalidExpression" | "urlReasonNotANumber"
    | "urlReasonNotInteger" | "urlReasonOutOfRange" | "urlReasonInvertedRange" | "urlReasonTooNarrow"
    | "urlReasonBadChoice" | "urlReasonTooMany" | "urlReasonMalformedPair" | "urlReasonUnusedInMode"
    // Round T: a link's parameter entry ("p=k:0.8") that was dropped, and why.
    | "urlReasonBadParamName" | "urlReasonReservedParamName" | "urlReasonDuplicateParam"
    // Round T: the parameter area of the form.
    | "params" | "paramsEmptyHint" | "paramsEmptyHintSecond" | "paramAdd" | "paramRemove" | "paramName" | "paramValue" | "paramPending"
    | "paramLooksLikeProduct" | "paramStillUsed" | "paramNameEmpty" | "paramNameInvalid" | "paramNameReserved"
    | "paramNameReservedV" | "paramNameTooLong" | "paramNameDuplicate" | "paramValueEmpty" | "paramValueNotANumber"
    | "paramValueOutOfRange" | "paramsCap"
    // Round U: a parameter's slider.
    | "paramSlider" | "paramSliderOf" | "sliderMin" | "sliderMax" | "sliderStep"
    | "sliderRangeNotANumber" | "sliderRangeOutOfRange" | "sliderRangeInverted" | "sliderRangeBadStep" | "sliderRangeTooManySteps"
    | "urlReasonSliderWithoutParam" | "urlReasonBadStep" | "urlReasonTooManySteps"
    // Round V: the overlays that let a phase plane explain itself (nullclines, eigen-directions, separatrices).
    | "aidsHeading" | "aidNullclines" | "aidEigen" | "aidSeparatrices" | "aidsDetail" | "aidsDetailFirst" | "aidsDetailSecond"
    | "legendStableDirection" | "legendUnstableDirection" | "legendSeparatrixStable" | "legendSeparatrixUnstable"
    | "eigenDirectionStable" | "eigenDirectionUnstable" | "eigenOne" | "eigenEvery" | "eigenComplex"
    // Round W: lecture mode.
    | "lectureMode" | "lectureDetail" | "lectureJoin" | "lectureConstantSolution" | "lectureNotes" | "lectureQueryFound"
    | "lectureMarked" | "lectureImplicit" | "lectureImplicitFailed" | "lectureOtherForms" | "lectureNonUniqueCurve"
    // Round Y: the hint for a function glued to its argument (sinx) in the second-order sentence.
    | "didYouMeanCall"
    | "openFullPage" | "equationSystem" | "equationExplicit" | "equationDifferential" | "equationSecond"
    | "presetCustom"
    | "secondOrderImplicitProduct"
    | "downloadPng" | "downloadFailed" | "exportRange" | "exportSnapshot" | "interactionHintTouch"
    | "exportEntered" | "exportShown"
    | "clickToRemove" | "holdToRemove" | "undo"
    | "initialValue" | "addSolution" | "initialValueEmpty" | "initialValueNotANumber" | "initialValueOutOfRange"
    | "querySolution" | "queryTrajectory" | "queryNoTrajectory" | "queryCondition" | "queryRun" | "queryHeader"
    | "queryHitFirst" | "queryHitSystem" | "queryTimeError" | "queryTooLong"
    // Second-order mode (round P): the vertical coordinate is x', the start time t₀ is real.
    | "xpMin" | "xpMax" | "secondOrderYSymbol" | "snapshotTSecond" | "queryHitSecond" | "timeDependentNoteSecond" | "timeDependentShortSecond",
    string
  >;
  /** Round 12: the power-series and solution-formula panel and tools; placeholders take formulas (lib/series/notation fillFormula). */
  series: Record<SeriesLabelKey, string>;
  /** Round 13: the eigenvalue panel, the snapping hints and the eigen overlay; some placeholders take formulas (fillFormula). */
  eigen: Record<EigenLabelKey, string>;
  /** Round 16 (AE): the ocean-current lab (/hurricane). */
  ocean: Record<OceanLabelKey, string>;
  ekman: Record<EkmanLabelKey, string>;
};

export const LABELS: Record<Locale, LabelTable> = {
  zh: {
    classification: {
      stable_node: "稳定结点",
      unstable_node: "不稳定结点",
      saddle: "鞍点",
      stable_spiral: "稳定螺旋点（稳定焦点）",
      unstable_spiral: "不稳定螺旋点（不稳定焦点）",
      star_node: "星形结点",
      degenerate_node: "退化结点",
      center_or_weak_spiral: "中心或弱螺旋（线性化无法区分）",
      non_hyperbolic: "非双曲平衡点（线性化无法判定）",
    },
    stability: {
      stable: "稳定（两侧的解都趋向它）",
      unstable: "不稳定（两侧的解都离开它）",
      semi_stable: "半稳定（一侧趋向、一侧离开）",
      varies: "稳定性随 t 变化（在观察范围内，有些 t 处两侧的解趋向它，另一些 t 处离开它）",
      edge_approach: "定义域边界上的常数解：方程只在这条线的{side}有定义，该侧的解趋向它",
      edge_leave: "定义域边界上的常数解：方程只在这条线的{side}有定义，该侧的解离开它",
      edge_varies: "定义域边界上的常数解：方程只在这条线的{side}有定义，该侧的解是趋向还是离开它随 t 变化（在观察范围内两种情况都出现）",
    },
    stabilityShort: {
      stable: "稳定",
      unstable: "不稳定",
      semi_stable: "半稳定",
      varies: "随 t 变化",
      edge_approach: "定义域边界，趋向",
      edge_leave: "定义域边界，离开",
    },
    side: {
      above: "上方",
      below: "下方",
    },
    status: {
      completed: "积分到指定时间结束",
      left_box: "离开了观察范围后停止",
      reached_equilibrium: "趋近一个平衡点后停止（速度降到起始速度的 1e-8 以下）",
      blew_up: "解的位置在有限时间内发散（离开了有限范围），在最后一个有限点停止",
      singular: "在最后一个有限点停止：向量场在这里无定义或无穷大，无法继续积分",
      domain_edge: "到达向量场定义域的边界后停止（场在这一点有限，再往前就无定义）",
      arc_length: "画到指定长度后停止",
      max_steps: "在到达指定时间前停止：数值方法在这里需要的步数超过了允许的上限（解在这里变化得很快），解仍然有界",
    },
    warning: {
      none_found: "在观察范围内没有找到平衡点。",
      possible_continuum: "警告：找到的平衡点几乎都是非双曲的，而且排成一条线或一条曲线，这很可能是一个连续的平衡点集合（例如整条坐标轴或一个圆），下面只列出其中一部分代表点。",
      multiple_non_hyperbolic: "注意：找到了多个非双曲平衡点，但它们并不排成一条线或曲线，看起来是彼此孤立的退化平衡点。线性化对其中每一个都无法判定稳定性，需要逐个做非线性分析。",
      hit_limit: "警告：平衡点数量超过了上限，下面只列出前几个。",
      region_of_equilibria: "注意：向量场在观察范围内的一整片区域上恒为零：这片区域中的每一个点都是平衡点。下面列出的只是其中一些代表点，线性化对它们都无法判定稳定性。",
    },
    caveat: {
      center: "线性化给出一对纯虚特征值（实部在数值精度内为零）。仅凭线性化无法区分真正的中心与极缓慢的螺旋：两者的相图完全不同，判定需要守恒量（例如能量或 Hamilton 函数）或更高阶的非线性分析。",
      nonHyperbolic: "雅可比矩阵至少有一个特征值在数值精度内为零（行列式约等于零），这个平衡点是非双曲的。Hartman–Grobman 定理不适用，线性化不足以判定它的稳定性，需要中心流形或 Lyapunov 函数等非线性方法。",
      notFinite: "在这一点上雅可比矩阵无法求出有限值（向量场在附近奇异或未定义），因此无法给出任何分类。",
      repeatedRoot: "两个特征值在数值精度内重合：判别式在雅可比矩阵各元素的估计误差之内为零。它们是真正的重根（星形结点：每个方向都是特征方向；或退化结点），还是极其接近的两个相异实根（此时实际上是一个普通的结点），数值上无法判定。请把这里的分类当作「重根或近重根」，而不是确定的类型。",
      domainEdge: "这个平衡点位于向量场定义域的边缘：向量场在它的一侧有定义，在另一侧没有定义（例如右端含 sqrt(x) 时的 x = 0 处）。这里不存在线性化（导数只有单侧的），所以无法给出任何分类；请用定义域内一侧的解的走向来讨论它。",
    },
    caveatShort: {
      repeatedRoot: "重根或近重根（数值上无法区分）",
      notFinite: "无法分类：此处线性化不是有限值",
      domainEdge: "位于定义域边缘：这里没有线性化",
    },
    uniquenessShort: {
      unbounded: "！此处唯一性失效：可能有不止一条解经过",
      borderline: "此处唯一性不能担保",
    },
    warningShort: {
      none_found: "在观察范围内没有找到平衡点。",
      possible_continuum: "警告：很可能是一个连续的平衡点集合，下面只是代表点。",
      multiple_non_hyperbolic: "注意：有多个非双曲平衡点，线性化对它们都无法判定。",
      hit_limit: "警告：平衡点比列出的多。",
      region_of_equilibria: "注意：一整片区域都是平衡点，下面只是代表点。",
    },
    queryNoteShort: {
      not_reached_in_span: "在算出的范围内没有到达目标。",
      stopped_before_target: "解在到达目标时刻之前就停止了。",
      possibly_more_beyond_span: "已找到（标在图上）；看起来是周期性的，范围之外可能还有更多穿越点。",
      target_is_start: "目标就是出发点本身。",
    },
    form: {
      separable: "可分离变量方程",
      autonomous: "自治方程",
      linear_in_y: "关于 y 的线性方程",
      homogeneous: "零次齐次方程",
      bernoulli: "Bernoulli 方程",
      exact: "恰当方程",
      integrating_factor_x: "有只依赖 t 的积分因子 μ(t) 的方程",
      integrating_factor_y: "有只依赖 y 的积分因子 μ(y) 的方程",
    },
    uniqueness: {
      unbounded: "在 y = {y} 处 ∂g/∂y 无界（差商随靠近该点按 δ^−{alpha} 增长），Lipschitz 条件不成立，解的唯一性不能保证——经过这一点可能有不止一条解曲线。",
      borderline: "在 y = {y} 处差商的增长指数约为 {alpha}，接近判定为无界的阈值 {unbounded}（低于 {bounded} 才算在测试尺度上有界）：这一点的唯一性不能担保（可能只是数值噪声，也可能 Lipschitz 条件确实不成立）。",
      unboundedPoint: "在平衡点 {point} 处向量场的导数无界（差商随靠近该点按 δ^−{alpha} 增长），Lipschitz 条件不成立，解的唯一性不能保证——经过这一点可能有不止一条轨线。",
      borderlinePoint: "在平衡点 {point} 处差商的增长指数约为 {alpha}，接近判定为无界的阈值 {unbounded}（低于 {bounded} 才算在测试尺度上有界）：这一点的唯一性不能担保（可能只是数值噪声，也可能 Lipschitz 条件确实不成立）。",
    },
    tool: {
      systemHeader: "系统 x' = {f}，y' = {g}，观察范围 x∈[{xMin}, {xMax}]，y∈[{yMin}, {yMax}]。",
      singularSamples: "向量场在 {count} 个采样点上无定义或无穷大。",
      singularPoint: "向量场在 {point} 处无定义或不连续（从不同方向趋近时极限不同），这一点不是平衡点。",
      equilibriumLine: "{index}. 平衡点 {point}：{classification}。 特征值 {eigenvalues}；迹 {trace}，行列式 {determinant}。",
      eigenvaluesUnavailable: "无法求出",
      note: " 注意：{caveat}",
      trajectoryHeader: "从 {start} 出发，系统 x' = {f}，y' = {g}。",
      forward: "正向（t 增大）",
      backward: "逆向（t 减小）",
      trajectoryLine: "{direction}：积到 t = {tEnd}，终点 {end}，{status}。",
      sampleFieldLine: "在 {nx}×{ny} 网格上采样了向量场 ({f}, {g})。最大模长 {maxMag}，{singular} 个采样点无定义或无穷大。",
      widgetDraws: "图像已画出。",
      firstOrderHeader: "方程 {equation}，观察范围 t∈[{xMin}, {xMax}]，y∈[{yMin}, {yMax}]。",
      differentialUndirected: "微分形式没有天然的正方向，方向场画成无向线段。",
      directionSingular: "方向场奇点（M = N = 0，此处方向无定义）：{points}{truncated}。",
      truncated: "（数量已截断）",
      constantSolution: "常数解 y = {y}：{stability}。",
      noConstantAutonomous: "方程是自治的（右端不含 t），但在观察范围内没有常数解。",
      noConstantGeneral: "在观察范围内没有常数解（右端含有 t，方程不是自治的；斜率场仍然有效）。",
      noConstantUntestable: "在观察范围内没有常数解；方程是否自治无法检验（右端在这个范围的绝大部分上没有定义）。",
      formsHeader: "方程类型（数值探测，只表示「与该形式一致」，不是证明）：",
      formLine: "- 在数值上表现得像{form}。{evidence}",
      formBorderlineLine: "- 临界情况：与{form}的偏差落在阈值附近，可能只是舍入误差，也可能真的不是该形式。{evidence}",
      formsCaveat: "注意：{caveat}",
      formsInconsistentLine: "未通过检验的形式（括号内为最大相对偏差）：{list}。",
      formsUntestableLine: "无法在此范围内检验的形式（有效采样点不足）：{list}。",
      exactImplicit: "方程恰当：已数值求出势函数 F(t, y)，图中紫色曲线是隐式解 F(t, y) = C（画了 {levels} 条等值线）。两条积分路径的相对偏差 {deviation}，这本身就是恰当性的独立验证。",
      exactPathCheckFailed: "恰当性判据通过，但势函数的数值积分没有通过路径无关性自检：两条积分路径的相对偏差为 {deviation}，超过了阈值 {tol}，因此不显示等值线。这本身有教学价值：数值方法有自己的失败模式（例如积分路径穿过奇点，或者方程只在局部恰当），而这个工具知道自己什么时候不可靠。",
      listSeparator: "、",
      parenOpen: "（",
      parenClose: "）",
      nonUniqueTrajectory: "这条数值解经过了一个唯一性不成立的点：它只是经过该点的无穷多条解中的一条。积分器沿着其中一条走下去（通常是常数解），无法显示其他的解。",
      timeDependent: "这是非自治系统：右端出现了 t，向量场随 t 变化。{evidence}采样场是 t = {t} 时刻的快照。平衡点与线性化稳定性分析是针对自治系统的工具，对随时间变化的向量场本工具不做这项分析，因此没有给出。",
      timeDependentTrajectory: "这是非自治系统：右端出现了 t，向量场随 t 变化。{evidence}{traced}从同一点在另一个时刻出发会得到不同的曲线。",
      secondOrderReduced: "二阶方程 {equation}：令 v = x'，则 x' = v，v' = {g}。",
      timeDependenceMeasured: "在观察范围内取若干时刻采样，向量场的最大相对变化为 {deviation}。",
      timeDependenceNoChange: "在观察范围内取若干时刻采样时没有测到变化（含 t 的项可能在这些时刻恰好为零或相互抵消），但 t 确实出现在方程中，因此仍按非自治系统处理。",
      timeDependenceDomainMoves: "向量场在部分采样时刻有定义、在其他时刻无定义：它的定义域随 t 变化。",
      timeDependenceUntested: "向量场在所有采样时刻都无法计算，因此无法测量它随 t 的变化幅度。",
      underflowPlateau: "注意：在观察范围的一部分区域里，方程右端的值小于计算机能表示的最小数，计算结果恰好为 0；这些点并不是平衡点，因此没有列出。",
      constantSolutionProbes: "这条线只在 {n} 个 t 值上得到检验（共尝试 {total} 个）：方程只在这些 t 处有定义。",
      constantSolutionPlateau: "在 |y − {y}| < {w} 上，右端低于最小可表示的数、计算结果恰为 0；这个常数解取该区间的中心，右端从两侧连续地趋于它。",
      zeroPlateau: "在这个范围的一部分上，右端的计算结果恰为 0（那里它恒为 0，或低于最小可表示的数）；那里不声称任何常数解。",
      scanResolution: "扫描分辨率为 Δy = {dy}；间距小于它的常数解可能被合并或漏掉。",
      fractionalPowerHint: "提示：这里负数的分数次幂没有定义，例如 y^(2/3) 在 y < 0 时；要取实数分支，请写 abs(y)^(2/3) 或 sign(y)*abs(y)^p。",
      noConstantAllZero: "在观察范围内没有找到常数解：右端在每个采样点的计算结果都恰为 0（那里它恒为 0，或低于最小可表示的数）或无定义，因此常数解和方程是否自治都无法检验。",
      formsExcludedLine: "按定义排除的形式（括号内为原因）：{list}。",
      tracedBoth: "曲线从 t = {t0} 出发：正向部分是 t > {t0} 时的解，逆向部分是 t < {t0} 时的解。",
      tracedForward: "曲线从 t = {t0} 出发并正向积分，因此它是 t > {t0} 时的解。",
      tracedBackward: "曲线从 t = {t0} 出发并逆向积分，因此它是 t < {t0} 时的解。",
      identicallyZero: "右端恒等于 0：每一条水平线 y = c 都是常数解，方向场是平的。",
      queryHeaderFirst: "方程 {equation} 经过 (t, y) = ({t0}, {y0}) 的解，求 {target}。",
      queryHeaderSystem: "系统 x' = {f}，y' = {g} 满足 (x({t0}), y({t0})) = {start} 的解，求 {target}。",
      queryTargetT: "t = {value}",
      queryTargetX: "x = {value}",
      queryTargetY: "y = {value}",
      queryHitFirst: "t = {t}，y = {y}（±{error}）",
      queryHitSystem: "t = {t}：(x, y) = ({x}, {y})（±{error}）",
      queryAccuracy: "以上是数值解的取值与穿越点：精度来自数值积分本身（每步相对误差约 1e-6），括号里的 ± 是估计值而不是严格上界；越过目标的位置是沿数值解重新积分求出的，不是在折线上线性插值。",
      queryNotReached: "在积分的时间范围内没有到达目标：两个方向的数值解都没有穿过它。下面列出每个方向积到了哪里、为什么停下。",
      queryStoppedBefore: "无法把解一直跟到目标时刻：积分在此之前就停止了（见下面的停止原因）。如果停止原因是「积分到指定时间结束」，说明积分的时间范围在到达目标前先用完了。",
      queryMoreBeyond: "同一方向出现了三次或更多穿越，看起来是周期性的：在积分范围之外可能还有更多穿越点。",
      queryTargetIsStart: "目标就是出发点本身。",
      queryLeg: "{direction}：积到 t = {tEnd}，终点 {end}，{status}。",
      stoppedNonAutonomous: "在该时刻速度降到接近零（低于起始速度的 1e-8）后停止；这是非自治系统，这里不是平衡点：向量场在这一点会随 t 变化",
      refineCapped: "平衡点搜索达到了它能细分的区域数上限：有些向量场变号的区域没有搜索，可能漏掉平衡点。",
      secondOrderHeader: "相平面：横轴 x ∈ [{xMin}, {xMax}]，纵轴 x' ∈ [{xpMin}, {xpMax}]。",
      timeDependentSecond: "这是非自治方程：方程含 t（上面 v' = … 的右端含 t），相平面里的方向场随 t 变化。{evidence}图上画的是 t = {t} 时刻的快照。平衡点（即常数解 x ≡ c，物体静止）与线性化稳定性只对自治方程有定义，因此这里不给出。",
      pointSecond: "(x, x') = {point}",
      queryHeaderSecond: "方程 {equation}，初值 x({t0}) = {x0}、x'({t0}) = {xp0}，求 {target}。",
      queryTargetXp: "x' = {value}",
      queryHitSecond: "t = {t}：(x, x') = ({x}, {y})（±{error}）",
      queryLegFirst: "{direction}：积到 t = {t}，终点 (t, y) = {end}，{status}。",
      queryLegDiff: "{side}：终点 (t, y) = {end}，{status}。",
      sideOne: "一侧",
      sideOther: "另一侧",
      completedDiff: "沿曲线走完了指定的跨度（微分形式没有时间：这里的跨度是曲线自己的参数）",
      maxStepsDiff: "在走完指定跨度前停止（步数或步长耗尽），解仍然有界",
      reachedSingularDiff: "趋近一个 M = N = 0 的点（方向场在那里无定义）后停止",
      queryMoreBeyondDiff: "起点的同一侧出现了三次或更多穿越，看起来是周期性的：在积分范围之外可能还有更多穿越点。",
      equilibriaSecondNote: "相平面里的平衡点都在横轴上，(x, x') = (c, 0)：每一个就是常数解 x ≡ c，物体停在 x = c 不动。",
      blewUpDiff: "曲线在指定跨度内跑向无穷远（离开了有限范围），在最后一个有限点停止",
      queryNotReachedDiff: "在沿曲线走过的跨度内没有到达目标：起点两侧的数值解都没有穿过它。下面列出每一侧走到了哪里、为什么停下。",
      stabilityReadingDiff: "微分形式本身没有方向：上面的「趋向」「离开」是按 t 增大的方向读的，来自这条线两侧 dy/dt = −M/N 的符号（N ≠ 0 的地方）。",
      queryStoppedBeforeTool: "请加大 tSpan。",
      reachedEquilibriumSecond: "趋近一个平衡点 (x, x') = (c, 0) 后停止（x' 和 x'' 都降到起始值的 1e-8 以下）",
      blewUpSecond: "x 或 x' 在有限时间内发散（离开了有限范围），在最后一个有限点停止",
      stoppedNonAutonomousSecond: "在该时刻 x' 和 x'' 都降到接近零（低于起始值的 1e-8）后停止；这是非自治方程，这里不是平衡点：方程随 t 变化",
      timeDependentTrajectorySecond: "这是非自治方程：方程含 t，相平面里的方向场随 t 变化。{evidence}{traced}从同一个 (x, x') 在另一个时刻出发会得到不同的曲线。",
      blewUpFirst: "y 在有限的 t 处发散（离开了有限范围），在最后一个有限点停止",
      timeError: "（±{error}）",
      withParams: "{text}，其中 {list}",
      paramsLine: "参数取值：{list}。",
    },
    ui: {
      title: "向量场 / 相图",
      tagline: "斜率场、相图、平衡点。",
      help: "使用说明",
      details: "详情",
      presets: "预设：",
      type: "类型",
      typeSystem: "二维系统 x' = f, y' = g",
      typeExplicit: "一阶方程 dy/dt = g(t, y)",
      typeDifferential: "一阶方程 M dt + N dy = 0",
      fLabel: "x' = f(x, y)",
      gLabel: "y' = g(x, y)",
      gExplicitLabel: "dy/dt = g(t, y)",
      mLabel: "M(t, y)",
      nLabel: "N(t, y)",
      xMin: "x 最小",
      xMax: "x 最大",
      yMin: "y 最小",
      yMax: "y 最大",
      density: "网格密度",
      arrowLength: "箭头",
      arrowUnit: "等长",
      arrowScaled: "按模长",
      clearTrajectories: "清除轨线（{count} 条）",
      syntaxHint: "语法：乘号要写出来（x*y，不是 xy），幂用 ^，函数 sin cos exp log sqrt abs 等，常数 pi、e。",
      fixErrorHint: "修正上面的错误后会重新绘图",
      singularNote: "向量场在 {count} 个采样点上无定义或无穷大（画成灰色小圆环）。",
      equilibriaHeading: "平衡点",
      constantSolutionsHeading: "常数解",
      singularHeading: "方向场奇点（M = N = 0）",
      formsHeading: "方程类型（数值探测，不是证明）",
      implicitHeading: "隐式解 F(t, y) = C（紫色曲线）",
      lastTrajectory: "最近一条轨线：",
      toward: "到 t = {t}，{status}",
      language: "语言",
      interactionHint: "悬停预览经过该点的曲线 · 点击固定 · 点击已固定的曲线可删除 · 滚轮缩放 · 拖动平移 · 双击复位",
      hoverUndefined: "此处靠近方向场奇点，方向无定义",
      connectedWaiting: "已连接，等待工具调用…",
      computing: "计算中…",
      connected: "已连接",
      notConnected: "未连接到 Claude",
      notRenderedByHost: "请在使用了向量场工具的 Claude 对话中打开这张图。",
      localComputeUnavailable: "这张图在此处无法重新计算，缩放、平移和悬停已关闭；显示的曲线和数值仍然正确。",
      rangeError: "范围必须是四个有限的数字。",
      xRangeError: "{hv} 范围无效：左端 {min} 必须小于右端 {max}。",
      yRangeError: "{vv} 范围无效：下端 {min} 必须小于上端 {max}。",
      exprError: "表达式「{expr}」有问题：{message}",
      featuresBox: "以下结果按 {hv} ∈ [{xMin}, {xMax}]，{vv} ∈ [{yMin}, {yMax}] 计算",
      featuresBoxDetail: "复位时这是输入范围，缩放或平移后是可见范围。平衡点只在这个范围内扫描；结论依赖于所考察的范围。",
      leftFarBox: "跑到输入范围的 20 倍以外后停止",
      tMin: "t 最小",
      tMax: "t 最大",
      syntaxHintFirstOrder: "语法：变量只有 t（自变量）和 y，写 x 会被拒绝；只输入方程右端，不要写「dy/dt =」。乘号要写出来（t*y，不是 ty），幂用 ^，函数 sin cos exp log sqrt abs 等，常数 pi、e。",
      xInFirstOrder: "一阶方程的自变量是 t（dy/dt = g(t, y)），请把 x 写成 t。",
      lhsInExpression: "只需输入方程的右端，「dy/dt =」这一部分是默认的。",
      equalScale: "等比",
      equalScaleDetailFirst: "t 与 y 每单位像素相同，图上一条线段或解曲线的倾角就是它的真实斜率 dy/dt；为此显示范围会向一个方向扩大以填满画布。取消勾选后输入范围填满画布，两个方向的比例不同，图上的角度不再是真实斜率。",
      equalScaleDetailSystem: "x 与 y 每单位像素相同，图上箭头和轨线的方向就是它们在相平面里的真实方向（沿轨线的斜率是 dy/dx，不是随时间变化的速率）；为此显示范围会向一个方向扩大以填满画布。取消勾选后输入范围填满画布，两个方向的比例不同，图上的方向不再是真实方向。",
      equalScaleDetailSecond: "x 与 x' 每单位像素相同，相平面里箭头和轨线的方向按真实比例画出（沿轨线的斜率是 dx'/dx，是速度变化与位置变化之比，不是随时间的变化率）；为此显示范围会向一个方向扩大以填满画布。取消勾选后输入范围填满画布，两个方向的比例不同，图上的方向不再是真实方向。",
      equalScaleWarningFirst: "横纵比例不同，图上曲线的倾角不是真实斜率 dy/dt。",
      equalScaleWarningPlane: "横纵比例不同，图上箭头和轨线的方向不是相平面里的真实方向。",
      shownRangeEqual: "{hv} ∈ [{xMin}, {xMax}]，{vv} ∈ [{yMin}, {yMax}]（等比）",
      shownRangeFilled: "{hv} ∈ [{xMin}, {xMax}]，{vv} ∈ [{yMin}, {yMax}]（填满）",
      lastSolution: "最近一条解曲线：",
      clearSolutions: "清除解曲线（{count} 条）",
      querySolutionCurve: "解曲线（{names}）",
      queryNoSolution: "还没有固定的解曲线：先点击图片或添加初值。",
      clickToRemoveSolution: "点击删除这条解曲线",
      holdToRemoveSolution: "长按删除这条解曲线",
      lhsInExpressionSystem: "只需输入方程的右端，「x' =」「y' =」这一部分是默认的。",
      towardT: "到 t = {t}，{status}",
      trajectorySides: "一侧：{first}；另一侧：{second}",
      equilibriaTruncated: "平衡点数量超过上限 {max}，只列出前 {max} 个（按 x 坐标排序）；是否构成连续平衡点集是根据全部找到的点判断的，不只是列出的这些。",
      singularitiesTruncated: "方向场奇点数量超过上限 {max}，只列出前 {max} 个（按 t 坐标排序）；是否构成连续奇点集是根据全部找到的点判断的，不只是列出的这些。",
      nonUniqueTrajectory: "这条数值解经过了一个唯一性不成立的点：它只是经过该点的无穷多条解中的一条。积分器沿着其中一条走下去（通常是常数解），无法显示其他的解。",
      timeDependentNote: "这是非自治系统：右端出现了 t，向量场随 t 变化，图上显示的是 t = {t} 时刻的快照。平衡点与线性化稳定性分析是针对自治系统的工具，对随时间变化的向量场这里不做这项分析。悬停和点击得到的轨线从 t = {t} 出发。",
      timeDependentShort: "非自治系统：t = {t} 时刻的快照，不做平衡点分析",
      snapshotT: "快照时刻 t",
      typeSecond: "二阶方程 x'' = F(t, x, x')",
      secondOrderLabel: "x'' = F(t, x, x')，或写成完整方程，例如 x'' + 0.5*x' + x = 0",
      secondOrderReduced: "令 v = x'，则 x' = v，v' = {g}。横轴是 x（位置），纵轴是 x'（速度）。",
      syntaxHintSecondOrder: "语法：t 是自变量，未知函数是 x(t)，导数用直引号写成 x' 和 x''（x' 也可写成 v）；右端可以含 t，例如 x'' = -x + cos(t)。写完整方程（x'' + 0.5*x' + x = 0）或只写 x'' = F 的右端 F。y 在这里没有含义，会被拒绝。x'' 必须线性出现；这一点以及 x'' 的系数不为零，是在观察范围内的采样点和原点附近几个固定点上、若干时刻上数值检验的，只在采样点之外才出现的项（例如只在范围外生效的分段 x''^2 项）检查不到。乘号要写出来（x*x'，不是 xx'），幂用 ^，函数 sin cos exp log sqrt abs 等，常数 pi、e。",
      singularitiesContinuum: "找到的方向场奇点排成一条线或一条曲线：方向很可能在整条曲线上都无定义，而不只是在孤立的点上；列表只给出其中的代表点。",
      secondOrderNotAffine: "x'' 必须线性出现，例如 x'' + 0.5*x' + x = 0 或 x'' = -sin(x)；x''^2、sin(x'') 之类无法降阶。",
      secondOrderZeroCoefficient: "x'' 的系数为零（至少在部分采样点和时刻上），方程无法解出 x''。请检查 x'' 是否真的出现，以及它的系数是否恒不为零。",
      secondOrderNoEquation: "请写成带 = 的方程（x'' + x = 0），或只写 x'' = F 的右端 F。",
      secondOrderDoubleEquals: "方程两边之间只用一个「=」（== 是比较运算）。",
      secondOrderTooManyEquals: "方程必须恰好包含一个「=」。",
      secondOrderOtherPrime: "只有未知函数 x 可以带撇号：x' 表示 dx/dt，x'' 表示二阶导数。未知函数是 x，t 是自变量。",
      secondOrderHigherDerivative: "只支持一阶和二阶导数 x' 与 x''；x''' 及更高阶导数无法降阶为平面系统。",
      secondOrderPlaceholderTyped: "「xd」「xdd」不是这个问题里的符号：x 的导数写成 x'，二阶导数写成 x''（常数请换一个名字）。",
      secondOrderUndefinedAtSamples: "方程在大多数用于检验的采样点上无定义（不是有限数），无法安全地降阶。",
      secondOrderUnknownSymbol: "未知符号「{name}」。未知函数是 x，它的导数是 x'（dx/dt，也可写成 v），二阶导数是 x''；t 是自变量。允许的符号：t、x、x'、x''、pi、e。",
      secondOrderYSymbol: "二阶方程的变量是 t（自变量）、x 和 x'（dx/dt，也可写成 v）；y 在这里没有含义。请把 x 的导数写成 x'。",
      xpMin: "x' 最小",
      xpMax: "x' 最大",
      snapshotTSecond: "t₀（快照时刻；初值和解曲线从这一时刻出发）",
      queryHitSecond: "t = {t}，x = {x}，x' = {y}（±{error}）",
      timeDependentNoteSecond: "这是非自治方程：右端 F 含 t，相平面里的方向场随 t 变化，图上显示的是 t = {t} 时刻的快照。平衡点（即常数解 x ≡ c，物体静止）与线性化稳定性只对自治方程有定义，这里不做这项分析。悬停和点击得到的解曲线从 t = {t} 出发。",
      timeDependentShortSecond: "非自治方程：t = {t} 时刻的快照，不做平衡点分析",
      addTrajectory: "添加轨线",
      queryHeaderAt: "从 t = {t0} 时刻经过 {start} 的解，求 {target}：",
      initialValueSecondAutonomous: "初值（t₀ = 0）",
      secondOrderInternal: "工具无法可靠地把这个方程降阶（降阶结果没有通过自检）。请试着写成 x'' = F 的形式，或反馈这个方程。",
      urlQueryTooLong: "链接过长，全部参数已忽略，使用默认值。",
      featuresBoxDetailFirst: "复位时这是输入范围，缩放或平移后是可见范围。常数解和方程类型都只在这个范围内扫描；结论依赖于所考察的范围。",
      featuresBoxDetailSecond: "复位时这是输入范围，缩放或平移后是可见范围。平衡点（即常数解 x ≡ c）只在这个范围内扫描；结论依赖于所考察的范围。",
      view: "视图",
      viewPhase: "相平面",
      viewTime: "解的图像",
      viewBoth: "两张一起",
      captionPhaseSecond: "相平面 — 横轴 x，纵轴 x'（速度）",
      captionPhaseSystem: "相平面 — 横轴 x，纵轴 y",
      captionGraphOne: "解的图像 — 横轴 t，纵轴 {name}",
      captionGraphTwo: "解的图像 — 横轴 t，纵轴 {first} 与 {second}",
      graphNoClick: "添加曲线请用左栏的「初值」，或在相平面上点击；在这张图上点一下定不了初值（还缺 {vv}）。",
      graphNoClickWidget: "在相平面上点击添加曲线；在这张图上点一下定不了初值（还缺 {vv}）。",
      timeSeriesEmptyWidget: "还没有曲线：在相平面上点击一处，这里就画出解随 t 的变化。",
      timeFrom: "t 起",
      timeTo: "t 止",
      showVelocity: "同时画 x'(t)",
      timeSeriesScaleNote: "解的图像：横轴是 t，纵轴是解的值，两轴单位不同，这一张永远不等比。",
      timeSeriesEmpty: "还没有曲线：在左栏「初值」里添加一条，或在相平面上点击，这里就画出解随 t 的变化。",
      timeSeriesSpanNote: "曲线最多算到 t ∈ [{from}, {to}]（从 t₀ 向前、向后各至多 {span} 个时间单位）；这段之外图中是空白，不是解为零。",
      shownTimeRange: "t ∈ [{tMin}, {tMax}]，{names} ∈ [{vMin}, {vMax}]（解的图像）",
      exportTimeRange: "t ∈ [{tMin}, {tMax}]，{names} ∈ [{vMin}, {vMax}]",
      timeRangeError: "t 范围无效：起点必须是小于终点的数。图中仍用上一个有效范围。",
      trajectoryCap: "已保留 {max} 条曲线（上限）：再添加前请点击一条删除它，或清除。",
      trajectoryCapHint: "已达 {max} 条上限：点击已有曲线可删除。",
      clearOwn: "清除我添加的曲线（{count} 条）",
      reportProblem: "报告问题",
      reportTitle: "问题报告",
      reportPage: "页面：{url}",
      reportBrowser: "浏览器：{ua}",
      reportDid: "我做了什么：",
      reportExpected: "我期望看到：",
      reportSaw: "实际看到：",
      copyLink: "复制链接",
      copied: "已复制",
      copyLinkFallback: "无法访问剪贴板，请手动复制下面的链接：",
      urlProblems: "链接里的这些参数无效，已忽略并使用默认值：{list}。",
      urlReasonQueryTooLong: "链接过长，全部参数已忽略",
      urlReasonTooLong: "表达式超过 200 个字符",
      urlReasonInvalidExpression: "表达式无法解析",
      urlReasonNotANumber: "不是数字",
      urlReasonNotInteger: "不是整数",
      urlReasonOutOfRange: "超出允许范围",
      urlReasonInvertedRange: "范围下限不小于上限",
      urlReasonTooNarrow: "范围太窄",
      urlReasonBadChoice: "不是允许的取值",
      urlReasonTooMany: "曲线起点超过 20 个，只保留前 20 个",
      urlReasonMalformedPair: "有格式错误的曲线起点，已跳过",
      urlReasonUnusedInMode: "当前方程类型不使用这个参数",
      urlReasonBadParamName: "不是合法的参数名（要以字母开头，只含字母、数字和下划线）",
      urlReasonReservedParamName: "这个名字已有含义（变量、常数或函数名），不能用作参数名",
      urlReasonDuplicateParam: "同一个参数给了两次，只用了第一次的值",
      params: "参数",
      paramsEmptyHint: "在方程里直接写一个字母（例如 k*y 里的 k），它就会出现在这里，值可以随时改。",
      // Round Z0: a second-order problem has no y, so its example is k*x.
      paramsEmptyHintSecond: "在方程里直接写一个字母（例如 k*x 里的 k），它就会出现在这里，值可以随时改。",
      paramAdd: "添加参数",
      paramRemove: "删除 {name}",
      paramName: "参数名",
      paramValue: "{name} 的值",
      paramPending: "{name} 是新出现的参数，先取 {value}。请填上你要的值。",
      paramLooksLikeProduct: "「{name}」被当作一个参数；如果想写乘积，请写 {product}。",
      paramStillUsed: "方程仍在使用 {name}，所以这一行保留。请先把 {name} 从方程里去掉。",
      paramNameEmpty: "请给参数起个名字（例如字母 k）。",
      paramNameInvalid: "「{name}」不是合法的名字：要以字母开头，只含字母、数字和下划线。",
      paramNameReserved: "「{name}」在这里已有含义（变量、pi 或 e 这样的常数、或函数名），不能用作参数名。请换一个名字。",
      paramNameReservedV: "在二阶方程里 v 表示 x'，不能用作参数名。请换一个名字。",
      paramNameTooLong: "名字太长了（最多 24 个字符）。",
      paramNameDuplicate: "上面已经有 {name} 了，这一行不起作用。",
      paramValueEmpty: "{name} 需要一个值。图上仍在用 {name} = {value}。",
      paramValueNotANumber: "{name} 的值不是数（请写 0.8 或 -2 这样的小数）。图上仍在用 {name} = {value}。",
      paramValueOutOfRange: "{name} 的值要在 -{max} 到 {max} 之间。图上仍在用 {name} = {value}。",
      paramsCap: "最多 {max} 个参数。",
      paramSlider: "显示滑块",
      paramSliderOf: "{name} 的滑块",
      sliderMin: "最小",
      sliderMax: "最大",
      sliderStep: "步长",
      sliderRangeNotANumber: "滑块的最小值、最大值和步长都要是数。滑块仍按 {from} 到 {to}、步长 {step} 工作。",
      sliderRangeOutOfRange: "滑块的范围要在 -{max} 到 {max} 之间。滑块仍按 {from} 到 {to}、步长 {step} 工作。",
      sliderRangeInverted: "最小值要小于最大值。滑块仍按 {from} 到 {to}、步长 {step} 工作。",
      sliderRangeBadStep: "步长要大于 0，且不超过最大值与最小值之差。滑块仍按 {from} 到 {to}、步长 {step} 工作。",
      sliderRangeTooManySteps: "步长太小了（整个范围最多 {steps} 步）。滑块仍按 {from} 到 {to}、步长 {step} 工作。",
      urlReasonSliderWithoutParam: "没有这个名字的参数",
      urlReasonBadStep: "步长要大于 0 且不超过范围的宽度",
      urlReasonTooManySteps: "步长太小（最多 10000 步）",
      aidsHeading: "在图上显示",
      aidNullclines: "零斜线",
      aidEigen: "特征值与特征方向",
      aidSeparatrices: "鞍点的分界线",
      aidsDetail: "零斜线：x' = 0（实线）和 y' = 0（虚线）两族曲线；它们的交点就是平衡点，所以一眼能看出平衡点为什么在那里。特征值与特征方向：在下面列出特征值和特征向量（常系数线性系统精确计算，其他系统在每个平衡点数值线性化）。实特征值：沿特征向量画一小段直线（稳定方向实线、箭头朝里；不稳定方向虚线、箭头朝外），线性系统还画出整条直线，因为整条直线都是解。复特征值：画出特征向量 ξ 的实部 Re ξ、虚部 Im ξ 两根细箭头和一段表示旋转方向的螺线或椭圆（只有线性系统的精确中心才画闭合椭圆）。鼠标靠近这些直线或分界线时会自动贴靠，按住 Alt 可以暂时不贴靠。分界线：从每个鞍点沿特征方向出发的四条曲线（稳定流形实线、不稳定流形虚线，粗黑线）；它们把相平面分成命运不同的区域——初值在分界线这一侧还是那一侧，解的去向完全不同。分界线是数值曲线：从离鞍点极近的一点沿线性化的方向出发积分得到。",
      aidsDetailSecond: "零斜线：x' = 0（实线）和 x'' = 0（虚线）两族曲线；它们的交点就是平衡点，所以一眼能看出平衡点为什么在那里。特征值与特征方向：在下面列出特征值和特征向量（常系数线性系统精确计算，其他系统在每个平衡点数值线性化）。实特征值：沿特征向量画一小段直线（稳定方向实线、箭头朝里；不稳定方向虚线、箭头朝外），线性系统还画出整条直线，因为整条直线都是解。复特征值：画出特征向量 ξ 的实部 Re ξ、虚部 Im ξ 两根细箭头和一段表示旋转方向的螺线或椭圆（只有线性系统的精确中心才画闭合椭圆）。鼠标靠近这些直线或分界线时会自动贴靠，按住 Alt 可以暂时不贴靠。分界线：从每个鞍点沿特征方向出发的四条曲线（稳定流形实线、不稳定流形虚线，粗黑线）；它们把相平面分成命运不同的区域——初值在分界线这一侧还是那一侧，解的去向完全不同。分界线是数值曲线：从离鞍点极近的一点沿线性化的方向出发积分得到。",
      aidsDetailFirst: "零斜线：dy/dt = 0 的曲线（微分形式是 M = 0 与 N = 0 两族）。解曲线穿过它时切线水平，也就是解的极大、极小点所在的位置；它上方和下方斜率的正负不同。",
      legendStableDirection: "稳定特征方向",
      legendUnstableDirection: "不稳定特征方向",
      legendSeparatrixStable: "分界线（稳定流形）",
      legendSeparatrixUnstable: "分界线（不稳定流形）",
      eigenDirectionStable: "稳定特征方向 {v}（λ = {l}）：这条直线上的解径直趋向该点。图上是实线，箭头朝里。",
      eigenDirectionUnstable: "不稳定特征方向 {v}（λ = {l}）：这条直线上的解径直离开该点。图上是虚线，箭头朝外。",
      eigenOne: "这是唯一的特征方向：重特征值却只有一个特征方向，这正是「退化结点」的定义特征。",
      eigenEvery: "这里每个方向都是特征方向（线性化是单位矩阵的倍数），所以不单独画出。",
      eigenComplex: "特征值是复数，没有实的特征方向：解绕着该点转，而不是沿某条直线进出。图上画的是特征向量 ξ 的实部 Re ξ、虚部 Im ξ 两根细箭头和一段线性化轨线，箭头表示旋转方向（只有线性系统的精确中心才画闭合椭圆）。",
      lectureMode: "讲课模式",
      lectureDetail: "投屏讲课用：位置保留，证据隐藏。平衡点的坐标和常数解的值照常显示（最多 3 位有效数字），特征值、迹与行列式、偏差、阈值、分辨率和范围行隐藏，文字放大；定性结论和每一条注意事项都保留，只是改成短句。每一行仍有 ⓘ，点开就是这一行的完整内容。切换不会重新计算，Claude 读到的内容也完全不变。",
      lectureJoin: " · ",
      lectureConstantSolution: "常数解 y = {y}：{stability}",
      lectureNotes: "关于这次搜索的说明（{count} 条）",
      lectureQueryFound: "已找到，标在图上（{count} 处）。",
      lectureMarked: "已标在图上（{count} 个）。",
      lectureImplicit: "隐式解已画成等值线。",
      lectureImplicitFailed: "势函数没有通过自检，所以没有画等值线。",
      lectureOtherForms: "其余类型：不一致、按定义排除或无法检验。",
      lectureNonUniqueCurve: "！有一条固定的曲线经过唯一性失效的点：它只是无穷多条解中的一条。",
      didYouMeanCall: "是不是想写 {call}？函数的自变量要加括号。",
      openFullPage: "在新窗口打开",
      equationSystem: "x' = {f}，y' = {g}",
      equationExplicit: "dy/dt = {g}",
      equationDifferential: "({M}) dt + ({N}) dy = 0",
      equationSecond: "{equation}",
      presetCustom: "自定义",
      secondOrderImplicitProduct: "「{name}」缺少乘号；乘号要写出来，例如 x*x'' 或 t*x''。",
      downloadPng: "下载 PNG",
      downloadFailed: "生成图片失败，请重试。",
      exportRange: "{hv} ∈ [{xMin}, {xMax}]，{vv} ∈ [{yMin}, {yMax}]",
      exportSnapshot: "t = {t}",
      exportEntered: "输入范围 {range}",
      exportShown: "显示范围 {range}",
      interactionHintTouch: "轻点预览经过该点的曲线 · 长按固定 · 长按已固定的曲线可删除 · 双指缩放 · 拖动平移 · 双击复位",
      clickToRemove: "点击删除这条轨线",
      holdToRemove: "长按删除这条轨线",
      undo: "撤销",
      initialValue: "初值",
      addSolution: "添加解曲线",
      initialValueEmpty: "请填写 {name}。",
      initialValueNotANumber: "{name} 必须是一个数（例如 -1、0.5、1e-3）。",
      initialValueOutOfRange: "{name} 的绝对值不能超过 {max}。",
      querySolution: "查询解曲线上的点",
      queryTrajectory: "轨线（{names}）",
      queryNoTrajectory: "还没有固定的轨线：先点击图片或添加初值。",
      queryCondition: "条件",
      queryRun: "查询",
      queryHeader: "经过 {start} 的解，求 {target}：",
      queryHitFirst: "t = {t}，y = {y}（±{error}）",
      queryHitSystem: "t = {t}，x = {x}，y = {y}（±{error}）",
      queryTimeError: "（±{error}）",
      queryTooLong: "查询耗时过长，已中止：请换一个更简单的方程或更小的范围。",
    },
    series: {
      legend: "幂级数与解的公式",
      kindAria: "显示内容",
      kindOff: "关闭",
      kindSeries: "幂级数",
      kindFormula: "解的公式",
      kindHint: "把方程一步步写出来：在某一点处展开成幂级数；或者在常系数时，拆成齐次解与特解两部分。",
      center: "展开点 t =",
      centerFormula: "初值所在的时刻 t =",
      terms: "展开到 {power} 次",
      termsAria: "显示的最高次数",
      initialValues: "该处的初值",
      initialAt: "{name}({t0})",
      sliderOf: "{name} 的滑块",
      numberProblem: "{field}：请填一个数。",
      unavailableMode: "只适用于一阶方程 dy/dt = g(t, y) 与二阶方程。",
      fixEquationFirst: "方程暂时无法计算；图上方的提示说明了原因。",
      chartSeriesBoth: "部分和（虚线）与同一初值的数值解（实线）。",
      chartSeriesOnly: "部分和（虚线）；这里画不出数值解。",
      chartNumericalOnly: "同一初值的数值解（实线）；部分和在这里落在图外。",
      chartBand: "阴影带是保证收敛的区间。",
      chartFormula: "解 {u}（实线）及其两部分 {uh}（虚线）与 {up}（点线）。",
      legendNumerical: "数值解",
      legendPartialSum: "到 {power} 的部分和",
      legendBand: "保证收敛",
      failNonlinear: "这个方法只适用于线性方程，而 {fragment} 关于 {u} 不是线性的。",
      failUnsupportedFunction: "{fragment} 在这里无法展开：能处理的 t 的函数只有多项式，以及自变量为一次式 a·t + b 的 e、sin、cos、sinh、cosh。",
      failNonIntegerPower: "{fragment}：这里只能处理 t 的整数次幂。",
      failPiecewise: "{fragment}：这里不能处理分段定义或比较。",
      failDivision: "{fragment}：这里不能处理除以一个不是 t 的多项式的式子。",
      failDivisionByZero: "{fragment} 除以了零。",
      failNotFinite: "{fragment} 不是有限的数。",
      failTooComplex: "{fragment} 太大，这里无法展开（次数超过 {max}，或指数项太多）。",
      failTooManyDigits: "{fragment} 的精确数字太长（超过约 1200 位），这里无法精确计算。",
      seriesNotPolynomialCoefficient: "这里的幂级数方法要求系数是 t 的多项式；{d} 的系数是 {P}。",
      seriesNotPolynomialRhs: "这里的幂级数方法要求右端是 t 的多项式；这里右端是 {G}。",
      formulaNotConstant: "解的公式要求常系数；{d} 的系数是 {P}，它随 t 变化。这类方程可以改用幂级数方法。",
      approximateNote: "π、e 或函数值是按 16 位小数代入的，所以下面的分数对这个小数是精确的，对真实值则是近似。",
      roundedNote: "超过 16 位的分数以 6 位有效数字的小数显示。",
      digitsCap: "精确分数超过了大约 1200 位，所以只算到 {power}。",
      tooExpensive: "这个展开在这里算起来太费时（精确分数增长得太快）；试试展开点 t = 0，或者更简单的方程。",
      seriesTitle: "在 t = {t0} 处的幂级数解",
      stepEquation: "方程",
      linearForm: "写成线性方程：{equation}",
      cleared: "（两边同乘 {den} 以去掉分母）",
      cancelledFactor: "（每一项都有公因式 {g}，已约去；它的零点不是方程的奇点）",
      cancelledFactorPlain: "（每一项都有公因式 {g}，已约去）",
      stepOrdinary: "常点",
      stepSingular: "奇点",
      ordinaryConstant: "{d} 的系数是常数 {P} ≠ 0，所以每个 t 都是常点。",
      ordinaryAt: "{d} 的系数是 {P}，在 t = {t0} 处等于 {value} ≠ 0，所以 t = {t0} 是常点。",
      shifted: "按 {s} 的幂重写：{list}。",
      stepAnsatz: "设幂级数解",
      ansatz: "{u}(t) = {sum}，其中系数 {an} 待定。",
      derivatives: "逐项求导：{list}。",
      stepSubstitute: "代入并平移指标",
      substituteIntro: "方程的每一项都化成一个和式。平移指标，使每个和式都含 {power}（{k} 是平移前的指标）：",
      stepCollect: "合并 {power} 的系数",
      collectAll: "每个和式都从 {n} = 0 开始，所以对每个 {n} ≥ 0：",
      collectSeparately: "各和式起始的 {n} 不同，所以前几个 {n} 单独处理：",
      lowLine: "{n} = {value}：{equation}，所以 {solved}。",
      lowLineDirect: "{n} = {value}：{equation}。",
      generalLine: "{n} ≥ {from}：{equation}。",
      stepRecurrence: "递推公式",
      recurrence: "{formula}，{n} ≥ {from}。",
      freeCoefficients2: "{a0} 与 {a1} 可以任意取，递推公式随后确定其余所有系数。",
      freeCoefficients1: "{a0} 可以任意取，递推公式随后确定其余所有系数。",
      stepCoefficients: "前几个系数",
      stepSplit: "把级数拆开",
      split2: "把含 {a0} 的项与含 {a1} 的项分开：{split}，其中",
      split1: "提出 {a0}：{split}，其中",
      polynomialNote: "{name} 是多项式：递推公式使 {power} 之后的系数都为零。",
      particularNote: "{name} 是右端 {G} 带来的部分。",
      initialMeaning2: "{a0} = {u}({t0})，{a1} = {up}({t0})：正是两个初值。",
      initialMeaning1: "{a0} = {u}({t0})：正是初值。",
      shownThrough: "显示到 {power}；省略号代表更高次的项。",
      stepRadius: "收敛范围",
      radiusInfinite: "方程没有奇点（{d} 的系数约去公因式后没有零点），所以级数对所有 t 都收敛。",
      radiusFinite: "最近的奇点（{d} 的系数的零点）是 {points}，到展开点的距离为 {rho}，所以级数至少在 {interval} 上收敛。",
      radiusNote: "实际收敛范围可能更大；定理保证的是这一段。",
      radiusBound: "有些奇点（{d} 的系数的零点）无法精确定位；但可以证明它们离展开点都不小于 {rho}，所以级数至少在 {interval} 上收敛。",
      frobeniusRadiusBound: "有些别的奇点无法精确定位；但它们离展开点都不小于 {rho}，所以这些级数至少在 0 < {interval} 上收敛。",
      stepInitial: "代入所选初值",
      initialLine: "{conditions}：{u}(t) = {series}",
      singularTitle: "t = {t0} 是奇点",
      singularLine: "{d} 的系数是 {P}，在 t = {t0} 处为 0，所以不能在 t = {t0} 处用普通的幂级数方法（换一个使这个系数不为 0 的展开点就可以用）。",
      regularSingular: "t = {t0} 是正则奇点，可以用 Frobenius 方法：{u}(t) = {sum}，指数 {r} 是指标方程 {indicial} = 0 的根：{roots}。",
      irregularSingular: "t = {t0} 是非正则奇点：幂级数方法与 Frobenius 方法在那里都不适用。",
      stepFrobenius: "Frobenius 级数",
      frobeniusAnsatz: "设 {u}(t) = {sum}，其中 {a0} ≠ 0，并取 {a0} = 1。",
      frobeniusRoot: "取 {r} = {root}：{equation}，{n} ≥ 1，所以 {recurrence}。",
      frobeniusFree: "在 {n} = {index} 处 {an} 的系数为 0，右边也为 0，所以 {aN} 可以任取；取 {aN} = 0。",
      frobeniusSecondSeries: "两个根之差不是整数，所以第二个根给出另一个独立的级数解：",
      frobeniusSecondLucky: "两个根相差整数 {gap}，但第二个根仍然给出一个级数解：",
      frobeniusLogEqual: "两个指标根相等，所以第二个解含有 {log} 这一项；本工具不展开它。",
      frobeniusLogInteger: "两个指标根相差整数 {gap}，较小根的递推在 {n} = {gap} 处无法继续，所以第二个解含有 {log}（乘一个常数）这一项；本工具不展开它。",
      frobeniusUndecided: "两个指标根相差整数 {gap}；第二个解要不要对数项，要算到 {n} = {gap} 才能确定，这超出了这里能算的范围，所以不展开。",
      frobeniusRadius: "这些级数至少在 0 < {interval} 上收敛，直到最近的另一个奇点 {points}。",
      frobeniusRadiusInfinite: "没有别的奇点，所以这些级数对每个 t ≠ {t0} 都收敛。",
      frobeniusForcing: "方程有非零右端；本工具只为齐次方程展开 Frobenius 级数。",
      frobeniusNotRational: "指标根不是有理数，所以本工具不展开 Frobenius 级数。",
      formulaTitle: "解的公式：{split}",
      stepSplitF: "把解拆成两部分",
      splitIntro: "{uh} 满足齐次方程 {homogeneous}，{up} 是原方程的一个特解；于是 {u} = {uh} + {up}。",
      homogeneousOnly: "右端为 0：方程是齐次的，{u} = {uh}。",
      stepCharacteristic: "特征方程",
      characteristic: "设 {u} = {trial}，代入得 {chi} = 0。",
      discriminant: "判别式 Δ = {expr} = {value}。",
      casePositive: "Δ > 0，两个不同的实根：{roots}。",
      caseZero: "Δ = 0，一个二重实根：{roots}。",
      caseNegative: "Δ < 0，一对共轭复根：{roots}。",
      singleRoot: "一个根：{roots}。",
      stepHomogeneous: "齐次解",
      homogeneous: "{uh}(t) = {form}，{constants} 是任意常数。",
      homogeneous1: "{uh}(t) = {form}，{constants} 是任意常数。",
      behaviorDecay: "所有根的实部都为负，所以随着 t 增大 {uh} → 0。",
      behaviorGrow: "有根的实部为正，所以除非对应的常数为 0，{uh} 会无界增长。",
      behaviorOscillate: "两个根都是纯虚数，所以 {uh} 以不变的振幅振荡，周期为 {period}。",
      behaviorLinear: "0 是二重根，所以 {uh} 是 t 的一次函数。",
      behaviorConstant: "有一个根为 0，所以常数满足齐次方程，{uh} 不趋于 0。",
      dampingUndamped: "看作弹簧振子（质量与劲度为正，没有阻尼项）：无阻尼，会一直振荡。",
      dampingUnder: "看作弹簧振子（质量、阻尼、劲度都为正）：欠阻尼，一边振荡一边衰减。",
      dampingCritical: "看作弹簧振子（质量、阻尼、劲度都为正）：临界阻尼，不振荡，并以不振荡运动中最快的方式回到平衡。",
      dampingOver: "看作弹簧振子（质量、阻尼、劲度都为正）：过阻尼，不振荡地回到平衡。",
      stepParticular: "特解（待定系数法）",
      particularTry: "对右端的项 {term}，设 {trial}{unknowns}",
      trialCoefficients: "（{names} 为待定系数）。",
      trialCoefficient: "（{names} 为待定系数）。",
      resonance: "{mu} 是特征方程的{multiplicity}，所以试探解要乘上 {factor}：这就是共振。",
      multiplicity1: "单根",
      multiplicity2: "二重根",
      particularFound: "代入并比较系数：{up}(t) = {value}。",
      superposition: "由叠加原理，{up} = {sum}。",
      checkResidualFailed: "核对未通过：把 {up} 代回方程，没有恰好得到右端。请报告这个方程。",
      checkExactOnly: "核对：把 {up} 代回方程恰好得到右端，常数也重现了初值。",
      formulaNearResonance: "以 16 位小数代入的外力频率（π、√2，或位数超过浮点数能保存的数）与某个固有频率在舍入误差内相等：对这个小数的精确公式，系数大到 10¹⁵ 左右，没有意义。如果两个频率本来就该相等，这就是共振（试探解要乘 t）；本工具只能对有理数频率精确写出。",
      formulaOverflow: "初值给在 t = {t0} 时，解的公式里的数超出了浮点数的范围；请选一个离 0 更近的时刻。",
      formulaOverflowFixed: "解的公式里的数超出了浮点数的范围（超过约 10³⁰⁸），这里无法计算。",
      chartCancellation: "公式的各项彼此相消，超出了浮点运算能画准的程度，所以图上画的是同一初值的数值解。",
      approximateLiteralNote: "某个输入的数位数超过了浮点数能保存的（或超出了它的范围），按最接近的浮点数读入，所以下面的分数对这个浮点数是精确的。",
      formulaRhsNotQuasiDivided: "解的公式要求右端由多项式、e^(a·t)、sin、cos 组成；把方程除以 {top} 的系数之后，右端是 {G}。",
      dividedExponential: "（每一项都除以了 {e}，它永远不为零）",
      preparedEquation: "{steps}后，方程是 {equation}。",
      prepCleared: "两边乘以 {den} 去掉分母",
      prepCommon: "约去每一项的公因式 {g}",
      prepDivided: "每一项除以 {e}（它永远不为零）",
      prepJoin: "、",
      failExponentTooLarge: "{fragment}：这里不支持超过 2⁵³（约 9·10¹⁵）的整数指数。",
      failInvalidArgument: "{fragment}：round 的小数位数必须是 0 到 15 的整数。",
      failNoSecondDerivative: "{fragment} 里 x'' 的系数恒为 0，所以这不是二阶方程。",
      centerName: "展开点 t",
      centerFormulaName: "初值所在的时刻 t",
      formulaRhsNotQuasi: "解的公式要求右端由多项式、e^(a·t)、sin、cos 组成；这里右端是 {G}。",
      formulaNotConstantNoSeries: "解的公式要求常系数；{d} 的系数是 {P}，它随 t 变化。",
      stepConstants: "由初值确定常数",
      constants: "由 {conditions} 得 {values}。",
      constantsApprox: "由 {conditions} 得 {values}（取 6 位有效数字；核对用的是未舍入的值）。",
      stepSolution: "解",
      steadyState: "长时间后 {uh} → 0，所以 {u}(t) ≈ {up}(t)：{up} 是稳态部分，{uh} 是暂态部分。",
      checkOk: "核对：把 {up} 代回方程恰好得到右端，常数重现了初值，并且在 {range} 上公式与数值解之差不超过 {deviation}。",
      checkFailed: "核对未通过：把 {up} 代回方程恰好得到右端，但在 {range} 上公式与数值解最多相差 {deviation}。请报告这个方程。",
      checkOkHomogeneous: "核对：公式的每一项都满足方程（它的指数是特征方程的根），常数重现了初值，并且在 {range} 上公式与数值解之差不超过 {deviation}。",
      checkFailedHomogeneous: "核对未通过：公式的每一项都满足方程，但在 {range} 上公式与数值解最多相差 {deviation}。请报告这个方程。",
      checkExactOnlyHomogeneous: "核对：公式的每一项都满足方程（它的指数是特征方程的根），常数也重现了初值。",
      checkUnresolvable: "核对：把 {up} 代回方程恰好得到右端，常数也重现了初值。这里不再和数值解比较：公式各项的大小可达解本身的 {ratio} 倍，彼此相消，单是舍入误差就可能接近核对的容差。",
      checkUnresolvableHomogeneous: "核对：公式的每一项都满足方程，常数也重现了初值。这里不再和数值解比较：公式各项的大小可达解本身的 {ratio} 倍，彼此相消，单是舍入误差就可能接近核对的容差。",
      formulaNearResonanceExponent: "以 16 位小数代入的右端指数（π、√2，或位数超过浮点数能保存的数）与特征方程的某个根在舍入误差内相等：对这个小数的精确公式，系数大到 10¹⁵ 左右，没有意义。如果两者本来就该相等，试探解要乘 t；本工具只能对有理数指数精确写出。",
      tooExpensiveFormula: "这个解的公式在这里算起来太费时（精确分数增长得太快）；试试更简单的右端。",
      budgetExceeded: "这里算起来太费时；试试更简单的方程。",
      formulaNotConstantDivided: "解的公式要求常系数；把方程除以 {top} 的系数之后，{d} 的系数是 {P}，它随 t 变化。这类方程可以改用幂级数方法。",
      formulaNotConstantDividedNoSeries: "解的公式要求常系数；把方程除以 {top} 的系数之后，{d} 的系数是 {P}，它随 t 变化。",
      roundedNoteDistinct: "超过 16 位的分数以 6 位有效数字的小数显示；指数和频率保留 {digits} 位，使不同的值看得出不同。",
    },
    eigen: {
      title: "特征值与特征向量",
      titleExact: "特征值与特征向量（常系数线性系统，精确计算）",
      titleNumeric: "特征值与特征向量（在每个平衡点线性化，数值计算）",
      stepMatrix: "写成矩阵形式",
      stepCharacteristic: "特征方程",
      stepEigenvalues: "特征值",
      stepEigenvectors: "特征向量",
      stepType: "平衡点的类型",
      stepSolution: "通解",
      stepAt: "平衡点 {point}",
      matrixForm: "系统写成 (x', y') = {A}·(x, y)，{A} = {matrix}",
      matrixFormAffine: "系统写成 (x', y') = {A}·(x, y) + {b}，{A} = {matrix}",
      matrixFormSecond: "令 v = x'，方程化为 (x', v') = {A}·(x, v)，{A} = {matrix}（画面的纵坐标就是 v = x'）",
      matrixFormSecondAffine: "令 v = x'，方程化为 (x', v') = {A}·(x, v) + {b}，{A} = {matrix}（画面的纵坐标就是 v = x'）",
      equilibriumOrigin: "平衡点：det {A} ≠ 0，令 x' = 0、y' = 0 只有零解，平衡点是原点 {point}。",
      equilibriumOriginSecond: "平衡点：det {A} ≠ 0，令 x' = 0、x'' = 0 只有零解，平衡点是 (x, x') = {point}。",
      equilibriumPoint: "平衡点：det {A} ≠ 0，令 x' = 0、y' = 0 解出唯一的平衡点 (x, y) = {point}。",
      equilibriumPointSecond: "平衡点：det {A} ≠ 0，令 x' = 0、x'' = 0 解出唯一的平衡点 (x, x') = {point}。",
      equilibriumConstant: "也就是常数解 x ≡ {c}。",
      equilibriumLine: "det {A} = 0：平衡点不是一个点，而是经过 {through}、方向为 {direction} 的一整条直线。",
      equilibriumLineSecond: "det {A} = 0：平衡点不是一个点，而是整条直线 x' = 0：每个常数都是方程的解。",
      equilibriumPlane: "{A} = 0 且常数项都是 0：每一个点都是平衡点。",
      equilibriumNone: "det {A} = 0，而 x' = 0、y' = 0 没有公共解：这个系统没有平衡点。",
      equilibriumNoneSecond: "det {A} = 0，而令 x' = 0、x'' = 0 后方程无解：没有常数解，也就没有平衡点。",
      characteristic: "det({A} − λ{I}) = {polynomial} = 0",
      traceDet: "tr {A} = {trace}，det {A} = {det}。",
      discriminant: "判别式 (tr {A})² − 4 det {A} = {disc}{sign}",
      discPositive: " > 0：两个不同的实特征值。",
      discNegative: " < 0：一对共轭复特征值。",
      discZero: "：一个二重特征值。",
      characteristicSecond: "这正是把 x = {exp} 代入方程得到的特征方程：特征值 λ 就是特征根。",
      discriminantName: "判别式",
      eigenvalueRepeated: "λ₁ = λ₂ = {l}",
      complexParts: "实部 α = {alpha}，虚部 β = {beta}。",
      eigenvectorOf: "λ{i} 的特征向量（解 ({A} − λ{i}{I})·ξ = 0）：ξ{i}{rel}{v}",
      eigenvectorOnly: "只有一个方向的特征向量：ξ{rel}{v}（这正是退化结点的特征）。",
      eigenvectorOnlyZero: "只有一个方向的特征向量：ξ{rel}{v}。",
      generalized: "广义特征向量 η 满足 ({A} − λ{I})·η = ξ：η{rel}{w}。",
      eigenvectorEvery: "{A} = λ{I}：每个非零向量都是特征向量。",
      eigenvectorComplex: "λ = α + βi 的特征向量：ξ{rel}{v}",
      complexReIm: "实部 Re ξ{rel}{re}，虚部 Im ξ{rel}{im}（ξ = Re ξ + i·Im ξ）。",
      typeSaddle: "det {A} < 0，两个特征值一正一负：鞍点。",
      typeNode: "det {A} > 0 且判别式 > 0，两个特征值同号：{kind}结点。",
      typeStar: "{A} = λ{I}：{kind}星形结点，从平衡点出发的每条射线都是轨线。",
      typeDegenerate: "二重特征值、只有一个特征方向：{kind}退化结点。",
      typeSpiral: "判别式 < 0 且 tr {A} ≠ 0：{kind}螺旋点，{sense}旋转。",
      typeCenter: "判别式 < 0 且 tr {A} = 0：特征值是纯虚数，这是中心，轨线是绕平衡点{sense}旋转的闭合椭圆。",
      typeCenterRounded: "判别式 < 0，按 16 位小数代入后 tr {A} = 0：这个近似系统的特征值是纯虚数，是中心；真实系统也可能是很弱的螺旋点（见下面的注意）。",
      typeZero: "det {A} = 0：有一个特征值是 0（非双曲）。",
      stable: "稳定",
      unstable: "不稳定",
      ccw: "逆时针",
      cw: "顺时针",
      solutionNoEquilibrium: "没有平衡点：解里会出现 t 的多项式项，这里不写通解。",
      solutionPlane: "{u} = ({c1}, {c2})：每个解都是常数。",
      solutionWithValues: "λ₁、λ₂、ξ₁、ξ₂ 取上面的值。",
      solutionWithValuesSecond: "λ₁、λ₂ 取上面的值。",
      solutionWithVectors: "ξ、η 取上面的值。",
      solutionComplexValues: "α、β、Re ξ、Im ξ 取上面的值。",
      solutionComplexValuesSecond: "α、β 取上面的值。",
      noteLines: "画面上穿过平衡点的细直线就是特征向量的方向：对线性系统，整条直线都是解（直线解）。鼠标靠近直线 12 像素以内会自动贴靠；按住 Alt 移动鼠标可以暂时不贴靠。",
      noteRotationClosed: "画面上平衡点处有 Re ξ、Im ξ 两根细箭头和一个闭合椭圆：椭圆就是这个线性系统的轨线，箭头表示旋转方向。",
      noteRotationOpen: "画面上平衡点处有 Re ξ、Im ξ 两根细箭头和一段开口的轨线，箭头表示旋转方向；只画一段，不画成闭合曲线。",
      noteStar: "星形结点的每个方向都是特征方向，所以画面上不单独画，也不贴靠。",
      noteCenterExact: "数值的平衡点分类只能说「中心或弱螺旋」；这里是精确计算：这个线性系统的特征值确实是纯虚数，所以是中心。",
      noteZeroNoSnap: "有一个特征值为 0 时没有一条单独的直线解可以贴靠，画面上不画特征方向。",
      noteFormulaPanel: "由初值求常数 {c1}、{c2} 的完整步骤见「级数与解的公式」面板的「解的公式」。",
      noteApproximate: "系数里有 π、e、函数值或超过 16 位的小数，按最接近的 16 位小数代入：上面的结果对这个近似系统是精确的。",
      noteBorderline: "注意：{what} 非常接近 0（在矩阵自身大小的 10⁻¹² 以内），16 位小数的取舍就可能改变上面的类型。",
      noteBorderlineZero: "注意：{what} 恰好为 0，但这是近似系数相消的结果：只有真实系统里这些项也恰好相消（例如 π 与 −π）时，上面的类型才对真实系统成立；否则 {what} 是一个极小的非零数，类型可能不同。",
      noteRounded: "分子和分母合起来超过 16 位的分数按 6 位有效数字的小数显示；含这种小数的等式只在显示的位数内成立。",
      noteVectorDecimal: "精确分量位数太多的向量按比例缩放成第一个分量为 1，写成小数（用「≈」）。",
      notLinear: "{fragment} 不是 x、y 的线性项，所以这不是线性系统：下面在每个平衡点用雅可比矩阵线性化（数值计算），它只描述平衡点附近解的走向。",
      notLinearSecond: "{fragment} 不是 x、x' 的线性项，所以这不是线性方程：下面在每个平衡点用雅可比矩阵线性化（数值计算），它只描述平衡点附近解的走向。",
      notConstant: "系数或常数项与 t 有关，不是常系数线性系统：下面在每个平衡点线性化（数值计算）。",
      notReadableSize: "方程太复杂，无法精确读成线性系统：下面在每个平衡点线性化（数值计算）。",
      budgetNote: "精确读成线性系统所需的计算超出了时间预算：下面在每个平衡点线性化（数值计算）。",
      notReadable: "无法精确读成常系数线性系统（{fragment}）：下面在每个平衡点线性化（数值计算）。",
      notReadableParse: "方程还不能解析，无法精确读成线性系统。",
      jacobianNotFinite: "雅可比矩阵在这里算不出有限值：没有可用的特征值。",
      numericVector: "ξ{i} ≈ {v}（λ{i} ≈ {l}）",
      numericVectorOnly: "只有一个特征方向：ξ ≈ {v}（λ ≈ {l}）",
      numericComplex: "虚部为正的特征值的特征向量 ξ ≈ {xi}：Re ξ ≈ {re}，Im ξ ≈ {im}；{sense}旋转。",
      numericUndecided: "有特征值在数值精度内为 0（非双曲）：线性化判断不了，不画特征方向。",
      timeDependent: "系统含 t（非自治）：画面只是某一时刻的快照，没有平衡点，也就没有特征值可算。",
      timeDependentSecond: "方程含 t（非自治）：画面只是某一时刻的快照，没有平衡点，也就没有特征值可算。",
      noEquilibrium: "画面范围内没有找到平衡点，所以没有可用的特征值。可以缩放或改变范围去别处找。",
      linearizedOnly: "线性化只描述平衡点附近解的走向。鼠标贴靠：鞍点处贴到分界线上，结点处只在画出的短线段上贴靠（近似）。",
      linearizedOnlyText: "线性化只描述平衡点附近解的走向。",
      hintLine: "直线解 λ{rel}{l}",
      hintSegment: "特征方向附近（近似）",
      hintBranchStable: "稳定分界线",
      hintBranchUnstable: "不稳定分界线",
      toward: "径直趋向平衡点",
      awayFrom: "径直离开平衡点",
      snapLine: "已贴靠到平衡点 {point} 的特征方向{v}（λ{rel}{l}）：这是线性系统，整条直线都是解，从这里出发的解沿这条直线{toward}。",
      snapSegment: "已贴靠到平衡点 {point} 的特征方向（λ ≈ {l}）附近：这不是线性系统，特征方向只在平衡点附近近似描述解的走向，离得越远偏差越大。",
      snapBranchStable: "已贴靠到鞍点 {point} 的稳定分界线（数值算出的曲线）：从这里出发的解趋向鞍点；但数值上不可能恰好落在分界线上，所以靠近鞍点后会沿某一侧离开。",
      snapBranchUnstable: "已贴靠到鞍点 {point} 的不稳定分界线（数值算出的曲线）：从这里出发的解沿着它远离鞍点。",
      snapAlt: "按住 Alt 移动鼠标可以不贴靠。",
      snapTouch: "触屏上离这些线 12 像素以内的点按总会贴靠；要从线旁边出发，可以先放大画面。",
      firstOrderNotApplicable: "特征值与特征方向：一阶方程只有一个未知函数，没有特征向量，所以不适用。",
      legendEigenLine: "直线解（线性系统）",
      legendRotation: "Re ξ、Im ξ 与旋转方向",
      switchHint: "特征值与特征方向：在下面列出特征值和特征向量，在画面上画出特征方向，鼠标靠近时自动贴靠。",
    },
    ocean: {
      brand: "Ekman 方程",
      brandSub: "风如何推动海洋",
      expDrag: "阻尼",
      expLatitude: "纬度",
      expHemisphere: "半球",
      expExplore: "自由探索",
      titleDrag: "哪一股海流会慢下来？",
      titleLatitude: "哪一股海流转得最快？",
      titleHemisphere: "特征值相同，转向能相反吗？",
      titleExplore: "改变阻尼和纬度",
      subDrag: "无阻尼（k = 0）与阻尼 k = 0.03 每小时，都在北纬 30°。",
      subLatitude: "北纬 15°、30°、60°，阻尼都是 k = 0.01 每小时。",
      subHemisphere: "北纬 30° 与南纬 30°，阻尼都是 k = 0.03 每小时。",
      subExplore: "一股海流；运行中也可以拖动滑块。",
      startsEast: "每股海流都从正东方向 U = 1 m/s 出发。",
      modelLead: "风停之后",
      modelEquations: "u′ = fv − ku，  v′ = −fu − kv",
      modelEigen: "λ = −k ± if",
      modelCoriolis: "f = 2Ω sin φ",
      modelSymbols: "φ 为纬度，Ω 为地球自转角速度",
      twoSentences: "{a}{b}",
      switchLanguage: "English",
      fullscreen: "全屏",
      home: "向量场教学工具",
      experimentsAria: "实验",
      play: "播放",
      pause: "暂停",
      replay: "重新播放",
      restart: "从头开始",
      slower: "慢一点",
      faster: "快一点",
      rate: "每秒 {r} 小时",
      clock: "t = {t} h",
      stoppedAt: "停在 {t} h",
      hoursValue: "{v} h",
      timelineAria: "时间（小时）",
      answerShow: "显示答案",
      answerHide: "隐藏答案",
      answerHeading: "答案",
      keysHint: "按键：空格 播放/暂停 · Q 答案 · 1–4（或 9 7 6）切换实验 · ← → 切换视图 · E T P 切换右图 · R 从头开始 · [ ] 速度 · F 全屏",
      keysHintExplore: "按键：空格 播放/暂停 · 1–4（或 9 7 6）切换实验 · ← → 切换视图 · E T P 切换右图 · R 从头开始 · [ ] 速度 · F 全屏",
      chartVelocity: "速度",
      chartsAria: "第二幅图",
      chartEigen: "特征值",
      chartTime: "u 随时间",
      chartPosition: "位置",
      axisU: "向东速度 u (m/s)",
      axisV: "向北速度 v (m/s)",
      axisRe: "实部（每小时）",
      axisIm: "虚部（每小时）",
      axisT: "时间 (h)",
      axisX: "向东位移 (km)",
      axisY: "向北位移 (km)",
      noteVelocity: "每个点是一个速度。空心圆是出发点 (1, 0)；到原点的距离就是速度大小。",
      noteArrows: "短箭头是初始方向 (u′(0), v′(0)) = (−kU, −fU)。",
      noteEigen: "每股海流的一对特征值 λ = −k ± if。实部决定衰减，虚部决定转动的快慢。",
      noteTime: "只画一个分量：u(t) = e⁻ᵏᵗ cos(ft)。速度大小要同时算上两个分量。",
      notePosition: "浮标离出发点的位移：x′ = 3.6u，y′ = 3.6v（km，小时）。",
      colCurrent: "海流",
      colLambda: "λ（每小时）",
      colPeriod: "转一圈 (h)",
      colSpeed: "速度大小 (m/s)",
      colU: "u (m/s)",
      colV: "v (m/s)",
      tableAt: "t = {t} h 时",
      currentK: "k = {k}",
      currentBoth: "k = {k}，{lat}",
      latNorth: "北纬 {v}°",
      latSouth: "南纬 {v}°",
      latEquator: "赤道",
      lambdaPair: "{re} ± {im}i",
      lambdaImag: "±{im}i",
      lambdaDouble: "{re}（二重）",
      noTurn: "不转",
      sliderK: "阻尼 k",
      sliderLat: "纬度 φ",
      perHour: "每小时 {v}",
      kindSpiralSink: "螺旋汇",
      kindSpiralSource: "螺旋源",
      kindCenter: "中心",
      kindStarSink: "不旋转的汇",
      kindStarSource: "不旋转的源",
      kindFrozen: "每个速度都保持不变",
      stableAsym: "渐近稳定",
      stableNoDecay: "稳定但不衰减",
      unstable: "不稳定",
      rotCw: "顺时针转",
      rotCcw: "逆时针转",
      rotNone: "不转",
      classLine: "{kind}：{stability}，{rotation}。",
      ansDrag: "有阻尼的那股。速度大小是 R(t) = e⁻ᵏᵗ：{t} h 时它是 {slow} m/s，没有阻尼的那股仍是 {fast} m/s。阻尼把 λ = −k ± if 往左移；虚部不变，两股海流转一圈都要 {period} h。",
      ansLatitude: "{fastest}的那股。转一圈要 T = 2π/|f|：{periods}。阻尼相同，所以 {t} h 时三股的速度大小都是 {speed} m/s：纬度只改变 λ 的虚部，不改变实部。",
      periodAt: "{lat} {T} h",
      listSep: "，",
      ansHemisphere: "能。两股海流都有 λ ≈ {lambda}（每小时）：f 变号，f² 不变。方向要看方程本身：v′(0) = −fU 在{north}为负，海流向南转（顺时针）；在{south}为正，海流向北转（逆时针）。{t} h 时 v 分别是 {vN} 和 {vS} m/s，速度大小相同，都是 {speed} m/s。",
      ansHemispherePosition: "这时{north}的浮标在出发点以东 {east} km、以南 {southKm} km。",
    },
    ekman: {
      viewsAria: "视图",
      viewSpiral: "Ekman 螺旋",
      viewStops: "风停之后",
      simulatorGroup: "模拟器",
      titleSpiral: "海水往哪边走？",
      question1: "风向北吹。表层海水往哪边走？",
      question2: "把从上到下所有流动的海水加起来，总体往哪边走？",
      questionNumber: "问题 {n}",
      steadyLead: "定常风",
      steadyEquation: "A W″ = i f W",
      steadyConditions: "ρ A W′(0) = τ，深处 W → 0",
      steadyDepth: "d = √(2A/|f|)",
      steadySymbols: "W = u + iv：流速（实部向东，虚部向北） · z：高度，海面为 0，向下为负 · W′ = dW/dz · A：层与层之间摩擦的强弱 · f = 2Ω sin φ：纬度 φ 处的自转效应（Ω 为自转角速度） · τ：风应力，指向风吹的方向（这里风向北：τ = i|τ|） · ρ = 1025 kg/m³：海水密度 · d：Ekman 深度",
      sliderA: "摩擦 A",
      valueA: "{v} m²/s",
      sliderWind: "风速 U₁₀",
      sliderWindSpeed: "风速",
      valueWind: "{v} m/s",
      stressNote: "|τ| = {tau} N/m²",
      tauNote: "|τ| = ρₐ C_D U₁₀²：空气密度 ρₐ = 1.2 kg/m³（地球的），拖曳系数 C_D = 0.0013，U₁₀ 是海面上方 10 m 处的风速。",
      profileAria: "摩擦随深度",
      profileConstant: "不变",
      profileWeaker: "变弱",
      profileStronger: "变强",
      profileFormulaWeaker: "A(z) = 0.02 + 0.18 e^(z/40) m²/s，z 以 m 计。这里 (A W′)′ = i f W 用数值方法求解。",
      profileFormulaStronger: "A(z) = 0.02 + 0.10 (1 − e^(z/40)) m²/s，z 以 m 计。这里 (A W′)′ = i f W 用数值方法求解。",
      sliderDepth: "查看深度",
      valueDepth: "{v} m",
      cameraAria: "视角",
      view3d: "3D",
      viewAbove: "俯视",
      zoomAria: "缩放",
      zoomIn: "放大",
      zoomOut: "缩小",
      zoomValue: "{v}×",
      zoomReset: "恢复到 1×",
      sliderSpin: "自转 Ω",
      valueSpin: "{v} × 地球",
      spinNone: "不自转",
      spinPresetsAria: "按星球选自转",
      spinNoteSecond: "自转一圈 {turn}，这个纬度上 f = {f} /s。",
      spinNoteHour: "自转一圈 {turn}，这个纬度上 f = {f}（每小时）。",
      spinNoteNone: "不自转时 f = 0。",
      turnDays: "{h} h（{days} 天）",
      worldEarth: "地球",
      worldMars: "火星",
      worldMoon: "月球",
      supposeMars: "假设火星也有海洋，空气和地球一样。",
      supposeMoon: "假设月球也有海洋，空气和地球一样。",
      dragHint: "拖动可旋转；滚轮、双指或 − + 可缩放。",
      canvasWind: "风 {v} m/s",
      canvasSurface: "表层 {v} cm/s",
      canvasTotal: "总输运 {v} m²/s",
      canvasNorth: "北",
      canvasEast: "东",
      canvasUnit: "cm/s",
      canvasDepthTick: "{v} m",
      canvasD: "d = {v} m",
      canvasDBeyond: "d = {v} m，比图还深",
      canvasDLeft: "剩 37%",
      canvasStill: "静止的水",
      canvasFloor: "海底",
      canvasWindStopped: "风（已停）",
      canvasNoSolution: "f = 0：没有定常海流",
      note3d: "绿箭头：每个深度上的海流，长度对照圆圈上的数字（cm/s），箭头尖连成 Ekman 螺旋。深色圆盘永远是 5 cm/s，海流更快时它往里收，外面再添新的圈。空心箭头只表示方向。",
      steadyEquationProfile: "(A W′)′ = i f W",
      sliderLatitude: "纬度",
      dirEast: "东",
      dirWest: "西",
      ghostNote: "虚线：课件里的情形（地球，北纬 30°，A = 0.1 m²/s，风速 8 m/s）。",
      tableNoteConstant: "自转、纬度、A 和风速只改变这些深度和流速，不改变 d、2d、πd 处的偏角。",
      cardSurface: "表层流",
      cardTotal: "总输运",
      cardSurfaceValue: "{speed} cm/s，偏风向{side} {angle}°",
      cardTotalValue: "{M} m²/s，偏风向{side} {angle}°",
      cardSlides: "课件里的情形",
      cardTimes: "虚线的 {n} 倍",
      sideRight: "右",
      sideLeft: "左",
      depthLine: "Ekman 深度 d = √(2A/|f|) = {d} m：风大约能把海水带动到这么深。每深一个 d，流速剩 37%，方向再转 57°。摩擦 A 越大，风的推力传得越深，d 越大；|f| 越大（自转越快、纬度越高），海水越早被转开，d 越小。",
      probeLine: "在 {z} m 深处：{speed} cm/s，偏风向{side} {angle}°。",
      equatorNote: "f = 0（在赤道上，或者不自转）时，这个边值问题无解：每个深度上都有 A W′ = τ/ρ，W 一直在变，不可能在深处趋于 0。",
      tableCaption: "各深度的海流",
      colDepth: "深度",
      colSpeedCm: "速度 (cm/s)",
      colAngleRight: "偏风向右",
      colAngleLeft: "偏风向左",
      rowDepth: "{v} m",
      rowDepthTag: "{v} m（{tag}）",
      tagD: "d",
      tag2d: "2d",
      tagPid: "πd",
      angleDeg: "{v}°",
      angleOpposite: "{v}°（反向）",
      answerHeading: "答案",
      answer1Constant: "答案 1：表层海水偏风向{side} 45°。海面上的解是 W(0) = τd/(ρA({root}))，除以 {root} 使风的方向转过 45°。Nansen 在北极看到的是偏右 20° 到 40°。",
      answer1Profile: "答案 1：在这种摩擦下，表层海水偏风向{side} {angle}°。45° 取决于摩擦，海上实测在 10° 到 80° 之间。",
      answer2: "答案 2：总输运恰好偏风向{side} 90°，与摩擦无关：M = τ/(iρf) = |τ|/(ρf) = {M} m²/s，即正{dir}。把 (A W′)′ = i f W 从深处积分到海面，得到 i f M = τ/ρ，A 消失了。",
      rootNorth: "1 + i",
      rootSouth: "1 − i",
      answerShow: "显示答案",
      answerHide: "隐藏答案",
      titleStops: "风停之后，每个模态都以速率 f 旋转并衰减",
      stopsBottomStill: "深度 H 处的水静止。",
      stopsBottomFloor: "深度 H 处是海底。",
      stopsWindEndless: "t = 0 时风停了，这层水还带着风吹出的海流。",
      stopsWindFromRest: "风吹过原本静止的水，t = 0 时停下，这层水还带着风吹出的海流。",
      stopsWindFinite: "风吹了一阵，t = 0 时停下，这层水还带着风吹出的海流。",
      stopsLead: "风停之后",
      stopsEquation: "W_t = −i f W + A W_zz",
      stopsConditions: "W_z(0) = 0，W(−H) = 0",
      stopsLeadWind: "先有风，然后风停",
      stopsConditionsWind: "W_z(0) = τ/(ρA)，风停后为 0；W(−H) = 0",
      stopsEquationTilt: "W_t = −i f W + A W_zz + i g s",
      stopsSymbolsTilt: "{base} · g：重力加速度 · s：海面向北每米降低多少米",
      stopsEigen: "λₙ = −(2n+1)² k − i f，k = Aπ²/(4H²)",
      stopsSymbols: "W = u + iv：流速（u 向东，v 向北） · 模态：无风、海面水平时形状不变的解 φₙ(z) e^(λₙt)，φₙ = cos(μₙ z)，μₙ = (2n+1)π/(2H)，n = 0, 1, 2, … · H：这层水的深度 · z：高度，海面为 0 · t：时间，风停时为 0（公式里以秒计，屏幕上以小时计） · f = 2Ω sin(纬度)：自转效应（Ω 为自转角速度） · τ：风应力，指向北 · ρ = 1025 kg/m³：海水密度 · W_t、W_z：对 t、z 的导数",
      sliderH: "层深 H",
      sliderBlow: "风吹了多久",
      valueBlow: "{v} h",
      blowForever: "直到定常",
      blowNote: "风停时，模态 n = 0 的大小是定常时的 {p}%。点「从头开始」再点「播放」来看。",
      blowNoteOver: "风停时，模态 n = 0 的大小是定常时的 {p}%：它一边增长一边旋转，冲过了定常大小。点「从头开始」再点「播放」来看。",
      blowNoteForever: "风一直吹到海流不再变化（定常）。",
      sliderTilt: "海面倾斜",
      valueTilt: "每 100 km 低 {v} cm",
      tiltFlat: "水平",
      tiltNoteFlat: "海面水平时，重力不会把水推向旁边，所以方程里没有 g。",
      tiltNote: "海面北低南高：重力（{world} g = {g} m/s²）把水推向北方，维持一股海流（点线），表层流向是下坡方向偏{side} {angle}°。图上的倾斜是夸张的。",
      tiltNoteEquator: "海面北低南高：重力（{world} g = {g} m/s²）把水推向北方，维持一股正对下坡方向的海流（点线）。图上的倾斜是夸张的。",
      markStop: "风停",
      chartModes: "特征值 λₙ",
      canvasStable: "稳定：衰减",
      canvasGrows: "增长",
      canvasReLambda: "Re λ（每小时）",
      canvasImLambda: "Im λ",
      canvasMinusF: "−f",
      lambdaN: "λ{n}",
      tickK: "−k",
      tickMk: "−{m}k",
      noteModes: "所有 λₙ 都在直线 Im λ = −f 上，所以每个模态转得一样快；实部 −k、−9k、−25k 决定各自衰减得多快。",
      colMode: "模态",
      colLambdaHour: "λₙ（每小时）",
      colFades: "衰减到 1/e 用时",
      colSize: "当前大小 (cm/s)",
      rowTilt: "海面倾斜",
      fadesNever: "不衰减",
      modeName: "n = {n}",
      hoursValue: "{v} h",
      lambdaMinus: "{re} − {im}i",
      lambdaPlus: "{re} + {im}i",
      oneLayerLine: "最慢的模态 n = 0 和模拟器的单层模型形式相同：w′ = (−k − i f) w（w = u + iv 是它的流速），k = {k}、f = {f}（每小时），每 {T} h 转一圈。",
      oneLayerEquator: "f = 0（在赤道上，或者不自转）：各模态只衰减、不旋转；最慢的 k = {k}（每小时）。",
      openSimulator: "在模拟器中打开",
      simulatorOutOfRange: "它的 k 超出了模拟器滑块的范围（最多每小时 0.1）。",
      simulatorEarthOnly: "模拟器用的是地球的自转：自转为 1.00 × 地球时，才能在那里打开这个模态。",
      noteStops3d: "绿箭头：每个深度上此刻的海流，长度对照圆圈上的数字（cm/s）。深色圆盘永远是 5 cm/s。风的空心箭头只表示方向。虚线曲线：风停时（t = 0）的海流。",
      keysHintSpiral: "按键：9 7 6 或 1–4 模拟器 · ← → 切换视图 · Q 答案 · F 全屏",
      keysHintStops: "按键：9 7 6 或 1–4 模拟器 · ← → 切换视图 · 空格 播放/暂停 · R 从头开始 · [ ] 速度 · F 全屏",
    },
  },
  en: {
    classification: {
      stable_node: "stable node",
      unstable_node: "unstable node",
      saddle: "saddle",
      stable_spiral: "stable spiral (stable focus)",
      unstable_spiral: "unstable spiral (unstable focus)",
      star_node: "star node",
      degenerate_node: "degenerate node",
      center_or_weak_spiral: "center or weak spiral (linearization cannot tell)",
      non_hyperbolic: "non-hyperbolic equilibrium (linearization is inconclusive)",
    },
    stability: {
      stable: "stable (solutions approach it from both sides)",
      unstable: "unstable (solutions leave it on both sides)",
      semi_stable: "semi-stable (approached on one side, left on the other)",
      varies: "stability varies with t (within the viewing range the solutions approach it for some t and leave it for other t)",
      edge_approach: "a constant solution on the edge of the domain: the equation is defined only {side} this line, and the solutions on that side approach it",
      edge_leave: "a constant solution on the edge of the domain: the equation is defined only {side} this line, and the solutions on that side leave it",
      edge_varies: "a constant solution on the edge of the domain: the equation is defined only {side} this line, and whether the solutions on that side approach or leave it changes with t (both happen across the viewing range)",
    },
    stabilityShort: {
      stable: "stable",
      unstable: "unstable",
      semi_stable: "semi-stable",
      varies: "varies with t",
      // Round Y: "domain edge, left" read as a direction once lecture mode made the tag the whole line.
      edge_approach: "domain edge, solutions approach",
      edge_leave: "domain edge, solutions leave",
    },
    side: {
      above: "above",
      below: "below",
    },
    status: {
      completed: "integrated to the requested time",
      left_box: "stopped after leaving the viewing box",
      reached_equilibrium: "stopped after approaching an equilibrium (speed fell below 1e-8 of its initial value)",
      blew_up: "the position diverges in finite time (it left the finite range); stopped at the last finite point",
      singular: "stopped at the last finite point: the vector field is undefined or infinite there, so the integration cannot continue",
      domain_edge: "stopped at the edge of the region where the field is defined (finite here, undefined just beyond)",
      arc_length: "stopped after reaching the requested curve length",
      max_steps: "stopped before the requested time: the numerical method needed more steps than it is allowed here (the solution changes very fast there); it stayed bounded",
    },
    warning: {
      none_found: "No equilibrium points were found in the viewing box.",
      possible_continuum: "Warning: almost all equilibria found are non-hyperbolic and lie on a line or a curve; this is most likely a continuum of equilibria (a whole axis, a circle). Only a few representative points are listed.",
      multiple_non_hyperbolic: "Note: several non-hyperbolic equilibria were found, but they do not lie on a line or a curve; they look like isolated degenerate equilibria. Linearization cannot decide the stability of any of them; each needs a nonlinear analysis.",
      hit_limit: "Warning: more equilibria than the limit; only the first few are listed.",
      region_of_equilibria: "Note: the vector field vanishes on a whole region of the viewing box: every point of that region is an equilibrium. The points listed below are only representative samples of it, and linearization cannot decide the stability of any of them.",
    },
    caveat: {
      center: "The linearization gives a purely imaginary pair of eigenvalues (real part zero to numerical precision). Linearization alone cannot distinguish a true center from an extremely slow spiral: their phase portraits are entirely different, and deciding requires a conserved quantity (such as an energy or Hamiltonian) or a higher-order nonlinear analysis.",
      nonHyperbolic: "At least one eigenvalue of the Jacobian is zero to numerical precision (determinant approximately zero), so this equilibrium is non-hyperbolic. The Hartman–Grobman theorem does not apply and linearization cannot decide its stability; a nonlinear method such as a center manifold or a Lyapunov function is needed.",
      notFinite: "The Jacobian cannot be evaluated to a finite value at this point (the vector field is singular or undefined nearby), so no classification can be given.",
      repeatedRoot: "The two eigenvalues coincide to numerical precision: the discriminant is zero within the estimated error of the Jacobian entries. Whether this is an exact repeated root (a star node, where every direction is an eigendirection, or a degenerate node) or two distinct real roots extremely close together (in which case this is really an ordinary node) cannot be decided numerically. Read this classification as 'repeated or nearly repeated root', not as a definite type.",
      domainEdge: "This equilibrium lies on the edge of the region where the vector field is defined: the field is defined on one side of it and undefined on the other (for example a right-hand side containing sqrt(x), at x = 0). No linearization exists there (only a one-sided derivative does), so no classification can be given; discuss it through the behavior of the solutions on the side where the field is defined.",
    },
    caveatShort: {
      repeatedRoot: "repeated or nearly repeated root (cannot be told apart numerically)",
      notFinite: "no classification: the linearization is not finite here",
      domainEdge: "on the edge of the field's domain: no linearization here",
    },
    uniquenessShort: {
      unbounded: "! uniqueness fails here: more than one solution may pass through",
      borderline: "uniqueness is not guaranteed here",
    },
    warningShort: {
      none_found: "No equilibrium found in the viewing range.",
      possible_continuum: "Warning: probably a continuum of equilibria; only representatives are listed.",
      multiple_non_hyperbolic: "Note: several non-hyperbolic equilibria; linearization decides none of them.",
      hit_limit: "Warning: there are more equilibria than listed.",
      region_of_equilibria: "Note: a whole region consists of equilibria; only representatives are listed.",
    },
    queryNoteShort: {
      not_reached_in_span: "The target was not reached within the computed span.",
      stopped_before_target: "The solution stopped before the target time.",
      possibly_more_beyond_span: "Found (marked on the picture); it looks periodic, so more crossings may lie beyond the span.",
      target_is_start: "The target is the start point itself.",
    },
    form: {
      separable: "a separable equation",
      autonomous: "an autonomous equation",
      linear_in_y: "an equation linear in y",
      homogeneous: "a homogeneous equation of degree zero",
      bernoulli: "a Bernoulli equation",
      exact: "an exact equation",
      integrating_factor_x: "an equation with an integrating factor μ(t) depending on t only",
      integrating_factor_y: "an equation with an integrating factor μ(y) depending on y only",
    },
    uniqueness: {
      unbounded: "At y = {y} the derivative ∂g/∂y is unbounded (the difference quotients grow like δ^−{alpha} as the point is approached), so the Lipschitz condition fails and uniqueness of solutions is not guaranteed: more than one solution curve may pass through this point.",
      borderline: "At y = {y} the growth exponent of the difference quotients is about {alpha}, near the value {unbounded} above which the derivative counts as unbounded (below {bounded} it would count as bounded at the tested scales): uniqueness cannot be vouched for at this point (this may be numerical noise, or the Lipschitz condition may genuinely fail).",
      unboundedPoint: "At the equilibrium {point} the derivative of the vector field is unbounded (the difference quotients grow like δ^−{alpha} as the point is approached), so the Lipschitz condition fails and uniqueness of solutions is not guaranteed: more than one trajectory may pass through this point.",
      borderlinePoint: "At the equilibrium {point} the growth exponent of the difference quotients is about {alpha}, near the value {unbounded} above which the derivative counts as unbounded (below {bounded} it would count as bounded at the tested scales): uniqueness cannot be vouched for at this point (this may be numerical noise, or the Lipschitz condition may genuinely fail).",
    },
    tool: {
      systemHeader: "System x' = {f}, y' = {g}; viewing box x ∈ [{xMin}, {xMax}], y ∈ [{yMin}, {yMax}].",
      singularSamples: "The vector field is undefined or infinite at {count} sample points.",
      singularPoint: "The vector field is undefined or discontinuous at {point} (its limit depends on the direction of approach); this point is not an equilibrium.",
      equilibriumLine: "{index}. Equilibrium {point}: {classification}. Eigenvalues {eigenvalues}; trace {trace}, determinant {determinant}.",
      eigenvaluesUnavailable: "unavailable",
      note: " Note: {caveat}",
      trajectoryHeader: "Starting from {start}, system x' = {f}, y' = {g}.",
      forward: "Forward (t increasing)",
      backward: "Backward (t decreasing)",
      trajectoryLine: "{direction}: reached t = {tEnd}, end point {end}, {status}.",
      sampleFieldLine: "Sampled the vector field ({f}, {g}) on a {nx}×{ny} grid. Largest magnitude {maxMag}; {singular} sample points undefined or infinite.",
      widgetDraws: "The picture is drawn.",
      firstOrderHeader: "Equation {equation}; viewing box t ∈ [{xMin}, {xMax}], y ∈ [{yMin}, {yMax}].",
      differentialUndirected: "The differential form has no natural direction, so the direction field is drawn as undirected segments.",
      directionSingular: "Singular points of the direction field (M = N = 0, direction undefined): {points}{truncated}.",
      truncated: " (list truncated)",
      constantSolution: "Constant solution y = {y}: {stability}.",
      noConstantAutonomous: "The equation is autonomous (the right-hand side does not mention t) but has no constant solution in the viewing range.",
      noConstantGeneral: "No constant solution in the viewing range (the right-hand side mentions t, so the equation is not autonomous; the slope field is still valid).",
      noConstantUntestable: "No constant solution in the viewing range; whether the equation is autonomous could not be tested (the right-hand side is undefined on most of the range).",
      formsHeader: "Equation type (numerical probes; 'consistent with', never a proof):",
      formLine: "- Numerically behaves like {form}. {evidence}",
      formBorderlineLine: "- Borderline: the deviation from {form} lies near the threshold; this may be rounding, or the equation may not be of this form. {evidence}",
      formsCaveat: "Note: {caveat}",
      formsInconsistentLine: "Forms that failed the test (largest relative deviation in brackets): {list}.",
      formsUntestableLine: "Forms that could not be tested on this box (too few usable sample points): {list}.",
      exactImplicit: "The equation is exact: the potential F(t, y) was integrated numerically and the violet curves are the implicit solutions F(t, y) = C ({levels} level curves). The two integration paths differ by a relative {deviation}, which is itself an independent check of exactness.",
      exactPathCheckFailed: "The exactness criterion passed, but the numerical integration of the potential failed its path-independence self-check: the two integration paths differ by a relative {deviation}, above the threshold {tol}, so no level curves are shown. This is worth teaching: numerical methods have failure modes of their own (an integration path through a singular point, or an equation that is only locally exact), and this tool knows when it cannot be trusted.",
      listSeparator: ", ",
      parenOpen: " (",
      parenClose: ")",
      nonUniqueTrajectory: "This numerical solution passes through a point where uniqueness fails: it is only one of infinitely many solutions through that point. The integrator follows one of them (typically the constant one) and cannot show the others.",
      timeDependent: "This is a non-autonomous system: t appears in the right-hand side, so the vector field changes with t. {evidence} The sampled field is a snapshot at t = {t}. Equilibrium points and linearized stability analysis are tools for autonomous systems; this tool does not attempt them for a time-dependent field, so none are given.",
      timeDependentTrajectory: "This is a non-autonomous system: t appears in the right-hand side, so the vector field changes with t. {evidence} {traced} Starting from the same point at another time would give a different curve.",
      secondOrderReduced: "Second-order equation {equation}: let v = x'. Then x' = v, v' = {g}.",
      timeDependenceMeasured: "Sampled at several times inside the viewing box, its largest relative change is {deviation}.",
      timeDependenceNoChange: "At the several times sampled inside the viewing box no change was measured (the t term may vanish or cancel there), but t is present, so the system is treated as non-autonomous all the same.",
      timeDependenceDomainMoves: "The field is defined at some of the sampled times and undefined at others: its domain moves with t.",
      timeDependenceUntested: "The field could not be evaluated at any of the sampled times, so how much it changes with t could not be measured.",
      underflowPlateau: "Note: in part of this viewing box the right-hand side is below the smallest number the computer can represent and evaluates to exactly 0; those points are not equilibria and are not listed.",
      constantSolutionProbes: "This line could be checked at only {n} of the {total} t values tried: the equation is defined at those t only.",
      constantSolutionPlateau: "For |y − {y}| < {w} the right-hand side is below the smallest representable number and evaluates to exactly 0; this constant solution is reported at the center of that interval, which the right-hand side approaches continuously from both sides.",
      zeroPlateau: "On part of this range the right-hand side evaluates to exactly 0 (it is identically 0 there, or below the smallest representable number); no constant solution is claimed there.",
      scanResolution: "The scan resolution was Δy = {dy}; constant solutions closer together than that may have been merged or missed.",
      fractionalPowerHint: "Hint: a fractional power of a negative number is undefined here, e.g. y^(2/3) for y < 0; write abs(y)^(2/3) or sign(y)*abs(y)^p for the real branch.",
      noConstantAllZero: "No constant solution was found in the viewing range: at every sample the right-hand side evaluates to exactly 0 (it is identically 0 there, or below the smallest representable number) or is undefined, so neither constant solutions nor autonomy could be tested.",
      formsExcludedLine: "Forms ruled out by definition (reason in brackets): {list}.",
      tracedBoth: "Here the curve starts at t = {t0}: the forward part is the solution for t > {t0} and the backward part the solution for t < {t0}.",
      tracedForward: "Here the curve starts at t = {t0} and runs forward, so it is the solution for t > {t0}.",
      tracedBackward: "Here the curve starts at t = {t0} and runs backward, so it is the solution for t < {t0}.",
      identicallyZero: "The right-hand side is identically zero: every horizontal line y = c is a constant solution, and the direction field is flat.",
      queryHeaderFirst: "Solution of {equation} through (t, y) = ({t0}, {y0}), asked for {target}.",
      queryHeaderSystem: "Solution of the system x' = {f}, y' = {g} with (x({t0}), y({t0})) = {start}, asked for {target}.",
      queryTargetT: "t = {value}",
      queryTargetX: "x = {value}",
      queryTargetY: "y = {value}",
      queryHitFirst: "t = {t}, y = {y} (±{error})",
      queryHitSystem: "t = {t}: (x, y) = ({x}, {y}) (±{error})",
      queryAccuracy: "These are values and crossings of the NUMERICAL solution: their accuracy is that of the numerical integration (relative error about 10⁻⁶ per step), and the ± figures are estimates, not bounds; each crossing was found by re-integrating along the numerical solution, never by interpolating linearly between its points.",
      queryNotReached: "The target was not reached within the integrated span: neither direction of the numerical solution crossed it. Where each direction got to, and why it stopped, is listed below.",
      queryStoppedBefore: "The solution could not be followed to the target time: the integration stopped before it (see the stop below). If the stop says the integration completed, the integration span ran out before the target.",
      queryMoreBeyond: "Three or more crossings in one direction look periodic: more crossings may exist beyond the integrated span.",
      queryTargetIsStart: "The target is the start point itself.",
      queryLeg: "{direction}: reached t = {tEnd}, end point {end}, {status}.",
      stoppedNonAutonomous: "stopped after the speed fell close to zero at that time (below 1e-8 of its initial value); for a non-autonomous system this is not an equilibrium: the field at that point changes with t",
      refineCapped: "The equilibrium search reached its limit on the number of regions it can subdivide: some regions where the vector field changes sign were not searched, so equilibria may be missing.",
      secondOrderHeader: "Phase plane: x ∈ [{xMin}, {xMax}] horizontally, x' ∈ [{xpMin}, {xpMax}] vertically.",
      timeDependentSecond: "This is a non-autonomous equation: t appears in it (in the right-hand side of v' = … above), so the direction field of the phase plane changes with t. {evidence} The picture is a snapshot at t = {t}. Equilibrium points (the constant solutions x ≡ c, the body at rest) and linearized stability are defined for autonomous equations only, so none are given.",
      pointSecond: "(x, x') = {point}",
      queryHeaderSecond: "Solution of {equation} with x({t0}) = {x0}, x'({t0}) = {xp0}, asked for {target}.",
      queryTargetXp: "x' = {value}",
      queryHitSecond: "t = {t}: (x, x') = ({x}, {y}) (±{error})",
      queryLegFirst: "{direction}: reached t = {t}, end point (t, y) = {end}, {status}.",
      queryLegDiff: "{side}: end point (t, y) = {end}, {status}.",
      sideOne: "One side",
      sideOther: "Other side",
      completedDiff: "followed for the whole requested span along the curve (a differential form has no time: the span is the curve's own parameter)",
      maxStepsDiff: "stopped before the end of the requested span (step budget or step size exhausted); the solution stayed bounded",
      reachedSingularDiff: "stopped after approaching a point where M = N = 0 (the direction field is undefined there)",
      queryMoreBeyondDiff: "Three or more crossings on one side of the start look periodic: more crossings may exist beyond the integrated span.",
      equilibriaSecondNote: "The equilibria of the phase plane lie on the x-axis, (x, x') = (c, 0): each one is the constant solution x ≡ c, the body staying at x = c, at rest.",
      blewUpDiff: "the curve ran off to infinity within the requested span (it left the finite range); stopped at the last finite point",
      queryNotReachedDiff: "The target was not reached within the span followed along the curve: neither side of the numerical solution crossed it. Where each side got to, and why it stopped, is listed below.",
      stabilityReadingDiff: "The differential form has no direction of its own: \"approach\" and \"leave\" above are read with t increasing, from the sign of dy/dt = −M/N on each side of the line (where N ≠ 0).",
      queryStoppedBeforeTool: "Ask for a larger tSpan.",
      reachedEquilibriumSecond: "stopped after approaching an equilibrium (x, x') = (c, 0): x' and x'' both fell below 1e-8 of their initial size",
      blewUpSecond: "x or x' diverges in finite time (it left the finite range); stopped at the last finite point",
      stoppedNonAutonomousSecond: "stopped after x' and x'' both fell close to zero at that time (below 1e-8 of their initial size); for a non-autonomous equation this is not an equilibrium: the equation changes with t",
      timeDependentTrajectorySecond: "This is a non-autonomous equation: t appears in it, so the direction field of the phase plane changes with t. {evidence} {traced} Starting from the same (x, x') at another time would give a different curve.",
      blewUpFirst: "y becomes infinite at a finite t (it left the finite range); stopped at the last finite point",
      timeError: " (±{error})",
      withParams: "{text} with {list}",
      paramsLine: "Parameter values: {list}.",
    },
    ui: {
      title: "Vector field / phase portrait",
      tagline: "Slope fields, phase portraits, equilibria.",
      help: "Help",
      details: "Details",
      presets: "Presets:",
      type: "Type",
      typeSystem: "Planar system x' = f, y' = g",
      typeExplicit: "First-order equation dy/dt = g(t, y)",
      typeDifferential: "First-order equation M dt + N dy = 0",
      fLabel: "x' = f(x, y)",
      gLabel: "y' = g(x, y)",
      gExplicitLabel: "dy/dt = g(t, y)",
      mLabel: "M(t, y)",
      nLabel: "N(t, y)",
      xMin: "x min",
      xMax: "x max",
      yMin: "y min",
      yMax: "y max",
      density: "Grid density",
      arrowLength: "Arrows",
      arrowUnit: "Uniform",
      arrowScaled: "Scaled",
      clearTrajectories: "Clear trajectories ({count})",
      syntaxHint: "Syntax: write multiplication explicitly (x*y, not xy), powers with ^, functions sin cos exp log sqrt abs …, constants pi and e.",
      fixErrorHint: "Fix the error above to redraw",
      singularNote: "The vector field is undefined or infinite at {count} sample points (drawn as gray rings).",
      equilibriaHeading: "Equilibria",
      constantSolutionsHeading: "Constant solutions",
      singularHeading: "Singular points of the direction field (M = N = 0)",
      formsHeading: "Equation type (numerical probes, not proofs)",
      implicitHeading: "Implicit solutions F(t, y) = C (violet curves)",
      lastTrajectory: "Last trajectory:",
      toward: "to t = {t}, {status}",
      language: "Language",
      interactionHint: "Hover to preview the curve through a point · click to keep it · click a kept curve to remove it · wheel to zoom · drag to pan · double-click to reset",
      hoverUndefined: "Near a singular point of the direction field: direction undefined",
      connectedWaiting: "Connected, waiting for a tool call…",
      computing: "Computing…",
      connected: "connected",
      notConnected: "not connected to Claude",
      notRenderedByHost: "Open this picture from a Claude conversation that used the vector field tool.",
      localComputeUnavailable: "This picture cannot be recomputed here, so zoom, pan and hover are off; the curves and numbers shown are still correct.",
      rangeError: "The range must be four finite numbers.",
      xRangeError: "Invalid {hv} range: the left end {min} must be smaller than the right end {max}.",
      yRangeError: "Invalid {vv} range: the lower end {min} must be smaller than the upper end {max}.",
      exprError: "Problem in the expression “{expr}”: {message}",
      featuresBox: "Results for {hv} ∈ [{xMin}, {xMax}], {vv} ∈ [{yMin}, {yMax}]",
      featuresBoxDetail: "This is the entered range at the home view and the visible range after zooming or panning. Equilibria are scanned inside this range only; conclusions depend on the range examined.",
      leftFarBox: "stopped after running 20 times beyond the entered range",
      tMin: "t min",
      tMax: "t max",
      syntaxHintFirstOrder: "Syntax: the only variables are t (independent) and y; x is rejected. Enter only the right-hand side, not “dy/dt =”. Write multiplication explicitly (t*y, not ty), powers with ^, functions sin cos exp log sqrt abs …, constants pi and e.",
      xInFirstOrder: "In a first-order equation the independent variable is t (dy/dt = g(t, y)); write t instead of x.",
      lhsInExpression: "Enter only the right-hand side of the equation; the “dy/dt =” part is implied.",
      equalScale: "Equal scale",
      equalScaleDetailFirst: "The same pixels per unit for t and y, so the angle of a segment or of a solution curve in the picture is its true slope dy/dt; to achieve that the displayed range is widened in one direction to fill the canvas. Unchecked, the entered range fills the canvas, the two directions are scaled differently, and angles in the picture are no longer true slopes.",
      equalScaleDetailSystem: "The same pixels per unit for x and y, so the direction of an arrow or of a trajectory in the picture is its true direction in the phase plane (the slope along a trajectory is dy/dx, not a rate of change in time); to achieve that the displayed range is widened in one direction to fill the canvas. Unchecked, the entered range fills the canvas, the two directions are scaled differently, and directions in the picture are no longer true.",
      equalScaleDetailSecond: "The same pixels per unit for x and x', so the direction of an arrow or of a trajectory in the phase plane is drawn true (the slope along a trajectory is dx'/dx, a ratio of velocity change to position change, not a rate of change in time); to achieve that the displayed range is widened in one direction to fill the canvas. Unchecked, the entered range fills the canvas, the two directions are scaled differently, and directions in the picture are no longer true.",
      equalScaleWarningFirst: "Axes are not to the same scale: the angle of a curve in the picture is not its true slope dy/dt.",
      equalScaleWarningPlane: "Axes are not to the same scale: the directions of arrows and trajectories in the picture are not their true directions in the phase plane.",
      shownRangeEqual: "{hv} ∈ [{xMin}, {xMax}], {vv} ∈ [{yMin}, {yMax}] (equal scale)",
      shownRangeFilled: "{hv} ∈ [{xMin}, {xMax}], {vv} ∈ [{yMin}, {yMax}] (filled)",
      lastSolution: "Last solution curve:",
      clearSolutions: "Clear solution curves ({count})",
      querySolutionCurve: "Solution curve ({names})",
      queryNoSolution: "No kept solution curve yet: click the picture or add an initial value first.",
      clickToRemoveSolution: "Click to remove this solution curve",
      holdToRemoveSolution: "Hold to remove this solution curve",
      lhsInExpressionSystem: "Enter only the right-hand side of each equation; the “x' =” / “y' =” part is implied.",
      towardT: "to t = {t}, {status}",
      trajectorySides: "one side: {first}; other side: {second}",
      equilibriaTruncated: "More than {max} equilibria were found; only the first {max} are listed (sorted by x). Whether they form a continuum was judged from all the points found, not only from the listed ones.",
      singularitiesTruncated: "More than {max} singular points of the direction field were found; only the first {max} are listed (sorted by t). Whether they form a continuum was judged from all the points found, not only from the listed ones.",
      nonUniqueTrajectory: "This numerical solution passes through a point where uniqueness fails: it is only one of infinitely many solutions through that point. The integrator follows one of them (typically the constant one) and cannot show the others.",
      timeDependentNote: "This is a non-autonomous system: t appears in the right-hand side, so the vector field changes with t, and the picture shows the snapshot at t = {t}. Equilibrium points and linearized stability analysis are tools for autonomous systems; they are not attempted for a time-dependent field. The trajectories you get by hovering and clicking start at t = {t}.",
      timeDependentShort: "Non-autonomous: snapshot at t = {t}, no equilibrium analysis",
      snapshotT: "Snapshot time t",
      typeSecond: "Second-order equation x'' = F(t, x, x')",
      secondOrderLabel: "x'' = F(t, x, x'), or a full equation such as x'' + 0.5*x' + x = 0",
      secondOrderReduced: "Let v = x'. Then x' = v, v' = {g}. The horizontal axis is x (position), the vertical axis is x' (velocity).",
      syntaxHintSecondOrder: "Syntax: t is the independent variable, the unknown is x(t), and its derivatives are written x' and x'' with straight apostrophes (x' may also be written v); the right-hand side may contain t, e.g. x'' = -x + cos(t). Write a full equation (x'' + 0.5*x' + x = 0) or just the right-hand side F of x'' = F. y has no meaning here and is rejected. x'' must appear linearly; this, and that its coefficient never vanishes, is checked numerically at sample points inside the entered range and at a few fixed points near the origin, at several times, so a term that is only active away from every sample point (a piecewise x''^2 branch outside the box) cannot be detected. Write multiplication explicitly (x*x', not xx'), powers with ^, functions sin cos exp log sqrt abs …, constants pi and e.",
      singularitiesContinuum: "The singular points found line up along a line or a curve: the direction is most likely undefined on a whole curve, not just at isolated points; the list shows representative points only.",
      secondOrderNotAffine: "x'' must appear linearly, e.g. x'' + 0.5*x' + x = 0 or x'' = -sin(x); x''^2, sin(x'') and the like cannot be reduced.",
      secondOrderZeroCoefficient: "The coefficient of x'' vanishes (at least at some of the sample points and times), so the equation cannot be solved for x''. Check that x'' really appears and that its coefficient is never zero.",
      secondOrderNoEquation: "Write an equation with = (x'' + x = 0) or just the right-hand side F of x'' = F.",
      secondOrderDoubleEquals: "Use a single “=” between the two sides of the equation (== is a comparison).",
      secondOrderTooManyEquals: "The equation must contain exactly one “=”.",
      secondOrderOtherPrime: "Only the unknown x may carry primes: write x' for dx/dt and x'' for the second derivative. The unknown function is x and t is the independent variable.",
      secondOrderHigherDerivative: "Only the first and second derivatives x' and x'' are supported; x''' and higher cannot be reduced to a planar system.",
      secondOrderPlaceholderTyped: "“xd” / “xdd” is not a symbol of this problem: write x' for the derivative of x and x'' for the second derivative (a constant needs another name).",
      secondOrderUndefinedAtSamples: "The equation is undefined (not a finite number) at most of the sample points used to check it, so it cannot be reduced safely.",
      secondOrderUnknownSymbol: "Unknown symbol “{name}”. The unknown function is x, its derivative is x' (dx/dt, also written v) and its second derivative is x''; t is the independent variable. Allowed symbols: t, x, x', x'', pi, e.",
      secondOrderYSymbol: "In a second-order equation the variables are t (the independent variable), x and x' (dx/dt, also written v); y has no meaning here. Write x' for the derivative of x.",
      xpMin: "x' min",
      xpMax: "x' max",
      snapshotTSecond: "t₀ (snapshot time; initial values and solution curves start here)",
      queryHitSecond: "t = {t}, x = {x}, x' = {y} (±{error})",
      timeDependentNoteSecond: "This is a non-autonomous equation: t appears in F, so the direction field of the phase plane changes with t, and the picture shows the snapshot at t = {t}. Equilibrium points (the constant solutions x ≡ c, the body at rest) and linearized stability are defined for autonomous equations only; they are not attempted here. The solution curves you get by hovering and clicking start at t = {t}.",
      timeDependentShortSecond: "Non-autonomous equation: snapshot at t = {t}, no equilibrium analysis",
      addTrajectory: "Add trajectory",
      queryHeaderAt: "Solution through {start} starting at t = {t0}, asked for {target}:",
      initialValueSecondAutonomous: "Initial value (t₀ = 0)",
      secondOrderInternal: "The tool could not reduce this equation reliably (its own check of the reduction failed). Try writing it as x'' = F with F on the right-hand side, or report the equation.",
      urlQueryTooLong: "The link is too long; all of its parameters were ignored and the defaults are used.",
      featuresBoxDetailFirst: "This is the entered range at the home view and the visible range after zooming or panning. Constant solutions and equation types are scanned inside this range only; conclusions depend on the range examined.",
      featuresBoxDetailSecond: "This is the entered range at the home view and the visible range after zooming or panning. Equilibria (the constant solutions x ≡ c) are scanned inside this range only; conclusions depend on the range examined.",
      view: "View",
      viewPhase: "Phase plane",
      viewTime: "Solution graph",
      viewBoth: "Both",
      captionPhaseSecond: "Phase plane — horizontal x, vertical x' (velocity)",
      captionPhaseSystem: "Phase plane — horizontal x, vertical y",
      captionGraphOne: "Solution graph — horizontal t, vertical {name}",
      captionGraphTwo: "Solution graph — horizontal t, vertical {first} and {second}",
      graphNoClick: "To add a curve, use Initial value on the left or click the phase plane; a click here cannot fix an initial value (it needs {vv} too).",
      graphNoClickWidget: "Click the phase plane to add a curve; a click here cannot fix an initial value (it needs {vv} too).",
      timeSeriesEmptyWidget: "No curve yet: click a point on the phase plane and this picture shows how the solution changes with t.",
      timeFrom: "t from",
      timeTo: "t to",
      showVelocity: "Also draw x'(t)",
      timeSeriesScaleNote: "Solution graph: t horizontally, the solution's value vertically; the axes have different units, so this picture is never to scale.",
      timeSeriesEmpty: "No curve yet: add one under Initial value on the left, or click the phase plane, and this picture shows how the solution changes with t.",
      timeSeriesSpanNote: "Curves are computed for t ∈ [{from}, {to}] at most ({span} time units forward and backward from t₀); outside it the picture is blank, not a zero solution.",
      shownTimeRange: "t ∈ [{tMin}, {tMax}], {names} ∈ [{vMin}, {vMax}] (solution graph)",
      exportTimeRange: "t ∈ [{tMin}, {tMax}], {names} ∈ [{vMin}, {vMax}]",
      timeRangeError: "Invalid t range: the start must be a number smaller than the end. The picture keeps the last valid range.",
      trajectoryCap: "{max} curves kept (the limit): click one to remove it, or clear, before adding another.",
      trajectoryCapHint: "{max} curves kept (the limit): click a kept curve to remove it.",
      clearOwn: "Clear my curves ({count})",
      reportProblem: "Report a problem",
      reportTitle: "Problem report",
      reportPage: "Page: {url}",
      reportBrowser: "Browser: {ua}",
      reportDid: "What I did:",
      reportExpected: "What I expected:",
      reportSaw: "What I saw instead:",
      copyLink: "Copy link",
      copied: "Copied",
      copyLinkFallback: "The clipboard is not available; copy the link below by hand:",
      urlProblems: "These link parameters were invalid and have been ignored (defaults used): {list}.",
      urlReasonQueryTooLong: "link too long, all parameters ignored",
      urlReasonTooLong: "expression over 200 characters",
      urlReasonInvalidExpression: "expression could not be parsed",
      urlReasonNotANumber: "not a number",
      urlReasonNotInteger: "not an integer",
      urlReasonOutOfRange: "outside the allowed range",
      urlReasonInvertedRange: "range minimum is not below its maximum",
      urlReasonTooNarrow: "range too narrow",
      urlReasonBadChoice: "not an allowed value",
      urlReasonTooMany: "more than 20 curve starting points; only the first 20 kept",
      urlReasonMalformedPair: "malformed curve starting point skipped",
      urlReasonUnusedInMode: "not used by this equation type",
      urlReasonBadParamName: "not a valid parameter name (a letter first, then letters, digits or _)",
      urlReasonReservedParamName: "the name already means something (a variable, a constant or a function), so it cannot be a parameter",
      urlReasonDuplicateParam: "the same parameter was given twice; the first value is used",
      params: "Parameters",
      paramsEmptyHint: "Write a letter in the equation (the k in k*y) and it appears here with a value you can change.",
      paramsEmptyHintSecond: "Write a letter in the equation (the k in k*x) and it appears here with a value you can change.",
      paramAdd: "Add a parameter",
      paramRemove: "Remove {name}",
      paramName: "Parameter name",
      paramValue: "Value of {name}",
      paramPending: "{name} is new and starts at {value}. Give it the value you want.",
      paramLooksLikeProduct: "“{name}” is read as ONE parameter; for a product write {product}.",
      paramStillUsed: "The equation still uses {name}, so this row stays. Take {name} out of the equation first.",
      paramNameEmpty: "Give the parameter a name (a letter such as k).",
      paramNameInvalid: "“{name}” is not a valid name: start with a letter, then letters, digits or _.",
      paramNameReserved: "“{name}” already means something here (a variable, a constant such as pi or e, or a function), so it cannot be a parameter. Choose another name.",
      paramNameReservedV: "In a second-order equation v stands for x', so it cannot be a parameter. Choose another name.",
      paramNameTooLong: "The name is too long (at most 24 characters).",
      paramNameDuplicate: "{name} is already listed above; this row is ignored.",
      paramValueEmpty: "{name} needs a value. The picture still uses {name} = {value}.",
      paramValueNotANumber: "The value of {name} is not a number (write a decimal such as 0.8 or -2). The picture still uses {name} = {value}.",
      paramValueOutOfRange: "The value of {name} must be between -{max} and {max}. The picture still uses {name} = {value}.",
      paramsCap: "At most {max} parameters.",
      paramSlider: "Show a slider",
      paramSliderOf: "Slider for {name}",
      sliderMin: "min",
      sliderMax: "max",
      sliderStep: "step",
      sliderRangeNotANumber: "The slider's min, max and step must be numbers. The slider still runs from {from} to {to} in steps of {step}.",
      sliderRangeOutOfRange: "The slider's range must lie between -{max} and {max}. The slider still runs from {from} to {to} in steps of {step}.",
      sliderRangeInverted: "min must be smaller than max. The slider still runs from {from} to {to} in steps of {step}.",
      sliderRangeBadStep: "The step must be greater than 0 and at most max − min. The slider still runs from {from} to {to} in steps of {step}.",
      sliderRangeTooManySteps: "The step is too small (at most {steps} steps across the range). The slider still runs from {from} to {to} in steps of {step}.",
      urlReasonSliderWithoutParam: "there is no parameter of this name",
      urlReasonBadStep: "the step must be greater than 0 and at most the width of the range",
      urlReasonTooManySteps: "the step is too small (at most 10000 steps)",
      aidsHeading: "Show on the picture",
      aidNullclines: "Nullclines",
      aidEigen: "Eigenvalues & eigen-directions",
      aidSeparatrices: "Separatrices of saddles",
      aidsDetail: "Nullclines: the two families of curves x' = 0 (solid) and y' = 0 (dashed); the equilibria are exactly where they cross, so you can see why the equilibria are where they are. Eigenvalues & eigen-directions: lists the eigenvalues and eigenvectors below (exactly for a linear system with constant coefficients, by numerical linearization at each equilibrium otherwise). Real eigenvalues: a short line along each eigenvector (stable: solid, arrows pointing in; unstable: dashed, arrows pointing out); for a linear system the whole line is drawn too, because the whole line is a solution. Complex eigenvalues: two thin arrows Re ξ and Im ξ, the real and imaginary parts of the eigenvector ξ, and a piece of spiral or an ellipse showing the sense of rotation (a closed ellipse only for an exact center of a linear system). The pointer snaps to these lines and to the separatrices when it comes close; hold Alt to keep it from snapping. Separatrices: the four curves that leave each saddle along its eigen-directions (stable manifold solid, unstable manifold dashed, bold and dark); they divide the phase plane into regions with different fates: an initial point on one side of a separatrix and one on the other go to entirely different places. A separatrix is a numerical curve, integrated from a point very close to the saddle on the linearized direction.",
      aidsDetailSecond: "Nullclines: the two families of curves x' = 0 (solid) and x'' = 0 (dashed); the equilibria are exactly where they cross, so you can see why the equilibria are where they are. Eigenvalues & eigen-directions: lists the eigenvalues and eigenvectors below (exactly for a linear system with constant coefficients, by numerical linearization at each equilibrium otherwise). Real eigenvalues: a short line along each eigenvector (stable: solid, arrows pointing in; unstable: dashed, arrows pointing out); for a linear system the whole line is drawn too, because the whole line is a solution. Complex eigenvalues: two thin arrows Re ξ and Im ξ, the real and imaginary parts of the eigenvector ξ, and a piece of spiral or an ellipse showing the sense of rotation (a closed ellipse only for an exact center of a linear system). The pointer snaps to these lines and to the separatrices when it comes close; hold Alt to keep it from snapping. Separatrices: the four curves that leave each saddle along its eigen-directions (stable manifold solid, unstable manifold dashed, bold and dark); they divide the phase plane into regions with different fates: an initial point on one side of a separatrix and one on the other go to entirely different places. A separatrix is a numerical curve, integrated from a point very close to the saddle on the linearized direction.",
      aidsDetailFirst: "Nullclines: the curve where dy/dt = 0 (for a differential form, the two families M = 0 and N = 0). A solution curve crosses it with a horizontal tangent, so it is where solutions have their maxima and minima; the slope has opposite signs on its two sides.",
      legendStableDirection: "stable eigen-direction",
      legendUnstableDirection: "unstable eigen-direction",
      legendSeparatrixStable: "separatrix (stable manifold)",
      legendSeparatrixUnstable: "separatrix (unstable manifold)",
      eigenDirectionStable: "Stable eigen-direction {v} (λ = {l}): solutions on this line run straight into the point. On the picture: solid, arrows pointing in.",
      eigenDirectionUnstable: "Unstable eigen-direction {v} (λ = {l}): solutions on this line run straight out of the point. On the picture: dashed, arrows pointing out.",
      eigenOne: "This is the ONLY eigen-direction: a repeated eigenvalue with a single eigen-direction is exactly what makes a node degenerate.",
      eigenEvery: "Every direction is an eigen-direction here (the linearization is a multiple of the identity), so none is drawn.",
      eigenComplex: "The eigenvalues are complex, so there is no real eigen-direction: solutions turn around the point instead of running in or out along a line. The picture shows two thin arrows Re ξ and Im ξ, the real and imaginary parts of the eigenvector ξ, and a piece of the linearized orbit whose arrow shows the sense of rotation (a closed ellipse only for an exact center of a linear system).",
      lectureMode: "Lecture mode",
      lectureDetail: "For projecting in class: positions stay, evidence is hidden. The coordinates of equilibria and the values of constant solutions are shown (to at most 3 significant digits); eigenvalues, trace and determinant, deviations, thresholds, resolutions and the range lines are hidden, and the text is enlarged. The qualitative conclusions and every caveat stay, in short form. Every line keeps its ⓘ, which opens the full text of that line. Switching recomputes nothing, and what Claude reads is unchanged.",
      lectureJoin: " · ",
      lectureConstantSolution: "Constant solution y = {y}: {stability}",
      lectureNotes: "Notes about this search ({count})",
      lectureQueryFound: "Found: marked on the picture ({count}).",
      lectureMarked: "Marked on the picture ({count}).",
      lectureImplicit: "The implicit solutions are drawn as level curves.",
      lectureImplicitFailed: "The potential failed its own check, so no level curves are drawn.",
      lectureOtherForms: "The other forms: not consistent, ruled out by definition, or untestable.",
      lectureNonUniqueCurve: "! A kept curve passes through a point where uniqueness fails: it is only one of infinitely many solutions.",
      didYouMeanCall: "Did you mean {call}? A function's argument goes in parentheses.",
      openFullPage: "Open full page",
      equationSystem: "x' = {f}, y' = {g}",
      equationExplicit: "dy/dt = {g}",
      equationDifferential: "({M}) dt + ({N}) dy = 0",
      equationSecond: "{equation}",
      presetCustom: "Custom",
      secondOrderImplicitProduct: "“{name}” is missing a multiplication sign; write the multiplication explicitly, e.g. x*x'' or t*x''.",
      downloadPng: "Download PNG",
      downloadFailed: "The picture could not be generated; please try again.",
      exportRange: "{hv} ∈ [{xMin}, {xMax}], {vv} ∈ [{yMin}, {yMax}]",
      exportSnapshot: "t = {t}",
      exportEntered: "entered {range}",
      exportShown: "shown {range}",
      interactionHintTouch: "Tap to preview the curve through a point · hold to keep it · hold a kept curve to remove it · pinch to zoom · drag to pan · double-tap to reset",
      clickToRemove: "Click to remove this trajectory",
      holdToRemove: "Hold to remove this trajectory",
      undo: "Undo",
      initialValue: "Initial value",
      addSolution: "Add solution",
      initialValueEmpty: "Enter {name}.",
      initialValueNotANumber: "{name} must be a number (e.g. -1, 0.5, 1e-3).",
      initialValueOutOfRange: "|{name}| must not exceed {max}.",
      querySolution: "Query the solution",
      queryTrajectory: "Trajectory ({names})",
      queryNoTrajectory: "No kept trajectory yet: click the picture or add an initial value first.",
      queryCondition: "Condition",
      queryRun: "Query",
      queryHeader: "Solution through {start}, asked for {target}:",
      queryHitFirst: "t = {t}, y = {y} (±{error})",
      queryHitSystem: "t = {t}, x = {x}, y = {y} (±{error})",
      queryTimeError: " (±{error})",
      queryTooLong: "The query took too long and was stopped: try a simpler equation or a smaller range.",
    },
    series: {
      legend: "Series and solution formula",
      kindAria: "What to show",
      kindOff: "Off",
      kindSeries: "Power series",
      kindFormula: "Solution formula",
      kindHint: "Write the equation out step by step: as a power series about a point, or, for constant coefficients, split into a homogeneous and a particular part.",
      center: "Expand about t =",
      centerFormula: "Initial values given at t =",
      terms: "Terms through the power {power}",
      termsAria: "Highest power shown",
      initialValues: "Initial values there",
      initialAt: "{name}({t0})",
      sliderOf: "Slider for {name}",
      numberProblem: "{field}: enter a number.",
      unavailableMode: "Available for a first-order equation dy/dt = g(t, y) and for a second-order equation.",
      fixEquationFirst: "The equation cannot be computed yet; the message above the picture says why.",
      chartSeriesBoth: "The partial sum (dashed) and the numerical solution with the same initial values (solid).",
      chartSeriesOnly: "The partial sum (dashed); the numerical solution could not be drawn here.",
      chartNumericalOnly: "The numerical solution with the same initial values (solid); the partial sum lies outside the chart here.",
      chartBand: "The shaded band is the interval where convergence is guaranteed.",
      chartFormula: "The solution {u} (solid) and its two parts {uh} (dashed) and {up} (dotted).",
      legendNumerical: "numerical solution",
      legendPartialSum: "partial sum through {power}",
      legendBand: "guaranteed convergence",
      failNonlinear: "This method needs a linear equation, and {fragment} is not linear in {u}.",
      failUnsupportedFunction: "{fragment} cannot be expanded here: the functions of t it can handle are polynomials and e, sin, cos, sinh, cosh of a linear argument a·t + b.",
      failNonIntegerPower: "{fragment}: only whole-number powers of t can be handled here.",
      failPiecewise: "{fragment}: piecewise definitions and comparisons cannot be handled here.",
      failDivision: "{fragment}: dividing by something that is not a polynomial in t cannot be handled here.",
      failDivisionByZero: "{fragment} divides by zero.",
      failNotFinite: "{fragment} is not a finite number.",
      failTooComplex: "{fragment} is too large to expand here (a degree above {max}, or too many exponential terms).",
      failTooManyDigits: "{fragment} has too many digits to compute exactly here (more than about 1200).",
      seriesNotPolynomialCoefficient: "The power-series method here needs coefficients that are polynomials in t; the coefficient of {d} is {P}.",
      seriesNotPolynomialRhs: "The power-series method here needs a right-hand side that is a polynomial in t; here it is {G}.",
      formulaNotConstant: "The solution formula needs constant coefficients; the coefficient of {d} is {P}, which changes with t. The power-series method handles such equations.",
      approximateNote: "π, e or a function value entered as its 16-digit decimal, so the fractions are exact for that decimal, not for the true value.",
      roundedNote: "Fractions with more than 16 digits are shown as decimals rounded to 6 significant digits.",
      digitsCap: "The exact fractions grew past about 1200 digits, so the computation stopped at {power}.",
      tooExpensive: "This expansion takes too long to compute here (its exact fractions grow too fast); try the expansion point t = 0 or a simpler equation.",
      seriesTitle: "Power series about t = {t0}",
      stepEquation: "The equation",
      linearForm: "As a linear equation: {equation}",
      cleared: "(both sides multiplied by {den} to clear the denominator)",
      cancelledFactor: "(every term has the common factor {g}, which is cancelled; its zeros are not singular points of the equation)",
      cancelledFactorPlain: "(every term has the common factor {g}, which is cancelled)",
      stepOrdinary: "An ordinary point",
      stepSingular: "A singular point",
      ordinaryConstant: "The coefficient of {d} is the constant {P} ≠ 0, so every t is an ordinary point.",
      ordinaryAt: "The coefficient of {d} is {P}; at t = {t0} it equals {value} ≠ 0, so t = {t0} is an ordinary point.",
      shifted: "In powers of {s}: {list}.",
      stepAnsatz: "Assume a power series",
      ansatz: "{u}(t) = {sum}, where the coefficients {an} are numbers to be found.",
      derivatives: "Differentiating term by term: {list}.",
      stepSubstitute: "Substitute and shift the index",
      substituteIntro: "Each term of the equation becomes a sum. Shift the index so that every sum contains {power} ({k} is the index before the shift):",
      stepCollect: "Collect the coefficient of {power}",
      collectAll: "Every sum starts at {n} = 0, so for every {n} ≥ 0:",
      collectSeparately: "The sums start at different values of {n}, so the first ones are taken separately:",
      lowLine: "{n} = {value}: {equation}, so {solved}.",
      lowLineDirect: "{n} = {value}: {equation}.",
      generalLine: "{n} ≥ {from}: {equation}.",
      stepRecurrence: "The recurrence relation",
      recurrence: "{formula}, for {n} ≥ {from}.",
      freeCoefficients2: "{a0} and {a1} can be chosen freely; the recurrence then fixes every other coefficient.",
      freeCoefficients1: "{a0} can be chosen freely; the recurrence then fixes every other coefficient.",
      stepCoefficients: "The first coefficients",
      stepSplit: "Split the series",
      split2: "Grouping the terms with {a0} and the terms with {a1}: {split}, where",
      split1: "Factoring out {a0}: {split}, where",
      polynomialNote: "{name} is a polynomial: the recurrence makes every coefficient after {power} zero.",
      particularNote: "{name} is the part that comes from the right-hand side {G}.",
      initialMeaning2: "{a0} = {u}({t0}) and {a1} = {up}({t0}): the two initial values.",
      initialMeaning1: "{a0} = {u}({t0}): the initial value.",
      shownThrough: "Shown through {power}; the dots stand for the higher powers.",
      stepRadius: "Where the series converges",
      radiusInfinite: "The equation has no singular point (the coefficient of {d} has no zero that survives cancelling common factors), so the series converges for every t.",
      radiusFinite: "The nearest singular point (a zero of the coefficient of {d}) is {points}, at distance {rho} from the expansion point, so the series converges at least for {interval}.",
      radiusNote: "It may converge on a larger interval; the theorem guarantees this one.",
      radiusBound: "Some singular points (zeros of the coefficient of {d}) could not be located exactly; still, none lies within {rho} of the expansion point, so the series converges at least for {interval}.",
      frobeniusRadiusBound: "Some other singular points could not be located exactly; still, none lies within {rho} of the expansion point, so the series converge at least for 0 < {interval}.",
      stepInitial: "With the chosen initial values",
      initialLine: "{conditions}: {u}(t) = {series}",
      singularTitle: "t = {t0} is a singular point",
      singularLine: "The coefficient of {d} is {P}, which is 0 at t = {t0}, so the ordinary power-series method about t = {t0} does not apply (about any center where it is not 0, it does).",
      regularSingular: "t = {t0} is a regular singular point, where the Frobenius method applies: {u}(t) = {sum}, with the exponent {r} a root of the indicial equation {indicial} = 0: {roots}.",
      irregularSingular: "t = {t0} is an irregular singular point: neither the power-series method nor the Frobenius method applies there.",
      stepFrobenius: "The Frobenius series",
      frobeniusAnsatz: "Assume {u}(t) = {sum} with {a0} ≠ 0, and take {a0} = 1.",
      frobeniusRoot: "For {r} = {root}: {equation} for {n} ≥ 1, so {recurrence}.",
      frobeniusFree: "At {n} = {index} the factor of {an} is 0 and so is the right-hand side, so {aN} is free; take {aN} = 0.",
      frobeniusSecondSeries: "The two roots do not differ by a whole number, so the second root gives a second, independent series:",
      frobeniusSecondLucky: "The two roots differ by the whole number {gap}, and still the second root gives a series:",
      frobeniusLogEqual: "The two indicial roots are equal, so the second solution contains the term {log}; this tool does not expand it.",
      frobeniusLogInteger: "The two indicial roots differ by the whole number {gap} and the recurrence of the smaller one fails at {n} = {gap}, so the second solution contains the term {log} (times a constant); this tool does not expand it.",
      frobeniusUndecided: "The two indicial roots differ by the whole number {gap}; whether the second solution needs a logarithm is decided at {n} = {gap}, beyond what could be computed here, so it is not expanded.",
      frobeniusRadius: "The series converge at least for 0 < {interval}, up to the nearest other singular point {points}.",
      frobeniusRadiusInfinite: "There is no other singular point, so the series converge for every t ≠ {t0}.",
      frobeniusForcing: "The equation has a right-hand side; this tool expands the Frobenius series of homogeneous equations only.",
      frobeniusNotRational: "The indicial roots are not rational numbers, so this tool does not expand the Frobenius series.",
      formulaTitle: "Solution formula: {split}",
      stepSplitF: "Split the solution",
      splitIntro: "{uh} solves the homogeneous equation {homogeneous} and {up} is one particular solution of the full equation; then {u} = {uh} + {up}.",
      homogeneousOnly: "The right-hand side is 0: the equation is homogeneous and {u} = {uh}.",
      stepCharacteristic: "The characteristic equation",
      characteristic: "Trying {u} = {trial} gives {chi} = 0.",
      discriminant: "Discriminant Δ = {expr} = {value}.",
      casePositive: "Δ > 0, two different real roots: {roots}.",
      caseZero: "Δ = 0, one double real root: {roots}.",
      caseNegative: "Δ < 0, two complex conjugate roots: {roots}.",
      singleRoot: "One root: {roots}.",
      stepHomogeneous: "The homogeneous solution",
      homogeneous: "{uh}(t) = {form}, with arbitrary constants {constants}.",
      homogeneous1: "{uh}(t) = {form}, with an arbitrary constant {constants}.",
      behaviorDecay: "Every root has a negative real part, so {uh} → 0 as t grows.",
      behaviorGrow: "A root has a positive real part, so {uh} grows without bound unless its constant is 0.",
      behaviorOscillate: "The roots are purely imaginary, so {uh} oscillates with a constant amplitude and the period {period}.",
      behaviorLinear: "0 is a double root, so {uh} is a linear function of t.",
      behaviorConstant: "A root is 0, so constants solve the homogeneous equation and {uh} does not tend to 0.",
      dampingUndamped: "As a mass-spring system (positive mass and stiffness, no damping term): undamped, it oscillates forever.",
      dampingUnder: "As a mass-spring system (positive mass, damping and stiffness): underdamped, it oscillates while it decays.",
      dampingCritical: "As a mass-spring system (positive mass, damping and stiffness): critically damped, it returns without oscillating, as fast as any non-oscillating motion can.",
      dampingOver: "As a mass-spring system (positive mass, damping and stiffness): overdamped, it returns without oscillating.",
      stepParticular: "A particular solution (undetermined coefficients)",
      particularTry: "For the term {term} of the right-hand side, try {trial} {unknowns}",
      trialCoefficients: "({names} are the coefficients to be found).",
      trialCoefficient: "({names} is the coefficient to be found).",
      resonance: "{mu} is a {multiplicity} of the characteristic equation, so the trial carries the factor {factor}: this is resonance.",
      multiplicity1: "simple root",
      multiplicity2: "double root",
      particularFound: "Substituting and comparing coefficients: {up}(t) = {value}.",
      superposition: "By superposition {up} = {sum}.",
      checkResidualFailed: "Check failed: substituting {up} into the equation does not give the right-hand side exactly. Please report this equation.",
      checkExactOnly: "Check: substituting {up} into the equation gives the right-hand side exactly, and the constants reproduce the initial values.",
      formulaNearResonance: "A forcing frequency entered as a 16-digit decimal (π, √2, or a number with more digits than floating point keeps) agrees with a natural frequency to within its rounding: the exact formula for that decimal has coefficients near 10¹⁵ and says nothing useful. If the two frequencies are meant to be equal, this is resonance (the trial gets a factor t), which this tool writes out exactly only for rational frequencies.",
      formulaOverflow: "The numbers of this solution formula exceed the range of floating point when the initial values are given at t = {t0}; choose a time closer to 0.",
      formulaOverflowFixed: "The numbers of this solution formula exceed the range of floating point (beyond about 10³⁰⁸), so it cannot be evaluated here.",
      chartCancellation: "The terms of the formula cancel beyond what floating point can draw, so the chart shows the numerical solution with the same initial values instead.",
      approximateLiteralNote: "A number was typed with more digits than floating point keeps (or beyond its range) and is read as the nearest floating-point number, so the fractions are exact for that number.",
      formulaRhsNotQuasiDivided: "The solution formula needs a right-hand side built from polynomials, e^(a·t), sin and cos; once the equation is divided by the coefficient of {top}, the right-hand side is {G}.",
      dividedExponential: "(every term is divided by {e}, which is never zero)",
      preparedEquation: "{steps}, the equation reads {equation}.",
      prepCleared: "multiplied by {den} to clear the denominator",
      prepCommon: "with the common factor {g} of every term cancelled",
      prepDivided: "divided by {e}, which is never zero",
      prepJoin: ", ",
      failExponentTooLarge: "{fragment}: a whole exponent above 2⁵³ (about 9·10¹⁵) is not supported here.",
      failInvalidArgument: "{fragment}: the number of decimals in round must be a whole number from 0 to 15.",
      failNoSecondDerivative: "The coefficient of x'' in {fragment} is identically 0, so this is not a second-order equation.",
      centerName: "The expansion point t",
      centerFormulaName: "The time t of the initial values",
      formulaRhsNotQuasi: "The solution formula needs a right-hand side built from polynomials, e^(a·t), sin and cos; here it is {G}.",
      formulaNotConstantNoSeries: "The solution formula needs constant coefficients; the coefficient of {d} is {P}, which changes with t.",
      stepConstants: "The constants from the initial values",
      constants: "From {conditions}: {values}.",
      constantsApprox: "From {conditions}: {values} (rounded to 6 significant digits; the check uses the unrounded values).",
      stepSolution: "The solution",
      steadyState: "In the long run {uh} → 0, so {u}(t) ≈ {up}(t): {up} is the steady state and {uh} the transient.",
      checkOk: "Check: substituting {up} into the equation gives the right-hand side exactly, the constants reproduce the initial values, and for {range} the formula agrees with the numerical solution to within {deviation}.",
      checkFailed: "Check failed: for {range} the formula and the numerical solution differ by up to {deviation}, although substituting {up} gives the right-hand side exactly. Please report this equation.",
      checkOkHomogeneous: "Check: every term of the formula solves the equation (its exponent is a root of the characteristic equation), the constants reproduce the initial values, and for {range} the formula agrees with the numerical solution to within {deviation}.",
      checkFailedHomogeneous: "Check failed: for {range} the formula and the numerical solution differ by up to {deviation}, although every term of the formula solves the equation. Please report this equation.",
      checkExactOnlyHomogeneous: "Check: every term of the formula solves the equation (its exponent is a root of the characteristic equation), and the constants reproduce the initial values.",
      checkUnresolvable: "Check: substituting {up} into the equation gives the right-hand side exactly, and the constants reproduce the initial values. A comparison with the numerical solution is not made here: the terms of the formula are up to {ratio} times the size of the solution and cancel, so rounding alone could approach the check's tolerance.",
      checkUnresolvableHomogeneous: "Check: every term of the formula solves the equation, and the constants reproduce the initial values. A comparison with the numerical solution is not made here: the terms of the formula are up to {ratio} times the size of the solution and cancel, so rounding alone could approach the check's tolerance.",
      formulaNearResonanceExponent: "An exponent of the right-hand side entered as a 16-digit decimal (π, √2, or a number with more digits than floating point keeps) agrees with a root of the characteristic equation to within its rounding: the exact formula for that decimal has coefficients near 10¹⁵ and says nothing useful. If the two are meant to be equal, the trial gets a factor t, which this tool writes out exactly only for rational exponents.",
      tooExpensiveFormula: "This solution formula takes too long to compute here (its exact fractions grow too fast); try a simpler right-hand side.",
      budgetExceeded: "This takes too long to compute here; try a simpler equation.",
      formulaNotConstantDivided: "The solution formula needs constant coefficients; once the equation is divided by the coefficient of {top}, the coefficient of {d} is {P}, which changes with t. The power-series method handles such equations.",
      formulaNotConstantDividedNoSeries: "The solution formula needs constant coefficients; once the equation is divided by the coefficient of {top}, the coefficient of {d} is {P}, which changes with t.",
      roundedNoteDistinct: "Fractions with more than 16 digits are shown as decimals rounded to 6 significant digits; exponents and frequencies keep {digits}, so that different values look different.",
    },
    eigen: {
      title: "Eigenvalues and eigenvectors",
      titleExact: "Eigenvalues and eigenvectors (linear system with constant coefficients, exact)",
      titleNumeric: "Eigenvalues and eigenvectors (linearization at each equilibrium, numerical)",
      stepMatrix: "Matrix form",
      stepCharacteristic: "Characteristic equation",
      stepEigenvalues: "Eigenvalues",
      stepEigenvectors: "Eigenvectors",
      stepType: "Type of the equilibrium",
      stepSolution: "General solution",
      stepAt: "Equilibrium {point}",
      matrixForm: "The system reads (x', y') = {A}·(x, y) with {A} = {matrix}",
      matrixFormAffine: "The system reads (x', y') = {A}·(x, y) + {b} with {A} = {matrix}",
      matrixFormSecond: "Let v = x'; the equation becomes (x', v') = {A}·(x, v) with {A} = {matrix} (the picture's vertical coordinate is v = x')",
      matrixFormSecondAffine: "Let v = x'; the equation becomes (x', v') = {A}·(x, v) + {b} with {A} = {matrix} (the picture's vertical coordinate is v = x')",
      equilibriumOrigin: "Equilibrium: det {A} ≠ 0, so x' = 0, y' = 0 has only the zero solution; the equilibrium is the origin {point}.",
      equilibriumOriginSecond: "Equilibrium: det {A} ≠ 0, so x' = 0, x'' = 0 has only the zero solution; the equilibrium is (x, x') = {point}.",
      equilibriumPoint: "Equilibrium: det {A} ≠ 0, and solving x' = 0, y' = 0 gives the only equilibrium (x, y) = {point}.",
      equilibriumPointSecond: "Equilibrium: det {A} ≠ 0, and solving x' = 0, x'' = 0 gives the only equilibrium (x, x') = {point}.",
      equilibriumConstant: "That is the constant solution x ≡ {c}.",
      equilibriumLine: "det {A} = 0: the equilibria are not one point but the whole line through {through} in the direction {direction}.",
      equilibriumLineSecond: "det {A} = 0: the equilibria are not one point but the whole line x' = 0: every constant is a solution of the equation.",
      equilibriumPlane: "{A} = 0 and the constant terms are 0: every point is an equilibrium.",
      equilibriumNone: "det {A} = 0 and x' = 0, y' = 0 have no common solution: this system has no equilibrium.",
      equilibriumNoneSecond: "det {A} = 0, and with x' = 0, x'' = 0 the equation has no solution: there is no constant solution and so no equilibrium.",
      characteristic: "det({A} − λ{I}) = {polynomial} = 0",
      traceDet: "where tr {A} = {trace}, det {A} = {det}.",
      discriminant: "Discriminant (tr {A})² − 4 det {A} = {disc}{sign}",
      discPositive: " > 0: two different real eigenvalues.",
      discNegative: " < 0: a pair of complex conjugate eigenvalues.",
      discZero: ": one repeated eigenvalue.",
      characteristicSecond: "This is exactly the characteristic equation you get by putting x = {exp} into the equation: the eigenvalues λ are the characteristic roots.",
      discriminantName: "the discriminant",
      eigenvalueRepeated: "λ₁ = λ₂ = {l}",
      complexParts: "Real part α = {alpha}, imaginary part β = {beta}.",
      eigenvectorOf: "Eigenvector of λ{i} (solve ({A} − λ{i}{I})·ξ = 0): ξ{i}{rel}{v}",
      eigenvectorOnly: "There is only one eigenvector direction: ξ{rel}{v} (exactly what makes a node degenerate).",
      eigenvectorOnlyZero: "There is only one eigenvector direction: ξ{rel}{v}.",
      generalized: "A generalized eigenvector η solves ({A} − λ{I})·η = ξ: η{rel}{w}.",
      eigenvectorEvery: "{A} = λ{I}: every nonzero vector is an eigenvector.",
      eigenvectorComplex: "Eigenvector of λ = α + βi: ξ{rel}{v}",
      complexReIm: "Real part Re ξ{rel}{re}, imaginary part Im ξ{rel}{im} (ξ = Re ξ + i·Im ξ).",
      typeSaddle: "det {A} < 0, one positive and one negative eigenvalue: a saddle.",
      typeNode: "det {A} > 0 and discriminant > 0, two eigenvalues of the same sign: {kind} node.",
      typeStar: "{A} = λ{I}: {kind} star node; every ray from the equilibrium is an orbit.",
      typeDegenerate: "A repeated eigenvalue with a single eigen-direction: {kind} degenerate node.",
      typeSpiral: "Discriminant < 0 and tr {A} ≠ 0: {kind} spiral, turning {sense}.",
      typeCenter: "Discriminant < 0 and tr {A} = 0: the eigenvalues are purely imaginary, so this is a center; the orbits are closed ellipses around the equilibrium, traversed {sense}.",
      typeCenterRounded: "Discriminant < 0, and with the 16-digit decimals put in, tr {A} = 0: the eigenvalues of this approximate system are purely imaginary, a center; the true system may also be a very weak spiral (see the note below).",
      typeZero: "det {A} = 0: one eigenvalue is 0 (non-hyperbolic).",
      stable: "a stable",
      unstable: "an unstable",
      ccw: "counterclockwise",
      cw: "clockwise",
      solutionNoEquilibrium: "No equilibrium: the solution contains polynomial terms in t, so no general solution is written here.",
      solutionPlane: "{u} = ({c1}, {c2}): every solution is constant.",
      solutionWithValues: "with λ₁, λ₂, ξ₁, ξ₂ as above.",
      solutionWithValuesSecond: "with λ₁, λ₂ as above.",
      solutionWithVectors: "with ξ, η as above.",
      solutionComplexValues: "with α, β, Re ξ, Im ξ as above.",
      solutionComplexValuesSecond: "with α, β as above.",
      noteLines: "The thin straight lines through the equilibrium in the picture are the eigenvector directions: for a linear system each whole line is a solution (a straight-line solution). The pointer snaps to a line within 12 pixels; hold Alt while moving to keep it from snapping.",
      noteRotationClosed: "At the equilibrium the picture draws the two thin arrows Re ξ and Im ξ and a closed ellipse: the ellipse is an orbit of this linear system, and its arrow shows the sense of rotation.",
      noteRotationOpen: "At the equilibrium the picture draws the two thin arrows Re ξ and Im ξ and an open piece of an orbit whose arrow shows the sense of rotation; only a piece is drawn, never a closed curve.",
      noteStar: "At a star node every direction is an eigen-direction, so none is drawn and nothing snaps.",
      noteCenterExact: "A numerical classification of the equilibrium can only say \"center or weak spiral\"; this is the exact computation: the eigenvalues of this linear system really are purely imaginary, so it is a center.",
      noteZeroNoSnap: "With a zero eigenvalue there is no single straight-line solution to snap to, so no eigen-direction is drawn.",
      noteFormulaPanel: "The complete steps from the initial values to the constants {c1}, {c2} are in the \"Series and solution formula\" panel under \"Solution formula\".",
      noteApproximate: "A coefficient contains π, e, a function value or a decimal with more than 16 digits, and enters as the nearest 16-digit decimal: the results above are exact for that approximate system.",
      noteBorderline: "Note: {what} is extremely close to 0 (within 10⁻¹² of the matrix's own size), so rounding to 16 digits could change the type above.",
      noteBorderlineZero: "Note: {what} is exactly 0, but only because approximate coefficients cancelled: the type above holds for the true system only if these terms cancel exactly there too (as π and −π do); otherwise {what} is an extremely small nonzero number and the type may differ.",
      noteRounded: "Fractions whose numerator and denominator together have more than 16 digits are shown as decimals with 6 significant digits; an equation containing such a decimal holds only to the digits shown.",
      noteVectorDecimal: "A vector whose exact components have too many digits is scaled to first component 1 and written in decimals (with \"≈\").",
      notLinear: "{fragment} is not linear in x and y, so this is not a linear system: below, the Jacobian linearizes it at each equilibrium (numerically), which describes the solutions only near that point.",
      notLinearSecond: "{fragment} is not linear in x and x', so this is not a linear equation: below, the Jacobian linearizes it at each equilibrium (numerically), which describes the solutions only near that point.",
      notConstant: "A coefficient or the constant part depends on t, so this is not a linear system with constant coefficients: below, it is linearized at each equilibrium (numerically).",
      notReadableSize: "The equation is too complex to read exactly as a linear system: below, it is linearized at each equilibrium (numerically).",
      budgetNote: "Reading this exactly as a linear system took longer than the time budget: below, it is linearized at each equilibrium (numerically).",
      notReadable: "Cannot read this exactly as a linear system with constant coefficients ({fragment}): below, it is linearized at each equilibrium (numerically).",
      notReadableParse: "The equation does not parse yet, so it cannot be read as a linear system.",
      jacobianNotFinite: "The Jacobian has no finite value here: no eigenvalue is available.",
      numericVector: "ξ{i} ≈ {v} (λ{i} ≈ {l})",
      numericVectorOnly: "Only one eigen-direction: ξ ≈ {v} (λ ≈ {l})",
      numericComplex: "Eigenvector of the eigenvalue with positive imaginary part: ξ ≈ {xi}, Re ξ ≈ {re}, Im ξ ≈ {im}; turning {sense}.",
      numericUndecided: "An eigenvalue is zero to numerical precision (non-hyperbolic): the linearization cannot decide, so no eigen-direction is drawn.",
      timeDependent: "The system contains t (non-autonomous): the picture is a snapshot at one instant, there are no equilibria, and so there are no eigenvalues to compute.",
      timeDependentSecond: "The equation contains t (non-autonomous): the picture is a snapshot at one instant, there are no equilibria, and so there are no eigenvalues to compute.",
      noEquilibrium: "No equilibrium was found in the picture's range, so there is no eigenvalue to give. Zoom or change the range to look elsewhere.",
      linearizedOnly: "A linearization describes the solutions only near the equilibrium. Snapping: at a saddle the pointer snaps to the separatrices; at a node only to the short drawn segments (an approximation).",
      linearizedOnlyText: "A linearization describes the solutions only near the equilibrium.",
      hintLine: "straight-line solution, λ{rel}{l}",
      hintSegment: "near an eigen-direction (approx.)",
      hintBranchStable: "stable separatrix",
      hintBranchUnstable: "unstable separatrix",
      toward: "straight into the equilibrium",
      awayFrom: "straight away from the equilibrium",
      snapLine: "Snapped to the eigen-direction{v} of the equilibrium {point} (λ{rel}{l}): this is a linear system, so the whole line is a solution, and the solution from here runs along it {toward}.",
      snapSegment: "Snapped near the eigen-direction (λ ≈ {l}) of the equilibrium {point}: this is not a linear system, so the eigen-direction describes the solutions only approximately, near the point; the farther away, the larger the difference.",
      snapBranchStable: "Snapped to the stable separatrix of the saddle {point} (a numerically computed curve): the solution from here runs toward the saddle, but numerically it can never lie exactly on the separatrix, so near the saddle it leaves along one side.",
      snapBranchUnstable: "Snapped to the unstable separatrix of the saddle {point} (a numerically computed curve): the solution from here runs along it, away from the saddle.",
      snapAlt: "Hold Alt while moving to keep the pointer from snapping.",
      snapTouch: "On a touch screen a tap within 12 pixels of these lines always snaps; to start just beside a line, zoom in first.",
      firstOrderNotApplicable: "Eigenvalues and eigen-directions: a first-order equation has a single unknown function and no eigenvectors, so they do not apply here.",
      legendEigenLine: "straight-line solution (linear)",
      legendRotation: "Re ξ, Im ξ and the sense of rotation",
      switchHint: "Eigenvalues and eigen-directions: lists the eigenvalues and eigenvectors below, draws the eigen-directions in the picture, and snaps the pointer to them.",
    },
    ocean: {
      brand: "Ekman's equation",
      brandSub: "How wind moves the ocean",
      expDrag: "Drag",
      expLatitude: "Latitude",
      expHemisphere: "Hemisphere",
      expExplore: "Explore",
      titleDrag: "Which current slows down?",
      titleLatitude: "Which current turns fastest?",
      titleHemisphere: "Can identical eigenvalues give opposite turns?",
      titleExplore: "Change the drag and the latitude",
      subDrag: "No drag (k = 0) and drag k = 0.03 per hour, both at 30° N.",
      subLatitude: "15° N, 30° N and 60° N, all with drag k = 0.01 per hour.",
      subHemisphere: "30° N and 30° S, both with drag k = 0.03 per hour.",
      subExplore: "One current; the sliders work while it runs.",
      startsEast: "Every current starts at U = 1 m/s due east.",
      modelLead: "After the wind stops",
      modelEquations: "u′ = fv − ku,   v′ = −fu − kv",
      modelEigen: "λ = −k ± if",
      modelCoriolis: "f = 2Ω sin φ",
      modelSymbols: "φ: latitude, Ω: Earth's rotation rate",
      twoSentences: "{a} {b}",
      switchLanguage: "中文",
      fullscreen: "Full screen",
      home: "Vector field tool",
      experimentsAria: "Experiments",
      play: "Play",
      pause: "Pause",
      replay: "Play again",
      restart: "Restart",
      slower: "Slower",
      faster: "Faster",
      rate: "{r} h per second",
      clock: "t = {t} h",
      stoppedAt: "Stopped at {t} h",
      hoursValue: "{v} h",
      timelineAria: "Time in hours",
      answerShow: "Show the answer",
      answerHide: "Hide the answer",
      answerHeading: "Answer",
      keysHint: "Keys: Space play/pause · Q answer · 1–4 (or 9 7 6) experiment · ← → view · E T P picture · R restart · [ ] speed · F full screen",
      keysHintExplore: "Keys: Space play/pause · 1–4 (or 9 7 6) experiment · ← → view · E T P picture · R restart · [ ] speed · F full screen",
      chartVelocity: "Velocity",
      chartsAria: "Second picture",
      chartEigen: "Eigenvalues",
      chartTime: "u over time",
      chartPosition: "Position",
      axisU: "Eastward velocity u (m/s)",
      axisV: "Northward velocity v (m/s)",
      axisRe: "Real part (per hour)",
      axisIm: "Imaginary part (per hour)",
      axisT: "Time (h)",
      axisX: "Eastward displacement (km)",
      axisY: "Northward displacement (km)",
      noteVelocity: "Each point is a velocity. The open circle is the start, (1, 0); the distance from the origin is the speed.",
      noteArrows: "The short arrows are the initial directions (u′(0), v′(0)) = (−kU, −fU).",
      noteEigen: "Each current's pair λ = −k ± if. The real part sets the decay, the imaginary part the rate of turning.",
      noteTime: "One component only: u(t) = e⁻ᵏᵗ cos(ft). The speed includes both components.",
      notePosition: "The buoy's displacement from its start: x′ = 3.6u, y′ = 3.6v (km, hours).",
      colCurrent: "Current",
      colLambda: "λ (per hour)",
      colPeriod: "One turn (h)",
      colSpeed: "Speed (m/s)",
      colU: "u (m/s)",
      colV: "v (m/s)",
      tableAt: "At t = {t} h",
      currentK: "k = {k}",
      currentBoth: "k = {k}, {lat}",
      latNorth: "{v}° N",
      latSouth: "{v}° S",
      latEquator: "Equator",
      lambdaPair: "{re} ± {im}i",
      lambdaImag: "±{im}i",
      lambdaDouble: "{re} (twice)",
      noTurn: "none",
      sliderK: "Drag k",
      sliderLat: "Latitude φ",
      perHour: "{v} per hour",
      kindSpiralSink: "Spiral sink",
      kindSpiralSource: "Spiral source",
      kindCenter: "Center",
      kindStarSink: "Sink without turning",
      kindStarSource: "Source without turning",
      kindFrozen: "Every velocity stays as it is",
      stableAsym: "asymptotically stable",
      stableNoDecay: "stable, no decay",
      unstable: "unstable",
      rotCw: "turns clockwise",
      rotCcw: "turns counterclockwise",
      rotNone: "does not turn",
      classLine: "{kind}: {stability}, {rotation}.",
      ansDrag: "The current with drag. Its speed is R(t) = e⁻ᵏᵗ: at {t} h it is {slow} m/s, while the current without drag keeps {fast} m/s. Drag moves λ = −k ± if to the left; the imaginary part stays, and both currents take {period} h per turn.",
      ansLatitude: "The current at {fastest}. One turn takes T = 2π/|f|: {periods}. With the same drag all three speeds are {speed} m/s at {t} h: latitude changes the imaginary part of λ, not the real part.",
      periodAt: "{T} h at {lat}",
      listSep: ", ",
      ansHemisphere: "Yes. Both currents have λ ≈ {lambda} per hour: f changes sign, f² does not. The direction comes from the equation: v′(0) = −fU is negative at {north}, so the current turns south (clockwise), and positive at {south}, so it turns north (counterclockwise). At {t} h, v = {vN} and {vS} m/s, at the same speed {speed} m/s.",
      ansHemispherePosition: "The buoy at {north} is then {east} km east and {southKm} km south of where it started.",
    },
    ekman: {
      viewsAria: "Views",
      viewSpiral: "Ekman spiral",
      viewStops: "Wind stops",
      simulatorGroup: "Simulator",
      titleSpiral: "Which way does the water go?",
      question1: "The wind blows north. Which way does the surface water move?",
      question2: "Add up all the moving water, top to bottom. Which way does the total move?",
      questionNumber: "Q{n}",
      steadyLead: "Steady wind",
      steadyEquation: "A W″ = i f W",
      steadyConditions: "ρ A W′(0) = τ,   W → 0 deep down",
      steadyDepth: "d = √(2A/|f|)",
      steadySymbols: "W = u + iv: velocity (east real, north imaginary) · z: height, 0 at the surface, negative below · W′ = dW/dz · A: how strongly the layers rub · f = 2Ω sin φ: the spin at latitude φ (Ω: rotation rate) · τ: wind stress, pointing where the wind blows (here north: τ = i|τ|) · ρ = 1025 kg/m³: density of seawater · d: Ekman depth",
      sliderA: "Friction A",
      valueA: "{v} m²/s",
      sliderWind: "Wind U₁₀",
      sliderWindSpeed: "Wind speed",
      valueWind: "{v} m/s",
      stressNote: "|τ| = {tau} N/m²",
      tauNote: "|τ| = ρₐ C_D U₁₀²: air density ρₐ = 1.2 kg/m³ (the Earth's), drag coefficient C_D = 0.0013, U₁₀: wind speed 10 m above the sea.",
      profileAria: "Friction with depth",
      profileConstant: "same",
      profileWeaker: "weaker",
      profileStronger: "stronger",
      profileFormulaWeaker: "A(z) = 0.02 + 0.18 e^(z/40) m²/s, z in m. Here (A W′)′ = i f W is solved numerically.",
      profileFormulaStronger: "A(z) = 0.02 + 0.10 (1 − e^(z/40)) m²/s, z in m. Here (A W′)′ = i f W is solved numerically.",
      sliderDepth: "Look at depth",
      valueDepth: "{v} m",
      cameraAria: "Camera",
      view3d: "3D",
      viewAbove: "From above",
      zoomAria: "Zoom",
      zoomIn: "Zoom in",
      zoomOut: "Zoom out",
      zoomValue: "{v}×",
      zoomReset: "Back to 1×",
      sliderSpin: "Rotation Ω",
      valueSpin: "{v} × Earth",
      spinNone: "none",
      spinPresetsAria: "Rotation of a world",
      spinNoteSecond: "One rotation in {turn}; at this latitude f = {f} /s.",
      spinNoteHour: "One rotation in {turn}; at this latitude f = {f} per hour.",
      spinNoteNone: "Without rotation f = 0.",
      turnDays: "{h} h ({days} days)",
      worldEarth: "Earth",
      worldMars: "Mars",
      worldMoon: "Moon",
      supposeMars: "Suppose Mars had an ocean, and air like the Earth's.",
      supposeMoon: "Suppose the Moon had an ocean, and air like the Earth's.",
      dragHint: "Drag to turn the picture; scroll, pinch or − + to zoom.",
      canvasWind: "wind {v} m/s",
      canvasSurface: "surface {v} cm/s",
      canvasTotal: "total flow {v} m²/s",
      canvasNorth: "N",
      canvasEast: "E",
      canvasUnit: "cm/s",
      canvasDepthTick: "{v} m",
      canvasD: "d = {v} m",
      canvasDBeyond: "d = {v} m, deeper than shown",
      canvasDLeft: "37% remains",
      canvasStill: "still water",
      canvasFloor: "sea floor",
      canvasWindStopped: "wind (stopped)",
      canvasNoSolution: "f = 0: no steady current",
      note3d: "Teal arrows: the current at each depth, its length read on the rings (cm/s); their tips trace the Ekman spiral. The dark disk is always 5 cm/s; a faster current draws it in, and new rings follow outside it. Open arrowheads show only a direction.",
      steadyEquationProfile: "(A W′)′ = i f W",
      sliderLatitude: "Latitude",
      dirEast: "east",
      dirWest: "west",
      ghostNote: "Dashed: the slides' case (Earth, 30° N, A = 0.1 m²/s, wind 8 m/s).",
      tableNoteConstant: "At d, 2d and πd the angles are the same for every rotation, latitude, A and wind: these only move the depths and change the speeds.",
      cardSurface: "Surface current",
      cardTotal: "Total flow",
      cardSurfaceValue: "{speed} cm/s, {angle}° to the {side} of the wind",
      cardTotalValue: "{M} m²/s, {angle}° to the {side} of the wind",
      cardSlides: "the slides' case",
      cardTimes: "{n} × the dashed one",
      sideRight: "right",
      sideLeft: "left",
      depthLine: "Ekman depth d = √(2A/|f|) = {d} m: roughly how deep the wind moves the water. Each d deeper leaves 37% of the speed and turns the current 57° more. More friction A carries the wind's push deeper, so d grows; a larger |f| (faster rotation, higher latitude) turns the water aside sooner, so d shrinks.",
      probeLine: "At {z} m: {speed} cm/s, {angle}° to the {side} of the wind.",
      equatorNote: "When f = 0 (on the equator, or without rotation) the problem has no solution: A W′ = τ/ρ at every depth, so W never levels off and cannot vanish deep down.",
      tableCaption: "The current at each depth",
      colDepth: "Depth",
      colSpeedCm: "Speed (cm/s)",
      colAngleRight: "Angle right of wind",
      colAngleLeft: "Angle left of wind",
      rowDepth: "{v} m",
      rowDepthTag: "{v} m ({tag})",
      tagD: "d",
      tag2d: "2d",
      tagPid: "πd",
      angleDeg: "{v}°",
      angleOpposite: "{v}° (opposite)",
      answerHeading: "Answers",
      answer1Constant: "Answer 1: the surface water goes 45° to the {side} of the wind. At the surface the solution is W(0) = τd/(ρA({root})), and dividing by {root} turns the wind's direction by 45°. Nansen, in the Arctic, saw 20° to 40° to the right.",
      answer1Profile: "Answer 1: with this friction the surface water goes {angle}° to the {side} of the wind. The 45° depends on the friction; at sea it is measured between 10° and 80°.",
      answer2: "Answer 2: the total goes exactly 90° to the {side}, for any friction: M = τ/(iρf) = |τ|/(ρf) = {M} m²/s, due {dir}. Integrating (A W′)′ = i f W from the deep to the surface gives i f M = τ/ρ, and A is gone.",
      rootNorth: "1 + i",
      rootSouth: "1 − i",
      answerShow: "Show the answers",
      answerHide: "Hide the answers",
      titleStops: "When the wind stops, every mode turns at rate f and fades",
      stopsBottomStill: "Still water at depth H.",
      stopsBottomFloor: "The sea floor is at depth H.",
      stopsWindEndless: "At t = 0 the wind stops, and the layer still carries the current the wind made.",
      stopsWindFromRest: "The wind blows over water at rest and stops at t = 0; the layer still carries the current the wind made.",
      stopsWindFinite: "The wind blows, then stops at t = 0; the layer still carries the current the wind made.",
      stopsLead: "After the wind stops",
      stopsEquation: "W_t = −i f W + A W_zz",
      stopsConditions: "W_z(0) = 0,   W(−H) = 0",
      stopsLeadWind: "The wind blows, then stops",
      stopsConditionsWind: "W_z(0) = τ/(ρA) while the wind blows, then 0,   W(−H) = 0",
      stopsEquationTilt: "W_t = −i f W + A W_zz + i g s",
      stopsSymbolsTilt: "{base} · g: gravity · s: how many meters the sea surface falls per meter to the north",
      stopsEigen: "λₙ = −(2n+1)² k − i f,   k = Aπ²/(4H²)",
      stopsSymbols: "W = u + iv: velocity (u east, v north) · mode: a solution φₙ(z) e^(λₙt) that keeps its shape with no wind on a flat sea, φₙ = cos(μₙ z), μₙ = (2n+1)π/(2H), n = 0, 1, 2, … · H: depth of the layer · z: height, 0 at the surface · t: time, 0 when the wind stops (seconds in the equations, hours on screen) · f = 2Ω sin(latitude): the spin (Ω: rotation rate) · τ: wind stress, pointing north · ρ = 1025 kg/m³: density of seawater · W_t, W_z: derivatives in t and z",
      sliderH: "Layer depth H",
      sliderBlow: "Wind blew",
      valueBlow: "for {v} h",
      blowForever: "until steady",
      blowNote: "When the wind stops, mode n = 0 has {p}% of its steady size. Restart, then Play to watch.",
      blowNoteOver: "When the wind stops, mode n = 0 has {p}% of its steady size: it turns while it grows, and overshoots. Restart, then Play to watch.",
      blowNoteForever: "The wind blew until the current no longer changed.",
      sliderTilt: "Sea tilt",
      valueTilt: "{v} cm per 100 km",
      tiltFlat: "flat",
      tiltNoteFlat: "On a flat sea gravity pushes nothing sideways, so g is not in the equation.",
      tiltNote: "The sea is lower in the north: gravity ({world}: g = {g} m/s²) keeps a current going (dotted), at the surface {angle}° to the {side} of downhill. The tilt is exaggerated.",
      tiltNoteEquator: "The sea is lower in the north: gravity ({world}: g = {g} m/s²) keeps a current going straight downhill (dotted). The tilt is exaggerated.",
      markStop: "wind stops",
      chartModes: "Eigenvalues λₙ",
      canvasStable: "stable: fades",
      canvasGrows: "grows",
      canvasReLambda: "Re λ (per hour)",
      canvasImLambda: "Im λ",
      canvasMinusF: "−f",
      lambdaN: "λ{n}",
      tickK: "−k",
      tickMk: "−{m}k",
      noteModes: "Every λₙ lies on the line Im λ = −f, so all modes turn at the same rate; the real parts −k, −9k, −25k say how fast each one fades.",
      colMode: "Mode",
      colLambdaHour: "λₙ (per hour)",
      colFades: "Fades by e in",
      colSize: "Size now (cm/s)",
      rowTilt: "sea tilt",
      fadesNever: "never",
      modeName: "n = {n}",
      hoursValue: "{v} h",
      lambdaMinus: "{re} − {im}i",
      lambdaPlus: "{re} + {im}i",
      oneLayerLine: "The slowest mode, n = 0, has the form of the simulator's one-layer model: w′ = (−k − i f) w (w = u + iv: its velocity), with k = {k} and f = {f} per hour, one turn every {T} h.",
      oneLayerEquator: "f = 0 (on the equator, or without rotation): the modes fade without turning; the slowest has k = {k} per hour.",
      openSimulator: "Open it in the simulator",
      simulatorOutOfRange: "Its k is beyond the simulator's slider (at most 0.1 per hour).",
      simulatorEarthOnly: "The simulator turns with the Earth: this mode opens there only at 1.00 × Earth.",
      noteStops3d: "Teal arrows: the current at each depth now, its length read on the rings (cm/s). The dark disk is always 5 cm/s. The wind's open arrowhead shows only its direction. Dashed curve: the current when the wind stops (t = 0).",
      keysHintSpiral: "Keys: 9 7 6 or 1–4 simulator · ← → views · Q answers · F full screen",
      keysHintStops: "Keys: 9 7 6 or 1–4 simulator · ← → views · Space play/pause · R restart · [ ] speed · F full screen",
    },
  },
};

export function labels(locale: Locale): LabelTable {
  return LABELS[locale] ?? LABELS.en;
}

/** Fills `{name}` placeholders. Missing names are left as-is so mistakes stay visible. */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, key: string) => (key in values ? String(values[key]) : m));
}

/**
 * An equation followed by the values of the parameters it uses, "dy/dt = k*y with k = 2" (round T:
 * a picture of k*y*(1 - y/L) says which k and L it was drawn for, in every summary, footer and
 * result line). Without parameters the text comes back unchanged: never an empty "with".
 */
export function withParams(L: LabelTable, text: string, entries: readonly ParamEntry[]): string {
  return entries.length ? fill(L.tool.withParams, { text, list: paramsText(entries, L.tool.listSeparator) }) : text;
}

/** The parameter values as a sentence of their own ("Parameter values: k = 2."), or null without parameters. */
export function paramsSentence(L: LabelTable, entries: readonly ParamEntry[]): string | null {
  return entries.length ? fill(L.tool.paramsLine, { list: paramsText(entries, L.tool.listSeparator) }) : null;
}

/** withParams for a Scene: the parameters its equation uses (lib/params sceneParams). */
export function withSceneParams(L: LabelTable, text: string, scene: Pick<Scene, "system" | "secondOrder">): string {
  return withParams(L, text, sceneParams(scene));
}

/**
 * The uniqueness sentence for a constant solution (`{ y }`) or an equilibrium (`{ point }`), or
 * null when there is nothing to say: only the "unbounded" and "borderline" verdicts speak. A
 * bounded result is a measurement at the tested scales, not a proof of the Lipschitz condition,
 * so it stays silent (the structured result still carries it). Shared by the tool summaries and
 * both shells so the wording exists once.
 */
export function uniquenessSentence(
  L: LabelTable,
  u: { verdict: UniquenessVerdict; exponent: number } | undefined,
  subject: { y: number } | { point: { x: number; y: number }; secondOrder?: boolean },
): string | null {
  if (!u || (u.verdict !== "unbounded" && u.verdict !== "borderline")) return null;
  // The borderline sentence names the two thresholds it sits between (the kernel's frozen constants), so "near the threshold" is a number the student can see.
  const values = { alpha: formatNumber(u.exponent, 2), unbounded: formatNumber(UNBOUNDED_EXPONENT, 2), bounded: formatNumber(BORDERLINE_EXPONENT, 2) };
  if ("y" in subject) return fill(u.verdict === "unbounded" ? L.uniqueness.unbounded : L.uniqueness.borderline, { y: formatNumber(subject.y, 6), ...values });
  return fill(u.verdict === "unbounded" ? L.uniqueness.unboundedPoint : L.uniqueness.borderlinePoint, { point: pointText(L, subject.point, subject.secondOrder), ...values });
}

/**
 * A point of the phase plane as the student reads it: "(1, 0)" on a planar picture, and
 * "(x, x') = (1, 0)" on a second-order one (round P: the second coordinate is the velocity x',
 * never a y of its own, and the coordinates are named so the student sees which is which).
 */
export function pointText(L: LabelTable, p: { x: number; y: number }, secondOrder = false, digits = 4): string {
  const point = formatPoint(p, digits);
  return secondOrder ? fill(L.tool.pointSecond, { point }) : point;
}

/**
 * The stability sentence of a constant solution: a domain-edge line names the side where the
 * equation is defined, and one whose sign pattern changes with t gets `edge_varies` (the plain
 * `varies` sentence speaks of both sides, which a one-sided line does not have). With the
 * equation given, a domain-edge sentence carries the fractional-power hint only when the
 * expression text has a fractional power (y^(2/3), y^0.5): a logarithm or sqrt(1 - y²) ends the
 * domain for another reason and gets no hint. Shared by the tool summary and both shells.
 */
export function stabilitySentence(L: LabelTable, s: Pick<EquilibriumSolution, "stability" | "domainEdge">, spec?: FirstOrderSpec): string {
  const key = s.domainEdge && s.stability === "varies" ? "edge_varies" : s.stability;
  const sentence = fill(L.stability[key], { side: s.domainEdge ? L.side[s.domainEdge] : "" });
  return s.domainEdge && spec && hasFractionalPower(spec) ? `${sentence}${L.tool.parenOpen}${L.tool.fractionalPowerHint}${L.tool.parenClose}` : sentence;
}

/**
 * A number to `digits` significant digits (default 2, for a resolution or a half-width: 0.0063,
 * 1300, 1.6e-12; lecture mode prints positions with 3: 3.14, 2, -6.28). Trailing zeros go; an exact
 * 0 is "0" and nothing else is (a root found at 3e-17 prints 3e-17: what was measured).
 */
export function formatShort(v: number, digits = 2): string {
  return Number.isFinite(v) ? String(Number(v.toPrecision(digits))) : String(v);
}

/**
 * The lines of one constant solution, in order: the sentence itself; the plateau note when the
 * right-hand side underflows on an interval around the line; the probe count when the line could
 * be checked at fewer than PROBES_NOTED of the t values tried (it is defined on part of the t
 * range); the uniqueness sentence when it speaks. Shared by the tool summary and both shells.
 */
export function constantSolutionLines(L: LabelTable, s: EquilibriumSolution, spec?: FirstOrderSpec): string[] {
  const lines = [fill(L.tool.constantSolution, { y: formatNumber(s.y, 6), stability: stabilitySentence(L, s, spec) })];
  if (s.plateauHalfWidth !== undefined) lines.push(fill(L.tool.constantSolutionPlateau, { y: formatNumber(s.y, 6), w: formatShort(s.plateauHalfWidth) }));
  if (s.probes && s.probes.usable < PROBES_NOTED) lines.push(fill(L.tool.constantSolutionProbes, { n: s.probes.usable, total: s.probes.total }));
  const uniqueness = uniquenessSentence(L, s.uniqueness, { y: s.y });
  if (uniqueness) lines.push(uniqueness);
  return lines;
}

/**
 * The lines that follow the constant-solution list: the plateau notice when the right-hand side
 * evaluates to exactly 0 on part of the range with no solution claimed there, and the scan
 * resolution (always: a fact about the scan, not a warning). Shared by the tool summary and both
 * shells.
 */
export function constantSolutionNotices(L: LabelTable, fo: { zeroPlateaus?: readonly unknown[]; resolution?: number }): string[] {
  const lines: string[] = [];
  if (fo.zeroPlateaus?.length) lines.push(L.tool.zeroPlateau);
  if (fo.resolution !== undefined) lines.push(fill(L.tool.scanResolution, { dy: formatShort(fo.resolution) }));
  return lines;
}

/**
 * The sentence for a first-order scene without constant solutions. An identically zero right-hand
 * side (`identicallyZero`: every sample exactly 0 with no underflow, lib/core/slope-field.ts) has
 * every line y = c as a constant solution and gets its own sentence. Otherwise the autonomy
 * verdict is the static rule (t occurs in the right-hand side or not); "untestable" is kept for
 * older scenes only and must never be read as either of the other two. Shared by the tool
 * summary and both shells.
 */
export function noConstantSentence(L: LabelTable, autonomous: boolean | "untestable", reason?: "undefined" | "all_zero", identicallyZero?: boolean): string {
  if (identicallyZero) return L.tool.identicallyZero;
  if (autonomous === true) return L.tool.noConstantAutonomous;
  if (autonomous === false) return L.tool.noConstantGeneral;
  return reason === "all_zero" ? L.tool.noConstantAllZero : L.tool.noConstantUntestable;
}

/**
 * The evidence sentence of the time-dependence probe (lib/core/time-dependence): the verdict is
 * static (t appears), the probe only measured how much the field changed. Four cases: a measured
 * change, no change at the sampled times, a domain that moves with t (Infinity), or nothing could
 * be evaluated (0 samples). Shared by the tool summaries so the wording exists once.
 */
export function timeDependenceEvidence(L: LabelTable, td: { maxRelDeviation: number; samples: number }): string {
  if (td.samples === 0) return L.tool.timeDependenceUntested;
  if (!Number.isFinite(td.maxRelDeviation)) return L.tool.timeDependenceDomainMoves;
  if (td.maxRelDeviation === 0) return L.tool.timeDependenceNoChange;
  return fill(L.tool.timeDependenceMeasured, { deviation: td.maxRelDeviation.toExponential(1) });
}

/**
 * The notice lines above an equilibria list: the search's warning, then the truncation sentence,
 * then one line per singular point of the field (a candidate the vanishing test dropped because
 * the field is undefined or discontinuous there). "hit_limit" only says that the cap was hit,
 * which the truncation sentence says with the count, so it is not printed twice. Shared by the
 * tool summary and both shells.
 */
export function equilibriaNotices(
  L: LabelTable,
  scene: { warning?: keyof LabelTable["warning"]; truncated?: boolean; equilibria?: readonly unknown[]; singularPoints?: readonly { x: number; y: number }[]; underflowPlateau?: boolean; refineCapped?: boolean; secondOrder?: unknown },
): string[] {
  const lines: string[] = [];
  // On a second-order picture every point is named (x, x') = (...), the singular ones too.
  const secondOrder = Boolean(scene.secondOrder);
  if (scene.warning && !(scene.warning === "hit_limit" && scene.truncated)) lines.push(L.warning[scene.warning]);
  if (scene.truncated) lines.push(fill(L.ui.equilibriaTruncated, { max: scene.equilibria?.length ?? 0 }));
  // The sign-change quadtree's cap (round N): said unless the result is a continuum, where the
  // cap is expected (every sub-cell along the curve shows both sign changes) and the continuum
  // sentence already says that only representatives are listed.
  if (scene.refineCapped && scene.warning !== "possible_continuum" && scene.warning !== "region_of_equilibria") lines.push(L.tool.refineCapped);
  for (const s of scene.singularPoints ?? []) lines.push(fill(L.tool.singularPoint, { point: pointText(L, s, secondOrder) }));
  // Part of the box evaluates to exactly 0 by underflow (lib/core/equilibria underflowPlateau): said once, after the points.
  if (scene.underflowPlateau) lines.push(L.tool.underflowPlateau);
  return lines;
}

/**
 * Numbers for students, by significant digits, never collapsed to "0" by the units or the zoom:
 * a value with |v| < 1e-3 or |v| >= 1e6, or one whose fixed form would show no nonzero digit,
 * prints in exponential form with `digits` significant digits (1e-5, -2.5e-7, 1e+30); everything
 * else prints with `digits` decimals and trailing zeros stripped (2.5, 0.0045). Only an exact 0
 * prints as "0" (a root found at 3e-17 is shown as 3e-17: what was measured, not what was hoped).
 */
export function formatNumber(v: number, digits = 4): string {
  if (!Number.isFinite(v)) return String(v);
  if (v === 0) return "0";
  const magnitude = Math.abs(v);
  const fixed = magnitude < 1e-3 || magnitude >= 1e6 ? null : v.toFixed(digits);
  if (fixed === null || /^-?0(\.0*)?$/.test(fixed)) {
    return v.toExponential(Math.max(0, digits - 1)).replace(/\.?0+e/, "e");
  }
  return fixed.replace(/\.?0+$/, "");
}

/** A pair is printed as complex whenever the imaginary part is not negligible RELATIVE to the real part (never an absolute floor). */
export function formatEigenvalue(e: Complex, digits = 5): string {
  if (Math.abs(e.im) <= 1e-15 * Math.abs(e.re)) return formatNumber(e.re, digits);
  return `${formatNumber(e.re, digits)} ${e.im >= 0 ? "+" : "-"} ${formatNumber(Math.abs(e.im), digits)}i`;
}

export function formatPoint(p: { x: number; y: number }, digits = 4): string {
  return `(${formatNumber(p.x, digits)}, ${formatNumber(p.y, digits)})`;
}

/**
 * The eigenvalue list of one equilibrium, compact: a conjugate pair (same real part, opposite
 * non-negligible imaginary parts, as lib/core/classify produces them from one formula) prints as
 * "±0.968i" (real part exactly 0) or "-0.25 ± 0.968i"; anything else is the plain list. Display
 * only: the Scene keeps both numbers. An empty list gives "" (the caller says "unavailable").
 */
export function formatEigenvalues(eigenvalues: readonly Complex[], digits = 4): string {
  if (eigenvalues.length === 2) {
    const [a, b] = eigenvalues;
    const complex = Math.abs(a.im) > 1e-15 * Math.abs(a.re);
    const sameRe = a.re === b.re || Math.abs(a.re - b.re) <= 1e-12 * Math.max(Math.abs(a.re), Math.abs(b.re));
    const conjugate = Math.abs(a.im + b.im) <= 1e-12 * Math.abs(a.im);
    if (complex && sameRe && conjugate) {
      const im = `${formatNumber(Math.abs(a.im), digits)}i`;
      return a.re === 0 ? `±${im}` : `${formatNumber(a.re, digits)} ± ${im}`;
    }
  }
  return eigenvalues.map((e) => formatEigenvalue(e, digits)).join(", ");
}

/**
 * What kind of picture the student is looking at, for the words that differ by mode (round P2):
 * a first-order picture shows the graphs of solutions y(t) ("solution curve", slope dy/dt); a
 * planar system shows trajectories of the phase plane; a second-order equation shows its phase
 * plane (x, x').
 */
export type PictureMode = "first" | "system" | "second";

export function pictureModeOf(scene: Pick<Scene, "system" | "secondOrder">): PictureMode {
  if (scene.secondOrder) return "second";
  return scene.system?.variables === "ty" ? "first" : "system";
}

/** The equal-scale explanation and the not-to-scale warning, worded for what an angle means in this picture (P2.4). */
export function equalScaleTexts(L: LabelTable, mode: PictureMode): { detail: string; warning: string } {
  return {
    detail: mode === "first" ? L.ui.equalScaleDetailFirst : mode === "second" ? L.ui.equalScaleDetailSecond : L.ui.equalScaleDetailSystem,
    warning: mode === "first" ? L.ui.equalScaleWarningFirst : L.ui.equalScaleWarningPlane,
  };
}

/**
 * Round Z2.3: the one-line caption above each of the two pictures of a planar picture, in the
 * student's notation: the phase plane names its two coordinates ((x, x') on a second-order
 * equation, (x, y) on a planar system), the solution graph names t and the components it draws
 * (`series`: x alone, or x and x' / x and y). Notation, not evidence: shown in lecture mode too.
 */
export function pictureCaptions(L: LabelTable, mode: PictureMode, series: readonly ("x" | "y")[]): { phase: string; graph: string } {
  const second = mode === "second";
  const graph = series.length > 1 ? fill(L.ui.captionGraphTwo, { first: "x", second: second ? "x'" : "y" }) : fill(L.ui.captionGraphOne, { name: "x" });
  return { phase: second ? L.ui.captionPhaseSecond : L.ui.captionPhaseSystem, graph };
}

/** The words for a kept curve: "solution curve" on a first-order picture, "trajectory" on a phase plane (P2.5). */
export function curveWords(L: LabelTable, mode: PictureMode): { last: string; clear: string; query: string; none: string; clickToRemove: string; holdToRemove: string; add: string } {
  const first = mode === "first";
  return {
    last: first ? L.ui.lastSolution : L.ui.lastTrajectory,
    clear: first ? L.ui.clearSolutions : L.ui.clearTrajectories,
    query: first ? L.ui.querySolutionCurve : L.ui.queryTrajectory,
    none: first ? L.ui.queryNoSolution : L.ui.queryNoTrajectory,
    clickToRemove: first ? L.ui.clickToRemoveSolution : L.ui.clickToRemove,
    holdToRemove: first ? L.ui.holdToRemoveSolution : L.ui.holdToRemove,
    add: first ? L.ui.addSolution : L.ui.addTrajectory,
  };
}

/** The ⓘ text behind the features-box line, per picture (P2: no "equilibria" on a first-order picture, no "constant solutions" on a phase plane). */
export function featuresBoxDetail(L: LabelTable, mode: PictureMode): string {
  return mode === "first" ? L.ui.featuresBoxDetailFirst : mode === "second" ? L.ui.featuresBoxDetailSecond : L.ui.featuresBoxDetail;
}

/**
 * Round V: what the eigen-direction overlay shows at one equilibrium, in words, for the ⓘ of its
 * line: which direction is the stable and which the unstable one (and how each is drawn), that a
 * degenerate node has only ONE (its defining feature), that a star node has every direction, that
 * complex eigenvalues have none. Nothing for a non-hyperbolic point (the linearization decides
 * nothing there, and its own caveat says so). On a second-order picture a direction is named
 * (x, x') = (…).
 */
export function eigenDirectionLines(L: LabelTable, e: Equilibrium, secondOrder = false): string[] {
  const report = eigenDirections(e);
  const lines = report.directions.map((d) =>
    fill(d.kind === "stable" ? L.ui.eigenDirectionStable : L.ui.eigenDirectionUnstable, { v: pointText(L, d.direction, secondOrder, 3), l: formatNumber(d.eigenvalue, 4) }),
  );
  if (report.note === "one") lines.push(L.ui.eigenOne);
  if (report.note === "every") lines.push(L.ui.eigenEvery);
  if (report.note === "complex") lines.push(L.ui.eigenComplex);
  return lines;
}

/** A short line with the full text behind a disclosure; `detail` empty means nothing is folded. */
export type Folded = { short: string; detail: string[] };

/**
 * One equilibrium as the shells show it: the short line is the point's classification (already
 * honest on its own: "center or weak spiral (linearization cannot tell)"); the detail is the
 * caveat sentence and the uniqueness sentence when they speak. Display only.
 */
export function equilibriumDetail(L: LabelTable, p: { at: { x: number; y: number }; caveat?: CaveatKey | null; uniqueness?: { verdict: UniquenessVerdict; exponent: number } }, secondOrder = false): string[] {
  const lines: string[] = [];
  if (p.caveat) lines.push(L.caveat[p.caveat]);
  const u = uniquenessSentence(L, p.uniqueness, { point: p.at, secondOrder });
  if (u) lines.push(u);
  return lines;
}

/**
 * One constant solution folded: the short line is "Constant solution y = 1: stable" with the
 * canvas tag (`stabilityShort`, a domain-edge line says so), the detail is every full line of
 * `constantSolutionLines` (the stability sentence with the side and the fractional-power hint,
 * the plateau and probe notes, the uniqueness sentence).
 */
export function constantSolutionFolded(L: LabelTable, s: EquilibriumSolution, spec?: FirstOrderSpec): Folded {
  return {
    short: fill(L.tool.constantSolution, { y: formatNumber(s.y, 6), stability: L.stabilityShort[s.stability] }),
    detail: constantSolutionLines(L, s, spec),
  };
}

/**
 * The non-autonomous notice folded: the snapshot time on the line, the full sentence behind it.
 * A second-order picture speaks of the equation and its F, not of a "system" (round P).
 */
export function timeDependentFolded(L: LabelTable, snapshotT: number, secondOrder = false): Folded {
  const t = formatNumber(snapshotT, 4);
  return secondOrder
    ? { short: fill(L.ui.timeDependentShortSecond, { t }), detail: [fill(L.ui.timeDependentNoteSecond, { t })] }
    : { short: fill(L.ui.timeDependentShort, { t }), detail: [fill(L.ui.timeDependentNote, { t })] };
}

/**
 * A detected form folded: the verdict sentence on the line ("Numerically behaves like a separable
 * equation." / the borderline sentence, both hedged on their own), the measured evidence and the
 * caveat behind it. The tool summary prints all of it on one line (app/mcp/tools.ts, untouched).
 */
export function formFolded(L: LabelTable, f: { form: OdeForm; verdict: "consistent" | "borderline"; evidence: string; caveat: string }): Folded {
  const template = f.verdict === "consistent" ? L.tool.formLine : L.tool.formBorderlineLine;
  return {
    short: fill(template, { form: L.form[f.form], evidence: "" }).replace(/^- /, "").trim(),
    detail: [f.evidence, f.caveat].filter((line) => line.trim().length > 0),
  };
}
