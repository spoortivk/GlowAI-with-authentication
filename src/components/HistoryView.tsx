import React, { useState, useEffect } from 'react';
import {
  History,
  Calendar,
  Camera,
  ChevronRight,
  FileText,
  Search,
  TrendingUp,
  ListFilter,
  Sparkles,
  Trash2,
  GitCompareArrows,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';
import { SkinAnalysisResult, UserProfile } from '../types';
import { SkinTrendsDashboard } from './SkinTrendsDashboard';
import { motion } from 'motion/react';

interface HistoryViewProps {
  history: SkinAnalysisResult[];
  userProfile: UserProfile;
  onSelectReport: (report: SkinAnalysisResult) => void;
  onNewScanClick: () => void;
  onDeleteScan?: (scanId: string) => Promise<void>;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  history,
  userProfile,
  onSelectReport,
  onNewScanClick,
  onDeleteScan
}) => {
  const [activeSubView, setActiveSubView] = useState<'trends' | 'logs' | 'compare'>('trends');
  const [searchTerm, setSearchTerm] = useState('');
  const [compareLeftId, setCompareLeftId] = useState<string>(() => history[1]?.id || history[0]?.id || '');
  const [compareRightId, setCompareRightId] = useState<string>(() => history[0]?.id || '');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (history.length > 0) {
      if (!history.some((h) => h.id === compareRightId)) {
        setCompareRightId(history[0].id);
      }
      if (!history.some((h) => h.id === compareLeftId)) {
        setCompareLeftId(history[1]?.id || history[0].id);
      }
    }
  }, [history, compareLeftId, compareRightId]);

  const handleConfirmDelete = async (e: React.MouseEvent, scanId: string) => {
    e.stopPropagation();
    if (!onDeleteScan) return;
    setDeletingId(scanId);
    try {
      await onDeleteScan(scanId);
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  };

  const filteredHistory = history.filter((item) => {
    const term = searchTerm.toLowerCase();
    return (
      item.skinType.toLowerCase().includes(term) ||
      item.skinCondition.toLowerCase().includes(term) ||
      (item.acneRegions && item.acneRegions.some((r) => r.toLowerCase().includes(term))) ||
      new Date(item.date).toLocaleDateString().toLowerCase().includes(term)
    );
  });

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      
      {/* Header section */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl backdrop-blur-xl">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-teal-500/10 border border-teal-500/20 text-teal-400 flex items-center justify-center shrink-0">
            <History className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black text-white">Skin Health History & Trends</h1>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-teal-500/15 text-teal-300 border border-teal-500/30 font-bold">
                Firebase Firestore
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Tracking <span className="text-teal-400 font-bold">{history.length}</span> diagnostic scans and longitudinal progress for <span className="text-white font-semibold">{userProfile.name}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-stretch sm:self-center">
          <button
            type="button"
            id="btn-history-new-scan"
            onClick={onNewScanClick}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs shadow-lg shadow-teal-500/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <Camera className="w-4 h-4" />
            <span>Perform New Scan</span>
          </button>
        </div>
      </div>

      {/* Sub-view Navigation Switcher */}
      <div className="flex items-center justify-between flex-wrap gap-3 bg-slate-950/80 p-2 rounded-2xl border border-slate-800 backdrop-blur-xl">
        <div className="flex items-center gap-1.5 p-1 bg-slate-900 rounded-xl border border-slate-800">
          <button
            type="button"
            id="tab-subview-trends"
            onClick={() => setActiveSubView('trends')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${
              activeSubView === 'trends'
                ? 'bg-gradient-to-r from-teal-500 to-emerald-500 text-slate-950 font-black shadow-md shadow-teal-500/20'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Skin Trends Dashboard</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded font-mono ${
              activeSubView === 'trends' ? 'bg-slate-950 text-teal-300 font-black' : 'bg-slate-800 text-slate-400'
            }`}>
              Line Chart
            </span>
          </button>

          <button
            type="button"
            id="tab-subview-logs"
            onClick={() => setActiveSubView('logs')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${
              activeSubView === 'logs'
                ? 'bg-slate-800 text-white font-black shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <ListFilter className="w-3.5 h-3.5" />
            <span>Scan Logs</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded font-mono bg-slate-950 text-slate-400">
              {history.length}
            </span>
          </button>

          {history.length >= 2 && (
            <button
              type="button"
              id="tab-subview-compare"
              onClick={() => setActiveSubView('compare')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${
                activeSubView === 'compare'
                  ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/40 font-black shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <GitCompareArrows className="w-3.5 h-3.5" />
              <span>Compare Scans</span>
            </button>
          )}
        </div>

        {activeSubView === 'logs' && history.length > 0 && (
          <div className="relative w-full sm:w-72">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter by type, spot, date..."
              className="w-full pl-8 pr-3 py-1.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500"
            />
          </div>
        )}
      </div>

      {/* Main Sub-view Content */}
      {activeSubView === 'trends' ? (
        <SkinTrendsDashboard
          history={history}
          userProfile={userProfile}
          onSelectReport={onSelectReport}
          onNewScanClick={onNewScanClick}
        />
      ) : activeSubView === 'compare' && history.length >= 2 ? (
        (() => {
          const leftScan = history.find((h) => h.id === compareLeftId) || history[1] || history[0];
          const rightScan = history.find((h) => h.id === compareRightId) || history[0];
          const leftScore = typeof leftScan.overallScore === 'number' ? leftScan.overallScore : 75;
          const rightScore = typeof rightScan.overallScore === 'number' ? rightScan.overallScore : 75;
          const scoreDelta = rightScore - leftScore;
          const pimpleDelta = (rightScan.pimpleCount ?? 0) - (leftScan.pimpleCount ?? 0);

          return (
            <div className="glass-card-luxury border border-slate-800 rounded-3xl p-6 space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                <div>
                  <h2 className="text-lg font-black text-white flex items-center gap-2">
                    <GitCompareArrows className="w-5 h-5 text-cyan-400" />
                    <span>Previous vs. Current Report Comparison</span>
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Compare two saved scans for {userProfile.name} to track changes in clarity, oiliness, and score.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Baseline / Previous</label>
                    <select
                      value={leftScan.id}
                      onChange={(e) => setCompareLeftId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-teal-500"
                    >
                      {history.map((item, i) => (
                        <option key={item.id || i} value={item.id}>
                          {new Date(item.date).toLocaleDateString()} — Score {item.overallScore ?? 75} ({item.skinType})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-teal-400 mb-1">Current / Target</label>
                    <select
                      value={rightScan.id}
                      onChange={(e) => setCompareRightId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-teal-500/40 text-xs text-slate-100 focus:outline-none focus:border-teal-400"
                    >
                      {history.map((item, i) => (
                        <option key={item.id || i} value={item.id}>
                          {new Date(item.date).toLocaleDateString()} — Score {item.overallScore ?? 75} ({item.skinType})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Overall Skin Score</span>
                  <div className="flex items-baseline justify-between">
                    <span className="text-sm text-slate-400 font-mono">{leftScore} → <strong className="text-white text-xl">{rightScore}</strong></span>
                    <span className={`inline-flex items-center gap-0.5 text-xs font-bold px-2 py-0.5 rounded-full ${
                      scoreDelta > 0
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : scoreDelta < 0
                        ? 'bg-rose-500/15 text-rose-300'
                        : 'bg-slate-800 text-slate-300'
                    }`}>
                      {scoreDelta > 0 ? <ArrowUpRight className="w-3.5 h-3.5" /> : scoreDelta < 0 ? <ArrowDownRight className="w-3.5 h-3.5" /> : null}
                      <span>{scoreDelta > 0 ? `+${scoreDelta}` : scoreDelta}</span>
                    </span>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Active Blemishes</span>
                  <div className="flex items-baseline justify-between">
                    <span className="text-sm text-slate-400 font-mono">{leftScan.pimpleCount ?? 0} → <strong className="text-white text-xl">{rightScan.pimpleCount ?? 0}</strong></span>
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                      pimpleDelta < 0
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : pimpleDelta > 0
                        ? 'bg-rose-500/15 text-rose-300'
                        : 'bg-slate-800 text-slate-300'
                    }`}>
                      {pimpleDelta > 0 ? `+${pimpleDelta}` : pimpleDelta}
                    </span>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Detected Skin Type & Sebum</span>
                  <div className="text-xs text-slate-200 space-y-1">
                    <div>Previous: <strong className="text-slate-300">{leftScan.skinType}</strong> ({leftScan.oilinessLevel || 'Balanced'})</div>
                    <div>Current: <strong className="text-teal-300">{rightScan.skinType}</strong> ({rightScan.oilinessLevel || 'Balanced'})</div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { label: 'Previous Scan Summary', scan: leftScan },
                  { label: 'Current Scan Summary', scan: rightScan }
                ].map(({ label, scan }, index) => (
                  <div key={index} className="p-5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-teal-400">{label}</span>
                      <span className="text-[11px] font-mono text-slate-400">
                        {new Date(scan.date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-white">{scan.skinCondition}</p>
                    <p className="text-xs text-slate-400 leading-relaxed">{scan.summaryText}</p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <span className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-300">
                        Confidence: <strong className="text-teal-300">{scan.confidence}%</strong>
                      </span>
                      <span className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-300">
                        Regions: <strong>{scan.acneRegions?.length ? scan.acneRegions.join(', ') : 'Clear'}</strong>
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectReport(scan)}
                      className="text-xs font-bold text-teal-300 hover:text-teal-200 inline-flex items-center gap-1 pt-1"
                    >
                      <span>Open Full Report</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          );
        })()
      ) : (
        /* Timeline List of Scan Records */
        <div className="space-y-4">
          {filteredHistory.length > 0 ? (
            filteredHistory.map((item, idx) => {
              const score = typeof item.overallScore === 'number'
                ? item.overallScore
                : (item.acneDetected ? 75 : 85);

              return (
                <motion.div
                  key={item.id || idx}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.04 }}
                  onClick={() => onSelectReport(item)}
                  className="group glass-card-luxury border border-slate-800 hover:border-teal-500/50 rounded-2xl p-5 shadow-lg transition-all cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-4 backdrop-blur-md hover:scale-[1.01]"
                >
                  <div className="flex items-start gap-4">
                    {/* Score Gauge */}
                    <div className="w-14 h-14 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col items-center justify-center shrink-0 group-hover:scale-105 transition-transform shadow-inner">
                      <span className="text-base font-black text-teal-400 font-mono">{score}</span>
                      <span className="text-[8px] text-slate-400 font-mono uppercase font-bold">SCORE</span>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        {/* Numbered Scan Badge */}
                        <span className="text-xs font-mono font-extrabold px-2.5 py-0.5 rounded-lg bg-teal-500/15 text-teal-300 border border-teal-500/30">
                          SCAN #{String(filteredHistory.length - idx).padStart(2, '0')}
                        </span>
                        <span className="text-xs font-mono text-slate-400">
                          {new Date(item.date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
                        </span>
                        <span className="text-xs px-2 py-0.5 rounded-md font-bold bg-slate-800 text-cyan-300 border border-slate-700">
                          {item.skinType} Skin
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">
                          Confidence: <strong className="text-teal-300">{item.confidence}%</strong>
                        </span>
                      </div>

                      <p className="text-xs sm:text-sm font-semibold text-slate-200 line-clamp-1">
                        {item.skinCondition}
                      </p>

                      {/* Main Detected Conditions */}
                      <div className="flex items-center gap-2 text-xs text-slate-400 flex-wrap pt-0.5">
                        <span className="text-[10px] font-bold text-slate-500 uppercase font-mono">Main Conditions:</span>
                        <span className="text-xs text-slate-300 font-medium">
                          {item.pimpleCount > 0 ? (
                            <span className="text-rose-400 font-bold">{item.pimpleCount} active pimple{item.pimpleCount > 1 ? 's' : ''}</span>
                          ) : item.acneDetected ? (
                            <span className="text-amber-400 font-bold">Blemish activity</span>
                          ) : (
                            <span className="text-emerald-400 font-bold">Clear clarity</span>
                          )}
                        </span>
                        <span className="text-slate-600">•</span>
                        <span className="text-slate-300">
                          Sebum: <strong className="text-cyan-300">{item.oilinessLevel || 'Balanced'}</strong>
                        </span>
                        {item.darkCirclesDetected && (
                          <>
                            <span className="text-slate-600">•</span>
                            <span className="text-amber-300 font-medium">Under-eye fatigue</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end md:self-center shrink-0">
                    {onDeleteScan && (
                      confirmDeleteId === item.id ? (
                        <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            disabled={deletingId === item.id}
                            onClick={(e) => handleConfirmDelete(e, item.id)}
                            className="px-2.5 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-slate-950 text-[11px] font-black transition-all disabled:opacity-50"
                          >
                            {deletingId === item.id ? 'Deleting...' : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDeleteId(null);
                            }}
                            className="px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-bold transition-all"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setConfirmDeleteId(item.id);
                          }}
                          className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-rose-500/40 hover:bg-rose-500/10 text-slate-400 hover:text-rose-300 transition-all"
                          title="Delete this scan record"
                          aria-label="Delete scan record"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )
                    )}

                    <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-500/10 border border-teal-500/25 group-hover:bg-teal-500 group-hover:text-slate-950 text-xs font-bold text-teal-300 transition-all">
                      <span>VIEW REPORT</span>
                      <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>
                </motion.div>
              );
            })
          ) : history.length === 0 ? (
            <div className="p-12 text-center bg-slate-900 border border-slate-800 rounded-3xl max-w-lg mx-auto space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-teal-500/10 border border-teal-500/20 text-teal-400 flex items-center justify-center mx-auto">
                <FileText className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-white">No Previous Scans Stored</h3>
              <p className="text-xs text-slate-400">
                You don't have any skin scan records saved in Firebase yet. Complete your first 10-second facial scan to start tracking your skin health timeline over time.
              </p>
              <button
                type="button"
                onClick={onNewScanClick}
                className="px-6 py-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs inline-flex items-center gap-2 shadow-lg shadow-teal-500/20 transition-all"
              >
                <Camera className="w-4 h-4" />
                <span>Start First Skin Scan</span>
              </button>
            </div>
          ) : (
            <div className="p-8 text-center bg-slate-900 border border-slate-800 rounded-2xl text-slate-400 text-xs">
              No scan records match your search filter "{searchTerm}".
            </div>
          )}
        </div>
      )}

    </div>
  );
};

