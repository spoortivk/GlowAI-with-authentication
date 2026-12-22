export type SkinType = 'Dry' | 'Oily' | 'Normal' | 'Combination' | 'Sensitive' | 'Unknown';

export type FacialRegion = 'Forehead' | 'Left Cheek' | 'Right Cheek' | 'Nose' | 'Chin';

export interface DetailedZoneResult {
  region: string;
  blemishesCount: number;
  scarsCount?: number;
  oiliness?: 'Low' | 'Balanced' | 'Moderate' | 'High';
  linkedSystem: string;
  severity: 'NONE' | 'MILD' | 'MODERATE' | 'SEVERE';
  description: string;
  possibleCauses: string[];
  recommendations: string[];
}


export interface RegionAnalysis {
  region: FacialRegion;
  acneDetected: boolean;
  finding: string;
  severity: 'None' | 'Mild' | 'Moderate' | 'Severe';
  contributingFactors: string[];
}

export interface RecommendedDietItem {
  id: string;
  name: string;
  category: 'fruit' | 'diet';
  price: number;
  currency?: string;
  rating?: number;
  ratingCount?: string;
  description: string;
  skinBenefits: string;
  imageUrl?: string;
}

export interface RecommendedProductItem {
  id: string;
  name: string;
  brand?: string;
  category: 'product' | 'lip';
  price: number;
  currency?: string;
  rating?: number;
  ratingCount?: string;
  description: string;
  skinBenefits: string;
  imageUrl?: string;
}

export interface SkinQuestionnaireAnswers {
  sleepHours: string;     // Q1
  waterIntake: string;    // Q2
  stressLevel: string;    // Q3
  spfUsage: string;       // Q4
  dietHabit: string;      // Q5
  sensitivity: string;    // Q6
}

export interface SkinAnalysisResult {
  id?: string;
  userId: string;
  userName: string;
  date: string; // ISO string
  overallScore?: number; // 0 - 100 Overall Skin Score
  skinType: SkinType;
  skinCondition: string;
  summaryText?: string;
  executiveSummary?: string[];
  acneDetected: boolean;
  pimpleCount: number; // Exact count of pimples/spots detected
  pimpleLocations: string[]; // Detailed location strings (e.g., "Chin - 1 Benign Spot", "Forehead - 1 Red Blemish")
  acneRegions: FacialRegion[];
  scarsDetected?: boolean; // Post-inflammatory hyperpigmentation (PIH/PIE) and acne marks
  scarCount?: number; // Exact count of post-acne scars and dark marks
  scarLocations?: string[]; // Detailed scar location strings
  scarsSeverity?: 'None' | 'Mild' | 'Moderate' | 'Severe';
  oilinessLevel?: 'Low' | 'Balanced' | 'Moderate' | 'High' | 'Very High';
  sebumDistribution?: {
    tZone: 'Low' | 'Balanced' | 'High' | 'Excessive';
    uZone: 'Dry' | 'Balanced' | 'Oily';
  };
  darkCirclesDetected?: boolean; // Dark circles prediction
  darkCirclesSeverity?: 'None' | 'Mild' | 'Moderate' | 'Noticeable';
  darkCirclesDescription?: string;
  darkCirclesLocations?: string[];
  regionalFindings: Record<FacialRegion, RegionAnalysis>;
  detailedZones?: Record<string, DetailedZoneResult>;
  morningRoutine?: string[];
  eveningRoutine?: string[];
  confidence: number; // 0 - 100 Overall Diagnostic Confidence
  skinTypeConfidence?: number; // 0 - 100 Specific Skin-Type Confidence
  skinTypeEvidence?: string[]; // Evidence basis (e.g., "T-Zone to Cheek Sebum contrast: 1.4x", "Multi-frame sheen consistency")
  skinTypeScores?: { dry: number; normal: number; combination: number; oily: number; sensitive?: number };
  frameQualitySummary?: {
    sharpness: number;
    brightness: number;
    centeringScore: number;
    analyzedFramesCount: number;
    status: 'Optimal' | 'Acceptable' | 'Suboptimal';
  };
  lowConfidenceWarning: boolean;
  explanation: string;
  contributingFactors: string[];
  skincareSuggestions: string[];
  lifestyleSuggestions: string[];
  recommendedFruits?: RecommendedDietItem[];
  recommendedProducts?: RecommendedProductItem[];
  capturedFramesCount: number;
  capturedFrame?: string;
  questionnaireAnswers?: SkinQuestionnaireAnswers;
  moisture?: number; // 0 - 100% epidermal moisture barrier
  redness?: number; // 0 - 100% vascular erythema level
  radiance?: number; // 0 - 100 clinical radiance score
  barrierHealth?: 'Fortified' | 'Balanced' | 'Sensitive' | 'Compromised';
  blackheadCount?: number; // Count of open follicular comedones
  whiteheadCount?: number; // Count of closed comedones
  pigmentation?: number; // 0 - 100% tone uniformity / melanin dispersion
  pores?: number; // 0 - 100% pore refinement score
  wrinkles?: number; // 0 - 100% surface smoothness / fine line score
  biomarkers?: OpticalBiomarkers;
  disclaimer: string;
}

export interface BiomarkerValue {
  value: number;
  label: string;
}

export interface OpticalBiomarkers {
  moistureBarrier?: BiomarkerValue;
  vascularErythema?: BiomarkerValue;
  porphyrinBacteria?: BiomarkerValue;
  melaninSunDefense?: BiomarkerValue;
  epidermalIntegrity?: BiomarkerValue;
}

export interface ShopItem {
  id: string;
  name: string;
  brand?: string;
  category: 'fruit' | 'skincare' | 'lip';
  price: number;
  currency?: string;
  rating?: number;
  ratingCount?: string;
  description: string;
  skinBenefits: string;
  badge?: string;
  iconName?: string;
  image?: string;
  images?: string[];
}

export interface CartItem {
  product: ShopItem;
  quantity: number;
}

export interface OnboardingQuestionnaireAnswers {
  skinType: 'Oily' | 'Dry' | 'Normal' | 'Combination' | 'Sensitive' | 'Not Sure';
  mainConcern: 'Acne' | 'Pimples' | 'Dark Spots' | 'Pigmentation' | 'Dullness' | 'None';
  drynessFrequency: 'Never' | 'Sometimes' | 'Often' | 'Always';
  waterIntake: 'Less than 1 litre' | '1–2 litres' | '2–3 litres' | 'More than 3 litres';
  skincareGoal: 'Clear Skin' | 'Hydration' | 'Glow' | 'Acne Control' | 'Even Skin Tone';
  completedAt?: string;
}

export interface UserProfile {
  userId: string;
  name: string;           // 1. Name
  email?: string;          // Registered / preferred email for automatic report delivery
  phoneNumber?: string;    // Registered contact number
  age?: number;            // 2. Age
  occupation?: string;     // 3. Occupation / Role (e.g. Student)
  primaryConcern?: string; // 4. Primary Skin Concern
  skinType?: SkinType;     // 5. Self-Reported Skin Type
  onboardingCompleted?: boolean;
  onboardingQuestionnaire?: OnboardingQuestionnaireAnswers;
  privacyConsentAccepted?: boolean;
  privacyConsentAt?: string;
  createdAt?: string;
  updatedAt?: string;
  lastLoginAt?: string;
}

export interface ChatConversation {
  id: string;
  userId: string;
  title: string;
  language?: string; // e.g. 'Kannada', 'Hindi', 'English'
  languageCode?: string; // e.g. 'kn-IN', 'hi-IN', 'en-US'
  createdAt: string;
  updatedAt: string;
  lastMessage?: string;
  messageCount?: number;
}

export interface ChatMessage {
  id: string;
  conversationId?: string;
  sender: 'user' | 'bot' | 'assistant';
  text: string;
  message?: string; // Compatibility alias
  timestamp: string;
  createdAt?: number;
  language?: string;
  langCode?: string;
  referencedScanId?: string;
  voiceSpoken?: boolean;
  imageUrl?: string;
  generatedImage?: string;
  creatorProject?: CreatorProject;
  videoConfig?: VideoGenerationConfig;
  videoIdeas?: Array<{ category: string; prompt: string; hook: string; suggestedFormat: string; duration: number }>;
  isCreator?: boolean;
}

export interface OrderItem {
  productId: string;
  name: string;
  brand?: string;
  price: number;
  quantity: number;
  image?: string;
}

export interface Order {
  id: string;
  userId: string;
  userName: string;
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  totalPrice: number;
  currency: string;
  status: 'Confirmed' | 'Dispatched' | 'Delivered';
  createdAt: string;
  deliveryEstimate: string;
}

export interface SendSkinReportRequest {
  email: string;
  report: SkinAnalysisResult;
  userName?: string;
  scanId?: string;
}

export interface SendSkinReportResponse {
  success: boolean;
  message: string;
  sentTo?: string;
  isConfigured?: boolean;
  previewUrl?: string;
}

// ==========================================
// Glowbot Creator Studio Models & Interfaces
// ==========================================

export type VoiceCategory = 'human' | 'character';

export interface VoiceOption {
  id: string;
  name: string;
  category: VoiceCategory;
  characterType: string;
  genderOrStyle: string;
  mood: string;
  energyLevel: 'Low' | 'Medium' | 'High' | 'Extremely High';
  language: string;
  description: string;
  sampleLine: string;
  elevenLabsVoiceId?: string;
  webSpeechPitch: number;
  webSpeechRate: number;
  animalSoundCue?: string;
}

export interface VoiceInstruction {
  role: string;
  ageImpression: string;
  mood: string;
  emotion: string;
  speakingSpeed: string;
  pitch: string;
  energy: string;
  pronunciationNotes: string;
  pauseInstructions: string;
  reactionNotes: string;
  deliveryStyle: string;
}

export interface VoiceAssignment {
  voiceId: string;
  voiceName: string;
  pitch: number;
  speed: number;
  emotion: string;
}

export interface VideoGenerationConfig {
  id: string;
  prompt: string;
  ideaSummary: string;
  category: 'animal' | 'comedy' | 'storytelling' | 'education' | 'lifestyle' | 'satisfying' | 'social_media' | 'custom';
  format: 'YouTube Short' | 'YouTube Video' | 'Instagram Reel' | 'TikTok';
  duration: number; // in seconds
  aspectRatio: '9:16' | '16:9' | '1:1';
  visualStyle: 'Photorealistic' | 'Cinematic' | '3D Animation' | '3D Pixar Cartoon' | 'Documentary' | 'Anime' | 'Anime / Manga' | 'Vintage' | 'Claymation' | 'Satisfying Realism' | string;
  tone: string;
  characters: Array<{
    name: string;
    type: string;
    role: string;
    suggestedVoice?: string;
    soundProfile?: string;
  }>;
  voiceMode: string;
  musicStyle: string;
  sfxStyle: string;
  captions: boolean;
  mode: 'fast' | 'balanced' | 'high_quality';
  status: 'detected' | 'generating' | 'ready' | 'failed';
  error?: string;
}

export interface YouTubeAssistantMetadata {
  titles: string[];
  description: string;
  hashtags: string[];
  tags: string[];
  shortCaption?: string;
  thumbnailConcept: string;
  thumbnailPrompt?: string;
  thumbnailText?: string;
  seoKeywords: string[];
}

export interface CreatorCharacter {
  id: string;
  name: string;
  type: 'animal' | 'human' | 'cartoon' | 'robot';
  speciesOrRole?: string;
  genderOrAge?: string;
  appearance: string;
  face?: string;
  clothing?: string;
  colors?: string;
  bodyShape?: string;
  uniqueVisualIdentifiers?: string[] | string;
  personality: string;
  behavior?: string;
  assignedVoiceId: string;
  voiceEmotion?: string;
  soundProfile?: string;
  animalSoundCue?: string;
}

export interface CreatorScene {
  sceneNumber: number;
  durationSeconds: number;
  visualHook: string;
  visualDescription: string;
  cameraMovement: string;
  facialExpressions: string;
  bodyLanguage: string;
  environment: string;
  lighting: string;
  visualPunchline: string;
  negativePrompt: string;
  klingPrompt: string;
  runwayPrompt: string;
  veoPrompt: string;
}

export interface DialogueLine {
  id: string;
  sceneNumber: number;
  characterId: string;
  characterName: string;
  dialogue: string;
  animalSound?: string;
  soundEffect?: string;
  deliveryTone: string;
  pauseAfterMs: number;
  audioUrl?: string;
}

export interface SoundEffectItem {
  timeSec: number;
  name: string;
  triggerEvent: string;
  audioCue: string;
  suggestedFile: string;
}

export interface CaptionItem {
  timestamp: string;
  text: string;
  emphasisWord?: string;
  emoji?: string;
}

export interface CapCutSceneItem {
  scene: number;
  duration: string;
  visualAction: string;
  audioTrack: string;
  sfx: string;
  zoomShake: string;
  transition: string;
}

export interface CapCutEditingPlan {
  timeline: CapCutSceneItem[];
  backgroundMusicSuggestion: string;
  punchlineEmphasisTechnique: string;
  exportSettings: {
    aspectRatio: string;
    resolution: string;
    frameRate: string;
    audioMix: string;
  };
}

export interface ProductionChecklistItem {
  step: number;
  task: string;
  category: 'Preparation' | 'Audio' | 'Video' | 'Editing' | 'Publishing';
  description: string;
  completed: boolean;
}

export interface CreatorStory {
  title: string;
  openingHook: string;
  setup: string;
  escalation: string;
  climax: string;
  ending: string;
  punchline: string;
  fullStoryText: string;
}

export interface CreatorPipelineStep {
  id: string;
  label: string;
  status: 'completed' | 'in_progress' | 'failed' | 'pending' | 'unavailable';
  details?: string;
  error?: string;
}

export interface CreatorProject {
  id: string;
  userId: string;
  prompt: string;
  duration: number; // e.g., 45 seconds
  videoFormat: '9:16' | '16:9';
  language: string;
  story: CreatorStory;
  characters: CreatorCharacter[];
  scenes: CreatorScene[];
  dialogue: DialogueLine[];
  narrationScript: string;
  voiceAssignments: Record<string, VoiceAssignment>; // narrator, char1, char2, etc.
  voiceInstructions: Record<string, VoiceInstruction>;
  soundEffects: SoundEffectItem[];
  captions: CaptionItem[];
  youtubeTitles: string[];
  youtubeDescription: string;
  hashtags: string[];
  thumbnailPrompt: string;
  capcutEditingPlan: CapCutEditingPlan;
  productionChecklist: ProductionChecklistItem[];
  providerStatus: {
    elevenlabsConfigured: boolean;
    klingConfigured: boolean;
    runwayConfigured: boolean;
    veoConfigured: boolean;
  };
  realAudioAssets?: Record<string, { url: string; generatedAt: string; voiceId: string }>;
  sampleAudioUrl?: string;
  videoReady?: boolean; // TRUE ONLY IF a real playable MP4 was actually generated
  statusTitle?: string; // "🎉 YOUR VIDEO IS READY" or "🎬 Production Plan Ready"
  finalVideoUrl?: string; // URL to playable MP4
  videoThumbnailUrl?: string;
  pipelineSteps?: CreatorPipelineStep[];
  providerDetails?: {
    elevenlabs: { configured: boolean; missingEnv?: string; message: string };
    video: { configured: boolean; activeProvider: string | null; missingEnv?: string; message: string };
    ffmpeg: { available: boolean; rendered: boolean; message: string };
  };
  visualStyle?: string;
  tone?: string;
  videoConfig?: VideoGenerationConfig;
  youtubeMetadata?: YouTubeAssistantMetadata;
  createdAt: string;
  updatedAt: string;
}

export interface CreatorGenerateRequest {
  prompt: string;
  duration?: number;
  language?: string;
  format?: '9:16' | '16:9';
  userId?: string;
}

export interface CreatorGenerateResponse {
  success: boolean;
  project: CreatorProject;
  message?: string;
}

export interface ElevenLabsGenerateRequest {
  text: string;
  voiceId: string;
  stability?: number;
  similarityBoost?: number;
  style?: number;
  speed?: number;
}

export interface ElevenLabsGenerateResponse {
  success: boolean;
  configured: boolean;
  audioBase64?: string;
  audioUrl?: string;
  message?: string;
}

export interface ProvidersStatusResponse {
  elevenlabs: boolean;
  kling: boolean;
  runway: boolean;
  veo: boolean;
  gemini: boolean;
}
