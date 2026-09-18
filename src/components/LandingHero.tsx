import React from 'react';
import { motion } from 'motion/react';
import { Sparkles, Camera, ArrowRight, ShieldCheck, Activity, Heart, Eye } from 'lucide-react';

interface LandingHeroProps {
  onStartAnalysis: () => void;
  onLoginClick: () => void;
  isAuthenticated?: boolean;
}

export const LandingHero: React.FC<LandingHeroProps> = ({
  onStartAnalysis,
  onLoginClick,
  isAuthenticated = false
}) => {
  const pillars = [
    { title: 'Analyze', desc: 'Real-time multi-spectral optical evaluation of epidermal clarity, hydration, and pore structures.' },
    { title: 'Understand', desc: 'Detailed zone breakdown linking skin surface patterns to personalized wellness factors.' },
    { title: 'Personalize', desc: 'Evidence-based ingredient pairings, fruit nutrition suggestions, and daily barrier routines.' },
    { title: 'Track', desc: 'Longitudinal telemetry graphs tracking your barrier recovery and skincare progress over time.' }
  ];

  return (
    <div className="w-full max-w-6xl mx-auto px-4 py-8 sm:py-14">
      {/* Hero Badge & Heading */}
      <div className="text-center space-y-4 max-w-3xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-500/10 border border-teal-500/30 text-teal-300 text-xs font-bold shadow-lg shadow-teal-500/10"
        >
          <Sparkles className="w-3.5 h-3.5 text-teal-400" />
          <span>Intelligent Clinical Diagnostics</span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="text-4xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-tight"
        >
          Glow<span className="text-gradient-teal">AI</span>
          <span className="block text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-300 mt-2">
            AI-Powered Facial Skin Analysis
          </span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-sm sm:text-base text-slate-400 max-w-2xl mx-auto leading-relaxed"
        >
          Visual optical telemetry, localized zone mapping, and adaptive routines designed to understand your skin barrier and enhance your daily skincare results.
        </motion.p>

        {/* Action Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-4"
        >
          <button
            type="button"
            id="landing-btn-start-scan"
            onClick={onStartAnalysis}
            className="w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-gradient-to-r from-teal-400 to-emerald-400 hover:from-teal-300 hover:to-emerald-300 text-slate-950 font-black text-sm inline-flex items-center justify-center gap-2 shadow-xl shadow-teal-500/25 transition-all hover:scale-105 active:scale-95 cursor-pointer"
          >
            <Camera className="w-4 h-4" />
            <span>Start Your Skin Analysis</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          {!isAuthenticated && (
            <button
              type="button"
              id="landing-btn-login"
              onClick={onLoginClick}
              className="w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 hover:border-teal-500/40 text-slate-100 font-bold text-sm inline-flex items-center justify-center gap-2 transition-all hover:scale-105 active:scale-95 cursor-pointer"
            >
              <span>Login</span>
            </button>
          )}
        </motion.div>
      </div>

      {/* 4 Pillars Grid: Analyze, Understand, Personalize, Track */}
      <motion.div
        initial={{ opacity: 0, y: 25 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-12"
      >
        {pillars.map((pillar, idx) => (
          <div
            key={pillar.title}
            className="p-5 rounded-3xl glass-card-luxury border border-white/10 hover:border-teal-500/30 transition-all duration-300 shadow-xl group hover:scale-[1.02]"
          >
            <div className="w-9 h-9 rounded-xl bg-teal-500/10 border border-teal-500/20 text-teal-400 font-black text-xs flex items-center justify-center mb-3.5 group-hover:bg-teal-500/20 transition-colors">
              0{idx + 1}
            </div>
            <h3 className="text-base font-black text-white tracking-wide mb-1.5 flex items-center gap-1.5">
              <span>{pillar.title}</span>
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              {pillar.desc}
            </p>
          </div>
        ))}
      </motion.div>
    </div>
  );
};
