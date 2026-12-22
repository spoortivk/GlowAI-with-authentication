import React from 'react';
import { motion } from 'motion/react';
import {
  Sparkles,
  Camera,
  Bot,
  ArrowRight,
  ShieldCheck,
  Activity,
  Layers,
  ShoppingBag,
  History,
  Lock,
  Cpu,
  Heart,
  Droplets,
  Sun,
  Eye,
  CheckCircle2,
  Database,
  Globe,
  TrendingUp,
  Apple,
  Award
} from 'lucide-react';
import { UserProfile, SkinAnalysisResult } from '../types';
import { FloatingFaceHero } from './FloatingFaceHero';

interface HomeViewProps {
  userProfile: UserProfile;
  onStartAnalysis: () => void;
  onAskGlowbot: () => void;
  onOpenShop: () => void;
  onOpenHistory: () => void;
  onOpenEngine: () => void;
  isAuthenticated: boolean;
  onLoginClick?: () => void;
  onOpenAuth?: () => void;
  latestScan?: SkinAnalysisResult | null;
}

export const HomeView: React.FC<HomeViewProps> = ({
  userProfile,
  onStartAnalysis,
  onAskGlowbot,
  onOpenShop,
  onOpenHistory,
  onOpenEngine,
  isAuthenticated,
  onLoginClick,
  onOpenAuth
}) => {
  const steps = [
    {
      num: '01',
      title: 'Optical Multi-Spectral Capture',
      desc: 'Position your face in the clinical reticle. 8-channel optical filters cancel glare and map subsurface vascular and melanin biomarkers in real time.',
      icon: Camera,
      tag: 'VISIA Spectroscopy'
    },
    {
      num: '02',
      title: 'AI Multi-Model Diagnostics',
      desc: 'Deep multimodal neural models cross-analyze sebum distribution, blemish clusters, pore dilation, and barrier integrity without bias.',
      icon: Cpu,
      tag: 'Gemini 3.6 Flash'
    },
    {
      num: '03',
      title: 'Personalized Clinical Regimen',
      desc: 'Receive tailored morning & evening skincare steps, barrier lipid repair solutions, and antioxidant Indian fruit diet pairings.',
      icon: Heart,
      tag: 'Evidence-Based Care'
    }
  ];

  const analysisCapabilities = [
    {
      title: 'Skin Type Classification',
      desc: 'Unbiased T-Zone vs U-Zone sebum separation distinguishing biological lipid sheen from ambient lighting glare.',
      stat: '98.6%',
      statLabel: 'Confidence Metric',
      color: 'teal'
    },
    {
      title: 'Blemish & Pimple Telemetry',
      desc: 'Sub-millimeter detection isolating active inflamed papules, micro-comedones, and post-inflammatory erythema (PIE).',
      stat: '5 Zones',
      statLabel: 'Localized Face Mapping',
      color: 'emerald'
    },
    {
      title: 'Vascular & Melanin Mapping',
      desc: 'Deep cross-polarized separation identifying invisible UV sun damage, lentigines, and under-eye periorbital fatigue.',
      stat: '8 Channels',
      statLabel: 'Optical Bands',
      color: 'cyan'
    },
    {
      title: '60-Day Barrier Forecasting',
      desc: 'Predictive modeling tracking moisture index, transepidermal water loss reduction, and radiant glass-skin recovery.',
      stat: '60 Days',
      statLabel: 'Progression Forecast',
      color: 'indigo'
    }
  ];

  return (
    <div className="w-full space-y-24 pb-20 overflow-x-hidden">
      
      {/* ========================================================
          HERO SECTION — 3D FLOATING FACE IMAGE HERO
      ======================================================== */}
      <FloatingFaceHero
        onStartAnalysis={onStartAnalysis}
        onAskGlowbot={onAskGlowbot}
        isAuthenticated={isAuthenticated}
        onLoginClick={onLoginClick || onOpenAuth}
        userName={userProfile?.name}
      />

      {/* ========================================================
          1. HOW GLOWAI WORKS
      ======================================================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center space-y-3 max-w-2xl mx-auto mb-12">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-500/10 border border-teal-500/30 text-teal-300 text-xs font-bold">
            <Activity className="w-3.5 h-3.5" />
            <span>3-Stage Diagnostic Flow</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
            How GlowAI Works
          </h2>
          <p className="text-sm text-slate-400 leading-relaxed">
            From optical camera frame capture to multi-spectral deep learning and personalized barrier recovery.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {steps.map((step, idx) => {
            const Icon = step.icon;
            return (
              <div
                key={step.num}
                className="relative rounded-3xl glass-card-luxury border border-white/10 p-7 hover:border-teal-500/40 transition-all group shadow-xl flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <span className="text-3xl font-black text-teal-400/40 font-mono group-hover:text-teal-400 transition-colors">
                      {step.num}
                    </span>
                    <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-full bg-slate-900 border border-slate-800 text-slate-300">
                      {step.tag}
                    </span>
                  </div>

                  <div className="w-12 h-12 rounded-2xl bg-teal-500/10 border border-teal-500/20 text-teal-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    <Icon className="w-6 h-6" />
                  </div>

                  <h3 className="text-xl font-bold text-white mb-2 tracking-tight">
                    {step.title}
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {step.desc}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center gap-1.5 text-xs font-bold text-teal-400">
                  <span>Learn workflow</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ========================================================
          2. AI SKIN ANALYSIS CAPABILITIES
      ======================================================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center space-y-3 max-w-2xl mx-auto mb-12">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-bold">
            <Cpu className="w-3.5 h-3.5" />
            <span>Multi-Spectral Computer Vision</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
            AI Skin Analysis Capabilities
          </h2>
          <p className="text-sm text-slate-400 leading-relaxed">
            Clinical optical intelligence evaluating 8 distinct spectral bands across all 5 facial anatomical zones.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {analysisCapabilities.map((cap) => (
            <div
              key={cap.title}
              className="rounded-3xl glass-card-luxury border border-white/10 p-6 space-y-4 shadow-xl hover:scale-[1.02] transition-transform"
            >
              <div className="space-y-1">
                <div className="text-2xl font-black text-white font-display tracking-tight">
                  {cap.stat}
                </div>
                <div className="text-[11px] font-mono text-teal-400 font-semibold uppercase">
                  {cap.statLabel}
                </div>
              </div>

              <h4 className="text-base font-bold text-white tracking-tight">
                {cap.title}
              </h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                {cap.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ========================================================
          3. PERSONALIZED RECOMMENDATIONS & FRUIT DIET
      ======================================================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl glass-card-luxury border border-white/10 p-8 sm:p-12 shadow-2xl relative overflow-hidden">
          <div className="absolute -right-20 -bottom-20 w-80 h-80 bg-teal-500/10 rounded-full blur-[100px] pointer-events-none" />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            
            <div className="lg:col-span-6 space-y-4">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-bold">
                <Apple className="w-3.5 h-3.5" />
                <span>Personalized Nutrition & Regimen</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
                Personalized Recommendations
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Your skin reflects what you apply topically and what you nourish cellularly. GlowAI synchronizes dermatological clinical actives (Niacinamide, Hyaluronic Acid, Ceramides) with targeted fresh Indian fruit nutrition (Nagpur Papaya for papain enzymes, Kashmiri Pomegranate for polyphenols, Tender Coconut for electrolytes).
              </p>

              <div className="space-y-2.5 pt-2 text-xs text-slate-300">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
                  <span>Morning AM Protection (SPF 50+ & Antioxidant Vitamin C)</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
                  <span>Night PM Barrier Repair (Ceramides & Soothing Niacinamide)</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
                  <span>Cellular Fruit Nutrition for Natural Scar Fading & Pore Refining</span>
                </div>
              </div>

              <div className="pt-4">
                <button
                  type="button"
                  onClick={onStartAnalysis}
                  className="px-6 py-3 rounded-2xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs inline-flex items-center gap-2 shadow-lg shadow-teal-500/20 transition-all hover:scale-105 active:scale-95 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Generate Your Regimen</span>
                </button>
              </div>
            </div>

            {/* Visual Sample Card */}
            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-400 uppercase font-mono">AM Morning Care</span>
                  <Sun className="w-4 h-4 text-amber-400" />
                </div>
                <p className="text-xs font-bold text-white">Daily Radiant Shield</p>
                <ul className="text-[11px] text-slate-400 space-y-1">
                  <li>• Gentle hydrating gel wash</li>
                  <li>• Vitamin C 10% radiance booster</li>
                  <li>• Mineral barrier SPF 50+ PA++++</li>
                </ul>
              </div>

              <div className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-indigo-400 uppercase font-mono">PM Night Repair</span>
                  <Droplets className="w-4 h-4 text-indigo-400" />
                </div>
                <p className="text-xs font-bold text-white">Cellular Lipid Seal</p>
                <ul className="text-[11px] text-slate-400 space-y-1">
                  <li>• Gentle micellar double-cleanse</li>
                  <li>• Niacinamide 10% blemish serum</li>
                  <li>• Ceramide complex night cream</li>
                </ul>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* ========================================================
          4. SCAN HISTORY & TRENDS PREVIEW
      ======================================================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          
          <div className="lg:col-span-5 space-y-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-500/10 border border-teal-500/30 text-teal-300 text-xs font-bold">
              <History className="w-3.5 h-3.5" />
              <span>Longitudinal Telemetry</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
              Scan History & Progress
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              Every facial scan you complete is archived in your isolated user cloud database. Track how your overall skin score, blemish count, and hydration index evolve week after week.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={onOpenHistory}
                className="px-6 py-3 rounded-2xl glass-card-luxury border border-slate-700 hover:border-teal-400 text-white font-bold text-xs inline-flex items-center gap-2 transition-all hover:scale-105 active:scale-95 cursor-pointer"
              >
                <TrendingUp className="w-4 h-4 text-teal-400" />
                <span>View Full Scan History</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-3xl glass-card-luxury border border-white/10 p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="text-xs font-bold text-white flex items-center gap-2">
                  <Activity className="w-4 h-4 text-teal-400" />
                  <span>Progress Trendline Demonstration</span>
                </div>
                <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/40 border border-emerald-500/30 px-2 py-0.5 rounded-full font-bold">
                  +16% Barrier Recovery
                </span>
              </div>

              {/* Demonstrative Timeline Preview Bar */}
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 bg-slate-950/80 rounded-2xl border border-slate-800">
                  <span className="text-[10px] text-slate-500 uppercase font-mono">Scan #01</span>
                  <div className="text-lg font-black text-slate-300 mt-1 font-display">74/100</div>
                  <span className="text-[10px] text-slate-400">Baseline Scan</span>
                </div>
                <div className="p-3 bg-slate-950/80 rounded-2xl border border-slate-800">
                  <span className="text-[10px] text-slate-500 uppercase font-mono">Scan #02</span>
                  <div className="text-lg font-black text-cyan-400 mt-1 font-display">82/100</div>
                  <span className="text-[10px] text-slate-400">Week 2 Calming</span>
                </div>
                <div className="p-3 bg-slate-950/80 rounded-2xl border border-slate-800">
                  <span className="text-[10px] text-slate-500 uppercase font-mono">Scan #03</span>
                  <div className="text-lg font-black text-teal-400 mt-1 font-display">90/100</div>
                  <span className="text-[10px] text-slate-400">Week 4 Radiance</span>
                </div>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* ========================================================
          5. GLOWBOT PREVIEW
      ======================================================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl glass-card-luxury border border-white/10 p-8 sm:p-12 shadow-2xl relative overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-bold">
                <Bot className="w-3.5 h-3.5" />
                <span>Conversational Skincare Companion</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
                Glowbot — Your AI Skincare Buddy
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Ask questions in English or 5 authentic Indian scripts without English transliteration (ಕನ್ನಡ, मराठी, हिंदी, తెలుగు, தமிழ்). Glowbot answers using your real diagnostic report data, remembers past scan history, and offers real-time voice speech output.
              </p>
              
              <div className="flex flex-wrap gap-2 pt-2">
                <span className="px-3 py-1 rounded-xl bg-slate-900 border border-slate-800 text-[11px] font-semibold text-slate-300">
                  💬 Multi-Turn Dialog
                </span>
                <span className="px-3 py-1 rounded-xl bg-slate-900 border border-slate-800 text-[11px] font-semibold text-slate-300">
                  🎙️ Web Speech Audio
                </span>
                <span className="px-3 py-1 rounded-xl bg-slate-900 border border-slate-800 text-[11px] font-semibold text-slate-300">
                  🌐 6 Native Languages
                </span>
                <span className="px-3 py-1 rounded-xl bg-slate-900 border border-slate-800 text-[11px] font-semibold text-slate-300">
                  📸 Photo Diagnostic Input
                </span>
              </div>

              <div className="pt-4">
                <button
                  type="button"
                  onClick={onAskGlowbot}
                  className="px-7 py-3.5 rounded-2xl bg-gradient-to-r from-teal-400 to-cyan-400 hover:from-teal-300 hover:to-cyan-300 text-slate-950 font-black text-xs sm:text-sm inline-flex items-center gap-2 shadow-xl shadow-teal-500/25 transition-all hover:scale-105 active:scale-95 cursor-pointer"
                >
                  <Bot className="w-4 h-4" />
                  <span>Chat With Glowbot Now</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Chat Bubble Teaser */}
            <div className="lg:col-span-5 space-y-3">
              <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-teal-400">
                  <Bot className="w-3.5 h-3.5" />
                  <span>Glowbot</span>
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">
                  "Hello! I evaluated your recent facial scan. Your skin barrier resilience is 88/100, and your T-zone sebum is well balanced. Would you like a morning antioxidant routine or a fruit diet suggestion?"
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-teal-500/10 border border-teal-500/30 text-teal-200 text-xs text-right">
                "Show me the best fruit diet for glowing skin!"
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* ========================================================
          6. GLOW SHOP PREVIEW
      ======================================================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          
          <div className="lg:col-span-5 space-y-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-bold">
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Care Marketplace</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
              Glow Shop & Fruit Diets
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              Order dermatologist-approved clinical serums (Minimalist, Derma Co, Cipla) along with fresh organic fruit salad boxes designed specifically for your detected skin condition.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={onOpenShop}
                className="px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-300 hover:from-amber-300 hover:to-amber-200 text-slate-950 font-black text-xs inline-flex items-center gap-2 shadow-lg shadow-amber-400/20 transition-all hover:scale-105 active:scale-95 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Explore Glow Shop</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-5 rounded-2xl glass-card-luxury border border-white/10 space-y-2">
              <span className="text-[10px] font-mono text-amber-400 font-bold uppercase">Fresh Diet</span>
              <h4 className="text-sm font-bold text-white">Nagpur Papaya & Alphonso Salad</h4>
              <p className="text-xs text-slate-400">Loaded with natural papain enzymes to fade post-acne dark marks.</p>
              <div className="text-xs font-bold text-white pt-1">₹180</div>
            </div>

            <div className="p-5 rounded-2xl glass-card-luxury border border-white/10 space-y-2">
              <span className="text-[10px] font-mono text-teal-400 font-bold uppercase">Clinical Active</span>
              <h4 className="text-sm font-bold text-white">Minimalist 10% Niacinamide Serum</h4>
              <p className="text-xs text-slate-400">Pure Vitamin B3 clinical serum to fade pigmentation & refine pores.</p>
              <div className="text-xs font-bold text-white pt-1">₹599</div>
            </div>
          </div>

        </div>
      </section>

      {/* ========================================================
          7. PRIVACY & FIREBASE PROTECTION
      ======================================================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-slate-900/90 to-slate-900 border border-slate-800 p-8 sm:p-10 shadow-xl">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <div className="w-10 h-10 rounded-xl bg-teal-500/10 border border-teal-500/20 text-teal-400 flex items-center justify-center font-bold">
                <Lock className="w-5 h-5" />
              </div>
              <h4 className="text-base font-bold text-white">User-Isolated Cloud Collections</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Every scan, report, chat message, and order is indexed exclusively under your Firebase UID. Cross-user data leakage is strictly prohibited.
              </p>
            </div>

            <div className="space-y-2">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h4 className="text-base font-bold text-white">Zero Password Storage</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Authentication is handled securely via Google Firebase Authentication. Passwords are never stored in plain text or database records.
              </p>
            </div>

            <div className="space-y-2">
              <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center font-bold">
                <Database className="w-5 h-5" />
              </div>
              <h4 className="text-base font-bold text-white">Real-Time Firestore Sync</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Seamless cloud synchronization ensures your reports and cart are instantaneously backed up and accessible across your devices.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          8. PROJECT & TECHNOLOGY STACK
      ======================================================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
        <div className="space-y-2 max-w-xl mx-auto">
          <h3 className="text-2xl font-bold text-white">Core Technology Stack</h3>
          <p className="text-xs text-slate-400">
            Engineered using industry-leading AI models, browser vision frameworks, and cloud persistence.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 text-left space-y-1">
            <span className="text-[10px] font-mono text-teal-400 font-bold uppercase">Multimodal AI</span>
            <div className="text-sm font-bold text-white">Gemini 3.6 Flash</div>
            <div className="text-[11px] text-slate-500">Visual diagnosis & native script NLP</div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 text-left space-y-1">
            <span className="text-[10px] font-mono text-cyan-400 font-bold uppercase">Face Mesh</span>
            <div className="text-sm font-bold text-white">MediaPipe Vision</div>
            <div className="text-[11px] text-slate-500">468 landmark facial topology</div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 text-left space-y-1">
            <span className="text-[10px] font-mono text-emerald-400 font-bold uppercase">Cloud Database</span>
            <div className="text-sm font-bold text-white">Firebase Firestore</div>
            <div className="text-[11px] text-slate-500">Real-time isolated user sync</div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 text-left space-y-1">
            <span className="text-[10px] font-mono text-purple-400 font-bold uppercase">Audio Engine</span>
            <div className="text-sm font-bold text-white">Web Speech API</div>
            <div className="text-[11px] text-slate-500">Voice synthesis & recognition</div>
          </div>
        </div>
      </section>

      {/* ========================================================
          9. FOOTER
      ======================================================== */}
      <footer className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 border-t border-slate-800/80">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-teal-400 text-slate-950 flex items-center justify-center font-black text-xs">
              G
            </div>
            <span className="font-bold text-white">GlowAI</span>
            <span>— AI-Based Facial Skin Analysis & Personalized Skincare System</span>
          </div>

          <div className="flex items-center gap-4 font-medium">
            <button onClick={onStartAnalysis} className="hover:text-teal-400 transition-colors">Scanner</button>
            <button onClick={onAskGlowbot} className="hover:text-teal-400 transition-colors">Glowbot</button>
            <button onClick={onOpenShop} className="hover:text-teal-400 transition-colors">Glow Shop</button>
            <button onClick={onOpenEngine} className="hover:text-teal-400 transition-colors">Intelligence Hub</button>
          </div>
        </div>

        <div className="mt-4 text-[11px] text-slate-500 text-center sm:text-left leading-relaxed">
          Disclaimer: GlowAI is an aesthetic skincare tracking and cosmetic advisory software tool. It does not provide medical diagnoses or replace consultations with licensed dermatologists.
        </div>
      </footer>

    </div>
  );
};
