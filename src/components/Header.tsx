/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  ShieldAlert,
  Activity,
  RefreshCw,
  Search,
  Filter,
  BarChart3,
  Layers,
  Sparkles,
  TrendingUp,
  PenTool,
  Sliders,
  Bot,
  Globe,
  LogIn,
  LogOut,
  User,
  Network,
  Cpu,
  FolderGit2,
  Calculator,
} from 'lucide-react';
import { MacroRegimeState } from '../types/market.ts';

interface HeaderProps {
  regime: MacroRegimeState;
  onRescan: () => void;
  isScanning: boolean;
  totalScanned: number;
  shortlistCount: number;
  indices: Array<{ symbol: string; name: string; price: number; change: number }>;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  onOpenCustomSearch?: () => void;
  onOpenChatAdvisor?: () => void;
  onOpenSearchIntel?: () => void;
  onOpenLiveSources?: () => void;
  currentUser?: any;
  onSignIn?: () => void;
  onSignOut?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  regime,
  onRescan,
  isScanning,
  totalScanned,
  shortlistCount,
  indices,
  activeTab,
  setActiveTab,
  searchQuery,
  setSearchQuery,
  onOpenCustomSearch,
  onOpenChatAdvisor,
  onOpenSearchIntel,
  onOpenLiveSources,
  currentUser,
  onSignIn,
  onSignOut,
}) => {
  return (
    <header className="border-b border-slate-800 bg-slate-950/95 sticky top-0 z-40 backdrop-blur-md">
      {/* Real-time multi-source market ticker ribbon */}
      <div className="bg-slate-900/80 border-b border-slate-800/80 px-4 py-1.5 text-xs flex items-center justify-between overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-4 shrink-0">
          {onOpenLiveSources ? (
            <button
              onClick={onOpenLiveSources}
              className="flex items-center gap-2 px-2 py-0.5 rounded bg-emerald-950/70 hover:bg-emerald-900 border border-emerald-800/80 text-emerald-300 font-mono text-[11px] font-bold transition shadow-sm"
              title="Click to view all 6 free live financial sources and API health status"
            >
              <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>LIVE FEEDS (6 FREE SOURCES):</span>
              <span className="text-slate-300 font-normal">Yahoo &bull; Coinbase &bull; Binance &bull; DefiLlama &bull; F&amp;G &bull; ECB</span>
            </button>
          ) : (
            <div className="flex items-center gap-2 text-slate-400 font-mono text-[11px]">
              <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-semibold text-slate-200">LIVE MARKETS:</span>
              <span className="text-slate-400">Yahoo &bull; Coinbase &bull; Binance &bull; DefiLlama &bull; ECB</span>
            </div>
          )}

          <div className="h-3 w-px bg-slate-800" />

          {indices.map((idx) => {
            const isPos = idx.change >= 0;
            return (
              <div key={idx.symbol} className="flex items-center gap-1.5 font-mono">
                <span className="font-semibold text-slate-300">{idx.symbol}</span>
                <span className="text-slate-100">
                  {idx.symbol === 'BTC' || idx.symbol === 'ETH' || idx.symbol === 'SPX' || idx.symbol === 'NDX' || idx.symbol === 'GOLD' || idx.symbol === 'BRENT'
                    ? `$${idx.price.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}`
                    : idx.symbol === 'US10Y'
                    ? `${idx.price.toFixed(2)}%`
                    : idx.price.toFixed(2)}
                </span>
                <span
                  className={`text-[10px] px-1 py-0.5 rounded ${
                    isPos ? 'bg-emerald-950/80 text-emerald-400 border border-emerald-800/40' : 'bg-rose-950/80 text-rose-400 border border-rose-800/40'
                  }`}
                >
                  {isPos ? '+' : ''}
                  {idx.change.toFixed(2)}%
                </span>
              </div>
            );
          })}
        </div>

        {/* Current Macro Regime Badge & Fear and Greed */}
        <div className="hidden lg:flex items-center gap-3 pl-4 shrink-0 font-mono text-xs">
          <div
            onClick={() => setActiveTab('macro-terminal')}
            className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-rose-950/70 text-rose-300 border border-rose-800/70 text-[11px] font-bold cursor-pointer hover:bg-rose-900 transition"
            title="Click to open Macro Terminal & Fear/Greed Leaderboard"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse" />
            <span>F&amp;G: {regime.cryptoFearGreedIndex ?? 28} (Fear)</span>
          </div>

          <span className="text-slate-400 text-[11px]">MACRO REGIME:</span>
          <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-cyan-950/70 text-cyan-300 border border-cyan-800/50 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
            {regime.regimeName.split(':')[0]} ({regime.confidence}% Conf)
          </span>
        </div>
      </div>

      {/* Main App Bar */}
      <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-4">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-cyan-500 via-indigo-600 to-purple-600 p-0.5 shadow-lg shadow-cyan-500/10 flex items-center justify-center">
            <div className="w-full h-full bg-slate-950 rounded-[7px] flex items-center justify-center">
              <Layers className="w-5 h-5 text-cyan-400" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold tracking-tight text-white font-mono">
                QUANT<span className="text-cyan-400">FORGE</span>
              </span>
              <span className="px-1.5 py-0.2 text-[10px] uppercase font-mono font-bold tracking-wider rounded bg-slate-800 text-slate-300 border border-slate-700">
                PRO VETTING
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-mono">
              Institutional Multi-Stage Market Engine &amp; Adversarial Research
            </p>
          </div>
        </div>

        {/* Search & Global Stats */}
        <div className="flex items-center gap-2 flex-1 max-w-md">
          <div className="relative w-full">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search ticker across 348,520 assets (NVDA, XAU, BTC, SUI)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-slate-900 border border-slate-800 rounded-md text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500/80 transition font-mono"
            />
          </div>

          {onOpenCustomSearch && (
            <button
              type="button"
              onClick={onOpenCustomSearch}
              className="px-2.5 py-1.5 rounded-md bg-cyan-950 hover:bg-cyan-900 text-cyan-300 font-mono text-[11px] font-bold border border-cyan-800 shrink-0 flex items-center gap-1 transition shadow-sm"
              title="Type any asset name to run full AI and quantitative algorithm analysis"
            >
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              <span>Scan Asset</span>
            </button>
          )}
        </div>

        {/* Quick Tools & Auth */}
        <div className="flex items-center gap-2 font-mono text-xs">
          {/* 32 Frontier Prediction Models Trigger */}
          <button
            onClick={() => setActiveTab('models')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded transition ${
              activeTab === 'models'
                ? 'bg-purple-900 text-purple-200 border border-purple-500 font-bold'
                : 'bg-purple-950/70 hover:bg-purple-900 text-purple-300 border border-purple-800'
            }`}
            title="Open 32 Frontier Quantitative Model Registry & Prediction Engine"
          >
            <Cpu className="w-3.5 h-3.5 text-purple-400" />
            <span className="hidden sm:inline">32 Prediction Models</span>
          </button>

          {/* Live Feeds Monitor Trigger */}
          {onOpenLiveSources && (
            <button
              onClick={onOpenLiveSources}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-emerald-950/60 hover:bg-emerald-900 text-emerald-300 border border-emerald-800 transition"
              title="View all 6 free live market data providers"
            >
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="hidden sm:inline">Live Feeds (6)</span>
            </button>
          )}

          {/* Google Search Intel Trigger */}
          {onOpenSearchIntel && (
            <button
              onClick={onOpenSearchIntel}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-blue-950/60 hover:bg-blue-900 text-blue-300 border border-blue-800 transition"
              title="Ground analysis with real-time Google Search"
            >
              <Globe className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Search Intel</span>
            </button>
          )}

          {/* AI Advisor Chat Trigger */}
          {onOpenChatAdvisor && (
            <button
              onClick={onOpenChatAdvisor}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-amber-950/60 hover:bg-amber-900 text-amber-300 border border-amber-800 transition"
              title="Open Multi-Turn Gemini Quant Chat Advisor"
            >
              <Bot className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">AI Advisor</span>
            </button>
          )}

          {/* User Sign-In / Account Dropdown */}
          {currentUser ? (
            <div className="flex items-center gap-2 pl-1 border-l border-slate-800">
              <div className="w-7 h-7 rounded-full bg-cyan-950 border border-cyan-700 flex items-center justify-center text-cyan-300 font-bold text-xs" title={currentUser.email}>
                {currentUser.displayName ? currentUser.displayName[0].toUpperCase() : 'Q'}
              </div>
              <button
                onClick={onSignOut}
                className="p-1.5 text-slate-400 hover:text-white rounded hover:bg-slate-800"
                title="Sign Out"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              onClick={onSignIn}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-750 text-slate-200 border border-slate-700 transition"
            >
              <LogIn className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden sm:inline">Sign In</span>
            </button>
          )}

          <div className="h-4 w-px bg-slate-800 hidden sm:block" />

          {/* Universe Counter */}
          <div className="hidden sm:flex items-center gap-2 bg-slate-900/90 border border-slate-800 px-2.5 py-1.5 rounded">
            <span className="text-slate-400 text-[11px]">Universe:</span>
            <span className="text-slate-200 font-bold text-[11px]">348,520</span>
          </div>

          {/* Run Scan */}
          <button
            onClick={onRescan}
            disabled={isScanning}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium border transition ${
              isScanning
                ? 'bg-slate-800 text-slate-400 border-slate-700 cursor-not-allowed'
                : 'bg-cyan-600 hover:bg-cyan-500 text-white border-cyan-500/50 shadow-sm shadow-cyan-600/30'
            }`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
            <span>{isScanning ? 'Screening...' : 'Scan'}</span>
          </button>
        </div>
      </div>

      {/* Primary Pipeline Navigation Tabs */}
      <div className="max-w-7xl mx-auto px-4 border-t border-slate-900 flex items-center gap-1 overflow-x-auto no-scrollbar text-xs font-mono">
        {[
          { id: 'pipeline', label: '1. Pipeline & Funnel (Stage A-D)', icon: Layers },
          { id: 'queue', label: '2. Opportunity Queue', icon: Filter },
          { id: 'vetting', label: '3. Multi-Stage Vetting Audit', icon: ShieldAlert },
          { id: 'ensemble', label: '4. Ensemble & Uncertainty', icon: Sparkles },
          { id: 'models', label: '5. 32 Frontier Model Registry', icon: Cpu },
          { id: 'technical', label: '6. Technical & Squeeze', icon: BarChart3 },
          { id: 'studio', label: '7. Chart Studio & Drawing Lab', icon: PenTool },
          { id: 'simulator', label: '8. Trade Execution Simulator', icon: Sliders },
          { id: 'correlation', label: '9. D3 Correlation Matrix', icon: Network },
          { id: 'catalysts', label: '10. Catalysts & Sentiment Heatmap', icon: TrendingUp },
          { id: 'risk', label: '11. Risk, Reward & Quality Evaluator', icon: ShieldAlert },
          { id: 'backtest', label: '12. Walk-Forward Backtesting', icon: Activity },
          { id: 'regime', label: '13. Market Regime & Breadth', icon: Activity },
          { id: 'analyst', label: '14. Adversarial AI Analyst', icon: Sparkles },
          { id: 'monitor', label: '15. Live Monitor & Decision Log', icon: Activity },
          { id: 'macro-terminal', label: '16. Multi-Asset Macro Terminal', icon: Globe },
          { id: 'vault', label: '17. Strategy Vault & Version Control', icon: FolderGit2 },
          { id: 'quant-lab', label: '18. Quant Research Suite (20 Tools)', icon: Calculator },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-3 py-2 border-b-2 whitespace-nowrap transition ${
                isActive
                  ? 'border-cyan-400 text-cyan-300 bg-cyan-950/30 font-semibold'
                  : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </header>
  );
};
