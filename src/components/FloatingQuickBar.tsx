import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Home, Camera, FileText, Bot, History, ShoppingBag } from 'lucide-react';
import { UserProfile } from '../types';

interface FloatingQuickBarProps {
  activeTab: 'home' | 'scan' | 'report' | 'history' | 'chat' | 'hardware';
  setActiveTab: (tab: 'home' | 'scan' | 'report' | 'history' | 'chat' | 'hardware') => void;
  hasCurrentReport: boolean;
  historyCount: number;
  cartCount: number;
  onOpenShopModal: () => void;
  onOpenProfileModal: () => void;
  userProfile: UserProfile;
}

export const FloatingQuickBar: React.FC<FloatingQuickBarProps> = ({
  activeTab,
  setActiveTab,
  hasCurrentReport,
  historyCount,
  cartCount,
  onOpenShopModal,
  onOpenProfileModal,
  userProfile
}) => {
  return (
    <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 max-w-fit px-3 pointer-events-none">
      <motion.div
        initial={{ y: 50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
        className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 bg-[#020617]/85 backdrop-blur-2xl p-2 rounded-2xl border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.8)] ring-1 ring-teal-500/20"
      >
        {/* Home Tab */}
        <motion.button
          whileHover={{ scale: 1.05, y: -2 }}
          whileTap={{ scale: 0.94 }}
          onClick={() => setActiveTab('home')}
          className={`relative flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'home'
              ? 'bg-gradient-to-r from-teal-400 to-emerald-400 text-slate-950 shadow-lg shadow-teal-500/25'
              : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
          }`}
          title="GlowAI Home"
        >
          <Home className="w-4 h-4" />
          <span className="hidden sm:inline">Home</span>
        </motion.button>

        {/* Scanner Tab */}
        <motion.button
          whileHover={{ scale: 1.05, y: -2 }}
          whileTap={{ scale: 0.94 }}
          onClick={() => setActiveTab('scan')}
          className={`relative flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'scan'
              ? 'bg-gradient-to-r from-teal-400 to-emerald-400 text-slate-950 shadow-lg shadow-teal-500/25'
              : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
          }`}
          title="Start GlowAI Multi-Spectral Scan"
        >
          <Camera className="w-4 h-4" />
          <span className="hidden sm:inline">Scan</span>
        </motion.button>

        {/* Report Tab */}
        <motion.button
          whileHover={{ scale: 1.05, y: -2 }}
          whileTap={{ scale: 0.94 }}
          onClick={() => setActiveTab('report')}
          disabled={!hasCurrentReport}
          className={`relative flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
            !hasCurrentReport
              ? 'opacity-35 cursor-not-allowed text-slate-500'
              : activeTab === 'report'
              ? 'bg-gradient-to-r from-teal-400 to-emerald-400 text-slate-950 shadow-lg shadow-teal-500/25'
              : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
          }`}
          title="Diagnostic Report"
        >
          <FileText className="w-4 h-4" />
          <span className="hidden sm:inline">Report</span>
        </motion.button>

        {/* Chat Assistant */}
        <motion.button
          whileHover={{ scale: 1.05, y: -2 }}
          whileTap={{ scale: 0.94 }}
          onClick={() => setActiveTab('chat')}
          className={`relative flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'chat'
              ? 'bg-gradient-to-r from-teal-400 to-emerald-400 text-slate-950 shadow-lg shadow-teal-500/25'
              : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
          }`}
          title="Gemini AI Chatbot"
        >
          <Bot className="w-4 h-4" />
          <span className="hidden sm:inline">AI Chatbot</span>
        </motion.button>

        {/* History Tab */}
        <motion.button
          whileHover={{ scale: 1.05, y: -2 }}
          whileTap={{ scale: 0.94 }}
          onClick={() => setActiveTab('history')}
          className={`relative flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'history'
              ? 'bg-gradient-to-r from-teal-400 to-emerald-400 text-slate-950 shadow-lg shadow-teal-500/25'
              : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
          }`}
          title="Scan History"
        >
          <History className="w-4 h-4" />
          <span className="hidden sm:inline">History</span>
          {historyCount > 0 && (
            <span className="text-[10px] px-1.5 py-0.2 bg-teal-500/20 text-teal-300 rounded-full font-mono">
              {historyCount}
            </span>
          )}
        </motion.button>

        {/* Divider */}
        <div className="w-[1px] h-6 bg-slate-800 mx-0.5" />

        {/* Glow Shop Quick Cart */}
        <motion.button
          whileHover={{ scale: 1.06, y: -2 }}
          whileTap={{ scale: 0.94 }}
          onClick={onOpenShopModal}
          className="relative flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold shadow-lg shadow-amber-400/20 transition-all border border-amber-300/40"
          title="Glow Care Shop & Cart"
        >
          <ShoppingBag className="w-4 h-4" />
          <span className="hidden md:inline">Shop</span>
          {cartCount > 0 && (
            <span className="bg-slate-950 text-amber-300 text-[10px] px-1.5 py-0.2 rounded-full font-mono font-black shadow-inner">
              {cartCount}
            </span>
          )}
        </motion.button>

      </motion.div>
    </div>
  );
};
