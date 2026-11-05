/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as d3 from 'd3';
import { 
  Sparkles, 
  TrendingUp, 
  TrendingDown, 
  MessageSquare, 
  Calendar, 
  Info,
  Layers
} from 'lucide-react';
import { OpportunityCandidate } from '../types/market';

interface SentimentHeatmapProps {
  candidate: OpportunityCandidate;
}

interface SentimentDataPoint {
  dayIndex: number;
  dayLabel: string;
  channelIndex: number;
  channelName: string;
  sentiment: number; // -1.0 (bearish) to +1.0 (bullish)
  newsCount: number;
  headlineSummary: string;
  sourceTier: 'REGULATORY' | 'AUDITED_DISCLOSURE' | 'FINANCIAL_PRESS' | 'SOCIAL_UNVERIFIED';
  isClusterPeak: boolean;
}

const CHANNELS = [
  'SEC / Regulatory',
  'Earnings Disclosures',
  'Bloomberg & Reuters',
  'Social & Farcaster',
  'Macro / Central Bank',
  'Supply Chain Feeds'
];

export const SentimentHeatmap: React.FC<SentimentHeatmapProps> = ({ candidate }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [selectedPoint, setSelectedPoint] = useState<SentimentDataPoint | null>(null);
  const [hoveredPoint, setHoveredPoint] = useState<SentimentDataPoint | null>(null);

  // Generate 14 days of realistic chronological sentiment density for this candidate
  const heatmapData: SentimentDataPoint[] = useMemo(() => {
    const points: SentimentDataPoint[] = [];
    const days = 14;

    for (let d = 0; d < days; d++) {
      const dateObj = new Date(Date.now() - (days - 1 - d) * 86400000);
      const dayLabel = `${dateObj.getMonth() + 1}/${dateObj.getDate()}`;

      CHANNELS.forEach((channelName, cIdx) => {
        // Deterministic pseudo-random seed based on symbol and coordinates
        const seed = Math.sin((d + 1) * 17.3 + (cIdx + 1) * 31.7 + candidate.symbol.charCodeAt(0));
        const rawSentiment = Math.max(-0.95, Math.min(0.95, seed * 0.8 + (d > 9 ? 0.35 : -0.05)));
        const count = Math.max(1, Math.floor(Math.abs(seed) * 14) + (d === 11 || d === 12 ? 8 : 2));

        let headline = `${candidate.symbol} mentions in ${channelName}. Flow sentiment indexed.`;
        let sourceTier: SentimentDataPoint['sourceTier'] = 'FINANCIAL_PRESS';
        let isClusterPeak = false;

        if (cIdx === 0) {
          sourceTier = 'REGULATORY';
          headline = d === 11 
            ? `${candidate.symbol} Form 8-K: Material production guidance upgrade confirmed.` 
            : `${candidate.symbol} SEC filing review: No adverse restatements noted.`;
        } else if (cIdx === 1) {
          sourceTier = 'AUDITED_DISCLOSURE';
          headline = d >= 10
            ? `${candidate.symbol} Consensus EPS revisions upward by +14.2% for next quarter.`
            : `${candidate.symbol} Conference call sentiment baseline.`;
        } else if (cIdx === 3) {
          sourceTier = 'SOCIAL_UNVERIFIED';
          headline = d === 12
            ? `Social volume explosion: 18,400 mentions with 84% bullish keywords across FinTwit & Crypto.`
            : `Retail social sentiment neutral with normal engagement levels.`;
          if (d === 12) isClusterPeak = true;
        }

        if (d === 11 && cIdx === 0) isClusterPeak = true;

        points.push({
          dayIndex: d,
          dayLabel,
          channelIndex: cIdx,
          channelName,
          sentiment: +rawSentiment.toFixed(2),
          newsCount: count,
          headlineSummary: headline,
          sourceTier,
          isClusterPeak,
        });
      });
    }

    return points;
  }, [candidate.symbol]);

  // D3 Heatmap Rendering
  useEffect(() => {
    if (!svgRef.current) return;

    const days = 14;
    const channels = CHANNELS.length;

    const margin = { top: 35, right: 20, bottom: 45, left: 130 };
    const cellWidth = 36;
    const cellHeight = 28;
    const width = cellWidth * days + margin.left + margin.right;
    const height = cellHeight * channels + margin.top + margin.bottom;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    svg
      .attr('width', '100%')
      .attr('viewBox', `0 0 ${width} ${height}`);

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    // D3 Scales
    const xScale = d3.scaleLinear().domain([0, days - 1]).range([0, cellWidth * (days - 1)]);
    const yScale = d3.scaleLinear().domain([0, channels - 1]).range([0, cellHeight * (channels - 1)]);

    // Color Scale: Deep Red (-1.0) -> Dark Zinc (0.0) -> Vivid Emerald / Cyan (+1.0)
    const colorScale = d3.scaleLinear<string>()
      .domain([-1.0, -0.3, 0.0, 0.3, 1.0])
      .range(['#ef4444', '#b91c1c', '#18181b', '#047857', '#10b981']);

    // Draw Heatmap Cells
    const cellGroup = g.selectAll('.heat-cell')
      .data(heatmapData)
      .enter()
      .append('g')
      .attr('class', 'heat-cell')
      .attr('transform', d => `translate(${xScale(d.dayIndex)},${yScale(d.channelIndex)})`)
      .style('cursor', 'pointer');

    // Rectangle block
    cellGroup.append('rect')
      .attr('x', -cellWidth / 2 + 2)
      .attr('y', -cellHeight / 2 + 2)
      .attr('width', cellWidth - 4)
      .attr('height', cellHeight - 4)
      .attr('rx', 3)
      .attr('fill', d => colorScale(d.sentiment))
      .attr('stroke', d => (d.isClusterPeak ? '#fbbf24' : '#27272a'))
      .attr('stroke-width', d => (d.isClusterPeak ? 2 : 0.6))
      .attr('opacity', 0.88)
      .on('mouseenter', function (_event, d) {
        d3.select(this).attr('stroke', '#38bdf8').attr('stroke-width', 2).attr('opacity', 1.0);
        setHoveredPoint(d);
      })
      .on('mouseleave', function (_event, d) {
        d3.select(this)
          .attr('stroke', d.isClusterPeak ? '#fbbf24' : '#27272a')
          .attr('stroke-width', d.isClusterPeak ? 2 : 0.6)
          .attr('opacity', 0.88);
        setHoveredPoint(null);
      })
      .on('click', (_event, d) => {
        setSelectedPoint(d);
      });

    // Count dots or text inside cells
    cellGroup.append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', '.35em')
      .attr('font-size', '9px')
      .attr('font-family', 'ui-monospace, monospace')
      .attr('fill', d => (Math.abs(d.sentiment) > 0.3 ? '#ffffff' : '#71717a'))
      .text(d => d.newsCount);

    // Left Y-Axis channel labels
    const yAxis = g.append('g').attr('class', 'y-axis');
    yAxis.selectAll('.y-channel-label')
      .data(CHANNELS)
      .enter()
      .append('text')
      .attr('class', 'y-channel-label')
      .attr('x', -cellWidth / 2 - 8)
      .attr('y', (_d, i) => yScale(i))
      .attr('dy', '.35em')
      .attr('text-anchor', 'end')
      .attr('font-size', '10px')
      .attr('font-family', 'ui-monospace, monospace')
      .attr('fill', '#a1a1aa')
      .text(d => d);

    // Bottom X-Axis day labels
    const uniqueDays = Array.from(new Set(heatmapData.map(d => d.dayLabel)));
    const xAxis = g.append('g').attr('class', 'x-axis');
    xAxis.selectAll('.x-day-label')
      .data(uniqueDays)
      .enter()
      .append('text')
      .attr('class', 'x-day-label')
      .attr('x', (_d, i) => xScale(i))
      .attr('y', cellHeight * (channels - 0.5) + 14)
      .attr('text-anchor', 'middle')
      .attr('font-size', '9px')
      .attr('font-family', 'ui-monospace, monospace')
      .attr('fill', '#71717a')
      .text(d => d);

  }, [heatmapData]);

  // Active or hovered point
  const activeFocus = hoveredPoint || selectedPoint || heatmapData.find(d => d.isClusterPeak) || heatmapData[0];

  return (
    <div className="p-4 bg-zinc-900 border border-zinc-800 rounded-xl space-y-4 font-mono text-xs">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-800 font-bold uppercase flex items-center gap-1.5">
              <Sparkles className="w-3 h-3 text-emerald-400" />
              <span>D3 News &amp; Social Sentiment Density Heatmap</span>
            </span>
            <span className="text-zinc-500 text-[10px]">14-Day Timeline &bull; Multi-Channel Clustering</span>
          </div>
          <h3 className="text-sm font-bold text-white mt-1">
            Chronological Catalyst Density &amp; News Momentum Bursts
          </h3>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-2 text-[10px] text-zinc-400">
          <span className="text-red-400">Negative (-1.0)</span>
          <div className="w-20 h-2 rounded bg-gradient-to-r from-red-500 via-zinc-800 to-emerald-500"></div>
          <span className="text-emerald-400">Bullish (+1.0)</span>
        </div>
      </div>

      {/* D3 Heatmap Canvas */}
      <div className="overflow-x-auto bg-zinc-950/80 rounded border border-zinc-800/80 p-2">
        <svg ref={svgRef} className="w-full min-w-[620px]" />
      </div>

      {/* Cluster Callout & Tooltip HUD */}
      {activeFocus && (
        <div className="p-3 bg-zinc-950 border border-zinc-800 rounded-lg space-y-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-800/80 pb-2">
            <div className="flex items-center gap-2">
              <span className="text-white font-bold text-sm">{activeFocus.channelName}</span>
              <span className="text-zinc-500 text-[11px] flex items-center gap-1">
                <Calendar className="w-3 h-3 text-zinc-500" />
                {activeFocus.dayLabel}
              </span>
              {activeFocus.isClusterPeak && (
                <span className="px-1.5 py-0.5 rounded text-[9px] bg-amber-950 border border-amber-600 text-amber-300 font-bold animate-pulse">
                  MOMENTUM CLUSTER PEAK
                </span>
              )}
            </div>

            <div className="flex items-center gap-3">
              <span className="text-zinc-400 text-[11px]">
                Volume: <strong className="text-white">{activeFocus.newsCount} articles / feeds</strong>
              </span>
              <span className="text-zinc-400 text-[11px]">
                Net Sentiment:{' '}
                <strong className={activeFocus.sentiment >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                  {activeFocus.sentiment >= 0 ? '+' : ''}{activeFocus.sentiment.toFixed(2)}
                </strong>
              </span>
            </div>
          </div>

          <div className="flex items-start gap-2 pt-0.5">
            <MessageSquare className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
            <p className="text-zinc-300 text-[11px] leading-relaxed">
              {activeFocus.headlineSummary}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
