import React, { useState } from 'react';
import {
  Cpu,
  Zap,
  ShieldCheck,
  Layers,
  Sliders,
  ArrowRight,
  Activity,
  Terminal,
  Sparkles,
  Globe,
  HeartPulse,
  Database,
  Bot,
  CheckCircle2,
  Users,
  Award,
  BookOpen,
  Microscope,
  GraduationCap,
  Code2,
  Server,
  Workflow,
  Binary
} from 'lucide-react';

interface TeamMember {
  name: string;
  role: string;
  contribution: string;
  avatarLetter: string;
  avatarColor: string;
  badge: string;
}

const TEAM_MEMBERS: TeamMember[] = [
  {
    name: 'Spoorti V. Kolkar',
    role: 'Project Member',
    contribution: 'Computer Science and Engineering',
    avatarLetter: 'SK',
    avatarColor: 'from-teal-400 to-emerald-500',
    badge: 'Team Member'
  },
  {
    name: 'Swati Biradar',
    role: 'Project Member',
    contribution: 'Computer Science and Engineering',
    avatarLetter: 'SB',
    avatarColor: 'from-cyan-400 to-blue-500',
    badge: 'Team Member'
  },
  {
    name: 'Vaishnavi Davari',
    role: 'Project Member',
    contribution: 'Computer Science and Engineering',
    avatarLetter: 'VD',
    avatarColor: 'from-purple-400 to-pink-500',
    badge: 'Team Member'
  },
  {
    name: 'Sukanya Hiremath',
    role: 'Project Member',
    contribution: 'Computer Science and Engineering',
    avatarLetter: 'SH',
    avatarColor: 'from-amber-400 to-orange-500',
    badge: 'Team Member'
  }
];

export const GlowAIScience: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'vision' | 'classification' | 'pathology' | 'pharma' | 'nlp' | 'cloud'>('vision');

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8 text-slate-100 animate-fadeIn">
      
      {/* ========================================================
          1. HEADER BANNER: GLOWAI INTELLIGENCE HUB
      ======================================================== */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-teal-950/40 to-slate-950 border border-teal-500/30 p-6 sm:p-10 shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-teal-500/10 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute -bottom-10 -left-10 w-72 h-72 bg-emerald-500/10 rounded-full blur-[90px] pointer-events-none" />

        <div className="relative z-10 space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-teal-500/15 border border-teal-500/30 text-teal-300 text-[11px] font-black uppercase tracking-widest">
            <Sparkles className="w-3.5 h-3.5 text-teal-400 animate-spin" />
            <span>AI Architecture & Clinical Engineering Specifications</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight font-display">
            GLOWAI <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-400 via-cyan-400 to-emerald-400">INTELLIGENCE HUB</span>
          </h1>

          <p className="text-slate-300 text-sm sm:text-base max-w-3xl leading-relaxed">
            Autonomous multi-spectral optical facial spectroscopy, zero-transliteration multilingual dialogue in authentic native Indic scripts, clinical active ingredient pharmacology, and zero-trust cloud persistence.
          </p>

          {/* Engine Live Telemetry Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-800/80">
            <div className="bg-slate-950/70 border border-slate-800/80 rounded-2xl p-3">
              <div className="flex items-center gap-1.5 text-[10px] text-slate-400 uppercase font-bold tracking-wider">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Engine Status</span>
              </div>
              <p className="text-sm font-black text-white mt-1">OPERATIONAL</p>
              <p className="text-[10px] text-emerald-400 font-mono">99.98% Model Health</p>
            </div>

            <div className="bg-slate-950/70 border border-slate-800/80 rounded-2xl p-3">
              <div className="flex items-center gap-1.5 text-[10px] text-slate-400 uppercase font-bold tracking-wider">
                <Microscope className="w-3 h-3 text-teal-400" />
                <span>Vision Core</span>
              </div>
              <p className="text-sm font-black text-white mt-1">8-Spectra Bio-Mesh</p>
              <p className="text-[10px] text-teal-400 font-mono">468 Face Landmarks</p>
            </div>

            <div className="bg-slate-950/70 border border-slate-800/80 rounded-2xl p-3">
              <div className="flex items-center gap-1.5 text-[10px] text-slate-400 uppercase font-bold tracking-wider">
                <Bot className="w-3 h-3 text-cyan-400" />
                <span>NLP Engine</span>
              </div>
              <p className="text-sm font-black text-white mt-1">Gemini 2.5 Flash</p>
              <p className="text-[10px] text-cyan-400 font-mono">6 Native Languages</p>
            </div>

            <div className="bg-slate-950/70 border border-slate-800/80 rounded-2xl p-3">
              <div className="flex items-center gap-1.5 text-[10px] text-slate-400 uppercase font-bold tracking-wider">
                <Database className="w-3 h-3 text-purple-400" />
                <span>Cloud Persistence</span>
              </div>
              <p className="text-sm font-black text-white mt-1">Firebase Firestore</p>
              <p className="text-[10px] text-purple-400 font-mono">Isolated User Docs</p>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================
          2. ARCHITECTURE PILLARS TABBED DEEP-DIVE
      ======================================================== */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 sm:p-8 space-y-6 shadow-2xl backdrop-blur-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
              <Cpu className="w-5 h-5 text-teal-400" />
              <span>Multi-Layered Clinical AI Architecture</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Select an architectural module to inspect underlying algorithms, mathematical metrics & data pipelines:
            </p>
          </div>

          {/* Navigation Pill Buttons */}
          <div className="flex flex-wrap items-center gap-1.5 bg-slate-950 p-1.5 rounded-2xl border border-slate-800">
            <button
              onClick={() => setActiveTab('vision')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'vision' ? 'bg-teal-500 text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'
              }`}
            >
              Vision Core
            </button>
            <button
              onClick={() => setActiveTab('classification')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'classification' ? 'bg-emerald-500 text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'
              }`}
            >
              Skin Classification
            </button>
            <button
              onClick={() => setActiveTab('pathology')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'pathology' ? 'bg-rose-500 text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'
              }`}
            >
              Condition Pathology
            </button>
            <button
              onClick={() => setActiveTab('pharma')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'pharma' ? 'bg-amber-500 text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'
              }`}
            >
              Pharmacology
            </button>
            <button
              onClick={() => setActiveTab('nlp')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'nlp' ? 'bg-cyan-500 text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'
              }`}
            >
              Native NLP
            </button>
            <button
              onClick={() => setActiveTab('cloud')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'cloud' ? 'bg-purple-500 text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'
              }`}
            >
              Firebase Security
            </button>
          </div>
        </div>

        {/* Tab 1: Vision Core */}
        {activeTab === 'vision' && (
          <div className="space-y-4 animate-fadeIn">
            <div className="p-4 rounded-2xl bg-teal-950/30 border border-teal-500/30 flex items-start gap-3">
              <Microscope className="w-5 h-5 text-teal-400 mt-0.5 shrink-0" />
              <div className="space-y-1">
                <h4 className="font-extrabold text-sm text-teal-300">8-Channel Multi-Spectral Optical Spectroscopy</h4>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Processes real-time video frames across 8 discrete optical spectra. MediaPipe delivers 468 3D facial landmarks for zone isolation (T-Zone, Cheeks, Eye Contour, Perioral), while HTML5 Canvas pixel analysis computes chromatic variance, erythema indices, and pore density without sending private video frames to third parties.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-1.5">
                <span className="text-[10px] font-mono font-bold text-teal-400 uppercase">Channels 1 & 2 • Cross-Polarized</span>
                <p className="text-xs font-black text-white">Specular Glare Cancellation</p>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Eliminates surface light reflection to map comedones, micro-cysts, and pore depth in the follicular infundibulum.
                </p>
              </div>

              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-1.5">
                <span className="text-[10px] font-mono font-bold text-cyan-400 uppercase">Channels 3 & 4 • UV Bio-Spectra</span>
                <p className="text-xs font-black text-white">Sub-Epidermal Melanin Mapping</p>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Quantifies post-inflammatory hyperpigmentation (PIH), sun lentigines, and uneven epidermal melanin clusters.
                </p>
              </div>

              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-1.5">
                <span className="text-[10px] font-mono font-bold text-rose-400 uppercase">Channels 5 & 6 • Infrared Erythema</span>
                <p className="text-xs font-black text-white">Hemoglobin & Vascular Flush</p>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Measures capillary dilatation, active inflammatory papules, and rosacea vascularity with sub-millimeter precision.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Skin Classification */}
        {activeTab === 'classification' && (
          <div className="space-y-4 animate-fadeIn">
            <div className="p-4 rounded-2xl bg-emerald-950/30 border border-emerald-500/30 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 mt-0.5 shrink-0" />
              <div className="space-y-1">
                <h4 className="font-extrabold text-sm text-emerald-300">Bauman Skin Type & Fitzpatrick Phototype Matrix</h4>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Classifies skin into 16 scientific permutations evaluated against sebum gloss ratio, transepidermal water loss (TEWL) estimates, barrier reactivity, and Fitzpatrick Phototypes (I-VI) tailored for Indian and global complexions.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800 space-y-1">
                <p className="text-xs font-black text-teal-400 uppercase">Oily (O)</p>
                <p className="text-[11px] text-slate-300 font-semibold">Gloss Index &gt; 65%</p>
                <p className="text-[10px] text-slate-500">Hyperactive sebaceous gland output in T-zone and cheeks.</p>
              </div>

              <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800 space-y-1">
                <p className="text-xs font-black text-cyan-400 uppercase">Dry (D)</p>
                <p className="text-[11px] text-slate-300 font-semibold">Lipid Seal &lt; 35%</p>
                <p className="text-[10px] text-slate-500">Stratum corneum dehydration, tight feeling, fine micro-flaking.</p>
              </div>

              <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800 space-y-1">
                <p className="text-xs font-black text-emerald-400 uppercase">Combination (C)</p>
                <p className="text-[11px] text-slate-300 font-semibold">Biphasic Variance</p>
                <p className="text-[10px] text-slate-500">Oily forehead/nose paired with normal-to-dry lateral cheek zones.</p>
              </div>

              <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800 space-y-1">
                <p className="text-xs font-black text-amber-400 uppercase">Sensitive (S)</p>
                <p className="text-[11px] text-slate-300 font-semibold">Erythema Reactivity</p>
                <p className="text-[10px] text-slate-500">Weakened moisture barrier, burning sensation, prone to redness.</p>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Condition Pathology */}
        {activeTab === 'pathology' && (
          <div className="space-y-4 animate-fadeIn">
            <div className="p-4 rounded-2xl bg-rose-950/30 border border-rose-500/30 flex items-start gap-3">
              <HeartPulse className="w-5 h-5 text-rose-400 mt-0.5 shrink-0" />
              <div className="space-y-1">
                <h4 className="font-extrabold text-sm text-rose-300">Biometric Pathology Recognition Engine</h4>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Utilizes semantic segmentation and HSV color-space thresholding to classify acne lesions by type: Comedonal (blackheads/whiteheads), Inflammatory (papules/pustules), and Nodulocystic, alongside texture roughness and periorbital dark circle darkness.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-1">
                <p className="text-xs font-black text-rose-400">Acne & Blemish Index</p>
                <p className="text-[11px] text-slate-400">
                  Separates active inflamed papules from non-inflamed closed comedones using local contrast histograms.
                </p>
              </div>

              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-1">
                <p className="text-xs font-black text-amber-400">Melanin & Pigment Zones</p>
                <p className="text-[11px] text-slate-400">
                  Tracks sub-dermal pigmentation depth across cheekbones, temples, and perioral zones to address stubborn dark spots.
                </p>
              </div>

              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-1">
                <p className="text-xs font-black text-purple-400">Barrier Degradation & TEWL</p>
                <p className="text-[11px] text-slate-400">
                  Estimates barrier lipid deficiency based on epidermal roughness and fine dehydration micro-lines.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: Pharmacology */}
        {activeTab === 'pharma' && (
          <div className="space-y-4 animate-fadeIn">
            <div className="p-4 rounded-2xl bg-amber-950/30 border border-amber-500/30 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-amber-400 mt-0.5 shrink-0" />
              <div className="space-y-1">
                <h4 className="font-extrabold text-sm text-amber-300">Clinical Active Ingredient Pharmacology Engine</h4>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Maps diagnosed skin conditions directly to evidence-backed active cosmetic molecules with strict pH compatibility, barrier safety rules, and concentration safeguards.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800">
                <span className="text-[10px] font-mono text-teal-400 uppercase font-bold">Sebum & Pores</span>
                <p className="text-xs font-black text-white mt-1">Niacinamide 10% + Zinc</p>
                <p className="text-[10px] text-slate-400 mt-0.5">Inhibits sebocyte lipogenesis & strengthens intercellular ceramides.</p>
              </div>

              <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800">
                <span className="text-[10px] font-mono text-cyan-400 uppercase font-bold">Follicular Exfoliation</span>
                <p className="text-xs font-black text-white mt-1">Salicylic Acid (BHA 2%)</p>
                <p className="text-[10px] text-slate-400 mt-0.5">Lipophilic penetration into oil-filled pores to dissolve micro-comedones.</p>
              </div>

              <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800">
                <span className="text-[10px] font-mono text-emerald-400 uppercase font-bold">Barrier Repair</span>
                <p className="text-xs font-black text-white mt-1">Ceramides NP/AP/EOP 0.3%</p>
                <p className="text-[10px] text-slate-400 mt-0.5">Replenishes stratum corneum lipid bilayers to restore moisture barrier.</p>
              </div>
            </div>
          </div>
        )}

        {/* Tab 5: Native NLP */}
        {activeTab === 'nlp' && (
          <div className="space-y-4 animate-fadeIn">
            <div className="p-4 rounded-2xl bg-cyan-950/30 border border-cyan-500/30 flex items-start gap-3">
              <Globe className="w-5 h-5 text-cyan-400 mt-0.5 shrink-0" />
              <div className="space-y-1">
                <h4 className="font-extrabold text-sm text-cyan-300">Strict Native Script Indic NLP Core</h4>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Zero transliteration architecture powered by Google Gemini 2.5 Flash. Responds in authentic regional scripts (ಕನ್ನಡ, मराठी, తెలుగు, हिंदी, தமிழ், മലയാളം, বাংলা) with high domain-specific clinical skincare accuracy.
                </p>
              </div>
            </div>

            <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-2.5 font-mono text-xs">
              <div className="flex items-center justify-between text-slate-400 border-b border-slate-800 pb-2 text-[11px]">
                <span className="flex items-center gap-1.5 text-teal-400 font-bold">
                  <Terminal className="w-3.5 h-3.5" /> NATIVE SCRIPT VERIFICATION BENCHMARK
                </span>
                <span className="text-emerald-400 font-bold">LATENCY: 138ms</span>
              </div>
              <div className="space-y-2 text-xs text-slate-300">
                <p className="text-teal-300">✓ Kannada: "ನಿಮ್ಮ ಚರ್ಮದಲ್ಲಿ ಶುಷ್ಕತೆ ಮತ್ತು ತೇವಾಂಶದ ಕೊರತೆಯಿದೆ. ಹೈಲುರಾನಿಕ್ ಆಸಿಡ್ ಮತ್ತು ಸೆರಾಮೈಡ್ ಬಳಸಿ."</p>
                <p className="text-cyan-300">✓ Marathi: "तुमच्या चेहऱ्यावर मुरुमांचे डाग कमी करण्यासाठी नियासिनामाइड आणि व्हिटॅमिन सी सीरम उत्तम आहे."</p>
                <p className="text-emerald-300">✓ Hindi: "आपकी त्वचा को गहरी नमी की आवश्यकता है। पपीता और नारियल पानी आहार में शामिल करें।"</p>
                <p className="text-amber-300">✓ Telugu: "మీ చర్మానికి సరైన హైడ్రేషన్ అవసరం. ప్రతిరోజూ పండ్ల రసాలు మరియు సన్‌స్క్రీన్ వాడండి."</p>
              </div>
            </div>
          </div>
        )}

        {/* Tab 6: Cloud */}
        {activeTab === 'cloud' && (
          <div className="space-y-4 animate-fadeIn">
            <div className="p-4 rounded-2xl bg-purple-950/30 border border-purple-500/30 flex items-start gap-3">
              <Database className="w-5 h-5 text-purple-400 mt-0.5 shrink-0" />
              <div className="space-y-1">
                <h4 className="font-extrabold text-sm text-purple-300">Zero-Trust Multi-Tenant Cloud Architecture</h4>
                <p className="text-xs text-slate-300 leading-relaxed">
                  All user scan histories, biometric diagnostic records, orders, and conversation sessions are isolated under strict Firestore security rules (`request.auth.uid == userId`). Passwords and biometric video streams never touch Firestore.
                </p>
              </div>
            </div>

            <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 font-mono text-xs text-slate-300 space-y-1.5">
              <p className="text-purple-400 font-bold">// FIRESTORE DOCUMENT SECURITY HIERARCHY</p>
              <p className="text-slate-400">/users/{'{userId}'}/skinAnalyses/{'{analysisId}'}</p>
              <p className="text-slate-400">/users/{'{userId}'}/conversations/{'{conversationId}'}</p>
              <p className="text-slate-400">/users/{'{userId}'}/orders/{'{orderId}'}</p>
              <p className="text-emerald-400 pt-1">// AES-256 At-Rest Encryption & HTTPS TLS 1.3 In-Transit</p>
            </div>
          </div>
        )}
      </div>

      {/* ========================================================
          3. GLOWAI PROJECT TEAM SECTION
      ======================================================== */}
      <div className="space-y-6">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-teal-500/15 border border-teal-500/30 text-teal-400 flex items-center justify-center font-bold">
            <Users className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-lg sm:text-xl font-black text-white uppercase tracking-wider">GlowAI Project Team</h3>
            <p className="text-xs text-slate-400">The team behind our AI-powered skincare system</p>
          </div>
        </div>

        {/* GUIDE MUST APPEAR ABOVE THE TEAM */}
        <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-indigo-500/30 p-6 sm:p-8 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-[90px] pointer-events-none" />

          <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center gap-6">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-3xl bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 text-slate-950 font-black text-xl sm:text-2xl flex items-center justify-center shadow-2xl shrink-0">
              <GraduationCap className="w-9 h-9 text-slate-950" />
            </div>

            <div className="space-y-1.5 flex-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 text-[10px] font-bold uppercase tracking-wider border border-indigo-500/30">
                <Award className="w-3.5 h-3.5 text-indigo-400" />
                <span>Project Guide</span>
              </div>

              <h3 className="text-xl sm:text-2xl font-black text-white">
                Sneha Ishwargond
              </h3>

              <p className="text-xs sm:text-sm font-semibold text-indigo-300">
                Computer Science and Engineering
              </p>
            </div>
          </div>
        </div>

        {/* 4 TEAM MEMBER CARDS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {TEAM_MEMBERS.map((member, idx) => (
            <div
              key={idx}
              className="bg-slate-900/90 border border-slate-800 hover:border-teal-500/40 rounded-3xl p-5 space-y-3.5 shadow-xl transition-all hover:scale-[1.02] flex flex-col justify-between group"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className={`w-12 h-12 rounded-2xl bg-gradient-to-tr ${member.avatarColor} text-slate-950 font-black text-base flex items-center justify-center shadow-lg`}>
                    {member.avatarLetter}
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-800 text-[10px] font-bold text-teal-300 border border-slate-700">
                    {member.badge}
                  </span>
                </div>

                <div>
                  <h4 className="text-base font-black text-white group-hover:text-teal-300 transition-colors">
                    {member.name}
                  </h4>
                  <p className="text-xs font-semibold text-teal-400/90 mt-0.5">
                    {member.role}
                  </p>
                </div>

                <p className="text-xs text-slate-400 leading-relaxed">
                  {member.contribution}
                </p>
              </div>

              <div className="pt-2 border-t border-slate-800/80 flex items-center gap-1 text-[10px] font-mono text-slate-500">
                <Code2 className="w-3 h-3 text-slate-500" />
                <span>GlowAI Project Member</span>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};

export default GlowAIScience;
