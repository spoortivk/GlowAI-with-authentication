import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import {
  QrCode,
  X,
  Download,
  Copy,
  Check,
  Globe,
  Smartphone,
  ShieldCheck,
  AlertTriangle,
  ExternalLink
} from 'lucide-react';

interface QrAccessModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const getInitialDeployedUrl = (): string => {
  try {
    const saved = localStorage.getItem('glowai_deployed_url');
    if (saved && saved.trim()) return saved.trim();
  } catch {}
  const envUrl = (import.meta as any).env?.VITE_APP_URL;
  if (typeof envUrl === 'string' && envUrl.trim() && !envUrl.includes('MY_APP_URL')) {
    return envUrl.trim().replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin.replace(/\/+$/, '');
  }
  return '';
};

export const QrAccessModal: React.FC<QrAccessModalProps> = ({ isOpen, onClose }) => {
  const [baseUrl, setBaseUrl] = useState<string>(getInitialDeployedUrl);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const normalizedBase = baseUrl.trim().replace(/\/+$/, '');
  const isValidHttpUrl = /^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(normalizedBase);
  const isLocalhostUrl = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(normalizedBase);
  const accessUrl = isValidHttpUrl ? `${normalizedBase}/?access=qr` : '';

  useEffect(() => {
    if (!isOpen) return;
    if (!accessUrl) {
      setQrDataUrl('');
      setErrorMsg('Enter a valid http:// or https:// deployed application URL to generate the QR code.');
      return;
    }

    setErrorMsg(null);
    try {
      localStorage.setItem('glowai_deployed_url', normalizedBase);
    } catch {}

    QRCode.toDataURL(accessUrl, {
      width: 360,
      margin: 2,
      color: {
        dark: '#0f172a',
        light: '#f8fafc'
      },
      errorCorrectionLevel: 'H'
    })
      .then((url) => setQrDataUrl(url))
      .catch((err) => {
        console.error('QR generation error:', err);
        setErrorMsg('Could not generate QR code for this URL.');
      });
  }, [isOpen, accessUrl, normalizedBase]);

  if (!isOpen) return null;

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = 'GlowAI-Access-QR.png';
    link.click();
  };

  const handleCopyUrl = async () => {
    if (!accessUrl) return;
    try {
      await navigator.clipboard.writeText(accessUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#020617]/85 backdrop-blur-2xl p-4 overflow-y-auto" data-lenis-prevent>
      <div className="glass-card-luxury text-slate-100 rounded-3xl w-full max-w-2xl p-6 sm:p-8 shadow-[0_25px_70px_rgba(0,0,0,0.9)] relative my-8 border border-white/10">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 text-slate-400 hover:text-white p-1.5 rounded-xl hover:bg-slate-800 transition-colors"
          aria-label="Close QR access modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-800">
          <div className="w-12 h-12 rounded-2xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400 shrink-0">
            <QrCode className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-xl font-black text-white font-display">GlowAI QR Code Access</h3>
              <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-teal-500/20 text-teal-300 border border-teal-500/30">
                Smartphone Ready
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Scan with any smartphone camera to register, complete onboarding, and launch skin scanning
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          {/* QR Image Card */}
          <div className="md:col-span-5 flex flex-col items-center space-y-3">
            <div className="p-4 rounded-3xl bg-slate-50 border-4 border-teal-400/50 shadow-2xl shadow-teal-500/20 w-52 h-52 flex items-center justify-center">
              {qrDataUrl ? (
                <img src={qrDataUrl} alt="GlowAI Application Access QR Code" className="w-full h-full object-contain rounded-xl" />
              ) : (
                <div className="text-center text-xs text-slate-600 font-semibold px-3">
                  Enter a valid URL to render QR code
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 w-full">
              <button
                type="button"
                onClick={handleDownloadQr}
                disabled={!qrDataUrl}
                className="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-teal-400 to-emerald-400 hover:from-teal-300 hover:to-emerald-300 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-teal-500/20 transition-all disabled:opacity-40 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download PNG</span>
              </button>
              <button
                type="button"
                onClick={handleCopyUrl}
                disabled={!accessUrl}
                className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 transition-all disabled:opacity-40 cursor-pointer"
                title="Copy access URL"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-teal-400" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>

          {/* Configuration & Flow Info */}
          <div className="md:col-span-7 space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-teal-400" />
                <span>Deployed Application URL</span>
              </label>
              <input
                type="url"
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
                placeholder="https://your-glowai-app.web.app"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500 text-xs font-mono"
              />
              {accessUrl && (
                <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-slate-400 font-mono">
                  <span className="truncate">Target: {accessUrl}</span>
                  <a
                    href={accessUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-teal-400 hover:text-teal-300 inline-flex items-center gap-1 shrink-0"
                  >
                    <span>Open</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              )}
            </div>

            {isLocalhostUrl && (
              <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-[11px] flex items-start gap-2 leading-relaxed">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  Smartphones cannot reach <code>localhost</code>. Replace the URL above with your deployed HTTPS domain (or local Wi-Fi IP like <code>http://192.168.x.x:3000</code>) before printing or sharing this QR code.
                </span>
              </div>
            )}

            {errorMsg && (
              <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
                {errorMsg}
              </div>
            )}

            <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-teal-300">
                <Smartphone className="w-4 h-4" />
                <span>Visitor Onboarding Flow</span>
              </div>
              <ol className="text-[11px] text-slate-300 space-y-1 list-decimal list-inside leading-relaxed">
                <li>Visitor scans QR code to open GlowAI</li>
                <li>Register or Sign In screen opens automatically</li>
                <li>New visitors complete the 5-question skin profile</li>
                <li>Home page opens with full navigation &amp; face scanner</li>
              </ol>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-slate-400">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Zero-secret QR payload: contains only the public app entry link (no API keys or user data).</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
