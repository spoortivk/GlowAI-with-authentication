import React, { useState } from 'react';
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
  BarChart3
} from 'lucide-react';
import { SkinAnalysisResult } from '../types';

interface ScoreTrendChartProps {
  history: SkinAnalysisResult[];
  onSelectReport?: (report: SkinAnalysisResult) => void;
}

type ChartMetricMode = 'score' | 'blemishes' | 'dual';

export const ScoreTrendChart: React.FC<ScoreTrendChartProps> = ({ history, onSelectReport }) => {
  const [metricMode, setMetricMode] = useState<ChartMetricMode>('score');

  if (!history || history.length === 0) {
    return null;
  }

  // Sort scans chronologically (earliest scan first)
  const sortedHistory = [...history].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  const chartData = sortedHistory.map((item, index) => {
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

    // Fallback calculation for legacy records if overallScore is missing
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
      darkCircles: item.darkCirclesDetected ? 'Detected' : 'Clear',
      rawItem: item
    };
  });

  const firstScore = chartData[0]?.overallScore || 0;
  const latestScore = chartData[chartData.length - 1]?.overallScore || 0;
  const scoreDiff = latestScore - firstScore;
  const avgScore = Math.round(
    chartData.reduce((acc, curr) => acc + curr.overallScore, 0) / chartData.length
  );
  const maxScore = Math.max(...chartData.map((d) => d.overallScore));
  const minScore = Math.min(...chartData.map((d) => d.overallScore));

  const firstPimples = chartData[0]?.pimpleCount || 0;
  const latestPimples = chartData[chartData.length - 1]?.pimpleCount || 0;
  const pimpleDiff = latestPimples - firstPimples;

  // Custom interactive recharts tooltip
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-slate-900/95 border border-teal-500/40 rounded-2xl p-4 shadow-2xl backdrop-blur-md text-xs space-y-2.5 z-50 min-w-[220px]">
          <div className="text-[10px] font-mono font-bold text-slate-400 border-b border-slate-800 pb-1.5 flex items-center justify-between gap-3">
            <span>{data.fullDate}</span>
            <span className="text-teal-400 font-bold bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
              Scan #{data.index}
            </span>
          </div>

          <div className="flex items-center justify-between gap-4">
            <span className="text-slate-300 font-bold">Skin Health Score:</span>
            <span className="text-sm font-black font-mono text-teal-300 bg-teal-500/15 px-2.5 py-0.5 rounded-lg border border-teal-500/30">
              {data.overallScore}/100
            </span>
          </div>

          <div className="flex items-center justify-between gap-4 text-slate-400 text-[11px]">
            <span>Spots & Pimples:</span>
            <span className={`font-bold font-mono ${data.pimpleCount > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
              {data.pimpleCount} {data.pimpleCount === 1 ? 'spot' : 'spots'}
            </span>
          </div>

          <div className="flex items-center justify-between gap-4 text-slate-400 text-[11px]">
            <span>Skin Type:</span>
            <span className="font-bold text-slate-200">{data.skinType}</span>
          </div>

          {onSelectReport && (
            <div className="pt-1 border-t border-slate-800 text-[10px] text-teal-400 font-semibold text-center">
              Click node to view full report ➔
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

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-6 text-slate-100 backdrop-blur-xl">
      
      {/* Header & Mode Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-teal-500/15 text-teal-300 border border-teal-500/30 tracking-wider">
              Recharts Time-Series Analytics
            </span>
            <span className="text-xs text-slate-400 font-mono">
              {chartData.length} {chartData.length === 1 ? 'Scan Recorded' : 'Scans Analyzed'}
            </span>
          </div>
          <h2 className="text-xl font-extrabold text-white mt-1 flex items-center gap-2">
            <Activity className="w-5 h-5 text-teal-400" />
            <span>Skin Health Score Trend Line</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Tracking longitudinal dermatological progression, barrier elasticity, and blemish reduction.
          </p>
        </div>

        {/* Metric Mode Filter Tabs */}
        <div className="flex items-center bg-slate-950 p-1 rounded-2xl border border-slate-800 self-start lg:self-center">
          <button
            onClick={() => setMetricMode('score')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              metricMode === 'score'
                ? 'bg-teal-500 text-slate-950 shadow-md shadow-teal-500/20'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Score (0–100)</span>
          </button>
          
          <button
            onClick={() => setMetricMode('blemishes')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              metricMode === 'blemishes'
                ? 'bg-rose-500 text-white shadow-md shadow-rose-500/20'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <AlertCircle className="w-3.5 h-3.5" />
            <span>Blemishes</span>
          </button>

          <button
            onClick={() => setMetricMode('dual')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              metricMode === 'dual'
                ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Dual View</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        
        {/* Latest Overall Score */}
        <div className="bg-slate-950/80 p-3.5 rounded-2xl border border-slate-800/80 flex flex-col justify-between">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Latest Score</span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-black text-teal-400 font-mono">{latestScore}</span>
            <span className="text-xs text-slate-400 font-mono">/ 100</span>
          </div>
          <span className="text-[10px] text-slate-400 mt-1">Current scan status</span>
        </div>

        {/* Initial Baseline Score */}
        <div className="bg-slate-950/80 p-3.5 rounded-2xl border border-slate-800/80 flex flex-col justify-between">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Initial Baseline</span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-black text-slate-200 font-mono">{firstScore}</span>
            <span className="text-xs text-slate-400 font-mono">/ 100</span>
          </div>
          <span className="text-[10px] text-slate-400 mt-1">Scan #1 baseline</span>
        </div>

        {/* Net Score Improvement / Delta */}
        <div className="bg-slate-950/80 p-3.5 rounded-2xl border border-slate-800/80 flex flex-col justify-between">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Net Progress</span>
          <div className="flex items-center gap-1.5 mt-1">
            {scoreDiff > 0 ? (
              <>
                <TrendingUp className="w-5 h-5 text-emerald-400 shrink-0" />
                <span className="text-2xl font-black text-emerald-400 font-mono">+{scoreDiff}</span>
              </>
            ) : scoreDiff === 0 ? (
              <span className="text-2xl font-black text-teal-300 font-mono">0</span>
            ) : (
              <>
                <TrendingDown className="w-5 h-5 text-rose-400 shrink-0" />
                <span className="text-2xl font-black text-rose-400 font-mono">{scoreDiff}</span>
              </>
            )}
            <span className="text-[11px] text-slate-400 font-mono">pts</span>
          </div>
          <span className="text-[10px] text-slate-400 mt-1">
            {scoreDiff > 0 ? 'Improvement gained' : scoreDiff === 0 ? 'Stable baseline' : 'Variance observed'}
          </span>
        </div>

        {/* Peak Score Achieved */}
        <div className="bg-slate-950/80 p-3.5 rounded-2xl border border-slate-800/80 flex flex-col justify-between">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Peak Score</span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-black text-cyan-400 font-mono">{maxScore}</span>
            <span className="text-xs text-slate-400 font-mono">/ 100</span>
          </div>
          <span className="text-[10px] text-slate-400 mt-1">Avg: {avgScore}/100</span>
        </div>

      </div>

      {/* Single Scan State Notice */}
      {chartData.length === 1 && (
        <div className="bg-teal-500/10 border border-teal-500/20 rounded-2xl p-4 flex items-center gap-3 text-xs text-slate-300">
          <Sparkles className="w-5 h-5 text-teal-400 shrink-0" />
          <p>
            <strong>Baseline recorded!</strong> You currently have 1 facial scan stored at <strong>{latestScore}/100</strong>. Complete periodic scans (e.g. weekly or after skincare changes) to populate multiple timeline slope markers on this Recharts trend graph.
          </p>
        </div>
      )}

      {/* Main Recharts Area & Trend Line Container */}
      <div className="w-full h-[320px] pt-2">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={chartData}
            onClick={handleChartClick}
            margin={{ top: 15, right: 20, left: -15, bottom: 5 }}
            className="cursor-pointer"
          >
            <defs>
              {/* Score Gradient Fill */}
              <linearGradient id="scoreAreaGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#2dd4bf" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#0f172a" stopOpacity={0.0} />
              </linearGradient>

              {/* Blemish Gradient Fill */}
              <linearGradient id="blemishAreaGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.3} />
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
            />

            {/* Left Y Axis for Score (0 to 100) */}
            <YAxis
              yAxisId="left"
              domain={[0, 100]}
              ticks={[0, 25, 50, 75, 100]}
              stroke="#64748b"
              fontSize={11}
              tickLine={false}
              axisLine={{ stroke: '#334155' }}
            />

            {/* Right Y Axis for Blemishes (only when dual view is active) */}
            {metricMode === 'dual' && (
              <YAxis
                yAxisId="right"
                orientation="right"
                domain={[0, Math.max(5, ...chartData.map((d) => d.pimpleCount + 1))]}
                stroke="#f43f5e"
                fontSize={11}
                tickLine={false}
                axisLine={{ stroke: '#471626' }}
              />
            )}

            <Tooltip content={<CustomTooltip />} />

            {/* Target 80+ Benchmark Reference Line */}
            {(metricMode === 'score' || metricMode === 'dual') && (
              <ReferenceLine
                yAxisId="left"
                y={80}
                stroke="#10b981"
                strokeDasharray="4 4"
                strokeWidth={1.5}
                label={{
                  value: 'Optimal Glow Target (80+)',
                  fill: '#34d399',
                  fontSize: 10,
                  position: 'insideTopRight'
                }}
              />
            )}

            {/* Overall Score Area & Line */}
            {(metricMode === 'score' || metricMode === 'dual') && (
              <Area
                yAxisId="left"
                type="monotone"
                dataKey="overallScore"
                name="Skin Health Score"
                stroke="#2dd4bf"
                strokeWidth={3}
                fillOpacity={1}
                fill="url(#scoreAreaGradient)"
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

            {/* Blemish / Pimple Count Line */}
            {(metricMode === 'blemishes' || metricMode === 'dual') && (
              <Line
                yAxisId={metricMode === 'dual' ? 'right' : 'left'}
                type="monotone"
                dataKey="pimpleCount"
                name="Blemishes & Pimples"
                stroke="#f43f5e"
                strokeWidth={2.5}
                strokeDasharray={metricMode === 'dual' ? '5 5' : undefined}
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

            {metricMode === 'dual' && <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />}
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Clinical Progression Assessment Bar */}
      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-300">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-teal-500/10 border border-teal-500/20 text-teal-400 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div>
            <p className="font-semibold text-slate-200">
              {scoreDiff > 0 ? (
                <span>
                  Positive Skincare Trajectory: Your overall skin barrier score has improved by{' '}
                  <strong className="text-emerald-400 font-mono">+{scoreDiff} points</strong> since your baseline scan.
                </span>
              ) : scoreDiff === 0 ? (
                <span>
                  Balanced Equilibrium: Your skin condition is holding steady at{' '}
                  <strong className="text-teal-300 font-mono">{latestScore}/100</strong>.
                </span>
              ) : (
                <span>
                  Mild Barrier Stress: Score shows subtle fluctuation (<strong className="text-rose-400 font-mono">{scoreDiff} pts</strong>). Maintain lipid hydration and sunscreen protection.
                </span>
              )}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Interactive Recharts trend points can be clicked to view detailed historical scan reports.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-center font-mono text-[11px] text-teal-300 bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-800 shrink-0">
          <Award className="w-4 h-4 text-teal-400" />
          <span>All-Time Peak: <strong>{maxScore}/100</strong></span>
        </div>
      </div>

    </div>
  );
};
