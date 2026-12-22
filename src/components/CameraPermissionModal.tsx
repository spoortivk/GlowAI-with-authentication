import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Camera, ShieldCheck, Eye, Sparkles, Lock, ArrowRight, Upload, X, CheckCircle2 } from 'lucide-react';

interface CameraPermissionModalProps {
  isOpen: boolean;
  onGrantPermission: () => void;
  onUploadInstead: () => void;
  onClose?: () => void;
  userName?: string;
  privacyConsentAccepted?: boolean;
  onAcceptPrivacyConsent?: () => void;
}

export const CameraPermissionModal: React.FC<CameraPermissionModalProps> = ({
  isOpen,
  onGrantPermission,
  onUploadInstead,
  onClose,
  userName = 'there',
  privacyConsentAccepted = false,
  onAcceptPrivacyConsent
}) => {
  const [consentChecked, setConsentChecked] = useState(privacyConsentAccepted);

  useEffect(() => {
    setConsentChecked(privacyConsentAccepted);
  }, [privacyConsentAccepted, isOpen]);

  if (!isOpen) return null;

  const handleConfirmCamera = () => {
    if (!consentChecked) return;
    onAcceptPrivacyConsent?.();
    onGrantPermission();
  };

  const handleConfirmUpload = () => {
    if (!consentChecked) return;
    onAcceptPrivacyConsent?.();
    onUploadInstead();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-[#020617]/85 backdrop-blur-2xl"
        />

        {/* Modal Dialog Content */}
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="permission-dialog-title"
          initial={{ opacity: 0, scale: 0.94, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 16 }}
          transition={{ type: 'spring', damping: 26, stiffness: 320 }}
          className="relative w-full max-w-lg glass-card-luxury border border-white/10 rounded-3xl p-6 sm:p-8 shadow-[0_25px_70px_rgba(0,0,0,0.9)] text-slate-100 z-10 space-y-6"
        >
          {/* Close button if provided */}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors"
              aria-label="Close permission dialog"
            >
              <X className="w-5 h-5" />
            </button>
          )}

          {/* Icon Header with Pulsing Halo */}
          <div className="flex flex-col items-center text-center space-y-2.5">
            <div className="relative">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-teal-500/20 via-slate-800 to-cyan-500/20 border border-teal-500/40 text-teal-300 flex items-center justify-center shadow-lg shadow-teal-500/20">
                <Camera className="w-7 h-7 animate-pulse" />
              </div>
              <span className="absolute -inset-1 rounded-2xl bg-teal-400/20 animate-ping pointer-events-none" />
            </div>

            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-teal-500/10 border border-teal-500/30 text-teal-300 text-[10px] font-black uppercase tracking-wider">
                <ShieldCheck className="w-3 h-3 text-teal-400" />
                <span>Pre-Scan Access Request</span>
              </span>
              <h2 id="permission-dialog-title" className="text-xl sm:text-2xl font-black text-white tracking-tight">
                Camera Access
              </h2>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Real-time optical mapping for <span className="text-teal-300 font-bold">{userName}</span>
              </p>
            </div>
          </div>

          {/* Why Camera is Required - 3 Transparent Value Cards */}
          <div className="grid grid-cols-1 gap-2">
            <div className="p-3 rounded-2xl bg-slate-950/70 border border-slate-800/80 flex items-center gap-3 text-left">
              <div className="w-8 h-8 rounded-xl bg-teal-500/10 border border-teal-500/20 text-teal-400 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h4 className="text-xs font-bold text-slate-200">10s Multi-Spectral Capture</h4>
                <p className="text-[11px] text-slate-400 truncate">RGB clarity, UV sun spots & pore density mapping</p>
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-slate-950/70 border border-slate-800/80 flex items-center gap-3 text-left">
              <div className="w-8 h-8 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 flex items-center justify-center shrink-0">
                <Eye className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h4 className="text-xs font-bold text-slate-200">5-Zone Real-Time Alignment</h4>
                <p className="text-[11px] text-slate-400 truncate">HUD guides Forehead, Cheeks, Nose & Chin alignment</p>
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-slate-950/70 border border-slate-800/80 flex items-center gap-3 text-left">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                <Lock className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h4 className="text-xs font-bold text-slate-200">Local Browser Privacy</h4>
                <p className="text-[11px] text-slate-400 truncate">Video streams strictly client-side on your device</p>
              </div>
            </div>
          </div>

          {/* Explicit Privacy & Facial Image Consent */}
          <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-900/80 border border-teal-500/25 cursor-pointer text-left">
            <input
              type="checkbox"
              checked={consentChecked}
              onChange={(e) => setConsentChecked(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-teal-400 rounded shrink-0"
            />
            <span className="text-[11px] text-slate-300 leading-relaxed">
              I consent to GlowAI capturing and analyzing my facial image for personalized cosmetic skincare insights (not a medical diagnosis). Stored images stay private to my account and can be deleted anytime in Profile.
            </span>
          </label>

          {/* Action Buttons */}
          <div className="space-y-2 pt-1">
            <button
              type="button"
              id="grant-camera-permission-btn"
              disabled={!consentChecked}
              onClick={handleConfirmCamera}
              className="w-full py-3 px-5 rounded-2xl bg-gradient-to-r from-teal-400 via-teal-500 to-cyan-500 text-slate-950 font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-xl shadow-teal-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-40 disabled:pointer-events-none"
            >
              <Camera className="w-4 h-4 text-slate-950" />
              <span>Allow Camera & Open Scanner</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              id="upload-instead-btn"
              disabled={!consentChecked}
              onClick={handleConfirmUpload}
              className="w-full py-2.5 px-4 rounded-2xl bg-slate-800/80 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700 font-bold text-xs flex items-center justify-center gap-2 transition-all disabled:opacity-40 disabled:pointer-events-none"
            >
              <Upload className="w-3.5 h-3.5 text-teal-400" />
              <span>Upload Photo Instead</span>
            </button>
          </div>

          {/* Footer note */}
          <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>You can change or revoke camera permissions anytime in your browser settings</span>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
