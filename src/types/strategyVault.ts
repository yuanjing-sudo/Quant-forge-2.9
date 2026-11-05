/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface IndicatorCombinationConfig {
  // RSI
  rsiPeriod: number;
  rsiOverbought: number;
  rsiOversold: number;
  rsiWeight: number; // 0-100

  // Bollinger Bands
  bollingerPeriod: number;
  bollingerStdDev: number;
  bollingerSqueezeThreshold: number;
  bollingerWeight: number;

  // MACD
  macdFast: number;
  macdSlow: number;
  macdSignal: number;
  macdWeight: number;

  // Hurst Exponent & Fractal Dimension
  hurstLookback: number;
  hurstTrendThreshold: number; // e.g. 0.55
  hurstWeight: number;

  // VPIN & Microstructure Toxicity
  vpinBucketSize: number;
  vpinToxicityAlert: number; // e.g. 0.70
  vpinWeight: number;

  // ATR & Supertrend
  atrPeriod: number;
  supertrendMultiplier: number;
  trendWeight: number;

  // Kalman Filter Tracking
  kalmanNoiseRatio: number; // measurement / process noise
  kalmanWeight: number;

  // Order Flow Imbalance (OFI)
  ofiDepthLevels: number;
  ofiThreshold: number;
  ofiWeight: number;
}

export interface EnsembleFamilyWeights {
  deepSequence: number;        // Deep Sequence & Temporal Transformers (PatchTST, TiDE, iTransformer, Chronos-Bolt, Time-LLM)
  topologicalGraph: number;    // Topological Data Analysis & Graph Neural Nets (Persistent Homology, GAT-v2, Spatio-Temporal GCN)
  physicsDiffusion: number;    // Physics-Informed SDEs & Diffusion Generative (Neural SDE Jump, Skorokhod Reflection, Ito-Taylor)
  extremeValueTail: number;    // Extreme Value Theory & Tail Copulas (Student-t Copula, Peak-Over-Threshold, CVaR Min)
  microstructureLob: number;   // Order Book Microstructure & High-Freq (VPIN Kyle Lambda, Hawkers Point Process, OFI Queue)
  quantitativeFactor: number;  // Multi-Factor Quantitative Alpha (Fama-French 5-Factor, Carhart Momentum, Statistical Arbitrage)
}

export interface StrategyVersionRecord {
  version: string;
  timestamp: string;
  changeNote: string;
  author: string;
  indicatorConfig: IndicatorCombinationConfig;
  ensembleWeights: EnsembleFamilyWeights;
  projectedSharpe?: number;
  projectedWinRate?: number;
}

export interface StrategyVaultPreset {
  id: string;
  userId: string;
  name: string;
  description: string;
  version: string;
  targetAssetClass: 'ALL' | 'CRYPTO' | 'EQUITY' | 'COMMODITY' | 'FOREX';
  status: 'ACTIVE' | 'ARCHIVED' | 'CANDIDATE';
  indicatorConfig: IndicatorCombinationConfig;
  ensembleWeights: EnsembleFamilyWeights;
  versionHistory: StrategyVersionRecord[];
  createdAt: string;
  updatedAt: string;
  metrics?: {
    historicalSharpe: number;
    calibratedWinRatePct: number;
    maxDrawdownPct: number;
    profitFactor: number;
  };
}

export interface StrategyAiEvaluation {
  grade: 'A+' | 'A' | 'A-' | 'B+' | 'B' | 'C' | 'D';
  overallScore: number;
  summary: string;
  strengths: string[];
  vulnerabilities: string[];
  regimeSuitability: {
    regime: string;
    suitability: 'EXCELLENT' | 'GOOD' | 'MODERATE' | 'POOR';
    reason: string;
  }[];
  recommendedAdjustments: {
    parameter: string;
    currentValue: string | number;
    recommendedValue: string | number;
    rationale: string;
  }[];
  projectedMetrics: {
    expectedAnnualSharpe: number;
    var95Pct: number;
    maxProjectedDrawdown: number;
  };
}
