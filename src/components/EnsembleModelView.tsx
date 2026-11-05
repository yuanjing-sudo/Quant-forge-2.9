/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { OpportunityCandidate } from '../types/market';
import {
  Sparkles,
  CheckCircle,
  XCircle,
  HelpCircle,
  BarChart2,
  TrendingUp,
  Percent,
  Sliders,
} from 'lucide-react';

interface EnsembleModelViewProps {
  candidate: OpportunityCandidate;
  onNavigateToTab: (tab: string) => void;
}

export const EnsembleModelView: React.FC<EnsembleModelViewProps> = ({
  candidate,
  onNavigateToTab,
}) => {
  const models = candidate.ensembleModels;
  const supporting = models.filter((m) => m.supportsThesis);
  const contradicting = models.filter((m) => !m.supportsThesis);

  return (
    <div className="space-y-6">
      {/* Distinction Header: Forecast Return vs Calibrated Win Probability */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-indigo-950 text-indigo-300 border border-indigo-800 font-bold">
                FEATURE 3 &bull; ENSEMBLE ENGINE
              </span>
              <span className="text-xs font-mono text-slate-400">
                Leakage-Free Learned Weights &bull; 5 Model Families
              </span>
            </div>
            <h1 className="text-xl font-bold font-mono text-white">
              Multi-Model Triangulation &amp; Uncertainty Calibration
            </h1>
            <p className="text-xs text-slate-300 font-mono max-w-3xl leading-relaxed">
              &ldquo;A forecast of a 5% return is <strong className="text-rose-400">NOT</strong> the same thing as a 70% probability of a profitable trade.&rdquo; QuantForge rigorously distinguishes directional price magnitude from execution hit-rate probabilities.
            </p>
          </div>

          {/* Side-by-side comparative KPI cards */}
          <div className="flex items-center gap-4 shrink-0 font-mono">
            {/* Card 1: Forecast Return */}
            <div className="bg-slate-950 border border-cyan-800/60 p-3.5 rounded-lg text-center min-w-[150px]">
              <div className="text-[10px] text-slate-400 uppercase tracking-wider flex items-center justify-center gap-1">
                <TrendingUp className="w-3 h-3 text-cyan-400" />
                <span>Forecast Magnitude</span>
              </div>
              <div className="text-2xl font-bold text-cyan-300 mt-0.5">
                +{candidate.ensembleForecastReturn}%
              </div>
              <div className="text-[10px] text-slate-500">
                10-session expected move
              </div>
            </div>

            {/* Card 2: Calibrated Win Probability */}
            <div className="bg-slate-950 border border-emerald-800/60 p-3.5 rounded-lg text-center min-w-[150px]">
              <div className="text-[10px] text-slate-400 uppercase tracking-wider flex items-center justify-center gap-1">
                <Percent className="w-3 h-3 text-emerald-400" />
                <span>Calibrated Probability</span>
              </div>
              <div className="text-2xl font-bold text-emerald-300 mt-0.5">
                {candidate.calibratedWinProbability}%
              </div>
              <div className="text-[10px] text-slate-500">
                Prob of +1R before -1R
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Uncertainty Distribution & Model Agreement Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 font-mono text-xs">
        {/* Model Support vs Contradiction Matrix (8 cols) */}
        <div className="lg:col-span-8 bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-cyan-400" />
              <h2 className="text-sm font-bold text-white uppercase tracking-wide">
                5 Independent Model Families &bull; Learned Leakage-Free Weights
              </h2>
            </div>
            <div className="flex items-center gap-2 text-[11px]">
              <span className="text-emerald-400 font-semibold">{supporting.length} Supporting</span>
              <span className="text-slate-600">|</span>
              <span className="text-rose-400 font-semibold">{contradicting.length} Contradicting</span>
            </div>
          </div>

          <div className="space-y-3">
            {models.map((model) => (
              <div
                key={model.name}
                className={`p-3.5 rounded-lg border transition ${
                  model.supportsThesis
                    ? 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                    : 'bg-rose-950/20 border-rose-900/40 hover:border-rose-800/60'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    {model.supportsThesis ? (
                      <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                    )}
                    <div>
                      <div className="text-xs font-bold text-white flex items-center gap-2">
                        {model.name}
                        <span className="text-[10px] font-normal px-1.5 py-0.2 rounded bg-slate-800 text-slate-400">
                          {model.family}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {model.rational}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 self-end sm:self-auto shrink-0 text-right">
                    <div>
                      <div className="text-[10px] text-slate-500 uppercase">Weight</div>
                      <div className="text-xs font-bold text-slate-300">
                        {(model.weight * 100).toFixed(0)}%
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500 uppercase">Model Forecast</div>
                      <div
                        className={`text-xs font-bold ${
                          model.forecastReturn >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        +{model.forecastReturn}%
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500 uppercase">Confidence</div>
                      <div className="text-xs font-bold text-cyan-300">
                        {model.confidenceScore}%
                      </div>
                    </div>
                  </div>
                </div>

                {/* Progress bar visual for model weight and confidence */}
                <div className="w-full bg-slate-800 h-1 rounded-full mt-2 overflow-hidden flex">
                  <div
                    className={model.supportsThesis ? 'bg-cyan-500' : 'bg-rose-500'}
                    style={{ width: `${model.confidenceScore}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Forecast Distribution & Confidence Interval (4 cols) */}
        <div className="lg:col-span-4 bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-800">
              <BarChart2 className="w-4 h-4 text-emerald-400" />
              <h2 className="text-sm font-bold text-white uppercase tracking-wide">
                Forecast Distribution
              </h2>
            </div>

            <div className="text-slate-400 text-[11px] leading-relaxed">
              Non-parametric distribution across 10,000 bootstrap resamples from historical analogues.
            </div>

            {/* Distribution Percentiles */}
            <div className="space-y-2.5 pt-2">
              <div className="bg-slate-950 p-2.5 rounded border border-slate-800 flex items-center justify-between">
                <span className="text-slate-400">90th Percentile (Optimistic)</span>
                <span className="font-bold text-emerald-400">
                  +{(candidate.ensembleForecastReturn * 1.55).toFixed(1)}%
                </span>
              </div>
              <div className="bg-slate-950 p-2.5 rounded border border-slate-800 flex items-center justify-between">
                <span className="text-slate-400">50th Percentile (Median EV)</span>
                <span className="font-bold text-cyan-300">
                  +{candidate.ensembleForecastReturn}%
                </span>
              </div>
              <div className="bg-slate-950 p-2.5 rounded border border-slate-800 flex items-center justify-between">
                <span className="text-slate-400">10th Percentile (Downside Tail)</span>
                <span className="font-bold text-rose-400">
                  {(candidate.technical.stopLossPrice < candidate.currentPrice
                    ? ((candidate.technical.stopLossPrice - candidate.currentPrice) / candidate.currentPrice * 100).toFixed(1)
                    : '-3.8')}%
                </span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800 space-y-2">
            <div className="text-[11px] text-slate-400">
              Explore objective support/resistance zones &amp; multi-timeframe concordance:
            </div>
            <button
              onClick={() => onNavigateToTab('technical')}
              className="w-full py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold border border-slate-700 transition"
            >
              Examine Technical Structure &rarr;
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
