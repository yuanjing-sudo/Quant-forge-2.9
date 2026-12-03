/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { OpportunityCandidate } from '../types/market.ts';

// Standard Normal PDF and CDF (Abramowitz & Stegun approximation)
export function normPDF(x: number): number {
  return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
}

export function normCDF(x: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const d = 0.3989422804014337 * Math.exp((-x * x) / 2);
  const prob =
    d *
    t *
    (0.31938153 +
      t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return x >= 0 ? 1 - prob : prob;
}

// 1. Black-Scholes-Merton Option Pricer & Full 1st/2nd Order Greeks
export interface BlackScholesResult {
  callPrice: number;
  putPrice: number;
  callDelta: number;
  putDelta: number;
  gamma: number;
  vega: number;
  callThetaPerDay: number;
  putThetaPerDay: number;
  callRho: number;
  putRho: number;
  vanna: number;
  volga: number;
  d1: number;
  d2: number;
}

export function computeBlackScholes(
  spot: number,
  strike: number,
  daysToExpiry: number,
  volPct: number,
  ratePct: number
): BlackScholesResult {
  const S = Math.max(0.01, spot);
  const K = Math.max(0.01, strike);
  const T = Math.max(1 / 365, daysToExpiry / 365);
  const sigma = Math.max(0.01, volPct / 100);
  const r = ratePct / 100;

  const sqrtT = Math.sqrt(T);
  const d1 = (Math.log(S / K) + (r + 0.5 * sigma * sigma) * T) / (sigma * sqrtT);
  const d2 = d1 - sigma * sqrtT;

  const nd1 = normCDF(d1);
  const nd2 = normCDF(d2);
  const nNegD1 = normCDF(-d1);
  const nNegD2 = normCDF(-d2);
  const pdfD1 = normPDF(d1);
  const disc = Math.exp(-r * T);

  const callPrice = S * nd1 - K * disc * nd2;
  const putPrice = K * disc * nNegD2 - S * nNegD1;

  const gamma = pdfD1 / (S * sigma * sqrtT);
  const vega = (S * pdfD1 * sqrtT) / 100; // per 1% IV change

  const callThetaAnnual = -(S * pdfD1 * sigma) / (2 * sqrtT) - r * K * disc * nd2;
  const putThetaAnnual = -(S * pdfD1 * sigma) / (2 * sqrtT) + r * K * disc * nNegD2;

  const callRho = (K * T * disc * nd2) / 100;
  const putRho = (-K * T * disc * nNegD2) / 100;

  const vanna = -pdfD1 * (d2 / sigma);
  const volga = (S * pdfD1 * sqrtT * d1 * d2) / sigma / 100;

  return {
    callPrice: +callPrice.toFixed(2),
    putPrice: +putPrice.toFixed(2),
    callDelta: +nd1.toFixed(4),
    putDelta: +(nd1 - 1).toFixed(4),
    gamma: +gamma.toFixed(5),
    vega: +vega.toFixed(3),
    callThetaPerDay: +(callThetaAnnual / 365).toFixed(3),
    putThetaPerDay: +(putThetaAnnual / 365).toFixed(3),
    callRho: +callRho.toFixed(3),
    putRho: +putRho.toFixed(3),
    vanna: +vanna.toFixed(4),
    volga: +volga.toFixed(4),
    d1: +d1.toFixed(3),
    d2: +d2.toFixed(3),
  };
}

// 4. SABR Stochastic Volatility Smile (Hagan 2002 Asymptotic)
export function computeSabrImpliedVol(
  forward: number,
  strike: number,
  timeYears: number,
  alpha: number,
  beta: number,
  rho: number,
  nu: number
): number {
  const F = Math.max(0.01, forward);
  const K = Math.max(0.01, strike);
  const T = Math.max(0.01, timeYears);

  if (Math.abs(F - K) < 1e-5) {
    const fPow = Math.pow(F, 1 - beta);
    const term1 = (Math.pow(1 - beta, 2) / 24) * ((alpha * alpha) / Math.pow(F, 2 - 2 * beta));
    const term2 = 0.25 * (rho * beta * nu * alpha) / fPow;
    const term3 = ((2 - 3 * rho * rho) / 24) * nu * nu;
    return +((alpha / fPow) * (1 + (term1 + term2 + term3) * T) * 100).toFixed(2);
  }

  const fkPow = Math.pow(F * K, (1 - beta) / 2);
  const logFK = Math.log(F / K);
  const z = (nu / alpha) * fkPow * logFK;
  const xZ = Math.log((Math.sqrt(1 - 2 * rho * z + z * z) + z - rho) / (1 - rho));
  const safeRatio = Math.abs(xZ) < 1e-6 ? 1 : z / xZ;

  const denom =
    fkPow *
    (1 +
      (Math.pow(1 - beta, 2) / 24) * Math.pow(logFK, 2) +
      (Math.pow(1 - beta, 4) / 1920) * Math.pow(logFK, 4));
  const bracket =
    1 +
    ((Math.pow(1 - beta, 2) / 24) * ((alpha * alpha) / Math.pow(F * K, 1 - beta)) +
      (0.25 * rho * beta * nu * alpha) / fkPow +
      ((2 - 3 * rho * rho) / 24) * nu * nu) *
      T;

  return +(((alpha / denom) * safeRatio * bracket) * 100).toFixed(2);
}

// 9. Avellaneda-Stoikov Optimal Market Making Reservation Price & Bid/Ask Spread
export function computeAvellanedaStoikov(
  midPrice: number,
  inventoryQ: number,
  gammaRiskAversion: number,
  sigmaVolPct: number,
  kappaOrderArrival: number,
  horizonT: number
) {
  const sigma = (sigmaVolPct / 100) * midPrice;
  const reservationPrice = midPrice - inventoryQ * gammaRiskAversion * sigma * sigma * horizonT * 0.01;
  const halfSpread =
    0.5 * gammaRiskAversion * sigma * sigma * horizonT * 0.01 +
    (1 / Math.max(0.1, kappaOrderArrival)) * Math.log(1 + gammaRiskAversion / Math.max(0.1, kappaOrderArrival));

  const clampedHalf = Math.min(midPrice * 0.03, Math.max(midPrice * 0.0002, halfSpread));
  return {
    reservationPrice: +reservationPrice.toFixed(4),
    optimalBid: +(reservationPrice - clampedHalf).toFixed(4),
    optimalAsk: +(reservationPrice + clampedHalf).toFixed(4),
    totalSpreadBps: +(((clampedHalf * 2) / midPrice) * 10000).toFixed(2),
    inventorySkewBps: +(((reservationPrice - midPrice) / midPrice) * 10000).toFixed(2),
  };
}

// 16. Fixed Income Bond Duration, Convexity & DV01
export function computeBondMetrics(
  faceValue: number,
  couponPct: number,
  yieldPct: number,
  maturityYears: number,
  shockBps: number
) {
  const y = Math.max(0.001, yieldPct / 100);
  const c = couponPct / 100;
  const n = Math.max(1, Math.round(maturityYears * 2)); // semi-annual
  const ySemi = y / 2;
  const cPayment = (faceValue * c) / 2;

  let price = 0;
  let macWeight = 0;
  let convSum = 0;

  for (let t = 1; t <= n; t++) {
    const cf = t === n ? cPayment + faceValue : cPayment;
    const pv = cf / Math.pow(1 + ySemi, t);
    price += pv;
    macWeight += (t / 2) * pv;
    convSum += (t * (t + 1) * pv) / Math.pow(1 + ySemi, 2) / 4;
  }

  const macaulayDuration = macWeight / price;
  const modifiedDuration = macaulayDuration / (1 + ySemi);
  const convexity = convSum / price;
  const dv01 = (modifiedDuration * price) / 10000;

  const dy = shockBps / 10000;
  const priceChangePct = (-modifiedDuration * dy + 0.5 * convexity * dy * dy) * 100;
  const shockedPrice = price * (1 + priceChangePct / 100);

  return {
    price: +price.toFixed(2),
    macaulayDuration: +macaulayDuration.toFixed(2),
    modifiedDuration: +modifiedDuration.toFixed(2),
    convexity: +convexity.toFixed(2),
    dv01PerMillion: +((dv01 / faceValue) * 1000000).toFixed(2),
    priceChangePct: +priceChangePct.toFixed(2),
    shockedPrice: +shockedPrice.toFixed(2),
  };
}

// 15. 1D Kalman Filter over Price Series
export function runKalmanFilter1D(prices: number[], processNoiseQ: number, measurementNoiseR: number): number[] {
  if (prices.length === 0) return [];
  let x = prices[0];
  let P = 1.0;
  const filtered: number[] = [];

  for (let i = 0; i < prices.length; i++) {
    // Predict
    const P_pred = P + processNoiseQ;
    // Update
    const K = P_pred / (P_pred + measurementNoiseR);
    x = x + K * (prices[i] - x);
    P = (1 - K) * P_pred;
    filtered.push(+x.toFixed(4));
  }
  return filtered;
}

// 19. Cornish-Fisher Non-Gaussian VaR & CVaR
export function computeCornishFisherVaR(
  portfolioUsd: number,
  dailyVolPct: number,
  skewness: number,
  excessKurtosis: number,
  confidenceLevel: 0.95 | 0.99
) {
  const z = confidenceLevel === 0.99 ? 2.3263 : 1.6449;
  const S = skewness;
  const K = excessKurtosis;
  const zCF =
    z +
    ((z * z - 1) * S) / 6 +
    ((z * z * z - 3 * z) * K) / 24 -
    ((2 * z * z * z - 5 * z) * S * S) / 36;

  const gaussianVarPct = +(z * dailyVolPct).toFixed(2);
  const cfVarPct = +(Math.abs(zCF) * dailyVolPct).toFixed(2);
  const cvarPct = +(cfVarPct * (confidenceLevel === 0.99 ? 1.24 : 1.28)).toFixed(2);

  return {
    zGaussian: +z.toFixed(3),
    zCornishFisher: +zCF.toFixed(3),
    gaussianVarPct,
    gaussianVarUsd: Math.round((portfolioUsd * gaussianVarPct) / 100),
    cfVarPct,
    cfVarUsd: Math.round((portfolioUsd * cfVarPct) / 100),
    cvarPct,
    cvarUsd: Math.round((portfolioUsd * cvarPct) / 100),
    tailUnderestimationPct: +(cfVarPct - gaussianVarPct).toFixed(2),
  };
}

// 20. Institutional Tearsheet Markdown Export Builder
export function buildInstitutionalTearsheetMarkdown(
  candidate: OpportunityCandidate,
  regimeName: string
): string {
  const tq = candidate.tradeQuality;
  return `# QuantForge Institutional Investment Committee Memo: ${candidate.symbol} (${candidate.name})
Generated: ${new Date().toISOString()}
Asset Class: ${candidate.assetClass} | Primary Timeframe: ${candidate.primaryTimeframe}
Setup Architecture: ${candidate.setupType.replace(/_/g, ' ')}
Macro Regime: ${regimeName}

## 1. Execution & Valuation Summary
- Current Spot Price: $${candidate.currentPrice}
- Entry Trigger: $${candidate.technical.entryPrice}
- Structural Invalidation Stop: $${candidate.technical.stopLossPrice}
- Target 1 / Target 2: $${candidate.technical.targetOne} / $${candidate.technical.targetTwo}
- Calibrated Win Probability: ${candidate.calibratedWinProbability}%
- Net Reward-to-Risk Ratio: ${candidate.netRewardToRiskRatio}:1
- Ensemble Forecast Return: +${candidate.ensembleForecastReturn}%

## 2. Almgren-Chriss Friction & Risk Evaluation
- Edge Status: ${tq.edgeStatus}
- Total Execution Friction: ${tq.totalFrictionBps} bps
- 99% 1-Day VaR: ${tq.valueAtRisk99Pct}%
- Overnight Gap Probability: ${tq.gapRiskProbabilityPct}% (Jump Loss: ${tq.overnightJumpLossPct}%)
- Walk-Forward Sharpe Ratio: ${candidate.backtest.sharpeRatio}
- Max Historical Drawdown: ${candidate.backtest.maxDrawdown}%

## 3. Stochastic & Microstructure Telemetry
- Merton Jump Intensity (Lambda): ${candidate.quantitativeAlgos?.merton?.jumpIntensityLambda ?? 'N/A'} jumps/yr
- GARCH(1,1) 30d Volatility Forecast: ${candidate.quantitativeAlgos?.garch?.next30dVolForecastPct ?? 'N/A'}%
- Hurst Exponent (Fractal Persistence): ${candidate.quantitativeAlgos?.microstructure?.hurstExponent ?? 'N/A'}
- VPIN Flow Toxicity: ${candidate.quantitativeAlgos?.microstructure?.vpinToxicityPct ?? 'N/A'}%

## 4. Primary Catalyst Disclosure
- Headline: ${candidate.catalysts[0]?.title || 'N/A'}
- Source: ${candidate.catalysts[0]?.sourceName || 'N/A'}
- Summary: ${candidate.catalysts[0]?.summary || 'N/A'}
`;
}
