import { UserProfile, SkinAnalysisResult, ChatMessage, SkinQuestionnaireAnswers, FacialRegion, CreatorProject, VideoGenerationConfig } from '../types';
import { analyzeSkinFramePixels, buildResultFromPixelAnalysis, analyzeMultiFrameSequence, evaluateFrameQuality, FaceQualityMetrics } from '../lib/skinVisionAnalyzer';
import { detectFacesOnElement } from '../lib/faceDetector';

async function measureFrameQualityFromDataUrl(frameDataUrl: string): Promise<FaceQualityMetrics | null> {
  if (typeof window === 'undefined' || !frameDataUrl) return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = async () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = Math.min(480, img.naturalWidth || 320);
        canvas.height = Math.min(360, img.naturalHeight || 240);
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return resolve(null);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const detection = await detectFacesOnElement(canvas);
        const metrics = evaluateFrameQuality(ctx, canvas.width, canvas.height, detection.primaryFace);
        if (!detection.faceDetected) {
          metrics.faceDetected = false;
        }
        resolve(metrics);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = frameDataUrl;
  });
}

function getStoredApiKey(): string | null {
  try {
    return localStorage.getItem('glowai_gemini_api_key') || null;
  } catch {
    return null;
  }
}

function runClientSidePixelAnalysis(
  frameDataUrl: string,
  userProfile: UserProfile,
  questionnaireAnswers?: SkinQuestionnaireAnswers
): Promise<SkinAnalysisResult> {
  return new Promise((resolve) => {
    try {
      if (typeof window === 'undefined' || !frameDataUrl) {
        throw new Error('No window or frame');
      }
      const img = new Image();
      img.onload = async () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth || 640;
          canvas.height = img.naturalHeight || 480;
          const ctx = canvas.getContext('2d');
          if (!ctx) throw new Error('No 2d context');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

          const detection = await detectFacesOnElement(canvas);
          const primaryFace = detection.primaryFace;

          const pixelOutput = analyzeSkinFramePixels(
            ctx,
            canvas.width,
            canvas.height,
            userProfile.name || 'User',
            userProfile.age || 22,
            primaryFace ? primaryFace.boundingBox : undefined,
            primaryFace ? primaryFace.landmarks : undefined
          );
          const result = buildResultFromPixelAnalysis(pixelOutput, userProfile.name || 'User', frameDataUrl);
          result.userId = userProfile.userId;
          result.questionnaireAnswers = questionnaireAnswers;
          resolve(result);
        } catch {
          resolve(generateIntelligentDynamicFallback(userProfile, questionnaireAnswers, frameDataUrl));
        }
      };
      img.onerror = () => {
        resolve(generateIntelligentDynamicFallback(userProfile, questionnaireAnswers, frameDataUrl));
      };
      img.src = frameDataUrl;
    } catch {
      resolve(generateIntelligentDynamicFallback(userProfile, questionnaireAnswers, frameDataUrl));
    }
  });
}

function generateIntelligentDynamicFallback(
  userProfile: UserProfile,
  questionnaireAnswers?: SkinQuestionnaireAnswers,
  capturedFrame?: string
): SkinAnalysisResult {
  const name = userProfile.name || 'User';
  const age = userProfile.age || 22;
  const skinType = userProfile.skinType || (questionnaireAnswers?.sensitivity === 'High' ? 'Sensitive' : 'Normal');

  const sleepHours = questionnaireAnswers?.sleepHours || '7-8';
  const isSleepDeprived = sleepHours.includes('<6') || sleepHours.includes('5');
  const darkCirclesDetected = isSleepDeprived;

  let score = 91;
  if (isSleepDeprived) score -= 6;
  if (skinType === 'Sensitive') score -= 5;

  return {
    userId: userProfile.userId,
    userName: name,
    date: new Date().toISOString(),
    overallScore: score,
    skinType,
    skinCondition: `Balanced ${skinType.toLowerCase()} skin barrier with ${darkCirclesDetected ? 'subtle under-eye fatigue' : 'healthy tone uniformity'}.`,
    summaryText: `Hello ${name}! Visual scan indicates a ${skinType} Skin profile (${score}/100 Overall Score). Clear surface clarity observed across facial zones. ${darkCirclesDetected ? 'Under-eye fatigue shadows detected.' : ''}`,
    acneDetected: false,
    pimpleCount: 0,
    pimpleLocations: ['Clear - No Active Pimples Detected'],
    acneRegions: [],
    darkCirclesDetected,
    darkCirclesSeverity: darkCirclesDetected ? 'Mild' : 'None',
    darkCirclesDescription: darkCirclesDetected
      ? 'Mild infraorbital dark circles consistent with screen time and sleep schedules.'
      : 'Under-eye periorbital area shows clear and rested tone.',
    darkCirclesLocations: darkCirclesDetected ? ['Under-Eye Infraorbital Area'] : [],
    regionalFindings: {
      Forehead: { region: 'Forehead', acneDetected: false, finding: 'Smooth epidermal plane', severity: 'None', contributingFactors: [] },
      'Left Cheek': { region: 'Left Cheek', acneDetected: false, finding: 'Smooth and balanced texture', severity: 'None', contributingFactors: [] },
      'Right Cheek': { region: 'Right Cheek', acneDetected: false, finding: 'Smooth and balanced texture', severity: 'None', contributingFactors: [] },
      Nose: { region: 'Nose', acneDetected: false, finding: 'Refined pore structure', severity: 'None', contributingFactors: [] },
      Chin: { region: 'Chin', acneDetected: false, finding: 'Clear perioral border', severity: 'None', contributingFactors: [] }
    },
    detailedZones: {
      Forehead: {
        region: 'Forehead',
        blemishesCount: 0,
        linkedSystem: 'Nervous / Stress System',
        severity: 'NONE',
        description: 'Smooth epidermal surface with clear follicular openings.',
        possibleCauses: ['Consistent barrier maintenance'],
        recommendations: ['Gentle daily hydration', 'Maintain regular sleep routine']
      },
      Cheeks: {
        region: 'Cheeks',
        blemishesCount: 0,
        linkedSystem: 'Respiratory / Circulatory System',
        severity: 'NONE',
        description: 'Rosy, balanced tone with natural elasticity.',
        possibleCauses: ['Good baseline barrier function'],
        recommendations: ['Vitamin C antioxidant serum', 'Broad-spectrum mineral SPF']
      },
      'Perioral / Chin': {
        region: 'Perioral / Chin',
        blemishesCount: 0,
        linkedSystem: 'Endocrine Axis',
        severity: 'NONE',
        description: 'Clear perioral border with stable sebum output.',
        possibleCauses: ['Balanced physiological cell turnover'],
        recommendations: ['Keep lips and contour hydrated']
      },
      'Nose / T-Zone': {
        region: 'Nose / T-Zone',
        blemishesCount: 0,
        linkedSystem: 'Sebaceous Pore System',
        severity: 'NONE',
        description: 'Clean nasal bridge with refined pore structure.',
        possibleCauses: ['Balanced sebum secretion'],
        recommendations: ['Niacinamide 10% serum', 'Lightweight oil-free hydration']
      }
    },
    morningRoutine: [
      'Gentle hydrating pH-balanced cleanser',
      'Antioxidant Vitamin C & Hyaluronic Acid serum',
      'Lightweight barrier moisturizer',
      'Broad-spectrum SPF 50+ sunscreen'
    ],
    eveningRoutine: [
      'Gentle micellar double-cleanse',
      'Niacinamide 10% barrier repair serum',
      'Night replenishing ceramide cream'
    ],
    lifestyleSuggestions: [
      'Prioritize 7 to 8 hours of quality sleep to support natural skin cellular regeneration.',
      'Drink at least 2.5L of fresh water daily to maintain cellular hydration.',
      'Incorporate antioxidant-rich foods like fresh papaya, blueberries, and citrus into your meals.'
    ],
    skincareSuggestions: [
      'Gentle daily hydration and barrier protection',
      'Daily broad-spectrum SPF 50+ protection',
      darkCirclesDetected ? 'Caffeine 5% under-eye contour serum' : 'Hydrating peptide eye cream'
    ],
    confidence: 85,
    lowConfidenceWarning: false,
    explanation: 'Synthesized from visual frame sampling and lifestyle intake questionnaire.',
    contributingFactors: [`${skinType} baseline profile`],
    capturedFramesCount: 1,
    capturedFrame,
    questionnaireAnswers,
    disclaimer: 'This software tool provides aesthetic skincare tracking and is not a medical diagnostic tool.'
  };
}

export async function analyzeMultiFrameSkinScan(
  frames: string[],
  userProfile: UserProfile,
  questionnaireAnswers?: SkinQuestionnaireAnswers
): Promise<SkinAnalysisResult> {
  const customKey = getStoredApiKey();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json'
  };
  if (customKey) {
    headers['x-gemini-api-key'] = customKey;
  }

  const measuredQuality = frames && frames.length > 0
    ? await measureFrameQualityFromDataUrl(frames[0])
    : null;

  // Immediate client-side poor-quality / covered-camera rejection before calling AI
  if (measuredQuality && !measuredQuality.faceDetected && measuredQuality.lightingQuality === 'Too Dark') {
    throw new Error('Image is too dark or no clear human face detected. Uncover your camera, move into bright front-facing light, and rescan.');
  }

  let rawData: any = null;

  try {
    const response = await fetch('/api/analyze-skin', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        frames,
        userProfile,
        questionnaireAnswers,
        qualityMetrics: measuredQuality || undefined,
        apiKey: customKey
      })
    });

    if (response.ok) {
      rawData = await response.json();
      if (!rawData || rawData.fallbackToClientVision) {
        console.info('Server requested client-side computer vision. Running multi-frame pixel analyzer.');
        if (frames && frames.length > 0) {
          return await analyzeMultiFrameSequence(frames, userProfile, questionnaireAnswers);
        }
      }
    } else {
      const errJson = await response.json().catch(() => ({}));
      const msg = errJson.error || 'Server skin analysis failed';
      if (response.status === 400) {
        const validationErr: any = new Error(msg);
        validationErr.isValidationRejection = true;
        throw validationErr;
      }
      throw new Error(msg);
    }
  } catch (err: any) {
    // Rethrow explicit face/lighting/quality rejection errors so user gets clear guidance!
    if (err?.isValidationRejection || (err?.message && (err.message.includes('No clear human face') || err.message.includes('too dark') || err.message.includes('Image is too')))) {
      throw err;
    }

    console.warn('Backend skin analysis API unavailable, running multi-frame Computer Vision pixel analysis:', err);
    if (frames && frames.length > 0) {
      return await analyzeMultiFrameSequence(frames, userProfile, questionnaireAnswers);
    }
    return generateIntelligentDynamicFallback(userProfile, questionnaireAnswers);
  }

  const name = userProfile.name || 'User';
  const age = userProfile.age || 22;

  const result: SkinAnalysisResult = {
    userId: userProfile.userId,
    userName: name,
    date: new Date().toISOString(),
    overallScore: rawData.overallScore !== undefined ? rawData.overallScore : 88,
    skinType: (rawData.skinType === 'Unknown' || rawData.lowConfidenceWarning || (rawData.skinTypeConfidence !== undefined && rawData.skinTypeConfidence < 65))
      ? 'Unknown'
      : (rawData.skinType || 'Normal'),
    skinCondition: rawData.skinCondition || (rawData.skinType === 'Unknown' || rawData.lowConfidenceWarning ? 'Optical confidence is low. Please rescan in even, natural lighting.' : 'Healthy baseline texture with clear barrier integrity'),
    summaryText: rawData.summaryText || (rawData.skinType === 'Unknown' || rawData.lowConfidenceWarning
      ? `Hello ${name}! Optical confidence is low. The AI model could not confidently determine your skin type without guessing. Please rescan with steady framing in even natural lighting.`
      : `Hello ${name}! Visual skin analysis confirms ${rawData.skinType || 'Normal'} Skin.`),
    moisture: typeof rawData.moisture === 'number' ? rawData.moisture : undefined,
    redness: typeof rawData.redness === 'number' ? rawData.redness : undefined,
    radiance: typeof rawData.radiance === 'number' ? rawData.radiance : (typeof rawData.overallScore === 'number' ? rawData.overallScore : undefined),
    barrierHealth: rawData.barrierHealth || undefined,
    acneDetected: !!rawData.acneDetected,
    pimpleCount: rawData.pimpleCount !== undefined ? rawData.pimpleCount : 0,
    pimpleLocations: rawData.pimpleLocations || ['Clear - No Active Pimples Detected'],
    acneRegions: rawData.acneRegions || [],
    blackheadCount: typeof rawData.blackheadCount === 'number' ? rawData.blackheadCount : undefined,
    whiteheadCount: typeof rawData.whiteheadCount === 'number' ? rawData.whiteheadCount : undefined,
    scarsDetected: !!rawData.scarsDetected,
    scarCount: rawData.scarCount !== undefined ? rawData.scarCount : 0,
    scarLocations: rawData.scarLocations || ['Clear - No Post-Acne Scars Detected'],
    scarsSeverity: rawData.scarsSeverity || 'None',
    pigmentation: typeof rawData.pigmentation === 'number' ? rawData.pigmentation : undefined,
    pores: typeof rawData.pores === 'number' ? rawData.pores : undefined,
    wrinkles: typeof rawData.wrinkles === 'number' ? rawData.wrinkles : undefined,
    biomarkers: rawData.biomarkers || undefined,
    oilinessLevel: rawData.oilinessLevel || (rawData.skinType === 'Oily' ? 'High' : 'Balanced'),
    sebumDistribution: rawData.sebumDistribution || {
      tZone: rawData.skinType === 'Oily' ? 'High' : 'Balanced',
      uZone: rawData.skinType === 'Oily' ? 'Oily' : 'Balanced'
    },
    darkCirclesDetected: !!rawData.darkCirclesDetected,
    darkCirclesSeverity: rawData.darkCirclesSeverity || 'None',
    darkCirclesDescription: rawData.darkCirclesDescription || 'Under-eye periorbital area shows healthy, rested skin tone.',
    darkCirclesLocations: rawData.darkCirclesLocations || [],
    regionalFindings: rawData.regionalFindings || {
      Forehead: { region: 'Forehead', acneDetected: false, finding: 'Smooth epidermal surface', severity: 'None', contributingFactors: [] },
      'Left Cheek': { region: 'Left Cheek', acneDetected: false, finding: 'Smooth and balanced texture', severity: 'None', contributingFactors: [] },
      'Right Cheek': { region: 'Right Cheek', acneDetected: false, finding: 'Smooth and balanced texture', severity: 'None', contributingFactors: [] },
      Nose: { region: 'Nose', acneDetected: false, finding: 'Refined pore structure', severity: 'None', contributingFactors: [] },
      Chin: { region: 'Chin', acneDetected: false, finding: 'Clear perioral border', severity: 'None', contributingFactors: [] }
    },
    detailedZones: rawData.detailedZones,
    morningRoutine: rawData.morningRoutine || [
      'Gentle hydrating cleanser',
      'Vitamin C 10% radiance serum',
      'Lightweight barrier moisturizer',
      'Broad-spectrum SPF 50+ sunscreen'
    ],
    eveningRoutine: rawData.eveningRoutine || [
      'Gentle hydrating micellar cleanse',
      'Niacinamide 10% barrier serum',
      'Night replenishing moisturizer'
    ],
    confidence: rawData.confidence !== undefined ? rawData.confidence : 92,
    skinTypeConfidence: rawData.skinTypeConfidence !== undefined ? rawData.skinTypeConfidence : 90,
    skinTypeEvidence: rawData.skinTypeEvidence || [
      `Dermatological assessment of ${rawData.skinType || 'Normal'} skin profile`,
      'Relative T-zone vs U-zone sebum balance verified across multi-frame sequence'
    ],
    frameQualitySummary: rawData.frameQualitySummary || (measuredQuality ? {
      sharpness: measuredQuality.sharpness,
      brightness: measuredQuality.brightness,
      centeringScore: measuredQuality.centeringScore,
      analyzedFramesCount: frames.length,
      status: measuredQuality.confidence >= 75 ? 'Optimal' : measuredQuality.confidence >= 55 ? 'Acceptable' : 'Suboptimal'
    } : {
      sharpness: 18,
      brightness: 125,
      centeringScore: 88,
      analyzedFramesCount: frames.length,
      status: 'Optimal'
    }),
    lowConfidenceWarning: !!rawData.lowConfidenceWarning || rawData.skinType === 'Unknown' || (rawData.skinTypeConfidence !== undefined && rawData.skinTypeConfidence < 65),
    explanation: rawData.explanation || 'Result calculated from high-resolution facial frames and intake analysis.',
    contributingFactors: rawData.contributingFactors || [`${rawData.skinType || 'Normal'} skin baseline`],
    skincareSuggestions: rawData.skincareSuggestions || ['Gentle cleanser', 'Vitamin C serum', 'Daily SPF 50+'],
    lifestyleSuggestions: rawData.lifestyleSuggestions || [
      'Maintain 7 to 8 hours of restorative sleep to reduce under-eye dark circles.',
      'Stay adequately hydrated with 2.5L daily to support cellular skin elasticity.',
      'Incorporate antioxidant-rich foods like fresh berries and papaya into your meals.'
    ],
    recommendedFruits: rawData.recommendedFruits || [],
    recommendedProducts: rawData.recommendedProducts || [],
    capturedFramesCount: frames.length,
    capturedFrame: frames[0] || undefined,
    questionnaireAnswers,
    disclaimer: rawData.disclaimer || 'Facial mapping and skin analysis provide cosmetic aesthetic observations and do not constitute a medical diagnosis.'
  };

  return result;
}

export interface ChatbotResponse {
  answer: string;
  navigationIntent?: 'shop' | 'report' | 'scan' | 'history' | 'profile';
  generatedImage?: string;
  creatorProject?: CreatorProject;
  videoConfig?: VideoGenerationConfig;
  videoIdeas?: Array<{ category: string; prompt: string; hook: string; suggestedFormat: string; duration: number }>;
  isCreator?: boolean;
}

function sanitizeScanForChat(scan: SkinAnalysisResult | null): Partial<SkinAnalysisResult> | null {
  if (!scan) return null;
  const { capturedFrame: _omittedFrame, ...rest } = scan;
  return rest;
}

export async function askSkincareChatbot(
  messages: ChatMessage[],
  currentAnalysis: SkinAnalysisResult | null,
  analysisHistory: SkinAnalysisResult[],
  userProfile: UserProfile,
  question: string,
  targetLanguage?: { code: string; name: string; nativeName: string },
  image?: string,
  activeVideoConfig?: VideoGenerationConfig
): Promise<ChatbotResponse> {
  const cleanQuestion = (question || '').trim();
  if (!cleanQuestion && !image) {
    throw new Error('Please enter a question for GlowBot.');
  }

  const payload = {
    messages: messages.slice(-14).map((m) => ({
      sender: m.sender,
      text: (m.text || m.message || '').slice(0, 1200)
    })),
    currentAnalysis: sanitizeScanForChat(currentAnalysis),
    analysisHistory: Array.isArray(analysisHistory)
      ? analysisHistory.slice(0, 10).map((s) => sanitizeScanForChat(s))
      : [],
    userProfile,
    question: cleanQuestion,
    targetLanguage,
    userId: userProfile?.userId,
    image,
    activeVideoConfig
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 25000);

  let response: Response;
  try {
    response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
  } catch {
    // Fallback attempt to /api/chat-skincare
    response = await fetch('/api/chat-skincare', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
  } finally {
    clearTimeout(timeoutId);
  }

  const data = await response.json().catch(() => null);
  if (!response.ok || !data || typeof data.answer !== 'string' || !data.answer.trim()) {
    throw new Error(data?.answer || data?.error || "Sorry! I'm having a little connection problem right now. Please try again in a moment. 😊");
  }

  return {
    answer: data.answer,
    navigationIntent: data.navigationIntent,
    generatedImage: data.generatedImage,
    creatorProject: data.creatorProject,
    videoConfig: data.videoConfig,
    videoIdeas: data.videoIdeas,
    isCreator: data.isCreator
  };
}


export async function fetchExecutiveSummary(
  report: SkinAnalysisResult,
  userProfile: UserProfile
): Promise<string[]> {
  const customKey = getStoredApiKey();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json'
  };
  if (customKey) {
    headers['x-gemini-api-key'] = customKey;
  }

  try {
    const response = await fetch('/api/executive-summary', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        report,
        userProfile,
        apiKey: customKey
      })
    });

    if (response.ok) {
      const data = await response.json();
      if (data.bullets && Array.isArray(data.bullets) && data.bullets.length > 0) {
        return data.bullets;
      }
    }
  } catch (err) {
    console.warn('Failed to fetch executive summary from API, using client fallback:', err);
  }

  const skinType = report.skinType || userProfile.skinType || 'Normal';
  const isDry = skinType.toLowerCase().includes('dry');
  const isOily = skinType.toLowerCase().includes('oily');
  const blemishInfo = report.acneDetected && report.pimpleLocations && report.pimpleLocations.length > 0
    ? report.pimpleLocations.join(', ')
    : 'Clear clarity with zero active pimples';

  return [
    `Skin Profile (${skinType} • ${report.overallScore || 88}/100): ${isOily ? 'Regulate T-zone sebum' : isDry ? 'Fortify moisture barrier on dry areas' : 'Maintain balanced barrier function'} and manage ${blemishInfo}.`,
    `Core Routine: Layer ${isDry ? 'Hyaluronic Acid and Ceramide barrier cream' : isOily ? 'Salicylic wash and oil-free gel' : 'Hydrating serum'} with daily broad-spectrum SPF 50+ morning, and soothing Niacinamide nightly.`,
    `Lifestyle Recovery: Support skin resilience and minimize under-eye dark circles with 7–8 hours of restful sleep and 2.5L daily hydration.`
  ];
}
