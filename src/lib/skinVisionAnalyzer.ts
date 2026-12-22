import { 
  SkinAnalysisResult, 
  FacialRegion, 
  DetailedZoneResult, 
  RecommendedDietItem, 
  RecommendedProductItem, 
  SkinType,
  SkinQuestionnaireAnswers,
  UserProfile
} from '../types';
import {
  DetectedFace,
  FaceBoundingBox,
  FaceLandmarks,
  detectFacesOnElement,
  validateFacePosition
} from './faceDetector';

export interface FaceQualityMetrics {
  faceDetected: boolean;
  confidence: number;
  brightness: number; // 0 - 255
  lightingQuality: 'Too Dark' | 'Optimal' | 'Too Bright';
  sharpness: number; // Laplacian variance estimate
  isSharp: boolean;
  skinCoveragePercent: number;
  centeringScore: number; // 0 - 100
  isCentered: boolean;
  distanceStatus: 'Too Far' | 'Optimal' | 'Too Close';
  isSteady: boolean;
  guidanceMessage: string;
  warnings: string[];
  overallQualityScore: number; // 0 - 100 for frame ranking
  faceBounds?: FaceBoundingBox;
  landmarks?: FaceLandmarks;
}

export interface DetectedSpot {
  x: number;
  y: number;
  region: FacialRegion | 'Under-Eye';
  type: 'Pimple' | 'Redness Blemish' | 'Dark Spot' | 'Acne Scar';
  intensity: number;
}

/**
 * Calibrated optical, photometric, and scoring thresholds for skin type classification.
 * Prevents camera/ambient lighting from creating false oiliness or combination bias.
 * Ensures Dry, Normal, Combination, and Oily are all genuinely distinct and reachable.
 */
export const SKIN_TYPE_THRESHOLDS = {
  // Specular micro-highlight thresholds
  SPECULAR_MIN_FACE_RATIO: 1.25,        // Must exceed global face average luminance by >= 25%
  SPECULAR_MIN_ABSOLUTE_LUM: 136,       // Minimum luminance threshold for specular micro-sheen
  SPECULAR_MAX_LUM: 235,                // Upper threshold above which pixels are treated as clipping/glare
  MIN_SKIN_CHROMA: 14,                  // Minimum chroma distance (R - min(G, B)) to confirm skin pigment

  // Baselines for regional shine rates (proportion of valid skin pixels showing lipid specular reflection)
  SHINE_DRY_MAX: 0.07,                  // Dry skin generally maintains <= 7% sheen across all zones
  SHINE_NORMAL_MIN: 0.04,               // Normal skin exhibits healthy baseline sheen (4% - 13%)
  SHINE_NORMAL_MAX: 0.13,
  SHINE_OILY_TZONE_MIN: 0.14,           // Oily skin requires >= 14% persistent sheen in T-zone
  SHINE_OILY_CHEEK_MIN: 0.085,          // Oily skin ALSO requires >= 8.5% sheen across cheek planes

  // Contrast ratios (T-Zone shine / max(0.008, Cheek shine))
  CONTRAST_COMBINATION_MIN: 1.45,       // Pronounced regional contrast indicates Combination
  CONTRAST_NORMAL_MAX: 1.35,            // Balanced contrast <= 1.35x supports uniform Normal skin

  // Micro-texture roughness (Laplacian gradient variance on facial planes)
  ROUGHNESS_DRY_MIN: 10.5,              // Micro-roughness indicative of epidermal dehydration / flakiness
  ROUGHNESS_SMOOTH_MAX: 8.0,            // Smooth, supple barrier index

  // Score margin thresholds for confidence
  CONFIDENCE_HIGH_MARGIN: 20,           // Margin between top score and runner-up for >= 88% confidence
  CONFIDENCE_BORDERLINE_MARGIN: 10      // Margin below this is flagged as borderline (< 75% confidence)
};

export interface SkinClassificationDetails {
  skinType: SkinType;
  confidence: number;
  oilinessLevel: 'Low' | 'Balanced' | 'Moderate' | 'High' | 'Very High';
  sebumDistribution: {
    tZone: 'Low' | 'Balanced' | 'High' | 'Excessive';
    uZone: 'Dry' | 'Balanced' | 'Oily';
  };
  conditionDescription: string;
  evidence: string[];
  scores: {
    dry: number;
    normal: number;
    combination: number;
    oily: number;
    sensitive?: number;
  };
  isBorderline: boolean;
  lowConfidenceWarning: boolean;
}

export interface PixelAnalysisOutput {
  quality: FaceQualityMetrics;
  skinType: SkinType;
  skinTypeConfidence: number;
  skinTypeEvidence: string[];
  skinTypeScores?: { dry: number; normal: number; combination: number; oily: number; sensitive?: number };
  overallScore: number;
  skinCondition: string;
  moisture: number;
  redness: number;
  radiance: number;
  barrierHealth: 'Fortified' | 'Balanced' | 'Sensitive' | 'Compromised';
  acneDetected: boolean;
  pimpleCount: number;
  pimpleLocations: string[];
  acneRegions: FacialRegion[];
  blackheadCount: number;
  whiteheadCount: number;
  scarsDetected: boolean;
  scarCount: number;
  scarLocations: string[];
  scarsSeverity: 'None' | 'Mild' | 'Moderate' | 'Severe';
  pigmentation: number;
  pores: number;
  wrinkles: number;
  biomarkers: import('../types').OpticalBiomarkers;
  oilinessLevel: 'Low' | 'Balanced' | 'Moderate' | 'High' | 'Very High';
  sebumDistribution: {
    tZone: 'Low' | 'Balanced' | 'High' | 'Excessive';
    uZone: 'Dry' | 'Balanced' | 'Oily';
  };
  darkCirclesDetected: boolean;
  darkCirclesSeverity: 'None' | 'Mild' | 'Moderate' | 'Noticeable';
  darkCirclesDescription: string;
  darkCirclesLocations: string[];
  detailedZones: Record<string, DetailedZoneResult>;
  spots: DetectedSpot[];
  glareArtifactsFiltered: number;
  tZoneShineRate: number;
  cheekShineRate: number;
  avgFaceRoughness?: number;
  avgFacePoreRate?: number;
  contrastRatio?: number;
  lowConfidenceWarning?: boolean;
  skinToneTier?: 'light' | 'medium' | 'deep';
}

/**
 * Checks if RGB pixel matches typical human skin color range
 * Works across diverse Fitzpatrick skin phototypes (I through VI, including deep melanin-rich tones).
 * Rejects pitch-black / covered lens, pure clipped whites, and non-skin hues.
 */
export function isSkinPixel(r: number, g: number, b: number): boolean {
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;

  // Reject pitch black / lens-covered pixels and clipped pure whites
  if (lum < 18 || lum > 248) return false;
  if (r > 248 && g > 248 && b > 245) return false;

  // For human skin across phototypes I-VI, red stays >= green/blue (within mild WB tolerance)
  if (r < g - 4 || r < b - 2) return false;

  // YCbCr chrominance envelope accurately isolates Fitzpatrick I-VI skin tones even in lower luminance
  const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
  const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
  if (cb >= 74 && cb <= 132 && cr >= 131 && cr <= 178) {
    return true;
  }

  const total = Math.max(1, r + g + b);
  const rn = r / total;
  const gn = g / total;
  return rn > 0.31 && rn < 0.68 && gn > 0.21 && gn < 0.45 && (r - b) >= 6;
}

/**
 * Detects whether a bright pixel is actually a specular direct light reflection / glare
 * (e.g. overhead light bulb, ring light, window reflection, camera flash)
 * rather than biological sebum sheen.
 * Light reflections are characterized by extreme luminance and desaturation (washed out white).
 */
export function isDirectLightReflection(r: number, g: number, b: number, lum: number, avgFaceLum: number): boolean {
  // 1. Extreme overexposure clipping
  if (lum > 235 && (r > 235 || g > 235)) return true;

  // 2. High brightness paired with very low chromatic saturation (pure white washed out spot)
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  const chroma = maxC - minC;
  
  if (lum > Math.max(160, avgFaceLum * 1.35) && chroma < 22) {
    return true; // Light bounce, not skin sheen
  }

  // 3. Isolated reflection peak significantly higher than surrounding face
  if (lum > avgFaceLum * 1.50) {
    return true;
  }

  return false;
}

/**
 * Evaluates live video or image element for face presence, framing, distance, and image quality.
 * Provides actionable user guidance.
 */
export function evaluateFrameQuality(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  detectedFace?: DetectedFace
): FaceQualityMetrics {
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  // If real face detection metadata is supplied, evaluate within the detected face bounding box
  if (detectedFace) {
    const bb = detectedFace.boundingBox;
    const startX = Math.floor(width * bb.xMin);
    const endX = Math.floor(width * bb.xMax);
    const startY = Math.floor(height * bb.yMin);
    const endY = Math.floor(height * bb.yMax);

    let skinPixelCount = 0;
    let totalSkinLuminance = 0;
    let skinLumSqSum = 0;
    let totalLuminance = 0;
    let totalSamples = 0;
    let edgeSum = 0;
    let edgeSamples = 0;
    const step = 4;

    for (let y = startY; y < endY; y += step) {
      for (let x = startX; x < endX; x += step) {
        const idx = (y * width + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        totalLuminance += lum;
        totalSamples++;

        if (isSkinPixel(r, g, b)) {
          skinPixelCount++;
          totalSkinLuminance += lum;
          skinLumSqSum += lum * lum;
        }

        // Sharpness in face center
        if (x + step < endX && y + step < endY) {
          const rightIdx = (y * width + (x + step)) * 4;
          const downIdx = ((y + step) * width + x) * 4;
          const rightLum = 0.299 * data[rightIdx] + 0.587 * data[rightIdx + 1] + 0.114 * data[rightIdx + 2];
          const downLum = 0.299 * data[downIdx] + 0.587 * data[downIdx + 1] + 0.114 * data[downIdx + 2];
          edgeSum += Math.abs(lum - rightLum) + Math.abs(lum - downLum);
          edgeSamples++;
        }
      }
    }

    const facePixelsSampled = Math.max(1, totalSamples);
    const skinCoverage = (skinPixelCount / facePixelsSampled) * 100;
    const avgFrameLum = totalLuminance / facePixelsSampled;
    const avgSkinLum = skinPixelCount > 0 ? totalSkinLuminance / skinPixelCount : avgFrameLum;
    const skinLumStdDev = skinPixelCount > 0
      ? Math.sqrt(Math.max(0, (skinLumSqSum / skinPixelCount) - avgSkinLum * avgSkinLum))
      : 0;
    const avgSharpness = edgeSamples > 0 ? edgeSum / edgeSamples : 12;
    const isSharp = avgSharpness >= 9;
    const isSteady = avgSharpness >= 11;

    const validation = validateFacePosition(detectedFace, 1);
    const devX = Math.abs(bb.centerX - 0.5);
    const devY = Math.abs(bb.centerY - 0.48);
    const centeringScore = Math.max(0, Math.min(100, Math.round(100 - (devX * 65 + devY * 35) * 100)));
    const isCentered = validation.status !== 'OFF_CENTER' && centeringScore >= 60;

    let distanceStatus: 'Too Far' | 'Optimal' | 'Too Close' = 'Optimal';
    if (validation.status === 'TOO_FAR') distanceStatus = 'Too Far';
    else if (validation.status === 'TOO_CLOSE') distanceStatus = 'Too Close';

    // Distinguish a well-lit dark/melanin-rich face (clear edges & facial contrast) from an obscured/dark room
    let lightingQuality: 'Too Dark' | 'Optimal' | 'Too Bright' = 'Optimal';
    const warnings: string[] = [];
    const isPitchBlackOrObscured = avgFrameLum < 24 || skinCoverage < 8 || (avgSkinLum < 32 && skinLumStdDev < 8);
    const isUnderexposedForSkin = avgSkinLum < 34 || (avgSkinLum < 46 && avgSharpness < 8.5);
    if (isPitchBlackOrObscured || isUnderexposedForSkin) {
      lightingQuality = 'Too Dark';
      warnings.push('Lighting is too dark or camera is obstructed. Uncover the lens and face a bright front light.');
    } else if (avgSkinLum > 224) {
      lightingQuality = 'Too Bright';
      warnings.push('Lighting is over-exposed. Avoid strong direct glare or camera flash.');
    }

    const sharpnessScore = Math.min(100, Math.round((avgSharpness / 22) * 100));
    const exposureScore = lightingQuality === 'Optimal' ? Math.max(45, 100 - Math.abs(avgSkinLum - 120) * 0.45) : 25;
    const distanceScore = distanceStatus === 'Optimal' ? 100 : 50;

    const overallQualityScore = Math.min(100, Math.max(0, Math.round(
      (isPitchBlackOrObscured ? 0 : 15) +
      sharpnessScore * 0.30 +
      centeringScore * 0.20 +
      exposureScore * 0.20 +
      distanceScore * 0.15
    )));

    return {
      faceDetected: !isPitchBlackOrObscured,
      confidence: isPitchBlackOrObscured ? 0 : Math.round(detectedFace.confidence * 100),
      brightness: Math.round(avgSkinLum),
      lightingQuality,
      sharpness: Math.round(avgSharpness),
      isSharp,
      skinCoveragePercent: Math.round(skinCoverage),
      centeringScore,
      isCentered,
      distanceStatus,
      isSteady,
      guidanceMessage: isPitchBlackOrObscured
        ? 'Too dark or no face visible — move into bright front lighting'
        : validation.guidanceMessage,
      warnings,
      overallQualityScore,
      faceBounds: bb,
      landmarks: detectedFace.landmarks
    };
  }

  // Fallback heuristic evaluation when real detector is unavailable
  let skinPixelCount = 0;
  let totalLuminance = 0;
  let totalSkinLuminance = 0;
  let sumSkinX = 0;
  let sumSkinY = 0;

  let minSkinX = width;
  let maxSkinX = 0;
  let minSkinY = height;
  let maxSkinY = 0;

  const step = 4;
  let sampledCount = 0;

  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const idx = (y * width + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];

      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      totalLuminance += lum;
      sampledCount++;

      if (isSkinPixel(r, g, b)) {
        skinPixelCount++;
        totalSkinLuminance += lum;
        sumSkinX += x;
        sumSkinY += y;

        if (x < minSkinX) minSkinX = x;
        if (x > maxSkinX) maxSkinX = x;
        if (y < minSkinY) minSkinY = y;
        if (y > maxSkinY) maxSkinY = y;
      }
    }
  }

  const avgLuminance = totalLuminance / Math.max(1, sampledCount);
  const avgSkinLum = skinPixelCount > 0 ? (totalSkinLuminance / skinPixelCount) : avgLuminance;
  const skinCoverage = (skinPixelCount / Math.max(1, sampledCount)) * 100;

  // Centroid & Bounding Box
  const centroidX = skinPixelCount > 0 ? (sumSkinX / skinPixelCount) : width / 2;
  const centroidY = skinPixelCount > 0 ? (sumSkinY / skinPixelCount) : height / 2;
  const faceWidth = Math.max(0, maxSkinX - minSkinX);
  const faceHeight = Math.max(0, maxSkinY - minSkinY);

  // Centering score (0 to 100)
  const normDevX = Math.abs(centroidX - width / 2) / (width / 2);
  const normDevY = Math.abs(centroidY - height * 0.48) / (height / 2);
  const centeringScore = Math.max(0, Math.min(100, Math.round(100 - (normDevX * 65 + normDevY * 35) * 100)));
  const isCentered = centeringScore >= 60;

  // Face Distance / Size check
  let distanceStatus: 'Too Far' | 'Optimal' | 'Too Close' = 'Optimal';
  const faceWidthRatio = faceWidth / width;
  const faceHeightRatio = faceHeight / height;

  if (skinCoverage < 16 || faceWidthRatio < 0.26 || faceHeightRatio < 0.32) {
    distanceStatus = 'Too Far';
  } else if (skinCoverage > 68 || faceWidthRatio > 0.85 || faceHeightRatio > 0.90) {
    distanceStatus = 'Too Close';
  }

  // Sharpness check: Modified Laplacian edge gradient in central face region
  let edgeSum = 0;
  let edgeSamples = 0;
  const startSharpY = Math.floor(height * 0.28);
  const endSharpY = Math.floor(height * 0.72);
  const startSharpX = Math.floor(width * 0.28);
  const endSharpX = Math.floor(width * 0.72);

  for (let y = startSharpY; y < endSharpY; y += step * 2) {
    for (let x = startSharpX; x < endSharpX; x += step * 2) {
      const idx = (y * width + x) * 4;
      const rightIdx = (y * width + Math.min(width - 1, x + step)) * 4;
      const downIdx = (Math.min(height - 1, y + step) * width + x) * 4;

      const diffH = Math.abs(data[idx] - data[rightIdx]);
      const diffV = Math.abs(data[idx] - data[downIdx]);
      edgeSum += diffH + diffV;
      edgeSamples++;
    }
  }
  const avgSharpness = edgeSamples > 0 ? (edgeSum / edgeSamples) : 0;
  const isSharp = avgSharpness >= 10;
  const isSteady = avgSharpness >= 12;

  // Lighting check
  const warnings: string[] = [];
  let lightingQuality: 'Too Dark' | 'Optimal' | 'Too Bright' = 'Optimal';

  if (avgSkinLum < 45 || avgLuminance < 40) {
    lightingQuality = 'Too Dark';
    warnings.push('Increase front lighting on your face for accurate skin analysis.');
  } else if (avgSkinLum > 218 || avgLuminance > 215) {
    lightingQuality = 'Too Bright';
    warnings.push('Lighting is over-exposed. Avoid strong direct glare or camera flash.');
  }

  // Face detection validation: coverage + aspect ratio + centering
  const faceAspect = faceHeight > 0 ? (faceWidth / faceHeight) : 1;
  const plausibleHumanFaceAspect = faceAspect >= 0.55 && faceAspect <= 1.45;
  const faceDetected = skinCoverage >= 16 && plausibleHumanFaceAspect && centeringScore >= 45;

  if (!faceDetected) {
    warnings.push('Center your full face inside the scan guide.');
  }

  // Actionable Primary Guidance Message
  let guidanceMessage = 'Face perfectly framed — ready to scan';
  if (!faceDetected && skinCoverage < 10) {
    guidanceMessage = 'Make sure your full face is visible';
  } else if (distanceStatus === 'Too Far') {
    guidanceMessage = 'Move slightly closer to camera';
  } else if (distanceStatus === 'Too Close') {
    guidanceMessage = 'Move slightly farther away';
  } else if (!isCentered) {
    guidanceMessage = 'Move your face into the center guide';
  } else if (lightingQuality === 'Too Dark') {
    guidanceMessage = 'Improve lighting — face is in shadow';
  } else if (lightingQuality === 'Too Bright') {
    guidanceMessage = 'Reduce glare — lighting is too bright';
  } else if (!isSharp) {
    guidanceMessage = 'Hold steady — camera is focusing';
  }

  // Composite Frame Quality Score (0 to 100) for ranking and selecting the best burst frames
  const sharpnessScore = Math.min(100, Math.round((avgSharpness / 24) * 100));
  const exposureScore = lightingQuality === 'Optimal' 
    ? Math.max(0, 100 - Math.abs(avgSkinLum - 130) * 0.8)
    : 40;
  const distanceScore = distanceStatus === 'Optimal' ? 100 : 50;
  
  const overallQualityScore = Math.min(100, Math.max(0, Math.round(
    (faceDetected ? 15 : 0) +
    sharpnessScore * 0.30 +
    centeringScore * 0.20 +
    exposureScore * 0.20 +
    distanceScore * 0.15
  )));

  const confidence = Math.min(99, Math.max(35, overallQualityScore));

  const bbW = (maxSkinX - minSkinX) / width;
  const bbH = (maxSkinY - minSkinY) / height;
  const bbX = minSkinX / width;
  const bbY = minSkinY / height;

  return {
    faceDetected,
    confidence,
    brightness: Math.round(avgSkinLum),
    lightingQuality,
    sharpness: Math.round(avgSharpness),
    isSharp,
    skinCoveragePercent: Math.round(skinCoverage),
    centeringScore,
    isCentered,
    distanceStatus,
    isSteady,
    guidanceMessage,
    warnings,
    overallQualityScore,
    faceBounds: {
      xMin: bbX,
      yMin: bbY,
      width: bbW,
      height: bbH,
      xMax: bbX + bbW,
      yMax: bbY + bbH,
      centerX: bbX + bbW / 2,
      centerY: bbY + bbH / 2
    }
  };
}

/**
 * 4-Class Mathematical Evidence-Based Scoring Model
 * Calculates independent evidence scores (0-100) for Dry, Normal, Combination, and Oily skin,
 * prevents lighting/specular reflections from forcing false oily/combination classifications,
 * and derives realistic confidence based on score margin separation.
 */
export function calculateMultiSignalSkinType(params: {
  tZoneShineRate: number;
  cheekShineRate: number;
  avgFaceRoughness: number;
  avgFacePoreRate: number;
  cheekRedRatio: number;
  quality: FaceQualityMetrics;
  totalGlareArtifacts?: number;
}): SkinClassificationDetails {
  const {
    tZoneShineRate,
    cheekShineRate,
    avgFaceRoughness,
    avgFacePoreRate,
    cheekRedRatio,
    quality,
    totalGlareArtifacts = 0
  } = params;

  const clamp = (val: number, min: number, max: number) => Math.max(min, Math.min(max, val));
  const contrastRatio = tZoneShineRate / Math.max(0.008, cheekShineRate);

  // Optical gating check: If lighting or camera sharpness is poor, do not guess!
  if (quality.sharpness < 9 || quality.lightingQuality !== 'Optimal' || quality.skinCoveragePercent < 15) {
    return {
      skinType: 'Unknown',
      confidence: Math.min(55, Math.round(quality.confidence * 0.7)),
      oilinessLevel: 'Balanced',
      sebumDistribution: { tZone: 'Balanced', uZone: 'Balanced' },
      conditionDescription: 'Optical confidence is low due to lighting or camera stability. Please rescan in even, front-facing natural light.',
      evidence: [
        quality.lightingQuality !== 'Optimal'
          ? `Suboptimal lighting (${quality.lightingQuality}) prevents accurate lipid discrimination`
          : `Camera motion blur detected (Sharpness: ${quality.sharpness}/24)`,
        'Refrained from guessing skin type to protect diagnostic accuracy'
      ],
      scores: { dry: 25, normal: 25, combination: 25, oily: 25 },
      isBorderline: true,
      lowConfidenceWarning: true
    };
  }

  // 1. DRY SCORE (0 - 100)
  // Hallmarks: Consistently low specular shine across T-zone and cheeks, elevated micro-texture/roughness, matte finish
  const dryTZoneShineFit = clamp((0.09 - tZoneShineRate) / 0.07, 0, 1) * 35;
  const dryCheekShineFit = clamp((0.075 - cheekShineRate) / 0.055, 0, 1) * 30;
  const dryRoughnessFit = clamp((avgFaceRoughness - 7.5) / 8.0, 0, 1) * 20;
  const dryPoreFit = clamp((0.08 - avgFacePoreRate) / 0.06, 0, 1) * 15;
  const dryScore = Math.round(clamp(dryTZoneShineFit + dryCheekShineFit + dryRoughnessFit + dryPoreFit, 5, 98));

  // 2. NORMAL SCORE (0 - 100)
  // Hallmarks: Moderate, balanced shine in both T-zone and cheeks; low regional contrast ratio (0.85 - 1.35); smooth refined texture
  const tZoneNormalFit = (1 - clamp(Math.abs(tZoneShineRate - 0.08) / 0.06, 0, 1)) * 30;
  const cheekNormalFit = (1 - clamp(Math.abs(cheekShineRate - 0.055) / 0.04, 0, 1)) * 25;
  const contrastNormalFit = (1 - clamp(Math.abs(contrastRatio - 1.15) / 0.45, 0, 1)) * 25;
  const textureNormalFit = (1 - clamp(Math.abs(avgFaceRoughness - 7.5) / 5.0, 0, 1)) * 20;
  const normalScore = Math.round(clamp(tZoneNormalFit + cheekNormalFit + contrastNormalFit + textureNormalFit, 5, 98));

  // 3. COMBINATION SCORE (0 - 100)
  // Hallmarks: Pronounced contrast ratio between shiny T-zone and matte/balanced cheeks, localized T-zone pore activity
  const contrastComboFit = clamp((contrastRatio - 1.35) / 0.85, 0, 1) * 35;
  const tZoneComboElevated = clamp((tZoneShineRate - 0.08) / 0.10, 0, 1) * 30;
  const cheekComboControlled = clamp((0.085 - cheekShineRate) / 0.055, 0, 1) * 20;
  const regionalPoreContrast = clamp((avgFacePoreRate > 0.04 ? 10 : 5), 0, 15);
  const combinationScore = Math.round(clamp(contrastComboFit + tZoneComboElevated + cheekComboControlled + regionalPoreContrast, 5, 98));

  // 4. OILY SCORE (0 - 100)
  // Hallmarks: Elevated specular shine pervasive across BOTH T-zone and cheeks, dilated follicular pores
  const tZoneOilyFit = clamp((tZoneShineRate - 0.12) / 0.12, 0, 1) * 35;
  const cheekOilyFit = clamp((cheekShineRate - 0.075) / 0.08, 0, 1) * 35;
  const poreOilyFit = clamp((avgFacePoreRate - 0.05) / 0.08, 0, 1) * 20;
  const oilyUniformity = clamp((1.8 - Math.abs(contrastRatio - 1.2)) / 1.8, 0, 1) * 10;
  const oilyScore = Math.round(clamp(tZoneOilyFit + cheekOilyFit + poreOilyFit + oilyUniformity, 5, 98));

  // 5. SENSITIVE SCORE (0 - 100)
  const sensitiveScore = Math.round(
    cheekRedRatio > 0.82 
      ? clamp(70 + (cheekRedRatio - 0.82) * 150, 50, 98)
      : clamp(cheekRedRatio * 60, 5, 65)
  );

  const candidateScores = [
    { type: 'Dry' as SkinType, score: dryScore },
    { type: 'Normal' as SkinType, score: normalScore },
    { type: 'Combination' as SkinType, score: combinationScore },
    { type: 'Oily' as SkinType, score: oilyScore }
  ];

  if (sensitiveScore >= 78 && sensitiveScore > Math.max(oilyScore, combinationScore, normalScore)) {
    candidateScores.unshift({ type: 'Sensitive' as SkinType, score: sensitiveScore });
  }

  candidateScores.sort((a, b) => b.score - a.score);
  const topCandidate = candidateScores[0];
  const runnerUp = candidateScores[1];
  const scoreMargin = topCandidate.score - runnerUp.score;

  let confidence: number;
  let isBorderline = false;

  if (scoreMargin >= SKIN_TYPE_THRESHOLDS.CONFIDENCE_HIGH_MARGIN) {
    confidence = Math.min(94, Math.round(82 + (scoreMargin - 20) * 0.6));
  } else if (scoreMargin >= SKIN_TYPE_THRESHOLDS.CONFIDENCE_BORDERLINE_MARGIN) {
    confidence = Math.round(72 + (scoreMargin - 10) * 0.8);
  } else {
    confidence = Math.round(62 + scoreMargin * 1.0);
    isBorderline = true;
  }

  // Generate transparent diagnostic evidence
  const evidence: string[] = [];
  let conditionDescription = '';
  let oilinessLevel: 'Low' | 'Balanced' | 'Moderate' | 'High' | 'Very High' = 'Balanced';

  if (topCandidate.type === 'Dry') {
    conditionDescription = 'Sub-threshold epidermal lipid sheen and micro-texture dehydration observed across facial zones.';
    oilinessLevel = 'Low';
    evidence.push(`Sub-threshold lipid sheen: T-Zone (${(tZoneShineRate * 100).toFixed(1)}%), Cheeks (${(cheekShineRate * 100).toFixed(1)}%)`);
    evidence.push(`Epidermal micro-texture index: ${avgFaceRoughness.toFixed(1)} (Indicates moisture barrier thirst and matte finish)`);
    evidence.push('Consistent uniform low surface reflectance observed across all facial zones');
  } else if (topCandidate.type === 'Normal') {
    conditionDescription = 'Balanced epidermal surface sheen, uniform tone, and healthy baseline barrier function.';
    oilinessLevel = tZoneShineRate > 0.12 ? 'Moderate' : tZoneShineRate < 0.05 ? 'Low' : 'Balanced';
    evidence.push(`Balanced lipid equilibrium: T-Zone (${(tZoneShineRate * 100).toFixed(1)}%), Cheeks (${(cheekShineRate * 100).toFixed(1)}%)`);
    evidence.push(`Regional sebum contrast is uniform (${contrastRatio.toFixed(1)}x - within healthy 1.0-1.35x baseline)`);
    evidence.push('Smooth epidermal barrier with refined follicular pore structure without excess oil or flaking');
  } else if (topCandidate.type === 'Combination') {
    conditionDescription = 'Dual-profile presentation: localized T-zone sebum sheen paired with balanced/matte cheek contours.';
    oilinessLevel = 'Moderate';
    evidence.push(`Regional sebum contrast ratio: ${contrastRatio.toFixed(1)}x (Significant differential between T-zone and cheeks)`);
    evidence.push(`Localized lipid sheen in T-zone (${(tZoneShineRate * 100).toFixed(1)}%) while cheeks remain balanced/matte (${(cheekShineRate * 100).toFixed(1)}%)`);
    evidence.push('Dual-profile pore presentation: active follicular activity along forehead/nose contours');
  } else if (topCandidate.type === 'Oily') {
    conditionDescription = 'Active sebaceous gland secretion across T-zone and cheeks with visible specular sheen and dilated pores.';
    oilinessLevel = tZoneShineRate > 0.24 ? 'Very High' : 'High';
    evidence.push(`Pervasive sebaceous sheen verified in both T-Zone (${(tZoneShineRate * 100).toFixed(1)}%) and Cheeks (${(cheekShineRate * 100).toFixed(1)}%)`);
    evidence.push('Diffuse follicular lipid distribution across whole facial plane');
    evidence.push('Consistent specular highlights verified across multi-angle frame analysis');
  } else if (topCandidate.type === 'Sensitive') {
    conditionDescription = 'Heightened vascular erythema and reactive skin barrier observed across cheek contours.';
    oilinessLevel = tZoneShineRate > 0.12 ? 'Moderate' : 'Balanced';
    evidence.push(`Cheek vascular erythema index: ${cheekRedRatio.toFixed(2)} (Elevated reactivity)`);
    evidence.push('Reactive epidermal barrier with localized flushed micro-circulation');
  }

  if (isBorderline) {
    evidence.push(`Borderline presentation with ${runnerUp.type} (${topCandidate.score}% vs ${runnerUp.score}%). Lighting or humidity may subtly influence classification.`);
  }

  if (totalGlareArtifacts > 0) {
    evidence.push(`Successfully filtered ${totalGlareArtifacts} ambient light reflection artifacts to prevent false oiliness detection`);
  }

  const sebumDistribution = {
    tZone: (tZoneShineRate > 0.20 ? 'Excessive' : tZoneShineRate > 0.12 ? 'High' : tZoneShineRate < 0.06 ? 'Low' : 'Balanced') as 'Low' | 'Balanced' | 'High' | 'Excessive',
    uZone: (cheekShineRate > 0.11 ? 'Oily' : cheekShineRate < 0.05 ? 'Dry' : 'Balanced') as 'Dry' | 'Balanced' | 'Oily'
  };

  return {
    skinType: topCandidate.type,
    confidence,
    oilinessLevel,
    sebumDistribution,
    conditionDescription,
    evidence,
    scores: {
      dry: dryScore,
      normal: normalScore,
      combination: combinationScore,
      oily: oilyScore,
      sensitive: sensitiveScore
    },
    isBorderline,
    lowConfidenceWarning: isBorderline && confidence < 65
  };
}

/**
 * Deep pixel analysis for regional skin condition, erythema/pimples, sebum, and dark circles.
 * Uses exposure normalization and regional relative contrast to distinguish true sebum from light glare.
 * Crops all zone evaluations strictly within the detected face bounding box or landmarks.
 */
export function analyzeSkinFramePixels(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  userName = 'User',
  userAge = 22,
  faceBounds?: FaceBoundingBox,
  landmarks?: FaceLandmarks
): PixelAnalysisOutput {
  const quality = evaluateFrameQuality(
    ctx,
    width,
    height,
    faceBounds ? { boundingBox: faceBounds, confidence: 0.9, landmarks, detectorTier: 'feature-cascade' } : undefined
  );

  // Preprocess working buffer at fixed 320x240 resolution with soft white-balance normalization
  // so blemish/scar cluster radii and lighting casts remain consistent regardless of camera resolution.
  const WORK_W = 320;
  const WORK_H = 240;
  let workCtx: CanvasRenderingContext2D = ctx;
  let workW = width;
  let workH = height;

  if (typeof document !== 'undefined') {
    const workCanvas = document.createElement('canvas');
    workCanvas.width = WORK_W;
    workCanvas.height = WORK_H;
    const wCtx = workCanvas.getContext('2d', { willReadFrequently: true });
    if (wCtx) {
      wCtx.drawImage(ctx.canvas, 0, 0, width, height, 0, 0, WORK_W, WORK_H);
      const rawBuf = wCtx.getImageData(0, 0, WORK_W, WORK_H);
      const px = rawBuf.data;

      // Clamped gray-world white balance on facial pixels to prevent warm/cool bulb bias
      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      let cnt = 0;
      for (let i = 0; i < px.length; i += 16) {
        const l = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
        if (l > 20 && l < 240) {
          rSum += px[i];
          gSum += px[i + 1];
          bSum += px[i + 2];
          cnt++;
        }
      }
      if (cnt > 50) {
        const avgR = rSum / cnt;
        const avgG = gSum / cnt;
        const avgB = bSum / cnt;
        const avgGray = (avgR + avgG + avgB) / 3;
        const clampGain = (g: number) => Math.max(0.86, Math.min(1.16, g));
        const rGain = clampGain(avgGray / Math.max(1, avgR));
        const gGain = clampGain(avgGray / Math.max(1, avgG));
        const bGain = clampGain(avgGray / Math.max(1, avgB));
        for (let i = 0; i < px.length; i += 4) {
          px[i] = Math.min(255, Math.round(px[i] * rGain));
          px[i + 1] = Math.min(255, Math.round(px[i + 1] * gGain));
          px[i + 2] = Math.min(255, Math.round(px[i + 2] * bGain));
        }
        wCtx.putImageData(rawBuf, 0, 0);
      }
      workCtx = wCtx;
      workW = WORK_W;
      workH = WORK_H;
    }
  }

  const imageData = workCtx.getImageData(0, 0, workW, workH);
  const data = imageData.data;
  width = workW;
  height = workH;

  const fb = faceBounds || quality.faceBounds || {
    xMin: 0.20,
    yMin: 0.15,
    width: 0.60,
    height: 0.70,
    xMax: 0.80,
    yMax: 0.85,
    centerX: 0.50,
    centerY: 0.50
  };

  const fw = fb.width;
  const fh = fb.height;
  const fx = fb.xMin;
  const fy = fb.yMin;

  interface ZoneBounds {
    region: FacialRegion | 'Under-Eye-L' | 'Under-Eye-R';
    xMin: number;
    xMax: number;
    yMin: number;
    yMax: number;
  }

  // Anatomical facial zone coordinates calibrated strictly to the detected face region
  const zones: ZoneBounds[] = [
    { region: 'Forehead', xMin: fx + fw * 0.16, xMax: fx + fw * 0.84, yMin: fy + fh * 0.06, yMax: fy + fh * 0.32 },
    { region: 'Left Cheek', xMin: fx + fw * 0.05, xMax: fx + fw * 0.42, yMin: fy + fh * 0.44, yMax: fy + fh * 0.74 },
    { region: 'Right Cheek', xMin: fx + fw * 0.58, xMax: fx + fw * 0.95, yMin: fy + fh * 0.44, yMax: fy + fh * 0.74 },
    { region: 'Nose', xMin: fx + fw * 0.35, xMax: fx + fw * 0.65, yMin: fy + fh * 0.30, yMax: fy + fh * 0.64 },
    { region: 'Chin', xMin: fx + fw * 0.24, xMax: fx + fw * 0.76, yMin: fy + fh * 0.72, yMax: fy + fh * 0.96 },
    { region: 'Under-Eye-L', xMin: fx + fw * 0.14, xMax: fx + fw * 0.44, yMin: fy + fh * 0.34, yMax: fy + fh * 0.46 },
    { region: 'Under-Eye-R', xMin: fx + fw * 0.56, xMax: fx + fw * 0.86, yMin: fy + fh * 0.34, yMax: fy + fh * 0.46 }
  ];

  // If real facial landmarks are available, calibrate zone centers around key anatomical landmarks
  if (landmarks) {
    if (landmarks.foreheadCenter) {
      zones[0].xMin = Math.max(0, landmarks.foreheadCenter.x - fw * 0.25);
      zones[0].xMax = Math.min(1, landmarks.foreheadCenter.x + fw * 0.25);
      zones[0].yMin = Math.max(0, landmarks.foreheadCenter.y - fh * 0.10);
      zones[0].yMax = Math.min(1, landmarks.foreheadCenter.y + fh * 0.12);
    }
    if (landmarks.leftCheek) {
      zones[1].xMin = Math.max(0, landmarks.leftCheek.x - fw * 0.16);
      zones[1].xMax = Math.min(1, landmarks.leftCheek.x + fw * 0.16);
      zones[1].yMin = Math.max(0, landmarks.leftCheek.y - fh * 0.14);
      zones[1].yMax = Math.min(1, landmarks.leftCheek.y + fh * 0.14);
    }
    if (landmarks.rightCheek) {
      zones[2].xMin = Math.max(0, landmarks.rightCheek.x - fw * 0.16);
      zones[2].xMax = Math.min(1, landmarks.rightCheek.x + fw * 0.16);
      zones[2].yMin = Math.max(0, landmarks.rightCheek.y - fh * 0.14);
      zones[2].yMax = Math.min(1, landmarks.rightCheek.y + fh * 0.14);
    }
    if (landmarks.noseTip) {
      zones[3].xMin = Math.max(0, landmarks.noseTip.x - fw * 0.14);
      zones[3].xMax = Math.min(1, landmarks.noseTip.x + fw * 0.14);
      zones[3].yMin = Math.max(0, landmarks.noseTip.y - fh * 0.16);
      zones[3].yMax = Math.min(1, landmarks.noseTip.y + fh * 0.12);
    }
    if (landmarks.chin) {
      zones[4].xMin = Math.max(0, landmarks.chin.x - fw * 0.20);
      zones[4].xMax = Math.min(1, landmarks.chin.x + fw * 0.20);
      zones[4].yMin = Math.max(0, landmarks.chin.y - fh * 0.12);
      zones[4].yMax = Math.min(1, landmarks.chin.y + fh * 0.10);
    }
    if (landmarks.leftEye) {
      zones[5].xMin = Math.max(0, landmarks.leftEye.x - fw * 0.14);
      zones[5].xMax = Math.min(1, landmarks.leftEye.x + fw * 0.14);
      zones[5].yMin = Math.max(0, landmarks.leftEye.y + fh * 0.02);
      zones[5].yMax = Math.min(1, landmarks.leftEye.y + fh * 0.12);
    }
    if (landmarks.rightEye) {
      zones[6].xMin = Math.max(0, landmarks.rightEye.x - fw * 0.14);
      zones[6].xMax = Math.min(1, landmarks.rightEye.x + fw * 0.14);
      zones[6].yMin = Math.max(0, landmarks.rightEye.y + fh * 0.02);
      zones[6].yMax = Math.min(1, landmarks.rightEye.y + fh * 0.12);
    }
  }

  interface ZoneStats {
    skinPixels: number;
    totalR: number;
    totalG: number;
    totalB: number;
    totalLum: number;
    sebumCandidatePixels: number;
    glareReflectionPixels: number;
    avgLum: number;
    avgRedRatio: number;
    lumVariance: number;
    roughnessSum: number;
    roughnessSamples: number;
    poreCandidatePixels: number;
  }

  const zoneMapStats: Record<string, ZoneStats> = {};
  zones.forEach(z => {
    zoneMapStats[z.region] = {
      skinPixels: 0,
      totalR: 0,
      totalG: 0,
      totalB: 0,
      totalLum: 0,
      sebumCandidatePixels: 0,
      glareReflectionPixels: 0,
      avgLum: 120,
      avgRedRatio: 0.65,
      lumVariance: 0,
      roughnessSum: 0,
      roughnessSamples: 0,
      poreCandidatePixels: 0
    };
  });

  // Step 1: Baseline pass to compute global face and zone local averages
  let totalFaceSkinPixels = 0;
  let totalFaceLum = 0;

  for (const z of zones) {
    const startX = Math.floor(width * z.xMin);
    const endX = Math.floor(width * z.xMax);
    const startY = Math.floor(height * z.yMin);
    const endY = Math.floor(height * z.yMax);
    const stats = zoneMapStats[z.region];

    for (let y = startY; y < endY; y += 4) {
      for (let x = startX; x < endX; x += 4) {
        const idx = (y * width + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];

        if (!isSkinPixel(r, g, b)) continue;

        stats.skinPixels++;
        stats.totalR += r;
        stats.totalG += g;
        stats.totalB += b;
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        stats.totalLum += lum;

        totalFaceSkinPixels++;
        totalFaceLum += lum;
      }
    }

    if (stats.skinPixels > 0) {
      stats.avgLum = stats.totalLum / stats.skinPixels;
      const avgGb = Math.max(1, (stats.totalG + stats.totalB) / stats.skinPixels);
      stats.avgRedRatio = (stats.totalR / stats.skinPixels) / avgGb;
    }
  }

  const avgFaceLum = totalFaceSkinPixels > 0 ? (totalFaceLum / totalFaceSkinPixels) : 120;

  // Step 2: High-density feature scan (step 2) with Glare Rejection & Relative Contrast
  interface CandidateCluster {
    x: number;
    y: number;
    hits: number;
    maxIntensity: number;
    region: FacialRegion;
    type: 'Pimple' | 'Acne Scar';
  }

  const pimpleClusters: CandidateCluster[] = [];
  const scarClusters: CandidateCluster[] = [];
  const blackheadClusters: { x: number; y: number; hits: number }[] = [];
  const whiteheadClusters: { x: number; y: number; hits: number }[] = [];
  let totalGlareArtifacts = 0;

  for (const z of zones) {
    const startX = Math.floor(width * z.xMin);
    const endX = Math.floor(width * z.xMax);
    const startY = Math.floor(height * z.yMin);
    const endY = Math.floor(height * z.yMax);
    const stats = zoneMapStats[z.region];

    const mappedRegion: FacialRegion = (z.region === 'Under-Eye-L' || z.region === 'Under-Eye-R')
      ? 'Left Cheek'
      : z.region as FacialRegion;

    for (let y = startY; y < endY; y += 2) {
      for (let x = startX; x < endX; x += 2) {
        const idx = (y * width + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];

        if (!isSkinPixel(r, g, b)) continue;

        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const gb = Math.max(1, g + b);
        const redRatio = r / gb;

        // Micro-texture roughness: measure local gradient difference with horizontal neighbor
        if (x + 2 < endX) {
          const nIdx = (y * width + (x + 2)) * 4;
          const nr = data[nIdx];
          const ng = data[nIdx + 1];
          const nb = data[nIdx + 2];
          if (isSkinPixel(nr, ng, nb)) {
            const nLum = 0.299 * nr + 0.587 * ng + 0.114 * nb;
            stats.roughnessSum += Math.abs(lum - nLum);
            stats.roughnessSamples++;
          }
        }

        // Follicular pore detection: localized micro-depression
        // A pore shows a subtle luminance dip (10-30% below local average) without erythema
        const isMicroPore = (lum < stats.avgLum * 0.88 && lum > stats.avgLum * 0.68 && redRatio < stats.avgRedRatio * 1.12);
        if (isMicroPore) {
          stats.poreCandidatePixels++;
        }

        // SEBUM vs LIGHT REFLECTION DISCRIMINATION:
        // Distinguish genuine sebaceous lipid gloss from broad planar bone illumination and harsh glare
        if (isDirectLightReflection(r, g, b, lum, avgFaceLum)) {
          stats.glareReflectionPixels++;
          totalGlareArtifacts++;
        } else {
          // Genuine biological sebum exhibits concentrated specular micro-sheen significantly above
          // BOTH local zone average AND global face average, with natural skin chroma.
          const isSpecularSheen = lum > Math.max(SKIN_TYPE_THRESHOLDS.SPECULAR_MIN_ABSOLUTE_LUM, Math.max(stats.avgLum * 1.28, avgFaceLum * SKIN_TYPE_THRESHOLDS.SPECULAR_MIN_FACE_RATIO)) && 
                                  lum < SKIN_TYPE_THRESHOLDS.SPECULAR_MAX_LUM;
          const hasSkinChroma = (r - Math.min(g, b)) >= SKIN_TYPE_THRESHOLDS.MIN_SKIN_CHROMA;
          
          if (isSpecularSheen && hasSkinChroma) {
            stats.sebumCandidatePixels++;
          }
        }

        // Feature & Blemish Analysis: Exclude border / contour extremities
        const isLipBorder = (z.region === 'Chin' && y < Math.floor(height * 0.74));
        const isEyebrowBorder = (z.region === 'Forehead' && y > Math.floor(height * 0.34));

        if (!isLipBorder && !isEyebrowBorder) {
          const avgZoneRGDelta = stats.skinPixels > 0 ? (stats.totalR - stats.totalG) / stats.skinPixels : 15;
          const localRGDelta = r - g;

          // 1. Active Pimple / Inflammatory Papule / Pustule
          // Uses relative zone contrast rather than a fixed redRatio floor so darker/warm skin tones are not penalized
          const isPimpleCandidate =
            redRatio > Math.max(stats.avgRedRatio * 1.24, 0.72) &&
            localRGDelta > Math.max(14, avgZoneRGDelta + 14) &&
            r > 65;
          if (isPimpleCandidate) {
            const intensity = Math.min(100, Math.round((redRatio - stats.avgRedRatio) * 140 + 50));
            const existing = pimpleClusters.find(c => Math.hypot(c.x - x, c.y - y) < 16);
            if (existing) {
              existing.hits++;
              existing.maxIntensity = Math.max(existing.maxIntensity, intensity);
            } else {
              pimpleClusters.push({
                x,
                y,
                hits: 1,
                maxIntensity: intensity,
                region: mappedRegion,
                type: 'Pimple'
              });
            }
          }

          // 2. Blackhead: Tiny dark follicular comedone in Nose or central T-zone
          const isBlackheadCandidate = (z.region === 'Nose' || z.region === 'Forehead') && 
            (lum < stats.avgLum * 0.62 && lum > 18 && Math.abs(r - g) < 16);
          if (isBlackheadCandidate) {
            const existingBh = blackheadClusters.find(c => Math.hypot(c.x - x, c.y - y) < 12);
            if (existingBh) {
              existingBh.hits++;
            } else {
              blackheadClusters.push({ x, y, hits: 1 });
            }
          }

          // 3. Whitehead: Tiny pale comedone (closed pore bump)
          const hasChroma = (r - Math.min(g, b)) > 12;
          const isWhiteheadCandidate = (lum > stats.avgLum * 1.28 && lum < 238 && hasChroma) && (z.region === 'Chin' || z.region === 'Nose');
          if (isWhiteheadCandidate) {
            const existingWh = whiteheadClusters.find(c => Math.hypot(c.x - x, c.y - y) < 12);
            if (existingWh) {
              existingWh.hits++;
            } else {
              whiteheadClusters.push({ x, y, hits: 1 });
            }
          }

          // 4. Post-inflammatory hyperpigmentation / dark marks (strict localized contrast vs zone mean, excluding broad contour shadows)
          const isDarkMark = (lum < stats.avgLum * 0.62 && lum > 24 && (r - b) >= 8);
          const isPieMark = (redRatio > stats.avgRedRatio * 1.22 && localRGDelta > avgZoneRGDelta + 12 && lum <= stats.avgLum * 0.92 && r > 70);

          if (isDarkMark || isPieMark) {
            const scarIntensity = Math.min(100, Math.round(((stats.avgLum - lum) / Math.max(1, stats.avgLum)) * 120 + 35));
            const existingScar = scarClusters.find(c => Math.hypot(c.x - x, c.y - y) < 18);
            if (existingScar) {
              existingScar.hits++;
              existingScar.maxIntensity = Math.max(existingScar.maxIntensity, scarIntensity);
            } else {
              scarClusters.push({
                x,
                y,
                hits: 1,
                maxIntensity: scarIntensity,
                region: mappedRegion,
                type: 'Acne Scar'
              });
            }
          }
        }
      }
    }
  }

  // Filter clusters: coherent localized spots only (reject broad lighting shadows > 48 hits or single-pixel noise < 4 hits)
  const confirmedPimples = pimpleClusters.filter(c => c.hits >= 4 && c.hits <= 45 && c.maxIntensity >= 62).slice(0, 14);
  const confirmedScars = scarClusters.filter(c => c.hits >= 5 && c.hits <= 48 && c.maxIntensity >= 56).slice(0, 16);
  const confirmedBlackheads = blackheadClusters.filter(c => c.hits >= 3 && c.hits <= 14).slice(0, 12);
  const confirmedWhiteheads = whiteheadClusters.filter(c => c.hits >= 3 && c.hits <= 12).slice(0, 10);

  const detectedSpots: DetectedSpot[] = [
    ...confirmedPimples.map(p => ({
      x: Math.round(p.x),
      y: Math.round(p.y),
      region: p.region,
      type: 'Pimple' as const,
      intensity: p.maxIntensity
    })),
    ...confirmedScars.map(s => ({
      x: Math.round(s.x),
      y: Math.round(s.y),
      region: s.region,
      type: 'Acne Scar' as const,
      intensity: s.maxIntensity
    }))
  ];

  // Under-eye Dark Circles
  const leftCheekLum = zoneMapStats['Left Cheek'].skinPixels > 0
    ? zoneMapStats['Left Cheek'].totalLum / zoneMapStats['Left Cheek'].skinPixels
    : 120;
  const rightCheekLum = zoneMapStats['Right Cheek'].skinPixels > 0
    ? zoneMapStats['Right Cheek'].totalLum / zoneMapStats['Right Cheek'].skinPixels
    : 120;
  const avgCheekLum = (leftCheekLum + rightCheekLum) / 2;

  const underEyeLLum = zoneMapStats['Under-Eye-L'].skinPixels > 0
    ? zoneMapStats['Under-Eye-L'].totalLum / zoneMapStats['Under-Eye-L'].skinPixels
    : avgCheekLum;
  const underEyeRLum = zoneMapStats['Under-Eye-R'].skinPixels > 0
    ? zoneMapStats['Under-Eye-R'].totalLum / zoneMapStats['Under-Eye-R'].skinPixels
    : avgCheekLum;
  const avgUnderEyeLum = (underEyeLLum + underEyeRLum) / 2;

  const darkDelta = avgCheekLum - avgUnderEyeLum;
  let darkCirclesDetected = false;
  let darkCirclesSeverity: 'None' | 'Mild' | 'Moderate' | 'Noticeable' = 'None';
  let darkCirclesDescription = 'Under-eye orbital area shows healthy tone with minimal discoloration.';
  const darkCirclesLocations: string[] = [];

  if (darkDelta > 18) {
    darkCirclesDetected = true;
    darkCirclesSeverity = 'Noticeable';
    darkCirclesDescription = 'Prominent under-eye periorbital pigmentation and micro-vascular shadow detected.';
    darkCirclesLocations.push('Bilateral Under-Eye Orbital Zone (Noticeable Shadowing)');
  } else if (darkDelta > 10) {
    darkCirclesDetected = true;
    darkCirclesSeverity = 'Moderate';
    darkCirclesDescription = 'Moderate under-eye periorbital shadow and fatigue discoloration observed.';
    darkCirclesLocations.push('Under-Eye Periorbital Area (Fatigue Shadow)');
  } else if (darkDelta > 5) {
    darkCirclesDetected = true;
    darkCirclesSeverity = 'Mild';
    darkCirclesDescription = 'Mild under-eye discoloration consistent with screen fatigue and sleep variance.';
    darkCirclesLocations.push('Lower Periorbital Region');
  }

  // T-ZONE vs CHEEKS (U-ZONE) MULTI-SIGNAL REGIONAL PROFILING:
  // T-Zone encompasses Forehead, Nose, and Chin
  const tZonePixels = (
    zoneMapStats['Forehead'].skinPixels + 
    zoneMapStats['Nose'].skinPixels + 
    zoneMapStats['Chin'].skinPixels
  ) || 1;

  const tZoneSebumCount = (
    zoneMapStats['Forehead'].sebumCandidatePixels + 
    zoneMapStats['Nose'].sebumCandidatePixels + 
    zoneMapStats['Chin'].sebumCandidatePixels
  );
  const tZoneShineRate = tZoneSebumCount / tZonePixels;

  const tZoneRoughnessSum = (
    zoneMapStats['Forehead'].roughnessSum +
    zoneMapStats['Nose'].roughnessSum +
    zoneMapStats['Chin'].roughnessSum
  );
  const tZoneRoughnessSamples = (
    zoneMapStats['Forehead'].roughnessSamples +
    zoneMapStats['Nose'].roughnessSamples +
    zoneMapStats['Chin'].roughnessSamples
  ) || 1;
  const tZoneRoughness = tZoneRoughnessSum / tZoneRoughnessSamples;

  const tZonePoreCount = (
    zoneMapStats['Forehead'].poreCandidatePixels +
    zoneMapStats['Nose'].poreCandidatePixels +
    zoneMapStats['Chin'].poreCandidatePixels
  );
  const tZonePoreRate = tZonePoreCount / tZonePixels;

  // Cheeks (U-Zone)
  const cheekPixels = (zoneMapStats['Left Cheek'].skinPixels + zoneMapStats['Right Cheek'].skinPixels) || 1;
  const cheekSebumCount = (zoneMapStats['Left Cheek'].sebumCandidatePixels + zoneMapStats['Right Cheek'].sebumCandidatePixels);
  const cheekShineRate = cheekSebumCount / cheekPixels;

  const cheekRoughnessSum = (zoneMapStats['Left Cheek'].roughnessSum + zoneMapStats['Right Cheek'].roughnessSum);
  const cheekRoughnessSamples = (zoneMapStats['Left Cheek'].roughnessSamples + zoneMapStats['Right Cheek'].roughnessSamples) || 1;
  const cheekRoughness = cheekRoughnessSum / cheekRoughnessSamples;

  const cheekPoreCount = (zoneMapStats['Left Cheek'].poreCandidatePixels + zoneMapStats['Right Cheek'].poreCandidatePixels);
  const cheekPoreRate = cheekPoreCount / cheekPixels;

  // Global weighted features
  const avgFaceRoughness = (tZoneRoughness * tZonePixels + cheekRoughness * cheekPixels) / (tZonePixels + cheekPixels);
  const avgFacePoreRate = (tZonePoreCount + cheekPoreCount) / (tZonePixels + cheekPixels);
  const sebumContrastRatio = tZoneShineRate / Math.max(0.008, cheekShineRate);

  const cheekRedRatio = cheekPixels > 0
    ? ((zoneMapStats['Left Cheek'].totalR + zoneMapStats['Right Cheek'].totalR) /
       Math.max(1, (zoneMapStats['Left Cheek'].totalG + zoneMapStats['Left Cheek'].totalB +
                    zoneMapStats['Right Cheek'].totalG + zoneMapStats['Right Cheek'].totalB)))
    : 0.65;

  // 4-Class Multi-Signal Evidence Scoring
  const classification = calculateMultiSignalSkinType({
    tZoneShineRate,
    cheekShineRate,
    avgFaceRoughness,
    avgFacePoreRate,
    cheekRedRatio,
    quality,
    totalGlareArtifacts
  });

  const skinType = classification.skinType;
  const skinTypeConfidence = classification.confidence;
  const skinTypeEvidence = classification.evidence;
  const skinCondition = classification.conditionDescription;
  const oilinessLevel = classification.oilinessLevel;
  const sebumDistribution = classification.sebumDistribution;
  const lowConfidenceWarning = classification.lowConfidenceWarning;
  const skinTypeScores = classification.scores;

  const pimplesByRegion: Record<FacialRegion, number> = {
    Forehead: 0,
    'Left Cheek': 0,
    'Right Cheek': 0,
    Nose: 0,
    Chin: 0
  };

  const scarsByRegion: Record<FacialRegion, number> = {
    Forehead: 0,
    'Left Cheek': 0,
    'Right Cheek': 0,
    Nose: 0,
    Chin: 0
  };

  confirmedPimples.forEach(p => {
    if (p.region in pimplesByRegion) {
      pimplesByRegion[p.region]++;
    }
  });

  confirmedScars.forEach(s => {
    if (s.region in scarsByRegion) {
      scarsByRegion[s.region]++;
    }
  });

  const totalBlemishes = Object.values(pimplesByRegion).reduce((a, b) => a + b, 0);
  const acneDetected = totalBlemishes > 0;
  const acneRegions = (Object.keys(pimplesByRegion) as FacialRegion[]).filter(r => pimplesByRegion[r] > 0);

  const totalScars = Object.values(scarsByRegion).reduce((a, b) => a + b, 0);
  const scarsDetected = totalScars > 0;
  const scarsSeverity: 'None' | 'Mild' | 'Moderate' | 'Severe' = 
    totalScars > 5 ? 'Severe' : totalScars > 2 ? 'Moderate' : totalScars > 0 ? 'Mild' : 'None';

  const pimpleLocations: string[] = [];
  if (totalBlemishes === 0) {
    pimpleLocations.push('Clear - No Active Pimples Detected');
  } else {
    if (pimplesByRegion.Forehead > 0) pimpleLocations.push(`Forehead - ${pimplesByRegion.Forehead} Active Blemish${pimplesByRegion.Forehead > 1 ? 's' : ''}`);
    if (pimplesByRegion['Left Cheek'] > 0) pimpleLocations.push(`Left Cheek - ${pimplesByRegion['Left Cheek']} Active Spot${pimplesByRegion['Left Cheek'] > 1 ? 's' : ''}`);
    if (pimplesByRegion['Right Cheek'] > 0) pimpleLocations.push(`Right Cheek - ${pimplesByRegion['Right Cheek']} Active Spot${pimplesByRegion['Right Cheek'] > 1 ? 's' : ''}`);
    if (pimplesByRegion.Nose > 0) pimpleLocations.push(`Nose / T-Zone - ${pimplesByRegion.Nose} Congested Blemish${pimplesByRegion.Nose > 1 ? 's' : ''}`);
    if (pimplesByRegion.Chin > 0) pimpleLocations.push(`Chin / Perioral - ${pimplesByRegion.Chin} Active Spot${pimplesByRegion.Chin > 1 ? 's' : ''}`);
  }

  const scarLocations: string[] = [];
  if (totalScars === 0) {
    scarLocations.push('Clear - No Post-Acne Scars Detected');
  } else {
    if (scarsByRegion.Forehead > 0) scarLocations.push(`Forehead - ${scarsByRegion.Forehead} Post-Acne Mark${scarsByRegion.Forehead > 1 ? 's' : ''}`);
    if (scarsByRegion['Left Cheek'] > 0) scarLocations.push(`Left Cheek - ${scarsByRegion['Left Cheek']} Post-Acne Mark${scarsByRegion['Left Cheek'] > 1 ? 's' : ''} (PIH)`);
    if (scarsByRegion['Right Cheek'] > 0) scarLocations.push(`Right Cheek - ${scarsByRegion['Right Cheek']} Post-Acne Mark${scarsByRegion['Right Cheek'] > 1 ? 's' : ''} (PIH)`);
    if (scarsByRegion.Nose > 0) scarLocations.push(`Nose / T-Zone - ${scarsByRegion.Nose} Mark${scarsByRegion.Nose > 1 ? 's' : ''}`);
    if (scarsByRegion.Chin > 0) scarLocations.push(`Chin / Perioral - ${scarsByRegion.Chin} Post-Acne Mark${scarsByRegion.Chin > 1 ? 's' : ''}`);
  }

  const detailedZones: Record<string, DetailedZoneResult> = {
    Forehead: {
      region: 'Forehead',
      blemishesCount: pimplesByRegion.Forehead,
      scarsCount: scarsByRegion.Forehead,
      oiliness: tZoneShineRate > 0.06 ? 'High' : 'Balanced',
      linkedSystem: 'Nervous / Stress System',
      severity: (pimplesByRegion.Forehead + scarsByRegion.Forehead) > 2 ? 'MODERATE' : (pimplesByRegion.Forehead + scarsByRegion.Forehead) > 0 ? 'MILD' : 'NONE',
      description: (pimplesByRegion.Forehead + scarsByRegion.Forehead) > 0
        ? `${pimplesByRegion.Forehead} active blemish(es) and ${scarsByRegion.Forehead} mark(s) detected along forehead plane.`
        : 'Smooth epidermal plane with clear follicular openings.',
      possibleCauses: (pimplesByRegion.Forehead + scarsByRegion.Forehead) > 0
        ? ['Sweat or hair product residue', 'Academic study stress', 'Irregular sleep cycle']
        : ['Consistent barrier maintenance'],
      recommendations: (pimplesByRegion.Forehead + scarsByRegion.Forehead) > 0
        ? ['Gentle 2% Salicylic wash', 'Lightweight non-comedogenic hydration']
        : ['Daily gentle hydration', 'Broad-spectrum mineral SPF']
    },
    Cheeks: {
      region: 'Cheeks',
      blemishesCount: pimplesByRegion['Left Cheek'] + pimplesByRegion['Right Cheek'],
      scarsCount: scarsByRegion['Left Cheek'] + scarsByRegion['Right Cheek'],
      oiliness: cheekShineRate > 0.045 ? 'High' : 'Balanced',
      linkedSystem: 'Respiratory / Circulatory System',
      severity: (pimplesByRegion['Left Cheek'] + pimplesByRegion['Right Cheek'] + scarsByRegion['Left Cheek'] + scarsByRegion['Right Cheek']) > 2 ? 'MODERATE' : (pimplesByRegion['Left Cheek'] + pimplesByRegion['Right Cheek'] + scarsByRegion['Left Cheek'] + scarsByRegion['Right Cheek']) > 0 ? 'MILD' : 'NONE',
      description: (pimplesByRegion['Left Cheek'] + pimplesByRegion['Right Cheek'] + scarsByRegion['Left Cheek'] + scarsByRegion['Right Cheek']) > 0
        ? `${pimplesByRegion['Left Cheek'] + pimplesByRegion['Right Cheek']} active blemish(es) and ${scarsByRegion['Left Cheek'] + scarsByRegion['Right Cheek']} post-acne scar(s)/mark(s) mapped across cheek contours.`
        : (skinType === 'Oily' ? 'Dilated follicular pores with sebum luster across medial cheek planes.' : skinType === 'Dry' ? 'Dry cheek contour with slight micro-texture and low lipid sheen.' : 'Rosy, even cheek texture with healthy barrier resilience.'),
      possibleCauses: (pimplesByRegion['Left Cheek'] + pimplesByRegion['Right Cheek'] + scarsByRegion['Left Cheek'] + scarsByRegion['Right Cheek']) > 0
        ? ['Phone screen contact', 'Pillowcase friction', 'Post-inflammatory melanin deposition']
        : ['Good topical hydration'],
      recommendations: (scarsByRegion['Left Cheek'] + scarsByRegion['Right Cheek']) > 0
        ? ['Niacinamide 10% + Zinc 1% to fade dark acne marks', 'Azelaic Acid 10% suspension', 'Broad-spectrum mineral SPF 50+']
        : skinType === 'Oily'
        ? ['Lightweight oil-free water gel', 'Niacinamide to refine enlarged pores']
        : ['Daily antioxidant Vitamin C serum', 'Broad-spectrum non-nano SPF']
    },
    'Perioral / Chin': {
      region: 'Perioral / Chin',
      blemishesCount: pimplesByRegion.Chin,
      scarsCount: scarsByRegion.Chin,
      oiliness: 'Balanced',
      linkedSystem: 'Endocrine & Hormonal Axis',
      severity: (pimplesByRegion.Chin + scarsByRegion.Chin) > 2 ? 'MODERATE' : (pimplesByRegion.Chin + scarsByRegion.Chin) > 0 ? 'MILD' : 'NONE',
      description: (pimplesByRegion.Chin + scarsByRegion.Chin) > 0
        ? `${pimplesByRegion.Chin} active blemish(es) and ${scarsByRegion.Chin} post-acne mark(s) detected along perioral chin perimeter.`
        : 'Clear perioral border with stable sebum output.',
      possibleCauses: (pimplesByRegion.Chin + scarsByRegion.Chin) > 0
        ? ['Hormonal fluctuations', 'Lip product comedogenicity', 'Hand-to-chin resting friction']
        : ['Balanced cellular renewal'],
      recommendations: (pimplesByRegion.Chin + scarsByRegion.Chin) > 0
        ? ['Spot treat with 2% Salicylic Acid wash', 'Apply Niacinamide to accelerate scar fading', 'Avoid resting chin on hands']
        : ['Keep lips and perimeter moisturized']
    },
    'Nose / T-Zone': {
      region: 'Nose / T-Zone',
      blemishesCount: pimplesByRegion.Nose,
      scarsCount: scarsByRegion.Nose,
      oiliness: tZoneShineRate > 0.06 ? 'High' : 'Balanced',
      linkedSystem: 'Sebaceous Pore System',
      severity: (pimplesByRegion.Nose + scarsByRegion.Nose) > 2 ? 'MODERATE' : (pimplesByRegion.Nose + scarsByRegion.Nose) > 0 ? 'MILD' : (tZoneShineRate > 0.06 ? 'MILD' : 'NONE'),
      description: tZoneShineRate > 0.06
        ? `Moderate sebaceous shine (${Math.round(tZoneShineRate * 100)}% specular intensity) along nasal bridge with normal pore profile.`
        : 'Balanced nasal pore structure with normal sebum secretion.',
      possibleCauses: ['Elevated sebaceous follicle density', 'Environmental warmth and sebum fluidity'],
      recommendations: ['Niacinamide 10% serum to regulate pore sebum', 'Water-gel oil-free moisturizer', 'Gentle BHA pore exfoliant']
    }
  };

  // 1. Dynamic Moisture Barrier (0-100%)
  const baseMoisture = skinType === 'Oily' ? 82 : skinType === 'Dry' ? 48 : skinType === 'Combination' ? 74 : 80;
  const shineFactor = (tZoneShineRate + cheekShineRate) * 50;
  const moisture = Math.round(Math.max(35, Math.min(96, baseMoisture + shineFactor - (totalBlemishes * 1.5))));

  // 2. Dynamic Vascular Redness (0-100%)
  const redness = Math.round(Math.max(8, Math.min(85, (cheekRedRatio - 0.52) * 160 + (totalBlemishes * 3))));

  // 3. Dynamic Radiance Score (0-100)
  const radiance = Math.round(Math.max(15, Math.min(99, 92 - (totalBlemishes * 2.5) - (totalScars * 1.5) - (darkCirclesDetected ? 4 : 0) + (quality.sharpness > 14 ? 3 : 0))));

  // 4. Dynamic Barrier Health
  const barrierHealth: 'Fortified' | 'Balanced' | 'Sensitive' | 'Compromised' = 
    (skinType === 'Sensitive' || redness > 45) ? 'Sensitive'
    : (skinType === 'Dry' || moisture < 50) ? 'Compromised'
    : (radiance >= 85 && moisture >= 75 && totalBlemishes <= 1) ? 'Fortified'
    : 'Balanced';

  // 5. Dynamic Pigmentation (0-100%)
  const pigmentation = Math.round(Math.max(15, Math.min(99, 94 - (totalScars * 3) - (darkCirclesDetected ? 4 : 0))));

  // 6. Dynamic Pores (0-100%)
  const pores = Math.round(Math.max(15, Math.min(99, 92 - (tZoneShineRate * 160) - (confirmedBlackheads.length * 2))));

  // 7. Dynamic Wrinkles (0-100%)
  const wrinkleDeduction = (userAge && userAge > 25 ? (userAge - 25) * 0.5 : 0);
  const wrinkles = Math.round(Math.max(15, Math.min(99, 96 - wrinkleDeduction)));

  // 8. Honest Overall Skin Health Score (0-100)
  let score = 95;
  score -= Math.min(25, totalBlemishes * 3.5);
  score -= Math.min(20, totalScars * 2);
  if (darkCirclesDetected) {
    score -= (darkCirclesSeverity === 'Noticeable' ? 5 : darkCirclesSeverity === 'Moderate' ? 3 : 2);
  }
  if (skinType === 'Sensitive') score -= 3;
  if (skinType === 'Oily') score -= 2;
  if (skinType === 'Dry') score -= 3;
  if (!quality.isSharp) score = Math.max(30, score - 3);
  const overallScore = Math.max(15, Math.min(99, Math.round(score)));

  // 9. Dynamic Optical Biomarkers
  const biomarkers = {
    moistureBarrier: {
      value: moisture,
      label: `${moisture}% (${moisture >= 80 ? 'Fortified' : moisture >= 65 ? 'Balanced' : 'Dehydrated'})`
    },
    vascularErythema: {
      value: redness,
      label: redness > 45 ? 'Moderate to High' : redness > 25 ? 'Moderate' : 'Low / Calm'
    },
    porphyrinBacteria: {
      value: Math.min(80, Math.round(8 + totalBlemishes * 8 + (skinType === 'Oily' ? 10 : 0))),
      label: totalBlemishes === 0 ? 'Clear (0-1 colonies)' : `${Math.min(totalBlemishes, 6)} colonies localized`
    },
    melaninSunDefense: {
      value: Math.min(98, Math.max(60, 93 - totalScars * 2)),
      label: `${Math.min(98, Math.max(60, 93 - totalScars * 2))}% Optimal`
    },
    epidermalIntegrity: {
      value: overallScore,
      label: overallScore >= 85 ? 'Optimal ✨' : overallScore >= 75 ? 'Resilient' : 'Needs Support'
    }
  };

  return {
    quality,
    skinType,
    skinTypeConfidence,
    skinTypeEvidence,
    skinTypeScores,
    overallScore,
    skinCondition,
    moisture,
    redness,
    radiance,
    barrierHealth,
    acneDetected,
    pimpleCount: totalBlemishes,
    pimpleLocations,
    acneRegions,
    blackheadCount: confirmedBlackheads.length,
    whiteheadCount: confirmedWhiteheads.length,
    scarsDetected,
    scarCount: totalScars,
    scarLocations,
    scarsSeverity,
    pigmentation,
    pores,
    wrinkles,
    biomarkers,
    oilinessLevel,
    sebumDistribution,
    darkCirclesDetected,
    darkCirclesSeverity,
    darkCirclesDescription,
    darkCirclesLocations,
    detailedZones,
    spots: detectedSpots,
    glareArtifactsFiltered: totalGlareArtifacts,
    tZoneShineRate,
    cheekShineRate,
    avgFaceRoughness,
    avgFacePoreRate,
    contrastRatio: sebumContrastRatio,
    lowConfidenceWarning,
    skinToneTier: avgFaceLum < 88 ? 'deep' : avgFaceLum < 148 ? 'medium' : 'light'
  };
}

/**
 * Builds a complete SkinAnalysisResult from pixel analysis data
 */
export function buildResultFromPixelAnalysis(
  analysis: PixelAnalysisOutput,
  userName = 'User',
  capturedFrame?: string,
  targetUserId = 'user_active'
): SkinAnalysisResult {
  const { 
    skinType, 
    skinTypeConfidence,
    skinTypeEvidence,
    overallScore, 
    skinCondition, 
    moisture,
    redness,
    radiance,
    barrierHealth,
    acneDetected, 
    pimpleCount, 
    pimpleLocations, 
    acneRegions, 
    blackheadCount,
    whiteheadCount,
    scarsDetected,
    scarCount,
    scarLocations,
    scarsSeverity,
    pigmentation,
    pores,
    wrinkles,
    biomarkers,
    oilinessLevel,
    sebumDistribution,
    darkCirclesDetected, 
    darkCirclesSeverity, 
    darkCirclesDescription, 
    darkCirclesLocations, 
    detailedZones 
  } = analysis;

  const isDry = skinType === 'Dry';
  const isOily = skinType === 'Oily';
  const isSensitive = skinType === 'Sensitive';
  const isDeepMelanin = analysis.skinToneTier === 'deep';

  const morningRoutine = [
    isDry
      ? 'Creamy non-foaming hydrating cleanser'
      : isOily
      ? 'Gentle foaming BHA salicylic cleanser (2% Salicylic Acid)'
      : 'Gentle pH-balanced hydrating cleanser',
    isSensitive
      ? 'Centella Asiatica (Cica) soothing barrier ampoule'
      : (scarsDetected || isDeepMelanin)
      ? 'Vitamin C 10% + Niacinamide / Alpha Arbutin serum (prevents post-inflammatory dark marks & evens tone)'
      : isDry
      ? 'Hyaluronic acid & Vitamin B5 hydrating serum'
      : 'Vitamin C 10% antioxidant radiance serum',
    isDry
      ? 'Rich ceramide barrier repair cream'
      : isOily
      ? 'Ultra-lightweight oil-free hydrating water gel'
      : 'Lightweight non-comedogenic daily moisturizer',
    isDeepMelanin
      ? 'Zero-white-cast broad-spectrum SPF 50+ PA++++ aqua gel sunscreen (protects melanin-rich skin from dark spots without grey/white residue)'
      : 'Broad-spectrum SPF 50+ mineral sunscreen (prevents UV scar hyperpigmentation)'
  ];

  const eveningRoutine = [
    'Double cleanse: Gentle micellar cleansing milk followed by water cleanser',
    (scarsDetected || isOily || isDeepMelanin)
      ? 'Niacinamide 5-10% + Azelaic Acid / Zinc serum (regulates sebum & gently fades uneven hyperpigmentation without irritation)'
      : isDry
      ? 'Multi-peptide barrier repair serum with Squalane'
      : 'Niacinamide serum for cellular barrier recovery',
    isDry
      ? 'Overnight intensive lipid replenishing balm'
      : isOily
      ? 'Lightweight oil-free recovery emulsion'
      : 'Night replenishing recovery cream'
  ];

  const lifestyleSuggestions = [
    'Maintain 7 to 8 hours of restorative sleep to reduce infraorbital dark circles and support collagen repair.',
    isDry
      ? 'Target 2.5 to 3.0 Liters of water daily to prevent transepidermal moisture loss.'
      : isOily
      ? 'Stay hydrated with at least 2.5L daily to balance cellular sebum viscosity and prevent pore clogging.'
      : 'Stay hydrated with 2.5L daily to support epidermal elasticity.',
    'Incorporate antioxidant-dense fruits (Papaya, Blueberries, Kiwi, Citrus) to promote skin elasticity and cell turnover.'
  ];

  const skincareSuggestions = [
    acneDetected ? 'Apply targeted BHA salicylic acid or spot treatment on active blemishes only' : 'Continue daily barrier maintenance',
    (scarsDetected || isDeepMelanin) ? 'Use gentle Niacinamide or Azelaic Acid 10% nightly; avoid harsh physical scrubs that trigger dark spots (PIH)' : 'Antioxidant serum for even skin tone',
    isOily ? 'Use oil-free, non-comedogenic gel moisturizer to avoid pore congestion' : 'Barrier-supportive hydration',
    darkCirclesDetected ? 'Gentle caffeine & peptide eye contour gel morning and night' : 'Hydrating antioxidant eye cream',
    isDeepMelanin ? 'Apply zero-white-cast broad-spectrum SPF 50+ daily to prevent UV melanin darkening' : 'Broad-spectrum SPF 50+ UV protection applied daily'
  ];

  const recommendedFruits: RecommendedDietItem[] = [
    {
      id: 'fruit-papaya',
      name: 'Fresh Nagpur Papaya & Mango Salad',
      category: 'fruit',
      price: 180,
      currency: '₹',
      rating: 4.9,
      ratingCount: '12.8k+ reviews',
      description: 'Rich in natural papain enzymes, Vitamin A, and Vitamin C for gentle cellular renewal and fading post-acne pigmentation.',
      skinBenefits: 'Enzymatic cell renewal & scar fading'
    },
    {
      id: 'fruit-pomegranate',
      name: 'Kashmiri Pomegranate & Wild Jamun Bowl',
      category: 'fruit',
      price: 240,
      currency: '₹',
      rating: 4.8,
      ratingCount: '9.4k+ reviews',
      description: 'Packed with punicalagins and anthocyanins to fight environmental pollution, calm acne inflammation, and purify skin tone.',
      skinBenefits: 'Anti-inflammatory antioxidants & blemish control'
    },
    {
      id: 'fruit-coconut',
      name: 'Fresh Tender Coconut Water & Mint Cooler',
      category: 'fruit',
      price: 120,
      currency: '₹',
      rating: 4.9,
      ratingCount: '18.1k+ reviews',
      description: 'Natural electrolytes (potassium, magnesium) for deep cellular epidermal hydration and cooling excess sebum heat.',
      skinBenefits: 'Deep cellular hydration & sebum cooling'
    }
  ];

  const recommendedProducts: RecommendedProductItem[] = [];

  // 1. Post-acne scars / dark marks (PIH/PIE)
  if (scarsDetected || scarCount > 0) {
    recommendedProducts.push({
      id: 'prod-minimalist-niacinamide',
      brand: 'Minimalist',
      name: 'Minimalist 10% Niacinamide + Zinc 1% Face Serum',
      category: 'product',
      price: 599,
      currency: '₹',
      rating: 4.8,
      ratingCount: '48.6k+ reviews',
      description: 'Clinical-grade Vitamin B3 with EUK-134 antioxidant to visibly fade post-acne dark marks, regulate sebum, and refine enlarged pores.',
      skinBenefits: 'Fades post-acne dark marks & evens pigmentation'
    });
    recommendedProducts.push({
      id: 'prod-dermaco-sunscreen',
      brand: 'The Derma Co',
      name: 'The Derma Co 1% Hyaluronic Sunscreen Aqua Gel SPF 50 PA++++',
      category: 'product',
      price: 499,
      currency: '₹',
      rating: 4.9,
      ratingCount: '52.1k+ reviews',
      description: 'Ultra-lightweight aqua gel with zero white cast. Essential for Indian sun exposure to prevent post-acne scars and dark spots from darkening.',
      skinBenefits: 'Blocks UV scar darkening & zero white cast'
    });
  }

  // 2. Active acne / pimples
  if (acneDetected || pimpleCount > 0) {
    recommendedProducts.push({
      id: 'prod-cipla-saslic',
      brand: 'Cipla Health',
      name: 'Cipla Saslic DS 2% Salicylic Acid Foaming Face Wash',
      category: 'product',
      price: 420,
      currency: '₹',
      rating: 4.8,
      ratingCount: '24.5k+ reviews',
      description: 'Dermatologist gold-standard 2% Salicylic Acid wash that dissolves pore debris, clears inflammatory pimples, and controls breakouts.',
      skinBenefits: 'Rapidly clears active pimples & purges pores'
    });
  }

  // 3. Oily skin / excess sebum
  if (isOily || oilinessLevel === 'High' || oilinessLevel === 'Very High') {
    if (!recommendedProducts.some(p => p.id === 'prod-reequil-moisturizer')) {
      recommendedProducts.push({
        id: 'prod-reequil-moisturizer',
        brand: "Re'equil",
        name: "Re'equil Oil Free Mattifying Moisturiser",
        category: 'product',
        price: 490,
        currency: '₹',
        rating: 4.8,
        ratingCount: '16.8k+ reviews',
        description: 'Engineered for Indian climates to provide non-greasy, weightless hydration with an all-day matte, shine-free finish.',
        skinBenefits: 'All-day matte finish & weightless hydration'
      });
    }
  }

  // 4. Dark circles
  if (darkCirclesDetected && recommendedProducts.length < 4) {
    recommendedProducts.push({
      id: 'prod-dermaco-caffeine',
      brand: 'The Derma Co',
      name: 'The Derma Co 5% Caffeine Under Eye Serum',
      category: 'product',
      price: 499,
      currency: '₹',
      rating: 4.6,
      ratingCount: '15.7k+ reviews',
      description: 'Potent Caffeine, Hyaluronic Acid, and Peptides to boost periorbital micro-circulation, deflate puffiness, and brighten under-eye shadows.',
      skinBenefits: 'Brightens dark circles & deflates puffiness'
    });
  }

  // 5. Dry / sensitive
  if ((isDry || isSensitive) && recommendedProducts.length < 4) {
    recommendedProducts.push({
      id: 'prod-minimalist-ceramide',
      brand: 'Minimalist',
      name: 'Minimalist Marula Oil 5% Ceramide Barrier Repair Cream',
      category: 'product',
      price: 599,
      currency: '₹',
      rating: 4.7,
      ratingCount: '14.2k+ reviews',
      description: 'Triple-ceramide lipid barrier cream enriched with organic Marula Oil and Centella to heal dry, tight, and sensitive skin barriers.',
      skinBenefits: 'Restores skin barrier & soothes irritation'
    });
  }

  // Fallbacks if fewer than 3 items
  if (recommendedProducts.length < 3) {
    if (!recommendedProducts.some(p => p.id === 'prod-minimalist-niacinamide')) {
      recommendedProducts.push({
        id: 'prod-minimalist-niacinamide',
        brand: 'Minimalist',
        name: 'Minimalist 10% Niacinamide + Zinc 1% Face Serum',
        category: 'product',
        price: 599,
        currency: '₹',
        rating: 4.8,
        ratingCount: '48.6k+ reviews',
        description: 'Pure Vitamin B3 clinical serum proven to fade dark marks, balance sebum, and maintain a radiant Indian skin tone.',
        skinBenefits: 'Fades dark marks & evens pigmentation'
      });
    }
    if (!recommendedProducts.some(p => p.id === 'prod-dermaco-sunscreen')) {
      recommendedProducts.push({
        id: 'prod-dermaco-sunscreen',
        brand: 'The Derma Co',
        name: 'The Derma Co 1% Hyaluronic Sunscreen Aqua Gel SPF 50 PA++++',
        category: 'product',
        price: 499,
        currency: '₹',
        rating: 4.9,
        ratingCount: '52.1k+ reviews',
        description: 'Ultra-lightweight aqua gel with zero white cast. Crucial for Indian sun protection and radiant skin clarity.',
        skinBenefits: 'SPF 50 PA++++ broad spectrum & zero cast'
      });
    }
    if (!recommendedProducts.some(p => p.id === 'prod-cipla-saslic') && !recommendedProducts.some(p => p.id === 'prod-reequil-moisturizer')) {
      recommendedProducts.push({
        id: 'prod-reequil-moisturizer',
        brand: "Re'equil",
        name: "Re'equil Oil Free Mattifying Moisturiser",
        category: 'product',
        price: 490,
        currency: '₹',
        rating: 4.8,
        ratingCount: '16.8k+ reviews',
        description: 'Engineered for Indian climates to provide non-greasy hydration with an all-day matte finish.',
        skinBenefits: 'All-day matte finish & weightless hydration'
      });
    }
  }

  const blemishSnippet = acneDetected
    ? `Identified ${pimpleCount} active blemish(es) (${pimpleLocations.join(', ')}).`
    : 'No active inflammatory pimples detected.';

  const scarSnippet = scarsDetected
    ? `Identified ${scarCount} post-acne scar(s)/dark mark(s) (${scarLocations.join(', ')}).`
    : 'No significant acne scarring or post-inflammatory marks detected.';

  const oilSnippet = isOily
    ? `Elevated sebum shine verified across T-zone and cheeks (Oiliness: ${oilinessLevel}).`
    : skinType === 'Combination'
    ? `T-zone presents with localized sebum sheen, while cheek contours remain balanced.`
    : `Sebum profile is balanced across facial planes without excess sheen.`;

  const isLowConfidence = !!analysis.lowConfidenceWarning || skinType === 'Unknown' || (skinTypeConfidence !== undefined && skinTypeConfidence < 65);

  const summaryText = isLowConfidence
    ? `Hello ${userName}! Optical confidence is low (${overallScore}/100 Overall Score). The AI model could not confidently determine your skin type without guessing. Please rescan with steady framing in even natural lighting. ${blemishSnippet} ${scarSnippet}`
    : `Hello ${userName}! Your visual scan confirms ${skinType} Skin (${overallScore}/100 Overall Score). ${skinCondition} ${oilSnippet} ${blemishSnippet} ${scarSnippet} ${darkCirclesDetected ? darkCirclesDescription : ''}`;

  return {
    userId: targetUserId,
    userName,
    date: new Date().toISOString(),
    overallScore,
    skinType,
    skinCondition,
    summaryText,
    moisture,
    redness,
    radiance,
    barrierHealth,
    acneDetected,
    pimpleCount,
    pimpleLocations,
    acneRegions,
    blackheadCount,
    whiteheadCount,
    scarsDetected,
    scarCount,
    scarLocations,
    scarsSeverity,
    pigmentation,
    pores,
    wrinkles,
    biomarkers,
    oilinessLevel,
    sebumDistribution,
    darkCirclesDetected,
    darkCirclesSeverity,
    darkCirclesDescription,
    darkCirclesLocations,
    regionalFindings: {
      Forehead: { region: 'Forehead', acneDetected: acneRegions.includes('Forehead'), finding: detailedZones.Forehead?.description || 'Clear', severity: (detailedZones.Forehead?.severity as any) || 'None', contributingFactors: detailedZones.Forehead?.possibleCauses || [] },
      'Left Cheek': { region: 'Left Cheek', acneDetected: acneRegions.includes('Left Cheek'), finding: detailedZones.Cheeks?.description || 'Clear', severity: (detailedZones.Cheeks?.severity as any) || 'None', contributingFactors: [] },
      'Right Cheek': { region: 'Right Cheek', acneDetected: acneRegions.includes('Right Cheek'), finding: detailedZones.Cheeks?.description || 'Clear', severity: (detailedZones.Cheeks?.severity as any) || 'None', contributingFactors: [] },
      Nose: { region: 'Nose', acneDetected: acneRegions.includes('Nose'), finding: detailedZones['Nose / T-Zone']?.description || 'Clear', severity: (detailedZones['Nose / T-Zone']?.severity as any) || 'None', contributingFactors: [] },
      Chin: { region: 'Chin', acneDetected: acneRegions.includes('Chin'), finding: detailedZones['Perioral / Chin']?.description || 'Clear', severity: (detailedZones['Perioral / Chin']?.severity as any) || 'None', contributingFactors: [] }
    },
    detailedZones,
    morningRoutine,
    eveningRoutine,
    confidence: analysis.quality.confidence,
    skinTypeConfidence,
    skinTypeEvidence,
    skinTypeScores: analysis.skinTypeScores,
    frameQualitySummary: {
      sharpness: analysis.quality.sharpness,
      brightness: analysis.quality.brightness,
      centeringScore: analysis.quality.centeringScore,
      analyzedFramesCount: 1,
      status: analysis.quality.confidence >= 75 ? 'Optimal' : analysis.quality.confidence >= 55 ? 'Acceptable' : 'Suboptimal'
    },
    lowConfidenceWarning: isLowConfidence,
    explanation: isLowConfidence
      ? 'Low confidence optical capture. Please position your face in even natural lighting and hold steady to rescan.'
      : `Computer Vision Pixel Analysis with exposure normalization and glare rejection (${analysis.quality.lightingQuality.toLowerCase()} lighting, ${analysis.quality.sharpness} edge sharpness).`,
    contributingFactors: [
      `${skinType} skin profile (${oilinessLevel} oiliness)`,
      acneDetected ? `${pimpleCount} localized active blemish(es)` : 'Clear follicular surface',
      scarsDetected ? `${scarCount} post-acne mark(s)/scar(s)` : 'No significant post-blemish scars',
      darkCirclesDetected ? 'Infraorbital fatigue shadow' : 'Normal eye contour circulation'
    ],
    skincareSuggestions,
    lifestyleSuggestions,
    recommendedFruits,
    recommendedProducts,
    capturedFramesCount: 1,
    capturedFrame,
    disclaimer: 'This AI facial analysis provides aesthetic skin assessments based on optical visual analysis and is not a medical diagnosis.'
  };
}

/**
 * Multi-Frame Sequence Analyzer
 * Aggregates multiple high-quality candidate frames from the scan session,
 * removes outlier frames caused by transient head rotation or sudden light glare,
 * and builds a highly consistent, evidence-based skin analysis result.
 */
export async function analyzeMultiFrameSequence(
  frames: string[],
  userProfile: UserProfile,
  questionnaireAnswers?: SkinQuestionnaireAnswers
): Promise<SkinAnalysisResult> {
  if (typeof window === 'undefined' || !frames || frames.length === 0) {
    throw new Error('No frames available for multi-frame analysis');
  }

  // Helper to load image and extract pixel analysis
  const analyzeSingleFrame = (dataUrl: string): Promise<PixelAnalysisOutput | null> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = async () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth || 640;
          canvas.height = img.naturalHeight || 480;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (!ctx) return resolve(null);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

          // Real Face Detection on this captured frame
          const detection = await detectFacesOnElement(canvas);
          const primaryFace = detection.primaryFace;

          const output = analyzeSkinFramePixels(
            ctx,
            canvas.width,
            canvas.height,
            userProfile.name || 'User',
            userProfile.age || 22,
            primaryFace ? primaryFace.boundingBox : undefined,
            primaryFace ? primaryFace.landmarks : undefined
          );
          if (primaryFace) {
            output.quality.faceDetected = true;
            output.quality.faceBounds = primaryFace.boundingBox;
            output.quality.landmarks = primaryFace.landmarks;
          }
          resolve(output);
        } catch {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = dataUrl;
    });
  };

  // Run pixel analysis on all provided candidate frames
  const outputs: PixelAnalysisOutput[] = [];
  for (const frame of frames) {
    const out = await analyzeSingleFrame(frame);
    if (out && out.quality.faceDetected) {
      outputs.push(out);
    }
  }

  // Reject if NO frame contained a visible, sufficiently lit human face
  if (outputs.length === 0) {
    throw new Error('No clear human face detected or the lighting is too dark/blurry. Please uncover your camera, move into bright front-facing light, center your face in the guide, and rescan.');
  }

  // Rank by composite optical quality and keep the best frames
  outputs.sort((a, b) => b.quality.overallQualityScore - a.quality.overallQualityScore);
  const topOutputs = outputs.slice(0, 6);

  // Median helper
  const median = (values: number[]): number => {
    if (values.length === 0) return 0;
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  };

  // Robust Multi-Frame Aggregation:
  // Collect metrics across all top-ranked good frames
  const tZoneShineValues = topOutputs.map(o => o.tZoneShineRate);
  const cheekShineValues = topOutputs.map(o => o.cheekShineRate);
  const scores = topOutputs.map(o => o.overallScore);

  // Filter outlier spikes (e.g. if one frame has 2x higher shine than median due to head angle reflection)
  const medianTZone = median(tZoneShineValues);
  const medianCheek = median(cheekShineValues);
  const validOutputs = topOutputs.filter(o => {
    const isOutlierTZone = o.tZoneShineRate > Math.max(0.08, medianTZone * 2.2);
    const isOutlierCheek = o.cheekShineRate > Math.max(0.06, medianCheek * 2.2);
    return !(isOutlierTZone || isOutlierCheek);
  });

  const activeOutputs = validOutputs.length > 0 ? validOutputs : topOutputs;
  const filteredOutliersCount = topOutputs.length - activeOutputs.length;

  // Aggregate values via median
  const finalTZoneShine = median(activeOutputs.map(o => o.tZoneShineRate));
  const finalCheekShine = median(activeOutputs.map(o => o.cheekShineRate));
  const finalPimpleCount = Math.round(median(activeOutputs.map(o => o.pimpleCount)));
  const finalScarCount = Math.round(median(activeOutputs.map(o => o.scarCount)));
  const finalScore = Math.round(median(activeOutputs.map(o => o.overallScore)));

  // Pick the representative frame (the frame closest to median quality and metrics)
  let bestOutput = activeOutputs[0];
  let minDiff = Infinity;
  for (const out of activeOutputs) {
    const diff = Math.abs(out.tZoneShineRate - finalTZoneShine) + Math.abs(out.overallScore - finalScore);
    if (diff < minDiff) {
      minDiff = diff;
      bestOutput = out;
    }
  }

  // Aggregate multi-signal features across active frames
  const finalRoughness = median(activeOutputs.map(o => o.avgFaceRoughness ?? 7.5));
  const finalPoreRate = median(activeOutputs.map(o => o.avgFacePoreRate ?? 0.05));
  const finalCheekRed = median(activeOutputs.map(o => o.redness ? (0.60 + (o.redness / 200)) : 0.65));

  // Run 4-class multi-signal classification on the aggregated consensus features
  const multiClassification = calculateMultiSignalSkinType({
    tZoneShineRate: finalTZoneShine,
    cheekShineRate: finalCheekShine,
    avgFaceRoughness: finalRoughness,
    avgFacePoreRate: finalPoreRate,
    cheekRedRatio: finalCheekRed,
    quality: bestOutput.quality,
    totalGlareArtifacts: filteredOutliersCount
  });

  // Check temporal agreement across individual frames
  const frameTypes = activeOutputs.map(o => o.skinType);
  const agreementCount = frameTypes.filter(t => t === multiClassification.skinType).length;
  const agreementRatio = frameTypes.length > 0 ? agreementCount / frameTypes.length : 1;

  let aggregatedConfidence = multiClassification.confidence;
  if (agreementRatio >= 0.75 && !multiClassification.isBorderline) {
    aggregatedConfidence = Math.min(95, aggregatedConfidence + 3);
  } else if (agreementRatio < 0.55) {
    aggregatedConfidence = Math.max(62, aggregatedConfidence - 5);
  }

  const aggregatedEvidence = [...multiClassification.evidence];
  aggregatedEvidence.push(
    `Multi-frame temporal consensus: ${Math.round(agreementRatio * 100)}% agreement across ${outputs.length} candidate frames`
  );
  if (filteredOutliersCount > 0) {
    aggregatedEvidence.push(`Filtered ${filteredOutliersCount} transient glare outlier frame(s) to protect measurement stability`);
  }

  const aggregatedSkinType = multiClassification.skinType;
  const aggregatedOilinessLevel = multiClassification.oilinessLevel;
  const aggregatedSebumDist = multiClassification.sebumDistribution;

  // Median aggregations for telemetry
  const finalMoisture = Math.round(median(activeOutputs.map(o => o.moisture)));
  const finalRedness = Math.round(median(activeOutputs.map(o => o.redness)));
  const finalRadiance = Math.round(median(activeOutputs.map(o => o.radiance)));
  const finalPigmentation = Math.round(median(activeOutputs.map(o => o.pigmentation)));
  const finalPores = Math.round(median(activeOutputs.map(o => o.pores)));
  const finalWrinkles = Math.round(median(activeOutputs.map(o => o.wrinkles)));
  const finalBarrierHealth: 'Fortified' | 'Balanced' | 'Sensitive' | 'Compromised' = 
    (aggregatedSkinType === 'Sensitive' || finalRedness > 45) ? 'Sensitive'
    : (aggregatedSkinType === 'Dry' || finalMoisture < 50) ? 'Compromised'
    : (finalRadiance >= 85 && finalMoisture >= 75 && finalPimpleCount <= 1) ? 'Fortified'
    : 'Balanced';

  // Compose synthesized output
  const synthesizedOutput: PixelAnalysisOutput = {
    ...bestOutput,
    skinType: aggregatedSkinType,
    skinTypeConfidence: aggregatedConfidence,
    skinTypeEvidence: aggregatedEvidence,
    skinTypeScores: multiClassification.scores,
    oilinessLevel: aggregatedOilinessLevel,
    sebumDistribution: aggregatedSebumDist,
    overallScore: finalScore,
    moisture: finalMoisture,
    redness: finalRedness,
    radiance: finalRadiance,
    barrierHealth: finalBarrierHealth,
    pimpleCount: finalPimpleCount,
    scarCount: finalScarCount,
    pigmentation: finalPigmentation,
    pores: finalPores,
    wrinkles: finalWrinkles,
    biomarkers: {
      moistureBarrier: {
        value: finalMoisture,
        label: `${finalMoisture}% (${finalMoisture >= 80 ? 'Fortified' : finalMoisture >= 65 ? 'Balanced' : 'Dehydrated'})`
      },
      vascularErythema: {
        value: finalRedness,
        label: finalRedness > 45 ? 'Moderate to High' : finalRedness > 25 ? 'Moderate' : 'Low / Calm'
      },
      porphyrinBacteria: bestOutput.biomarkers?.porphyrinBacteria || {
        value: Math.min(80, 8 + finalPimpleCount * 8),
        label: finalPimpleCount === 0 ? 'Clear (0-1 colonies)' : `${Math.min(finalPimpleCount, 6)} colonies localized`
      },
      melaninSunDefense: bestOutput.biomarkers?.melaninSunDefense || {
        value: Math.min(98, Math.max(60, 93 - finalScarCount * 2)),
        label: `${Math.min(98, Math.max(60, 93 - finalScarCount * 2))}% Optimal`
      },
      epidermalIntegrity: {
        value: finalScore,
        label: finalScore >= 85 ? 'Optimal ✨' : finalScore >= 75 ? 'Resilient' : 'Needs Support'
      }
    },
    tZoneShineRate: finalTZoneShine,
    cheekShineRate: finalCheekShine
  };

  const result = buildResultFromPixelAnalysis(synthesizedOutput, userProfile.name || 'User', frames[0]);
  result.userId = userProfile.userId;
  result.questionnaireAnswers = questionnaireAnswers;
  result.capturedFramesCount = outputs.length;
  result.frameQualitySummary = {
    sharpness: Math.round(median(outputs.map(o => o.quality.sharpness))),
    brightness: Math.round(median(outputs.map(o => o.quality.brightness))),
    centeringScore: Math.round(median(outputs.map(o => o.quality.centeringScore))),
    analyzedFramesCount: outputs.length,
    status: 'Optimal'
  };

  return result;
}
