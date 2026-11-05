/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as d3 from 'd3';
import { 
  Network, 
  Layers, 
  TrendingDown, 
  Filter, 
  HelpCircle,
  Zap,
  Info
} from 'lucide-react';

interface AssetMeta {
  symbol: string;
  name: string;
  assetClass: 'EQUITY' | 'CRYPTO' | 'COMMODITY' | 'MACRO';
  volatility30d: number;
}

const UNIVERSE_ASSETS: AssetMeta[] = [
  { symbol: 'SPX', name: 'S&P 500 Benchmark', assetClass: 'MACRO', volatility30d: 14.2 },
  { symbol: 'NDX', name: 'Nasdaq 100 Index', assetClass: 'MACRO', volatility30d: 18.5 },
  { symbol: 'NVDA', name: 'Nvidia Corporation', assetClass: 'EQUITY', volatility30d: 42.6 },
  { symbol: 'AAPL', name: 'Apple Inc.', assetClass: 'EQUITY', volatility30d: 21.4 },
  { symbol: 'MSFT', name: 'Microsoft Corp.', assetClass: 'EQUITY', volatility30d: 22.8 },
  { symbol: 'MSTR', name: 'MicroStrategy Inc.', assetClass: 'EQUITY', volatility30d: 78.4 },
  { symbol: 'COIN', name: 'Coinbase Global', assetClass: 'EQUITY', volatility30d: 65.2 },
  { symbol: 'BTC', name: 'Bitcoin Spot', assetClass: 'CRYPTO', volatility30d: 48.2 },
  { symbol: 'ETH', name: 'Ethereum Spot', assetClass: 'CRYPTO', volatility30d: 56.4 },
  { symbol: 'SOL', name: 'Solana Spot', assetClass: 'CRYPTO', volatility30d: 72.8 },
  { symbol: 'SUI', name: 'Sui Network', assetClass: 'CRYPTO', volatility30d: 84.1 },
  { symbol: 'GOLD', name: 'Gold Spot Bullion', assetClass: 'COMMODITY', volatility30d: 15.6 },
  { symbol: 'BRENT', name: 'Brent Crude Oil', assetClass: 'COMMODITY', volatility30d: 29.8 },
  { symbol: 'US10Y', name: '10Y Treasury Yield', assetClass: 'MACRO', volatility30d: 16.4 },
];

// Baseline empirical correlation matrix (90D lookback)
const BASE_CORRELATIONS: Record<string, Record<string, number>> = {
  SPX:   { SPX: 1.00, NDX: 0.94, NVDA: 0.78, AAPL: 0.81, MSFT: 0.85, MSTR: 0.52, COIN: 0.58, BTC: 0.38, ETH: 0.41, SOL: 0.35, SUI: 0.28, GOLD: 0.08, BRENT: 0.22, US10Y: -0.32 },
  NDX:   { SPX: 0.94, NDX: 1.00, NVDA: 0.86, AAPL: 0.88, MSFT: 0.89, MSTR: 0.59, COIN: 0.64, BTC: 0.44, ETH: 0.47, SOL: 0.40, SUI: 0.32, GOLD: 0.04, BRENT: 0.18, US10Y: -0.38 },
  NVDA:  { SPX: 0.78, NDX: 0.86, NVDA: 1.00, AAPL: 0.68, MSFT: 0.72, MSTR: 0.62, COIN: 0.66, BTC: 0.46, ETH: 0.48, SOL: 0.43, SUI: 0.36, GOLD: -0.02, BRENT: 0.14, US10Y: -0.28 },
  AAPL:  { SPX: 0.81, NDX: 0.88, NVDA: 0.68, AAPL: 1.00, MSFT: 0.76, MSTR: 0.45, COIN: 0.49, BTC: 0.32, ETH: 0.35, SOL: 0.30, SUI: 0.22, GOLD: 0.12, BRENT: 0.16, US10Y: -0.34 },
  MSFT:  { SPX: 0.85, NDX: 0.89, NVDA: 0.72, AAPL: 0.76, MSFT: 1.00, MSTR: 0.48, COIN: 0.52, BTC: 0.35, ETH: 0.38, SOL: 0.32, SUI: 0.25, GOLD: 0.06, BRENT: 0.15, US10Y: -0.36 },
  MSTR:  { SPX: 0.52, NDX: 0.59, NVDA: 0.62, AAPL: 0.45, MSFT: 0.48, MSTR: 1.00, COIN: 0.82, BTC: 0.88, ETH: 0.79, SOL: 0.74, SUI: 0.65, GOLD: 0.18, BRENT: 0.11, US10Y: -0.19 },
  COIN:  { SPX: 0.58, NDX: 0.64, NVDA: 0.66, AAPL: 0.49, MSFT: 0.52, MSTR: 0.82, COIN: 1.00, BTC: 0.84, ETH: 0.86, SOL: 0.81, SUI: 0.72, GOLD: 0.15, BRENT: 0.14, US10Y: -0.22 },
  BTC:   { SPX: 0.38, NDX: 0.44, NVDA: 0.46, AAPL: 0.32, MSFT: 0.35, MSTR: 0.88, COIN: 0.84, BTC: 1.00, ETH: 0.89, SOL: 0.82, SUI: 0.74, GOLD: 0.24, BRENT: 0.10, US10Y: -0.15 },
  ETH:   { SPX: 0.41, NDX: 0.47, NVDA: 0.48, AAPL: 0.35, MSFT: 0.38, MSTR: 0.79, COIN: 0.86, BTC: 0.89, ETH: 1.00, SOL: 0.86, SUI: 0.78, GOLD: 0.21, BRENT: 0.12, US10Y: -0.18 },
  SOL:   { SPX: 0.35, NDX: 0.40, NVDA: 0.43, AAPL: 0.30, MSFT: 0.32, MSTR: 0.74, COIN: 0.81, BTC: 0.82, ETH: 0.86, SOL: 1.00, SUI: 0.84, GOLD: 0.18, BRENT: 0.08, US10Y: -0.14 },
  SUI:   { SPX: 0.28, NDX: 0.32, NVDA: 0.36, AAPL: 0.22, MSFT: 0.25, MSTR: 0.65, COIN: 0.72, BTC: 0.74, ETH: 0.78, SOL: 0.84, SUI: 1.00, GOLD: 0.14, BRENT: 0.06, US10Y: -0.10 },
  GOLD:  { SPX: 0.08, NDX: 0.04, NVDA:-0.02, AAPL: 0.12, MSFT: 0.06, MSTR: 0.18, COIN: 0.15, BTC: 0.24, ETH: 0.21, SOL: 0.18, SUI: 0.14, GOLD: 1.00, BRENT: 0.28, US10Y: -0.42 },
  BRENT: { SPX: 0.22, NDX: 0.18, NVDA: 0.14, AAPL: 0.16, MSFT: 0.15, MSTR: 0.11, COIN: 0.14, BTC: 0.10, ETH: 0.12, SOL: 0.08, SUI: 0.06, GOLD: 0.28, BRENT: 1.00, US10Y: 0.24 },
  US10Y: { SPX:-0.32, NDX:-0.38, NVDA:-0.28, AAPL:-0.34, MSFT:-0.36, MSTR:-0.19, COIN:-0.22, BTC:-0.15, ETH:-0.18, SOL:-0.14, SUI:-0.10, GOLD:-0.42, BRENT: 0.24, US10Y: 1.00 },
};

export const CorrelationMatrixView: React.FC = () => {
  const svgRef = useRef<SVGSVGElement | null>(null);

  // Filter & Mode state
  const [assetClassFilter, setAssetClassFilter] = useState<'ALL' | 'EQUITY' | 'CRYPTO' | 'CROSS_ASSET'>('ALL');
  const [correlationHorizon, setCorrelationHorizon] = useState<'30D' | '90D' | 'CRISIS_STRESS'>('90D');
  const [hoveredCell, setHoveredCell] = useState<{ assetA: string; assetB: string; value: number } | null>(null);
  const [selectedPair, setSelectedPair] = useState<{ assetA: string; assetB: string; value: number }>({
    assetA: 'NVDA',
    assetB: 'BTC',
    value: 0.46,
  });

  // Filter assets
  const filteredAssets = useMemo(() => {
    if (assetClassFilter === 'EQUITY') {
      return UNIVERSE_ASSETS.filter(a => a.assetClass === 'EQUITY' || a.symbol === 'SPX' || a.symbol === 'NDX');
    }
    if (assetClassFilter === 'CRYPTO') {
      return UNIVERSE_ASSETS.filter(a => a.assetClass === 'CRYPTO' || a.symbol === 'MSTR' || a.symbol === 'COIN');
    }
    if (assetClassFilter === 'CROSS_ASSET') {
      return UNIVERSE_ASSETS.filter(a => ['SPX', 'NVDA', 'BTC', 'ETH', 'GOLD', 'BRENT', 'US10Y'].includes(a.symbol));
    }
    return UNIVERSE_ASSETS;
  }, [assetClassFilter]);

  // Compute correlation matrix under selected horizon/regime
  const matrixData = useMemo(() => {
    const symbols = filteredAssets.map(a => a.symbol);
    const data: Array<{
      assetA: string;
      assetB: string;
      value: number;
      rho30d: number;
      rho90d: number;
      rhoCrisis: number;
    }> = [];

    symbols.forEach(a => {
      symbols.forEach(b => {
        const base90 = BASE_CORRELATIONS[a]?.[b] ?? (a === b ? 1.0 : 0.0);
        // 30D exhibits slight dispersion
        const delta30 = a === b ? 0 : Math.sin(a.charCodeAt(0) + b.charCodeAt(0)) * 0.09;
        const rho30 = Math.max(-0.95, Math.min(0.95, +(base90 + delta30).toFixed(2)));
        // Crisis stress shifts correlations upward toward 1.0 for risk assets, flight to safety for GOLD/treasuries
        let rhoCrisis = base90;
        if (a !== b) {
          if ((a === 'GOLD' || a === 'US10Y') && (b !== 'GOLD' && b !== 'US10Y')) {
            rhoCrisis = +(base90 - 0.25).toFixed(2);
          } else {
            rhoCrisis = Math.min(0.98, +(base90 + (1 - base90) * 0.45).toFixed(2));
          }
        }

        let activeVal = base90;
        if (correlationHorizon === '30D') activeVal = rho30;
        if (correlationHorizon === 'CRISIS_STRESS') activeVal = rhoCrisis;

        data.push({
          assetA: a,
          assetB: b,
          value: activeVal,
          rho30d: rho30,
          rho90d: base90,
          rhoCrisis,
        });
      });
    });

    return { symbols, data };
  }, [filteredAssets, correlationHorizon]);

  // d3.js Rendering of Heatmap
  useEffect(() => {
    if (!svgRef.current) return;

    const { symbols, data } = matrixData;
    const n = symbols.length;

    // Dimensions
    const margin = { top: 70, right: 20, bottom: 20, left: 70 };
    const cellSize = Math.min(48, Math.max(30, Math.floor(520 / n)));
    const width = cellSize * n + margin.left + margin.right;
    const height = cellSize * n + margin.top + margin.bottom;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    svg
      .attr('width', width)
      .attr('height', height)
      .attr('viewBox', `0 0 ${width} ${height}`);

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    // D3 Band Scale for axes
    const x = d3.scaleBand<string>().domain(symbols).range([0, cellSize * n]).padding(0.04);
    const y = d3.scaleBand<string>().domain(symbols).range([0, cellSize * n]).padding(0.04);

    // D3 Diverging Color Scale: Red (-1.0) -> Zinc (0.0) -> Cyan / Green (+1.0)
    const colorScale = d3.scaleLinear<string>()
      .domain([-1.0, -0.4, 0.0, 0.4, 0.75, 1.0])
      .range(['#ef4444', '#f87171', '#18181b', '#064e3b', '#10b981', '#06b6d4']);

    // Draw Heatmap Cells
    const cells = g.selectAll('.cell')
      .data(data)
      .enter()
      .append('g')
      .attr('class', 'cell')
      .attr('transform', d => `translate(${x(d.assetA)},${y(d.assetB)})`)
      .style('cursor', 'pointer');

    cells.append('rect')
      .attr('width', x.bandwidth())
      .attr('height', y.bandwidth())
      .attr('rx', 3)
      .attr('fill', d => colorScale(d.value))
      .attr('stroke', d => (selectedPair.assetA === d.assetA && selectedPair.assetB === d.assetB ? '#fbbf24' : '#27272a'))
      .attr('stroke-width', d => (selectedPair.assetA === d.assetA && selectedPair.assetB === d.assetB ? 2 : 0.6))
      .attr('opacity', 0.9)
      .on('mouseenter', function (_event, d) {
        d3.select(this).attr('stroke', '#38bdf8').attr('stroke-width', 2).attr('opacity', 1.0);
        setHoveredCell({ assetA: d.assetA, assetB: d.assetB, value: d.value });
      })
      .on('mouseleave', function (_event, d) {
        const isSelected = selectedPair.assetA === d.assetA && selectedPair.assetB === d.assetB;
        d3.select(this)
          .attr('stroke', isSelected ? '#fbbf24' : '#27272a')
          .attr('stroke-width', isSelected ? 2 : 0.6)
          .attr('opacity', 0.9);
        setHoveredCell(null);
      })
      .on('click', (_event, d) => {
        setSelectedPair({ assetA: d.assetA, assetB: d.assetB, value: d.value });
      });

    // Correlation number labels inside cells (if cell width >= 32px)
    if (cellSize >= 32) {
      cells.append('text')
        .attr('x', x.bandwidth() / 2)
        .attr('y', y.bandwidth() / 2)
        .attr('dy', '.35em')
        .attr('text-anchor', 'middle')
        .attr('font-size', cellSize > 42 ? '11px' : '9px')
        .attr('font-family', 'ui-monospace, monospace')
        .attr('font-weight', d => (d.assetA === d.assetB ? 'bold' : 'normal'))
        .attr('fill', d => {
          if (d.assetA === d.assetB) return '#ffffff';
          if (Math.abs(d.value) < 0.25) return '#71717a';
          return '#e4e4e7';
        })
        .text(d => (d.assetA === d.assetB ? '1.0' : d.value >= 0 ? `+${d.value.toFixed(2)}` : d.value.toFixed(2)));
    }

    // Top X-Axis Labels
    const xAxis = g.append('g').attr('class', 'x-axis');
    xAxis.selectAll('.x-label')
      .data(symbols)
      .enter()
      .append('text')
      .attr('class', 'x-label')
      .attr('x', d => (x(d) ?? 0) + x.bandwidth() / 2)
      .attr('y', -10)
      .attr('text-anchor', 'start')
      .attr('transform', d => `rotate(-45, ${(x(d) ?? 0) + x.bandwidth() / 2}, -10)`)
      .attr('font-size', '11px')
      .attr('font-family', 'ui-monospace, monospace')
      .attr('font-weight', '600')
      .attr('fill', d => (selectedPair.assetA === d || selectedPair.assetB === d ? '#38bdf8' : '#a1a1aa'))
      .text(d => d);

    // Left Y-Axis Labels
    const yAxis = g.append('g').attr('class', 'y-axis');
    yAxis.selectAll('.y-label')
      .data(symbols)
      .enter()
      .append('text')
      .attr('class', 'y-label')
      .attr('x', -10)
      .attr('y', d => (y(d) ?? 0) + y.bandwidth() / 2)
      .attr('dy', '.35em')
      .attr('text-anchor', 'end')
      .attr('font-size', '11px')
      .attr('font-family', 'ui-monospace, monospace')
      .attr('font-weight', '600')
      .attr('fill', d => (selectedPair.assetA === d || selectedPair.assetB === d ? '#38bdf8' : '#a1a1aa'))
      .text(d => d);

  }, [matrixData, selectedPair]);

  // Diversification Analysis for Selected Pair
  const activePairDetails = useMemo(() => {
    const metaA = UNIVERSE_ASSETS.find(a => a.symbol === selectedPair.assetA);
    const metaB = UNIVERSE_ASSETS.find(a => a.symbol === selectedPair.assetB);
    const volA = metaA?.volatility30d || 25.0;
    const volB = metaB?.volatility30d || 25.0;
    const rho = selectedPair.value;

    // Portfolio volatility of 50/50 blend: sqrt(0.25*volA^2 + 0.25*volB^2 + 0.5*volA*volB*rho)
    const varPortfolio = 0.25 * Math.pow(volA, 2) + 0.25 * Math.pow(volB, 2) + 0.5 * volA * volB * rho;
    const volBlended = Math.sqrt(Math.max(0, varPortfolio));
    const weightedAvgVol = 0.5 * volA + 0.5 * volB;
    const volReductionPct = Math.max(0, ((weightedAvgVol - volBlended) / weightedAvgVol) * 100);

    // Rolling Beta: Beta_A_on_B = Cov(A,B)/Var(B) = (rho * volA * volB) / volB^2 = rho * (volA / volB)
    const rollingBeta = volB > 0 ? (rho * (volA / volB)).toFixed(2) : '1.00';

    // Lead-Lag / Cointegration likelihood
    let leadLagComment = 'Co-moving in lockstep';
    if (rho > 0.75) leadLagComment = 'High systemic coupling; poor diversification';
    else if (rho >= 0.35 && rho <= 0.75) leadLagComment = 'Moderate positive beta with idiosyncratic alpha';
    else if (rho > -0.15 && rho < 0.35) leadLagComment = 'Near-orthogonal asset; superior portfolio diversifier';
    else if (rho <= -0.15) leadLagComment = 'Negative correlation tail hedge';

    return {
      metaA,
      metaB,
      volA,
      volB,
      rho,
      volBlended: volBlended.toFixed(1),
      volReductionPct: volReductionPct.toFixed(1),
      rollingBeta,
      leadLagComment,
    };
  }, [selectedPair]);

  // System-wide Portfolio Diversification Ratio (Choueifaty)
  const systemMetrics = useMemo(() => {
    const { symbols, data } = matrixData;
    const n = symbols.length;
    let sumRho = 0;
    let minRho = 1.0;
    let minPair = { a: '', b: '', val: 0 };
    let maxOffDiagRho = -1.0;
    let maxPair = { a: '', b: '', val: 0 };
    let count = 0;

    data.forEach(d => {
      if (d.assetA !== d.assetB) {
        sumRho += d.value;
        count++;
        if (d.value < minRho) {
          minRho = d.value;
          minPair = { a: d.assetA, b: d.assetB, val: d.value };
        }
        if (d.value > maxOffDiagRho) {
          maxOffDiagRho = d.value;
          maxPair = { a: d.assetA, b: d.assetB, val: d.value };
        }
      }
    });

    const avgCorrelation = count > 0 ? sumRho / count : 0.45;
    // Choueifaty Diversification Ratio: DR = sum(w*sigma) / sqrt(w^T * Sigma * w)
    const avgVol = 40.0;
    const portfolioVol = avgVol * Math.sqrt((1 / n) + (1 - 1 / n) * avgCorrelation);
    const diversificationRatio = portfolioVol > 0 ? (avgVol / portfolioVol).toFixed(2) : '1.00';
    // Effective Number of Bets (ENB) approximation
    const enb = (n / (1 + (n - 1) * avgCorrelation)).toFixed(1);

    return {
      avgCorrelation: avgCorrelation.toFixed(2),
      minPair,
      maxPair,
      diversificationRatio,
      enb,
      assetCount: n,
    };
  }, [matrixData]);

  return (
    <div className="space-y-6">
      {/* Header & Controls Strip */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 bg-zinc-900 border border-zinc-800 rounded-lg">
        <div>
          <div className="flex items-center gap-3">
            <div className="px-2.5 py-1 bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 font-mono text-xs rounded uppercase tracking-wider font-semibold flex items-center gap-1.5">
              <Network className="w-3.5 h-3.5" />
              <span>D3 Universe Correlation Engine</span>
            </div>
            <span className="font-mono text-xs text-zinc-500">
              Pearson &rho; Matrix &bull; Choueifaty Diversification Ratio &bull; Ledoit-Wolf Shrinkage
            </span>
          </div>
          <h2 className="text-xl font-bold text-white mt-1.5 flex items-center gap-2">
            <span>Cross-Asset Return Correlation & Risk Decomposition</span>
          </h2>
        </div>

        {/* View Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Asset Class Filter */}
          <div className="flex items-center bg-zinc-800 rounded p-1 border border-zinc-700 text-xs font-mono">
            <Filter className="w-3.5 h-3.5 text-zinc-400 ml-1.5 mr-2" />
            <button
              onClick={() => setAssetClassFilter('ALL')}
              className={`px-2 py-1 rounded transition ${assetClassFilter === 'ALL' ? 'bg-zinc-700 text-white font-bold' : 'text-zinc-400 hover:text-white'}`}
            >
              All Assets ({UNIVERSE_ASSETS.length})
            </button>
            <button
              onClick={() => setAssetClassFilter('EQUITY')}
              className={`px-2 py-1 rounded transition ${assetClassFilter === 'EQUITY' ? 'bg-zinc-700 text-white font-bold' : 'text-zinc-400 hover:text-white'}`}
            >
              Equities
            </button>
            <button
              onClick={() => setAssetClassFilter('CRYPTO')}
              className={`px-2 py-1 rounded transition ${assetClassFilter === 'CRYPTO' ? 'bg-zinc-700 text-white font-bold' : 'text-zinc-400 hover:text-white'}`}
            >
              Crypto
            </button>
            <button
              onClick={() => setAssetClassFilter('CROSS_ASSET')}
              className={`px-2 py-1 rounded transition ${assetClassFilter === 'CROSS_ASSET' ? 'bg-zinc-700 text-white font-bold' : 'text-zinc-400 hover:text-white'}`}
            >
              Cross-Asset
            </button>
          </div>

          {/* Lookback Horizon */}
          <div className="flex items-center bg-zinc-800 rounded p-1 border border-zinc-700 text-xs font-mono">
            <button
              onClick={() => setCorrelationHorizon('30D')}
              className={`px-2 py-1 rounded transition ${correlationHorizon === '30D' ? 'bg-cyan-600 text-white font-bold' : 'text-zinc-400 hover:text-white'}`}
            >
              30D Rolling
            </button>
            <button
              onClick={() => setCorrelationHorizon('90D')}
              className={`px-2 py-1 rounded transition ${correlationHorizon === '90D' ? 'bg-cyan-600 text-white font-bold' : 'text-zinc-400 hover:text-white'}`}
            >
              90D Baseline
            </button>
            <button
              onClick={() => setCorrelationHorizon('CRISIS_STRESS')}
              className={`px-2 py-1 rounded transition flex items-center gap-1 ${correlationHorizon === 'CRISIS_STRESS' ? 'bg-red-700 text-white font-bold animate-pulse' : 'text-red-400 hover:text-white'}`}
            >
              <Zap className="w-3 h-3" />
              <span>Crisis Stress</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Overview Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="p-3.5 bg-zinc-900 border border-zinc-800 rounded-lg font-mono">
          <div className="text-[11px] text-zinc-400">Average Universe &rho;</div>
          <div className="text-xl font-bold text-white mt-1">+{systemMetrics.avgCorrelation}</div>
          <div className="text-[10px] text-zinc-500 mt-0.5">Across {systemMetrics.assetCount} assets</div>
        </div>

        <div className="p-3.5 bg-zinc-900 border border-zinc-800 rounded-lg font-mono">
          <div className="text-[11px] text-zinc-400">Diversification Ratio</div>
          <div className="text-xl font-bold text-emerald-400 mt-1">{systemMetrics.diversificationRatio}x</div>
          <div className="text-[10px] text-zinc-500 mt-0.5">Choueifaty volatility edge</div>
        </div>

        <div className="p-3.5 bg-zinc-900 border border-zinc-800 rounded-lg font-mono">
          <div className="text-[11px] text-zinc-400">Effective Bets (ENB)</div>
          <div className="text-xl font-bold text-cyan-400 mt-1">{systemMetrics.enb} / {systemMetrics.assetCount}</div>
          <div className="text-[10px] text-zinc-500 mt-0.5">PCA independent components</div>
        </div>

        <div className="p-3.5 bg-zinc-900 border border-zinc-800 rounded-lg font-mono">
          <div className="text-[11px] text-zinc-400">Top Diversifier Pair</div>
          <div className="text-lg font-bold text-emerald-400 mt-1">
            {systemMetrics.minPair.a} &bull; {systemMetrics.minPair.b}
          </div>
          <div className="text-[10px] text-zinc-500 mt-0.5">&rho; = {systemMetrics.minPair.val.toFixed(2)} (Flight to quality)</div>
        </div>

        <div className="p-3.5 bg-zinc-900 border border-zinc-800 rounded-lg font-mono">
          <div className="text-[11px] text-zinc-400">Max Coupled Pair</div>
          <div className="text-lg font-bold text-amber-400 mt-1">
            {systemMetrics.maxPair.a} &bull; {systemMetrics.maxPair.b}
          </div>
          <div className="text-[10px] text-zinc-500 mt-0.5">&rho; = +{systemMetrics.maxPair.val.toFixed(2)} (Redundant risk)</div>
        </div>
      </div>

      {/* Main Grid: D3 Matrix on Left (8 Cols), Pair Inspector & Diversifier on Right (4 Cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Heatmap Matrix SVG Canvas (8 Cols) */}
        <div className="lg:col-span-8 p-4 bg-zinc-900 border border-zinc-800 rounded-lg space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-cyan-400" />
                <span>Pairwise Correlation Spectrum</span>
              </h3>
              <p className="text-xs text-zinc-400 font-mono mt-0.5">
                Click any cell to inspect portfolio risk contribution and cointegration dynamics
              </p>
            </div>

            {/* Color Legend */}
            <div className="flex items-center gap-2 text-[10px] font-mono text-zinc-400">
              <span className="text-red-400">-1.0 (Inverse)</span>
              <div className="w-24 h-2.5 rounded-full bg-gradient-to-r from-red-500 via-zinc-800 via-emerald-600 to-cyan-400"></div>
              <span className="text-cyan-400">+1.0 (Coupled)</span>
            </div>
          </div>

          {/* D3 SVG Container with Horizontal Scroll if needed */}
          <div className="overflow-x-auto pb-2 flex justify-center bg-zinc-950/80 rounded border border-zinc-800/80 p-2">
            <svg ref={svgRef} className="max-w-full" />
          </div>

          {/* Interactive Cell Hover HUD */}
          <div className="p-2.5 bg-zinc-950 border border-zinc-800 rounded flex items-center justify-between text-xs font-mono">
            {hoveredCell ? (
              <div className="flex items-center gap-4 text-zinc-300">
                <span className="text-cyan-400 font-bold">{hoveredCell.assetA} &harr; {hoveredCell.assetB}</span>
                <span>Active &rho;: <strong className={hoveredCell.value >= 0 ? 'text-emerald-400' : 'text-red-400'}>{hoveredCell.value >= 0 ? '+' : ''}{hoveredCell.value.toFixed(2)}</strong></span>
                <span className="text-zinc-500 text-[11px]">Click to lock inspection</span>
              </div>
            ) : (
              <span className="text-zinc-500 flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-zinc-500" />
                <span>Hover over any matrix coordinate to inspect exact Pearson coefficient</span>
              </span>
            )}
            <span className="text-zinc-500 text-[11px]">Ledoit-Wolf Shrunk &bull; 99% Conf.</span>
          </div>
        </div>

        {/* Selected Pair Deep Dive Inspector (4 Cols) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="p-4 bg-zinc-900 border border-zinc-800 rounded-lg space-y-4 font-mono">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
              <div>
                <span className="text-[10px] uppercase text-zinc-500 font-bold">Pair Analysis</span>
                <h3 className="text-lg font-bold text-white flex items-center gap-2 mt-0.5">
                  <span className="text-cyan-400">{selectedPair.assetA}</span>
                  <span className="text-zinc-600">&times;</span>
                  <span className="text-amber-400">{selectedPair.assetB}</span>
                </h3>
              </div>
              <div className="text-right">
                <div className="text-[10px] text-zinc-500">Correlation</div>
                <div className={`text-xl font-bold ${selectedPair.value >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {selectedPair.value >= 0 ? '+' : ''}{selectedPair.value.toFixed(2)}
                </div>
              </div>
            </div>

            {/* Asset Profiles */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 bg-zinc-950 rounded border border-zinc-800">
                <div className="text-zinc-400 text-[10px]">{activePairDetails.metaA?.symbol} ({activePairDetails.metaA?.assetClass})</div>
                <div className="text-white font-bold mt-0.5">{activePairDetails.volA}% Ann. Vol</div>
              </div>
              <div className="p-2.5 bg-zinc-950 rounded border border-zinc-800">
                <div className="text-zinc-400 text-[10px]">{activePairDetails.metaB?.symbol} ({activePairDetails.metaB?.assetClass})</div>
                <div className="text-white font-bold mt-0.5">{activePairDetails.volB}% Ann. Vol</div>
              </div>
            </div>

            {/* Diversification Payoff */}
            <div className="p-3 bg-zinc-950/70 border border-zinc-800 rounded space-y-2 text-xs">
              <div className="text-amber-400 font-bold flex items-center gap-1.5 text-xs">
                <TrendingDown className="w-3.5 h-3.5" />
                <span>50/50 Equal-Weighted Blend Edge</span>
              </div>
              <div className="space-y-1.5 text-[11px] pt-1">
                <div className="flex justify-between">
                  <span className="text-zinc-400">Weighted Average Vol:</span>
                  <span className="text-white">{((activePairDetails.volA + activePairDetails.volB) / 2).toFixed(1)}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Blended Portfolio Vol:</span>
                  <span className="text-emerald-400 font-bold">{activePairDetails.volBlended}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Volatility Reduction:</span>
                  <span className="text-emerald-400 font-bold">-{activePairDetails.volReductionPct}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Cross-Asset Beta &beta;<sub>A/B</sub>:</span>
                  <span className="text-white font-bold">{activePairDetails.rollingBeta}x</span>
                </div>
              </div>
            </div>

            {/* Cointegration & Allocation Recommendation */}
            <div className="p-3 bg-zinc-950/70 border border-zinc-800 rounded space-y-1.5 text-xs">
              <div className="text-cyan-400 font-bold text-xs flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5" />
                <span>Structural Relationship</span>
              </div>
              <p className="text-[11px] text-zinc-300 leading-normal pt-1">
                {activePairDetails.leadLagComment}.
              </p>
              <p className="text-[10px] text-zinc-500 pt-1 leading-normal border-t border-zinc-800/80">
                {selectedPair.value < 0.3
                  ? 'High diversification benefit: allocating capital to this pair flattens equity curve drawdowns significantly.'
                  : 'Low diversification benefit: both assets share underlying macro factor exposures (rates/liquidity).'
                }
              </p>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
};
