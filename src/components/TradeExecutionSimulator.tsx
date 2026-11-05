/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  OpportunityCandidate, 
  TradeExecutionSimulatorConfig, 
  TradeSimulationResult 
} from '../types/market.ts';
import { runMonteCarloTradeSimulation } from '../services/simulationEngine.ts';
import { saveTradeSimulationToDb, fetchUserSimulations, StoredTradeSimulation, auth, loginWithGoogle } from '../services/firebase.ts';
import { 
  Zap, 
  ShieldAlert, 
  TrendingUp, 
  TrendingDown, 
  Sliders, 
  BarChart3, 
  Layers, 
  Save, 
  RefreshCw, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle,
  History,
  Lock,
  Compass
} from 'lucide-react';

interface TradeExecutionSimulatorProps {
  candidate: OpportunityCandidate;
  onSelectCandidate?: (candidate: OpportunityCandidate) => void;
}

export const TradeExecutionSimulator: React.FC<TradeExecutionSimulatorProps> = ({ candidate }) => {
  const currentPrice = candidate.currentPrice;

  // Simulator Configuration State
  const [orderSizeUsd, setOrderSizeUsd] = useState<number>(50000);
  const [leverage, setLeverage] = useState<number>(candidate.assetClass === 'CRYPTO' ? 3 : 2);
  const [positionSide, setPositionSide] = useState<'LONG' | 'SHORT'>('LONG');
  const [entryPrice, setEntryPrice] = useState<number>(candidate.technical.entryPrice || currentPrice);
  const [stopLossPrice, setStopLossPrice] = useState<number>(candidate.technical.stopLossPrice || +(currentPrice * 0.95).toFixed(2));
  const [takeProfitPrice, setTakeProfitPrice] = useState<number>(candidate.technical.targetOne || +(currentPrice * 1.12).toFixed(2));
  const [slippageModel, setSlippageModel] = useState<'ALMGREN_CHRISS' | 'FIXED_BPS' | 'STRESS_GAP'>('ALMGREN_CHRISS');
  const [feeTier, setFeeTier] = useState<'VIP_INSTITUTIONAL' | 'STANDARD_TAKER' | 'ZERO_MAKER'>('VIP_INSTITUTIONAL');
  const [timeHorizonDays, setTimeHorizonDays] = useState<number>(14);
  const [monteCarloRuns, setMonteCarloRuns] = useState<number>(2000);
  const [includeMertonJumps, setIncludeMertonJumps] = useState<boolean>(true);

  // Scenario Stress Testing State
  const [stressScenario, setStressScenario] = useState<'NONE' | 'BLACK_SWAN' | 'FLASH_CRASH' | 'HIGH_LIQUIDITY'>('NONE');

  // Persistence & UI State
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [savedSimulations, setSavedSimulations] = useState<StoredTradeSimulation[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [activeTab, setActiveTab] = useState<'DISTRIBUTION' | 'PATHS' | 'KELLY_EXECUTION' | 'ALGORITHMS'>('DISTRIBUTION');

  const config: TradeExecutionSimulatorConfig = useMemo(() => ({
    orderSizeUsd,
    leverage,
    positionSide,
    entryPrice,
    stopLossPrice,
    takeProfitPrice,
    slippageModel,
    feeTier,
    timeHorizonDays,
    monteCarloRuns,
    includeMertonJumps,
    simulateBlackSwan: stressScenario === 'BLACK_SWAN',
    simulateFlashCrash: stressScenario === 'FLASH_CRASH',
    simulateHighLiquidity: stressScenario === 'HIGH_LIQUIDITY',
  }), [orderSizeUsd, leverage, positionSide, entryPrice, stopLossPrice, takeProfitPrice, slippageModel, feeTier, timeHorizonDays, monteCarloRuns, includeMertonJumps, stressScenario]);

  // Compute Monte Carlo Simulation Results
  const simResult: TradeSimulationResult = useMemo(() => {
    return runMonteCarloTradeSimulation(candidate, config);
  }, [candidate, config]);

  // Save to Firestore handler
  const handleSaveSimulation = async () => {
    if (!auth.currentUser) {
      try {
        await loginWithGoogle();
      } catch (err) {
        alert('Please sign in with Google to save simulation records to your institutional Firestore.');
        return;
      }
    }

    try {
      setIsSaving(true);
      await saveTradeSimulationToDb({
        symbol: candidate.symbol,
        assetClass: candidate.assetClass,
        setupType: candidate.setupType,
        orderSizeUsd,
        leverage,
        entryPrice,
        stopLoss: stopLossPrice,
        takeProfit: takeProfitPrice,
        iterations: monteCarloRuns,
        expectedReturnPct: simResult.expectedPnLPercent,
        calibratedWinProb: simResult.winProbability,
        var95Pct: (simResult.valueAtRisk95Usd / orderSizeUsd) * 100,
        cvar95Pct: (simResult.conditionalVaR95Usd / orderSizeUsd) * 100,
        maxDrawdownPct: simResult.maxDrawdownPercent,
        sharpeRatio: simResult.sharpeRatio,
        kellyFraction: simResult.halfKellyFraction,
        status: simResult.hurdleVeto.vetoed ? 'HIGH_RISK_VETO' : 'EXECUTABLE',
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: any) {
      console.error('Failed to save simulation:', err);
    } finally {
      setIsSaving(false);
    }
  };

  // Fetch saved history
  const handleLoadHistory = async () => {
    if (!auth.currentUser) {
      alert('Sign in to view saved institutional simulations.');
      return;
    }
    const list = await fetchUserSimulations();
    setSavedSimulations(list || []);
    setShowHistory(true);
  };

  const algos = candidate.quantitativeAlgos;

  return (
    <div className="space-y-6">
      {/* Top Header & Context */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 bg-zinc-900 border border-zinc-800 rounded-lg">
        <div>
          <div className="flex items-center gap-3">
            <div className="px-2.5 py-1 bg-amber-500/10 border border-amber-500/30 text-amber-400 font-mono text-xs rounded uppercase tracking-wider font-semibold">
              Monte Carlo Trade Execution Engine
            </div>
            <span className="font-mono text-xs text-zinc-500">
              Merton Jump-Diffusion &bull; Almgren-Chriss Friction &bull; Kelly Criterion
            </span>
          </div>
          <h2 className="text-xl font-bold text-white mt-1.5 flex items-center gap-2">
            <span>{candidate.symbol}</span>
            <span className="text-sm font-normal text-zinc-400 font-mono">
              ${candidate.currentPrice.toLocaleString()} ({candidate.change24h >= 0 ? '+' : ''}{candidate.change24h}%)
            </span>
            <span className="text-xs px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 font-mono">
              {candidate.setupType.replace(/_/g, ' ')}
            </span>
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleSaveSimulation}
            disabled={isSaving}
            className={`flex items-center gap-2 px-3.5 py-2 text-xs font-mono font-medium rounded transition border ${
              saveSuccess 
                ? 'bg-emerald-600 border-emerald-500 text-white' 
                : 'bg-zinc-800 hover:bg-zinc-750 text-zinc-200 border-zinc-700 hover:border-zinc-600'
            }`}
          >
            {isSaving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : saveSuccess ? <CheckCircle2 className="w-3.5 h-3.5 text-white" /> : <Save className="w-3.5 h-3.5 text-amber-400" />}
            <span>{saveSuccess ? 'Saved to Firestore' : 'Save Simulation'}</span>
          </button>

          <button
            onClick={handleLoadHistory}
            className="flex items-center gap-2 px-3.5 py-2 text-xs font-mono font-medium rounded bg-zinc-800 hover:bg-zinc-750 text-zinc-200 border border-zinc-700 transition"
          >
            <History className="w-3.5 h-3.5 text-zinc-400" />
            <span>Audit History</span>
          </button>
        </div>
      </div>

      {/* Critical Hurdle Veto Banner */}
      {simResult.hurdleVeto.vetoed ? (
        <div className="p-4 bg-red-950/40 border border-red-700/60 rounded-lg flex items-start gap-3.5 text-red-300">
          <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-mono text-xs font-bold text-red-200 uppercase tracking-wide flex items-center gap-2">
              <span>CRITICAL EXECUTION VETO TRIGGERED</span>
              <span className="px-1.5 py-0.2 bg-red-900/60 text-red-200 text-[10px] rounded">HARD REJECTION</span>
            </div>
            <p className="text-xs text-red-300 leading-relaxed font-sans">
              {simResult.hurdleVeto.reason}
            </p>
          </div>
        </div>
      ) : (
        <div className="p-3 bg-emerald-950/30 border border-emerald-800/50 rounded-lg flex items-center justify-between text-xs font-mono text-emerald-300">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>INSTITUTIONAL EXECUTION CRITERIA SATISFIED: Edge survives friction, liquidation risk &lt; 15%, Net R:R &gt; 1.30:1.</span>
          </div>
          <span className="text-[11px] px-2 py-0.5 rounded bg-emerald-900/50 text-emerald-200">
            EXECUTABLE
          </span>
        </div>
      )}

      {/* Main Grid: Parameter Controls on Left, Visualizations & Metrics on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Parameter Inputs (4 Cols) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="p-4 bg-zinc-900 border border-zinc-800 rounded-lg space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Sliders className="w-4 h-4 text-amber-400" />
                <span>Execution Parameters</span>
              </h3>
              <span className="text-[11px] font-mono text-zinc-500">Live Stress Model</span>
            </div>

            {/* Scenario Stress Testing Toggles */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-mono text-zinc-300 font-semibold flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                  <span>Stress Test Regime</span>
                </label>
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                  stressScenario === 'BLACK_SWAN' 
                    ? 'bg-red-950/80 border-red-600 text-red-300 animate-pulse'
                    : stressScenario === 'FLASH_CRASH'
                    ? 'bg-purple-950/80 border-purple-600 text-purple-300'
                    : stressScenario === 'HIGH_LIQUIDITY'
                    ? 'bg-emerald-950/80 border-emerald-600 text-emerald-300'
                    : 'bg-zinc-800 border-zinc-700 text-zinc-400'
                }`}>
                  {stressScenario === 'NONE' ? 'Standard GBM' : stressScenario.replace('_', ' ')}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setStressScenario('NONE')}
                  className={`py-1.5 px-2 text-[11px] font-mono rounded border transition text-left flex items-center justify-between ${
                    stressScenario === 'NONE'
                      ? 'bg-zinc-800 border-zinc-500 text-white font-bold'
                      : 'bg-zinc-900/60 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <span>Standard</span>
                  <span className="text-[9px] text-zinc-500">&bull; Baseline</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStressScenario('BLACK_SWAN')}
                  className={`py-1.5 px-2 text-[11px] font-mono rounded border transition text-left flex items-center justify-between ${
                    stressScenario === 'BLACK_SWAN'
                      ? 'bg-red-950/80 border-red-500 text-red-200 font-bold shadow-sm shadow-red-900/40'
                      : 'bg-zinc-900/60 border-zinc-800 text-red-400/80 hover:text-red-300 hover:border-red-900'
                  }`}
                >
                  <span>Black Swan</span>
                  <span className="text-[9px] text-red-400">-16% Jump</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStressScenario('FLASH_CRASH')}
                  className={`py-1.5 px-2 text-[11px] font-mono rounded border transition text-left flex items-center justify-between ${
                    stressScenario === 'FLASH_CRASH'
                      ? 'bg-purple-950/80 border-purple-500 text-purple-200 font-bold shadow-sm shadow-purple-900/40'
                      : 'bg-zinc-900/60 border-zinc-800 text-purple-400/80 hover:text-purple-300 hover:border-purple-900'
                  }`}
                >
                  <span>Flash Crash</span>
                  <span className="text-[9px] text-purple-400">Void / V-Rebound</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStressScenario('HIGH_LIQUIDITY')}
                  className={`py-1.5 px-2 text-[11px] font-mono rounded border transition text-left flex items-center justify-between ${
                    stressScenario === 'HIGH_LIQUIDITY'
                      ? 'bg-emerald-950/80 border-emerald-500 text-emerald-200 font-bold shadow-sm shadow-emerald-900/40'
                      : 'bg-zinc-900/60 border-zinc-800 text-emerald-400/80 hover:text-emerald-300 hover:border-emerald-900'
                  }`}
                >
                  <span>High Liquidity</span>
                  <span className="text-[9px] text-emerald-400">Zero Impact</span>
                </button>
              </div>
              <p className="text-[10px] text-zinc-500 font-mono mt-1 leading-tight">
                {stressScenario === 'BLACK_SWAN' && 'Negative jump intensity λ=0.065/step, -16% cliff loss, drift negative.'}
                {stressScenario === 'FLASH_CRASH' && 'Liquidity void, 4.5x spread expansion, rapid 12% drawdown with partial rebound.'}
                {stressScenario === 'HIGH_LIQUIDITY' && 'Deep institutional order book, tight 0.5 bps spread, 0 jump dislocations.'}
                {stressScenario === 'NONE' && 'Continuous Brownian motion calibrated to historical GARCH volatility.'}
              </p>
            </div>

            {/* Position Side */}
            <div className="pt-2 border-t border-zinc-800">
              <label className="block text-xs font-mono text-zinc-400 mb-1.5">Position Direction</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPositionSide('LONG')}
                  className={`py-2 text-xs font-mono font-medium rounded border transition flex items-center justify-center gap-1.5 ${
                    positionSide === 'LONG'
                      ? 'bg-emerald-950/50 border-emerald-600 text-emerald-300'
                      : 'bg-zinc-800/60 border-zinc-700/60 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>LONG (Bullish)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPositionSide('SHORT')}
                  className={`py-2 text-xs font-mono font-medium rounded border transition flex items-center justify-center gap-1.5 ${
                    positionSide === 'SHORT'
                      ? 'bg-red-950/50 border-red-600 text-red-300'
                      : 'bg-zinc-800/60 border-zinc-700/60 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <TrendingDown className="w-3.5 h-3.5" />
                  <span>SHORT (Bearish)</span>
                </button>
              </div>
            </div>

            {/* Order Sizing */}
            <div>
              <div className="flex items-center justify-between text-xs font-mono mb-1">
                <span className="text-zinc-400">Order Margin Size</span>
                <span className="text-amber-400 font-bold">${orderSizeUsd.toLocaleString()}</span>
              </div>
              <input
                type="range"
                min="5000"
                max="500000"
                step="5000"
                value={orderSizeUsd}
                onChange={(e) => setOrderSizeUsd(parseInt(e.target.value))}
                className="w-full accent-amber-500 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] font-mono text-zinc-500 mt-0.5">
                <span>$5k</span>
                <span>$100k</span>
                <span>$250k</span>
                <span>$500k</span>
              </div>
            </div>

            {/* Leverage Multiplier */}
            <div>
              <div className="flex items-center justify-between text-xs font-mono mb-1">
                <span className="text-zinc-400">Leverage Multiplier</span>
                <span className={`font-bold ${leverage > 5 ? 'text-red-400' : leverage > 2 ? 'text-amber-400' : 'text-emerald-400'}`}>
                  {leverage}x (${(orderSizeUsd * leverage).toLocaleString()} Notional)
                </span>
              </div>
              <div className="grid grid-cols-6 gap-1">
                {[1, 2, 3, 5, 10, 20].map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setLeverage(lvl)}
                    className={`py-1.5 text-xs font-mono rounded border transition ${
                      leverage === lvl 
                        ? 'bg-amber-500/20 border-amber-500 text-amber-300 font-bold' 
                        : 'bg-zinc-800/50 border-zinc-700 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
                    }`}
                  >
                    {lvl}x
                  </button>
                ))}
              </div>
              {leverage > 5 && (
                <p className="text-[11px] text-red-400 mt-1 font-mono">
                  &bull; Warning: High leverage expands Merton jump liquidation risk.
                </p>
              )}
            </div>

            {/* Price Levels (Entry, Stop Loss, Take Profit) */}
            <div className="space-y-2 pt-2 border-t border-zinc-800">
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-mono text-zinc-400 mb-1">Entry Price ($)</label>
                  <input
                    type="number"
                    step="any"
                    value={entryPrice}
                    onChange={(e) => setEntryPrice(parseFloat(e.target.value) || 0)}
                    className="w-full bg-zinc-800 border border-zinc-700 text-zinc-200 font-mono text-xs rounded px-2.5 py-1.5 focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-mono text-zinc-400 mb-1">Stop Loss ($)</label>
                  <input
                    type="number"
                    step="any"
                    value={stopLossPrice}
                    onChange={(e) => setStopLossPrice(parseFloat(e.target.value) || 0)}
                    className="w-full bg-zinc-800 border border-zinc-700 text-red-400 font-mono text-xs rounded px-2.5 py-1.5 focus:outline-none focus:border-red-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-mono text-zinc-400 mb-1">Take Profit ($)</label>
                  <input
                    type="number"
                    step="any"
                    value={takeProfitPrice}
                    onChange={(e) => setTakeProfitPrice(parseFloat(e.target.value) || 0)}
                    className="w-full bg-zinc-800 border border-zinc-700 text-emerald-400 font-mono text-xs rounded px-2.5 py-1.5 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Liquidation Price Display */}
              <div className="p-2.5 bg-zinc-950/70 border border-zinc-800 rounded flex items-center justify-between text-xs font-mono">
                <span className="text-zinc-500 flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 text-zinc-400" />
                  <span>Est. Liquidation Price:</span>
                </span>
                <span className="font-bold text-red-400">
                  ${simResult.liquidationPrice.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                  <span className="text-[10px] text-zinc-500 ml-1">
                    ({(((simResult.liquidationPrice - entryPrice) / entryPrice) * 100).toFixed(1)}%)
                  </span>
                </span>
              </div>
            </div>

            {/* Friction & Slippage Model Selector */}
            <div className="space-y-2 pt-2 border-t border-zinc-800">
              <label className="block text-xs font-mono text-zinc-400">Market Impact Model</label>
              <select
                value={slippageModel}
                onChange={(e) => setSlippageModel(e.target.value as any)}
                className="w-full bg-zinc-800 border border-zinc-700 text-zinc-200 font-mono text-xs rounded px-2.5 py-2 focus:outline-none focus:border-amber-500"
              >
                <option value="ALMGREN_CHRISS">Almgren-Chriss (Square-Root Depth & ADV)</option>
                <option value="STRESS_GAP">Stress Gap Jump Shock (Overnight Tail)</option>
                <option value="FIXED_BPS">Fixed 5 bps Conservative Friction</option>
              </select>
            </div>

            {/* Simulation Options */}
            <div className="pt-2 border-t border-zinc-800 space-y-2">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-zinc-400">Time Horizon</span>
                <span className="text-zinc-200 font-bold">{timeHorizonDays} Sessions</span>
              </div>
              <input
                type="range"
                min="3"
                max="60"
                step="1"
                value={timeHorizonDays}
                onChange={(e) => setTimeHorizonDays(parseInt(e.target.value))}
                className="w-full accent-amber-500 cursor-pointer"
              />

              <div className="flex items-center justify-between pt-1">
                <label className="text-xs font-mono text-zinc-400 flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeMertonJumps}
                    onChange={(e) => setIncludeMertonJumps(e.target.checked)}
                    className="rounded bg-zinc-800 border-zinc-700 text-amber-500 focus:ring-0"
                  />
                  <span>Merton Poisson Jumps</span>
                </label>
                <span className="text-[11px] font-mono text-zinc-500">{monteCarloRuns.toLocaleString()} Paths</span>
              </div>
            </div>

          </div>
        </div>

        {/* Right Column: Visualizations & Analytics (8 Cols) */}
        <div className="lg:col-span-8 space-y-4">
          
          {/* Key KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {/* Expected Net PnL */}
            <div className="p-3.5 bg-zinc-900 border border-zinc-800 rounded-lg">
              <div className="text-[11px] font-mono text-zinc-400 flex items-center justify-between">
                <span>Expected Net PnL</span>
                <TrendingUp className="w-3.5 h-3.5 text-zinc-500" />
              </div>
              <div className={`text-lg font-mono font-bold mt-1 ${simResult.expectedPnLUsd >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {simResult.expectedPnLUsd >= 0 ? '+' : ''}${Math.round(simResult.expectedPnLUsd).toLocaleString()}
              </div>
              <div className="text-[10px] font-mono text-zinc-500 mt-0.5">
                {simResult.expectedPnLPercent >= 0 ? '+' : ''}{simResult.expectedPnLPercent.toFixed(1)}% on margin
              </div>
            </div>

            {/* Win Probability & Liquidation */}
            <div className="p-3.5 bg-zinc-900 border border-zinc-800 rounded-lg">
              <div className="text-[11px] font-mono text-zinc-400 flex items-center justify-between">
                <span>Win Prob / Liq Risk</span>
                <Compass className="w-3.5 h-3.5 text-zinc-500" />
              </div>
              <div className="text-lg font-mono font-bold mt-1 text-white">
                <span className="text-emerald-400">{simResult.winProbability.toFixed(1)}%</span>
                <span className="text-zinc-600 text-sm mx-1">/</span>
                <span className={simResult.liquidationProbability > 10 ? 'text-red-400' : 'text-zinc-400'}>
                  {simResult.liquidationProbability.toFixed(1)}%
                </span>
              </div>
              <div className="text-[10px] font-mono text-zinc-500 mt-0.5">
                Median: ${Math.round(simResult.medianPnLUsd).toLocaleString()}
              </div>
            </div>

            {/* Value at Risk 95% & CVaR */}
            <div className="p-3.5 bg-zinc-900 border border-zinc-800 rounded-lg">
              <div className="text-[11px] font-mono text-zinc-400 flex items-center justify-between">
                <span>VaR 95% / CVaR</span>
                <ShieldAlert className="w-3.5 h-3.5 text-zinc-500" />
              </div>
              <div className="text-lg font-mono font-bold mt-1 text-red-400">
                -${Math.round(simResult.valueAtRisk95Usd).toLocaleString()}
              </div>
              <div className="text-[10px] font-mono text-zinc-500 mt-0.5">
                CVaR: -${Math.round(simResult.conditionalVaR95Usd).toLocaleString()}
              </div>
            </div>

            {/* Kelly Sizing & Sharpe */}
            <div className="p-3.5 bg-zinc-900 border border-zinc-800 rounded-lg">
              <div className="text-[11px] font-mono text-zinc-400 flex items-center justify-between">
                <span>Half-Kelly / Sharpe</span>
                <Zap className="w-3.5 h-3.5 text-amber-400" />
              </div>
              <div className="text-lg font-mono font-bold mt-1 text-amber-400">
                {(simResult.halfKellyFraction * 100).toFixed(1)}%
              </div>
              <div className="text-[10px] font-mono text-zinc-500 mt-0.5">
                Ann. Sharpe: {simResult.sharpeRatio.toFixed(2)}
              </div>
            </div>
          </div>

          {/* Sub-view Navigation Tabs */}
          <div className="flex flex-wrap border-b border-zinc-800 gap-2 md:gap-4 text-xs font-mono">
            <button
              onClick={() => setActiveTab('DISTRIBUTION')}
              className={`pb-2.5 font-medium transition border-b-2 ${
                activeTab === 'DISTRIBUTION'
                  ? 'border-amber-500 text-amber-400'
                  : 'border-transparent text-zinc-400 hover:text-zinc-200'
              }`}
            >
              PnL Distribution & Fat Tails
            </button>
            <button
              onClick={() => setActiveTab('PATHS')}
              className={`pb-2.5 font-medium transition border-b-2 ${
                activeTab === 'PATHS'
                  ? 'border-amber-500 text-amber-400'
                  : 'border-transparent text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Monte Carlo Paths (30 Trajectories)
            </button>
            <button
              onClick={() => setActiveTab('KELLY_EXECUTION')}
              className={`pb-2.5 font-medium transition border-b-2 ${
                activeTab === 'KELLY_EXECUTION'
                  ? 'border-amber-500 text-amber-400'
                  : 'border-transparent text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Kelly Sizing & Microstructure
            </button>
            <button
              onClick={() => setActiveTab('ALGORITHMS')}
              className={`pb-2.5 font-medium transition border-b-2 ${
                activeTab === 'ALGORITHMS'
                  ? 'border-amber-500 text-amber-400'
                  : 'border-transparent text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Frontier Math Models
            </button>
          </div>

          {/* Tab 1: PnL Probability Distribution Histogram */}
          {activeTab === 'DISTRIBUTION' && (
            <div className="p-4 bg-zinc-900 border border-zinc-800 rounded-lg space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-semibold text-white">Empirical PnL Outcome Density</h4>
                  <p className="text-xs text-zinc-400 font-mono mt-0.5">
                    12-bucket probability histogram evaluated across {monteCarloRuns.toLocaleString()} simulation paths
                  </p>
                </div>
                <div className="flex items-center gap-3 text-xs font-mono">
                  <span className="flex items-center gap-1.5 text-emerald-400">
                    <span className="w-2.5 h-2.5 bg-emerald-500 rounded-sm"></span>
                    <span>Profitable Outcomes</span>
                  </span>
                  <span className="flex items-center gap-1.5 text-red-400">
                    <span className="w-2.5 h-2.5 bg-red-500 rounded-sm"></span>
                    <span>Loss Outcomes</span>
                  </span>
                </div>
              </div>

              {/* SVG Histogram */}
              <div className="h-64 w-full bg-zinc-950/80 rounded border border-zinc-800/80 p-3 flex flex-col justify-between">
                <svg className="w-full h-full" viewBox="0 0 600 180" preserveAspectRatio="none">
                  {/* Zero-line */}
                  <line x1="0" y1="150" x2="600" y2="150" stroke="#3f3f46" strokeWidth="1" strokeDasharray="3 3" />

                  {/* Distribution Bars */}
                  {simResult.pnlDistributionBuckets.map((bucket, idx) => {
                    const totalBuckets = simResult.pnlDistributionBuckets.length;
                    const barWidth = 600 / totalBuckets - 6;
                    const x = idx * (600 / totalBuckets) + 3;
                    const maxPct = Math.max(...simResult.pnlDistributionBuckets.map(b => b.percentage), 1);
                    const barHeight = Math.max(4, (bucket.percentage / maxPct) * 140);
                    const y = 150 - barHeight;
                    const isProfit = bucket.pnlMid >= 0;

                    return (
                      <g key={idx} className="cursor-pointer group">
                        <rect
                          x={x}
                          y={y}
                          width={barWidth}
                          height={barHeight}
                          fill={isProfit ? '#10b981' : '#ef4444'}
                          opacity={0.85}
                          className="hover:opacity-100 transition-opacity"
                          rx="2"
                        />
                        {/* Percentage label */}
                        {bucket.percentage > 4 && (
                          <text
                            x={x + barWidth / 2}
                            y={y - 4}
                            textAnchor="middle"
                            fill="#a1a1aa"
                            fontSize="8"
                            fontFamily="monospace"
                          >
                            {bucket.percentage.toFixed(0)}%
                          </text>
                        )}
                      </g>
                    );
                  })}
                </svg>

                {/* X-axis labels */}
                <div className="grid grid-cols-6 text-[10px] font-mono text-zinc-500 pt-1 border-t border-zinc-800">
                  <span>Worst Loss</span>
                  <span className="text-center">VaR 95%</span>
                  <span className="text-center font-bold text-zinc-300">Break-Even</span>
                  <span className="text-center">Median</span>
                  <span className="text-center">Target 1</span>
                  <span className="text-right">Max Gain</span>
                </div>
              </div>

              {/* Distribution Buckets Table */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 font-mono text-xs">
                <div className="p-2 bg-zinc-950/60 rounded border border-zinc-800">
                  <div className="text-[10px] text-zinc-500">Max Adverse Excursion</div>
                  <div className="text-red-400 font-bold mt-0.5">-{simResult.maxDrawdownPercent.toFixed(1)}%</div>
                </div>
                <div className="p-2 bg-zinc-950/60 rounded border border-zinc-800">
                  <div className="text-[10px] text-zinc-500">Effective Reward-to-Risk</div>
                  <div className="text-white font-bold mt-0.5">{simResult.effectiveRewardToRisk.toFixed(2)} : 1</div>
                </div>
                <div className="p-2 bg-zinc-950/60 rounded border border-zinc-800">
                  <div className="text-[10px] text-zinc-500">Annualized Sortino</div>
                  <div className="text-emerald-400 font-bold mt-0.5">{simResult.sortinoRatio.toFixed(2)}</div>
                </div>
                <div className="p-2 bg-zinc-950/60 rounded border border-zinc-800">
                  <div className="text-[10px] text-zinc-500">Full Kelly Limit</div>
                  <div className="text-amber-400 font-bold mt-0.5">{(simResult.fullKellyFraction * 100).toFixed(1)}%</div>
                </div>
              </div>

              {/* Cornish-Fisher VaR & Moments Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 font-mono text-xs">
                <div className="p-2.5 bg-zinc-950/70 rounded border border-zinc-800">
                  <div className="text-[10px] text-zinc-400">Cornish-Fisher VaR 95%</div>
                  <div className="text-red-400 font-bold mt-0.5">-${Math.round(simResult.cornishFisherVaR95Usd).toLocaleString()}</div>
                  <div className="text-[9px] text-zinc-500">Skew/Kurtosis adjusted</div>
                </div>
                <div className="p-2.5 bg-zinc-950/70 rounded border border-zinc-800">
                  <div className="text-[10px] text-zinc-400">CVaR (ES 99%)</div>
                  <div className="text-red-400 font-bold mt-0.5">-${Math.round(simResult.conditionalVaR99Usd).toLocaleString()}</div>
                  <div className="text-[9px] text-zinc-500">Worst 1% mean shortfall</div>
                </div>
                <div className="p-2.5 bg-zinc-950/70 rounded border border-zinc-800">
                  <div className="text-[10px] text-zinc-400">Sample Skewness (S)</div>
                  <div className={`font-bold mt-0.5 ${simResult.skewness < 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                    {simResult.skewness.toFixed(2)}
                  </div>
                  <div className="text-[9px] text-zinc-500">{simResult.skewness < 0 ? 'Negative tail risk' : 'Positive right tail'}</div>
                </div>
                <div className="p-2.5 bg-zinc-950/70 rounded border border-zinc-800">
                  <div className="text-[10px] text-zinc-400">Excess Kurtosis (K)</div>
                  <div className="text-amber-400 font-bold mt-0.5">{simResult.kurtosis.toFixed(2)}</div>
                  <div className="text-[9px] text-zinc-500">{simResult.kurtosis > 0 ? 'Leptokurtic fat tails' : 'Platykurtic'}</div>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Sample Trajectories (30 Paths) */}
          {activeTab === 'PATHS' && (
            <div className="p-4 bg-zinc-900 border border-zinc-800 rounded-lg space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-semibold text-white">Stochastic Price Paths Visualizer</h4>
                  <p className="text-xs text-zinc-400 font-mono mt-0.5">
                    30 representative Brownian motion paths with Merton compound Poisson jumps
                  </p>
                </div>
                <div className="flex items-center gap-3 text-xs font-mono">
                  <span className="text-emerald-400">&bull; Take Profit</span>
                  <span className="text-red-400">&bull; Stop Loss</span>
                  <span className="text-purple-400">&bull; Liquidated</span>
                </div>
              </div>

              {/* Trajectories Canvas / SVG */}
              <div className="h-64 w-full bg-zinc-950/80 rounded border border-zinc-800/80 p-3 relative">
                <svg className="w-full h-full" viewBox="0 0 600 200" preserveAspectRatio="none">
                  {/* Grid lines */}
                  <line x1="0" y1="40" x2="600" y2="40" stroke="#065f46" strokeWidth="1" strokeDasharray="4 4" />
                  <text x="590" y="36" textAnchor="end" fill="#34d399" fontSize="9" fontFamily="monospace">
                    TP (${takeProfitPrice})
                  </text>

                  <line x1="0" y1="100" x2="600" y2="100" stroke="#3f3f46" strokeWidth="1" />
                  <text x="590" y="96" textAnchor="end" fill="#a1a1aa" fontSize="9" fontFamily="monospace">
                    Entry (${entryPrice})
                  </text>

                  <line x1="0" y1="150" x2="600" y2="150" stroke="#7f1d1d" strokeWidth="1" strokeDasharray="4 4" />
                  <text x="590" y="146" textAnchor="end" fill="#f87171" fontSize="9" fontFamily="monospace">
                    SL (${stopLossPrice})
                  </text>

                  {leverage > 1 && (
                    <>
                      <line x1="0" y1="185" x2="600" y2="185" stroke="#581c87" strokeWidth="1.2" strokeDasharray="2 2" />
                      <text x="590" y="180" textAnchor="end" fill="#c084fc" fontSize="8" fontFamily="monospace">
                        Liq (${simResult.liquidationPrice.toFixed(2)})
                      </text>
                    </>
                  )}

                  {/* Draw 30 sample paths */}
                  {simResult.samplePaths.map((path, idx) => {
                    const pointsCount = path.points.length;
                    if (pointsCount < 2) return null;

                    const priceMin = Math.min(simResult.liquidationPrice * 0.95, stopLossPrice * 0.95);
                    const priceMax = takeProfitPrice * 1.05;
                    const priceSpan = priceMax - priceMin;

                    const svgPoints = path.points.map((pt, pIdx) => {
                      const x = (pIdx / Math.max(1, pointsCount - 1)) * 560 + 20;
                      const yRatio = (pt.price - priceMin) / priceSpan;
                      const y = Math.max(10, Math.min(190, 190 - yRatio * 180));
                      return `${x},${y}`;
                    }).join(' ');

                    const strokeColor = path.status === 'TP_HIT' 
                      ? '#10b981' 
                      : path.status === 'SL_HIT' 
                      ? '#ef4444' 
                      : path.status === 'LIQUIDATED' 
                      ? '#a855f7' 
                      : '#71717a';

                    return (
                      <polyline
                        key={idx}
                        fill="none"
                        stroke={strokeColor}
                        strokeWidth="1.2"
                        strokeOpacity={path.status === 'TP_HIT' || path.status === 'LIQUIDATED' ? 0.75 : 0.4}
                        points={svgPoints}
                      />
                    );
                  })}
                </svg>
              </div>

              <div className="flex items-center justify-between text-xs font-mono text-zinc-400">
                <span>Paths reaching Take Profit: {simResult.samplePaths.filter(p => p.status === 'TP_HIT').length}</span>
                <span>Stopped Out: {simResult.samplePaths.filter(p => p.status === 'SL_HIT').length}</span>
                <span className="text-purple-400">Liquidated: {simResult.samplePaths.filter(p => p.status === 'LIQUIDATED').length}</span>
              </div>
            </div>
          )}

          {/* Tab 3: Kelly Allocation & Microstructure */}
          {activeTab === 'KELLY_EXECUTION' && (
            <div className="p-4 bg-zinc-900 border border-zinc-800 rounded-lg space-y-4">
              <div className="border-b border-zinc-800 pb-2">
                <h4 className="text-sm font-semibold text-white">Capital Sizing & Microstructure Execution</h4>
                <p className="text-xs text-zinc-400 font-mono mt-0.5">
                  Optimal fractional Kelly sizing, Avellaneda-Stoikov reservation price, and Almgren-Chriss market impact breakdown
                </p>
              </div>

              {/* Multi-tier Kelly Sizing */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3 bg-zinc-950/70 border border-zinc-800 rounded font-mono text-xs space-y-1">
                  <div className="text-zinc-400 text-[10px]">Quarter-Kelly (Recommended)</div>
                  <div className="text-emerald-400 text-lg font-bold">{(simResult.quarterKellyFraction * 100).toFixed(1)}%</div>
                  <div className="text-white text-xs font-bold pt-1">${simResult.optimalKellyCapitalUsd.toLocaleString()} Alloc.</div>
                  <p className="text-[10px] text-zinc-500 pt-1 leading-normal">
                    Maximizes long-term geometric compounding with 87% lower ruin probability.
                  </p>
                </div>

                <div className="p-3 bg-zinc-950/70 border border-zinc-800 rounded font-mono text-xs space-y-1">
                  <div className="text-zinc-400 text-[10px]">Half-Kelly (Moderate)</div>
                  <div className="text-amber-400 text-lg font-bold">{(simResult.halfKellyFraction * 100).toFixed(1)}%</div>
                  <div className="text-white text-xs font-bold pt-1">${Math.round(simResult.halfKellyFraction * orderSizeUsd).toLocaleString()} Alloc.</div>
                  <p className="text-[10px] text-zinc-500 pt-1 leading-normal">
                    Standard institutional trade sizing frontier for systematic momentum portfolios.
                  </p>
                </div>

                <div className="p-3 bg-zinc-950/70 border border-zinc-800 rounded font-mono text-xs space-y-1">
                  <div className="text-zinc-400 text-[10px]">Full Kelly (Aggressive Limit)</div>
                  <div className="text-red-400 text-lg font-bold">{(simResult.fullKellyFraction * 100).toFixed(1)}%</div>
                  <div className="text-white text-xs font-bold pt-1">${Math.round(simResult.fullKellyFraction * orderSizeUsd).toLocaleString()} Alloc.</div>
                  <p className="text-[10px] text-zinc-500 pt-1 leading-normal">
                    Theoretical upper bound; suffers 33% median drawdown under parameter uncertainty.
                  </p>
                </div>
              </div>

              {/* Avellaneda-Stoikov & Almgren-Chriss Impact */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div className="p-3 bg-zinc-950/70 border border-zinc-800 rounded font-mono text-xs space-y-2">
                  <div className="text-cyan-400 font-bold flex items-center gap-1.5">
                    <Compass className="w-3.5 h-3.5" />
                    <span>Avellaneda-Stoikov Reservation Price</span>
                  </div>
                  <div className="space-y-1 text-[11px] text-zinc-300">
                    <div className="flex justify-between">
                      <span className="text-zinc-400">Mid Market Price:</span>
                      <span>${entryPrice.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-400">Reservation Price r(s,q):</span>
                      <span className="text-cyan-300 font-bold">${simResult.avellanedaStoikovReservationPrice.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-400">Optimal Liquidation Spread:</span>
                      <span className="text-amber-400 font-bold">{simResult.avellanedaOptimalSpreadBps} bps</span>
                    </div>
                  </div>
                  <p className="text-[10px] text-zinc-500 pt-1 leading-tight">
                    Equation: r(s, q, t) = s - q &gamma; &sigma;&sup2; (T - t). Shifts pricing based on inventory risk aversion.
                  </p>
                </div>

                <div className="p-3 bg-zinc-950/70 border border-zinc-800 rounded font-mono text-xs space-y-2">
                  <div className="text-amber-400 font-bold flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5" />
                    <span>Almgren-Chriss Market Impact Friction</span>
                  </div>
                  <div className="space-y-1 text-[11px] text-zinc-300">
                    <div className="flex justify-between">
                      <span className="text-zinc-400">Total Friction Cost:</span>
                      <span className="text-red-400 font-bold">${Math.round(simResult.almgrenChrissImpactCostUsd).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-400">Temporary Slippage (&eta;):</span>
                      <span>{simResult.temporaryImpactBps.toFixed(1)} bps</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-400">Permanent Market Impact (&gamma;):</span>
                      <span>{simResult.permanentImpactBps.toFixed(1)} bps</span>
                    </div>
                  </div>
                  <p className="text-[10px] text-zinc-500 pt-1 leading-tight">
                    Friction scales with square root of order size relative to 30-day ADV ($150M).
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Tab 4: Institutional Math Models */}
          {activeTab === 'ALGORITHMS' && (
            <div className="p-4 bg-zinc-900 border border-zinc-800 rounded-lg space-y-4">
              <div className="border-b border-zinc-800 pb-2">
                <h4 className="text-sm font-semibold text-white">Mathematical Modeling Parameters</h4>
                <p className="text-xs text-zinc-400 font-mono mt-0.5">
                  Parameters extracted from econometric fitting and volatility surface analysis
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Merton Jump Diffusion */}
                <div className="p-3 bg-zinc-950/70 border border-zinc-800 rounded space-y-1.5 font-mono text-xs">
                  <div className="text-amber-400 font-bold flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5" />
                    <span>Merton Jump-Diffusion</span>
                  </div>
                  <div className="text-zinc-400 text-[11px] space-y-1 pt-1">
                    <div className="flex justify-between">
                      <span>Jump Intensity (&lambda;):</span>
                      <span className="text-white font-bold">{algos?.merton.jumpIntensityLambda} / yr</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Jump Mean (&mu;<sub>J</sub>):</span>
                      <span className="text-white font-bold">{algos?.merton.jumpMeanMuJ}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Diffusion Vol (&sigma;):</span>
                      <span className="text-white font-bold">{algos?.merton.diffusionSigma}</span>
                    </div>
                    <p className="text-[10px] text-zinc-500 pt-1 leading-normal">
                      {algos?.merton.tailRiskAssessment}
                    </p>
                  </div>
                </div>

                {/* GARCH(1,1) */}
                <div className="p-3 bg-zinc-950/70 border border-zinc-800 rounded space-y-1.5 font-mono text-xs">
                  <div className="text-emerald-400 font-bold flex items-center gap-1.5">
                    <BarChart3 className="w-3.5 h-3.5" />
                    <span>GARCH(1,1) Volatility</span>
                  </div>
                  <div className="text-zinc-400 text-[11px] space-y-1 pt-1">
                    <div className="flex justify-between">
                      <span>Persistence (&alpha;+&beta;):</span>
                      <span className="text-white font-bold">{algos?.garch.persistence}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>30-Day Vol Forecast:</span>
                      <span className="text-white font-bold">{algos?.garch.next30dVolForecastPct}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span>ARCH Term (&alpha;):</span>
                      <span className="text-white font-bold">{algos?.garch.alphaArch}</span>
                    </div>
                    <p className="text-[10px] text-zinc-500 pt-1 leading-normal">
                      Variance reverts toward long-term mean with half-life of 22 sessions.
                    </p>
                  </div>
                </div>

                {/* Bachelier vs Black-Scholes */}
                <div className="p-3 bg-zinc-950/70 border border-zinc-800 rounded space-y-1.5 font-mono text-xs">
                  <div className="text-cyan-400 font-bold flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5" />
                    <span>Bachelier vs Black-Scholes</span>
                  </div>
                  <div className="text-zinc-400 text-[11px] space-y-1 pt-1">
                    <div className="flex justify-between">
                      <span>Black-Scholes Vol:</span>
                      <span className="text-white font-bold">{simResult.blackScholesImpliedVolEstimatePct}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Bachelier Normal Vol:</span>
                      <span className="text-white font-bold">{simResult.bachelierNormalVolEstimatePct}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span>VPIN Flow Toxicity:</span>
                      <span className="text-white font-bold">{algos?.microstructure.vpinToxicityPct}%</span>
                    </div>
                    <p className="text-[10px] text-zinc-500 pt-1 leading-normal">
                      Bachelier normal diffusion handles zero/negative rates and absolute displacement.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>

      {/* History Drawer Modal */}
      {showHistory && (
        <div className="p-4 bg-zinc-900 border border-zinc-800 rounded-lg space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <History className="w-4 h-4 text-amber-400" />
              <span>Saved Simulation Audit Journal (Firestore)</span>
            </h3>
            <button
              onClick={() => setShowHistory(false)}
              className="text-xs text-zinc-400 hover:text-white"
            >
              Close
            </button>
          </div>

          {savedSimulations.length === 0 ? (
            <p className="text-xs text-zinc-500 font-mono py-4 text-center">
              No saved trade simulations found for current user account.
            </p>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {savedSimulations.map((item) => (
                <div key={item.id} className="p-2.5 bg-zinc-950 border border-zinc-800 rounded flex items-center justify-between font-mono text-xs">
                  <div>
                    <span className="font-bold text-white mr-2">{item.symbol}</span>
                    <span className="text-zinc-400 mr-2">{item.leverage}x (${item.orderSizeUsd.toLocaleString()})</span>
                    <span className={item.expectedReturnPct >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                      {item.expectedReturnPct >= 0 ? '+' : ''}{item.expectedReturnPct.toFixed(1)}% Return
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-zinc-500 text-[10px]">{new Date(item.createdAt).toLocaleDateString()}</span>
                    <span className={`px-1.5 py-0.5 rounded text-[10px] ${item.status === 'HIGH_RISK_VETO' ? 'bg-red-950 text-red-300' : 'bg-emerald-950 text-emerald-300'}`}>
                      {item.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

    </div>
  );
};
