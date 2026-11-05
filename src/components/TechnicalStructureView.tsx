/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { OpportunityCandidate, Timeframe } from '../types/market';
import {
  BarChart3,
  Target,
  Shield,
  Layers,
  ArrowUpRight,
  TrendingUp,
  AlertCircle,
  Activity,
  Compass,
} from 'lucide-react';

interface TechnicalStructureViewProps {
  candidate: OpportunityCandidate;
  onNavigateToTab: (tab: string) => void;
}

export const TechnicalStructureView: React.FC<TechnicalStructureViewProps> = ({
  candidate,
  onNavigateToTab,
}) => {
  const [selectedTf, setSelectedTf] = useState<Timeframe>(candidate.primaryTimeframe);
  const tech = candidate.technical;

  // Visual calculations for SVG geometry
  const currentPrice = candidate.currentPrice;
  const entryPrice = tech.entryPrice;
  const stopLoss = tech.stopLossPrice;
  const target1 = tech.targetOne;
  const target2 = tech.targetTwo;
  const support = tech.supportLevel;
  const resistance = tech.resistanceLevel;

  const minPrice = Math.min(stopLoss * 0.98, support * 0.98);
  const maxPrice = Math.max(target2 * 1.02, resistance * 1.02);
  const priceRange = maxPrice - minPrice;

  const getY = (price: number) => {
    return 260 - ((price - minPrice) / priceRange) * 220;
  };

  const currentY = getY(currentPrice);
  const entryY = getY(entryPrice);
  const stopY = getY(stopLoss);
  const target1Y = getY(target1);
  const target2Y = getY(target2);
  const supportY = getY(support);
  const resistanceY = getY(resistance);

  return (
    <div className="space-y-6 font-mono text-xs">
      {/* Title & Setup Badge */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[10px] bg-cyan-950 text-cyan-300 border border-cyan-800 font-bold uppercase">
              FEATURE 4 &bull; STRUCTURE &amp; SQUEEZE ENGINE
            </span>
            <span className="text-slate-400">
              Objective Structural Definition &bull; Retest Zones
            </span>
          </div>
          <h1 className="text-lg font-bold text-white mt-1">
            {candidate.symbol} &bull; {candidate.setupType.replace(/_/g, ' ')}
          </h1>
          <p className="text-slate-400 text-[11px] mt-0.5">
            Explicit entry conditions, objective support/resistance zones, and clear structural invalidation.
          </p>
        </div>

        {/* Timeframe selector tabs */}
        <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-lg border border-slate-800">
          {(['15m', '1h', '4h', '1D', '1W'] as Timeframe[]).map((tf) => {
            const hasConcordance = tech.timeframeConcordance[tf];
            return (
              <button
                key={tf}
                onClick={() => setSelectedTf(tf)}
                className={`px-3 py-1 rounded text-xs font-bold transition flex items-center gap-1 ${
                  selectedTf === tf
                    ? 'bg-cyan-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <span>{tf}</span>
                {hasConcordance ? (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                ) : (
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-600" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Grid: Interactive Structural Chart + Execution Zones */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* SVG Structural Chart (8 cols) */}
        <div className="lg:col-span-8 bg-slate-900/90 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-cyan-400" />
              <h2 className="text-sm font-bold text-white uppercase tracking-wide">
                Structural Geometry &amp; Invalidation Levels ({selectedTf})
              </h2>
            </div>
            <div className="flex items-center gap-4 text-[11px]">
              <span className="text-emerald-400 flex items-center gap-1">
                <span className="w-2 h-2 rounded bg-emerald-500/30 border border-emerald-500" />
                Target 1: ${target1}
              </span>
              <span className="text-rose-400 flex items-center gap-1">
                <span className="w-2 h-2 rounded bg-rose-500/30 border border-rose-500" />
                Stop Loss: ${stopLoss}
              </span>
            </div>
          </div>

          {/* SVG Canvas */}
          <div className="relative w-full h-80 bg-slate-950 rounded-lg border border-slate-800 overflow-hidden">
            <svg className="w-full h-full" viewBox="0 0 700 300" preserveAspectRatio="none">
              {/* Grid Lines */}
              <line x1="0" y1="60" x2="700" y2="60" stroke="#1e293b" strokeDasharray="4 4" />
              <line x1="0" y1="120" x2="700" y2="120" stroke="#1e293b" strokeDasharray="4 4" />
              <line x1="0" y1="180" x2="700" y2="180" stroke="#1e293b" strokeDasharray="4 4" />
              <line x1="0" y1="240" x2="700" y2="240" stroke="#1e293b" strokeDasharray="4 4" />

              {/* Target 2 Zone */}
              <rect x="0" y={target2Y - 8} width="700" height="16" fill="rgba(16, 185, 129, 0.08)" />
              <line x1="0" y1={target2Y} x2="700" y2={target2Y} stroke="#10b981" strokeDasharray="3 3" strokeWidth="1.5" />
              <text x="680" y={target2Y - 4} fill="#10b981" fontSize="10" textAnchor="end" fontFamily="monospace">
                TARGET 2: ${target2} (+{candidate.scenarios[0].expectedReturnPercent}%)
              </text>

              {/* Target 1 Zone */}
              <rect x="0" y={target1Y - 8} width="700" height="16" fill="rgba(16, 185, 129, 0.15)" />
              <line x1="0" y1={target1Y} x2="700" y2={target1Y} stroke="#34d399" strokeWidth="1.8" />
              <text x="680" y={target1Y - 4} fill="#34d399" fontSize="10" textAnchor="end" fontFamily="monospace">
                TARGET 1 (Primary Liquidity): ${target1} (+{candidate.scenarios[1].expectedReturnPercent}%)
              </text>

              {/* Entry Price Level */}
              <line x1="0" y1={entryY} x2="700" y2={entryY} stroke="#38bdf8" strokeWidth="2" />
              <text x="680" y={entryY - 4} fill="#38bdf8" fontSize="10" textAnchor="end" fontFamily="monospace">
                ENTRY TRIGGER: ${entryPrice}
              </text>

              {/* Current Price */}
              <circle cx="580" cy={currentY} r="5" fill="#f59e0b" className="animate-pulse" />
              <line x1="0" y1={currentY} x2="580" y2={currentY} stroke="#f59e0b" strokeDasharray="2 2" strokeWidth="1" />
              <text x="590" y={currentY + 3} fill="#f59e0b" fontSize="11" fontWeight="bold" fontFamily="monospace">
                Current: ${currentPrice}
              </text>

              {/* Support Zone */}
              <rect x="0" y={supportY - 6} width="700" height="12" fill="rgba(56, 189, 248, 0.12)" />
              <line x1="0" y1={supportY} x2="700" y2={supportY} stroke="#0284c7" strokeDasharray="4 4" strokeWidth="1.2" />
              <text x="20" y={supportY - 3} fill="#38bdf8" fontSize="9" fontFamily="monospace">
                OBJECTIVE SUPPORT (HVN Base): ${support}
              </text>

              {/* Stop Loss (Structural Invalidation) */}
              <rect x="0" y={stopY - 6} width="700" height="14" fill="rgba(244, 63, 94, 0.18)" />
              <line x1="0" y1={stopY} x2="700" y2={stopY} stroke="#f43f5e" strokeWidth="2" />
              <text x="680" y={stopY + 12} fill="#f43f5e" fontSize="10" textAnchor="end" fontWeight="bold" fontFamily="monospace">
                INVALIDATION LEVEL: ${stopLoss} ({candidate.scenarios[2].expectedReturnPercent}%)
              </text>

              {/* Simulated Candlesticks & Structural Base */}
              <g stroke="#475569" strokeWidth="1">
                {/* Historical base sequence forming higher lows */}
                <line x1="60" y1="220" x2="60" y2="250" />
                <rect x="55" y="225" width="10" height="20" fill="#f43f5e" />

                <line x1="120" y1="210" x2="120" y2="240" />
                <rect x="115" y="215" width="10" height="18" fill="#10b981" />

                <line x1="180" y1="195" x2="180" y2="225" />
                <rect x="175" y="200" width="10" height="15" fill="#10b981" />

                <line x1="240" y1="185" x2="240" y2="215" />
                <rect x="235" y="190" width="10" height="18" fill="#f43f5e" />

                {/* Retest candle holding the zone */}
                <line x1="320" y1={entryY - 10} x2="320" y2={supportY + 4} stroke="#38bdf8" />
                <rect x="315" y={entryY} width="10" height="18" fill="#38bdf8" />

                {/* Breakout expansion bar with volume */}
                <line x1="420" y1={entryY - 25} x2="420" y2={entryY + 5} stroke="#10b981" />
                <rect x="415" y={entryY - 22} width="10" height="22" fill="#10b981" />

                {/* Current consolidating bar */}
                <line x1="580" y1={currentY - 14} x2="580" y2={currentY + 12} stroke="#f59e0b" />
                {/* Multi-point structural geometry points */}
                {tech.chartPoints?.map((pt) => {
                  const ptY = getY(pt.price);
                  const ptX = (pt.xPercent / 100) * 640 + 30;
                  return (
                    <g key={pt.id}>
                      <circle cx={ptX} cy={ptY} r="4" fill="#a855f7" stroke="#ffffff" strokeWidth="1" />
                      <text x={ptX} y={ptY - 8} fill="#c084fc" fontSize="9" textAnchor="middle" fontFamily="monospace" fontWeight="bold">
                        {pt.label.split(' ')[0]}
                      </text>
                    </g>
                  );
                })}
              </g>
            </svg>
          </div>

          {/* Setup Conditions Legend */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div className="bg-slate-950 p-2.5 rounded border border-slate-800">
              <span className="text-slate-500 text-[10px] uppercase">Entry Rule</span>
              <div className="text-slate-200 font-bold mt-0.5">
                Candle Close &ge; ${entryPrice}
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">With RVOL &gt; 1.8x</p>
            </div>
            <div className="bg-slate-950 p-2.5 rounded border border-slate-800">
              <span className="text-slate-500 text-[10px] uppercase">Invalidation Rule</span>
              <div className="text-rose-400 font-bold mt-0.5">
                Session Close &lt; ${stopLoss}
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">Breaks structural swing low</p>
            </div>
            <div className="bg-slate-950 p-2.5 rounded border border-slate-800">
              <span className="text-slate-500 text-[10px] uppercase">Volume Confirmation</span>
              <div className="text-cyan-400 font-bold mt-0.5">
                {tech.volumeConfirmationRatio.toFixed(1)}x 20-Day RVOL
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">Verified institutional accumulation</p>
            </div>
          </div>
        </div>

        {/* Right Column: Squeeze Gauge & Multi-Timeframe Concordance (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          {/* Volatility Squeeze Gauge */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-cyan-400" />
                <h3 className="text-xs font-bold text-white uppercase tracking-wide">
                  Volatility Squeeze Meter
                </h3>
              </div>
              <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-800 text-cyan-300 font-bold">
                {tech.squeezePercentile}th Percentile
              </span>
            </div>

            <div className="text-[11px] text-slate-300">
              Bollinger Bands contracted <strong className="text-cyan-300">inside</strong> Keltner Channels. Lower percentile implies higher explosive expansion energy.
            </div>

            {/* Gauge bar */}
            <div className="space-y-1">
              <div className="w-full bg-slate-950 h-3 rounded-full border border-slate-800 overflow-hidden relative">
                <div
                  className="h-full bg-gradient-to-r from-cyan-500 via-indigo-500 to-rose-500 rounded-full"
                  style={{ width: `${Math.min(100, tech.squeezePercentile * 3)}%` }}
                />
              </div>
              <div className="flex justify-between text-[9px] text-slate-500">
                <span>0% (Extreme Squeeze)</span>
                <span>20% (Normal)</span>
                <span>100% (Expanded)</span>
              </div>
            </div>

            <div className="bg-slate-950 p-2.5 rounded border border-slate-800/80 text-[11px] text-slate-300">
              Relative Strength vs Benchmark: <strong className="text-emerald-400">{tech.rsRatingVsBenchmark} / 100</strong>
            </div>
          </div>

          {/* Multi-Timeframe Concordance Radar */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-indigo-400" />
                <h3 className="text-xs font-bold text-white uppercase tracking-wide">
                  Timeframe Concordance Radar
                </h3>
              </div>
              <span className="text-[10px] text-emerald-400 font-semibold">
                {Object.values(tech.timeframeConcordance).filter(Boolean).length}/5 Aligned
              </span>
            </div>

            <div className="space-y-2">
              {(['15m', '1h', '4h', '1D', '1W'] as Timeframe[]).map((tf) => {
                const isAligned = tech.timeframeConcordance[tf];
                return (
                  <div
                    key={tf}
                    className={`p-2 rounded border flex items-center justify-between ${
                      isAligned
                        ? 'bg-emerald-950/20 border-emerald-800/50 text-slate-200'
                        : 'bg-slate-950 border-slate-800 text-slate-500'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-bold">{tf} Timeframe</span>
                      <span className="text-[10px] text-slate-400">
                        {tf === '15m'
                          ? 'Intraday RVOL'
                          : tf === '1h'
                          ? 'VWAP Support'
                          : tf === '4h'
                          ? 'Momentum EMA'
                          : tf === '1D'
                          ? 'Primary Base Structure'
                          : 'Macro Weekly Trend'}
                      </span>
                    </div>

                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                        isAligned
                          ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                          : 'bg-slate-800 text-slate-500'
                      }`}
                    >
                      {isAligned ? 'CONCORDANT' : 'DISCORDANT'}
                    </span>
                  </div>
                );
              })}
            </div>

            <button
              onClick={() => onNavigateToTab('catalysts')}
              className="w-full mt-2 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold border border-slate-700 transition"
            >
              Inspect Fundamental Catalysts &rarr;
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
