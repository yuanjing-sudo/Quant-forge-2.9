/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { CandlestickBar, QuantitativeAlgoBreakdown, AssetClass, SetupType, Timeframe, ChartGeometryPoint } from '../types/market.ts';

export interface RawAssetSeed {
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
  catalystTier: 'TIER_1_REGULATORY_SEC' | 'TIER_1_BLOOMBERG_REUTERS' | 'TIER_2_OFFICIAL_DISCLOSURE' | 'TIER_3_MARKET_INTELLIGENCE';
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
  chartPoints: ChartGeometryPoint[];
}

/**
 * Generates realistic institutional-grade Candlestick bars with Volume, CVD, EMA, Bollinger Bands, VWAP
 */
export function generateRealisticCandles(
  basePrice: number,
  volatilityPct: number,
  trendBias: number,
  barCount: number = 75
): CandlestickBar[] {
  const bars: CandlestickBar[] = [];
  let price = basePrice * (1.0 - (trendBias * barCount * 0.0025));
  let runningCvd = 0;
  const now = Date.now();
  const stepMs = 3600 * 1000 * 4; // 4-hour bars

  const pricesForMa: number[] = [];

  for (let i = 0; i < barCount; i++) {
    const barTime = new Date(now - (barCount - i) * stepMs).toISOString();
    const barTimestamp = now - (barCount - i) * stepMs;
    const isLastEight = i >= barCount - 8;
    
    // Intraday return step with realistic micro-swings
    const swingFactor = Math.sin((i / barCount) * Math.PI * 4) * 0.006;
    const noise = (Math.random() - 0.49) * (volatilityPct / 100) * 1.5;
    const returnStep = (trendBias * 0.0035) + swingFactor + noise;
    
    const open = +(price).toFixed(basePrice > 100 ? 2 : 4);
    const close = Math.max(0.001, +(open * (1 + returnStep)).toFixed(basePrice > 100 ? 2 : 4));
    
    const bodyRange = Math.abs(close - open);
    const highWick = (Math.random() * 0.6 + 0.1) * (bodyRange + open * 0.002);
    const lowWick = (Math.random() * 0.6 + 0.1) * (bodyRange + open * 0.002);
    
    const high = +(Math.max(open, close) + highWick).toFixed(basePrice > 100 ? 2 : 4);
    const low = Math.max(0.0005, +(Math.min(open, close) - lowWick).toFixed(basePrice > 100 ? 2 : 4));

    // Dynamic Volume with breakout surge in recent bars
    const baseVol = 85000 + Math.random() * 180000;
    const volMultiplier = isLastEight ? 2.5 : 1.0;
    const volume = Math.round(baseVol * volMultiplier);
    
    // CVD delta: positive on green candles, negative on red candles
    const deltaFraction = close >= open ? (0.35 + Math.random() * 0.35) : -(0.35 + Math.random() * 0.35);
    const delta = volume * deltaFraction;
    runningCvd += delta;

    pricesForMa.push(close);

    // Simple / Exponential Moving Averages
    const getSma = (period: number) => {
      const slice = pricesForMa.slice(-period);
      return +(slice.reduce((a, b) => a + b, 0) / slice.length).toFixed(basePrice > 100 ? 2 : 4);
    };

    const ema20 = getSma(20);
    const ema50 = getSma(50);
    const ema200 = getSma(200);

    // Bollinger Bands (20, 2)
    const slice20 = pricesForMa.slice(-20);
    const mean20 = slice20.reduce((a, b) => a + b, 0) / slice20.length;
    const variance = slice20.reduce((a, b) => a + Math.pow(b - mean20, 2), 0) / slice20.length;
    const std20 = Math.sqrt(variance);
    const bbUpper = +(mean20 + 2 * std20).toFixed(basePrice > 100 ? 2 : 4);
    const bbLower = +(mean20 - 2 * std20).toFixed(basePrice > 100 ? 2 : 4);

    bars.push({
      time: barTime,
      timestamp: barTimestamp,
      open,
      high,
      low,
      close,
      volume,
      cvd: Math.round(runningCvd),
      vwap: +(ema20 * (1.0 + (trendBias > 0 ? 0.002 : -0.002))).toFixed(basePrice > 100 ? 2 : 4),
      ema20,
      ema50,
      ema200,
      bbUpper,
      bbLower
    });

    price = close;
  }

  // Pin final bar close precisely to basePrice
  if (bars.length > 0) {
    const last = bars[bars.length - 1];
    last.close = basePrice;
    last.high = Math.max(last.high, basePrice);
    last.low = Math.min(last.low, basePrice);
  }

  return bars;
}

/**
 * Builds quantitative algorithms breakdown (Merton Jump Diffusion, GARCH, Greeks, Ornstein-Uhlenbeck, Microstructure)
 */
export function generateQuantitativeAlgos(seed: RawAssetSeed, currentPrice: number): QuantitativeAlgoBreakdown {
  const isCrypto = seed.assetClass === 'CRYPTO';
  const isCommodity = seed.assetClass === 'COMMODITY';

  return {
    merton: {
      driftMu: +(0.08 + (seed.rsRating - 50) * 0.002).toFixed(3),
      diffusionSigma: +(0.16 + (seed.squeezePct / 100) * 0.35).toFixed(3),
      jumpIntensityLambda: isCrypto ? 4.8 : isCommodity ? 2.1 : 1.6, // Poisson jumps per year
      jumpMeanMuJ: isCrypto ? -0.028 : -0.012,
      jumpStdSigmaJ: isCrypto ? 0.065 : 0.032,
      tailRiskAssessment: seed.dilutionRiskHigh
        ? 'EXTREME_TAIL_ASYMMETRY: Imminent unlock creates steep negative skew in jump distribution.'
        : 'STABLE_DIFFUSION: Jump frequency within normal 99% VaR parametric envelope.',
    },
    garch: {
      omega: 0.000012,
      alphaArch: 0.085,
      betaGarch: 0.885,
      longRunVariance: +(Math.pow(0.24, 2) / 252).toFixed(6),
      persistence: 0.97,
      next30dVolForecastPct: +(seed.squeezePct * 1.6 + 16.5).toFixed(1),
    },
    greeks: {
      impliedVolPct: +(seed.squeezePct * 1.5 + 23.5).toFixed(1),
      delta: +(0.55 + (seed.rsRating / 100) * 0.2).toFixed(2),
      gamma: 0.038,
      vega: 0.182,
      thetaPerDay: -0.036,
      vanna: 0.012,
      volga: 0.008,
    },
    ornsteinUhlenbeck: {
      speedOfReversionTheta: 2.35,
      equilibriumPriceMu: +(currentPrice * 0.985).toFixed(2),
      halfLifeDays: +(Math.log(2) / (2.35 / 252)).toFixed(1),
      currentZScore: +(seed.rvol > 2 ? 1.62 : 0.84).toFixed(2),
      signal: seed.setup.includes('REVERSAL') || seed.setup.includes('DOUBLE_BOTTOM')
        ? 'MEAN_REVERTING_LONG'
        : 'MOMENTUM_TRENDING',
    },
    microstructure: {
      hurstExponent: +(0.52 + (seed.rsRating / 100) * 0.22).toFixed(2),
      vpinToxicityPct: +(12.0 + seed.spreadBps * 1.6).toFixed(1),
      orderBookImbalanceRatio: +(1.4 + seed.rvol * 0.25).toFixed(2),
      cumulativeVolumeDelta: Math.round(seed.volUsd * 0.06),
      liquidityVoidZone: {
        low: +(currentPrice * 0.965).toFixed(2),
        high: +(currentPrice * 0.982).toFixed(2),
      },
    },
  };
}

export const GLOBAL_SCAN_STATISTICS = {
  totalAssetsScreened: 348520,
  activeExchanges: 48,
  coverageRegions: ['North America (NYSE/NASDAQ/CME)', 'Europe (LSE/Euronext/XETRA)', 'Asia-Pacific (TSE/HKEX/SGX)', 'Global Crypto (Binance/Coinbase/OKX)'],
  eligibleStageA: 14820,
  qualifiedStageB: 3210,
  statisticalStageC: 840,
  riskClearedStageD: 112,
};
