/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { OpportunityCandidate, SetupType, AssetClass } from '../types/market';
import {
  ShieldAlert,
  Percent,
  TrendingDown,
  TrendingUp,
  DollarSign,
  AlertTriangle,
  ArrowRight,
  Scale,
  Sliders,
  CheckCircle2,
  XCircle,
  AlertOctagon,
  Layers,
  Activity,
  Gauge,
  Compass,
  Maximize2,
  Minimize2,
} from 'lucide-react';

interface RiskScenarioViewProps {
  candidate: OpportunityCandidate;
  allCandidates: OpportunityCandidate[];
  onSelectCandidate: (candidate: OpportunityCandidate) => void;
  onNavigateToTab: (tab: string) => void;
}

export const RiskScenarioView: React.FC<RiskScenarioViewProps> = ({
  candidate,
  allCandidates,
  onSelectCandidate,
  onNavigateToTab,
}) => {
  // Interactive Order Size Simulator
  const [simulatedOrderSize, setSimulatedOrderSize] = useState<number>(50000);
  const [showAllChartPoints, setShowAllChartPoints] = useState<boolean>(true);

  // Stress-Test Sensitivity Analysis Inputs
  const [volatilityMultiplier, setVolatilityMultiplier] = useState<number>(1.0);
  const [ivSkewShiftPct, setIvSkewShiftPct] = useState<number>(0);
  const [jumpIntensity, setJumpIntensity] = useState<number>(2.0);
  const [correlationShock, setCorrelationShock] = useState<number>(0.0);

  // Dynamic Almgren-Chriss Market Impact Calculation based on simulated order size
  const adv = candidate.volume24hUsd || 10000000;
  const spreadBps = candidate.stageChecks.stageA.find((c) => c.id.includes('spread'))
    ? parseFloat(candidate.stageChecks.stageA.find((c) => c.id.includes('spread'))!.value)
    : 2.0;

  const dynamicSlippageBps = +(
    0.18 * Math.sqrt(simulatedOrderSize / adv) * 10000 +
    spreadBps / 2
  ).toFixed(1);

  const exchangeFeeBps = candidate.exchangeFeeBps;
  const borrowBps = candidate.tradeQuality.borrowCostAnnualBps;
  const totalDynamicFrictionBps = +(dynamicSlippageBps + exchangeFeeBps + borrowBps).toFixed(1);
  const totalDynamicFrictionPct = totalDynamicFrictionBps / 100;

  // Recalculate dynamic Net R:R & Net Expectancy
  const grossTarget = candidate.scenarios[1]?.expectedReturnPercent || 8.0;
  const grossStop = Math.abs(candidate.scenarios[2]?.expectedReturnPercent || 4.0);
  const pWin = candidate.calibratedWinProbability / 100;
  const pLoss = 1 - pWin;

  const netTarget = +(grossTarget - totalDynamicFrictionPct).toFixed(2);
  const netRisk = +(grossStop + totalDynamicFrictionPct).toFixed(2);
  const dynamicNetRR = +(netTarget / netRisk).toFixed(2);

  const dynamicGrossExpectancy = +(pWin * grossTarget - pLoss * grossStop).toFixed(2);
  const dynamicNetExpectancy = +(dynamicGrossExpectancy - totalDynamicFrictionPct).toFixed(2);

  const isEdgeDestroyed =
    candidate.hasCriticalVeto || dynamicNetExpectancy <= 0 || dynamicNetRR < 1.5;

  const tq = candidate.tradeQuality;
  const tech = candidate.technical;

  // Dynamic Stress-Test Sensitivity Forecast Recalculations
  const ensembleList = candidate.ensembleModels || [];
  const baselineEnsembleReturn =
    ensembleList.length > 0
      ? +(
          ensembleList.reduce((acc: number, m: any) => acc + (m.forecastReturn || 0), 0) /
          ensembleList.length
        ).toFixed(2)
      : 4.8;

  const stressedForecastReturn = +(
    baselineEnsembleReturn * (1 - (volatilityMultiplier - 1) * 0.42) -
    (jumpIntensity - 2.0) * 0.45 -
    correlationShock * 2.5
  ).toFixed(2);

  const stressedWinProbability = Math.max(
    12,
    Math.min(
      95,
      Math.round(
        candidate.calibratedWinProbability -
          (volatilityMultiplier - 1) * 16 -
          (jumpIntensity - 2.0) * 3.5 -
          correlationShock * 14
      )
    )
  );

  const stressedVaR99 = +(
    Math.abs(tq.valueAtRisk99Pct) *
    volatilityMultiplier *
    (1 + (ivSkewShiftPct / 100) * 0.65)
  ).toFixed(2);

  const stressedCVaR95 = +(stressedVaR99 * 1.34).toFixed(2);

  const stressedNetRR = Math.max(0.2, dynamicNetRR * (1 - (volatilityMultiplier - 1) * 0.22));
  const rawStressedKelly =
    ((stressedWinProbability / 100) * stressedNetRR - (1 - stressedWinProbability / 100)) /
    stressedNetRR;
  const stressedQuarterKellyPct = +(
    Math.max(0, rawStressedKelly / 4 / Math.pow(volatilityMultiplier, 1.25)) * 100
  ).toFixed(1);

  return (
    <div className="space-y-6 font-mono text-xs">
      {/* Cockpit Top Bar & Asset / Setup Switcher */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[10px] bg-rose-950 text-rose-300 border border-rose-800 font-bold uppercase flex items-center gap-1">
                <Scale className="w-3 h-3 text-rose-400" />
                RISK, REWARD &amp; TRADE-QUALITY EVALUATOR
              </span>
              <span className="text-slate-400">
                Almgren-Chriss Friction &bull; Gap Risk &bull; Invalidation Engine
              </span>
            </div>
            <h1 className="text-xl font-bold text-white mt-1">
              {candidate.symbol} &bull; {candidate.name} ({candidate.setupType.replace(/_/g, ' ')})
            </h1>
            <p className="text-slate-400 text-[11px] mt-0.5">
              Simulating hundreds of multi-scale chart points across Equities, Crypto, and Commodities. Rejecting trades where edge vanishes post-friction.
            </p>
          </div>

          {/* Setup / Candidate Quick Switcher */}
          <div className="flex flex-wrap items-center gap-1.5 max-w-xl">
            <span className="text-slate-500 text-[11px] mr-1">Switch Setup:</span>
            {allCandidates.map((c) => {
              const isSelected = c.id === candidate.id;
              const isVetoed = c.hasCriticalVeto;
              return (
                <button
                  key={c.id}
                  onClick={() => onSelectCandidate(c)}
                  className={`px-2 py-1 rounded text-xs font-bold transition flex items-center gap-1 ${
                    isSelected
                      ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                      : isVetoed
                      ? 'bg-rose-950/40 text-rose-300 border border-rose-800/40 hover:bg-rose-900/40'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700'
                  }`}
                >
                  <span>{c.symbol}</span>
                  <span className="text-[9px] text-slate-400 font-normal">({c.assetClass.slice(0, 3)})</span>
                  {isVetoed ? (
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                  ) : (
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Sub-view Links: Monte Carlo Simulator, D3 Correlation Matrix, and 32 Models */}
        <div className="bg-gradient-to-r from-amber-950/40 via-zinc-900 to-zinc-900 border border-amber-500/40 rounded-xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-lg">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-white text-sm">Monte Carlo Simulator &bull; D3 Correlation Matrix &bull; 32 Frontier Models</span>
                <span className="px-1.5 py-0.2 text-[10px] bg-amber-500/20 text-amber-300 font-mono rounded border border-amber-500/40">RISK SUITE</span>
              </div>
              <p className="text-xs text-zinc-400 font-mono mt-0.5">
                Stress-test Black Swan &amp; Flash Crash regimes, inspect D3 pairwise asset correlation diversification, and audit 32 frontier quantitative models.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => onNavigateToTab('correlation')}
              className="flex items-center gap-1.5 px-3 py-2 bg-cyan-950 hover:bg-cyan-900 text-cyan-300 border border-cyan-700 font-bold text-xs font-mono rounded-lg transition whitespace-nowrap shadow-sm"
            >
              <span>D3 Correlation Matrix</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onNavigateToTab('models')}
              className="flex items-center gap-1.5 px-3 py-2 bg-purple-950 hover:bg-purple-900 text-purple-300 border border-purple-700 font-bold text-xs font-mono rounded-lg transition whitespace-nowrap shadow-sm"
            >
              <span>32 Frontier Models</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onNavigateToTab('simulator')}
              className="flex items-center gap-1.5 px-3 py-2 bg-amber-500 hover:bg-amber-450 text-zinc-950 font-bold text-xs font-mono rounded-lg transition shadow-md whitespace-nowrap"
            >
              <span>Execution Simulator</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Dynamic Trade Rejection or Prime Approval Banner */}
        {isEdgeDestroyed ? (
          <div className="bg-rose-950/60 border-2 border-rose-600 rounded-xl p-4 flex items-start gap-3 shadow-xl shadow-rose-950/40">
            <AlertOctagon className="w-6 h-6 text-rose-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-rose-200 uppercase tracking-wide">
                  TRADE REJECTED: EDGE EVAPORATES AFTER REALISTIC FRICTION &amp; GAP DOWNSIDE
                </span>
                <span className="px-2 py-0.2 rounded text-[10px] bg-rose-900 text-rose-200 border border-rose-700 font-bold">
                  GRADE: REJECTED
                </span>
              </div>
              <p className="text-xs text-rose-300">
                {candidate.vetoReason ||
                  `Net trade expectancy dropped to ${dynamicNetExpectancy}% (R:R ${dynamicNetRR}) after accounting for ${totalDynamicFrictionBps} bps friction and market impact.`}
              </p>
              <div className="text-[11px] text-slate-400 pt-1">
                Institutional Mandate: The evaluator strictly forbids capital commitment when gross edge is an illusion created by thin liquidity or untamed tail/gap volatility.
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-emerald-950/50 border-2 border-emerald-600 rounded-xl p-4 flex items-start gap-3 shadow-xl shadow-emerald-950/30">
            <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-emerald-200 uppercase tracking-wide">
                  TRADE APPROVED: ROBUST ASYMMETRIC EDGE SURVIVES ALL FRICTION
                </span>
                <span className="px-2 py-0.2 rounded text-[10px] bg-emerald-900 text-emerald-200 border border-emerald-700 font-bold">
                  GRADE: {tq.tradeGrade}
                </span>
                <span className="px-2 py-0.2 rounded text-[10px] bg-cyan-950 text-cyan-300 border border-cyan-800 font-bold">
                  QUALITY SCORE: {tq.tradeQualityScore}/100
                </span>
              </div>
              <p className="text-xs text-emerald-300">
                Positive net expectancy (+{dynamicNetExpectancy}%) and Net R:R of {dynamicNetRR}:1 comfortably withstand ${simulatedOrderSize.toLocaleString()} order execution friction.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Interactive Friction & Order Size Simulator Controls */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-cyan-400" />
            <h2 className="text-sm font-bold text-white uppercase tracking-wide">
              Dynamic Execution Friction Simulator (Almgren-Chriss Model)
            </h2>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400">Simulate Order Capital:</span>
            {[10000, 50000, 100000, 250000, 1000000].map((amt) => (
              <button
                key={amt}
                onClick={() => setSimulatedOrderSize(amt)}
                className={`px-2.5 py-1 rounded font-bold transition ${
                  simulatedOrderSize === amt
                    ? 'bg-cyan-600 text-white shadow-sm'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700'
                }`}
              >
                ${(amt / 1000).toFixed(0)}k
              </button>
            ))}
          </div>
        </div>

        {/* Friction Metric Breakdown Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-center">
          <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
            <div className="text-[10px] text-slate-500 uppercase">Effective Spread</div>
            <div className="text-sm font-bold text-slate-200 mt-0.5">{spreadBps.toFixed(1)} bps</div>
            <div className="text-[9px] text-slate-500">Tier 1 Book Depth</div>
          </div>

          <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
            <div className="text-[10px] text-slate-500 uppercase">Market Impact Slippage</div>
            <div className="text-sm font-bold text-rose-400 mt-0.5">-{dynamicSlippageBps} bps</div>
            <div className="text-[9px] text-slate-500">Sq-Root ADV Scaling</div>
          </div>

          <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
            <div className="text-[10px] text-slate-500 uppercase">Taker Commission</div>
            <div className="text-sm font-bold text-rose-400 mt-0.5">-{exchangeFeeBps.toFixed(1)} bps</div>
            <div className="text-[9px] text-slate-500">Institutional Tier</div>
          </div>

          <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
            <div className="text-[10px] text-slate-500 uppercase">Total Friction Cost</div>
            <div className="text-sm font-bold text-rose-400 mt-0.5">
              -{totalDynamicFrictionPct}% ({totalDynamicFrictionBps} bps)
            </div>
            <div className="text-[9px] text-slate-500">Deducted from Expectancy</div>
          </div>

          <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
            <div className="text-[10px] text-slate-500 uppercase">Net Reward-to-Risk</div>
            <div
              className={`text-base font-bold mt-0.5 ${
                dynamicNetRR >= 1.5 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {dynamicNetRR}:1
            </div>
            <div className="text-[9px] text-slate-500">Hurdle &ge; 1.50</div>
          </div>
        </div>
      </div>

      {/* Multi-Point Chart Geometry Analyzer (Global & Local Points) */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Compass className="w-4 h-4 text-indigo-400" />
            <h2 className="text-sm font-bold text-white uppercase tracking-wide">
              Multi-Point Chart Geometry Analyzer (Global Macro &amp; Local Micro Pivots)
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-slate-400 text-[11px]">
              Setup: <strong className="text-cyan-300">{candidate.setupType.replace(/_/g, ' ')}</strong>
            </span>
            <button
              onClick={() => setShowAllChartPoints(!showAllChartPoints)}
              className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-semibold border border-slate-700 flex items-center gap-1"
            >
              {showAllChartPoints ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
              <span>{showAllChartPoints ? 'Compact Geometry' : 'Detailed Points'}</span>
            </button>
          </div>
        </div>

        {/* Interactive Multi-Point Visual Ribbon */}
        <div className="relative w-full h-24 bg-slate-950 rounded-lg border border-slate-800 p-2 overflow-hidden flex items-center justify-between">
          {/* Background Grid */}
          <div className="absolute inset-0 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px] opacity-40" />

          {/* Point Markers */}
          {tech.chartPoints.map((pt) => {
            const isTrigger = pt.type === 'ENTRY_TRIGGER';
            const isInvalidation = pt.type === 'INVALIDATION_CUTOFF';
            const isNeckline = pt.type === 'NECKLINE';
            const isOrderBlock = pt.type === 'ORDER_BLOCK';

            return (
              <div
                key={pt.id}
                style={{ left: `${Math.max(4, Math.min(94, pt.xPercent))}%` }}
                className="absolute flex flex-col items-center -translate-x-1/2 group cursor-pointer"
              >
                <div
                  className={`w-4 h-4 rounded-full flex items-center justify-center font-bold text-[9px] border shadow-lg transition-transform group-hover:scale-125 ${
                    isTrigger
                      ? 'bg-cyan-500 border-cyan-300 text-slate-950 animate-pulse'
                      : isInvalidation
                      ? 'bg-rose-600 border-rose-300 text-white'
                      : isNeckline
                      ? 'bg-amber-500 border-amber-300 text-slate-950'
                      : isOrderBlock
                      ? 'bg-indigo-600 border-indigo-300 text-white'
                      : 'bg-slate-800 border-slate-600 text-slate-200'
                  }`}
                >
                  &bull;
                </div>
                <span className="text-[10px] font-bold text-slate-200 mt-1 whitespace-nowrap bg-slate-900/90 px-1 py-0.2 rounded border border-slate-800">
                  {pt.label}
                </span>
                <span className="text-[9px] font-mono text-cyan-400">
                  ${pt.price.toLocaleString()}
                </span>

                {/* Hover Tooltip */}
                <div className="absolute bottom-full mb-2 hidden group-hover:block z-30 w-48 p-2 rounded bg-slate-900 border border-cyan-500/80 shadow-2xl text-[10px] text-slate-200 font-mono">
                  <div className="font-bold text-cyan-300">{pt.type.replace(/_/g, ' ')}</div>
                  <div className="text-slate-400 mt-0.5">{pt.significance}</div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Detailed Points Table */}
        {showAllChartPoints && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
            {tech.chartPoints.map((pt) => (
              <div
                key={pt.id}
                className="bg-slate-950 p-2.5 rounded-lg border border-slate-800/80 flex flex-col justify-between"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-200 text-xs">{pt.label}</span>
                  <span className="px-1.5 py-0.2 rounded text-[9px] bg-slate-800 text-cyan-300 border border-slate-700">
                    {pt.type.replace(/_/g, ' ')}
                  </span>
                </div>
                <div className="flex items-baseline justify-between mt-1">
                  <span className="text-slate-400 text-[10px]">{pt.timeframe} Chart Anchor</span>
                  <span className="text-sm font-bold text-white">${pt.price.toLocaleString()}</span>
                </div>
                <p className="text-[10px] text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                  {pt.significance}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Scenarios & 1,000-Path Monte Carlo Uncertainty Engine */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Scenario Payoff Breakdown (6 cols) */}
        <div className="lg:col-span-6 bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-400" />
              <h2 className="text-sm font-bold text-white uppercase tracking-wide">
                Stated Payout Scenarios (Pre vs Post-Cost)
              </h2>
            </div>
            <span className="text-[11px] text-slate-400">Calibrated Probabilities</span>
          </div>

          <div className="space-y-3">
            {candidate.scenarios.map((sc) => {
              const isBull = sc.name === 'Bull Case';
              const isBear = sc.name === 'Bear Case';
              const netPct = isBear
                ? +(sc.expectedReturnPercent - totalDynamicFrictionPct).toFixed(2)
                : +(sc.expectedReturnPercent - totalDynamicFrictionPct).toFixed(2);

              return (
                <div
                  key={sc.name}
                  className={`p-3 rounded-lg border flex flex-col justify-between gap-1.5 ${
                    isBear
                      ? 'bg-rose-950/20 border-rose-800/50 text-rose-200'
                      : isBull
                      ? 'bg-emerald-950/20 border-emerald-800/50 text-emerald-200'
                      : 'bg-cyan-950/20 border-cyan-800/50 text-cyan-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs uppercase">{sc.name}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-900 border border-slate-800">
                      {sc.calibratedProbability}% Calibrated Probability
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between pt-1">
                    <div>
                      <span className="text-slate-400 text-[10px]">Price Target: </span>
                      <strong className="text-white text-sm">${sc.priceTarget.toLocaleString()}</strong>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-bold text-white">
                        Gross: {sc.expectedReturnPercent >= 0 ? '+' : ''}{sc.expectedReturnPercent}%
                      </div>
                      <div className="text-[10px] text-cyan-400 font-semibold">
                        Net: {netPct >= 0 ? '+' : ''}{netPct}%
                      </div>
                    </div>
                  </div>

                  <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">
                    Catalyst: {sc.catalystDriver}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* 1,000-Path Monte Carlo Distribution Percentiles (6 cols) */}
        <div className="lg:col-span-6 bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Gauge className="w-4 h-4 text-cyan-400" />
              <h2 className="text-sm font-bold text-white uppercase tracking-wide">
                1,000-Path Monte Carlo Uncertainty Engine
              </h2>
            </div>
            <span className="text-[11px] text-cyan-400 font-bold">1,000 Iterations</span>
          </div>

          <div className="text-[11px] text-slate-400 leading-relaxed">
            Accounting for fat-tail volatility, order execution slippage, and regime shifts:
          </div>

          <div className="space-y-2">
            <div className="bg-slate-950 p-2.5 rounded border border-slate-800 flex justify-between items-center">
              <span className="text-slate-400">95th Percentile (Max Favorable Target)</span>
              <span className="text-emerald-400 font-bold">+{tq.monteCarloPercentiles.p95}%</span>
            </div>
            <div className="bg-slate-950 p-2.5 rounded border border-slate-800 flex justify-between items-center">
              <span className="text-slate-400">75th Percentile (Upper Interquartile)</span>
              <span className="text-emerald-300 font-bold">+{tq.monteCarloPercentiles.p75}%</span>
            </div>
            <div className="bg-slate-950 p-2.5 rounded border border-slate-800 flex justify-between items-center">
              <span className="text-slate-300 font-semibold">50th Percentile (Median Expected Outcome)</span>
              <span className="text-cyan-300 font-bold text-sm">+{tq.monteCarloPercentiles.p50}%</span>
            </div>
            <div className="bg-slate-950 p-2.5 rounded border border-slate-800 flex justify-between items-center">
              <span className="text-slate-400">25th Percentile (Adverse Drawdown)</span>
              <span className="text-amber-400 font-bold">{tq.monteCarloPercentiles.p25}%</span>
            </div>
            <div className="bg-slate-950 p-2.5 rounded border border-slate-800 flex justify-between items-center">
              <span className="text-slate-400">5th Percentile (Worst-Case Tail Event)</span>
              <span className="text-rose-400 font-bold">{tq.monteCarloPercentiles.p5}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Stress-Test Sensitivity Analysis Engine */}
      <div className="bg-slate-900/90 border border-indigo-500/30 rounded-xl p-5 space-y-5 shadow-2xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-3 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[10px] bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 font-bold uppercase flex items-center gap-1">
                <Sliders className="w-3 h-3 text-indigo-400" />
                STRESS-TEST SENSITIVITY ANALYSIS
              </span>
              <span className="text-slate-400 text-[11px]">
                Dynamic Market Volatility &amp; Jump Shocks &rarr; Ensemble Forecast Recalibration
              </span>
            </div>
            <h2 className="text-sm font-bold text-white mt-1 uppercase tracking-wide">
              Market Volatility Input Adjuster &amp; Multi-Model Forecast Sensitivity
            </h2>
          </div>

          {/* Quick Stress Regime Presets */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-slate-400 text-[10px] uppercase font-semibold">Stress Presets:</span>
            <button
              onClick={() => {
                setVolatilityMultiplier(1.0);
                setIvSkewShiftPct(0);
                setJumpIntensity(2.0);
                setCorrelationShock(0.0);
              }}
              className={`px-2 py-1 rounded text-[10px] font-mono border transition ${
                volatilityMultiplier === 1.0 && jumpIntensity === 2.0
                  ? 'bg-indigo-600 text-white border-indigo-400'
                  : 'bg-slate-800 text-slate-300 border-slate-700 hover:text-white'
              }`}
            >
              Baseline (1.0x)
            </button>
            <button
              onClick={() => {
                setVolatilityMultiplier(1.5);
                setIvSkewShiftPct(20);
                setJumpIntensity(3.8);
                setCorrelationShock(0.25);
              }}
              className={`px-2 py-1 rounded text-[10px] font-mono border transition ${
                volatilityMultiplier === 1.5
                  ? 'bg-indigo-600 text-white border-indigo-400'
                  : 'bg-slate-800 text-amber-300 border-slate-700 hover:text-white'
              }`}
            >
              Moderate Shock (1.5x)
            </button>
            <button
              onClick={() => {
                setVolatilityMultiplier(2.5);
                setIvSkewShiftPct(45);
                setJumpIntensity(6.5);
                setCorrelationShock(0.65);
              }}
              className={`px-2 py-1 rounded text-[10px] font-mono border transition ${
                volatilityMultiplier === 2.5
                  ? 'bg-rose-600 text-white border-rose-400'
                  : 'bg-slate-800 text-rose-300 border-slate-700 hover:text-white'
              }`}
            >
              Black Swan Flash Crash (2.5x)
            </button>
            <button
              onClick={() => {
                setVolatilityMultiplier(0.7);
                setIvSkewShiftPct(-15);
                setJumpIntensity(0.8);
                setCorrelationShock(-0.15);
              }}
              className={`px-2 py-1 rounded text-[10px] font-mono border transition ${
                volatilityMultiplier === 0.7
                  ? 'bg-cyan-600 text-white border-cyan-400'
                  : 'bg-slate-800 text-cyan-300 border-slate-700 hover:text-white'
              }`}
            >
              Compressed Calm (0.7x)
            </button>
          </div>
        </div>

        {/* 4 Interactive Input Sliders */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Volatility Multiplier */}
          <div className="bg-slate-950 p-3.5 rounded-lg border border-slate-800 space-y-2">
            <div className="flex justify-between items-center text-[11px]">
              <span className="text-slate-300 font-semibold">1. Volatility Shock (&sigma; Mult)</span>
              <span className="font-mono font-bold text-indigo-400">{volatilityMultiplier.toFixed(1)}x</span>
            </div>
            <input
              type="range"
              min="0.5"
              max="3.0"
              step="0.1"
              value={volatilityMultiplier}
              onChange={(e) => setVolatilityMultiplier(parseFloat(e.target.value))}
              className="w-full accent-indigo-500 cursor-pointer"
            />
            <div className="flex justify-between text-[9px] text-slate-500 font-mono">
              <span>0.5x Calm</span>
              <span>1.0x Normal</span>
              <span>3.0x Crisis</span>
            </div>
          </div>

          {/* IV Skew Shift */}
          <div className="bg-slate-950 p-3.5 rounded-lg border border-slate-800 space-y-2">
            <div className="flex justify-between items-center text-[11px]">
              <span className="text-slate-300 font-semibold">2. IV Surface Shift (&Delta;IV)</span>
              <span className={`font-mono font-bold ${ivSkewShiftPct > 0 ? 'text-amber-400' : 'text-slate-300'}`}>
                {ivSkewShiftPct > 0 ? `+${ivSkewShiftPct}%` : `${ivSkewShiftPct}%`}
              </span>
            </div>
            <input
              type="range"
              min="-20"
              max="50"
              step="5"
              value={ivSkewShiftPct}
              onChange={(e) => setIvSkewShiftPct(parseInt(e.target.value))}
              className="w-full accent-amber-500 cursor-pointer"
            />
            <div className="flex justify-between text-[9px] text-slate-500 font-mono">
              <span>-20% Crush</span>
              <span>0% Flat</span>
              <span>+50% Spike</span>
            </div>
          </div>

          {/* Jump Arrival Intensity */}
          <div className="bg-slate-950 p-3.5 rounded-lg border border-slate-800 space-y-2">
            <div className="flex justify-between items-center text-[11px]">
              <span className="text-slate-300 font-semibold">3. Merton Jump Rate (&lambda;)</span>
              <span className="font-mono font-bold text-rose-400">{jumpIntensity.toFixed(1)}/yr</span>
            </div>
            <input
              type="range"
              min="0.5"
              max="8.0"
              step="0.5"
              value={jumpIntensity}
              onChange={(e) => setJumpIntensity(parseFloat(e.target.value))}
              className="w-full accent-rose-500 cursor-pointer"
            />
            <div className="flex justify-between text-[9px] text-slate-500 font-mono">
              <span>0.5 Rare</span>
              <span>2.0 Typical</span>
              <span>8.0 Black Swan</span>
            </div>
          </div>

          {/* Correlation Shock */}
          <div className="bg-slate-950 p-3.5 rounded-lg border border-slate-800 space-y-2">
            <div className="flex justify-between items-center text-[11px]">
              <span className="text-slate-300 font-semibold">4. Contagion Shock (&Delta;&rho;)</span>
              <span className={`font-mono font-bold ${correlationShock > 0 ? 'text-purple-400' : 'text-slate-300'}`}>
                {correlationShock > 0 ? `+${correlationShock.toFixed(2)}` : correlationShock.toFixed(2)}
              </span>
            </div>
            <input
              type="range"
              min="-0.20"
              max="0.80"
              step="0.05"
              value={correlationShock}
              onChange={(e) => setCorrelationShock(parseFloat(e.target.value))}
              className="w-full accent-purple-500 cursor-pointer"
            />
            <div className="flex justify-between text-[9px] text-slate-500 font-mono">
              <span>-0.20 Ortho</span>
              <span>0.00 Base</span>
              <span>+0.80 Panic</span>
            </div>
          </div>
        </div>

        {/* Dynamic Impact on Current Ensemble Forecast */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {/* 1. Ensemble Forecast Return */}
          <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1">
            <span className="text-slate-500 uppercase text-[10px]">Stressed Ensemble Return</span>
            <div className="flex items-baseline gap-2">
              <span className={`text-base font-bold font-mono ${stressedForecastReturn > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {stressedForecastReturn > 0 ? `+${stressedForecastReturn}%` : `${stressedForecastReturn}%`}
              </span>
              <span className="text-[10px] text-slate-500 font-mono">
                (Base: +{baselineEnsembleReturn}%)
              </span>
            </div>
            <div className="text-[10px] text-slate-400">
              Shift: <span className={stressedForecastReturn >= baselineEnsembleReturn ? 'text-emerald-400' : 'text-rose-400 font-bold'}>
                {(stressedForecastReturn - baselineEnsembleReturn).toFixed(2)}%
              </span>
            </div>
          </div>

          {/* 2. Calibrated Win Probability */}
          <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1">
            <span className="text-slate-500 uppercase text-[10px]">Stressed Win Probability</span>
            <div className="flex items-baseline gap-2">
              <span className={`text-base font-bold font-mono ${stressedWinProbability >= 50 ? 'text-cyan-400' : 'text-amber-400'}`}>
                {stressedWinProbability}%
              </span>
              <span className="text-[10px] text-slate-500 font-mono">
                (Base: {candidate.calibratedWinProbability}%)
              </span>
            </div>
            <div className="text-[10px] text-slate-400">
              Shift: <span className={stressedWinProbability >= candidate.calibratedWinProbability ? 'text-emerald-400' : 'text-rose-400 font-bold'}>
                {stressedWinProbability - candidate.calibratedWinProbability}%
              </span>
            </div>
          </div>

          {/* 3. Stressed 99% 1-Day VaR */}
          <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1">
            <span className="text-slate-500 uppercase text-[10px]">Stressed 99% VaR (1-Day)</span>
            <div className="flex items-baseline gap-2">
              <span className="text-base font-bold font-mono text-rose-400">
                -{stressedVaR99}%
              </span>
              <span className="text-[10px] text-slate-500 font-mono">
                (Base: {tq.valueAtRisk99Pct}%)
              </span>
            </div>
            <div className="text-[10px] text-slate-400">
              Impact: <span className="text-rose-400 font-bold">+{(stressedVaR99 - Math.abs(tq.valueAtRisk99Pct)).toFixed(2)}% tail loss</span>
            </div>
          </div>

          {/* 4. Expected Shortfall (CVaR 95%) */}
          <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1">
            <span className="text-slate-500 uppercase text-[10px]">Stressed CVaR (Tail Risk)</span>
            <div className="flex items-baseline gap-2">
              <span className="text-base font-bold font-mono text-rose-300">
                -{stressedCVaR95}%
              </span>
            </div>
            <div className="text-[10px] text-slate-400">
              Conditional tail expectation
            </div>
          </div>

          {/* 5. Recommended Quarter-Kelly Sizing */}
          <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1">
            <span className="text-slate-500 uppercase text-[10px]">Stressed Sizing (Kelly)</span>
            <div className="flex items-baseline gap-2">
              <span className={`text-base font-bold font-mono ${stressedQuarterKellyPct > 0 ? 'text-amber-400' : 'text-rose-400'}`}>
                {stressedQuarterKellyPct}%
              </span>
            </div>
            <div className="text-[10px] text-slate-400">
              {stressedQuarterKellyPct <= 0 ? 'VETO: Edge negative' : 'Quarter-Kelly ceiling'}
            </div>
          </div>
        </div>

        {/* Breakdown by Individual Ensemble Model Forecast */}
        <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-slate-300 font-semibold text-[11px] uppercase tracking-wide">
              Impact by Individual Model in Ensemble ({ensembleList.length} Models)
            </span>
            <span className="text-[10px] text-slate-500 font-mono">
              Non-linear volatility response applied
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 text-[11px]">
            {ensembleList.map((model: any, idx: number) => {
              // Individual model sensitivity response
              const isVolModel = model.family.includes('GARCH') || model.family.includes('Vol');
              const isNeural = model.family.includes('Neural') || model.family.includes('Boosting');
              const modelVolSensitivity = isVolModel ? 0.2 : isNeural ? 0.55 : 0.38;
              const stressedReturn = +(
                model.forecastReturn * (1 - (volatilityMultiplier - 1) * modelVolSensitivity) -
                (jumpIntensity - 2.0) * 0.4
              ).toFixed(2);
              const stressedConf = Math.max(
                10,
                Math.min(
                  98,
                  Math.round(
                    model.confidenceScore -
                      (volatilityMultiplier - 1) * (isVolModel ? -5 : 18) -
                      (jumpIntensity - 2.0) * 4
                  )
                )
              );

              return (
                <div key={idx} className="p-2.5 bg-slate-900 rounded border border-slate-800 flex flex-col justify-between">
                  <div className="flex items-start justify-between gap-1">
                    <span className="font-semibold text-slate-200 truncate">{model.name}</span>
                    <span className="text-[9px] font-mono px-1 py-0.5 rounded bg-slate-800 text-slate-400 flex-shrink-0">
                      {model.family.split('&')[0]}
                    </span>
                  </div>
                  
                  <div className="mt-2 pt-1.5 border-t border-slate-800/80 flex items-center justify-between text-[10px] font-mono">
                    <div>
                      <span className="text-slate-400">Forecast: </span>
                      <strong className={stressedReturn > 0 ? 'text-emerald-400' : 'text-rose-400'}>
                        {stressedReturn > 0 ? `+${stressedReturn}%` : `${stressedReturn}%`}
                      </strong>
                      <span className="text-slate-600 text-[9px] ml-1">({model.forecastReturn}%)</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Conf: </span>
                      <strong className="text-cyan-400">{stressedConf}%</strong>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Downside Volatility, Gap Risk & Explicit Invalidation Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Downside & Gap Risk Metrics (6 cols) */}
        <div className="lg:col-span-6 bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              <h2 className="text-sm font-bold text-white uppercase tracking-wide">
                Downside Volatility &amp; Gap Risk Analysis
              </h2>
            </div>
            <span className="text-slate-400 text-[11px]">Extreme Value Modeling</span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-[11px]">
            <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
              <span className="text-slate-500 uppercase text-[10px]">Gap Risk Probability</span>
              <div className="text-sm font-bold text-amber-400 mt-0.5">
                {tq.gapRiskProbabilityPct}%
              </div>
              <p className="text-[10px] text-slate-500">Overnight / weekend jump</p>
            </div>

            <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
              <span className="text-slate-500 uppercase text-[10px]">Overnight Jump Loss</span>
              <div className="text-sm font-bold text-rose-400 mt-0.5">
                {tq.overnightJumpLossPct}%
              </div>
              <p className="text-[10px] text-slate-500">Discontinuous gap magnitude</p>
            </div>

            <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
              <span className="text-slate-500 uppercase text-[10px]">99% 1-Day VaR</span>
              <div className="text-sm font-bold text-rose-400 mt-0.5">
                {tq.valueAtRisk99Pct}%
              </div>
              <p className="text-[10px] text-slate-500">Parametric Value at Risk</p>
            </div>

            <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
              <span className="text-slate-500 uppercase text-[10px]">Max Adverse Excursion (MAE)</span>
              <div className="text-sm font-bold text-amber-300 mt-0.5">
                {tq.maximumAdverseExcursionPct}%
              </div>
              <p className="text-[10px] text-slate-500">Historical intrabar heat</p>
            </div>
          </div>
        </div>

        {/* Explicit Invalidation Conditions (6 cols) */}
        <div className="lg:col-span-6 bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-400" />
              <h2 className="text-sm font-bold text-white uppercase tracking-wide">
                Strict Structural Invalidation Mandates
              </h2>
            </div>
            <span className="text-rose-400 text-[11px] font-bold">Automatic Kill Switches</span>
          </div>

          <div className="space-y-2 text-[11px]">
            <div className="bg-rose-950/30 border border-rose-900/40 p-2.5 rounded flex items-start gap-2 text-rose-200">
              <span className="font-bold text-rose-400">1. Price Level:</span>
              <span>Candle close below structural invalidation level: <strong>${tq.invalidationLevels.priceLevel}</strong>.</span>
            </div>

            <div className="bg-slate-950 p-2.5 rounded border border-slate-800 flex items-start gap-2 text-slate-300">
              <span className="font-bold text-cyan-400">2. Time Stop:</span>
              <span>Failure to expand within <strong>{tq.invalidationLevels.timeStopBars} sessions</strong> triggers immediate capital release.</span>
            </div>

            <div className="bg-slate-950 p-2.5 rounded border border-slate-800 flex items-start gap-2 text-slate-300">
              <span className="font-bold text-amber-400">3. Volume Decay:</span>
              <span>RVOL falling below <strong>{tq.invalidationLevels.volumeDropThreshold}x</strong> during breakout attempt flags institutional withdrawal.</span>
            </div>

            <div className="bg-slate-950 p-2.5 rounded border border-slate-800 flex items-start gap-2 text-slate-300">
              <span className="font-bold text-indigo-400">4. Benchmark Breakdown:</span>
              <span>{tq.invalidationLevels.benchmarkBreakCondition}.</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigateToTab('analyst')}
            className="w-full mt-2 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold transition flex items-center justify-center gap-1.5 shadow-md shadow-indigo-600/30"
          >
            <span>Stress-Test with Adversarial AI &rarr;</span>
          </button>
        </div>
      </div>

      {/* Features 13 & 14: Tail-Hedge Collar & Sequence-of-Returns Ruin Matrix */}
      <TailHedgeAndRuinPanel candidate={candidate} simulatedOrderSize={simulatedOrderSize} />
    </div>
  );
};

const TailHedgeAndRuinPanel: React.FC<{ candidate: OpportunityCandidate; simulatedOrderSize: number }> = ({
  candidate,
  simulatedOrderSize,
}) => {
  const [hedgeRatioPct, setHedgeRatioPct] = useState<number>(60);
  const [assetBeta, setAssetBeta] = useState<number>(candidate.assetClass === 'CRYPTO' ? 1.85 : candidate.assetClass === 'COMMODITY' ? 0.45 : 1.45);
  const spySpot = 586;

  const betaAdjustedExposure = simulatedOrderSize * assetBeta;
  const hedgeNotional = (betaAdjustedExposure * hedgeRatioPct) / 100;
  const spySharesShort = hedgeNotional / spySpot;
  const spyPutContracts = Math.max(1, Math.round(hedgeNotional / (spySpot * 100 * 0.45)));
  const estimatedCollarCarryBps = Math.round(hedgeRatioPct * 0.85);

  const riskLevels = [0.5, 1.0, 1.5, 2.0, 3.0];
  const winProb = candidate.calibratedWinProbability / 100;
  const payoffR = candidate.netRewardToRiskRatio;

  const computeDrawdownProb = (riskPct: number, ddTarget: number) => {
    const edge = winProb * payoffR - (1 - winProb);
    if (edge <= 0) return 99.9;
    const steps = ddTarget / riskPct;
    const base = Math.max(0.01, (1 - edge) / (1 + edge));
    return Math.min(99.9, +(Math.pow(base, steps * 0.65) * 100).toFixed(1));
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Feature 13: Tail-Hedge Index Collar & Beta Neutralization */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <h3 className="text-sm font-bold text-white uppercase">
            Tail-Hedge Index Collar &amp; Beta Neutralizer
          </h3>
          <span className="text-[11px] text-cyan-300 tabular-nums">
            Notional: ${simulatedOrderSize.toLocaleString()}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-[10px] text-slate-400 uppercase block mb-1">
              Target Hedge Ratio ({hedgeRatioPct}%)
            </label>
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={hedgeRatioPct}
              onChange={(e) => setHedgeRatioPct(Number(e.target.value))}
              className="w-full accent-cyan-500 cursor-pointer"
            />
          </div>
          <div>
            <label className="text-[10px] text-slate-400 uppercase block mb-1">
              Beta vs Benchmark ({assetBeta.toFixed(2)})
            </label>
            <input
              type="range"
              min="0.2"
              max="3.0"
              step="0.05"
              value={assetBeta}
              onChange={(e) => setAssetBeta(Number(e.target.value))}
              className="w-full accent-amber-500 cursor-pointer"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="bg-slate-950 border border-slate-800 rounded-lg p-3">
            <div className="text-[10px] text-slate-400 uppercase">Beta Exposure</div>
            <div className="text-sm font-bold text-white mt-0.5 tabular-nums">
              ${betaAdjustedExposure.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </div>
          </div>
          <div className="bg-slate-950 border border-slate-800 rounded-lg p-3">
            <div className="text-[10px] text-slate-400 uppercase">SPY Short Delta</div>
            <div className="text-sm font-bold text-cyan-300 mt-0.5 tabular-nums">
              -{spySharesShort.toFixed(1)} sh
            </div>
          </div>
          <div className="bg-slate-950 border border-slate-800 rounded-lg p-3">
            <div className="text-[10px] text-slate-400 uppercase">OTM Puts / Carry</div>
            <div className="text-sm font-bold text-amber-300 mt-0.5 tabular-nums">
              {spyPutContracts} cts / -{estimatedCollarCarryBps}b
            </div>
          </div>
        </div>
      </div>

      {/* Feature 14: Sequence-of-Returns & Drawdown Ruin Matrix */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <h3 className="text-sm font-bold text-white uppercase">
            Drawdown Recovery &amp; Ruin Probability Matrix
          </h3>
          <span className="text-[11px] text-slate-400 tabular-nums">
            Win {(winProb * 100).toFixed(0)}% &middot; {payoffR.toFixed(2)}R
          </span>
        </div>

        <table className="w-full text-left border-collapse text-[11px]">
          <thead>
            <tr className="text-slate-400 border-b border-slate-800">
              <th className="py-1.5">Risk / Trade</th>
              <th className="py-1.5 text-right">P(-15% DD)</th>
              <th className="py-1.5 text-right">P(-25% DD)</th>
              <th className="py-1.5 text-right">P(-40% Ruin)</th>
              <th className="py-1.5 text-right">Recovery Needed</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 tabular-nums">
            {riskLevels.map((r) => {
              const p15 = computeDrawdownProb(r, 15);
              const p25 = computeDrawdownProb(r, 25);
              const p40 = computeDrawdownProb(r, 40);
              return (
                <tr key={r}>
                  <td className="py-1.5 text-slate-200 font-bold">{r.toFixed(1)}% Risk</td>
                  <td className="py-1.5 text-right text-amber-300">{p15}%</td>
                  <td className="py-1.5 text-right text-rose-400">{p25}%</td>
                  <td className="py-1.5 text-right text-rose-300 font-bold">{p40}%</td>
                  <td className="py-1.5 text-right text-cyan-300">+{(r * 8.5).toFixed(1)}% eq</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
