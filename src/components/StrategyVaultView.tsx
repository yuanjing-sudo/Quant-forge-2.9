/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  fetchStrategyPresets,
  saveStrategyPreset,
  createNewVersion,
  rollbackToVersion,
  deleteStrategyPreset,
  evaluateStrategyWithAi,
  DEFAULT_INDICATOR_CONFIG,
  DEFAULT_ENSEMBLE_WEIGHTS,
} from '../services/strategyVaultService.ts';
import {
  StrategyVaultPreset,
  IndicatorCombinationConfig,
  EnsembleFamilyWeights,
  StrategyAiEvaluation,
} from '../types/strategyVault.ts';

interface StrategyVaultViewProps {
  onLoadStrategyIntoBacktest?: (preset: StrategyVaultPreset) => void;
}

export const StrategyVaultView: React.FC<StrategyVaultViewProps> = ({
  onLoadStrategyIntoBacktest,
}) => {
  const [presets, setPresets] = useState<StrategyVaultPreset[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'weights' | 'indicators' | 'history' | 'ai_eval'>('weights');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterAsset, setFilterAsset] = useState<string>('ALL');
  const [isLoading, setIsLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Edit buffer
  const [editPreset, setEditPreset] = useState<StrategyVaultPreset | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Version Commit Modal
  const [showCommitModal, setShowCommitModal] = useState(false);
  const [bumpType, setBumpType] = useState<'patch' | 'minor' | 'major'>('patch');
  const [commitNote, setCommitNote] = useState('');

  // AI Evaluation Modal / State
  const [isAiEvaluating, setIsAiEvaluating] = useState(false);
  const [aiEvaluation, setAiEvaluation] = useState<StrategyAiEvaluation | null>(null);

  // History Diff state
  const [compareVersion, setCompareVersion] = useState<string | null>(null);

  // New Strategy Modal
  const [showNewModal, setShowNewModal] = useState(false);
  const [newStratName, setNewStratName] = useState('');
  const [newStratDesc, setNewStratDesc] = useState('');
  const [newStratAsset, setNewStratAsset] = useState<'ALL' | 'CRYPTO' | 'EQUITY' | 'COMMODITY' | 'FOREX'>('CRYPTO');

  // Load presets on mount
  useEffect(() => {
    loadPresets();
  }, []);

  const loadPresets = async () => {
    setIsLoading(true);
    try {
      const data = await fetchStrategyPresets();
      setPresets(data);
      if (data.length > 0 && !selectedId) {
        setSelectedId(data[0].id);
        setEditPreset(JSON.parse(JSON.stringify(data[0])));
      } else if (selectedId) {
        const found = data.find((p) => p.id === selectedId);
        if (found) setEditPreset(JSON.parse(JSON.stringify(found)));
      }
    } catch (err) {
      console.warn('Failed to load presets', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectPreset = (p: StrategyVaultPreset) => {
    setSelectedId(p.id);
    setEditPreset(JSON.parse(JSON.stringify(p)));
    setHasUnsavedChanges(false);
    setCompareVersion(null);
    setAiEvaluation(null);
  };

  const handleIndicatorChange = <K extends keyof IndicatorCombinationConfig>(
    key: K,
    value: IndicatorCombinationConfig[K]
  ) => {
    if (!editPreset) return;
    setEditPreset({
      ...editPreset,
      indicatorConfig: {
        ...editPreset.indicatorConfig,
        [key]: value,
      },
    });
    setHasUnsavedChanges(true);
  };

  const handleWeightChange = <K extends keyof EnsembleFamilyWeights>(
    key: K,
    value: number
  ) => {
    if (!editPreset) return;
    setEditPreset({
      ...editPreset,
      ensembleWeights: {
        ...editPreset.ensembleWeights,
        [key]: value,
      },
    });
    setHasUnsavedChanges(true);
  };

  const applyFastWeightPreset = (presetName: string) => {
    if (!editPreset) return;
    let newWeights: EnsembleFamilyWeights;
    if (presetName === 'maxSharpe') {
      newWeights = { deepSequence: 35, topologicalGraph: 15, physicsDiffusion: 20, extremeValueTail: 10, microstructureLob: 10, quantitativeFactor: 10 };
    } else if (presetName === 'blackSwan') {
      newWeights = { deepSequence: 10, topologicalGraph: 10, physicsDiffusion: 25, extremeValueTail: 40, microstructureLob: 10, quantitativeFactor: 5 };
    } else if (presetName === 'hftMicro') {
      newWeights = { deepSequence: 15, topologicalGraph: 10, physicsDiffusion: 20, extremeValueTail: 10, microstructureLob: 35, quantitativeFactor: 10 };
    } else {
      newWeights = { ...DEFAULT_ENSEMBLE_WEIGHTS };
    }
    setEditPreset({
      ...editPreset,
      ensembleWeights: newWeights,
    });
    setHasUnsavedChanges(true);
    setStatusMessage(`Applied preset: ${presetName}`);
    setTimeout(() => setStatusMessage(null), 3000);
  };

  const handleQuickSave = async () => {
    if (!editPreset) return;
    setIsLoading(true);
    try {
      const saved = await saveStrategyPreset(editPreset);
      setEditPreset(saved);
      setHasUnsavedChanges(false);
      await loadPresets();
      setStatusMessage('Strategy configuration saved to Vault.');
      setTimeout(() => setStatusMessage(null), 3000);
    } catch (e: any) {
      alert(`Error saving strategy: ${e.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCommitVersion = async () => {
    if (!editPreset) return;
    if (!commitNote.trim()) {
      alert('Please enter a commit / change note describing this version update.');
      return;
    }
    setIsLoading(true);
    try {
      const updated = await createNewVersion(
        editPreset,
        bumpType,
        commitNote,
        editPreset.indicatorConfig,
        editPreset.ensembleWeights
      );
      setEditPreset(updated);
      setHasUnsavedChanges(false);
      setShowCommitModal(false);
      setCommitNote('');
      await loadPresets();
      setStatusMessage(`Successfully committed and tagged version v${updated.version}!`);
      setTimeout(() => setStatusMessage(null), 4000);
    } catch (e: any) {
      alert(`Error creating version: ${e.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRollback = async (targetVersion: string) => {
    if (!editPreset) return;
    if (!confirm(`Are you sure you want to rollback to parameters from v${targetVersion}? This will create a recovery commit.`)) {
      return;
    }
    setIsLoading(true);
    try {
      const rolled = await rollbackToVersion(editPreset, targetVersion);
      setEditPreset(rolled);
      setHasUnsavedChanges(false);
      await loadPresets();
      setStatusMessage(`Restored parameters from v${targetVersion} into new checkpoint v${rolled.version}.`);
      setTimeout(() => setStatusMessage(null), 4000);
    } catch (e: any) {
      alert(`Rollback failed: ${e.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRunAiEvaluation = async () => {
    if (!editPreset) return;
    setIsAiEvaluating(true);
    try {
      const evaluation = await evaluateStrategyWithAi(editPreset);
      setAiEvaluation(evaluation);
      setActiveTab('ai_eval');
      setStatusMessage(`AI Evaluation complete: Strategy graded ${evaluation.grade} (${evaluation.overallScore}/100)`);
      setTimeout(() => setStatusMessage(null), 4000);
    } catch (err: any) {
      alert(`AI Evaluation failed: ${err.message}`);
    } finally {
      setIsAiEvaluating(false);
    }
  };

  const handleCreateNewStrategy = async () => {
    if (!newStratName.trim()) {
      alert('Please enter a strategy name.');
      return;
    }
    const newId = `strat-custom-${Date.now()}`;
    const now = new Date().toISOString();
    const newPreset: StrategyVaultPreset = {
      id: newId,
      userId: 'guest-local-user',
      name: newStratName.trim(),
      description: newStratDesc.trim() || 'Custom quantitative multi-model ensemble strategy.',
      version: '1.0.0',
      targetAssetClass: newStratAsset,
      status: 'ACTIVE',
      indicatorConfig: { ...DEFAULT_INDICATOR_CONFIG },
      ensembleWeights: { ...DEFAULT_ENSEMBLE_WEIGHTS },
      versionHistory: [
        {
          version: '1.0.0',
          timestamp: now,
          changeNote: 'Initial strategy creation in Vault.',
          author: 'Quantitative Architect',
          indicatorConfig: { ...DEFAULT_INDICATOR_CONFIG },
          ensembleWeights: { ...DEFAULT_ENSEMBLE_WEIGHTS },
          projectedSharpe: 2.1,
          projectedWinRate: 63.5,
        },
      ],
      createdAt: now,
      updatedAt: now,
      metrics: {
        historicalSharpe: 2.1,
        calibratedWinRatePct: 63.5,
        maxDrawdownPct: 5.5,
        profitFactor: 2.05,
      },
    };

    setIsLoading(true);
    try {
      await saveStrategyPreset(newPreset);
      setShowNewModal(false);
      setNewStratName('');
      setNewStratDesc('');
      await loadPresets();
      setSelectedId(newId);
      setEditPreset(newPreset);
      setStatusMessage(`Created new strategy: ${newPreset.name}`);
      setTimeout(() => setStatusMessage(null), 3000);
    } catch (e: any) {
      alert(`Failed to create strategy: ${e.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteActiveStrategy = async () => {
    if (!editPreset) return;
    if (!confirm(`Are you sure you want to permanently delete '${editPreset.name}'?`)) return;
    setIsLoading(true);
    try {
      await deleteStrategyPreset(editPreset.id);
      setSelectedId('');
      setEditPreset(null);
      await loadPresets();
      setStatusMessage('Strategy deleted.');
      setTimeout(() => setStatusMessage(null), 3000);
    } catch (e: any) {
      alert(`Failed to delete: ${e.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleExportJson = () => {
    if (!editPreset) return;
    const blob = new Blob([JSON.stringify(editPreset, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${editPreset.name.replace(/[^a-zA-Z0-9]/g, '_')}_v${editPreset.version}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const parsed = JSON.parse(evt.target?.result as string);
        if (!parsed.name || !parsed.version) {
          throw new Error('Invalid strategy preset file: missing name or version.');
        }
        parsed.id = `strat-import-${Date.now()}`;
        parsed.updatedAt = new Date().toISOString();
        const saved = await saveStrategyPreset(parsed);
        await loadPresets();
        setSelectedId(saved.id);
        setEditPreset(saved);
        setStatusMessage(`Successfully imported '${saved.name}' v${saved.version}`);
        setTimeout(() => setStatusMessage(null), 3000);
      } catch (err: any) {
        alert(`Failed to import JSON: ${err.message}`);
      }
    };
    reader.readAsText(file);
  };

  // Filtered preset list
  const filteredPresets = presets.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.version.includes(searchQuery);
    const matchesAsset = filterAsset === 'ALL' || p.targetAssetClass === filterAsset || p.targetAssetClass === 'ALL';
    return matchesSearch && matchesAsset;
  });

  // Calculate total ensemble weight
  const totalWeight = editPreset
    ? Object.values(editPreset.ensembleWeights).reduce((a, b) => a + b, 0)
    : 100;

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <span className="px-2.5 py-1 text-[11px] font-mono font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/30 rounded">
              TAB 17 // STRATEGY VAULT
            </span>
            <span className="px-2 py-0.5 text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              SEMANTIC GIT REPOSITORY ACTIVE
            </span>
          </div>
          <h1 className="text-xl font-bold text-white mt-1">
            Institutional Strategy Vault &amp; Version-Controlled Presets
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Snapshot, version-control, diff, and audit multi-model ensemble weights and multi-factor indicators for automated backtesting.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowNewModal(true)}
            className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition shadow"
          >
            <span>+</span> Create New Strategy
          </button>
          <label className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-medium cursor-pointer flex items-center gap-1.5 transition">
            <span>↑</span> Import JSON
            <input type="file" accept=".json" className="hidden" onChange={handleImportJson} />
          </label>
          <button
            onClick={handleExportJson}
            disabled={!editPreset}
            className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-medium flex items-center gap-1.5 transition disabled:opacity-40"
          >
            <span>↓</span> Export JSON
          </button>
          <button
            onClick={loadPresets}
            className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-lg text-xs font-medium transition"
          >
            ↻ Refresh
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="bg-indigo-950/80 border border-indigo-500/50 text-indigo-200 text-xs px-4 py-2.5 rounded-lg flex items-center justify-between shadow">
          <span>{statusMessage}</span>
          <button onClick={() => setStatusMessage(null)} className="text-indigo-400 hover:text-white">✕</button>
        </div>
      )}

      {/* Main Grid: Left Vault Directory, Right Parameter Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Preset Directory */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">Strategy Repositories</span>
              <span className="text-[11px] font-mono text-slate-500">{filteredPresets.length} strategies</span>
            </div>

            {/* Search and Filter */}
            <div className="space-y-2 mb-3">
              <input
                type="text"
                placeholder="Search strategies or tags..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
              <div className="flex items-center gap-1 overflow-x-auto pb-1 text-[11px]">
                {['ALL', 'CRYPTO', 'EQUITY', 'COMMODITY', 'FOREX'].map((asset) => (
                  <button
                    key={asset}
                    onClick={() => setFilterAsset(asset)}
                    className={`px-2 py-0.5 rounded font-mono text-[10px] transition ${
                      filterAsset === asset
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {asset}
                  </button>
                ))}
              </div>
            </div>

            {/* Presets List */}
            <div className="space-y-2 max-h-[640px] overflow-y-auto pr-1">
              {filteredPresets.map((preset) => {
                const isSelected = preset.id === selectedId;
                return (
                  <div
                    key={preset.id}
                    onClick={() => handleSelectPreset(preset)}
                    className={`p-3.5 rounded-lg border cursor-pointer transition ${
                      isSelected
                        ? 'bg-indigo-950/40 border-indigo-500/60 ring-1 ring-indigo-500/30'
                        : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-semibold text-xs text-white leading-tight">{preset.name}</div>
                      <span className="px-1.5 py-0.5 text-[10px] font-mono bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 rounded flex-shrink-0">
                        v{preset.version}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">{preset.description}</p>
                    
                    <div className="mt-2.5 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-400 font-mono">
                      <span className="px-1.5 py-0.5 bg-slate-800 text-slate-300 rounded">
                        {preset.targetAssetClass}
                      </span>
                      <div className="flex items-center gap-3">
                        <span>Sharpe: <strong className="text-emerald-400">{preset.metrics?.historicalSharpe ?? '2.4'}</strong></span>
                        <span>Win: <strong className="text-cyan-400">{preset.metrics?.calibratedWinRatePct ?? '68'}%</strong></span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Active Strategy Editor & Inspection */}
        <div className="lg:col-span-8 space-y-4">
          {editPreset ? (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-5">
              {/* Header Info */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-bold text-white">{editPreset.name}</span>
                    <span className="px-2 py-0.5 text-xs font-mono font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 rounded">
                      v{editPreset.version}
                    </span>
                    {hasUnsavedChanges && (
                      <span className="px-2 py-0.5 text-[10px] font-mono bg-amber-500/20 text-amber-300 border border-amber-500/40 rounded animate-pulse">
                        ● UNSAVED EDITS
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 mt-1">{editPreset.description}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={handleRunAiEvaluation}
                    disabled={isAiEvaluating}
                    className="px-3 py-1.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition shadow disabled:opacity-50"
                  >
                    {isAiEvaluating ? (
                      <span className="animate-spin">↻</span>
                    ) : (
                      <span>★</span>
                    )}
                    AI Strategy Evaluator
                  </button>

                  <button
                    onClick={() => setShowCommitModal(true)}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition shadow"
                  >
                    <span>✦</span> Save New Version
                  </button>

                  <button
                    onClick={handleQuickSave}
                    disabled={!hasUnsavedChanges || isLoading}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-medium transition disabled:opacity-40"
                  >
                    Save Changes
                  </button>

                  {onLoadStrategyIntoBacktest && (
                    <button
                      onClick={() => onLoadStrategyIntoBacktest(editPreset)}
                      className="px-3 py-1.5 bg-cyan-700 hover:bg-cyan-600 text-white rounded-lg text-xs font-semibold transition"
                    >
                      ▶ Load into Backtest
                    </button>
                  )}

                  <button
                    onClick={handleDeleteActiveStrategy}
                    className="p-1.5 text-slate-500 hover:text-rose-400 transition"
                    title="Delete strategy"
                  >
                    🗑
                  </button>
                </div>
              </div>

              {/* View Sub-Tabs */}
              <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
                <button
                  onClick={() => setActiveTab('weights')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    activeTab === 'weights'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  1. Ensemble Weights ({totalWeight}%)
                </button>
                <button
                  onClick={() => setActiveTab('indicators')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    activeTab === 'indicators'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  2. Indicator Combinations
                </button>
                <button
                  onClick={() => setActiveTab('history')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
                    activeTab === 'history'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  3. Version History ({editPreset.versionHistory?.length || 1})
                </button>
                <button
                  onClick={() => setActiveTab('ai_eval')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
                    activeTab === 'ai_eval'
                      ? 'bg-purple-600 text-white'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <span>★</span> 4. AI Audit &amp; Stress Rating
                  {aiEvaluation && (
                    <span className="px-1.5 py-0.2 text-[10px] bg-emerald-500/20 text-emerald-300 rounded">
                      {aiEvaluation.grade}
                    </span>
                  )}
                </button>
              </div>

              {/* TAB 1: Ensemble Weights */}
              {activeTab === 'weights' && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-950 p-3 rounded-lg border border-slate-800">
                    <span className="text-xs text-slate-300 font-medium">Quick Institutional Presets:</span>
                    <div className="flex flex-wrap gap-1.5 text-xs">
                      <button
                        onClick={() => applyFastWeightPreset('maxSharpe')}
                        className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-indigo-300 rounded text-[11px] font-mono border border-slate-700"
                      >
                        Max Sharpe (Deep Seq 35%)
                      </button>
                      <button
                        onClick={() => applyFastWeightPreset('blackSwan')}
                        className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-amber-300 rounded text-[11px] font-mono border border-slate-700"
                      >
                        Black-Swan EVT (EVT 40%)
                      </button>
                      <button
                        onClick={() => applyFastWeightPreset('hftMicro')}
                        className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-cyan-300 rounded text-[11px] font-mono border border-slate-700"
                      >
                        HFT Microstructure (LOB 35%)
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Deep Sequence */}
                    <div className="bg-slate-950 p-4 rounded-lg border border-slate-800/80 space-y-2">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-semibold text-slate-200">1. Deep Sequence &amp; Temporal Transformers</span>
                        <span className="font-mono text-indigo-400 font-bold">{editPreset.ensembleWeights.deepSequence}%</span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        PatchTST, TiDE, iTransformer, Chronos-Bolt, Time-LLM.
                      </p>
                      <input
                        type="range"
                        min="0"
                        max="60"
                        step="1"
                        value={editPreset.ensembleWeights.deepSequence}
                        onChange={(e) => handleWeightChange('deepSequence', parseInt(e.target.value))}
                        className="w-full accent-indigo-500 cursor-pointer"
                      />
                    </div>

                    {/* Topological & Graph */}
                    <div className="bg-slate-950 p-4 rounded-lg border border-slate-800/80 space-y-2">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-semibold text-slate-200">2. Topological Data Analysis &amp; Graph Nets</span>
                        <span className="font-mono text-purple-400 font-bold">{editPreset.ensembleWeights.topologicalGraph}%</span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Persistent Homology, GAT-v2, Spatio-Temporal Graph Convolutions.
                      </p>
                      <input
                        type="range"
                        min="0"
                        max="50"
                        step="1"
                        value={editPreset.ensembleWeights.topologicalGraph}
                        onChange={(e) => handleWeightChange('topologicalGraph', parseInt(e.target.value))}
                        className="w-full accent-purple-500 cursor-pointer"
                      />
                    </div>

                    {/* Physics & SDE Diffusion */}
                    <div className="bg-slate-950 p-4 rounded-lg border border-slate-800/80 space-y-2">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-semibold text-slate-200">3. Physics-Informed SDEs &amp; Diffusion</span>
                        <span className="font-mono text-cyan-400 font-bold">{editPreset.ensembleWeights.physicsDiffusion}%</span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Neural SDE Jump-Diffusion, Skorokhod Reflections, Ito-Taylor.
                      </p>
                      <input
                        type="range"
                        min="0"
                        max="50"
                        step="1"
                        value={editPreset.ensembleWeights.physicsDiffusion}
                        onChange={(e) => handleWeightChange('physicsDiffusion', parseInt(e.target.value))}
                        className="w-full accent-cyan-500 cursor-pointer"
                      />
                    </div>

                    {/* Extreme Value Theory */}
                    <div className="bg-slate-950 p-4 rounded-lg border border-slate-800/80 space-y-2">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-semibold text-slate-200">4. Extreme Value Theory &amp; Tail Copulas</span>
                        <span className="font-mono text-rose-400 font-bold">{editPreset.ensembleWeights.extremeValueTail}%</span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Peak-Over-Threshold, Student-t Copula, Tail-Loss CVaR Minimization.
                      </p>
                      <input
                        type="range"
                        min="0"
                        max="50"
                        step="1"
                        value={editPreset.ensembleWeights.extremeValueTail}
                        onChange={(e) => handleWeightChange('extremeValueTail', parseInt(e.target.value))}
                        className="w-full accent-rose-500 cursor-pointer"
                      />
                    </div>

                    {/* Microstructure & LOB */}
                    <div className="bg-slate-950 p-4 rounded-lg border border-slate-800/80 space-y-2">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-semibold text-slate-200">5. Order Book Microstructure &amp; VPIN</span>
                        <span className="font-mono text-emerald-400 font-bold">{editPreset.ensembleWeights.microstructureLob}%</span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Kyle's Lambda, Hawkes Point Arrival, Level-3 OFI Queue Imbalance.
                      </p>
                      <input
                        type="range"
                        min="0"
                        max="50"
                        step="1"
                        value={editPreset.ensembleWeights.microstructureLob}
                        onChange={(e) => handleWeightChange('microstructureLob', parseInt(e.target.value))}
                        className="w-full accent-emerald-500 cursor-pointer"
                      />
                    </div>

                    {/* Multi-Factor Quantitative Alpha */}
                    <div className="bg-slate-950 p-4 rounded-lg border border-slate-800/80 space-y-2">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-semibold text-slate-200">6. Multi-Factor Quantitative Alpha</span>
                        <span className="font-mono text-amber-400 font-bold">{editPreset.ensembleWeights.quantitativeFactor}%</span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Fama-French 5-Factor, Carhart Momentum, Statistical Arbitrage.
                      </p>
                      <input
                        type="range"
                        min="0"
                        max="50"
                        step="1"
                        value={editPreset.ensembleWeights.quantitativeFactor}
                        onChange={(e) => handleWeightChange('quantitativeFactor', parseInt(e.target.value))}
                        className="w-full accent-amber-500 cursor-pointer"
                      />
                    </div>
                  </div>

                  <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 flex items-center justify-between text-xs">
                    <span className="text-slate-400">Total Family Ensemble Allocation:</span>
                    <span className={`font-mono font-bold text-sm ${totalWeight === 100 ? 'text-emerald-400' : 'text-amber-400'}`}>
                      {totalWeight}% {totalWeight !== 100 && '(Normalizes proportionally at runtime)'}
                    </span>
                  </div>
                </div>
              )}

              {/* TAB 2: Indicator Combinations */}
              {activeTab === 'indicators' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* RSI */}
                    <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 space-y-3">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-semibold text-slate-200">Relative Strength Index (RSI)</span>
                        <span className="font-mono text-indigo-400 font-bold">Weight: {editPreset.indicatorConfig.rsiWeight}%</span>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-[11px]">
                        <div>
                          <label className="text-slate-400 block mb-1">Period</label>
                          <input
                            type="number"
                            value={editPreset.indicatorConfig.rsiPeriod}
                            onChange={(e) => handleIndicatorChange('rsiPeriod', parseInt(e.target.value) || 14)}
                            className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white font-mono"
                          />
                        </div>
                        <div>
                          <label className="text-slate-400 block mb-1">Oversold</label>
                          <input
                            type="number"
                            value={editPreset.indicatorConfig.rsiOversold}
                            onChange={(e) => handleIndicatorChange('rsiOversold', parseInt(e.target.value) || 30)}
                            className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white font-mono"
                          />
                        </div>
                        <div>
                          <label className="text-slate-400 block mb-1">Overbought</label>
                          <input
                            type="number"
                            value={editPreset.indicatorConfig.rsiOverbought}
                            onChange={(e) => handleIndicatorChange('rsiOverbought', parseInt(e.target.value) || 70)}
                            className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white font-mono"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Bollinger Bands */}
                    <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 space-y-3">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-semibold text-slate-200">Bollinger Bands &amp; Squeeze</span>
                        <span className="font-mono text-indigo-400 font-bold">Weight: {editPreset.indicatorConfig.bollingerWeight}%</span>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-[11px]">
                        <div>
                          <label className="text-slate-400 block mb-1">Window</label>
                          <input
                            type="number"
                            value={editPreset.indicatorConfig.bollingerPeriod}
                            onChange={(e) => handleIndicatorChange('bollingerPeriod', parseInt(e.target.value) || 20)}
                            className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white font-mono"
                          />
                        </div>
                        <div>
                          <label className="text-slate-400 block mb-1">Std Dev</label>
                          <input
                            type="number"
                            step="0.1"
                            value={editPreset.indicatorConfig.bollingerStdDev}
                            onChange={(e) => handleIndicatorChange('bollingerStdDev', parseFloat(e.target.value) || 2.0)}
                            className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white font-mono"
                          />
                        </div>
                        <div>
                          <label className="text-slate-400 block mb-1">Squeeze %</label>
                          <input
                            type="number"
                            step="0.5"
                            value={editPreset.indicatorConfig.bollingerSqueezeThreshold}
                            onChange={(e) => handleIndicatorChange('bollingerSqueezeThreshold', parseFloat(e.target.value) || 4.5)}
                            className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white font-mono"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Hurst Exponent */}
                    <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 space-y-3">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-semibold text-slate-200">Fractal Hurst Exponent (H)</span>
                        <span className="font-mono text-purple-400 font-bold">Weight: {editPreset.indicatorConfig.hurstWeight}%</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <div>
                          <label className="text-slate-400 block mb-1">R/S Lookback Bars</label>
                          <input
                            type="number"
                            value={editPreset.indicatorConfig.hurstLookback}
                            onChange={(e) => handleIndicatorChange('hurstLookback', parseInt(e.target.value) || 100)}
                            className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white font-mono"
                          />
                        </div>
                        <div>
                          <label className="text-slate-400 block mb-1">Persistence Threshold (H &gt;)</label>
                          <input
                            type="number"
                            step="0.01"
                            value={editPreset.indicatorConfig.hurstTrendThreshold}
                            onChange={(e) => handleIndicatorChange('hurstTrendThreshold', parseFloat(e.target.value) || 0.55)}
                            className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white font-mono"
                          />
                        </div>
                      </div>
                    </div>

                    {/* VPIN Toxicity */}
                    <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 space-y-3">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-semibold text-slate-200">VPIN Order Flow Toxicity</span>
                        <span className="font-mono text-emerald-400 font-bold">Weight: {editPreset.indicatorConfig.vpinWeight}%</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <div>
                          <label className="text-slate-400 block mb-1">Volume Bucket Size</label>
                          <input
                            type="number"
                            value={editPreset.indicatorConfig.vpinBucketSize}
                            onChange={(e) => handleIndicatorChange('vpinBucketSize', parseInt(e.target.value) || 50)}
                            className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white font-mono"
                          />
                        </div>
                        <div>
                          <label className="text-slate-400 block mb-1">Toxicity Alert Cutoff</label>
                          <input
                            type="number"
                            step="0.02"
                            value={editPreset.indicatorConfig.vpinToxicityAlert}
                            onChange={(e) => handleIndicatorChange('vpinToxicityAlert', parseFloat(e.target.value) || 0.65)}
                            className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white font-mono"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Kalman Filter Tracking */}
                    <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 space-y-3">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-semibold text-slate-200">Kalman State-Space Filter</span>
                        <span className="font-mono text-cyan-400 font-bold">Weight: {editPreset.indicatorConfig.kalmanWeight}%</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <div>
                          <label className="text-slate-400 block mb-1">Measurement Noise Ratio</label>
                          <input
                            type="number"
                            step="0.01"
                            value={editPreset.indicatorConfig.kalmanNoiseRatio}
                            onChange={(e) => handleIndicatorChange('kalmanNoiseRatio', parseFloat(e.target.value) || 0.05)}
                            className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white font-mono"
                          />
                        </div>
                        <div>
                          <label className="text-slate-400 block mb-1">Filter Weight</label>
                          <input
                            type="number"
                            value={editPreset.indicatorConfig.kalmanWeight}
                            onChange={(e) => handleIndicatorChange('kalmanWeight', parseInt(e.target.value) || 5)}
                            className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white font-mono"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Order Flow Imbalance */}
                    <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 space-y-3">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-semibold text-slate-200">Level-3 Order Flow Imbalance (OFI)</span>
                        <span className="font-mono text-amber-400 font-bold">Weight: {editPreset.indicatorConfig.ofiWeight}%</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <div>
                          <label className="text-slate-400 block mb-1">Depth Levels</label>
                          <input
                            type="number"
                            value={editPreset.indicatorConfig.ofiDepthLevels}
                            onChange={(e) => handleIndicatorChange('ofiDepthLevels', parseInt(e.target.value) || 10)}
                            className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white font-mono"
                          />
                        </div>
                        <div>
                          <label className="text-slate-400 block mb-1">Imbalance Ratio Threshold</label>
                          <input
                            type="number"
                            step="0.1"
                            value={editPreset.indicatorConfig.ofiThreshold}
                            onChange={(e) => handleIndicatorChange('ofiThreshold', parseFloat(e.target.value) || 1.8)}
                            className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white font-mono"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: Version Control History & Diff */}
              {activeTab === 'history' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-300">Semantic Version History &amp; Audit Trail</span>
                    <span className="text-[11px] font-mono text-slate-500">
                      Current HEAD: <strong className="text-indigo-400">v{editPreset.version}</strong>
                    </span>
                  </div>

                  <div className="space-y-2">
                    {editPreset.versionHistory?.slice().reverse().map((record) => {
                      const isCurrent = record.version === editPreset.version;
                      const isComparing = compareVersion === record.version;
                      return (
                        <div
                          key={record.version}
                          className={`p-3.5 rounded-lg border text-xs transition ${
                            isCurrent
                              ? 'bg-indigo-950/30 border-indigo-500/50 ring-1 ring-indigo-500/20'
                              : 'bg-slate-950 border-slate-800'
                          }`}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 font-mono font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded text-[11px]">
                                v{record.version}
                              </span>
                              {isCurrent && (
                                <span className="px-1.5 py-0.2 text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded font-mono">
                                  ACTIVE HEAD
                                </span>
                              )}
                              <span className="text-slate-400 text-[11px]">by {record.author || 'Quantitative Researcher'}</span>
                            </div>
                            <span className="text-[11px] font-mono text-slate-500">
                              {new Date(record.timestamp).toLocaleString()}
                            </span>
                          </div>

                          <p className="text-slate-300 mt-2 font-mono text-[11px] bg-slate-900/60 p-2 rounded border border-slate-800/80">
                            {record.changeNote}
                          </p>

                          <div className="mt-2.5 flex items-center justify-between text-[11px]">
                            <div className="flex items-center gap-3 font-mono text-slate-400">
                              <span>Sharpe: <strong className="text-emerald-400">{record.projectedSharpe ?? '2.4'}</strong></span>
                              <span>Win Rate: <strong className="text-cyan-400">{record.projectedWinRate ?? '68'}%</strong></span>
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => setCompareVersion(isComparing ? null : record.version)}
                                className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-[11px] font-mono transition"
                              >
                                {isComparing ? 'Close Diff' : 'Compare Diff'}
                              </button>
                              {!isCurrent && (
                                <button
                                  onClick={() => handleRollback(record.version)}
                                  className="px-2.5 py-1 bg-rose-900/40 hover:bg-rose-800 text-rose-300 border border-rose-700/50 rounded text-[11px] font-mono transition"
                                >
                                  Rollback to This
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Inline Diff Inspector */}
                          {isComparing && (
                            <div className="mt-3 p-3 bg-slate-900 rounded-lg border border-slate-700 text-[11px] font-mono space-y-2">
                              <div className="text-indigo-300 font-bold">
                                Parameter Diff: Current (v{editPreset.version}) vs Snapshot (v{record.version})
                              </div>
                              <div className="grid grid-cols-2 gap-3 text-slate-300">
                                <div>
                                  <div className="text-slate-400 font-semibold mb-1">Ensemble Weights:</div>
                                  <div>Deep Seq: {editPreset.ensembleWeights.deepSequence}% (was {record.ensembleWeights.deepSequence}%)</div>
                                  <div>EVT Tail: {editPreset.ensembleWeights.extremeValueTail}% (was {record.ensembleWeights.extremeValueTail}%)</div>
                                  <div>Micro LOB: {editPreset.ensembleWeights.microstructureLob}% (was {record.ensembleWeights.microstructureLob}%)</div>
                                  <div>Physics SDE: {editPreset.ensembleWeights.physicsDiffusion}% (was {record.ensembleWeights.physicsDiffusion}%)</div>
                                </div>
                                <div>
                                  <div className="text-slate-400 font-semibold mb-1">Key Indicators:</div>
                                  <div>VPIN Toxicity Alert: {editPreset.indicatorConfig.vpinToxicityAlert} (was {record.indicatorConfig.vpinToxicityAlert})</div>
                                  <div>Hurst Lookback: {editPreset.indicatorConfig.hurstLookback} (was {record.indicatorConfig.hurstLookback})</div>
                                  <div>Bollinger StdDev: {editPreset.indicatorConfig.bollingerStdDev} (was {record.indicatorConfig.bollingerStdDev})</div>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 4: AI Evaluation & Stress Audit */}
              {activeTab === 'ai_eval' && (
                <div className="space-y-4">
                  {aiEvaluation ? (
                    <div className="space-y-4">
                      {/* Top Grade Card */}
                      <div className="p-4 bg-gradient-to-r from-purple-950/40 to-slate-950 border border-purple-500/40 rounded-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-2xl font-black text-purple-300 font-mono">
                              GRADE {aiEvaluation.grade}
                            </span>
                            <span className="px-2 py-0.5 text-xs font-mono bg-purple-500/20 text-purple-300 border border-purple-500/40 rounded">
                              Score: {aiEvaluation.overallScore}/100
                            </span>
                          </div>
                          <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
                            {aiEvaluation.summary}
                          </p>
                        </div>

                        <div className="flex items-center gap-4 text-xs font-mono bg-slate-900/80 px-4 py-2.5 rounded-lg border border-slate-800">
                          <div>
                            <span className="text-slate-400 text-[10px] block">Expected Sharpe</span>
                            <span className="text-emerald-400 font-bold text-sm">
                              +{aiEvaluation.projectedMetrics?.expectedAnnualSharpe ?? '2.84'}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-400 text-[10px] block">VaR (95%)</span>
                            <span className="text-rose-400 font-bold text-sm">
                              {aiEvaluation.projectedMetrics?.var95Pct ?? '-1.62'}%
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-400 text-[10px] block">Max Drawdown</span>
                            <span className="text-amber-400 font-bold text-sm">
                              {aiEvaluation.projectedMetrics?.maxProjectedDrawdown ?? '-4.8'}%
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Strengths & Vulnerabilities */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                        <div className="p-4 bg-slate-950 rounded-lg border border-emerald-500/30 space-y-2">
                          <span className="font-bold text-emerald-400 uppercase text-[11px] tracking-wide flex items-center gap-1.5">
                            ✓ Key Alpha Strengths
                          </span>
                          <ul className="space-y-1.5 text-slate-300">
                            {aiEvaluation.strengths.map((s, i) => (
                              <li key={i} className="flex items-start gap-1.5">
                                <span className="text-emerald-400 flex-shrink-0">•</span>
                                <span>{s}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="p-4 bg-slate-950 rounded-lg border border-rose-500/30 space-y-2">
                          <span className="font-bold text-rose-400 uppercase text-[11px] tracking-wide flex items-center gap-1.5">
                            ⚠ Tail Risk &amp; Vulnerability Audit
                          </span>
                          <ul className="space-y-1.5 text-slate-300">
                            {aiEvaluation.vulnerabilities.map((v, i) => (
                              <li key={i} className="flex items-start gap-1.5">
                                <span className="text-rose-400 flex-shrink-0">•</span>
                                <span>{v}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      {/* Regime Compatibility Matrix */}
                      <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 space-y-3">
                        <span className="text-xs font-bold text-slate-300 uppercase tracking-wide">
                          Macro Regime Compatibility Matrix
                        </span>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                          {aiEvaluation.regimeSuitability.map((item, idx) => (
                            <div key={idx} className="p-2.5 bg-slate-900 rounded border border-slate-800">
                              <div className="flex items-center justify-between mb-1">
                                <span className="font-semibold text-slate-200">{item.regime}</span>
                                <span className={`px-1.5 py-0.5 text-[10px] font-mono rounded font-bold ${
                                  item.suitability === 'EXCELLENT' ? 'bg-emerald-500/20 text-emerald-300' :
                                  item.suitability === 'GOOD' ? 'bg-cyan-500/20 text-cyan-300' :
                                  'bg-amber-500/20 text-amber-300'
                                }`}>
                                  {item.suitability}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-400">{item.reason}</p>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Recommended Adjustments */}
                      {aiEvaluation.recommendedAdjustments?.length > 0 && (
                        <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 space-y-2">
                          <span className="text-xs font-bold text-slate-300 uppercase tracking-wide">
                            AI Parameter Optimization Directives
                          </span>
                          <div className="space-y-2 text-xs">
                            {aiEvaluation.recommendedAdjustments.map((rec, i) => (
                              <div key={i} className="p-2.5 bg-slate-900 rounded border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-2">
                                <div>
                                  <div className="font-semibold text-indigo-300">{rec.parameter}</div>
                                  <div className="text-[11px] text-slate-400 mt-0.5">{rec.rationale}</div>
                                </div>
                                <div className="text-[11px] font-mono flex items-center gap-2 flex-shrink-0">
                                  <span className="text-slate-400">Current: {rec.currentValue}</span>
                                  <span className="text-slate-600">→</span>
                                  <span className="text-emerald-400 font-bold">Rec: {rec.recommendedValue}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="p-8 text-center bg-slate-950 rounded-lg border border-slate-800 space-y-3">
                      <div className="text-3xl text-purple-400 font-bold">★</div>
                      <div className="text-sm font-semibold text-white">No AI Evaluation Generated Yet</div>
                      <p className="text-xs text-slate-400 max-w-md mx-auto">
                        Run the frontier AI Strategy Evaluator to audit this combination of 32 frontier models, Merton jump parameters, and order book toxicity filters against institutional macro regimes.
                      </p>
                      <button
                        onClick={handleRunAiEvaluation}
                        disabled={isAiEvaluating}
                        className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-lg text-xs font-semibold shadow transition"
                      >
                        {isAiEvaluating ? 'Analyzing parameters...' : 'Run Institutional AI Evaluation'}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center text-slate-400 text-sm">
              Select or create a strategy preset from the left repository to view parameters and version history.
            </div>
          )}
        </div>
      </div>

      {/* Save New Version Modal */}
      {showCommitModal && editPreset && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <span>✦</span> Commit Strategy Snapshot &amp; Tag Version
              </h3>
              <button onClick={() => setShowCommitModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-300 block mb-1.5 font-semibold">Semantic Version Bump:</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => setBumpType('patch')}
                    className={`p-2 rounded border font-mono text-center transition ${
                      bumpType === 'patch'
                        ? 'bg-indigo-600 text-white border-indigo-400'
                        : 'bg-slate-800 text-slate-300 border-slate-700'
                    }`}
                  >
                    Patch (Bug/Tweak)
                  </button>
                  <button
                    onClick={() => setBumpType('minor')}
                    className={`p-2 rounded border font-mono text-center transition ${
                      bumpType === 'minor'
                        ? 'bg-indigo-600 text-white border-indigo-400'
                        : 'bg-slate-800 text-slate-300 border-slate-700'
                    }`}
                  >
                    Minor (Feature/Weight)
                  </button>
                  <button
                    onClick={() => setBumpType('major')}
                    className={`p-2 rounded border font-mono text-center transition ${
                      bumpType === 'major'
                        ? 'bg-indigo-600 text-white border-indigo-400'
                        : 'bg-slate-800 text-slate-300 border-slate-700'
                    }`}
                  >
                    Major (Architecture)
                  </button>
                </div>
              </div>

              <div>
                <label className="text-slate-300 block mb-1.5 font-semibold">Commit / Change Note:</label>
                <textarea
                  rows={3}
                  placeholder="e.g., Calibrated VPIN toxicity alert threshold to 0.68 and increased EVT Tail weight for flash crash protection."
                  value={commitNote}
                  onChange={(e) => setCommitNote(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                onClick={() => setShowCommitModal(false)}
                className="px-3 py-1.5 text-slate-400 hover:text-white text-xs"
              >
                Cancel
              </button>
              <button
                onClick={handleCommitVersion}
                disabled={isLoading}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg shadow transition"
              >
                {isLoading ? 'Tagging...' : 'Commit Version'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create New Strategy Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <span>+</span> Create New Strategy Repository
              </h3>
              <button onClick={() => setShowNewModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-300 block mb-1 font-semibold">Strategy Name:</label>
                <input
                  type="text"
                  placeholder="e.g., Alpha Diffusion Momentum v1"
                  value={newStratName}
                  onChange={(e) => setNewStratName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="text-slate-300 block mb-1 font-semibold">Description:</label>
                <textarea
                  rows={2}
                  placeholder="Summary of thesis, target regime, or execution rules..."
                  value={newStratDesc}
                  onChange={(e) => setNewStratDesc(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="text-slate-300 block mb-1 font-semibold">Target Asset Class:</label>
                <select
                  value={newStratAsset}
                  onChange={(e) => setNewStratAsset(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500 font-mono"
                >
                  <option value="ALL">ALL (Cross-Asset Macro)</option>
                  <option value="CRYPTO">CRYPTO (Spot &amp; Perps)</option>
                  <option value="EQUITY">EQUITY (S&amp;P &amp; Single Stocks)</option>
                  <option value="COMMODITY">COMMODITY (Gold, Crude, Ags)</option>
                  <option value="FOREX">FOREX (G10 FX)</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                onClick={() => setShowNewModal(false)}
                className="px-3 py-1.5 text-slate-400 hover:text-white text-xs"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateNewStrategy}
                disabled={isLoading}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg shadow transition"
              >
                {isLoading ? 'Creating...' : 'Initialize Repository'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
