/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { OpportunityCandidate, AdversarialBrief } from '../types/market';
import {
  Sparkles,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  History,
  FileCheck2,
  RefreshCw,
  Cpu,
  CheckCircle,
  XCircle,
  HelpCircle,
  AlertOctagon,
} from 'lucide-react';

interface AdversarialAnalystViewProps {
  candidate: OpportunityCandidate;
  onNavigateToTab: (tab: string) => void;
}

export const AdversarialAnalystView: React.FC<AdversarialAnalystViewProps> = ({
  candidate,
  onNavigateToTab,
}) => {
  const [brief, setBrief] = useState<AdversarialBrief | undefined>(candidate.aiBrief);
  const [loading, setLoading] = useState(false);
  const [modelBadge, setModelBadge] = useState<string>('gemini-3.8-flash');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleGenerateAdversarialReview = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/analyst/challenge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ candidate }),
      });
      const data = await res.json();
      if (data.brief) {
        setBrief(data.brief);
        setModelBadge(data.modelUsed || 'gemini-3.8-flash');
      } else if (data.error) {
        setErrorMsg(data.error);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to connect to analyst endpoint');
    } finally {
      setLoading(false);
    }
  };

  const b = brief || candidate.aiBrief;

  return (
    <div className="space-y-6 font-mono text-xs">
      {/* Feature Title */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950/50 to-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[10px] bg-indigo-950 text-indigo-300 border border-indigo-800 font-bold uppercase flex items-center gap-1">
                <Cpu className="w-3 h-3 text-indigo-400" />
                FEATURE 9 &bull; ADVERSARIAL AI RESEARCH ANALYST
              </span>
              <span className="text-slate-400">
                Independent Stress-Testing &bull; Flags Unsupported Hype
              </span>
            </div>
            <h1 className="text-lg font-bold text-white mt-1">
              Adversarial Research Brief: {candidate.symbol} ({candidate.name})
            </h1>
            <p className="text-slate-300 text-[11px] mt-0.5 max-w-3xl leading-relaxed">
              &ldquo;The AI should challenge the quantitative model rather than merely repeating its output.&rdquo; Identifies bull traps, fatal thesis breakers, verifiable source citations, and empirical analogues.
            </p>
          </div>

          <button
            onClick={handleGenerateAdversarialReview}
            disabled={loading}
            className={`px-4 py-2.5 rounded-lg text-xs font-bold transition flex items-center gap-2 self-start lg:self-auto shadow-lg ${
              loading
                ? 'bg-slate-800 text-slate-400 border border-slate-700 cursor-not-allowed'
                : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/30'
            }`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? 'Interrogating Thesis...' : 'Re-Challenge With Gemini 3.8 Flash'}</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="bg-rose-950/40 border border-rose-800 text-rose-300 p-3 rounded-lg text-xs">
          {errorMsg}
        </div>
      )}

      {/* Model & Verdict Status Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-[11px]">
        <div className="flex items-center gap-3">
          <span className="text-slate-400">Analyst Engine:</span>
          <span className="px-2 py-0.5 rounded bg-slate-800 text-cyan-300 font-bold border border-slate-700">
            {modelBadge}
          </span>
          <span className="text-slate-500">&bull;</span>
          <span className="text-slate-400">Candidate Setup:</span>
          <span className="text-white font-semibold">{candidate.setupType} ({candidate.primaryTimeframe})</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-slate-400">Analyst Verdict:</span>
          {b?.verdict === 'APPROVED_FOR_SHORTLIST' ? (
            <span className="px-2.5 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800 font-bold flex items-center gap-1">
              <CheckCircle className="w-3 h-3 text-emerald-400" />
              APPROVED FOR SHORTLIST
            </span>
          ) : b?.verdict === 'REJECTED_ON_CONTRADICTIONS' ? (
            <span className="px-2.5 py-0.5 rounded bg-rose-950 text-rose-300 border border-rose-800 font-bold flex items-center gap-1">
              <AlertOctagon className="w-3 h-3 text-rose-400" />
              REJECTED ON CONTRADICTIONS
            </span>
          ) : (
            <span className="px-2.5 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-800 font-bold flex items-center gap-1">
              <AlertTriangle className="w-3 h-3 text-amber-400" />
              FLAGGED HIGH UNCERTAINTY
            </span>
          )}
        </div>
      </div>

      {/* Structured Adversarial Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Bull Case */}
        <div className="bg-slate-900/80 border border-emerald-900/40 rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-800">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <h2 className="text-sm font-bold text-emerald-300 uppercase tracking-wide">
              Bull Case &bull; Structural Repricing Catalyst
            </h2>
          </div>
          <p className="text-slate-200 leading-relaxed text-xs">
            {b?.bullCase}
          </p>
        </div>

        {/* Bear Case & Vulnerabilities */}
        <div className="bg-slate-900/80 border border-rose-900/40 rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-800">
            <ShieldAlert className="w-4 h-4 text-rose-400" />
            <h2 className="text-sm font-bold text-rose-300 uppercase tracking-wide">
              Bear Case &bull; Fatal Flaws &amp; Thesis Breakers
            </h2>
          </div>
          <p className="text-rose-200 leading-relaxed text-xs">
            {b?.bearCase}
          </p>
        </div>
      </div>

      {/* Verifiable Source Citations vs Counterevidence */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Source-Backed Facts */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-800">
            <FileCheck2 className="w-4 h-4 text-cyan-400" />
            <h3 className="text-xs font-bold text-white uppercase tracking-wide">
              Empirical Source-Backed Evidence
            </h3>
          </div>
          <div className="space-y-2.5">
            {b?.sourceBackedEvidence?.map((ev, i) => (
              <div key={i} className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1">
                <p className="text-slate-200 font-semibold">{ev.fact}</p>
                <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1">
                  <span>Citation: <strong className="text-slate-400">{ev.source}</strong></span>
                  <span>{ev.date}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Counterevidence & Noise Warnings */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-800">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            <h3 className="text-xs font-bold text-white uppercase tracking-wide">
              Counterevidence &amp; Potential Trap Signals
            </h3>
          </div>
          <div className="space-y-2">
            {b?.counterEvidence?.map((ce, i) => (
              <div
                key={i}
                className="bg-slate-950 p-2.5 rounded border border-amber-900/30 text-amber-200/90 flex items-start gap-2"
              >
                <span className="text-amber-400 font-bold">&bull;</span>
                <span>{ce}</span>
              </div>
            ))}
          </div>

          {/* Flagged Unsupported Claims */}
          {b?.unsupportedClaimsFlagged && b.unsupportedClaimsFlagged.length > 0 && (
            <div className="pt-2">
              <span className="text-[10px] text-rose-400 uppercase font-bold tracking-wider block mb-1">
                Flagged Unsupported Claims:
              </span>
              {b.unsupportedClaimsFlagged.map((claim, idx) => (
                <div key={idx} className="bg-rose-950/30 border border-rose-900/40 p-2 rounded text-rose-300 text-[11px]">
                  &ldquo;{claim}&rdquo;
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Historical Analogues & Explicit Invalidation Triggers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Historical Analogues */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-800">
            <History className="w-4 h-4 text-indigo-400" />
            <h3 className="text-xs font-bold text-white uppercase tracking-wide">
              Historical Analogues &amp; Precedents
            </h3>
          </div>
          <div className="space-y-2.5">
            {b?.historicalAnalogues?.map((ha, idx) => (
              <div key={idx} className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1">
                <div className="flex justify-between items-center">
                  <span className="text-slate-200 font-bold">{ha.asset} &bull; {ha.date}</span>
                  <span
                    className={`font-bold ${
                      ha.outcomeReturn >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    Outcome: {ha.outcomeReturn >= 0 ? '+' : ''}{ha.outcomeReturn}%
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">{ha.takeaway}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Decision & Invalidation Conditions */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-3 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-800">
              <ShieldAlert className="w-4 h-4 text-rose-400" />
              <h3 className="text-xs font-bold text-white uppercase tracking-wide">
                Mandatory Thesis Invalidation Conditions
              </h3>
            </div>
            <div className="space-y-2">
              {b?.invalidationConditions?.map((cond, idx) => (
                <div key={idx} className="bg-rose-950/20 border border-rose-900/30 p-2.5 rounded text-rose-200 flex items-start gap-2">
                  <span className="text-rose-400 font-bold">{idx + 1}.</span>
                  <span>{cond}</span>
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={() => onNavigateToTab('monitor')}
            className="w-full mt-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold border border-slate-700 transition"
          >
            Track in Live Monitor &amp; Decision Journal &rarr;
          </button>
        </div>
      </div>
    </div>
  );
};
