import React, { useState, useEffect, useRef } from 'react';
import { Navbar } from './components/Navbar';
import { FaceScanner } from './components/FaceScanner';
import { AnalysisReportView } from './components/AnalysisReportView';
import { HistoryView } from './components/HistoryView';
import { SkincareChatbot } from './components/SkincareChatbot';
import { GlowAIScience } from './components/GlowAIScience';
import { UserProfileModal } from './components/UserProfileModal';
import { GlowShopModal } from './components/GlowShopModal';
import { GmailSetupModal } from './components/GmailSetupModal';
import { FloatingQuickBar } from './components/FloatingQuickBar';
import { FloatingChatWidget } from './components/FloatingChatWidget';
import { VoiceCommandControl } from './components/VoiceCommandControl';
import { useVoiceCommands } from './hooks/useVoiceCommands';
import {
  getUserProfile,
  saveUserProfile,
  saveSkinAnalysis,
  getUserSkinAnalyses,
  deleteSkinAnalysis,
  clearStoredScanImages,
  getCartFromDb,
  saveCartToDb,
  checkDatabaseAvailability,
  ensureDatabaseAndUserInitialized,
  auth,
  logoutUser
} from './lib/firebase';
import { OnboardingQuestionnaire } from './components/OnboardingQuestionnaire';
import { QrAccessModal } from './components/QrAccessModal';
import { SkinAnalysisResult, UserProfile, ShopItem, CartItem, SkinQuestionnaireAnswers, OnboardingQuestionnaireAnswers, SendSkinReportResponse } from './types';
import { onAuthStateChanged, User } from 'firebase/auth';
import { AuthPage } from './components/auth/AuthPage';
import { LandingHero } from './components/LandingHero';
import { HomeView } from './components/HomeView';
import { analyzeMultiFrameSkinScan } from './services/geminiService';
import { sendSkinReportEmail, isValidEmail, maskEmail } from './services/emailReportService';
import { Sparkles, AlertTriangle, Calendar, Camera, ArrowRight, X, CheckCircle2, Mail, ExternalLink, Key } from 'lucide-react';
import { motion, AnimatePresence, useScroll, useTransform } from 'motion/react';
import { SmoothScroll } from './components/ui/SmoothScroll';
import { CustomCursor } from './components/ui/CustomCursor';
import { MagneticButton } from './components/ui/MagneticButton';

const TAB_INDEX_MAP: Record<string, number> = {
  home: 0,
  scan: 1,
  report: 2,
  history: 3,
  chat: 4,
  hardware: 5
};

const getInitialActiveUserId = (): string => {
  if (auth.currentUser?.uid) {
    return auth.currentUser.uid;
  }
  try {
    const stored = localStorage.getItem('glowai_active_user_id');
    if (stored && stored.trim()) {
      return stored.trim();
    }
    const newId = `user_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    localStorage.setItem('glowai_active_user_id', newId);
    return newId;
  } catch {
    return `user_${Date.now()}`;
  }
};

export function App() {
  const [userProfile, setUserProfile] = useState<UserProfile>(() => {
    const initialId = typeof window !== 'undefined' ? getInitialActiveUserId() : 'user_active';
    if (typeof window !== 'undefined') {
      try {
        const cached = localStorage.getItem(`glowai_user_${initialId}`);
        if (cached) {
          const parsed = JSON.parse(cached);
          if (parsed && parsed.name) {
            return parsed;
          }
        }
      } catch {}
    }
    return {
      userId: initialId,
      name: 'User',
      age: 22,
      occupation: 'Individual',
      primaryConcern: 'Skin Health & Radiance',
      skinType: 'Normal',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
  });

  const [activeTab, setActiveTabState] = useState<'home' | 'scan' | 'report' | 'history' | 'chat' | 'hardware'>('home');
  const [slideDirection, setSlideDirection] = useState<number>(0);

  // Cloud Database availability & auto-sync state
  const [dbStatus, setDbStatus] = useState<{ available: boolean; checking: boolean; message: string; projectId: string }>({
    available: false,
    checking: true,
    message: 'Verifying database connection...',
    projectId: ''
  });
  const [autoSaveNotification, setAutoSaveNotification] = useState<string | null>(null);

  const [previousTab, setPreviousTab] = useState<'home' | 'scan' | 'report' | 'history' | 'chat' | 'hardware'>('home');
  const setActiveTab = (newTab: 'home' | 'scan' | 'report' | 'history' | 'chat' | 'hardware') => {
    setActiveTabState((prevTab) => {
      if (prevTab !== newTab) {
        setPreviousTab(prevTab);
      }
      const currentIndex = TAB_INDEX_MAP[prevTab] ?? 0;
      const nextIndex = TAB_INDEX_MAP[newTab] ?? 0;
      setSlideDirection(nextIndex >= currentIndex ? 1 : -1);
      return newTab;
    });
  };

  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isShopModalOpen, setIsShopModalOpen] = useState(false);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const cartLoadedRef = useRef(false);
  const [currentReport, setCurrentReport] = useState<SkinAnalysisResult | null>(null);
  const [history, setHistory] = useState<SkinAnalysisResult[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [isCurrentSaved, setIsCurrentSaved] = useState(false);
  const [isCheckupDismissed, setIsCheckupDismissed] = useState(false);
  const [autoStartScanTrigger, setAutoStartScanTrigger] = useState<number>(0);

  // Firebase Authentication, Onboarding & Route Protection State
  const [currentUser, setCurrentUser] = useState<User | null>(() => auth.currentUser);
  const [authInitialized, setAuthInitialized] = useState(false);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [showAuthPage, setShowAuthPage] = useState(false);
  const [authPageMode, setAuthPageMode] = useState<'login' | 'signup'>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('access') === 'qr') return 'signup';
    }
    return 'login';
  });
  const [redirectTabAfterAuth, setRedirectTabAfterAuth] = useState<'home' | 'scan' | 'report' | 'history' | 'chat' | 'hardware' | null>(null);
  const redirectTabRef = useRef<'home' | 'scan' | 'report' | 'history' | 'chat' | 'hardware' | null>(null);
  const isNewSignupRef = useRef(false);

  // Email report delivery tracking
  const sentReportEmailsRef = useRef<Set<string>>(new Set());
  const [lastEmailedScanId, setLastEmailedScanId] = useState<string | null>(null);
  const [emailDeliveryToast, setEmailDeliveryToast] = useState<{ email: string; message: string; previewUrl?: string; isConfigured?: boolean } | null>(null);
  const [isGmailModalOpen, setIsGmailModalOpen] = useState(false);

  // Pause Lenis window scroll whenever a modal is open so modal content scrolls naturally
  useEffect(() => {
    const isAnyModalOpen = isShopModalOpen || isProfileModalOpen || isGmailModalOpen || isQrModalOpen || showAuthPage;
    const lenis = (window as any).__lenis;
    if (lenis) {
      if (isAnyModalOpen) {
        lenis.stop();
      } else {
        lenis.start();
      }
    }
  }, [isShopModalOpen, isProfileModalOpen, isGmailModalOpen, isQrModalOpen, showAuthPage]);

  // Web Speech API Voice Command Controller
  const voiceState = useVoiceCommands({
    onNavigateTab: (tab) => setActiveTab(tab),
    onStartScan: () => {
      setActiveTab('scan');
      setAutoStartScanTrigger(Date.now());
    },
    onOpenShop: () => setIsShopModalOpen(true),
    onOpenProfile: () => setIsProfileModalOpen(true),
    hasReport: !!currentReport
  });

  // Helper to generate a personalized baseline report if no scan has been taken yet
  const getDefaultReportForUser = (profile: UserProfile): SkinAnalysisResult => ({
    id: `baseline-${profile.userId || 'default'}`,
    userId: profile.userId || 'default',
    userName: profile.name || 'User',
    date: new Date().toISOString(),
    overallScore: 88,
    skinType: profile.skinType || 'Normal',
    skinCondition: 'Balanced epidermal surface with healthy baseline resilience',
    summaryText: `Hello ${profile.name || 'User'}! Welcome to your personalized facial diagnostic report. Your skin presents with a healthy baseline radiance. Complete a live camera scan anytime in the Scanner tab for updated real-time analysis.`,
    acneDetected: false,
    pimpleCount: 0,
    pimpleLocations: ['Clear - No Active Pimples Detected'],
    acneRegions: [],
    regionalFindings: {
      Forehead: { region: 'Forehead', acneDetected: false, finding: 'Clear', severity: 'None', contributingFactors: [] },
      'Left Cheek': { region: 'Left Cheek', acneDetected: false, finding: 'Clear', severity: 'None', contributingFactors: [] },
      'Right Cheek': { region: 'Right Cheek', acneDetected: false, finding: 'Clear', severity: 'None', contributingFactors: [] },
      Nose: { region: 'Nose', acneDetected: false, finding: 'Clear', severity: 'None', contributingFactors: [] },
      Chin: { region: 'Chin', acneDetected: false, finding: 'Clear', severity: 'None', contributingFactors: [] }
    },
    confidence: 90,
    lowConfidenceWarning: false,
    explanation: 'Baseline skin profile created.',
    contributingFactors: [],
    skincareSuggestions: [
      'Gentle hydrating cleanser',
      'Ceramide barrier moisturizer',
      'Broad-spectrum daily SPF'
    ],
    capturedFramesCount: 1,
    disclaimer: 'This software tool provides aesthetic skincare tracking and is not a medical diagnostic tool.',
    detailedZones: {
      Forehead: {
        region: 'Forehead',
        blemishesCount: 0,
        linkedSystem: 'Nervous / Stress System',
        severity: 'NONE',
        description: 'Smooth epidermal surface with clear follicular openings.',
        possibleCauses: ['Consistent barrier maintenance'],
        recommendations: ['Gentle hydrating moisturizer', 'Sufficient daily water intake']
      },
      Cheeks: {
        region: 'Cheeks',
        blemishesCount: 0,
        linkedSystem: 'Circulatory System',
        severity: 'NONE',
        description: 'Balanced rosy tone with natural elasticity.',
        possibleCauses: ['Good baseline barrier resilience'],
        recommendations: ['Vitamin C antioxidant serum', 'Hydrating fruit nutrition']
      },
      'Perioral / Chin': {
        region: 'Perioral / Chin',
        blemishesCount: 0,
        linkedSystem: 'Endocrine Axis',
        severity: 'NONE',
        description: 'Clear perioral border with stable sebum output.',
        possibleCauses: ['Balanced physiological cell turnover'],
        recommendations: ['Gentle moisturizer', 'Lip contour hydration']
      },
      'Nose / T-Zone': {
        region: 'Nose / T-Zone',
        blemishesCount: 0,
        linkedSystem: 'Sebaceous Pore System',
        severity: 'NONE',
        description: 'Clean nasal bridge with normal pore structure.',
        possibleCauses: ['Balanced sebum output'],
        recommendations: ['Lightweight gel hydration']
      }
    },
    morningRoutine: [
      'Hydrating gentle cleanser',
      'Vitamin C serum for antioxidant radiance',
      'Hydrating moisturizer',
      'Broad-spectrum SPF 30+ sunscreen'
    ],
    eveningRoutine: [
      'Micellar cleansing water',
      'Niacinamide 10% serum',
      'Ceramide barrier repair cream',
      'Berry Lip Peptide sleeping mask'
    ],
    lifestyleSuggestions: [
      'Drink 2 to 2.5 Liters of fresh water daily to maintain cellular hydration.',
      'Incorporate fresh fruits (Papaya, Watermelon, Berries) in your morning breakfast bowl.',
      'Prioritize 7-8 hours of sleep to reduce stress-induced skin dullness.'
    ]
  });
  const loadUserDataForId = async (targetUserId: string, fallbackName?: string, fallbackAge?: number): Promise<UserProfile | null> => {
    let resolvedProfile: UserProfile | null = null;
    try {
      setCurrentReport(null);
      setHistory([]);
      setIsCurrentSaved(false);

      const storedProfile = await getUserProfile(targetUserId);
      if (storedProfile) {
        resolvedProfile = storedProfile;
        setUserProfile(storedProfile);
      } else {
        const newProfile: UserProfile = {
          userId: targetUserId,
          name: fallbackName || 'User',
          age: fallbackAge || 22,
          occupation: 'Individual',
          primaryConcern: 'Skin Health & Radiance',
          skinType: 'Normal',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        resolvedProfile = newProfile;
        setUserProfile(newProfile);
        await saveUserProfile(newProfile);
      }

      // Load user-specific isolated scan history
      const userHistory = await getUserSkinAnalyses(targetUserId);
      const verifiedHistory = userHistory.filter(
        (item) => item.userId === targetUserId && !item.id.startsWith('baseline-')
      );
      setHistory(verifiedHistory);
      if (verifiedHistory.length > 0) {
        setCurrentReport(verifiedHistory[0]);
        setIsCurrentSaved(true);
      } else {
        setCurrentReport(null);
        setIsCurrentSaved(false);
      }

      // Load user-specific cart from database
      const userCart = await getCartFromDb(targetUserId);
      if (userCart && userCart.length > 0) {
        setCartItems(userCart);
      } else {
        setCartItems([]);
      }
      cartLoadedRef.current = true;
    } catch (err) {
      console.warn('User data loading warning:', err);
    }
    return resolvedProfile;
  };

  // Switch User Session Handler
  const handleSwitchUser = async (newUser: UserProfile) => {
    try {
      localStorage.setItem('glowai_active_user_id', newUser.userId);
    } catch {}
    await loadUserDataForId(newUser.userId, newUser.name, newUser.age);
    setActiveTab('scan');
  };

  // Initial load: verify database availability & listen to Firebase Auth
  useEffect(() => {
    checkDatabaseAvailability().then((status) => {
      setDbStatus({
        available: status.available,
        checking: false,
        message: status.message,
        projectId: status.projectId
      });
    });

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setCurrentUser(firebaseUser);
      if (firebaseUser) {
        setShowAuthPage(false);
        try {
          localStorage.setItem('glowai_active_user_id', firebaseUser.uid);
        } catch {}
        const loadedProfile = await loadUserDataForId(
          firebaseUser.uid,
          firebaseUser.displayName || 'Glow User',
          22
        );
        const shouldShowOnboarding =
          isNewSignupRef.current || loadedProfile?.onboardingCompleted === false;
        isNewSignupRef.current = false;
        setNeedsOnboarding(shouldShowOnboarding);

        if (!shouldShowOnboarding) {
          const target = redirectTabRef.current;
          if (target) {
            setActiveTab(target);
            redirectTabRef.current = null;
            setRedirectTabAfterAuth(null);
          }
        }
      } else {
        isNewSignupRef.current = false;
        setNeedsOnboarding(false);
        setHistory([]);
        setCurrentReport(null);
        setCartItems([]);
      }
      setAuthInitialized(true);
    });

    return () => unsubscribe();
  }, []);

  // Real Logout Handler
  const handleLogout = async () => {
    try {
      await logoutUser();
      setCurrentUser(null);
      setNeedsOnboarding(false);
      setHistory([]);
      setCurrentReport(null);
      setCartItems([]);
      setUserProfile({
        userId: 'guest_signed_out',
        name: 'User',
        age: 22,
        occupation: 'Individual',
        primaryConcern: 'Skin Health & Radiance',
        skinType: 'Normal',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
      setActiveTab('home');
      setAuthPageMode('login');
      setShowAuthPage(true);
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  // Auth-Protected Tab Navigation
  const handleTabChangeWithAuth = (newTab: 'home' | 'scan' | 'report' | 'history' | 'chat' | 'hardware') => {
    if (!currentUser) {
      redirectTabRef.current = newTab;
      setRedirectTabAfterAuth(newTab);
      setAuthPageMode('login');
      setShowAuthPage(true);
      return;
    }
    setActiveTab(newTab);
  };

  const handleDeleteScan = async (scanId: string) => {
    if (!userProfile.userId) return;
    await deleteSkinAnalysis(userProfile.userId, scanId);
    setHistory((prev) => {
      const next = prev.filter((item) => item.id !== scanId);
      if (currentReport?.id === scanId) {
        setCurrentReport(next[0] || null);
        setIsCurrentSaved(next.length > 0);
      }
      return next;
    });
  };

  const handleCompleteOnboarding = async (answers: OnboardingQuestionnaireAnswers) => {
    const mappedSkinType =
      answers.skinType === 'Not Sure' ? (userProfile.skinType || 'Normal') : answers.skinType;
    const mappedConcern =
      answers.mainConcern === 'None'
        ? answers.skincareGoal
        : `${answers.mainConcern} • ${answers.skincareGoal}`;

    const updatedProfile: UserProfile = {
      ...userProfile,
      skinType: mappedSkinType,
      primaryConcern: mappedConcern,
      onboardingQuestionnaire: answers,
      onboardingCompleted: true,
      updatedAt: new Date().toISOString()
    };
    setUserProfile(updatedProfile);
    await saveUserProfile(updatedProfile);
    setNeedsOnboarding(false);
    setActiveTab('home');
  };

  // Sync cart changes with database
  useEffect(() => {
    if (cartLoadedRef.current && userProfile.userId) {
      saveCartToDb(userProfile.userId, cartItems).catch(console.warn);
    }
  }, [cartItems, userProfile.userId]);

  // Save Profile Handler (Profile Modal)
  const handleSaveProfile = async (updated: UserProfile) => {
    setUserProfile(updated);
    await saveUserProfile(updated);
    const updatedHistory = await getUserSkinAnalyses(updated.userId);
    setHistory(updatedHistory);
  };

  // Cart Management
  const handleAddToCart = (product: ShopItem) => {
    setCartItems((prev) => {
      const existingIndex = prev.findIndex((item) => item.product.id === product.id);
      if (existingIndex > -1) {
        const updated = [...prev];
        updated[existingIndex].quantity += 1;
        return updated;
      } else {
        return [...prev, { product, quantity: 1 }];
      }
    });
  };

  const handleUpdateCartQuantity = (productId: string, delta: number) => {
    setCartItems((prev) => {
      return prev
        .map((item) => {
          if (item.product.id === productId) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItem[];
    });
  };

  const handleRemoveFromCart = (productId: string) => {
    setCartItems((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const handleClearCart = () => {
    setCartItems([]);
  };

  // Multi-frame Scan Pipeline
  const handleScanSuccess = async (frames: string[], questionnaire?: SkinQuestionnaireAnswers) => {
    setIsAnalyzing(true);
    setAnalysisError(null);

    try {
      const result = await analyzeMultiFrameSkinScan(frames, userProfile, questionnaire);
      result.userId = userProfile.userId;
      result.userName = userProfile.name;
      if (frames && frames.length > 0) {
        result.capturedFrame = frames[0];
      }

      // Immediately present the scan report so database/cache delays never block results
      result.id = result.id || `scan_${Date.now()}`;
      if (result.userId === userProfile.userId) {
        setCurrentReport(result);
        setIsCurrentSaved(false);
      }
      setActiveTab('report');

      // Automatically sync the detected skin type to active profile if confident
      if (result.skinType && result.skinType !== 'Unknown' && !result.lowConfidenceWarning) {
        setUserProfile((prev) => {
          const updated = { ...prev, skinType: result.skinType };
          saveUserProfile(updated).catch(() => {});
          return updated;
        });
      }

      // Automatically persist to user's isolated Firestore collection
      try {
        const scanId = await saveSkinAnalysis(userProfile.userId, result);
        result.id = scanId;
        if (result.userId === userProfile.userId) {
          setCurrentReport({ ...result });
          setIsCurrentSaved(true);
        }

        setAutoSaveNotification('✓ Scan automatically pushed to Cloud Database (Firestore)!');
        setTimeout(() => setAutoSaveNotification(null), 5000);

        // Refresh user's isolated history
        const updatedHistory = await getUserSkinAnalyses(userProfile.userId);
        const verifiedHistory = updatedHistory.filter(
          (item) => item.userId === userProfile.userId && !item.id.startsWith('baseline-')
        );
        setHistory(verifiedHistory);
      } catch (saveErr) {
        console.warn('Scan persistence warning (report still displayed):', saveErr);
      }

      // Automatic email dispatch after final report is generated & validated
      const effectiveEmail = (
        auth.currentUser?.email ||
        userProfile.email ||
        (typeof window !== 'undefined' ? localStorage.getItem('glowai_user_email') : null)
      )?.trim();

      const currentScanId = result.id || `scan_${Date.now()}`;
      const sessionKey = `glowai_emailed_${currentScanId}`;
      const alreadySentInSession = typeof window !== 'undefined' && sessionStorage.getItem(sessionKey);

      if (effectiveEmail && isValidEmail(effectiveEmail) && !sentReportEmailsRef.current.has(currentScanId) && !alreadySentInSession) {
        sentReportEmailsRef.current.add(currentScanId);
        try {
          sessionStorage.setItem(sessionKey, 'true');
        } catch {}

        // Send non-blockingly so report view opens immediately
        sendSkinReportEmail(effectiveEmail, result, userProfile.name)
          .then((res) => {
            if (res.success) {
              setLastEmailedScanId(currentScanId);
              setEmailDeliveryToast({
                email: effectiveEmail,
                message: res.message || `✓ Analysis report automatically sent to your email (${maskEmail(effectiveEmail)})`,
                previewUrl: res.previewUrl,
                isConfigured: res.isConfigured
              });
              setTimeout(() => setEmailDeliveryToast(null), 12000);
            } else {
              console.warn('[App] Auto-send email reported issue:', res.message);
            }
          })
          .catch((err) => {
            console.warn('[App] Auto-send email error:', err);
          });
      }
    } catch (err: any) {
      console.error('Scan analysis error:', err);
      setAnalysisError(err?.message || 'Failed to complete skin analysis. Please retry scan.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleManualEmailReport = async (emailToUse: string): Promise<SendSkinReportResponse> => {
    const reportToSend = currentReport || getDefaultReportForUser(userProfile);
    const res = await sendSkinReportEmail(emailToUse, reportToSend, userProfile.name);
    if (res.success) {
      const scanId = reportToSend.id || `report_${Date.now()}`;
      setLastEmailedScanId(scanId);
      try {
        sessionStorage.setItem(`glowai_emailed_${scanId}`, 'true');
      } catch {}
      setEmailDeliveryToast({
        email: emailToUse,
        message: res.message || `✓ Skin report sent to ${maskEmail(emailToUse)}`,
        previewUrl: res.previewUrl,
        isConfigured: res.isConfigured
      });
      setTimeout(() => setEmailDeliveryToast(null), 12000);
    }
    return res;
  };

  const handleSaveCurrentReport = async () => {
    if (!currentReport) return;
    try {
      const scanId = await saveSkinAnalysis(userProfile.userId, currentReport);
      setCurrentReport((prev) => prev ? { ...prev, id: scanId } : null);
      setIsCurrentSaved(true);
      setAutoSaveNotification('✓ Scan report confirmed and synced to Cloud Database (Firestore)!');
      setTimeout(() => setAutoSaveNotification(null), 4000);
      const updatedHistory = await getUserSkinAnalyses(userProfile.userId);
      setHistory(updatedHistory);
    } catch (err) {
      console.error('Failed to save report:', err);
    }
  };

  const totalCartCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);

  // Checkup reminder logic: check if the latest scan in history (or current report) is >= 7 days old
  const latestScanTimestamp = (() => {
    if (history.length > 0) {
      const timestamps = history
        .map((h) => new Date(h.date).getTime())
        .filter((t) => !isNaN(t));
      if (timestamps.length > 0) {
        return Math.max(...timestamps);
      }
    }
    if (currentReport?.date) {
      const t = new Date(currentReport.date).getTime();
      if (!isNaN(t)) return t;
    }
    return null;
  })();

  const daysSinceLastScan = latestScanTimestamp !== null
    ? Math.floor((Date.now() - latestScanTimestamp) / (1000 * 60 * 60 * 24))
    : null;

  const isCheckupDue = daysSinceLastScan !== null && daysSinceLastScan >= 7;

  // Scroll parallax for luxury ambient orbs
  const { scrollY } = useScroll();
  const orb1Y = useTransform(scrollY, [0, 800], [0, -70]);
  const orb2Y = useTransform(scrollY, [0, 800], [0, -110]);
  const orb3Y = useTransform(scrollY, [0, 800], [0, -50]);

  // Auth session initialization loader
  if (!authInitialized) {
    return (
      <div className="min-h-screen bg-[#020617] bg-cyber-glow bg-tech-grid text-slate-100 flex flex-col items-center justify-center p-6">
        <div className="w-12 h-12 rounded-2xl border-2 border-teal-400/30 border-t-teal-400 animate-spin mb-4" />
        <p className="text-xs font-mono uppercase tracking-widest text-teal-300">
          Initializing GlowAI Session...
        </p>
      </div>
    );
  }

  // First Page: Register / Sign In for unauthenticated visitors (including QR entry)
  if (!currentUser || showAuthPage) {
    return (
      <SmoothScroll>
        <CustomCursor />
        <div className="relative min-h-screen bg-[#020617]">
          {currentUser && (
            <button
              type="button"
              onClick={() => setShowAuthPage(false)}
              className="fixed top-6 left-6 z-50 px-4 py-2 rounded-2xl bg-slate-900/90 border border-slate-700 text-xs font-bold text-slate-300 hover:text-white flex items-center gap-2 transition-all shadow-xl hover:scale-105 cursor-pointer backdrop-blur-xl"
            >
              <span>← Back to GlowAI</span>
            </button>
          )}

          <AuthPage
            initialMode={authPageMode}
            onAuthSuccess={async (user, isNewUser) => {
              isNewSignupRef.current = !!isNewUser;
              setCurrentUser(user);
              setShowAuthPage(false);
              try {
                localStorage.setItem('glowai_active_user_id', user.uid);
              } catch {}
              const loadedProfile = await loadUserDataForId(user.uid, user.displayName || 'Glow User', 22);
              const shouldOnboard = !!isNewUser || loadedProfile?.onboardingCompleted === false;
              setNeedsOnboarding(shouldOnboard);
              if (shouldOnboard) {
                return;
              }
              const target = redirectTabRef.current;
              if (target) {
                setActiveTab(target);
                redirectTabRef.current = null;
                setRedirectTabAfterAuth(null);
              } else {
                setActiveTab('home');
              }
            }}
          />
        </div>
      </SmoothScroll>
    );
  }

  // Post-registration 5-question skin onboarding wizard
  if (currentUser && needsOnboarding) {
    return (
      <SmoothScroll>
        <CustomCursor />
        <OnboardingQuestionnaire
          userName={userProfile.name || currentUser.displayName || 'there'}
          initialAnswers={userProfile.onboardingQuestionnaire}
          onComplete={handleCompleteOnboarding}
        />
      </SmoothScroll>
    );
  }

  // Main Home Dashboard
  return (
    <SmoothScroll>
      <CustomCursor />
      <div className="min-h-screen bg-[#020617] bg-cyber-glow bg-tech-grid text-slate-100 font-sans selection:bg-teal-400 selection:text-slate-950 flex flex-col relative overflow-x-hidden">
        
        {/* High-Tech Glowing Ambient Aurora Background Elements with Parallax */}
        <motion.div 
          style={{ y: orb1Y }}
          className="fixed -top-24 left-1/4 w-[36rem] h-[36rem] bg-gradient-to-br from-teal-500/20 via-emerald-500/10 to-transparent rounded-full blur-[140px] pointer-events-none -z-10 animate-float-orb-1" 
        />
        <motion.div 
          style={{ y: orb2Y }}
          className="fixed top-1/3 -right-20 w-[32rem] h-[32rem] bg-gradient-to-bl from-cyan-500/15 via-blue-500/10 to-transparent rounded-full blur-[130px] pointer-events-none -z-10 animate-float-orb-2" 
        />
        <motion.div 
          style={{ y: orb3Y }}
          className="fixed -bottom-20 left-1/3 w-[38rem] h-[38rem] bg-gradient-to-tr from-emerald-500/15 via-teal-600/10 to-indigo-600/10 rounded-full blur-[150px] pointer-events-none -z-10 animate-float-orb-3" 
        />
        <div className="fixed top-1/2 left-10 w-72 h-72 bg-purple-500/10 rounded-full blur-[120px] pointer-events-none -z-10" />
        
        {/* Top Navigation Bar */}
        <Navbar
          activeTab={activeTab}
          setActiveTab={handleTabChangeWithAuth}
          userProfile={userProfile}
          onOpenProfileModal={() => {
            if (!currentUser) {
              setAuthPageMode('login');
              setShowAuthPage(true);
            } else {
              setIsProfileModalOpen(true);
            }
          }}
          hasCurrentReport={!!currentReport}
          historyCount={history.length}
          cartCount={totalCartCount}
          onOpenShopModal={() => setIsShopModalOpen(true)}
          isVoiceListening={voiceState.isListening}
          onToggleVoice={voiceState.toggleListening}
          isVoiceSupported={voiceState.isSupported}
          dbStatus={dbStatus}
          isAuthenticated={!!currentUser}
          onOpenAuthModal={() => {
            setAuthPageMode('login');
            setShowAuthPage(true);
          }}
          onOpenHistory={() => {
            if (!currentUser) {
              setRedirectTabAfterAuth('history');
              setAuthPageMode('login');
              setShowAuthPage(true);
            } else {
              setActiveTab('history');
            }
          }}
          onOpenChats={() => {
            if (!currentUser) {
              setRedirectTabAfterAuth('chat');
              setAuthPageMode('login');
              setShowAuthPage(true);
            } else {
              setActiveTab('chat');
            }
          }}
          onOpenOrders={() => setIsShopModalOpen(true)}
          onOpenQrModal={() => setIsQrModalOpen(true)}
          onLogout={handleLogout}
        />

        {/* Cloud Auto-Save Confirmation Toast */}
        {autoSaveNotification && (
          <div className="max-w-4xl mx-auto px-4 pt-3">
            <motion.div
              initial={{ opacity: 0, y: -12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.96 }}
              className="p-3.5 rounded-2xl glass-card-luxury border border-emerald-500/40 text-emerald-200 flex items-center justify-between gap-3 shadow-2xl"
            >
              <div className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{autoSaveNotification}</span>
              </div>
              <button
                onClick={() => setAutoSaveNotification(null)}
                className="text-xs text-emerald-400 hover:text-emerald-200 p-1.5 rounded-xl hover:bg-emerald-500/20 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          </div>
        )}

        {/* Email Delivery Notification Toast */}
        {emailDeliveryToast && (
          <div className="max-w-4xl mx-auto px-4 pt-3">
            <motion.div
              initial={{ opacity: 0, y: -12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.96 }}
              className="p-4 rounded-2xl glass-card-luxury border border-sky-500/40 text-sky-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-2xl"
            >
              <div className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold">
                <Mail className="w-4 h-4 text-sky-400 shrink-0" />
                <div>
                  <span>{emailDeliveryToast.message}</span>
                  {emailDeliveryToast.isConfigured === false && (
                    <div className="text-[11px] font-normal text-amber-300/90 mt-0.5">
                      💡 Tip: To receive reports directly in your personal inbox, configure <code>SMTP_USER</code> and <code>SMTP_PASS</code> in <code>.env</code>.
                    </div>
                  )}
                </div>
              </div>
              <div className="flex items-center flex-wrap gap-2 self-end sm:self-center shrink-0">
                {emailDeliveryToast.isConfigured === false && (
                  <button
                    onClick={() => setIsGmailModalOpen(true)}
                    className="text-xs bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 px-3.5 py-1.5 rounded-xl font-bold transition-all shadow-md flex items-center gap-1.5 cursor-pointer hover:scale-105 active:scale-95"
                  >
                    <Key className="w-3.5 h-3.5" />
                    <span>Connect Gmail</span>
                  </button>
                )}
                {emailDeliveryToast.previewUrl && (
                  <a
                    href={emailDeliveryToast.previewUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs bg-sky-500 hover:bg-sky-400 text-slate-950 px-3.5 py-1.5 rounded-xl font-bold transition-all shadow-md flex items-center gap-1.5 cursor-pointer hover:scale-105 active:scale-95"
                  >
                    <span>View Online Email</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                <button
                  onClick={() => setEmailDeliveryToast(null)}
                  className="text-xs text-sky-400 hover:text-sky-200 p-1.5 rounded-xl hover:bg-sky-500/20 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          </div>
        )}

      {/* Analysis Error Toast */}
      {analysisError && (
        <div className="max-w-4xl mx-auto px-4 pt-4">
          <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 flex items-center justify-between gap-3 shadow-lg">
            <div className="flex items-center gap-3 text-xs sm:text-sm">
              <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
              <span>{analysisError}</span>
            </div>
            <button
              onClick={() => setAnalysisError(null)}
              className="text-xs font-bold text-rose-400 hover:text-rose-200 px-3 py-1 rounded-lg bg-rose-500/20"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Subtle "Time for a skin checkup" Notification with Urgency Pulse Indicator */}
      {isCheckupDue && !isCheckupDismissed && daysSinceLastScan !== null && (
        <div className="max-w-4xl mx-auto px-4 pt-4">
          {(() => {
            const isHighUrgency = daysSinceLastScan >= 30;
            const isMediumUrgency = daysSinceLastScan >= 14 && daysSinceLastScan < 30;
            const urgencyColor = isHighUrgency
              ? 'rose'
              : isMediumUrgency
              ? 'amber'
              : 'teal';

            const urgencyLabel = isHighUrgency
              ? 'Scan Recommended'
              : isMediumUrgency
              ? 'Follow-up Due'
              : 'Routine Checkup';

            return (
              <div
                id="skin-checkup-reminder"
                className={`p-3.5 sm:p-4 rounded-2xl border backdrop-blur-md transition-all shadow-xl ${
                  isHighUrgency
                    ? 'bg-gradient-to-r from-slate-900/95 via-rose-950/30 to-slate-900/95 border-rose-500/30 shadow-rose-950/20'
                    : isMediumUrgency
                    ? 'bg-gradient-to-r from-slate-900/95 via-amber-950/30 to-slate-900/95 border-amber-500/30 shadow-amber-950/20'
                    : 'bg-gradient-to-r from-slate-900/95 via-teal-950/40 to-slate-900/95 border-teal-500/30 shadow-teal-950/20'
                } flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3.5`}
              >
                <div className="flex items-center gap-3">
                  {/* Subtle animated progress pulse badge */}
                  <div className="relative shrink-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center border transition-all ${
                        isHighUrgency
                          ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                          : isMediumUrgency
                          ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                          : 'bg-teal-500/15 border-teal-500/40 text-teal-300'
                      }`}
                    >
                      <Calendar className="w-5 h-5" />
                    </div>

                    {/* Animated Pulsing Status Ring */}
                    <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
                      <span
                        className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                          isHighUrgency
                            ? 'bg-rose-400'
                            : isMediumUrgency
                            ? 'bg-amber-400'
                            : 'bg-teal-400'
                        }`}
                      />
                      <span
                        className={`relative inline-flex rounded-full h-3.5 w-3.5 border-2 border-slate-900 ${
                          isHighUrgency
                            ? 'bg-rose-500'
                            : isMediumUrgency
                            ? 'bg-amber-500'
                            : 'bg-teal-500'
                        }`}
                      />
                    </span>
                  </div>

                  <div>
                    <div className="flex items-center flex-wrap gap-2">
                      <h3 className="text-xs sm:text-sm font-bold text-white tracking-wide flex items-center gap-1.5">
                        <span>Time for a skin checkup</span>
                      </h3>

                      {/* Urgency Badge */}
                      <span
                        className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full border flex items-center gap-1 ${
                          isHighUrgency
                            ? 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                            : isMediumUrgency
                            ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                            : 'bg-teal-500/20 text-teal-300 border-teal-500/30'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full animate-pulse ${
                            isHighUrgency
                              ? 'bg-rose-400'
                              : isMediumUrgency
                              ? 'bg-amber-400'
                              : 'bg-teal-400'
                          }`}
                        />
                        <span>{urgencyLabel}</span>
                        <span className="opacity-60">•</span>
                        <span>{daysSinceLastScan}d ago</span>
                      </span>
                    </div>

                    <p className="text-xs text-slate-400 mt-0.5">
                      {isHighUrgency
                        ? `It has been ${daysSinceLastScan} days since your last facial scan. An updated scan ensures your barrier repair and product recommendations stay aligned with your current skin state.`
                        : isMediumUrgency
                        ? `Your previous scan was ${daysSinceLastScan} days ago. Track your progress to verify improvement in hydration, pore clarity, and barrier health.`
                        : `Your latest facial scan was ${daysSinceLastScan} days ago. Regular weekly checkups help track your barrier resilience and skincare results accurately.`}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                  <button
                    id="btn-checkup-scan-now"
                    onClick={() => {
                      setActiveTab('scan');
                    }}
                    className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-slate-950 text-xs font-bold transition-all shadow-md hover:scale-[1.02] active:scale-[0.98] ${
                      isHighUrgency
                        ? 'bg-rose-400 hover:bg-rose-300 shadow-rose-500/20'
                        : isMediumUrgency
                        ? 'bg-amber-400 hover:bg-amber-300 shadow-amber-500/20'
                        : 'bg-teal-500 hover:bg-teal-400 shadow-teal-500/20'
                    }`}
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Scan Now</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    id="btn-dismiss-checkup"
                    onClick={() => setIsCheckupDismissed(true)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800/80 transition-colors"
                    title="Dismiss reminder"
                    aria-label="Dismiss checkup reminder"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 overflow-x-hidden">
        
        {/* Analyzing Overlay Screen */}
        {isAnalyzing && (
          <div className="max-w-xl mx-auto my-16 p-8 bg-slate-900 border border-slate-800 rounded-3xl text-center space-y-6 shadow-2xl animate-pulse">
            <div className="w-16 h-16 rounded-2xl bg-teal-500/10 border border-teal-500/20 text-teal-400 flex items-center justify-center mx-auto">
              <Sparkles className="w-8 h-8 animate-spin" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white mb-2">Analyzing Multi-Spectral Clinical Frames</h2>
              <p className="text-xs text-slate-400">
                Gemini AI is evaluating multi-spectral channels, pimple locations, under-eye dark circles, vascular erythema, UV melanin spots, and generating personalized fruit diet & skincare product recommendations...
              </p>
            </div>
            <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
              <div className="bg-teal-400 h-2 rounded-full animate-indeterminate" />
            </div>
          </div>
        )}

        {!isAnalyzing && (
          <AnimatePresence mode="wait" custom={slideDirection}>
            {activeTab === 'home' && (
              <motion.div
                key="tab-home"
                custom={slideDirection}
                initial={{ opacity: 0, x: slideDirection >= 0 ? 40 : -40, filter: 'blur(4px)' }}
                animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, x: slideDirection >= 0 ? -40 : 40, filter: 'blur(4px)' }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="w-full"
              >
                <HomeView
                  onStartAnalysis={() => {
                    setActiveTab('scan');
                    setAutoStartScanTrigger(Date.now());
                  }}
                  onAskGlowbot={() => setActiveTab('chat')}
                  onOpenShop={() => setIsShopModalOpen(true)}
                  onOpenHistory={() => {
                    if (!currentUser) {
                      setRedirectTabAfterAuth('history');
                      setAuthPageMode('login');
                      setShowAuthPage(true);
                    } else {
                      setActiveTab('history');
                    }
                  }}
                  onOpenEngine={() => setActiveTab('hardware')}
                  onOpenAuth={() => {
                    setAuthPageMode('login');
                    setShowAuthPage(true);
                  }}
                  isAuthenticated={!!currentUser}
                  userProfile={userProfile}
                  latestScan={currentReport}
                />
              </motion.div>
            )}

            {activeTab === 'scan' && (
              <motion.div
                key="tab-scan"
                custom={slideDirection}
                initial={{ opacity: 0, x: slideDirection >= 0 ? 40 : -40, filter: 'blur(4px)' }}
                animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, x: slideDirection >= 0 ? -40 : 40, filter: 'blur(4px)' }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="w-full"
              >
                {!currentUser && (
                  <LandingHero
                    onStartAnalysis={() => {
                      setAutoStartScanTrigger(Date.now());
                    }}
                    onLoginClick={() => {
                      setAuthPageMode('login');
                      setShowAuthPage(true);
                    }}
                    isAuthenticated={!!currentUser}
                  />
                )}
                <FaceScanner
                  userProfile={userProfile}
                  onAnalysisStart={() => {
                    setAnalysisError(null);
                  }}
                  onAnalysisSuccess={handleScanSuccess}
                  onError={(msg) => setAnalysisError(msg)}
                  onUpdateSkinType={(st) => {
                    setUserProfile((prev) => ({ ...prev, skinType: st }));
                  }}
                  onAcceptPrivacyConsent={() => {
                    const updated: UserProfile = {
                      ...userProfile,
                      privacyConsentAccepted: true,
                      privacyConsentAt: new Date().toISOString(),
                      updatedAt: new Date().toISOString()
                    };
                    setUserProfile(updated);
                    saveUserProfile(updated).catch(console.warn);
                  }}
                  autoStartScanTrigger={autoStartScanTrigger}
                />
              </motion.div>
            )}

            {activeTab === 'report' && (
              <motion.div
                key="tab-report"
                custom={slideDirection}
                initial={{ opacity: 0, x: slideDirection >= 0 ? 40 : -40, filter: 'blur(4px)' }}
                animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, x: slideDirection >= 0 ? -40 : 40, filter: 'blur(4px)' }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="w-full"
              >
                {/* Strict Ownership Verification: Verify prediction belongs to current authenticated user's latest scan */}
                {currentReport && currentReport.userId === userProfile.userId && !currentReport.id.startsWith('baseline-') ? (
                  <AnalysisReportView
                    report={currentReport}
                    onRetakeScan={() => setActiveTab('scan')}
                    onOpenChat={() => setActiveTab('chat')}
                    onSaveToFirebase={handleSaveCurrentReport}
                    isSaved={isCurrentSaved}
                    onAddToCart={handleAddToCart}
                    onOpenShop={() => setIsShopModalOpen(true)}
                    userEmail={userProfile.email || auth.currentUser?.email || (typeof window !== 'undefined' ? localStorage.getItem('glowai_user_email') || undefined : undefined)}
                    onEmailReport={handleManualEmailReport}
                    isReportEmailed={currentReport?.id ? (lastEmailedScanId === currentReport.id || (typeof window !== 'undefined' && sessionStorage.getItem('glowai_emailed_' + currentReport.id) === 'true')) : false}
                  />
                ) : (
                  <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-6">
                    <div className="w-20 h-20 rounded-3xl bg-teal-500/10 border border-teal-500/30 text-teal-400 flex items-center justify-center mx-auto shadow-2xl">
                      <Camera className="w-10 h-10" />
                    </div>
                    <div className="space-y-2">
                      <span className="text-xs font-bold uppercase tracking-widest text-teal-400">
                        Personalized AI Diagnostic System
                      </span>
                      <h2 className="text-2xl sm:text-3xl font-black text-white">
                        No Scan Recorded Yet for <span className="text-teal-400">{userProfile.name}</span>
                      </h2>
                      <p className="text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
                        Every diagnostic report, skin type diagnosis, and biomarker graph in GlowAI is generated strictly from your own live face scan. Take a quick camera scan to analyze your skin.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('scan')}
                      className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-teal-400 to-emerald-400 hover:from-teal-300 hover:to-emerald-300 text-slate-950 font-black text-sm inline-flex items-center gap-2 shadow-xl shadow-teal-500/25 transition-all hover:scale-105 active:scale-95"
                    >
                      <Camera className="w-5 h-5" />
                      <span>Start Live Face Scan</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === 'history' && (
              <motion.div
                key="tab-history"
                custom={slideDirection}
                initial={{ opacity: 0, x: slideDirection >= 0 ? 40 : -40, filter: 'blur(4px)' }}
                animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, x: slideDirection >= 0 ? -40 : 40, filter: 'blur(4px)' }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="w-full"
              >
                <HistoryView
                  history={history}
                  userProfile={userProfile}
                  onSelectReport={(selected) => {
                    setCurrentReport(selected);
                    setIsCurrentSaved(true);
                    setActiveTab('report');
                  }}
                  onNewScanClick={() => setActiveTab('scan')}
                  onDeleteScan={handleDeleteScan}
                />
              </motion.div>
            )}

            {activeTab === 'chat' && (
              <motion.div
                key="tab-chat"
                custom={slideDirection}
                initial={{ opacity: 0, x: slideDirection >= 0 ? 40 : -40, filter: 'blur(4px)' }}
                animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, x: slideDirection >= 0 ? -40 : 40, filter: 'blur(4px)' }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="w-full"
              >
                <SkincareChatbot
                  currentAnalysis={currentReport}
                  analysisHistory={history}
                  userProfile={userProfile}
                  onNavigateTab={(tab) => setActiveTab(tab as any)}
                  onOpenShop={() => setIsShopModalOpen(true)}
                  onStartScan={() => {
                    setActiveTab('scan');
                    setAutoStartScanTrigger(Date.now());
                  }}
                  onOpenProfile={() => setIsProfileModalOpen(true)}
                  onBack={() => setActiveTab(previousTab && previousTab !== 'chat' ? previousTab : 'home')}
                />
              </motion.div>
            )}

            {activeTab === 'hardware' && (
              <motion.div
                key="tab-hardware"
                custom={slideDirection}
                initial={{ opacity: 0, x: slideDirection >= 0 ? 40 : -40, filter: 'blur(4px)' }}
                animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, x: slideDirection >= 0 ? -40 : 40, filter: 'blur(4px)' }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="w-full"
              >
                <GlowAIScience />
              </motion.div>
            )}
          </AnimatePresence>
        )}

      </main>

      {/* User Profile Modal */}
      <UserProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        currentProfile={userProfile}
        userEmail={currentUser?.email || userProfile.email}
        onSaveProfile={handleSaveProfile}
        onOpenHistory={() => {
          setIsProfileModalOpen(false);
          setActiveTab('history');
        }}
        onClearScanImages={async () => {
          await clearStoredScanImages(userProfile.userId);
          const refreshed = await getUserSkinAnalyses(userProfile.userId);
          setHistory(refreshed);
          if (currentReport) {
            const updatedCurrent = refreshed.find((item) => item.id === currentReport.id) || null;
            setCurrentReport(updatedCurrent);
          }
        }}
        onAccountDeleted={() => {
          setIsProfileModalOpen(false);
          setCurrentUser(null);
          setHistory([]);
          setCurrentReport(null);
          setCartItems([]);
          setNeedsOnboarding(false);
          setActiveTab('home');
          setAuthPageMode('signup');
          setShowAuthPage(true);
        }}
      />

      {/* QR Code Access & Smartphone Onboarding Modal */}
      <QrAccessModal
        isOpen={isQrModalOpen}
        onClose={() => setIsQrModalOpen(false)}
      />

      {/* Glow Care Marketplace & Shopping Cart Modal */}
      <GlowShopModal
        isOpen={isShopModalOpen}
        onClose={() => setIsShopModalOpen(false)}
        cartItems={cartItems}
        onAddToCart={handleAddToCart}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveFromCart={handleRemoveFromCart}
        onClearCart={handleClearCart}
        userId={userProfile.userId}
        userName={userProfile.name}
      />

      {/* Floating Interactive Figma-Style Control Dock */}
      <FloatingQuickBar
        activeTab={activeTab}
        setActiveTab={handleTabChangeWithAuth}
        hasCurrentReport={!!currentReport}
        historyCount={history.length}
        cartCount={totalCartCount}
        onOpenShopModal={() => setIsShopModalOpen(true)}
        onOpenProfileModal={() => {
          if (!currentUser) {
            setAuthPageMode('login');
            setShowAuthPage(true);
          } else {
            setIsProfileModalOpen(true);
          }
        }}
        userProfile={userProfile}
      />

      {/* Floating Gemini Skincare Chatbot Assistant */}
      {activeTab !== 'chat' && (
        <FloatingChatWidget
          onOpenFullChat={() => setActiveTab('chat')}
          onNavigateTab={(tab) => {
            if (tab === 'shop') setIsShopModalOpen(true);
            else setActiveTab(tab as any);
          }}
          onOpenShop={() => setIsShopModalOpen(true)}
          currentAnalysis={currentReport}
          analysisHistory={history}
          userProfile={userProfile}
        />
      )}

      {/* Web Speech API Voice Command Assistant & Floating Status HUD */}
      <VoiceCommandControl voiceState={voiceState} />

      {/* Gmail Connect & Verification Modal */}
      <GmailSetupModal
        isOpen={isGmailModalOpen}
        onClose={() => setIsGmailModalOpen(false)}
        defaultEmail={userProfile.email}
        onConnected={(connectedEmail) => {
          setUserProfile((p) => ({ ...p, email: connectedEmail }));
          if (currentReport) {
            handleManualEmailReport(connectedEmail);
          }
        }}
      />

      </div>
    </SmoothScroll>
  );
}

export default App;
