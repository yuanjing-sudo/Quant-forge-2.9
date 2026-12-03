/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  ChevronRight,
  ChevronDown,
  Layers,
  Search,
  PenTool,
  ArrowLeft,
  ArrowRight,
  History,
  Bookmark,
  Copy,
  Check,
  Calculator,
  Cpu,
  ShieldAlert,
  TrendingUp,
  Trash2,
} from 'lucide-react';
import { OpportunityCandidate, MacroRegimeState } from '../types/market.ts';
import { QUANT_SUITE_TOOLS, QuantToolMeta, QuantDeskId } from './QuantResearchSuiteView.tsx';

export interface BreadcrumbHistoryEntry {
  tab: string;
  symbol: string;
  quantToolId?: string;
  label: string;
  timestamp: number;
}

interface PinnedBreadcrumbBookmark {
  id: string;
  tab: string;
  symbol: string;
  quantToolId?: string;
  label: string;
  savedAt: string;
}

interface BreadcrumbsProps {
  candidate: OpportunityCandidate;
  allCandidates?: OpportunityCandidate[];
  activeTab: string;
  regime?: MacroRegimeState;
  activeQuantTool?: QuantToolMeta;
  historyStack?: BreadcrumbHistoryEntry[];
  historyCursor?: number;
  onNavigateToTab: (tab: string) => void;
  onSelectCandidate?: (candidate: OpportunityCandidate) => void;
  onSelectQuantTool?: (tool: QuantToolMeta) => void;
  onNavigateBack?: () => void;
  onNavigateForward?: () => void;
  onOpenCommandPalette?: () => void;
  onOpenCustomSearch: () => void;
  onOpenStudio: () => void;
}

type PopoverKey =
  | null
  | 'regime'
  | 'assetClass'
  | 'instrument'
  | 'setup'
  | 'workspace'
  | 'subdesk'
  | 'microfocus'
  | 'history'
  | 'bookmarks';

interface WorkspaceGroup {
  category: string;
  items: Array<{ id: string; num: string; label: string; subDesk: string; microFocus: string[] }>;
}

const WORKSPACE_GROUPS: WorkspaceGroup[] = [
  {
    category: 'Pipeline & Vetting',
    items: [
      {
        id: 'pipeline',
        num: '01',
        label: 'Pipeline & Funnel (Stage A-D)',
        subDesk: 'Universe Funnel',
        microFocus: ['348,520 Asset Scan', 'Stage A-D Gate Attrition', 'Deduplication Funnel'],
      },
      {
        id: 'queue',
        num: '02',
        label: 'Opportunity Queue',
        subDesk: 'Watchlist & Compare Grid',
        microFocus: ['Pinned Priority Watchlist', 'Side-by-Side Comparison', 'Min Net R:R Filter & CSV Export'],
      },
      {
        id: 'vetting',
        num: '03',
        label: 'Multi-Stage Vetting Audit',
        subDesk: 'Gate Compliance',
        microFocus: ['Liquidity & Spread Checks', 'Statistical t-Stat Proof', 'Hard Supply/Event Veto'],
      },
      {
        id: 'monitor',
        num: '15',
        label: 'Live Monitor & Decision Log',
        subDesk: 'Alerts & Tax Lot Desk',
        microFocus: ['Custom Price/RVOL Triggers', 'Tax-Lot Harvest & Wash-Sale', 'Committee Decision Ledger'],
      },
    ],
  },
  {
    category: 'Alpha & Quant Engines',
    items: [
      {
        id: 'ensemble',
        num: '04',
        label: 'Ensemble & Uncertainty',
        subDesk: 'Bayesian Alpha Blend',
        microFocus: ['Merton / GARCH / PatchTST', 'Calibration & Dispersion Cone'],
      },
      {
        id: 'models',
        num: '05',
        label: '32 Frontier Model Registry',
        subDesk: 'Neural & Stat Suite',
        microFocus: ['TimesFM & PatchTST Transformers', 'HMM & Hawkes Jump Processes'],
      },
      {
        id: 'backtest',
        num: '12',
        label: 'Walk-Forward Backtesting',
        subDesk: 'Bootstrap & Slippage Lab',
        microFocus: ['Monthly Return Heatmap', 'Rolling Sharpe Stability', 'Monte Carlo Bootstrap Cone', 'Slippage Break-Even Frontier'],
      },
      {
        id: 'quant-lab',
        num: '18',
        label: 'Quant Research Suite (20 Tools)',
        subDesk: 'Desk A · Derivatives & Vol',
        microFocus: ['Black-Scholes Greeks', 'SABR Smile', 'Avellaneda-Stoikov', 'Kalman 1D & VaR'],
      },
    ],
  },
  {
    category: 'Technical, Sim & Catalysts',
    items: [
      {
        id: 'technical',
        num: '06',
        label: 'Technical & Squeeze',
        subDesk: 'Fib, Pivots & Position Sizer',
        microFocus: ['Auto Fibonacci Retracements', 'Session Pivot Ladder', 'ATR Chandelier Stop', 'Fixed-Fractional Unit Sizer'],
      },
      {
        id: 'studio',
        num: '07',
        label: 'Chart Studio & Drawing Lab',
        subDesk: 'Interactive Canvas',
        microFocus: ['Harmonic & Fib Annotations', 'Order Flow & CVD Overlay'],
      },
      {
        id: 'simulator',
        num: '08',
        label: 'Trade Execution Simulator',
        subDesk: 'Monte Carlo Paths',
        microFocus: ['Almgren-Chriss Market Impact', 'Kelly Fraction & Liquidation'],
      },
      {
        id: 'catalysts',
        num: '10',
        label: 'Catalysts & Sentiment Heatmap',
        subDesk: 'D3 Density & SEC Watchdog',
        microFocus: ['D3 Sentiment Momentum Cluster', 'SEC & Regulatory Watchdog'],
      },
    ],
  },
  {
    category: 'Risk, Macro & Governance',
    items: [
      {
        id: 'correlation',
        num: '09',
        label: 'D3 Correlation Matrix',
        subDesk: 'Cluster Eigenvalues',
        microFocus: ['Cross-Asset Rolling Beta', 'Diversification Heat Matrix'],
      },
      {
        id: 'risk',
        num: '11',
        label: 'Risk, Reward & Quality Evaluator',
        subDesk: 'Stress, Collar & Ruin',
        microFocus: ['Volatility Stress Sensitivity', 'Tail-Hedge Index Collar', 'Drawdown Ruin Matrix'],
      },
      {
        id: 'regime',
        num: '13',
        label: 'Market Regime & Breadth',
        subDesk: 'Yield Curve & Rotation',
        microFocus: ['US Treasury Curve & Probit', 'Cross-Asset Rotation Quadrant'],
      },
      {
        id: 'analyst',
        num: '14',
        label: 'Adversarial AI Analyst',
        subDesk: 'Red-Team Bear Audit',
        microFocus: ['Bull vs Bear Contradictions', 'Historical Analogue Audit'],
      },
      {
        id: 'macro-terminal',
        num: '16',
        label: 'Multi-Asset Macro Terminal',
        subDesk: 'Global Indices & TVL',
        microFocus: ['Crypto TVL & Dominance', 'F&G, Commodities & Leaderboard'],
      },
      {
        id: 'vault',
        num: '17',
        label: 'Strategy Vault & Version Control',
        subDesk: 'SemVer & Weight Diff',
        microFocus: ['Ensemble Weight Versioning', 'Commit History & Rollback'],
      },
    ],
  },
];

const TAB_META_MAP: Record<
  string,
  { category: string; label: string; subDesk: string; microFocus: string[] }
> = {};
WORKSPACE_GROUPS.forEach((grp) => {
  grp.items.forEach((item) => {
    TAB_META_MAP[item.id] = {
      category: grp.category,
      label: item.label,
      subDesk: item.subDesk,
      microFocus: item.microFocus,
    };
  });
});

export const Breadcrumbs: React.FC<BreadcrumbsProps> = ({
  candidate,
  allCandidates = [],
  activeTab,
  regime,
  activeQuantTool = QUANT_SUITE_TOOLS[0],
  historyStack = [],
  historyCursor,
  onNavigateToTab,
  onSelectCandidate,
  onSelectQuantTool,
  onNavigateBack,
  onNavigateForward,
  onOpenCommandPalette,
  onOpenCustomSearch,
  onOpenStudio,
}) => {
  const [openPopover, setOpenPopover] = useState<PopoverKey>(null);
  const [assetFilterQuery, setAssetFilterQuery] = useState('');
  const [classFilter, setClassFilter] = useState<string>(candidate.assetClass);
  const [copiedPath, setCopiedPath] = useState(false);
  const [selectedMicroFocus, setSelectedMicroFocus] = useState<string>('');
  const [bookmarks, setBookmarks] = useState<PinnedBreadcrumbBookmark[]>(() => {
    try {
      const saved = localStorage.getItem('quantforge_breadcrumb_bookmarks_v1');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setClassFilter(candidate.assetClass);
  }, [candidate.assetClass]);

  useEffect(() => {
    const meta = TAB_META_MAP[activeTab];
    if (meta && meta.microFocus.length > 0) {
      setSelectedMicroFocus(meta.microFocus[0]);
    }
  }, [activeTab]);

  useEffect(() => {
    try {
      localStorage.setItem('quantforge_breadcrumb_bookmarks_v1', JSON.stringify(bookmarks));
    } catch {
      // ignore storage errors
    }
  }, [bookmarks]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpenPopover(null);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenPopover(null);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const togglePopover = (key: PopoverKey) => {
    setOpenPopover((prev) => (prev === key ? null : key));
  };

  const tabMeta = TAB_META_MAP[activeTab] || {
    category: 'Workspace',
    label: activeTab,
    subDesk: 'Active Module',
    microFocus: ['Primary Panel'],
  };

  const deskLabelMap: Record<QuantDeskId, string> = {
    derivatives: 'Desk A · Derivatives & Vol',
    execution: 'Desk B · Portfolio & Execution',
    econometrics: 'Desk C · Stat-Arb & Factors',
    risk_fixed: 'Desk D · Fixed Income & Tail Risk',
  };

  // Level 7 & Level 8 labels
  const level7Label =
    activeTab === 'quant-lab'
      ? deskLabelMap[activeQuantTool.desk]
      : tabMeta.subDesk;

  const level8Label =
    activeTab === 'quant-lab'
      ? `${activeQuantTool.number}. ${activeQuantTool.name}`
      : selectedMicroFocus || tabMeta.microFocus[0];

  const regimeShort = regime?.regimeName ? regime.regimeName.split(':')[0] : 'Regime 2';
  const fearGreedVal = regime?.cryptoFearGreedIndex ?? 28;

  const filteredInstruments = allCandidates.filter((c) => {
    if (!assetFilterQuery.trim()) return true;
    const q = assetFilterQuery.toLowerCase();
    return c.symbol.toLowerCase().includes(q) || c.name.toLowerCase().includes(q);
  });

  const classCandidates = allCandidates.filter((c) => c.assetClass === classFilter);

  const cursorIdx = historyCursor !== undefined ? historyCursor : historyStack.length - 1;
  const canGoBack = cursorIdx > 0;
  const canGoForward = cursorIdx < historyStack.length - 1;

  const currentBookmarkKey = `${activeTab}:${candidate.symbol}:${activeTab === 'quant-lab' ? activeQuantTool.id : ''}`;
  const isCurrentBookmarked = bookmarks.some((b) => b.id === currentBookmarkKey);

  const toggleCurrentBookmark = () => {
    if (isCurrentBookmarked) {
      setBookmarks((prev) => prev.filter((b) => b.id !== currentBookmarkKey));
      return;
    }
    const nextBm: PinnedBreadcrumbBookmark = {
      id: currentBookmarkKey,
      tab: activeTab,
      symbol: candidate.symbol,
      quantToolId: activeTab === 'quant-lab' ? activeQuantTool.id : undefined,
      label: `${candidate.symbol} · ${tabMeta.label}${activeTab === 'quant-lab' ? ` · ${activeQuantTool.name}` : ''}`,
      savedAt: new Date().toLocaleTimeString(),
    };
    setBookmarks((prev) => [nextBm, ...prev.slice(0, 14)]);
  };

  const handleCopyBreadcrumbPath = () => {
    const pathString = [
      'QuantForge',
      `${regimeShort} (F&G ${fearGreedVal})`,
      candidate.assetClass,
      `${candidate.symbol} ($${candidate.currentPrice.toLocaleString()})`,
      `${candidate.setupType.replace(/_/g, ' ')} [${candidate.primaryTimeframe}]`,
      `${tabMeta.category} / ${tabMeta.label}`,
      level7Label,
      level8Label,
    ].join(' / ');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(pathString).catch(() => {});
    }
    setCopiedPath(true);
    setTimeout(() => setCopiedPath(false), 1800);
  };

  return (
    <div
      ref={containerRef}
      className="bg-slate-900/80 border-b border-slate-800/90 px-4 py-2 text-xs font-mono relative z-30"
    >
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
        {/* Left: History Back/Forward + Bookmarks + 8-Level Deep Interactive Hierarchy */}
        <div className="flex items-center gap-1 flex-wrap text-slate-400">
          {/* History Back / Forward / Trail / Bookmarks */}
          <div className="flex items-center mr-1 border-r border-slate-800 pr-2 gap-0.5 relative">
            {onNavigateBack && (
              <button
                type="button"
                onClick={onNavigateBack}
                disabled={!canGoBack}
                className={`p-1 rounded transition ${
                  !canGoBack
                    ? 'text-slate-700 cursor-not-allowed'
                    : 'text-slate-300 hover:text-cyan-300 hover:bg-slate-800/70'
                }`}
                title="Back in Workspace History"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
            )}

            {onNavigateForward && (
              <button
                type="button"
                onClick={onNavigateForward}
                disabled={!canGoForward}
                className={`p-1 rounded transition ${
                  !canGoForward
                    ? 'text-slate-700 cursor-not-allowed'
                    : 'text-slate-300 hover:text-cyan-300 hover:bg-slate-800/70'
                }`}
                title="Forward in Workspace History"
              >
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              type="button"
              onClick={() => togglePopover('history')}
              className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] transition ${
                openPopover === 'history'
                  ? 'bg-slate-800 text-cyan-300'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
              title="Session Breadcrumb History Trail"
            >
              <History className="w-3 h-3" />
              <span className="tabular-nums">{historyStack.length}</span>
            </button>

            <button
              type="button"
              onClick={() => togglePopover('bookmarks')}
              className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] transition ${
                openPopover === 'bookmarks'
                  ? 'bg-slate-800 text-amber-300'
                  : bookmarks.length > 0
                  ? 'text-amber-300 hover:bg-slate-800/60'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
              title="Saved Deep Context Bookmarks"
            >
              <Bookmark className={`w-3 h-3 ${isCurrentBookmarked ? 'fill-amber-400 text-amber-400' : ''}`} />
              <span className="tabular-nums">{bookmarks.length}</span>
            </button>

            {openPopover === 'history' && (
              <div className="absolute left-0 top-full mt-2 w-80 bg-slate-950 border border-slate-700 rounded-md shadow-2xl p-2.5 z-50">
                <div className="text-[10px] uppercase tracking-wider text-slate-500 px-2 py-1 border-b border-slate-800 mb-1">
                  Session Breadcrumb Trail ({historyStack.length})
                </div>
                <div className="max-h-60 overflow-y-auto space-y-0.5">
                  {[...historyStack].reverse().slice(0, 14).map((entry, idx) => (
                    <button
                      key={`${entry.tab}-${entry.symbol}-${entry.timestamp}-${idx}`}
                      type="button"
                      onClick={() => {
                        const match = allCandidates.find((c) => c.symbol === entry.symbol);
                        if (match && onSelectCandidate) onSelectCandidate(match);
                        if (entry.quantToolId && onSelectQuantTool) {
                          const tool = QUANT_SUITE_TOOLS.find((t) => t.id === entry.quantToolId);
                          if (tool) onSelectQuantTool(tool);
                        }
                        onNavigateToTab(entry.tab);
                        setOpenPopover(null);
                      }}
                      className="w-full text-left px-2 py-1.5 rounded hover:bg-slate-900 flex items-center justify-between text-[11px] transition"
                    >
                      <span className="text-slate-200 truncate">{entry.label}</span>
                      <span className="text-cyan-400 font-bold ml-2 shrink-0">{entry.symbol}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {openPopover === 'bookmarks' && (
              <div className="absolute left-0 top-full mt-2 w-80 bg-slate-950 border border-slate-700 rounded-md shadow-2xl p-2.5 z-50 space-y-2">
                <div className="flex items-center justify-between px-1 pb-1 border-b border-slate-800">
                  <span className="text-[10px] uppercase tracking-wider text-slate-500">
                    Deep Context Bookmarks
                  </span>
                  <button
                    type="button"
                    onClick={toggleCurrentBookmark}
                    className="text-[11px] text-amber-300 hover:text-amber-200 font-semibold"
                  >
                    {isCurrentBookmarked ? 'Unpin Current' : '+ Pin Current State'}
                  </button>
                </div>
                {bookmarks.length === 0 ? (
                  <div className="px-2 py-3 text-[11px] text-slate-500">
                    No bookmarks pinned yet. Pin any Tab + Ticker + Tool state for instant 1-click recall.
                  </div>
                ) : (
                  <div className="max-h-56 overflow-y-auto space-y-1">
                    {bookmarks.map((bm) => (
                      <div
                        key={bm.id}
                        className="flex items-center justify-between gap-1 px-2 py-1.5 rounded hover:bg-slate-900 text-[11px]"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            const match = allCandidates.find((c) => c.symbol === bm.symbol);
                            if (match && onSelectCandidate) onSelectCandidate(match);
                            if (bm.quantToolId && onSelectQuantTool) {
                              const tool = QUANT_SUITE_TOOLS.find((t) => t.id === bm.quantToolId);
                              if (tool) onSelectQuantTool(tool);
                            }
                            onNavigateToTab(bm.tab);
                            setOpenPopover(null);
                          }}
                          className="text-left text-slate-200 hover:text-cyan-300 truncate flex-1"
                        >
                          {bm.label}
                        </button>
                        <button
                          type="button"
                          onClick={() => setBookmarks((prev) => prev.filter((x) => x.id !== bm.id))}
                          className="text-slate-500 hover:text-rose-400 p-0.5"
                          title="Delete bookmark"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Level 1: Desk Root */}
          <button
            type="button"
            onClick={() => {
              onNavigateToTab('pipeline');
              setOpenPopover(null);
            }}
            className="hover:text-cyan-300 text-slate-200 font-semibold flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-slate-800/60 transition whitespace-nowrap"
          >
            <Layers className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span>QuantForge</span>
          </button>

          <ChevronRight className="w-3 h-3 text-slate-600 shrink-0" />

          {/* Level 2: Macro Regime Context */}
          <div className="relative">
            <button
              type="button"
              onClick={() => togglePopover('regime')}
              className={`flex items-center gap-1 px-1.5 py-0.5 rounded transition whitespace-nowrap ${
                openPopover === 'regime'
                  ? 'bg-slate-800 text-cyan-300'
                  : 'text-slate-300 hover:text-cyan-300 hover:bg-slate-800/60'
              }`}
            >
              <span>{regimeShort}</span>
              <span className="text-slate-500">&middot;</span>
              <span className="text-amber-400 tabular-nums">F&amp;G {fearGreedVal}</span>
              <ChevronDown className="w-3 h-3 text-slate-500" />
            </button>

            {openPopover === 'regime' && (
              <div className="absolute left-0 top-full mt-2 w-72 bg-slate-950 border border-slate-700 rounded-md shadow-2xl p-3 z-50 space-y-2.5">
                <div className="text-[10px] uppercase tracking-wider text-slate-500 border-b border-slate-800 pb-1">
                  Macro Environment Context
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <div className="text-slate-500">Regime State</div>
                    <div className="text-cyan-300 font-semibold">{regimeShort}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Confidence</div>
                    <div className="text-slate-100 tabular-nums">{regime?.confidence ?? 78}%</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Crypto F&amp;G</div>
                    <div className="text-amber-400 font-semibold tabular-nums">{fearGreedVal} / 100</div>
                  </div>
                  <div>
                    <div className="text-slate-500">US 10Y Yield</div>
                    <div className="text-slate-100 tabular-nums">{(regime?.us10yYield ?? 4.28).toFixed(2)}%</div>
                  </div>
                </div>
                <div className="pt-1 border-t border-slate-800 flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onNavigateToTab('regime');
                      setOpenPopover(null);
                    }}
                    className="flex-1 py-1.5 rounded bg-slate-900 hover:bg-slate-800 text-cyan-300 border border-slate-700 text-[11px]"
                  >
                    Regime &amp; Curve
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onNavigateToTab('macro-terminal');
                      setOpenPopover(null);
                    }}
                    className="flex-1 py-1.5 rounded bg-slate-900 hover:bg-slate-800 text-emerald-300 border border-slate-700 text-[11px]"
                  >
                    Macro Terminal
                  </button>
                </div>
              </div>
            )}
          </div>

          <ChevronRight className="w-3 h-3 text-slate-600 shrink-0" />

          {/* Level 3: Asset Class Switcher */}
          <div className="relative">
            <button
              type="button"
              onClick={() => togglePopover('assetClass')}
              className={`flex items-center gap-1 px-1.5 py-0.5 rounded transition whitespace-nowrap ${
                openPopover === 'assetClass'
                  ? 'bg-slate-800 text-slate-100'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <span className="uppercase tracking-wider text-[11px]">{candidate.assetClass}</span>
              <ChevronDown className="w-3 h-3 text-slate-500" />
            </button>

            {openPopover === 'assetClass' && (
              <div className="absolute left-0 top-full mt-2 w-72 bg-slate-950 border border-slate-700 rounded-md shadow-2xl p-2.5 z-50 space-y-2">
                <div className="text-[10px] uppercase tracking-wider text-slate-500 px-1">
                  Switch Asset Class Universe
                </div>
                <div className="flex gap-1">
                  {(['EQUITY', 'CRYPTO', 'COMMODITY', 'FOREX'] as const).map((cls) => (
                    <button
                      key={cls}
                      type="button"
                      onClick={() => setClassFilter(cls)}
                      className={`flex-1 py-1 text-[10px] rounded border transition ${
                        classFilter === cls
                          ? 'bg-cyan-950 text-cyan-300 border-cyan-700 font-bold'
                          : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                      }`}
                    >
                      {cls}
                    </button>
                  ))}
                </div>
                <div className="max-h-48 overflow-y-auto space-y-0.5 pt-1 border-t border-slate-800">
                  {classCandidates.length === 0 ? (
                    <div className="text-[11px] text-slate-500 px-2 py-2">
                      No pre-loaded {classFilter} items. Use Scan Custom Ticker to analyze any asset.
                    </div>
                  ) : (
                    classCandidates.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onSelectCandidate?.(item);
                          setOpenPopover(null);
                        }}
                        className={`w-full text-left px-2 py-1.5 rounded flex items-center justify-between text-[11px] transition ${
                          item.symbol === candidate.symbol
                            ? 'bg-cyan-950/60 text-cyan-300'
                            : 'hover:bg-slate-900 text-slate-300'
                        }`}
                      >
                        <span className="font-bold">{item.symbol}</span>
                        <span className="text-slate-400 truncate mx-2 flex-1">{item.name}</span>
                        <span className="tabular-nums text-emerald-400">
                          ${item.currentPrice.toLocaleString()}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          <ChevronRight className="w-3 h-3 text-slate-600 shrink-0" />

          {/* Level 4: Instrument Quick-Jump Switcher */}
          <div className="relative">
            <button
              type="button"
              onClick={() => togglePopover('instrument')}
              className={`flex items-center gap-1 px-1.5 py-0.5 rounded font-bold transition whitespace-nowrap ${
                openPopover === 'instrument'
                  ? 'bg-slate-800 text-cyan-300'
                  : 'text-white hover:text-cyan-300 hover:bg-slate-800/60'
              }`}
            >
              <span>{candidate.symbol}</span>
              <span className="text-[11px] text-slate-400 font-normal tabular-nums">
                ${candidate.currentPrice.toLocaleString()}
              </span>
              <ChevronDown className="w-3 h-3 text-slate-500" />
            </button>

            {openPopover === 'instrument' && (
              <div className="absolute left-0 top-full mt-2 w-80 bg-slate-950 border border-slate-700 rounded-md shadow-2xl p-2.5 z-50 space-y-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={assetFilterQuery}
                    onChange={(e) => setAssetFilterQuery(e.target.value)}
                    placeholder="Jump to instrument in deck..."
                    className="w-full pl-8 pr-2 py-1.5 bg-slate-900 border border-slate-800 rounded text-[11px] text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                    autoFocus
                  />
                </div>
                <div className="max-h-56 overflow-y-auto space-y-0.5">
                  {filteredInstruments.slice(0, 15).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelectCandidate?.(item);
                        setOpenPopover(null);
                      }}
                      className={`w-full text-left px-2 py-1.5 rounded flex items-center justify-between text-[11px] transition ${
                        item.symbol === candidate.symbol
                          ? 'bg-cyan-950/70 text-cyan-300 border border-cyan-800/60'
                          : 'hover:bg-slate-900 text-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate">
                        <span className="font-bold text-white w-12 shrink-0">{item.symbol}</span>
                        <span className="text-slate-400 truncate">{item.name}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 tabular-nums">
                        <span className="text-slate-200">${item.currentPrice.toLocaleString()}</span>
                        <span className={item.change24h >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                          {item.change24h >= 0 ? '+' : ''}
                          {item.change24h.toFixed(1)}%
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setOpenPopover(null);
                    onOpenCustomSearch();
                  }}
                  className="w-full py-1.5 rounded bg-cyan-950/70 hover:bg-cyan-900 text-cyan-300 border border-cyan-800/70 text-[11px] font-semibold"
                >
                  + Scan Custom Ticker with AI
                </button>
              </div>
            )}
          </div>

          <ChevronRight className="w-3 h-3 text-slate-600 shrink-0" />

          {/* Level 5: Setup & Timeframe Context */}
          <div className="relative">
            <button
              type="button"
              onClick={() => togglePopover('setup')}
              className={`flex items-center gap-1 px-1.5 py-0.5 rounded transition whitespace-nowrap ${
                openPopover === 'setup'
                  ? 'bg-slate-800 text-cyan-300'
                  : 'text-cyan-300 hover:bg-slate-800/60'
              }`}
            >
              <span className="truncate max-w-[140px]">
                {candidate.setupType.replace(/_/g, ' ')}
              </span>
              <span className="text-slate-500">[{candidate.primaryTimeframe}]</span>
              <ChevronDown className="w-3 h-3 text-slate-500" />
            </button>

            {openPopover === 'setup' && (
              <div className="absolute left-0 top-full mt-2 w-80 bg-slate-950 border border-slate-700 rounded-md shadow-2xl p-3 z-50 space-y-2.5">
                <div className="text-[10px] uppercase tracking-wider text-slate-500 border-b border-slate-800 pb-1">
                  Setup Micro-Structure &amp; Multi-TF Concordance
                </div>
                <div className="grid grid-cols-3 gap-2 text-[11px]">
                  <div>
                    <div className="text-slate-500">Quality</div>
                    <div className="text-emerald-400 font-bold tabular-nums">
                      {candidate.tradeQuality.tradeQualityScore.toFixed(1)}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">RVOL</div>
                    <div className="text-slate-100 tabular-nums">
                      {candidate.relativeVolume.toFixed(2)}x
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Net R:R</div>
                    <div className="text-cyan-300 tabular-nums">
                      {candidate.netRewardToRiskRatio.toFixed(2)}R
                    </div>
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="text-[10px] text-slate-500 uppercase">Timeframe Concordance</div>
                  <div className="grid grid-cols-5 gap-1 text-[10px] text-center">
                    {Object.entries(candidate.technical.timeframeConcordance).map(([tf, aligned]) => (
                      <div key={tf} className="bg-slate-900 border border-slate-800 rounded py-1">
                        <div className="text-slate-400">{tf}</div>
                        <div className={aligned ? 'text-emerald-400 font-bold' : 'text-slate-500'}>
                          {aligned ? 'ALIGN' : 'MIX'}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex gap-2 pt-1 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      onNavigateToTab('technical');
                      setOpenPopover(null);
                    }}
                    className="flex-1 py-1.5 rounded bg-slate-900 hover:bg-slate-800 text-cyan-300 border border-slate-700 text-[11px]"
                  >
                    Fib &amp; Pivots
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onNavigateToTab('vetting');
                      setOpenPopover(null);
                    }}
                    className="flex-1 py-1.5 rounded bg-slate-900 hover:bg-slate-800 text-amber-300 border border-slate-700 text-[11px]"
                  >
                    Vetting Gates
                  </button>
                </div>
              </div>
            )}
          </div>

          <ChevronRight className="w-3 h-3 text-slate-600 shrink-0" />

          {/* Level 6: Workspace Domain / Active Tab Mega-Menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => togglePopover('workspace')}
              className={`flex items-center gap-1 px-1.5 py-0.5 rounded font-semibold transition whitespace-nowrap ${
                openPopover === 'workspace'
                  ? 'bg-slate-800 text-emerald-300'
                  : 'text-emerald-400 hover:bg-slate-800/60'
              }`}
            >
              <span className="truncate max-w-[180px]">{tabMeta.label}</span>
              <ChevronDown className="w-3 h-3 text-slate-500" />
            </button>

            {openPopover === 'workspace' && (
              <div className="absolute left-0 lg:left-auto lg:right-0 top-full mt-2 w-[560px] max-w-[92vw] bg-slate-950 border border-slate-700 rounded-md shadow-2xl p-3 z-50">
                <div className="text-[10px] uppercase tracking-wider text-slate-500 pb-2 mb-2 border-b border-slate-800">
                  Jump to Any Institutional Workspace (18 Modules)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-80 overflow-y-auto">
                  {WORKSPACE_GROUPS.map((grp) => (
                    <div key={grp.category} className="space-y-1">
                      <div className="text-[10px] uppercase tracking-wider text-cyan-400 font-bold px-1.5">
                        {grp.category}
                      </div>
                      {grp.items.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            onNavigateToTab(item.id);
                            setOpenPopover(null);
                          }}
                          className={`w-full text-left px-2 py-1.5 rounded text-[11px] flex items-center gap-2 transition ${
                            activeTab === item.id
                              ? 'bg-cyan-950/70 text-cyan-300 border border-cyan-800/60 font-semibold'
                              : 'hover:bg-slate-900 text-slate-300'
                          }`}
                        >
                          <span className="text-slate-500 tabular-nums w-4">{item.num}</span>
                          <span className="truncate">{item.label}</span>
                        </button>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <ChevronRight className="w-3 h-3 text-slate-600 shrink-0" />

          {/* Level 7: Sub-Desk / Specialized Layer */}
          <div className="relative">
            <button
              type="button"
              onClick={() => togglePopover('subdesk')}
              className={`flex items-center gap-1 px-1.5 py-0.5 rounded transition whitespace-nowrap ${
                openPopover === 'subdesk'
                  ? 'bg-slate-800 text-purple-300'
                  : 'text-purple-300 hover:text-purple-200 hover:bg-slate-800/60'
              }`}
            >
              <span className="truncate max-w-[165px]">{level7Label}</span>
              <ChevronDown className="w-3 h-3 text-slate-500" />
            </button>

            {openPopover === 'subdesk' && (
              <div className="absolute right-0 top-full mt-2 w-72 bg-slate-950 border border-slate-700 rounded-md shadow-2xl p-2.5 z-50 space-y-1.5">
                <div className="text-[10px] uppercase tracking-wider text-slate-500 px-1 border-b border-slate-800 pb-1">
                  {activeTab === 'quant-lab' ? 'Switch Quantitative Desk' : 'Switch Companion Analytical Desk'}
                </div>
                {activeTab === 'quant-lab' ? (
                  (['derivatives', 'execution', 'econometrics', 'risk_fixed'] as const).map((desk) => {
                    const firstTool = QUANT_SUITE_TOOLS.find((t) => t.desk === desk)!;
                    return (
                      <button
                        key={desk}
                        type="button"
                        onClick={() => {
                          onSelectQuantTool?.(firstTool);
                          setOpenPopover(null);
                        }}
                        className={`w-full text-left px-2 py-1.5 rounded text-[11px] transition ${
                          activeQuantTool.desk === desk
                            ? 'bg-purple-950/70 text-purple-200 border border-purple-700/60 font-semibold'
                            : 'hover:bg-slate-900 text-slate-300'
                        }`}
                      >
                        {deskLabelMap[desk]}
                      </button>
                    );
                  })
                ) : (
                  <>
                    {[
                      { tab: 'technical', label: 'Fib, Pivots & Chandelier Sizer' },
                      { tab: 'backtest', label: 'Monthly Heatmap & Bootstrap Cone' },
                      { tab: 'risk', label: 'Stress Sensitivity, Collar & Ruin' },
                      { tab: 'regime', label: 'Yield Curve & Cross-Asset Rotation' },
                      { tab: 'monitor', label: 'Trigger Alerts & Tax-Lot Drag' },
                      { tab: 'quant-lab', label: '20-Tool Quant Research Suite' },
                    ].map((s) => (
                      <button
                        key={s.tab}
                        type="button"
                        onClick={() => {
                          onNavigateToTab(s.tab);
                          setOpenPopover(null);
                        }}
                        className={`w-full text-left px-2 py-1.5 rounded text-[11px] transition ${
                          activeTab === s.tab
                            ? 'bg-purple-950/70 text-purple-200 border border-purple-700/60'
                            : 'hover:bg-slate-900 text-slate-300'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </>
                )}
              </div>
            )}
          </div>

          <ChevronRight className="w-3 h-3 text-slate-600 shrink-0" />

          {/* Level 8: Micro-Focus / Active Instrument Function */}
          <div className="relative">
            <button
              type="button"
              onClick={() => togglePopover('microfocus')}
              className={`flex items-center gap-1 px-1.5 py-0.5 rounded transition whitespace-nowrap ${
                openPopover === 'microfocus'
                  ? 'bg-slate-800 text-indigo-300'
                  : 'text-indigo-300 hover:text-indigo-200 hover:bg-slate-800/60'
              }`}
            >
              <span className="truncate max-w-[180px]">{level8Label}</span>
              <ChevronDown className="w-3 h-3 text-slate-500" />
            </button>

            {openPopover === 'microfocus' && (
              <div className="absolute right-0 top-full mt-2 w-80 bg-slate-950 border border-slate-700 rounded-md shadow-2xl p-2.5 z-50 space-y-2">
                {activeTab === 'quant-lab' ? (
                  <>
                    <div className="text-[10px] uppercase tracking-wider text-slate-500 px-1 border-b border-slate-800 pb-1">
                      Select Tool Inside {deskLabelMap[activeQuantTool.desk]}
                    </div>
                    <div className="max-h-72 overflow-y-auto space-y-1">
                      {QUANT_SUITE_TOOLS.filter((t) => t.desk === activeQuantTool.desk).map((tool) => (
                        <button
                          key={tool.id}
                          type="button"
                          onClick={() => {
                            onSelectQuantTool?.(tool);
                            setOpenPopover(null);
                          }}
                          className={`w-full text-left px-2 py-1.5 rounded text-[11px] flex items-center gap-2 transition ${
                            activeQuantTool.id === tool.id
                              ? 'bg-indigo-950/70 text-indigo-200 border border-indigo-700/60 font-semibold'
                              : 'hover:bg-slate-900 text-slate-300'
                          }`}
                        >
                          <span className="text-slate-500 tabular-nums">{tool.number}</span>
                          <span className="truncate">{tool.name}</span>
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="text-[10px] uppercase tracking-wider text-slate-500 px-1 border-b border-slate-800 pb-1">
                      Active Sub-Features in {tabMeta.label}
                    </div>
                    <div className="space-y-1">
                      {tabMeta.microFocus.map((mf) => (
                        <button
                          key={mf}
                          type="button"
                          onClick={() => {
                            setSelectedMicroFocus(mf);
                            setOpenPopover(null);
                          }}
                          className={`w-full text-left px-2 py-1.5 rounded text-[11px] transition ${
                            level8Label === mf
                              ? 'bg-indigo-950/70 text-indigo-200 border border-indigo-700/60 font-semibold'
                              : 'hover:bg-slate-900 text-slate-300'
                          }`}
                        >
                          {mf}
                        </button>
                      ))}
                    </div>
                    <div className="pt-1 border-t border-slate-800 space-y-1">
                      <button
                        type="button"
                        onClick={() => {
                          onNavigateToTab('quant-lab');
                          setOpenPopover(null);
                        }}
                        className="w-full text-left px-2 py-1.5 rounded bg-slate-900 hover:bg-slate-800 text-indigo-300 text-[11px] flex items-center gap-2"
                      >
                        <Calculator className="w-3.5 h-3.5" />
                        <span>Jump to 20-Tool Quant Research Suite</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onNavigateToTab('models');
                          setOpenPopover(null);
                        }}
                        className="w-full text-left px-2 py-1.5 rounded bg-slate-900 hover:bg-slate-800 text-purple-300 text-[11px] flex items-center gap-2"
                      >
                        <Cpu className="w-3.5 h-3.5" />
                        <span>Inspect 32 Frontier Models</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onNavigateToTab('catalysts');
                          setOpenPopover(null);
                        }}
                        className="w-full text-left px-2 py-1.5 rounded bg-slate-900 hover:bg-slate-800 text-emerald-300 text-[11px] flex items-center gap-2"
                      >
                        <TrendingUp className="w-3.5 h-3.5" />
                        <span>Check Sentiment Heatmap &amp; SEC Watchdog</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onNavigateToTab('risk');
                          setOpenPopover(null);
                        }}
                        className="w-full text-left px-2 py-1.5 rounded bg-slate-900 hover:bg-slate-800 text-amber-300 text-[11px] flex items-center gap-2"
                      >
                        <ShieldAlert className="w-3.5 h-3.5" />
                        <span>Run Vol Stress, Collar &amp; Ruin Audit</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Pin Current State Bookmark + Copy 8-Level Context Path */}
          <button
            type="button"
            onClick={toggleCurrentBookmark}
            className="ml-1 p-1 rounded text-slate-500 hover:text-amber-300 hover:bg-slate-800/60 transition"
            title={isCurrentBookmarked ? 'Remove Context Bookmark' : 'Bookmark Exact 8-Level Context'}
          >
            <Bookmark className={`w-3 h-3 ${isCurrentBookmarked ? 'fill-amber-400 text-amber-400' : ''}`} />
          </button>

          <button
            type="button"
            onClick={handleCopyBreadcrumbPath}
            className="p-1 rounded text-slate-500 hover:text-cyan-300 hover:bg-slate-800/60 transition"
            title="Copy Full 8-Level Context Path"
          >
            {copiedPath ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
          </button>
        </div>

        {/* Right: Quick Action Buttons */}
        <div className="flex items-center gap-2">
          {onOpenCommandPalette && (
            <button
              type="button"
              onClick={onOpenCommandPalette}
              className="px-2.5 py-1 rounded bg-slate-950 hover:bg-slate-800 text-slate-300 font-semibold border border-slate-700 text-[11px] flex items-center gap-1.5 transition whitespace-nowrap"
              title="Open Quick Command Palette (Ctrl+K / Cmd+K)"
            >
              <Search className="w-3 h-3 text-cyan-400" />
              <span>Command</span>
              <span className="text-[10px] text-slate-500">⌘K</span>
            </button>
          )}

          {activeTab !== 'quant-lab' && (
            <button
              type="button"
              onClick={() => onNavigateToTab('quant-lab')}
              className="px-2.5 py-1 rounded bg-purple-950/70 hover:bg-purple-900 text-purple-200 font-bold border border-purple-700/60 text-[11px] flex items-center gap-1.5 transition whitespace-nowrap"
            >
              <Calculator className="w-3 h-3 text-purple-400" />
              <span>20 Quant Tools</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenCustomSearch}
            className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300 font-bold border border-cyan-800/40 text-[11px] flex items-center gap-1.5 transition whitespace-nowrap"
          >
            <Search className="w-3 h-3 text-cyan-400" />
            <span>Analyze ANY Asset</span>
          </button>

          <button
            type="button"
            onClick={onOpenStudio}
            className="px-2.5 py-1 rounded bg-indigo-900/60 hover:bg-indigo-800 text-indigo-200 font-bold border border-indigo-700/60 text-[11px] flex items-center gap-1.5 transition whitespace-nowrap"
          >
            <PenTool className="w-3 h-3 text-indigo-400" />
            <span>Chart Studio</span>
          </button>
        </div>
      </div>
    </div>
  );
};
