import React, { useState, useRef, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Bot,
  Send,
  Sparkles,
  User,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Globe,
  Trash2,
  Plus,
  MessageSquare,
  PanelLeftClose,
  PanelLeft,
  ChevronDown,
  Clock,
  AlertCircle,
  Check,
  RotateCcw,
  Sparkle,
  Square,
  Paperclip,
  Camera,
  Image as ImageIcon,
  X,
  Download,
  Eye,
  RefreshCw,
  Clapperboard,
  Search,
  Activity,
  PanelRightClose,
  PanelRight,
  ShoppingBag,
  FileText,
  History,
  Heart,
  ShieldCheck,
  Zap,
  ArrowLeft
} from 'lucide-react';
import { ChatMessage, SkinAnalysisResult, UserProfile, ChatConversation, VideoGenerationConfig } from '../types';
import { askSkincareChatbot } from '../services/geminiService';
import { generateFinalVideo } from '../services/creatorService';
import {
  getUserConversations,
  createConversation,
  saveConversationMessage,
  getConversationMessages,
  deleteConversation,
  updateConversationTitle
} from '../lib/firebase';
import { TypingIndicator } from './TypingIndicator';
import { ChatCreatorCard } from './creator/ChatCreatorCard';
import { DynamicVideoConfigCard } from './creator/DynamicVideoConfigCard';

interface SkincareChatbotProps {
  currentAnalysis: SkinAnalysisResult | null;
  analysisHistory: SkinAnalysisResult[];
  userProfile: UserProfile;
  onNavigateTab?: (tab: string) => void;
  onBack?: () => void;
  onOpenShop?: () => void;
  onStartScan?: () => void;
  onOpenProfile?: () => void;
}

export interface LanguageOption {
  code: string;
  langKey: string;
  name: string;
  nativeName: string;
  flag: string;
  samplePrompt: string;
  quickPills: {
    previousData: string;
    compareScans: string;
    routine: string;
    diet: string;
  };
}

export const LANGUAGES: LanguageOption[] = [
  {
    code: 'en-US',
    langKey: 'english',
    name: 'English',
    nativeName: 'English',
    flag: '🇬🇧',
    samplePrompt: 'How can I treat my skin naturally with fruit diets?',
    quickPills: {
      previousData: '📊 Tell me my previous scan data',
      compareScans: '📈 Has my skin improved?',
      routine: '🧴 Daily AM/PM routine for my skin',
      diet: '🍎 Fruit diet for radiant skin'
    }
  },
  {
    code: 'kn-IN',
    langKey: 'kannada',
    name: 'Kannada',
    nativeName: 'ಕನ್ನಡ',
    flag: '🇮🇳',
    samplePrompt: 'ನನ್ನ ಚರ್ಮದ ಹಿಂದಿನ ಸ್ಕ್ಯಾನ್ ಡೇಟಾವನ್ನು ತಿಳಿಸಿ',
    quickPills: {
      previousData: '📊 ನನ್ನ ಹಿಂದಿನ ಸ್ಕ್ಯಾನ್ ಡೇಟಾವನ್ನು ಹೇಳು',
      compareScans: '📈 ನನ್ನ ಚರ್ಮ ಸುಧಾರಿಸಿದೆಯೇ?',
      routine: '🧴 ನನ್ನ ಚರ್ಮಕ್ಕಾಗಿ ದಿನಚರಿ',
      diet: '🍎 ಕಾಂತಿಯುತ ಚರ್ಮಕ್ಕಾಗಿ ಹಣ್ಣಿನ ಆಹಾರ'
    }
  },
  {
    code: 'hi-IN',
    langKey: 'hindi',
    name: 'Hindi',
    nativeName: 'हिंदी',
    flag: '🇮🇳',
    samplePrompt: 'मेरा पिछला स्किन डेटा और पिंपल्स की संख्या बताओ',
    quickPills: {
      previousData: '📊 मेरा पिछला स्कैन डेटा बताओ',
      compareScans: '📈 क्या मेरी त्वचा में सुधार हुआ है?',
      routine: '🧴 मेरी स्किन के लिए सही रूटीन',
      diet: '🍎 ग्लोइंग स्किन के लिए फल आहार'
    }
  },
  {
    code: 'te-IN',
    langKey: 'telugu',
    name: 'Telugu',
    nativeName: 'తెలుగు',
    flag: '🇮🇳',
    samplePrompt: 'నా మునుపటి చర్మ విశ్లేషణ వివరాలను చూపించు',
    quickPills: {
      previousData: '📊 నా మునుపటి స్కాన్ డేటా చూపించు',
      compareScans: '📈 నా చర్మం మెరుగుపడిందా?',
      routine: '🧴 నా చర్మానికి తగిన రోజువారీ సంరక్షణ',
      diet: '🍎 కాంతివంతమైన చర్మం కోసం పండ్ల ఆహారం'
    }
  },
  {
    code: 'ta-IN',
    langKey: 'tamil',
    name: 'Tamil',
    nativeName: 'தமிழ்',
    flag: '🇮🇳',
    samplePrompt: 'எனது முந்தைய ஸ்கேன் தரவை எனக்கு சொல்லுங்கள்',
    quickPills: {
      previousData: '📊 எனது முந்தைய ஸ்கேன் தரவைச் சொல்',
      compareScans: '📈 என் சருமம் முன்னேற்றம் அடைந்துள்ளதா?',
      routine: '🧴 எனது சருமத்திற்கான தினசரி பராமரிப்பு',
      diet: '🍎 பளபளப்பான சருமத்திற்கான பழ உணவு'
    }
  },
  {
    code: 'ml-IN',
    langKey: 'malayalam',
    name: 'Malayalam',
    nativeName: 'മലയാളം',
    flag: '🇮🇳',
    samplePrompt: 'എന്റെ മുൻ സ്കാൻ വിവരങ്ങൾ പറയുക',
    quickPills: {
      previousData: '📊 എന്റെ മുൻ സ്കാൻ വിവരങ്ങൾ പറയുക',
      compareScans: '📈 എന്റെ ചർമ്മം മെച്ചപ്പെട്ടിട്ടുണ്ടോ?',
      routine: '🧴 എന്റെ ചർമ്മത്തിനുള്ള ദിനചര്യ',
      diet: '🍎 തിളങ്ങുന്ന ചർമ്മത്തിന് പഴങ്ങൾ'
    }
  },
  {
    code: 'mr-IN',
    langKey: 'marathi',
    name: 'Marathi',
    nativeName: 'मराठी',
    flag: '🇮🇳',
    samplePrompt: 'माझा मागील स्किन डेटा आणि पिंपल्स दाखवा',
    quickPills: {
      previousData: '📊 माझा मागील स्कॅन डेटा सांगा',
      compareScans: '📈 माझ्या त्वचेमध्ये सुधारणा झाली आहे का?',
      routine: '🧴 माझ्या त्वचेसाठी योग्य दिनचर्या',
      diet: '🍎 चमकदार त्वचेसाठी फळांचा आहार'
    }
  },
  {
    code: 'bn-IN',
    langKey: 'bengali',
    name: 'Bengali',
    nativeName: 'বাংলা',
    flag: '🇮🇳',
    samplePrompt: 'আমার আগের স্ক্যানের তথ্য এবং ব্রণের সংখ্যা বলুন',
    quickPills: {
      previousData: '📊 আমার আগের স্ক্যান ডেটা বলো',
      compareScans: '📈 আমার ত্বক কি উন্নত হয়েছে?',
      routine: '🧴 আমার ত্বকের দৈনিক রুটিন',
      diet: '🍎 উজ্জ্বল ত্বকের জন্য ফলের ডায়েট'
    }
  },
  {
    code: 'es-ES',
    langKey: 'spanish',
    name: 'Spanish',
    nativeName: 'Español',
    flag: '🇪🇸',
    samplePrompt: '¿Cómo cuidar mi piel seca y qué rutina seguir?',
    quickPills: {
      previousData: '📊 Ver mi análisis anterior',
      compareScans: '📈 ¿Ha mejorado mi piel?',
      routine: '🧴 Rutina diaria mañana y noche',
      diet: '🍎 Frutas para piel radiante'
    }
  },
  {
    code: 'fr-FR',
    langKey: 'french',
    name: 'French',
    nativeName: 'Français',
    flag: '🇫🇷',
    samplePrompt: 'Quelle routine quotidienne pour ma peau ?',
    quickPills: {
      previousData: '📊 Afficher mon scan précédent',
      compareScans: '📈 Ma peau s’est-elle améliorée ?',
      routine: '🧴 Routine visage matin et soir',
      diet: '🍎 Fruits pour un teint éclatant'
    }
  },
  {
    code: 'de-DE',
    langKey: 'german',
    name: 'German',
    nativeName: 'Deutsch',
    flag: '🇩🇪',
    samplePrompt: 'Tipps für gesunde Feuchtigkeitsbarriere und Sonnenschutz',
    quickPills: {
      previousData: '📊 Zeige meine vorherigen Scan-Daten',
      compareScans: '📈 Hat sich meine Haut verbessert?',
      routine: '🧴 Tages- und Abendroutine',
      diet: '🍎 Früchte für strahlende Haut'
    }
  }
];

const getStoredChatLanguage = (): LanguageOption => {
  try {
    const raw = typeof window !== 'undefined' ? localStorage.getItem('glowai_chat_language') : null;
    if (raw) {
      const parsed = JSON.parse(raw);
      const found = LANGUAGES.find((l) => l.code === parsed.code || l.langKey === parsed.langKey);
      if (found) return found;
    }
  } catch {}
  return LANGUAGES[0]; // Default English
};

const getStoredVoiceEnabled = (): boolean => {
  try {
    const raw = typeof window !== 'undefined' ? localStorage.getItem('glowai_voice_enabled') : null;
    if (raw !== null) {
      return raw === 'true';
    }
  } catch {}
  return true; // Default Voice is ON
};

export const SkincareChatbot: React.FC<SkincareChatbotProps> = ({
  currentAnalysis,
  analysisHistory,
  userProfile,
  onNavigateTab,
  onBack,
  onOpenShop,
  onStartScan,
  onOpenProfile
}) => {
  // 1. Language & Voice Settings
  const [selectedLanguage, setSelectedLanguage] = useState<LanguageOption>(getStoredChatLanguage);
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(getStoredVoiceEnabled);
  const [isLangDropdownOpen, setIsLangDropdownOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);

  // 2. Conversation Sessions (ChatGPT / Gemini Style)
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [isLoadingConversations, setIsLoadingConversations] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isRightPanelOpen, setIsRightPanelOpen] = useState(true);

  const filteredConversations = useMemo(() => {
    if (!searchQuery.trim()) return conversations;
    return conversations.filter((c) => (c.title || '').toLowerCase().includes(searchQuery.toLowerCase()));
  }, [conversations, searchQuery]);

  // 3. Current Chat Messages & State
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputQuestion, setInputQuestion] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);

  // Dynamic Video Engine State
  const [activeVideoConfig, setActiveVideoConfig] = useState<VideoGenerationConfig | null>(null);
  const [isGeneratingVideo, setIsGeneratingVideo] = useState<boolean>(false);

  const activeSpeakIdRef = useRef<string | null>(null);
  const isSendingRef = useRef<boolean>(false);
  const chatBottomRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<any>(null);
  const speechIntervalRef = useRef<any>(null);
  const langDropdownRef = useRef<HTMLDivElement | null>(null);

  // 4. Image attachment, Camera capture, & Lightbox Preview
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [cameraFacing, setCameraFacing] = useState<'user' | 'environment'>('user');
  const [selectedPreviewImage, setSelectedPreviewImage] = useState<string | null>(null);
  const [isAttachMenuOpen, setIsAttachMenuOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const attachMenuRef = useRef<HTMLDivElement | null>(null);
  const accumulatedTranscriptRef = useRef<string>('');

  const openCamera = async (facing: 'user' | 'environment' = 'user') => {
    setIsAttachMenuOpen(false);
    setSpeechNotice(null);
    try {
      if (cameraStream) {
        cameraStream.getTracks().forEach((t) => t.stop());
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: facing,
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      });
      setCameraStream(stream);
      setIsCameraOpen(true);
      setCameraFacing(facing);
    } catch (err: any) {
      console.warn('Camera access error:', err);
      setSpeechNotice('Camera permission is required to capture photos.');
      setTimeout(() => setSpeechNotice(null), 4000);
    }
  };

  const closeCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach((t) => t.stop());
      setCameraStream(null);
    }
    setIsCameraOpen(false);
  };

  const flipCamera = () => {
    const nextFacing = cameraFacing === 'user' ? 'environment' : 'user';
    openCamera(nextFacing);
  };

  useEffect(() => {
    if (isCameraOpen && videoRef.current && cameraStream) {
      videoRef.current.srcObject = cameraStream;
      videoRef.current.play().catch(console.warn);
    }
  }, [isCameraOpen, cameraStream]);

  const capturePhoto = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
      setAttachedImage(dataUrl);
    }
    closeCamera();
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    setIsAttachMenuOpen(false);
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      if (dataUrl) {
        setAttachedImage(dataUrl);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (attachMenuRef.current && !attachMenuRef.current.contains(e.target as Node)) {
        setIsAttachMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      if (cameraStream) {
        cameraStream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [cameraStream]);

  // Load voices for Web Speech API
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    const updateVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      if (voices && voices.length > 0) {
        setAvailableVoices(voices);
      }
    };

    updateVoices();
    window.speechSynthesis.onvoiceschanged = updateVoices;

    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Close language dropdown on outside click
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (langDropdownRef.current && !langDropdownRef.current.contains(e.target as Node)) {
        setIsLangDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Stop speaking and clear interval when component unmounts or Voice is switched OFF
  const stopSpeaking = () => {
    activeSpeakIdRef.current = null;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingMsgId(null);
    if (speechIntervalRef.current) {
      clearInterval(speechIntervalRef.current);
      speechIntervalRef.current = null;
    }
  };

  // Toggle Voice ON/OFF
  const handleToggleVoice = () => {
    setVoiceEnabled((prev) => {
      const nextState = !prev;
      try {
        localStorage.setItem('glowai_voice_enabled', String(nextState));
      } catch {}
      if (!nextState) {
        stopSpeaking();
      }
      return nextState;
    });
  };

  // Auto-scroll chat area
  const scrollToBottom = () => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isThinking]);

  // Keep speechSynthesis alive on Chrome for long responses
  useEffect(() => {
    if (speakingMsgId) {
      speechIntervalRef.current = setInterval(() => {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window && window.speechSynthesis.speaking) {
          window.speechSynthesis.pause();
          window.speechSynthesis.resume();
        }
      }, 3500);
    } else {
      if (speechIntervalRef.current) {
        clearInterval(speechIntervalRef.current);
        speechIntervalRef.current = null;
      }
    }
    return () => {
      if (speechIntervalRef.current) {
        clearInterval(speechIntervalRef.current);
      }
    };
  }, [speakingMsgId]);

  // Helper: Build localized welcoming message
  const buildWelcomeMessage = (lang: LanguageOption, convId: string): ChatMessage => {
    const name = userProfile.name || 'User';
    const latestScan = analysisHistory.length > 0 ? analysisHistory[0] : currentAnalysis;
    const skinType = latestScan?.skinType || userProfile.skinType || 'Normal';
    const pimples = latestScan?.pimpleCount !== undefined ? latestScan.pimpleCount : (latestScan?.acneDetected ? 1 : 0);
    const score = latestScan?.overallScore || 88;

    let welcomeText = '';

    if (lang.langKey === 'kannada') {
      if (latestScan) {
        welcomeText = `ನಮಸ್ಕಾರ ${name}! 👋 ನಾನು Glowbot, ನಿಮ್ಮ AI ಚರ್ಮದ ಸ್ನೇಹಿತ. ನಾನು ನಿಮಗೆ ಹೇಗೆ ಸಹಾಯ ಮಾಡಬಹುದು?\n\n📊 **ನಿಮ್ಮ ಸಂಗ್ರಹಿಸಲಾದ ಸ್ಕ್ಯಾನ್ ಮಾಹಿತಿ:**\n• **ಚರ್ಮದ ಪ್ರಕಾರ:** ${skinType}\n• **ಪತ್ತೆಯಾದ ಮೊಡವೆಗಳು:** ${pimples}\n• **ಆರೋಗ್ಯ ಸ್ಕೋರ್:** ${score}/100\n\nನಿಮ್ಮ ಹಿಂದಿನ ಸ್ಕ್ಯಾನ್ ಡೇಟಾ, ದಿನಚರಿ, ಫೋಟೋ ವಿಶ್ಲೇಷಣೆ, ಅಥವಾ ಯಾವುದೇ ವಿಷಯದ ಬಗ್ಗೆ ಮುಕ್ತವಾಗಿ ಮಾತನಾಡಿ! ✨`;
      } else {
        welcomeText = `ನಮಸ್ಕಾರ ${name}! 👋 ನಾನು Glowbot, ನಿಮ್ಮ AI ಚರ್ಮದ ಸ್ನೇಹಿತ. ಚರ್ಮದ ಆರೈಕೆ ಸಲಹೆಗಳು, ದಿನಚರಿ, ಅಥವಾ ಸಾಮಾನ್ಯ ಹರಟೆಗಾಗಿ ನಾನು ಸದಾ ಸಿದ್ಧ! 🌸✨`;
      }
    } else if (lang.langKey === 'hindi') {
      if (latestScan) {
        welcomeText = `नमस्ते ${name}! 👋 मैं Glowbot हूँ, आपका दोस्ताना AI स्किनकेयर बडी।\n\n📊 **आपका स्कैन डेटा:**\n• **स्किन टाइप:** ${skinType}\n• **पिंपल्स:** ${pimples}\n• **हेल्थ स्कोर:** ${score}/100\n\nमुझसे अपने पिछले स्कैन, सही रूटीन, फोटो एनालिसिस या कुछ भी पूछें! ✨`;
      } else {
        welcomeText = `नमस्ते ${name}! 👋 मैं Glowbot हूँ, आपका दोस्ताना AI स्किनकेयर बडी। आप अपनी त्वचा की देखभाल या कोई भी सवाल मुझसे पूछ सकते हैं! 🌸✨`;
      }
    } else if (lang.langKey === 'telugu') {
      welcomeText = `నమస్కారం ${name}! 👋 నేను Glowbot, మీ AI చర్మ సంరక్షణ స్నేహితుడిని. మీ మునుపటి స్కాన్ వివరాలు, ఉత్పత్తుల ఫోటోలు లేదా సాధారణ సంభాషణల కోసం నేను సిద్ధంగా ఉన్నాను! ✨`;
    } else if (lang.langKey === 'tamil') {
      welcomeText = `வணக்கம் ${name}! 👋 நான் Glowbot, உங்கள் AI சரும பராமரிப்பு தோழன். முந்தைய ஸ்கேன் தகவல்கள் அல்லது தயாரிப்பு புகைப்படங்களை பகுப்பாய்வு செய்ய என்னிடம் கேட்கலாம்! ✨`;
    } else if (lang.langKey === 'malayalam') {
      welcomeText = `നമസ്കാരം ${name}! 👋 ഞാൻ Glowbot, നിങ്ങളുടെ AI ചർമ്മ സുഹൃത്ത്. മുൻ സ്കാൻ വിവരങ്ങൾ, ദിനചര്യകൾ, അല്ലെങ്കിൽ ഡയറ്റ് എന്നിവയെക്കുറിച്ച് ചോദിക്കാം! ✨`;
    } else if (lang.langKey === 'marathi') {
      welcomeText = `नमस्कार ${name}! 👋 मी Glowbot, तुमचा AI स्किनकेअर मित्र. आपल्या त्वचेची काळजी, मागील स्कॅन डेटा किंवा कोणताही प्रश्न विचारा! ✨`;
    } else if (lang.langKey === 'bengali') {
      welcomeText = `নমস্কার ${name}! 👋 আমি Glowbot, আপনার AI স্কিনকেয়ার বন্ধু। আপনার পূর্ববর্তী স্ক্যান ডেটা, ব্রণের সমস্যা বা ত্বকের যত্ন নিয়ে জিজ্ঞাসা করুন! ✨`;
    } else if (lang.langKey === 'spanish') {
      welcomeText = `¡Hola ${name}! 👋 Soy Glowbot, tu compañero de cuidado de la piel. ¿En qué puedo ayudarte hoy con tu rutina o análisis? ✨`;
    } else if (lang.langKey === 'french') {
      welcomeText = `Bonjour ${name} ! 👋 Je suis Glowbot, ton compagnon de soins de la peau. Comment puis-je t'aider aujourd'hui ? ✨`;
    } else if (lang.langKey === 'german') {
      welcomeText = `Hallo ${name}! 👋 Ich bin Glowbot, dein freundlicher KI-Hautpflege-Buddy. Wie kann ich dir heute helfen? ✨`;
    } else {
      // English Default
      if (latestScan) {
        welcomeText = `Hey ${name}! 👋 I'm **Glowbot**, your friendly AI skincare buddy.\n\n📊 **Your Verified Skin Profile:**\n• **Skin Type:** ${skinType} Skin\n• **Detected Pimples / Blemishes:** ${pimples}\n• **Skin Health Score:** ${score}/100\n\nAsk me about your previous scan data, skin progress, routines, fruit diets, upload a product photo, or just say hi! ✨🌸`;
      } else {
        welcomeText = `Hey ${name}! 👋 I'm **Glowbot**, your friendly AI skincare buddy.\n\nI can help you build skincare routines, analyze photos of products or skin, create visual charts, or just chat. How's your day going? ✨`;
      }
    }

    return {
      id: `welcome_${Date.now()}`,
      conversationId: convId,
      sender: 'bot',
      text: welcomeText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      language: lang.name,
      langCode: lang.code
    };
  };

  // 4. Load Conversation Sessions from Firestore & Local Cache
  useEffect(() => {
    let isSubscribed = true;

    const loadConversations = async () => {
      if (!userProfile?.userId) return;
      setIsLoadingConversations(true);

      try {
        const storedConvs = await getUserConversations(userProfile.userId);

        if (!isSubscribed) return;

        if (storedConvs && storedConvs.length > 0) {
          setConversations(storedConvs);
          const firstConv = storedConvs[0];
          setActiveConversationId(firstConv.id);

          // Restore conversation language if saved
          if (firstConv.languageCode) {
            const matchedLang = LANGUAGES.find((l) => l.code === firstConv.languageCode);
            if (matchedLang) setSelectedLanguage(matchedLang);
          }

          // Fetch messages for active conversation
          const convMsgs = await getConversationMessages(userProfile.userId, firstConv.id);
          if (isSubscribed) {
            if (convMsgs && convMsgs.length > 0) {
              setMessages(convMsgs);
            } else {
              const welcome = buildWelcomeMessage(selectedLanguage, firstConv.id);
              setMessages([welcome]);
            }
          }
        } else {
          // Initialize fresh new chat
          const newConv = await createConversation(userProfile.userId, {
            title: 'Skincare Discussion',
            language: selectedLanguage.name,
            languageCode: selectedLanguage.code
          });

          if (!isSubscribed) return;

          setConversations([newConv]);
          setActiveConversationId(newConv.id);
          const welcome = buildWelcomeMessage(selectedLanguage, newConv.id);
          setMessages([welcome]);
          await saveConversationMessage(userProfile.userId, newConv.id, welcome);
        }
      } catch (err) {
        console.warn('Failed to load user conversations:', err);
      } finally {
        if (isSubscribed) setIsLoadingConversations(false);
      }
    };

    loadConversations();

    return () => {
      isSubscribed = false;
      stopSpeaking();
    };
  }, [userProfile?.userId]);

  // Handle switching to another conversation
  const handleSelectConversation = async (convId: string) => {
    if (convId === activeConversationId || isThinking) return;
    stopSpeaking();
    setActiveConversationId(convId);

    const targetConv = conversations.find((c) => c.id === convId);
    if (targetConv?.languageCode) {
      const match = LANGUAGES.find((l) => l.code === targetConv.languageCode);
      if (match) {
        setSelectedLanguage(match);
        try {
          localStorage.setItem('glowai_chat_language', JSON.stringify(match));
        } catch {}
      }
    }

    try {
      const msgs = await getConversationMessages(userProfile.userId, convId);
      if (msgs && msgs.length > 0) {
        setMessages(msgs);
      } else {
        const welcome = buildWelcomeMessage(selectedLanguage, convId);
        setMessages([welcome]);
      }
    } catch (err) {
      console.warn('Error loading conversation messages:', err);
    }
  };

  // Handle creating a New Chat (+ New Chat button)
  const handleCreateNewChat = async () => {
    stopSpeaking();
    try {
      const newConv = await createConversation(userProfile.userId, {
        title: 'New Skincare Chat',
        language: selectedLanguage.name,
        languageCode: selectedLanguage.code
      });

      setConversations((prev) => [newConv, ...prev]);
      setActiveConversationId(newConv.id);

      const welcome = buildWelcomeMessage(selectedLanguage, newConv.id);
      setMessages([welcome]);
      await saveConversationMessage(userProfile.userId, newConv.id, welcome);
    } catch (err) {
      console.error('Failed to create new conversation:', err);
    }
  };

  // Handle deleting a conversation
  const handleDeleteConversation = async (e: React.MouseEvent, convId: string) => {
    e.stopPropagation();
    if (!window.confirm('Delete this conversation history?')) return;

    stopSpeaking();
    try {
      await deleteConversation(userProfile.userId, convId);
      const remaining = conversations.filter((c) => c.id !== convId);
      setConversations(remaining);

      if (activeConversationId === convId) {
        if (remaining.length > 0) {
          handleSelectConversation(remaining[0].id);
        } else {
          handleCreateNewChat();
        }
      }
    } catch (err) {
      console.error('Failed to delete conversation:', err);
    }
  };

  // Handle selecting a language from dropdown
  const handleSelectLanguage = (lang: LanguageOption) => {
    stopSpeaking();
    setSelectedLanguage(lang);
    setIsLangDropdownOpen(false);

    try {
      localStorage.setItem('glowai_chat_language', JSON.stringify(lang));
    } catch {}

    // If active conversation only has the initial welcome message, adapt it dynamically
    if (messages.length <= 1 && activeConversationId) {
      const updatedWelcome = buildWelcomeMessage(lang, activeConversationId);
      setMessages([updatedWelcome]);
      saveConversationMessage(userProfile.userId, activeConversationId, updatedWelcome).catch(console.warn);
    }
  };

  // Check if text has non-Latin scripts (Kannada, Devanagari, Telugu, Tamil, Malayalam, Bengali, etc.)
  const hasNonLatinScript = (text: string): boolean => {
    return /[\u0900-\u0D7F\u0400-\u04FF\u0600-\u06FF\u3040-\u9FFF\uAC00-\uD7AF]/.test(text);
  };

  // Clean Markdown & symbols so SpeechSynthesis sounds natural
  const cleanForSpeech = (text: string): string => {
    return text
      .replace(/#{1,6}\s+/g, '')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/\*([^*]+)\*/g, '$1')
      .replace(/_([^_]+)_/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/➔|->|-->/g, ', then ')
      .replace(/₹\s*(\d+(?:,\d+)?)/g, '$1 rupees')
      .replace(/\(?₹?\d+[\d,]*\s*\|\s*★\s*[\d.]+(?:k)?\+?(?:\s*reviews)?\)?/gi, '')
      .replace(/★\s*[\d.]+/g, '')
      .replace(/^[•\-\*▪▫✦✳️👉]\s+/gm, '')
      .replace(/[•★👉|✦✳️~▪️▫️—–]/g, ' ')
      .replace(/[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F000}-\u{1F02F}\u{1F0A0}-\u{1F0FF}\u{FE00}-\u{FE0F}]/gu, '')
      .replace(/(\n|\r)+/g, '. ')
      .replace(/\.{2,}/g, '.')
      .replace(/\s+/g, ' ')
      .trim();
  };

  // Pick the best available SpeechSynthesisVoice for the target language
  const getVoiceForLanguage = (
    langCode: string,
    voices: SpeechSynthesisVoice[],
    textToCheck?: string
  ): { voice: SpeechSynthesisVoice | null; isCompatible: boolean; fallbackNotice?: string } => {
    if (!voices || voices.length === 0) return { voice: null, isCompatible: false };

    const targetPrefix = langCode.toLowerCase().split('-')[0];
    const targetCode = langCode.toLowerCase().replace('_', '-');

    // 1. Exact match (e.g. kn-in, hi-in, te-in, ta-in, ml-in, mr-in, bn-in, en-us)
    let match = voices.find((v) => v.lang.toLowerCase().replace('_', '-') === targetCode);
    if (match) return { voice: match, isCompatible: true };

    // 2. Prefix match (e.g. kn, hi, te, ta, ml, mr, bn, es, fr, de, en)
    match = voices.find((v) => v.lang.toLowerCase().replace('_', '-').startsWith(targetPrefix));
    if (match) return { voice: match, isCompatible: true };

    // 3. Indian language cross-voice support (if Kannada voice missing, Indian English or Hindi voice can enunciate phonetically)
    if (['kn', 'mr', 'te', 'ta', 'ml', 'bn'].includes(targetPrefix)) {
      const indicMatch = voices.find(
        (v) =>
          v.lang.toLowerCase().includes('hi-in') ||
          v.lang.toLowerCase().includes('en-in') ||
          v.name.toLowerCase().includes('india') ||
          v.name.toLowerCase().includes('hindi')
      );
      if (indicMatch) return { voice: indicMatch, isCompatible: true };
    }

    // 4. Safe fallback guard: prevent robotic shrieking on non-Latin text when no voice is installed
    if (textToCheck && hasNonLatinScript(textToCheck)) {
      return {
        voice: null,
        isCompatible: false,
        fallbackNotice: `Voice speech for ${selectedLanguage.nativeName} is not installed on this browser. Showing text only.`
      };
    }

    const defaultVoice = voices.find((v) => v.default) || voices[0] || null;
    return { voice: defaultVoice, isCompatible: true };
  };

  // Handle Text-To-Speech Playback
  const handleSpeakText = (msgId: string, textToSpeak: string) => {
    try {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setSpeechNotice('Speech playback is not supported in this browser.');
        return;
      }

      if (speakingMsgId === msgId) {
        stopSpeaking();
        return;
      }

      stopSpeaking();
      window.speechSynthesis.resume();

      const cleanText = cleanForSpeech(textToSpeak);
      if (!cleanText) return;

      const voices = availableVoices.length > 0 ? availableVoices : window.speechSynthesis.getVoices();
      const { voice: matchedVoice, isCompatible, fallbackNotice } = getVoiceForLanguage(
        selectedLanguage.code,
        voices,
        textToSpeak
      );

      if (!isCompatible || !matchedVoice) {
        if (fallbackNotice) {
          setSpeechNotice(fallbackNotice);
          setTimeout(() => setSpeechNotice(null), 4000);
        }
        setSpeakingMsgId(null);
        return;
      }

      // Break text into natural sentence chunks to prevent browser freeze on long texts
      const rawSentences = cleanText.split(/(?<=[.!?\n])\s+/).filter((s) => s.trim().length > 0);
      const sentences = rawSentences.length > 0 ? rawSentences : [cleanText];

      let sentenceIdx = 0;
      activeSpeakIdRef.current = msgId;
      setSpeakingMsgId(msgId);

      const speakNext = () => {
        if (activeSpeakIdRef.current !== msgId || sentenceIdx >= sentences.length) {
          if (activeSpeakIdRef.current === msgId) {
            activeSpeakIdRef.current = null;
            setSpeakingMsgId(null);
          }
          return;
        }

        const chunk = sentences[sentenceIdx].trim();
        sentenceIdx++;
        if (!chunk) {
          speakNext();
          return;
        }

        const utterance = new SpeechSynthesisUtterance(chunk);
        utterance.lang = matchedVoice.lang || selectedLanguage.code;
        utterance.rate = 0.95;
        utterance.pitch = 1.0;
        utterance.voice = matchedVoice;

        utterance.onend = () => {
          if (activeSpeakIdRef.current === msgId) {
            speakNext();
          }
        };
        utterance.onerror = (e) => {
          console.warn('Speech chunk error:', e);
          if (activeSpeakIdRef.current === msgId) {
            speakNext();
          }
        };

        window.speechSynthesis.speak(utterance);
      };

      speakNext();
    } catch (err) {
      console.warn('Failed to speak text:', err);
      activeSpeakIdRef.current = null;
      setSpeakingMsgId(null);
    }
  };

  // Handle Speech-to-Text Microphone Input
  const startListening = async () => {
    setSpeechNotice(null);
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setSpeechNotice("Voice input isn't supported in this browser.");
      setTimeout(() => setSpeechNotice(null), 4000);
      return;
    }

    try {
      // 1. Explicitly request microphone permission
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        try {
          const micTest = await navigator.mediaDevices.getUserMedia({ audio: true });
          micTest.getTracks().forEach((t) => t.stop());
        } catch (permErr: any) {
          console.warn('Microphone permission check notice:', permErr);
          if (permErr.name === 'NotAllowedError' || permErr.name === 'PermissionDeniedError') {
            setSpeechNotice('Microphone access was denied. Please allow microphone in browser settings.');
            setTimeout(() => setSpeechNotice(null), 4000);
            return;
          }
        }
      }

      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {}
      }

      const recognition = new SpeechRecognition();
      recognition.lang = selectedLanguage.code;
      recognition.continuous = true;
      recognition.interimResults = true;

      accumulatedTranscriptRef.current = inputQuestion ? inputQuestion.trim() + ' ' : '';

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event: any) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const res = event.results[i];
          if (res.isFinal) {
            accumulatedTranscriptRef.current += res[0].transcript + ' ';
          } else {
            interim += res[0].transcript;
          }
        }
        const combined = (accumulatedTranscriptRef.current + interim).trim();
        if (combined) {
          setInputQuestion(combined);
        }
      };

      recognition.onerror = (event: any) => {
        console.warn('Speech recognition notice:', event.error);
        if (event.error === 'not-allowed') {
          setIsListening(false);
          setSpeechNotice('Microphone access was denied. Please allow microphone in browser settings.');
          setTimeout(() => setSpeechNotice(null), 4000);
        } else if (event.error === 'language-not-supported') {
          setIsListening(false);
          setSpeechNotice(`Voice input isn't supported in this browser for ${selectedLanguage.nativeName}.`);
          setTimeout(() => setSpeechNotice(null), 4000);
        } else if (event.error !== 'no-speech') {
          setSpeechNotice(`Voice input error: ${event.error}`);
          setTimeout(() => setSpeechNotice(null), 3500);
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.error('Failed to start speech recognition:', err);
      setIsListening(false);
      setSpeechNotice("Voice input isn't supported in this browser.");
      setTimeout(() => setSpeechNotice(null), 4000);
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
    }
    setIsListening(false);
  };

  // Send Message Handler with Multimodal Image Support
  const handleSend = async (questionOverride?: string) => {
    const promptText = (questionOverride || inputQuestion).trim();
    const currentAttachedImage = attachedImage;

    if (!promptText && !currentAttachedImage) {
      setSpeechNotice('Please enter a question for GlowBot first! 😊');
      setTimeout(() => setSpeechNotice(null), 3000);
      return;
    }
    if (isThinking || isSendingRef.current) return;
    isSendingRef.current = true;

    if (isListening) stopListening();
    stopSpeaking();

    // Reset input fields right away
    setInputQuestion('');
    setAttachedImage(null);

    // Ensure active conversation exists
    let convId = activeConversationId;
    if (!convId) {
      const created = await createConversation(userProfile.userId, {
        title: (promptText || 'Image Inquiry').slice(0, 35),
        language: selectedLanguage.name,
        languageCode: selectedLanguage.code
      });
      convId = created.id;
      setActiveConversationId(convId);
      setConversations((prev) => [created, ...prev]);
    }

    const effectiveText = promptText || (currentAttachedImage ? 'Please analyze this photo and share your observations!' : '');

    const userMsg: ChatMessage = {
      id: `msg_user_${Date.now()}`,
      conversationId: convId,
      sender: 'user',
      text: effectiveText,
      imageUrl: currentAttachedImage || undefined,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      language: selectedLanguage.name,
      langCode: selectedLanguage.code
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setIsThinking(true);

    // Persist user message to Firebase
    saveConversationMessage(userProfile.userId, convId, userMsg).catch(console.warn);

    // Update conversation title on the first user query
    if (messages.filter((m) => m.sender === 'user').length === 0) {
      const title = (promptText || 'Photo Analysis').slice(0, 35);
      updateConversationTitle(userProfile.userId, convId, title).catch(console.warn);
      setConversations((prev) =>
        prev.map((c) => (c.id === convId ? { ...c, title } : c))
      );
    }

    try {
      // Send recent context (up to 14 turns) to backend along with attached image
      const recentMessages = nextHistory.slice(-14);
      const botReply = await askSkincareChatbot(
        recentMessages,
        currentAnalysis,
        analysisHistory,
        userProfile,
        effectiveText,
        {
          code: selectedLanguage.code,
          name: selectedLanguage.name,
          nativeName: selectedLanguage.nativeName
        },
        currentAttachedImage || undefined,
        activeVideoConfig || undefined
      );

      const botText = botReply.answer;

      if (botReply.videoConfig) {
        setActiveVideoConfig(botReply.videoConfig);
      } else if (botReply.creatorProject) {
        setActiveVideoConfig(null);
      }

      const botMsg: ChatMessage = {
        id: `msg_bot_${Date.now()}`,
        conversationId: convId,
        sender: 'bot',
        text: botText,
        generatedImage: botReply.generatedImage,
        creatorProject: botReply.creatorProject,
        videoConfig: botReply.videoConfig,
        videoIdeas: botReply.videoIdeas,
        isCreator: botReply.isCreator,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        language: selectedLanguage.name,
        langCode: selectedLanguage.code
      };

      setMessages((prev) => [...prev, botMsg]);
      saveConversationMessage(userProfile.userId, convId, botMsg).catch(console.warn);

      // Auto-read aloud if Voice is ON
      if (voiceEnabled) {
        setTimeout(() => {
          handleSpeakText(botMsg.id, botText);
        }, 300);
      }

      // Handle in-app navigation command if detected
      if (botReply.navigationIntent) {
        setTimeout(() => {
          switch (botReply.navigationIntent) {
            case 'shop':
              if (onOpenShop) onOpenShop();
              else onNavigateTab?.('shop');
              break;
            case 'scan':
              if (onStartScan) onStartScan();
              else onNavigateTab?.('scan');
              break;
            case 'report':
              onNavigateTab?.('report');
              break;
            case 'history':
              onNavigateTab?.('history');
              break;
            case 'profile':
              if (onOpenProfile) onOpenProfile();
              else onNavigateTab?.('profile');
              break;
          }
        }, 1500);
      }
    } catch (err: any) {
      console.error('Chat error:', err);

      let fallbackText = "Sorry! I'm having a little connection problem right now. Please try again in a moment. 😊";
      if (selectedLanguage.langKey === 'kannada') {
        fallbackText = 'ಕ್ಷಮಿಸಿ! ಸದ್ಯಕ್ಕೆ ಸಂಪರ್ಕದಲ್ಲಿ ಸಣ್ಣ ಸಮಸ್ಯೆ ಇದೆ. ದಯವಿಟ್ಟು ಸ್ವಲ್ಪ ಸಮಯದ ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ. 😊';
      } else if (selectedLanguage.langKey === 'hindi') {
        fallbackText = 'माफ़ कीजिए! अभी मुझे कनेक्शन में थोड़ी दिक्कत हो रही है। कृपया थोड़ी देर बाद फिर से कोशिश करें। 😊';
      }

      const errorMsg: ChatMessage = {
        id: `msg_err_${Date.now()}`,
        conversationId: convId,
        sender: 'bot',
        text: fallbackText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        language: selectedLanguage.name,
        langCode: selectedLanguage.code
      };

      setMessages((prev) => [...prev, errorMsg]);
      saveConversationMessage(userProfile.userId, convId, errorMsg).catch(console.warn);
    } finally {
      isSendingRef.current = false;
      setIsThinking(false);
    }
  };

  const handleGenerateVideoFromConfig = async (configToGenerate: VideoGenerationConfig) => {
    if (isGeneratingVideo || isThinking) return;
    let convId = activeConversationId;
    if (!convId) {
      const created = await createConversation(userProfile.userId, {
        title: (configToGenerate.ideaSummary || 'AI Video Production').slice(0, 35),
        language: selectedLanguage.name,
        languageCode: selectedLanguage.code
      });
      convId = created.id;
      setActiveConversationId(convId);
      setConversations((prev) => [created, ...prev]);
    }

    const userTriggerMsg: ChatMessage = {
      id: `msg_user_${Date.now()}`,
      conversationId: convId,
      sender: 'user',
      text: `🚀 Generate Video: "${configToGenerate.ideaSummary}" (${configToGenerate.duration}s, ${configToGenerate.aspectRatio}, ${configToGenerate.visualStyle})`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      language: selectedLanguage.name,
      langCode: selectedLanguage.code
    };

    const progressId = `msg_progress_${Date.now()}`;
    const progressMsg: ChatMessage = {
      id: progressId,
      conversationId: convId,
      sender: 'bot',
      text: `🎬 **AI Director is producing your video!**\n\n• 🧠 Writing multi-character story arc & visual consistency Bible\n• 🎙️ Synthesizing expressive character voices with ElevenLabs\n• 🎥 Generating video clips with Kling AI / Runway ML\n• 🎵 Engineering multi-track audio with 12dB speech ducking\n• ⚙️ Assembling final ${configToGenerate.aspectRatio === '16:9' ? '1920x1080 Landscape' : '1080x1920 Vertical'} MP4 with FFmpeg...\n\n*Rendering may take 30-90 seconds. Please hold on!*`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      language: selectedLanguage.name,
      langCode: selectedLanguage.code
    };

    setMessages((prev) => [...prev, userTriggerMsg, progressMsg]);
    setIsGeneratingVideo(true);

    try {
      const project = await generateFinalVideo(configToGenerate, userProfile.userId, selectedLanguage.name);
      if (project) {
        const finalBotMsg: ChatMessage = {
          id: `msg_bot_${Date.now()}`,
          conversationId: convId,
          sender: 'bot',
          text: project.finalVideoUrl
            ? `🎉 **YOUR VIDEO IS READY!**\n\nYour ${project.videoFormat || '9:16'} AI Video **"${project.story?.title || configToGenerate.ideaSummary}"** has been produced and rendered with real FFmpeg video and ElevenLabs audio!\n\nYou can watch it, download the 1080p MP4, generate a 4K YouTube thumbnail, or copy the YouTube metadata & CapCut blueprint below:`
            : `🎬 **Production Blueprint Ready!**\n\nYour complete story arc, Character Bible, scene visual prompts, audio cues, and YouTube Assistant metadata are ready below:`,
          creatorProject: project,
          isCreator: true,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          language: selectedLanguage.name,
          langCode: selectedLanguage.code
        };

        setMessages((prev) => prev.map((m) => (m.id === progressId ? finalBotMsg : m)));
        saveConversationMessage(userProfile.userId, convId, finalBotMsg).catch(console.warn);
        setActiveVideoConfig(null);
      }
    } catch (err: any) {
      console.error('Failed to generate video:', err);
      const errorMsg: ChatMessage = {
        id: `msg_err_${Date.now()}`,
        conversationId: convId,
        sender: 'bot',
        text: `⚠️ **Video Generation Notice:**\n${err?.message || 'An error occurred during video production. Please check your API keys or try again.'}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        language: selectedLanguage.name,
        langCode: selectedLanguage.code
      };
      setMessages((prev) => prev.map((m) => (m.id === progressId ? errorMsg : m)));
    } finally {
      setIsGeneratingVideo(false);
    }
  };

  return (
    <div className="max-w-[1680px] mx-auto px-2 sm:px-4 py-3 h-[calc(100vh-5.5rem)] flex flex-col md:flex-row gap-3 sm:gap-4" data-lenis-prevent>
      {/* ========================================================
          1. CHATGPT / GEMINI STYLE SIDEBAR (RECENT CHATS)
      ======================================================== */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.aside
            initial={{ opacity: 0, x: -30, width: 0 }}
            animate={{ opacity: 1, x: 0, width: '280px' }}
            exit={{ opacity: 0, x: -30, width: 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            className="shrink-0 flex flex-col bg-slate-900/95 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl backdrop-blur-xl h-full"
            data-lenis-prevent
          >
            {/* Sidebar Top: New Chat Button */}
            <div className="p-3.5 border-b border-slate-800/80 flex items-center gap-2">
              <button
                onClick={handleCreateNewChat}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-teal-400 via-cyan-400 to-emerald-400 hover:from-teal-300 hover:to-emerald-300 text-slate-950 font-black text-xs sm:text-sm shadow-md shadow-teal-500/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <Plus className="w-4 h-4" />
                <span>New Chat</span>
              </button>

              <button
                onClick={() => setIsSidebarOpen(false)}
                title="Collapse sidebar"
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            </div>

            {/* Search Conversations */}
            <div className="px-3 pt-2 pb-1">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search chats..."
                  className="w-full pl-8 pr-2.5 py-1.5 rounded-xl bg-slate-950/70 border border-slate-800 text-[11px] text-slate-200 placeholder-slate-500 focus:outline-none focus:border-teal-500/50 transition-colors"
                />
              </div>
            </div>

            {/* Recent Conversations List */}
            <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5 custom-scrollbar overscroll-contain" data-lenis-prevent>
              <div className="px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 flex items-center justify-between">
                <span>Recent Chats</span>
                <span className="text-[10px] text-teal-400/80 font-mono">({filteredConversations.length})</span>
              </div>

              {isLoadingConversations ? (
                <div className="p-4 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                  <div className="w-3.5 h-3.5 border-2 border-teal-400 border-t-transparent rounded-full animate-spin" />
                  <span>Loading history...</span>
                </div>
              ) : filteredConversations.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-500">
                  {searchQuery ? 'No chats found matching query.' : 'No conversations yet. Start a new chat above!'}
                </div>
              ) : (
                filteredConversations.map((conv) => {
                  const isActive = conv.id === activeConversationId;
                  return (
                    <div
                      key={conv.id}
                      onClick={() => handleSelectConversation(conv.id)}
                      className={`group relative flex items-center justify-between px-3 py-2.5 rounded-2xl cursor-pointer transition-all ${
                        isActive
                          ? 'bg-slate-800 text-white font-bold border border-teal-500/40 shadow-sm'
                          : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0 pr-2">
                        <MessageSquare className={`w-4 h-4 shrink-0 ${isActive ? 'text-teal-400' : 'text-slate-500'}`} />
                        <span className="text-xs truncate">{conv.title || 'Skincare Discussion'}</span>
                      </div>

                      <button
                        onClick={(e) => handleDeleteConversation(e, conv.id)}
                        title="Delete conversation"
                        className="opacity-0 group-hover:opacity-100 p-1 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-opacity shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            {/* Sidebar Footer: User Active Profile Indicator */}
            <div className="p-3 bg-slate-950/60 border-t border-slate-800/80 flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-xl bg-teal-500/20 text-teal-400 flex items-center justify-center font-black text-xs">
                {userProfile.name?.charAt(0) || 'U'}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-slate-200 truncate">{userProfile.name || 'User'}</p>
                <p className="text-[10px] text-slate-500 truncate">{userProfile.skinType || 'Normal'} Skin Profile</p>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* ========================================================
          2. MAIN CHAT AREA (HEADER, MESSAGES, & INPUT)
      ======================================================== */}
      <div className="flex-1 flex flex-col glass-card-luxury rounded-3xl overflow-hidden border border-slate-800 shadow-2xl relative min-w-0">
        {/* Top Header Bar */}
        <div className="px-3 sm:px-5 py-3.5 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between gap-2.5 backdrop-blur-xl shrink-0 z-20">
          <div className="flex items-center gap-2.5 min-w-0">
            {onBack && (
              <button
                type="button"
                id="glowbot-back-button"
                onClick={onBack}
                title="Back to previous page"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700/80 text-xs font-bold transition-all shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-teal-400" />
                <span className="hidden sm:inline">Back</span>
              </button>
            )}

            {!isSidebarOpen && (
              <button
                onClick={() => setIsSidebarOpen(true)}
                title="Open chat history sidebar"
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0"
              >
                <PanelLeft className="w-4 h-4" />
              </button>
            )}

            <div className="relative shrink-0">
              <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-teal-400 via-cyan-400 to-emerald-400 text-slate-950 flex items-center justify-center font-bold shadow-md shadow-teal-500/25">
                <Bot className="w-5 h-5" />
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400 border border-slate-950" />
              </span>
            </div>

            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-black text-white flex items-center gap-1.5 truncate">
                <span>Glowbot</span>
              </h2>
              <p className="text-[10px] text-slate-400 truncate">
                Your friendly AI skincare buddy
              </p>
            </div>
          </div>

          {/* Controls: Language Selector & Voice Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Language Selector Dropdown */}
            <div className="relative" ref={langDropdownRef}>
              <button
                onClick={() => setIsLangDropdownOpen((prev) => !prev)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800/90 hover:bg-slate-800 text-slate-200 border border-slate-700/80 text-xs font-bold transition-all shadow-sm"
                title="Select language"
              >
                <span>{selectedLanguage.flag}</span>
                <span className="hidden sm:inline">{selectedLanguage.nativeName}</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              <AnimatePresence>
                {isLangDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.95 }}
                    className="absolute right-0 mt-2 w-56 max-h-72 overflow-y-auto bg-slate-900 border border-slate-700/90 rounded-2xl shadow-2xl p-1.5 z-50 custom-scrollbar backdrop-blur-2xl"
                  >
                    <div className="px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                      Select Language
                    </div>
                    {LANGUAGES.map((lang) => {
                      const isSelected = lang.code === selectedLanguage.code;
                      return (
                        <button
                          key={lang.code}
                          onClick={() => handleSelectLanguage(lang)}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs transition-colors ${
                            isSelected
                              ? 'bg-teal-500/20 text-teal-300 font-bold'
                              : 'text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span>{lang.flag}</span>
                            <div className="text-left">
                              <p className="font-semibold">{lang.nativeName}</p>
                              <p className="text-[10px] text-slate-500">{lang.name}</p>
                            </div>
                          </div>
                          {isSelected && <Check className="w-3.5 h-3.5 text-teal-400" />}
                        </button>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Voice ON/OFF Toggle Button */}
            <button
              onClick={handleToggleVoice}
              title={voiceEnabled ? 'Voice is ON (Click to mute)' : 'Voice is OFF (Click to speak responses)'}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all shadow-sm border ${
                voiceEnabled
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-emerald-500/10'
                  : 'bg-slate-800 text-slate-400 border-slate-700/80 hover:text-slate-200'
              }`}
            >
              {voiceEnabled ? (
                <>
                  <Volume2 className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
                  <span>Voice: ON</span>
                </>
              ) : (
                <>
                  <VolumeX className="w-3.5 h-3.5 text-slate-500" />
                  <span>Voice: OFF</span>
                </>
              )}
            </button>

            {/* Right Context Panel Toggle (Desktop) */}
            <button
              onClick={() => setIsRightPanelOpen((prev) => !prev)}
              title={isRightPanelOpen ? 'Hide Skin Context' : 'Show Skin Context'}
              className={`hidden xl:flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${
                isRightPanelOpen
                  ? 'bg-teal-500/20 text-teal-300 border-teal-500/40 shadow-sm'
                  : 'bg-slate-800 text-slate-400 border-slate-700/80 hover:text-slate-200'
              }`}
            >
              <Activity className="w-3.5 h-3.5 text-teal-400" />
              <span className="hidden 2xl:inline">{isRightPanelOpen ? 'Context' : 'Context'}</span>
            </button>
          </div>
        </div>

        {/* Speech Notice Toast */}
        {speechNotice && (
          <div className="px-4 py-2 bg-amber-500/15 border-b border-amber-500/30 text-amber-300 text-xs flex items-center gap-2 animate-fadeIn">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{speechNotice}</span>
          </div>
        )}

        {/* Messages Scroll Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 custom-scrollbar overscroll-contain" data-lenis-prevent>
          {messages.map((msg) => {
            const isUser = msg.sender === 'user';
            const isSpeaking = speakingMsgId === msg.id;

            return (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                {!isUser && (
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-teal-400 to-emerald-400 text-slate-950 flex items-center justify-center font-bold shrink-0 mt-0.5 shadow-md shadow-teal-500/20">
                    <Sparkles className="w-4 h-4" />
                  </div>
                )}

                <div className={`max-w-[85%] sm:max-w-[75%] space-y-1.5`}>
                  <div
                    className={`p-4 rounded-3xl text-xs sm:text-sm leading-relaxed shadow-lg ${
                      isUser
                        ? 'bg-gradient-to-r from-teal-500 to-emerald-500 text-slate-950 font-medium rounded-tr-sm shadow-teal-500/20'
                        : 'bg-slate-900/90 text-slate-100 border border-slate-800 rounded-tl-sm backdrop-blur-md'
                    }`}
                  >
                    {/* User Attached Image Thumbnail */}
                    {msg.imageUrl && (
                      <div className="mb-2 relative group overflow-hidden rounded-2xl border border-teal-500/30 max-w-[240px]">
                        <img
                          src={msg.imageUrl}
                          alt="User uploaded attachment"
                          className="w-full h-auto object-cover max-h-48 cursor-pointer transition-transform duration-200 group-hover:scale-105"
                          onClick={() => setSelectedPreviewImage(msg.imageUrl || null)}
                        />
                        <div
                          className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer"
                          onClick={() => setSelectedPreviewImage(msg.imageUrl || null)}
                        >
                          <span className="text-white text-xs font-semibold flex items-center gap-1 bg-slate-900/80 px-2.5 py-1 rounded-full border border-white/20">
                            <Eye className="w-3.5 h-3.5" /> View
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Render message with clean formatting (no raw # headers, HTML escaped) */}
                    <div className="whitespace-pre-wrap font-sans space-y-1.5">
                      {msg.text
                        .replace(/^#{1,6}\s+/gm, '') // Cleanly strip raw markdown # headers
                        .split('\n\n')
                        .map((paragraph, pIdx) => {
                          const escaped = paragraph
                            .replace(/&/g, '&amp;')
                            .replace(/</g, '&lt;')
                            .replace(/>/g, '&gt;');
                          const formattedText = escaped
                            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                            .replace(/^\*\s+/gm, '• ');
                          return (
                            <p
                              key={pIdx}
                              dangerouslySetInnerHTML={{ __html: formattedText }}
                              className="leading-relaxed"
                            />
                          );
                        })}
                    </div>

                    {/* Glowbot Generated Visual Image */}
                    {msg.generatedImage && (
                      <div className="mt-3 overflow-hidden rounded-2xl border border-cyan-500/40 bg-slate-950/80 shadow-xl max-w-sm">
                        <div className="relative group">
                          <img
                            src={msg.generatedImage}
                            alt="Glowbot generated visual"
                            className="w-full h-auto object-cover max-h-72 cursor-pointer transition-transform duration-200 group-hover:scale-[1.02]"
                            onClick={() => setSelectedPreviewImage(msg.generatedImage || null)}
                          />
                          <div
                            className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 cursor-pointer"
                            onClick={() => setSelectedPreviewImage(msg.generatedImage || null)}
                          >
                            <span className="text-white text-xs font-semibold flex items-center gap-1.5 bg-slate-900/90 px-3 py-1.5 rounded-full border border-white/20 shadow-lg">
                              <Eye className="w-3.5 h-3.5" /> Full Size
                            </span>
                          </div>
                        </div>
                        <div className="p-2.5 bg-slate-900/90 flex items-center justify-between border-t border-slate-800">
                          <span className="text-[11px] font-semibold text-cyan-300 flex items-center gap-1">
                            <Sparkles className="w-3.5 h-3.5 text-cyan-400" /> Glowbot Visual
                          </span>
                          <a
                            href={msg.generatedImage}
                            download="glowbot-visual.png"
                            className="px-2.5 py-1 rounded-lg bg-teal-500/20 hover:bg-teal-500/30 text-teal-300 border border-teal-500/40 text-xs font-bold flex items-center gap-1 transition-colors"
                          >
                            <Download className="w-3 h-3" /> Download
                          </a>
                        </div>
                      </div>
                    )}

                    {/* Glowbot Dynamic Video Blueprint Card */}
                    {msg.videoConfig && (
                      <div className="w-full mt-3">
                        <DynamicVideoConfigCard
                          config={msg.videoConfig}
                          onGenerate={(finalConfig) => handleGenerateVideoFromConfig(finalConfig)}
                          onUpdateConfig={(updated) => setActiveVideoConfig(updated)}
                          onConversationalEdit={(editPrompt) => handleSend(editPrompt)}
                        />
                      </div>
                    )}

                    {/* Inspire Me Video Ideas Carousel/Grid */}
                    {msg.videoIdeas && msg.videoIdeas.length > 0 && (
                      <div className="mt-3 space-y-2">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-teal-400 uppercase tracking-wider">
                          <Sparkles className="w-3.5 h-3.5" /> Tap any concept to customize and generate:
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {msg.videoIdeas.map((idea, iIdx) => (
                            <button
                              key={iIdx}
                              onClick={() => handleSend(idea.prompt)}
                              className="text-left p-3 rounded-2xl bg-slate-950/80 hover:bg-slate-900 border border-slate-800 hover:border-teal-500/50 transition-all group shadow-sm hover:scale-[1.01]"
                            >
                              <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 mb-1">
                                <span className="text-teal-400 font-bold uppercase">{idea.category}</span>
                                <span>{idea.duration}s • {idea.suggestedFormat}</span>
                              </div>
                              <p className="text-xs text-white font-semibold group-hover:text-teal-300 transition-colors line-clamp-2">
                                {idea.prompt}
                              </p>
                              <span className="text-[10px] text-amber-300/90 italic mt-1 block">
                                Hook: &ldquo;{idea.hook}&rdquo;
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Glowbot Creator Mode Video Production Card */}
                    {msg.creatorProject && (
                      <div className="w-full">
                        <ChatCreatorCard
                          project={msg.creatorProject}
                          userId={userProfile.userId}
                          onRegenerate={(promptToRerun) => handleSend(promptToRerun)}
                          onRegenerateScene={(sceneNum) =>
                            handleSend(`Regenerate scene ${sceneNum} for "${msg.creatorProject?.story?.title}": ${msg.creatorProject?.prompt}`)
                          }
                        />
                      </div>
                    )}
                  </div>

                  {/* Message Meta: Timestamp & TTS Speaker */}
                  <div
                    className={`flex items-center gap-2 text-[10px] text-slate-500 ${
                      isUser ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    <span>{msg.timestamp}</span>

                    {!isUser && (
                      <button
                        type="button"
                        onClick={() => {
                          if (isSpeaking) {
                            stopSpeaking();
                          } else {
                            handleSpeakText(msg.id, msg.text);
                          }
                        }}
                        title={isSpeaking ? 'Stop speaking' : 'Read aloud'}
                        className={`px-2 py-1 rounded-lg transition-all flex items-center gap-1.5 border text-xs font-medium ${
                          isSpeaking
                            ? 'text-rose-400 bg-rose-500/15 border-rose-500/40 shadow-sm shadow-rose-500/20 hover:bg-rose-500/25'
                            : 'text-slate-400 border-slate-700/60 hover:text-teal-300 hover:border-teal-500/40 hover:bg-slate-800'
                        }`}
                      >
                        {isSpeaking ? (
                          <>
                            <Square className="w-3 h-3 text-rose-400 fill-rose-400 animate-pulse" />
                            <span className="text-[11px] text-rose-300 font-semibold">Stop</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3.5 h-3.5 text-teal-400" />
                            <span className="text-[11px]">Speak again</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>

                {isUser && (
                  <div className="w-8 h-8 rounded-xl bg-slate-800 border border-slate-700 text-slate-300 flex items-center justify-center font-bold shrink-0 mt-0.5">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </motion.div>
            );
          })}

          {/* Typing Indicator when AI is generating */}
          {isThinking && (
            <div className="flex gap-3 justify-start items-center">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-teal-400 to-emerald-400 text-slate-950 flex items-center justify-center font-bold shrink-0">
                <Sparkles className="w-4 h-4 animate-spin" />
              </div>
              <div className="px-4 py-3 bg-slate-900 border border-slate-800 rounded-3xl rounded-tl-sm flex items-center gap-2">
                <TypingIndicator />
                <span className="text-xs text-slate-400">
                  Glowbot is thinking in {selectedLanguage.nativeName}...
                </span>
              </div>
            </div>
          )}

          <div ref={chatBottomRef} />
        </div>

        {/* Quick Suggestion Pills Customized to Selected Language */}
        <div className="px-3 sm:px-4 py-2 border-t border-slate-800/80 bg-slate-950/40 shrink-0">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
            <button
              onClick={() => handleSend(selectedLanguage.quickPills.previousData)}
              disabled={isThinking}
              className="whitespace-nowrap px-3 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/90 text-teal-300 border border-teal-500/30 text-xs font-semibold transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 flex items-center gap-1.5 shadow-sm shrink-0"
            >
              <span>{selectedLanguage.quickPills.previousData}</span>
            </button>

            <button
              onClick={() => handleSend(selectedLanguage.quickPills.compareScans)}
              disabled={isThinking}
              className="whitespace-nowrap px-3 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/90 text-emerald-300 border border-emerald-500/30 text-xs font-semibold transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 flex items-center gap-1.5 shadow-sm shrink-0"
            >
              <span>{selectedLanguage.quickPills.compareScans}</span>
            </button>

            <button
              onClick={() => handleSend(selectedLanguage.quickPills.routine)}
              disabled={isThinking}
              className="whitespace-nowrap px-3 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/90 text-cyan-300 border border-cyan-500/30 text-xs font-semibold transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 flex items-center gap-1.5 shadow-sm shrink-0"
            >
              <span>{selectedLanguage.quickPills.routine}</span>
            </button>

            <button
              onClick={() => handleSend(selectedLanguage.quickPills.diet)}
              disabled={isThinking}
              className="whitespace-nowrap px-3 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/90 text-amber-300 border border-amber-500/30 text-xs font-semibold transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 flex items-center gap-1.5 shadow-sm shrink-0"
            >
              <span>{selectedLanguage.quickPills.diet}</span>
            </button>

            {/* Master Action Pills */}
            <button
              onClick={() => handleSend("Explain my latest scan results in detail")}
              disabled={isThinking}
              className="whitespace-nowrap px-3 py-1.5 rounded-xl bg-teal-950/60 hover:bg-teal-900/80 text-teal-300 border border-teal-500/40 text-xs font-bold transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 flex items-center gap-1.5 shadow-sm shrink-0"
            >
              <Zap className="w-3.5 h-3.5 text-teal-400" />
              <span>MY LATEST SCAN</span>
            </button>

            <button
              onClick={() => handleSend("Show my skin history summary and progress")}
              disabled={isThinking}
              className="whitespace-nowrap px-3 py-1.5 rounded-xl bg-emerald-950/60 hover:bg-emerald-900/80 text-emerald-300 border border-emerald-500/40 text-xs font-bold transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 flex items-center gap-1.5 shadow-sm shrink-0"
            >
              <History className="w-3.5 h-3.5 text-emerald-400" />
              <span>MY SKIN HISTORY</span>
            </button>

            <button
              onClick={() => handleSend("What skincare products have I ordered or are recommended for me?")}
              disabled={isThinking}
              className="whitespace-nowrap px-3 py-1.5 rounded-xl bg-amber-950/60 hover:bg-amber-900/80 text-amber-300 border border-amber-500/40 text-xs font-bold transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 flex items-center gap-1.5 shadow-sm shrink-0"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-amber-400" />
              <span>MY ORDERS</span>
            </button>

            <button
              onClick={() => handleSend("Explain my current clinical skin analysis report")}
              disabled={isThinking}
              className="whitespace-nowrap px-3 py-1.5 rounded-xl bg-cyan-950/60 hover:bg-cyan-900/80 text-cyan-300 border border-cyan-500/40 text-xs font-bold transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 flex items-center gap-1.5 shadow-sm shrink-0"
            >
              <FileText className="w-3.5 h-3.5 text-cyan-400" />
              <span>EXPLAIN MY REPORT</span>
            </button>

            <button
              onClick={() => handleSend("How is my glow journey progressing based on all my scans?")}
              disabled={isThinking}
              className="whitespace-nowrap px-3 py-1.5 rounded-xl bg-indigo-950/60 hover:bg-indigo-900/80 text-indigo-300 border border-indigo-500/40 text-xs font-bold transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 flex items-center gap-1.5 shadow-sm shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              <span>MY GLOW JOURNEY</span>
            </button>

            {/* Inspire Me Video Ideas Pill */}
            <button
              onClick={() => handleSend("Inspire me with video ideas")}
              disabled={isThinking}
              className="whitespace-nowrap px-3 py-1.5 rounded-xl bg-amber-950/40 hover:bg-amber-900/50 text-amber-300 border border-amber-500/30 text-xs font-bold transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 flex items-center gap-1.5 shadow-sm shrink-0"
              title="Get 10 fresh viral video concepts"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>💡 Inspire Me with Video Ideas</span>
            </button>

            {/* In-Chat Creator Mode Sample Pills */}
            <button
              onClick={() => handleSend("Create a funny 60 second YouTube Short about a cat and dog stealing pizza.")}
              disabled={isThinking}
              className="whitespace-nowrap px-3 py-1.5 rounded-xl bg-purple-950/40 hover:bg-purple-900/50 text-purple-300 border border-purple-500/30 text-xs font-bold transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 flex items-center gap-1.5 shadow-sm shrink-0"
              title="Generate a funny YouTube Short about a cat and dog stealing pizza"
            >
              <Sparkles className="w-3.5 h-3.5 text-purple-400" />
              <span>🎬 Cat & Dog Pizza Short</span>
            </button>

            <button
              onClick={() => handleSend("Create a funny 60-second YouTube Short about a golden retriever named Max who dreams of becoming a famous chef. Make it realistic, cinematic, emotional and funny. Give Max a cute character voice and a natural human narrator. Add dialogue, sound effects, captions and YouTube metadata.")}
              disabled={isThinking}
              className="whitespace-nowrap px-3 py-1.5 rounded-xl bg-teal-950/40 hover:bg-teal-900/50 text-teal-300 border border-teal-500/30 text-xs font-bold transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 flex items-center gap-1.5 shadow-sm shrink-0"
              title="Generate a funny YouTube Short about Chef Max the Golden Retriever"
            >
              <Clapperboard className="w-3.5 h-3.5 text-teal-400" />
              <span>🎬 Dog Chef Short</span>
            </button>
          </div>
        </div>

        {/* Speech / Listening notice banner */}
        {speechNotice && (
          <div className="px-4 py-2 bg-slate-900/95 border-t border-slate-800 flex items-center justify-between text-xs text-teal-300 animate-fadeIn">
            <span className="flex items-center gap-2">
              <Sparkle className="w-3.5 h-3.5 text-teal-400 animate-spin" />
              {speechNotice}
            </span>
            <button
              type="button"
              onClick={() => setSpeechNotice(null)}
              className="text-slate-500 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Attached Photo Preview Strip */}
        {attachedImage && (
          <div className="px-4 pt-2.5 pb-2 bg-slate-900 border-t border-slate-800 flex items-center gap-3">
            <div className="relative inline-block rounded-xl overflow-hidden border-2 border-teal-400/80 shadow-md">
              <img
                src={attachedImage}
                alt="Attachment preview"
                className="w-12 h-12 object-cover"
              />
              <button
                type="button"
                onClick={() => setAttachedImage(null)}
                title="Remove attached photo"
                className="absolute -top-1 -right-1 bg-rose-500 text-white rounded-full p-0.5 hover:bg-rose-600 shadow transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="text-xs text-slate-300 flex-1">
              <span className="font-semibold text-teal-400 flex items-center gap-1">
                <ImageIcon className="w-3.5 h-3.5" /> Photo attached
              </span>
              <span className="text-[11px] text-slate-400 block">
                Ask Glowbot about your skin, acne, or routine with this photo!
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSelectedPreviewImage(attachedImage)}
              title="Preview photo"
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 text-xs flex items-center gap-1 font-medium"
            >
              <Eye className="w-3.5 h-3.5" /> Preview
            </button>
          </div>
        )}

        {/* Input Bar with Attachment, Mic & Send Controls */}
        <div className="p-3 sm:p-4 bg-slate-900 border-t border-slate-800 shrink-0">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2"
          >
            {/* Attachment Button & Popover */}
            <div className="relative" ref={attachMenuRef}>
              <button
                type="button"
                onClick={() => setIsAttachMenuOpen((prev) => !prev)}
                disabled={isThinking}
                title="Attach skin photo or take a picture"
                className={`p-3 rounded-2xl font-bold transition-all shrink-0 flex items-center justify-center border ${
                  attachedImage
                    ? 'bg-teal-500/20 text-teal-300 border-teal-500/50 shadow-md'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
                }`}
              >
                <Paperclip className="w-5 h-5" />
              </button>

              {isAttachMenuOpen && (
                <div className="absolute bottom-full left-0 mb-2 w-44 bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl p-1.5 z-30 space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAttachMenuOpen(false);
                      fileInputRef.current?.click();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-200 hover:text-white hover:bg-slate-800 rounded-xl transition-colors text-left"
                  >
                    <ImageIcon className="w-4 h-4 text-teal-400" />
                    <span>Upload Photo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openCamera('user')}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-200 hover:text-white hover:bg-slate-800 rounded-xl transition-colors text-left"
                  >
                    <Camera className="w-4 h-4 text-emerald-400" />
                    <span>Take Photo</span>
                  </button>
                </div>
              )}
            </div>

            {/* Hidden File Input for Attachments */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              className="hidden"
            />

            {/* Speech-To-Text Microphone Button */}
            <button
              type="button"
              onClick={isListening ? stopListening : startListening}
              disabled={isThinking}
              title={isListening ? 'Stop listening' : `Speak in ${selectedLanguage.nativeName}`}
              className={`p-3 rounded-2xl font-bold transition-all shrink-0 flex items-center justify-center border ${
                isListening
                  ? 'bg-rose-500 text-white border-rose-400 shadow-lg shadow-rose-500/40 animate-pulse'
                  : 'bg-slate-800 hover:bg-slate-700 text-teal-400 border-slate-700'
              }`}
            >
              {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>

            {/* Input Text Box */}
            <input
              type="text"
              value={inputQuestion}
              onChange={(e) => setInputQuestion(e.target.value)}
              placeholder={
                isListening
                  ? 'Listening... speak now'
                  : attachedImage
                  ? 'Ask Glowbot about this photo, or hit Send...'
                  : `Ask Glowbot anything in ${selectedLanguage.nativeName}...`
              }
              disabled={isThinking}
              className="flex-1 px-4 py-3.5 rounded-2xl bg-slate-950 border border-slate-800 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500 text-xs sm:text-sm shadow-inner"
            />

            {/* Submit Send Button */}
            <button
              type="submit"
              disabled={isThinking}
              className="px-5 py-3.5 rounded-2xl bg-gradient-to-r from-teal-400 to-emerald-400 hover:from-teal-300 hover:to-emerald-300 text-slate-950 font-bold text-xs sm:text-sm flex items-center gap-2 shadow-lg shadow-teal-500/20 transition-all disabled:opacity-40"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>
        </div>
      </div>

      {/* ========================================================
          3. RIGHT DIAGNOSTIC INTELLIGENCE & TELEMETRY PANEL
      ======================================================== */}
      <AnimatePresence>
        {isRightPanelOpen && (
          <motion.aside
            initial={{ opacity: 0, x: 30, width: 0 }}
            animate={{ opacity: 1, x: 0, width: '310px' }}
            exit={{ opacity: 0, x: 30, width: 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            className="shrink-0 hidden xl:flex flex-col bg-slate-900/95 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl backdrop-blur-xl h-full"
            data-lenis-prevent
          >
            {/* Header */}
            <div className="p-3.5 border-b border-slate-800/80 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-teal-400" />
                <span className="text-xs font-black text-white tracking-wider uppercase">Skin Context</span>
              </div>
              <button
                onClick={() => setIsRightPanelOpen(false)}
                title="Collapse context panel"
                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <PanelRightClose className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Context Body */}
            <div className="flex-1 overflow-y-auto p-3.5 space-y-4 custom-scrollbar overscroll-contain" data-lenis-prevent>
              {/* Active Scan Telemetry Card */}
              {currentAnalysis ? (
                <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-teal-500/30 space-y-3 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-teal-400">
                      Active Scan Data
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-teal-500/20 text-teal-300 text-[10px] font-bold border border-teal-500/40">
                      {currentAnalysis.skinType || 'Normal'}
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between">
                    <div>
                      <p className="text-[10px] text-slate-400 uppercase font-medium">Health Score</p>
                      <p className="text-2xl font-black text-white">{currentAnalysis.overallScore ?? 85}<span className="text-xs text-slate-500">/100</span></p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-slate-400 uppercase font-medium">Confidence</p>
                      <p className="text-xs font-mono font-bold text-emerald-400">{currentAnalysis.confidence ?? 90}% AI Match</p>
                    </div>
                  </div>

                  {/* Primary Conditions */}
                  {currentAnalysis.conditions && currentAnalysis.conditions.length > 0 && (
                    <div className="space-y-1.5 pt-1 border-t border-slate-800/80">
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Detected Concerns</p>
                      <div className="flex flex-wrap gap-1">
                        {currentAnalysis.conditions.slice(0, 3).map((c, i) => (
                          <span
                            key={i}
                            className="px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-700/80 text-[10px] text-slate-300 font-medium"
                          >
                            {c.name} ({c.severity})
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-slate-950/50 border border-slate-800/80 text-center space-y-2.5">
                  <ShieldCheck className="w-6 h-6 text-slate-500 mx-auto" />
                  <div>
                    <p className="text-xs font-bold text-slate-300">No Scan Loaded</p>
                    <p className="text-[11px] text-slate-500 leading-relaxed mt-0.5">
                      Run a multi-spectral face scan to inject live biometric data into Glowbot.
                    </p>
                  </div>
                  {onStartScan && (
                    <button
                      onClick={onStartScan}
                      className="w-full py-2 rounded-xl bg-teal-500/20 hover:bg-teal-500/30 text-teal-300 border border-teal-500/40 text-xs font-bold transition-all"
                    >
                      Launch Scanner
                    </button>
                  )}
                </div>
              )}

              {/* Quick Diagnostic Actions */}
              <div className="space-y-2">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 px-1">
                  Diagnostic Queries
                </p>
                <div className="space-y-1.5">
                  <button
                    onClick={() => handleSend("Explain my latest scan results in detail")}
                    disabled={isThinking}
                    className="w-full text-left px-3 py-2 rounded-xl bg-slate-800/60 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/60 text-xs transition-colors flex items-center justify-between group disabled:opacity-50"
                  >
                    <span>📊 Explain my report</span>
                    <Sparkle className="w-3 h-3 text-teal-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </button>
                  <button
                    onClick={() => handleSend("Show my skin history summary and progress")}
                    disabled={isThinking}
                    className="w-full text-left px-3 py-2 rounded-xl bg-slate-800/60 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/60 text-xs transition-colors flex items-center justify-between group disabled:opacity-50"
                  >
                    <span>📈 Has my skin improved?</span>
                    <Sparkle className="w-3 h-3 text-teal-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </button>
                  <button
                    onClick={() => handleSend("Daily AM/PM routine for my skin")}
                    disabled={isThinking}
                    className="w-full text-left px-3 py-2 rounded-xl bg-slate-800/60 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/60 text-xs transition-colors flex items-center justify-between group disabled:opacity-50"
                  >
                    <span>🧴 Daily AM/PM routine</span>
                    <Sparkle className="w-3 h-3 text-teal-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </button>
                  <button
                    onClick={() => handleSend("Fruit diet for radiant skin")}
                    disabled={isThinking}
                    className="w-full text-left px-3 py-2 rounded-xl bg-slate-800/60 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/60 text-xs transition-colors flex items-center justify-between group disabled:opacity-50"
                  >
                    <span>🍎 Fruit diet for glow</span>
                    <Sparkle className="w-3 h-3 text-teal-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </button>
                  <button
                    onClick={() => handleSend("What skincare products have I ordered or are recommended for me?")}
                    disabled={isThinking}
                    className="w-full text-left px-3 py-2 rounded-xl bg-slate-800/60 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/60 text-xs transition-colors flex items-center justify-between group disabled:opacity-50"
                  >
                    <span>🛍️ My recommended products</span>
                    <Sparkle className="w-3 h-3 text-teal-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </button>
                </div>
              </div>

              {/* Fast Clinical Navigation Shortcuts */}
              <div className="space-y-2 pt-2 border-t border-slate-800/80">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 px-1">
                  Quick Navigation
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    onClick={() => onNavigateTab?.('report')}
                    className="p-2.5 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-800 text-left transition-colors group"
                  >
                    <FileText className="w-4 h-4 text-cyan-400 mb-1" />
                    <p className="text-[11px] font-bold text-slate-200 group-hover:text-white">Full Report</p>
                  </button>
                  <button
                    onClick={() => onNavigateTab?.('history')}
                    className="p-2.5 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-800 text-left transition-colors group"
                  >
                    <History className="w-4 h-4 text-emerald-400 mb-1" />
                    <p className="text-[11px] font-bold text-slate-200 group-hover:text-white">Scan History</p>
                  </button>
                  <button
                    onClick={() => onOpenShop ? onOpenShop() : onNavigateTab?.('shop')}
                    className="p-2.5 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-800 text-left transition-colors group"
                  >
                    <ShoppingBag className="w-4 h-4 text-amber-400 mb-1" />
                    <p className="text-[11px] font-bold text-slate-200 group-hover:text-white">Glow Shop</p>
                  </button>
                  <button
                    onClick={() => onStartScan ? onStartScan() : onNavigateTab?.('scan')}
                    className="p-2.5 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-800 text-left transition-colors group"
                  >
                    <Camera className="w-4 h-4 text-teal-400 mb-1" />
                    <p className="text-[11px] font-bold text-slate-200 group-hover:text-white">New Scan</p>
                  </button>
                </div>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* ========================================================
          4. CAMERA MODAL (Requested ONLY when Camera is clicked)
      ======================================================== */}
      {isCameraOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl overflow-hidden max-w-md w-full shadow-2xl relative">
            <div className="p-4 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Camera className="w-5 h-5 text-teal-400" />
                <span className="text-sm font-bold text-white">Capture Skin Photo</span>
              </div>
              <button
                type="button"
                onClick={closeCamera}
                className="p-1 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative bg-black aspect-square flex items-center justify-center overflow-hidden">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 pointer-events-none border-2 border-dashed border-teal-400/40 m-8 rounded-3xl" />
            </div>

            <div className="p-4 bg-slate-950/90 border-t border-slate-800 flex items-center justify-around">
              <button
                type="button"
                onClick={flipCamera}
                title="Switch camera"
                className="p-3 rounded-2xl bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition-colors"
              >
                <RefreshCw className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={capturePhoto}
                title="Take photo"
                className="px-6 py-3 rounded-2xl bg-gradient-to-r from-teal-400 to-emerald-400 hover:from-teal-300 hover:to-emerald-300 text-slate-950 font-bold flex items-center gap-2 shadow-lg shadow-teal-500/25 transition-transform active:scale-95"
              >
                <Camera className="w-5 h-5" />
                <span>Snap Photo</span>
              </button>

              <button
                type="button"
                onClick={closeCamera}
                className="p-3 rounded-2xl bg-slate-800 text-slate-400 hover:text-rose-400 hover:bg-slate-700 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          4. LIGHTBOX MODAL (For previewing full-resolution images)
      ======================================================== */}
      {selectedPreviewImage && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 cursor-pointer"
          onClick={() => setSelectedPreviewImage(null)}
        >
          <div
            className="relative max-w-2xl w-full max-h-[85vh] flex flex-col items-center cursor-default"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full flex items-center justify-between pb-3">
              <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-teal-400" /> Photo Viewer
              </span>
              <div className="flex items-center gap-2">
                <a
                  href={selectedPreviewImage}
                  download="glowbot-photo.png"
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-teal-300 border border-teal-500/40 text-xs font-bold flex items-center gap-1.5 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" /> Download
                </a>
                <button
                  type="button"
                  onClick={() => setSelectedPreviewImage(null)}
                  className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="rounded-2xl overflow-hidden border border-slate-700 bg-slate-950 max-h-[75vh] shadow-2xl flex items-center justify-center">
              <img
                src={selectedPreviewImage}
                alt="Enlarged view"
                className="max-h-[75vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SkincareChatbot;
