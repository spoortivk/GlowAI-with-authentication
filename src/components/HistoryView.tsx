import React, { useState } from 'react';
import {
  History,
  Calendar,
  Camera,
  ChevronRight,
  FileText,
  Search,
  TrendingUp,
  ListFilter,
  Sparkles
} from 'lucide-react';
import { SkinAnalysisResult, UserProfile } from '../types';
import { SkinTrendsDashboard } from './SkinTrendsDashboard';
import { motion } from 'motion/react';

interface HistoryViewProps {
  history: SkinAnalysisResult[];
  userProfile: UserProfile;
  onSelectReport: (report: SkinAnalysisResult) => void;
  onNewScanClick: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  history,
  userProfile,
  onSelectReport,
  onNewScanClick
}) => {
  const [activeSubView, setActiveSubView] = useState<'trends' | 'logs'>('trends');
  const [searchTerm, setSearchTerm] = useState('');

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

                  <div className="flex items-center gap-2 self-end md:self-center px-4 py-2 rounded-xl bg-teal-500/10 border border-teal-500/25 group-hover:bg-teal-500 group-hover:text-slate-950 text-xs font-bold text-teal-300 transition-all shrink-0">
                    <span>VIEW REPORT</span>
                    <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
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

