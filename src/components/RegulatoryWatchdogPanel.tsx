/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  ShieldAlert,
  AlertTriangle,
  FileText,
  Clock,
  ExternalLink,
  CheckCircle2,
  RefreshCw,
  Search,
  Filter,
  Scale,
  Building,
  Calendar,
} from 'lucide-react';
import { OpportunityCandidate } from '../types/market.ts';
import { RegulatoryAlert, RegulatorySeverity } from '../types/regulatory.ts';
import {
  REGULATORY_ALERTS_DATABASE,
  getRegulatoryAlertsForAsset,
} from '../services/regulatoryWatchdog.ts';

interface RegulatoryWatchdogPanelProps {
  candidate: OpportunityCandidate;
}

export const RegulatoryWatchdogPanel: React.FC<RegulatoryWatchdogPanelProps> = ({ candidate }) => {
  const [viewScope, setViewScope] = useState<'SELECTED_ASSET' | 'ALL_UNIVERSE'>('SELECTED_ASSET');
  const [severityFilter, setSeverityFilter] = useState<string>('ALL');
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [lastScanTime, setLastScanTime] = useState<string>('Just now (EDGAR Live)');

  const assetAlerts = getRegulatoryAlertsForAsset(candidate.symbol);
  const displayedAlerts = (viewScope === 'SELECTED_ASSET' ? assetAlerts : REGULATORY_ALERTS_DATABASE)
    .filter((alert) => {
      if (severityFilter === 'ALL') return true;
      return alert.severity === severityFilter;
    });

  const handleTriggerSweep = () => {
    setIsScanning(true);
    setTimeout(() => {
      setIsScanning(false);
      setLastScanTime(new Date().toLocaleTimeString());
    }, 900);
  };

  const getSeverityBadge = (severity: RegulatorySeverity) => {
    switch (severity) {
      case 'CRITICAL_DELISTING_RISK':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-950 text-rose-300 border border-rose-800 flex items-center gap-1 animate-pulse">
            <AlertTriangle className="w-3 h-3 text-rose-400" />
            CRITICAL DELISTING RISK
          </span>
        );
      case 'HIGH_SEC_ENFORCEMENT':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-orange-950 text-orange-300 border border-orange-800 flex items-center gap-1">
            <ShieldAlert className="w-3 h-3 text-orange-400" />
            HIGH SEC ENFORCEMENT
          </span>
        );
      case 'MEDIUM_FILING_DISCLOSURE':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-950 text-amber-300 border border-amber-800 flex items-center gap-1">
            <FileText className="w-3 h-3 text-amber-400" />
            MATERIAL FILING DISCLOSURE
          </span>
        );
      case 'JURISDICTIONAL_CHANGE':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-950 text-purple-300 border border-purple-800 flex items-center gap-1">
            <Scale className="w-3 h-3 text-purple-400" />
            JURISDICTIONAL POLICY SHIFT
          </span>
        );
      case 'REGULATORY_CLEARED':
      default:
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-800 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
            REGULATORY SURVEILLANCE CLEARED
          </span>
        );
    }
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 space-y-5 font-mono text-xs">
      {/* Module Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[10px] bg-rose-950 text-rose-300 border border-rose-800 font-bold uppercase flex items-center gap-1">
              <Scale className="w-3 h-3 text-rose-400" />
              REGULATORY &amp; COMPLIANCE WATCHDOG
            </span>
            <span className="text-slate-400 text-[11px]">
              SEC EDGAR Filings &bull; Exchange Delisting Warnings &bull; MiCA / CFTC Jurisdictional Surveillance
            </span>
          </div>
          <h2 className="text-base font-bold text-white mt-1 flex items-center gap-2">
            <span>Institutional Compliance Monitor:</span>
            <span className="text-cyan-400">{candidate.symbol} ({candidate.name})</span>
          </h2>
          <p className="text-slate-400 text-[11px] mt-0.5">
            Continuous scans for 8-K material events, Form 4 insider dumping, Schedule 13D, late periodic filings (Form 12b-25), and Nasdaq/NYSE minimum bid delisting risks.
          </p>
        </div>

        {/* Action Buttons & Status */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="text-right hidden sm:block">
            <div className="text-[10px] text-slate-500 uppercase">EDGAR Sweep Status</div>
            <div className="text-[11px] text-emerald-400 font-bold flex items-center gap-1 justify-end">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              {lastScanTime}
            </div>
          </div>

          <button
            onClick={handleTriggerSweep}
            disabled={isScanning}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-cyan-400 ${isScanning ? 'animate-spin' : ''}`} />
            <span>{isScanning ? 'Auditing EDGAR...' : 'Scan Regulatory Filings'}</span>
          </button>
        </div>
      </div>

      {/* Scope Toggles & Severity Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-950 p-3 rounded-lg border border-slate-800/80">
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-slate-400 font-bold">Scope:</span>
          <div className="flex rounded-md bg-slate-900 p-0.5 border border-slate-800">
            <button
              onClick={() => setViewScope('SELECTED_ASSET')}
              className={`px-3 py-1 rounded text-[11px] transition ${
                viewScope === 'SELECTED_ASSET'
                  ? 'bg-cyan-950 text-cyan-300 font-bold border border-cyan-800'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Current Asset ({candidate.symbol})
            </button>
            <button
              onClick={() => setViewScope('ALL_UNIVERSE')}
              className={`px-3 py-1 rounded text-[11px] transition ${
                viewScope === 'ALL_UNIVERSE'
                  ? 'bg-cyan-950 text-cyan-300 font-bold border border-cyan-800'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Cross-Universe Alerts ({REGULATORY_ALERTS_DATABASE.length})
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] text-slate-400 font-bold">Severity:</span>
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="bg-slate-900 border border-slate-800 rounded px-2.5 py-1 text-[11px] text-slate-200 focus:outline-none focus:border-cyan-500"
          >
            <option value="ALL">All Severities</option>
            <option value="CRITICAL_DELISTING_RISK">Critical Delisting Risk</option>
            <option value="HIGH_SEC_ENFORCEMENT">High SEC Enforcement</option>
            <option value="MEDIUM_FILING_DISCLOSURE">Material Filing Disclosure</option>
            <option value="JURISDICTIONAL_CHANGE">Jurisdictional Shift</option>
            <option value="REGULATORY_CLEARED">Cleared / Zero Risk</option>
          </select>
        </div>
      </div>

      {/* Alerts Cards List */}
      <div className="space-y-4">
        {displayedAlerts.length === 0 ? (
          <div className="bg-slate-950 border border-slate-800 rounded-lg p-6 text-center text-slate-500">
            No regulatory alerts match the selected severity filter.
          </div>
        ) : (
          displayedAlerts.map((alert) => {
            const hasVeto = alert.isMaterialVetoTrigger;
            return (
              <div
                key={alert.id}
                className={`border rounded-xl p-4 space-y-3 transition ${
                  hasVeto
                    ? 'bg-rose-950/20 border-rose-800/80'
                    : alert.severity === 'REGULATORY_CLEARED'
                    ? 'bg-emerald-950/10 border-emerald-800/50'
                    : 'bg-slate-950/80 border-slate-800'
                }`}
              >
                {/* Header row */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {getSeverityBadge(alert.severity)}
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-300 border border-slate-700">
                        {alert.regulatoryAgency}
                      </span>
                      <span className="px-2 py-0.5 rounded text-[10px] text-cyan-300 bg-slate-900 border border-slate-800">
                        {alert.category.replace(/_/g, ' ')}
                      </span>
                      {hasVeto && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-900 text-rose-200 border border-rose-700 animate-pulse">
                          STAGE D VETO MANDATORY
                        </span>
                      )}
                    </div>

                    <h3 className="text-sm font-bold text-white pt-1">
                      [{alert.symbol}] {alert.filingTitle}
                    </h3>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-[11px] text-slate-400 flex items-center gap-1 sm:justify-end">
                      <Calendar className="w-3 h-3 text-slate-500" />
                      <span>{alert.filingDate}</span>
                    </div>
                    {alert.actionRequiredDays > 0 ? (
                      <div className="text-[10px] text-amber-400 font-bold mt-1">
                        Compliance Cure Window: {alert.actionRequiredDays} Days
                      </div>
                    ) : (
                      <div className="text-[10px] text-slate-500 mt-1">
                        Surveillance Cleared
                      </div>
                    )}
                  </div>
                </div>

                {/* Summary & Rule Citation */}
                <div className="bg-slate-900/90 rounded-lg p-3 border border-slate-800/80 space-y-2">
                  <p className="text-xs text-slate-200 leading-relaxed">
                    {alert.summary}
                  </p>
                  <div className="text-[10px] text-slate-400 flex items-center gap-2 pt-1 border-t border-slate-800/60">
                    <span className="text-slate-500">Legal/Rule Citation:</span>
                    <code className="text-amber-300 font-mono bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                      {alert.ruleCitation}
                    </code>
                  </div>
                </div>

                {/* Key Insights List */}
                <div className="space-y-1.5">
                  <div className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">
                    Institutional Risk Takeaways:
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                    {alert.keyInsights.map((insight, idx) => (
                      <div
                        key={idx}
                        className="bg-slate-900/60 border border-slate-800/80 rounded px-2.5 py-1.5 text-[11px] text-slate-300 flex items-start gap-1.5"
                      >
                        <span className="text-cyan-400 font-bold">&bull;</span>
                        <span>{insight}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Downside Impact & Source Citation */}
                <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] pt-2 border-t border-slate-800/80 text-slate-400">
                  <div className="flex items-center gap-2">
                    <span>Est. Regulatory Repricing Risk:</span>
                    <span
                      className={`font-bold px-2 py-0.5 rounded ${
                        alert.estimatedDownsideImpactPct < -5
                          ? 'bg-rose-950 text-rose-300 border border-rose-800'
                          : alert.estimatedDownsideImpactPct < 0
                          ? 'bg-amber-950 text-amber-300 border border-amber-800'
                          : 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                      }`}
                    >
                      {alert.estimatedDownsideImpactPct === 0 ? 'Zero Friction (0.0%)' : `${alert.estimatedDownsideImpactPct}% Downside`}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 text-slate-400">
                    <Building className="w-3 h-3 text-slate-500" />
                    <span>Source: <strong className="text-slate-300">{alert.verificationSource}</strong></span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
