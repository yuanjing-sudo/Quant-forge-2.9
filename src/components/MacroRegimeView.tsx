/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { MacroRegimeState } from '../types/market';
import {
  Activity,
  Layers,
  ArrowRight,
  Gauge,
  Percent,
  TrendingUp,
  Cpu,
} from 'lucide-react';

interface MacroRegimeViewProps {
  regime: MacroRegimeState;
  onNavigateToTab: (tab: string) => void;
}

export const MacroRegimeView: React.FC<MacroRegimeViewProps> = ({
  regime,
  onNavigateToTab,
}) => {
  return (
    <div className="space-y-6 font-mono text-xs">
      {/* Title */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[10px] bg-cyan-950 text-cyan-300 border border-cyan-800 font-bold uppercase">
              FEATURE 8 &bull; MARKET-REGIME &amp; CROSS-ASSET INTELLIGENCE
            </span>
            <span className="text-slate-400">
              Macro Breadth &bull; Correlation Matrix &bull; Regime Transition Likelihood
            </span>
          </div>
          <h1 className="text-lg font-bold text-white mt-1">
            Current Macro Environment: {regime.regimeName}
          </h1>
          <p className="text-slate-400 text-[11px] mt-0.5">
            Continuously tracking cross-asset liquidity, equity market breadth, real-yield sensitivity, and crypto market structure.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-lg text-right">
            <div className="text-[10px] text-slate-500 uppercase">Classification Confidence</div>
            <div className="text-sm font-bold text-cyan-300">{regime.confidence}%</div>
          </div>
        </div>
      </div>

      {/* Macro Indicators Barometer */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 space-y-1">
          <span className="text-[10px] text-slate-400 uppercase">S&amp;P 500 Breadth (&gt;50 DMA)</span>
          <div className="text-xl font-bold text-emerald-400">
            {regime.sp500BreadthAbove50DMA}%
          </div>
          <p className="text-[10px] text-slate-500">Broad participation expansion</p>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 space-y-1">
          <span className="text-[10px] text-slate-400 uppercase">30-Day Realized Vol</span>
          <div className="text-xl font-bold text-cyan-300">{regime.realizedVol30d}%</div>
          <p className="text-[10px] text-slate-500">Subdued variance cone</p>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 space-y-1">
          <span className="text-[10px] text-slate-400 uppercase">US 10Y Yield &amp; DXY</span>
          <div className="text-xl font-bold text-white">
            {regime.us10yYield}% / {regime.dxyIndex}
          </div>
          <p className="text-[10px] text-slate-500">Moderate macro rate drag</p>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 space-y-1">
          <span className="text-[10px] text-slate-400 uppercase">Crypto Market Sentiment</span>
          <div className={`text-xl font-bold ${regime.cryptoFearGreedIndex <= 35 ? 'text-rose-400' : 'text-emerald-400'}`}>
            {regime.cryptoFearGreedIndex} / 100
          </div>
          <p className="text-[10px] text-slate-500">
            {regime.cryptoFearGreedIndex <= 35 ? 'Fear / Defensive regime' : 'Greed / Risk-On appetite'}
          </p>
        </div>
      </div>

      {/* Cross-Asset Correlation Heatmap & Markov Transition Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Cross-Asset Correlation Matrix (7 cols) */}
        <div className="lg:col-span-7 bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-cyan-400" />
              <h2 className="text-sm font-bold text-white uppercase tracking-wide">
                Cross-Asset Real-Time Correlation Matrix
              </h2>
            </div>
            <span className="text-[11px] text-slate-400">Trailing 60 Days</span>
          </div>

          <div className="space-y-2.5">
            {regime.correlations.map((c) => {
              const isHigh = Math.abs(c.correlation) > 0.6;
              const isPos = c.correlation >= 0;

              return (
                <div
                  key={`${c.assetA}-${c.assetB}`}
                  className="bg-slate-950 p-3 rounded-lg border border-slate-800 flex items-center justify-between"
                >
                  <div>
                    <span className="text-slate-200 font-bold">
                      {c.assetA} &harr; {c.assetB}
                    </span>
                    <p className="text-[10px] text-slate-500">
                      {isHigh
                        ? 'High directional coupling'
                        : 'Decoupled / Diversification benefit'}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="w-24 bg-slate-800 h-1.5 rounded-full overflow-hidden flex">
                      <div
                        className={isPos ? 'bg-emerald-400' : 'bg-rose-400'}
                        style={{ width: `${Math.abs(c.correlation) * 100}%` }}
                      />
                    </div>
                    <span
                      className={`font-bold w-12 text-right ${
                        isPos ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {isPos ? '+' : ''}
                      {c.correlation.toFixed(2)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Markov Transition Matrix (5 cols) */}
        <div className="lg:col-span-5 bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Gauge className="w-4 h-4 text-indigo-400" />
              <h2 className="text-sm font-bold text-white uppercase tracking-wide">
                Regime Transition Probability
              </h2>
            </div>
            <span className="text-[11px] text-slate-400">Markov Change-Point</span>
          </div>

          <div className="space-y-2.5">
            <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 flex justify-between items-center">
              <span className="text-slate-300">Persistence in Bull Momentum</span>
              <span className="text-emerald-400 font-bold">{regime.regimeTransitionLikelihood.toBull}%</span>
            </div>

            <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 flex justify-between items-center">
              <span className="text-slate-300">Transition to High-Vol Chop</span>
              <span className="text-amber-400 font-bold">{regime.regimeTransitionLikelihood.toChop}%</span>
            </div>

            <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 flex justify-between items-center">
              <span className="text-slate-300">Transition to Liquidity Shock</span>
              <span className="text-rose-400 font-bold">{regime.regimeTransitionLikelihood.toShock}%</span>
            </div>

            <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 flex justify-between items-center">
              <span className="text-slate-300">Transition to Mean-Reverting Drift</span>
              <span className="text-cyan-400 font-bold">{regime.regimeTransitionLikelihood.toMeanRevert}%</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigateToTab('analyst')}
            className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold transition flex items-center justify-center gap-1.5 shadow-lg shadow-indigo-600/20"
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>Launch Adversarial AI Analyst &rarr;</span>
          </button>
        </div>
      </div>

      {/* Features 15 & 16: US Treasury Yield Curve & Cross-Asset Rotation Quadrant */}
      <MacroYieldAndRotationPanels regime={regime} />
    </div>
  );
};

const MacroYieldAndRotationPanels: React.FC<{ regime: MacroRegimeState }> = ({ regime }) => {
  const [horizon, setHorizon] = React.useState<'1W' | '1M' | '3M'>('1M');
  const y10 = regime.us10yYield || 4.28;
  const curve = [
    { tenor: '3M', rate: +(y10 + 0.18).toFixed(2) },
    { tenor: '2Y', rate: +(y10 - 0.14).toFixed(2) },
    { tenor: '5Y', rate: +(y10 - 0.11).toFixed(2) },
    { tenor: '10Y', rate: +y10.toFixed(2) },
    { tenor: '30Y', rate: +(y10 + 0.24).toFixed(2) },
  ];
  const spread2s10s = +((curve[3].rate - curve[1].rate) * 100).toFixed(0);
  const probitRecession = Math.max(8, Math.min(68, Math.round(28 - spread2s10s * 0.28)));

  const rotationAssets =
    horizon === '1W'
      ? [
          { name: 'US Growth / AI (QQQ)', ret: 2.4, vol: 16.2, quadrant: 'LEADING' },
          { name: 'Bitcoin & L1s (BTC)', ret: 3.1, vol: 42.0, quadrant: 'LEADING' },
          { name: 'Gold & Precious (XAU)', ret: 1.2, vol: 12.8, quadrant: 'IMPROVING' },
          { name: 'Long Treasuries (TLT)', ret: -0.6, vol: 14.5, quadrant: 'LAGGING' },
        ]
      : horizon === '1M'
      ? [
          { name: 'US Growth / AI (QQQ)', ret: 5.8, vol: 17.4, quadrant: 'LEADING' },
          { name: 'Bitcoin & L1s (BTC)', ret: -4.2, vol: 46.5, quadrant: 'WEAKENING' },
          { name: 'Gold & Precious (XAU)', ret: 4.1, vol: 13.5, quadrant: 'LEADING' },
          { name: 'Long Treasuries (TLT)', ret: 1.1, vol: 15.1, quadrant: 'IMPROVING' },
        ]
      : [
          { name: 'US Growth / AI (QQQ)', ret: 11.2, vol: 18.0, quadrant: 'LEADING' },
          { name: 'Bitcoin & L1s (BTC)', ret: 14.6, vol: 49.2, quadrant: 'LEADING' },
          { name: 'Gold & Precious (XAU)', ret: 8.9, vol: 13.9, quadrant: 'LEADING' },
          { name: 'Long Treasuries (TLT)', ret: -1.8, vol: 16.2, quadrant: 'LAGGING' },
        ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <h3 className="text-sm font-bold text-white uppercase">
            US Treasury Yield Curve &amp; Recession Probit
          </h3>
          <span className={`text-[11px] font-bold tabular-nums ${spread2s10s >= 0 ? 'text-emerald-400' : 'text-amber-300'}`}>
            2s10s: {spread2s10s >= 0 ? `+${spread2s10s}` : spread2s10s} bps
          </span>
        </div>

        <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 space-y-3">
          <div className="flex items-end justify-between gap-3 h-28 pt-4">
            {curve.map((pt) => {
              const heightPct = Math.max(20, Math.min(100, ((pt.rate - 3.0) / 2.2) * 100));
              return (
                <div key={pt.tenor} className="flex-1 flex flex-col items-center justify-end h-full">
                  <span className="text-[10px] text-cyan-300 font-bold mb-1 tabular-nums">
                    {pt.rate}%
                  </span>
                  <div
                    className="w-full bg-cyan-600/70 border-t border-cyan-400 rounded-t"
                    style={{ height: `${heightPct}%` }}
                  />
                  <span className="text-[10px] text-slate-400 mt-1">{pt.tenor}</span>
                </div>
              );
            })}
          </div>
          <div className="flex items-center justify-between text-[11px] border-t border-slate-800 pt-2 tabular-nums">
            <span className="text-slate-400">NY-Fed 12M Recession Probit Probability:</span>
            <span className="text-amber-300 font-bold">{probitRecession}%</span>
          </div>
        </div>
      </div>

      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <h3 className="text-sm font-bold text-white uppercase">
            Cross-Asset Rotation Quadrant
          </h3>
          <div className="flex gap-1">
            {(['1W', '1M', '3M'] as const).map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => setHorizon(h)}
                className={`px-2 py-0.5 rounded text-[10px] font-bold transition ${
                  horizon === h
                    ? 'bg-cyan-900/70 text-cyan-200 border border-cyan-700'
                    : 'bg-slate-950 text-slate-400 border border-slate-800'
                }`}
              >
                {h}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          {rotationAssets.map((a) => (
            <div
              key={a.name}
              className="bg-slate-950 border border-slate-800 rounded-lg p-3 flex items-center justify-between text-[11px]"
            >
              <div>
                <div className="text-slate-200 font-bold">{a.name}</div>
                <div className="text-[10px] text-slate-500 tabular-nums">
                  Realized Vol {a.vol}% &middot; {a.quadrant}
                </div>
              </div>
              <div className={`text-sm font-bold tabular-nums ${a.ret >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {a.ret >= 0 ? `+${a.ret}%` : `${a.ret}%`}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
