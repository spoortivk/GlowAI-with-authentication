import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Camera,
  History,
  Bot,
  Sparkles,
  FileText,
  ShoppingBag,
  Mic,
  LogIn,
  Home,
  Cpu,
  Menu,
  X,
  Database,
  QrCode
} from 'lucide-react';
import { UserProfile } from '../types';
import { UserProfileDropdown } from './UserProfileDropdown';

export type NavTabId = 'home' | 'scan' | 'report' | 'history' | 'chat' | 'hardware';

interface NavbarProps {
  activeTab: NavTabId;
  setActiveTab: (tab: NavTabId) => void;
  userProfile: UserProfile;
  onOpenProfileModal: () => void;
  hasCurrentReport: boolean;
  historyCount: number;
  cartCount: number;
  onOpenShopModal: () => void;
  isVoiceListening?: boolean;
  onToggleVoice?: () => void;
  isVoiceSupported?: boolean;
  dbStatus?: { available: boolean; checking: boolean; message: string; projectId: string };
  isAuthenticated?: boolean;
  onOpenAuthModal?: () => void;
  onOpenHistory?: () => void;
  onOpenChats?: () => void;
  onOpenOrders?: () => void;
  onOpenQrModal?: () => void;
  onLogout?: () => Promise<void>;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  userProfile,
  onOpenProfileModal,
  hasCurrentReport,
  historyCount,
  cartCount,
  onOpenShopModal,
  isVoiceListening = false,
  onToggleVoice,
  isVoiceSupported = true,
  dbStatus,
  isAuthenticated = true,
  onOpenAuthModal,
  onOpenHistory,
  onOpenChats,
  onOpenOrders,
  onOpenQrModal,
  onLogout
}) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const tabs = [
    { id: 'home', label: 'Home', icon: Home, disabled: false },
    { id: 'scan', label: 'Scanner', icon: Camera, disabled: false },
    { id: 'report', label: 'Latest Report', icon: FileText, disabled: !hasCurrentReport },
    { id: 'history', label: 'History', icon: History, disabled: false, count: historyCount },
    { id: 'chat', label: 'Glowbot', icon: Bot, disabled: false },
    { id: 'hardware', label: 'GlowAI Engine', icon: Cpu, disabled: false },
  ] as const;

  const handleTabClick = (tabId: NavTabId, disabled?: boolean) => {
    if (disabled) return;
    setActiveTab(tabId);
    setIsMobileMenuOpen(false);
  };

  return (
    <header className={`sticky top-0 z-40 text-slate-100 transition-all duration-300 ${
      isScrolled 
        ? 'bg-[#020617]/90 backdrop-blur-2xl border-b border-white/[0.08] shadow-[0_16px_40px_rgba(0,0,0,0.7)]' 
        : 'bg-transparent border-b border-transparent'
    }`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        
        {/* Brand Logo */}
        <motion.div 
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => setActiveTab('home')}
          className="flex items-center gap-2.5 cursor-pointer select-none shrink-0"
        >
          <div className="relative">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-teal-400 via-emerald-400 to-cyan-400 flex items-center justify-center text-slate-950 shadow-lg shadow-teal-500/25 ring-1 ring-white/20">
              <Sparkles className="w-4 h-4 fill-slate-950 text-slate-950" />
            </div>
            <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-400 rounded-full border-2 border-slate-950 shadow-[0_0_8px_#34d399]" />
          </div>
          <div>
            <div className="flex items-center gap-1">
              <span className="font-extrabold text-lg tracking-tight text-white font-display">Glow<span className="text-gradient-teal">AI</span></span>
            </div>
            <p className="text-[9px] text-slate-400 font-semibold tracking-wider hidden lg:block uppercase font-mono">Skin Intelligence</p>
          </div>
        </motion.div>

        {/* Navigation Tabs - Desktop Floating Pill */}
        <nav className="hidden lg:flex items-center gap-1 bg-slate-900/90 p-1 rounded-2xl border border-slate-800 shadow-inner relative">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`nav-${tab.id}-tab`}
                onClick={() => handleTabClick(tab.id as NavTabId, tab.disabled)}
                disabled={tab.disabled}
                className={`relative flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all duration-200 z-10 cursor-pointer ${
                  tab.disabled 
                    ? 'opacity-35 cursor-not-allowed text-slate-600' 
                    : isActive 
                    ? 'text-slate-950 font-bold' 
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="activeTabIndicator"
                    className="absolute inset-0 bg-gradient-to-r from-teal-400 to-teal-300 rounded-xl shadow-md shadow-teal-500/25 -z-10"
                    transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                  />
                )}
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-slate-950' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
                {'count' in tab && typeof tab.count === 'number' && tab.count > 0 && (
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold ${
                    isActive ? 'bg-slate-950/20 text-slate-950' : 'bg-slate-800 text-teal-300 border border-slate-700'
                  }`}>
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Action Bar */}
        <div className="flex items-center gap-2">
          
          {/* Cloud Database Auto-Sync Status Badge */}
          {dbStatus && (
            <div 
              className={`hidden xl:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[10px] font-medium transition-all select-none ${
                dbStatus.available
                  ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300 shadow-sm shadow-emerald-950/50'
                  : dbStatus.checking
                  ? 'bg-slate-900 border-slate-700 text-slate-400 animate-pulse'
                  : 'bg-amber-950/40 border-amber-500/40 text-amber-300'
              }`}
              title={dbStatus.message}
            >
              <span className="relative flex h-2 w-2">
                {dbStatus.available && (
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                )}
                <span className={`relative inline-flex rounded-full h-2 w-2 ${
                  dbStatus.available ? 'bg-emerald-400' : dbStatus.checking ? 'bg-slate-400' : 'bg-amber-400'
                }`} />
              </span>
              <span className="font-bold tracking-tight">
                {dbStatus.available ? 'Cloud DB' : dbStatus.checking ? 'Checking' : 'Offline'}
              </span>
            </div>
          )}

          {/* Voice Command Mic Quick Toggle */}
          {isVoiceSupported && onToggleVoice && (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              id="voice-command-nav-toggle"
              onClick={onToggleVoice}
              title={isVoiceListening ? 'Voice Control Active (Click to mute)' : 'Enable Voice Commands'}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                isVoiceListening
                  ? 'bg-teal-500 text-slate-950 border-teal-300 shadow-md shadow-teal-500/25 animate-pulse'
                  : 'bg-slate-900/90 hover:bg-slate-800 border-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              <Mic className={`w-3.5 h-3.5 ${isVoiceListening ? 'text-slate-950' : 'text-teal-400'}`} />
              <span className="hidden sm:inline text-[11px]">{isVoiceListening ? 'Voice On' : 'Voice'}</span>
            </motion.button>
          )}

          {/* QR Access Button */}
          {onOpenQrModal && (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              type="button"
              id="nav-qr-access-btn"
              onClick={onOpenQrModal}
              title="Open GlowAI QR Code Access"
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all border cursor-pointer bg-slate-900/90 hover:bg-slate-800 border-slate-800 text-slate-300 hover:text-white"
            >
              <QrCode className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden md:inline text-[11px]">QR</span>
            </motion.button>
          )}

          {/* Glow Shop Button */}
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            id="glow-shop-button"
            onClick={onOpenShopModal}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-300 hover:from-amber-300 hover:to-amber-200 text-slate-950 text-xs font-extrabold shadow-md shadow-amber-400/20 transition-all border border-amber-300/40 cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Glow Shop</span>
            {cartCount > 0 && (
              <span className="bg-slate-950 text-amber-300 text-[10px] px-1.5 py-0.2 rounded-full font-mono font-black shadow-inner">
                {cartCount}
              </span>
            )}
          </motion.button>

          {/* User Profile / Auth Button */}
          {isAuthenticated ? (
            <UserProfileDropdown
              userProfile={userProfile}
              userEmail={userProfile.email}
              onOpenProfile={onOpenProfileModal}
              onOpenHistory={onOpenHistory || (() => setActiveTab('history'))}
              onOpenChats={onOpenChats || (() => setActiveTab('chat'))}
              onOpenOrders={onOpenOrders || onOpenShopModal}
              onOpenQr={onOpenQrModal}
              onLogout={onLogout || (async () => {})}
            />
          ) : (
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              id="nav-btn-signin"
              onClick={onOpenAuthModal}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-teal-400 to-emerald-400 hover:from-teal-300 hover:to-emerald-300 text-slate-950 text-xs font-black transition-all shadow-md shadow-teal-500/20 cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </motion.button>
          )}

          {/* Mobile Hamburger Menu Toggle */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="lg:hidden p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white"
            aria-label="Toggle navigation menu"
          >
            {isMobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>

      </div>

      {/* Mobile Responsive Navigation Drawer */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden bg-slate-950/95 border-b border-slate-800 px-4 py-3 backdrop-blur-2xl space-y-1.5"
          >
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => handleTabClick(tab.id as NavTabId, tab.disabled)}
                  disabled={tab.disabled}
                  className={`w-full flex items-center justify-between p-2.5 rounded-xl text-xs font-semibold transition-all ${
                    tab.disabled 
                      ? 'opacity-30 cursor-not-allowed' 
                      : isActive 
                      ? 'text-teal-400 font-bold bg-teal-500/10 border border-teal-500/30' 
                      : 'text-slate-300 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-teal-400' : 'text-slate-400'}`} />
                    <span>{tab.label}</span>
                  </div>
                  {'count' in tab && typeof tab.count === 'number' && tab.count > 0 && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full font-mono bg-slate-800 text-teal-300">
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
