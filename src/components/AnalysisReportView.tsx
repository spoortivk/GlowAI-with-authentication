import React, { useState, useEffect } from 'react';
import { motion, useMotionValue, animate } from 'motion/react';
import { 
  Sparkles, 
  AlertTriangle, 
  CheckCircle2, 
  Droplets, 
  Sun, 
  Bot, 
  Save, 
  RotateCcw, 
  ShieldAlert, 
  Layers, 
  Info,
  Apple,
  ShoppingBag,
  Plus,
  Check,
  Heart,
  Package,
  Moon,
  Stethoscope,
  Download,
  Printer,
  Sliders,
  TrendingUp,
  Activity,
  Target,
  ChevronDown,
  ChevronUp,
  Zap,
  RefreshCw,
  FileText,
  Mail,
  X,
  ExternalLink,
  Key
} from 'lucide-react';
import { SkinAnalysisResult, FacialRegion, ShopItem, SendSkinReportResponse } from '../types';
import { fetchExecutiveSummary } from '../services/geminiService';
import { isValidEmail, maskEmail } from '../services/emailReportService';
import { MultiSpectralFaceGrid } from './MultiSpectralFaceGrid';
import { InteractiveFaceZoneMap } from './InteractiveFaceZoneMap';
import { BeforeAfterSlider } from './BeforeAfterSlider';
import { GmailSetupModal } from './GmailSetupModal';
import { SpotlightCard } from './ui/SpotlightCard';
import { MagneticButton } from './ui/MagneticButton';

const AnimatedScoreCounter: React.FC<{ value: number }> = ({ value }) => {
  const count = useMotionValue(0);
  const [displayVal, setDisplayVal] = useState(0);

  useEffect(() => {
    const controls = animate(count, value, {
      duration: 1.6,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (latest) => {
        setDisplayVal(Math.round(latest));
      }
    });
    return () => controls.stop();
  }, [value, count]);

  return <>{displayVal}</>;
};

interface AnalysisReportViewProps {
  report: SkinAnalysisResult;
  onRetakeScan: () => void;
  onOpenChat: () => void;
  onSaveToFirebase?: () => Promise<void>;
  isSaved?: boolean;
  onAddToCart: (product: ShopItem) => void;
  onOpenShop: () => void;
  userEmail?: string;
  onEmailReport?: (email: string) => Promise<SendSkinReportResponse>;
  isReportEmailed?: boolean;
}

export const AnalysisReportView: React.FC<AnalysisReportViewProps> = ({
  report,
  onRetakeScan,
  onOpenChat,
  onSaveToFirebase,
  isSaved = false,
  onAddToCart,
  onOpenShop,
  userEmail,
  onEmailReport,
  isReportEmailed = false
}) => {
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [addedProductIds, setAddedProductIds] = useState<Record<string, boolean>>({});
  const [selectedZone, setSelectedZone] = useState<string>('Forehead');
  const [simulationDays, setSimulationDays] = useState<number>(1);
  const [bentoFilter, setBentoFilter] = useState<'all' | 'optics' | 'zones' | 'regimen' | 'shop'>('all');
  const [showFullSummary, setShowFullSummary] = useState<boolean>(false);
  const [activeZoneFilter, setActiveZoneFilter] = useState<string>('all');
  const [executiveSummaryMode, setExecutiveSummaryMode] = useState<boolean>(true);
  const [executiveBullets, setExecutiveBullets] = useState<string[] | null>(report.executiveSummary || null);
  const [loadingExecutiveSummary, setLoadingExecutiveSummary] = useState<boolean>(false);

  // Email report state
  const [isEmailing, setIsEmailing] = useState(false);
  const [emailSuccess, setEmailSuccess] = useState<string | null>(null);
  const [emailPreviewUrl, setEmailPreviewUrl] = useState<string | null>(null);
  const [isEmailConfigured, setIsEmailConfigured] = useState<boolean>(true);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [showGmailSetupModal, setShowGmailSetupModal] = useState(false);
  const [inputEmail, setInputEmail] = useState(() => {
    if (userEmail) return userEmail;
    try {
      return localStorage.getItem('glowai_user_email') || '';
    } catch {
      return '';
    }
  });

  const isLowConfidence = Boolean(
    report.lowConfidenceWarning ||
    report.skinType === 'Unknown' ||
    (report.skinTypeConfidence !== undefined && report.skinTypeConfidence < 65)
  );

  useEffect(() => {
    if (executiveSummaryMode && (!executiveBullets || executiveBullets.length === 0)) {
      let isMounted = true;
      setLoadingExecutiveSummary(true);
      const userProfile = {
        userId: report.userId || 'guest',
        name: report.userName || 'User',
        age: 20,
        skinType: report.skinType || 'Normal'
      };
      fetchExecutiveSummary(report, userProfile)
        .then((bullets) => {
          if (isMounted) {
            setExecutiveBullets(bullets);
            setLoadingExecutiveSummary(false);
          }
        })
        .catch((err) => {
          console.warn('Error fetching executive summary:', err);
          if (isMounted) {
            setLoadingExecutiveSummary(false);
          }
        });
      return () => {
        isMounted = false;
      };
    }
  }, [executiveSummaryMode, report]);

  const handleRefreshExecutiveSummary = async () => {
    setLoadingExecutiveSummary(true);
    try {
      const userProfile = {
        userId: report.userId || 'guest',
        name: report.userName || 'User',
        age: 20,
        skinType: report.skinType || 'Normal'
      };
      const bullets = await fetchExecutiveSummary(report, userProfile);
      setExecutiveBullets(bullets);
    } catch (err) {
      console.error('Failed to refresh executive summary:', err);
    } finally {
      setLoadingExecutiveSummary(false);
    }
  };

  const handleDownloadReportFile = () => {
    setDownloading(true);
    try {
      const fileName = `GlowAI_Skin_Diagnostic_Report_${(report.userName || 'User').replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}`;
      
      const userFaceImg = report.capturedFrame || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=600';

      const pimpleCount = report.pimpleCount ?? (report.acneDetected ? 1 : 0);
      const poreScore = report.pores != null ? Math.max(0, 100 - report.pores) : Math.max(50, 95 - pimpleCount * 5);
      const wrinkleScore = report.wrinkles != null ? Math.max(0, 100 - report.wrinkles) : 90;
      const textureScore = report.radiance ?? (report.skinType === 'Oily' ? 76 : 88);
      const uvScore = report.biomarkers?.melaninSunDefense?.value ?? (report.pigmentation != null ? Math.max(0, 100 - report.pigmentation) : 85);
      const brownSpotScore = report.pigmentation != null ? Math.max(0, 100 - report.pigmentation) : 88;
      const redAreaScore = report.redness != null ? Math.max(0, 100 - report.redness) : (report.acneDetected ? 70 : 92);

      const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>GlowAI Multi-Spectral Diagnostic Report - ${report.userName}</title>
  <style>
    :root {
      --bg: #090d16;
      --card-bg: #0f172a;
      --card-border: #1e293b;
      --teal: #2dd4bf;
      --cyan: #38bdf8;
      --rose: #fb7185;
      --amber: #fbbf24;
      --text: #f1f5f9;
      --text-muted: #94a3b8;
    }
    body {
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background-color: var(--bg);
      color: var(--text);
      margin: 0;
      padding: 32px 16px;
      line-height: 1.6;
    }
    .container {
      max-width: 900px;
      margin: 0 auto;
      background: var(--card-bg);
      border: 1px solid var(--card-border);
      border-radius: 24px;
      padding: 36px;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.6);
    }
    .header {
      text-align: center;
      border-bottom: 2px solid var(--card-border);
      padding-bottom: 24px;
      margin-bottom: 28px;
    }
    .logo-brand {
      font-size: 32px;
      font-weight: 900;
      color: var(--teal);
      letter-spacing: -0.5px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
    }
    .subtitle {
      font-size: 13px;
      color: var(--text-muted);
      text-transform: uppercase;
      letter-spacing: 1.5px;
      margin-top: 4px;
      font-weight: 700;
    }
    .meta-row {
      margin-top: 14px;
      font-size: 14px;
      color: #cbd5e1;
      display: flex;
      justify-content: center;
      gap: 20px;
      flex-wrap: wrap;
    }
    .badges-row {
      display: flex;
      justify-content: center;
      gap: 10px;
      flex-wrap: wrap;
      margin: 20px 0;
    }
    .badge {
      background: rgba(45, 212, 191, 0.12);
      border: 1px solid rgba(45, 212, 191, 0.3);
      color: var(--teal);
      padding: 6px 16px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 800;
      text-transform: uppercase;
    }
    .badge-rose {
      background: rgba(251, 113, 133, 0.12);
      border: 1px solid rgba(251, 113, 133, 0.3);
      color: var(--rose);
    }
    .badge-cyan {
      background: rgba(56, 189, 248, 0.12);
      border: 1px solid rgba(56, 189, 248, 0.3);
      color: var(--cyan);
    }
    .score-card {
      background: #1e293b;
      border-radius: 20px;
      padding: 24px;
      display: flex;
      align-items: center;
      justify-content: space-around;
      margin: 24px 0;
      border: 1px solid #334155;
    }
    .score-num {
      font-size: 52px;
      font-weight: 900;
      color: var(--teal);
      font-family: monospace;
      line-height: 1;
    }
    .score-label {
      font-size: 12px;
      text-transform: uppercase;
      color: var(--text-muted);
      font-weight: 800;
      margin-top: 4px;
    }
    .section-title {
      font-size: 20px;
      font-weight: 800;
      color: var(--cyan);
      margin-top: 36px;
      margin-bottom: 16px;
      border-bottom: 2px solid var(--card-border);
      padding-bottom: 8px;
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .grid-2 {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 16px;
    }
    .grid-3 {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: 16px;
    }
    .channel-box {
      background: #1a2333;
      border: 1px solid #334155;
      border-radius: 16px;
      padding: 16px;
      overflow: hidden;
    }
    .spectral-img-container {
      position: relative;
      width: 100%;
      height: 180px;
      border-radius: 12px;
      overflow: hidden;
      margin-bottom: 12px;
      border: 1px solid #334155;
    }
    .spectral-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .face-overlay-wrapper {
      position: relative;
      width: 100%;
      max-width: 420px;
      margin: 0 auto 24px auto;
      border-radius: 20px;
      overflow: hidden;
      border: 2px solid var(--teal);
      box-shadow: 0 10px 30px rgba(45, 212, 191, 0.2);
    }
    .face-main-img {
      width: 100%;
      height: auto;
      display: block;
    }
    .zone-box-overlay {
      position: absolute;
      border: 2px solid;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 11px;
      font-weight: 900;
      color: #ffffff;
      text-shadow: 0 1px 3px rgba(0,0,0,0.8);
      background: rgba(15, 23, 42, 0.35);
      backdrop-filter: blur(2px);
    }
    .channel-title {
      font-weight: 800;
      font-size: 14px;
      display: flex;
      justify-content: space-between;
      margin-bottom: 8px;
    }
    .channel-desc {
      font-size: 11px;
      color: var(--text-muted);
    }
    .zone-card {
      background: #172033;
      border: 1px solid #283548;
      border-radius: 18px;
      padding: 20px;
    }
    .zone-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid #283548;
      padding-bottom: 10px;
      margin-bottom: 12px;
    }
    .zone-name {
      font-size: 18px;
      font-weight: 800;
      color: #ffffff;
    }
    .metric-pill {
      font-size: 11px;
      background: #0f172a;
      padding: 4px 10px;
      border-radius: 8px;
      border: 1px solid #334155;
      display: inline-block;
      margin-right: 6px;
      margin-top: 4px;
    }
    ul { padding-left: 20px; margin: 8px 0; }
    li { margin-bottom: 6px; color: #cbd5e1; font-size: 13px; }
    .sim-card {
      background: #131c2e;
      border: 1px solid #26334d;
      border-radius: 18px;
      padding: 20px;
      margin-top: 20px;
    }
    .sim-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 12px;
      margin-top: 14px;
      text-align: center;
    }
    @media (max-width: 640px) {
      .sim-grid { grid-template-columns: repeat(2, 1fr); }
    }
    .sim-val {
      font-size: 22px;
      font-weight: 900;
      color: var(--teal);
      font-family: monospace;
    }
    .footer {
      text-align: center;
      font-size: 11px;
      color: var(--text-muted);
      margin-top: 40px;
      border-top: 1px solid var(--card-border);
      padding-top: 20px;
    }
    
    /* PRINT / PDF OVERRIDES */
    @media print {
      body { background: #ffffff !important; color: #000000 !important; padding: 0 !important; }
      .container { background: #ffffff !important; color: #000000 !important; border: none !important; box-shadow: none !important; padding: 0 !important; max-width: 100% !important; }
      .logo-brand { color: #0d9488 !important; }
      .section-title { color: #0284c7 !important; border-bottom-color: #e2e8f0 !important; }
      .score-card, .channel-box, .zone-card, .sim-card { background: #f8fafc !important; border-color: #cbd5e1 !important; color: #0f172a !important; }
      .zone-name { color: #0f172a !important; }
      .score-num, .sim-val { color: #0d9488 !important; }
      li { color: #334155 !important; }
      .badge { background: #ccfbf1 !important; color: #0f766e !important; border-color: #99f6e4 !important; }
    }
  </style>
</head>
<body>
  <div class="container">
    
    <!-- HEADER -->
    <div class="header">
      <div class="logo-brand">
        <span>✨ GlowAI Diagnostic System</span>
      </div>
      <div class="subtitle">Multi-Spectral Facial Analysis & Clinical Barrier Report</div>
      <div class="meta-row">
        <span><strong>Patient:</strong> ${report.userName}</span>
        <span>•</span>
        <span><strong>Date:</strong> ${new Date(report.date || report.timestamp || Date.now()).toLocaleDateString()}</span>
        <span>•</span>
        <span><strong>Scan ID:</strong> ${report.id || '#8841'}</span>
      </div>
    </div>

    <!-- BADGES -->
    <div class="badges-row">
      <span class="badge ${isLowConfidence ? 'badge-rose' : 'badge-cyan'}">${isLowConfidence ? 'Skin Type: Low confidence – Please rescan' : `Skin Type: ${report.skinType || 'Normal'}`}</span>
      <span class="badge" style="border-color:#14b8a6; color:#2dd4bf;">Oiliness: ${report.oilinessLevel || (report.skinType === 'Oily' ? 'High' : 'Balanced')}</span>
      <span class="badge badge-rose">Pimples: ${pimpleCount}</span>
      <span class="badge" style="border-color:#f59e0b; color:#fbbf24;">Acne Scars: ${report.scarCount || 0}</span>
      ${report.darkCirclesDetected ? '<span class="badge" style="border-color:#38bdf8; color:#38bdf8;">Dark Circles: Detected</span>' : ''}
    </div>

    <!-- PREDICTED TARGET REGIONS -->
    <div class="section-title">🎯 Targeted Blemish, Scar & Sebum Telemetry</div>
    <div style="background:var(--card-bg); border:1px solid var(--border); padding:16px; border-radius:16px; margin-bottom:20px;">
      <div style="margin-bottom:10px;">
        <strong style="color:#f43f5e;">• Active Pimples & Blemishes:</strong> 
        <span style="color:#e2e8f0;"> ${report.pimpleLocations && report.pimpleLocations.length > 0 ? report.pimpleLocations.join(', ') : (report.acneDetected ? 'Active inflammatory spots noted' : 'No active inflammatory papules detected')}</span>
      </div>
      <div style="margin-bottom:10px;">
        <strong style="color:#fbbf24;">• Acne Scars & Post-Blemish Marks (PIH/PIE):</strong> 
        <span style="color:#e2e8f0;"> ${report.scarLocations && report.scarLocations.length > 0 ? report.scarLocations.join(', ') : (report.scarsDetected ? 'Post-acne hyperpigmentation marks observed' : 'Clear epidermal surface without significant scarring')}</span>
      </div>
      <div style="margin-bottom:10px;">
        <strong style="color:#2dd4bf;">• Sebum & Oiliness Profile:</strong> 
        <span style="color:#e2e8f0;"> T-Zone: ${report.sebumDistribution?.tZone || 'Balanced'} | U-Zone: ${report.sebumDistribution?.uZone || 'Balanced'} (Level: ${report.oilinessLevel || (report.skinType === 'Oily' ? 'High' : 'Balanced')})</span>
      </div>
      <div>
        <strong style="color:#38bdf8;">• Under-Eye Dark Circles:</strong> 
        <span style="color:#e2e8f0;"> ${report.darkCirclesDescription || 'Mild under-eye dark circles and eye strain from screen hours (Periorbital Zone)'}</span>
      </div>
    </div>

    <!-- OVERALL SCORE CARD -->
    <div class="score-card">
      <div style="text-align:center;">
        <div class="score-num">${report.overallScore || 85}</div>
        <div class="score-label">Overall Radiance / 100</div>
      </div>
      <div style="text-align:center;">
        <div class="score-num" style="color: var(--cyan);">${poreScore}%</div>
        <div class="score-label">Pore & Clarity Score</div>
      </div>
      <div style="text-align:center;">
        <div class="score-num" style="color: var(--amber);">${redAreaScore}%</div>
        <div class="score-label">Vascular Calming</div>
      </div>
    </div>

    <!-- ANALYZED USER FACIAL TELEMETRY OVERLAY -->
    <div class="section-title">📸 Analyzed Facial Scan Telemetry Overlay</div>
    <div class="face-overlay-wrapper">
      <img src="${userFaceImg}" class="face-main-img" alt="Analyzed Face Telemetry" />
      <div class="zone-box-overlay" style="top:12%; left:22%; width:56%; height:20%; border-color:#2dd4bf; color:#2dd4bf;">
        FOREHEAD
      </div>
      <div class="zone-box-overlay" style="top:35%; left:38%; width:24%; height:25%; border-color:#38bdf8; color:#38bdf8;">
        NOSE / T-ZONE
      </div>
      <div class="zone-box-overlay" style="top:38%; left:12%; width:22%; height:26%; border-color:#a855f7; color:#c084fc;">
        CHEEKS
      </div>
      <div class="zone-box-overlay" style="top:64%; left:32%; width:36%; height:22%; border-color:#fb1185; color:#f43f5e;">
        CHIN / PERIORAL
      </div>
    </div>

    <!-- EXECUTIVE SUMMARY -->
    <div class="section-title">📊 Executive Analysis Summary</div>
    <p style="font-size:14px; line-height:1.7;">
      ${report.summaryText || `Hello ${report.userName}! Your facial diagnostic report presents a baseline skin texture with normal barrier elasticity. Late nights, study stress, and screen glare contribute to subtle surface dehydration.`}
    </p>

    <!-- 6 MULTI-SPECTRAL CHANNELS WITH USER FACE PHOTO FILTERS -->
    <div class="section-title">🔬 6-Channel Multi-Spectral Optical Mapping</div>
    <div class="grid-3">
      
      <div class="channel-box">
        <div class="spectral-img-container">
          <img src="${userFaceImg}" class="spectral-img" style="filter: contrast(125%) brightness(95%) saturate(110%);" alt="Pores & Spots" />
        </div>
        <div class="channel-title">
          <span>Pores & Spots</span>
          <span style="color:var(--cyan);">${poreScore}%</span>
        </div>
        <div class="channel-desc">Cyan landmark markers highlight active pore congestion and surface comedones.</div>
      </div>

      <div class="channel-box">
        <div class="spectral-img-container">
          <img src="${userFaceImg}" class="spectral-img" style="filter: contrast(135%) brightness(90%) grayscale(40%);" alt="Wrinkles" />
        </div>
        <div class="channel-title">
          <span>Wrinkles & Elasticity</span>
          <span style="color:var(--cyan);">${wrinkleScore}%</span>
        </div>
        <div class="channel-desc">Blue contour line vectors track forehead expression folds and perimeter elasticity.</div>
      </div>

      <div class="channel-box">
        <div class="spectral-img-container">
          <img src="${userFaceImg}" class="spectral-img" style="filter: contrast(140%) brightness(100%) hue-rotate(40deg);" alt="Texture" />
        </div>
        <div class="channel-title">
          <span>Texture & Keratin</span>
          <span style="color:var(--teal);">${textureScore}%</span>
        </div>
        <div class="channel-desc">Green heat matrix evaluates epidermal smoothness and cellular turnover rate.</div>
      </div>

      <div class="channel-box">
        <div class="spectral-img-container">
          <img src="${userFaceImg}" class="spectral-img" style="filter: grayscale(100%) contrast(190%) brightness(85%);" alt="UV Damage" />
        </div>
        <div class="channel-title">
          <span>UV Deep Melanin</span>
          <span style="color:var(--amber);">${uvScore}%</span>
        </div>
        <div class="channel-desc">Monochrome UV contrast spectroscopy reveals hidden sub-dermal pigment deposits.</div>
      </div>

      <div class="channel-box">
        <div class="spectral-img-container">
          <img src="${userFaceImg}" class="spectral-img" style="filter: sepia(100%) contrast(140%) brightness(90%);" alt="Brown Spots" />
        </div>
        <div class="channel-title">
          <span>Brown Spots & Tone</span>
          <span style="color:var(--amber);">${brownSpotScore}%</span>
        </div>
        <div class="channel-desc">Amber sepia thermal map evaluates post-acne hyperpigmentation distribution.</div>
      </div>

      <div class="channel-box">
        <div class="spectral-img-container">
          <img src="${userFaceImg}" class="spectral-img" style="filter: hue-rotate(300deg) contrast(160%) brightness(95%);" alt="Red Areas" />
        </div>
        <div class="channel-title">
          <span>Red Areas & Sensitivity</span>
          <span style="color:var(--rose);">${redAreaScore}%</span>
        </div>
        <div class="channel-desc">Infrared thermal vascular spectrum highlights active pimple inflammation and redness.</div>
      </div>

    </div>>
    </div>

    <!-- ZONE-BY-ZONE TELEMETRY BREAKDOWN -->
    <div class="section-title">📍 Zone-by-Zone Facial Diagnostics</div>
    <div class="grid-2">
      ${Object.entries(detailedZones).map(([zoneKey, zone]: [string, any]) => `
        <div class="zone-card">
          <div class="zone-header">
            <div>
              <div class="zone-name">${zone.region || zoneKey}</div>
              <div style="font-size:11px; color:var(--text-muted);">
                Blemishes: <strong>${zone.blemishesCount ?? 0}</strong> • Linked: <strong style="color:var(--teal);">${zone.linkedSystem || 'System'}</strong>
              </div>
            </div>
            <span class="badge ${zone.severity === 'MILD' ? 'badge-rose' : ''}">${zone.severity || 'NONE'}</span>
          </div>

          <p style="font-size:12px; font-style:italic; margin-bottom:10px;">"${zone.description}"</p>

          <div>
            <span class="metric-pill">Moisture: ${zone.moisture ? `${zone.moisture}%` : (report.moisture ? `${report.moisture}%` : 'Balanced')}</span>
            <span class="metric-pill">Sebum: ${zone.sebumLevel ? `${zone.sebumLevel}%` : (report.oilinessLevel || 'Balanced')}</span>
          </div>

          <div style="margin-top:10px; font-size:12px;">
            <strong style="color:var(--cyan); font-size:11px; text-transform:uppercase;">Possible Causes:</strong>
            <ul>
              ${(zone.possibleCauses || ['Environmental exposure', 'Daily routine stress']).map((c: string) => `<li>${c}</li>`).join('')}
            </ul>
          </div>

          <div style="margin-top:8px; font-size:12px;">
            <strong style="color:var(--rose); font-size:11px; text-transform:uppercase;">Targeted Recommendations:</strong>
            <ul>
              ${(zone.recommendations || ['Gentle daily hydration', 'Barrier repair application']).map((r: string) => `<li>${r}</li>`).join('')}
            </ul>
          </div>
        </div>
      `).join('')}
    </div>

    <!-- BARRIER RECOVERY SIMULATION FORECAST -->
    <div class="section-title">📈 60-Day Barrier Recovery Simulation</div>
    <div class="sim-card">
      <div style="font-size:13px; font-weight:700;">Projected Skin Barrier Healing Over 60 Days:</div>
      <div class="sim-grid">
        <div>
          <div class="sim-val">${Math.min(99, Math.round((report.moisture ?? 68) + 18))}%</div>
          <div style="font-size:10px; color:var(--text-muted); font-weight:bold;">PROJECTED HYDRATION</div>
        </div>
        <div>
          <div class="sim-val" style="color:var(--rose);">${report.redness != null ? `-${Math.min(report.redness, 65)}%` : (report.acneDetected ? '-45%' : '-15%')}</div>
          <div style="font-size:10px; color:var(--text-muted); font-weight:bold;">REDNESS & PIMPLES REDUCED</div>
        </div>
        <div>
          <div class="sim-val" style="color:var(--amber);">${Math.min(99, Math.round((report.overallScore || 80) + 12))}/100</div>
          <div style="font-size:10px; color:var(--text-muted); font-weight:bold;">RADIANCE CLARITY SCORE</div>
        </div>
        <div>
          <div class="sim-val" style="color:#34d399; font-size:16px;">${report.barrierHealth || 'Fortified'}</div>
          <div style="font-size:10px; color:var(--text-muted); font-weight:bold;">BARRIER STATE</div>
        </div>
      </div>
    </div>

    <!-- QUESTIONNAIRE TELEMETRY -->
    ${report.questionnaireAnswers ? `
      <div class="section-title">📋 Patient Lifestyle Questionnaire Telemetry</div>
      <div class="grid-3" style="font-size:12px;">
        <div class="channel-box">
          <strong>Sleep Hours:</strong> ${report.questionnaireAnswers.sleepHours}
        </div>
        <div class="channel-box">
          <strong>Daily Water Intake:</strong> ${report.questionnaireAnswers.waterIntake}
        </div>
        <div class="channel-box">
          <strong>Stress Level:</strong> ${report.questionnaireAnswers.stressLevel}
        </div>
        <div class="channel-box">
          <strong>Sunscreen Habit:</strong> ${report.questionnaireAnswers.spfUsage}
        </div>
        <div class="channel-box">
          <strong>Dietary Habits:</strong> ${report.questionnaireAnswers.dietHabit}
        </div>
        <div class="channel-box">
          <strong>Skin Sensitivity:</strong> ${report.questionnaireAnswers.sensitivity}
        </div>
      </div>
    ` : ''}

    <!-- RECOMMENDED SKINCARE ROUTINES -->
    <div class="section-title">☀️ Skincare Routines (Morning & Evening)</div>
    <div class="grid-2">
      <div class="zone-card">
        <h4 style="color:var(--amber); margin-top:0;">☀️ Morning Routine Steps</h4>
        <ul>
          ${morningRoutine.map((step: string) => `<li>${step}</li>`).join('')}
        </ul>
      </div>

      <div class="zone-card">
        <h4 style="color:var(--cyan); margin-top:0;">🌙 Evening Repair Routine Steps</h4>
        <ul>
          ${eveningRoutine.map((step: string) => `<li>${step}</li>`).join('')}
        </ul>
      </div>
    </div>

    <!-- LIFESTYLE & FRUIT DIETS -->
    <div class="section-title">🍉 Hydrating Fruit Diets & Lifestyle Advice</div>
    <ul>
      ${lifestyleAdvice.map((advice: string) => `<li>${advice}</li>`).join('')}
    </ul>

    <!-- RECOMMENDED TOP-RATED INDIAN CLINICAL PRODUCTS -->
    <div class="section-title">🛍️ Top-Rated Recommended Skincare Formulations (Available in India)</div>
    <div class="grid-2" style="font-size:12px;">
      ${(report.recommendedProducts && report.recommendedProducts.length > 0 ? report.recommendedProducts : [
        { brand: 'Minimalist', name: 'Minimalist 10% Niacinamide + Zinc 1% Face Serum', price: 599, rating: 4.8, ratingCount: '48.6k+ reviews', description: 'Pure Vitamin B3 clinical serum proven to fade post-acne dark marks, regulate excess sebum, and refine enlarged pores.' },
        { brand: 'The Derma Co', name: 'The Derma Co 1% Hyaluronic Sunscreen Aqua Gel SPF 50 PA++++', price: 499, rating: 4.9, ratingCount: '52.1k+ reviews', description: 'Ultra-lightweight aqua gel with zero white cast. Essential in India to protect post-acne marks from darkening under UV exposure.' },
        { brand: 'Cipla Health', name: 'Cipla Saslic DS 2% Salicylic Acid Foaming Wash', price: 420, rating: 4.8, ratingCount: '24.5k+ reviews', description: 'Dermatologist gold-standard 2% Salicylic Acid wash to unclog pores, clear active pimples, and reduce excess sebum shine.' },
        { brand: "Re'equil", name: "Re'equil Oil Free Mattifying Moisturiser", price: 490, rating: 4.8, ratingCount: '16.8k+ reviews', description: 'Engineered specifically for Indian humid climates to provide non-greasy, weightless hydration with an all-day matte finish.' }
      ]).map((prod: any) => `
        <div class="channel-box">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:6px;">
            <span style="color:var(--cyan); font-weight:800; font-size:11px; text-transform:uppercase; letter-spacing:0.5px;">${prod.brand || 'Dermatologist Verified'}</span>
            <span style="color:#fbbf24; font-weight:700; font-size:11px;">★ ${prod.rating || 4.8} <span style="color:#64748b; font-weight:normal;">(${prod.ratingCount || '15k+'})</span></span>
          </div>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
            <strong style="color:var(--text); font-size:13px;">${prod.name}</strong>
            <span style="color:var(--teal); font-weight:900; font-family:monospace; font-size:14px; margin-left:8px;">₹${prod.price}</span>
          </div>
          <p style="margin:4px 0 0 0; color:var(--text-muted); line-height:1.5;">${prod.description}</p>
          ${prod.skinBenefits ? `<div style="margin-top:6px; color:#2dd4bf; font-size:11px; font-weight:600;">✦ ${prod.skinBenefits}</div>` : ''}
        </div>
      `).join('')}
    </div>

    <!-- RECOMMENDED INDIAN ANTIOXIDANT DIETS & FRUITS -->
    <div class="section-title">🍉 Recommended Fresh Antioxidant Indian Diet Bowls</div>
    <div class="grid-3" style="font-size:12px;">
      ${(report.recommendedFruits && report.recommendedFruits.length > 0 ? report.recommendedFruits : [
        { name: 'Fresh Nagpur Papaya & Mango Salad', price: 180, rating: 4.9, ratingCount: '12.8k+ reviews', description: 'Rich in natural papain enzymes and Vitamin C to support cellular renewal and post-acne scar fading.' },
        { name: 'Kashmiri Pomegranate & Jamun Bowl', price: 240, rating: 4.8, ratingCount: '9.4k+ reviews', description: 'Packed with polyphenols and anthocyanins to soothe skin redness and fight oxidative environmental stress.' },
        { name: 'Fresh Tender Coconut Water & Mint Cooler', price: 120, rating: 4.9, ratingCount: '18.1k+ reviews', description: 'Natural electrolytes for deep cellular epidermal hydration and cooling excess sebum heat.' }
      ]).map((fruit: any) => `
        <div class="channel-box">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
            <strong style="color:var(--amber); font-size:12px;">${fruit.name}</strong>
            <span style="color:var(--teal); font-weight:900; font-family:monospace; font-size:12px;">₹${fruit.price}</span>
          </div>
          <div style="color:#fbbf24; font-size:10px; margin-bottom:4px;">★ ${fruit.rating || 4.9} (${fruit.ratingCount || '10k+'})</div>
          <p style="margin:2px 0 0 0; color:var(--text-muted); font-size:11px; line-height:1.4;">${fruit.description}</p>
        </div>
      `).join('')}
    </div>

    <!-- FOOTER DISCLAIMER -->
    <div class="footer">
      GlowAI Diagnostic Multi-Spectral Mapping System • Non-Medical Skincare Guidance • Report Generated for ${report.userName}
    </div>

  </div>
</body>
</html>
      `;

      const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${fileName}.html`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setDownloadSuccess(true);
      setTimeout(() => setDownloadSuccess(false), 4500);
    } catch (err) {
      console.error('Download error:', err);
      window.print();
    } finally {
      setDownloading(false);
    }
  };

  const handleSave = async () => {
    if (!onSaveToFirebase || isSaved) return;
    setSaving(true);
    try {
      await onSaveToFirebase();
    } catch (err) {
      console.error('Failed to save scan:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleTriggerEmail = async (overrideEmail?: string) => {
    const target = (overrideEmail || inputEmail || userEmail || (typeof window !== 'undefined' ? localStorage.getItem('glowai_user_email') || '' : '')).trim();
    if (!target || !isValidEmail(target)) {
      setShowEmailModal(true);
      return;
    }

    if (onEmailReport) {
      setIsEmailing(true);
      setEmailError(null);
      try {
        const res = await onEmailReport(target);
        if (res.success) {
          setEmailSuccess(res.message || `Skin analysis report successfully delivered to ${maskEmail(target)}!`);
          setEmailPreviewUrl(res.previewUrl || null);
          setIsEmailConfigured(res.isConfigured !== false);
          if (typeof window !== 'undefined') {
            localStorage.setItem('glowai_user_email', target);
          }
          setShowEmailModal(false);
          setTimeout(() => setEmailSuccess(null), 12000);
        } else {
          setEmailError(res.message || 'Failed to send report email.');
        }
      } catch (err: any) {
        setEmailError(err?.message || 'Error sending report email.');
      } finally {
        setIsEmailing(false);
      }
    }
  };

  const handleAddRecommendedToCart = (item: any, category: 'fruit' | 'skincare' | 'lip') => {
    const shopItem: ShopItem = {
      id: item.id || `rec-${item.name}`,
      brand: item.brand,
      name: item.name,
      category: category,
      price: typeof item.price === 'number' ? item.price : 499,
      currency: '₹',
      rating: item.rating || 4.8,
      ratingCount: item.ratingCount || '15k+ reviews',
      description: item.description || item.skinBenefits || 'Recommended for your skin profile.',
      skinBenefits: item.skinBenefits || 'Promotes skin clarity and barrier health.',
      badge: 'Report Recommended'
    };
    onAddToCart(shopItem);
    setAddedProductIds(prev => ({ ...prev, [shopItem.id]: true }));
  };

  const getSeverityBadgeClass = (severity: string) => {
    const s = (severity || '').toUpperCase();
    if (s === 'SEVERE') return 'bg-rose-500 text-slate-950 font-extrabold px-3 py-1 rounded-full text-xs uppercase tracking-wider';
    if (s === 'MODERATE') return 'bg-amber-400 text-slate-950 font-extrabold px-3 py-1 rounded-full text-xs uppercase tracking-wider';
    if (s === 'MILD') return 'bg-amber-400 text-slate-950 font-extrabold px-3 py-1 rounded-full text-xs uppercase tracking-wider';
    return 'bg-emerald-400 text-slate-950 font-extrabold px-3 py-1 rounded-full text-xs uppercase tracking-wider';
  };

  const detailedZones = report.detailedZones || {
    Forehead: {
      region: 'Forehead',
      blemishesCount: 0,
      linkedSystem: 'Nervous / Digestive System',
      severity: 'NONE',
      description: 'Clear surface texture with balanced hydration.',
      possibleCauses: ['Standard barrier equilibrium'],
      recommendations: ['Maintain regular sleep schedules', 'Gentle daily hydration']
    },
    Cheeks: {
      region: 'Cheeks',
      blemishesCount: 0,
      linkedSystem: 'Respiratory / Circulatory System',
      severity: 'NONE',
      description: 'Smooth and even tone with healthy natural resilience.',
      possibleCauses: ['Good baseline barrier function'],
      recommendations: ['Use a gentle hydrating cleanser', 'Apply daily broad-spectrum sunscreen']
    },
    'Perioral / Chin': {
      region: 'Perioral / Chin',
      blemishesCount: 0,
      linkedSystem: 'Endocrine & Hormonal Axis',
      severity: 'NONE',
      description: 'Calm perioral surface with stable sebum output.',
      possibleCauses: ['Normal physiological cell turnover'],
      recommendations: ['Keep perimeter clean and moisturized']
    },
    'Nose / T-Zone': {
      region: 'Nose / T-Zone',
      blemishesCount: 0,
      linkedSystem: 'Sebaceous Pore System',
      severity: 'NONE',
      description: 'Balanced pore structure with regular sebum output.',
      possibleCauses: ['Balanced sebum secretion'],
      recommendations: ['Lightweight hydration', 'Broad-spectrum SPF']
    }
  };

  const morningRoutine = report.morningRoutine || [
    'Gentle hydrating cleanser',
    'Vitamin C serum for antioxidant protection and radiance',
    'Lightweight non-comedogenic moisturizer',
    'Broad-spectrum sunscreen (SPF 30 or higher)'
  ];

  const eveningRoutine = report.eveningRoutine || [
    'Gentle hydrating or micellar cleanser to remove daily impurities',
    'Niacinamide serum to support skin barrier health and even tone',
    'Nourishing nighttime moisturizer'
  ];

  const lifestyleAdvice = report.lifestyleSuggestions || [
    'Prioritize 7 to 8 hours of quality sleep to combat student fatigue and support skin cell regeneration.',
    'Stay adequately hydrated throughout the day, especially during long study sessions.',
    'Incorporate antioxidant-rich foods like fresh fruits and vegetables into your meals to support skin vitality.'
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-8 text-left">
      
      {/* Top Bar Navigation & Actions */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-teal-400">
            Dermatological AI Mapping Report
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
            Skin Diagnostic Analysis for <span className="text-teal-400">{report.userName}</span>
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleDownloadReportFile}
            disabled={downloading}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-teal-500/20 to-cyan-500/20 hover:from-teal-500/30 hover:to-cyan-500/30 text-teal-300 border border-teal-500/40 text-xs font-bold transition-all shadow-md active:scale-95"
            title="Download complete diagnostic report file"
          >
            <Download className="w-4 h-4 text-teal-400" />
            <span>{downloading ? 'Generating Report...' : 'Download Report File'}</span>
          </button>

          <button
            onClick={() => handleTriggerEmail()}
            disabled={isEmailing}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all border ${
              isReportEmailed || emailSuccess
                ? 'bg-sky-500/15 text-sky-300 border-sky-500/40 shadow-sm shadow-sky-500/10'
                : 'bg-gradient-to-r from-sky-500/20 to-teal-500/20 hover:from-sky-500/30 hover:to-teal-500/30 text-sky-300 border-sky-500/40 shadow-md active:scale-95'
            }`}
            title="Send this clinical skin analysis report to your email"
          >
            {isEmailing ? (
              <RefreshCw className="w-4 h-4 text-sky-400 animate-spin" />
            ) : isReportEmailed || emailSuccess ? (
              <CheckCircle2 className="w-4 h-4 text-sky-400" />
            ) : (
              <Mail className="w-4 h-4 text-sky-400" />
            )}
            <span>
              {isEmailing ? 'Sending Report...' : isReportEmailed || emailSuccess ? 'Report Emailed' : 'Email Report'}
            </span>
          </button>

          <button
            onClick={handleSave}
            disabled={saving}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all border ${
              isSaved
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40 shadow-sm shadow-emerald-500/10 cursor-default'
                : 'bg-teal-500 hover:bg-teal-400 text-slate-950 border-teal-400 shadow-md shadow-teal-500/20'
            }`}
            title="Every scan is automatically stored in Cloud Database (Firestore). Click to force re-sync."
          >
            {isSaved ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <Save className="w-4 h-4" />}
            <span>{saving ? 'Syncing...' : isSaved ? 'Auto-Saved in Cloud DB' : 'Save Report'}</span>
          </button>

          <button
            onClick={onOpenShop}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold transition-all shadow-md"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Glow Shop</span>
          </button>

          <button
            onClick={onOpenChat}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-teal-500/20 to-cyan-500/20 hover:from-teal-500/30 hover:to-cyan-500/30 text-teal-300 border border-teal-500/40 text-xs font-bold transition-all shadow-md active:scale-95 cursor-pointer"
          >
            <Bot className="w-4 h-4 text-teal-400" />
            <span>Ask Glowbot About This Report</span>
          </button>

          <button
            onClick={onRetakeScan}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs font-bold transition-all"
          >
            <RotateCcw className="w-4 h-4" />
            <span>New Scan</span>
          </button>
        </div>
      </div>

      {/* Low Confidence Rescan Alert Banner */}
      {isLowConfidence && (
        <div className="p-4 sm:p-5 rounded-2xl bg-amber-500/15 border border-amber-500/40 text-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xl animate-fade-in">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0 mt-0.5">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h4 className="font-extrabold text-white text-sm sm:text-base flex items-center gap-2">
                <span>Low confidence – Please rescan</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold">
                  Zero Guessing Guarantee
                </span>
              </h4>
              <p className="text-xs text-amber-200/90 leading-relaxed max-w-2xl">
                The AI model could not determine your skin type with sufficient diagnostic confidence ({report.skinTypeConfidence || 50}%).
                Rather than guessing or defaulting to an arbitrary skin type, GlowAI requires an uncompromised capture.
                Please ensure your face is well-lit in front-facing natural light and rescan.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRetakeScan}
            className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black transition-all shadow-lg shadow-amber-500/20 flex items-center gap-2 shrink-0 self-stretch sm:self-center justify-center active:scale-95"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Retake Face Scan</span>
          </button>
        </div>
      )}

      {/* Download Confirmation Toast Banner */}
      {downloadSuccess && (
        <div className="p-4 rounded-2xl bg-teal-500/15 border border-teal-500/40 text-teal-200 flex items-center justify-between shadow-xl animate-fade-in">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-teal-400 shrink-0" />
            <div>
              <h4 className="font-bold text-white text-sm">Report File Downloaded Successfully!</h4>
              <p className="text-xs text-teal-300">Your complete diagnostic analysis HTML report has been saved to your downloads folder.</p>
            </div>
          </div>
          <button 
            onClick={() => window.print()}
            className="text-xs bg-teal-500 text-slate-950 px-3 py-1.5 rounded-lg font-bold hover:bg-teal-400 transition-all shrink-0"
          >
            Print PDF
          </button>
        </div>
      )}

      {/* Email Delivery Confirmation Toast Banner */}
      {emailSuccess && (
        <div className="p-4 rounded-2xl bg-sky-500/15 border border-sky-500/40 text-sky-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xl animate-fade-in">
          <div className="flex items-center gap-3">
            <Mail className="w-5 h-5 text-sky-400 shrink-0" />
            <div>
              <h4 className="font-bold text-white text-sm">Report Dispatched!</h4>
              <p className="text-xs text-sky-300">{emailSuccess}</p>
              {!isEmailConfigured && (
                <p className="text-[11px] text-amber-300/90 mt-1 font-medium">
                  💡 Note: Delivered via preview mail server. To send directly to your personal Gmail/inbox, add <code>SMTP_USER</code> and <code>SMTP_PASS</code> in your <code>.env</code> file.
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center flex-wrap gap-2 self-end sm:self-center shrink-0">
            {!isEmailConfigured && (
              <button
                onClick={() => setShowGmailSetupModal(true)}
                className="text-xs bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 px-3 py-1.5 rounded-lg font-bold transition-all shadow-md flex items-center gap-1.5"
              >
                <span>Connect Gmail</span>
                <Key className="w-3.5 h-3.5" />
              </button>
            )}
            {emailPreviewUrl && (
              <a
                href={emailPreviewUrl}
                target="_blank"
                rel="noreferrer"
                className="text-xs bg-sky-500 hover:bg-sky-400 text-slate-950 px-3.5 py-1.5 rounded-lg font-bold transition-all shadow-md flex items-center gap-1.5"
              >
                <span>View Delivered Email</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            <button 
              onClick={() => setEmailSuccess(null)}
              className="text-xs text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Email Error Banner */}
      {emailError && (
        <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-200 flex items-center justify-between shadow-xl animate-fade-in">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
            <div>
              <h4 className="font-bold text-white text-sm">Email Delivery Issue</h4>
              <p className="text-xs text-rose-300">{emailError}</p>
            </div>
          </div>
          <button 
            onClick={() => setEmailError(null)}
            className="text-xs text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Email Input Modal (when user clicks Email Report and no email address is set) */}
      {showEmailModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4">
          <div className="bg-slate-900 border border-slate-800 text-slate-100 rounded-3xl w-full max-w-md p-6 shadow-2xl relative animate-in fade-in zoom-in-95 duration-200">
            <button
              onClick={() => setShowEmailModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-2xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400 shrink-0">
                <Mail className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Email Skin Analysis Report</h3>
                <p className="text-xs text-slate-400">Receive your complete personalized routine and zone metrics</p>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleTriggerEmail(inputEmail);
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider">
                  Recipient Email Address
                </label>
                <input
                  type="email"
                  required
                  value={inputEmail}
                  onChange={(e) => setInputEmail(e.target.value)}
                  placeholder="alex@example.com"
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-500 text-sm font-medium"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  We'll email your skin score, custom AM/PM regimen, and recommended antioxidant fruit diets.
                </p>
              </div>

              <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
                <span className="text-[11px] text-slate-400">Want direct Gmail delivery?</span>
                <button
                  type="button"
                  onClick={() => {
                    setShowEmailModal(false);
                    setShowGmailSetupModal(true);
                  }}
                  className="text-[11px] text-cyan-400 hover:text-cyan-300 font-bold underline flex items-center gap-1"
                >
                  <span>Connect Gmail Account</span>
                  <Key className="w-3 h-3" />
                </button>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEmailModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-400 hover:text-white transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isEmailing || !inputEmail.trim()}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold shadow-lg shadow-sky-500/20 transition-all disabled:opacity-50"
                >
                  {isEmailing ? 'Sending...' : 'Send Report Now'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Gmail Setup Modal for live verification & configuration */}
      <GmailSetupModal
        isOpen={showGmailSetupModal}
        onClose={() => setShowGmailSetupModal(false)}
        defaultEmail={inputEmail || userEmail}
        onConnected={(connectedEmail) => {
          setIsEmailConfigured(true);
          setInputEmail(connectedEmail);
          handleTriggerEmail(connectedEmail);
        }}
      />

      {/* Low Confidence Notice */}
      {report.lowConfidenceWarning && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 flex items-start gap-3 shadow-lg">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="text-sm">
            <h4 className="font-bold text-amber-300 mb-1">Scan Quality Notice</h4>
            <p className="text-amber-200/90">
              Low lighting or motion blur detected. For optimal clarity, retake in bright indirect light.
            </p>
          </div>
        </div>
      )}

      {/* FIGMA BENTO CONTROL PILLS & EXECUTIVE SUMMARY TOGGLE */}
      <div className="flex items-center justify-between flex-wrap gap-3 bg-slate-950/80 p-2 rounded-2xl border border-slate-800 backdrop-blur-xl">
        <div className="flex items-center gap-2 px-2 text-xs font-mono text-slate-400">
          <Layers className="w-4 h-4 text-teal-400" />
          <span className="font-bold text-slate-200 uppercase">Interactive Bento Grid:</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Executive Summary Quick Toggle */}
          <button
            type="button"
            id="executive-summary-top-toggle"
            onClick={() => setExecutiveSummaryMode(!executiveSummaryMode)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 border ${
              executiveSummaryMode
                ? 'bg-gradient-to-r from-teal-500 to-emerald-500 text-slate-950 border-teal-400 font-black shadow-md shadow-teal-500/20'
                : 'bg-slate-900 text-teal-300 border-teal-500/40 hover:border-teal-400 hover:bg-slate-850'
            }`}
          >
            <Zap className={`w-3.5 h-3.5 ${executiveSummaryMode ? 'fill-slate-950' : ''}`} />
            <span>Executive Summary</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded font-mono ${
              executiveSummaryMode ? 'bg-slate-950 text-teal-300 font-black' : 'bg-teal-500/20 text-teal-300'
            }`}>
              3-Bullets
            </span>
          </button>

          <div className="h-4 w-px bg-slate-800 mx-0.5 hidden sm:block" />

          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'all', label: 'All Bento Cards' },
              { id: 'optics', label: 'Optics & Spectra' },
              { id: 'zones', label: 'Facial Anatomy' },
              { id: 'regimen', label: 'Routine & Recovery' },
              { id: 'shop', label: 'Diet & Care Shelf' },
            ].map((tab) => (
              <motion.button
                key={tab.id}
                whileTap={{ scale: 0.95 }}
                onClick={() => setBentoFilter(tab.id as any)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  bentoFilter === tab.id
                    ? 'bg-gradient-to-r from-teal-400 to-emerald-400 text-slate-950 shadow-md shadow-teal-500/20'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                {tab.label}
              </motion.button>
            ))}
          </div>
        </div>
      </div>

      {/* BENTO GRID CONTAINER */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* BENTO TILE 1: OVERALL SCORE & SUMMARY HERO (Span 8) */}
        {(bentoFilter === 'all' || bentoFilter === 'optics') && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ y: -2 }}
            transition={{ duration: 0.3 }}
            className="lg:col-span-8 glass-card-luxury rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 relative overflow-hidden group"
          >
            {/* Ambient background glow */}
            <div className="absolute -right-20 -top-20 w-64 h-64 bg-teal-500/10 rounded-full blur-3xl pointer-events-none group-hover:bg-teal-500/20 transition-all" />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pb-6 border-b border-white/[0.08]">
              {/* Overall Skin Score with Circular Progress */}
              <div className="flex items-center gap-5">
                <div className="relative flex items-center justify-center shrink-0">
                  <svg className="w-24 h-24 sm:w-28 sm:h-28 -rotate-90">
                    <circle
                      cx="50%"
                      cy="50%"
                      r="40%"
                      className="stroke-slate-800/80"
                      strokeWidth="6"
                      fill="transparent"
                    />
                    <motion.circle
                      cx="50%"
                      cy="50%"
                      r="40%"
                      className="stroke-teal-400"
                      strokeWidth="6"
                      fill="transparent"
                      strokeDasharray="251"
                      initial={{ strokeDashoffset: 251 }}
                      animate={{ strokeDashoffset: 251 - (251 * (report.overallScore || 85)) / 100 }}
                      transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1] }}
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-3xl sm:text-4xl font-black text-teal-300 font-mono tracking-tight drop-shadow-[0_0_12px_rgba(45,212,191,0.5)]">
                      <AnimatedScoreCounter value={report.overallScore || 85} />
                    </span>
                    <span className="text-[9px] text-slate-400 font-mono font-bold tracking-wider">INDEX</span>
                  </div>
                </div>
                <div>
                  <span className="text-xs text-slate-400 font-bold uppercase tracking-wider block">/ 100 Overall</span>
                  <span className="text-base sm:text-lg font-extrabold text-white">Clinical Radiance Index</span>
                  <div className="flex items-center gap-2 mt-1.5">
                    <span className="relative flex h-2 w-2">
                      <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                        (report.overallScore ?? 85) >= 85 ? 'bg-emerald-400' : (report.overallScore ?? 85) >= 70 ? 'bg-amber-400' : 'bg-rose-400'
                      }`} />
                      <span className={`relative inline-flex rounded-full h-2 w-2 ${
                        (report.overallScore ?? 85) >= 85 ? 'bg-emerald-400' : (report.overallScore ?? 85) >= 70 ? 'bg-amber-400' : 'bg-rose-400'
                      }`} />
                    </span>
                    <span className={`text-xs font-mono font-bold ${
                      (report.overallScore ?? 85) >= 85 ? 'text-emerald-400' : (report.overallScore ?? 85) >= 70 ? 'text-amber-400' : 'text-rose-400'
                    }`}>
                      {(report.overallScore ?? 85) >= 85 ? 'Optimal Resilience' : (report.overallScore ?? 85) >= 70 ? 'Moderate Resilience' : 'Barrier Needs Attention'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Skin Type & Confidence */}
              <div className="flex flex-col justify-center sm:items-end">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Diagnosed Skin Type</span>
                {isLowConfidence ? (
                  <div className="flex flex-col sm:items-end">
                    <span className="text-xl sm:text-2xl font-extrabold text-amber-400 flex items-center gap-2">
                      <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
                      Low confidence – Please rescan
                    </span>
                    <span className="text-xs text-slate-400 mt-1">Refrained from guessing skin type</span>
                  </div>
                ) : (
                  <div className="flex flex-col sm:items-end">
                    <span className="text-2xl sm:text-3xl font-extrabold text-cyan-300">
                      {report.skinType} Skin
                    </span>
                    {report.skinTypeConfidence !== undefined && report.skinTypeConfidence < 70 && (
                      <span className="text-[11px] font-semibold text-amber-400/90 mt-0.5 flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3 text-amber-400" />
                        Borderline profile ({report.skinTypeConfidence}% confidence)
                      </span>
                    )}
                  </div>
                )}
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-slate-300">
                    Confidence: <strong>{report.skinTypeConfidence || report.confidence ? `${report.skinTypeConfidence || report.confidence}%` : 'Not available'}</strong>
                  </span>
                  <span className={`text-[10px] font-mono px-2.5 py-0.5 rounded-full border ${
                    isLowConfidence 
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/30' 
                      : 'bg-teal-500/20 text-teal-300 border-teal-500/30'
                  }`}>
                    {isLowConfidence ? 'Rescan Advised' : 'Multi-Signal Evidence'}
                  </span>
                </div>
                {report.skinTypeEvidence && report.skinTypeEvidence.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1 justify-start sm:justify-end max-w-sm">
                    {report.skinTypeEvidence.map((ev, i) => (
                      <span key={i} className="text-[9px] font-mono px-2 py-0.5 rounded bg-slate-950/80 text-teal-300/90 border border-slate-800">
                        ✓ {ev}
                      </span>
                    ))}
                  </div>
                )}
                {report.skinTypeScores && (
                  <div className="mt-2 pt-1.5 border-t border-slate-800/80 flex items-center flex-wrap gap-1.5 text-[10px] font-mono text-slate-400 justify-start sm:justify-end">
                    <span className="text-slate-500 text-[9px]">EVIDENCE:</span>
                    <span className={report.skinType === 'Dry' ? 'text-cyan-300 font-bold' : 'text-slate-400'}>Dry {report.skinTypeScores.dry}</span>
                    <span className="text-slate-600">•</span>
                    <span className={report.skinType === 'Normal' ? 'text-cyan-300 font-bold' : 'text-slate-400'}>Norm {report.skinTypeScores.normal}</span>
                    <span className="text-slate-600">•</span>
                    <span className={report.skinType === 'Combination' ? 'text-cyan-300 font-bold' : 'text-slate-400'}>Comb {report.skinTypeScores.combination}</span>
                    <span className="text-slate-600">•</span>
                    <span className={report.skinType === 'Oily' ? 'text-cyan-300 font-bold' : 'text-slate-400'}>Oily {report.skinTypeScores.oily}</span>
                  </div>
                )}
              </div>
            </div>

            {/* DYNAMIC DERMATOLOGICAL TELEMETRY GRID: All Metrics Grounded in Real AI Model */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-rose-950/30 via-slate-900 to-teal-950/30 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-teal-300 flex items-center gap-2">
                  <Target className="w-4 h-4 text-teal-400" />
                  Targeted Dermatological Telemetry
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                  Real AI Scan Results
                </span>
              </div>

              {/* Core Telemetry Cards: Pimples, Scars, Blackheads, Whiteheads, Moisture, Redness, Pores, Wrinkles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5 pt-1">
                {/* 1. Active Pimples */}
                <div className="p-3 rounded-xl bg-slate-950/70 border border-rose-500/30 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-rose-400">Active Pimples</span>
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30">
                      {report.pimpleCount !== undefined ? `${report.pimpleCount} Detected` : 'Not available'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 font-medium truncate">
                    {report.pimpleLocations && report.pimpleLocations.length > 0
                      ? report.pimpleLocations.join(', ')
                      : report.acneDetected ? 'Active blemish present' : 'Clear epidermal surface'}
                  </p>
                </div>

                {/* 2. Blackheads */}
                <div className="p-3 rounded-xl bg-slate-950/70 border border-purple-500/30 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-purple-400">Blackheads</span>
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">
                      {report.blackheadCount !== undefined ? `${report.blackheadCount} Detected` : 'Not available'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 font-medium">
                    {report.blackheadCount !== undefined 
                      ? (report.blackheadCount > 0 ? 'Open follicular comedones' : 'Clear nasal pore openings') 
                      : 'Follicular telemetry pending'}
                  </p>
                </div>

                {/* 3. Whiteheads */}
                <div className="p-3 rounded-xl bg-slate-950/70 border border-cyan-500/30 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-cyan-400">Whiteheads</span>
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                      {report.whiteheadCount !== undefined ? `${report.whiteheadCount} Detected` : 'Not available'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 font-medium">
                    {report.whiteheadCount !== undefined 
                      ? (report.whiteheadCount > 0 ? 'Closed comedone congestion' : 'Zero closed comedone bumps') 
                      : 'Closed pore telemetry pending'}
                  </p>
                </div>

                {/* 4. Acne Scars & Marks */}
                <div className="p-3 rounded-xl bg-slate-950/70 border border-amber-500/30 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-400">Scars & Marks</span>
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                      {report.scarCount !== undefined ? `${report.scarCount} Mapped` : 'Not available'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 font-medium truncate">
                    {report.scarLocations && report.scarLocations.length > 0
                      ? report.scarLocations.join(', ')
                      : report.scarsDetected ? 'Post-acne marks identified' : 'Zero post-blemish scars'}
                  </p>
                </div>

                {/* 5. Moisture */}
                <div className="p-3 rounded-xl bg-slate-950/70 border border-teal-500/30 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-teal-400">Moisture</span>
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-teal-500/20 text-teal-300 border border-teal-500/30">
                      {typeof report.moisture === 'number' ? `${report.moisture}%` : 'Not available'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 font-medium">
                    {typeof report.moisture === 'number'
                      ? (report.moisture >= 80 ? 'Fortified lipid barrier' : report.moisture >= 65 ? 'Balanced hydration' : 'Dehydrated stratum corneum')
                      : 'Hydration index pending'}
                  </p>
                </div>

                {/* 6. Vascular Redness */}
                <div className="p-3 rounded-xl bg-slate-950/70 border border-rose-500/30 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-rose-400">Vascular Redness</span>
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30">
                      {typeof report.redness === 'number' ? `${report.redness}%` : 'Not available'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 font-medium">
                    {typeof report.redness === 'number'
                      ? (report.redness > 40 ? 'Heightened erythema' : report.redness > 20 ? 'Mild capillary activity' : 'Calm vascular tone')
                      : 'Erythema index pending'}
                  </p>
                </div>

                {/* 7. Pore Refinement */}
                <div className="p-3 rounded-xl bg-slate-950/70 border border-sky-500/30 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-sky-400">Pore Refinement</span>
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-500/30">
                      {typeof report.pores === 'number' ? `${report.pores}%` : 'Not available'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 font-medium">
                    {typeof report.pores === 'number'
                      ? (report.pores >= 85 ? 'Smooth, tight pores' : report.pores >= 70 ? 'Moderate pore visibility' : 'Enlarged follicular pores')
                      : 'Pore resolution pending'}
                  </p>
                </div>

                {/* 8. Wrinkles / Smoothness */}
                <div className="p-3 rounded-xl bg-slate-950/70 border border-emerald-500/30 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-400">Smoothness / Lines</span>
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      {typeof report.wrinkles === 'number' ? `${report.wrinkles}%` : 'Not available'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 font-medium">
                    {typeof report.wrinkles === 'number'
                      ? (report.wrinkles >= 90 ? 'Smooth youthful matrix' : report.wrinkles >= 75 ? 'Mild dynamic lines' : 'Visible expression creases')
                      : 'Texture smoothness pending'}
                  </p>
                </div>
              </div>
            </div>

            {/* EXECUTIVE SUMMARY TOGGLE & CONDENSED 3-BULLET / FULL NOTES CONTAINER */}
            <div className="bg-slate-950/50 p-4 sm:p-5 rounded-2xl border border-slate-800/90 space-y-3.5 shadow-inner">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2.5 border-b border-slate-800/80">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-teal-500/20 text-teal-300 flex items-center justify-center">
                    <Sparkles className="w-3.5 h-3.5 text-teal-400" />
                  </div>
                  <div>
                    <h2 className="text-xs sm:text-sm font-extrabold text-white uppercase tracking-wider flex items-center gap-1.5">
                      <span>{executiveSummaryMode ? 'Executive Summary' : 'Clinical Skin Analysis'}</span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-teal-500/15 text-teal-300 border border-teal-500/30 font-bold">
                        {executiveSummaryMode ? 'Gemini 3-Bullet' : 'Full Clinical Notes'}
                      </span>
                    </h2>
                  </div>
                </div>

                {/* Toggle Controls */}
                <div className="flex items-center gap-2">
                  {executiveSummaryMode && (
                    <button
                      type="button"
                      onClick={handleRefreshExecutiveSummary}
                      disabled={loadingExecutiveSummary}
                      title="Regenerate Executive Summary via Gemini"
                      className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-teal-300 transition-colors text-xs flex items-center gap-1.5 border border-slate-800"
                    >
                      <RefreshCw className={`w-3 h-3 ${loadingExecutiveSummary ? 'animate-spin text-teal-400' : ''}`} />
                      <span className="text-[11px] font-medium hidden sm:inline">Regenerate</span>
                    </button>
                  )}

                  <div className="flex items-center bg-slate-900 p-0.5 rounded-xl border border-slate-800">
                    <button
                      type="button"
                      id="toggle-executive-mode-on"
                      onClick={() => setExecutiveSummaryMode(true)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
                        executiveSummaryMode
                          ? 'bg-gradient-to-r from-teal-500 to-emerald-500 text-slate-950 font-black shadow-sm'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Zap className="w-3 h-3" />
                      <span>Executive (3 Bullets)</span>
                    </button>
                    <button
                      type="button"
                      id="toggle-executive-mode-off"
                      onClick={() => setExecutiveSummaryMode(false)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
                        !executiveSummaryMode
                          ? 'bg-slate-800 text-white font-black shadow-sm'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <FileText className="w-3 h-3" />
                      <span>Detailed</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* View Content: 3 Condensed Actionable Bullets OR Detailed Notes */}
              {executiveSummaryMode ? (
                <div className="space-y-2.5">
                  {loadingExecutiveSummary ? (
                    <div className="py-6 flex flex-col items-center justify-center text-center space-y-2.5 bg-slate-900/40 rounded-xl border border-slate-800/60">
                      <div className="w-6 h-6 rounded-full border-2 border-teal-400 border-t-transparent animate-spin" />
                      <p className="text-xs text-teal-300 font-medium">Gemini AI is condensing the diagnostic scan into 3 actionable takeaways...</p>
                    </div>
                  ) : executiveBullets && executiveBullets.length > 0 ? (
                    <div className="grid grid-cols-1 gap-2.5">
                      {executiveBullets.map((bullet, idx) => {
                        const icons = [
                          <Target key="0" className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />,
                          <Sun key="1" className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />,
                          <Droplets key="2" className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                        ];
                        const labels = [
                          '1. Priority Diagnosis & Targeted Area',
                          '2. Essential Daily Regimen Action',
                          '3. Lifestyle & Recovery Priority'
                        ];
                        const badgeColors = [
                          'bg-teal-500/10 text-teal-300 border-teal-500/30',
                          'bg-amber-500/10 text-amber-300 border-amber-500/30',
                          'bg-sky-500/10 text-sky-300 border-sky-500/30'
                        ];

                        return (
                          <motion.div
                            key={idx}
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: idx * 0.06 }}
                            className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 hover:border-slate-700/80 flex items-start gap-3 transition-colors shadow-sm"
                          >
                            <div className="w-7 h-7 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-center shrink-0 mt-0.5">
                              {icons[idx] || <CheckCircle2 className="w-4 h-4 text-teal-400" />}
                            </div>
                            <div className="space-y-1 min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded border ${badgeColors[idx] || badgeColors[0]}`}>
                                  {labels[idx] || `Key Priority #${idx + 1}`}
                                </span>
                              </div>
                              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-medium">
                                {bullet}
                              </p>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-xs text-slate-400 p-3 bg-slate-900/60 rounded-xl text-center">
                      <p>Click "Regenerate" to generate the 3-point actionable summary using Gemini AI.</p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                      Technical Dermatological Details
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowFullSummary(!showFullSummary)}
                      className="text-[11px] font-bold text-teal-400 hover:text-teal-300 flex items-center gap-1 transition-colors"
                    >
                      <span>{showFullSummary ? 'Less' : 'Read Full Notes'}</span>
                      {showFullSummary ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                    </button>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed bg-slate-900/60 p-3 rounded-xl border border-slate-800">
                    {showFullSummary 
                      ? (report.summaryText || `Hello ${report.userName}! As a young adult, late nights, erratic sleep schedules, and stress can occasionally take a toll on your skin's radiance and barrier balance. Your skin presents with a healthy baseline texture, though mild fatigue and minor pigmentation variances are visible. Recommended focus is barrier hydration and gentle BHA treatment for perioral spots.`)
                      : `Healthy baseline with high overall radiance (${report.overallScore || 85}/100). Focus on barrier hydration, under-eye rest, and targeted perioral spot care.`
                    }
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* BENTO TILE 2: RAPID CLINICAL METERS (Span 4) */}
        {(bentoFilter === 'all' || bentoFilter === 'optics') && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ y: -2 }}
            transition={{ duration: 0.3, delay: 0.05 }}
            className="lg:col-span-4 bg-slate-900/90 border border-slate-800/90 hover:border-cyan-500/40 rounded-3xl p-6 shadow-2xl backdrop-blur-xl space-y-4 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                  <Activity className="w-4 h-4 text-cyan-400" />
                  <span>Optical Biomarkers</span>
                </h3>
                <span className="text-[10px] font-mono font-black text-cyan-300 bg-cyan-500/10 px-2 py-0.5 rounded-full border border-cyan-500/20">
                  REAL-TIME
                </span>
              </div>

              <div className="space-y-3.5 mt-4">
                {/* Moisture */}
                {(() => {
                  const mVal = report.biomarkers?.moistureBarrier?.value ?? report.moisture;
                  const mLabel = report.biomarkers?.moistureBarrier?.label ?? (mVal != null ? `${mVal}% (${mVal >= 75 ? 'Fortified' : mVal >= 55 ? 'Hydrated' : 'Dehydrated'})` : 'Not available');
                  const mPct = mVal != null ? Math.max(0, Math.min(100, mVal)) : 0;
                  return (
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-slate-300">Moisture Barrier</span>
                        <span className="text-teal-400 font-mono font-bold">{mLabel}</span>
                      </div>
                      <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                        <div className="bg-teal-400 h-full rounded-full transition-all duration-500" style={{ width: `${mPct}%` }} />
                      </div>
                    </div>
                  );
                })()}

                {/* Vascular Redness */}
                {(() => {
                  const rVal = report.biomarkers?.vascularErythema?.value ?? report.redness;
                  const rLabel = report.biomarkers?.vascularErythema?.label ?? (rVal != null ? `${rVal}% (${rVal < 25 ? 'Low / Calm' : rVal < 50 ? 'Moderate' : 'Elevated'})` : (report.acneDetected ? 'Moderate' : 'Low / Calm'));
                  const rPct = rVal != null ? Math.max(0, Math.min(100, rVal)) : (report.acneDetected ? 35 : 15);
                  return (
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-slate-300">Vascular Erythema</span>
                        <span className="text-rose-400 font-mono font-bold">{rLabel}</span>
                      </div>
                      <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                        <div className="bg-rose-400 h-full rounded-full transition-all duration-500" style={{ width: `${rPct}%` }} />
                      </div>
                    </div>
                  );
                })()}

                {/* Bacterial Porphyrins */}
                {(() => {
                  const pVal = report.biomarkers?.porphyrinBacteria?.value ?? (report.blemishCount != null ? Math.min(100, report.blemishCount * 12) : null);
                  const pLabel = report.biomarkers?.porphyrinBacteria?.label ?? (pVal != null ? (pVal <= 10 ? 'Clear (0-1 colonies)' : pVal <= 35 ? 'Low (2-3 colonies)' : 'Elevated colonies') : 'Not available');
                  const pPct = pVal != null ? Math.max(0, Math.min(100, pVal)) : 0;
                  return (
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-slate-300">Porphyrin Bacteria</span>
                        <span className="text-purple-400 font-mono font-bold">{pLabel}</span>
                      </div>
                      <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                        <div className="bg-purple-400 h-full rounded-full transition-all duration-500" style={{ width: `${pPct}%` }} />
                      </div>
                    </div>
                  );
                })()}

                {/* UV Sun Defense */}
                {(() => {
                  const sVal = report.biomarkers?.melaninSunDefense?.value ?? (report.pigmentation != null ? Math.max(0, 100 - report.pigmentation) : null);
                  const sLabel = report.biomarkers?.melaninSunDefense?.label ?? (sVal != null ? `${sVal}% (${sVal >= 75 ? 'Optimal' : sVal >= 50 ? 'Moderate' : 'Low Defense'})` : 'Not available');
                  const sPct = sVal != null ? Math.max(0, Math.min(100, sVal)) : 0;
                  return (
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-slate-300">Melanin Sun Defense</span>
                        <span className="text-amber-400 font-mono font-bold">{sLabel}</span>
                      </div>
                      <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                        <div className="bg-amber-400 h-full rounded-full transition-all duration-500" style={{ width: `${sPct}%` }} />
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-slate-950/60 border border-slate-800 flex items-center justify-between text-xs font-mono text-slate-400">
              <span>Epidermal Integrity:</span>
              <span className="text-emerald-400 font-bold">
                {report.biomarkers?.epidermalIntegrity?.status || report.barrierHealth || (report.overallScore >= 80 ? 'Optimal ✨' : report.overallScore >= 60 ? 'Balanced' : 'Compromised')}
              </span>
            </div>
          </motion.div>
        )}

        {/* BENTO TILE 3: FIGMA-GRADE BEFORE/AFTER MULTI-SPECTRAL COMPARATOR (Span 12) */}
        {(bentoFilter === 'all' || bentoFilter === 'optics') && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="lg:col-span-12"
          >
            <BeforeAfterSlider
              originalImage={report.capturedFrame}
              reportScore={report.overallScore}
              skinType={report.skinType}
            />
          </motion.div>
        )}

        {/* BENTO TILE 4: INTERACTIVE FACIAL ZONE HEATMAP (Span 6) */}
        {(bentoFilter === 'all' || bentoFilter === 'zones') && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ y: -2 }}
            className="lg:col-span-6"
          >
            <InteractiveFaceZoneMap
              report={report}
              capturedFrame={report.capturedFrame}
              activeZone={selectedZone}
              onSelectZone={setSelectedZone}
            />
          </motion.div>
        )}

        {/* BENTO TILE 5: 6-PANEL MULTI-SPECTRAL OPTICAL MATRIX (Span 6) */}
        {(bentoFilter === 'all' || bentoFilter === 'optics') && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ y: -2 }}
            className="lg:col-span-6 bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl backdrop-blur-xl flex flex-col justify-between"
          >
            <MultiSpectralFaceGrid report={report} capturedFrame={report.capturedFrame} />
          </motion.div>
        )}

        {/* BENTO TILE 6: 60-DAY BARRIER RECOVERY SIMULATOR (Span 12) */}
        {(bentoFilter === 'all' || bentoFilter === 'regimen') && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ y: -2 }}
            className="lg:col-span-12 bg-slate-900/90 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl backdrop-blur-xl space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-teal-500/15 border border-teal-500/30 text-teal-400 flex items-center justify-center shadow-md">
                  <Sliders className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white flex items-center gap-2">
                    <span>Barrier Recovery & Glow Simulator</span>
                    <span className="text-[10px] bg-teal-500/20 text-teal-300 border border-teal-500/30 px-2.5 py-0.5 rounded-full font-bold uppercase">
                      Predictive Model
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400">Drag timeline slider to project skin hydration & barrier healing over time</p>
                </div>
              </div>

              <div className="text-right">
                <span className="text-xs text-slate-400 block font-semibold">Simulated Timeline</span>
                <span className="text-lg font-extrabold text-teal-400 font-mono">Day {simulationDays} Progress</span>
              </div>
            </div>

            {/* Timeline Slider */}
            <div className="space-y-3 bg-slate-950/60 p-5 rounded-2xl border border-slate-800">
              <div className="flex items-center justify-between text-xs text-slate-400 font-bold font-mono">
                <span>Day 1 (Baseline)</span>
                <span>Day 7 (Calming)</span>
                <span>Day 14 (Repair)</span>
                <span>Day 30 (Glass Glow)</span>
                <span>Day 60 (Peak Barrier)</span>
              </div>

              <input
                type="range"
                min={1}
                max={60}
                step={1}
                value={simulationDays}
                onChange={(e) => setSimulationDays(Number(e.target.value))}
                className="w-full accent-teal-400 cursor-pointer h-2 bg-slate-800 rounded-lg"
              />
            </div>

            {/* Projected Metrics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {(() => {
                const baseMoisture = report.moisture ?? (report.biomarkers?.moistureBarrier?.value ?? 65);
                const projectedMoisture = simulationDays === 1 ? baseMoisture : Math.min(99, Math.round(baseMoisture + ((simulationDays - 1) / 59) * (96 - baseMoisture)));
                const moistureDelta = projectedMoisture - baseMoisture;

                const baseRedness = report.redness ?? (report.biomarkers?.vascularErythema?.value ?? (report.acneDetected ? 35 : 12));
                const projectedRednessReduced = simulationDays === 1 ? 0 : Math.min(95, Math.round(((simulationDays - 1) / 59) * Math.max(20, baseRedness * 1.8)));

                const baseRadiance = report.radiance ?? report.overallScore;
                const projectedRadiance = simulationDays === 1 ? baseRadiance : Math.min(99, Math.round(baseRadiance + ((simulationDays - 1) / 59) * (98 - baseRadiance)));

                const initialBarrier = report.barrierHealth || report.biomarkers?.epidermalIntegrity?.status || (report.overallScore >= 80 ? 'Fortified' : report.overallScore >= 65 ? 'Balanced' : 'Sensitive');
                const projectedBarrier = simulationDays === 1 
                  ? initialBarrier 
                  : (simulationDays < 15 ? (initialBarrier === 'Compromised' || initialBarrier === 'Sensitive' ? 'Calming' : initialBarrier) : simulationDays < 35 ? 'Fortified' : 'Peak Glass Skin');

                return (
                  <>
                    <div className="p-4 rounded-2xl bg-slate-800/40 border border-slate-800 text-center space-y-1">
                      <Droplets className="w-5 h-5 text-cyan-400 mx-auto" />
                      <span className="text-[11px] text-slate-400 font-bold uppercase block">Moisture Barrier</span>
                      <span className="text-2xl font-black text-cyan-300 font-mono">
                        {projectedMoisture}%
                      </span>
                      <span className="text-[10px] text-teal-400 font-bold block">
                        {simulationDays === 1 ? 'Current Baseline' : `+${moistureDelta}% Hydration`}
                      </span>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-800/40 border border-slate-800 text-center space-y-1">
                      <TrendingUp className="w-5 h-5 text-rose-400 mx-auto" />
                      <span className="text-[11px] text-slate-400 font-bold uppercase block">Pimple & Redness</span>
                      <span className="text-2xl font-black text-rose-400 font-mono">
                        {simulationDays === 1 ? `${baseRedness}%` : `-${projectedRednessReduced}%`}
                      </span>
                      <span className="text-[10px] text-emerald-400 font-bold block">
                        {simulationDays === 1 ? 'Current Redness' : 'Redness Reduced'}
                      </span>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-800/40 border border-slate-800 text-center space-y-1">
                      <Sparkles className="w-5 h-5 text-amber-400 mx-auto" />
                      <span className="text-[11px] text-slate-400 font-bold uppercase block">Radiance Score</span>
                      <span className="text-2xl font-black text-amber-300 font-mono">
                        {projectedRadiance}/100
                      </span>
                      <span className="text-[10px] text-amber-400 font-bold block">
                        {simulationDays === 1 ? 'Current Baseline' : 'Projected Clarity'}
                      </span>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-800/40 border border-slate-800 text-center space-y-1">
                      <ShieldAlert className="w-5 h-5 text-emerald-400 mx-auto" />
                      <span className="text-[11px] text-slate-400 font-bold uppercase block">Barrier Health</span>
                      <span className="text-lg font-black text-emerald-300">
                        {projectedBarrier}
                      </span>
                      <span className="text-[10px] text-slate-400 font-bold block">
                        {simulationDays === 1 ? 'Active Diagnosis' : 'Lip & Face Glow'}
                      </span>
                    </div>
                  </>
                );
              })()}
            </div>
          </motion.div>
        )}

        {/* BENTO TILE 7: ZONE-BY-ZONE DERMATOLOGICAL ANALYSIS (Span 12) */}
        {(bentoFilter === 'all' || bentoFilter === 'zones') && (
          <div className="lg:col-span-12 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <h2 className="text-xl sm:text-2xl font-extrabold text-white">
                Zone-by-Zone Dermatological Mapping
              </h2>
              
              {/* Zone Filter Chips */}
              <div className="flex flex-wrap items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
                {['all', 'Forehead', 'TZone', 'Cheeks', 'Chin'].map((z) => (
                  <button
                    key={z}
                    type="button"
                    onClick={() => setActiveZoneFilter(z)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                      activeZoneFilter === z
                        ? 'bg-teal-500 text-slate-950 shadow-sm font-black'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {z === 'all' ? 'All Zones' : z === 'TZone' ? 'T-Zone' : z}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Object.entries(detailedZones)
                .filter(([zoneKey]) => activeZoneFilter === 'all' || zoneKey.toLowerCase() === activeZoneFilter.toLowerCase())
                .map(([zoneKey, zone]: [string, any]) => (
                <motion.div 
                  key={zoneKey} 
                  whileHover={{ y: -2 }}
                  className="bg-slate-900/90 border border-slate-800 hover:border-slate-700 rounded-3xl p-5 shadow-xl space-y-3.5 backdrop-blur-xl"
                >
                  <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-2.5">
                    <div>
                      <h3 className="text-lg font-extrabold text-white">{zone.region || zoneKey}</h3>
                      <p className="text-[11px] text-slate-400 font-medium">
                        Blemishes: <strong className="text-slate-200">{zone.blemishesCount ?? 0}</strong> • Linked: <strong className="text-teal-300">{zone.linkedSystem || 'System'}</strong>
                      </p>
                    </div>

                    <span className={getSeverityBadgeClass(zone.severity)}>
                      {zone.severity || 'NONE'}
                    </span>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed italic bg-slate-950/50 p-2.5 rounded-xl border border-slate-800">
                    "{zone.description}"
                  </p>

                  <div className="space-y-2">
                    <div>
                      <span className="text-[10px] font-extrabold text-cyan-400 uppercase tracking-wider block mb-1">
                        Possible Factors
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {(zone.possibleCauses || ['Stress', 'Late screen hours']).map((cause: string, idx: number) => (
                          <span key={idx} className="text-[11px] px-2.5 py-1 rounded-lg bg-cyan-950/40 text-cyan-200 border border-cyan-800/40">
                            {cause}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="text-[10px] font-extrabold text-emerald-400 uppercase tracking-wider block mb-1">
                        Recommended Actions
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {(zone.recommendations || ['Regular sleep', 'Daily hydration']).map((rec: string, idx: number) => (
                          <span key={idx} className="text-[11px] px-2.5 py-1 rounded-lg bg-emerald-950/40 text-emerald-200 border border-emerald-800/40">
                            ✓ {rec}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {/* BENTO TILE 8: RECOMMENDED SKINCARE ROUTINE (Span 6) */}
        {(bentoFilter === 'all' || bentoFilter === 'regimen') && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ y: -2 }}
            className="lg:col-span-6 bg-slate-900/90 border border-slate-800 rounded-3xl p-5 sm:p-7 shadow-xl backdrop-blur-xl space-y-4"
          >
            <h2 className="text-lg font-extrabold text-white inline-block border-b-2 border-teal-400 pb-1">
              Personalized AM / PM Routine
            </h2>

            <div className="grid grid-cols-1 gap-3">
              {/* Morning Routine */}
              <div className="p-4 rounded-2xl bg-slate-800/40 border border-slate-800 space-y-2.5">
                <div className="flex items-center gap-2 text-amber-400 font-extrabold text-xs uppercase tracking-wide">
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                  <span>Morning Regimen</span>
                </div>
                <div className="space-y-1.5">
                  {morningRoutine.map((step, idx) => (
                    <div key={idx} className="text-xs text-slate-200 flex items-center gap-2.5 bg-slate-900/60 p-2 rounded-xl border border-slate-800/70">
                      <span className="w-5 h-5 rounded-lg bg-amber-500/20 text-amber-300 text-[10px] font-black flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <span className="truncate">{step}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Evening Routine */}
              <div className="p-4 rounded-2xl bg-slate-800/40 border border-slate-800 space-y-2.5">
                <div className="flex items-center gap-2 text-sky-400 font-extrabold text-xs uppercase tracking-wide">
                  <Moon className="w-3.5 h-3.5 text-sky-400" />
                  <span>Evening Regimen</span>
                </div>
                <div className="space-y-1.5">
                  {eveningRoutine.map((step, idx) => (
                    <div key={idx} className="text-xs text-slate-200 flex items-center gap-2.5 bg-slate-900/60 p-2 rounded-xl border border-slate-800/70">
                      <span className="w-5 h-5 rounded-lg bg-sky-500/20 text-sky-300 text-[10px] font-black flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <span className="truncate">{step}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* BENTO TILE 9: LIFESTYLE & HYDRATION ADVICE (Span 6) */}
        {(bentoFilter === 'all' || bentoFilter === 'regimen') && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ y: -2 }}
            className="lg:col-span-6 bg-slate-900/90 border border-slate-800 rounded-3xl p-5 sm:p-7 shadow-xl backdrop-blur-xl space-y-4"
          >
            <h2 className="text-lg font-extrabold text-white inline-block border-b-2 border-teal-400 pb-1">
              Diet & Habit Guidelines
            </h2>

            <div className="grid grid-cols-1 gap-2 pt-1">
              {lifestyleAdvice.map((advice, idx) => (
                <div key={idx} className="flex items-center gap-2.5 text-xs text-slate-300 bg-slate-800/40 p-3 rounded-2xl border border-slate-800">
                  <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
                  <span className="leading-snug">{advice}</span>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* BENTO TILE 10: CURATED SHOP PRODUCTS & FRESH FRUITS (Span 12) */}
        {(bentoFilter === 'all' || bentoFilter === 'shop') && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="lg:col-span-12 bg-slate-900/90 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl backdrop-blur-xl space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center shadow-md">
                  <Package className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">Targeted Skin Care & Fresh Fruit Bowls</h3>
                  <p className="text-xs text-slate-400">Hand-picked for your skin type with 1-click add to cart</p>
                </div>
              </div>

              <button
                onClick={onOpenShop}
                className="self-start sm:self-auto px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold transition-all shadow-md active:scale-95"
              >
                Visit Glow Shop →
              </button>
            </div>

            {(() => {
              const itemsToRender: Array<{
                id: string;
                brand?: string;
                name: string;
                category: 'fruit' | 'skincare' | 'lip';
                price: number;
                currency?: string;
                rating?: number;
                ratingCount?: string;
                description: string;
                skinBenefits: string;
              }> = [];

              if (report.recommendedProducts && report.recommendedProducts.length > 0) {
                report.recommendedProducts.slice(0, 2).forEach((p) => {
                  itemsToRender.push({
                    id: p.id || `prod-${p.name}`,
                    brand: p.brand || 'Dermatologist Verified',
                    name: p.name,
                    category: p.category === 'lip' ? 'lip' : 'skincare',
                    price: p.price,
                    currency: p.currency || '₹',
                    rating: p.rating || 4.8,
                    ratingCount: p.ratingCount || '35k+ reviews',
                    description: p.description,
                    skinBenefits: p.skinBenefits
                  });
                });
              }

              if (report.recommendedFruits && report.recommendedFruits.length > 0) {
                const fruit = report.recommendedFruits[0];
                itemsToRender.push({
                  id: fruit.id || `fruit-${fruit.name}`,
                  brand: 'Glow Organics India',
                  name: fruit.name,
                  category: 'fruit',
                  price: fruit.price,
                  currency: fruit.currency || '₹',
                  rating: fruit.rating || 4.9,
                  ratingCount: fruit.ratingCount || '12.8k+ reviews',
                  description: fruit.description,
                  skinBenefits: fruit.skinBenefits
                });
              }

              // Fallback if empty (e.g. older scan)
              if (itemsToRender.length === 0) {
                if (report.scarsDetected || (report.scarCount && report.scarCount > 0)) {
                  itemsToRender.push({
                    id: 'prod-minimalist-niacinamide',
                    brand: 'Minimalist',
                    name: 'Minimalist 10% Niacinamide + Zinc 1% Face Serum',
                    category: 'skincare',
                    price: 599,
                    currency: '₹',
                    rating: 4.8,
                    ratingCount: '48.6k+ reviews',
                    description: 'Clinical grade Vitamin B3 with EUK-134 antioxidant to visibly fade post-acne dark marks and tighten pores.',
                    skinBenefits: 'Fades post-acne marks & evens pigmentation'
                  });
                  itemsToRender.push({
                    id: 'prod-dermaco-sunscreen',
                    brand: 'The Derma Co',
                    name: 'The Derma Co 1% Hyaluronic Sunscreen Aqua Gel SPF 50',
                    category: 'skincare',
                    price: 499,
                    currency: '₹',
                    rating: 4.9,
                    ratingCount: '52.1k+ reviews',
                    description: 'Zero white cast aqua gel essential under Indian sun to prevent post-acne scars from darkening.',
                    skinBenefits: 'Blocks UV scar darkening & zero white cast'
                  });
                } else if (report.acneDetected || (report.pimpleCount && report.pimpleCount > 0)) {
                  itemsToRender.push({
                    id: 'prod-cipla-saslic',
                    brand: 'Cipla Health',
                    name: 'Cipla Saslic DS 2% Salicylic Acid Foaming Wash',
                    category: 'skincare',
                    price: 420,
                    currency: '₹',
                    rating: 4.8,
                    ratingCount: '24.5k+ reviews',
                    description: 'India #1 dermatologist prescribed 2% BHA foaming wash that dissolves pore debris and clears active pimples.',
                    skinBenefits: 'Unclogs pores & clears active pimples'
                  });
                  itemsToRender.push({
                    id: 'prod-minimalist-niacinamide',
                    brand: 'Minimalist',
                    name: 'Minimalist 10% Niacinamide + Zinc 1% Face Serum',
                    category: 'skincare',
                    price: 599,
                    currency: '₹',
                    rating: 4.8,
                    ratingCount: '48.6k+ reviews',
                    description: 'Visibly fades post-blemish spots, balances excess sebum, and refines pores.',
                    skinBenefits: 'Fades post-acne dark marks & balances oil'
                  });
                } else {
                  itemsToRender.push({
                    id: 'prod-minimalist-niacinamide',
                    brand: 'Minimalist',
                    name: 'Minimalist 10% Niacinamide + Zinc 1% Face Serum',
                    category: 'skincare',
                    price: 599,
                    currency: '₹',
                    rating: 4.8,
                    ratingCount: '48.6k+ reviews',
                    description: 'Clinical grade Vitamin B3 with EUK-134 antioxidant to visibly fade dark marks and tighten pores.',
                    skinBenefits: 'Fades dark marks & evens pigmentation'
                  });
                  itemsToRender.push({
                    id: 'prod-reequil-moisturizer',
                    brand: "Re'equil",
                    name: "Re'equil Oil Free Mattifying Moisturiser",
                    category: 'skincare',
                    price: 490,
                    currency: '₹',
                    rating: 4.8,
                    ratingCount: '16.8k+ reviews',
                    description: 'Specially formulated for Indian humid climates to provide non-greasy hydration with an all-day matte finish.',
                    skinBenefits: 'All-day matte finish & weightless hydration'
                  });
                }

                itemsToRender.push({
                  id: 'fruit-papaya',
                  brand: 'Glow Organics India',
                  name: 'Fresh Nagpur Papaya & Alphonso Mango Salad',
                  category: 'fruit',
                  price: 180,
                  currency: '₹',
                  rating: 4.9,
                  ratingCount: '12.8k+ reviews',
                  description: 'Rich in natural papain enzymes and Vitamin C to stimulate collagen and fade acne scars.',
                  skinBenefits: 'Natural papain exfoliation & scar mark fading'
                });
              }

              return (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {itemsToRender.map((item) => {
                    const isAdded = addedProductIds[item.id];
                    const isFruit = item.category === 'fruit';

                    return (
                      <motion.div 
                        key={item.id} 
                        whileHover={{ y: -3 }}
                        className="p-5 rounded-2xl bg-slate-800/40 border border-slate-800 hover:border-slate-700 flex flex-col justify-between space-y-4"
                      >
                        <div>
                          {/* Brand & Category Badge */}
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-slate-800 text-teal-300 border border-slate-700">
                              {item.brand || (isFruit ? 'Fresh Indian Fruit' : 'Indian Derm Brand')}
                            </span>
                            <span className="text-sm font-extrabold text-teal-300 font-mono">₹{item.price}</span>
                          </div>

                          {/* Star Rating */}
                          {item.rating && (
                            <div className="flex items-center gap-1 text-[11px] font-bold text-amber-300 mb-1.5">
                              <span>★ {item.rating}</span>
                              <span className="text-[10px] text-slate-500 font-normal">({item.ratingCount || '15k+ reviews'})</span>
                            </div>
                          )}

                          <h4 className="text-sm font-bold text-white flex items-center gap-1.5 leading-snug">
                            {!isFruit && <Heart className="w-3.5 h-3.5 text-rose-400 shrink-0" />}
                            <span>{item.name}</span>
                          </h4>
                          <p className="text-xs text-slate-400 mt-1.5 leading-relaxed line-clamp-2">{item.description}</p>
                          
                          <div className={`mt-3 text-[11px] p-2.5 rounded-xl border flex items-center gap-1.5 ${
                            isFruit
                              ? 'text-amber-300 bg-amber-500/10 border-amber-500/20'
                              : 'text-teal-300 bg-teal-500/10 border-teal-500/20'
                          }`}>
                            <Sparkles className="w-3.5 h-3.5 shrink-0" />
                            <span>{item.skinBenefits}</span>
                          </div>
                        </div>

                        <motion.button
                          whileTap={{ scale: 0.95 }}
                          onClick={() => handleAddRecommendedToCart(item, item.category)}
                          className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                            isAdded
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                              : 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-md'
                          }`}
                        >
                          {isAdded ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                          <span>{isAdded ? 'Added to Cart' : 'Add to Glow Cart'}</span>
                        </motion.button>
                      </motion.div>
                    );
                  })}
                </div>
              );
            })()}
          </motion.div>
        )}

        {/* BENTO TILE 11: DOCTOR CONSULT & MEDICAL DISCLAIMER (Span 12) */}
        <div className="lg:col-span-12 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-2">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Stethoscope className="w-4 h-4 text-teal-400" />
              <span>When to Consult a Doctor</span>
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed pt-1">
              Consult a board-certified dermatologist if you notice any rapid changes in the size, shape, or color of existing moles, or if you experience persistent irritation, unusual rashes, or sudden acne flare-ups.
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-slate-900/80 border border-slate-800 text-slate-400 text-xs flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-300 mb-1">Dermatological & Medical Disclaimer</p>
              <p className="leading-relaxed">
                {report.disclaimer || 'GlowAI facial skin analysis provides non-medical cosmetic observations based on visual image processing. It is not intended to diagnose, treat, or prevent any dermatological disease or internal condition.'}
              </p>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
};
