import React, { useState } from 'react';
import { Mail, X, Check, Key, ShieldCheck, AlertCircle, ExternalLink, RefreshCw } from 'lucide-react';
import { configureGmailSmtp } from '../services/emailReportService';

interface GmailSetupModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultEmail?: string;
  onConnected?: (email: string) => void;
}

export const GmailSetupModal: React.FC<GmailSetupModalProps> = ({
  isOpen,
  onClose,
  defaultEmail = '',
  onConnected
}) => {
  const [email, setEmail] = useState(defaultEmail || '');
  const [appPassword, setAppPassword] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !appPassword.trim()) {
      setErrorMsg('Please enter both your Gmail address and 16-character App Password.');
      return;
    }

    setIsVerifying(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    const res = await configureGmailSmtp(email.trim(), appPassword.trim());
    setIsVerifying(false);

    if (res.success) {
      setSuccessMsg(res.message);
      if (typeof window !== 'undefined') {
        localStorage.setItem('glowai_user_email', email.trim());
      }
      if (onConnected) {
        onConnected(email.trim());
      }
      setTimeout(() => {
        onClose();
      }, 2500);
    } else {
      setErrorMsg(res.message);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#020617]/85 backdrop-blur-2xl p-4 overflow-y-auto">
      <div className="glass-card-luxury text-slate-100 rounded-3xl w-full max-w-lg p-6 sm:p-8 shadow-[0_25px_70px_rgba(0,0,0,0.9)] relative my-8 border border-white/10 animate-in fade-in zoom-in-95 duration-200">
        
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-slate-400 hover:text-white p-1.5 rounded-xl hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-5 pb-4 border-b border-slate-800">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-red-500/20 to-amber-500/20 border border-red-500/30 flex items-center justify-center text-red-400 shrink-0">
            <Mail className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xl font-bold text-white">Connect Gmail for Direct Delivery</h3>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">Send skin analysis reports directly to your Gmail inbox</p>
          </div>
        </div>

        {/* 3 Step Guide */}
        <div className="p-3.5 bg-slate-800/70 rounded-2xl border border-slate-700/60 mb-5 space-y-2 text-xs text-slate-300">
          <div className="font-bold text-white flex items-center gap-1.5 text-teal-400">
            <Key className="w-3.5 h-3.5" />
            <span>Quick 30-Second Gmail Setup:</span>
          </div>
          <ol className="list-decimal list-inside space-y-1 text-[11px] text-slate-300 leading-relaxed">
            <li>
              Enable <strong>2-Step Verification</strong> on your Google Account if not already active.
            </li>
            <li>
              Open{' '}
              <a
                href="https://myaccount.google.com/apppasswords"
                target="_blank"
                rel="noreferrer"
                className="text-cyan-400 font-bold underline inline-flex items-center gap-0.5 hover:text-cyan-300"
              >
                Google App Passwords
                <ExternalLink className="w-2.5 h-2.5" />
              </a>.
            </li>
            <li>
              Create an app named <strong>GlowAI</strong> and copy the 16-character code (e.g. <code className="bg-slate-900 px-1 py-0.5 rounded text-amber-300 font-mono">abcd efgh ijkl mnop</code>).
            </li>
          </ol>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider">
              Your Gmail Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. yourname@gmail.com"
              className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500 text-sm font-medium"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider flex items-center justify-between">
              <span>Google 16-Character App Password</span>
              <span className="text-[10px] text-slate-400 font-normal">Not your account login password</span>
            </label>
            <input
              type="password"
              required
              value={appPassword}
              onChange={(e) => setAppPassword(e.target.value)}
              placeholder="abcd efgh ijkl mnop"
              className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500 text-sm font-mono tracking-wider"
            />
          </div>

          {/* Success Banner */}
          {successMsg && (
            <div className="p-3 bg-emerald-500/15 border border-emerald-500/40 rounded-xl flex items-start gap-2.5 text-xs text-emerald-300 animate-in fade-in">
              <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-white">Connected Successfully!</p>
                <p>{successMsg}</p>
              </div>
            </div>
          )}

          {/* Error Banner */}
          {errorMsg && (
            <div className="p-3 bg-rose-500/15 border border-rose-500/40 rounded-xl flex items-start gap-2.5 text-xs text-rose-300 animate-in fade-in">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-white">Connection Failed</p>
                <p>{errorMsg}</p>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <ShieldCheck className="w-4 h-4 text-teal-400 shrink-0" />
              <span>Verified securely with Google SMTP</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-bold text-slate-400 hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isVerifying || !email.trim() || !appPassword.trim()}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-400 hover:to-cyan-400 text-slate-950 text-xs font-bold shadow-lg shadow-teal-500/20 transition-all disabled:opacity-50"
              >
                {isVerifying ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Verifying with Google...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Connect & Verify Gmail</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>

      </div>
    </div>
  );
};
