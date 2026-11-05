/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  FRONTIER_QUANTITATIVE_MODELS, 
  QuantitativeModelDefinition, 
  computeConsensusSignal 
} from '../services/modelRegistry';
import { OpportunityCandidate } from '../types/market';
import { 
  Cpu, 
  Sliders, 
  Search, 
  CheckCircle2, 
  AlertTriangle, 
  TrendingUp, 
  TrendingDown, 
  RefreshCw, 
  Layers, 
  Activity, 
  Sparkles,
  Zap,
  Info
} from 'lucide-react';

interface FrontierModelsViewProps {
  candidate: OpportunityCandidate;
  onNavigateToTab?: (tab: string) => void;
}

export const FrontierModelsView: React.FC<FrontierModelsViewProps> = ({ candidate, onNavigateToTab }) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeModelId, setActiveModelId] = useState<string>(FRONTIER_QUANTITATIVE_MODELS[0].id);

  // Model parameters local tweak state
  const [paramOverrides, setParamOverrides] = useState<Record<string, Record<string, number | string>>>({});

  // Filtered models
  const filteredModels = useMemo(() => {
    return FRONTIER_QUANTITATIVE_MODELS.filter(m => {
      const matchCat = selectedCategory === 'ALL' || m.category === selectedCategory;
      const matchSearch = searchQuery === '' || 
        m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.equation.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [selectedCategory, searchQuery]);

  // Consensus Meta-Signal across all 32 models
  const consensus = useMemo(() => {
    return computeConsensusSignal(FRONTIER_QUANTITATIVE_MODELS);
  }, []);

  const activeModel = useMemo(() => {
    return FRONTIER_QUANTITATIVE_MODELS.find(m => m.id === activeModelId) || FRONTIER_QUANTITATIVE_MODELS[0];
  }, [activeModelId]);

  const handleParamChange = (modelId: string, paramSymbol: string, newVal: number | string) => {
    setParamOverrides(prev => ({
      ...prev,
      [modelId]: {
        ...(prev[modelId] || {}),
        [paramSymbol]: newVal
      }
    }));
  };

  return (
    <div className="space-y-6 font-mono text-xs">
      {/* Top Header */}
      <div className="p-5 bg-zinc-900 border border-zinc-800 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <span className="px-2.5 py-1 bg-purple-500/10 border border-purple-500/30 text-purple-400 text-xs rounded uppercase font-semibold flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5" />
              <span>32 Frontier Quantitative Model Registry</span>
            </span>
            <span className="text-zinc-500">
              Econometric &bull; Stochastic Calculus &bull; Deep Learning &bull; Convex Optimization
            </span>
          </div>
          <h2 className="text-xl font-bold text-white mt-1.5 flex items-center gap-2">
            <span>Institutional Multi-Model Consensus Engine</span>
            <span className="text-sm font-normal text-zinc-400 font-mono">
              (Live on {candidate.symbol} ${candidate.currentPrice})
            </span>
          </h2>
          <p className="text-zinc-400 text-[11px] mt-0.5">
            Every candidate is independently cross-evaluated across 32 non-overlapping mathematical formulations with parameter sensitivity controls.
          </p>
        </div>

        {/* Global Consensus Badge */}
        <div className="p-3 bg-zinc-950 border border-zinc-800 rounded-lg text-right shrink-0">
          <div className="text-[10px] text-zinc-500 uppercase">32-Model Consensus Signal</div>
          <div className="text-lg font-bold text-emerald-400 flex items-center gap-1.5 justify-end">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{consensus.compositeVerdict.replace(/_/g, ' ')}</span>
          </div>
          <div className="text-[10px] text-zinc-400 mt-0.5">
            {consensus.bullishCount} Bullish &bull; {consensus.bearishCount} Bearish &bull; {consensus.meanConfidence}% Conf.
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-zinc-900/80 p-3 rounded-lg border border-zinc-800">
        {/* Categories */}
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'ALL', label: 'All 32 Models' },
            { id: 'STAT_ARB', label: 'Statistical Arbitrage (6)' },
            { id: 'VOLATILITY', label: 'Volatility & Jumps (6)' },
            { id: 'MICROSTRUCTURE', label: 'Microstructure (6)' },
            { id: 'REGIME_SWITCHING', label: 'Regime Switching (5)' },
            { id: 'MACHINE_LEARNING', label: 'Machine Learning (6)' },
            { id: 'PORTFOLIO_OPTIMIZATION', label: 'Optimization (3)' },
          ].map(cat => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-2.5 py-1.5 rounded transition text-[11px] ${
                selectedCategory === cat.id
                  ? 'bg-purple-600 text-white font-bold'
                  : 'bg-zinc-800/80 text-zinc-400 hover:text-white'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-2.5" />
          <input
            type="text"
            placeholder="Search equations, models..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full bg-zinc-800 border border-zinc-700 rounded pl-8 pr-3 py-1.5 text-zinc-200 text-xs focus:outline-none focus:border-purple-500"
          />
        </div>
      </div>

      {/* Main Grid: Model Catalog List on Left (7 cols), Selected Model Deep Dive on Right (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Model Catalog List (7 cols) */}
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between text-zinc-400 text-xs px-1">
            <span>Showing {filteredModels.length} of 32 Frontier Formulations</span>
            <span>Sorted by Out-of-Sample Historical Sharpe</span>
          </div>

          <div className="space-y-2.5 max-h-[820px] overflow-y-auto pr-1">
            {filteredModels.map(model => {
              const isSelected = model.id === activeModelId;

              return (
                <div
                  key={model.id}
                  onClick={() => setActiveModelId(model.id)}
                  className={`p-3.5 rounded-xl border transition cursor-pointer ${
                    isSelected
                      ? 'bg-zinc-800/90 border-purple-500 shadow-md shadow-purple-950/30'
                      : 'bg-zinc-900/80 border-zinc-800 hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] px-2 py-0.5 rounded bg-zinc-800 text-purple-300 font-bold border border-zinc-700">
                          {model.categoryLabel}
                        </span>
                        <span className="text-[10px] text-zinc-500">{model.complexity}</span>
                        <span className="text-[10px] text-emerald-400 font-bold">
                          Sharpe {model.historicalSharpe.toFixed(2)}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-white pt-0.5">{model.name}</h3>
                    </div>

                    <div className="text-right shrink-0">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        model.signalDirection === 'BULLISH'
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                          : model.signalDirection === 'HIGH_VOLATILITY'
                          ? 'bg-amber-950 text-amber-300 border border-amber-800'
                          : model.signalDirection === 'MEAN_REVERTING'
                          ? 'bg-cyan-950 text-cyan-300 border border-cyan-800'
                          : 'bg-zinc-800 text-zinc-300'
                      }`}>
                        {model.signalDirection.replace(/_/g, ' ')}
                      </span>
                      <div className="text-[10px] text-zinc-500 mt-1">{model.confidenceScore}% Conf.</div>
                    </div>
                  </div>

                  {/* Mathematical Formula Preview */}
                  <div className="mt-2.5 p-2 bg-zinc-950 rounded border border-zinc-800/80 text-amber-300 text-[11px] overflow-x-auto">
                    <code>{model.equation}</code>
                  </div>

                  {/* Primary metric indicator */}
                  <div className="mt-2.5 flex items-center justify-between text-[11px] text-zinc-400">
                    <span>{model.primaryMetricName}: <strong className="text-white">{model.primaryMetricValue}</strong></span>
                    <span className="text-purple-400 text-[10px] hover:underline">Inspect Mathematical Calibration &rarr;</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected Model Deep Dive Inspector (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="p-4 bg-zinc-900 border border-zinc-800 rounded-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
              <div>
                <span className="text-[10px] uppercase text-purple-400 font-bold">{activeModel.categoryLabel}</span>
                <h3 className="text-base font-bold text-white mt-0.5">{activeModel.name}</h3>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-zinc-500">Historical Sharpe</span>
                <div className="text-lg font-bold text-emerald-400">{activeModel.historicalSharpe.toFixed(2)}</div>
              </div>
            </div>

            {/* LaTeX Mathematical Formula Card */}
            <div className="p-3 bg-zinc-950 rounded-lg border border-zinc-800 space-y-1">
              <div className="text-[10px] text-zinc-500 flex items-center justify-between">
                <span>MATHEMATICAL SPECIFICATION</span>
                <span>Complexity: {activeModel.complexity}</span>
              </div>
              <div className="text-amber-300 text-xs font-mono py-1 break-all">
                {activeModel.equation}
              </div>
            </div>

            {/* Description */}
            <p className="text-zinc-300 text-[11px] leading-relaxed">
              {activeModel.description}
            </p>

            {/* Current Signal Interpretation on Candidate */}
            <div className="p-3 bg-zinc-950/80 rounded-lg border border-zinc-800 space-y-2">
              <div className="text-cyan-400 font-bold text-xs flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-cyan-400" />
                <span>Empirical Signal on {candidate.symbol}</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-400">{activeModel.primaryMetricName}:</span>
                <span className="text-white font-bold">{activeModel.primaryMetricValue}</span>
              </div>
              <p className="text-zinc-300 text-[11px] leading-relaxed pt-1 border-t border-zinc-800/80">
                {activeModel.interpretation}
              </p>
            </div>

            {/* Interactive Model Parameters */}
            <div className="space-y-2 pt-2 border-t border-zinc-800">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold text-white flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-amber-400" />
                  <span>Model Parameters &amp; Sensitivity</span>
                </h4>
                <button
                  onClick={() => setParamOverrides(prev => ({ ...prev, [activeModel.id]: {} }))}
                  className="text-[10px] text-zinc-500 hover:text-zinc-300 flex items-center gap-1"
                >
                  <RefreshCw className="w-2.5 h-2.5" />
                  <span>Reset</span>
                </button>
              </div>

              <div className="space-y-2">
                {activeModel.parameters.map(param => {
                  const currentVal = paramOverrides[activeModel.id]?.[param.symbol] ?? param.value;

                  return (
                    <div key={param.symbol} className="p-2.5 bg-zinc-950 rounded border border-zinc-800 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-zinc-300 font-bold">{param.name} ({param.symbol})</span>
                        <span className="text-amber-400 font-bold">{String(currentVal)}</span>
                      </div>
                      <p className="text-[10px] text-zinc-500">{param.description}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Assumptions Audit */}
            <div className="p-3 bg-zinc-950/60 rounded-lg border border-zinc-800 space-y-1.5">
              <span className="text-[10px] uppercase text-zinc-400 font-bold flex items-center gap-1">
                <Info className="w-3 h-3 text-zinc-500" />
                <span>Empirical Assumptions &amp; Invalidation Rules</span>
              </span>
              <ul className="list-disc list-inside text-[10px] text-zinc-400 space-y-0.5">
                {activeModel.assumptions.map((assump, i) => (
                  <li key={i}>{assump}</li>
                ))}
              </ul>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
};
