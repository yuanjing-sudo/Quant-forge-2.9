/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  ChevronRight,
  Layers,
  Sparkles,
  BarChart3,
  ShieldCheck,
  Search,
  PenTool,
} from 'lucide-react';
import { OpportunityCandidate } from '../types/market';

interface BreadcrumbsProps {
  candidate: OpportunityCandidate;
  activeTab: string;
  onNavigateToTab: (tab: string) => void;
  onOpenCustomSearch: () => void;
  onOpenStudio: () => void;
}

export const Breadcrumbs: React.FC<BreadcrumbsProps> = ({
  candidate,
  activeTab,
  onNavigateToTab,
  onOpenCustomSearch,
  onOpenStudio,
}) => {
  const tabNames: Record<string, string> = {
    pipeline: 'Survival Pipeline & Funnel',
    queue: 'Opportunity Queue',
    vetting: 'Multi-Stage Vetting Audit',
    ensemble: 'Ensemble Uncertainty Lab',
    technical: 'Technical Structure & Geometry',
    catalysts: 'Catalyst & Fundamental Intelligence',
    risk: 'Risk, Reward & Quality Evaluator',
    backtest: 'Walk-Forward Backtesting',
    regime: 'Market Regime & Breadth',
    analyst: 'Adversarial AI Analyst',
    monitor: 'Live Execution Monitor',
    studio: 'Interactive Chart Studio & Drawing Lab',
    simulator: 'Monte Carlo Trade Execution Simulator',
    correlation: 'D3 Cross-Asset Correlation Matrix',
    models: '32 Frontier Quantitative Model Registry',
    'macro-terminal': 'Multi-Asset Macro Terminal & Leaderboard',
    vault: 'Strategy Vault & Version Control',
  };

  return (
    <div className="bg-slate-900/60 border-b border-slate-800/80 px-4 py-2 text-xs font-mono">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
        {/* Breadcrumb Trail */}
        <div className="flex items-center gap-1.5 flex-wrap text-slate-400">
          <button
            onClick={() => onNavigateToTab('pipeline')}
            className="hover:text-cyan-400 text-slate-300 font-semibold flex items-center gap-1 transition"
          >
            <Layers className="w-3.5 h-3.5 text-cyan-400" />
            <span>Universe Scan</span>
          </button>

          <ChevronRight className="w-3.5 h-3.5 text-slate-600 shrink-0" />

          <button
            onClick={() => onNavigateToTab('queue')}
            className="hover:text-slate-200 transition"
          >
            <span className="px-1.5 py-0.2 rounded bg-slate-800 text-slate-300 border border-slate-700 text-[10px]">
              {candidate.assetClass}
            </span>
          </button>

          <ChevronRight className="w-3.5 h-3.5 text-slate-600 shrink-0" />

          <button
            onClick={() => onNavigateToTab('risk')}
            className="font-bold text-white hover:text-cyan-300 transition flex items-center gap-1"
          >
            <span>{candidate.symbol}</span>
            <span className="text-[10px] text-slate-400 font-normal">(${candidate.currentPrice.toLocaleString()})</span>
          </button>

          <ChevronRight className="w-3.5 h-3.5 text-slate-600 shrink-0" />

          <button
            onClick={() => onNavigateToTab('technical')}
            className="text-cyan-300 hover:underline truncate max-w-[180px]"
          >
            {candidate.setupType.replace(/_/g, ' ')}
          </button>

          <ChevronRight className="w-3.5 h-3.5 text-slate-600 shrink-0" />

          <span className="text-emerald-400 font-semibold">
            {tabNames[activeTab] || activeTab}
          </span>
        </div>

        {/* Quick Action Badges */}
        <div className="flex items-center gap-2">
          <button
            onClick={onOpenCustomSearch}
            className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300 font-bold border border-cyan-800/40 text-[11px] flex items-center gap-1.5 transition shadow-sm"
          >
            <Search className="w-3 h-3 text-cyan-400" />
            <span>Analyze ANY Asset with AI</span>
          </button>

          <button
            onClick={onOpenStudio}
            className="px-2.5 py-1 rounded bg-indigo-900/60 hover:bg-indigo-800 text-indigo-200 font-bold border border-indigo-700/60 text-[11px] flex items-center gap-1.5 transition shadow-sm"
          >
            <PenTool className="w-3 h-3 text-indigo-400" />
            <span>Chart Studio &amp; Drawing Lab</span>
          </button>
        </div>
      </div>
    </div>
  );
};
