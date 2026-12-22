import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  User, 
  History, 
  Bot, 
  ShoppingBag, 
  LogOut, 
  Settings, 
  ChevronDown, 
  AlertTriangle,
  X,
  QrCode
} from 'lucide-react';
import { UserProfile } from '../types';

interface UserProfileDropdownProps {
  userProfile: UserProfile;
  userEmail?: string;
  onOpenProfile: () => void;
  onOpenHistory: () => void;
  onOpenChats: () => void;
  onOpenOrders: () => void;
  onOpenQr?: () => void;
  onLogout: () => Promise<void>;
}

export const UserProfileDropdown: React.FC<UserProfileDropdownProps> = ({
  userProfile,
  userEmail,
  onOpenProfile,
  onOpenHistory,
  onOpenChats,
  onOpenOrders,
  onOpenQr,
  onLogout
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const displayName = userProfile.name || 'Glow User';
  const displayEmail = userEmail || userProfile.email || 'user@glowai.com';
  const initial = displayName.trim().charAt(0).toUpperCase() || 'U';

  const handleConfirmLogout = async () => {
    setIsLoggingOut(true);
    try {
      await onLogout();
      setIsLogoutModalOpen(false);
      setIsOpen(false);
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Top Bar User Trigger Button */}
      <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        id="user-profile-dropdown-trigger"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-haspopup="true"
        className="flex items-center gap-2.5 px-3 py-1.5 rounded-2xl bg-slate-900/90 hover:bg-slate-800/90 border border-slate-800 hover:border-teal-500/40 text-slate-200 transition-all shadow-md group cursor-pointer"
      >
        {/* Glowing Avatar */}
        <div className="relative">
          <div className="w-7 h-7 rounded-xl bg-gradient-to-tr from-teal-400 to-emerald-400 text-slate-950 font-black text-xs flex items-center justify-center shadow-md shadow-teal-500/20 group-hover:scale-105 transition-transform">
            {initial}
          </div>
          <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 border border-slate-950 shadow-[0_0_4px_#34d399]" />
        </div>

        {/* User Info (Truncated for clean navbar fit) */}
        <div className="text-left hidden sm:block">
          <div className="text-xs font-bold text-white max-w-[100px] truncate leading-tight">
            {displayName}
          </div>
          <div className="text-[10px] text-slate-400 max-w-[100px] truncate leading-tight font-mono">
            {displayEmail}
          </div>
        </div>

        <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180 text-teal-400' : ''}`} />
      </motion.button>

      {/* Dropdown Menu Card */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.95 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className="absolute right-0 mt-2 w-64 rounded-2xl glass-card-luxury border border-white/10 shadow-[0_20px_60px_rgba(0,0,0,0.85)] z-50 p-2 text-slate-200 backdrop-blur-2xl overflow-hidden"
          >
            {/* Header: User Name & Email */}
            <div className="p-3 border-b border-slate-800/80 mb-1.5 flex items-center gap-3 bg-slate-900/50 rounded-xl">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-teal-400 to-emerald-400 text-slate-950 font-black text-sm flex items-center justify-center shrink-0 shadow-md shadow-teal-500/20">
                {initial}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold text-white truncate flex items-center gap-1.5">
                  <span>{displayName}</span>
                </div>
                <div className="text-[11px] text-slate-400 truncate font-mono">
                  {displayEmail}
                </div>
                <div className="mt-1 flex items-center gap-1 text-[10px] font-bold text-teal-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-pulse" />
                  <span>Authenticated Account</span>
                </div>
              </div>
            </div>

            {/* Menu Items */}
            <div className="space-y-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onOpenProfile();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/80 transition-colors text-left cursor-pointer"
              >
                <User className="w-4 h-4 text-teal-400" />
                <span>Profile</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onOpenHistory();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/80 transition-colors text-left cursor-pointer"
              >
                <History className="w-4 h-4 text-cyan-400" />
                <span>My History</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onOpenChats();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/80 transition-colors text-left cursor-pointer"
              >
                <Bot className="w-4 h-4 text-emerald-400" />
                <span>My Chats</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onOpenOrders();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/80 transition-colors text-left cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4 text-amber-400" />
                <span>My Orders</span>
              </button>

              {onOpenQr && (
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onOpenQr();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/80 transition-colors text-left cursor-pointer"
                >
                  <QrCode className="w-4 h-4 text-teal-400" />
                  <span>QR Code Access</span>
                </button>
              )}

              <div className="my-1 border-t border-slate-800/80" />

              <button
                type="button"
                id="btn-trigger-logout"
                onClick={() => {
                  setIsOpen(false);
                  setIsLogoutModalOpen(true);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors text-left cursor-pointer font-bold"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Logout Confirmation Modal */}
      <AnimatePresence>
        {isLogoutModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#020617]/85 backdrop-blur-2xl">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="w-full max-w-md rounded-3xl glass-card-luxury border border-white/10 p-6 sm:p-7 shadow-[0_30px_90px_rgba(0,0,0,0.9)] relative text-slate-100"
            >
              <button
                type="button"
                onClick={() => setIsLogoutModalOpen(false)}
                className="absolute top-4 right-4 p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-3.5 mb-4">
                <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-white font-display">Ready to leave GlowAI?</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    You can safely sign in again anytime.
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 text-[11px] text-slate-400 mb-6 leading-relaxed">
                Your skin diagnostic history, personalized routine recommendations, and saved orders will remain securely stored in your account.
              </div>

              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsLogoutModalOpen(false)}
                  disabled={isLoggingOut}
                  className="px-4 py-2.5 rounded-xl border border-slate-700 hover:border-slate-600 text-slate-300 hover:text-white text-xs font-bold transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  id="btn-confirm-logout"
                  onClick={handleConfirmLogout}
                  disabled={isLoggingOut}
                  className="px-5 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold transition-all shadow-md shadow-rose-500/25 cursor-pointer flex items-center gap-2 disabled:opacity-50"
                >
                  {isLoggingOut ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Signing out...</span>
                    </>
                  ) : (
                    <>
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Log Out</span>
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
