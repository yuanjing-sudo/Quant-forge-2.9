/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  OpportunityCandidate,
  AssetClass,
  SetupType,
  Timeframe,
} from '../types/market';
import {
  TrendingUp,
  Volume2,
  Layers,
  ChevronRight,
  ShieldCheck,
  ShieldAlert,
  Clock,
  Sparkles,
} from 'lucide-react';

interface OpportunityQueueViewProps {
  candidates: OpportunityCandidate[];
  selectedCandidate: OpportunityCandidate;
  onSelectCandidate: (candidate: OpportunityCandidate) => void;
  onNavigateToTab: (tab: string) => void;
}

export const OpportunityQueueView: React.FC<OpportunityQueueViewProps> = ({
  candidates,
  selectedCandidate,
  onSelectCandidate,
  onNavigateToTab,
}) => {
  const [filterAssetClass, setFilterAssetClass] = useState<'ALL' | AssetClass>('ALL');
  const [filterSetup, setFilterSetup] = useState<'ALL' | SetupType>('ALL');
  const [filterTimeframe, setFilterTimeframe] = useState<'ALL' | Timeframe>('ALL');
  const [onlyShortlisted, setOnlyShortlisted] = useState<boolean>(false);

  const filtered = candidates.filter((c) => {
    if (filterAssetClass !== 'ALL' && c.assetClass !== filterAssetClass) return false;
    if (filterSetup !== 'ALL' && c.setupType !== filterSetup) return false;
    if (filterTimeframe !== 'ALL' && c.primaryTimeframe !== filterTimeframe) return false;
    if (onlyShortlisted && c.hasCriticalVeto) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header and Filter Toolbar */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
              <h2 className="text-base font-bold font-mono text-white">
                Opportunity Discovery &amp; Deduplication Engine
              </h2>
            </div>
            <p className="text-xs text-slate-400 font-mono mt-0.5">
              Continuously screening hundreds of tickers. Duplicate intraday/daily signals merged into unified candidates.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono">
            <span className="text-slate-400">Queue Count:</span>
            <span className="font-bold text-white bg-slate-800 px-2 py-0.5 rounded border border-slate-700">
              {filtered.length} of {candidates.length}
            </span>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-800/80 text-xs font-mono">
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400">Asset:</span>
            {(['ALL', 'EQUITY', 'CRYPTO', 'COMMODITY'] as const).map((ac) => (
              <button
                key={ac}
                onClick={() => setFilterAssetClass(ac)}
                className={`px-2 py-1 rounded transition ${
                  filterAssetClass === ac
                    ? 'bg-cyan-900/60 text-cyan-300 border border-cyan-700'
                    : 'bg-slate-800/60 text-slate-400 hover:text-slate-200'
                }`}
              >
                {ac}
              </button>
            ))}
          </div>

          <div className="h-4 w-px bg-slate-800 hidden sm:block" />

          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-slate-400">Setup:</span>
            {(
              [
                'ALL',
                'HEAD_AND_SHOULDERS_INVERSE',
                'CUP_AND_HANDLE',
                'WYCKOFF_SPRING',
                'ORDER_BLOCK_LIQUIDITY_SWEEP',
                'VOLATILITY_CONTRACTION_VCP',
                'DOUBLE_BOTTOM_W',
                'BREAKOUT_EXPANSION',
              ] as const
            ).map((st) => (
              <button
                key={st}
                onClick={() => setFilterSetup(st)}
                className={`px-2 py-1 rounded transition text-[11px] ${
                  filterSetup === st
                    ? 'bg-cyan-900/60 text-cyan-300 border border-cyan-700'
                    : 'bg-slate-800/60 text-slate-400 hover:text-slate-200'
                }`}
              >
                {st === 'ALL' ? 'ALL' : st.replace(/_/g, ' ')}
              </button>
            ))}
          </div>

          <div className="h-4 w-px bg-slate-800 hidden sm:block" />

          <label className="flex items-center gap-2 cursor-pointer ml-auto">
            <input
              type="checkbox"
              checked={onlyShortlisted}
              onChange={(e) => setOnlyShortlisted(e.target.checked)}
              className="rounded bg-slate-950 border-slate-700 text-cyan-500 focus:ring-0"
            />
            <span className="text-slate-300 text-xs font-semibold">
              Only Show Stage-D Shortlist (No Vetoes)
            </span>
          </label>
        </div>
      </div>

      {/* Candidates Table / Matrix */}
      <div className="bg-slate-900/70 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse font-mono text-xs">
            <thead>
              <tr className="bg-slate-950/90 border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider">
                <th className="py-3 px-4">Asset / Timeframe</th>
                <th className="py-3 px-3">Setup Type</th>
                <th className="py-3 px-3">Price &amp; 24h</th>
                <th className="py-3 px-3">RVOL &amp; RS Rating</th>
                <th className="py-3 px-3">Signals Grouped</th>
                <th className="py-3 px-3">Vetting Status</th>
                <th className="py-3 px-3">Forecast vs Win Prob</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filtered.map((c) => {
                const isSelected = selectedCandidate.id === c.id;
                const isShortlisted = !c.hasCriticalVeto;

                return (
                  <tr
                    key={c.id}
                    onClick={() => onSelectCandidate(c)}
                    className={`cursor-pointer transition ${
                      isSelected
                        ? 'bg-cyan-950/40 text-slate-100 font-semibold'
                        : 'hover:bg-slate-800/50 text-slate-300'
                    }`}
                  >
                    {/* Symbol & Name */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded bg-slate-800 border border-slate-700 flex flex-col items-center justify-center font-bold">
                          <span className="text-white">{c.symbol}</span>
                          <span className="text-[8px] text-slate-400">{c.primaryTimeframe}</span>
                        </div>
                        <div>
                          <div className="text-xs font-bold text-white flex items-center gap-1.5">
                            {c.name}
                            <span className="text-[9px] px-1 py-0.2 rounded bg-slate-800 text-slate-400">
                              {c.assetClass}
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-500 mt-0.5 flex items-center gap-1">
                            <Clock className="w-3 h-3 text-slate-500" />
                            Detected 18m ago
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Setup Type */}
                    <td className="py-3.5 px-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-800 text-cyan-300 border border-slate-700 inline-block">
                        {c.setupType.replace(/_/g, ' ')}
                      </span>
                      <div className="text-[10px] text-slate-400 mt-1">
                        Squeeze: {c.technical.squeezePercentile}%
                      </div>
                    </td>

                    {/* Price & Change */}
                    <td className="py-3.5 px-3">
                      <div className="text-xs font-bold text-slate-100">${c.currentPrice}</div>
                      <div
                        className={`text-[10px] font-semibold ${
                          c.change24h >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {c.change24h >= 0 ? '+' : ''}
                        {c.change24h.toFixed(2)}%
                      </div>
                    </td>

                    {/* RVOL & RS */}
                    <td className="py-3.5 px-3">
                      <div className="flex items-center gap-1.5">
                        <Volume2 className="w-3 h-3 text-cyan-400" />
                        <span className="text-cyan-300 font-bold">{c.relativeVolume.toFixed(1)}x RVOL</span>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        RS Rating: <span className="text-emerald-400 font-bold">{c.technical.rsRatingVsBenchmark}</span> / 100
                      </div>
                    </td>

                    {/* Grouped Signals */}
                    <td className="py-3.5 px-3">
                      <div className="flex items-center gap-1 text-[11px] text-slate-300">
                        <Layers className="w-3.5 h-3.5 text-indigo-400" />
                        <span>{c.groupedSignalsCount} signals merged</span>
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5">
                        Deduplicated root
                      </div>
                    </td>

                    {/* Vetting Status */}
                    <td className="py-3.5 px-3">
                      {isShortlisted ? (
                        <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-950/80 text-emerald-400 border border-emerald-800/60 font-semibold text-[10px]">
                          <ShieldCheck className="w-3 h-3" />
                          <span>Shortlist (All Passed)</span>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-950/80 text-rose-400 border border-rose-800/60 font-semibold text-[10px]">
                          <ShieldAlert className="w-3 h-3" />
                          <span>VETOED ({c.highestPassedStage})</span>
                        </div>
                      )}
                      <div className="text-[10px] text-slate-400 mt-0.5 truncate max-w-[140px]">
                        {isShortlisted ? 'Stage D cleared' : c.vetoReason?.split(':')[1] || 'Veto triggered'}
                      </div>
                    </td>

                    {/* Forecast Return vs Calibrated Probability */}
                    <td className="py-3.5 px-3">
                      <div className="text-xs font-bold text-cyan-400">
                        +{c.ensembleForecastReturn}% Exp. Move
                      </div>
                      <div className="text-[10px] text-emerald-400">
                        {c.calibratedWinProbability}% Calibrated Win
                      </div>
                    </td>

                    {/* Action */}
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectCandidate(c);
                          onNavigateToTab('vetting');
                        }}
                        className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold border border-slate-700 inline-flex items-center gap-1 transition"
                      >
                        <span>Inspect</span>
                        <ChevronRight className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
