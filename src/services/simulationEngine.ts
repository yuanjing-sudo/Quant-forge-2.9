/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { 
  TradeExecutionSimulatorConfig, 
  TradeSimulationResult, 
  OpportunityCandidate 
} from '../types/market.ts';

// Box-Muller transform for standard normal random variables
function standardNormalRandom(): number {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

// Poisson random draw with mean lambda
function poissonRandom(lambda: number): number {
  const L = Math.exp(-lambda);
  let k = 0;
  let p = 1.0;
  do {
    k++;
    p *= Math.random();
  } while (p > L);
  return k - 1;
}

/**
 * Monte Carlo Trade Execution Simulator using Merton Jump-Diffusion & Almgren-Chriss Friction
 */
export function runMonteCarloTradeSimulation(
  candidate: OpportunityCandidate,
  config: TradeExecutionSimulatorConfig
): TradeSimulationResult {
  const {
    orderSizeUsd,
    leverage,
    positionSide,
    entryPrice,
    stopLossPrice,
    takeProfitPrice,
    slippageModel,
    feeTier,
    timeHorizonDays,
    monteCarloRuns,
    includeMertonJumps
  } = config;

  // 1. Margin & Notional Position calculations
  const effectiveMarginUsd = orderSizeUsd;
  const effectivePositionUsd = orderSizeUsd * leverage;
  const unitsTraded = effectivePositionUsd / entryPrice;
  const maintenanceMarginRate = 0.005; // 0.5% maintenance margin requirement

  // 2. Liquidation Price Formula
  let liquidationPrice: number;
  if (positionSide === 'LONG') {
    liquidationPrice = entryPrice * (1.0 - (1.0 / leverage) + maintenanceMarginRate);
    if (liquidationPrice < 0) liquidationPrice = 0.01;
  } else {
    liquidationPrice = entryPrice * (1.0 + (1.0 / leverage) - maintenanceMarginRate);
  }

  // 3. Scenario Adjustments & Market Microstructure
  const simulateBlackSwan = config.simulateBlackSwan ?? false;
  const simulateFlashCrash = config.simulateFlashCrash ?? false;
  const simulateHighLiquidity = config.simulateHighLiquidity ?? false;

  let activeScenarioName: TradeSimulationResult['activeScenarioName'] = 'STANDARD_MARKET';
  if (simulateBlackSwan) activeScenarioName = 'BLACK_SWAN';
  else if (simulateFlashCrash) activeScenarioName = 'FLASH_CRASH';
  else if (simulateHighLiquidity) activeScenarioName = 'HIGH_LIQUIDITY';

  // Dynamic Slippage & Fees (Almgren-Chriss Market Impact)
  const adv = candidate.tradeQuality.advTurnoverUsd || 150000000;
  const participationRate = effectivePositionUsd / adv;
  
  // Base spread and friction
  let baseSpreadBps = candidate.tradeQuality.spreadBps;
  if (simulateHighLiquidity) {
    baseSpreadBps = Math.max(0.4, baseSpreadBps * 0.25);
  } else if (simulateFlashCrash) {
    baseSpreadBps = baseSpreadBps * 4.5;
  } else if (simulateBlackSwan) {
    baseSpreadBps = baseSpreadBps * 3.0;
  }

  // Almgren-Chriss decomposition: permanent (linear) + temporary (square-root)
  const gammaPermanent = simulateFlashCrash ? 0.35 : simulateHighLiquidity ? 0.02 : 0.12;
  const etaTemporary = simulateFlashCrash ? 28.0 : simulateHighLiquidity ? 2.5 : 10.0;

  const permanentImpactBps = (gammaPermanent * (effectivePositionUsd / adv)) * 10000;
  const temporaryImpactBps = (baseSpreadBps / 2) + (etaTemporary * Math.sqrt(participationRate) * 100);

  let slippageBps = temporaryImpactBps + permanentImpactBps;
  if (slippageModel === 'STRESS_GAP') {
    slippageBps = baseSpreadBps * 2.5 + candidate.tradeQuality.overnightJumpLossPct * 100;
  } else if (slippageModel === 'FIXED_BPS') {
    slippageBps = simulateHighLiquidity ? 1.5 : simulateFlashCrash ? 35.0 : 5.0;
  }

  let takerFeeBps = 0;
  if (feeTier === 'VIP_INSTITUTIONAL') takerFeeBps = 2.0;
  else if (feeTier === 'ZERO_MAKER') takerFeeBps = 0.0;
  else takerFeeBps = 6.0;

  if (simulateHighLiquidity) takerFeeBps = Math.max(0, takerFeeBps * 0.5);

  const totalOneWayFrictionRate = (slippageBps + takerFeeBps) / 10000;
  const entryFrictionUsd = effectivePositionUsd * totalOneWayFrictionRate;
  const exitFrictionUsd = effectivePositionUsd * totalOneWayFrictionRate;
  const almgrenChrissImpactCostUsd = entryFrictionUsd + exitFrictionUsd;

  // 4. Merton Jump-Diffusion & Volatility Parameters
  const quantitative = candidate.quantitativeAlgos;
  let annualVol = quantitative?.garch?.next30dVolForecastPct 
    ? quantitative.garch.next30dVolForecastPct / 100 
    : (candidate.tradeQuality.valueAtRisk99Pct / 100) * Math.sqrt(252);
  
  if (simulateBlackSwan) annualVol *= 1.85;
  if (simulateFlashCrash) annualVol *= 2.20;
  if (simulateHighLiquidity) annualVol *= 0.70;

  const dailyVol = annualVol / Math.sqrt(252);
  let driftDaily = 0.0004; // ~10% annual drift
  if (simulateBlackSwan) driftDaily = -0.0035; // Severe negative systemic drift
  if (simulateFlashCrash) driftDaily = -0.0015;

  let jumpLambdaDaily = includeMertonJumps ? (quantitative?.merton?.jumpIntensityLambda || 3.2) / 252 : 0;
  let jumpMean = quantitative?.merton?.jumpMeanMuJ || -0.015;
  let jumpStd = quantitative?.merton?.jumpStdSigmaJ || 0.035;

  if (simulateBlackSwan) {
    jumpLambdaDaily = 0.065; // High probability of tail event in horizon
    jumpMean = -0.16; // -16% catastrophic cliff plunge
    jumpStd = 0.09;
  } else if (simulateFlashCrash) {
    jumpLambdaDaily = 0.045;
    jumpMean = -0.11; // -11% sudden liquidity dislocation
    jumpStd = 0.06;
  } else if (simulateHighLiquidity) {
    jumpLambdaDaily = 0; // Seamless continuous Brownian diffusion
  }

  const stepsPerDay = 4; // 6-hour intraday steps
  const totalSteps = Math.max(8, timeHorizonDays * stepsPerDay);
  const dt = 1.0 / stepsPerDay;
  const dtVol = dailyVol * Math.sqrt(dt);

  // 5. Monte Carlo Paths Generation
  const pnlOutcomes: number[] = [];
  let winCount = 0;
  let liquidationCount = 0;
  let slHitCount = 0;
  let tpHitCount = 0;
  let totalMaxDrawdownPctSum = 0;

  const samplePaths: TradeSimulationResult['samplePaths'] = [];
  const samplePathIdsToKeep = new Set<number>();
  for (let s = 0; s < 30; s++) {
    samplePathIdsToKeep.add(Math.floor((s * monteCarloRuns) / 30));
  }

  for (let run = 0; run < monteCarloRuns; run++) {
    let currentPrice = entryPrice;
    let pathStatus: 'TP_HIT' | 'SL_HIT' | 'LIQUIDATED' | 'EXPIRED' = 'EXPIRED';
    let peakPrice = entryPrice;
    let maxDrawdownInPath = 0;
    const pathPoints: Array<{ step: number; price: number; pnl: number }> = [];

    if (samplePathIdsToKeep.has(run)) {
      pathPoints.push({ step: 0, price: currentPrice, pnl: -entryFrictionUsd });
    }

    for (let step = 1; step <= totalSteps; step++) {
      // Brownian diffusion
      const z = standardNormalRandom();
      let returnStep = driftDaily * dt + dtVol * z;

      // Jump component
      if (jumpLambdaDaily > 0) {
        const jumps = poissonRandom(jumpLambdaDaily * dt);
        if (jumps > 0) {
          for (let j = 0; j < jumps; j++) {
            returnStep += jumpMean + jumpStd * standardNormalRandom();
          }
        }
      }

      // Flash crash scenario injection: sudden liquidity breakdown at steps 2-4 with partial bounceback
      if (simulateFlashCrash && (step === 2 || step === 3)) {
        if (Math.random() < 0.45) {
          // Sharp flash collapse
          returnStep -= (0.05 + 0.07 * Math.random());
        }
      } else if (simulateFlashCrash && step === 5) {
        // High volatility bounce / mean reversion
        if (Math.random() < 0.5) {
          returnStep += (0.04 + 0.05 * Math.random());
        }
      }

      currentPrice = currentPrice * Math.exp(returnStep);

      // Track peak & drawdown
      if (positionSide === 'LONG') {
        if (currentPrice > peakPrice) peakPrice = currentPrice;
        const dd = (peakPrice - currentPrice) / peakPrice;
        if (dd > maxDrawdownInPath) maxDrawdownInPath = dd;
      } else {
        if (currentPrice < peakPrice) peakPrice = currentPrice;
        const dd = (currentPrice - peakPrice) / peakPrice;
        if (dd > maxDrawdownInPath) maxDrawdownInPath = dd;
      }

      // Compute unrealized PnL at this step
      const grossPnL = positionSide === 'LONG'
        ? (currentPrice - entryPrice) * unitsTraded
        : (entryPrice - currentPrice) * unitsTraded;
      const netPnLAtStep = grossPnL - entryFrictionUsd;

      if (samplePathIdsToKeep.has(run)) {
        pathPoints.push({ step, price: currentPrice, pnl: netPnLAtStep });
      }

      // Check Invalidation / Stop Loss / Take Profit / Liquidation triggers
      if (positionSide === 'LONG') {
        if (currentPrice <= liquidationPrice) {
          pathStatus = 'LIQUIDATED';
          break;
        }
        if (currentPrice <= stopLossPrice) {
          pathStatus = 'SL_HIT';
          break;
        }
        if (currentPrice >= takeProfitPrice) {
          pathStatus = 'TP_HIT';
          break;
        }
      } else {
        if (currentPrice >= liquidationPrice) {
          pathStatus = 'LIQUIDATED';
          break;
        }
        if (currentPrice >= stopLossPrice) {
          pathStatus = 'SL_HIT';
          break;
        }
        if (currentPrice <= takeProfitPrice) {
          pathStatus = 'TP_HIT';
          break;
        }
      }
    }

    // Determine final PnL for this path
    let finalGrossPnL = 0;
    if (pathStatus === 'LIQUIDATED') {
      liquidationCount++;
      finalGrossPnL = -effectiveMarginUsd; // Total loss of margin
    } else if (pathStatus === 'TP_HIT') {
      tpHitCount++;
      finalGrossPnL = positionSide === 'LONG'
        ? (takeProfitPrice - entryPrice) * unitsTraded
        : (entryPrice - takeProfitPrice) * unitsTraded;
    } else if (pathStatus === 'SL_HIT') {
      slHitCount++;
      finalGrossPnL = positionSide === 'LONG'
        ? (stopLossPrice - entryPrice) * unitsTraded
        : (entryPrice - stopLossPrice) * unitsTraded;
    } else {
      // Expired at current price
      finalGrossPnL = positionSide === 'LONG'
        ? (currentPrice - entryPrice) * unitsTraded
        : (entryPrice - currentPrice) * unitsTraded;
    }

    const finalNetPnL = finalGrossPnL - entryFrictionUsd - exitFrictionUsd;
    pnlOutcomes.push(finalNetPnL);

    if (finalNetPnL > 0) winCount++;
    totalMaxDrawdownPctSum += maxDrawdownInPath * leverage * 100;

    if (samplePathIdsToKeep.has(run)) {
      samplePaths.push({
        pathId: run,
        status: pathStatus,
        finalPnL: finalNetPnL,
        points: pathPoints
      });
    }
  }

  // 6. Sort PnL for Percentile Analysis
  pnlOutcomes.sort((a, b) => a - b);
  const totalRuns = pnlOutcomes.length;

  const winProbability = (winCount / totalRuns) * 100;
  const liquidationProbability = (liquidationCount / totalRuns) * 100;
  const expectedPnLUsd = pnlOutcomes.reduce((acc, v) => acc + v, 0) / totalRuns;
  const expectedPnLPercent = (expectedPnLUsd / effectiveMarginUsd) * 100;
  const medianPnLUsd = pnlOutcomes[Math.floor(totalRuns * 0.5)];

  // Value at Risk (VaR 95% = 5th percentile, VaR 99% = 1st percentile)
  const var95Usd = Math.max(0, -pnlOutcomes[Math.floor(totalRuns * 0.05)]);
  const var99Usd = Math.max(0, -pnlOutcomes[Math.floor(totalRuns * 0.01)]);

  // Conditional Value at Risk (CVaR / Expected Shortfall below 5th and 1st percentile)
  const p5Index = Math.floor(totalRuns * 0.05);
  const tail5Sum = pnlOutcomes.slice(0, p5Index).reduce((a, b) => a + b, 0);
  const conditionalVaR95Usd = p5Index > 0 ? Math.max(0, -tail5Sum / p5Index) : var95Usd;

  const p1Index = Math.max(1, Math.floor(totalRuns * 0.01));
  const tail1Sum = pnlOutcomes.slice(0, p1Index).reduce((a, b) => a + b, 0);
  const conditionalVaR99Usd = Math.max(0, -tail1Sum / p1Index);

  const maxDrawdownPercent = Math.min(100, totalMaxDrawdownPctSum / totalRuns);

  // Moments: Mean, Variance, Skewness, Kurtosis
  const pnlMean = expectedPnLUsd;
  const variance = pnlOutcomes.reduce((acc, v) => acc + Math.pow(v - pnlMean, 2), 0) / totalRuns;
  const stdDev = Math.sqrt(variance);

  // Third and fourth standardized moments
  const m3 = pnlOutcomes.reduce((acc, v) => acc + Math.pow(v - pnlMean, 3), 0) / totalRuns;
  const skewness = stdDev > 0 ? m3 / Math.pow(stdDev, 3) : 0;

  const m4 = pnlOutcomes.reduce((acc, v) => acc + Math.pow(v - pnlMean, 4), 0) / totalRuns;
  const kurtosis = stdDev > 0 ? (m4 / Math.pow(stdDev, 4)) - 3 : 0; // Excess kurtosis

  // Cornish-Fisher VaR Expansion
  // z_0.05 = 1.644853, z_0.01 = 2.326348
  const computeCFz = (z: number, S: number, K: number) => {
    return z + (S / 6) * (z * z - 1) + (K / 24) * (Math.pow(z, 3) - 3 * z) - (Math.pow(S, 2) / 36) * (2 * Math.pow(z, 3) - 5 * z);
  };

  const zCF95 = computeCFz(1.644853, skewness, kurtosis);
  const zCF99 = computeCFz(2.326348, skewness, kurtosis);
  const cornishFisherVaR95Usd = Math.max(0, -(pnlMean - zCF95 * stdDev));
  const cornishFisherVaR99Usd = Math.max(0, -(pnlMean - zCF99 * stdDev));

  // Sharpe and Sortino Ratios
  const downsideVariance = pnlOutcomes.filter(v => v < 0).reduce((acc, v) => acc + Math.pow(v, 2), 0) / totalRuns;
  const downsideStd = Math.sqrt(downsideVariance);

  const sharpeRatio = stdDev > 0 ? (pnlMean / stdDev) * Math.sqrt(252 / timeHorizonDays) : 0;
  const sortinoRatio = downsideStd > 0 ? (pnlMean / downsideStd) * Math.sqrt(252 / timeHorizonDays) : 0;

  // Max Risk & Max Reward based on Stop Loss & Take Profit
  const maxRiskUsd = positionSide === 'LONG'
    ? Math.abs(entryPrice - stopLossPrice) * unitsTraded + entryFrictionUsd + exitFrictionUsd
    : Math.abs(stopLossPrice - entryPrice) * unitsTraded + entryFrictionUsd + exitFrictionUsd;

  const maxRewardUsd = positionSide === 'LONG'
    ? Math.abs(takeProfitPrice - entryPrice) * unitsTraded - entryFrictionUsd - exitFrictionUsd
    : Math.abs(entryPrice - takeProfitPrice) * unitsTraded - entryFrictionUsd - exitFrictionUsd;

  const effectiveRewardToRisk = maxRiskUsd > 0 ? maxRewardUsd / maxRiskUsd : 0;

  // Kelly Criterion Sizing (Full, Half, Quarter)
  const pWin = winProbability / 100;
  const qLoss = 1 - pWin;
  const bOdds = effectiveRewardToRisk;
  let fullKelly = bOdds > 0 ? (pWin * bOdds - qLoss) / bOdds : 0;
  if (fullKelly < 0) fullKelly = 0;
  if (fullKelly > 1) fullKelly = 1;
  const halfKelly = fullKelly * 0.5;
  const quarterKelly = fullKelly * 0.25;
  const optimalKellyCapitalUsd = Math.round(quarterKelly * effectiveMarginUsd);

  // Avellaneda-Stoikov Reservation Price & Optimal Spread
  // r(s, q, t) = s - q * gamma * sigma^2 * (T - t)
  const gammaAversion = 0.15; // Risk aversion parameter
  const timeToExpiry = timeHorizonDays / 365;
  const inventoryUnits = positionSide === 'LONG' ? unitsTraded : -unitsTraded;
  const avellanedaReservationPrice = +(entryPrice - (inventoryUnits / 1000) * gammaAversion * Math.pow(annualVol, 2) * timeToExpiry).toFixed(2);
  const kappaOrderFlow = 1.5; // Order book liquidity parameter
  const avellanedaOptimalSpreadBps = +(
    (gammaAversion * Math.pow(annualVol, 2) * timeToExpiry + (2 / gammaAversion) * Math.log(1 + gammaAversion / kappaOrderFlow)) * 100
  ).toFixed(1);

  // Bachelier Normal Volatility vs Black-Scholes Volatility
  // Under Bachelier: dS = sigma_N * dW => sigma_N = S_0 * sigma_BS
  const blackScholesImpliedVolEstimatePct = +(annualVol * 100).toFixed(1);
  const bachelierNormalVolEstimatePct = +((entryPrice * annualVol) / entryPrice * 100).toFixed(1);

  // 7. Generate 12 PnL Distribution Buckets
  const minPnL = pnlOutcomes[0];
  const maxPnL = pnlOutcomes[totalRuns - 1];
  const bucketCount = 12;
  const bucketWidth = (maxPnL - minPnL) / bucketCount;
  const pnlDistributionBuckets: TradeSimulationResult['pnlDistributionBuckets'] = [];

  for (let b = 0; b < bucketCount; b++) {
    const low = minPnL + b * bucketWidth;
    const high = low + bucketWidth;
    const inBucket = pnlOutcomes.filter(p => p >= low && (b === bucketCount - 1 ? p <= high : p < high));
    const pnlMid = (low + high) / 2;
    pnlDistributionBuckets.push({
      pnlRange: `${low >= 0 ? '+' : ''}$${Math.round(low)} to ${high >= 0 ? '+' : ''}$${Math.round(high)}`,
      count: inBucket.length,
      percentage: (inBucket.length / totalRuns) * 100,
      pnlMid,
      isLoss: pnlMid < 0
    });
  }

  // 8. Hurdle Veto Validation
  let hurdleVetoed = false;
  let vetoReason = '';
  if (liquidationProbability > 15.0) {
    hurdleVetoed = true;
    vetoReason = `Liquidation risk (${liquidationProbability.toFixed(1)}%) exceeds institutional safety threshold (15.0%). Reduce leverage.`;
  } else if (expectedPnLUsd <= 0) {
    hurdleVetoed = true;
    vetoReason = `Expected net PnL is negative ($${expectedPnLUsd.toFixed(2)}) after market impact and friction. Setup lacks executable positive edge.`;
  } else if (effectiveRewardToRisk < 1.3) {
    hurdleVetoed = true;
    vetoReason = `Net Reward-to-Risk ratio (${effectiveRewardToRisk.toFixed(2)}) is below institutional hurdle (1.30:1).`;
  } else if (var95Usd > effectiveMarginUsd * 0.9) {
    hurdleVetoed = true;
    vetoReason = `95% Value at Risk ($${var95Usd.toFixed(0)}) threatens complete margin wipeout (>90% of collateral).`;
  }

  return {
    liquidationPrice,
    effectiveMarginUsd,
    effectivePositionUsd,
    maxRiskUsd,
    maxRewardUsd,
    effectiveRewardToRisk,
    winProbability,
    liquidationProbability,
    expectedPnLUsd,
    expectedPnLPercent,
    medianPnLUsd,
    valueAtRisk95Usd: var95Usd,
    valueAtRisk99Usd: var99Usd,
    conditionalVaR95Usd,
    conditionalVaR99Usd,
    cornishFisherVaR95Usd,
    cornishFisherVaR99Usd,
    maxDrawdownPercent,
    sharpeRatio,
    sortinoRatio,
    halfKellyFraction: halfKelly,
    fullKellyFraction: fullKelly,
    quarterKellyFraction: quarterKelly,
    optimalKellyCapitalUsd,
    avellanedaStoikovReservationPrice: avellanedaReservationPrice,
    avellanedaOptimalSpreadBps: avellanedaOptimalSpreadBps,
    bachelierNormalVolEstimatePct,
    blackScholesImpliedVolEstimatePct,
    skewness,
    kurtosis,
    almgrenChrissImpactCostUsd,
    permanentImpactBps,
    temporaryImpactBps,
    activeScenarioName,
    pnlDistributionBuckets,
    samplePaths,
    hurdleVeto: {
      vetoed: hurdleVetoed,
      reason: vetoReason || undefined
    }
  };
}
