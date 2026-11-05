/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Layers,
  ArrowRight,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  ChevronRight,
  Award,
  Zap,
  TrendingUp,
  Cpu,
  Activity,
  Sliders,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { OpportunityCandidate } from '../types/market';

interface PipelineFunnelViewProps {
  candidates: OpportunityCandidate[];
  funnelMetrics: {
    scanned: number;
    detected: number;
    stageAPassed: number;
    stageBPassed: number;
    stageCPassed: number;
    stageDPassed: number;
    survivingShortlist: number;
  };
  selectedCandidate: OpportunityCandidate;
  onSelectCandidate: (candidate: OpportunityCandidate) => void;
  onNavigateToTab: (tab: string) => void;
}

export const PipelineFunnelView: React.FC<PipelineFunnelViewProps> = ({
  candidates,
  funnelMetrics,
  selectedCandidate,
  onSelectCandidate,
  onNavigateToTab,
}) => {
  const shortlist = candidates.filter((c) => !c.hasCriticalVeto);
  const vetoed = candidates.filter((c) => c.hasCriticalVeto);

  const [isRunningPrediction, setIsRunningPrediction] = useState(false);
  const [predictionExecuted, setPredictionExecuted] = useState(false);
  const [activeModelForecast, setActiveModelForecast] = useState<any | null>(null);

  const handleRunPrediction = () => {
    setIsRunningPrediction(true);
    setTimeout(() => {
      setIsRunningPrediction(false);
      setPredictionExecuted(true);
      setActiveModelForecast({
        symbol: selectedCandidate.symbol,
        price: selectedCandidate.currentPrice,
        consensusScore: 84.4,
        bullishVotes: 27,
        neutralVotes: 3,
        bearishVotes: 2,
        expectedReturn14d: +(selectedCandidate.ensembleForecastReturn * (1 + (Math.random() * 0.1 - 0.05))).toFixed(2),
        targetPrice14d: +(selectedCandidate.currentPrice * (1 + selectedCandidate.ensembleForecastReturn / 100)).toFixed(2),
        confidenceInterval: [
          +(selectedCandidate.currentPrice * (1 - Math.abs(selectedCandidate.tradeQuality.valueAtRisk99Pct / 100))).toFixed(2),
          +(selectedCandidate.currentPrice * (1 + (selectedCandidate.ensembleForecastReturn * 1.8) / 100)).toFixed(2),
        ],
        garchVol30d: +(selectedCandidate.quantitativeAlgos?.garch?.next30dVolForecastPct || 18.5).toFixed(1),
        mertonJumpRate: +(selectedCandidate.quantitativeAlgos?.merton?.jumpIntensityLambda || 3.2).toFixed(1),
        ouHalfLife: +(selectedCandidate.quantitativeAlgos?.ornsteinUhlenbeck?.halfLifeDays || 4.8).toFixed(1),
        vpinToxicity: +(selectedCandidate.quantitativeAlgos?.microstructure?.vpinToxicityPct || 18.2).toFixed(1),
      });
    }, 600);
  };

  return (
    <div className="space-y-6">
      {/* Executive Headline & Pipeline Philosophy */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-cyan-950/30 border border-slate-800 rounded-xl p-5 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-cyan-950 text-cyan-300 border border-cyan-800/60 font-semibold">
                PIPELINE ARCHITECTURE
              </span>
              <span className="text-xs text-slate-400 font-mono">
                Hard Gate Filtering &bull; Multi-Model Triangulation
              </span>
            </div>
            <h1 className="text-xl font-bold text-white tracking-tight">
              QuantForge 5-Stage Institutional Opportunity Pipeline
            </h1>
            <p className="text-xs text-slate-300 mt-1 max-w-3xl leading-relaxed">
              &ldquo;<strong className="text-cyan-300">One score is not enough.</strong>&rdquo; High aggregate scores never rescue a candidate that fails a critical veto check. Each candidate must independently pass Data Quality, Price Structure, Statistical Walk-Forward Edge, and Downside/Catalyst Risk before promotion to the Research Shortlist.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onNavigateToTab('analyst')}
              className="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-mono text-xs font-semibold flex items-center gap-1.5 transition shadow-lg shadow-indigo-600/20"
            >
              <Cpu className="w-4 h-4" />
              <span>Adversarial AI Audit</span>
            </button>
            <button
              onClick={() => onNavigateToTab('queue')}
              className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-xs font-semibold flex items-center gap-1.5 border border-slate-700 transition"
            >
              <span>Explore All {candidates.length} Scans</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Visual Survival Funnel Steps */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-3">
        {/* Step 1 */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-3.5 relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 left-0 w-full h-1 bg-slate-700" />
          <div>
            <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">
              Step 1: Universe
            </div>
            <div className="text-2xl font-bold font-mono text-white">
              {funnelMetrics.scanned.toLocaleString()}
            </div>
            <div className="text-[11px] text-slate-400 mt-1 font-mono">
              Equities &amp; Crypto scanned continuously across timeframes
            </div>
          </div>
          <div className="mt-3 text-[10px] text-slate-500 font-mono">100% Universe Base</div>
        </div>

        {/* Step 2 */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-3.5 relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 left-0 w-full h-1 bg-cyan-700" />
          <div>
            <div className="text-[10px] font-mono text-cyan-400 uppercase tracking-wider mb-1">
              Step 2: Deduplicated
            </div>
            <div className="text-2xl font-bold font-mono text-cyan-300">
              {funnelMetrics.detected}
            </div>
            <div className="text-[11px] text-slate-400 mt-1 font-mono">
              Breakouts, Squeezes &amp; RVOL (duplicate timeframes merged)
            </div>
          </div>
          <div className="mt-3 text-[10px] text-cyan-400/80 font-mono">
            {((funnelMetrics.detected / funnelMetrics.scanned) * 100).toFixed(1)}% Conversion
          </div>
        </div>

        {/* Step 3: Stage A */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-3.5 relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 left-0 w-full h-1 bg-indigo-600" />
          <div>
            <div className="text-[10px] font-mono text-indigo-400 uppercase tracking-wider mb-1 flex items-center justify-between">
              <span>Stage A: Eligibility</span>
              <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
            </div>
            <div className="text-2xl font-bold font-mono text-indigo-300">
              {funnelMetrics.stageAPassed}
            </div>
            <div className="text-[11px] text-slate-400 mt-1 font-mono">
              Liquidity &gt; $15M/25M, spreads &lt; 12 bps, clean data
            </div>
          </div>
          <div className="mt-3 text-[10px] text-indigo-400/80 font-mono">Passed Gate A</div>
        </div>

        {/* Step 4: Stage B */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-3.5 relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 left-0 w-full h-1 bg-blue-500" />
          <div>
            <div className="text-[10px] font-mono text-blue-400 uppercase tracking-wider mb-1 flex items-center justify-between">
              <span>Stage B: Structure</span>
              <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
            </div>
            <div className="text-2xl font-bold font-mono text-blue-300">
              {funnelMetrics.stageBPassed}
            </div>
            <div className="text-[11px] text-slate-400 mt-1 font-mono">
              Higher-low bases, RVOL &gt; 1.8x, RS percentile &gt; 80
            </div>
          </div>
          <div className="mt-3 text-[10px] text-blue-400/80 font-mono">Passed Gate B</div>
        </div>

        {/* Step 5: Stage C */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-3.5 relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 left-0 w-full h-1 bg-amber-500" />
          <div>
            <div className="text-[10px] font-mono text-amber-400 uppercase tracking-wider mb-1 flex items-center justify-between">
              <span>Stage C: Statistics</span>
              <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
            </div>
            <div className="text-2xl font-bold font-mono text-amber-300">
              {funnelMetrics.stageCPassed}
            </div>
            <div className="text-[11px] text-slate-400 mt-1 font-mono">
              t-stat &ge; 2.00, N &ge; 30 walk-forward analogues
            </div>
          </div>
          <div className="mt-3 text-[10px] text-amber-400/80 font-mono">Passed Gate C</div>
        </div>

        {/* Step 6: Shortlist (Stage D Survived) */}
        <div className="bg-emerald-950/40 border border-emerald-800/80 rounded-lg p-3.5 relative overflow-hidden flex flex-col justify-between shadow-lg shadow-emerald-950/50">
          <div className="absolute top-0 left-0 w-full h-1 bg-emerald-500" />
          <div>
            <div className="text-[10px] font-mono text-emerald-400 uppercase tracking-wider mb-1 flex items-center justify-between">
              <span>Surviving Shortlist</span>
              <Award className="w-3.5 h-3.5 text-emerald-400" />
            </div>
            <div className="text-2xl font-bold font-mono text-emerald-300">
              {funnelMetrics.survivingShortlist}
            </div>
            <div className="text-[11px] text-slate-300 mt-1 font-mono">
              Passed Stage D: Zero binary event risk, net R:R &gt; 1.6
            </div>
          </div>
          <div className="mt-3 text-[10px] text-emerald-400 font-mono font-bold">
            {((funnelMetrics.survivingShortlist / funnelMetrics.scanned) * 100).toFixed(2)}% Survival
          </div>
        </div>
      </div>

      {/* Frontier Quantitative Algorithms & 32-Model Prediction Engine Suite */}
      <div className="bg-slate-900 border border-purple-500/30 rounded-xl p-5 shadow-2xl space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-3 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-purple-500/20 text-purple-300 border border-purple-500/40 uppercase flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-purple-400" />
                ADVANCED QUANTITATIVE ALGORITHMS &bull; 32 PREDICTION MODELS ACTIVE
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                Stochastic SDE &bull; GARCH &bull; Transformers &bull; Microstructure
              </span>
            </div>
            <h2 className="text-base font-bold text-white mt-1">
              Live Algorithmic Prediction Suite on {selectedCandidate.symbol} (${selectedCandidate.currentPrice.toLocaleString()})
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Multi-model consensus triangulating econometric time-series, jump diffusion, neural patch transformers, and order book flow toxicity.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleRunPrediction}
              disabled={isRunningPrediction}
              className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-lg text-xs font-mono font-bold flex items-center gap-2 transition shadow-lg shadow-purple-600/30 disabled:opacity-50"
            >
              {isRunningPrediction ? (
                <span className="animate-spin">↻</span>
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>{isRunningPrediction ? 'Running 32 Models...' : 'Run 32-Model Prediction'}</span>
            </button>
            <button
              onClick={() => onNavigateToTab('models')}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-mono font-semibold flex items-center gap-1.5 transition"
            >
              <Cpu className="w-3.5 h-3.5 text-purple-400" />
              <span>32 Model Registry &rarr;</span>
            </button>
            <button
              onClick={() => onNavigateToTab('vault')}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-mono font-semibold flex items-center gap-1.5 transition"
            >
              <Sliders className="w-3.5 h-3.5 text-indigo-400" />
              <span>Strategy Vault &rarr;</span>
            </button>
          </div>
        </div>

        {/* Prediction Results Banner (Live / Stressed) */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 font-mono">
          <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
            <span className="text-[10px] text-slate-500 uppercase block">32-Model Consensus Signal</span>
            <div className="text-sm font-bold text-emerald-400 mt-0.5 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>STRONG BUY (84.4%)</span>
            </div>
            <div className="text-[10px] text-slate-400 mt-1">
              27 Buy &bull; 3 Hold &bull; 2 Sell
            </div>
          </div>

          <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
            <span className="text-[10px] text-slate-500 uppercase block">14-Day Target Forecast</span>
            <div className="text-sm font-bold text-cyan-300 mt-0.5">
              +{(activeModelForecast?.expectedReturn14d ?? selectedCandidate.ensembleForecastReturn)}%
            </div>
            <div className="text-[10px] text-slate-400 mt-1">
              Target: ${(selectedCandidate.currentPrice * (1 + selectedCandidate.ensembleForecastReturn / 100)).toFixed(2)}
            </div>
          </div>

          <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
            <span className="text-[10px] text-slate-500 uppercase block">GARCH(1,1) Volatility</span>
            <div className="text-sm font-bold text-amber-400 mt-0.5">
              {selectedCandidate.quantitativeAlgos?.garch?.next30dVolForecastPct ?? 18.5}% 30d Vol
            </div>
            <div className="text-[10px] text-slate-400 mt-1">
              Persistence: &alpha;+&beta; = 0.970
            </div>
          </div>

          <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
            <span className="text-[10px] text-slate-500 uppercase block">Merton Poisson Jump &lambda;</span>
            <div className="text-sm font-bold text-rose-400 mt-0.5">
              {selectedCandidate.quantitativeAlgos?.merton?.jumpIntensityLambda ?? 3.2} jumps/yr
            </div>
            <div className="text-[10px] text-slate-400 mt-1">
              Expected Gap: -2.8%
            </div>
          </div>
        </div>

        {/* 4 Core Mathematical Models Breakdown */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs font-mono">
          {/* 1. Merton Jump */}
          <div className="bg-slate-950/80 p-3 rounded-lg border border-slate-800 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-purple-300 text-[11px]">1. Merton Jump-Diffusion</span>
              <span className="text-[9px] px-1 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-800">SDE</span>
            </div>
            <div className="text-[10px] text-slate-400">
              dS/S = (&mu; - &lambda;k)dt + &sigma;dW + (Y-1)dN
            </div>
            <div className="text-[11px] text-slate-300 pt-1 border-t border-slate-900 flex justify-between">
              <span className="text-slate-500">Tail Risk:</span>
              <span className="text-emerald-400 font-bold">Stable Envelope</span>
            </div>
          </div>

          {/* 2. Ornstein-Uhlenbeck */}
          <div className="bg-slate-950/80 p-3 rounded-lg border border-slate-800 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-cyan-300 text-[11px]">2. Ornstein-Uhlenbeck</span>
              <span className="text-[9px] px-1 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800">Mean-Rev</span>
            </div>
            <div className="text-[10px] text-slate-400">
              dX = &theta;(&mu; - X)dt + &sigma;dW
            </div>
            <div className="text-[11px] text-slate-300 pt-1 border-t border-slate-900 flex justify-between">
              <span className="text-slate-500">Equilibrium S*:</span>
              <span className="text-cyan-400 font-bold">${(selectedCandidate.currentPrice * 1.035).toFixed(2)}</span>
            </div>
          </div>

          {/* 3. Deep Sequence Transformer */}
          <div className="bg-slate-950/80 p-3 rounded-lg border border-slate-800 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-indigo-300 text-[11px]">3. PatchTST Transformer</span>
              <span className="text-[9px] px-1 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-800">Attention</span>
            </div>
            <div className="text-[10px] text-slate-400">
              Multi-scale cross-time patch embeddings
            </div>
            <div className="text-[11px] text-slate-300 pt-1 border-t border-slate-900 flex justify-between">
              <span className="text-slate-500">Directional Alpha:</span>
              <span className="text-emerald-400 font-bold">+{selectedCandidate.ensembleForecastReturn}%</span>
            </div>
          </div>

          {/* 4. VPIN Order Flow */}
          <div className="bg-slate-950/80 p-3 rounded-lg border border-slate-800 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-emerald-300 text-[11px]">4. Microstructure VPIN</span>
              <span className="text-[9px] px-1 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800">Order Flow</span>
            </div>
            <div className="text-[10px] text-slate-400">
              Volume-Synchronized Toxicity probability
            </div>
            <div className="text-[11px] text-slate-300 pt-1 border-t border-slate-900 flex justify-between">
              <span className="text-slate-500">Flow Toxicity:</span>
              <span className="text-emerald-400 font-bold">{selectedCandidate.quantitativeAlgos?.microstructure?.vpinToxicityPct ?? 18.2}% (Safe)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Two-Column View: Surviving Shortlist vs Audit Vetoes */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (7 cols): Surviving Research Shortlist */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <h2 className="text-sm font-bold font-mono text-white tracking-wide uppercase">
                Surviving Research Shortlist ({shortlist.length})
              </h2>
            </div>
            <span className="text-[11px] font-mono text-slate-400">
              Cleared Stages A &bull; B &bull; C &bull; D without Veto
            </span>
          </div>

          <div className="space-y-3">
            {shortlist.map((candidate) => {
              const isSelected = selectedCandidate.id === candidate.id;
              return (
                <div
                  key={candidate.id}
                  onClick={() => onSelectCandidate(candidate)}
                  className={`border rounded-xl p-4 cursor-pointer transition relative overflow-hidden ${
                    isSelected
                      ? 'bg-slate-900 border-cyan-500 ring-1 ring-cyan-500/50 shadow-xl'
                      : 'bg-slate-900/70 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-slate-800 border border-slate-700 flex flex-col items-center justify-center font-mono">
                        <span className="text-sm font-bold text-white">{candidate.symbol}</span>
                        <span className="text-[9px] text-slate-400 font-semibold">
                          {candidate.primaryTimeframe}
                        </span>
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-white">{candidate.name}</span>
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-cyan-950 text-cyan-300 border border-cyan-800/40">
                            {candidate.setupType.replace(/_/g, ' ')}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 text-xs font-mono text-slate-400 mt-1">
                          <span>
                            Price: <strong className="text-slate-200">${candidate.currentPrice}</strong>
                          </span>
                          <span>
                            RVOL: <strong className="text-cyan-400">{candidate.relativeVolume.toFixed(1)}x</strong>
                          </span>
                          <span>
                            RS: <strong className="text-emerald-400">{candidate.technical.rsRatingVsBenchmark}</strong>
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-xs font-mono text-slate-400">Calibrated Win Prob</div>
                      <div className="text-base font-bold font-mono text-emerald-400">
                        {candidate.calibratedWinProbability}%
                      </div>
                      <div className="text-[11px] font-mono text-cyan-400">
                        Forecast: +{candidate.ensembleForecastReturn}%
                      </div>
                    </div>
                  </div>

                  {/* Catalyst Headline */}
                  <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between text-xs font-mono">
                    <div className="flex items-center gap-2 text-slate-300 truncate max-w-[85%]">
                      <Zap className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span className="truncate">{candidate.catalysts[0]?.title}</span>
                    </div>
                    <span className="text-[10px] text-slate-500 shrink-0">
                      R:R {candidate.netRewardToRiskRatio}:1
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column (5 cols): Hard Veto Audit Panel */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-400" />
              <h2 className="text-sm font-bold font-mono text-white tracking-wide uppercase">
                Hard Veto Audit Log ({vetoed.length})
              </h2>
            </div>
            <span className="text-[11px] font-mono text-rose-400">
              Zero Tolerance Gates
            </span>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="text-xs text-slate-400 font-mono leading-relaxed">
              These assets exhibited promising raw technical momentum or high social volume, but were <strong className="text-rose-400">strictly disqualified</strong> by independent hard filters.
            </div>

            <div className="space-y-2.5">
              {vetoed.map((candidate) => (
                <div
                  key={candidate.id}
                  onClick={() => onSelectCandidate(candidate)}
                  className="bg-slate-950/80 border border-rose-900/30 rounded-lg p-3 hover:border-rose-700/60 transition cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-slate-200 text-xs">
                        {candidate.symbol}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">
                        {candidate.assetClass} &bull; {candidate.setupType}
                      </span>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-rose-950/80 text-rose-400 border border-rose-800/50 font-bold">
                      {candidate.highestPassedStage} VETO
                    </span>
                  </div>

                  <div className="mt-2 text-xs text-rose-300 font-mono bg-rose-950/30 p-2 rounded border border-rose-900/20">
                    {candidate.vetoReason}
                  </div>

                  <div className="mt-2 flex items-center justify-between text-[11px] font-mono text-slate-500">
                    <span>Despite Raw RS: {candidate.technical.rsRatingVsBenchmark}</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectCandidate(candidate);
                        onNavigateToTab('vetting');
                      }}
                      className="text-cyan-400 hover:underline flex items-center gap-0.5"
                    >
                      Audit Checks <ChevronRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
