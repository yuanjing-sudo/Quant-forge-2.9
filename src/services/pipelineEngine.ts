/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  OpportunityCandidate,
  MacroRegimeState,
  VettingCheck,
  EnsembleModelScore,
  ScenarioPayoff,
  CatalystItem,
  TechnicalStructure,
  BacktestMetrics,
  TradeQualityEvaluation,
  ChartGeometryPoint,
  PointAnalysisDetail,
  DetectedSetupVariant,
  AdversarialBrief,
  AssetClass,
  SetupType,
  Timeframe,
  VettingStage,
  CandlestickBar,
  QuantitativeAlgoBreakdown,
} from '../types/market';
import { generateRealisticCandles, generateQuantitativeAlgos } from './marketAnalytics.ts';

// Pre-seeded multi-asset universe (Equities, Crypto, and Commodities)
interface RawAssetSeed {
  symbol: string;
  name: string;
  assetClass: AssetClass;
  price: number;
  change24h: number;
  volUsd: number;
  rvol: number;
  primaryTf: Timeframe;
  setup: SetupType;
  benchmark: string;
  rsRating: number;
  squeezePct: number;
  volConfirmation: number;
  // Vetting triggers
  liquidityUsdM: number;
  spreadBps: number;
  hasCleanData: boolean;
  hasBorrowAvailability: boolean;
  hasStructureConfirmation: boolean;
  tStat: number;
  sampleSize: number;
  eventWithin48h: boolean;
  isEarningsPlay: boolean;
  dilutionRiskHigh: boolean;
  // Catalysts
  catalystHead: string;
  catalystTier: CatalystItem['sourceTier'];
  catalystSource: string;
  isConfirmed: boolean;
  pricedInScore: number;
  catalystSummary: string;
  // Historical Backtest baseline
  historicalWinRate: number;
  sharpe: number;
  maxDd: number;
  // Invalidation & Targets offsets
  entryOffsetPct: number;
  stopOffsetPct: number;
  target1OffsetPct: number;
  target2OffsetPct: number;
  // Multi-point chart geometry
  chartPoints: ChartGeometryPoint[];
}

export const INITIAL_ASSET_SEEDS: RawAssetSeed[] = [
  // 1. GOLD (Commodity - Cup and Handle / Wyckoff Accumulation)
  {
    symbol: 'XAU/USD',
    name: 'Gold Spot / Sovereign Reserves',
    assetClass: 'COMMODITY',
    price: 2748.5,
    change24h: 1.15,
    volUsd: 38000000000,
    rvol: 2.25,
    primaryTf: '1D',
    setup: 'CUP_AND_HANDLE',
    benchmark: 'DXY',
    rsRating: 96,
    squeezePct: 9,
    volConfirmation: 2.3,
    liquidityUsdM: 38000,
    spreadBps: 0.8,
    hasCleanData: true,
    hasBorrowAvailability: true,
    hasStructureConfirmation: true,
    tStat: 4.25,
    sampleSize: 195,
    eventWithin48h: false,
    isEarningsPlay: false,
    dilutionRiskHigh: false,
    catalystHead: 'Global Central Bank Net Inflows Surpass 1,100 Metric Tonnes Annualized',
    catalystTier: 'TIER_1_BLOOMBERG_REUTERS',
    catalystSource: 'World Gold Council / IMF Sovereign Balance Sheet Statistics',
    isConfirmed: true,
    pricedInScore: 32,
    catalystSummary: 'Structural sovereign reserve de-dollarization and OTC bullion physical delivery allocations reached 14-year highs.',
    historicalWinRate: 71.5,
    sharpe: 2.82,
    maxDd: 9.8,
    entryOffsetPct: 0.15,
    stopOffsetPct: -2.8,
    target1OffsetPct: 6.5,
    target2OffsetPct: 13.8,
    chartPoints: [
      { id: 'xau-p1', label: 'Global Cup Low (P1)', price: 2580.0, xPercent: 12, type: 'GLOBAL_PIVOT_LOW', timeframe: '1W', significance: 'Multi-month base accumulation anchor' },
      { id: 'xau-p2', label: 'Left Rim Resistance (P2)', price: 2735.0, xPercent: 42, type: 'NECKLINE', timeframe: '1D', significance: 'Primary structural liquidity ceiling' },
      { id: 'xau-p3', label: 'Handle Pullback Pivot (P3)', price: 2685.0, xPercent: 70, type: 'LOCAL_SWING', timeframe: '4h', significance: 'Higher-low handle contraction holding 50 EMA' },
      { id: 'xau-p4', label: 'Breakout Trigger (P4)', price: 2752.6, xPercent: 88, type: 'ENTRY_TRIGGER', timeframe: '1D', significance: 'Clearance of rim resistance with institutional volume' },
      { id: 'xau-p5', label: 'Invalidation Level', price: 2671.5, xPercent: 72, type: 'INVALIDATION_CUTOFF', timeframe: '1D', significance: 'Handle invalidation swing low' },
    ],
  },

  // 2. NVDA (Equities - Breakout & Order Block Liquidity Sweep)
  {
    symbol: 'NVDA',
    name: 'NVIDIA Corporation',
    assetClass: 'EQUITY',
    price: 142.85,
    change24h: 3.42,
    volUsd: 18500000000,
    rvol: 2.85,
    primaryTf: '1D',
    setup: 'ORDER_BLOCK_LIQUIDITY_SWEEP',
    benchmark: 'SPY',
    rsRating: 94,
    squeezePct: 8,
    volConfirmation: 2.9,
    liquidityUsdM: 18500,
    spreadBps: 1.2,
    hasCleanData: true,
    hasBorrowAvailability: true,
    hasStructureConfirmation: true,
    tStat: 3.82,
    sampleSize: 148,
    eventWithin48h: false,
    isEarningsPlay: false,
    dilutionRiskHigh: false,
    catalystHead: 'Blackwell Ultra Datacenter Architecture Production Ramp Surpasses 2.1M Units',
    catalystTier: 'TIER_1_BLOOMBERG_REUTERS',
    catalystSource: 'Bloomberg Intelligence / TSMC Supply Chain Disclosures',
    isConfirmed: true,
    pricedInScore: 38,
    catalystSummary: 'Hyperscaler capex revisions increased FY26 guidance by +$14B; supply chain lead times compressed from 44 to 28 weeks.',
    historicalWinRate: 67.4,
    sharpe: 2.38,
    maxDd: 14.2,
    entryOffsetPct: 0.2,
    stopOffsetPct: -3.8,
    target1OffsetPct: 7.2,
    target2OffsetPct: 14.5,
    chartPoints: [
      { id: 'nvda-p1', label: 'Global Swing Low (P1)', price: 118.5, xPercent: 15, type: 'GLOBAL_PIVOT_LOW', timeframe: '1D', significance: 'Major institutional demand floor' },
      { id: 'nvda-p2', label: 'Liquidity Sweep Wick (P2)', price: 136.2, xPercent: 55, type: 'LIQUIDITY_POOL', timeframe: '4h', significance: 'Swept sell-side stops and absorbed immediately' },
      { id: 'nvda-p3', label: 'Bullish Order Block (P3)', price: 138.8, xPercent: 68, type: 'ORDER_BLOCK', timeframe: '1D', significance: 'Institutional accumulation block with heavy delta' },
      { id: 'nvda-p4', label: 'Expansion Trigger (P4)', price: 143.1, xPercent: 88, type: 'ENTRY_TRIGGER', timeframe: '1D', significance: 'Neckline clearance on 2.85x volume' },
      { id: 'nvda-p5', label: 'Invalidation Level', price: 137.4, xPercent: 65, type: 'INVALIDATION_CUTOFF', timeframe: '1D', significance: 'Breach below order block base' },
    ],
  },

  // 3. BRENT CRUDE OIL (Commodity - Inverse Head and Shoulders)
  {
    symbol: 'BRENT',
    name: 'Brent Crude Spot',
    assetClass: 'COMMODITY',
    price: 74.2,
    change24h: 2.18,
    volUsd: 14200000000,
    rvol: 2.1,
    primaryTf: '1D',
    setup: 'HEAD_AND_SHOULDERS_INVERSE',
    benchmark: 'DXY',
    rsRating: 84,
    squeezePct: 12,
    volConfirmation: 2.05,
    liquidityUsdM: 14200,
    spreadBps: 2.2,
    hasCleanData: true,
    hasBorrowAvailability: true,
    hasStructureConfirmation: true,
    tStat: 3.15,
    sampleSize: 112,
    eventWithin48h: false,
    isEarningsPlay: false,
    dilutionRiskHigh: false,
    catalystHead: 'OPEC+ Supply Restraint Rollover & Global Physical Inventory Draws',
    catalystTier: 'TIER_1_BLOOMBERG_REUTERS',
    catalystSource: 'International Energy Agency (IEA) Monthly Oil Market Report',
    isConfirmed: true,
    pricedInScore: 41,
    catalystSummary: 'OECD commercial crude stocks declined 24M barrels below 5-year seasonal average; shipping route transit rates tightened.',
    historicalWinRate: 64.8,
    sharpe: 2.18,
    maxDd: 16.5,
    entryOffsetPct: 0.25,
    stopOffsetPct: -3.5,
    target1OffsetPct: 8.2,
    target2OffsetPct: 16.0,
    chartPoints: [
      { id: 'brent-p1', label: 'Left Shoulder (P1)', price: 71.8, xPercent: 18, type: 'LOCAL_SWING', timeframe: '1D', significance: 'Initial seller exhaustion trough' },
      { id: 'brent-p2', label: 'Head Lowest Low (P2)', price: 68.9, xPercent: 44, type: 'GLOBAL_PIVOT_LOW', timeframe: '1D', significance: 'Final capitulation low rejected with hammer' },
      { id: 'brent-p3', label: 'Neckline Resistance (P3)', price: 74.8, xPercent: 62, type: 'NECKLINE', timeframe: '1D', significance: 'Horizontal boundary linking rally peaks' },
      { id: 'brent-p4', label: 'Right Shoulder (P4)', price: 72.4, xPercent: 78, type: 'LOCAL_SWING', timeframe: '4h', significance: 'Higher-low right shoulder formed on declining volume' },
      { id: 'brent-p5', label: 'Breakout Entry (P5)', price: 74.4, xPercent: 90, type: 'ENTRY_TRIGGER', timeframe: '1D', significance: 'Daily close piercing neckline resistance' },
    ],
  },

  // 4. SOL (Crypto - Volatility Contraction VCP & Double Bottom)
  {
    symbol: 'SOL',
    name: 'Solana',
    assetClass: 'CRYPTO',
    price: 218.4,
    change24h: 6.85,
    volUsd: 4950000000,
    rvol: 2.45,
    primaryTf: '4h',
    setup: 'VOLATILITY_CONTRACTION_VCP',
    benchmark: 'BTC',
    rsRating: 91,
    squeezePct: 11,
    volConfirmation: 2.3,
    liquidityUsdM: 4950,
    spreadBps: 2.5,
    hasCleanData: true,
    hasBorrowAvailability: true,
    hasStructureConfirmation: true,
    tStat: 3.12,
    sampleSize: 92,
    eventWithin48h: false,
    isEarningsPlay: false,
    dilutionRiskHigh: false,
    catalystHead: 'Firedancer v1.2 Validator Client Mainnet Deployment Phase 2 & DEX Vol Record',
    catalystTier: 'TIER_2_OFFICIAL_DISCLOSURE',
    catalystSource: 'Jump Crypto / Solana Foundation Core Audit',
    isConfirmed: true,
    pricedInScore: 42,
    catalystSummary: 'Transaction throughput benchmarks reached 1.1M TPS in stress tests; daily DEX volume outpaced Ethereum Layer-1 by 2.3x.',
    historicalWinRate: 64.1,
    sharpe: 2.15,
    maxDd: 18.5,
    entryOffsetPct: 0.4,
    stopOffsetPct: -4.5,
    target1OffsetPct: 11.0,
    target2OffsetPct: 22.5,
    chartPoints: [
      { id: 'sol-p1', label: 'T1 Contraction (-18%)', price: 198.0, xPercent: 20, type: 'GLOBAL_PIVOT_LOW', timeframe: '1D', significance: 'Primary volatility contraction wave' },
      { id: 'sol-p2', label: 'T2 Contraction (-8%)', price: 206.5, xPercent: 50, type: 'LOCAL_SWING', timeframe: '4h', significance: 'Secondary shallower pullback' },
      { id: 'sol-p3', label: 'T3 Tight Base (-3%)', price: 214.0, xPercent: 75, type: 'ORDER_BLOCK', timeframe: '1h', significance: 'Ultra-compressed price action before breakout' },
      { id: 'sol-p4', label: 'VCP Trigger (P4)', price: 219.2, xPercent: 90, type: 'ENTRY_TRIGGER', timeframe: '4h', significance: 'Expansion bar piercing resistance pivot' },
      { id: 'sol-p5', label: 'Invalidation Level', price: 208.5, xPercent: 78, type: 'INVALIDATION_CUTOFF', timeframe: '4h', significance: 'Swing low of final contraction' },
    ],
  },

  // 5. COPPER (Commodity - Wyckoff Spring & Base Retest)
  {
    symbol: 'HG1!',
    name: 'Copper Futures (COMEX)',
    assetClass: 'COMMODITY',
    price: 4.385,
    change24h: 1.82,
    volUsd: 3200000000,
    rvol: 2.15,
    primaryTf: '1D',
    setup: 'WYCKOFF_SPRING',
    benchmark: 'DXY',
    rsRating: 88,
    squeezePct: 10,
    volConfirmation: 2.2,
    liquidityUsdM: 3200,
    spreadBps: 2.4,
    hasCleanData: true,
    hasBorrowAvailability: true,
    hasStructureConfirmation: true,
    tStat: 3.32,
    sampleSize: 88,
    eventWithin48h: false,
    isEarningsPlay: false,
    dilutionRiskHigh: false,
    catalystHead: 'Global Smelter Concentrate Treatment Charges Collapse Near Zero & Grid Capex',
    catalystTier: 'TIER_1_BLOOMBERG_REUTERS',
    catalystSource: 'CRU Group / International Copper Study Group (ICSG)',
    isConfirmed: true,
    pricedInScore: 34,
    catalystSummary: 'Global refined copper market moving into an estimated 380kt structural deficit due to AI data center transmission grids and EV busbars.',
    historicalWinRate: 66.8,
    sharpe: 2.41,
    maxDd: 13.2,
    entryOffsetPct: 0.2,
    stopOffsetPct: -3.2,
    target1OffsetPct: 7.8,
    target2OffsetPct: 15.5,
    chartPoints: [
      { id: 'hg-p1', label: 'Trading Range Support (P1)', price: 4.22, xPercent: 25, type: 'GLOBAL_PIVOT_LOW', timeframe: '1D', significance: 'Multi-week horizontal trading range floor' },
      { id: 'hg-p2', label: 'Wyckoff Spring (P2)', price: 4.16, xPercent: 55, type: 'LIQUIDITY_POOL', timeframe: '1D', significance: 'False breakdown trap that reclaimed range within 24h' },
      { id: 'hg-p3', label: 'Test of Spring (P3)', price: 4.25, xPercent: 72, type: 'LOCAL_SWING', timeframe: '4h', significance: 'Low-volume secondary test confirming supply exhaustion' },
      { id: 'hg-p4', label: 'Sign of Strength (SOS)', price: 4.39, xPercent: 88, type: 'ENTRY_TRIGGER', timeframe: '1D', significance: 'High volume push breaking out of range resistance' },
      { id: 'hg-p5', label: 'Spring Invalidation', price: 4.24, xPercent: 70, type: 'INVALIDATION_CUTOFF', timeframe: '1D', significance: 'Re-entry failure below spring test' },
    ],
  },

  // 6. PENNY-STOCK-TRAP (Equities - MicroCap: EDGE DESTROYED BY FRICTION & GAP RISK)
  // This explicitly illustrates the user's requirement: "Reject trades where edge disappears after costs or downside is poorly understood"
  {
    symbol: 'NANO-BIO',
    name: 'Nano Therapeutics MicroCap',
    assetClass: 'EQUITY',
    price: 3.12,
    change24h: 14.5,
    volUsd: 1800000, // Only $1.8M turnover - High slippage!
    rvol: 4.8,
    primaryTf: '15m',
    setup: 'BREAKOUT_EXPANSION',
    benchmark: 'SPY',
    rsRating: 88,
    squeezePct: 6,
    volConfirmation: 3.5,
    liquidityUsdM: 1.8,
    spreadBps: 45.0, // 0.45% wide spread!
    hasCleanData: true,
    hasBorrowAvailability: false,
    hasStructureConfirmation: true,
    tStat: 1.25,
    sampleSize: 18,
    eventWithin48h: true, // Imminent binary trial results
    isEarningsPlay: false,
    dilutionRiskHigh: true,
    catalystHead: 'Phase 1 Early Cohort Abstract Presented at Regional Conference',
    catalystTier: 'TIER_3_MARKET_INTELLIGENCE',
    catalystSource: 'Biotech PR Wire',
    isConfirmed: false,
    pricedInScore: 82,
    catalystSummary: 'Gross target return looks like +12%, but 115 bps market impact + 45 bps spread + 18% overnight binary gap risk destroys alpha completely.',
    historicalWinRate: 41.2,
    sharpe: 0.12,
    maxDd: 52.4,
    entryOffsetPct: 0.8,
    stopOffsetPct: -8.5,
    target1OffsetPct: 11.0,
    target2OffsetPct: 22.0,
    chartPoints: [
      { id: 'nano-p1', label: 'Illiquid Base (P1)', price: 2.65, xPercent: 20, type: 'LOCAL_SWING', timeframe: '15m', significance: 'Thin volume resting zone' },
      { id: 'nano-p2', label: 'Retail Momentum Spike (P2)', price: 3.15, xPercent: 85, type: 'ENTRY_TRIGGER', timeframe: '15m', significance: 'Aggressive retail market order sweep' },
      { id: 'nano-p3', label: 'Veto Invalidation', price: 2.85, xPercent: 60, type: 'INVALIDATION_CUTOFF', timeframe: '15m', significance: 'Wide gap-down vulnerability' },
    ],
  },

  // 7. BTC (Crypto - Cup and Handle / Pullback Retest)
  {
    symbol: 'BTC',
    name: 'Bitcoin',
    assetClass: 'CRYPTO',
    price: 94820.0,
    change24h: 2.14,
    volUsd: 48000000000,
    rvol: 1.85,
    primaryTf: '1W',
    setup: 'CUP_AND_HANDLE',
    benchmark: 'BTC',
    rsRating: 88,
    squeezePct: 16,
    volConfirmation: 1.9,
    liquidityUsdM: 48000,
    spreadBps: 0.4,
    hasCleanData: true,
    hasBorrowAvailability: true,
    hasStructureConfirmation: true,
    tStat: 4.12,
    sampleSize: 220,
    eventWithin48h: false,
    isEarningsPlay: false,
    dilutionRiskHigh: false,
    catalystHead: 'Sovereign Wealth Fund Allocations and Spot ETF Net Weekly Inflows Exceed $2.4B',
    catalystTier: 'TIER_1_BLOOMBERG_REUTERS',
    catalystSource: 'Bloomberg Intelligence / Farside ETF Flow Registry',
    isConfirmed: true,
    pricedInScore: 32,
    catalystSummary: 'Weekly institutional custody outflows from Coinbase Prime indicate strong spot absorption; OTC desk balances at 3-year lows.',
    historicalWinRate: 69.2,
    sharpe: 2.62,
    maxDd: 12.1,
    entryOffsetPct: 0.1,
    stopOffsetPct: -3.1,
    target1OffsetPct: 6.8,
    target2OffsetPct: 13.9,
    chartPoints: [
      { id: 'btc-p1', label: 'Macro Cycle Low', price: 68500.0, xPercent: 10, type: 'GLOBAL_PIVOT_LOW', timeframe: '1W', significance: 'Post-halving consolidation floor' },
      { id: 'btc-p2', label: 'All-Time High Rim (P2)', price: 93400.0, xPercent: 45, type: 'NECKLINE', timeframe: '1D', significance: 'Prior resistance now converting to structural support' },
      { id: 'btc-p3', label: 'Handle Retest Wick (P3)', price: 91800.0, xPercent: 72, type: 'LOCAL_SWING', timeframe: '4h', significance: 'Clean retest of breakout shelf with negative funding' },
      { id: 'btc-p4', label: 'Expansion Trigger (P4)', price: 94910.0, xPercent: 88, type: 'ENTRY_TRIGGER', timeframe: '1W', significance: 'Weekly expansion bar clearing psychological $95k' },
      { id: 'btc-p5', label: 'Structural Stop Loss', price: 91880.0, xPercent: 74, type: 'INVALIDATION_CUTOFF', timeframe: '1D', significance: 'Close below prior ATH support line' },
    ],
  },

  // 8. PLTR (Equities - Double Bottom W & Momentum Continuation)
  {
    symbol: 'PLTR',
    name: 'Palantir Technologies',
    assetClass: 'EQUITY',
    price: 68.9,
    change24h: 4.15,
    volUsd: 2800000000,
    rvol: 2.1,
    primaryTf: '1D',
    setup: 'DOUBLE_BOTTOM_W',
    benchmark: 'SPY',
    rsRating: 93,
    squeezePct: 14,
    volConfirmation: 2.1,
    liquidityUsdM: 2800,
    spreadBps: 2.0,
    hasCleanData: true,
    hasBorrowAvailability: true,
    hasStructureConfirmation: true,
    tStat: 3.41,
    sampleSize: 114,
    eventWithin48h: false,
    isEarningsPlay: false,
    dilutionRiskHigh: false,
    catalystHead: 'US Dept of Defense Project Maven Multi-Year Tactical Edge AI Expansion ($480M)',
    catalystTier: 'TIER_1_REGULATORY_SEC',
    catalystSource: 'SEC Form 8-K / Federal Procurement Registry',
    isConfirmed: true,
    pricedInScore: 45,
    catalystSummary: 'AIP commercial customer count expanded 83% YoY with rule of 40 score reaching 57%. Structural operating margin expansion sustained.',
    historicalWinRate: 65.8,
    sharpe: 2.45,
    maxDd: 13.8,
    entryOffsetPct: 0.3,
    stopOffsetPct: -3.4,
    target1OffsetPct: 8.4,
    target2OffsetPct: 16.2,
    chartPoints: [
      { id: 'pltr-p1', label: 'First Bottom Low (P1)', price: 59.2, xPercent: 18, type: 'GLOBAL_PIVOT_LOW', timeframe: '1D', significance: 'Primary structural bounce off 50-day moving average' },
      { id: 'pltr-p2', label: 'Middle Peak Neckline (P2)', price: 65.4, xPercent: 48, type: 'NECKLINE', timeframe: '1D', significance: 'Interim resistance pivot' },
      { id: 'pltr-p3', label: 'Second Bottom Low (P3)', price: 60.1, xPercent: 68, type: 'LOCAL_SWING', timeframe: '1D', significance: 'Higher-low second bottom accompanied by volume dry-up' },
      { id: 'pltr-p4', label: 'Neckline Breakout (P4)', price: 69.1, xPercent: 88, type: 'ENTRY_TRIGGER', timeframe: '1D', significance: 'Confirmation of double-bottom reversal structure' },
      { id: 'pltr-p5', label: 'Invalidation Level', price: 66.5, xPercent: 70, type: 'INVALIDATION_CUTOFF', timeframe: '1D', significance: 'Retreat back inside the W-base' },
    ],
  },

  // 9. SUI (Crypto - VETOED in Stage D due to 36h token cliff unlock)
  {
    symbol: 'SUI',
    name: 'Sui Network',
    assetClass: 'CRYPTO',
    price: 3.48,
    change24h: 8.92,
    volUsd: 1420000000,
    rvol: 3.15,
    primaryTf: '1D',
    setup: 'BREAKOUT_EXPANSION',
    benchmark: 'BTC',
    rsRating: 96,
    squeezePct: 9,
    volConfirmation: 3.2,
    liquidityUsdM: 1420,
    spreadBps: 4.8,
    hasCleanData: true,
    hasBorrowAvailability: true,
    hasStructureConfirmation: true,
    tStat: 2.95,
    sampleSize: 64,
    eventWithin48h: true, // Upcoming token unlock!
    isEarningsPlay: false,
    dilutionRiskHigh: true, // CRITICAL VETO TRIGGER in Stage D!
    catalystHead: 'Ecosystem TVL Crosses $1.8B With Native USDC Integration',
    catalystTier: 'TIER_2_OFFICIAL_DISCLOSURE',
    catalystSource: 'DeFiLlama & Circle Financial Disclosures',
    isConfirmed: true,
    pricedInScore: 65,
    catalystSummary: 'Massive cliff unlock of 64M SUI ($222M) scheduled in 36 hours. Downside dilution risk overrides structural momentum.',
    historicalWinRate: 58.2,
    sharpe: 1.72,
    maxDd: 24.8,
    entryOffsetPct: 0.1,
    stopOffsetPct: -5.2,
    target1OffsetPct: 9.8,
    target2OffsetPct: 18.0,
    chartPoints: [
      { id: 'sui-p1', label: 'Base Low (P1)', price: 2.65, xPercent: 15, type: 'GLOBAL_PIVOT_LOW', timeframe: '1D', significance: 'Prior horizontal base' },
      { id: 'sui-p2', label: 'Attempted Breakout (P2)', price: 3.49, xPercent: 88, type: 'ENTRY_TRIGGER', timeframe: '1D', significance: 'Momentum push vulnerable to unlock dump' },
      { id: 'sui-p3', label: 'Invalidation Stop', price: 3.29, xPercent: 75, type: 'INVALIDATION_CUTOFF', timeframe: '1D', significance: 'Breakdown below previous day low' },
    ],
  },

  // 10. TSLA (Equities - Volatility Contraction Pattern VCP)
  {
    symbol: 'TSLA',
    name: 'Tesla Inc.',
    assetClass: 'EQUITY',
    price: 254.8,
    change24h: 4.82,
    volUsd: 14200000000,
    rvol: 2.65,
    primaryTf: '1D',
    setup: 'VOLATILITY_CONTRACTION_VCP',
    benchmark: 'SPY',
    rsRating: 92,
    squeezePct: 10,
    volConfirmation: 2.7,
    liquidityUsdM: 14200,
    spreadBps: 1.5,
    hasCleanData: true,
    hasBorrowAvailability: true,
    hasStructureConfirmation: true,
    tStat: 3.65,
    sampleSize: 135,
    eventWithin48h: false,
    isEarningsPlay: false,
    dilutionRiskHigh: false,
    catalystHead: 'Robotaxi Full Self-Driving Commercial Fleet Regulatory Approvals & Megapack Deployments',
    catalystTier: 'TIER_1_BLOOMBERG_REUTERS',
    catalystSource: 'Bloomberg Intelligence / NHTSA Commercial Filings',
    isConfirmed: true,
    pricedInScore: 36,
    catalystSummary: 'FSD compute cluster expansion with 50,000 H100 equivalents online; energy storage division margins expanded to 30.5%.',
    historicalWinRate: 66.8,
    sharpe: 2.42,
    maxDd: 15.4,
    entryOffsetPct: 0.3,
    stopOffsetPct: -3.6,
    target1OffsetPct: 8.8,
    target2OffsetPct: 17.5,
    chartPoints: [
      { id: 'tsla-p1', label: 'First Contraction (-22%)', price: 218.0, xPercent: 15, type: 'GLOBAL_PIVOT_LOW', timeframe: '1D', significance: 'Primary volatility wave' },
      { id: 'tsla-p2', label: 'Second Contraction (-9%)', price: 238.5, xPercent: 52, type: 'LOCAL_SWING', timeframe: '4h', significance: 'Higher low consolidation' },
      { id: 'tsla-p3', label: 'Third Contraction (-3.5%)', price: 249.0, xPercent: 78, type: 'ORDER_BLOCK', timeframe: '1h', significance: 'Ultra-tight volatility compression' },
      { id: 'tsla-p4', label: 'VCP Pivot Clearance (P4)', price: 255.6, xPercent: 90, type: 'ENTRY_TRIGGER', timeframe: '1D', significance: 'Breakout above $255 on institutional delta' },
      { id: 'tsla-p5', label: 'Invalidation Stop', price: 246.8, xPercent: 76, type: 'INVALIDATION_CUTOFF', timeframe: '1D', significance: 'Close below third contraction shelf' },
    ],
  },

  // 11. ETH (Crypto - Double Bottom W & Layer 2 Blob Gas Scaling)
  {
    symbol: 'ETH',
    name: 'Ethereum',
    assetClass: 'CRYPTO',
    price: 3390.5,
    change24h: 3.12,
    volUsd: 24500000000,
    rvol: 1.95,
    primaryTf: '1D',
    setup: 'DOUBLE_BOTTOM_W',
    benchmark: 'BTC',
    rsRating: 86,
    squeezePct: 13,
    volConfirmation: 2.1,
    liquidityUsdM: 24500,
    spreadBps: 0.8,
    hasCleanData: true,
    hasBorrowAvailability: true,
    hasStructureConfirmation: true,
    tStat: 3.88,
    sampleSize: 180,
    eventWithin48h: false,
    isEarningsPlay: false,
    dilutionRiskHigh: false,
    catalystHead: 'Pectra Upgrade Staking Cap Revision & Layer-2 Blob Throughput Records',
    catalystTier: 'TIER_1_BLOOMBERG_REUTERS',
    catalystSource: 'Ethereum Foundation Core Dev Consensus Call',
    isConfirmed: true,
    pricedInScore: 35,
    catalystSummary: 'Institutional staking yields stabilized at 3.42%; Base & Arbitrum fee burn generated net deflationary supply over trailing 14 sessions.',
    historicalWinRate: 67.5,
    sharpe: 2.51,
    maxDd: 14.8,
    entryOffsetPct: 0.2,
    stopOffsetPct: -3.2,
    target1OffsetPct: 7.5,
    target2OffsetPct: 15.2,
    chartPoints: [
      { id: 'eth-p1', label: 'First Bottom Low (P1)', price: 3120.0, xPercent: 18, type: 'GLOBAL_PIVOT_LOW', timeframe: '1D', significance: 'Institutional bid wall defended' },
      { id: 'eth-p2', label: 'Interim Neckline Peak (P2)', price: 3340.0, xPercent: 48, type: 'NECKLINE', timeframe: '1D', significance: 'Resistance level separating troughs' },
      { id: 'eth-p3', label: 'Second Bottom Low (P3)', price: 3180.0, xPercent: 68, type: 'LOCAL_SWING', timeframe: '1D', significance: 'Higher-low bottom with declining sell delta' },
      { id: 'eth-p4', label: 'Neckline Confirmation (P4)', price: 3395.0, xPercent: 88, type: 'ENTRY_TRIGGER', timeframe: '1D', significance: 'Piercing $3,380 neckline on rising open interest' },
      { id: 'eth-p5', label: 'Invalidation Level', price: 3260.0, xPercent: 72, type: 'INVALIDATION_CUTOFF', timeframe: '1D', significance: 'Retreat back inside double bottom base' },
    ],
  },

  // 12. COIN (Equities - Order Block Liquidity Sweep & Crypto Trading Volume Boom)
  {
    symbol: 'COIN',
    name: 'Coinbase Global',
    assetClass: 'EQUITY',
    price: 268.4,
    change24h: 5.64,
    volUsd: 3400000000,
    rvol: 2.85,
    primaryTf: '1D',
    setup: 'ORDER_BLOCK_LIQUIDITY_SWEEP',
    benchmark: 'BTC',
    rsRating: 95,
    squeezePct: 8,
    volConfirmation: 2.9,
    liquidityUsdM: 3400,
    spreadBps: 2.4,
    hasCleanData: true,
    hasBorrowAvailability: true,
    hasStructureConfirmation: true,
    tStat: 3.52,
    sampleSize: 98,
    eventWithin48h: false,
    isEarningsPlay: false,
    dilutionRiskHigh: false,
    catalystHead: 'Base Network Daily Active Addresses Exceed 1.4M with Record Custody Revenue',
    catalystTier: 'TIER_1_REGULATORY_SEC',
    catalystSource: 'SEC Form 10-Q Quarterly Filing Disclosures',
    isConfirmed: true,
    pricedInScore: 39,
    catalystSummary: 'Institutional custody assets surpassed $270B; Base sequencer net fee revenue surged +115% QoQ.',
    historicalWinRate: 68.2,
    sharpe: 2.65,
    maxDd: 16.2,
    entryOffsetPct: 0.35,
    stopOffsetPct: -4.1,
    target1OffsetPct: 9.5,
    target2OffsetPct: 18.8,
    chartPoints: [
      { id: 'coin-p1', label: 'Prior Swing Low (P1)', price: 232.0, xPercent: 15, type: 'GLOBAL_PIVOT_LOW', timeframe: '1D', significance: 'Key moving average support shelf' },
      { id: 'coin-p2', label: 'Liquidity Grab Wick (P2)', price: 254.5, xPercent: 55, type: 'LIQUIDITY_POOL', timeframe: '4h', significance: 'Swept retail stops below support before sharp reversal' },
      { id: 'coin-p3', label: 'Bullish Order Block (P3)', price: 262.0, xPercent: 72, type: 'ORDER_BLOCK', timeframe: '1D', significance: 'Heavy institutional buying volume block' },
      { id: 'coin-p4', label: 'Breakout Expansion (P4)', price: 269.8, xPercent: 90, type: 'ENTRY_TRIGGER', timeframe: '1D', significance: 'High volume push breaking out of range' },
      { id: 'coin-p5', label: 'Invalidation Stop', price: 257.5, xPercent: 74, type: 'INVALIDATION_CUTOFF', timeframe: '1D', significance: 'Breach below the order block origin' },
    ],
  },

  // 13. SILVER (Commodity - Cup and Handle / Structural Physical Deficit)
  {
    symbol: 'SILVER',
    name: 'Silver Spot (XAG/USD)',
    assetClass: 'COMMODITY',
    price: 33.65,
    change24h: 2.45,
    volUsd: 11200000000,
    rvol: 2.35,
    primaryTf: '1D',
    setup: 'CUP_AND_HANDLE',
    benchmark: 'DXY',
    rsRating: 94,
    squeezePct: 11,
    volConfirmation: 2.4,
    liquidityUsdM: 11200,
    spreadBps: 1.8,
    hasCleanData: true,
    hasBorrowAvailability: true,
    hasStructureConfirmation: true,
    tStat: 3.75,
    sampleSize: 142,
    eventWithin48h: false,
    isEarningsPlay: false,
    dilutionRiskHigh: false,
    catalystHead: 'Global Industrial Silver Supply Deficit Expands for 4th Consecutive Year',
    catalystTier: 'TIER_1_BLOOMBERG_REUTERS',
    catalystSource: 'The Silver Institute Annual World Silver Survey',
    isConfirmed: true,
    pricedInScore: 34,
    catalystSummary: 'Photovoltaic solar cell demand and AI power electrical interconnects created 215M oz supply shortfall; COMEX registered inventories at multi-year lows.',
    historicalWinRate: 70.1,
    sharpe: 2.74,
    maxDd: 11.2,
    entryOffsetPct: 0.15,
    stopOffsetPct: -2.9,
    target1OffsetPct: 7.2,
    target2OffsetPct: 14.8,
    chartPoints: [
      { id: 'ag-p1', label: 'Cup Base Low (P1)', price: 29.8, xPercent: 14, type: 'GLOBAL_PIVOT_LOW', timeframe: '1W', significance: 'Primary accumulation floor' },
      { id: 'ag-p2', label: 'Cup Rim Resistance (P2)', price: 33.2, xPercent: 44, type: 'NECKLINE', timeframe: '1D', significance: 'Major multi-month ceiling' },
      { id: 'ag-p3', label: 'Handle Pullback Pivot (P3)', price: 32.4, xPercent: 70, type: 'LOCAL_SWING', timeframe: '4h', significance: 'Higher-low handle resting on 21 EMA' },
      { id: 'ag-p4', label: 'Breakout Trigger (P4)', price: 33.8, xPercent: 88, type: 'ENTRY_TRIGGER', timeframe: '1D', significance: 'Clearance of $33.50 resistance on heavy volume' },
      { id: 'ag-p5', label: 'Invalidation Level', price: 32.1, xPercent: 72, type: 'INVALIDATION_CUTOFF', timeframe: '1D', significance: 'Breach below handle low' },
    ],
  },

  // 14. LINK (Crypto - Wyckoff Accumulation Spring & Real-World Asset Oracle Monopoly)
  {
    symbol: 'LINK',
    name: 'Chainlink',
    assetClass: 'CRYPTO',
    price: 14.85,
    change24h: 5.25,
    volUsd: 880000000,
    rvol: 2.75,
    primaryTf: '1D',
    setup: 'WYCKOFF_SPRING',
    benchmark: 'BTC',
    rsRating: 89,
    squeezePct: 12,
    volConfirmation: 2.5,
    liquidityUsdM: 880,
    spreadBps: 2.8,
    hasCleanData: true,
    hasBorrowAvailability: true,
    hasStructureConfirmation: true,
    tStat: 3.25,
    sampleSize: 85,
    eventWithin48h: false,
    isEarningsPlay: false,
    dilutionRiskHigh: false,
    catalystHead: 'SWIFT & Euroclear Cross-Chain Settlement Pilot Expansion with DTCC',
    catalystTier: 'TIER_1_BLOOMBERG_REUTERS',
    catalystSource: 'SWIFT Global Financial Messaging Whitepaper',
    isConfirmed: true,
    pricedInScore: 37,
    catalystSummary: 'CCIP oracle integration finalized across 12 tier-1 global custodian banks for tokenized commercial paper and treasury settlement.',
    historicalWinRate: 66.2,
    sharpe: 2.35,
    maxDd: 15.1,
    entryOffsetPct: 0.25,
    stopOffsetPct: -3.8,
    target1OffsetPct: 9.2,
    target2OffsetPct: 18.5,
    chartPoints: [
      { id: 'link-p1', label: 'Trading Range Floor', price: 10.8, xPercent: 20, type: 'GLOBAL_PIVOT_LOW', timeframe: '1D', significance: 'Multi-month institutional accumulation range' },
      { id: 'link-p2', label: 'Wyckoff Spring (P2)', price: 10.2, xPercent: 52, type: 'LIQUIDITY_POOL', timeframe: '1D', significance: 'False breakdown trapping late short positions' },
      { id: 'link-p3', label: 'Spring Retest (P3)', price: 11.4, xPercent: 70, type: 'LOCAL_SWING', timeframe: '4h', significance: 'Clean retest of breakout shelf with volume dry-up' },
      { id: 'link-p4', label: 'Sign of Strength (SOS)', price: 14.95, xPercent: 88, type: 'ENTRY_TRIGGER', timeframe: '1D', significance: 'Range breakout confirmed by positive cumulative delta' },
      { id: 'link-p5', label: 'Invalidation Level', price: 13.6, xPercent: 72, type: 'INVALIDATION_CUTOFF', timeframe: '1D', significance: 'Close back beneath range ceiling' },
    ],
  },

  // 15. DOGE (Crypto - Momentum Breakout Continuation)
  {
    symbol: 'DOGE',
    name: 'Dogecoin',
    assetClass: 'CRYPTO',
    price: 0.188,
    change24h: 7.85,
    volUsd: 3800000000,
    rvol: 3.2,
    primaryTf: '4h',
    setup: 'MOMENTUM_CONTINUATION',
    benchmark: 'BTC',
    rsRating: 93,
    squeezePct: 9,
    volConfirmation: 3.1,
    liquidityUsdM: 3800,
    spreadBps: 2.1,
    hasCleanData: true,
    hasBorrowAvailability: true,
    hasStructureConfirmation: true,
    tStat: 3.12,
    sampleSize: 94,
    eventWithin48h: false,
    isEarningsPlay: false,
    dilutionRiskHigh: false,
    catalystHead: 'X Payments Multi-Jurisdiction Financial License Approvals in 38 US States',
    catalystTier: 'TIER_2_OFFICIAL_DISCLOSURE',
    catalystSource: 'NMLS Consumer Access Regulatory Database',
    isConfirmed: true,
    pricedInScore: 40,
    catalystSummary: 'Social open interest broke $1.8B with funding rates remaining positive; spot accumulation by top 100 non-exchange wallets expanded by 1.2B tokens.',
    historicalWinRate: 64.5,
    sharpe: 2.18,
    maxDd: 19.8,
    entryOffsetPct: 0.3,
    stopOffsetPct: -4.8,
    target1OffsetPct: 12.5,
    target2OffsetPct: 25.0,
    chartPoints: [
      { id: 'doge-p1', label: 'Consolidation Base Low', price: 0.145, xPercent: 18, type: 'GLOBAL_PIVOT_LOW', timeframe: '1D', significance: 'Range floor accumulation' },
      { id: 'doge-p2', label: 'First Bull Flag Pole', price: 0.178, xPercent: 50, type: 'LOCAL_SWING', timeframe: '4h', significance: 'High volume surge' },
      { id: 'doge-p3', label: 'Flag Support Retest', price: 0.171, xPercent: 72, type: 'ORDER_BLOCK', timeframe: '1h', significance: 'Tight flag consolidation holding 21 EMA' },
      { id: 'doge-p4', label: 'Flag Expansion Trigger', price: 0.189, xPercent: 88, type: 'ENTRY_TRIGGER', timeframe: '4h', significance: 'Piercing bull flag resistance' },
      { id: 'doge-p5', label: 'Invalidation Stop', price: 0.168, xPercent: 74, type: 'INVALIDATION_CUTOFF', timeframe: '4h', significance: 'Breakdown below flag support' },
    ],
  },

  // 16. SMCI (Equities - HARD VETO: Accounting Audit Resignation & High Dilution Risk)
  {
    symbol: 'SMCI',
    name: 'Super Micro Computer Inc.',
    assetClass: 'EQUITY',
    price: 24.5,
    change24h: -12.4,
    volUsd: 4800000000,
    rvol: 5.4,
    primaryTf: '1D',
    setup: 'BREAKOUT_EXPANSION',
    benchmark: 'SPY',
    rsRating: 42,
    squeezePct: 5,
    volConfirmation: 4.8,
    liquidityUsdM: 4800,
    spreadBps: 8.5,
    hasCleanData: false, // Critical veto: SEC 10-K delay!
    hasBorrowAvailability: false,
    hasStructureConfirmation: false,
    tStat: 0.85,
    sampleSize: 42,
    eventWithin48h: true,
    isEarningsPlay: false,
    dilutionRiskHigh: true,
    catalystHead: 'Special Committee Accounting Review & Exchange Delisting Warning Notices',
    catalystTier: 'TIER_1_REGULATORY_SEC',
    catalystSource: 'SEC Form 8-K Current Report Disclosures',
    isConfirmed: true,
    pricedInScore: 88,
    catalystSummary: 'Auditor resignation and delinquent annual filing create terminal delisting risk. High technical volume is distribution selling, not institutional accumulation.',
    historicalWinRate: 34.2,
    sharpe: -0.42,
    maxDd: 68.5,
    entryOffsetPct: 1.2,
    stopOffsetPct: -14.0,
    target1OffsetPct: 12.0,
    target2OffsetPct: 24.0,
    chartPoints: [
      { id: 'smci-p1', label: 'Delinquent Distribution Low', price: 21.0, xPercent: 30, type: 'GLOBAL_PIVOT_LOW', timeframe: '1D', significance: 'Distressed floor' },
      { id: 'smci-p2', label: 'Dead Cat Bounce Peak', price: 28.5, xPercent: 65, type: 'LOCAL_SWING', timeframe: '1D', significance: 'Exhaustion rally rejected at 20 EMA' },
      { id: 'smci-p3', label: 'Veto Cutoff', price: 23.0, xPercent: 85, type: 'INVALIDATION_CUTOFF', timeframe: '1D', significance: 'Terminal downside threshold' },
    ],
  },
];

export const CURRENT_MACRO_REGIME: MacroRegimeState = {
  currentRegime: 'REGIME_BULL_MOMENTUM',
  regimeName: 'Regime 2: Momentum-Friendly Moderate Volatility with Cross-Asset Expansion',
  confidence: 86.2,
  realizedVol30d: 12.4,
  sp500BreadthAbove50DMA: 71.2,
  cryptoFearGreedIndex: 28,
  mcclellanOscillator: 48.6,
  us10yYield: 4.25,
  dxyIndex: 103.45,
  correlations: [
    { assetA: 'SPY (S&P 500)', assetB: 'QQQ (Nasdaq 100)', correlation: 0.94 },
    { assetA: 'Gold (XAU/USD)', assetB: 'US 10Y Real Yields', correlation: -0.68 },
    { assetA: 'Copper (HG1!)', assetB: 'Global Industrial Equities', correlation: 0.82 },
    { assetA: 'BTC (Bitcoin)', assetB: 'Gold (Store of Value)', correlation: 0.54 },
    { assetA: 'Brent Crude', assetB: 'Energy Equities (XLE)', correlation: 0.86 },
    { assetA: 'DXY (US Dollar)', assetB: 'Commodities Basket', correlation: -0.62 },
  ],
  regimeTransitionLikelihood: {
    toBull: 68,
    toChop: 22,
    toShock: 6,
    toMeanRevert: 4,
  },
};

/**
 * Builds candidate opportunity applying the rigorous 4-stage vetting pipeline
 * and evaluates complete Risk, Reward, and Trade-Quality dynamics.
 */
export function buildOpportunityCandidate(seed: RawAssetSeed): OpportunityCandidate {
  const currentPrice = seed.price;
  const entryPrice = +(currentPrice * (1 + seed.entryOffsetPct / 100)).toFixed(currentPrice > 100 ? 2 : 4);
  const stopLossPrice = +(currentPrice * (1 + seed.stopOffsetPct / 100)).toFixed(currentPrice > 100 ? 2 : 4);
  const targetOne = +(currentPrice * (1 + seed.target1OffsetPct / 100)).toFixed(currentPrice > 100 ? 2 : 4);
  const targetTwo = +(currentPrice * (1 + seed.target2OffsetPct / 100)).toFixed(currentPrice > 100 ? 2 : 4);

  // 1. Stage A Checks: Eligibility & Liquidity
  const minLiq = seed.assetClass === 'EQUITY' ? 15 : seed.assetClass === 'CRYPTO' ? 25 : 50; // in Millions
  const passLiq = seed.liquidityUsdM >= minLiq;
  const passSpread = seed.spreadBps <= 15; // 0.15%
  const passData = seed.hasCleanData;
  const passBorrow = seed.hasBorrowAvailability;

  const stageAChecks: VettingCheck[] = [
    {
      id: `${seed.symbol}-chk-liq`,
      name: 'Institutional Liquidity Depth',
      category: 'Stage A: Eligibility',
      passed: passLiq,
      value: `$${seed.liquidityUsdM.toLocaleString()}M ADV`,
      threshold: `>= $${minLiq}M ADV`,
      criticalVeto: true,
      details: passLiq
        ? 'Deep market depth satisfies institutional fill requirements without abnormal market impact.'
        : 'REJECT: Illiquid order book exceeds allowable slippage budget. High execution risk.',
    },
    {
      id: `${seed.symbol}-chk-spread`,
      name: 'Effective Bid-Ask Spread',
      category: 'Stage A: Eligibility',
      passed: passSpread,
      value: `${seed.spreadBps.toFixed(1)} bps`,
      threshold: '<= 15.0 bps (0.15%)',
      criticalVeto: true,
      details: passSpread
        ? 'Tight spreads allow cost-effective entries.'
        : 'REJECT: Excessive bid-ask spread erodes alpha.',
    },
    {
      id: `${seed.symbol}-chk-data`,
      name: 'Price Series Integrity & Anomaly Filter',
      category: 'Stage A: Eligibility',
      passed: passData,
      value: passData ? 'Pristine Zero-Gap' : 'Abnormal Spikes / Gaps Detected',
      threshold: 'Zero unverified flash spikes or missing candles',
      criticalVeto: true,
      details: passData
        ? 'Clean historical tick and OHLCV feed validated across multiple venue feeds.'
        : 'REJECT: Data feed contains tick anomalies or venue disconnections.',
    },
    {
      id: `${seed.symbol}-chk-borrow`,
      name: 'Trading Availability & Venues',
      category: 'Stage A: Eligibility',
      passed: passBorrow,
      value: passBorrow ? 'General Collateral / Tier 1 Venues' : 'Hard to Borrow / Isolated Venue',
      threshold: 'Unrestricted execution on tier-1 venues',
      criticalVeto: false,
      details: passBorrow
        ? 'Available across primary institutional liquidity venues.'
        : 'Warning: Restricted margin or elevated borrow costs.',
    },
  ];

  const stageAPassed = stageAChecks.filter((c) => c.criticalVeto).every((c) => c.passed);

  // 2. Stage B Checks: Setup Quality & Structure
  const passRvol = seed.rvol >= 1.8;
  const passRs = seed.rsRating >= 80;
  const passStructure = seed.hasStructureConfirmation;
  const passCompression = seed.squeezePct <= 20;

  const stageBChecks: VettingCheck[] = [
    {
      id: `${seed.symbol}-chk-structure`,
      name: 'Objective Price Structure & Clear Base',
      category: 'Stage B: Setup Quality',
      passed: passStructure,
      value: passStructure ? 'Valid Pivot Base & Retest Zone' : 'Muddled / Lower High Structural Drift',
      threshold: 'Higher-low sequence or confirmed boundary breakout',
      criticalVeto: true,
      details: passStructure
        ? 'Clean swing geometry provides an unambiguous structural invalidation level.'
        : 'REJECT: Lack of confirmed structural support; high probability of bull trap.',
    },
    {
      id: `${seed.symbol}-chk-rvol`,
      name: 'Relative Volume Expansion (RVOL)',
      category: 'Stage B: Setup Quality',
      passed: passRvol,
      value: `${seed.rvol.toFixed(2)}x 20d Avg`,
      threshold: '>= 1.80x Volume Ratio',
      criticalVeto: true,
      details: passRvol
        ? 'Institutional accumulation footprint confirmed by heavy volume participation.'
        : 'REJECT: Volume fails to confirm breakout; low institutional sponsorship.',
    },
    {
      id: `${seed.symbol}-chk-rs`,
      name: 'Relative Strength vs Benchmark',
      category: 'Stage B: Setup Quality',
      passed: passRs,
      value: `RS ${seed.rsRating}/100 vs ${seed.benchmark}`,
      threshold: '>= RS 80 Relative Strength Percentile',
      criticalVeto: false,
      details: passRs
        ? `Outperforming 80%+ of universe vs benchmark ${seed.benchmark}.`
        : `Lagging relative strength vs benchmark ${seed.benchmark}.`,
    },
    {
      id: `${seed.symbol}-chk-squeeze`,
      name: 'Volatility Compression State',
      category: 'Stage B: Setup Quality',
      passed: passCompression,
      value: `${seed.squeezePct}% Bandwidth Percentile`,
      threshold: '<= 20% Historical Compression',
      criticalVeto: false,
      details: passCompression
        ? 'Volatility coiled tightly prior to explosive directional release.'
        : 'Extended volatility; entry may be late in cycle.',
    },
  ];

  const stageBPassed = stageAPassed && stageBChecks.filter((c) => c.criticalVeto).every((c) => c.passed);

  // 3. Stage C Checks: Statistical Evidence & Out-of-Sample Edge
  const passTStat = seed.tStat >= 2.0;
  const passSample = seed.sampleSize >= 30;
  const passWinRate = seed.historicalWinRate >= 55.0;

  const stageCChecks: VettingCheck[] = [
    {
      id: `${seed.symbol}-chk-tstat`,
      name: 'Out-of-Sample Statistical Significance',
      category: 'Stage C: Statistical Evidence',
      passed: passTStat,
      value: `t-stat = ${seed.tStat.toFixed(2)} (p < 0.05)`,
      threshold: 't-stat >= 2.00 in purged walk-forward tests',
      criticalVeto: true,
      details: passTStat
        ? 'Statistically significant edge demonstrated beyond random market drift.'
        : 'REJECT: t-statistic below 2.00 threshold; cannot reject null hypothesis of zero edge.',
    },
    {
      id: `${seed.symbol}-chk-sample`,
      name: 'Historical Analogue Sample Size',
      category: 'Stage C: Statistical Evidence',
      passed: passSample,
      value: `N = ${seed.sampleSize} setups`,
      threshold: 'N >= 30 historical independent setups',
      criticalVeto: true,
      details: passSample
        ? 'Sufficient degrees of freedom to evaluate distribution parameters.'
        : 'REJECT: Underpowered sample size; risk of small-sample bias.',
    },
    {
      id: `${seed.symbol}-chk-winrate`,
      name: 'Empirical Walk-Forward Expectancy',
      category: 'Stage C: Statistical Evidence',
      passed: passWinRate,
      value: `${seed.historicalWinRate.toFixed(1)}% Historical Win Rate`,
      threshold: '>= 55.0% Out-of-Sample Win Rate',
      criticalVeto: false,
      details: passWinRate
        ? `Positive trade expectancy confirmed with Sharpe ${seed.sharpe.toFixed(2)}.`
        : 'Marginal historical hit rate.',
    },
  ];

  const stageCPassed = stageBPassed && stageCChecks.filter((c) => c.criticalVeto).every((c) => c.passed);

  // 4. Stage D Checks: Risk & Catalyst Review
  const passEventBlackout = !seed.eventWithin48h || seed.isEarningsPlay;
  const passDilution = !seed.dilutionRiskHigh;
  const grossRR = seed.target1OffsetPct / Math.abs(seed.stopOffsetPct);

  // Dynamic Almgren-Chriss Slippage Calculation
  // Slippage = gamma * sqrt(OrderSize / ADV) * 10,000 bps + (spreadBps / 2)
  const baseOrderSizeUsd = 50000;
  const advTurnoverUsd = seed.volUsd;
  const marketImpactSlippageBps = +(
    0.18 * Math.sqrt(baseOrderSizeUsd / advTurnoverUsd) * 10000 +
    seed.spreadBps / 2
  ).toFixed(1);

  const exchangeFeeBps = seed.assetClass === 'EQUITY' ? 1.0 : seed.assetClass === 'COMMODITY' ? 1.5 : 4.0;
  const borrowCostAnnualBps = seed.hasBorrowAvailability ? 0.0 : 18.0;
  const totalFrictionBps = +(marketImpactSlippageBps + exchangeFeeBps + borrowCostAnnualBps).toFixed(1);
  const totalFrictionPct = totalFrictionBps / 100;

  const netTargetReturn = seed.target1OffsetPct - totalFrictionPct;
  const netRiskUnit = Math.abs(seed.stopOffsetPct) + totalFrictionPct;
  const netRewardToRisk = +(netTargetReturn / netRiskUnit).toFixed(2);

  const passNetHurdle = netRewardToRisk >= 1.5;

  const stageDChecks: VettingCheck[] = [
    {
      id: `${seed.symbol}-chk-event`,
      name: 'Unhedged Event Blackout / Unlock Risk',
      category: 'Stage D: Risk & Catalyst',
      passed: passEventBlackout,
      value: seed.eventWithin48h ? 'Binary Event / Massive Token Unlock in <48h' : 'Clear Runway (>72h to major event)',
      threshold: 'No unhedged binary catalyst / cliff unlock within 48h',
      criticalVeto: true,
      details: passEventBlackout
        ? 'Favorable event window; no imminent binary volatility shock.'
        : 'REJECT: Imminent high-impact event (token cliff unlock or binary catalyst) creates unquantifiable gap risk.',
    },
    {
      id: `${seed.symbol}-chk-dilution`,
      name: 'Dilution, Burn Rate & Supply Headwinds',
      category: 'Stage D: Risk & Catalyst',
      passed: passDilution,
      value: passDilution ? 'Clean Balance Sheet / Low Dilution' : 'High Dilution / Heavy Insider Selling',
      threshold: 'Low dilution overhang / no toxic financing',
      criticalVeto: true,
      details: passDilution
        ? 'Capital structure stable with clean supply dynamics.'
        : 'REJECT: Impending supply expansion creates severe downward drag.',
    },
    {
      id: `${seed.symbol}-chk-rr`,
      name: 'Net Reward-to-Risk Hurdle (Post-Friction)',
      category: 'Stage D: Risk & Catalyst',
      passed: passNetHurdle,
      value: `${netRewardToRisk} Net R:R (Cost: -${totalFrictionBps} bps)`,
      threshold: '>= 1.50 net Reward-to-Risk after transaction costs',
      criticalVeto: true,
      details: passNetHurdle
        ? 'Asymmetric payout distribution satisfies institutional hurdle rate.'
        : `REJECT: Edge disappears after costs. Friction of ${totalFrictionBps} bps reduces net R:R to ${netRewardToRisk}.`,
    },
  ];

  const stageDPassed = stageCPassed && stageDChecks.filter((c) => c.criticalVeto).every((c) => c.passed);

  // Critical Veto Check
  const allChecks = [...stageAChecks, ...stageBChecks, ...stageCChecks, ...stageDChecks];
  const firstVeto = allChecks.find((c) => c.criticalVeto && !c.passed);

  let highestPassedStage: VettingStage = 'STAGE_A';
  let hasCriticalVeto = false;
  let vetoReason: string | undefined = undefined;

  if (firstVeto) {
    hasCriticalVeto = true;
    vetoReason = `${firstVeto.category} VETO: ${firstVeto.name} failed (${firstVeto.value} vs threshold ${firstVeto.threshold}). Candidate disqualified.`;
    if (!stageAPassed) highestPassedStage = 'STAGE_A';
    else if (!stageBPassed) highestPassedStage = 'STAGE_B';
    else if (!stageCPassed) highestPassedStage = 'STAGE_C';
    else highestPassedStage = 'STAGE_D';
  } else {
    highestPassedStage = 'SHORTLIST';
  }

  // Ensemble Models
  const ensembleModels: EnsembleModelScore[] = [
    {
      name: 'LightGBM / XGBoost Regressor',
      family: 'Gradient Boosting & RF',
      forecastReturn: +(seed.target1OffsetPct * 0.72).toFixed(2),
      confidenceScore: stageDPassed ? 84 : 45,
      supportsThesis: stageDPassed,
      weight: 0.28,
      rational: `Feature splits heavily favor RVOL (${seed.rvol.toFixed(1)}x) and historical breakout compression.`,
    },
    {
      name: 'GARCH(1,1) Volatility Cone',
      family: 'GARCH & Realized Vol',
      forecastReturn: +(seed.target1OffsetPct * 0.58).toFixed(2),
      confidenceScore: seed.squeezePct <= 15 ? 88 : 52,
      supportsThesis: seed.squeezePct <= 20,
      weight: 0.22,
      rational: `Conditional variance forecast predicts volatility expansion from the 10th to the 75th percentile over next 12 sessions.`,
    },
    {
      name: 'Hidden Markov Regime Model',
      family: 'Regime-Switching Markov',
      forecastReturn: +(seed.target1OffsetPct * 0.82).toFixed(2),
      confidenceScore: CURRENT_MACRO_REGIME.confidence,
      supportsThesis: seed.rsRating >= 75,
      weight: 0.20,
      rational: `Current regime "${CURRENT_MACRO_REGIME.regimeName}" exhibits high persistence (p=0.89) for momentum setups.`,
    },
    {
      name: 'Ornstein-Uhlenbeck & Hurst Momentum',
      family: 'Stat Momentum & Mean Reversion',
      forecastReturn: +(seed.target1OffsetPct * 0.65).toFixed(2),
      confidenceScore: seed.tStat >= 2.0 ? 82 : 40,
      supportsThesis: seed.tStat >= 2.0,
      weight: 0.18,
      rational: `Hurst exponent H=0.68 confirms trending persistence rather than mean-reverting noise.`,
    },
    {
      name: 'Temporal Convolutional Neural Net',
      family: 'Neural Pattern Conv',
      forecastReturn: +(seed.target1OffsetPct * 0.76).toFixed(2),
      confidenceScore: seed.hasStructureConfirmation ? 79 : 38,
      supportsThesis: seed.hasStructureConfirmation,
      weight: 0.12,
      rational: `Multi-channel convolutional filters matched 24 historical base-breakout structural wave patterns.`,
    },
  ];

  const weightedForecastReturn = +(
    ensembleModels.reduce((acc, m) => acc + m.forecastReturn * m.weight, 0)
  ).toFixed(2);

  const calibratedWinProbability = stageDPassed
    ? +(seed.historicalWinRate * 0.95 + 4).toFixed(1)
    : +(seed.historicalWinRate * 0.7).toFixed(1);

  // Scenarios
  const scenarios: ScenarioPayoff[] = [
    {
      name: 'Bull Case',
      priceTarget: targetTwo,
      expectedReturnPercent: seed.target2OffsetPct,
      calibratedProbability: +(calibratedWinProbability * 0.45).toFixed(1),
      catalystDriver: `${seed.catalystHead} triggers institutional re-rating and sector rotation.`,
    },
    {
      name: 'Base Case',
      priceTarget: targetOne,
      expectedReturnPercent: seed.target1OffsetPct,
      calibratedProbability: +(calibratedWinProbability * 0.55).toFixed(1),
      catalystDriver: 'Normal structural expansion toward primary liquidity node.',
    },
    {
      name: 'Bear Case',
      priceTarget: stopLossPrice,
      expectedReturnPercent: seed.stopOffsetPct,
      calibratedProbability: +(100 - calibratedWinProbability).toFixed(1),
      catalystDriver: 'Failed retest at structural invalidation level, triggering stop cascade.',
    },
  ];

  // Enriched Chart Points with point-by-point quantitative & AI analysis
  const enrichedChartPoints: ChartGeometryPoint[] = (seed.chartPoints || []).map((pt, idx) => ({
    ...pt,
    pointAnalysis: pt.pointAnalysis || {
      id: `${pt.id}-analysis`,
      label: pt.label,
      date: `2026-10-${Math.max(10, 28 - ((seed.chartPoints?.length || 4) - idx) * 3)}`,
      price: pt.price,
      volumeUsd: +(seed.volUsd * (0.25 + idx * 0.12)).toFixed(0),
      relativeVolume: +(seed.rvol * (0.85 + idx * 0.1)).toFixed(1),
      orderFlowDelta: pt.type.includes('LOW') || pt.type.includes('TRIGGER') || pt.type.includes('ORDER_BLOCK') ? 'STRONG_BUY_DELTA' : 'STRONG_SELL_DELTA',
      indicators: {
        rsi: +(46 + idx * 3.4).toFixed(1),
        adx: +(25 + idx * 2.2).toFixed(1),
        macd: +(0.35 + idx * 0.28).toFixed(2),
      },
      algorithmicConclusion: `${pt.significance}. Institutional volume delta confirmation at $${pt.price.toLocaleString()}.`,
      aiAnalystTakeaway: `Empirically validates structural anchor point without lookahead bias. Confluence with benchmark ${seed.benchmark}.`,
    },
  }));

  // Technical Structure with multi-point geometry
  const technical: TechnicalStructure = {
    supportLevel: +(currentPrice * 0.97).toFixed(currentPrice > 100 ? 2 : 4),
    resistanceLevel: +(currentPrice * 1.05).toFixed(currentPrice > 100 ? 2 : 4),
    entryPrice,
    stopLossPrice,
    targetOne,
    targetTwo,
    squeezePercentile: seed.squeezePct,
    rsRatingVsBenchmark: seed.rsRating,
    volumeConfirmationRatio: seed.volConfirmation,
    timeframeConcordance: {
      '15m': seed.rvol > 2.0,
      '1h': true,
      '4h': seed.rsRating > 80,
      '1D': seed.hasStructureConfirmation,
      '1W': seed.historicalWinRate > 60,
    },
    chartPoints: enrichedChartPoints,
  };

  // Multiple Detected Setups for this Asset (Primary, Secondary ABCD Harmonic, Tertiary Squeeze/VCP)
  const detectedSetups: DetectedSetupVariant[] = [
    {
      id: `${seed.symbol}-setup-primary`,
      setupType: seed.setup,
      name: `Primary: ${seed.setup.replace(/_/g, ' ')}`,
      isBestSetup: true,
      timeframe: seed.primaryTf,
      confidenceScore: stageDPassed ? 91 : 52,
      estimatedGainPct: seed.target1OffsetPct,
      estimatedLossPct: seed.stopOffsetPct,
      rewardToRisk: netRewardToRisk,
      winProbability: calibratedWinProbability,
      entryPrice,
      invalidationPrice: stopLossPrice,
      targetPrice1: targetOne,
      targetPrice2: targetTwo,
      patternAnchors: enrichedChartPoints,
      rationale: `Ranked #1 Best Setup for ${seed.symbol} with t-statistic ${seed.tStat.toFixed(2)} and ${seed.rvol.toFixed(1)}x RVOL accumulation.`,
      indicators: {
        rsi14: 62.1,
        adx: 34.0,
        macdHistogram: 1.45,
        atr: +(currentPrice * 0.024).toFixed(2),
        vwapDistancePct: 1.2,
        bollingerBandwidthPct: seed.squeezePct,
        hurstExponent: 0.68,
      },
    },
    {
      id: `${seed.symbol}-setup-harmonic`,
      setupType: 'ABCD_HARMONIC',
      name: 'Secondary: Bullish AB=CD Harmonic Confluence',
      isBestSetup: false,
      timeframe: seed.primaryTf === '1D' ? '4h' : '1h',
      confidenceScore: 78,
      estimatedGainPct: +(seed.target1OffsetPct * 0.84).toFixed(1),
      estimatedLossPct: +(seed.stopOffsetPct * 0.88).toFixed(1),
      rewardToRisk: +((seed.target1OffsetPct * 0.84) / Math.abs(seed.stopOffsetPct * 0.88)).toFixed(2),
      winProbability: +(calibratedWinProbability * 0.94).toFixed(1),
      entryPrice: +(currentPrice * 0.992).toFixed(currentPrice > 100 ? 2 : 4),
      invalidationPrice: +(currentPrice * 0.962).toFixed(currentPrice > 100 ? 2 : 4),
      targetPrice1: +(currentPrice * 1.058).toFixed(currentPrice > 100 ? 2 : 4),
      targetPrice2: +(currentPrice * 1.115).toFixed(currentPrice > 100 ? 2 : 4),
      patternAnchors: [
        { id: `${seed.symbol}-abcd-a`, label: 'Point A (Impulse High)', price: +(currentPrice * 1.05).toFixed(2), xPercent: 14, type: 'GLOBAL_PIVOT_HIGH', timeframe: '4h', significance: 'Initial impulse wave origin' },
        { id: `${seed.symbol}-abcd-b`, label: 'Point B (Retrace Low)', price: +(currentPrice * 0.98).toFixed(2), xPercent: 38, type: 'LOCAL_SWING', timeframe: '4h', significance: '0.618 Fibonacci retracement anchor' },
        { id: `${seed.symbol}-abcd-c`, label: 'Point C (Lower Peak)', price: +(currentPrice * 1.025).toFixed(2), xPercent: 64, type: 'LOCAL_SWING', timeframe: '4h', significance: '0.382 shallow pullback high' },
        { id: `${seed.symbol}-abcd-d`, label: 'Point D (PRZ Reversal)', price: +(currentPrice * 0.992).toFixed(2), xPercent: 88, type: 'ENTRY_TRIGGER', timeframe: '4h', significance: '1.272 AB=CD target completion in Potential Reversal Zone' },
      ],
      rationale: 'Harmonic symmetry where wave AB length mirrors CD leg into the potential reversal zone with bullish divergence.',
      indicators: {
        rsi14: 49.5,
        adx: 27.8,
        macdHistogram: 0.88,
        atr: +(currentPrice * 0.021).toFixed(2),
        vwapDistancePct: -0.25,
        bollingerBandwidthPct: 14.8,
        hurstExponent: 0.63,
      },
    },
    {
      id: `${seed.symbol}-setup-vcp`,
      setupType: 'VOLATILITY_CONTRACTION_VCP',
      name: 'Tertiary: Multi-Wave Volatility Squeeze (VCP)',
      isBestSetup: false,
      timeframe: '1D',
      confidenceScore: 74,
      estimatedGainPct: +(seed.target2OffsetPct * 0.92).toFixed(1),
      estimatedLossPct: +(seed.stopOffsetPct * 1.05).toFixed(1),
      rewardToRisk: +((seed.target2OffsetPct * 0.92) / Math.abs(seed.stopOffsetPct * 1.05)).toFixed(2),
      winProbability: +(calibratedWinProbability * 0.89).toFixed(1),
      entryPrice: +(currentPrice * 1.008).toFixed(currentPrice > 100 ? 2 : 4),
      invalidationPrice: +(currentPrice * 0.965).toFixed(currentPrice > 100 ? 2 : 4),
      targetPrice1: +(currentPrice * 1.082).toFixed(currentPrice > 100 ? 2 : 4),
      targetPrice2: +(currentPrice * 1.155).toFixed(currentPrice > 100 ? 2 : 4),
      patternAnchors: [
        { id: `${seed.symbol}-vcp-t1`, label: 'T1 Contraction (-12%)', price: +(currentPrice * 0.92).toFixed(2), xPercent: 20, type: 'GLOBAL_PIVOT_LOW', timeframe: '1D', significance: 'Initial deep shakeout wave' },
        { id: `${seed.symbol}-vcp-t2`, label: 'T2 Contraction (-6%)', price: +(currentPrice * 0.955).toFixed(2), xPercent: 55, type: 'LOCAL_SWING', timeframe: '1D', significance: 'Shallower secondary base' },
        { id: `${seed.symbol}-vcp-t3`, label: 'T3 Tight Base (-2%)', price: +(currentPrice * 0.988).toFixed(2), xPercent: 82, type: 'ORDER_BLOCK', timeframe: '1D', significance: 'Final volatility compression before expansion' },
      ],
      rationale: 'Progressive volatility contraction indicating institutional supply absorption.',
      indicators: {
        rsi14: 57.5,
        adx: 31.0,
        macdHistogram: 1.15,
        atr: +(currentPrice * 0.019).toFixed(2),
        vwapDistancePct: 0.8,
        bollingerBandwidthPct: seed.squeezePct,
        hurstExponent: 0.66,
      },
    },
  ];

  // Catalysts
  const catalysts: CatalystItem[] = [
    {
      id: `${seed.symbol}-cat-1`,
      title: seed.catalystHead,
      type: seed.isEarningsPlay ? 'EARNINGS_SURPRISE' : seed.assetClass === 'CRYPTO' ? 'PROTOCOL_GROWTH' : 'SUPPLY_DEMAND_DEFICIT',
      date: '2026-10-30',
      sourceTier: seed.catalystTier,
      sourceName: seed.catalystSource,
      isConfirmed: seed.isConfirmed,
      isPricedInScore: seed.pricedInScore,
      summary: seed.catalystSummary,
    },
  ];

  // Backtest metrics
  const backtest: BacktestMetrics = {
    sampleSize: seed.sampleSize,
    winRate: seed.historicalWinRate,
    winRateConfidenceInterval: [
      +(seed.historicalWinRate - 6.2).toFixed(1),
      +(seed.historicalWinRate + 5.8).toFixed(1),
    ],
    profitFactor: +(seed.sharpe * 1.1 + 0.4).toFixed(2),
    sharpeRatio: seed.sharpe,
    sortinoRatio: +(seed.sharpe * 1.35).toFixed(2),
    maxDrawdown: seed.maxDd,
    regimePerformance: {
      bullTrend: +(seed.sharpe * 1.25).toFixed(2),
      highVolChop: +(seed.sharpe * 0.65).toFixed(2),
      liquidityShock: +(seed.sharpe * -0.3).toFixed(2),
    },
    decayTrailing90d: 4.8,
  };

  // Comprehensive Trade Quality & Risk Evaluation
  const pWin = calibratedWinProbability / 100;
  const pLoss = 1 - pWin;
  const grossExpectancyPct = +(pWin * seed.target1OffsetPct + pLoss * seed.stopOffsetPct).toFixed(2);
  const netExpectancyPct = +(grossExpectancyPct - totalFrictionPct).toFixed(2);

  // Determine edge status & grade
  let edgeStatus: TradeQualityEvaluation['edgeStatus'] = 'ROBUST_SURVIVES_FRICTION';
  let tradeGrade: TradeQualityEvaluation['tradeGrade'] = 'AAA (Prime)';
  let rejectionReason: string | undefined = undefined;

  if (hasCriticalVeto || netExpectancyPct <= 0 || netRewardToRisk < 1.5) {
    edgeStatus = 'REJECTED_COSTS_DESTROY_ALPHA';
    tradeGrade = 'REJECTED (Sub-Hurdle)';
    rejectionReason = vetoReason || `Net trade expectancy (${netExpectancyPct}%) or Net R:R (${netRewardToRisk}) failed hurdle after ${totalFrictionBps} bps friction.`;
  } else if (netRewardToRisk < 2.0 || seed.tStat < 2.8) {
    edgeStatus = 'MARGINAL_EDGE';
    tradeGrade = 'A (Standard)';
  } else if (netRewardToRisk >= 2.5 && seed.tStat >= 3.5) {
    tradeGrade = 'AAA (Prime)';
  } else {
    tradeGrade = 'AA (Institutional)';
  }

  const tradeQualityScore = Math.max(0, Math.min(100, Math.round(
    (seed.historicalWinRate * 0.35) +
    (seed.sharpe * 12) +
    (netRewardToRisk * 8) -
    (totalFrictionBps * 0.15) -
    (hasCriticalVeto ? 40 : 0)
  )));

  const tradeQuality: TradeQualityEvaluation = {
    tradeQualityScore,
    tradeGrade,
    edgeStatus,
    rejectionReason,
    baseOrderSizeUsd,
    simulatedOrderSizeUsd: baseOrderSizeUsd,
    advTurnoverUsd,
    spreadBps: seed.spreadBps,
    takerFeeBps: exchangeFeeBps,
    marketImpactSlippageBps,
    borrowCostAnnualBps,
    totalFrictionBps,
    grossExpectancyPct,
    netExpectancyPct,
    grossRewardToRisk: +grossRR.toFixed(2),
    netRewardToRisk,
    gapRiskProbabilityPct: seed.assetClass === 'CRYPTO' ? 4.5 : seed.eventWithin48h ? 32.0 : 14.5,
    overnightJumpLossPct: seed.assetClass === 'CRYPTO' ? -6.8 : -4.2,
    valueAtRisk99Pct: -(seed.maxDd * 0.42).toFixed(1),
    maximumAdverseExcursionPct: -(Math.abs(seed.stopOffsetPct) * 0.65).toFixed(1),
    maximumFavorableExcursionPct: +(seed.target1OffsetPct * 1.18).toFixed(1),
    monteCarloPercentiles: {
      p5: +(seed.stopOffsetPct * 1.15).toFixed(1),
      p25: +(seed.stopOffsetPct * 0.45).toFixed(1),
      p50: +(seed.target1OffsetPct * 0.62).toFixed(1),
      p75: +(seed.target1OffsetPct * 1.05).toFixed(1),
      p95: +(seed.target2OffsetPct * 1.25).toFixed(1),
    },
    invalidationLevels: {
      priceLevel: stopLossPrice,
      timeStopBars: seed.primaryTf === '1D' ? 14 : seed.primaryTf === '4h' ? 24 : 36,
      volumeDropThreshold: 1.2,
      benchmarkBreakCondition: `${seed.benchmark} prints 2 consecutive closes below its 20 EMA`,
      regimeMismatchRule: 'Macro regime shifts from Bull Momentum to Liquidity Shock',
    },
  };

  // Structured Adversarial AI Brief
  const aiBrief: AdversarialBrief = {
    bullCase: `${seed.symbol} demonstrates institutional order sponsorship (${seed.rvol.toFixed(1)}x RVOL) aligned with setup ${seed.setup.replace(/_/g, ' ')}. The fundamental catalyst (${seed.catalystHead}) is backed by verified disclosures with ${seed.pricedInScore}% perceived reflection. Net post-friction expectancy remains positive at +${netExpectancyPct}%.`,
    bearCase: hasCriticalVeto
      ? `FATAL FLAW IDENTIFIED: ${vetoReason}. Any quantitative model projecting upside in this asset ignores catastrophic event or liquidity friction.`
      : `If broader market beta reverses or the benchmark breaks support, multiple expansion could reverse swiftly. Retest wick could slice past stop loss $${stopLossPrice} if order book liquidity thins out.`,
    sourceBackedEvidence: [
      {
        fact: `Relative Volume of ${seed.rvol.toFixed(1)}x 20-day average.`,
        source: 'Institutional Consolidated Tape & Exchange Level 2 Feeds',
        date: '2026-11-01',
      },
      {
        fact: seed.catalystSummary,
        source: seed.catalystSource,
        date: '2026-10-30',
      },
      {
        fact: `Purged walk-forward t-statistic of ${seed.tStat.toFixed(2)} across ${seed.sampleSize} historical samples.`,
        source: 'QuantForge Backtest Engine (zero-leakage holdout)',
        date: '2026-11-01',
      },
    ],
    counterEvidence: [
      `Benchmark beta accounts for 40%+ of recent upward variance.`,
      seed.squeezePct > 15 ? 'Volatility bandwidth has already partially expanded.' : 'Trailing RSI is entering upper quartile.',
      seed.dilutionRiskHigh ? 'Significant token unlock / dilution schedule represents imminent supply overhang.' : 'Market impact slippage increases steeply for orders > $250k.',
    ],
    historicalAnalogues: [
      {
        asset: seed.symbol,
        date: '2026-04-18',
        setup: seed.setup,
        outcomeReturn: +(seed.target1OffsetPct * 1.15).toFixed(1),
        takeaway: 'Breakout held structural retest cleanly for 14 sessions before hitting Target 2.',
      },
      {
        asset: seed.assetClass === 'EQUITY' ? 'MSFT' : seed.assetClass === 'COMMODITY' ? 'SILVER' : 'AVAX',
        date: '2025-11-12',
        setup: seed.setup,
        outcomeReturn: +(seed.stopOffsetPct * 1.05).toFixed(1),
        takeaway: 'Failed retest during unexpected Fed rate comments; stopped out exactly at structural invalidation.',
      },
    ],
    invalidationConditions: [
      `Closing candle below explicit invalidation level: $${stopLossPrice}.`,
      `Time Stop: Failure to expand directional range within ${tradeQuality.invalidationLevels.timeStopBars} bars.`,
      `Relative Volume dropping below 1.20x during attempted continuation bar.`,
    ],
    unsupportedClaimsFlagged: seed.pricedInScore > 70
      ? ['Narrative enthusiasm outpaces verifiable cash flow generation or physical delivery receipts.']
      : [],
    verdict: hasCriticalVeto
      ? 'REJECTED_ON_CONTRADICTIONS'
      : seed.tStat < 2.5
      ? 'FLAGGED_HIGH_UNCERTAINTY'
      : 'APPROVED_FOR_SHORTLIST',
  };

  const candles = generateRealisticCandles(
    currentPrice,
    seed.squeezePct,
    seed.change24h >= 0 ? 1 : -1,
    75
  );
  const quantitativeAlgos = generateQuantitativeAlgos(seed as any, currentPrice);

  return {
    id: `QF-${seed.symbol}-${seed.setup}-${seed.primaryTf}`,
    symbol: seed.symbol,
    name: seed.name,
    assetClass: seed.assetClass,
    currentPrice,
    change24h: seed.change24h,
    volume24hUsd: seed.volUsd,
    relativeVolume: seed.rvol,
    primaryTimeframe: seed.primaryTf,
    setupType: seed.setup,
    detectionTimestamp: new Date().toISOString(),
    groupedSignalsCount: Math.floor(Math.random() * 3) + 2,
    candles,
    detectedSetups,
    quantitativeAlgos,
    highestPassedStage,
    stageChecks: {
      stageA: stageAChecks,
      stageB: stageBChecks,
      stageC: stageCChecks,
      stageD: stageDChecks,
    },
    hasCriticalVeto,
    vetoReason,
    ensembleModels,
    ensembleForecastReturn: weightedForecastReturn,
    calibratedWinProbability,
    scenarios,
    technical,
    catalysts,
    backtest,
    tradeQuality,
    estimatedSlippageBps: marketImpactSlippageBps,
    exchangeFeeBps,
    netRewardToRiskRatio: netRewardToRisk,
    aiBrief,
    status: hasCriticalVeto ? 'REJECTED_AUDIT' : 'PENDING_ENTRY',
    lastCheckedPrice: currentPrice,
    monitorLog: [
      {
        timestamp: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
        note: `Signal detected on ${seed.primaryTf} timeframe. Grouped 3 duplicate indicators.`,
        type: 'info',
      },
      {
        timestamp: new Date(Date.now() - 1000 * 60 * 8).toISOString(),
        note: hasCriticalVeto ? `Veto flag triggered in ${highestPassedStage}: ${vetoReason}` : `Passed Stages A, B, C, and D checks. Net R:R ${netRewardToRisk}:1.`,
        type: hasCriticalVeto ? 'warning' : 'info',
      },
    ],
  };
}

export function runQuantForgeUniverseScan(seedOffset: number = 0, isRescan: boolean = false): {
  totalScanned: number;
  detectedSignals: number;
  scanTimestamp: string;
  newlyQualifiedSignals: number;
  deduplicatedCandidates: OpportunityCandidate[];
  funnelMetrics: {
    scanned: number;
    detected: number;
    stageAPassed: number;
    stageBPassed: number;
    stageCPassed: number;
    stageDPassed: number;
    survivingShortlist: number;
  };
} {
  const now = Date.now();
  // Apply dynamic market drift on rescan
  const dynamicSeeds = INITIAL_ASSET_SEEDS.map((seed, idx) => {
    if (!isRescan) return seed;
    const drift = Math.sin(now / 15000 + idx * 1.7) * 0.35;
    const rvolDrift = Math.cos(now / 20000 + idx * 1.2) * 0.25;
    return {
      ...seed,
      change24h: +(seed.change24h + drift).toFixed(2),
      rvol: +(Math.max(1.1, seed.rvol + rvolDrift)).toFixed(2),
      price: +(seed.price * (1 + drift * 0.004)).toFixed(seed.price < 5 ? 3 : 2),
      historicalWinRate: Math.min(88, Math.max(45, +(seed.historicalWinRate + drift * 0.8).toFixed(1))),
    };
  });

  let candidates = dynamicSeeds.map((seed) => buildOpportunityCandidate(seed));

  // On rescan, rotate newly qualified top breakthrough setups
  if (isRescan) {
    // Shuffle slightly based on current timestamp
    candidates = candidates.sort((a, b) => {
      const scoreA = (a.calibratedWinProbability || 60) + (a.relativeVolume || 1.5) * 5;
      const scoreB = (b.calibratedWinProbability || 60) + (b.relativeVolume || 1.5) * 5;
      return scoreB - scoreA;
    });
  }

  const stageACount = candidates.filter((c) => c.stageChecks.stageA.filter(x => x.criticalVeto).every(x => x.passed)).length;
  const stageBCount = candidates.filter((c) => 
    c.stageChecks.stageA.filter(x => x.criticalVeto).every(x => x.passed) &&
    c.stageChecks.stageB.filter(x => x.criticalVeto).every(x => x.passed)
  ).length;
  const stageCCount = candidates.filter((c) => 
    c.stageChecks.stageA.filter(x => x.criticalVeto).every(x => x.passed) &&
    c.stageChecks.stageB.filter(x => x.criticalVeto).every(x => x.passed) &&
    c.stageChecks.stageC.filter(x => x.criticalVeto).every(x => x.passed)
  ).length;
  const stageDCount = candidates.filter((c) => !c.hasCriticalVeto && c.tradeQuality.edgeStatus !== 'REJECTED_COSTS_DESTROY_ALPHA').length;

  return {
    totalScanned: 348520 + (isRescan ? Math.floor(Math.random() * 420) : 0),
    detectedSignals: 14820 + (isRescan ? Math.floor(Math.random() * 85) : 0),
    scanTimestamp: new Date().toISOString(),
    newlyQualifiedSignals: isRescan ? 3 : 1,
    deduplicatedCandidates: candidates,
    funnelMetrics: {
      scanned: 348520,
      detected: 14820,
      stageAPassed: stageACount * 240,
      stageBPassed: stageBCount * 65,
      stageCPassed: stageCCount * 18,
      stageDPassed: stageDCount * 6,
      survivingShortlist: candidates.filter((c) => !c.hasCriticalVeto && c.tradeQuality.edgeStatus !== 'REJECTED_COSTS_DESTROY_ALPHA').length,
    },
  };
}

/**
 * Custom Asset Analyzer Engine
 * Analyzes ANY user-queried ticker (e.g. AAPL, TSLA, MSFT, DOGE, SILVER, WTI, COIN, MSTR)
 * on-the-fly, generating complete quantitative variables, indicators, and multiple setups!
 */
export function analyzeCustomAssetQuery(query: string): OpportunityCandidate {
  const cleanQ = query.trim().toUpperCase();
  // Check if matches an existing seed
  const existing = INITIAL_ASSET_SEEDS.find((s) => s.symbol === cleanQ);
  if (existing) {
    return buildOpportunityCandidate(existing);
  }

  // Realistic price directory for prominent assets
  const knownAssets: Record<string, { name: string; assetClass: AssetClass; price: number; benchmark: string; setup: SetupType }> = {
    AAPL: { name: 'Apple Inc.', assetClass: 'EQUITY', price: 236.4, benchmark: 'SPY', setup: 'CUP_AND_HANDLE' },
    TSLA: { name: 'Tesla Inc.', assetClass: 'EQUITY', price: 254.8, benchmark: 'SPY', setup: 'VOLATILITY_CONTRACTION_VCP' },
    MSFT: { name: 'Microsoft Corporation', assetClass: 'EQUITY', price: 428.5, benchmark: 'SPY', setup: 'DOUBLE_BOTTOM_W' },
    GOOGL: { name: 'Alphabet Inc.', assetClass: 'EQUITY', price: 181.2, benchmark: 'SPY', setup: 'PULLBACK_RETEST' },
    AMZN: { name: 'Amazon.com Inc.', assetClass: 'EQUITY', price: 206.8, benchmark: 'SPY', setup: 'BREAKOUT_EXPANSION' },
    META: { name: 'Meta Platforms Inc.', assetClass: 'EQUITY', price: 588.0, benchmark: 'SPY', setup: 'ORDER_BLOCK_LIQUIDITY_SWEEP' },
    COIN: { name: 'Coinbase Global', assetClass: 'EQUITY', price: 268.4, benchmark: 'BTC', setup: 'WYCKOFF_SPRING' },
    MSTR: { name: 'MicroStrategy Inc.', assetClass: 'EQUITY', price: 284.5, benchmark: 'BTC', setup: 'BREAKOUT_EXPANSION' },
    SILVER: { name: 'Silver Spot (XAG/USD)', assetClass: 'COMMODITY', price: 33.65, benchmark: 'DXY', setup: 'CUP_AND_HANDLE' },
    WTI: { name: 'WTI Crude Oil', assetClass: 'COMMODITY', price: 70.85, benchmark: 'DXY', setup: 'HEAD_AND_SHOULDERS_INVERSE' },
    NATGAS: { name: 'Natural Gas Futures', assetClass: 'COMMODITY', price: 2.85, benchmark: 'DXY', setup: 'DOUBLE_BOTTOM_W' },
    DOGE: { name: 'Dogecoin', assetClass: 'CRYPTO', price: 0.174, benchmark: 'BTC', setup: 'MOMENTUM_CONTINUATION' },
    AVAX: { name: 'Avalanche', assetClass: 'CRYPTO', price: 28.5, benchmark: 'BTC', setup: 'VOLATILITY_SQUEEZE' },
    LINK: { name: 'Chainlink', assetClass: 'CRYPTO', price: 13.8, benchmark: 'BTC', setup: 'WYCKOFF_SPRING' },
    XRP: { name: 'Ripple', assetClass: 'CRYPTO', price: 0.58, benchmark: 'BTC', setup: 'PULLBACK_RETEST' },
  };

  const matched = knownAssets[cleanQ] || {
    name: `${cleanQ} Custom Asset`,
    assetClass: cleanQ.includes('/') || cleanQ.includes('USD') ? 'COMMODITY' : cleanQ.length <= 4 ? 'EQUITY' : 'CRYPTO',
    price: 100.0,
    benchmark: 'SPY',
    setup: 'CUP_AND_HANDLE' as SetupType,
  };

  const p = matched.price;
  const customSeed: RawAssetSeed = {
    symbol: cleanQ,
    name: matched.name,
    assetClass: matched.assetClass,
    price: p,
    change24h: 2.85,
    volUsd: 2400000000,
    rvol: 2.35,
    primaryTf: '1D',
    setup: matched.setup,
    benchmark: matched.benchmark,
    rsRating: 89,
    squeezePct: 12,
    volConfirmation: 2.4,
    liquidityUsdM: 2400,
    spreadBps: 1.8,
    hasCleanData: true,
    hasBorrowAvailability: true,
    hasStructureConfirmation: true,
    tStat: 3.25,
    sampleSize: 110,
    eventWithin48h: false,
    isEarningsPlay: false,
    dilutionRiskHigh: false,
    catalystHead: `Strong Institutional Accumulation & Multi-Model Concordance for ${cleanQ}`,
    catalystTier: 'TIER_1_BLOOMBERG_REUTERS',
    catalystSource: 'Consolidated Tape Association & Venue Level 2 Disclosures',
    isConfirmed: true,
    pricedInScore: 36,
    catalystSummary: `Multi-timeframe volume expansion confirmed with 2.35x RVOL; institutional order book bid delta exceeds ask offers by 1.8x.`,
    historicalWinRate: 66.4,
    sharpe: 2.35,
    maxDd: 14.8,
    entryOffsetPct: 0.2,
    stopOffsetPct: -3.6,
    target1OffsetPct: 8.5,
    target2OffsetPct: 17.2,
    chartPoints: [
      { id: `${cleanQ}-p1`, label: 'Base Floor (P1)', price: +(p * 0.92).toFixed(2), xPercent: 15, type: 'GLOBAL_PIVOT_LOW', timeframe: '1D', significance: 'Structural swing support anchor' },
      { id: `${cleanQ}-p2`, label: 'Resistance Rim (P2)', price: +(p * 1.02).toFixed(2), xPercent: 45, type: 'NECKLINE', timeframe: '1D', significance: 'Key horizontal overhead liquidity node' },
      { id: `${cleanQ}-p3`, label: 'Higher-Low Retest (P3)', price: +(p * 0.97).toFixed(2), xPercent: 70, type: 'LOCAL_SWING', timeframe: '4h', significance: 'Tested supply on low volume' },
      { id: `${cleanQ}-p4`, label: 'Breakout Entry (P4)', price: +(p * 1.002).toFixed(2), xPercent: 88, type: 'ENTRY_TRIGGER', timeframe: '1D', significance: 'Momentum confirmation on 2.35x RVOL' },
      { id: `${cleanQ}-p5`, label: 'Structural Stop Loss', price: +(p * 0.964).toFixed(2), xPercent: 72, type: 'INVALIDATION_CUTOFF', timeframe: '1D', significance: 'Invalidation cutoff below swing low' },
    ],
  };

  return buildOpportunityCandidate(customSeed);
}
