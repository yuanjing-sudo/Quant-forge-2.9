/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import {
  OpportunityCandidate,
  DrawingToolType,
  UserChartDrawing,
  ChartGeometryPoint,
  DetectedSetupVariant,
} from '../types/market';
import {
  PenTool,
  Minus,
  Slash,
  Maximize2,
  Trash2,
  Undo2,
  Sparkles,
  Layers,
  Activity,
  CheckCircle2,
  TrendingUp,
  Info,
  Calendar,
  Crosshair,
  Sliders,
  Award,
  BarChart2,
  Share2,
} from 'lucide-react';

interface InteractiveChartStudioProps {
  candidate: OpportunityCandidate;
  onSelectCandidate: (candidate: OpportunityCandidate) => void;
  onNavigateToTab: (tab: string) => void;
  onOpenCustomSearch: () => void;
}

export const InteractiveChartStudio: React.FC<InteractiveChartStudioProps> = ({
  candidate,
  onSelectCandidate,
  onNavigateToTab,
  onOpenCustomSearch,
}) => {
  // Drawing Tools State
  const [activeTool, setActiveTool] = useState<DrawingToolType>('SELECT');
  const [drawings, setDrawings] = useState<UserChartDrawing[]>([]);
  const [pendingPoints, setPendingPoints] = useState<Array<{ xPercent: number; yPercent: number; price: number }>>([]);
  const [selectedPoint, setSelectedPoint] = useState<ChartGeometryPoint | null>(null);

  // Indicator Overlays & Hover State
  const [showCandles, setShowCandles] = useState<boolean>(true);
  const [showEma20, setShowEma20] = useState<boolean>(true);
  const [showVwap, setShowVwap] = useState<boolean>(true);
  const [showVolumeSubchart, setShowVolumeSubchart] = useState<boolean>(true);
  const [hoveredCandle, setHoveredCandle] = useState<any | null>(null);

  // Time-Chunk Selection State
  const [timeChunk, setTimeChunk] = useState<'15D' | '1M' | '3M' | '6M' | '1Y'>('3M');
  const [timeChunkRange, setTimeChunkRange] = useState<[number, number]>([15, 90]); // 15% to 90% range brush

  // Multi-Setup Variant State
  const setups: DetectedSetupVariant[] = candidate.detectedSetups || [];
  const [selectedSetupId, setSelectedSetupId] = useState<string>(
    setups[0]?.id || `${candidate.symbol}-setup-primary`
  );

  const activeSetup = setups.find((s) => s.id === selectedSetupId) || setups[0];
  const chartPointsToRender = activeSetup?.patternAnchors || candidate.technical.chartPoints || [];

  // Canvas ref
  const svgRef = useRef<SVGSVGElement | null>(null);

  const candles = candidate.candles || [];
  const currentPrice = candidate.currentPrice;
  const candleLows = candles.map((c) => c.low);
  const candleHighs = candles.map((c) => c.high);
  const minPrice = candleLows.length > 0 ? Math.min(...candleLows, activeSetup.invalidationPrice * 0.98) : currentPrice * 0.88;
  const maxPrice = candleHighs.length > 0 ? Math.max(...candleHighs, activeSetup.targetPrice1 * 1.02) : currentPrice * 1.15;
  const priceRange = Math.max(0.01, maxPrice - minPrice);

  const getYFromPrice = (p: number) => {
    const chartHeight = showVolumeSubchart ? 230 : 280;
    return chartHeight - ((p - minPrice) / priceRange) * (chartHeight - 40);
  };

  const getPriceFromY = (y: number) => {
    const chartHeight = showVolumeSubchart ? 230 : 280;
    const norm = (chartHeight - y) / (chartHeight - 40);
    return +(minPrice + norm * priceRange).toFixed(currentPrice > 100 ? 2 : 4);
  };

  // Canvas Click Handler for Custom User Drawings
  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (activeTool === 'SELECT' || !svgRef.current) return;

    const rect = svgRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    const xPercent = +((clickX / rect.width) * 100).toFixed(1);
    const yPercent = +((clickY / rect.height) * 100).toFixed(1);
    const clickedPrice = getPriceFromY((clickY / rect.height) * 320);

    const newPt = { xPercent, yPercent, price: clickedPrice };

    if (activeTool === 'HORIZONTAL_LINE') {
      const newDrawing: UserChartDrawing = {
        id: `draw-${Date.now()}`,
        type: 'HORIZONTAL_LINE',
        points: [newPt],
        color: '#38bdf8',
        strokeWidth: 2,
        label: `S/R Line @ $${clickedPrice.toLocaleString()}`,
      };
      setDrawings((prev) => [...prev, newDrawing]);
      setActiveTool('SELECT');
    } else if (activeTool === 'TRENDLINE') {
      const nextPts = [...pendingPoints, newPt];
      if (nextPts.length === 2) {
        const newDrawing: UserChartDrawing = {
          id: `draw-${Date.now()}`,
          type: 'TRENDLINE',
          points: nextPts,
          color: '#f59e0b',
          strokeWidth: 2,
          label: 'Trendline',
        };
        setDrawings((prev) => [...prev, newDrawing]);
        setPendingPoints([]);
        setActiveTool('SELECT');
      } else {
        setPendingPoints(nextPts);
      }
    } else if (activeTool === 'CURVED_ARC') {
      const nextPts = [...pendingPoints, newPt];
      if (nextPts.length === 3) {
        const newDrawing: UserChartDrawing = {
          id: `draw-${Date.now()}`,
          type: 'CURVED_ARC',
          points: nextPts,
          color: '#a855f7',
          strokeWidth: 2,
          label: 'Parabolic Arc / Base Bowl',
        };
        setDrawings((prev) => [...prev, newDrawing]);
        setPendingPoints([]);
        setActiveTool('SELECT');
      } else {
        setPendingPoints(nextPts);
      }
    } else if (activeTool === 'ABCD_HARMONIC') {
      const nextPts = [...pendingPoints, newPt];
      const labels = ['Point A', 'Point B', 'Point C', 'Point D (PRZ)'];
      if (nextPts.length === 4) {
        const newDrawing: UserChartDrawing = {
          id: `draw-${Date.now()}`,
          type: 'ABCD_HARMONIC',
          points: nextPts.map((p, i) => ({ ...p, label: labels[i] })),
          color: '#10b981',
          strokeWidth: 2,
          label: 'AB=CD Harmonic Pattern',
        };
        setDrawings((prev) => [...prev, newDrawing]);
        setPendingPoints([]);
        setActiveTool('SELECT');
      } else {
        setPendingPoints(nextPts);
      }
    }
  };

  // Preset Template Application
  const handleApplyPatternPreset = (patternType: 'ABCD' | 'CUP_HANDLE' | 'HEAD_SHOULDERS') => {
    if (patternType === 'ABCD') {
      const abcd: UserChartDrawing = {
        id: `preset-${Date.now()}`,
        type: 'ABCD_HARMONIC',
        points: [
          { xPercent: 18, yPercent: 25, price: +(currentPrice * 1.06).toFixed(2), label: 'Point A' },
          { xPercent: 42, yPercent: 68, price: +(currentPrice * 0.98).toFixed(2), label: 'Point B' },
          { xPercent: 66, yPercent: 38, price: +(currentPrice * 1.03).toFixed(2), label: 'Point C' },
          { xPercent: 88, yPercent: 72, price: +(currentPrice * 0.995).toFixed(2), label: 'Point D (PRZ Target)' },
        ],
        color: '#10b981',
        strokeWidth: 2,
        label: 'Applied Bullish AB=CD Harmonic Structure',
      };
      setDrawings((prev) => [...prev, abcd]);
    } else if (patternType === 'CUP_HANDLE') {
      const cup: UserChartDrawing = {
        id: `preset-${Date.now()}`,
        type: 'CURVED_ARC',
        points: [
          { xPercent: 15, yPercent: 35, price: +(currentPrice * 1.02).toFixed(2), label: 'Left Rim' },
          { xPercent: 50, yPercent: 80, price: +(currentPrice * 0.92).toFixed(2), label: 'Cup Bottom' },
          { xPercent: 85, yPercent: 35, price: +(currentPrice * 1.02).toFixed(2), label: 'Right Rim' },
        ],
        color: '#a855f7',
        strokeWidth: 2,
        label: 'Cup and Handle Arc Accumulation',
      };
      setDrawings((prev) => [...prev, cup]);
    }
  };

  // Undo / Clear
  const handleUndo = () => {
    setDrawings((prev) => prev.slice(0, -1));
    setPendingPoints([]);
  };

  const handleClear = () => {
    setDrawings([]);
    setPendingPoints([]);
  };

  return (
    <div className="space-y-6 font-mono text-xs">
      {/* Studio Header */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[10px] bg-indigo-950 text-indigo-300 border border-indigo-800 font-bold uppercase flex items-center gap-1">
                <PenTool className="w-3 h-3 text-indigo-400" />
                INTERACTIVE CHART STUDIO &amp; PATTERN LAB
              </span>
              <span className="text-slate-400">
                Multi-Point Inspection &bull; Time-Chunk Identification &bull; Custom Drawing Canvas
              </span>
            </div>
            <h1 className="text-xl font-bold text-white mt-1">
              {candidate.symbol} ({candidate.name}) Chart Studio
            </h1>
            <p className="text-slate-300 text-[11px] mt-0.5 max-w-3xl leading-relaxed">
              Click any point to reveal exact date, volume delta, indicators, and AI conclusions. Edit with trendlines, curves, and harmonic overlays, or isolate time chunks for instant pattern detection.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onOpenCustomSearch}
              className="px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold transition flex items-center gap-1.5 shadow-md shadow-cyan-600/30"
            >
              <span>Analyze Another Asset</span>
            </button>
            <button
              onClick={() => onNavigateToTab('risk')}
              className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold border border-slate-700 transition"
            >
              <span>Trade Evaluator &rarr;</span>
            </button>
          </div>
        </div>
      </div>

      {/* Multiple Detected Setups Selector Ribbon */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-cyan-400" />
            <h2 className="text-sm font-bold text-white uppercase tracking-wide">
              Identified Setup Variants for {candidate.symbol} ({setups.length} Setups)
            </h2>
          </div>
          <span className="text-[11px] text-slate-400">
            Switch setup to re-align chart geometry and risk models
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {setups.map((s) => {
            const isSelected = s.id === selectedSetupId;
            return (
              <div
                key={s.id}
                onClick={() => setSelectedSetupId(s.id)}
                className={`p-3.5 rounded-lg border transition cursor-pointer flex flex-col justify-between ${
                  isSelected
                    ? 'bg-cyan-950/40 border-cyan-500 ring-1 ring-cyan-500/50 shadow-lg'
                    : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white text-xs">{s.name}</span>
                    {s.isBestSetup && (
                      <span className="px-1.5 py-0.2 rounded text-[9px] bg-emerald-950 text-emerald-300 border border-emerald-800 font-bold flex items-center gap-0.5">
                        <Award className="w-3 h-3 text-emerald-400" />
                        BEST SETUP
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-[11px] mt-1 text-slate-400">
                    <span>
                      Gain: <strong className="text-emerald-400">+{s.estimatedGainPct}%</strong>
                    </span>
                    <span>
                      Loss: <strong className="text-rose-400">{s.estimatedLossPct}%</strong>
                    </span>
                    <span>
                      R:R: <strong className="text-cyan-400">{s.rewardToRisk}:1</strong>
                    </span>
                  </div>
                </div>

                <div className="mt-2 text-[10px] text-slate-400 border-t border-slate-800/80 pt-1.5 flex justify-between items-center">
                  <span>Win Prob: {s.winProbability}%</span>
                  <span className="text-cyan-300 font-bold">{isSelected ? 'ACTIVE' : 'SELECT'}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Studio Viewport: Drawing Toolbar + Interactive SVG Canvas */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4">
        {/* Drawing Toolbar & Timeframe Scrubbing */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800 text-xs">
          {/* Drawing Tools */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-slate-400 mr-1 text-[11px]">Draw Tools:</span>

            <button
              onClick={() => setActiveTool('SELECT')}
              className={`px-2.5 py-1 rounded font-bold transition flex items-center gap-1 ${
                activeTool === 'SELECT'
                  ? 'bg-cyan-600 text-white'
                  : 'bg-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Crosshair className="w-3.5 h-3.5" />
              <span>Select / Inspect</span>
            </button>

            <button
              onClick={() => {
                setActiveTool('TRENDLINE');
                setPendingPoints([]);
              }}
              className={`px-2.5 py-1 rounded font-bold transition flex items-center gap-1 ${
                activeTool === 'TRENDLINE'
                  ? 'bg-amber-600 text-white'
                  : 'bg-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Slash className="w-3.5 h-3.5" />
              <span>Trendline</span>
            </button>

            <button
              onClick={() => {
                setActiveTool('HORIZONTAL_LINE');
                setPendingPoints([]);
              }}
              className={`px-2.5 py-1 rounded font-bold transition flex items-center gap-1 ${
                activeTool === 'HORIZONTAL_LINE'
                  ? 'bg-cyan-600 text-white'
                  : 'bg-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Minus className="w-3.5 h-3.5" />
              <span>S/R Line</span>
            </button>

            <button
              onClick={() => {
                setActiveTool('CURVED_ARC');
                setPendingPoints([]);
              }}
              className={`px-2.5 py-1 rounded font-bold transition flex items-center gap-1 ${
                activeTool === 'CURVED_ARC'
                  ? 'bg-purple-600 text-white'
                  : 'bg-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <span>Curved Arc</span>
            </button>

            <button
              onClick={() => {
                setActiveTool('ABCD_HARMONIC');
                setPendingPoints([]);
              }}
              className={`px-2.5 py-1 rounded font-bold transition flex items-center gap-1 ${
                activeTool === 'ABCD_HARMONIC'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <span>ABCD Pattern</span>
            </button>

            <div className="h-4 w-px bg-slate-800 mx-1" />

            {/* Pattern Presets Dropdowns */}
            <button
              onClick={() => handleApplyPatternPreset('ABCD')}
              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-emerald-400 border border-slate-700 text-[10px]"
            >
              + Apply AB=CD
            </button>
            <button
              onClick={() => handleApplyPatternPreset('CUP_HANDLE')}
              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-purple-400 border border-slate-700 text-[10px]"
            >
              + Apply Cup Arc
            </button>
          </div>

          {/* Action buttons (Undo, Clear) */}
          <div className="flex items-center gap-1.5 ml-auto">
            <button
              onClick={handleUndo}
              disabled={drawings.length === 0}
              className="p-1.5 rounded bg-slate-800 text-slate-300 hover:bg-slate-700 disabled:opacity-40"
              title="Undo last drawing"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleClear}
              disabled={drawings.length === 0}
              className="p-1.5 rounded bg-slate-800 text-rose-400 hover:bg-slate-700 disabled:opacity-40"
              title="Clear all drawings"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Time-Chunk Range Slider Bar (Analyze a chunk of time) */}
        <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-cyan-400" />
            <span className="text-slate-300 font-bold">Time-Chunk Pattern Scrubber:</span>
            <span className="text-slate-400 text-[11px]">
              Isolate chunk [{timeChunkRange[0]}% — {timeChunkRange[1]}%] for localized pattern retrieval
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 text-[11px]">
              {(['15D', '1M', '3M', '6M', '1Y'] as const).map((period) => (
                <button
                  key={period}
                  onClick={() => setTimeChunk(period)}
                  className={`px-2 py-0.5 rounded font-bold transition ${
                    timeChunk === period
                      ? 'bg-cyan-600 text-white'
                      : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {period}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 text-[11px] text-cyan-300 bg-cyan-950/60 px-2 py-0.5 rounded border border-cyan-800">
              <Sparkles className="w-3 h-3 text-cyan-400" />
              <span>Chunk Identified: <strong>{activeSetup.name}</strong></span>
            </div>
          </div>
        </div>

        {/* Technical Indicators & Overlays Toolbar */}
        <div className="flex items-center justify-between text-xs font-mono px-1">
          <div className="flex items-center gap-2">
            <span className="text-slate-500 text-[11px]">Overlays:</span>
            <button
              onClick={() => setShowCandles(!showCandles)}
              className={`px-2 py-0.5 rounded text-[11px] font-bold border transition ${
                showCandles ? 'bg-cyan-950 text-cyan-300 border-cyan-700' : 'bg-slate-800 text-slate-400 border-slate-700'
              }`}
            >
              {showCandles ? 'Candlesticks' : 'Line'}
            </button>
            <button
              onClick={() => setShowEma20(!showEma20)}
              className={`px-2 py-0.5 rounded text-[11px] font-bold border transition ${
                showEma20 ? 'bg-sky-950 text-sky-300 border-sky-700' : 'bg-slate-800 text-slate-400 border-slate-700'
              }`}
            >
              EMA 20
            </button>
            <button
              onClick={() => setShowVwap(!showVwap)}
              className={`px-2 py-0.5 rounded text-[11px] font-bold border transition ${
                showVwap ? 'bg-orange-950 text-orange-300 border-orange-700' : 'bg-slate-800 text-slate-400 border-slate-700'
              }`}
            >
              VWAP
            </button>
            <button
              onClick={() => setShowVolumeSubchart(!showVolumeSubchart)}
              className={`px-2 py-0.5 rounded text-[11px] font-bold border transition ${
                showVolumeSubchart ? 'bg-emerald-950 text-emerald-300 border-emerald-700' : 'bg-slate-800 text-slate-400 border-slate-700'
              }`}
            >
              Volume &amp; CVD
            </button>
          </div>

          {/* Candle Hover HUD */}
          {hoveredCandle ? (
            <div className="flex items-center gap-3 text-[11px] font-mono text-slate-300 bg-slate-950 px-3 py-1 rounded border border-slate-800 shadow">
              <span>O: <strong className="text-white">${hoveredCandle.open}</strong></span>
              <span>H: <strong className="text-emerald-400">${hoveredCandle.high}</strong></span>
              <span>L: <strong className="text-rose-400">${hoveredCandle.low}</strong></span>
              <span>C: <strong className={hoveredCandle.close >= hoveredCandle.open ? 'text-emerald-400' : 'text-rose-400'}>${hoveredCandle.close}</strong></span>
              <span>Vol: <strong className="text-cyan-400">{hoveredCandle.volume.toLocaleString()}</strong></span>
              <span>CVD: <strong className={hoveredCandle.cvd >= 0 ? 'text-emerald-400' : 'text-rose-400'}>{hoveredCandle.cvd.toLocaleString()}</strong></span>
            </div>
          ) : (
            <div className="text-[11px] text-slate-500 font-mono">
              Hover candle to inspect L2 order flow &amp; CVD delta
            </div>
          )}
        </div>

        {/* SVG Interactive Chart Viewport */}
        <div className="relative w-full h-96 bg-slate-950 rounded-lg border border-slate-800 overflow-hidden select-none">
          {/* Active drawing hint banner */}
          {activeTool !== 'SELECT' && (
            <div className="absolute top-3 left-4 z-20 bg-slate-900/90 border border-cyan-500/80 px-3 py-1 rounded text-cyan-300 text-xs shadow-xl animate-pulse">
              Drawing Mode Active: Click on chart to place points for {activeTool.replace(/_/g, ' ')}
            </div>
          )}

          <svg
            ref={svgRef}
            onClick={handleSvgClick}
            className={`w-full h-full ${
              activeTool !== 'SELECT' ? 'cursor-crosshair' : 'cursor-default'
            }`}
            viewBox="0 0 800 320"
            preserveAspectRatio="none"
          >
            {/* Background Horizontal Price Grid */}
            <line x1="0" y1="60" x2="800" y2="60" stroke="#1e293b" strokeDasharray="3 3" />
            <line x1="0" y1="120" x2="800" y2="120" stroke="#1e293b" strokeDasharray="3 3" />
            <line x1="0" y1="180" x2="800" y2="180" stroke="#1e293b" strokeDasharray="3 3" />
            <line x1="0" y1="240" x2="800" y2="240" stroke="#1e293b" strokeDasharray="3 3" />

            {/* Target 1 & Stop Loss Bands */}
            <line
              x1="0"
              y1={getYFromPrice(activeSetup.targetPrice1)}
              x2="800"
              y2={getYFromPrice(activeSetup.targetPrice1)}
              stroke="#10b981"
              strokeDasharray="4 4"
              strokeWidth="1.5"
            />
            <text
              x="780"
              y={getYFromPrice(activeSetup.targetPrice1) - 4}
              fill="#10b981"
              fontSize="10"
              textAnchor="end"
              fontFamily="monospace"
            >
              TARGET: ${activeSetup.targetPrice1.toLocaleString()} (+{activeSetup.estimatedGainPct}%)
            </text>

            <line
              x1="0"
              y1={getYFromPrice(activeSetup.invalidationPrice)}
              x2="800"
              y2={getYFromPrice(activeSetup.invalidationPrice)}
              stroke="#f43f5e"
              strokeWidth="1.8"
            />
            <text
              x="780"
              y={getYFromPrice(activeSetup.invalidationPrice) + 12}
              fill="#f43f5e"
              fontSize="10"
              textAnchor="end"
              fontFamily="monospace"
              fontWeight="bold"
            >
              STOP LOSS: ${activeSetup.invalidationPrice.toLocaleString()} ({activeSetup.estimatedLossPct}%)
            </text>

            {/* Authentic Candlesticks or Smooth Line Chart */}
            {showCandles && candles.length > 0 ? (
              candles.map((c, i) => {
                const totalCandles = candles.length;
                const x = 25 + (i / Math.max(1, totalCandles - 1)) * 745;
                const candleWidth = Math.max(3, Math.min(8, 720 / totalCandles - 2));
                const yHigh = getYFromPrice(c.high);
                const yLow = getYFromPrice(c.low);
                const yOpen = getYFromPrice(c.open);
                const yClose = getYFromPrice(c.close);
                const isGreen = c.close >= c.open;
                const isHovered = hoveredCandle?.timestamp === c.timestamp;

                return (
                  <g
                    key={c.timestamp || i}
                    onMouseEnter={() => setHoveredCandle(c)}
                    onMouseLeave={() => setHoveredCandle(null)}
                    className="cursor-pointer"
                  >
                    {/* Upper/Lower Wick */}
                    <line
                      x1={x}
                      y1={yHigh}
                      x2={x}
                      y2={yLow}
                      stroke={isGreen ? '#10b981' : '#f43f5e'}
                      strokeWidth={isHovered ? 2 : 1}
                    />
                    {/* Candle Body */}
                    <rect
                      x={x - candleWidth / 2}
                      y={Math.min(yOpen, yClose)}
                      width={candleWidth}
                      height={Math.max(2, Math.abs(yOpen - yClose))}
                      fill={isGreen ? '#10b981' : '#f43f5e'}
                      stroke={isHovered ? '#ffffff' : 'none'}
                      strokeWidth={isHovered ? 1 : 0}
                      rx="1"
                    />
                  </g>
                );
              })
            ) : (
              /* Fallback Smooth Line Chart */
              <path
                d={candles.map((c, i) => {
                  const x = 25 + (i / Math.max(1, candles.length - 1)) * 745;
                  const y = getYFromPrice(c.close);
                  return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
                }).join(' ')}
                fill="none"
                stroke="#38bdf8"
                strokeWidth="2"
              />
            )}

            {/* EMA 20 Overlay Line */}
            {showEma20 && candles.length > 0 && (
              <polyline
                fill="none"
                stroke="#38bdf8"
                strokeWidth="1.5"
                strokeOpacity="0.8"
                points={candles.map((c, i) => `${25 + (i / (candles.length - 1)) * 745},${getYFromPrice(c.ema20)}`).join(' ')}
              />
            )}

            {/* VWAP Overlay Line */}
            {showVwap && candles.length > 0 && (
              <polyline
                fill="none"
                stroke="#f97316"
                strokeWidth="1.5"
                strokeDasharray="4 2"
                strokeOpacity="0.85"
                points={candles.map((c, i) => `${25 + (i / (candles.length - 1)) * 745},${getYFromPrice(c.vwap)}`).join(' ')}
              />
            )}

            {/* Bottom Volume & CVD Subchart */}
            {showVolumeSubchart && candles.length > 0 && (
              <g className="volume-subchart">
                <line x1="0" y1="235" x2="800" y2="235" stroke="#334155" strokeWidth="0.8" strokeDasharray="2 2" />
                <text x="25" y="244" fill="#64748b" fontSize="8" fontFamily="monospace">
                  VOLUME &bull; CVD BARS
                </text>
                {(() => {
                  const maxVol = Math.max(...candles.map((c) => c.volume), 1);
                  return candles.map((c, i) => {
                    const x = 25 + (i / Math.max(1, candles.length - 1)) * 745;
                    const w = Math.max(2, Math.min(6, 720 / candles.length - 2));
                    const barH = Math.max(2, (c.volume / maxVol) * 55);
                    const y = 300 - barH;
                    const isGreen = c.close >= c.open;
                    return (
                      <rect
                        key={`vol-${i}`}
                        x={x - w / 2}
                        y={y}
                        width={w}
                        height={barH}
                        fill={isGreen ? '#059669' : '#dc2626'}
                        opacity="0.65"
                      />
                    );
                  });
                })()}
              </g>
            )}

            {/* User Custom Drawings */}
            {drawings.map((d) => {
              if (d.type === 'HORIZONTAL_LINE' && d.points[0]) {
                const y = (d.points[0].yPercent / 100) * 320;
                return (
                  <g key={d.id}>
                    <line x1="0" y1={y} x2="800" y2={y} stroke={d.color} strokeWidth={d.strokeWidth} />
                    <text x="20" y={y - 4} fill={d.color} fontSize="10" fontFamily="monospace">
                      {d.label}
                    </text>
                  </g>
                );
              }

              if (d.type === 'TRENDLINE' && d.points.length >= 2) {
                const p1 = d.points[0];
                const p2 = d.points[1];
                const x1 = (p1.xPercent / 100) * 800;
                const y1 = (p1.yPercent / 100) * 320;
                const x2 = (p2.xPercent / 100) * 800;
                const y2 = (p2.yPercent / 100) * 320;
                return (
                  <g key={d.id}>
                    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={d.color} strokeWidth={d.strokeWidth} />
                    <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 6} fill={d.color} fontSize="9" textAnchor="middle" fontFamily="monospace">
                      {d.label}
                    </text>
                  </g>
                );
              }

              if (d.type === 'CURVED_ARC' && d.points.length >= 3) {
                const p1 = d.points[0];
                const p2 = d.points[1];
                const p3 = d.points[2];
                const x1 = (p1.xPercent / 100) * 800;
                const y1 = (p1.yPercent / 100) * 320;
                const x2 = (p2.xPercent / 100) * 800;
                const y2 = (p2.yPercent / 100) * 320;
                const x3 = (p3.xPercent / 100) * 800;
                const y3 = (p3.yPercent / 100) * 320;
                return (
                  <g key={d.id}>
                    <path
                      d={`M ${x1} ${y1} Q ${x2} ${y2} ${x3} ${y3}`}
                      fill="none"
                      stroke={d.color}
                      strokeWidth={d.strokeWidth}
                      strokeDasharray="4 2"
                    />
                    <text x={x2} y={y2 + 14} fill={d.color} fontSize="9" textAnchor="middle" fontFamily="monospace">
                      {d.label}
                    </text>
                  </g>
                );
              }

              if (d.type === 'ABCD_HARMONIC' && d.points.length >= 4) {
                const pts = d.points.map((p) => ({
                  x: (p.xPercent / 100) * 800,
                  y: (p.yPercent / 100) * 320,
                  label: p.label || '',
                }));
                return (
                  <g key={d.id}>
                    {/* Connecting lines A-B, B-C, C-D */}
                    <line x1={pts[0].x} y1={pts[0].y} x2={pts[1].x} y2={pts[1].y} stroke="#10b981" strokeWidth="2" />
                    <line x1={pts[1].x} y1={pts[1].y} x2={pts[2].x} y2={pts[2].y} stroke="#10b981" strokeWidth="1.5" strokeDasharray="3 3" />
                    <line x1={pts[2].x} y1={pts[2].y} x2={pts[3].x} y2={pts[3].y} stroke="#10b981" strokeWidth="2" />

                    {/* Harmonic node circles & labels */}
                    {pts.map((p, i) => (
                      <g key={i}>
                        <circle cx={p.x} cy={p.y} r="5" fill="#10b981" stroke="#ffffff" strokeWidth="1.5" />
                        <text x={p.x} y={p.y - 8} fill="#34d399" fontSize="10" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                          {p.label || `P${i + 1}`}
                        </text>
                      </g>
                    ))}
                  </g>
                );
              }

              return null;
            })}

            {/* Pending In-Progress Points */}
            {pendingPoints.map((pt, i) => (
              <circle
                key={i}
                cx={(pt.xPercent / 100) * 800}
                cy={(pt.yPercent / 100) * 320}
                r="5"
                fill="#f59e0b"
                className="animate-pulse"
              />
            ))}

            {/* Interactive Anchor Points of Active Setup (Clickable for deep point analysis) */}
            {chartPointsToRender.map((pt) => {
              const cx = (pt.xPercent / 100) * 740 + 30;
              const cy = getYFromPrice(pt.price);
              const isSelected = selectedPoint?.id === pt.id;

              return (
                <g
                  key={pt.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedPoint(pt);
                  }}
                  className="cursor-pointer group"
                >
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isSelected ? 8 : 5}
                    fill={isSelected ? '#38bdf8' : '#a855f7'}
                    stroke="#ffffff"
                    strokeWidth={isSelected ? 2.5 : 1.5}
                    className="transition-all hover:scale-125"
                  />
                  <rect
                    x={cx - 30}
                    y={cy - 22}
                    width="60"
                    height="14"
                    rx="3"
                    fill="rgba(15, 23, 42, 0.85)"
                    stroke="#334155"
                  />
                  <text
                    x={cx}
                    y={cy - 12}
                    fill="#e2e8f0"
                    fontSize="9"
                    fontWeight="bold"
                    textAnchor="middle"
                    fontFamily="monospace"
                  >
                    {pt.label.split(' ')[0]}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Point-by-Point Deep Inspection Drawer (When user clicks any point) */}
      {selectedPoint && (
        <div className="bg-slate-900 border-2 border-cyan-500 rounded-xl p-5 shadow-2xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping" />
              <h3 className="text-sm font-bold text-white uppercase tracking-wide">
                Point Anchor Deep-Dive: {selectedPoint.label} (${selectedPoint.price.toLocaleString()})
              </h3>
            </div>
            <button
              onClick={() => setSelectedPoint(null)}
              className="text-slate-400 hover:text-white px-2 py-0.5 rounded bg-slate-800"
            >
              Close [X]
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-center">
            <div className="bg-slate-950 p-2.5 rounded border border-slate-800">
              <span className="text-slate-500 uppercase text-[10px]">Anchor Type</span>
              <div className="font-bold text-cyan-300 mt-0.5 text-xs">
                {selectedPoint.type.replace(/_/g, ' ')}
              </div>
            </div>
            <div className="bg-slate-950 p-2.5 rounded border border-slate-800">
              <span className="text-slate-500 uppercase text-[10px]">Order Flow Delta</span>
              <div className="font-bold text-emerald-400 mt-0.5 text-xs">
                {selectedPoint.pointAnalysis?.orderFlowDelta.replace(/_/g, ' ') || 'BUY ABSORPTION'}
              </div>
            </div>
            <div className="bg-slate-950 p-2.5 rounded border border-slate-800">
              <span className="text-slate-500 uppercase text-[10px]">RSI / ADX / MACD</span>
              <div className="font-bold text-slate-200 mt-0.5 text-xs">
                RSI {selectedPoint.pointAnalysis?.indicators.rsi || 54.2} &bull; ADX {selectedPoint.pointAnalysis?.indicators.adx || 28.5}
              </div>
            </div>
            <div className="bg-slate-950 p-2.5 rounded border border-slate-800">
              <span className="text-slate-500 uppercase text-[10px]">Volume Delta</span>
              <div className="font-bold text-cyan-400 mt-0.5 text-xs">
                {selectedPoint.pointAnalysis?.relativeVolume || 2.1}x RVOL
              </div>
            </div>
          </div>

          {/* Point Conclusions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1">
              <span className="font-bold text-slate-300 uppercase text-[10px] flex items-center gap-1">
                <Activity className="w-3.5 h-3.5 text-cyan-400" />
                Algorithmic Quantitative Conclusion:
              </span>
              <p className="text-slate-300 leading-relaxed text-[11px]">
                {selectedPoint.pointAnalysis?.algorithmicConclusion || selectedPoint.significance}
              </p>
            </div>

            <div className="bg-slate-950 p-3 rounded-lg border border-indigo-900/40 space-y-1">
              <span className="font-bold text-indigo-300 uppercase text-[10px] flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                AI Analyst Point Rationale:
              </span>
              <p className="text-indigo-200 leading-relaxed text-[11px]">
                {selectedPoint.pointAnalysis?.aiAnalystTakeaway ||
                  `Structural anchor confirmed without hindsight bias, providing explicit stop reference.`}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Technical Indicators & Variables Dashboard for this Asset */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <BarChart2 className="w-4 h-4 text-cyan-400" />
            <h2 className="text-sm font-bold text-white uppercase tracking-wide">
              Quantitative Variables &amp; Indicator Matrix ({activeSetup.timeframe})
            </h2>
          </div>
          <span className="text-slate-400 text-[11px]">
            Real-Time Mathematical Model Feed
          </span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 text-center">
          <div className="bg-slate-950 p-2.5 rounded border border-slate-800">
            <div className="text-[10px] text-slate-500 uppercase">RSI (14)</div>
            <div className="text-sm font-bold text-slate-200 mt-0.5">{activeSetup.indicators.rsi14}</div>
            <div className="text-[9px] text-emerald-400">Neutral Bullish</div>
          </div>
          <div className="bg-slate-950 p-2.5 rounded border border-slate-800">
            <div className="text-[10px] text-slate-500 uppercase">ADX Trend Strength</div>
            <div className="text-sm font-bold text-cyan-300 mt-0.5">{activeSetup.indicators.adx}</div>
            <div className="text-[9px] text-slate-500">Trending &gt; 25</div>
          </div>
          <div className="bg-slate-950 p-2.5 rounded border border-slate-800">
            <div className="text-[10px] text-slate-500 uppercase">MACD Delta</div>
            <div className="text-sm font-bold text-emerald-400 mt-0.5">+{activeSetup.indicators.macdHistogram}</div>
            <div className="text-[9px] text-slate-500">Positive Momentum</div>
          </div>
          <div className="bg-slate-950 p-2.5 rounded border border-slate-800">
            <div className="text-[10px] text-slate-500 uppercase">Average True Range</div>
            <div className="text-sm font-bold text-slate-200 mt-0.5">${activeSetup.indicators.atr}</div>
            <div className="text-[9px] text-slate-500">Daily Volatility</div>
          </div>
          <div className="bg-slate-950 p-2.5 rounded border border-slate-800">
            <div className="text-[10px] text-slate-500 uppercase">VWAP Distance</div>
            <div className="text-sm font-bold text-cyan-400 mt-0.5">+{activeSetup.indicators.vwapDistancePct}%</div>
            <div className="text-[9px] text-slate-500">Above Session Mean</div>
          </div>
          <div className="bg-slate-950 p-2.5 rounded border border-slate-800">
            <div className="text-[10px] text-slate-500 uppercase">Bollinger Bandwidth</div>
            <div className="text-sm font-bold text-purple-400 mt-0.5">{activeSetup.indicators.bollingerBandwidthPct}%</div>
            <div className="text-[9px] text-slate-500">Compression Phase</div>
          </div>
          <div className="bg-slate-950 p-2.5 rounded border border-slate-800">
            <div className="text-[10px] text-slate-500 uppercase">Hurst Exponent (H)</div>
            <div className="text-sm font-bold text-emerald-400 mt-0.5">{activeSetup.indicators.hurstExponent}</div>
            <div className="text-[9px] text-slate-500">Persistent Trending</div>
          </div>
        </div>
      </div>
    </div>
  );
};
