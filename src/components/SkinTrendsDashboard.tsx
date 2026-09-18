import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  LineChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine
} from 'recharts';
import {
  TrendingUp,
  TrendingDown,
  Activity,
  Award,
  Sparkles,
  Target,
  Calendar,
  Layers,
  CheckCircle2,
  AlertCircle,
  BarChart3,
  Flame,
  ShieldCheck,
  Clock,
  ArrowUpRight,
  Eye,
  Info,
  ChevronRight,
  Sliders,
  Filter
} from 'lucide-react';
import { SkinAnalysisResult, UserProfile } from '../types';
import { motion } from 'motion/react';

interface SkinTrendsDashboardProps {
  history: SkinAnalysisResult[];
  userProfile: UserProfile;
  onSelectReport?: (report: SkinAnalysisResult) => void;
  onNewScanClick?: () => void;
}

type MetricViewMode = 'score' | 'blemishes' | 'dual';
type TimeRangeFilter = 'all' | '30d' | '90d' | 'recent5';

export const SkinTrendsDashboard: React.FC<SkinTrendsDashboardProps> = ({
  history,
  userProfile,
  onSelectReport,
  onNewScanClick
}) => {
  const [metricMode, setMetricMode] = useState<MetricViewMode>('score');
  const [timeRange, setTimeRange] = useState<TimeRangeFilter>('all');

  // Sort scans chronologically (earliest scan first) - strictly from real Firebase history
  const sortedHistory = useMemo(() => {
    return [...(history || [])].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );
  }, [history]);

  // Apply time-range filter
  const filteredScans = useMemo(() => {
    if (timeRange === 'all') return sortedHistory;
    const now = Date.now();
    if (timeRange === '30d') {
      const thirtyDaysAgo = now - 30 * 24 * 60 * 60 * 1000;
      return sortedHistory.filter((item) => new Date(item.date).getTime() >= thirtyDaysAgo);
    }
    if (timeRange === '90d') {
      const ninetyDaysAgo = now - 90 * 24 * 60 * 60 * 1000;
      return sortedHistory.filter((item) => new Date(item.date).getTime() >= ninetyDaysAgo);
    }
    if (timeRange === 'recent5') {
      return sortedHistory.slice(-5);
    }
    return sortedHistory;
  }, [sortedHistory, timeRange]);

  // Map to chart-ready format
  const chartData = useMemo(() => {
    return filteredScans.map((item, index) => {
      const d = new Date(item.date);
      const formattedDate = d.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric'
      });
      const formattedTime = d.toLocaleTimeString(undefined, {
        hour: '2-digit',
        minute: '2-digit'
      });
      const fullDate = `${formattedDate}, ${formattedTime}`;

      const score = typeof item.overallScore === 'number'
        ? item.overallScore
        : (item.acneDetected ? 75 : 85);

      return {
        index: index + 1,
        scanId: item.id || `scan-${index}`,
        date: formattedDate,
        time: formattedTime,
        fullDate,
        overallScore: score,
        pimpleCount: item.pimpleCount ?? item.blemishCount ?? (item.acneDetected ? 1 : 0),
        skinType: item.skinType || 'Normal',
        condition: item.skinCondition || 'Normal skin surface',
        rawItem: item
      };
    });
  }, [filteredScans]);

  // Key metrics calculation
  const metrics = useMemo(() => {
    if (chartData.length === 0) {
      return {
        firstScore: 0,
        latestScore: 0,
        scoreDiff: 0,
        percentChange: 0,
        avgScore: 0,
        maxScore: 0,
        minScore: 0,
        totalScans: 0,
        firstPimples: 0,
        latestPimples: 0,
        pimpleDiff: 0,
        scoreVelocity: 0
      };
    }

    const firstScore = chartData[0]?.overallScore || 0;
    const latestScore = chartData[chartData.length - 1]?.overallScore || 0;
    const scoreDiff = latestScore - firstScore;
    const percentChange = firstScore > 0 ? Math.round((scoreDiff / firstScore) * 100) : 0;
    const avgScore = Math.round(
      chartData.reduce((acc, curr) => acc + curr.overallScore, 0) / chartData.length
    );
    const maxScore = Math.max(...chartData.map((d) => d.overallScore));
    const minScore = Math.min(...chartData.map((d) => d.overallScore));

    const firstPimples = chartData[0]?.pimpleCount || 0;
    const latestPimples = chartData[chartData.length - 1]?.pimpleCount || 0;
    const pimpleDiff = latestPimples - firstPimples;

    // Velocity in points per scan / week
    const velocity = chartData.length > 1
      ? Number((scoreDiff / (chartData.length - 1)).toFixed(1))
      : 0;

    return {
      firstScore,
      latestScore,
      scoreDiff,
      percentChange,
      avgScore,
      maxScore,
      minScore,
      totalScans: chartData.length,
      firstPimples,
      latestPimples,
      pimpleDiff,
      scoreVelocity: velocity
    };
  }, [chartData]);

  // Score status badge generator
  const getScoreStatusBadge = (score: number) => {
    if (score >= 90) return { label: 'Optimal Glow', color: 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30' };
    if (score >= 80) return { label: 'Healthy Barrier', color: 'text-teal-300 bg-teal-500/15 border-teal-500/30' };
    if (score >= 70) return { label: 'Moderate Balance', color: 'text-amber-300 bg-amber-500/15 border-amber-500/30' };
    return { label: 'Barrier Care Needed', color: 'text-rose-300 bg-rose-500/15 border-rose-500/30' };
  };

  // Custom recharts tooltip
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const status = getScoreStatusBadge(data.overallScore);
      return (
        <div className="bg-slate-950/95 border border-teal-500/50 rounded-2xl p-4 shadow-2xl backdrop-blur-xl text-xs space-y-2.5 z-50 min-w-[240px]">
          <div className="text-[10px] font-mono font-bold text-slate-400 border-b border-slate-800 pb-1.5 flex items-center justify-between gap-3">
            <span>{data.fullDate}</span>
            <span className="text-teal-400 font-bold bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
              Checkpoint #{data.index}
            </span>
          </div>

          <div className="flex items-center justify-between gap-4">
            <span className="text-slate-300 font-bold">Overall Score:</span>
            <div className="flex items-center gap-1.5">
              <span className="text-base font-black font-mono text-teal-300">
                {data.overallScore}
              </span>
              <span className="text-[10px] text-slate-400 font-mono">/100</span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-400 text-[11px]">Rating:</span>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${status.color}`}>
              {status.label}
            </span>
          </div>

          <div className="flex items-center justify-between gap-4 text-slate-400 text-[11px]">
            <span>Active Blemishes:</span>
            <span className={`font-bold font-mono ${data.pimpleCount > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
              {data.pimpleCount} {data.pimpleCount === 1 ? 'spot' : 'spots'}
            </span>
          </div>

          <div className="flex items-center justify-between gap-4 text-slate-400 text-[11px]">
            <span>Skin Type:</span>
            <span className="font-bold text-slate-200">{data.skinType}</span>
          </div>

          {onSelectReport && (
            <div className="pt-1.5 border-t border-slate-800 text-[10px] text-teal-400 font-bold text-center flex items-center justify-center gap-1">
              <span>Click node to open scan report</span>
              <ChevronRight className="w-3 h-3" />
            </div>
          )}
        </div>
      );
    }
    return null;
  };

  const handleChartClick = (state: any) => {
    if (onSelectReport && state && state.activePayload && state.activePayload.length > 0) {
      const selected = state.activePayload[0].payload.rawItem;
      if (selected) {
        onSelectReport(selected);
      }
    }
  };

  const currentStatus = getScoreStatusBadge(metrics.latestScore);

  return (
    <div className="space-y-6">
      
      {/* Top Banner & Control Deck */}
      <div className="bg-slate-900/95 border border-slate-800 rounded-3xl p-6 shadow-2xl backdrop-blur-xl space-y-6">
        
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-gradient-to-r from-teal-500/20 to-emerald-500/20 text-teal-300 border border-teal-500/30 tracking-wider flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-teal-400" />
                <span>Skin Trends Analytics</span>
              </span>
              <span className="text-xs text-slate-400 font-mono">
                {metrics.totalScans} {metrics.totalScans === 1 ? 'Checkpoint' : 'Checkpoints Tracked'}
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-extrabold text-white flex items-center gap-2.5">
              <Activity className="w-6 h-6 text-teal-400" />
              <span>Skin Health Score Trajectory</span>
            </h2>

            <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
              Visualize your longitudinal progression in <strong className="text-teal-300">overallScore</strong> over time. Track barrier resilience recovery, spot reduction velocity, and hydration improvements.
            </p>
          </div>

          {/* Interactive Metric Mode & Time Filters */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2.5">
            {/* Metric Mode Filter */}
            <div className="flex items-center bg-slate-950 p-1 rounded-2xl border border-slate-800">
              <button
                type="button"
                id="btn-trend-metric-score"
                onClick={() => setMetricMode('score')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  metricMode === 'score'
                    ? 'bg-teal-500 text-slate-950 shadow-md shadow-teal-500/20 font-black'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <TrendingUp className="w-3.5 h-3.5" />
                <span>Overall Score</span>
              </button>

              <button
                type="button"
                id="btn-trend-metric-blemishes"
                onClick={() => setMetricMode('blemishes')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  metricMode === 'blemishes'
                    ? 'bg-rose-500 text-white shadow-md shadow-rose-500/20 font-black'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <AlertCircle className="w-3.5 h-3.5" />
                <span>Blemishes</span>
              </button>

              <button
                type="button"
                id="btn-trend-metric-dual"
                onClick={() => setMetricMode('dual')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  metricMode === 'dual'
                    ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20 font-black'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Dual View</span>
              </button>
            </div>

            {/* Time Filter Pills */}
            <div className="flex items-center bg-slate-950 p-1 rounded-2xl border border-slate-800">
              {[
                { id: 'all', label: 'All' },
                { id: '30d', label: '30D' },
                { id: 'recent5', label: 'Last 5' }
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTimeRange(t.id as any)}
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all ${
                    timeRange === t.id
                      ? 'bg-slate-800 text-teal-300 border border-teal-500/30'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 4 Core Progress KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          
          {/* 1. Current Overall Score */}
          <div className="bg-slate-950/80 p-4 rounded-2xl border border-slate-800/80 flex flex-col justify-between space-y-2 hover:border-slate-700 transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Current Score</span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${currentStatus.color}`}>
                {currentStatus.label}
              </span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-black text-teal-400 font-mono tracking-tight">{metrics.latestScore}</span>
              <span className="text-xs text-slate-400 font-mono">/100</span>
            </div>
            <span className="text-[11px] text-slate-400 font-medium">Latest diagnostic checkup</span>
          </div>

          {/* 2. Net Progress Trajectory vs Baseline */}
          <div className="bg-slate-950/80 p-4 rounded-2xl border border-slate-800/80 flex flex-col justify-between space-y-2 hover:border-slate-700 transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Net Trajectory</span>
              <span className="text-[10px] font-mono text-slate-400">Baseline: {metrics.firstScore}</span>
            </div>
            <div className="flex items-center gap-2">
              {metrics.totalScans <= 1 ? (
                <>
                  <Activity className="w-6 h-6 text-teal-400 shrink-0" />
                  <span className="text-2xl font-black text-teal-300 font-mono">Baseline</span>
                  <span className="text-xs font-bold text-slate-400 font-mono">({metrics.firstScore}/100)</span>
                </>
              ) : metrics.scoreDiff > 0 ? (
                <>
                  <TrendingUp className="w-6 h-6 text-emerald-400 shrink-0" />
                  <span className="text-3xl font-black text-emerald-400 font-mono">+{metrics.scoreDiff}</span>
                  <span className="text-xs font-bold text-emerald-300 font-mono">({metrics.percentChange > 0 ? `+${metrics.percentChange}%` : '0%'})</span>
                </>
              ) : metrics.scoreDiff === 0 ? (
                <>
                  <Activity className="w-6 h-6 text-teal-400 shrink-0" />
                  <span className="text-3xl font-black text-teal-300 font-mono">0</span>
                  <span className="text-xs font-bold text-slate-400 font-mono">pts (Stable)</span>
                </>
              ) : (
                <>
                  <TrendingDown className="w-6 h-6 text-rose-400 shrink-0" />
                  <span className="text-3xl font-black text-rose-400 font-mono">{metrics.scoreDiff}</span>
                  <span className="text-xs font-bold text-rose-300 font-mono">({metrics.percentChange}%)</span>
                </>
              )}
            </div>
            <span className="text-[11px] text-slate-400 font-medium">
              {metrics.totalScans <= 1 ? 'Awaiting subsequent scan for delta' : metrics.scoreDiff > 0 ? 'Consistent barrier gain' : metrics.scoreDiff === 0 ? 'Equilibrium maintained' : 'Stress variance'}
            </span>
          </div>

          {/* 3. Score Velocity & Momentum */}
          <div className="bg-slate-950/80 p-4 rounded-2xl border border-slate-800/80 flex flex-col justify-between space-y-2 hover:border-slate-700 transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Progress Velocity</span>
              <Flame className="w-4 h-4 text-amber-400" />
            </div>
            <div className="flex items-baseline gap-1.5">
              {metrics.totalScans <= 1 ? (
                <span className="text-2xl font-black font-mono text-slate-500">—</span>
              ) : (
                <>
                  <span className={`text-3xl font-black font-mono ${metrics.scoreVelocity >= 0 ? 'text-amber-400' : 'text-rose-400'}`}>
                    {metrics.scoreVelocity > 0 ? `+${metrics.scoreVelocity}` : metrics.scoreVelocity}
                  </span>
                  <span className="text-xs text-slate-400 font-mono">pts / scan</span>
                </>
              )}
            </div>
            <span className="text-[11px] text-slate-400 font-medium">
              {metrics.totalScans <= 1 ? 'Requires 2+ scans for velocity' : 'Average gain per scan cycle'}
            </span>
          </div>

          {/* 4. All-Time Peak Glow */}
          <div className="bg-slate-950/80 p-4 rounded-2xl border border-slate-800/80 flex flex-col justify-between space-y-2 hover:border-slate-700 transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Peak Score</span>
              <Award className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-black text-cyan-400 font-mono">{metrics.maxScore}</span>
              <span className="text-xs text-slate-400 font-mono">/100</span>
            </div>
            <span className="text-[11px] text-slate-400 font-medium">Historical high • Avg: {metrics.avgScore}/100</span>
          </div>

        </div>

        {/* Single Scan Notification (Purely dynamic, no fake demo points) */}
        {history.length === 1 && (
          <div className="p-4 rounded-2xl bg-gradient-to-r from-teal-950/40 via-slate-900 to-slate-950 border border-teal-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-teal-500/20 text-teal-300 border border-teal-500/30 flex items-center justify-center shrink-0 mt-0.5">
                <Info className="w-4 h-4" />
              </div>
              <div className="space-y-0.5">
                <h4 className="text-xs font-bold text-white flex items-center gap-2">
                  <span>1 Scan Recorded • Baseline Point Plotted</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-teal-500/20 text-teal-300 border border-teal-500/30">
                    Real Diagnostic Score: {history[0]?.overallScore}/100
                  </span>
                </h4>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  1 scan recorded. Complete future scans over time to see your progress trend line develop.
                </p>
              </div>
            </div>

            {onNewScanClick && (
              <button
                type="button"
                onClick={onNewScanClick}
                className="px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs shadow-md shadow-teal-500/20 transition-all flex items-center gap-1.5 self-end sm:self-center shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Perform New Scan</span>
              </button>
            )}
          </div>
        )}

        {/* Zero Scans Empty State */}
        {history.length === 0 && (
          <div className="p-8 rounded-2xl bg-slate-950/80 border border-slate-800 text-center space-y-3">
            <Sparkles className="w-8 h-8 text-teal-400 mx-auto" />
            <h3 className="text-base font-bold text-white">No Scans Recorded Yet</h3>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Complete your first facial scan to generate your real clinical baseline and start plotting your skin score trajectory.
            </p>
            {onNewScanClick && (
              <button
                type="button"
                onClick={onNewScanClick}
                className="px-5 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs shadow-lg shadow-teal-500/20 transition-all inline-flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                <span>Start First Scan</span>
              </button>
            )}
          </div>
        )}

        {/* PRIMARY RECHARTS LINE CHART CONTAINER */}
        <div className="space-y-2 pt-2">
          <div className="flex items-center justify-between text-xs text-slate-400 px-1">
            <span className="font-semibold text-slate-300 flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-teal-400" />
              <span>Overall Score Progression Line</span>
            </span>
            <span className="text-[11px] font-mono text-slate-400">
              {history.length === 1 ? '1 real scan checkpoint' : 'Hover nodes for scan breakdown • Click node to open report'}
            </span>
          </div>

          <div className="w-full h-[330px] sm:h-[360px] bg-slate-950/60 p-4 rounded-2xl border border-slate-800/80">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={chartData}
                onClick={handleChartClick}
                margin={{ top: 20, right: 25, left: -10, bottom: 5 }}
                className="cursor-pointer"
              >
                <defs>
                  {/* Score Area Glow Gradient */}
                  <linearGradient id="scoreTrendGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#0f172a" stopOpacity={0.0} />
                  </linearGradient>

                  {/* Blemish Area Gradient */}
                  <linearGradient id="blemishTrendGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#0f172a" stopOpacity={0.0} />
                  </linearGradient>
                </defs>

                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />

                <XAxis
                  dataKey="date"
                  stroke="#64748b"
                  fontSize={11}
                  tickLine={false}
                  axisLine={{ stroke: '#334155' }}
                  padding={{ left: 50, right: 50 }}
                />

                {/* Left Y Axis for Overall Score (0 to 100) */}
                <YAxis
                  yAxisId="left"
                  domain={[40, 100]}
                  ticks={[40, 60, 80, 100]}
                  stroke="#64748b"
                  fontSize={11}
                  tickLine={false}
                  axisLine={{ stroke: '#334155' }}
                />

                {/* Right Y Axis for Blemishes in Dual Mode */}
                {metricMode === 'dual' && (
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    domain={[0, Math.max(4, ...chartData.map((d) => d.pimpleCount + 1))]}
                    stroke="#f43f5e"
                    fontSize={11}
                    tickLine={false}
                    axisLine={{ stroke: '#471626' }}
                  />
                )}

                <Tooltip content={<CustomTooltip />} />

                {/* Reference Target Lines */}
                {(metricMode === 'score' || metricMode === 'dual') && (
                  <>
                    <ReferenceLine
                      yAxisId="left"
                      y={85}
                      stroke="#10b981"
                      strokeDasharray="4 4"
                      strokeWidth={1.5}
                      label={{
                        value: 'Optimal Barrier Benchmark (85+)',
                        fill: '#34d399',
                        fontSize: 10,
                        position: 'insideTopRight'
                      }}
                    />
                  </>
                )}

                {/* Main Overall Score Area & Line */}
                {(metricMode === 'score' || metricMode === 'dual') && (
                  <Area
                    yAxisId="left"
                    type="monotone"
                    dataKey="overallScore"
                    name="Overall Score"
                    stroke="#14b8a6"
                    strokeWidth={3.5}
                    fillOpacity={1}
                    fill="url(#scoreTrendGradient)"
                    activeDot={{
                      r: 8,
                      fill: '#2dd4bf',
                      stroke: '#0f172a',
                      strokeWidth: 3
                    }}
                    dot={{
                      r: 5,
                      fill: '#0d9488',
                      stroke: '#5eead4',
                      strokeWidth: 2
                    }}
                  />
                )}

                {/* Blemishes / Spots Line */}
                {(metricMode === 'blemishes' || metricMode === 'dual') && (
                  <Line
                    yAxisId={metricMode === 'dual' ? 'right' : 'left'}
                    type="monotone"
                    dataKey="pimpleCount"
                    name="Active Blemishes"
                    stroke="#f43f5e"
                    strokeWidth={2.5}
                    strokeDasharray={metricMode === 'dual' ? '4 4' : undefined}
                    dot={{
                      r: 5,
                      fill: '#be123c',
                      stroke: '#fda4af',
                      strokeWidth: 2
                    }}
                    activeDot={{
                      r: 7,
                      fill: '#f43f5e',
                      stroke: '#0f172a',
                      strokeWidth: 2
                    }}
                  />
                )}

                {metricMode === 'dual' && (
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '12px' }} />
                )}
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Progress Milestones & Actionable Insights Section */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 pt-1">
          
          {/* Milestone 1: Baseline Established */}
          <div className="bg-slate-950/70 p-4 rounded-2xl border border-slate-800 flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 flex items-center justify-center shrink-0 mt-0.5">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div className="space-y-0.5 min-w-0">
              <span className="text-[10px] font-black uppercase tracking-wider text-emerald-400">Milestone 1</span>
              <h4 className="text-xs font-bold text-white">Baseline Logged</h4>
              <p className="text-[11px] text-slate-400">
                Starting score established at <strong className="text-slate-200">{metrics.firstScore}/100</strong>.
              </p>
            </div>
          </div>

          {/* Milestone 2: 80+ Barrier Target */}
          <div className="bg-slate-950/70 p-4 rounded-2xl border border-slate-800 flex items-start gap-3">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
              metrics.latestScore >= 80
                ? 'bg-teal-500/15 text-teal-300 border border-teal-500/30'
                : 'bg-slate-800 text-slate-400 border border-slate-700'
            }`}>
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div className="space-y-0.5 min-w-0">
              <span className="text-[10px] font-black uppercase tracking-wider text-teal-400">Milestone 2</span>
              <h4 className="text-xs font-bold text-white">Optimal Barrier (80+)</h4>
              <p className="text-[11px] text-slate-400">
                {metrics.latestScore >= 80 ? (
                  <span className="text-teal-300 font-semibold">Unlocked ({metrics.latestScore}/100 achieved)</span>
                ) : (
                  <span>In progress ({80 - metrics.latestScore} pts to target)</span>
                )}
              </p>
            </div>
          </div>

          {/* Milestone 3: Blemish Reduction */}
          <div className="bg-slate-950/70 p-4 rounded-2xl border border-slate-800 flex items-start gap-3">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
              metrics.latestPimples === 0
                ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                : 'bg-slate-800 text-slate-400 border border-slate-700'
            }`}>
              <Target className="w-4 h-4" />
            </div>
            <div className="space-y-0.5 min-w-0">
              <span className="text-[10px] font-black uppercase tracking-wider text-cyan-400">Milestone 3</span>
              <h4 className="text-xs font-bold text-white">Clarity & Spot Reduction</h4>
              <p className="text-[11px] text-slate-400">
                {metrics.totalScans > 1 && metrics.pimpleDiff < 0 ? (
                  <span className="text-emerald-300 font-semibold">{Math.abs(metrics.pimpleDiff)} spots reduced since baseline!</span>
                ) : metrics.latestPimples === 0 ? (
                  <span className="text-cyan-300 font-semibold">Clear epidermal surface (0 spots)</span>
                ) : (
                  <span>{metrics.latestPimples} localized spot{metrics.latestPimples > 1 ? 's' : ''} monitored</span>
                )}
              </p>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};
