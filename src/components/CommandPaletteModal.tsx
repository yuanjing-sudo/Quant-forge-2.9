/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { Search, Layers, Calculator, Sparkles, X, ArrowRight } from 'lucide-react';
import { OpportunityCandidate } from '../types/market.ts';
import { QUANT_SUITE_TOOLS, QuantToolMeta } from './QuantResearchSuiteView.tsx';

interface CommandPaletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  candidates: OpportunityCandidate[];
  onSelectCandidate: (c: OpportunityCandidate) => void;
  onNavigateToTab: (tab: string) => void;
  onSelectQuantTool: (tool: QuantToolMeta) => void;
  onOpenCustomSearch: () => void;
}

const WORKSPACE_LIST: Array<{ id: string; title: string; group: string }> = [
  { id: 'pipeline', title: '01. Survival Pipeline & Funnel', group: 'Workspaces' },
  { id: 'queue', title: '02. Opportunity Queue & Watchlist', group: 'Workspaces' },
  { id: 'vetting', title: '03. Multi-Stage Vetting Audit', group: 'Workspaces' },
  { id: 'ensemble', title: '04. Ensemble & Uncertainty Lab', group: 'Workspaces' },
  { id: 'models', title: '05. 32 Frontier Model Registry', group: 'Workspaces' },
  { id: 'technical', title: '06. Technical Structure, Fib & Pivots', group: 'Workspaces' },
  { id: 'studio', title: '07. Interactive Chart Studio', group: 'Workspaces' },
  { id: 'simulator', title: '08. Monte Carlo Trade Simulator', group: 'Workspaces' },
  { id: 'correlation', title: '09. D3 Cross-Asset Correlation', group: 'Workspaces' },
  { id: 'catalysts', title: '10. Catalysts, Heatmap & Watchdog', group: 'Workspaces' },
  { id: 'risk', title: '11. Risk Evaluator, Hedge & Ruin', group: 'Workspaces' },
  { id: 'backtest', title: '12. Walk-Forward Backtest & Cone', group: 'Workspaces' },
  { id: 'regime', title: '13. Macro Regime & Yield Curve', group: 'Workspaces' },
  { id: 'analyst', title: '14. Adversarial AI Analyst', group: 'Workspaces' },
  { id: 'monitor', title: '15. Live Monitor, Alerts & Tax Lots', group: 'Workspaces' },
  { id: 'macro-terminal', title: '16. Multi-Asset Macro Terminal', group: 'Workspaces' },
  { id: 'vault', title: '17. Strategy Vault & Version Control', group: 'Workspaces' },
  { id: 'quant-lab', title: '18. Quant Research Suite (20 Tools)', group: 'Workspaces' },
];

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  isOpen,
  onClose,
  candidates,
  onSelectCandidate,
  onNavigateToTab,
  onSelectQuantTool,
  onOpenCustomSearch,
}) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!isOpen) setQuery('');
  }, [isOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const q = query.trim().toLowerCase();

  const matchingWorkspaces = useMemo(
    () =>
      WORKSPACE_LIST.filter(
        (w) => !q || w.title.toLowerCase().includes(q) || w.id.toLowerCase().includes(q)
      ).slice(0, 6),
    [q]
  );

  const matchingCandidates = useMemo(
    () =>
      candidates
        .filter(
          (c) =>
            !q ||
            c.symbol.toLowerCase().includes(q) ||
            c.name.toLowerCase().includes(q) ||
            c.assetClass.toLowerCase().includes(q)
        )
        .slice(0, 6),
    [candidates, q]
  );

  const matchingQuantTools = useMemo(
    () =>
      QUANT_SUITE_TOOLS.filter(
        (t) =>
          !q ||
          t.name.toLowerCase().includes(q) ||
          t.subtitle.toLowerCase().includes(q) ||
          t.desk.toLowerCase().includes(q)
      ).slice(0, 6),
    [q]
  );

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-start justify-center pt-16 px-4 font-mono text-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-slate-900 border border-slate-700 rounded-xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-800 bg-slate-950">
          <Search className="w-4 h-4 text-cyan-400 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to workspace, ticker, Black-Scholes, Sabr, Kelly, Fib, Watchdog..."
            className="flex-1 bg-transparent text-slate-100 placeholder-slate-500 focus:outline-none text-sm"
            autoFocus
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-[420px] overflow-y-auto p-3 space-y-4">
          {matchingCandidates.length > 0 && (
            <div className="space-y-1">
              <div className="text-[10px] uppercase tracking-wider text-slate-500 px-2">
                Instruments
              </div>
              {matchingCandidates.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    onSelectCandidate(c);
                    onClose();
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-800/80 flex items-center justify-between transition"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-bold text-white w-14">{c.symbol}</span>
                    <span className="text-slate-300">{c.name}</span>
                    <span className="text-slate-500">&middot; {c.assetClass}</span>
                  </div>
                  <div className="flex items-center gap-3 tabular-nums">
                    <span className="text-slate-200">${c.currentPrice.toLocaleString()}</span>
                    <span className={c.change24h >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                      {c.change24h >= 0 ? '+' : ''}
                      {c.change24h.toFixed(2)}%
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}

          {matchingQuantTools.length > 0 && (
            <div className="space-y-1">
              <div className="text-[10px] uppercase tracking-wider text-slate-500 px-2">
                Quant Research Tools
              </div>
              {matchingQuantTools.map((tool) => (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => {
                    onSelectQuantTool(tool);
                    onNavigateToTab('quant-lab');
                    onClose();
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-800/80 flex items-center justify-between transition"
                >
                  <div className="flex items-center gap-2">
                    <Calculator className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                    <span className="text-slate-100 font-semibold">
                      {tool.number}. {tool.name}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400 truncate max-w-[200px]">
                    {tool.subtitle}
                  </span>
                </button>
              ))}
            </div>
          )}

          {matchingWorkspaces.length > 0 && (
            <div className="space-y-1">
              <div className="text-[10px] uppercase tracking-wider text-slate-500 px-2">
                Workspaces
              </div>
              {matchingWorkspaces.map((ws) => (
                <button
                  key={ws.id}
                  type="button"
                  onClick={() => {
                    onNavigateToTab(ws.id);
                    onClose();
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-800/80 flex items-center justify-between transition"
                >
                  <div className="flex items-center gap-2">
                    <Layers className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <span className="text-slate-100">{ws.title}</span>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
                </button>
              ))}
            </div>
          )}

          <div className="pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCustomSearch();
              }}
              className="w-full py-2 px-3 rounded-lg bg-cyan-950/60 hover:bg-cyan-900 text-cyan-200 border border-cyan-800/60 font-semibold flex items-center justify-between transition"
            >
              <span className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-cyan-400" />
                Analyze Any Custom Global Ticker with AI &amp; Quant Pipeline
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
