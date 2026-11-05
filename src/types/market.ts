/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type AssetClass = 'EQUITY' | 'CRYPTO' | 'COMMODITY' | 'FOREX' | 'INDEX';

export type SetupType =
  | 'HEAD_AND_SHOULDERS_INVERSE'
  | 'CUP_AND_HANDLE'
  | 'WYCKOFF_SPRING'
  | 'ORDER_BLOCK_LIQUIDITY_SWEEP'
  | 'VOLATILITY_CONTRACTION_VCP'
  | 'DOUBLE_BOTTOM_W'
  | 'ABCD_HARMONIC'
  | 'ELLIOTT_WAVE_IMPULSE'
  | 'BREAKOUT_EXPANSION'
  | 'VOLATILITY_SQUEEZE'
  | 'PULLBACK_RETEST'
  | 'TREND_REVERSAL_SWING'
  | 'MOMENTUM_CONTINUATION';

export type Timeframe = '15m' | '1h' | '4h' | '1D' | '1W';

export type VettingStage = 'STAGE_A' | 'STAGE_B' | 'STAGE_C' | 'STAGE_D' | 'SHORTLIST';

export type MarketRegimeType =
  | 'REGIME_BULL_MOMENTUM'
  | 'REGIME_HIGH_VOL_CHOP'
  | 'REGIME_LIQUIDITY_CONTRACTION'
  | 'REGIME_MEAN_REVERTING_LOW_VOL';

export type DrawingToolType =
  | 'SELECT'
  | 'TRENDLINE'
  | 'HORIZONTAL_LINE'
  | 'CURVED_ARC'
  | 'FIBONACCI'
  | 'ABCD_HARMONIC'
  | 'HEAD_SHOULDERS'
  | 'ELLIOTT_WAVE'
  | 'FAIR_VALUE_GAP'
  | 'NOTE';

export interface UserChartDrawing {
  id: string;
  type: DrawingToolType;
  points: Array<{ xPercent: number; yPercent: number; price: number; label?: string }>;
  color: string;
  strokeWidth: number;
  label?: string;
}

export interface CandlestickBar {
  time: string;
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  cvd: number; // Cumulative Volume Delta
  vwap: number;
  ema20: number;
  ema50: number;
  ema200: number;
  bbUpper: number;
  bbLower: number;
}

export interface PointAnalysisDetail {
  id: string;
  label: string; // e.g. "Point A", "Point B", "Neckline Retest"
  date: string;
  price: number;
  volumeUsd: number;
  relativeVolume: number;
  orderFlowDelta: 'STRONG_BUY_DELTA' | 'STRONG_SELL_DELTA' | 'ABSORPTION_DELTA';
  indicators: {
    rsi: number;
    adx: number;
    macd: number;
    hurst?: number;
    vpin?: number;
    mertonJumpRisk?: number;
  };
  algorithmicConclusion: string;
  aiAnalystTakeaway: string;
}

export interface DetectedSetupVariant {
  id: string;
  setupType: SetupType;
  name: string;
  isBestSetup: boolean;
  timeframe: Timeframe;
  confidenceScore: number; // 0-100
  estimatedGainPct: number; // e.g. +14.2%
  estimatedLossPct: number; // e.g. -3.8%
  rewardToRisk: number; // e.g. 3.7
  winProbability: number; // e.g. 68%
  entryPrice: number;
  invalidationPrice: number;
  targetPrice1: number;
  targetPrice2: number;
  patternAnchors: ChartGeometryPoint[];
  rationale: string;
  indicators: {
    rsi14: number;
    adx: number;
    macdHistogram: number;
    atr: number;
    vwapDistancePct: number;
    bollingerBandwidthPct: number;
    hurstExponent: number;
    mertonJumpLambda?: number;
    garchVolForecast?: number;
    almgrenSlippageBps?: number;
  };
}

export interface VettingCheck {
  id: string;
  name: string;
  category: 'Stage A: Eligibility' | 'Stage B: Setup Quality' | 'Stage C: Statistical Evidence' | 'Stage D: Risk & Catalyst';
  passed: boolean;
  value: string;
  threshold: string;
  criticalVeto: boolean; // If true and failed, candidate CANNOT be rescued by high score!
  details: string;
}

export interface EnsembleModelScore {
  name: string;
  family: 'Gradient Boosting & RF' | 'GARCH & Realized Vol' | 'Regime-Switching Markov' | 'Stat Momentum & Mean Reversion' | 'Neural Pattern Conv';
  forecastReturn: number; // expected return % (e.g. +4.8%)
  confidenceScore: number; // 0-100
  supportsThesis: boolean;
  weight: number; // learned leakage-free weight
  rational: string;
}

export interface ScenarioPayoff {
  name: 'Bull Case' | 'Base Case' | 'Bear Case';
  priceTarget: number;
  expectedReturnPercent: number;
  calibratedProbability: number; // 0-100%
  catalystDriver: string;
}

export interface CatalystItem {
  id: string;
  title: string;
  type: 'EARNINGS_SURPRISE' | 'GUIDANCE_REVISION' | 'TOKEN_UNLOCK' | 'PROTOCOL_GROWTH' | 'REGULATORY_PATENT' | 'INSTITUTIONAL_FLOW' | 'SUPPLY_DEMAND_DEFICIT';
  date: string;
  sourceTier: 'TIER_1_REGULATORY_SEC' | 'TIER_1_BLOOMBERG_REUTERS' | 'TIER_2_OFFICIAL_DISCLOSURE' | 'TIER_3_MARKET_INTELLIGENCE';
  sourceName: string;
  isConfirmed: boolean; // Confirmed vs Rumor/Speculation
  isPricedInScore: number; // 0-100 (100 = fully priced in, 0 = pure surprise)
  summary: string;
}

export interface ChartGeometryPoint {
  id: string;
  label: string;
  price: number;
  xPercent: number; // 0-100% horizontally on chart
  type: 'GLOBAL_PIVOT_HIGH' | 'GLOBAL_PIVOT_LOW' | 'LOCAL_SWING' | 'NECKLINE' | 'ORDER_BLOCK' | 'LIQUIDITY_POOL' | 'ENTRY_TRIGGER' | 'INVALIDATION_CUTOFF';
  timeframe: string;
  significance: string;
  pointAnalysis?: PointAnalysisDetail;
}

export interface TechnicalStructure {
  supportLevel: number;
  resistanceLevel: number;
  entryPrice: number;
  stopLossPrice: number; // Explicit Invalidation Level
  targetOne: number;
  targetTwo: number;
  squeezePercentile: number; // e.g. 12% = extreme squeeze inside Keltner
  rsRatingVsBenchmark: number; // 0-100 relative strength vs SPY, BTC, or DXY
  volumeConfirmationRatio: number; // e.g. 2.4x 20d avg
  timeframeConcordance: {
    '15m': boolean;
    '1h': boolean;
    '4h': boolean;
    '1D': boolean;
    '1W': boolean;
  };
  chartPoints: ChartGeometryPoint[];
}

export interface BacktestMetrics {
  sampleSize: number;
  winRate: number; // %
  winRateConfidenceInterval: [number, number]; // [lower, upper] e.g. [54.5, 68.2]
  profitFactor: number;
  sharpeRatio: number;
  sortinoRatio: number;
  maxDrawdown: number;
  regimePerformance: {
    bullTrend: number; // Sharpe in bull trend
    highVolChop: number; // Sharpe in chop
    liquidityShock: number; // Sharpe in shock
  };
  decayTrailing90d: number; // Alpha degradation %
}

export interface QuantitativeAlgoBreakdown {
  // 1. Merton Jump Diffusion
  merton: {
    driftMu: number;
    diffusionSigma: number;
    jumpIntensityLambda: number; // expected jumps per year
    jumpMeanMuJ: number;
    jumpStdSigmaJ: number;
    tailRiskAssessment: string;
  };
  // 2. GARCH(1,1) Volatility
  garch: {
    omega: number;
    alphaArch: number;
    betaGarch: number;
    longRunVariance: number;
    persistence: number;
    next30dVolForecastPct: number;
  };
  // 3. Black-Scholes Greeks Surface
  greeks: {
    impliedVolPct: number;
    delta: number;
    gamma: number;
    vega: number;
    thetaPerDay: number;
    vanna: number;
    volga: number;
  };
  // 4. Ornstein-Uhlenbeck Mean Reversion
  ornsteinUhlenbeck: {
    speedOfReversionTheta: number;
    equilibriumPriceMu: number;
    halfLifeDays: number;
    currentZScore: number;
    signal: 'MEAN_REVERTING_LONG' | 'MOMENTUM_TRENDING' | 'NEUTRAL_EQUILIBRIUM';
  };
  // 5. Market Microstructure & Order Flow
  microstructure: {
    hurstExponent: number; // <0.5 mean-reverting, ~0.5 random, >0.5 persistent
    vpinToxicityPct: number; // Volume-Synchronized Probability of Toxicity
    orderBookImbalanceRatio: number; // Bid/Ask depth ratio
    cumulativeVolumeDelta: number;
    liquidityVoidZone: { low: number; high: number };
  };
}

export interface TradeQualityEvaluation {
  tradeQualityScore: number; // 0-100
  tradeGrade: 'AAA (Prime)' | 'AA (Institutional)' | 'A (Standard)' | 'BBB (Marginal)' | 'REJECTED (Sub-Hurdle)';
  edgeStatus: 'ROBUST_SURVIVES_FRICTION' | 'MARGINAL_EDGE' | 'REJECTED_COSTS_DESTROY_ALPHA';
  rejectionReason?: string;
  
  // Dynamic Friction & Slippage Model (Almgren-Chriss Market Impact)
  baseOrderSizeUsd: number;
  simulatedOrderSizeUsd: number;
  advTurnoverUsd: number;
  spreadBps: number;
  takerFeeBps: number;
  marketImpactSlippageBps: number;
  borrowCostAnnualBps: number;
  totalFrictionBps: number;
  
  // Net Expectancy & Payoffs
  grossExpectancyPct: number;
  netExpectancyPct: number;
  grossRewardToRisk: number;
  netRewardToRisk: number;
  
  // Downside Volatility & Tail Risk
  gapRiskProbabilityPct: number; // Probability of overnight/weekend adverse gap
  overnightJumpLossPct: number; // Estimated jump loss if gap occurs
  valueAtRisk99Pct: number; // 99% 1-day Value at Risk
  maximumAdverseExcursionPct: number; // MAE historical average drawdown during trade
  maximumFavorableExcursionPct: number; // MFE historical average peak gain before close
  
  // Uncertainty Distributions (1,000 Monte Carlo Simulation Paths)
  monteCarloPercentiles: {
    p5: number;
    p25: number;
    p50: number; // Median
    p75: number;
    p95: number;
  };
  
  // Explicit Invalidation Conditions
  invalidationLevels: {
    priceLevel: number;
    timeStopBars: number; // Max holding periods without confirmation
    volumeDropThreshold: number; // RVOL dropping below this level mandates exit
    benchmarkBreakCondition: string;
    regimeMismatchRule: string;
  };
}

// Sub-view: Trade Execution Simulator
export interface TradeExecutionSimulatorConfig {
  orderSizeUsd: number;
  leverage: number; // 1x to 125x
  positionSide: 'LONG' | 'SHORT';
  entryPrice: number;
  stopLossPrice: number;
  takeProfitPrice: number;
  slippageModel: 'ALMGREN_CHRISS' | 'FIXED_BPS' | 'STRESS_GAP';
  feeTier: 'VIP_INSTITUTIONAL' | 'STANDARD_TAKER' | 'ZERO_MAKER';
  timeHorizonDays: number;
  monteCarloRuns: number; // e.g. 2000
  includeMertonJumps: boolean;
  // Scenario Stress Testing Toggles
  simulateBlackSwan?: boolean;
  simulateFlashCrash?: boolean;
  simulateHighLiquidity?: boolean;
}

export interface TradeSimulationResult {
  liquidationPrice: number;
  effectiveMarginUsd: number;
  effectivePositionUsd: number;
  maxRiskUsd: number;
  maxRewardUsd: number;
  effectiveRewardToRisk: number;
  winProbability: number;
  liquidationProbability: number;
  expectedPnLUsd: number;
  expectedPnLPercent: number;
  medianPnLUsd: number;
  valueAtRisk95Usd: number;
  valueAtRisk99Usd: number;
  conditionalVaR95Usd: number;
  conditionalVaR99Usd: number;
  cornishFisherVaR95Usd: number;
  cornishFisherVaR99Usd: number;
  maxDrawdownPercent: number;
  sharpeRatio: number;
  sortinoRatio: number;
  halfKellyFraction: number;
  fullKellyFraction: number;
  quarterKellyFraction: number;
  optimalKellyCapitalUsd: number;
  avellanedaStoikovReservationPrice: number;
  avellanedaOptimalSpreadBps: number;
  bachelierNormalVolEstimatePct: number;
  blackScholesImpliedVolEstimatePct: number;
  skewness: number;
  kurtosis: number;
  almgrenChrissImpactCostUsd: number;
  permanentImpactBps: number;
  temporaryImpactBps: number;
  activeScenarioName: 'STANDARD_MARKET' | 'BLACK_SWAN' | 'FLASH_CRASH' | 'HIGH_LIQUIDITY';
  pnlDistributionBuckets: Array<{
    pnlRange: string;
    count: number;
    percentage: number;
    pnlMid: number;
    isLoss: boolean;
  }>;
  samplePaths: Array<{
    pathId: number;
    status: 'TP_HIT' | 'SL_HIT' | 'LIQUIDATED' | 'EXPIRED';
    finalPnL: number;
    points: Array<{ step: number; price: number; pnl: number }>;
  }>;
  hurdleVeto: {
    vetoed: boolean;
    reason?: string;
  };
}

export interface AdversarialBrief {
  bullCase: string;
  bearCase: string;
  sourceBackedEvidence: Array<{ fact: string; source: string; date: string }>;
  counterEvidence: string[];
  historicalAnalogues: Array<{ asset: string; date: string; setup: string; outcomeReturn: number; takeaway: string }>;
  invalidationConditions: string[];
  unsupportedClaimsFlagged: string[];
  verdict: 'APPROVED_FOR_SHORTLIST' | 'FLAGGED_HIGH_UNCERTAINTY' | 'REJECTED_ON_CONTRADICTIONS';
}

export interface OpportunityCandidate {
  id: string;
  symbol: string;
  name: string;
  assetClass: AssetClass;
  currentPrice: number;
  change24h: number;
  volume24hUsd: number;
  relativeVolume: number; // RVOL (e.g. 2.6x)
  primaryTimeframe: Timeframe;
  setupType: SetupType;
  detectionTimestamp: string;
  groupedSignalsCount: number; // Deduplication grouping
  
  // Historical candlestick data for charts
  candles?: CandlestickBar[];

  // Multiple identified setups for this asset
  detectedSetups?: DetectedSetupVariant[];

  // Deep quantitative algorithms breakdown
  quantitativeAlgos?: QuantitativeAlgoBreakdown;
  
  // Stages & Vetting
  highestPassedStage: VettingStage;
  stageChecks: {
    stageA: VettingCheck[];
    stageB: VettingCheck[];
    stageC: VettingCheck[];
    stageD: VettingCheck[];
  };
  hasCriticalVeto: boolean;
  vetoReason?: string;
  
  // Quantitative Engines
  ensembleModels: EnsembleModelScore[];
  ensembleForecastReturn: number; // % expected move
  calibratedWinProbability: number; // % e.g. 68%
  scenarios: ScenarioPayoff[];
  technical: TechnicalStructure;
  catalysts: CatalystItem[];
  backtest: BacktestMetrics;
  tradeQuality: TradeQualityEvaluation;
  
  // Costs & Friction
  estimatedSlippageBps: number;
  exchangeFeeBps: number;
  netRewardToRiskRatio: number; // after fees & slippage
  
  // Adversarial AI
  aiBrief?: AdversarialBrief;
  
  // Live Monitor
  status: 'PENDING_ENTRY' | 'ACTIVE_TRIGGERED' | 'INVALIDATED' | 'TARGET_REACHED' | 'REJECTED_AUDIT';
  lastCheckedPrice: number;
  monitorLog: Array<{ timestamp: string; note: string; type: 'info' | 'warning' | 'alert' }>;
}

export interface MacroRegimeState {
  currentRegime: MarketRegimeType;
  regimeName: string;
  confidence: number;
  realizedVol30d: number;
  sp500BreadthAbove50DMA: number;
  cryptoFearGreedIndex: number;
  mcclellanOscillator: number;
  us10yYield: number;
  dxyIndex: number;
  correlations: {
    assetA: string;
    assetB: string;
    correlation: number;
  }[];
  regimeTransitionLikelihood: {
    toBull: number;
    toChop: number;
    toShock: number;
    toMeanRevert: number;
  };
}
