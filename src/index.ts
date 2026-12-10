/**
 * calibrate — an adaptive testing engine built on item response theory.
 *
 * The public surface is deliberately flat: item construction, the response
 * model, and the information functions that everything adaptive is built on.
 */

export {
  bracketSignChange,
  safeguardedRoot,
  type RootOptions,
  type RootResult,
} from './core/root.js';

export { createRng, normalDeviate, type Rng } from './core/random.js';

export {
  gaussHermite,
  integrate,
  normalGaussHermiteRule,
  normalGridRule,
  type QuadratureRule,
} from './core/quadrature.js';

export {
  clamp,
  correlation,
  linspace,
  logistic,
  logisticDerivative,
  LOGISTIC_METRIC_SCALE,
  mean,
  NORMAL_METRIC_SCALE,
  requireFinite,
  rootMeanSquareError,
  sum,
  variance,
} from './core/numeric.js';

export {
  describeModel,
  fourPL,
  makeItem,
  metricScale,
  onePL,
  rasch,
  threePL,
  twoPL,
  validateItemParameters,
  type Item,
  type ItemParameters,
  type Metric,
} from './models/item.js';

export {
  expectedScore,
  exponent,
  informationPeak,
  itemInformation,
  probabilityCorrect,
  probabilityIncorrect,
  probabilityOfResponse,
  responseDerivative,
  responseSecondDerivative,
  standardError,
  testInformation,
  type Response,
  type ScoredResponse,
} from './models/response.js';

export {
  boundaryProbability,
  categoryCount,
  categoryDerivatives,
  categoryProbabilities,
  categoryProbability,
  categoryScoreVariance,
  categorySecondDerivatives,
  describePolytomousModel,
  expectedCategoryScore,
  generalizedPartialCredit,
  graded,
  maximumScore,
  partialCredit,
  partialCreditInformation,
  polytomousInformation,
  polytomousInformationPeak,
  validatePolytomousParameters,
  type PolytomousModel,
  type PolytomousParameters,
} from './models/polytomous.js';

export {
  categoryCountOf,
  categoryDerivativesOf,
  categoryProbabilitiesOf,
  categoryProbabilityOf,
  categorySecondDerivativesOf,
  deadCategories,
  discriminationOf,
  expectedScoreOf,
  formatCounts,
  informationOf,
  isPolytomous,
  itemLocation,
  makePolytomousItem,
  maximumScoreOf,
  maximumTestScore,
  metricOf,
  modalCategories,
  requireValidCategory,
  responseCategory,
  responseItem,
  testCharacteristicCurve,
  testInformationOf,
  type AnyItem,
  type AnyResponse,
  type CategoryResponse,
  type ModalCategoryOptions,
  type PolytomousItem,
} from './models/mixed.js';

export {
  expectedInformation,
  logLikelihood,
  observedInformation,
  patternBoundedness,
  scoreFunction,
} from './estimation/likelihood.js';

export {
  estimateMle,
  type AbilityEstimate,
  type BoundaryFlag,
  type EstimatorName,
  type MleOptions,
} from './estimation/mle.js';

export {
  normalPrior,
  priorInformation,
  priorLogDensity,
  priorScore,
  STANDARD_NORMAL_PRIOR,
  type NormalPrior,
} from './estimation/prior.js';

export {
  estimateEap,
  estimateMap,
  type BayesOptions,
  type MapOptions,
  type PosteriorEstimate,
  type QuadratureKind,
} from './estimation/bayes.js';

export {
  estimateWle,
  warmCorrection,
  weightedScore,
  type WleOptions,
} from './estimation/wle.js';

export {
  personFit,
  scanPersons,
  type FlaggedPerson,
  type PersonFit,
  type PersonScanOptions,
} from './estimation/person.js';

export {
  credibleInterval,
  posteriorCdf,
  posteriorDensity,
  posteriorMassBetween,
  type CredibleInterval,
  type Posterior,
  type PosteriorOptions,
} from './estimation/posterior.js';

export {
  simulateCategories,
  simulateCategory,
  simulateMatrix,
  simulateResponse,
  simulateResponses,
} from './simulation/respondent.js';

export {
  MISSING,
  parseResponseCsv,
  ResponseMatrix,
  type Cell,
  type MissingKind,
  type ParseCsvOptions,
  type ResponseMatrixInit,
} from './calibration/matrix.js';

export {
  inferNotReached,
  scoreOmitted,
  speededness,
  type Speededness,
} from './calibration/missing.js';

export {
  screenExtremeItems,
  screenExtremes,
  type Exclusion,
  type ExclusionReason,
  type ScreenResult,
} from './calibration/screen.js';

export {
  expectationStep,
  marginalLogLikelihood,
  patternLogLikelihood,
  pointProbability,
  posteriorOverNodes,
  type ExpectedCounts,
  type ItemPoint,
} from './calibration/expected.js';

export {
  countDerivatives,
  countStandardErrors,
  maximiseItem,
  type CountDerivatives,
  type MaximiseOptions,
  type MaximiseResult,
} from './calibration/maximise.js';

export {
  crossProductErrors,
  marginalCalibrate,
  toMarginalItems,
  type ErrorMethod,
  type LatentDistribution,
  type MarginalItem,
  type MarginalOptions,
  type MarginalResult,
} from './calibration/mml.js';

export {
  calibrate,
  toItems,
  type CalibratedItem,
  type CalibrationModel,
  type CalibrationOptions,
  type CalibrationResult,
} from './calibration/jmle.js';

export {
  itemFit,
  standardiseMeanSquare,
  type FitOptions,
  type FitReport,
  type ItemFit,
} from './calibration/fit.js';

export {
  bankHealth,
  healthTable,
  type BankHealth,
  type BankHealthOptions,
  type CoverageGap,
  type CoveragePoint,
} from './calibration/health.js';

export { simpson } from './core/quadrature.js';

export {
  minimiseSimplex,
  type SimplexOptions,
  type SimplexResult,
} from './core/simplex.js';

export {
  composeTransforms,
  describeTransform,
  IDENTITY_TRANSFORM,
  invertTransform,
  scaleTransform,
  transformAbility,
  transformBank,
  transformItem,
  transformItemParameters,
  transformPolytomousParameters,
  type ScaleTransform,
} from './linking/scale.js';

export {
  commonItems,
  slopeCoefficients,
  locationParameters,
  requireCommonItems,
  type CommonItemPair,
} from './linking/common.js';

export {
  haebara,
  haebaraCriterion,
  link,
  linkAll,
  meanMean,
  meanSigma,
  stockingLord,
  stockingLordCriterion,
  type CriterionOptions,
  type LinkingMethod,
  type LinkingResult,
} from './linking/methods.js';

export {
  rankByScore,
  type SelectionContext,
  type Selector,
} from './selection/selector.js';

export {
  kullbackLeiblerDivergence,
  kullbackLeiblerSelector,
  maximumInformationSelector,
  type KullbackLeiblerOptions,
} from './selection/information.js';

export {
  exposureChiSquare,
  exposureRates,
  exposureRatesFromIds,
  exposureVariance,
  overlapRate,
  randomesque,
  rankByInformationAt,
  sympsonHetter,
  unusedFraction,
  type ExposureParameters,
  type SympsonHetterOptions,
} from './selection/exposure.js';

export {
  blueprint,
  contentBalanced,
  contentProportions,
  type Blueprint,
} from './selection/content.js';

export {
  exposureConcentration,
  type ExposureConcentration,
  type LorenzPoint,
} from './selection/concentration.js';

export { ItemPool } from './session/pool.js';

export {
  allOf,
  anyOf,
  fixedLength,
  maximumItems,
  precisionTarget,
  standardErrorBelow,
  withMinimumLength,
  type StopReason,
  type StoppingContext,
  type StoppingRule,
} from './session/stopping.js';

export {
  eapEstimator,
  hybridEstimator,
  mapEstimator,
  mleEstimator,
  wleEstimator,
  type HybridEstimatorOptions,
  type SessionEstimator,
} from './session/estimator.js';

export {
  AdaptiveSession,
  type SessionConfig,
  type SessionSnapshot,
  type SessionStatus,
  type TranscriptEntry,
} from './session/session.js';

export {
  syntheticBank,
  syntheticMixedBank,
  syntheticMixedPool,
  syntheticPool,
  type MixedBankOptions,
  type SyntheticBankOptions,
} from './simulation/bank.js';

export {
  drawPopulation,
  evenGridPopulation,
  gridPopulation,
  normalPopulation,
  uniformPopulation,
  type AbilityDistribution,
} from './simulation/population.js';

export {
  compareStudies,
  runStudy,
  simulateSession,
  type Policy,
  type SessionOutcome,
  type StudyOptions,
  type StudyResult,
} from './simulation/study.js';

export {
  conditionalReport,
  NORMAL_95,
  type ConditionalBin,
  type ConditionalOptions,
} from './simulation/conditional.js';

export {
  comparisonTable,
  conditionalTable,
  exposureSummary,
  summarise,
  type ExposureSummary,
  type StudySummary,
  type SummaryOptions,
} from './simulation/report.js';

export {
  recoveryStudy,
  recoveryTable,
  type RecoveryOptions,
  type RecoveryPoint,
  type RecoveryStudy,
} from './simulation/recovery.js';

export {
  chiSquareUpperTail,
  logGamma,
  lowerGamma,
  normalTwoSidedTail,
  normalUpperTail,
  upperGamma,
} from './core/gamma.js';

export {
  informativeStrata,
  isInformative,
  matchedSample,
  mergeThinStrata,
  stratify,
  summariseStrata,
  type DifObservation,
  type DifStratum,
  type Group,
  type MatchedSample,
  type MatchingOptions,
  type StratifyOptions,
  type StratumSummary,
} from './dif/strata.js';

export {
  classifyDelta,
  DELTA_SCALE,
  LARGE_DELTA,
  LARGE_PROPORTION,
  mantelHaenszel,
  NEGLIGIBLE_DELTA,
  NEGLIGIBLE_PROPORTION,
  standardizedDifference,
  type DifCategory,
  type Favours,
  type MantelHaenszelResult,
  type StandardizedDifferenceResult,
} from './dif/mantel.js';

export {
  classifyGraded,
  generalizedMantel,
  LARGE_STANDARDIZED,
  NEGLIGIBLE_STANDARDIZED,
  standardizedMeanDifference,
  type GeneralizedMantelResult,
  type GradedOptions,
  type StandardizedMeanDifferenceResult,
} from './dif/graded.js';

export {
  flaggedAt,
  purifiedScan,
  rankByEffect,
  scanBank,
  type DifRow,
  type DifScan,
  type PurifyOptions,
  type PurifyResult,
  type ScanOptions,
} from './dif/scan.js';

export {
  simulateDif,
  type DifShift,
  type DifSimulation,
  type DifSimulationOptions,
} from './simulation/dif.js';

export {
  detectionRates,
  simulateCandidate,
  simulateSitting,
  type Aberrance,
  type AberranceSpec,
  type DetectionRates,
  type SimulatedCandidate,
  type Sitting,
  type SittingOptions,
} from './simulation/aberrance.js';

export {
  invertMatrix,
  solveLinear,
  transposeProduct,
  weightedCrossProduct,
  type Matrix,
} from './core/linear.js';

export { groupSubmatrix } from './dif/strata.js';

export {
  classifyLogistic,
  EFFECT_RULES,
  fitLogistic,
  logisticDif,
  nagelkerke,
  type EffectRule,
  type IrlsOptions,
  type LikelihoodRatioTest,
  type LogisticDifOptions,
  type LogisticDifResult,
  type LogisticFit,
} from './dif/logistic.js';

export {
  areaScan,
  integrateArea,
  rajuArea,
  rankByArea,
  type AreaResult,
  type AreaRow,
} from './dif/area.js';

export {
  marginalScoreDistribution,
  scoreDistribution,
  scoreLikelihoods,
} from './scoring/summed.js';

export {
  conversionTable,
  conversionText,
  marginalReliability,
  scoreFromTotal,
  scorePattern,
  type Reliability,
  type Score,
  type ScoreRow,
} from './scoring/score.js';
