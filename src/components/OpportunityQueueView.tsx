/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  OpportunityCandidate,
  AssetClass,
  SetupType,
  Timeframe,
} from '../types/market';
import {
  Volume2,
  Layers,
  ChevronRight,
  ShieldCheck,
  ShieldAlert,
  Clock,
  Star,
  Download,
  ArrowUpDown,
  GitCompare,
  X,
} from 'lucide-react';

interface OpportunityQueueViewProps {
  candidates: OpportunityCandidate[];
  selectedCandidate: OpportunityCandidate;
  onSelectCandidate: (candidate: OpportunityCandidate) => void;
  onNavigateToTab: (tab: string) => void;
}

type SortField = 'quality' | 'winProb' | 'netRR' | 'change24h' | 'rvol';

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

  // Feature 1: Priority Watchlist Pinning persisted to localStorage
  const [pinnedSymbols, setPinnedSymbols] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('quantforge_pinned_symbols_v1');
      return saved ? JSON.parse(saved) : ['NVDA', 'BTC'];
    } catch {
      return ['NVDA', 'BTC'];
    }
  });
  const [onlyPinned, setOnlyPinned] = useState<boolean>(false);

  // Feature 2: Side-by-Side Alpha Comparison Matrix (up to 3 candidates)
  const [compareIds, setCompareIds] = useState<string[]>([]);

  // Feature 3: Multi-Column Live Sorter & Minimum Net R:R Hurdle Slider
  const [sortField, setSortField] = useState<SortField>('quality');
  const [sortAsc, setSortAsc] = useState<boolean>(false);
  const [minNetRR, setMinNetRR] = useState<number>(0);

  useEffect(() => {
    try {
      localStorage.setItem('quantforge_pinned_symbols_v1', JSON.stringify(pinnedSymbols));
    } catch {
      // ignore storage quota errors
    }
  }, [pinnedSymbols]);

  const togglePin = (symbol: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setPinnedSymbols((prev) =>
      prev.includes(symbol) ? prev.filter((s) => s !== symbol) : [...prev, symbol]
    );
  };

  const toggleCompare = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const handleSortClick = (field: SortField) => {
    if (sortField === field) {
      setSortAsc((prev) => !prev);
    } else {
      setSortField(field);
      setSortAsc(false);
    }
  };

  const filteredAndSorted = useMemo(() => {
    const base = candidates.filter((c) => {
      if (filterAssetClass !== 'ALL' && c.assetClass !== filterAssetClass) return false;
      if (filterSetup !== 'ALL' && c.setupType !== filterSetup) return false;
      if (filterTimeframe !== 'ALL' && c.primaryTimeframe !== filterTimeframe) return false;
      if (onlyShortlisted && c.hasCriticalVeto) return false;
      if (onlyPinned && !pinnedSymbols.includes(c.symbol)) return false;
      if (c.netRewardToRiskRatio < minNetRR) return false;
      return true;
    });

    return [...base].sort((a, b) => {
      let va = 0;
      let vb = 0;
      switch (sortField) {
        case 'quality':
          va = a.tradeQuality.tradeQualityScore;
          vb = b.tradeQuality.tradeQualityScore;
          break;
        case 'winProb':
          va = a.calibratedWinProbability;
          vb = b.calibratedWinProbability;
          break;
        case 'netRR':
          va = a.netRewardToRiskRatio;
          vb = b.netRewardToRiskRatio;
          break;
        case 'change24h':
          va = a.change24h;
          vb = b.change24h;
          break;
        case 'rvol':
          va = a.relativeVolume;
          vb = b.relativeVolume;
          break;
      }
      return sortAsc ? va - vb : vb - va;
    });
  }, [
    candidates,
    filterAssetClass,
    filterSetup,
    filterTimeframe,
    onlyShortlisted,
    onlyPinned,
    pinnedSymbols,
    minNetRR,
    sortField,
    sortAsc,
  ]);

  const comparedCandidates = useMemo(
    () => candidates.filter((c) => compareIds.includes(c.id)),
    [candidates, compareIds]
  );

  // Feature 4: Queue Alpha Ledger CSV Exporter
  const handleExportCsv = () => {
    const headers = [
      'Symbol',
      'Name',
      'AssetClass',
      'Timeframe',
      'Setup',
      'Price',
      'Change24hPct',
      'RVOL',
      'QualityScore',
      'ExpectedReturnPct',
      'WinProbabilityPct',
      'NetRR',
      'EntryPrice',
      'StopLossPrice',
      'TargetOne',
      'VettedShortlist',
    ];
    const rows = filteredAndSorted.map((c) => [
      c.symbol,
      `"${c.name.replace(/"/g, '""')}"`,
      c.assetClass,
      c.primaryTimeframe,
      c.setupType,
      c.currentPrice,
      c.change24h.toFixed(2),
      c.relativeVolume.toFixed(2),
      c.tradeQuality.tradeQualityScore.toFixed(1),
      c.ensembleForecastReturn.toFixed(2),
      c.calibratedWinProbability.toFixed(1),
      c.netRewardToRiskRatio.toFixed(2),
      c.technical.entryPrice,
      c.technical.stopLossPrice,
      c.technical.targetOne,
      c.hasCriticalVeto ? 'VETOED' : 'SHORTLIST',
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `QuantForge_Queue_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5 font-mono text-xs">
      {/* Header and Filter Toolbar */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-white">
              Opportunity Discovery &amp; Deduplication Queue
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Pin priority setups, compare up to 3 tickers side-by-side, enforce min R:R hurdles, or export filtered alpha CSV.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="text-slate-400 tabular-nums">
              Showing <strong className="text-white">{filteredAndSorted.length}</strong> / {candidates.length}
            </span>
            <button
              type="button"
              onClick={handleExportCsv}
              className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 font-semibold flex items-center gap-1.5 transition whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Filters Row 1 */}
        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-800/80">
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400">Asset:</span>
            {(['ALL', 'EQUITY', 'CRYPTO', 'COMMODITY'] as const).map((ac) => (
              <button
                key={ac}
                type="button"
                onClick={() => setFilterAssetClass(ac)}
                className={`px-2 py-1 rounded transition whitespace-nowrap ${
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

          <div className="flex items-center gap-1.5">
            <span className="text-slate-400">TF:</span>
            {(['ALL', '15m', '1h', '4h', '1D', '1W'] as const).map((tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => setFilterTimeframe(tf)}
                className={`px-2 py-1 rounded transition whitespace-nowrap ${
                  filterTimeframe === tf
                    ? 'bg-indigo-900/60 text-indigo-300 border border-indigo-700'
                    : 'bg-slate-800/60 text-slate-400 hover:text-slate-200'
                }`}
              >
                {tf}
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
                type="button"
                onClick={() => setFilterSetup(st)}
                className={`px-2 py-1 rounded transition text-[11px] whitespace-nowrap ${
                  filterSetup === st
                    ? 'bg-cyan-900/60 text-cyan-300 border border-cyan-700'
                    : 'bg-slate-800/60 text-slate-400 hover:text-slate-200'
                }`}
              >
                {st === 'ALL' ? 'ALL' : st.replace(/_/g, ' ')}
              </button>
            ))}
          </div>
        </div>

        {/* Filters Row 2: Min Net R:R Slider, Watchlist Toggle, Sorter */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-800/60">
          <div className="flex items-center gap-4 flex-wrap">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={onlyShortlisted}
                onChange={(e) => setOnlyShortlisted(e.target.checked)}
                className="rounded bg-slate-950 border-slate-700 accent-cyan-500"
              />
              <span className="text-slate-300 font-semibold">Stage-D Shortlist Only</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={onlyPinned}
                onChange={(e) => setOnlyPinned(e.target.checked)}
                className="rounded bg-slate-950 border-slate-700 accent-amber-400"
              />
              <span className="text-amber-300 font-semibold flex items-center gap-1">
                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                Pinned Watchlist ({pinnedSymbols.length})
              </span>
            </label>

            <div className="flex items-center gap-2">
              <span className="text-slate-400">Min Net R:R:</span>
              <input
                type="range"
                min="0"
                max="3.5"
                step="0.25"
                value={minNetRR}
                onChange={(e) => setMinNetRR(Number(e.target.value))}
                className="w-24 accent-cyan-500 cursor-pointer"
              />
              <span className="text-cyan-300 font-bold tabular-nums w-10">
                {minNetRR.toFixed(2)}R
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-slate-400 flex items-center gap-1">
              <ArrowUpDown className="w-3 h-3" /> Sort:
            </span>
            {(
              [
                { id: 'quality', label: 'Quality' },
                { id: 'winProb', label: 'Win Prob' },
                { id: 'netRR', label: 'Net R:R' },
                { id: 'rvol', label: 'RVOL' },
                { id: 'change24h', label: '24h %' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleSortClick(opt.id)}
                className={`px-2 py-1 rounded text-[11px] transition whitespace-nowrap ${
                  sortField === opt.id
                    ? 'bg-slate-800 text-cyan-300 border border-cyan-700/80 font-bold'
                    : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-slate-200'
                }`}
              >
                {opt.label} {sortField === opt.id ? (sortAsc ? '↑' : '↓') : ''}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Feature 2 Output: Side-by-Side Alpha Comparison Drawer */}
      {comparedCandidates.length > 0 && (
        <div className="bg-slate-900/90 border border-indigo-700/60 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <div className="flex items-center gap-2 text-indigo-300 font-bold">
              <GitCompare className="w-4 h-4" />
              <span>Side-by-Side Alpha Comparison Matrix ({comparedCandidates.length}/3)</span>
            </div>
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="text-slate-400 hover:text-white flex items-center gap-1 text-[11px]"
            >
              <X className="w-3.5 h-3.5" /> Clear Compare
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {comparedCandidates.map((c) => (
              <div
                key={c.id}
                onClick={() => onSelectCandidate(c)}
                className="bg-slate-950 border border-slate-800 hover:border-cyan-700/70 rounded-lg p-3 space-y-2 cursor-pointer transition"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-sm font-bold text-white">{c.symbol}</span>
                    <span className="text-slate-400 ml-2 text-[11px]">{c.assetClass}</span>
                  </div>
                  <span className="text-slate-200 font-bold tabular-nums">
                    ${c.currentPrice.toLocaleString()}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-[11px] pt-1 border-t border-slate-800/80">
                  <div className="text-slate-400">Quality Score:</div>
                  <div className="text-right text-emerald-400 font-bold tabular-nums">
                    {c.tradeQuality.tradeQualityScore.toFixed(1)}
                  </div>
                  <div className="text-slate-400">Calibrated Win:</div>
                  <div className="text-right text-cyan-300 font-bold tabular-nums">
                    {c.calibratedWinProbability}%
                  </div>
                  <div className="text-slate-400">Net R:R Ratio:</div>
                  <div className="text-right text-white font-bold tabular-nums">
                    {c.netRewardToRiskRatio.toFixed(2)}R
                  </div>
                  <div className="text-slate-400">Backtest Sharpe:</div>
                  <div className="text-right text-indigo-300 font-bold tabular-nums">
                    {c.backtest.sharpeRatio.toFixed(2)}
                  </div>
                  <div className="text-slate-400">GARCH 30d Vol:</div>
                  <div className="text-right text-amber-300 font-bold tabular-nums">
                    {c.quantitativeAlgos?.garch?.next30dVolForecastPct?.toFixed(1) ?? '24.0'}%
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Candidates Table / Matrix */}
      <div className="bg-slate-900/70 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-950/90 border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider">
                <th className="py-3 px-3 w-16 text-center">Pin / Cmp</th>
                <th className="py-3 px-3">Asset / Timeframe</th>
                <th className="py-3 px-3">Setup Type</th>
                <th className="py-3 px-3">Price &amp; 24h</th>
                <th className="py-3 px-3">RVOL &amp; RS</th>
                <th className="py-3 px-3">Quality &amp; Net R:R</th>
                <th className="py-3 px-3">Vetting Status</th>
                <th className="py-3 px-3">Forecast vs Win</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredAndSorted.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-400">
                    No setups match current filters. Lower Minimum Net R:R or reset filter pills.
                  </td>
                </tr>
              ) : (
                filteredAndSorted.map((c) => {
                  const isSelected = selectedCandidate.id === c.id;
                  const isShortlisted = !c.hasCriticalVeto;
                  const isPinned = pinnedSymbols.includes(c.symbol);
                  const isCompared = compareIds.includes(c.id);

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
                      {/* Pin & Compare */}
                      <td className="py-3 px-3 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => togglePin(c.symbol, e)}
                            title={isPinned ? 'Unpin from watchlist' : 'Pin to priority watchlist'}
                            className="p-1 rounded hover:bg-slate-800 transition"
                          >
                            <Star
                              className={`w-3.5 h-3.5 ${
                                isPinned ? 'fill-amber-400 text-amber-400' : 'text-slate-500'
                              }`}
                            />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => toggleCompare(c.id, e)}
                            title="Add to side-by-side comparison"
                            className={`p-1 rounded border text-[10px] transition ${
                              isCompared
                                ? 'bg-indigo-900 text-indigo-200 border-indigo-500'
                                : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                            }`}
                          >
                            <GitCompare className="w-3 h-3" />
                          </button>
                        </div>
                      </td>

                      {/* Symbol & Name */}
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded bg-slate-800 border border-slate-700 flex flex-col items-center justify-center font-bold shrink-0">
                            <span className="text-white">{c.symbol}</span>
                            <span className="text-[9px] text-slate-400">{c.primaryTimeframe}</span>
                          </div>
                          <div>
                            <div className="text-xs font-bold text-white flex items-center gap-1.5">
                              <span>{c.name}</span>
                              <span className="text-slate-500 font-normal">&middot; {c.assetClass}</span>
                            </div>
                            <div className="text-[10px] text-slate-500 mt-0.5 flex items-center gap-1">
                              <Clock className="w-3 h-3 text-slate-500" />
                              <span>{c.groupedSignalsCount} merged signals</span>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Setup Type */}
                      <td className="py-3 px-3">
                        <div className="text-[11px] font-semibold text-cyan-300">
                          {c.setupType.replace(/_/g, ' ')}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5 tabular-nums">
                          Squeeze: {c.technical.squeezePercentile}%
                        </div>
                      </td>

                      {/* Price & Change */}
                      <td className="py-3 px-3 tabular-nums">
                        <div className="text-xs font-bold text-slate-100">
                          ${c.currentPrice.toLocaleString()}
                        </div>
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
                      <td className="py-3 px-3 tabular-nums">
                        <div className="flex items-center gap-1.5">
                          <Volume2 className="w-3 h-3 text-cyan-400" />
                          <span className="text-cyan-300 font-bold">{c.relativeVolume.toFixed(1)}x</span>
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          RS: <span className="text-emerald-400 font-bold">{c.technical.rsRatingVsBenchmark}</span>
                        </div>
                      </td>

                      {/* Quality & Net R:R */}
                      <td className="py-3 px-3 tabular-nums">
                        <div className="text-xs font-bold text-white">
                          Score {c.tradeQuality.tradeQualityScore.toFixed(1)}
                        </div>
                        <div className="text-[10px] text-cyan-300">
                          Net {c.netRewardToRiskRatio.toFixed(2)}R
                        </div>
                      </td>

                      {/* Vetting Status */}
                      <td className="py-3 px-3">
                        {isShortlisted ? (
                          <div className="inline-flex items-center gap-1 text-emerald-400 font-semibold text-[11px]">
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>Shortlist</span>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1 text-rose-400 font-semibold text-[11px]">
                            <ShieldAlert className="w-3.5 h-3.5" />
                            <span>Veto ({c.highestPassedStage})</span>
                          </div>
                        )}
                        <div className="text-[10px] text-slate-400 mt-0.5 truncate max-w-[140px]">
                          {isShortlisted ? 'Stage D cleared' : c.vetoReason?.split(':')[1] || 'Veto triggered'}
                        </div>
                      </td>

                      {/* Forecast Return vs Calibrated Probability */}
                      <td className="py-3 px-3 tabular-nums">
                        <div className="text-xs font-bold text-cyan-400">
                          +{c.ensembleForecastReturn}% Exp.
                        </div>
                        <div className="text-[10px] text-emerald-400">
                          {c.calibratedWinProbability}% Win Prob
                        </div>
                      </td>

                      {/* Action */}
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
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
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
