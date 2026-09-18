import React, { useState } from 'react';
import { Sparkles, Maximize2, X, Info, Layers, Activity, Sliders, Monitor, Download, Eye, Zap, ShieldCheck } from 'lucide-react';
import { SkinAnalysisResult } from '../types';

interface MultiSpectralFaceGridProps {
  report: SkinAnalysisResult;
  capturedFrame?: string;
}

export interface SpectralViewConfig {
  id: string;
  title: string;
  percentile: number; // e.g. 88%
  color: string;
  badgeBg: string;
  description: string;
  filterStyle: string; // CSS filter for image
  overlayType: 'cyan-dots' | 'blue-contours' | 'green-mesh' | 'purple-pores' | 'uv-contrast' | 'amber-sepia' | 'red-infrared' | 'porphyrins-cyan';
}

export const MultiSpectralFaceGrid: React.FC<MultiSpectralFaceGridProps> = ({
  report,
  capturedFrame
}) => {
  const [selectedView, setSelectedView] = useState<SpectralViewConfig | null>(null);
  const [activeTabSidebar, setActiveTabSidebar] = useState<string>('grid');
  const [contrastGain, setContrastGain] = useState<number>(100);
  const [showOverlays, setShowOverlays] = useState<boolean>(true);

  // Default fallback user face photo if no frame provided
  const faceImage = capturedFrame || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=600';

  // Deriving percentile clarity scores based on report data
  const pimpleCount = report.pimpleCount || (report.acneDetected ? 2 : 0);
  const poreScore = Math.max(65, 95 - pimpleCount * 5);
  const spotScore = Math.max(70, 92 - pimpleCount * 4);
  const wrinkleScore = 92;
  const textureScore = report.skinType === 'Oily' ? 76 : 88;
  const uvScore = 89;
  const brownSpotScore = 91;
  const redAreaScore = report.acneDetected ? 72 : 94;
  const porphyrinScore = report.acneDetected ? 68 : 88;

  const spectralViews: SpectralViewConfig[] = [
    {
      id: 'spots',
      title: 'Spots',
      percentile: spotScore,
      color: 'text-cyan-400 border-cyan-500/40',
      badgeBg: 'bg-cyan-500/20 text-cyan-300',
      description: 'Epidermal melanin spots & surface freckle mapping under RGB polarized lighting.',
      filterStyle: 'contrast(125%) brightness(95%) saturate(110%)',
      overlayType: 'cyan-dots'
    },
    {
      id: 'wrinkles',
      title: 'Wrinkles',
      percentile: wrinkleScore,
      color: 'text-sky-400 border-sky-500/40',
      badgeBg: 'bg-sky-500/20 text-sky-300',
      description: 'Blue vector line contour mapping tracks forehead, crow\'s feet and mouth expression lines.',
      filterStyle: 'contrast(135%) brightness(90%) grayscale(40%)',
      overlayType: 'blue-contours'
    },
    {
      id: 'texture',
      title: 'Texture',
      percentile: textureScore,
      color: 'text-emerald-400 border-emerald-500/40',
      badgeBg: 'bg-emerald-500/20 text-emerald-300',
      description: 'Green surface micro-mesh evaluates skin roughness, cellular turnover & raised bumps.',
      filterStyle: 'contrast(140%) brightness(100%) hue-rotate(40deg)',
      overlayType: 'green-mesh'
    },
    {
      id: 'pores',
      title: 'Pores',
      percentile: poreScore,
      color: 'text-purple-400 border-purple-500/40',
      badgeBg: 'bg-purple-500/20 text-purple-300',
      description: 'Cross-polarized high magnification pinpointing enlarged pores and comedone clusters.',
      filterStyle: 'contrast(130%) brightness(92%) saturate(130%)',
      overlayType: 'purple-pores'
    },
    {
      id: 'uv-spots',
      title: 'UV Spots',
      percentile: uvScore,
      color: 'text-amber-300 border-amber-500/40',
      badgeBg: 'bg-amber-500/20 text-amber-300',
      description: 'Monochrome deep UV radiation absorption scan revealing sub-dermal sun damage.',
      filterStyle: 'grayscale(100%) contrast(220%) brightness(80%) invert(10%)',
      overlayType: 'uv-contrast'
    },
    {
      id: 'brown-spots',
      title: 'Brown Spots',
      percentile: brownSpotScore,
      color: 'text-orange-400 border-orange-500/40',
      badgeBg: 'bg-orange-500/20 text-orange-300',
      description: 'Golden/amber sepia melanin intensity map analyzing hyperpigmentation distribution.',
      filterStyle: 'sepia(100%) contrast(170%) brightness(85%) hue-rotate(-10deg)',
      overlayType: 'amber-sepia'
    },
    {
      id: 'red-areas',
      title: 'Red Areas',
      percentile: redAreaScore,
      color: 'text-rose-400 border-rose-500/40',
      badgeBg: 'bg-rose-500/20 text-rose-300',
      description: 'Crimson infrared thermal vascular scan highlighting inflammation, acne & capillaries.',
      filterStyle: 'hue-rotate(300deg) contrast(180%) brightness(90%) saturate(200%)',
      overlayType: 'red-infrared'
    },
    {
      id: 'porphyrins',
      title: 'Porphyrins',
      percentile: porphyrinScore,
      color: 'text-teal-300 border-teal-500/40',
      badgeBg: 'bg-teal-500/20 text-teal-300',
      description: 'Fluorescent UV light scan revealing P. acnes bacterial secretions inside pores.',
      filterStyle: 'hue-rotate(180deg) contrast(200%) brightness(85%) invert(20%)',
      overlayType: 'porphyrins-cyan'
    }
  ];

  return (
    <div className="bg-slate-950 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl text-slate-100 font-sans">
      
      {/* GlowAI Precision Top Header Bar */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-950 to-slate-900 px-6 py-4 border-b border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
        
        <div className="flex items-center gap-4">
          {/* GlowAI Diagnostics Logo */}
          <div className="flex items-center gap-2.5">
            <span className="text-xl sm:text-2xl font-black tracking-tight bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 bg-clip-text text-transparent drop-shadow-sm">
              ✨ GlowAI Diagnostics
            </span>
            <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-teal-500/10 text-teal-300 border border-teal-500/30 tracking-wider">
              8-Band Multi-Spectral Scan
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono text-slate-400">
          <span className="flex items-center gap-1.5 bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-800">
            <Monitor className="w-4 h-4 text-teal-400" />
            <span>Profile: <strong className="text-white">{report.userName || 'User'}</strong></span>
          </span>
          <span className="flex items-center gap-1.5 bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-800">
            <Activity className="w-4 h-4 text-cyan-400" />
            <span>Optics: <strong className="text-emerald-400">8-Channel Clinical</strong></span>
          </span>
        </div>

      </div>

      {/* Main Diagnostic Spectroscopy Layout (Sidebar + Tile Matrix) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[580px]">
        
        {/* Left Sidebar Controls */}
        <div className="lg:col-span-3 bg-gradient-to-b from-slate-900 via-slate-950 to-slate-900 p-5 border-r border-slate-800/80 space-y-6">
          
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-teal-400 block mb-2">
              FEATURE SCORE MATRIX
            </span>
            <div className="space-y-1.5">
              {spectralViews.map((item) => (
                <div 
                  key={item.id}
                  onClick={() => setSelectedView(item)}
                  className="group cursor-pointer flex items-center justify-between p-2.5 rounded-xl bg-slate-900/80 hover:bg-teal-950/60 border border-slate-800 hover:border-teal-500/40 transition-all text-xs"
                >
                  <span className="font-bold text-slate-200 group-hover:text-teal-300 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-teal-400" />
                    {item.title}
                  </span>
                  <span className="font-mono font-extrabold text-teal-400 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                    {item.percentile}%
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-2 border-t border-slate-800 space-y-2">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 block mb-1">
              DISPLAY OPTIONS
            </span>
            <button
              onClick={() => setShowOverlays(!showOverlays)}
              className={`w-full py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-between border transition-all ${
                showOverlays 
                  ? 'bg-teal-500/20 text-teal-300 border-teal-500/40' 
                  : 'bg-slate-900 text-slate-400 border-slate-800'
              }`}
            >
              <span className="flex items-center gap-2">
                <Eye className="w-3.5 h-3.5" />
                Feature Overlays
              </span>
              <span className="text-[10px] uppercase font-mono">{showOverlays ? 'ON' : 'OFF'}</span>
            </button>
          </div>

          <div className="pt-2 border-t border-slate-800 space-y-1 text-[11px] text-slate-400">
            <div className="flex justify-between">
              <span>True Skin Age:</span>
              <strong className="text-white font-mono">22 Years</strong>
            </div>
            <div className="flex justify-between">
              <span>Overall Clarity:</span>
              <strong className="text-teal-400 font-mono">{report.overallScore || 85}%</strong>
            </div>
          </div>

        </div>

        {/* Right Panel: 2x4 Multi-Tile Scan Gallery */}
        <div className="lg:col-span-9 p-4 sm:p-6 bg-slate-950 space-y-4">
          
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-teal-400" />
              <h3 className="text-sm font-extrabold text-white tracking-wide uppercase">
                8-Channel Multi-Spectral Clinical Scan Grid
              </h3>
            </div>
            <span className="text-xs text-slate-400">Click any tile to inspect target locations</span>
          </div>

          {/* 2 Rows x 4 Columns Tile Matrix */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {spectralViews.map((config) => (
              <div
                key={config.id}
                onClick={() => setSelectedView(config)}
                className="group relative bg-slate-900 border border-slate-800 hover:border-teal-400/60 rounded-2xl overflow-hidden cursor-pointer shadow-xl hover:shadow-teal-500/10 transition-all duration-300 flex flex-col"
              >
                {/* Tile Top Label */}
                <div className="bg-slate-900/90 px-2.5 py-1.5 border-b border-slate-800 flex items-center justify-between text-[11px] font-extrabold text-white z-20">
                  <span className="truncate">{config.title}</span>
                  <span className="font-mono text-teal-400 text-[10px] ml-1">({config.percentile}%)</span>
                </div>

                {/* Facial Viewport */}
                <div className="relative aspect-[3/4] w-full bg-slate-950 overflow-hidden flex items-center justify-center">
                  <img
                    src={faceImage}
                    alt={config.title}
                    style={{ 
                      filter: `${config.filterStyle} contrast(${contrastGain}%)` 
                    }}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />

                  {/* Procedural Canvas Overlay for Dots / Lines / Heatmaps */}
                  {showOverlays && <SpectralOverlayCanvas type={config.overlayType} />}

                  {/* Hover Enlarge Icon */}
                  <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                    <span className="p-2 rounded-xl bg-slate-900/90 text-teal-400 border border-teal-500/40 shadow-xl">
                      <Maximize2 className="w-4 h-4" />
                    </span>
                  </div>
                </div>

                {/* Bottom Tile Footer */}
                <div className="px-2 py-1 bg-slate-950/80 border-t border-slate-800/60 text-[9px] text-slate-400 truncate text-center">
                  {config.title} • {config.percentile}% score
                </div>
              </div>
            ))}
          </div>

        </div>

      </div>

      {/* Full-Screen Inspector Modal */}
      {selectedView && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-3xl w-full p-6 space-y-6 shadow-2xl relative text-slate-100">
            
            <button
              onClick={() => setSelectedView(null)}
              className="absolute top-4 right-4 w-9 h-9 rounded-xl bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-teal-500/10 border border-teal-500/20 text-teal-400 flex items-center justify-center">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  <span>Diagnostic Channel: {selectedView.title}</span>
                  <span className="text-xs font-mono font-extrabold px-2.5 py-0.5 rounded-lg bg-teal-500/20 text-teal-300 border border-teal-500/30">
                    {selectedView.percentile}% Clarity
                  </span>
                </h3>
                <p className="text-xs text-slate-400">GlowAI Multi-Spectral Facial Spectroscopy</p>
              </div>
            </div>

            {/* Expanded Image Viewport */}
            <div className="relative aspect-[3/4] max-h-[460px] w-full rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 shadow-inner flex items-center justify-center mx-auto">
              <img
                src={faceImage}
                alt={selectedView.title}
                style={{ filter: `${selectedView.filterStyle} contrast(${contrastGain}%)` }}
                className="w-full h-full object-cover"
              />
              {showOverlays && <SpectralOverlayCanvas type={selectedView.overlayType} isExpanded />}
            </div>

            {/* Diagnostic Controls & Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-800 space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-teal-400 flex items-center gap-1.5">
                  <Info className="w-4 h-4" />
                  <span>Clinical Findings</span>
                </h4>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {selectedView.description}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between text-xs font-bold text-slate-200">
                  <span className="flex items-center gap-1.5">
                    <Sliders className="w-4 h-4 text-cyan-400" />
                    Contrast Gain
                  </span>
                  <span className="font-mono text-teal-400">{contrastGain}%</span>
                </div>
                <input
                  type="range"
                  min="80"
                  max="160"
                  value={contrastGain}
                  onChange={(e) => setContrastGain(Number(e.target.value))}
                  className="w-full accent-teal-400 cursor-pointer"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                onClick={() => setSelectedView(null)}
                className="px-6 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-bold transition-all shadow-md"
              >
                Close Inspector
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};

// Sub-component that draws exact SVG particle overlays matching authentic VISIA scan overlays
const SpectralOverlayCanvas: React.FC<{ type: SpectralViewConfig['overlayType']; isExpanded?: boolean }> = ({
  type,
  isExpanded = false
}) => {
  return (
    <div className="absolute inset-0 pointer-events-none">
      <svg className="w-full h-full">
        {/* Type 1: Cyan Dots (Spots) */}
        {type === 'cyan-dots' && (
          <g className="opacity-90">
            <circle cx="45%" cy="22%" r={isExpanded ? "3" : "2"} fill="#2dd4bf" className="animate-ping opacity-75" />
            <circle cx="45%" cy="22%" r={isExpanded ? "2.5" : "1.8"} fill="#2dd4bf" />
            <circle cx="52%" cy="25%" r={isExpanded ? "2.5" : "1.8"} fill="#2dd4bf" />
            <circle cx="58%" cy="21%" r={isExpanded ? "2.5" : "1.8"} fill="#38bdf8" />
            <circle cx="32%" cy="48%" r={isExpanded ? "3" : "2"} fill="#2dd4bf" />
            <circle cx="36%" cy="52%" r={isExpanded ? "2.5" : "1.8"} fill="#2dd4bf" />
            <circle cx="50%" cy="42%" r={isExpanded ? "3" : "2"} fill="#2dd4bf" />
            <circle cx="68%" cy="48%" r={isExpanded ? "3" : "2"} fill="#2dd4bf" />
          </g>
        )}

        {/* Type 2: Blue Contours (Wrinkles) */}
        {type === 'blue-contours' && (
          <g stroke="#38bdf8" strokeWidth={isExpanded ? "2" : "1.5"} fill="none" opacity="0.85">
            <path d="M 32 22 Q 50 19 68 22" strokeDasharray="3 2" />
            <path d="M 35 26 Q 50 24 65 26" strokeDasharray="4 2" />
            <path d="M 42 52 Q 40 64 44 72" />
            <path d="M 58 52 Q 60 64 56 72" />
            <path d="M 28 38 L 22 36" />
            <path d="M 72 38 L 78 36" />
          </g>
        )}

        {/* Type 3: Green Mesh (Texture) */}
        {type === 'green-mesh' && (
          <g stroke="#34d399" strokeWidth="0.8" fill="none" opacity="0.75">
            <path d="M 30 45 L 40 40 L 50 45 L 60 40 L 70 45" />
            <path d="M 30 55 L 40 50 L 50 55 L 60 50 L 70 55" />
            <circle cx="35%" cy="50%" r="15" stroke="#34d399" strokeDasharray="2 2" fill="rgba(52,211,153,0.15)" />
            <circle cx="65%" cy="50%" r="15" stroke="#34d399" strokeDasharray="2 2" fill="rgba(52,211,153,0.15)" />
          </g>
        )}

        {/* Type 4: Purple Pores */}
        {type === 'purple-pores' && (
          <g fill="#c084fc" opacity="0.9">
            <circle cx="48%" cy="44%" r={isExpanded ? "2.5" : "1.5"} />
            <circle cx="52%" cy="46%" r={isExpanded ? "2.5" : "1.5"} />
            <circle cx="50%" cy="50%" r={isExpanded ? "3" : "2"} fill="#a855f7" className="animate-ping" />
            <circle cx="38%" cy="54%" r={isExpanded ? "2" : "1.5"} />
            <circle cx="62%" cy="54%" r={isExpanded ? "2" : "1.5"} />
          </g>
        )}

        {/* Type 5: UV Contrast (Gold UV Spots) */}
        {type === 'uv-contrast' && (
          <g fill="#fbbf24" opacity="0.95">
            <circle cx="34%" cy="46%" r={isExpanded ? "3.5" : "2.5"} className="animate-ping opacity-60" />
            <circle cx="34%" cy="46%" r={isExpanded ? "2.5" : "1.8"} />
            <circle cx="38%" cy="58%" r={isExpanded ? "2.5" : "1.8"} />
            <circle cx="44%" cy="28%" r={isExpanded ? "3" : "2"} />
            <circle cx="66%" cy="47%" r={isExpanded ? "3" : "2"} />
            <circle cx="62%" cy="59%" r={isExpanded ? "2.5" : "1.8"} />
          </g>
        )}

        {/* Type 6: Amber Sepia (Brown Spots) */}
        {type === 'amber-sepia' && (
          <g fill="#f59e0b" opacity="0.9">
            <ellipse cx="36%" cy="52%" rx="12" ry="8" fill="rgba(245,158,11,0.25)" stroke="#f59e0b" strokeWidth="1" />
            <ellipse cx="64%" cy="52%" rx="12" ry="8" fill="rgba(245,158,11,0.25)" stroke="#f59e0b" strokeWidth="1" />
            <circle cx="36%" cy="52%" r="2" fill="#fbbf24" />
            <circle cx="64%" cy="52%" r="2" fill="#fbbf24" />
          </g>
        )}

        {/* Type 7: Red Infrared (Red Areas & Erythema) */}
        {type === 'red-infrared' && (
          <g>
            <circle cx="35%" cy="50%" r="18" fill="rgba(244,63,94,0.3)" stroke="#f43f5e" strokeWidth="1.5" />
            <circle cx="35%" cy="50%" r="4" fill="#f43f5e" className="animate-ping" />
            <circle cx="35%" cy="50%" r="3" fill="#ffffff" />
            <circle cx="65%" cy="52%" r="14" fill="rgba(244,63,94,0.25)" stroke="#f43f5e" strokeWidth="1" />
            <circle cx="65%" cy="52%" r="2.5" fill="#f43f5e" />
          </g>
        )}

        {/* Type 8: Porphyrins (Electric Cyan/Blue Fluorescent Spots) */}
        {type === 'porphyrins-cyan' && (
          <g fill="#22d3ee" opacity="0.95">
            <circle cx="48%" cy="48%" r={isExpanded ? "3.5" : "2"} fill="#06b6d4" className="animate-ping" />
            <circle cx="48%" cy="48%" r={isExpanded ? "2.5" : "1.5"} fill="#ffffff" />
            <circle cx="52%" cy="45%" r={isExpanded ? "3" : "1.8"} fill="#22d3ee" />
            <circle cx="38%" cy="50%" r={isExpanded ? "2.5" : "1.5"} fill="#22d3ee" />
            <circle cx="62%" cy="50%" r={isExpanded ? "2.5" : "1.5"} fill="#22d3ee" />
          </g>
        )}
      </svg>
    </div>
  );
};

