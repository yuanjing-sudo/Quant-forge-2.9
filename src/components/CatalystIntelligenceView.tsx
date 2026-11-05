/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { OpportunityCandidate } from '../types/market';
import {
  TrendingUp,
  FileText,
  ShieldCheck,
  AlertTriangle,
  ExternalLink,
  Coins,
  DollarSign,
  ArrowRight,
  Clock,
  Sparkles,
} from 'lucide-react';

import { SentimentHeatmap } from './SentimentHeatmap';
import { RegulatoryWatchdogPanel } from './RegulatoryWatchdogPanel.tsx';
import { AlphaDecayLatencyWidget } from './AlphaDecayLatencyWidget.tsx';

interface CatalystIntelligenceViewProps {
  candidate: OpportunityCandidate;
  onNavigateToTab: (tab: string) => void;
}

export const CatalystIntelligenceView: React.FC<CatalystIntelligenceViewProps> = ({
  candidate,
  onNavigateToTab,
}) => {
  const isCrypto = candidate.assetClass === 'CRYPTO';

  return (
    <div className="space-y-6 font-mono text-xs">
      {/* Feature Title */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[10px] bg-amber-950 text-amber-300 border border-amber-800 font-bold uppercase">
              FEATURE 5 &bull; CATALYST &amp; FUNDAMENTAL INTELLIGENCE
            </span>
            <span className="text-slate-400">
              Source Citation Tiers &bull; Priced-In Estimation &bull; D3 Sentiment Clusters
            </span>
          </div>
          <h1 className="text-lg font-bold text-white mt-1">
            {candidate.symbol} Material Business, News &amp; On-Chain Catalysts
          </h1>
          <p className="text-slate-400 text-[11px] mt-0.5">
            Distinguishing confirmed regulatory/audited disclosures from market rumors, with explicit token unlock &amp; dilution tracking.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-lg text-right">
            <div className="text-[10px] text-slate-500 uppercase">Perceived Market Reflection</div>
            <div className="text-sm font-bold text-cyan-300">
              {candidate.catalysts[0]?.isPricedInScore || 40}% Priced In
            </div>
          </div>
        </div>
      </div>

      {/* D3 News & Social Sentiment Heatmap Widget */}
      <SentimentHeatmap candidate={candidate} />

      {/* Main Grid: Verified Disclosures vs Crypto/Dilution Trackers */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Verified Catalyst Feed (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-amber-400" />
              <h2 className="text-sm font-bold text-white uppercase tracking-wide">
                Material Catalysts &amp; Regulatory Filings
              </h2>
            </div>
            <span className="text-[11px] text-slate-400">
              {candidate.catalysts.length} Verified Events
            </span>
          </div>

          <div className="space-y-3">
            {candidate.catalysts.map((cat) => (
              <div
                key={cat.id}
                className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-amber-300 border border-slate-700">
                        {cat.type.replace(/_/g, ' ')}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          cat.isConfirmed
                            ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                            : 'bg-amber-950 text-amber-400 border border-amber-800'
                        }`}
                      >
                        {cat.isConfirmed ? 'CONFIRMED DISCLOSURE' : 'UNVERIFIED SPECULATION'}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-white pt-1">
                      {cat.title}
                    </h3>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-[10px] text-slate-400 flex items-center gap-1 justify-end">
                      <Clock className="w-3 h-3 text-slate-500" />
                      {cat.date}
                    </span>
                    <span className="text-[9px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-400 mt-1 inline-block">
                      {cat.sourceTier.replace(/_/g, ' ')}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed bg-slate-950 p-3 rounded-lg border border-slate-800/80">
                  {cat.summary}
                </p>

                <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                  <span>Source: <strong className="text-slate-300">{cat.sourceName}</strong></span>
                  <div className="flex items-center gap-2">
                    <span>Priced-in: <strong>{cat.isPricedInScore}%</strong></span>
                    <div className="w-16 bg-slate-800 h-1.5 rounded-full overflow-hidden">
                      <div
                        className="bg-cyan-500 h-full rounded-full"
                        style={{ width: `${cat.isPricedInScore}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Asset-Specific Intelligence (Crypto Unlocks or Equity Guidance) (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <div className="flex items-center gap-2">
              {isCrypto ? (
                <Coins className="w-4 h-4 text-cyan-400" />
              ) : (
                <DollarSign className="w-4 h-4 text-emerald-400" />
              )}
              <h2 className="text-sm font-bold text-white uppercase tracking-wide">
                {isCrypto ? 'Tokenomics & On-Chain Usage' : 'Capital Structure & Earnings Quality'}
              </h2>
            </div>
            <span className="text-[11px] text-slate-400">
              {isCrypto ? 'Token Unlock Monitor' : '10-Q Financial Audit'}
            </span>
          </div>

          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-4">
            {isCrypto ? (
              <div className="space-y-3">
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1">
                  <div className="flex justify-between text-slate-400 text-[11px]">
                    <span>Token Cliff Unlock Horizon</span>
                    <span className={candidate.symbol === 'SUI' ? 'text-rose-400 font-bold' : 'text-emerald-400'}>
                      {candidate.symbol === 'SUI' ? '36 Hours (64M SUI)' : 'No Cliff < 90 Days'}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500">
                    {candidate.symbol === 'SUI'
                      ? 'WARNING: Imminent $222M cliff unlocks for early contributors triggers stage D veto.'
                      : 'Clean supply schedule; steady staking lockup exceeds monthly emissions.'}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="bg-slate-950 p-2.5 rounded border border-slate-800">
                    <span className="text-slate-500 text-[10px] uppercase">DEX 24h Volume</span>
                    <div className="text-slate-200 font-bold mt-0.5">$2.45B</div>
                    <span className="text-emerald-400 text-[10px]">+18.4% 7d</span>
                  </div>
                  <div className="bg-slate-950 p-2.5 rounded border border-slate-800">
                    <span className="text-slate-500 text-[10px] uppercase">Active Addresses</span>
                    <div className="text-slate-200 font-bold mt-0.5">1.42M DAUs</div>
                    <span className="text-emerald-400 text-[10px]">+12.1% 7d</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="bg-slate-950 p-2.5 rounded border border-slate-800">
                    <span className="text-slate-500 text-[10px] uppercase">Revenue Acceleration</span>
                    <div className="text-slate-200 font-bold mt-0.5">+48.2% YoY</div>
                    <span className="text-emerald-400 text-[10px]">Beat guidance by 6.2%</span>
                  </div>
                  <div className="bg-slate-950 p-2.5 rounded border border-slate-800">
                    <span className="text-slate-500 text-[10px] uppercase">Free Cash Flow Margin</span>
                    <div className="text-slate-200 font-bold mt-0.5">38.4%</div>
                    <span className="text-cyan-400 text-[10px]">Zero Dilution Risk</span>
                  </div>
                </div>

                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-[11px] space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Next Scheduled Earnings</span>
                    <span className="text-slate-200 font-bold">28 Days (Clean Runway)</span>
                  </div>
                  <div className="text-[10px] text-slate-500">
                    No blackout period restrictions; favorable institutional accumulation window.
                  </div>
                </div>
              </div>
            )}

            <button
              onClick={() => onNavigateToTab('risk')}
              className="w-full py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold border border-slate-700 transition"
            >
              Evaluate Risk &amp; Scenario Friction &rarr;
            </button>
          </div>
        </div>
      </div>

      {/* Feature: Dedicated Regulatory & Compliance Watchdog Module */}
      <RegulatoryWatchdogPanel candidate={candidate} />

      {/* Feature: Alpha Decay & Execution Latency Heatmap Matrix */}
      <AlphaDecayLatencyWidget candidate={candidate} />
    </div>
  );
};
