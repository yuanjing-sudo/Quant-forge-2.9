/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { OpportunityCandidate } from '../types/market';
import {
  Activity,
  BellRing,
  AlertOctagon,
  CheckCircle2,
  Clock,
  Layers,
  FileSpreadsheet,
  PlusCircle,
  Eye,
  XCircle,
  ShieldAlert,
} from 'lucide-react';

interface LiveMonitorViewProps {
  candidates: OpportunityCandidate[];
  selectedCandidate: OpportunityCandidate;
  onSelectCandidate: (candidate: OpportunityCandidate) => void;
  decisionJournal: Array<{
    id: string;
    timestamp: string;
    candidateId: string;
    symbol: string;
    action: 'ACCEPTED_SHORTLIST' | 'REJECTED_VETO' | 'PUT_ON_WATCH';
    reason: string;
    author: string;
  }>;
  onAddDecision: (candidateId: string, symbol: string, action: 'ACCEPTED_SHORTLIST' | 'REJECTED_VETO' | 'PUT_ON_WATCH', reason: string) => void;
  onNavigateToTab?: (tab: string) => void;
}

export const LiveMonitorView: React.FC<LiveMonitorViewProps> = ({
  candidates,
  selectedCandidate,
  onSelectCandidate,
  decisionJournal,
  onAddDecision,
}) => {
  const [journalAction, setJournalAction] = useState<'ACCEPTED_SHORTLIST' | 'REJECTED_VETO' | 'PUT_ON_WATCH'>('ACCEPTED_SHORTLIST');
  const [journalReason, setJournalReason] = useState('');

  const handleSubmitDecision = (e: React.FormEvent) => {
    e.preventDefault();
    if (!journalReason.trim()) return;
    onAddDecision(selectedCandidate.id, selectedCandidate.symbol, journalAction, journalReason);
    setJournalReason('');
  };

  return (
    <div className="space-y-6 font-mono text-xs">
      {/* Title */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-800 font-bold uppercase">
              FEATURE 10 &bull; LIVE MONITORING &amp; RESEARCH FEEDBACK LOOP
            </span>
            <span className="text-slate-400">
              Trigger Tracking &bull; Calibration Drift &bull; Auditable Decision Log
            </span>
          </div>
          <h1 className="text-lg font-bold text-white mt-1">
            Real-Time Execution Tracker &amp; Model Calibration Monitor
          </h1>
          <p className="text-slate-400 text-[11px] mt-0.5">
            Continuously tracking whether entry conditions trigger, flagging invalidated structural levels, and recording committee decision reasoning.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-emerald-400 font-bold">12 Active Trackers Online</span>
        </div>
      </div>

      {/* Grid: Live Setup Tracker + Model Drift / Brier Calibration Curve */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Live Ticker State Monitor (7 cols) */}
        <div className="lg:col-span-7 bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-cyan-400" />
              <h2 className="text-sm font-bold text-white uppercase tracking-wide">
                Live Condition Watchers ({candidates.length})
              </h2>
            </div>
            <span className="text-slate-400 text-[11px]">Real-Time Tick Feed</span>
          </div>

          <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
            {candidates.map((c) => {
              const isSelected = selectedCandidate.id === c.id;
              const isVetoed = c.hasCriticalVeto;

              return (
                <div
                  key={c.id}
                  onClick={() => onSelectCandidate(c)}
                  className={`p-3 rounded-lg border transition cursor-pointer ${
                    isSelected
                      ? 'bg-cyan-950/40 border-cyan-500'
                      : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="font-bold text-white text-xs">{c.symbol}</span>
                      <span className="text-[10px] text-slate-400">
                        {c.setupType.replace(/_/g, ' ')}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-200">${c.currentPrice}</span>
                      {isVetoed ? (
                        <span className="px-1.5 py-0.2 rounded text-[9px] bg-rose-950 text-rose-300 border border-rose-800 font-bold">
                          VETOED AUDIT
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.2 rounded text-[9px] bg-emerald-950 text-emerald-300 border border-emerald-800 font-bold">
                          MONITORING ENTRY
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-2 text-[11px] text-slate-400 flex items-center justify-between pt-1 border-t border-slate-800/60">
                    <span>
                      Trigger Level: <strong className="text-cyan-400">${c.technical.entryPrice}</strong>
                    </span>
                    <span>
                      Invalidation: <strong className="text-rose-400">${c.technical.stopLossPrice}</strong>
                    </span>
                    <span className="text-slate-500">
                      RVOL {c.relativeVolume.toFixed(1)}x
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Model Calibration & Drift Monitor (5 cols) */}
        <div className="lg:col-span-5 bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <BellRing className="w-4 h-4 text-emerald-400" />
              <h2 className="text-sm font-bold text-white uppercase tracking-wide">
                Calibration &amp; Drift Monitor
              </h2>
            </div>
            <span className="text-[11px] text-emerald-400 font-bold">Brier Score: 0.142</span>
          </div>

          <div className="space-y-3">
            <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-2">
              <div className="flex justify-between items-center text-[11px]">
                <span className="text-slate-300 font-semibold">Reliability Curve (Drift Check)</span>
                <span className="text-emerald-400 font-bold">Well-Calibrated</span>
              </div>
              <p className="text-[10px] text-slate-400 leading-relaxed">
                When QuantForge forecasts 70% probability of reaching Target 1, actual empirical hit rate over trailing 180 days is <strong>68.4%</strong>. Drift is within tolerance band (&plusmn;3.5%).
              </p>
            </div>

            <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1.5 text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-400">Failed Breakout False-Positive Rate</span>
                <span className="text-cyan-300 font-bold">14.8%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Model Retraining Status</span>
                <span className="text-slate-300">Frozen (Leakage Prevention)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Live Decision Audits Logged</span>
                <span className="text-white font-bold">{decisionJournal.length} entries</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Decision Journal: Log Decision & Auditable History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Decision Logging Form (5 cols) */}
        <div className="lg:col-span-5 bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-800">
            <PlusCircle className="w-4 h-4 text-cyan-400" />
            <h2 className="text-sm font-bold text-white uppercase tracking-wide">
              Record Committee Action for {selectedCandidate.symbol}
            </h2>
          </div>

          <form onSubmit={handleSubmitDecision} className="space-y-3">
            <div>
              <label className="text-slate-400 text-[11px] block mb-1">Action Disposition:</label>
              <div className="grid grid-cols-3 gap-2">
                {(['ACCEPTED_SHORTLIST', 'REJECTED_VETO', 'PUT_ON_WATCH'] as const).map((act) => (
                  <button
                    type="button"
                    key={act}
                    onClick={() => setJournalAction(act)}
                    className={`py-1.5 px-2 rounded text-[10px] font-bold border transition ${
                      journalAction === act
                        ? act === 'ACCEPTED_SHORTLIST'
                          ? 'bg-emerald-950 text-emerald-300 border-emerald-700'
                          : act === 'REJECTED_VETO'
                          ? 'bg-rose-950 text-rose-300 border-rose-700'
                          : 'bg-cyan-950 text-cyan-300 border-cyan-700'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
                    }`}
                  >
                    {act === 'ACCEPTED_SHORTLIST'
                      ? 'ACCEPT'
                      : act === 'REJECTED_VETO'
                      ? 'REJECT'
                      : 'WATCH'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-slate-400 text-[11px] block mb-1">
                Auditable Rationale &amp; Evidence:
              </label>
              <textarea
                value={journalReason}
                onChange={(e) => setJournalReason(e.target.value)}
                placeholder="State specific quantitative evidence, catalyst validation, or veto reasons..."
                rows={3}
                className="w-full bg-slate-950 border border-slate-800 rounded p-2.5 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-cyan-500 font-mono"
              />
            </div>

            <button
              type="submit"
              disabled={!journalReason.trim()}
              className={`w-full py-2 rounded-lg font-bold transition flex items-center justify-center gap-1.5 ${
                journalReason.trim()
                  ? 'bg-cyan-600 hover:bg-cyan-500 text-white shadow-md shadow-cyan-600/30'
                  : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
              }`}
            >
              <span>Record Auditable Decision</span>
            </button>
          </form>
        </div>

        {/* Right: Auditable Decision History (7 cols) */}
        <div className="lg:col-span-7 bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-indigo-400" />
              <h2 className="text-sm font-bold text-white uppercase tracking-wide">
                Research Decision Audit Journal
              </h2>
            </div>
            <span className="text-[11px] text-slate-400">Immutable Review Ledger</span>
          </div>

          <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
            {decisionJournal.map((entry) => (
              <div
                key={entry.id}
                className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white text-xs">{entry.symbol}</span>
                    <span
                      className={`px-1.5 py-0.2 rounded text-[9px] font-bold border ${
                        entry.action === 'ACCEPTED_SHORTLIST'
                          ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                          : entry.action === 'REJECTED_VETO'
                          ? 'bg-rose-950 text-rose-300 border-rose-800'
                          : 'bg-cyan-950 text-cyan-300 border-cyan-800'
                      }`}
                    >
                      {entry.action.replace(/_/g, ' ')}
                    </span>
                  </div>

                  <span className="text-[10px] text-slate-500 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-slate-500" />
                    {new Date(entry.timestamp).toLocaleTimeString()}
                  </span>
                </div>

                <p className="text-[11px] text-slate-300 leading-relaxed">
                  {entry.reason}
                </p>

                <div className="text-[10px] text-slate-500 pt-0.5">
                  Logged by: <strong className="text-slate-400">{entry.author}</strong>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
