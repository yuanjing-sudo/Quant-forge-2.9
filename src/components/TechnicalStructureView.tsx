/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { OpportunityCandidate, Timeframe } from '../types/market';
import {
  BarChart3,
  Layers,
  Compass,
  Calculator,
  Target,
  Activity,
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

  // Feature 6 state: Pivot Point Mode
  const [pivotMode, setPivotMode] = useState<'STANDARD' | 'FIBONACCI' | 'CAMARILLA'>('FIBONACCI');
  // Feature 7 state: ATR Chandelier Multiplier
  const [atrMultiplier, setAtrMultiplier] = useState<number>(2.5);
  // Feature 8 state: Position Risk Sizer
  const [accountEquity, setAccountEquity] = useState<number>(100000);
  const [riskPct, setRiskPct] = useState<number>(1.0);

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
  const priceRange = Math.max(0.0001, maxPrice - minPrice);

  const getY = (price: number) => {
    return 260 - ((price - minPrice) / priceRange) * 220;
  };

  const currentY = getY(currentPrice);
  const entryY = getY(entryPrice);
  const stopY = getY(stopLoss);
  const target1Y = getY(target1);
  const target2Y = getY(target2);
  const supportY = getY(support);

  // Feature 5: Auto Fibonacci Retracement & Extension Levels anchored to Support -> Resistance/Target
  const fibLevels = useMemo(() => {
    const low = Math.min(support, stopLoss);
    const high = Math.max(resistance, currentPrice * 1.04);
    const span = Math.max(0.0001, high - low);
    const ratios = [
      { ratio: 0.236, label: '23.6% Shallow Retrace' },
      { ratio: 0.382, label: '38.2% Impulse Pullback' },
      { ratio: 0.5, label: '50.0% Equilibrium Mid' },
      { ratio: 0.618, label: '61.8% Golden Pocket' },
      { ratio: 0.786, label: '78.6% Deep Retrace' },
      { ratio: 1.272, label: '127.2% Extension T1' },
      { ratio: 1.618, label: '161.8% Golden Extension' },
    ];
    return ratios.map((r) => {
      const levelPrice = r.ratio <= 1 ? high - span * r.ratio : low + span * r.ratio;
      const distPct = ((levelPrice - currentPrice) / currentPrice) * 100;
      return { ...r, price: levelPrice, distPct };
    });
  }, [support, stopLoss, resistance, currentPrice]);

  // Feature 6: Session Pivot Points Calculator
  const pivotLevels = useMemo(() => {
    const candles = candidate.candles || [];
    const lastBar = candles[candles.length - 1];
    const H = lastBar ? Math.max(lastBar.high, resistance) : resistance;
    const L = lastBar ? Math.min(lastBar.low, support) : support;
    const C = currentPrice;
    const range = Math.max(0.0001, H - L);
    const PP = (H + L + C) / 3;

    if (pivotMode === 'STANDARD') {
      return [
        { label: 'R3', price: H + 2 * (PP - L), role: 'Extreme Resistance' },
        { label: 'R2', price: PP + range, role: 'Secondary Supply' },
        { label: 'R1', price: 2 * PP - L, role: 'Intraday Resistance' },
        { label: 'PP', price: PP, role: 'Central Pivot Point' },
        { label: 'S1', price: 2 * PP - H, role: 'Intraday Support' },
        { label: 'S2', price: PP - range, role: 'Secondary Demand' },
        { label: 'S3', price: L - 2 * (H - PP), role: 'Capitulation Floor' },
      ];
    }
    if (pivotMode === 'FIBONACCI') {
      return [
        { label: 'R3 (1.000)', price: PP + range, role: 'Full Range Expansion' },
        { label: 'R2 (0.618)', price: PP + range * 0.618, role: 'Golden Extension' },
        { label: 'R1 (0.382)', price: PP + range * 0.382, role: 'Initial Supply' },
        { label: 'PP', price: PP, role: 'Central Equilibrium' },
        { label: 'S1 (0.382)', price: PP - range * 0.382, role: 'Shallow Dip Buy' },
        { label: 'S2 (0.618)', price: PP - range * 0.618, role: 'Golden Support' },
        { label: 'S3 (1.000)', price: PP - range, role: 'Full Range Breakdown' },
      ];
    }
    // CAMARILLA
    return [
      { label: 'H4', price: C + (range * 1.1) / 2, role: 'Breakout Long Trigger' },
      { label: 'H3', price: C + (range * 1.1) / 4, role: 'Mean-Revert Short Zone' },
      { label: 'H2', price: C + (range * 1.1) / 6, role: 'Minor Supply' },
      { label: 'PP', price: PP, role: 'Central Pivot' },
      { label: 'L2', price: C - (range * 1.1) / 6, role: 'Minor Demand' },
      { label: 'L3', price: C - (range * 1.1) / 4, role: 'Mean-Revert Long Zone' },
      { label: 'L4', price: C - (range * 1.1) / 2, role: 'Breakdown Short Trigger' },
    ];
  }, [candidate.candles, resistance, support, currentPrice, pivotMode]);

  // Feature 7: ATR Chandelier Trailing Stop Metrics
  const atrValue = useMemo(() => {
    const setupAtr = candidate.detectedSetups?.[0]?.indicators?.atr;
    if (setupAtr && setupAtr > 0) return setupAtr;
    return Math.max(0.01, (resistance - support) * 0.14);
  }, [candidate.detectedSetups, resistance, support]);

  const chandelierLongStop = Math.max(0.01, resistance - atrMultiplier * atrValue);
  const tightStop = Math.max(0.01, currentPrice - 1.5 * atrValue);
  const trailingStopDistPct = ((currentPrice - chandelierLongStop) / currentPrice) * 100;

  // Feature 8: Fixed-Fractional Position Sizer
  const riskBudgetUsd = (accountEquity * riskPct) / 100;
  const perUnitRisk = Math.max(0.0001, Math.abs(entryPrice - stopLoss));
  const recommendedUnits = riskBudgetUsd / perUnitRisk;
  const positionNotionalUsd = recommendedUnits * entryPrice;
  const impliedLeverage = positionNotionalUsd / Math.max(1, accountEquity);
  const expectedProfitT1 = recommendedUnits * Math.max(0, target1 - entryPrice);

  return (
    <div className="space-y-6 font-mono text-xs">
      {/* Title & Setup Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="text-[11px] text-cyan-400 font-semibold">
            Structure &amp; Squeeze Engine &middot; Fib / Pivot / ATR Chandelier &middot; Position Sizer
          </div>
          <h1 className="text-lg font-bold text-white mt-1">
            {candidate.symbol} &middot; {candidate.setupType.replace(/_/g, ' ')}
          </h1>
          <p className="text-slate-400 text-[11px] mt-0.5">
            Explicit entry conditions, Fibonacci retracements, session pivot tiers, Chandelier ATR stops, and risk-normalized unit sizing.
          </p>
        </div>

        {/* Timeframe selector tabs */}
        <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-lg border border-slate-800">
          {(['15m', '1h', '4h', '1D', '1W'] as Timeframe[]).map((tf) => {
            const hasConcordance = tech.timeframeConcordance[tf];
            return (
              <button
                key={tf}
                type="button"
                onClick={() => setSelectedTf(tf)}
                className={`px-3 py-1 rounded text-xs font-bold transition flex items-center gap-1.5 ${
                  selectedTf === tf
                    ? 'bg-cyan-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <span>{tf}</span>
                <span className={hasConcordance ? 'text-emerald-300' : 'text-slate-500'}>
                  {hasConcordance ? '✓' : '·'}
                </span>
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
            <div className="flex items-center gap-4 text-[11px] tabular-nums">
              <span className="text-emerald-400">Target 1: ${target1}</span>
              <span className="text-rose-400">Stop Loss: ${stopLoss}</span>
            </div>
          </div>

          <div className="relative w-full h-80 bg-slate-950 rounded-lg border border-slate-800 overflow-hidden">
            <svg className="w-full h-full" viewBox="0 0 700 300" preserveAspectRatio="none">
              <line x1="0" y1="60" x2="700" y2="60" stroke="#1e293b" strokeDasharray="4 4" />
              <line x1="0" y1="120" x2="700" y2="120" stroke="#1e293b" strokeDasharray="4 4" />
              <line x1="0" y1="180" x2="700" y2="180" stroke="#1e293b" strokeDasharray="4 4" />
              <line x1="0" y1="240" x2="700" y2="240" stroke="#1e293b" strokeDasharray="4 4" />

              <rect x="0" y={target2Y - 8} width="700" height="16" fill="rgba(16, 185, 129, 0.08)" />
              <line x1="0" y1={target2Y} x2="700" y2={target2Y} stroke="#10b981" strokeDasharray="3 3" strokeWidth="1.5" />
              <text x="680" y={target2Y - 4} fill="#10b981" fontSize="10" textAnchor="end" fontFamily="monospace">
                TARGET 2: ${target2} (+{candidate.scenarios[0].expectedReturnPercent}%)
              </text>

              <rect x="0" y={target1Y - 8} width="700" height="16" fill="rgba(16, 185, 129, 0.15)" />
              <line x1="0" y1={target1Y} x2="700" y2={target1Y} stroke="#34d399" strokeWidth="1.8" />
              <text x="680" y={target1Y - 4} fill="#34d399" fontSize="10" textAnchor="end" fontFamily="monospace">
                TARGET 1: ${target1} (+{candidate.scenarios[1].expectedReturnPercent}%)
              </text>

              <line x1="0" y1={entryY} x2="700" y2={entryY} stroke="#38bdf8" strokeWidth="2" />
              <text x="680" y={entryY - 4} fill="#38bdf8" fontSize="10" textAnchor="end" fontFamily="monospace">
                ENTRY TRIGGER: ${entryPrice}
              </text>

              <circle cx="580" cy={currentY} r="5" fill="#f59e0b" />
              <line x1="0" y1={currentY} x2="580" y2={currentY} stroke="#f59e0b" strokeDasharray="2 2" strokeWidth="1" />
              <text x="590" y={currentY + 3} fill="#f59e0b" fontSize="11" fontWeight="bold" fontFamily="monospace">
                Current: ${currentPrice}
              </text>

              <rect x="0" y={supportY - 6} width="700" height="12" fill="rgba(56, 189, 248, 0.12)" />
              <line x1="0" y1={supportY} x2="700" y2={supportY} stroke="#0284c7" strokeDasharray="4 4" strokeWidth="1.2" />
              <text x="20" y={supportY - 3} fill="#38bdf8" fontSize="9" fontFamily="monospace">
                SUPPORT: ${support}
              </text>

              <rect x="0" y={stopY - 6} width="700" height="14" fill="rgba(244, 63, 94, 0.18)" />
              <line x1="0" y1={stopY} x2="700" y2={stopY} stroke="#f43f5e" strokeWidth="2" />
              <text x="680" y={stopY + 12} fill="#f43f5e" fontSize="10" textAnchor="end" fontWeight="bold" fontFamily="monospace">
                INVALIDATION: ${stopLoss} ({candidate.scenarios[2].expectedReturnPercent}%)
              </text>

              <g stroke="#475569" strokeWidth="1">
                <line x1="60" y1="220" x2="60" y2="250" />
                <rect x="55" y="225" width="10" height="20" fill="#f43f5e" />
                <line x1="120" y1="210" x2="120" y2="240" />
                <rect x="115" y="215" width="10" height="18" fill="#10b981" />
                <line x1="180" y1="195" x2="180" y2="225" />
                <rect x="175" y="200" width="10" height="15" fill="#10b981" />
                <line x1="240" y1="185" x2="240" y2="215" />
                <rect x="235" y="190" width="10" height="18" fill="#f43f5e" />
                <line x1="320" y1={entryY - 10} x2="320" y2={supportY + 4} stroke="#38bdf8" />
                <rect x="315" y={entryY} width="10" height="18" fill="#38bdf8" />
                <line x1="420" y1={entryY - 25} x2="420" y2={entryY + 5} stroke="#10b981" />
                <rect x="415" y={entryY - 22} width="10" height="22" fill="#10b981" />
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div className="bg-slate-950 p-2.5 rounded border border-slate-800">
              <span className="text-slate-500 text-[10px] uppercase">Entry Rule</span>
              <div className="text-slate-200 font-bold mt-0.5 tabular-nums">Close &ge; ${entryPrice}</div>
              <p className="text-[10px] text-slate-400 mt-0.5">With RVOL &gt; 1.8x</p>
            </div>
            <div className="bg-slate-950 p-2.5 rounded border border-slate-800">
              <span className="text-slate-500 text-[10px] uppercase">Invalidation Rule</span>
              <div className="text-rose-400 font-bold mt-0.5 tabular-nums">Close &lt; ${stopLoss}</div>
              <p className="text-[10px] text-slate-400 mt-0.5">Breaks structural swing low</p>
            </div>
            <div className="bg-slate-950 p-2.5 rounded border border-slate-800">
              <span className="text-slate-500 text-[10px] uppercase">Volume Confirmation</span>
              <div className="text-cyan-400 font-bold mt-0.5 tabular-nums">
                {tech.volumeConfirmationRatio.toFixed(1)}x 20-Day RVOL
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">Institutional accumulation</p>
            </div>
          </div>
        </div>

        {/* Right Column: Squeeze Gauge & Concordance (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-cyan-400" />
                <h3 className="text-xs font-bold text-white uppercase tracking-wide">
                  Volatility Squeeze Meter
                </h3>
              </div>
              <span className="text-cyan-300 font-bold tabular-nums">{tech.squeezePercentile}th Pct</span>
            </div>

            <div className="text-[11px] text-slate-300">
              Bollinger Bands contracted inside Keltner Channels. Lower percentile implies higher expansion energy.
            </div>

            <div className="space-y-1">
              <div className="w-full bg-slate-950 h-3 rounded-full border border-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-cyan-500 via-indigo-500 to-rose-500 rounded-full"
                  style={{ width: `${Math.min(100, tech.squeezePercentile * 3)}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] text-slate-500">
                <span>0% Squeeze</span>
                <span>20% Normal</span>
                <span>100% Expanded</span>
              </div>
            </div>

            <div className="bg-slate-950 p-2.5 rounded border border-slate-800/80 text-[11px] text-slate-300 tabular-nums">
              Relative Strength vs Benchmark: <strong className="text-emerald-400">{tech.rsRatingVsBenchmark} / 100</strong>
            </div>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-indigo-400" />
                <h3 className="text-xs font-bold text-white uppercase tracking-wide">
                  Timeframe Concordance
                </h3>
              </div>
              <span className="text-[11px] text-emerald-400 font-semibold tabular-nums">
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
                    <span className="font-bold">{tf} Timeframe</span>
                    <span className={isAligned ? 'text-emerald-400 font-bold text-[10px]' : 'text-slate-500 text-[10px]'}>
                      {isAligned ? 'CONCORDANT' : 'DISCORDANT'}
                    </span>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => onNavigateToTab('catalysts')}
              className="w-full mt-2 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold border border-slate-700 transition"
            >
              Inspect Fundamental Catalysts &rarr;
            </button>
          </div>
        </div>
      </div>

      {/* Features 5 & 6: Auto Fibonacci Retracement Matrix + Session Pivot Calculator */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-purple-400" />
              <h3 className="text-sm font-bold text-white uppercase">
                Auto Fibonacci Retracement &amp; Extensions
              </h3>
            </div>
            <span className="text-slate-400 text-[11px] tabular-nums">
              Anchor: ${support} – ${resistance}
            </span>
          </div>

          <div className="divide-y divide-slate-800/70">
            {fibLevels.map((lvl) => (
              <div key={lvl.ratio} className="py-2 flex items-center justify-between text-[11px]">
                <div>
                  <span className={lvl.ratio === 0.618 || lvl.ratio === 1.618 ? 'text-amber-300 font-bold' : 'text-slate-200 font-semibold'}>
                    {lvl.label}
                  </span>
                </div>
                <div className="flex items-center gap-4 tabular-nums">
                  <span className="text-white font-bold">${lvl.price.toFixed(2)}</span>
                  <span className={`w-16 text-right ${lvl.distPct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {lvl.distPct >= 0 ? '+' : ''}
                    {lvl.distPct.toFixed(1)}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-cyan-400" />
              <h3 className="text-sm font-bold text-white uppercase">Session Pivot Ladder</h3>
            </div>
            <div className="flex items-center gap-1">
              {(['STANDARD', 'FIBONACCI', 'CAMARILLA'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setPivotMode(m)}
                  className={`px-2 py-1 rounded text-[10px] font-semibold transition ${
                    pivotMode === m
                      ? 'bg-cyan-900/70 text-cyan-200 border border-cyan-700'
                      : 'bg-slate-950 text-slate-400 border border-slate-800'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-slate-800/70">
            {pivotLevels.map((pv) => {
              const dist = ((pv.price - currentPrice) / currentPrice) * 100;
              const isPivot = pv.label.startsWith('PP');
              return (
                <div
                  key={pv.label}
                  className={`py-2 flex items-center justify-between text-[11px] ${
                    isPivot ? 'bg-slate-950/80 px-2 rounded' : ''
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className={`font-bold w-20 ${isPivot ? 'text-amber-300' : 'text-cyan-300'}`}>
                      {pv.label}
                    </span>
                    <span className="text-slate-400">{pv.role}</span>
                  </div>
                  <div className="flex items-center gap-4 tabular-nums">
                    <span className="text-white font-bold">${pv.price.toFixed(2)}</span>
                    <span className={`w-16 text-right ${dist >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {dist >= 0 ? '+' : ''}
                      {dist.toFixed(1)}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Features 7 & 8: ATR Chandelier Stop + Fixed-Fractional Position Risk Sizer */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <h3 className="text-sm font-bold text-white uppercase">
              ATR Chandelier Trailing Stop Planner
            </h3>
            <span className="text-cyan-300 font-bold tabular-nums">14d ATR: ${atrValue.toFixed(2)}</span>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-[11px]">
              <span className="text-slate-400">Chandelier ATR Multiplier</span>
              <span className="text-amber-300 font-bold tabular-nums">{atrMultiplier.toFixed(1)}x ATR</span>
            </div>
            <input
              type="range"
              min="1.5"
              max="4.0"
              step="0.1"
              value={atrMultiplier}
              onChange={(e) => setAtrMultiplier(Number(e.target.value))}
              className="w-full accent-amber-500 cursor-pointer"
            />
          </div>

          <div className="grid grid-cols-3 gap-3 pt-1">
            <div className="bg-slate-950 border border-slate-800 rounded-lg p-3">
              <div className="text-[10px] text-slate-400 uppercase">Chandelier Stop</div>
              <div className="text-sm font-bold text-rose-400 mt-0.5 tabular-nums">
                ${chandelierLongStop.toFixed(2)}
              </div>
            </div>
            <div className="bg-slate-950 border border-slate-800 rounded-lg p-3">
              <div className="text-[10px] text-slate-400 uppercase">1.5x Tight Stop</div>
              <div className="text-sm font-bold text-amber-300 mt-0.5 tabular-nums">
                ${tightStop.toFixed(2)}
              </div>
            </div>
            <div className="bg-slate-950 border border-slate-800 rounded-lg p-3">
              <div className="text-[10px] text-slate-400 uppercase">Trail Buffer</div>
              <div className="text-sm font-bold text-cyan-300 mt-0.5 tabular-nums">
                {trailingStopDistPct.toFixed(2)}%
              </div>
            </div>
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Calculator className="w-4 h-4 text-emerald-400" />
              <h3 className="text-sm font-bold text-white uppercase">
                Fixed-Fractional Position &amp; Lot Sizer
              </h3>
            </div>
            <span className="text-emerald-400 font-bold tabular-nums">
              Max Risk: ${riskBudgetUsd.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] text-slate-400 uppercase block mb-1">
                Account Equity ($)
              </label>
              <input
                type="number"
                value={accountEquity}
                min={1000}
                step={5000}
                onChange={(e) => setAccountEquity(Math.max(100, Number(e.target.value)))}
                className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-100 tabular-nums"
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-400 uppercase block mb-1">
                Risk Per Trade ({riskPct.toFixed(2)}%)
              </label>
              <input
                type="range"
                min="0.25"
                max="3.0"
                step="0.25"
                value={riskPct}
                onChange={(e) => setRiskPct(Number(e.target.value))}
                className="w-full accent-emerald-500 mt-2 cursor-pointer"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="bg-slate-950 border border-slate-800 rounded-lg p-3">
              <div className="text-[10px] text-slate-400 uppercase">Target Units</div>
              <div className="text-sm font-bold text-white mt-0.5 tabular-nums">
                {recommendedUnits.toFixed(recommendedUnits < 10 ? 3 : 1)}
              </div>
            </div>
            <div className="bg-slate-950 border border-slate-800 rounded-lg p-3">
              <div className="text-[10px] text-slate-400 uppercase">Notional Size</div>
              <div className="text-sm font-bold text-cyan-300 mt-0.5 tabular-nums">
                ${positionNotionalUsd.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </div>
              <div className="text-[10px] text-slate-500 tabular-nums">{impliedLeverage.toFixed(2)}x lev</div>
            </div>
            <div className="bg-slate-950 border border-slate-800 rounded-lg p-3">
              <div className="text-[10px] text-slate-400 uppercase">Projected T1 PnL</div>
              <div className="text-sm font-bold text-emerald-400 mt-0.5 tabular-nums">
                +${expectedProfitT1.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
