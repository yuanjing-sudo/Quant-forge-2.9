/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import {
  Globe,
  TrendingUp,
  TrendingDown,
  Coins,
  DollarSign,
  Activity,
  Filter,
  Search,
  ArrowUpDown,
  Zap,
  ShieldCheck,
  AlertTriangle,
  Sliders,
  PenTool,
  Cpu,
  BarChart3,
  Layers,
  Sparkles,
  Flame,
  CheckCircle2,
} from 'lucide-react';
import { OpportunityCandidate, AssetClass } from '../types/market.ts';
import {
  CURRENT_MACRO_CRYPTO,
  CURRENT_MACRO_EQUITIES,
  CURRENT_MACRO_COMMODITIES_FOREX,
  COMPREHENSIVE_LEADERBOARD,
} from '../services/macroAssetData.ts';
import { LeaderboardAsset } from '../types/regulatory.ts';
import { LiveMultiSourceData } from '../services/liveMarketFeeds.ts';

interface MacroAssetDashboardViewProps {
  onSelectCandidateBySymbol: (symbol: string) => void;
  onNavigateToTab: (tab: string) => void;
  liveData?: LiveMultiSourceData | null;
}

export const MacroAssetDashboardView: React.FC<MacroAssetDashboardViewProps> = ({
  onSelectCandidateBySymbol,
  onNavigateToTab,
  liveData,
}) => {
  // State for Leaderboard Filters
  const [selectedAssetClass, setSelectedAssetClass] = useState<string>('ALL');
  const [selectedTimeframe, setSelectedTimeframe] = useState<'1H' | '24H' | '7D' | '30D' | 'YTD'>('24H');
  const [selectedSector, setSelectedSector] = useState<string>('ALL');
  const [regulatoryFilter, setRegulatoryFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<string>('CHANGE_DESC');

  // Extract all unique sectors for dropdown filter
  const allSectors = useMemo(() => {
    const set = new Set<string>();
    COMPREHENSIVE_LEADERBOARD.forEach((a) => set.add(a.sectorCategory));
    return Array.from(set);
  }, []);

  // Filtered and sorted leaderboard assets
  const filteredAssets = useMemo(() => {
    return COMPREHENSIVE_LEADERBOARD.map((asset) => {
      // Override with authentic real-time live feed prices if available
      if (!liveData) return asset;
      const copy = { ...asset };
      if (asset.symbol === 'NVDA' && liveData.equities.nvda?.price) {
        copy.price = liveData.equities.nvda.price;
        if (liveData.equities.nvda.changePct !== undefined) copy.change24h = liveData.equities.nvda.changePct;
      } else if (asset.symbol === 'BTC' && liveData.crypto.btc?.price) {
        copy.price = liveData.crypto.btc.price;
        if (liveData.crypto.btc.change24hPct !== undefined) copy.change24h = liveData.crypto.btc.change24hPct;
      } else if (asset.symbol === 'ETH' && liveData.crypto.eth?.price) {
        copy.price = liveData.crypto.eth.price;
        if (liveData.crypto.eth.change24hPct !== undefined) copy.change24h = liveData.crypto.eth.change24hPct;
      } else if (asset.symbol === 'SOL' && liveData.crypto.sol?.price) {
        copy.price = liveData.crypto.sol.price;
        if (liveData.crypto.sol.change24hPct !== undefined) copy.change24h = liveData.crypto.sol.change24hPct;
      } else if (asset.symbol === 'SUI' && liveData.crypto.sui?.price) {
        copy.price = liveData.crypto.sui.price;
        if (liveData.crypto.sui.change24hPct !== undefined) copy.change24h = liveData.crypto.sui.change24hPct;
      } else if (asset.symbol === 'GOLD' && liveData.commodities.gold?.price) {
        copy.price = liveData.commodities.gold.price;
      } else if (asset.symbol === 'BRENT' && liveData.commodities.crudeOil?.price) {
        copy.price = liveData.commodities.crudeOil.price;
      } else if (asset.symbol === 'EURUSD' && liveData.forex.eurUsd) {
        copy.price = liveData.forex.eurUsd;
      } else if (asset.symbol === 'USDJPY' && liveData.forex.usdJpy) {
        copy.price = liveData.forex.usdJpy;
      }
      return copy;
    }).filter((asset) => {
      // 1. Asset Class Filter
      if (selectedAssetClass !== 'ALL' && asset.assetClass !== selectedAssetClass) {
        return false;
      }
      // 2. Sector Filter
      if (selectedSector !== 'ALL' && asset.sectorCategory !== selectedSector) {
        return false;
      }
      // 3. Regulatory Filter
      if (regulatoryFilter === 'CLEARED_ONLY' && asset.regulatorySeverity !== 'REGULATORY_CLEARED') {
        return false;
      }
      if (regulatoryFilter === 'ALERTS_ONLY' && asset.regulatorySeverity === 'REGULATORY_CLEARED') {
        return false;
      }
      // 4. Text Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesSym = asset.symbol.toLowerCase().includes(q);
        const matchesName = asset.name.toLowerCase().includes(q);
        const matchesSector = asset.sectorCategory.toLowerCase().includes(q);
        if (!matchesSym && !matchesName && !matchesSector) return false;
      }
      return true;
    }).sort((a, b) => {
      const getChange = (asset: LeaderboardAsset) => {
        switch (selectedTimeframe) {
          case '1H': return asset.change1h;
          case '24H': return asset.change24h;
          case '7D': return asset.change7d;
          case '30D': return asset.change30d;
          case 'YTD': return asset.changeYtd;
        }
      };

      if (sortBy === 'CHANGE_DESC') return getChange(b) - getChange(a);
      if (sortBy === 'CHANGE_ASC') return getChange(a) - getChange(b);
      if (sortBy === 'VOLUME_DESC') return b.volume24hUsd - a.volume24hUsd;
      if (sortBy === 'RVOL_DESC') return b.relativeVolume - a.relativeVolume;
      if (sortBy === 'RS_DESC') return b.rsRating - a.rsRating;
      if (sortBy === 'WIN_PROB_DESC') return b.winProbability - a.winProbability;
      if (sortBy === 'ALPHA_HALF_LIFE') return a.alphaHalfLifeHours - b.alphaHalfLifeHours;
      return 0;
    });
  }, [selectedAssetClass, selectedTimeframe, selectedSector, regulatoryFilter, searchQuery, sortBy]);

  // Handle action triggers from leaderboard
  const handleAction = (symbol: string, targetTab: string) => {
    onSelectCandidateBySymbol(symbol);
    onNavigateToTab(targetTab);
  };

  return (
    <div className="space-y-6 font-mono text-xs">
      {/* Title Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[10px] bg-purple-950 text-purple-300 border border-purple-800 font-bold uppercase flex items-center gap-1">
              <Globe className="w-3 h-3 text-purple-400" />
              FEATURE 16 &bull; GLOBAL MACRO &amp; MULTI-ASSET CLASS TERMINAL
            </span>
            <span className="text-slate-400 text-[11px]">
              Crypto TVL &bull; S&amp;P 500 Breadth &bull; Treasury Yield Curve &bull; Cross-Asset Leaderboard
            </span>
          </div>
          <h1 className="text-lg font-bold text-white mt-1">
            Broader Market Indicators, Liquidity Aggregators &amp; Performance Leaderboard
          </h1>
          <p className="text-slate-400 text-[11px] mt-0.5">
            Monitor macro liquidity, Bitcoin dominance, equity market breadth, credit spreads, and rank top rising assets across Equities, Crypto, Commodities, and FX.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-lg text-right">
            <div className="text-[10px] text-slate-500 uppercase">Crypto Fear &amp; Greed (Live)</div>
            <div className={`text-sm font-bold ${(liveData?.sentiment?.cryptoFearGreedIndex ?? CURRENT_MACRO_CRYPTO.fearAndGreedIndex) <= 35 ? 'text-rose-400' : 'text-emerald-400'}`}>
              {liveData?.sentiment?.cryptoFearGreedIndex ?? CURRENT_MACRO_CRYPTO.fearAndGreedIndex} ({liveData?.sentiment?.cryptoFearGreedClassification ?? CURRENT_MACRO_CRYPTO.fearAndGreedLabel})
            </div>
          </div>
          <div className="bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-lg text-right">
            <div className="text-[10px] text-slate-500 uppercase">10Y-2Y Spread</div>
            <div className="text-sm font-bold text-cyan-300">
              +{CURRENT_MACRO_EQUITIES.yieldSpread10y2yBps} bps (Normal)
            </div>
          </div>
        </div>
      </div>

      {/* THREE-COLUMN MACRO INDICATORS DASHBOARD */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* 1. CRYPTO MACRO INDICATORS */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Coins className="w-4 h-4 text-amber-400" />
              <h2 className="text-sm font-bold text-white uppercase tracking-wide">
                Crypto Macro &amp; On-Chain Liquidity
              </h2>
            </div>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-800">
              DefiLlama &bull; Coinbase
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800">
              <span className="text-slate-500 text-[10px] uppercase">DefiLlama Total TVL</span>
              <div className="text-white font-bold text-sm mt-0.5">
                ${liveData?.defi?.totalTvlUsdBillion ?? (CURRENT_MACRO_CRYPTO.totalValueLockedUsd / 1e9).toFixed(1)}B
              </div>
              <span className="text-emerald-400 text-[10px]">
                ETH: ${liveData?.defi?.ethereumTvlUsdBillion ?? 44.6}B &bull; SOL: ${liveData?.defi?.solanaTvlUsdBillion ?? 5.5}B
              </span>
            </div>

            <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800">
              <span className="text-slate-500 text-[10px] uppercase">Bitcoin Dominance (BTC.D)</span>
              <div className="text-cyan-300 font-bold text-sm mt-0.5">
                {CURRENT_MACRO_CRYPTO.btcDominancePct}%
              </div>
              <span className="text-slate-400 text-[10px]">BTC Spot: ${liveData?.crypto?.btc?.price ? liveData.crypto.btc.price.toLocaleString() : '78,250'}</span>
            </div>

            <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800">
              <span className="text-slate-500 text-[10px] uppercase">Stablecoin Market Cap</span>
              <div className="text-white font-bold text-sm mt-0.5">
                ${(CURRENT_MACRO_CRYPTO.stablecoinMarketCapUsd / 1e9).toFixed(1)}B
              </div>
              <span className="text-emerald-400 text-[10px]">+$1.84B Net 7d Minting</span>
            </div>

            <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800">
              <span className="text-slate-500 text-[10px] uppercase">24h Liquidations</span>
              <div className="text-rose-400 font-bold text-sm mt-0.5">
                ${(CURRENT_MACRO_CRYPTO.liquidations24hUsd / 1e6).toFixed(1)}M
              </div>
              <span className="text-amber-400 text-[10px]">{CURRENT_MACRO_CRYPTO.shortLiquidationPct}% Shorts Squeezed</span>
            </div>
          </div>

          <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1.5 text-[11px]">
            <div className="flex justify-between items-center">
              <span className="text-slate-400">Aggregated Open Interest</span>
              <span className="text-white font-bold">${(CURRENT_MACRO_CRYPTO.aggregateOpenInterestUsd / 1e9).toFixed(1)}B</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-400">8h Perp Funding Rate</span>
              <span className="text-emerald-400 font-bold">+{CURRENT_MACRO_CRYPTO.averageFundingRatePct * 100}% (Mild Bullish)</span>
            </div>
          </div>
        </div>

        {/* 2. EQUITIES MACRO INDICATORS */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-emerald-400" />
              <h2 className="text-sm font-bold text-white uppercase tracking-wide">
                Equities Breadth &amp; Yield Curve
              </h2>
            </div>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800">
              S&amp;P 500 &bull; Fixed Income
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800">
              <span className="text-slate-500 text-[10px] uppercase">S&amp;P 500 &gt; 50 DMA</span>
              <div className="text-emerald-400 font-bold text-sm mt-0.5">
                {CURRENT_MACRO_EQUITIES.sp500BreadthAbove50DmaPct}%
              </div>
              <span className="text-slate-400 text-[10px]">&gt; 200 DMA: {CURRENT_MACRO_EQUITIES.sp500BreadthAbove200DmaPct}%</span>
            </div>

            <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800">
              <span className="text-slate-500 text-[10px] uppercase">McClellan Oscillator</span>
              <div className="text-cyan-300 font-bold text-sm mt-0.5">
                +{CURRENT_MACRO_EQUITIES.mcclellanOscillator}
              </div>
              <span className="text-emerald-400 text-[10px]">Breadth Thrust Active</span>
            </div>

            <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800">
              <span className="text-slate-500 text-[10px] uppercase">Equity Put/Call Ratio</span>
              <div className="text-white font-bold text-sm mt-0.5">
                {CURRENT_MACRO_EQUITIES.putCallRatioEquity}
              </div>
              <span className="text-slate-400 text-[10px]">Index P/C: {CURRENT_MACRO_EQUITIES.putCallRatioIndex}</span>
            </div>

            <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800">
              <span className="text-slate-500 text-[10px] uppercase">VIX Volatility / 1M</span>
              <div className="text-cyan-300 font-bold text-sm mt-0.5">
                {CURRENT_MACRO_EQUITIES.vixSpot} / {CURRENT_MACRO_EQUITIES.vix1mFutures}
              </div>
              <span className="text-emerald-400 text-[10px]">{CURRENT_MACRO_EQUITIES.vixTermStructureState} (Orderly)</span>
            </div>
          </div>

          <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1.5 text-[11px]">
            <div className="flex justify-between items-center">
              <span className="text-slate-400">US Treasuries (2Y / 10Y / 30Y)</span>
              <span className="text-slate-200 font-bold">
                {CURRENT_MACRO_EQUITIES.us2yYield}% / {CURRENT_MACRO_EQUITIES.us10yYield}% / {CURRENT_MACRO_EQUITIES.us30yYield}%
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-400">High Yield Credit Spread (OAS)</span>
              <span className="text-emerald-400 font-bold">{CURRENT_MACRO_EQUITIES.hyCreditSpreadOasBps} bps (Tight Spread)</span>
            </div>
          </div>
        </div>

        {/* 3. COMMODITIES & FOREX MACRO INDICATORS */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-cyan-400" />
              <h2 className="text-sm font-bold text-white uppercase tracking-wide">
                Commodities &amp; Foreign Exchange
              </h2>
            </div>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800">
              FX &bull; Energy &bull; Metals
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800">
              <span className="text-slate-500 text-[10px] uppercase">Gold/Silver Ratio</span>
              <div className="text-amber-300 font-bold text-sm mt-0.5">
                {CURRENT_MACRO_COMMODITIES_FOREX.goldSilverRatio}
              </div>
              <span className="text-slate-400 text-[10px]">Silver Outperformance Zone</span>
            </div>

            <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800">
              <span className="text-slate-500 text-[10px] uppercase">Copper/Gold Ratio</span>
              <div className="text-cyan-300 font-bold text-sm mt-0.5">
                {CURRENT_MACRO_COMMODITIES_FOREX.copperGoldRatio}
              </div>
              <span className="text-emerald-400 text-[10px]">Global Expansion Bias</span>
            </div>

            <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800">
              <span className="text-slate-500 text-[10px] uppercase">Brent / WTI Crude</span>
              <div className="text-white font-bold text-sm mt-0.5">
                ${CURRENT_MACRO_COMMODITIES_FOREX.brentCrudeUsd} / ${CURRENT_MACRO_COMMODITIES_FOREX.wtiCrudeUsd}
              </div>
              <span className="text-slate-400 text-[10px]">Nat Gas: ${CURRENT_MACRO_COMMODITIES_FOREX.naturalGasUsd}</span>
            </div>

            <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800">
              <span className="text-slate-500 text-[10px] uppercase">US Dollar Index (DXY)</span>
              <div className="text-white font-bold text-sm mt-0.5">
                {CURRENT_MACRO_COMMODITIES_FOREX.dxyDollarIndex}
              </div>
              <span className="text-rose-400 text-[10px]">{CURRENT_MACRO_COMMODITIES_FOREX.dxyChangePct}% Softening</span>
            </div>
          </div>

          <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1.5 text-[11px]">
            <div className="flex justify-between items-center">
              <span className="text-slate-400">EUR / USD Cross</span>
              <span className="text-white font-bold">{CURRENT_MACRO_COMMODITIES_FOREX.eurUsd}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-400">USD / JPY Pair</span>
              <span className="text-white font-bold">{CURRENT_MACRO_COMMODITIES_FOREX.usdJpy}</span>
            </div>
          </div>
        </div>
      </div>

      {/* CROSS-ASSET PERFORMANCE LEADERBOARD & SCREENER */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <Flame className="w-4 h-4 text-orange-400" />
              <h2 className="text-base font-bold text-white uppercase tracking-wide">
                Multi-Asset Opportunity &amp; Momentum Leaderboard
              </h2>
            </div>
            <p className="text-slate-400 text-[11px] mt-0.5">
              Ranked across Equities, Crypto, Commodities &amp; FX. Showing top gainers, alpha half-lives, and regulatory watchdog status.
            </p>
          </div>

          <div className="text-right text-[11px] text-slate-400">
            Showing <strong className="text-white">{filteredAssets.length}</strong> matching candidates of {COMPREHENSIVE_LEADERBOARD.length} tracked assets
          </div>
        </div>

        {/* COMPREHENSIVE FILTER BAR */}
        <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
          {/* Row 1: Asset Class Selector & Timeframe Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-slate-400 text-[11px] font-bold">Asset Class:</span>
              <div className="flex rounded-md bg-slate-900 p-0.5 border border-slate-800">
                {['ALL', 'EQUITY', 'CRYPTO', 'COMMODITY', 'FOREX'].map((cls) => (
                  <button
                    key={cls}
                    onClick={() => setSelectedAssetClass(cls)}
                    className={`px-3 py-1 rounded text-[11px] font-bold transition ${
                      selectedAssetClass === cls
                        ? 'bg-cyan-950 text-cyan-300 border border-cyan-800 shadow-sm'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {cls}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-slate-400 text-[11px] font-bold">Timeframe:</span>
              <div className="flex rounded-md bg-slate-900 p-0.5 border border-slate-800">
                {(['1H', '24H', '7D', '30D', 'YTD'] as const).map((tf) => (
                  <button
                    key={tf}
                    onClick={() => setSelectedTimeframe(tf)}
                    className={`px-2.5 py-1 rounded text-[11px] font-bold transition ${
                      selectedTimeframe === tf
                        ? 'bg-indigo-950 text-indigo-300 border border-indigo-800'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {tf}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Row 2: Search, Sector dropdown, Regulatory Filter, Sort By */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
            {/* Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Filter symbol, name or sector..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-slate-900 border border-slate-800 rounded text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
              />
            </div>

            {/* Sector Dropdown */}
            <div>
              <select
                value={selectedSector}
                onChange={(e) => setSelectedSector(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
              >
                <option value="ALL">All Sectors &amp; Categories</option>
                {allSectors.map((sec) => (
                  <option key={sec} value={sec}>{sec}</option>
                ))}
              </select>
            </div>

            {/* Regulatory Status Filter */}
            <div>
              <select
                value={regulatoryFilter}
                onChange={(e) => setRegulatoryFilter(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
              >
                <option value="ALL">All Regulatory Statuses</option>
                <option value="CLEARED_ONLY">Cleared / Clean Only</option>
                <option value="ALERTS_ONLY">Has Regulatory Alerts / Warnings</option>
              </select>
            </div>

            {/* Sort Order Selector */}
            <div>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
              >
                <option value="CHANGE_DESC">Top Gainers ({selectedTimeframe})</option>
                <option value="CHANGE_ASC">Top Losers ({selectedTimeframe})</option>
                <option value="VOLUME_DESC">Highest 24h Volume</option>
                <option value="RVOL_DESC">Highest Relative Volume (RVOL)</option>
                <option value="RS_DESC">Highest Relative Strength (RS)</option>
                <option value="WIN_PROB_DESC">Highest Win Probability</option>
                <option value="ALPHA_HALF_LIFE">Fastest Alpha Decay (t½)</option>
              </select>
            </div>
          </div>
        </div>

        {/* LEADERBOARD DATA TABLE */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse border border-slate-800">
            <thead>
              <tr className="bg-slate-950 text-slate-400 text-[10px] uppercase">
                <th className="p-2.5 border border-slate-800">Asset &amp; Ticker</th>
                <th className="p-2.5 border border-slate-800">Sector</th>
                <th className="p-2.5 border border-slate-800 text-right">Price</th>
                <th className="p-2.5 border border-slate-800 text-right">{selectedTimeframe} Change</th>
                <th className="p-2.5 border border-slate-800 text-right">24h Vol</th>
                <th className="p-2.5 border border-slate-800 text-center">RVOL</th>
                <th className="p-2.5 border border-slate-800 text-center">RS Rating</th>
                <th className="p-2.5 border border-slate-800 text-center">Alpha t½</th>
                <th className="p-2.5 border border-slate-800 text-center">Regulatory Watchdog</th>
                <th className="p-2.5 border border-slate-800 text-center">Optimal Setup</th>
                <th className="p-2.5 border border-slate-800 text-center">Quick Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredAssets.map((asset) => {
                const changeVal =
                  selectedTimeframe === '1H' ? asset.change1h :
                  selectedTimeframe === '24H' ? asset.change24h :
                  selectedTimeframe === '7D' ? asset.change7d :
                  selectedTimeframe === '30D' ? asset.change30d :
                  asset.changeYtd;
                const isPositive = changeVal >= 0;

                return (
                  <tr
                    key={asset.symbol}
                    className="border border-slate-800 hover:bg-slate-800/40 transition"
                  >
                    {/* Symbol & Name */}
                    <td className="p-2.5 border border-slate-800">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white text-xs">{asset.symbol}</span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-400 border border-slate-700">
                          {asset.assetClass}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 truncate max-w-[140px]">
                        {asset.name}
                      </div>
                    </td>

                    {/* Sector */}
                    <td className="p-2.5 border border-slate-800 text-slate-300 text-[11px]">
                      {asset.sectorCategory}
                    </td>

                    {/* Price */}
                    <td className="p-2.5 border border-slate-800 text-right font-bold text-white">
                      ${asset.price.toLocaleString(undefined, {
                        minimumFractionDigits: asset.price < 10 ? 2 : asset.price < 1000 ? 1 : 0,
                        maximumFractionDigits: 2,
                      })}
                    </td>

                    {/* Percentage Change */}
                    <td className="p-2.5 border border-slate-800 text-right">
                      <span
                        className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded text-xs font-bold ${
                          isPositive
                            ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                            : 'bg-rose-950 text-rose-400 border border-rose-800'
                        }`}
                      >
                        {isPositive ? '+' : ''}{changeVal.toFixed(2)}%
                      </span>
                    </td>

                    {/* 24h Volume */}
                    <td className="p-2.5 border border-slate-800 text-right text-slate-300">
                      ${(asset.volume24hUsd / 1e9).toFixed(1)}B
                    </td>

                    {/* RVOL */}
                    <td className="p-2.5 border border-slate-800 text-center">
                      <span className={`font-bold ${asset.relativeVolume >= 2.0 ? 'text-cyan-300' : 'text-slate-400'}`}>
                        {asset.relativeVolume}x
                      </span>
                    </td>

                    {/* RS Rating */}
                    <td className="p-2.5 border border-slate-800 text-center">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                        asset.rsRating >= 90 ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' :
                        asset.rsRating >= 75 ? 'bg-cyan-950 text-cyan-300 border border-cyan-800' :
                        'bg-slate-800 text-slate-400'
                      }`}>
                        RS {asset.rsRating}
                      </span>
                    </td>

                    {/* Alpha Half-life */}
                    <td className="p-2.5 border border-slate-800 text-center text-slate-300">
                      {asset.alphaHalfLifeHours}h
                    </td>

                    {/* Regulatory Status */}
                    <td className="p-2.5 border border-slate-800 text-center">
                      {asset.regulatorySeverity === 'CRITICAL_DELISTING_RISK' ? (
                        <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-rose-950 text-rose-300 border border-rose-800 animate-pulse">
                          CRITICAL DELIST
                        </span>
                      ) : asset.regulatorySeverity === 'MEDIUM_FILING_DISCLOSURE' ? (
                        <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-amber-950 text-amber-300 border border-amber-800">
                          8-K / DISCLOSURE
                        </span>
                      ) : asset.regulatorySeverity === 'JURISDICTIONAL_CHANGE' ? (
                        <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-purple-950 text-purple-300 border border-purple-800">
                          POLICY SHIFT
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-800">
                          CLEARED
                        </span>
                      )}
                    </td>

                    {/* Top Setup & Win Prob */}
                    <td className="p-2.5 border border-slate-800 text-center">
                      <div className="text-[11px] text-cyan-300 font-bold truncate max-w-[130px]">
                        {asset.topSetup}
                      </div>
                      <div className="text-[10px] text-emerald-400">
                        {asset.winProbability}% Win Prob
                      </div>
                    </td>

                    {/* Quick Actions Buttons */}
                    <td className="p-2.5 border border-slate-800 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => handleAction(asset.symbol, 'studio')}
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 text-[10px] font-bold transition"
                          title={`Open ${asset.symbol} in Chart Studio`}
                        >
                          Chart
                        </button>
                        <button
                          onClick={() => handleAction(asset.symbol, 'simulator')}
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-slate-700 text-[10px] font-bold transition"
                          title={`Simulate Trade on ${asset.symbol}`}
                        >
                          Simulate
                        </button>
                        <button
                          onClick={() => handleAction(asset.symbol, 'catalysts')}
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 text-[10px] font-bold transition"
                          title={`View Regulatory & Catalysts for ${asset.symbol}`}
                        >
                          Watchdog
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
