/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Zap,
  Clock,
  TrendingDown,
  Gauge,
  Sliders,
  ShieldAlert,
  ArrowRight,
  Activity,
} from 'lucide-react';
import { OpportunityCandidate } from '../types/market.ts';
import {
  calculateAlphaDecayProfile,
  generateLatencySensitivityMatrix,
} from '../services/regulatoryWatchdog.ts';

interface AlphaDecayLatencyWidgetProps {
  candidate: OpportunityCandidate;
}

export const AlphaDecayLatencyWidget: React.FC<AlphaDecayLatencyWidgetProps> = ({ candidate }) => {
  // Alpha Decay State
  const [initialAlphaBps, setInitialAlphaBps] = useState<number>(85);
  const [halfLifeHours, setHalfLifeHours] = useState<number>(4.5);
  const [roundtripFrictionBps, setRoundtripFrictionBps] = useState<number>(
    Math.round((candidate.tradeQuality?.totalFrictionBps || 18) * 10) / 10
  );

  // Latency Simulator State
  const [testLatencyMs, setTestLatencyMs] = useState<number>(45);

  const decayProfile = calculateAlphaDecayProfile(
    initialAlphaBps,
    halfLifeHours,
    roundtripFrictionBps
  );

  const matrixCells = generateLatencySensitivityMatrix();

  // Calculate user-tested latency impact
  const testSlippageBps = Math.round(Math.sqrt(testLatencyMs / 20) * 2.2 * 10) / 10;
  const testAlphaRemainingPct = Math.max(5, Math.round(100 - (testSlippageBps / initialAlphaBps) * 100));

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 space-y-6 font-mono text-xs">
      {/* Title & Context */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[10px] bg-cyan-950 text-cyan-300 border border-cyan-800 font-bold uppercase flex items-center gap-1">
              <Zap className="w-3 h-3 text-cyan-400" />
              ALPHA DECAY &amp; LATENCY HEATMAP ENGINE
            </span>
            <span className="text-slate-400 text-[11px]">
              Holding Horizon Decay &bull; High-Frequency DMA Slippage Sensitivity Matrix
            </span>
          </div>
          <h2 className="text-base font-bold text-white mt-1">
            {candidate.symbol} Alpha Half-Life (t½) &amp; Execution Speed Erosion
          </h2>
          <p className="text-slate-400 text-[11px] mt-0.5">
            Model how rapidly quantitative edge decays over elapsed holding time, and stress-test Sharpe degradation across colocation and retail latency tiers.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-lg text-right">
            <div className="text-[10px] text-slate-500 uppercase">Alpha Half-Life (t½)</div>
            <div className="text-sm font-bold text-cyan-300">
              {halfLifeHours} Hours
            </div>
          </div>
          <div className="bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-lg text-right">
            <div className="text-[10px] text-slate-500 uppercase">Breakeven Horizon</div>
            <div className="text-sm font-bold text-emerald-400">
              {decayProfile.breakevenHoldingHours > 0 ? `${decayProfile.breakevenHoldingHours}h Max` : 'Zero Net Edge'}
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 1: Alpha Decay Curve & Controls */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-bold text-white uppercase tracking-wide">
              Alpha Half-Life Decay Curve: α(t) = α₀ · 2^(-t / t½)
            </h3>
          </div>
          <span className="text-[11px] text-slate-400">
            Decay Constant λ = {decayProfile.decayConstantLambda} h⁻¹
          </span>
        </div>

        {/* Sliders Control Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-950 p-3 rounded-lg border border-slate-800">
          <div className="space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="text-slate-400">Initial Edge (α₀):</span>
              <span className="text-cyan-300 font-bold">{initialAlphaBps} bps</span>
            </div>
            <input
              type="range"
              min="20"
              max="250"
              step="5"
              value={initialAlphaBps}
              onChange={(e) => setInitialAlphaBps(Number(e.target.value))}
              className="w-full accent-cyan-500 cursor-pointer"
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="text-slate-400">Alpha Half-Life (t½):</span>
              <span className="text-cyan-300 font-bold">{halfLifeHours} Hours</span>
            </div>
            <input
              type="range"
              min="0.5"
              max="24"
              step="0.5"
              value={halfLifeHours}
              onChange={(e) => setHalfLifeHours(Number(e.target.value))}
              className="w-full accent-cyan-500 cursor-pointer"
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="text-slate-400">Roundtrip Friction:</span>
              <span className="text-amber-400 font-bold">{roundtripFrictionBps} bps</span>
            </div>
            <input
              type="range"
              min="2"
              max="60"
              step="1"
              value={roundtripFrictionBps}
              onChange={(e) => setRoundtripFrictionBps(Number(e.target.value))}
              className="w-full accent-amber-500 cursor-pointer"
            />
          </div>
        </div>

        {/* Visual Decay Curve Table / Sparkline Bars */}
        <div className="bg-slate-950 rounded-xl p-4 border border-slate-800 space-y-3">
          <div className="text-[10px] text-slate-400 uppercase font-bold tracking-wider flex justify-between">
            <span>Holding Duration (Hours)</span>
            <span>Projected Gross Alpha vs Net Edge (after {roundtripFrictionBps} bps friction)</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-11 gap-2">
            {decayProfile.decayCurvePoints.map((pt) => {
              const isProfitable = pt.netAlphaBps > 0;
              const barHeightPct = Math.max(8, Math.min(100, (pt.grossAlphaBps / initialAlphaBps) * 100));

              return (
                <div
                  key={pt.hours}
                  className={`bg-slate-900/90 border rounded-lg p-2 flex flex-col justify-between text-center transition ${
                    isProfitable ? 'border-slate-800 hover:border-cyan-500/50' : 'border-rose-950/60 bg-rose-950/10'
                  }`}
                >
                  <div className="text-[10px] text-slate-400 font-bold">{pt.hours}h</div>
                  
                  {/* Visual Bar Indicator */}
                  <div className="h-14 w-full flex items-end justify-center my-1.5 bg-slate-950 rounded overflow-hidden p-1">
                    <div
                      className={`w-full rounded-t transition-all ${
                        isProfitable ? 'bg-cyan-500' : 'bg-rose-500/80'
                      }`}
                      style={{ height: `${barHeightPct}%` }}
                    />
                  </div>

                  <div className="space-y-0.5">
                    <div className="text-[11px] font-bold text-white">
                      +{pt.grossAlphaBps}b
                    </div>
                    <div
                      className={`text-[9px] font-bold ${
                        isProfitable ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {isProfitable ? `+${pt.netAlphaBps}b net` : `${pt.netAlphaBps}b net`}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-400 pt-1">
            <span>
              Edge drops below transaction costs after: <strong className="text-emerald-400">{decayProfile.breakevenHoldingHours} hours</strong>. Holding past this horizon produces negative expectancy.
            </span>
            <span className="text-slate-500">
              QuantForge Execution Rule: Force exit if target not met within 3 × t½ ({halfLifeHours * 3}h).
            </span>
          </div>
        </div>
      </div>

      {/* SECTION 2: Execution Latency Sensitivity Heatmap */}
      <div className="space-y-4 pt-2 border-t border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Gauge className="w-4 h-4 text-amber-400" />
            <h3 className="text-sm font-bold text-white uppercase tracking-wide">
              Execution Latency Sensitivity Heatmap Matrix
            </h3>
          </div>
          <span className="text-[11px] text-slate-400">
            Slippage Penalty (bps) &amp; Alpha Preserved (%) across Latency vs Volatility Regimes
          </span>
        </div>

        {/* Latency Matrix Grid */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse border border-slate-800">
            <thead>
              <tr className="bg-slate-950 text-slate-400 text-[10px] uppercase">
                <th className="p-2.5 border border-slate-800">Execution Speed Tier</th>
                <th className="p-2.5 border border-slate-800 text-center">Low Vol (ATR &lt; 1%)</th>
                <th className="p-2.5 border border-slate-800 text-center">Normal Vol (ATR 1.5%)</th>
                <th className="p-2.5 border border-slate-800 text-center">Breakout Vol (ATR 3.5%)</th>
                <th className="p-2.5 border border-slate-800 text-center">Liquidity Shock (ATR &gt; 5%)</th>
              </tr>
            </thead>
            <tbody>
              {['Co-located DMA (<1ms)', 'Inst. FIX API (5ms)', 'Direct Access (25ms)', 'Retail Broker (150ms)', 'REST Polling (500ms)', 'Delayed Feed (2,000ms)'].map((tierLabel) => {
                const tierCells = matrixCells.filter((c) => c.latencyLabel === tierLabel);
                return (
                  <tr key={tierLabel} className="border border-slate-800 hover:bg-slate-800/30">
                    <td className="p-2.5 border border-slate-800 font-bold text-slate-200 bg-slate-950/60 whitespace-nowrap">
                      {tierLabel}
                    </td>
                    {tierCells.map((cell) => {
                      const preserved = cell.alphaPreservedPct;
                      // Dynamic background color from green to red based on preserved alpha
                      const bgClass =
                        preserved >= 85
                          ? 'bg-emerald-950/60 text-emerald-300'
                          : preserved >= 65
                          ? 'bg-cyan-950/60 text-cyan-300'
                          : preserved >= 45
                          ? 'bg-amber-950/60 text-amber-300'
                          : 'bg-rose-950/70 text-rose-300';

                      return (
                        <td
                          key={cell.volatilityRegime}
                          className={`p-2.5 border border-slate-800 text-center ${bgClass}`}
                        >
                          <div className="font-bold text-xs">
                            {cell.slippagePenaltyBps} bps slip
                          </div>
                          <div className="text-[10px] opacity-80 mt-0.5">
                            {cell.alphaPreservedPct}% preserved ({cell.sharpeDegradationPct}% Sharpe drop)
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Interactive Custom Latency Tester */}
        <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1 flex-1">
            <div className="flex justify-between items-center text-[11px]">
              <span className="text-slate-400 font-bold">Simulate Custom Order Latency Delay:</span>
              <span className="text-cyan-300 font-bold">{testLatencyMs} ms</span>
            </div>
            <input
              type="range"
              min="1"
              max="1500"
              step="5"
              value={testLatencyMs}
              onChange={(e) => setTestLatencyMs(Number(e.target.value))}
              className="w-full accent-cyan-500 cursor-pointer"
            />
            <div className="text-[10px] text-slate-500">
              Drag to evaluate how direct fiber vs internet routing degrades your Sharpe ratio.
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-lg text-right">
              <div className="text-[10px] text-slate-500 uppercase">Latency Slippage</div>
              <div className="text-xs font-bold text-rose-400">
                +{testSlippageBps} bps
              </div>
            </div>
            <div className="bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-lg text-right">
              <div className="text-[10px] text-slate-500 uppercase">Alpha Preserved</div>
              <div className="text-xs font-bold text-emerald-400">
                {testAlphaRemainingPct}%
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
