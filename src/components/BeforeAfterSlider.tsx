import React, { useState, useRef, useCallback } from 'react';
import { motion } from 'motion/react';
import { SlidersHorizontal, Sparkles, Layers, Eye } from 'lucide-react';
import { VisiaSpectrumMode } from './FaceScanner';

interface BeforeAfterSliderProps {
  originalImage?: string;
  reportScore?: number;
  skinType?: string;
}

export const BeforeAfterSlider: React.FC<BeforeAfterSliderProps> = ({
  originalImage,
  reportScore = 88,
  skinType = 'Dry'
}) => {
  const [sliderPos, setSliderPos] = useState(50); // percentage 0 to 100
  const [isDragging, setIsDragging] = useState(false);
  const [filterMode, setFilterMode] = useState<VisiaSpectrumMode>('cross_polarized');
  const containerRef = useRef<HTMLDivElement | null>(null);

  const handleMove = useCallback((clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
    setSliderPos(percentage);
  }, []);

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length > 0) {
      handleMove(e.touches[0].clientX);
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging) {
      handleMove(e.clientX);
    }
  };

  const spectrumOptions: { id: VisiaSpectrumMode; label: string; filterClass: string; desc: string; color: string }[] = [
    {
      id: 'cross_polarized',
      label: 'Vascular Erythema',
      filterClass: 'saturate-200 contrast-150 hue-rotate-[-20deg] brightness-95',
      desc: 'Subsurface redness & broken capillaries',
      color: '#f43f5e'
    },
    {
      id: 'uv_spots',
      label: 'UV Sun Damage (365nm)',
      filterClass: 'invert contrast-175 brightness-90 sepia-50 hue-rotate-[180deg]',
      desc: 'Deep UV melanin & subsurface photo-aging',
      color: '#38bdf8'
    },
    {
      id: 'porphyrins',
      label: 'Porphyrin Bacteria',
      filterClass: 'invert brightness-110 contrast-200 sepia-100 hue-rotate-[240deg]',
      desc: 'Fluorescence excitation of C. acnes bacterial colonies',
      color: '#a855f7'
    },
    {
      id: 'red_areas',
      label: 'Thermal Barrier Map',
      filterClass: 'hue-rotate-[140deg] contrast-200 brightness-100 saturate-200',
      desc: 'Inflammatory heat mapping of irritated zones',
      color: '#fb7185'
    }
  ];

  const currentOption = spectrumOptions.find((o) => o.id === filterMode) || spectrumOptions[0];

  // Default synthetic skin pattern if no camera photo provided
  const placeholderFace = (
    <div className="w-full h-full bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 flex flex-col items-center justify-center p-6 text-center select-none">
      <div className="w-28 h-28 rounded-full border-2 border-dashed border-teal-400/40 flex items-center justify-center mb-3 relative">
        <div className="w-20 h-20 rounded-full bg-teal-500/10 border border-teal-500/30 flex items-center justify-center">
          <Layers className="w-8 h-8 text-teal-400" />
        </div>
        <div className="absolute top-1 right-2 w-2.5 h-2.5 bg-rose-400 rounded-full animate-ping" />
      </div>
      <p className="text-xs font-mono text-slate-300 font-bold">GLOWAI HIGH-RES SPECTRAL MAPPING</p>
      <p className="text-[11px] text-slate-500 mt-1">Comparing Surface Baseline vs. Subsurface Multi-Spectrum</p>
    </div>
  );

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl backdrop-blur-xl space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-teal-500/20 to-cyan-500/20 border border-teal-500/30 text-teal-400 flex items-center justify-center shadow-md shadow-teal-500/10">
            <SlidersHorizontal className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xl font-bold text-white tracking-tight">Interactive Spectral Split-Slider</h3>
              <span className="text-[9px] font-mono uppercase font-black px-2 py-0.5 rounded-full bg-teal-500/20 text-teal-300 border border-teal-500/30">
                Figma-Grade UI
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Drag the divider line horizontally to inspect subsurface layers under different optical wavelengths
            </p>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-950/80 p-1.5 rounded-2xl border border-slate-800">
          {spectrumOptions.map((opt) => (
            <button
              key={opt.id}
              onClick={() => setFilterMode(opt.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                filterMode === opt.id
                  ? 'bg-teal-500 text-slate-950 font-bold shadow-md shadow-teal-500/20'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              {opt.label.split(' ')[0]}
            </button>
          ))}
        </div>
      </div>

      {/* Comparison Viewport */}
      <div className="space-y-3">
        <div
          ref={containerRef}
          onMouseDown={() => setIsDragging(true)}
          onMouseUp={() => setIsDragging(false)}
          onMouseLeave={() => setIsDragging(false)}
          onMouseMove={handleMouseMove}
          onTouchMove={handleTouchMove}
          className="relative w-full aspect-[16/9] sm:aspect-[21/9] rounded-2xl overflow-hidden border-2 border-slate-700/80 shadow-2xl cursor-ew-resize select-none bg-slate-950"
        >
          {/* Base Layer: Filtered Spectrum */}
          <div className="absolute inset-0 w-full h-full">
            {originalImage ? (
              <img
                src={originalImage}
                alt="Multi-Spectrum View"
                className={`w-full h-full object-cover ${currentOption.filterClass}`}
              />
            ) : (
              <div className={`w-full h-full ${currentOption.filterClass}`}>
                {placeholderFace}
              </div>
            )}

            {/* Right Tag */}
            <div className="absolute top-4 right-4 bg-slate-950/80 backdrop-blur-md border border-slate-700/80 px-3 py-1 rounded-xl text-xs font-mono font-bold text-white shadow-lg pointer-events-none flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: currentOption.color }} />
              <span>{currentOption.label}</span>
            </div>
          </div>

          {/* Top Layer: Original Surface (Clipped via sliderPos %) */}
          <div
            className="absolute inset-0 w-full h-full overflow-hidden transition-none"
            style={{ width: `${sliderPos}%` }}
          >
            <div className="absolute inset-0 w-full h-full" style={{ width: containerRef.current?.clientWidth || '100%' }}>
              {originalImage ? (
                <img
                  src={originalImage}
                  alt="Original Surface View"
                  className="w-full h-full object-cover"
                />
              ) : (
                placeholderFace
              )}
            </div>

            {/* Left Tag */}
            <div className="absolute top-4 left-4 bg-slate-950/80 backdrop-blur-md border border-slate-700/80 px-3 py-1 rounded-xl text-xs font-mono font-bold text-teal-300 shadow-lg pointer-events-none flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-teal-400" />
              <span>Surface Baseline</span>
            </div>
          </div>

          {/* Vertical Glowing Divider Line */}
          <div
            className="absolute top-0 bottom-0 w-1 bg-gradient-to-b from-teal-300 via-white to-cyan-300 shadow-[0_0_20px_rgba(45,212,191,0.9)] pointer-events-none"
            style={{ left: `${sliderPos}%`, transform: 'translateX(-50%)' }}
          >
            {/* Center Tactile Handle Pill */}
            <motion.div 
              whileHover={{ scale: 1.15 }}
              animate={{ scale: isDragging ? 1.12 : 1 }}
              transition={{ type: 'spring', stiffness: 400, damping: 25 }}
              className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 left-1/2 w-9 h-9 rounded-full bg-white text-slate-950 flex items-center justify-center shadow-2xl border-2 border-slate-950 ring-4 ring-teal-400/50 font-bold text-xs pointer-events-auto transition-shadow ${
                isDragging ? 'cursor-grabbing shadow-[0_0_25px_rgba(45,212,191,0.8)]' : 'cursor-grab'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4 text-slate-950" />
            </motion.div>
          </div>
        </div>

        {/* Caption & Instructions */}
        <div className="flex flex-wrap items-center justify-between text-xs text-slate-400 px-1 font-mono">
          <div className="flex items-center gap-2">
            <span className="text-teal-400 font-bold">◄ Left:</span> Natural Surface RGB
            <span className="text-slate-600">|</span>
            <span className="font-bold" style={{ color: currentOption.color }}>Right: ►</span> {currentOption.desc}
          </div>
          <div className="text-slate-500">
            Position: <span className="text-white font-bold">{Math.round(sliderPos)}%</span>
          </div>
        </div>
      </div>

    </div>
  );
};
