import React, { useState } from 'react';
import { Sparkles, Info, ShieldAlert, CheckCircle2, Target, Eye, Activity, Droplets } from 'lucide-react';
import { SkinAnalysisResult, DetailedZoneResult } from '../types';

interface InteractiveFaceZoneMapProps {
  report: SkinAnalysisResult;
  capturedFrame?: string;
  activeZone?: string;
  onSelectZone?: (zoneKey: string) => void;
}

export const InteractiveFaceZoneMap: React.FC<InteractiveFaceZoneMapProps> = ({
  report,
  capturedFrame,
  activeZone: propActiveZone,
  onSelectZone
}) => {
  const [internalActiveZone, setInternalActiveZone] = useState<string>('Forehead');
  const [hoveredZone, setHoveredZone] = useState<string | null>(null);

  const activeZoneKey = propActiveZone || internalActiveZone;

  const handleZoneClick = (zoneKey: string) => {
    setInternalActiveZone(zoneKey);
    if (onSelectZone) {
      onSelectZone(zoneKey);
    }
  };

  const detailedZones = report.detailedZones || {
    Forehead: {
      region: 'Forehead',
      blemishesCount: 0,
      linkedSystem: 'Nervous / Digestive System',
      severity: 'NONE',
      description: 'Clear texture with no active breakouts, though slight tension lines may appear due to study stress.',
      possibleCauses: ['Academic stress', 'Screen time fatigue'],
      recommendations: ['Maintain regular sleep schedules', 'Gentle daily hydration']
    },
    Cheeks: {
      region: 'Cheeks',
      blemishesCount: 0,
      linkedSystem: 'Respiratory / Circulatory System',
      severity: 'NONE',
      description: 'Smooth and even texture with a healthy natural tone and no significant irritation.',
      possibleCauses: ['Good baseline barrier function'],
      recommendations: ['Use a gentle, hydrating cleanser', 'Apply daily broad-spectrum sunscreen']
    },
    'Perioral / Chin': {
      region: 'Perioral / Chin',
      blemishesCount: 1,
      linkedSystem: 'Hormonal System',
      severity: 'MILD',
      description: 'A benign mole or spot is present on the lower chin area, along with minor natural pigment variation.',
      possibleCauses: ['Normal physiological skin variation', 'Hormonal fluctuations common in early twenties'],
      recommendations: ['Monitor any moles for changes in size or color', 'Keep the area clean and moisturized']
    },
    'Nose / T-Zone': {
      region: 'Nose / T-Zone',
      blemishesCount: 1,
      linkedSystem: 'Digestive / Sebum System',
      severity: 'MILD',
      description: 'Slight pore visibility along nasal bridge with mild surface oil sheen.',
      possibleCauses: ['T-zone oiliness and pore congestion'],
      recommendations: ['Use 2% Salicylic Acid wash', 'Apply lightweight oil-free hydration']
    }
  };

  const selectedZoneData: DetailedZoneResult = detailedZones[activeZoneKey] || {
    region: activeZoneKey,
    blemishesCount: 0,
    linkedSystem: 'Dermatological System',
    severity: 'NONE',
    description: 'Normal skin barrier balance observed.',
    possibleCauses: ['Standard physiological baseline'],
    recommendations: ['Maintain daily hydration & sunscreen routine']
  };

  const getSeverityBadge = (severity: string) => {
    const s = (severity || '').toUpperCase();
    if (s === 'SEVERE') return 'bg-rose-500 text-slate-950 font-black px-2.5 py-1 rounded-full text-[10px] uppercase tracking-wider';
    if (s === 'MODERATE' || s === 'MILD') return 'bg-amber-400 text-slate-950 font-black px-2.5 py-1 rounded-full text-[10px] uppercase tracking-wider';
    return 'bg-emerald-400 text-slate-950 font-black px-2.5 py-1 rounded-full text-[10px] uppercase tracking-wider';
  };

  const isDrySkin = report.skinType === 'Dry';

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 text-left">
      
      {/* Title & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-widest text-teal-400">Interactive Visual Facial Mapping</span>
            {isDrySkin && (
              <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 flex items-center gap-1">
                <Droplets className="w-3 h-3 text-cyan-400" /> Dry Skin Calibrated
              </span>
            )}
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-white mt-0.5">
            Zone-by-Zone Skin Health Visual Map
          </h2>
        </div>

        <p className="text-xs text-slate-400 max-w-sm">
          Click or tap any zone on the visual face diagram below to view mapped skin health telemetry and targeted remedies.
        </p>
      </div>

      {/* Main Grid: Face Map Canvas on Left, Selected Zone Results on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* LEFT COLUMN: Visual Face Map Overlay (5 cols) */}
        <div className="lg:col-span-5 bg-slate-950/80 border border-slate-800 rounded-3xl p-4 sm:p-6 relative flex flex-col items-center justify-center overflow-hidden">
          
          <div className="w-full flex items-center justify-between mb-3 text-xs font-bold text-slate-400">
            <span className="flex items-center gap-1.5 text-teal-400">
              <Target className="w-4 h-4 animate-pulse" />
              <span>FACIAL TELEMETRY OVERLAY</span>
            </span>
            <span className="text-[11px] text-slate-500 font-mono">SCAN ID #8841</span>
          </div>

          {/* Facial Image / Graphic Container */}
          <div className="relative w-64 h-80 sm:w-72 sm:h-96 rounded-2xl overflow-hidden border-2 border-teal-500/30 shadow-2xl bg-slate-900 group">
            
            {/* Captured Base Image or Synthetic Silhouette */}
            {capturedFrame ? (
              <img
                src={capturedFrame}
                alt="Captured Face Scan"
                className="w-full h-full object-cover opacity-90 transition-transform duration-500 group-hover:scale-105"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-b from-slate-900 via-slate-950 to-slate-900 flex items-center justify-center relative">
                {/* Synthetic Face Silhouette */}
                <div className="w-48 h-64 border-2 border-teal-500/20 rounded-[100px] flex items-center justify-center">
                  <div className="w-36 h-48 border border-teal-500/10 rounded-[80px]" />
                </div>
              </div>
            )}

            {/* SVG Visual Zone Mapping Hotspots */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 120">
              
              {/* Forehead Polygon Zone */}
              <polygon
                points="25,18 75,18 70,38 30,38"
                className={`transition-all duration-300 pointer-events-auto cursor-pointer ${
                  activeZoneKey === 'Forehead'
                    ? 'fill-teal-500/30 stroke-teal-400 stroke-[1.5]'
                    : hoveredZone === 'Forehead'
                    ? 'fill-teal-500/20 stroke-teal-300 stroke-1'
                    : 'fill-teal-500/10 stroke-teal-500/40 stroke-1'
                }`}
                onClick={() => handleZoneClick('Forehead')}
                onMouseEnter={() => setHoveredZone('Forehead')}
                onMouseLeave={() => setHoveredZone(null)}
              />

              {/* Nose / Central T-Zone Polygon */}
              <polygon
                points="42,38 58,38 55,68 45,68"
                className={`transition-all duration-300 pointer-events-auto cursor-pointer ${
                  activeZoneKey === 'Nose / T-Zone'
                    ? 'fill-cyan-500/30 stroke-cyan-400 stroke-[1.5]'
                    : hoveredZone === 'Nose / T-Zone'
                    ? 'fill-cyan-500/20 stroke-cyan-300 stroke-1'
                    : 'fill-cyan-500/10 stroke-cyan-500/40 stroke-1'
                }`}
                onClick={() => handleZoneClick('Nose / T-Zone')}
                onMouseEnter={() => setHoveredZone('Nose / T-Zone')}
                onMouseLeave={() => setHoveredZone(null)}
              />

              {/* Cheeks Zone (Left & Right Overlay) */}
              <ellipse
                cx="28" cy="58" rx="14" ry="16"
                className={`transition-all duration-300 pointer-events-auto cursor-pointer ${
                  activeZoneKey === 'Cheeks'
                    ? 'fill-indigo-500/30 stroke-indigo-400 stroke-[1.5]'
                    : hoveredZone === 'Cheeks'
                    ? 'fill-indigo-500/20 stroke-indigo-300 stroke-1'
                    : 'fill-indigo-500/10 stroke-indigo-500/40 stroke-1'
                }`}
                onClick={() => handleZoneClick('Cheeks')}
                onMouseEnter={() => setHoveredZone('Cheeks')}
                onMouseLeave={() => setHoveredZone(null)}
              />

              <ellipse
                cx="72" cy="58" rx="14" ry="16"
                className={`transition-all duration-300 pointer-events-auto cursor-pointer ${
                  activeZoneKey === 'Cheeks'
                    ? 'fill-indigo-500/30 stroke-indigo-400 stroke-[1.5]'
                    : hoveredZone === 'Cheeks'
                    ? 'fill-indigo-500/20 stroke-indigo-300 stroke-1'
                    : 'fill-indigo-500/10 stroke-indigo-500/40 stroke-1'
                }`}
                onClick={() => handleZoneClick('Cheeks')}
                onMouseEnter={() => setHoveredZone('Cheeks')}
                onMouseLeave={() => setHoveredZone(null)}
              />

              {/* Perioral / Chin Polygon */}
              <polygon
                points="32,75 68,75 62,100 38,100"
                className={`transition-all duration-300 pointer-events-auto cursor-pointer ${
                  activeZoneKey === 'Perioral / Chin'
                    ? 'fill-amber-500/30 stroke-amber-400 stroke-[1.5]'
                    : hoveredZone === 'Perioral / Chin'
                    ? 'fill-amber-500/20 stroke-amber-300 stroke-1'
                    : 'fill-amber-500/10 stroke-amber-500/40 stroke-1'
                }`}
                onClick={() => handleZoneClick('Perioral / Chin')}
                onMouseEnter={() => setHoveredZone('Perioral / Chin')}
                onMouseLeave={() => setHoveredZone(null)}
              />
            </svg>

            {/* Pulsating Target Pins */}
            {/* Forehead Pin */}
            <button
              type="button"
              onClick={() => handleZoneClick('Forehead')}
              className="absolute top-[22%] left-[48%] -translate-x-1/2 -translate-y-1/2 group/pin z-10"
            >
              <span className={`w-3 h-3 rounded-full block ${activeZoneKey === 'Forehead' ? 'bg-teal-400 ring-4 ring-teal-400/30 animate-pulse' : 'bg-teal-300/70'}`} />
              <span className="absolute left-1/2 -translate-x-1/2 top-4 text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-slate-950/90 text-teal-300 border border-teal-500/30 whitespace-nowrap">
                FOREHEAD
              </span>
            </button>

            {/* Nose / T-Zone Pin */}
            <button
              type="button"
              onClick={() => handleZoneClick('Nose / T-Zone')}
              className="absolute top-[48%] left-[50%] -translate-x-1/2 -translate-y-1/2 group/pin z-10"
            >
              <span className={`w-3 h-3 rounded-full block ${activeZoneKey === 'Nose / T-Zone' ? 'bg-cyan-400 ring-4 ring-cyan-400/30 animate-pulse' : 'bg-cyan-300/70'}`} />
              <span className="absolute left-1/2 -translate-x-1/2 top-4 text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-slate-950/90 text-cyan-300 border border-cyan-500/30 whitespace-nowrap">
                NOSE / T-ZONE
              </span>
            </button>

            {/* Cheeks Pin */}
            <button
              type="button"
              onClick={() => handleZoneClick('Cheeks')}
              className="absolute top-[52%] left-[24%] -translate-x-1/2 -translate-y-1/2 group/pin z-10"
            >
              <span className={`w-3 h-3 rounded-full block ${activeZoneKey === 'Cheeks' ? 'bg-indigo-400 ring-4 ring-indigo-400/30 animate-pulse' : 'bg-indigo-300/70'}`} />
              <span className="absolute left-1/2 -translate-x-1/2 top-4 text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-slate-950/90 text-indigo-300 border border-indigo-500/30 whitespace-nowrap">
                CHEEKS
              </span>
            </button>

            {/* Chin Pin */}
            <button
              type="button"
              onClick={() => handleZoneClick('Perioral / Chin')}
              className="absolute top-[78%] left-[50%] -translate-x-1/2 -translate-y-1/2 group/pin z-10"
            >
              <span className={`w-3 h-3 rounded-full block ${activeZoneKey === 'Perioral / Chin' ? 'bg-amber-400 ring-4 ring-amber-400/30 animate-pulse' : 'bg-amber-300/70'}`} />
              <span className="absolute left-1/2 -translate-x-1/2 top-4 text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-slate-950/90 text-amber-300 border border-amber-500/30 whitespace-nowrap">
                CHIN
              </span>
            </button>

          </div>

          {/* Quick Zone Selector Buttons */}
          <div className="w-full grid grid-cols-2 gap-1.5 mt-4">
            {[
              { key: 'Forehead', label: 'Forehead' },
              { key: 'Nose / T-Zone', label: 'Nose / T-Zone' },
              { key: 'Cheeks', label: 'Cheeks' },
              { key: 'Perioral / Chin', label: 'Perioral / Chin' }
            ].map((z) => (
              <button
                key={z.key}
                type="button"
                onClick={() => handleZoneClick(z.key)}
                className={`py-1.5 px-2 rounded-xl text-[11px] font-bold transition-all border ${
                  activeZoneKey === z.key
                    ? 'bg-teal-500 text-slate-950 border-teal-400 shadow-md font-black'
                    : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
                }`}
              >
                {z.label}
              </button>
            ))}
          </div>

        </div>

        {/* RIGHT COLUMN: Specific Mapped Zone Health Results (7 cols) */}
        <div className="lg:col-span-7 bg-slate-950/60 border border-slate-800 rounded-3xl p-6 space-y-5">
          
          {/* Header of Selected Zone */}
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-800">
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-teal-400 block">
                Mapped Zone Telemetry
              </span>
              <h3 className="text-2xl font-black text-white">{selectedZoneData.region}</h3>
              <p className="text-xs text-slate-400 mt-0.5 font-medium">
                Linked Body System: <strong className="text-teal-300">{selectedZoneData.linkedSystem}</strong>
              </p>
            </div>

            <div className="flex flex-col items-end gap-1">
              <span className={getSeverityBadge(selectedZoneData.severity)}>
                {selectedZoneData.severity || 'NONE'}
              </span>
              <div className="flex items-center gap-2 text-[10px] text-slate-400 font-mono">
                <span className="text-rose-400">Pimples: <strong>{selectedZoneData.blemishesCount ?? 0}</strong></span>
                <span>•</span>
                <span className="text-amber-400">Scars: <strong>{selectedZoneData.scarsCount ?? 0}</strong></span>
              </div>
            </div>
          </div>

          {/* Zone Description & Visual Observation */}
          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-1">
            <h4 className="text-xs font-extrabold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-teal-400" />
              <span>Zone Observation & Findings</span>
            </h4>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed italic">
              "{selectedZoneData.description}"
            </p>
          </div>

          {/* Skin Type Impact & Specific Status */}
          <div className="grid grid-cols-2 gap-3">
            
            {/* Moisture & Hydration Index */}
            <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800">
              <span className="text-[10px] font-extrabold uppercase text-slate-400 block mb-1">
                Zone Moisture Level
              </span>
              <div className="flex items-center gap-2">
                <span className={`text-lg font-black ${isDrySkin ? 'text-amber-400' : 'text-emerald-400'}`}>
                  {isDrySkin ? 'Dry (Low 35%)' : 'Balanced (68%)'}
                </span>
              </div>
            </div>

            {/* Sebum / Oil Index */}
            <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800">
              <span className="text-[10px] font-extrabold uppercase text-slate-400 block mb-1">
                Zone Sebum / Shine
              </span>
              <div className="flex items-center gap-2">
                <span className="text-lg font-black text-cyan-400">
                  {selectedZoneData.oiliness ? `${selectedZoneData.oiliness} Sebum` : (report.skinType === 'Oily' ? 'High Sebum' : selectedZoneData.region.includes('Nose') ? 'Moderate Sebum' : 'Balanced')}
                </span>
              </div>
            </div>

          </div>

          {/* Possible Causes */}
          <div>
            <h4 className="text-xs font-extrabold text-cyan-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-cyan-400" />
              <span>Key Trigger Factors for {selectedZoneData.region}</span>
            </h4>
            <ul className="space-y-1.5">
              {(selectedZoneData.possibleCauses || ['Academic study stress', 'Screen glare fatigue']).map((cause, idx) => (
                <li key={idx} className="text-xs text-slate-300 flex items-start gap-2 bg-slate-900/80 p-2 rounded-xl border border-slate-800/80">
                  <span className="text-cyan-400 font-bold">•</span>
                  <span>{cause}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Zone-Specific Recommendations */}
          <div>
            <h4 className="text-xs font-extrabold text-teal-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-teal-400" />
              <span>Targeted Recommendations for {selectedZoneData.region}</span>
            </h4>
            <ul className="space-y-1.5">
              {(selectedZoneData.recommendations || ['Apply daily hydrating moisturizer', 'Avoid touching face']).map((rec, idx) => (
                <li key={idx} className="text-xs text-slate-300 flex items-start gap-2 bg-slate-900/80 p-2 rounded-xl border border-slate-800/80">
                  <CheckCircle2 className="w-3.5 h-3.5 text-teal-400 shrink-0 mt-0.5" />
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </div>

        </div>

      </div>

    </div>
  );
};
