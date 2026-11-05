/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { OpportunityCandidate } from '../types/market';
import {
  Search,
  Sparkles,
  Cpu,
  X,
  ArrowRight,
  TrendingUp,
  ShieldCheck,
  Award,
  Layers,
  Activity,
  AlertCircle,
} from 'lucide-react';
import { analyzeCustomAssetQuery } from '../services/pipelineEngine';

interface CustomAssetModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectCandidate?: (candidate: OpportunityCandidate) => void;
  onNavigateToTab?: (tab: string) => void;
  onAssetLoaded?: (candidate: OpportunityCandidate) => void;
}

export const CustomAssetModal: React.FC<CustomAssetModalProps> = ({
  isOpen,
  onClose,
  onSelectCandidate,
  onNavigateToTab,
  onAssetLoaded,
}) => {
  const [query, setQuery] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [resultCandidate, setResultCandidate] = useState<OpportunityCandidate | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setAnalyzing(true);
    setErrorMsg(null);

    try {
      // Call backend endpoint which uses Gemini 3.8 Flash + quant algorithms
      const res = await fetch('/api/asset/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: query.trim() }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.candidate) {
          setResultCandidate(data.candidate);
          setAnalyzing(false);
          return;
        }
      }

      // Local fallback
      const local = analyzeCustomAssetQuery(query.trim());
      setResultCandidate(local);
    } catch {
      const local = analyzeCustomAssetQuery(query.trim());
      setResultCandidate(local);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleLoadAsset = () => {
    if (resultCandidate) {
      if (onAssetLoaded) onAssetLoaded(resultCandidate);
      if (onSelectCandidate) onSelectCandidate(resultCandidate);
      onClose();
      if (onNavigateToTab) onNavigateToTab('studio');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 font-mono text-xs">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl space-y-4 p-5">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-cyan-950 border border-cyan-800 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-cyan-400" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                Instant AI &amp; Algorithmic Asset Analyzer
              </h2>
              <p className="text-[11px] text-slate-400">
                Type any stock, crypto, or commodity to identify all variables and setups
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded bg-slate-800 text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Input Form */}
        <form onSubmit={handleAnalyze} className="space-y-3">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Type any asset (e.g. AAPL, TSLA, MSFT, DOGE, SILVER, WTI, COIN, MSTR)..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                autoFocus
              />
            </div>
            <button
              type="submit"
              disabled={analyzing || !query.trim()}
              className={`px-4 py-2.5 rounded-lg font-bold text-white transition flex items-center gap-2 shrink-0 ${
                analyzing || !query.trim()
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  : 'bg-cyan-600 hover:bg-cyan-500 shadow-md shadow-cyan-600/30'
              }`}
            >
              <Cpu className={`w-4 h-4 ${analyzing ? 'animate-spin' : ''}`} />
              <span>{analyzing ? 'Analyzing...' : 'Analyze with AI'}</span>
            </button>
          </div>

          {/* Quick suggestions */}
          <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
            <span className="text-slate-500">Popular:</span>
            {['AAPL', 'TSLA', 'MSFT', 'SILVER', 'WTI', 'DOGE', 'COIN', 'MSTR'].map((tick) => (
              <button
                type="button"
                key={tick}
                onClick={() => setQuery(tick)}
                className="px-2 py-0.5 rounded bg-slate-950 text-slate-300 border border-slate-800 hover:border-slate-600 transition"
              >
                {tick}
              </button>
            ))}
          </div>
        </form>

        {/* Results Card */}
        {resultCandidate && (
          <div className="bg-slate-950 border border-cyan-500/80 rounded-xl p-4 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold text-white">{resultCandidate.symbol}</span>
                  <span className="text-sm text-slate-300 font-semibold">{resultCandidate.name}</span>
                  <span className="px-1.5 py-0.2 rounded bg-slate-800 text-slate-400 text-[10px]">
                    {resultCandidate.assetClass}
                  </span>
                </div>
                <div className="text-slate-400 text-xs mt-1">
                  Price: <strong className="text-white">${resultCandidate.currentPrice.toLocaleString()}</strong> &bull; RVOL: <strong className="text-cyan-400">{resultCandidate.relativeVolume}x</strong> &bull; RS: <strong className="text-emerald-400">{resultCandidate.technical.rsRatingVsBenchmark}/100</strong>
                </div>
              </div>

              <div className="text-right">
                <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800 font-bold text-[10px]">
                  {resultCandidate.tradeQuality.tradeGrade}
                </span>
                <div className="text-cyan-300 font-bold mt-1 text-xs">
                  Net R:R: {resultCandidate.tradeQuality.netRewardToRisk}:1
                </div>
              </div>
            </div>

            {/* Multiple Detected Setups */}
            <div className="space-y-2">
              <span className="font-bold text-slate-300 uppercase text-[10px] block">
                Identified Setups ({resultCandidate.detectedSetups?.length || 3}):
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {resultCandidate.detectedSetups?.map((s) => (
                  <div
                    key={s.id}
                    className="p-2.5 rounded bg-slate-900 border border-slate-800 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-bold text-white">
                        <span className="truncate">{s.name.split(':')[0]}</span>
                        {s.isBestSetup && <span className="text-emerald-400 text-[9px]">BEST</span>}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-1">
                        Gain: <span className="text-emerald-400">+{s.estimatedGainPct}%</span> &bull; Loss: <span className="text-rose-400">{s.estimatedLossPct}%</span>
                      </div>
                    </div>
                    <div className="text-[9px] text-slate-500 mt-1 pt-1 border-t border-slate-800">
                      Target: ${s.targetPrice1.toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Load Button */}
            <button
              onClick={handleLoadAsset}
              className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-600/30 text-xs"
            >
              <span>Load {resultCandidate.symbol} into Interactive Chart Studio &amp; Evaluator</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
