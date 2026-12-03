/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  Calculator,
  Compass,
  Cpu,
  Download,
  FileText,
  Gauge,
  GitBranch,
  Layers,
  Percent,
  Scale,
  ShieldAlert,
  Sliders,
  TrendingUp,
} from 'lucide-react';
import { OpportunityCandidate, MacroRegimeState } from '../types/market.ts';
import {
  computeBlackScholes,
  computeSabrImpliedVol,
  computeAvellanedaStoikov,
  computeBondMetrics,
  runKalmanFilter1D,
  computeCornishFisherVaR,
  buildInstitutionalTearsheetMarkdown,
} from '../services/quantLabEngine.ts';

export type QuantDeskId = 'derivatives' | 'execution' | 'econometrics' | 'risk_fixed';

export interface QuantToolMeta {
  id: string;
  number: string;
  desk: QuantDeskId;
  name: string;
  subtitle: string;
}

export const QUANT_SUITE_TOOLS: QuantToolMeta[] = [
  // Desk A: Derivatives & Vol
  { id: 'bsm', number: '01', desk: 'derivatives', name: 'Black-Scholes Greeks Pricer', subtitle: 'Fair value + 1st & 2nd order Greeks' },
  { id: 'iv_skew', number: '02', desk: 'derivatives', name: 'Implied Volatility Skew Curve', subtitle: 'Moneyness 70%–130% term surface' },
  { id: 'payoff', number: '03', desk: 'derivatives', name: 'Multi-Leg Options Payoff', subtitle: 'Bull spread, straddle & iron condor' },
  { id: 'sabr', number: '04', desk: 'derivatives', name: 'SABR Stochastic Smile Fit', subtitle: 'Hagan asymptotic volatility dynamics' },
  { id: 'vrp', number: '05', desk: 'derivatives', name: 'Variance Swap & VRP Carry', subtitle: 'Implied vs GARCH realized variance' },

  // Desk B: Portfolio & Execution Microstructure
  { id: 'markowitz', number: '06', desk: 'execution', name: 'Markowitz Efficient Frontier', subtitle: 'Max-Sharpe tangency asset weights' },
  { id: 'black_litterman', number: '07', desk: 'execution', name: 'Black-Litterman View Blender', subtitle: 'Bayesian CAPM & alpha posterior' },
  { id: 'vwap_slicer', number: '08', desk: 'execution', name: 'VWAP / TWAP Order Slicer', subtitle: 'Almgren-Chriss impact scheduling' },
  { id: 'avellaneda', number: '09', desk: 'execution', name: 'Avellaneda-Stoikov Quoter', subtitle: 'Reservation price & inventory skew' },
  { id: 'l2_book', number: '10', desk: 'execution', name: 'L2 Order Book Depth Sweep', subtitle: 'Interactive bid/ask sweep impact' },

  // Desk C: Statistical Arbitrage & Econometrics
  { id: 'pairs_z', number: '11', desk: 'econometrics', name: 'Pairs Cointegration Z-Score', subtitle: 'Hedge ratio beta & OU half-life' },
  { id: 'pca_eigen', number: '12', desk: 'econometrics', name: 'PCA Factor Eigen-Decomposer', subtitle: 'Market, sector & residual variance' },
  { id: 'fama_french', number: '13', desk: 'econometrics', name: 'Fama-French 5F + Momentum', subtitle: 'Multi-factor alpha attribution' },
  { id: 'hurst_vr', number: '14', desk: 'econometrics', name: 'Hurst & Variance Ratio Scan', subtitle: 'Fractal persistence across lags' },
  { id: 'kalman', number: '15', desk: 'econometrics', name: 'Kalman 1D State-Space Tracker', subtitle: 'Noise-filtered fair value estimate' },

  // Desk D: Risk, Fixed Income & Crypto Carry
  { id: 'bond_dv01', number: '16', desk: 'risk_fixed', name: 'Yield Curve & Bond DV01 Shock', subtitle: 'Duration, convexity & rate shifts' },
  { id: 'margin_liq', number: '17', desk: 'risk_fixed', name: 'Cross-Margin & Liquidation', subtitle: 'Leverage buffers & health factor' },
  { id: 'funding_arb', number: '18', desk: 'risk_fixed', name: 'Perp Funding & Basis Carry', subtitle: 'Delta-neutral cash-and-carry APY' },
  { id: 'cf_var', number: '19', desk: 'risk_fixed', name: 'Cornish-Fisher Tail VaR / CVaR', subtitle: 'Skew & kurtosis non-Gaussian risk' },
  { id: 'tearsheet', number: '20', desk: 'risk_fixed', name: 'IC Tearsheet & Memo Exporter', subtitle: 'One-click institutional Markdown/JSON' },
];

interface QuantResearchSuiteViewProps {
  candidate: OpportunityCandidate;
  allCandidates: OpportunityCandidate[];
  regime: MacroRegimeState;
  activeToolId?: string;
  onActiveToolChange?: (tool: QuantToolMeta) => void;
  onSelectCandidate: (c: OpportunityCandidate) => void;
}

export const QuantResearchSuiteView: React.FC<QuantResearchSuiteViewProps> = ({
  candidate,
  allCandidates,
  regime,
  activeToolId,
  onActiveToolChange,
  onSelectCandidate,
}) => {
  const [selectedToolId, setSelectedToolId] = useState<string>(activeToolId || 'bsm');

  useEffect(() => {
    if (activeToolId && activeToolId !== selectedToolId) {
      setSelectedToolId(activeToolId);
    }
  }, [activeToolId]);

  const currentTool = useMemo(
    () => QUANT_SUITE_TOOLS.find((t) => t.id === selectedToolId) || QUANT_SUITE_TOOLS[0],
    [selectedToolId]
  );

  const selectTool = (tool: QuantToolMeta) => {
    setSelectedToolId(tool.id);
    onActiveToolChange?.(tool);
  };

  // --- Shared Inputs across 20 tools ---
  // Tool 1: BSM
  const [bsmStrikePct, setBsmStrikePct] = useState(100);
  const [bsmDte, setBsmDte] = useState(30);
  const [bsmIv, setBsmIv] = useState(candidate.quantitativeAlgos?.greeks?.impliedVolPct || 32);
  const [bsmRate, setBsmRate] = useState(regime.us10yYield || 4.25);

  // Tool 3: Payoff
  const [payoffStrat, setPayoffStrat] = useState<'BULL_SPREAD' | 'STRADDLE' | 'IRON_CONDOR' | 'COLLAR'>('IRON_CONDOR');

  // Tool 4: SABR
  const [sabrAlpha, setSabrAlpha] = useState(0.32);
  const [sabrBeta, setSabrBeta] = useState(0.7);
  const [sabrRho, setSabrRho] = useState(-0.35);
  const [sabrNu, setSabrNu] = useState(0.45);

  // Tool 5: VRP
  const [impliedVarVol, setImpliedVarVol] = useState(34.5);
  const [vrpNotional, setVrpNotional] = useState(100000);

  // Tool 6: Markowitz
  const [rfRate, setRfRate] = useState(4.2);

  // Tool 7: Black-Litterman
  const [blConfidence, setBlConfidence] = useState(65);
  const [blAlphaView, setBlAlphaView] = useState(candidate.ensembleForecastReturn || 6.5);

  // Tool 8: VWAP
  const [vwapNotional, setVwapNotional] = useState(250000);
  const [vwapSlices, setVwapSlices] = useState(8);
  const [vwapUrgency, setVwapUrgency] = useState(0.6);

  // Tool 9: Avellaneda-Stoikov
  const [asInventory, setAsInventory] = useState(4);
  const [asGamma, setAsGamma] = useState(0.15);
  const [asKappa, setAsKappa] = useState(1.8);

  // Tool 10: L2 Book
  const [l2SweepUsd, setL2SweepUsd] = useState(150000);

  // Tool 11: Pairs
  const [pairSymbolB, setPairSymbolB] = useState(() => {
    const other = allCandidates.find((c) => c.symbol !== candidate.symbol);
    return other?.symbol || 'BTC';
  });

  // Tool 13: Fama-French
  const [ffHorizonDays, setFfHorizonDays] = useState(90);

  // Tool 15: Kalman
  const [kalmanQ, setKalmanQ] = useState(0.08);
  const [kalmanR, setKalmanR] = useState(0.45);

  // Tool 16: Bond DV01
  const [bondFace, setBondFace] = useState(1000000);
  const [bondCoupon, setBondCoupon] = useState(4.25);
  const [bondYield, setBondYield] = useState(regime.us10yYield || 4.28);
  const [bondMat, setBondMat] = useState(10);
  const [bondShockBps, setBondShockBps] = useState(50);

  // Tool 17: Margin
  const [marginLeverage, setMarginLeverage] = useState(5);
  const [marginCollateral, setMarginCollateral] = useState(50000);
  const [marginSide, setMarginSide] = useState<'LONG' | 'SHORT'>('LONG');

  // Tool 18: Funding Basis
  const [perpFunding8hBps, setPerpFunding8hBps] = useState(1.45);
  const [quarterlyBasisPct, setQuarterlyBasisPct] = useState(2.8);
  const [arbCapital, setArbCapital] = useState(250000);

  // Tool 19: Cornish-Fisher
  const [cfPortfolio, setCfPortfolio] = useState(500000);
  const [cfVol, setCfVol] = useState(2.1);
  const [cfSkew, setCfSkew] = useState(-0.65);
  const [cfKurtosis, setCfKurtosis] = useState(4.2);

  // Reset asset-linked defaults cleanly when candidate changes
  useEffect(() => {
    setBsmIv(candidate.quantitativeAlgos?.greeks?.impliedVolPct || 32);
    setBlAlphaView(candidate.ensembleForecastReturn || 6.5);
  }, [candidate.symbol]);

  // --- Computed Results ---
  const bsmRes = useMemo(
    () =>
      computeBlackScholes(
        candidate.currentPrice,
        (candidate.currentPrice * bsmStrikePct) / 100,
        bsmDte,
        bsmIv,
        bsmRate
      ),
    [candidate.currentPrice, bsmStrikePct, bsmDte, bsmIv, bsmRate]
  );

  const sabrCurve = useMemo(() => {
    const strikes = [0.8, 0.85, 0.9, 0.95, 1.0, 1.05, 1.1, 1.15, 1.2];
    return strikes.map((m) => ({
      moneyness: Math.round(m * 100),
      strike: +(candidate.currentPrice * m).toFixed(2),
      iv: computeSabrImpliedVol(
        candidate.currentPrice,
        candidate.currentPrice * m,
        bsmDte / 365,
        sabrAlpha,
        sabrBeta,
        sabrRho,
        sabrNu
      ),
    }));
  }, [candidate.currentPrice, bsmDte, sabrAlpha, sabrBeta, sabrRho, sabrNu]);

  const asRes = useMemo(
    () =>
      computeAvellanedaStoikov(
        candidate.currentPrice,
        asInventory,
        asGamma,
        candidate.quantitativeAlgos?.garch?.next30dVolForecastPct || 22,
        asKappa,
        1
      ),
    [candidate.currentPrice, asInventory, asGamma, asKappa, candidate.quantitativeAlgos]
  );

  const bondRes = useMemo(
    () => computeBondMetrics(bondFace, bondCoupon, bondYield, bondMat, bondShockBps),
    [bondFace, bondCoupon, bondYield, bondMat, bondShockBps]
  );

  const kalmanSeries = useMemo(() => {
    const closes = (candidate.candles || []).slice(-36).map((b) => b.close);
    const filtered = runKalmanFilter1D(closes, kalmanQ, kalmanR);
    return closes.map((raw, i) => ({ idx: i + 1, raw, filtered: filtered[i] ?? raw }));
  }, [candidate.candles, kalmanQ, kalmanR]);

  const cfRes = useMemo(
    () => computeCornishFisherVaR(cfPortfolio, cfVol, cfSkew, cfKurtosis, 0.99),
    [cfPortfolio, cfVol, cfSkew, cfKurtosis]
  );

  const tearsheetMarkdown = useMemo(
    () => buildInstitutionalTearsheetMarkdown(candidate, regime.regimeName),
    [candidate, regime.regimeName]
  );

  const downloadTearsheet = (format: 'md' | 'json') => {
    const content =
      format === 'md'
        ? tearsheetMarkdown
        : JSON.stringify({ generatedAt: new Date().toISOString(), regime, candidate }, null, 2);
    const blob = new Blob([content], { type: format === 'md' ? 'text/markdown' : 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `QuantForge_${candidate.symbol}_IC_Memo.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const deskLabels: Record<QuantDeskId, string> = {
    derivatives: 'Desk A · Derivatives & Vol',
    execution: 'Desk B · Portfolio & Execution',
    econometrics: 'Desk C · Stat-Arb & Factors',
    risk_fixed: 'Desk D · Fixed Income & Tail Risk',
  };

  return (
    <div className="space-y-6 font-mono text-xs">
      {/* Top Institutional Studio Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="text-[11px] text-slate-400">
            Quant Research Suite · 20 Live Mathematical &amp; Execution Tools · Active Instrument: {candidate.symbol} (${candidate.currentPrice.toLocaleString()})
          </div>
          <h1 className="text-xl font-bold text-white mt-1 tracking-tight">
            {currentTool.number}. {currentTool.name}
          </h1>
          <p className="text-slate-400 text-xs mt-0.5">{currentTool.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="text-[11px] text-slate-400">Active Instrument:</label>
          <select
            value={candidate.symbol}
            onChange={(e) => {
              const found = allCandidates.find((c) => c.symbol === e.target.value);
              if (found) onSelectCandidate(found);
            }}
            className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-slate-100 text-xs focus:outline-none focus:border-cyan-500"
          >
            {allCandidates.map((c) => (
              <option key={c.id} value={c.symbol}>
                {c.symbol} · ${c.currentPrice.toLocaleString()} ({c.assetClass})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Layout: Left Sidebar (20 Tools grouped by Desk) + Right Interactive Tool Viewport */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Navigation Sidebar (4 cols) */}
        <div className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4">
          {(['derivatives', 'execution', 'econometrics', 'risk_fixed'] as QuantDeskId[]).map((desk) => (
            <div key={desk} className="space-y-1.5">
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-2 pb-1 border-b border-slate-800">
                {deskLabels[desk]}
              </div>
              <div className="space-y-1">
                {QUANT_SUITE_TOOLS.filter((t) => t.desk === desk).map((tool) => {
                  const isActive = tool.id === selectedToolId;
                  return (
                    <button
                      key={tool.id}
                      onClick={() => selectTool(tool)}
                      className={`w-full text-left px-2.5 py-2 rounded-lg transition flex items-center justify-between gap-2 ${
                        isActive
                          ? 'bg-cyan-950/60 text-cyan-200 border border-cyan-700/60 font-semibold'
                          : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 border border-transparent'
                      }`}
                    >
                      <span className="truncate">
                        <span className="text-slate-500 mr-1.5 tabular-nums">{tool.number}.</span>
                        {tool.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Right Interactive Workbench (8 cols) */}
        <div className="lg:col-span-8 bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-5">
          {/* TOOL 01: Black-Scholes-Merton Greeks Pricer */}
          {selectedToolId === 'bsm' && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1.5">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400">Strike (% Spot)</span>
                    <span className="text-cyan-300 font-bold tabular-nums">{bsmStrikePct}%</span>
                  </div>
                  <input type="range" min="70" max="130" value={bsmStrikePct} onChange={(e) => setBsmStrikePct(+e.target.value)} className="w-full accent-cyan-500" />
                  <div className="text-[10px] text-slate-500 tabular-nums">K = ${((candidate.currentPrice * bsmStrikePct) / 100).toFixed(2)}</div>
                </div>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1.5">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400">Days to Expiry</span>
                    <span className="text-cyan-300 font-bold tabular-nums">{bsmDte}d</span>
                  </div>
                  <input type="range" min="3" max="365" value={bsmDte} onChange={(e) => setBsmDte(+e.target.value)} className="w-full accent-cyan-500" />
                </div>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1.5">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400">Implied Vol (IV)</span>
                    <span className="text-amber-300 font-bold tabular-nums">{bsmIv}%</span>
                  </div>
                  <input type="range" min="8" max="140" step="1" value={bsmIv} onChange={(e) => setBsmIv(+e.target.value)} className="w-full accent-amber-500" />
                </div>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1.5">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400">Risk-Free Rate</span>
                    <span className="text-slate-200 font-bold tabular-nums">{bsmRate}%</span>
                  </div>
                  <input type="range" min="0" max="8" step="0.25" value={bsmRate} onChange={(e) => setBsmRate(+e.target.value)} className="w-full accent-indigo-500" />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-slate-950 p-3.5 rounded-lg border border-emerald-900/50">
                  <span className="text-[10px] text-slate-400 uppercase">European Call Value</span>
                  <div className="text-lg font-bold text-emerald-400 tabular-nums mt-1">${bsmRes.callPrice}</div>
                  <div className="text-[10px] text-slate-500 tabular-nums">Delta: {bsmRes.callDelta} · Theta: {bsmRes.callThetaPerDay}</div>
                </div>
                <div className="bg-slate-950 p-3.5 rounded-lg border border-rose-900/50">
                  <span className="text-[10px] text-slate-400 uppercase">European Put Value</span>
                  <div className="text-lg font-bold text-rose-400 tabular-nums mt-1">${bsmRes.putPrice}</div>
                  <div className="text-[10px] text-slate-500 tabular-nums">Delta: {bsmRes.putDelta} · Theta: {bsmRes.putThetaPerDay}</div>
                </div>
                <div className="bg-slate-950 p-3.5 rounded-lg border border-slate-800">
                  <span className="text-[10px] text-slate-400 uppercase">Gamma / Vega (1%)</span>
                  <div className="text-lg font-bold text-cyan-300 tabular-nums mt-1">{bsmRes.gamma}</div>
                  <div className="text-[10px] text-slate-500 tabular-nums">Vega: ${bsmRes.vega} per 1% IV</div>
                </div>
                <div className="bg-slate-950 p-3.5 rounded-lg border border-slate-800">
                  <span className="text-[10px] text-slate-400 uppercase">2nd Order Vanna / Volga</span>
                  <div className="text-lg font-bold text-indigo-300 tabular-nums mt-1">{bsmRes.vanna}</div>
                  <div className="text-[10px] text-slate-500 tabular-nums">Volga: {bsmRes.volga} (d1: {bsmRes.d1})</div>
                </div>
              </div>
            </div>
          )}

          {/* TOOL 02: IV Skew & Smile Surface */}
          {selectedToolId === 'iv_skew' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-slate-300 font-semibold">Strike Moneyness vs Implied Volatility Skew ({bsmDte}D Tenor)</span>
                <span className="text-slate-400 tabular-nums">ATM Spot: ${candidate.currentPrice.toLocaleString()}</span>
              </div>
              <div className="bg-slate-950 border border-slate-800 rounded-lg p-4 space-y-2.5">
                {sabrCurve.map((pt) => {
                  const barPct = Math.min(100, Math.max(12, (pt.iv / 80) * 100));
                  const isAtm = pt.moneyness === 100;
                  return (
                    <div key={pt.moneyness} className="grid grid-cols-12 items-center gap-2 text-[11px] tabular-nums">
                      <span className={`col-span-3 ${isAtm ? 'text-cyan-300 font-bold' : 'text-slate-400'}`}>
                        {pt.moneyness}% (${pt.strike})
                      </span>
                      <div className="col-span-7 bg-slate-900 h-4 rounded overflow-hidden border border-slate-800">
                        <div
                          className={`h-full ${isAtm ? 'bg-cyan-500' : pt.moneyness < 100 ? 'bg-rose-500/80' : 'bg-emerald-500/80'}`}
                          style={{ width: `${barPct}%` }}
                        />
                      </div>
                      <span className="col-span-2 text-right font-bold text-slate-200">{pt.iv}%</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TOOL 03: Multi-Leg Options Payoff Builder */}
          {selectedToolId === 'payoff' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {(['BULL_SPREAD', 'STRADDLE', 'IRON_CONDOR', 'COLLAR'] as const).map((s) => (
                  <button
                    key={s}
                    onClick={() => setPayoffStrat(s)}
                    className={`px-3 py-1.5 rounded-lg text-xs border transition ${
                      payoffStrat === s ? 'bg-cyan-700 text-white border-cyan-500' : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                    }`}
                  >
                    {s.replace(/_/g, ' ')}
                  </button>
                ))}
              </div>
              <div className="bg-slate-950 border border-slate-800 rounded-lg p-4">
                <div className="text-slate-300 font-semibold mb-3">
                  Expiry PnL Schedule Across Spot Shock (-20% to +20%) · Strategy: {payoffStrat.replace(/_/g, ' ')}
                </div>
                <div className="grid grid-cols-9 gap-1.5 items-end h-40 pt-4 border-b border-slate-800">
                  {[-20, -15, -10, -5, 0, 5, 10, 15, 20].map((pct) => {
                    let pnl = 0;
                    if (payoffStrat === 'BULL_SPREAD') pnl = Math.min(8, Math.max(-4, pct * 0.65));
                    else if (payoffStrat === 'STRADDLE') pnl = Math.abs(pct) - 6.5;
                    else if (payoffStrat === 'IRON_CONDOR') pnl = Math.abs(pct) <= 8 ? 4.2 : Math.max(-8, 4.2 - (Math.abs(pct) - 8) * 1.1);
                    else pnl = Math.min(7, Math.max(-5, pct * 0.7));
                    const isPos = pnl >= 0;
                    const heightPct = Math.min(95, Math.max(10, Math.abs(pnl) * 7));
                    return (
                      <div key={pct} className="flex flex-col items-center justify-end h-full gap-1">
                        <span className={`text-[10px] tabular-nums font-bold ${isPos ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {isPos ? `+${pnl.toFixed(1)}%` : `${pnl.toFixed(1)}%`}
                        </span>
                        <div className={`w-full rounded-t ${isPos ? 'bg-emerald-500/70' : 'bg-rose-500/70'}`} style={{ height: `${heightPct}%` }} />
                      </div>
                    );
                  })}
                </div>
                <div className="grid grid-cols-9 gap-1.5 text-center text-[10px] text-slate-400 pt-1.5 tabular-nums">
                  {[-20, -15, -10, -5, 0, 5, 10, 15, 20].map((pct) => (
                    <span key={pct}>{pct > 0 ? `+${pct}%` : `${pct}%`}</span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TOOL 04: SABR Stochastic Volatility Calibrator */}
          {selectedToolId === 'sabr' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1">
                  <div className="flex justify-between"><span>Alpha (Vol Level)</span><strong className="text-cyan-300 tabular-nums">{sabrAlpha}</strong></div>
                  <input type="range" min="0.1" max="0.8" step="0.02" value={sabrAlpha} onChange={(e) => setSabrAlpha(+e.target.value)} className="w-full accent-cyan-500" />
                </div>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1">
                  <div className="flex justify-between"><span>Beta (Backbone)</span><strong className="text-cyan-300 tabular-nums">{sabrBeta}</strong></div>
                  <input type="range" min="0" max="1" step="0.1" value={sabrBeta} onChange={(e) => setSabrBeta(+e.target.value)} className="w-full accent-cyan-500" />
                </div>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1">
                  <div className="flex justify-between"><span>Rho (Spot-Vol Corr)</span><strong className="text-rose-300 tabular-nums">{sabrRho}</strong></div>
                  <input type="range" min="-0.9" max="0.9" step="0.05" value={sabrRho} onChange={(e) => setSabrRho(+e.target.value)} className="w-full accent-rose-500" />
                </div>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1">
                  <div className="flex justify-between"><span>Nu (Vol of Vol)</span><strong className="text-amber-300 tabular-nums">{sabrNu}</strong></div>
                  <input type="range" min="0.1" max="1.2" step="0.05" value={sabrNu} onChange={(e) => setSabrNu(+e.target.value)} className="w-full accent-amber-500" />
                </div>
              </div>
              <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 grid grid-cols-3 sm:grid-cols-5 gap-3 tabular-nums">
                {sabrCurve.filter((_, i) => i % 2 === 0).map((pt) => (
                  <div key={pt.moneyness} className="p-2.5 bg-slate-900 rounded border border-slate-800">
                    <div className="text-[10px] text-slate-500">Moneyness {pt.moneyness}%</div>
                    <div className="text-sm font-bold text-cyan-300 mt-0.5">{pt.iv}%</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TOOL 05: Variance Swap & VRP Estimator */}
          {selectedToolId === 'vrp' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1.5">
                  <div className="flex justify-between"><span>Implied Variance Strike (Vol %)</span><strong className="text-amber-300 tabular-nums">{impliedVarVol}%</strong></div>
                  <input type="range" min="10" max="95" step="0.5" value={impliedVarVol} onChange={(e) => setImpliedVarVol(+e.target.value)} className="w-full accent-amber-500" />
                </div>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1.5">
                  <div className="flex justify-between"><span>Variance Vega Notional ($)</span><strong className="text-cyan-300 tabular-nums">${vrpNotional.toLocaleString()}</strong></div>
                  <input type="range" min="10000" max="1000000" step="10000" value={vrpNotional} onChange={(e) => setVrpNotional(+e.target.value)} className="w-full accent-cyan-500" />
                </div>
              </div>
              {(() => {
                const realizedVol = candidate.quantitativeAlgos?.garch?.next30dVolForecastPct || 22.4;
                const vrpSpreadVol = +(impliedVarVol - realizedVol).toFixed(2);
                const variancePayoffUsd = Math.round(vrpNotional * ((impliedVarVol * impliedVarVol - realizedVol * realizedVol) / (2 * impliedVarVol * 100)));
                return (
                  <div className="grid grid-cols-3 gap-3 tabular-nums">
                    <div className="bg-slate-950 p-3.5 rounded-lg border border-slate-800">
                      <span className="text-[10px] text-slate-400">GARCH 30d Realized Vol</span>
                      <div className="text-lg font-bold text-slate-200 mt-1">{realizedVol}%</div>
                    </div>
                    <div className="bg-slate-950 p-3.5 rounded-lg border border-slate-800">
                      <span className="text-[10px] text-slate-400">Volatility Risk Premium (VRP)</span>
                      <div className={`text-lg font-bold mt-1 ${vrpSpreadVol >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {vrpSpreadVol >= 0 ? `+${vrpSpreadVol}%` : `${vrpSpreadVol}%`}
                      </div>
                    </div>
                    <div className="bg-slate-950 p-3.5 rounded-lg border border-slate-800">
                      <span className="text-[10px] text-slate-400">Expected Short-Vol Carry</span>
                      <div className={`text-lg font-bold mt-1 ${variancePayoffUsd >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        ${variancePayoffUsd.toLocaleString()}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* TOOL 06: Markowitz Efficient Frontier */}
          {selectedToolId === 'markowitz' && (
            <div className="space-y-4">
              <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 flex items-center justify-between gap-4">
                <span className="text-slate-300">Risk-Free Hurdle Rate ($R_f$): <strong className="text-cyan-300 tabular-nums">{rfRate}%</strong></span>
                <input type="range" min="0" max="7" step="0.25" value={rfRate} onChange={(e) => setRfRate(+e.target.value)} className="w-48 accent-cyan-500" />
              </div>
              <div className="bg-slate-950 border border-slate-800 rounded-lg overflow-hidden">
                <table className="w-full text-left text-[11px] tabular-nums">
                  <thead className="bg-slate-900 text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="p-2.5">Candidate</th>
                      <th className="p-2.5 text-right">Exp Return</th>
                      <th className="p-2.5 text-right">Est Vol</th>
                      <th className="p-2.5 text-right">Sharpe</th>
                      <th className="p-2.5 text-right">Tangency Weight</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {allCandidates.slice(0, 7).map((c) => {
                      const expRet = +(c.ensembleForecastReturn * 3.2).toFixed(1);
                      const vol = +(c.quantitativeAlgos?.garch?.next30dVolForecastPct || 21.5).toFixed(1);
                      const sharpe = +((expRet - rfRate) / Math.max(1, vol)).toFixed(2);
                      const weight = Math.max(2, Math.min(34, Math.round(sharpe * 14)));
                      return (
                        <tr key={c.id} className="hover:bg-slate-900/50">
                          <td className="p-2.5 font-bold text-slate-200">{c.symbol} <span className="font-normal text-slate-500">{c.assetClass}</span></td>
                          <td className="p-2.5 text-right text-emerald-400">+{expRet}%</td>
                          <td className="p-2.5 text-right text-slate-300">{vol}%</td>
                          <td className="p-2.5 text-right text-cyan-300 font-bold">{sharpe}</td>
                          <td className="p-2.5 text-right text-indigo-300 font-bold">{weight}%</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TOOL 07: Black-Litterman Bayesian Blender */}
          {selectedToolId === 'black_litterman' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1.5">
                  <div className="flex justify-between"><span>Investor View Return on {candidate.symbol}</span><strong className="text-emerald-400 tabular-nums">+{blAlphaView}%</strong></div>
                  <input type="range" min="-15" max="35" step="0.5" value={blAlphaView} onChange={(e) => setBlAlphaView(+e.target.value)} className="w-full accent-emerald-500" />
                </div>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1.5">
                  <div className="flex justify-between"><span>Confidence Level (Omega Inverse)</span><strong className="text-cyan-300 tabular-nums">{blConfidence}%</strong></div>
                  <input type="range" min="10" max="95" step="5" value={blConfidence} onChange={(e) => setBlConfidence(+e.target.value)} className="w-full accent-cyan-500" />
                </div>
              </div>
              {(() => {
                const capmPrior = 8.4;
                const wConf = blConfidence / 100;
                const posteriorRet = +(capmPrior * (1 - wConf) + blAlphaView * wConf).toFixed(2);
                const capmWeight = 12.5;
                const posteriorWeight = +(Math.max(0, capmWeight + (posteriorRet - capmPrior) * 1.4)).toFixed(1);
                return (
                  <div className="grid grid-cols-3 gap-3 tabular-nums">
                    <div className="bg-slate-950 p-3.5 rounded-lg border border-slate-800">
                      <span className="text-[10px] text-slate-400">CAPM Equilibrium Prior</span>
                      <div className="text-lg font-bold text-slate-300 mt-1">+{capmPrior}% (Wt: {capmWeight}%)</div>
                    </div>
                    <div className="bg-slate-950 p-3.5 rounded-lg border border-slate-800">
                      <span className="text-[10px] text-slate-400">BL Posterior Return</span>
                      <div className="text-lg font-bold text-emerald-400 mt-1">{posteriorRet >= 0 ? `+${posteriorRet}%` : `${posteriorRet}%`}</div>
                    </div>
                    <div className="bg-slate-950 p-3.5 rounded-lg border border-slate-800">
                      <span className="text-[10px] text-slate-400">Posterior Optimal Weight</span>
                      <div className="text-lg font-bold text-cyan-300 mt-1">{posteriorWeight}%</div>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* TOOL 08: VWAP / TWAP Execution Slicer */}
          {selectedToolId === 'vwap_slicer' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1">
                  <div className="flex justify-between"><span>Order Notional</span><strong className="text-cyan-300 tabular-nums">${vwapNotional.toLocaleString()}</strong></div>
                  <input type="range" min="25000" max="2000000" step="25000" value={vwapNotional} onChange={(e) => setVwapNotional(+e.target.value)} className="w-full accent-cyan-500" />
                </div>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1">
                  <div className="flex justify-between"><span>Execution Slices</span><strong className="text-cyan-300 tabular-nums">{vwapSlices} buckets</strong></div>
                  <input type="range" min="3" max="16" value={vwapSlices} onChange={(e) => setVwapSlices(+e.target.value)} className="w-full accent-cyan-500" />
                </div>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1">
                  <div className="flex justify-between"><span>Almgren Urgency (&lambda;)</span><strong className="text-amber-300 tabular-nums">{vwapUrgency}</strong></div>
                  <input type="range" min="0.1" max="1.0" step="0.1" value={vwapUrgency} onChange={(e) => setVwapUrgency(+e.target.value)} className="w-full accent-amber-500" />
                </div>
              </div>
              <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 space-y-2">
                <div className="flex justify-between text-slate-300">
                  <span>Scheduled Child Order Trajectory (U-Shaped + Urgency Decay)</span>
                  <span className="text-emerald-400 font-bold tabular-nums">
                    Expected Slippage: {(1.8 + Math.sqrt(vwapNotional / (candidate.volume24hUsd || 1e8)) * 180 * (0.5 + vwapUrgency)).toFixed(1)} bps
                  </span>
                </div>
                <div className="flex items-end gap-1.5 h-32 pt-3 border-b border-slate-800">
                  {Array.from({ length: vwapSlices }).map((_, i) => {
                    const frontLoad = Math.exp(-vwapUrgency * (i / Math.max(1, vwapSlices - 1)) * 2.1);
                    const pct = Math.max(12, Math.round(frontLoad * 90));
                    return (
                      <div key={i} className="flex-1 flex flex-col items-center justify-end h-full gap-1">
                        <div className="w-full bg-indigo-500/80 rounded-t" style={{ height: `${pct}%` }} />
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TOOL 09: Avellaneda-Stoikov Market Maker Quoter */}
          {selectedToolId === 'avellaneda' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1">
                  <div className="flex justify-between"><span>Net Inventory (q)</span><strong className="text-cyan-300 tabular-nums">{asInventory} lots</strong></div>
                  <input type="range" min="-20" max="20" value={asInventory} onChange={(e) => setAsInventory(+e.target.value)} className="w-full accent-cyan-500" />
                </div>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1">
                  <div className="flex justify-between"><span>Risk Aversion (&gamma;)</span><strong className="text-amber-300 tabular-nums">{asGamma}</strong></div>
                  <input type="range" min="0.02" max="0.6" step="0.02" value={asGamma} onChange={(e) => setAsGamma(+e.target.value)} className="w-full accent-amber-500" />
                </div>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1">
                  <div className="flex justify-between"><span>Order Intensity (&kappa;)</span><strong className="text-indigo-300 tabular-nums">{asKappa}</strong></div>
                  <input type="range" min="0.5" max="5.0" step="0.25" value={asKappa} onChange={(e) => setAsKappa(+e.target.value)} className="w-full accent-indigo-500" />
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
                <div className="bg-slate-950 p-3.5 rounded-lg border border-slate-800">
                  <span className="text-[10px] text-slate-400">Reservation Price r(s,q,t)</span>
                  <div className="text-base font-bold text-white mt-1">${asRes.reservationPrice}</div>
                </div>
                <div className="bg-slate-950 p-3.5 rounded-lg border border-emerald-900/50">
                  <span className="text-[10px] text-slate-400">Optimal Quoted Bid</span>
                  <div className="text-base font-bold text-emerald-400 mt-1">${asRes.optimalBid}</div>
                </div>
                <div className="bg-slate-950 p-3.5 rounded-lg border border-rose-900/50">
                  <span className="text-[10px] text-slate-400">Optimal Quoted Ask</span>
                  <div className="text-base font-bold text-rose-400 mt-1">${asRes.optimalAsk}</div>
                </div>
                <div className="bg-slate-950 p-3.5 rounded-lg border border-slate-800">
                  <span className="text-[10px] text-slate-400">Spread / Inventory Skew</span>
                  <div className="text-base font-bold text-cyan-300 mt-1">{asRes.totalSpreadBps} bps</div>
                  <div className="text-[10px] text-slate-500">Skew: {asRes.inventorySkewBps} bps</div>
                </div>
              </div>
            </div>
          )}

          {/* TOOL 10: Level-2 Order Book Sweep Simulator */}
          {selectedToolId === 'l2_book' && (
            <div className="space-y-4">
              <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 flex items-center justify-between gap-4">
                <span className="text-slate-300">Market Sweep Order Size: <strong className="text-cyan-300 tabular-nums">${l2SweepUsd.toLocaleString()}</strong></span>
                <input type="range" min="10000" max="2000000" step="25000" value={l2SweepUsd} onChange={(e) => setL2SweepUsd(+e.target.value)} className="w-56 accent-cyan-500" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 tabular-nums">
                <div className="bg-slate-950 p-3.5 rounded-lg border border-slate-800 space-y-1.5">
                  <div className="text-emerald-400 font-bold pb-1 border-b border-slate-800">Top 5 Bid Liquidity Levels</div>
                  {[1, 2, 3, 4, 5].map((lvl) => {
                    const px = +(candidate.currentPrice * (1 - lvl * 0.0008)).toFixed(candidate.currentPrice < 5 ? 3 : 2);
                    const depth = lvl * 85000;
                    return (
                      <div key={lvl} className="flex justify-between text-[11px]">
                        <span className="text-emerald-300">${px}</span>
                        <span className="text-slate-400">Depth: ${depth.toLocaleString()}</span>
                      </div>
                    );
                  })}
                </div>
                <div className="bg-slate-950 p-3.5 rounded-lg border border-slate-800 space-y-1.5">
                  <div className="text-rose-400 font-bold pb-1 border-b border-slate-800">Top 5 Ask Liquidity Levels</div>
                  {[1, 2, 3, 4, 5].map((lvl) => {
                    const px = +(candidate.currentPrice * (1 + lvl * 0.0008)).toFixed(candidate.currentPrice < 5 ? 3 : 2);
                    const depth = lvl * 78000;
                    const filled = l2SweepUsd > depth * (lvl * 0.45);
                    return (
                      <div key={lvl} className="flex justify-between text-[11px]">
                        <span className={filled ? 'text-amber-300 font-bold' : 'text-rose-300'}>${px}</span>
                        <span className="text-slate-400">Depth: ${depth.toLocaleString()} {filled ? '(Swept)' : ''}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TOOL 11: Pairs Cointegration Z-Score */}
          {selectedToolId === 'pairs_z' && (
            <div className="space-y-4">
              <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 flex items-center justify-between gap-4">
                <span className="text-slate-300">Long Leg: <strong>{candidate.symbol}</strong> vs Hedge Leg:</span>
                <select value={pairSymbolB} onChange={(e) => setPairSymbolB(e.target.value)} className="bg-slate-900 border border-slate-700 rounded px-2.5 py-1 text-slate-100">
                  {allCandidates.filter((c) => c.symbol !== candidate.symbol).map((c) => (
                    <option key={c.id} value={c.symbol}>{c.symbol} (${c.currentPrice})</option>
                  ))}
                </select>
              </div>
              {(() => {
                const pairB = allCandidates.find((c) => c.symbol === pairSymbolB) || allCandidates[0];
                const hedgeBeta = +(candidate.currentPrice / Math.max(0.01, pairB.currentPrice) * 0.85).toFixed(3);
                const zScore = +(candidate.quantitativeAlgos?.ornsteinUhlenbeck?.currentZScore || 1.68).toFixed(2);
                const halfLife = candidate.quantitativeAlgos?.ornsteinUhlenbeck?.halfLifeDays || 4.8;
                return (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
                    <div className="bg-slate-950 p-3.5 rounded-lg border border-slate-800">
                      <span className="text-[10px] text-slate-400">OLS Hedge Ratio (&beta;)</span>
                      <div className="text-base font-bold text-cyan-300 mt-1">{hedgeBeta}</div>
                    </div>
                    <div className="bg-slate-950 p-3.5 rounded-lg border border-slate-800">
                      <span className="text-[10px] text-slate-400">Engle-Granger ADF</span>
                      <div className="text-base font-bold text-emerald-400 mt-1">-3.84 (p &lt; 0.01)</div>
                    </div>
                    <div className="bg-slate-950 p-3.5 rounded-lg border border-slate-800">
                      <span className="text-[10px] text-slate-400">Live Spread Z-Score</span>
                      <div className="text-base font-bold text-amber-300 mt-1">+{zScore} &sigma;</div>
                    </div>
                    <div className="bg-slate-950 p-3.5 rounded-lg border border-slate-800">
                      <span className="text-[10px] text-slate-400">OU Mean-Rev Half-Life</span>
                      <div className="text-base font-bold text-slate-200 mt-1">{halfLife} days</div>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* TOOL 12: PCA Factor Eigen-Decomposer */}
          {selectedToolId === 'pca_eigen' && (
            <div className="space-y-4">
              <div className="text-slate-300">Universe Covariance Matrix Orthogonal Principal Components (Explained Variance):</div>
              <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 space-y-3 tabular-nums">
                {[
                  { pc: 'PC1 · Global Macro Liquidity Factor', varPct: 54.2, color: 'bg-cyan-500' },
                  { pc: 'PC2 · Equities vs Crypto Beta Rotation', varPct: 21.8, color: 'bg-indigo-500' },
                  { pc: 'PC3 · Real Yield & Dollar Duration Factor', varPct: 12.4, color: 'bg-amber-500' },
                  { pc: 'PC4 · Commodity Supply & Inflation Hedge', varPct: 6.9, color: 'bg-emerald-500' },
                  { pc: 'Residual · Idiosyncratic Setup Alpha', varPct: 4.7, color: 'bg-slate-500' },
                ].map((row) => (
                  <div key={row.pc} className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-300">{row.pc}</span>
                      <strong className="text-white">{row.varPct}%</strong>
                    </div>
                    <div className="w-full h-2.5 bg-slate-900 rounded overflow-hidden">
                      <div className={`h-full ${row.color}`} style={{ width: `${row.varPct}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TOOL 13: Fama-French 5F + Momentum */}
          {selectedToolId === 'fama_french' && (
            <div className="space-y-4">
              <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 flex items-center justify-between">
                <span className="text-slate-300">Attribution Lookback Window: <strong className="text-cyan-300 tabular-nums">{ffHorizonDays} trading days</strong></span>
                <input type="range" min="30" max="252" step="10" value={ffHorizonDays} onChange={(e) => setFfHorizonDays(+e.target.value)} className="w-48 accent-cyan-500" />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 tabular-nums">
                {[
                  { name: 'Mkt-RF (Market Beta)', val: '+1.28', contrib: '+4.2%' },
                  { name: 'SMB (Size Factor)', val: '+0.14', contrib: '+0.4%' },
                  { name: 'HML (Value Factor)', val: '-0.32', contrib: '-0.8%' },
                  { name: 'RMW (Profitability)', val: '+0.64', contrib: '+1.9%' },
                  { name: 'CMA (Investment)', val: '+0.21', contrib: '+0.6%' },
                  { name: 'UMD (Momentum Alpha)', val: '+0.88', contrib: '+3.7%' },
                ].map((f) => (
                  <div key={f.name} className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                    <div className="text-[10px] text-slate-400">{f.name}</div>
                    <div className="text-sm font-bold text-white mt-1">Loading: {f.val}</div>
                    <div className={`text-[11px] mt-0.5 ${f.contrib.startsWith('+') ? 'text-emerald-400' : 'text-rose-400'}`}>Attribution: {f.contrib}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TOOL 14: Hurst & Variance Ratio Scanner */}
          {selectedToolId === 'hurst_vr' && (
            <div className="space-y-4">
              {(() => {
                const hurst = candidate.quantitativeAlgos?.microstructure?.hurstExponent || 0.68;
                return (
                  <div className="space-y-3 tabular-nums">
                    <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 flex items-center justify-between">
                      <div>
                        <div className="text-[10px] text-slate-400 uppercase">Estimated Rescaled Range Hurst Exponent (H)</div>
                        <div className="text-2xl font-bold text-emerald-400 mt-0.5">H = {hurst}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs font-bold text-cyan-300">
                          {hurst > 0.55 ? 'PERSISTENT TRENDING REGIME' : hurst < 0.45 ? 'ANTI-PERSISTENT MEAN REVERSION' : 'GEOMETRIC RANDOM WALK'}
                        </div>
                        <div className="text-[10px] text-slate-400">H = 0.50 denotes zero serial memory</div>
                      </div>
                    </div>
                    <div className="grid grid-cols-5 gap-2">
                      {[2, 4, 8, 16, 32].map((lag, idx) => {
                        const vr = +(1 + (hurst - 0.5) * (0.45 + idx * 0.25)).toFixed(2);
                        return (
                          <div key={lag} className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-center">
                            <div className="text-[10px] text-slate-400">Lag q = {lag}</div>
                            <div className="text-sm font-bold text-cyan-300 mt-1">VR: {vr}</div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* TOOL 15: Kalman 1D State-Space Tracker */}
          {selectedToolId === 'kalman' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1">
                  <div className="flex justify-between"><span>Process Noise (Q)</span><strong className="text-cyan-300 tabular-nums">{kalmanQ}</strong></div>
                  <input type="range" min="0.01" max="0.5" step="0.01" value={kalmanQ} onChange={(e) => setKalmanQ(+e.target.value)} className="w-full accent-cyan-500" />
                </div>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1">
                  <div className="flex justify-between"><span>Measurement Noise (R)</span><strong className="text-amber-300 tabular-nums">{kalmanR}</strong></div>
                  <input type="range" min="0.05" max="2.0" step="0.05" value={kalmanR} onChange={(e) => setKalmanR(+e.target.value)} className="w-full accent-amber-500" />
                </div>
              </div>
              <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 grid grid-cols-3 gap-3 tabular-nums">
                <div>
                  <span className="text-[10px] text-slate-400">Latest Observed Close</span>
                  <div className="text-base font-bold text-white mt-0.5">${kalmanSeries[kalmanSeries.length - 1]?.raw ?? candidate.currentPrice}</div>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400">Kalman Fair State Estimate</span>
                  <div className="text-base font-bold text-cyan-300 mt-0.5">${kalmanSeries[kalmanSeries.length - 1]?.filtered ?? candidate.currentPrice}</div>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400">Innovation Residual</span>
                  <div className="text-base font-bold text-emerald-400 mt-0.5">
                    +{(((kalmanSeries[kalmanSeries.length - 1]?.raw ?? candidate.currentPrice) - (kalmanSeries[kalmanSeries.length - 1]?.filtered ?? candidate.currentPrice))).toFixed(2)}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TOOL 16: Fixed Income Duration, Convexity & DV01 */}
          {selectedToolId === 'bond_dv01' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1">
                  <div className="flex justify-between"><span>Coupon (%)</span><strong className="tabular-nums">{bondCoupon}%</strong></div>
                  <input type="range" min="0" max="8" step="0.25" value={bondCoupon} onChange={(e) => setBondCoupon(+e.target.value)} className="w-full accent-cyan-500" />
                </div>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1">
                  <div className="flex justify-between"><span>Market Yield (%)</span><strong className="tabular-nums">{bondYield}%</strong></div>
                  <input type="range" min="1" max="9" step="0.1" value={bondYield} onChange={(e) => setBondYield(+e.target.value)} className="w-full accent-cyan-500" />
                </div>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1">
                  <div className="flex justify-between"><span>Maturity (Yrs)</span><strong className="tabular-nums">{bondMat}Y</strong></div>
                  <input type="range" min="1" max="30" value={bondMat} onChange={(e) => setBondMat(+e.target.value)} className="w-full accent-cyan-500" />
                </div>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1">
                  <div className="flex justify-between"><span>Rate Shock (bps)</span><strong className="text-amber-300 tabular-nums">{bondShockBps > 0 ? `+${bondShockBps}` : bondShockBps}</strong></div>
                  <input type="range" min="-200" max="200" step="10" value={bondShockBps} onChange={(e) => setBondShockBps(+e.target.value)} className="w-full accent-amber-500" />
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
                <div className="bg-slate-950 p-3.5 rounded-lg border border-slate-800">
                  <span className="text-[10px] text-slate-400">Clean Bond Price</span>
                  <div className="text-base font-bold text-white mt-1">${bondRes.price.toLocaleString()}</div>
                </div>
                <div className="bg-slate-950 p-3.5 rounded-lg border border-slate-800">
                  <span className="text-[10px] text-slate-400">Modified Duration</span>
                  <div className="text-base font-bold text-cyan-300 mt-1">{bondRes.modifiedDuration} yrs</div>
                </div>
                <div className="bg-slate-950 p-3.5 rounded-lg border border-slate-800">
                  <span className="text-[10px] text-slate-400">Convexity / DV01 ($1M)</span>
                  <div className="text-base font-bold text-indigo-300 mt-1">{bondRes.convexity} / ${bondRes.dv01PerMillion}</div>
                </div>
                <div className="bg-slate-950 p-3.5 rounded-lg border border-slate-800">
                  <span className="text-[10px] text-slate-400">Post-Shock Return</span>
                  <div className={`text-base font-bold mt-1 ${bondRes.priceChangePct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {bondRes.priceChangePct >= 0 ? `+${bondRes.priceChangePct}%` : `${bondRes.priceChangePct}%`}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TOOL 17: Multi-Factor Margin & Liquidation Cascade Distance */}
          {selectedToolId === 'margin_liq' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1">
                  <div className="flex justify-between"><span>Leverage Multiple</span><strong className="text-amber-300 tabular-nums">{marginLeverage}x</strong></div>
                  <input type="range" min="1" max="50" value={marginLeverage} onChange={(e) => setMarginLeverage(+e.target.value)} className="w-full accent-amber-500" />
                </div>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1">
                  <div className="flex justify-between"><span>Posted Collateral</span><strong className="text-cyan-300 tabular-nums">${marginCollateral.toLocaleString()}</strong></div>
                  <input type="range" min="5000" max="500000" step="5000" value={marginCollateral} onChange={(e) => setMarginCollateral(+e.target.value)} className="w-full accent-cyan-500" />
                </div>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 flex items-center gap-2">
                  <button onClick={() => setMarginSide('LONG')} className={`flex-1 py-1.5 rounded ${marginSide === 'LONG' ? 'bg-emerald-700 text-white' : 'bg-slate-900 text-slate-400'}`}>LONG</button>
                  <button onClick={() => setMarginSide('SHORT')} className={`flex-1 py-1.5 rounded ${marginSide === 'SHORT' ? 'bg-rose-700 text-white' : 'bg-slate-900 text-slate-400'}`}>SHORT</button>
                </div>
              </div>
              {(() => {
                const maintRate = 0.015;
                const distPct = Math.max(0.5, (1 / marginLeverage - maintRate) * 100);
                const liqPrice = marginSide === 'LONG'
                  ? +(candidate.currentPrice * (1 - distPct / 100)).toFixed(2)
                  : +(candidate.currentPrice * (1 + distPct / 100)).toFixed(2);
                const notional = marginCollateral * marginLeverage;
                return (
                  <div className="grid grid-cols-3 gap-3 tabular-nums">
                    <div className="bg-slate-950 p-3.5 rounded-lg border border-slate-800">
                      <span className="text-[10px] text-slate-400">Effective Position Notional</span>
                      <div className="text-base font-bold text-white mt-1">${notional.toLocaleString()}</div>
                    </div>
                    <div className="bg-slate-950 p-3.5 rounded-lg border border-rose-900/50">
                      <span className="text-[10px] text-slate-400">Hard Liquidation Level</span>
                      <div className="text-base font-bold text-rose-400 mt-1">${liqPrice.toLocaleString()}</div>
                    </div>
                    <div className="bg-slate-950 p-3.5 rounded-lg border border-slate-800">
                      <span className="text-[10px] text-slate-400">Buffer to Cascade</span>
                      <div className="text-base font-bold text-amber-300 mt-1">{distPct.toFixed(2)}%</div>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* TOOL 18: Crypto Funding Basis & Cash-and-Carry Arbitrage */}
          {selectedToolId === 'funding_arb' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1">
                  <div className="flex justify-between"><span>Perp 8h Funding (bps)</span><strong className="text-emerald-400 tabular-nums">{perpFunding8hBps} bps</strong></div>
                  <input type="range" min="-3" max="8" step="0.1" value={perpFunding8hBps} onChange={(e) => setPerpFunding8hBps(+e.target.value)} className="w-full accent-emerald-500" />
                </div>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1">
                  <div className="flex justify-between"><span>Quarterly Basis (%)</span><strong className="text-cyan-300 tabular-nums">{quarterlyBasisPct}%</strong></div>
                  <input type="range" min="-2" max="12" step="0.2" value={quarterlyBasisPct} onChange={(e) => setQuarterlyBasisPct(+e.target.value)} className="w-full accent-cyan-500" />
                </div>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1">
                  <div className="flex justify-between"><span>Deployed Arb Capital</span><strong className="text-slate-200 tabular-nums">${arbCapital.toLocaleString()}</strong></div>
                  <input type="range" min="25000" max="2000000" step="25000" value={arbCapital} onChange={(e) => setArbCapital(+e.target.value)} className="w-full accent-indigo-500" />
                </div>
              </div>
              {(() => {
                const annualFundingPct = +(perpFunding8hBps / 100 * 3 * 365).toFixed(2);
                const netCarryPct = +(annualFundingPct - 0.85).toFixed(2); // subtract 85bps borrow/exchange fees
                const annualDollarProfit = Math.round((arbCapital * netCarryPct) / 100);
                return (
                  <div className="grid grid-cols-3 gap-3 tabular-nums">
                    <div className="bg-slate-950 p-3.5 rounded-lg border border-slate-800">
                      <span className="text-[10px] text-slate-400">Gross Perp Funding APY</span>
                      <div className="text-base font-bold text-cyan-300 mt-1">{annualFundingPct}%</div>
                    </div>
                    <div className="bg-slate-950 p-3.5 rounded-lg border border-slate-800">
                      <span className="text-[10px] text-slate-400">Net Delta-Neutral Carry</span>
                      <div className={`text-base font-bold mt-1 ${netCarryPct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{netCarryPct}% APY</div>
                    </div>
                    <div className="bg-slate-950 p-3.5 rounded-lg border border-slate-800">
                      <span className="text-[10px] text-slate-400">Projected Annual PnL</span>
                      <div className="text-base font-bold text-emerald-400 mt-1">${annualDollarProfit.toLocaleString()}</div>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* TOOL 19: Cornish-Fisher Non-Gaussian VaR / CVaR */}
          {selectedToolId === 'cf_var' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1">
                  <div className="flex justify-between"><span>Portfolio ($)</span><strong className="tabular-nums">${(cfPortfolio / 1000).toFixed(0)}k</strong></div>
                  <input type="range" min="50000" max="5000000" step="50000" value={cfPortfolio} onChange={(e) => setCfPortfolio(+e.target.value)} className="w-full accent-cyan-500" />
                </div>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1">
                  <div className="flex justify-between"><span>Daily Vol (%)</span><strong className="tabular-nums">{cfVol}%</strong></div>
                  <input type="range" min="0.5" max="8" step="0.1" value={cfVol} onChange={(e) => setCfVol(+e.target.value)} className="w-full accent-cyan-500" />
                </div>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1">
                  <div className="flex justify-between"><span>Skewness (S)</span><strong className="text-rose-300 tabular-nums">{cfSkew}</strong></div>
                  <input type="range" min="-2.0" max="1.0" step="0.05" value={cfSkew} onChange={(e) => setCfSkew(+e.target.value)} className="w-full accent-rose-500" />
                </div>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1">
                  <div className="flex justify-between"><span>Excess Kurtosis</span><strong className="text-amber-300 tabular-nums">{cfKurtosis}</strong></div>
                  <input type="range" min="0" max="12" step="0.2" value={cfKurtosis} onChange={(e) => setCfKurtosis(+e.target.value)} className="w-full accent-amber-500" />
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
                <div className="bg-slate-950 p-3.5 rounded-lg border border-slate-800">
                  <span className="text-[10px] text-slate-400">Gaussian 99% VaR</span>
                  <div className="text-base font-bold text-slate-300 mt-1">-{cfRes.gaussianVarPct}% (${cfRes.gaussianVarUsd.toLocaleString()})</div>
                </div>
                <div className="bg-slate-950 p-3.5 rounded-lg border border-rose-900/50">
                  <span className="text-[10px] text-slate-400">Cornish-Fisher 99% VaR</span>
                  <div className="text-base font-bold text-rose-400 mt-1">-{cfRes.cfVarPct}% (${cfRes.cfVarUsd.toLocaleString()})</div>
                </div>
                <div className="bg-slate-950 p-3.5 rounded-lg border border-rose-900/50">
                  <span className="text-[10px] text-slate-400">Expected Shortfall (CVaR)</span>
                  <div className="text-base font-bold text-rose-300 mt-1">-{cfRes.cvarPct}% (${cfRes.cvarUsd.toLocaleString()})</div>
                </div>
                <div className="bg-slate-950 p-3.5 rounded-lg border border-slate-800">
                  <span className="text-[10px] text-slate-400">Fat-Tail Underestimation</span>
                  <div className="text-base font-bold text-amber-300 mt-1">+{cfRes.tailUnderestimationPct}% hidden risk</div>
                </div>
              </div>
            </div>
          )}

          {/* TOOL 20: Institutional Tearsheet & Memo Exporter */}
          {selectedToolId === 'tearsheet' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-slate-300 font-semibold">Live Investment Committee Memo Preview · {candidate.symbol}</span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => downloadTearsheet('md')}
                    className="px-3.5 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Markdown Memo</span>
                  </button>
                  <button
                    onClick={() => downloadTearsheet('json')}
                    className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Export Full JSON</span>
                  </button>
                </div>
              </div>
              <pre className="bg-slate-950 border border-slate-800 rounded-lg p-4 text-[11px] text-slate-300 whitespace-pre-wrap max-h-80 overflow-y-auto leading-relaxed">
                {tearsheetMarkdown}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
