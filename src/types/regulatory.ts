/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AssetClass } from './market.ts';

export type RegulatorySeverity =
  | 'CRITICAL_DELISTING_RISK'
  | 'HIGH_SEC_ENFORCEMENT'
  | 'MEDIUM_FILING_DISCLOSURE'
  | 'JURISDICTIONAL_CHANGE'
  | 'REGULATORY_CLEARED';

export type RegulatoryCategory =
  | 'SEC_8K_MATERIAL'
  | 'SEC_FORM_4_INSIDER'
  | 'SEC_13D_ACTIVIST'
  | 'SEC_10Q_AUDIT'
  | 'NASDAQ_RULE_5550'
  | 'NYSE_LISTING_MIN'
  | 'MICA_EUROPE'
  | 'CFTC_COMMODITY_STATUS'
  | 'OFAC_SANCTION_SCREEN'
  | 'WELLS_NOTICE';

export interface RegulatoryAlert {
  id: string;
  symbol: string;
  assetName: string;
  assetClass: AssetClass;
  severity: RegulatorySeverity;
  category: RegulatoryCategory;
  filingTitle: string;
  regulatoryAgency: 'SEC' | 'NASDAQ' | 'NYSE' | 'CFTC' | 'ESMA / MiCA' | 'OFAC' | 'FINRA' | 'DOJ';
  filingDate: string;
  ruleCitation: string;
  summary: string;
  estimatedDownsideImpactPct: number; // e.g. -18.5%
  isMaterialVetoTrigger: boolean;
  actionRequiredDays: number; // e.g. 180-day compliance cure period or 4-day 8-K
  filingUrl?: string;
  verificationSource: string;
  keyInsights: string[];
}

export interface AlphaDecayMetric {
  initialAlphaBps: number;
  halfLifeHours: number; // t_1/2
  decayConstantLambda: number; // lambda = ln(2) / halfLife
  projectedAlphaAt1hBps: number;
  projectedAlphaAt4hBps: number;
  projectedAlphaAt24hBps: number;
  projectedAlphaAt48hBps: number;
  breakevenHoldingHours: number; // when alpha drops below roundtrip fees + slippage
  decayCurvePoints: Array<{ hours: number; grossAlphaBps: number; netAlphaBps: number }>;
}

export interface LatencyMatrixCell {
  latencyMs: number;
  latencyLabel: string;
  volatilityRegime: 'LOW_VOL' | 'NORMAL_VOL' | 'HIGH_VOL' | 'FLASH_STRESS';
  volatilityLabel: string;
  slippagePenaltyBps: number;
  sharpeDegradationPct: number;
  alphaPreservedPct: number;
}

export interface MacroCryptoMetrics {
  totalValueLockedUsd: number; // e.g. $128.4B
  tvl24hChangePct: number;
  btcDominancePct: number; // e.g. 58.4%
  ethDominancePct: number; // e.g. 14.2%
  stablecoinMarketCapUsd: number; // e.g. $182.6B
  stablecoinNetFlow7dUsd: number; // +$1.8B
  fearAndGreedIndex: number; // 0-100
  fearAndGreedLabel: 'Extreme Fear' | 'Fear' | 'Neutral' | 'Greed' | 'Extreme Greed';
  liquidations24hUsd: number;
  shortLiquidationPct: number;
  aggregateOpenInterestUsd: number;
  averageFundingRatePct: number;
}

export interface MacroEquitiesMetrics {
  sp500BreadthAbove50DmaPct: number; // e.g. 71.4%
  sp500BreadthAbove200DmaPct: number; // e.g. 68.2%
  mcclellanOscillator: number; // e.g. +48.6
  putCallRatioEquity: number; // e.g. 0.54
  putCallRatioIndex: number; // e.g. 1.12
  vixSpot: number;
  vix1mFutures: number;
  vixTermStructureState: 'CONTANGO' | 'BACKWARDATION';
  forwardPeMultiple: number; // e.g. 21.4
  equalWeightVsCapWeightSpread5d: number; // RSP vs SPY
  us2yYield: number;
  us10yYield: number;
  us30yYield: number;
  yieldSpread10y2yBps: number; // e.g. +13 bps
  hyCreditSpreadOasBps: number; // e.g. 312 bps
}

export interface MacroCommoditiesForexMetrics {
  goldSilverRatio: number; // e.g. 84.2
  copperGoldRatio: number; // e.g. 0.00162
  brentCrudeUsd: number;
  wtiCrudeUsd: number;
  naturalGasUsd: number;
  dxyDollarIndex: number;
  dxyChangePct: number;
  eurUsd: number;
  usdJpy: number;
  gbpUsd: number;
}

export interface LeaderboardAsset {
  symbol: string;
  name: string;
  assetClass: AssetClass;
  sectorCategory: string;
  price: number;
  change1h: number;
  change24h: number;
  change7d: number;
  change30d: number;
  changeYtd: number;
  volume24hUsd: number;
  relativeVolume: number;
  marketCapUsd: number;
  rsRating: number; // 0-100
  atrPercent: number;
  alphaHalfLifeHours: number;
  latencyPenalty100msBps: number;
  regulatorySeverity: RegulatorySeverity;
  regulatoryAlertCount: number;
  topSetup: string;
  winProbability: number;
  hasCriticalVeto: boolean;
}
