/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { OpportunityCandidate, VettingCheck } from '../types/market';
import {
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  AlertOctagon,
  ArrowRight,
  Info,
} from 'lucide-react';

interface VettingStageAuditViewProps {
  candidate: OpportunityCandidate;
  onSelectCandidate: (candidate: OpportunityCandidate) => void;
  allCandidates: OpportunityCandidate[];
  onNavigateToTab: (tab: string) => void;
}

export const VettingStageAuditView: React.FC<VettingStageAuditViewProps> = ({
  candidate,
  onSelectCandidate,
  allCandidates,
  onNavigateToTab,
}) => {
  const stages = [
    {
      title: 'Stage A: Eligibility & Liquidity Filter',
      subtitle: 'Trading availability, venue depth, bid-ask spread & tick data integrity',
      checks: candidate.stageChecks.stageA,
      badge: 'GATE 1',
    },
    {
      title: 'Stage B: Setup Quality & Market Structure',
      subtitle: 'Price action geometry, volume accumulation expansion & relative strength',
      checks: candidate.stageChecks.stageB,
      badge: 'GATE 2',
    },
    {
      title: 'Stage C: Statistical Evidence & Holdout Tests',
      subtitle: 'Purged walk-forward t-statistics, sample robustness & empirical hit rates',
      checks: candidate.stageChecks.stageC,
      badge: 'GATE 3',
    },
    {
      title: 'Stage D: Risk, Friction & Catalyst Review',
      subtitle: 'Unhedged event exposure, token unlocks/dilution, and transaction hurdle rate',
      checks: candidate.stageChecks.stageD,
      badge: 'GATE 4',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Candidate Selector Ribbon */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-mono text-cyan-400 uppercase tracking-wider font-semibold">
            VETTING AUDIT COCKPIT
          </span>
          <div className="flex items-center gap-3 mt-1">
            <h1 className="text-xl font-bold font-mono text-white">
              {candidate.symbol} &bull; {candidate.name}
            </h1>
            <span className="px-2 py-0.5 rounded text-xs font-mono bg-slate-800 text-slate-300 border border-slate-700">
              {candidate.assetClass}
            </span>
            <span className="px-2 py-0.5 rounded text-xs font-mono bg-cyan-950 text-cyan-300 border border-cyan-800/60">
              {candidate.setupType.replace(/_/g, ' ')}
            </span>
          </div>
        </div>

        {/* Quick Ticker Switcher */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar font-mono text-xs">
          <span className="text-slate-400 mr-1 text-[11px]">Select:</span>
          {allCandidates.map((c) => {
            const isCurr = c.id === candidate.id;
            const hasVeto = c.hasCriticalVeto;
            return (
              <button
                key={c.id}
                onClick={() => onSelectCandidate(c)}
                className={`px-2.5 py-1 rounded text-xs font-bold transition flex items-center gap-1 ${
                  isCurr
                    ? 'bg-cyan-600 text-white shadow-md shadow-cyan-600/30'
                    : hasVeto
                    ? 'bg-rose-950/50 text-rose-300 border border-rose-800/40 hover:bg-rose-900/40'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700'
                }`}
              >
                <span>{c.symbol}</span>
                {hasVeto ? (
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                ) : (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Critical Veto Banner (If Disqualified) or Clean Health Card */}
      {candidate.hasCriticalVeto ? (
        <div className="bg-rose-950/40 border-2 border-rose-600/80 rounded-xl p-4 flex items-start gap-3 shadow-lg shadow-rose-950/40">
          <AlertOctagon className="w-6 h-6 text-rose-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold font-mono text-rose-200 uppercase tracking-wide">
                DISQUALIFIED BY HARD GATE VETO &bull; NOT PROMOTED TO SHORTLIST
              </span>
            </div>
            <p className="text-xs font-mono text-rose-300">
              {candidate.vetoReason}
            </p>
            <p className="text-[11px] font-mono text-slate-400 pt-1">
              Philosophy: In institutional quantitative investing, high setup scores in other categories can NEVER override a failed critical gate. This prevents catastrophic downside.
            </p>
          </div>
        </div>
      ) : (
        <div className="bg-emerald-950/40 border-2 border-emerald-600/80 rounded-xl p-4 flex items-start gap-3 shadow-lg shadow-emerald-950/30">
          <ShieldCheck className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold font-mono text-emerald-200 uppercase tracking-wide">
                CLEARED ALL 4 VETTING STAGES (ZERO CRITICAL VETOES)
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-900/60 text-emerald-300 border border-emerald-700 font-bold">
                PROMOTED TO RESEARCH SHORTLIST
              </span>
            </div>
            <p className="text-xs font-mono text-emerald-300">
              Validated across Liquidity, Structural Price Geometry, Walk-Forward Holdout Edge (t-stat &gt; 2.00), and Event Risk Blackout.
            </p>
          </div>
        </div>
      )}

      {/* 4 Stages Detailed Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {stages.map((stage, idx) => {
          const hasVetoInStage = stage.checks.some((c) => c.criticalVeto && !c.passed);
          return (
            <div
              key={stage.title}
              className={`border rounded-xl p-4 space-y-4 transition ${
                hasVetoInStage
                  ? 'bg-rose-950/20 border-rose-800/60'
                  : 'bg-slate-900/80 border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${
                        hasVetoInStage
                          ? 'bg-rose-950 text-rose-300 border border-rose-800'
                          : 'bg-slate-800 text-cyan-300 border border-slate-700'
                      }`}
                    >
                      {stage.badge}
                    </span>
                    <h3 className="text-sm font-bold font-mono text-white">
                      {stage.title}
                    </h3>
                  </div>
                  <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                    {stage.subtitle}
                  </p>
                </div>

                {hasVetoInStage ? (
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-rose-950 text-rose-400 border border-rose-800">
                    STAGE VETO
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-950 text-emerald-400 border border-emerald-800">
                    PASSED
                  </span>
                )}
              </div>

              {/* Check Items */}
              <div className="space-y-3">
                {stage.checks.map((check) => (
                  <div
                    key={check.id}
                    className={`p-3 rounded-lg border font-mono text-xs space-y-1.5 ${
                      !check.passed && check.criticalVeto
                        ? 'bg-rose-950/50 border-rose-700 text-rose-200'
                        : check.passed
                        ? 'bg-slate-950/60 border-slate-800/80 text-slate-300'
                        : 'bg-amber-950/30 border-amber-800/50 text-amber-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {check.passed ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : check.criticalVeto ? (
                          <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                        ) : (
                          <Info className="w-4 h-4 text-amber-400 shrink-0" />
                        )}
                        <span className="font-semibold text-white">{check.name}</span>
                      </div>

                      {check.criticalVeto && (
                        <span className="px-1.5 py-0.2 rounded text-[9px] uppercase font-bold tracking-wider bg-rose-900/60 text-rose-300 border border-rose-700 shrink-0">
                          HARD VETO
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px] pt-1 border-t border-slate-800/50">
                      <div>
                        <span className="text-slate-500">Candidate Metric: </span>
                        <strong className={check.passed ? 'text-slate-200' : 'text-rose-300'}>
                          {check.value}
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-500">Requirement: </span>
                        <span className="text-slate-400">{check.threshold}</span>
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      {check.details}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Action Next Step */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
        <div className="text-xs font-mono text-slate-300">
          Ready to inspect the multi-model quantitative ensemble for <strong>{candidate.symbol}</strong>?
        </div>
        <button
          onClick={() => onNavigateToTab('ensemble')}
          className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-mono font-bold flex items-center gap-1.5 transition shadow-lg shadow-cyan-600/30"
        >
          <span>Examine 5 Ensemble Models</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
