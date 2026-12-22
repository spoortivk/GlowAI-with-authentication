import dotenv from "dotenv";
dotenv.config();

import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import nodemailer from "nodemailer";
import {
  handleGetProvidersStatus,
  handleGenerateVoice,
  handleVideoGenerate,
  handleCreatorGenerate,
  generateCreativeStoryPackage,
  executeElevenLabsVoice,
  getEnvKey,
  handleDetectVideoConfig,
  handleModifyVideoConfig,
  handleGetInspireMeIdeas,
  handleGenerateFinalVideo,
  handleGenerateThumbnail
} from "./server/creatorStudioHandler";
import {
  detectVideoIntent,
  parseVideoConfigFromPrompt,
  applyConversationalModification,
  INSPIRE_ME_IDEAS
} from "./server/videoIntentEngine";


async function startServer() {
  const app = express();
  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

  // Increase body size limit for multi-frame image payloads
  app.use(express.json({ limit: "50mb" }));

  // Serve locally generated and assembled MP4 videos statically
  const publicVideosDir = path.join(process.cwd(), "public", "generated-videos");
  if (!fs.existsSync(publicVideosDir)) {
    fs.mkdirSync(publicVideosDir, { recursive: true });
  }
  app.use("/generated-videos", express.static(publicVideosDir));

  // Initialize Gemini API client lazily / on route invocation with optional client-supplied key
  function getAiClient(customKey?: string): GoogleGenAI | null {
    const apiKey = customKey || process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
      return null;
    }
    return new GoogleGenAI({ apiKey });
  }

  // Helper to query Gemini with fast timeout and active model fallback chain
  async function generateContentWithRetry(ai: GoogleGenAI, contents: any, config: any = {}) {
    // Active Gemini models ordered by lowest latency and reliability
    const models = ["gemini-3-flash-preview", "gemini-3.5-flash-lite", "gemini-3.6-flash"];
    let lastErr: any = null;

    for (const model of models) {
      try {
        // 20-second timeout promise for multimodal vision reasoning
        const timeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error(`Timeout calling model ${model}`)), 20000)
        );

        const callPromise = ai.models.generateContent({
          model,
          contents,
          config
        });

        const res: any = await Promise.race([callPromise, timeoutPromise]);
        if (res && res.text) {
          return res;
        }
      } catch (err: any) {
        console.warn(`Gemini call [Model: ${model}] error:`, err?.message || err);
        lastErr = err;
      }
    }
    throw lastErr;
  }

  // Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", service: "GlowAI API" });
  });

  // Multimodal Facial Skin Analysis API
  app.post("/api/analyze-skin", async (req, res) => {
    try {
      const { frames, userProfile, questionnaireAnswers, apiKey, qualityMetrics } = req.body;
      const customKey = (req.headers["x-gemini-api-key"] as string) || apiKey;

      if (!frames || !Array.isArray(frames) || frames.length === 0) {
        return res.status(400).json({ error: "No image frames provided for skin scan analysis." });
      }

      const ai = getAiClient(customKey);

      // Use the best candidate frames directly (up to 4 frames for multi-frame reasoning)
      const sampledFrames = frames.slice(0, 4);

      const imageParts = sampledFrames.map((frameDataUrl: string) => {
        const mimeMatch = typeof frameDataUrl === "string" ? frameDataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,/) : null;
        const mimeType = mimeMatch ? mimeMatch[1] : "image/jpeg";
        const base64Data = String(frameDataUrl).replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, "");
        return {
          inlineData: {
            data: base64Data,
            mimeType
          }
        };
      });

      const name = userProfile?.name || 'User';
      const age = userProfile?.age || 22;
      const occupation = userProfile?.occupation || 'Individual';
      const primaryConcern = userProfile?.primaryConcern || 'Skin Health & Radiance';
      const selfReportedSkinType = userProfile?.skinType || 'Unknown';

      const questionnaireText = questionnaireAnswers ? `
USER LIFESTYLE & HABITS QUESTIONNAIRE:
- Q1 Sleep Duration: ${questionnaireAnswers.sleepHours || 'Not specified'}
- Q2 Water Intake: ${questionnaireAnswers.waterIntake || 'Not specified'}
- Q3 Stress Level: ${questionnaireAnswers.stressLevel || 'Not specified'}
- Q4 SPF Routine: ${questionnaireAnswers.spfUsage || 'Not specified'}
- Q5 Diet & Fruit Habits: ${questionnaireAnswers.dietHabit || 'Not specified'}
- Q6 Sensitivity & Flare-ups: ${questionnaireAnswers.sensitivity || 'Not specified'}
` : '';

      const prompt = `
You are a board-certified clinical dermatologist and expert computer vision skin diagnostic system.
You are performing a rigorous, objective, and unbiased visual dermatological evaluation of the provided facial photo(s).

User Profile Context:
- Name: ${name}
- Age: ${age}
- Occupation: ${occupation}
- Primary Concern: ${primaryConcern}
- Self-Reported Skin Type Baseline (for reference only): ${selfReportedSkinType}
${questionnaireText}

CRITICAL OBJECTIVE DERMATOLOGY EVALUATION PROTOCOL:
1. FACE & IMAGE QUALITY VERIFICATION:
   - First examine if a real, unobstructed human face is clearly visible in the image(s).
   - If NO human face is visible, OR if the camera lens is covered / pitch black / extremely underexposed so skin texture cannot be inspected, OR if the image is severely blurry/obscured (e.g. only wall, ceiling, hand, object, or black screen), set "faceDetected": false and "error": "Image is too dark, blurry, or no clear human face is visible. Uncover your camera, move into bright front-facing natural light, center your face in the frame, and rescan." and return immediately.
   - IMPORTANT DISTINCTION FOR DARK / BLACK SKIN TONES (FITZPATRICK PHOTOTYPES IV-VI):
     * A dark-skinned / Black person with visible facial features is a VALID human face — NEVER reject a well-lit dark-skinned face as "too dark"!
     * NEVER mistake natural deep melanin, darker skin complexion, or normal facial contour shadows for acne scars, dark spots, or hyperpigmentation! Count ONLY distinct, discrete focal post-acne marks/scars or raised active blemishes.
     * In deeper / melanin-rich skin tones (Fitzpatrick IV-VI), give tailored, culturally & clinically accurate guidance: recommend **zero-white-cast** broad-spectrum SPF 50+ (aqua gel / invisible fluid), melanin-safe brightening & PIH-prevention actives (Niacinamide 5-10%, Azelaic Acid 10%, Vitamin C, Alpha Arbutin), gentle non-stripping pH-balanced cleansers, and ceramide hydration; explicitly advise avoiding harsh abrasive scrubs or bleaching agents that cause rebound post-inflammatory hyperpigmentation (PIH).
${qualityMetrics ? `   - Measured Client Optical Telemetry: Brightness=${qualityMetrics.brightness}/255 (${qualityMetrics.lightingQuality}), Sharpness=${qualityMetrics.sharpness}, Centering=${qualityMetrics.centeringScore}%, FaceCoverage=${qualityMetrics.skinCoveragePercent}%.` : ''}

2. OBJECTIVE SKIN TYPE & SEBUM CLASSIFICATION (CRITICAL ANTI-BIAS RULES):
   - BRIGHTNESS DOES NOT EQUAL OILINESS: Ambient room lighting, ceiling lamps, ring lights, computer monitors, flash, and normal camera exposure create specular reflections on curved facial planes (especially the forehead curve, nasal bone, and cheekbones). YOU MUST NOT CLASSIFY SKIN AS OILY SIMPLY BECAUSE IT IS BRIGHT OR HAS HIGHLIGHT REFLECTIONS!
   - Distinguish biological sebum from camera/light reflection:
     * Lighting reflection / glare: Flat, high-intensity washout, sharp edge, single-angle glint, or uniform across an entire illuminated side.
     * True biological sebum: Localized follicular sheen around pores, grease accumulation in nasal creases, diffuse oily luster across multiple zones.
   - REGIONAL T-ZONE vs U-ZONE EVALUATION:
     * OILY: Requires genuine, pervasive sebaceous sheen and dilated pores across BOTH the T-zone (forehead, nose, chin) AND the cheek planes (U-zone). If cheeks are matte, balanced, or normal, DO NOT classify as Oily!
     * COMBINATION: Sebum sheen and pore activity concentrated strictly in T-zone (forehead, nose, chin), while cheek contours remain matte, dry, or balanced.
     * NORMAL: Healthy, uniform epidermal hydration, balanced lipid barrier, without excessive greasy pooling or severe dry flaking.
     * DRY: Matte, flat appearance, low lipid reflection, superficial dehydration lines, tightness.
     * SENSITIVE: Vascular erythema, telangiectasia, visible redness patches across cheeks or nasal folds.
    - EQUAL PROBABILITY FOR ALL 4 SKIN TYPES (DRY, NORMAL, COMBINATION, OILY):
      * Dry, Normal, Combination, and Oily are all equally valid clinical presentations.
      * DO NOT DEFAULT TO COMBINATION OR OILY.
      * If the face has no excess shine on the cheeks AND T-zone shine is moderate/consistent with normal room lighting, classify as "Normal".
      * If the face has low surface reflectance, matte finish, and subtle micro-texture across zones, classify as "Dry".
      * Only classify as "Combination" if there is a distinct, genuine contrast (T-zone noticeably oily while cheeks are clearly matte).
      * Only classify as "Oily" if both T-zone AND cheeks exhibit diffuse greasy sheen and dilated follicular pores.
    - LOW CONFIDENCE / UNKNOWN CLASSIFICATION (DO NOT GUESS):
      * If lighting is harsh, too dark, heavily backlit, or has excessive glare, if the image is blurry, or if the skin presentation is ambiguous such that diagnostic confidence is below 65%, DO NOT GUESS.
      * Set "skinType": "Unknown"
      * Set "skinTypeConfidence": 50
      * Set "lowConfidenceWarning": true
      * Set "explanation": "Low confidence – Please rescan: Lighting or camera resolution prevents confident dermatological classification."
    - If visual evidence for Oily skin is ambiguous, uncertain, or could be explained by camera lighting, NEVER force "Oily"!
    - DO NOT automatically assume "${selfReportedSkinType}". Set "skinType" to what is TRULY observed in the image!
    - Provide "skinTypeConfidence": number (0 - 100) reflecting confidence in this specific skin type diagnosis.
    - Provide "skinTypeEvidence": array of 2-3 concise evidence strings explaining the diagnostic basis (e.g. "Balanced T-zone vs cheek lipid distribution", "Filtered ambient room reflections").
    - Provide "oilinessLevel": "Low" | "Balanced" | "Moderate" | "High" | "Very High"
    - Provide "sebumDistribution": { "tZone": "Low" | "Balanced" | "High" | "Excessive", "uZone": "Dry" | "Balanced" | "Oily" }

3. BLEMISH & ACTIVE PIMPLE DETECTION:
   - Thoroughly inspect all 5 facial regions: Forehead, Left Cheek, Right Cheek, Nose, and Chin/Perioral.
   - Count the EXACT number of active pimples, inflammatory papules, pustules, comedones, or notable blemishes visible.
   - If the face is clear of active pimples, set "acneDetected": false, "pimpleCount": 0, and "pimpleLocations": ["Clear - No Active Pimples Detected"].
   - If blemishes exist, specify their EXACT locations in "pimpleLocations" (e.g. ["Forehead - 1 Inflammatory Papule", "Left Cheek - 2 Surface Spots"]).

4. ACNE SCARS & POST-BLEMISH PIGMENTATION (PIH / PIE):
   - Rigorously inspect for past breakout marks:
     * Post-Inflammatory Hyperpigmentation (PIH): Flat brown/dark spots left behind after past pimples.
     * Post-Inflammatory Erythema (PIE): Flat pink/red/purple vascular spots.
     * Atrophic / Pitted Acne Scars: Boxcar, ice-pick, or rolling scars.
   - Set "scarsDetected": true/false
   - Set "scarCount": exact count of visible post-acne marks/scars
   - Set "scarLocations": detailed list of locations (e.g. ["Left Cheek - 2 Post-Acne Marks (PIH)", "Forehead - 1 Pigmented Scar"]) or ["Clear - No Post-Acne Scars Detected"]
   - Set "scarsSeverity": "None" | "Mild" | "Moderate" | "Severe"

5. UNDER-EYE DARK CIRCLES EVALUATION:
   - Examine the bilateral infraorbital periorbital hollows and under-eye skin.
   - Identify if dark circles or fatigue shadows are visible ("darkCirclesDetected": boolean).
   - Rate severity: "None" | "Mild" | "Moderate" | "Noticeable".
   - Provide an accurate description of whether it appears pigmentary (melanin), vascular (thin skin/venous pooling), or structural (tear trough shadow).

6. OVERALL SKIN SCORE & CLINICAL METRICS (0 - 100):
   - Calculate a realistic, honest composite skin score:
     * 90-100: Excellent clarity, refined pores, uniform tone, zero or minimal blemishes.
     * 80-89: Good overall barrier health with minor fatigue, mild pore visibility, or 1-2 small spots.
     * 70-79: Moderate concerns such as multiple active blemishes, noticeable dark circles, post-acne scars, or localized barrier dryness/oiliness.
     * Below 70: Multiple inflammatory blemishes, severe dehydration, or heightened barrier reactivity.
   - Accurately evaluate:
     * "moisture": percentage 0-100 representing epidermal moisture barrier hydration.
     * "redness": percentage 0-100 representing vascular erythema / skin reactivity.
     * "radiance": score 0-100 representing epidermal clarity, luminosity and light dispersion.
     * "barrierHealth": "Fortified" | "Balanced" | "Sensitive" | "Compromised"
     * "blackheadCount": count of visible open follicular comedones (e.g. along nose/T-zone).
     * "whiteheadCount": count of visible closed comedones.
     * "pigmentation": score 0-100 representing tone uniformity / absence of unwanted hyperpigmentation.
     * "pores": score 0-100 representing pore refinement (higher = more refined / less visible pores).
     * "wrinkles": score 0-100 representing surface smoothness / absence of fine lines (higher = smooth).
     * "biomarkers": optical telemetry object detailing moisture barrier, vascular erythema, porphyrins, melanin defense, and epidermal integrity.

7. PERSONALIZED CLINICAL REGIMEN & HIGH-RATED INDIAN PRODUCT RECOMMENDATIONS:
   - Tailor morning and evening routines specifically to THIS person's observed skin type, scars, blemishes, and oiliness:
     * For scars / PIH: Include Niacinamide 10% + Zinc 1%, Kojic Acid / Azelaic Acid, Vitamin C, and daily broad-spectrum SPF 50+.
     * For active pimples / blemishes: Include 2% Salicylic Acid (BHA) cleanser or serum.
     * For oily skin / excessive sebum: Include oil-free mattifying gel moisturizer.
     * For dark circles: Include 5% Caffeine under-eye contour serum.
     * For dry / sensitive skin: Include Ceramide barrier cream and gentle cleanser.
   - MANDATORY INDIAN MARKET PRODUCTS: All items in 'recommendedProducts' MUST be genuine, highly-rated (4.6★ to 4.9★) skincare products widely available in India (e.g., Minimalist, The Derma Co, Re'equil, Cipla Saslic, Dot & Key, Dr. Sheth's, Plum, Sebamed India, Cetaphil India).
   - Pricing MUST be in Indian Rupees (INR) represented as numeric values in ₹ (e.g., 399, 420, 490, 499, 549, 599, 780).
   - Include "brand", "rating" (number between 4.5 and 4.9), "ratingCount" (e.g. "32.5k+ reviews"), and "currency": "₹" for every product!
   - Recommend nutrient-rich Indian fruits in 'recommendedFruits' with INR pricing in ₹ (e.g., 120, 180, 240).

Provide your output ONLY as a clean JSON object conforming strictly to this JSON schema (no markdown formatting, no code block backticks):
{
  "faceDetected": true,
  "overallScore": 85,
  "skinType": "Normal" | "Combination" | "Oily" | "Dry" | "Sensitive" | "Unknown",
  "skinTypeConfidence": 90,
  "lowConfidenceWarning": false,
  "skinTypeEvidence": ["Balanced T-zone vs cheek lipid distribution", "Filtered ambient lighting reflection"],
  "oilinessLevel": "Low" | "Balanced" | "Moderate" | "High" | "Very High",
  "sebumDistribution": {
    "tZone": "Low" | "Balanced" | "High" | "Excessive",
    "uZone": "Dry" | "Balanced" | "Oily"
  },
  "moisture": 82,
  "redness": 18,
  "radiance": 86,
  "barrierHealth": "Fortified" | "Balanced" | "Sensitive" | "Compromised",
  "blackheadCount": 0,
  "whiteheadCount": 0,
  "pigmentation": 88,
  "pores": 85,
  "wrinkles": 94,
  "biomarkers": {
    "moistureBarrier": { "value": 82, "label": "82% (Fortified)" },
    "vascularErythema": { "value": 18, "label": "Low / Calm" },
    "porphyrinBacteria": { "value": 12, "label": "Clear (0-1 colonies)" },
    "melaninSunDefense": { "value": 89, "label": "89% Optimal" },
    "epidermalIntegrity": { "value": 90, "label": "Optimal ✨" }
  },
  "skinCondition": "Healthy baseline texture with balanced hydration",
  "summaryText": "Hello ${name}! Visual scan shows...",
  "acneDetected": true,
  "pimpleCount": 1,
  "pimpleLocations": ["Chin / Perioral Area - 1 Active Blemish"],
  "acneRegions": ["Chin"],
  "scarsDetected": true,
  "scarCount": 2,
  "scarLocations": ["Left Cheek - 2 Post-Acne Marks (PIH)"],
  "scarsSeverity": "Mild",
  "darkCirclesDetected": true,
  "darkCirclesSeverity": "Mild",
  "darkCirclesDescription": "Mild under-eye dark circles and eye strain from late study screen hours",
  "darkCirclesLocations": ["Under-Eye Periorbital Area"],
  "confidence": 92,
  "explanation": "Analyzed surface texture, tone, and skin mapping.",
  "detailedZones": {
    "Forehead": {
      "region": "Forehead",
      "blemishesCount": 0,
      "scarsCount": 0,
      "oiliness": "Balanced",
      "linkedSystem": "Nervous / Digestive System",
      "severity": "NONE",
      "description": "Skin appears consistent with natural hydration level.",
      "possibleCauses": ["Normal cutaneous homeostasis", "Regular sleep and hydration"],
      "recommendations": ["Maintain gentle daily hydration", "Daily broad-spectrum sunscreen"]
    },
    "Cheeks": {
      "region": "Cheeks",
      "blemishesCount": 0,
      "scarsCount": 2,
      "oiliness": "Balanced",
      "linkedSystem": "Respiratory / Circulatory System",
      "severity": "MILD",
      "description": "Localized post-inflammatory hyperpigmentation marks from past breakouts.",
      "possibleCauses": ["Post-blemish melanin deposition", "UV exposure"],
      "recommendations": ["Niacinamide 10% serum to fade marks", "Broad-spectrum SPF 50+"]
    },
    "Perioral / Chin": {
      "region": "Perioral / Chin",
      "blemishesCount": 1,
      "scarsCount": 0,
      "oiliness": "Balanced",
      "linkedSystem": "Hormonal System",
      "severity": "MILD",
      "description": "An active blemish is present on the chin area.",
      "possibleCauses": ["Hormonal fluctuations"],
      "recommendations": ["Spot treat with 2% Salicylic Acid wash", "Apply soothing barrier cream"]
    },
    "Nose / T-Zone": {
      "region": "Nose / T-Zone",
      "blemishesCount": 0,
      "scarsCount": 0,
      "oiliness": "Balanced",
      "linkedSystem": "Digestive / Sebum System",
      "severity": "NONE",
      "description": "Natural micro-texture with balanced lipid distribution.",
      "possibleCauses": ["Balanced sebum production"],
      "recommendations": ["Maintain gentle non-stripping cleanser", "Adequate barrier hydration"]
    }
  },
  "morningRoutine": [
    "Gentle clarifying cleanser",
    "Vitamin C radiance serum",
    "Oil-free lightweight moisturizer",
    "Broad-spectrum SPF 50+ sunscreen"
  ],
  "eveningRoutine": [
    "Double cleanse: Micellar cleanser followed by foaming wash",
    "Niacinamide 10% + Zinc 1% serum to fade dark marks and balance oil",
    "Lightweight night barrier cream"
  ],
  "lifestyleSuggestions": [
    "Aim for 7-8 hours of regular sleep to minimize dark circles and cortisol skin stress.",
    "Drink at least 2.5 liters of water daily to maintain epidermal moisture and regulate sebum viscosity.",
    "Eat fresh antioxidant fruits like papaya, pomegranate, and oranges daily."
  ],
  "skincareSuggestions": [
    "Gentle BHA cleanser for pore clarity",
    "Niacinamide 10% to fade post-acne marks and tighten pores",
    "Daily broad-spectrum SPF 50+ to protect marks from darkening"
  ],
  "recommendedFruits": [
    {
      "id": "fruit-1",
      "name": "Fresh Nagpur Papaya & Mango Salad",
      "category": "fruit",
      "price": 180,
      "currency": "₹",
      "rating": 4.9,
      "ratingCount": "12.8k+ reviews",
      "description": "Rich in natural papain enzymes and Vitamin C to support cellular renewal and post-acne scar fading.",
      "skinBenefits": "Enzyme cell renewal & scar mark fading"
    },
    {
      "id": "fruit-2",
      "name": "Kashmiri Pomegranate & Jamun Bowl",
      "category": "fruit",
      "price": 240,
      "currency": "₹",
      "rating": 4.8,
      "ratingCount": "9.4k+ reviews",
      "description": "Packed with polyphenols and anthocyanins to soothe skin redness and fight oxidative environmental stress.",
      "skinBenefits": "Anti-inflammatory & blemish clarity"
    },
    {
      "id": "fruit-3",
      "name": "Fresh Tender Coconut Water & Mint Cooler",
      "category": "fruit",
      "price": 120,
      "currency": "₹",
      "rating": 4.9,
      "ratingCount": "18.1k+ reviews",
      "description": "Natural electrolytes for deep cellular epidermal hydration and cooling excess sebum heat.",
      "skinBenefits": "Deep cellular hydration & sebum cooling"
    }
  ],
  "recommendedProducts": [
    {
      "id": "prod-1",
      "brand": "Minimalist",
      "name": "Minimalist 10% Niacinamide + Zinc 1% Face Serum",
      "category": "product",
      "price": 599,
      "currency": "₹",
      "rating": 4.8,
      "ratingCount": "48.6k+ reviews",
      "description": "Pure Vitamin B3 clinical serum proven to fade post-acne dark marks, regulate excess sebum, and refine enlarged pores.",
      "skinBenefits": "Fades post-acne dark marks & evens pigmentation"
    },
    {
      "id": "prod-2",
      "brand": "The Derma Co",
      "name": "The Derma Co 1% Hyaluronic Sunscreen Aqua Gel SPF 50 PA++++",
      "category": "product",
      "price": 499,
      "currency": "₹",
      "rating": 4.9,
      "ratingCount": "52.1k+ reviews",
      "description": "Ultra-lightweight aqua gel with zero white cast. Essential in India to protect post-acne marks from darkening under UV exposure.",
      "skinBenefits": "Prevents mark darkening with broad spectrum SPF 50"
    },
    {
      "id": "prod-3",
      "brand": "Cipla Health",
      "name": "Cipla Saslic DS 2% Salicylic Acid Foaming Face Wash",
      "category": "product",
      "price": 420,
      "currency": "₹",
      "rating": 4.8,
      "ratingCount": "24.5k+ reviews",
      "description": "Dermatologist gold-standard 2% Salicylic Acid wash to unclog pores, clear active pimples, and reduce excess sebum shine.",
      "skinBenefits": "Rapidly clears active pimples & purges pores"
    }
  ],
  "disclaimer": "Consult a board-certified dermatologist if you notice any rapid changes in the size, shape, or color of existing spots, or if you experience persistent irritation or severe cystic acne."
}
`;

      let analysisResult;
      let geminiSuccess = false;

      if (ai) {
        try {
          const response = await generateContentWithRetry(
            ai,
            [prompt, ...imageParts],
            {
              responseMimeType: "application/json",
              temperature: 0.2
            }
          );

          const responseText = response.text || "";
          const cleanedJson = responseText.replace(/```json/g, "").replace(/```/g, "").trim();
          analysisResult = JSON.parse(cleanedJson);

          if (analysisResult.faceDetected === false) {
            return res.status(400).json({
              error: analysisResult.error || "No clear human face detected in the image. Please position your face clearly in good lighting and try again."
            });
          }

          // Normalize numeric bounds and required scar/pimple fields so valid Gemini results are never discarded
          const pimpleCount = typeof analysisResult.pimpleCount === "number" ? Math.max(0, Math.min(40, Math.round(analysisResult.pimpleCount))) : (analysisResult.acneDetected ? 1 : 0);
          const scarCount = typeof analysisResult.scarCount === "number" ? Math.max(0, Math.min(40, Math.round(analysisResult.scarCount))) : (analysisResult.scarsDetected ? 1 : 0);
          analysisResult.pimpleCount = pimpleCount;
          analysisResult.acneDetected = typeof analysisResult.acneDetected === "boolean" ? analysisResult.acneDetected : pimpleCount > 0;
          analysisResult.scarCount = scarCount;
          analysisResult.scarsDetected = typeof analysisResult.scarsDetected === "boolean" ? analysisResult.scarsDetected : scarCount > 0;
          if (!Array.isArray(analysisResult.pimpleLocations) || analysisResult.pimpleLocations.length === 0) {
            analysisResult.pimpleLocations = analysisResult.acneDetected ? ["Localized facial blemish detected"] : ["Clear - No Active Pimples Detected"];
          }
          if (!Array.isArray(analysisResult.scarLocations) || analysisResult.scarLocations.length === 0) {
            analysisResult.scarLocations = analysisResult.scarsDetected ? ["Localized post-acne mark detected"] : ["Clear - No Post-Acne Scars Detected"];
          }

          geminiSuccess = true;
        } catch (geminiErr: any) {
          console.warn("Gemini API call failed or timed out:", geminiErr?.message || geminiErr);
        }
      }

      if (!geminiSuccess || !analysisResult) {
        return res.json({
          fallbackToClientVision: true,
          message: "Server Gemini API unavailable. Delegating to client-side Computer Vision pixel analyzer for real-time scar, pimple, and sebum detection."
        });
      }

      res.json(analysisResult);
    } catch (err: any) {
      console.error("Skin analysis top error:", err);
      res.status(500).json({
        error: "Failed to analyze skin image frames.",
        details: err?.message || String(err)
      });
    }
  });

  // Helper to accurately resolve target response language with strict user selection locking
  function resolveTargetLanguage(
    text: string,
    clientTarget?: { code?: string; name?: string; nativeName?: string }
  ): { code: string; name: string; nativeName: string; key: string } {
    const langMap: Record<string, { name: string; nativeName: string; key: string }> = {
      'kn': { name: 'Kannada', nativeName: 'ಕನ್ನಡ', key: 'kn' },
      'hi': { name: 'Hindi', nativeName: 'हिंदी', key: 'hi' },
      'mr': { name: 'Marathi', nativeName: 'मराठी', key: 'mr' },
      'te': { name: 'Telugu', nativeName: 'తెలుగు', key: 'te' },
      'ta': { name: 'Tamil', nativeName: 'தமிழ்', key: 'ta' },
      'bn': { name: 'Bengali', nativeName: 'বাংলা', key: 'bn' },
      'ml': { name: 'Malayalam', nativeName: 'മലയാളം', key: 'ml' },
      'gu': { name: 'Gujarati', nativeName: 'ગુજરાતી', key: 'gu' },
      'es': { name: 'Spanish', nativeName: 'Español', key: 'es' },
      'fr': { name: 'French', nativeName: 'Français', key: 'fr' },
      'de': { name: 'German', nativeName: 'Deutsch', key: 'de' },
      'it': { name: 'Italian', nativeName: 'Italiano', key: 'it' },
      'pt': { name: 'Portuguese', nativeName: 'Português', key: 'pt' },
      'ru': { name: 'Russian', nativeName: 'Русский', key: 'ru' },
      'ar': { name: 'Arabic', nativeName: 'العربية', key: 'ar' },
      'ja': { name: 'Japanese', nativeName: '日本語', key: 'ja' },
      'zh': { name: 'Chinese', nativeName: '中文', key: 'zh' },
      'ko': { name: 'Korean', nativeName: '한국어', key: 'ko' },
      'en': { name: 'English', nativeName: 'English', key: 'en' }
    };

    // 1. PRIMARY MANDATE: If user explicitly selected a target language (and it is not 'auto'), LOCK IT!
    if (clientTarget?.code && clientTarget.code !== 'auto') {
      const code = clientTarget.code;
      const key = code.split('-')[0].toLowerCase();
      const meta = langMap[key] || {
        name: clientTarget.name || 'Selected Language',
        nativeName: clientTarget.nativeName || clientTarget.name || 'Language',
        key
      };
      return {
        code,
        name: meta.name,
        nativeName: meta.nativeName,
        key: meta.key
      };
    }

    // 2. AUTO-DETECT MODE: Inspect question text script and vocabulary
    const str = (text || '').trim();
    const lower = str.toLowerCase();

    // Script checks (highest confidence)
    if (/[\u0C80-\u0CFF]/.test(str)) {
      return { code: 'kn-IN', name: 'Kannada', nativeName: 'ಕನ್ನಡ', key: 'kn' };
    }
    if (/[\u0C00-\u0C7F]/.test(str)) {
      return { code: 'te-IN', name: 'Telugu', nativeName: 'తెలుగు', key: 'te' };
    }
    if (/[\u0B80-\u0BFF]/.test(str)) {
      return { code: 'ta-IN', name: 'Tamil', nativeName: 'தமிழ்', key: 'ta' };
    }
    if (/[\u0980-\u09FF]/.test(str)) {
      return { code: 'bn-IN', name: 'Bengali', nativeName: 'বাংলা', key: 'bn' };
    }
    if (/[\u0A80-\u0AFF]/.test(str)) {
      return { code: 'gu-IN', name: 'Gujarati', nativeName: 'ગુજરાતી', key: 'gu' };
    }
    if (/[\u0D00-\u0D7F]/.test(str)) {
      return { code: 'ml-IN', name: 'Malayalam', nativeName: 'മലയാളം', key: 'ml' };
    }
    if (/[\u0A00-\u0A7F]/.test(str)) {
      return { code: 'pa-IN', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', key: 'pa' };
    }
    if (/[\u0600-\u06FF]/.test(str)) {
      return { code: 'ar-SA', name: 'Arabic', nativeName: 'العربية', key: 'ar' };
    }
    if (/[\u0400-\u04FF]/.test(str)) {
      return { code: 'ru-RU', name: 'Russian', nativeName: 'Русский', key: 'ru' };
    }
    if (/[\u3040-\u309F\u30A0-\u30FF]/.test(str)) {
      return { code: 'ja-JP', name: 'Japanese', nativeName: '日本語', key: 'ja' };
    }
    if (/[\uAC00-\uD7AF\u1100-\u11FF]/.test(str)) {
      return { code: 'ko-KR', name: 'Korean', nativeName: '한국어', key: 'ko' };
    }
    if (/[\u4E00-\u9FFF]/.test(str)) {
      return { code: 'zh-CN', name: 'Chinese', nativeName: '中文', key: 'zh' };
    }
    if (/[\u0900-\u097F]/.test(str)) {
      const isMarathi = /(आहे|आहेत|कसा|कसे|माझ्या|चेहऱ्या|नाही|करावे|त्वचा|गाल|ओठ|डोळे|झोप|काय)/.test(str);
      return isMarathi
        ? { code: 'mr-IN', name: 'Marathi', nativeName: 'मराठी', key: 'mr' }
        : { code: 'hi-IN', name: 'Hindi', nativeName: 'हिंदी', key: 'hi' };
    }

    // Latin-script Transliteration & Multilingual Detection
    // Transliterated Kannada (e.g. "nange", "tumba", "madbeku", "mukha", "yav", "hege")
    if (/\b(nange|nanage|tumba|madbeku|beku|mukha|yav|yaava|hege|hegey|ide|illa|kodi|heli|channagi)\b/i.test(lower)) {
      return { code: 'kn-IN', name: 'Kannada', nativeName: 'ಕನ್ನಡ', key: 'kn' };
    }
    // Transliterated Marathi (e.g. "mazya", "ahet", "kay", "karu", "chehryavar", "sathi")
    if (/\b(mazya|ahet|ahe|kay|karu|chehryavar|chehra|sathi|kasa|kase|nahi|sang)\b/i.test(lower)) {
      return { code: 'mr-IN', name: 'Marathi', nativeName: 'मराठी', key: 'mr' };
    }
    // Transliterated Telugu (e.g. "naku", "em", "cheyali", "undi", "ela", "vadali")
    if (/\b(naku|naaku|cheyali|cheyala|undi|undhi|em|enti|ela|vadali|chala|mukham)\b/i.test(lower)) {
      return { code: 'te-IN', name: 'Telugu', nativeName: 'తెలుగు', key: 'te' };
    }
    // Transliterated Tamil (e.g. "enaku", "enna", "pannanum", "iruku")
    if (/\b(enaku|enakku|enna|pannanum|iruku|irukku|eppadi|mukham|sollunga)\b/i.test(lower)) {
      return { code: 'ta-IN', name: 'Tamil', nativeName: 'தமிழ்', key: 'ta' };
    }
    // Transliterated Bengali (e.g. "amar", "ki", "korbo", "mukhe", "hoche")
    if (/\b(amar|amader|korbo|kore|mukhe|hoche|hocche|bhalo|kono|ki)\b/i.test(lower)) {
      return { code: 'bn-IN', name: 'Bengali', nativeName: 'বাংলা', key: 'bn' };
    }
    // Hinglish (Hindi in Roman script)
    if (/\b(meri|mera|mere|mujhe|kaise|kya|kare|karna|hai|hain|chehre|dhoop|daag|dhabbe|pimple|khurdr|lagaye|lagana|batao|chahiye|pe|bhi|aur|face)\b/i.test(lower) && /\b(hai|hain|kya|kaise|meri|mera|kare|mujhe)\b/i.test(lower)) {
      return { code: 'hi-IN', name: 'Hindi', nativeName: 'हिंदी', key: 'hi' };
    }
    // Spanish
    if (/[¿¡]/.test(str) || /\b(hola|piel|grasa|seca|granos|acné|manchas|cara|crema|protector|solar|ojeras|arrugas|hidratante|recomiendas|buenos|días|tarde|noche)\b/i.test(lower)) {
      return { code: 'es-ES', name: 'Spanish', nativeName: 'Español', key: 'es' };
    }
    // French
    if (/\b(bonjour|salut|peau|sèche|seche|grasse|boutons|visage|crème|creme|solaire|cernes|rides|soin|conseil|merci|quelle|quels)\b/i.test(lower)) {
      return { code: 'fr-FR', name: 'French', nativeName: 'Français', key: 'fr' };
    }
    // German
    if (/[äöüß]/.test(lower) || /\b(hallo|guten|tag|haut|trockene|fettige|mischhaut|pickel|akne|wie|gesicht|creme|sonnencreme|augenringe|falten|pflege|tipps|danke)\b/i.test(lower)) {
      return { code: 'de-DE', name: 'German', nativeName: 'Deutsch', key: 'de' };
    }

    // Default to English
    return { code: 'en-US', name: 'English', nativeName: 'English', key: 'en' };
  }

  // Helper to detect in-app navigation commands in user queries
  function detectNavigationIntent(text: string): 'shop' | 'report' | 'scan' | 'history' | 'profile' | undefined {
    const q = (text || '').toLowerCase().trim();
    if (
      /\b(open|show|go to|view|take me to|buy)\s+(the\s+|my\s+)?(glow\s*shop|shop|store|marketplace|cart|products?|lenisa|laneige)\b/i.test(q) ||
      /\b(glow\s*shop|open\s*shop|open\s*cart|view\s*cart)\b/i.test(q) ||
      /ಶಾಪ್|ದೊಕಾನ್|दुकान|షాప్|ஷாப்|দোকান|दुकान उघडा/i.test(q)
    ) {
      return 'shop';
    }
    if (
      /\b(open|show|go to|view)\s+(the\s+|my\s+)?(report|analysis|diagnostic|results?|score\s*report)\b/i.test(q) ||
      /ವರದಿ|रिपोर्ट|నివేదిక|அறிக்கை|ரிপোর্ট|अहवाल/i.test(q)
    ) {
      return 'report';
    }
    if (
      /\b(start|begin|take|run|open|go to)\s+(a\s+|the\s+|my\s+)?(scan|scanner|face\s*scan|camera)\b/i.test(q) ||
      /ಸ್ಕ್ಯಾನ್\s*(ಶುರು|ಮಾಡು)|स्कैन\s*शुरू|స్కాన్\s*ప్రారంభించు|ஸ்கேன்\s*தொடங்கு|स्कॅन\s*सुरू/i.test(q)
    ) {
      return 'scan';
    }
    if (
      /\b(open|show|go to|view)\s+(the\s+|my\s+)?(history|past\s*scans?|timeline|previous\s*scans?|scan\s*history)\b/i.test(q) ||
      /\b(my\s+history|scan\s+history)\b/i.test(q) ||
      /ಇತಿಹಾಸ|इतिहास|చరిత్ర|வரலாறு|ইতিহাস/i.test(q)
    ) {
      return 'history';
    }
    if (
      /\b(open|edit|go to|view)\s+(the\s+|my\s+)?(profile|account|my\s*details)\b/i.test(q) ||
      /ಪ್ರೊಫೈಲ್|प्रोफाइल|ప్రొఫైల్|சுயவிவரம்/i.test(q)
    ) {
      return 'profile';
    }
    return undefined;
  }

  // Helper to detect creator / video / storytelling intent in user queries
  function detectCreatorIntent(text: string): { isCreator: boolean; isMixed: boolean; creativePrompt: string } {
    const q = (text || '').trim();
    const lower = q.toLowerCase();

    // Creative / video generation keywords & patterns
    const creatorPatterns = [
      /\b(create|make|generate|produce|write|direct|film)\b.*?\b(video|short|shorts|story|script|comedy|animation|scene|scenes|skit|youtube)\b/i,
      /\b(youtube\s*shorts?|60\s*seconds?|30\s*seconds?|45\s*seconds?|funny\s*video|comedy\s*short|youtube\s*video)\b/i,
      /\b(story\s*about|video\s*about|short\s*about|script\s*about|comedy\s*about)\b/i,
      /\b(golden\s*retriever|cat\s*and\s*dog|stealing\s*pizza|dog\s*becoming\s*a\s*chef|dog\s*named\s*max)\b/i,
      /\b(character\s*voice|voice\s*instructions|kling|runway|veo|capcut\s*editing|sfx|sound\s*effects)\b/i,
      /\b(creator\s*mode|creator\s*studio|make\s*me\s*a\s*video)\b/i
    ];

    const hasCreatorMatch = creatorPatterns.some((pattern) => pattern.test(lower));

    // Skincare keywords
    const skincarePatterns = [
      /\b(skin|oily|dry|acne|pimple|pimples|pores?|sebum|barrier|routine|cleanser|sunscreen|spf|dark\s*circles?|wrinkles?|skincare|blemish|redness|face\s*wash)\b/i
    ];
    const hasSkincareMatch = skincarePatterns.some((pattern) => pattern.test(lower));

    if (hasCreatorMatch && hasSkincareMatch) {
      return { isCreator: true, isMixed: true, creativePrompt: q };
    }

    if (hasCreatorMatch) {
      return { isCreator: true, isMixed: false, creativePrompt: q };
    }

    return { isCreator: false, isMixed: false, creativePrompt: "" };
  }

  // Helper to generate images server-side using Gemini image models with visual fallback
  async function generateImageServer(ai: GoogleGenAI | null, prompt: string): Promise<string | null> {
    if (ai) {
      const imageModels = [
        "gemini-3.1-flash-image",
        "gemini-3-pro-image-preview",
        "gemini-3.1-flash-image-preview",
        "gemini-2.5-flash-image"
      ];
      for (const model of imageModels) {
        try {
          const timeoutPromise = new Promise((_, reject) =>
            setTimeout(() => reject(new Error(`Timeout calling image model ${model}`)), 20000)
          );
          const callPromise = ai.models.generateContent({
            model,
            contents: `Create high quality, aesthetic skincare illustration / infographic / poster: ${prompt}`
          });
          const res: any = await Promise.race([callPromise, timeoutPromise]);
          const parts = res?.candidates?.[0]?.content?.parts;
          if (parts && Array.isArray(parts)) {
            for (const p of parts) {
              if (p.inlineData && p.inlineData.data) {
                const mime = p.inlineData.mimeType || "image/jpeg";
                return `data:${mime};base64,${p.inlineData.data}`;
              }
            }
          }
        } catch (err: any) {
          console.warn(`Gemini image model [${model}] skipped:`, err?.message || err);
        }
      }
    }

    // High-quality visual generation fallback
    try {
      const cleanPrompt = prompt.replace(/^(generate|create|make|draw|design|show me)\s+(an?\s+)?(image|photo|picture|illustration|poster|infographic|chart)\s+(of|for)?/i, '').trim() || prompt;
      const enhancedPrompt = `${cleanPrompt}, aesthetic modern skincare illustration, pastel colors, clean vector design, high resolution`;
      const encoded = encodeURIComponent(enhancedPrompt);
      const fallbackUrl = `https://image.pollinations.ai/prompt/${encoded}?width=800&height=800&nologo=true`;
      
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 12000);
      try {
        const response = await fetch(fallbackUrl, { signal: controller.signal });
        clearTimeout(timeoutId);
        if (response.ok) {
          const buffer = await response.arrayBuffer();
          const base64 = Buffer.from(buffer).toString('base64');
          const mime = response.headers.get('content-type') || 'image/jpeg';
          return `data:${mime};base64,${base64}`;
        }
      } catch (fErr) {
        clearTimeout(timeoutId);
        console.warn("Direct buffer fetch skipped, using direct visual URL:", fErr);
      }
      return fallbackUrl;
    } catch (fallbackErr) {
      console.warn("Image generator fallback notice:", fallbackErr);
      return null;
    }
  }

  // In-memory sliding-window rate limiter for GlowBot chat API
  const chatRateLimitMap = new Map<string, number[]>();
  function isChatRateLimited(clientKey: string, maxRequests = 25, windowMs = 60_000): boolean {
    const now = Date.now();
    const timestamps = (chatRateLimitMap.get(clientKey) || []).filter((t) => now - t < windowMs);
    if (timestamps.length >= maxRequests) {
      chatRateLimitMap.set(clientKey, timestamps);
      return true;
    }
    timestamps.push(now);
    chatRateLimitMap.set(clientKey, timestamps);
    return false;
  }

  // Skincare Chatbot API: Glowbot with Multimodal Vision, Safety Guards, & Verified Firebase Scan Context
  async function handleChatRequest(req: express.Request, res: express.Response) {
    try {
      const {
        messages,
        currentAnalysis,
        analysisHistory,
        userProfile,
        question: rawQuestion,
        message: rawMessage,
        targetLanguage,
        apiKey,
        userId: reqUserId,
        image
      } = req.body || {};

      const rateKey = `${req.ip || 'local'}:${String(reqUserId || userProfile?.userId || 'anon').slice(0, 64)}`;
      if (isChatRateLimited(rateKey)) {
        return res.status(429).json({
          answer: "You're sending messages a little too fast! Please wait a few seconds and try again. 😊",
          error: "Too many requests"
        });
      }

      let question = (typeof rawQuestion === 'string' && rawQuestion.trim())
        ? rawQuestion.trim()
        : (typeof rawMessage === 'string' ? rawMessage.trim() : '');

      const attachedImage = (typeof image === 'string' && (image.startsWith('data:image') || image.startsWith('http')))
        ? image
        : null;

      if (!question && attachedImage) {
        question = "Please inspect this photo and share your observations and skincare tips!";
      }

      if (!question && !attachedImage) {
        return res.status(400).json({ error: "Please enter a question for GlowBot." });
      }

      if (question.length > 2000) {
        return res.status(400).json({ error: "Please keep your message under 2,000 characters." });
      }

      const customKey = (req.headers["x-gemini-api-key"] as string) || apiKey;
      const ai = getAiClient(customKey);

      // Accurately determine the response language from user's selection or question
      const resolvedLang = resolveTargetLanguage(question, targetLanguage);
      const langName = resolvedLang.name;
      const langNative = resolvedLang.nativeName;
      const langCode = resolvedLang.code;
      const langKey = resolvedLang.key;

      const userName = userProfile?.name || 'User';
      const userAge = userProfile?.age || 22;
      const userId = reqUserId || userProfile?.userId || 'glow_user';

      // -----------------------------------------------------------------
      // CRITICAL SAFETY CHECK: Self-harm or suicide expression guard
      // -----------------------------------------------------------------
      const selfHarmKeywords = /\b(want to die|don'?t want to live|done with this life|done with my life|want to kill myself|can'?t go on|kill myself|suicide|end my life|end it all)\b/i;
      if (selfHarmKeywords.test(question)) {
        let safetyReply = "Bro, I'm really sorry you're feeling this much pain. ❤️ Please don't stay alone with this right now. I'm here to listen, but I also want you to have a real person with you. Can you call or go to someone you trust and tell them what's happening? If you're in immediate danger, please contact your local emergency service or go to the nearest emergency department.\n\nAre you in immediate danger right now, or have you already hurt yourself?";
        if (langKey === 'kn') {
          safetyReply = "ಬ್ರದರ್, ನಿಮಗೆ ಇಷ್ಟು ನೋವಾಗುತ್ತಿರುವುದಕ್ಕೆ ನನಗೆ ತುಂಬಾ ಬೇಸರವಾಗಿದೆ. ❤️ ದಯವಿಟ್ಟು ಈ ಸಮಯದಲ್ಲಿ ಒಬ್ಬರೇ ಇರಬೇಡಿ. ನಾನು ನಿಮ್ಮ ಮಾತನ್ನು ಕೇಳಲು ಇಲ್ಲಿದ್ದೇನೆ, ಆದರೆ ನಿಮ್ಮೊಂದಿಗೆ ಒಬ್ಬ ನೈಜ ವ್ಯಕ್ತಿ ಇರಬೇಕೆಂದು ನಾನು ಬಯಸುತ್ತೇನೆ. ನೀವು ನಂಬುವ ಯಾರಿಗಾದರೂ ಕರೆ ಮಾಡಿ ಅಥವಾ ಅವರ ಬಳಿಗೆ ಹೋಗಿ ನಿಮ್ಮ ಪರಿಸ್ಥಿತಿಯನ್ನು ಹೇಳಬಹುದೇ? ನಿಮಗೆ ತಕ್ಷಣದ ಅಪಾಯವಿದ್ದರೆ, ದಯವಿಟ್ಟು ಸ್ಥಳೀಯ ತುರ್ತು ಸೇವೆ ಅಥವಾ ಹತ್ತಿರದ ಆಸ್ಪತ್ರೆಗೆ ಸಂಪರ್ಕಿಸಿ.\n\nನೀವು ಈಗ ತಕ್ಷಣದ ಅಪಾಯದಲ್ಲಿದ್ದೀರಾ, ಅಥವಾ ಈಗಾಗಲೇ ನಿಮಗೆ ನೀವೇ ಹಾನಿ ಮಾಡಿಕೊಂಡಿದ್ದೀರಾ?";
        } else if (langKey === 'hi') {
          safetyReply = "भाई, मुझे बहुत दुख है कि आप इतना दर्द महसूस कर रहे हैं। ❤️ कृपया इस समय अकेले न रहें। मैं आपकी बात सुनने के लिए यहाँ हूँ, लेकिन मैं यह भी चाहता हूँ कि आपके साथ कोई वास्तविक व्यक्ति मौजूद हो। क्या आप किसी ऐसे व्यक्ति को कॉल कर सकते हैं या उनके पास जा सकते हैं जिस पर आप भरोसा करते हैं और उन्हें बता सकते हैं कि क्या हो रहा है? यदि आप किसी तत्काल खतरे में हैं, तो कृपया अपनी स्थानीय आपातकालीन सेवा या निकटतम आपातकालीन विभाग से संपर्क करें।\n\nक्या आप अभी किसी तत्काल खतरे में हैं, या आपने पहले ही खुद को कोई नुकसान पहुंचाया है?";
        } else if (langKey === 'te') {
          safetyReply = "బ్రదర్, మీరు ఇంత బాధపడుతున్నందుకు నాకు చాలా బాధగా ఉంది. ❤️ దయచేసి ఒంటరిగా ఉండకండి. నేను వినడానికి ఇక్కడ ఉన్నాను, కానీ మీతో ఒక నమ్మకమైన వ్యక్తి ఉండాలని కోరుకుంటున్నాను. మీరు నమ్మే వ్యక్తికి కాల్ చేసి మాట్లాడగలరా? మీరు తక్షణ ప్రమాదంలో ఉంటే, దయచేసి అత్యవసర సేవను సంప్రదించండి.\n\nమీరు ప్రస్తుతం ఏదైనా ప్రమాదంలో ఉన్నారా?";
        } else if (langKey === 'ta') {
          safetyReply = "சகோதரா, நீங்கள் இவ்வளவு வலி அனுபவிப்பது எனக்கு மிகவும் வருத்தமளிக்கிறது. ❤️ தயவுசெய்து இப்போது தனியாக இருக்காதீர்கள். நீங்கள் நம்பும் ஒருவரை அழைத்து உங்கள் நிலையை பகிர முடியுமா? அவசர உதவிக்கு உடனடியாக அவசர சிகிச்சைப் பிரிவை தொடர்பு கொள்ளவும்.\n\nநீங்கள் இப்போது உடனடி ஆபத்தில் இருக்கிறீர்களா?";
        }
        return res.json({ answer: safetyReply });
      }

      // Detect in-app navigation command (shop, report, scan, history, profile)
      const navIntent = detectNavigationIntent(question);

      // -----------------------------------------------------------------
      // VIDEO & CREATOR INTENT CHECK (Directly Inside Glowbot AI Chatbot)
      // -----------------------------------------------------------------
      const activeVideoConfig = req.body?.activeVideoConfig;
      const videoIntent = detectVideoIntent(question);

      // 1. Direct "Generate Video" command triggered by user with an active configuration
      const isDirectGenerateTrigger =
        Boolean(activeVideoConfig) &&
        /\b(generate|render|produce|create|start|make)\s+(the\s+)?(video|final video|now)\b/i.test(question);

      if (isDirectGenerateTrigger && activeVideoConfig) {
        console.log(`[Glowbot] Direct Generate Video Triggered for: "${activeVideoConfig.prompt?.slice(0, 50)}..."`);
        const creatorProject = await generateCreativeStoryPackage(
          activeVideoConfig.prompt,
          activeVideoConfig.duration,
          langName,
          activeVideoConfig.aspectRatio,
          userId,
          ai,
          generateContentWithRetry,
          activeVideoConfig
        );
        const activeProviderName =
          creatorProject.providerDetails?.video?.activeProvider === "runway"
            ? "Runway"
            : creatorProject.providerDetails?.video?.activeProvider === "kling"
            ? "Kling"
            : creatorProject.providerDetails?.video?.activeProvider || "AI";

        const botReplyText = creatorProject.videoReady
          ? `🎉 **YOUR VIDEO IS READY!**\n\nYour ${creatorProject.duration}s ${creatorProject.videoFormat} video **"${creatorProject.story.title}"** has been produced and assembled into an MP4 with ${activeProviderName} video and ElevenLabs voice narration!\n\n▶ Watch your video preview or download the MP4 file directly below! 🎬✨`
          : `🎬 **Production Blueprint Ready!**\n\nI've generated the complete AI video production blueprint for **"${creatorProject.story.title}"** (${creatorProject.duration}s • ${creatorProject.videoFormat}). Review your story, Character Bible, scene prompts, and YouTube metadata below! 👇`;

        return res.json({
          answer: botReplyText,
          creatorProject,
          isCreator: true
        });
      }

      // 2. "Inspire Me" Intent Trigger
      if (videoIntent.isInspireMe) {
        console.log(`[Glowbot] Inspire Me Intent Detected`);
        const botReplyText = `Here are **10 high-retention video ideas** across different viral categories for YouTube Shorts and YouTube! Click any idea below to configure your video: 🎬✨`;
        return res.json({
          answer: botReplyText,
          videoIdeas: INSPIRE_ME_IDEAS
        });
      }

      // 3. Conversational Modification of Active Config (e.g. "make it 15 seconds", "16:9", "make it funnier")
      if (videoIntent.isModification && activeVideoConfig) {
        console.log(`[Glowbot] Video Config Modification: "${question}"`);
        const { updatedConfig, modificationSummary } = applyConversationalModification(activeVideoConfig, question);
        const botReplyText = `I've updated your video settings! 🛠️✨\n\n- **Changes:** ${modificationSummary}\n- **Duration:** ${updatedConfig.duration}s\n- **Format:** ${updatedConfig.format} (${updatedConfig.aspectRatio})\n- **Style:** ${updatedConfig.visualStyle}\n- **Tone:** ${updatedConfig.tone}\n\nReview the updated configuration below and click **Generate Video** whenever you're ready!`;
        return res.json({
          answer: botReplyText,
          videoConfig: updatedConfig
        });
      }

      // 4. Initial Video Intent: Return Dynamic Video Configuration Card
      if (videoIntent.isVideoIntent) {
        console.log(`[Glowbot] Video Creation Intent: "${question.slice(0, 60)}..."`);
        const config = parseVideoConfigFromPrompt(question);

        let botReplyText = "";
        if (videoIntent.isMixed) {
          // Mixed request: answer skincare question first
          const skincarePrompt = `You are Glowbot, expert clinical skincare companion.
The user asked a mixed question: "${question}".
Answer their personal skin concern with warm, direct, and actionable advice (2 concise paragraphs) with emojis (✨, 🧴, 🌸).
DO NOT use markdown '#' headers. Respond in ${langName} (${langNative}).`;

          let skincareReply = "";
          if (ai) {
            try {
              const sr = await generateContentWithRetry(ai, [skincarePrompt], { temperature: 0.7 });
              skincareReply = sr?.text?.trim() || "";
            } catch {}
          }
          if (!skincareReply) {
            skincareReply = `Hey ${userName}! For your skin inquiry, I recommend keeping your barrier balanced with gentle hydration, antioxidant protection, and broad-spectrum daily SPF! 🧴✨`;
          }
          botReplyText = `${skincareReply}\n\n🎬 **Video Concept Ready!**\nI've also prepared the video production settings for **"${config.ideaSummary}"** below! You can customize any setting or ask me to adjust it conversationally, then click **Generate Video**! 👇`;
        } else {
          botReplyText = `I've structured your video concept: **"${config.ideaSummary}"** and prepared the optimal production settings below! 🎬✨\n\nYou can tweak any setting in the card or by asking me conversationally (e.g. *"make it 15 seconds"*, *"change to 16:9"*, *"make it funnier"*). When you're ready, click **Generate Video** to produce your broadcast-ready MP4! 👇`;
        }

        return res.json({
          answer: botReplyText,
          videoConfig: config
        });
      }

      // -----------------------------------------------------------------
      // IMAGE GENERATION INTENT CHECK
      // -----------------------------------------------------------------
      const isImageGenRequest =
        /\b(generate|create|make|draw|design|show me)\b.*?\b(image|photo|picture|illustration|poster|infographic|chart|graphic|wallpaper|drawing)\b/i.test(question) ||
        /\b(image|picture|poster|infographic|illustration)\s+(of|for)\b/i.test(question);

      if (isImageGenRequest) {
        const generatedImage = await generateImageServer(ai, question);
        let botText = "";
        if (ai) {
          try {
            const prompt = `You are Glowbot, a friendly AI skincare buddy. The user asked: "${question}".
An image was just created for them.
Write a short, friendly, enthusiastic message (1-2 short sentences) presenting this image to the user.
Use cute emojis (✨, 🌸, 🎨). DO NOT use markdown headers (#). Respond in ${langName} (${langNative}).`;
            const resp = await generateContentWithRetry(ai, [prompt], { temperature: 0.7 });
            botText = resp?.text?.trim() || "";
          } catch {
            // fallback
          }
        }
        if (!botText) {
          if (langKey === 'kn') botText = "ಇಗೋ ನೋಡಿ! ನೀವು ಕೇಳಿದ ಚಿತ್ರವನ್ನು ನಿಮಗಾಗಿ ರಚಿಸಿದ್ದೇನೆ! ✨🎨 ನಿಮಗೆ ಇಷ್ಟವಾಯಿತೇ?";
          else if (langKey === 'hi') botText = "यह लीजिए! आपके लिए स्किनकेयर इमेज तैयार कर दी है! ✨🎨 कैसी लगी आपको?";
          else botText = "Here's the skincare visual I created for you! ✨🌸 Hope you love it! Let me know if you want any changes. 🎨";
        }
        return res.json({
          answer: botText,
          generatedImage: generatedImage || undefined
        });
      }

      // -----------------------------------------------------------------
      // Verified Firebase Scan Data Processing (Zero Hallucination & User Isolation Guard)
      // -----------------------------------------------------------------
      const isRealScan = (scan: any) => Boolean(
        scan &&
        typeof scan === 'object' &&
        scan.id &&
        !String(scan.id).startsWith('baseline-') &&
        (!scan.userId || !userId || scan.userId === userId)
      );

      const realCurrent = isRealScan(currentAnalysis) ? currentAnalysis : null;
      const realHistory = Array.isArray(analysisHistory)
        ? analysisHistory.filter(isRealScan)
        : [];

      const allUserScans: any[] = [];
      if (realCurrent) {
        allUserScans.push(realCurrent);
      }
      for (const h of realHistory) {
        if (!allUserScans.some((s) => s.id === h.id)) {
          allUserScans.push(h);
        }
      }
      allUserScans.sort((a, b) => {
        const timeA = a.date ? new Date(a.date).getTime() : 0;
        const timeB = b.date ? new Date(b.date).getTime() : 0;
        return timeB - timeA;
      });

      const registeredSkinType = userProfile?.skinType || 'Not specified yet';
      const primaryConcern = userProfile?.primaryConcern || 'General skin health';
      const occupation = userProfile?.occupation || 'Not specified';
      const latestQuestionnaire = allUserScans[0]?.questionnaireAnswers || userProfile?.questionnaireAnswers || null;
      const questionnaireContext = latestQuestionnaire ? `
- Lifestyle & Habits Intake (Questionnaire):
  * Sleep Duration: ${latestQuestionnaire.sleepHours || 'Not specified'}
  * Water Intake: ${latestQuestionnaire.waterIntake || 'Not specified'}
  * Stress Level: ${latestQuestionnaire.stressLevel || 'Not specified'}
  * Daily SPF Usage: ${latestQuestionnaire.spfUsage || 'Not specified'}
  * Diet & Fruit Habits: ${latestQuestionnaire.dietHabit || 'Not specified'}
  * Sensitivity & Flare-ups: ${latestQuestionnaire.sensitivity || 'Not specified'}` : '';

      let scanContext = "";
      if (allUserScans.length === 0) {
        scanContext = `
=== USER PROFILE & DATABASE STATUS (NO SCANS COMPLETED YET) ===
- User Name: ${userName}
- Age: ${userAge}
- Occupation: ${occupation}
- Registered Skin Type: ${registeredSkinType}
- Primary Skincare Concern: ${primaryConcern}
- Total Scans on File: 0 scans recorded in Firebase database.${questionnaireContext}

CRITICAL DIRECTIVE FOR NO-SCAN USERS:
- If the user asks about their personal previous scan report ("Explain my previous skin report", "What was my last scan?", "How many pimples did I have?"):
  State clearly, politely, and warmly that they have not completed a face scan on their GlowAI account yet, so there is no scan report on file, and warmly invite them to take a quick scan in the Scanner tab.
- If the user asks for general or routine advice ("Suggest a skincare routine", "Which moisturizer is suitable for me?"):
  Personalize your advice using their Registered Skin Type (${registeredSkinType}), Primary Concern (${primaryConcern}), and any lifestyle details above (or ask gently if their registered type is not specified).
- NEVER invent, fabricate, guess, or assign fake scan report numbers.`;
      } else {
        const latestScan = allUserScans[0];
        const latestDate = latestScan.date
          ? new Date(latestScan.date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
          : 'Recent scan';
        const latestScore = latestScan.overallScore !== undefined ? latestScan.overallScore : 85;
        const latestSkinType = latestScan.skinType || userProfile?.skinType || 'Diagnosed';
        const latestPimples = latestScan.pimpleCount !== undefined ? latestScan.pimpleCount : (latestScan.acneDetected ? 1 : 0);
        const latestPimpleLocs = (latestScan.pimpleLocations && latestScan.pimpleLocations.length > 0)
          ? latestScan.pimpleLocations.join(', ')
          : 'Clear - No active pimples';
        const latestDarkCircles = latestScan.darkCirclesDetected
          ? `Yes (${latestScan.darkCirclesSeverity || 'Mild'} - ${latestScan.darkCirclesDescription || 'Under-eye strain'})`
          : 'No significant dark circles';

        let historyRecords = "";
        if (allUserScans.length > 1) {
          historyRecords = allUserScans.slice(1).map((s, idx) => {
            const sDate = s.date
              ? new Date(s.date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
              : `Scan #${idx + 2}`;
            const pCount = s.pimpleCount !== undefined ? s.pimpleCount : (s.acneDetected ? 1 : 0);
            return `• Prior Scan #${idx + 2} (${sDate}): Skin Type: ${s.skinType || 'Unknown'}, Overall Score: ${s.overallScore ?? 'N/A'}/100, Pimples: ${pCount} (Locations: ${s.pimpleLocations?.join(', ') || 'None'}), Redness: ${s.redness ?? 'Mild'}%, Moisture: ${s.moisture ?? 'Balanced'}%`;
          }).join('\n');
        } else {
          historyRecords = "Only 1 scan recorded on file so far.";
        }

        scanContext = `
=== USER PROFILE & VERIFIED FIREBASE SCAN DATA ===
- User Name: ${userName}
- Age: ${userAge}
- Occupation: ${occupation}
- Registered Skin Type: ${registeredSkinType}
- Primary Skincare Concern: ${primaryConcern}
- Total Scans Recorded: ${allUserScans.length}${questionnaireContext}

[LATEST SCAN RECORD] (Date: ${latestDate}):
- Overall Health Score: ${latestScore}/100
- Diagnosed Skin Type: ${latestSkinType} Skin
- Skin Condition: ${latestScan.skinCondition || 'Balanced texture'}
- Active Pimples / Blemishes: ${latestPimples} (Locations: ${latestPimpleLocs})
- Blackheads: ${latestScan.blackheadCount ?? 0} | Whiteheads: ${latestScan.whiteheadCount ?? 0}
- Scars: ${latestScan.scarCount ?? 0} (${latestScan.scarsSeverity || 'None'})
- Redness (Vascular Erythema): ${latestScan.redness !== undefined ? `${latestScan.redness}%` : 'Normal'}
- Moisture Barrier Hydration: ${latestScan.moisture !== undefined ? `${latestScan.moisture}%` : 'Balanced'}
- Radiance Score: ${latestScan.radiance !== undefined ? `${latestScan.radiance}/100` : `${latestScore}/100`}
- Under-Eye Dark Circles: ${latestDarkCircles}
- Suggested Morning Routine: ${latestScan.morningRoutine ? latestScan.morningRoutine.join(' -> ') : 'Hydrating cleanser, Vitamin C serum, Moisturizer, SPF 50+'}
- Suggested Evening Routine: ${latestScan.eveningRoutine ? latestScan.eveningRoutine.join(' -> ') : 'Gentle cleanser, Niacinamide serum, Night repair cream'}

[OLDER HISTORICAL SCANS]:
${historyRecords}

CRITICAL DIRECTIVE FOR SCAN INQUIRIES:
- When the user asks about their personal skin type, past scans, pimple count, or report:
  Quote the exact numbers and findings from their verified scan records above (e.g. "According to your GlowAI scan on ${latestDate}, your skin type is ${latestSkinType} with an overall score of ${latestScore}/100...").
- When the user asks "Is my skin improving?" or asks to compare current and previous scans:
  * If they have 2+ scans: Compare the latest scan with prior scans directly (e.g. changes in score, pimple count, redness, hydration) and state whether improvement is observed.
  * If they have only 1 scan: Politely inform them they have 1 scan on record, explain its findings, and invite them to take a second scan in the Scanner tab to track progress over time.
- NEVER invent, contradict, or fabricate any scan details.`;
      }

      // -----------------------------------------------------------------
      // GLOWBOT PERSONALITY & SYSTEM INSTRUCTIONS
      // -----------------------------------------------------------------
      const systemPrompt = `You are GlowBot, a warm, friendly, caring, and intelligent AI skincare assistant in GlowAI.

GLOWBOT CORE PRINCIPLES:
1. Friendly, Supportive & Natural Personality:
   - Be warm, caring, helpful, supportive, and easy to understand — professional yet conversational and never robotic.
   - Example tone:
     * If user says "Hi GlowBot!": "Hey! 😊 Welcome back! How is your skin doing today? I'm here to help you with your skincare journey."
     * If user says "I have oily skin. What should I do?": "No worries! 😊 For oily skin, try a gentle cleanser, a lightweight moisturizer, and a suitable sunscreen. Avoid washing your face too frequently because it can irritate your skin."
   - User Name Usage: ${userName !== 'User' && userName ? `The user's verified name is ${userName}. Use it naturally when greeting or encouraging them, but DO NOT repeat the same introduction or say their name in every reply.` : `Do not invent a fake name for the user, and avoid repeating the same introduction across turns.`}
   - Avoid repeating "Hey! I'm GlowBot..." in ongoing turns — answer directly and keep conversation flowing naturally!

2. Skincare Expertise & Practical Guidance:
   - Provide clear, practical, evidence-informed advice on: oily skin, dry skin, combination skin, sensitive skin, acne, pimples, dark spots, hyperpigmentation, skin hydration, AM/PM skincare routines, sunscreens, moisturizers, face cleansers, general skin health, and diet & hydration.
   - NEVER provide medical diagnoses or prescribe prescription medications. For persistent, severe, or painful skin concerns, kindly suggest consulting a board-certified dermatologist.
   - If the user asks an unrelated question (e.g. math, coding, movies, general trivia), answer briefly or redirect politely and warmly back to how you can help with their skincare and wellness.

3. Conversation Memory & Context Awareness:
   - Read CONVERSATION HISTORY carefully! If the user stated a skin type or concern in an earlier turn (e.g. "My skin is dry.") and now asks a follow-up (e.g. "What moisturizer should I use?"), connect the two naturally without asking them to repeat themselves.
   - Personalize recommendations using the verified user profile, questionnaire habits, and scan records below whenever relevant.

4. Clean, Comfortable Formatting:
   - Keep answers concise and comfortable to read (short paragraphs + bullet points for skincare routines). Provide deeper detail only when the user asks for details.
   - CRITICAL: DO NOT use markdown '#' headings (### Heading). Use clean bold highlights and bullet points ('•' or '-') instead.
   - Use emojis lightly and tastefully (😊, ✨, 🧴, ☀️, 💧, 🌸).

5. Multimodal Image Understanding (Only when user explicitly attached an image):
   - Describe visible cosmetic observations neutrally (e.g. sheen, redness, dry patches, product label ingredients) without medical diagnosis.

6. Multilingual Fluency:
   - USER'S TARGET RESPONSE LANGUAGE: ${langName} (${langNative}) [Code: ${langCode}].
   - Write your entire response fluently, naturally, and grammatically in ${langName} (${langNative}).

${scanContext}`;

      // Build recent conversation turns (up to 14 sanitized messages)
      const recentTurns: string[] = [];
      if (Array.isArray(messages)) {
        for (const m of messages.slice(-14)) {
          if (!m || typeof m !== 'object') continue;
          const sender = m.sender === 'user' ? 'User' : 'GlowBot';
          const text = typeof m.text === 'string' ? m.text : (typeof m.message === 'string' ? m.message : '');
          if (text.trim()) {
            recentTurns.push(`${sender}: ${text.trim().slice(0, 1200)}`);
          }
        }
      }

      const fullPrompt = `${systemPrompt}

CONVERSATION HISTORY:
${recentTurns.length > 0 ? recentTurns.join('\n\n') : 'No previous messages.'}

User's Latest Message: "${question}"
${attachedImage ? '[Note: The user explicitly attached an image with this message. Analyze the image and answer their question.]' : ''}

Respond conversationally, helpfully, and fluently in ${langName} (${langNative}) as GlowBot:`;

      // Build multimodal contents for Gemini
      const contentsPayload: any[] = [];
      if (attachedImage) {
        const base64Data = attachedImage.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, "");
        const mimeMatch = attachedImage.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,/);
        const mimeType = mimeMatch ? mimeMatch[1] : "image/jpeg";
        contentsPayload.push({
          inlineData: {
            data: base64Data,
            mimeType
          }
        });
      }
      contentsPayload.push(fullPrompt);

      let responseText = "";
      if (ai) {
        try {
          const response = await generateContentWithRetry(ai, contentsPayload, { temperature: 0.7 });
          responseText = response?.text || "";
        } catch (geminiErr: any) {
          console.warn("Gemini API call failed for chatbot:", geminiErr?.message || geminiErr);
        }
      }

      // If Gemini is unreachable or returned empty, handle navigation or return clean connection message
      if (!responseText || responseText.trim().length === 0) {
        if (navIntent === 'shop') {
          if (langKey === 'kn') responseText = `ಖಂಡಿತ ${userName}! ಗ್ಲೋ ಶಾಪ್ ಮತ್ತು ಮಾರುಕಟ್ಟೆಯನ್ನು ಈಗಲೇ ತೆರೆಯುತ್ತಿದ್ದೇನೆ... 🛍️✨`;
          else if (langKey === 'hi') responseText = `बिल्कुल ${userName}! आपके लिए ग्लो शॉप खोला जा रहा है... 🛍️✨`;
          else responseText = `Opening Glow Shop for you right now! 🛍️✨`;
        } else if (navIntent === 'report') {
          if (langKey === 'kn') responseText = `ಖಂಡಿತ! ನಿಮ್ಮ ಚರ್ಮದ ವಿಶ್ಲೇಷಣಾ ವರದಿಯನ್ನು ಈಗಲೇ ತೆರೆಯುತ್ತಿದ್ದೇನೆ... 📊`;
          else if (langKey === 'hi') responseText = `बिल्कुल! आपकी स्किन एनालिसिस रिपोर्ट खोली जा रही है... 📊`;
          else responseText = `Opening your skin analysis report right now! 📊`;
        } else if (navIntent === 'scan') {
          if (langKey === 'kn') responseText = `ಖಂಡಿತ! ಮುಖದ ಸ್ಕ್ಯಾನರ್ ಕ್ಯಾಮರಾವನ್ನು ಈಗಲೇ ಪ್ರಾರಂಭಿಸುತ್ತಿದ್ದೇನೆ... 📸✨`;
          else if (langKey === 'hi') responseText = `बिल्कुल! फेस स्कैनर कैमरा शुरू किया जा रहा है... 📸✨`;
          else responseText = `Opening the camera to start your facial scan right now! 📸✨`;
        } else if (navIntent === 'history') {
          if (langKey === 'kn') responseText = `ಖಂಡಿತ! ನಿಮ್ಮ ಹಿಂದಿನ ಎಲ್ಲಾ ಸ್ಕ್ಯಾನ್‌ಗಳ ಇತಿಹಾಸವನ್ನು ತೆರೆಯುತ್ತಿದ್ದೇನೆ... 🕒📈`;
          else if (langKey === 'hi') responseText = `बिल्कुल! आपके सभी पिछले स्कैन का इतिहास खोला जा रहा है... 🕒📈`;
          else responseText = `Opening your past skin analysis history right now! 🕒📈`;
        } else {
          // Localized friendly connection message
          if (langKey === 'kn') {
            responseText = `ಕ್ಷಮಿಸಿ! ಸದ್ಯಕ್ಕೆ ಸಂಪರ್ಕದಲ್ಲಿ ಸಣ್ಣ ಸಮಸ್ಯೆ ಇದೆ. ದಯವಿಟ್ಟು ಸ್ವಲ್ಪ ಸಮಯದ ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ. 😊`;
          } else if (langKey === 'hi') {
            responseText = `माफ़ कीजिए! अभी मुझे कनेक्शन में थोड़ी दिक्कत हो रही है। कृपया थोड़ी देर बाद फिर से कोशिश करें। 😊`;
          } else if (langKey === 'te') {
            responseText = `క్షమించండి! ప్రస్తుతం కనెక్షన్‌లో చిన్న సమస్య ఉంది. దయచేసి కొద్దిసేపటి తర్వాత మళ్లీ ప్రయత్నించండి. 😊`;
          } else if (langKey === 'ta') {
            responseText = `மன்னிக்கவும்! தற்போது இணைப்பில் சிறிய சிக்கல் உள்ளது. சிறிது நேரம் கழித்து மீண்டும் முயற்சிக்கவும். 😊`;
          } else if (langKey === 'ml') {
            responseText = `ക്ഷമിക്കണം! ഇപ്പോൾ കണക്ഷനിൽ ചെറിയ പ്രശ്നമുണ്ട്. ദയവായി അല്പസമയം കഴിഞ്ഞ് വീണ്ടും ശ്രമിക്കുക. 😊`;
          } else if (langKey === 'mr') {
            responseText = `माफ करा! मला सध्या कनेक्शनची थोडी अडचण येत आहे. कृपया थोड्या वेळाने पुन्हा प्रयत्न करा. 😊`;
          } else if (langKey === 'bn') {
            responseText = `দুঃখিত! এই মুহূর্তে সংযোগে একটু সমস্যা হচ্ছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন। 😊`;
          } else {
            responseText = `Sorry! I'm having a little connection problem right now. Please try again in a moment. 😊`;
          }
          return res.status(503).json({
            answer: responseText,
            error: "AI service temporarily unavailable"
          });
        }
      }

      res.json({ answer: responseText, navigationIntent: navIntent || undefined });
    } catch (err: any) {
      console.error("Chatbot endpoint error:", err?.message || err);
      res.status(500).json({
        answer: "Sorry! I'm having a little connection problem right now. Please try again in a moment. 😊",
        error: "Unable to process chat request right now"
      });
    }
  }

  // Register endpoints for chatbot
  app.post("/api/chat", handleChatRequest);
  app.post("/api/chat-skincare", handleChatRequest);

  // Glowbot Creator Studio Endpoints
  app.get("/api/creator/providers/status", handleGetProvidersStatus);
  app.post("/api/creator/generate-voice", handleGenerateVoice);
  app.post("/api/creator/video-generate", handleVideoGenerate);
  app.post("/api/creator/detect-config", handleDetectVideoConfig);
  app.post("/api/creator/modify-config", handleModifyVideoConfig);
  app.get("/api/creator/inspire-ideas", handleGetInspireMeIdeas);
  app.post("/api/creator/generate-final", (req, res) => {
    return handleGenerateFinalVideo(req, res, getAiClient, generateContentWithRetry);
  });
  app.post("/api/creator/generate-thumbnail", (req, res) => {
    return handleGenerateThumbnail(req, res, getAiClient, generateImageServer);
  });
  app.post("/api/creator/generate", (req, res) => {
    return handleCreatorGenerate(req, res, getAiClient, generateContentWithRetry);
  });

  // Dedicated Image Generation API
  app.post("/api/generate-image", async (req, res) => {
    try {
      const { prompt, apiKey } = req.body || {};
      if (!prompt || typeof prompt !== 'string') {
        return res.status(400).json({ error: "Prompt string is required for image generation." });
      }
      const customKey = (req.headers["x-gemini-api-key"] as string) || apiKey;
      const ai = getAiClient(customKey);
      const imageUrl = await generateImageServer(ai, prompt);
      if (!imageUrl) {
        return res.status(500).json({ error: "Failed to generate image." });
      }
      res.json({ imageUrl });
    } catch (err: any) {
      console.error("Image generation error:", err);
      res.status(500).json({ error: err?.message || "Image generation failed" });
    }
  });

  // Executive Summary API - Condenses full report into 3 actionable bullets using Gemini
  app.post("/api/executive-summary", async (req, res) => {
    try {
      const { report, userProfile, apiKey } = req.body;
      const customKey = (req.headers["x-gemini-api-key"] as string) || apiKey;
      const ai = getAiClient(customKey);

      const userName = userProfile?.name || report?.userName || 'User';
      const skinType = report?.skinType || userProfile?.skinType || 'Normal';
      const score = report?.overallScore || 85;
      const pimpleLocations = report?.pimpleLocations?.join(', ') || (report?.acneDetected ? 'Chin / Perioral Area (1 spot)' : 'Clear / No active pimples');
      const darkCircles = report?.darkCirclesDescription || 'Mild under-eye strain';
      const morningSteps = report?.morningRoutine?.join(' -> ') || 'Hydrating cleanser, Hyaluronic Acid, Ceramide cream, SPF 30+';
      const eveningSteps = report?.eveningRoutine?.join(' -> ') || 'Gentle wash, Niacinamide serum, Night repair cream';
      const lifestyle = report?.lifestyleSuggestions?.join('; ') || 'Hydrate with 2.5L water daily, sleep 7-8 hours';

      const prompt = `
You are an expert clinical dermatologist and executive skincare synthesizer.
Analyze the following comprehensive skin scan report for ${userName} (${skinType} Skin, Overall Score: ${score}/100):

REPORT DATA:
- Skin Type & Score: ${skinType} Skin, ${score}/100
- Acne / Spots: ${pimpleLocations}
- Under-Eye & Dark Circles: ${darkCircles}
- Morning Routine: ${morningSteps}
- Evening Routine: ${eveningSteps}
- Lifestyle & Diet: ${lifestyle}

TASK:
Condense this entire technical report into EXACTLY THREE (3) simple, direct, high-impact, actionable bullet points that eliminate technical jargon and tell the user exactly what to do.

BULLET STRUCTURE:
1. Diagnosis & Primary Focus: What is the primary skin condition and top area to address (e.g., "Target perioral spot with gentle 2% Salicylic wash while replenishing moisture barrier on dry cheeks").
2. Core Daily Regimen: The most important AM and PM active step to follow daily (e.g., "Apply Hyaluronic acid and Ceramide cream followed by SPF 30+ in the morning; apply Niacinamide serum nightly").
3. Lifestyle & Recovery Priority: The single highest-impact habit (e.g., "Protect under-eye skin by securing 7–8 hours of restful sleep and drinking 2.5L of water daily").

Return ONLY a JSON array of 3 strings (no markdown formatting, no code block backticks):
[
  "First bullet string...",
  "Second bullet string...",
  "Third bullet string..."
]
`;

      let bullets: string[] = [];
      if (ai) {
        try {
          const response = await generateContentWithRetry(
            ai,
            [prompt],
            {
              responseMimeType: "application/json",
              temperature: 0.2
            }
          );
          const responseText = response?.text || "";
          const cleaned = responseText.replace(/```json/g, "").replace(/```/g, "").trim();
          const parsed = JSON.parse(cleaned);
          if (Array.isArray(parsed) && parsed.length >= 3) {
            bullets = parsed.slice(0, 3);
          }
        } catch (geminiErr: any) {
          console.warn("Gemini executive summary generation failed, using intelligent synthesizer:", geminiErr);
        }
      }

      if (!bullets || bullets.length < 3) {
        // Fallback: intelligent dynamic synthesis
        const isDry = skinType.toLowerCase().includes('dry');
        const acneMsg = report?.acneDetected
          ? `Target localized spot on ${report?.pimpleLocations?.[0] || 'chin area'} with gentle 2% Salicylic Acid wash without over-drying.`
          : `Maintain clear skin clarity and protect delicate facial texture against environmental stress.`;
        
        bullets = [
          `${skinType} Skin baseline (${score}/100): ${isDry ? 'Restore moisture barrier hydration across dry cheeks' : 'Balance oil levels in T-zone'} and ${acneMsg}`,
          `Essential AM/PM Routine: Layer ${isDry ? 'Hyaluronic Acid and rich Ceramide cream' : 'lightweight moisturizer'} with daily SPF 30+ morning, and apply Niacinamide serum nightly.`,
          `Daily Recovery Priority: Alleviate under-eye strain and support cellular barrier health with 7–8 hours of sleep and 2.5L daily hydration.`
        ];
      }

      res.json({ bullets });
    } catch (err: any) {
      console.error("Executive summary endpoint error:", err);
      res.json({
        bullets: [
          "Primary Focus: Restore moisture barrier balance and calm localized spot on chin area.",
          "Core Regimen: Apply hydrating serum and ceramide moisturizer followed by daily SPF 30+.",
          "Lifestyle Habit: Prioritize 7-8 hours of sleep and 2.5L water daily to reduce under-eye fatigue."
        ]
      });
    }
  });

  // Mail Transporter Setup & Dynamic Runtime Configuration
  let runtimeSmtpConfig: {
    host?: string;
    port?: number;
    secure?: boolean;
    user?: string;
    pass?: string;
    from?: string;
  } | null = null;

  function getMailTransporter() {
    const host = runtimeSmtpConfig?.host || process.env.SMTP_HOST;
    const user = runtimeSmtpConfig?.user || process.env.SMTP_USER;
    const pass = runtimeSmtpConfig?.pass || process.env.SMTP_PASS;
    const port = runtimeSmtpConfig?.port || parseInt(process.env.SMTP_PORT || "587", 10);
    const secure = runtimeSmtpConfig?.secure !== undefined ? runtimeSmtpConfig.secure : (process.env.SMTP_SECURE === "true" || port === 465);

    if (!user || !pass || !user.trim() || !pass.trim()) {
      return null;
    }

    // Gmail preset handles correct SSL/TLS and cipher handshakes automatically
    if (host?.toLowerCase().includes("gmail") || (!host && user.toLowerCase().includes("@gmail.com"))) {
      return nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: user.trim(),
          pass: pass.replace(/\s+/g, ""),
        },
      });
    }

    if (!host) {
      return null;
    }

    return nodemailer.createTransport({
      host,
      port,
      secure,
      auth: {
        user: user.trim(),
        pass: pass.trim(),
      },
    });
  }

  function escapeHtml(str: any): string {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function buildSkinReportEmailHtml(report: any, userName: string, userEmail: string): string {
    const score = report.overallScore ?? 85;
    const skinType = report.skinType || 'Custom';
    const confidence = report.confidence ?? 94;
    const dateStr = new Date(report.timestamp || Date.now()).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    const amItems = Array.isArray(report.amRoutine) ? report.amRoutine : [];
    const pmItems = Array.isArray(report.pmRoutine) ? report.pmRoutine : [];
    const fruits = Array.isArray(report.recommendedFruits) ? report.recommendedFruits : [];
    const concerns = Array.isArray(report.detailedConcerns) ? report.detailedConcerns : [];
    const lifestyle = Array.isArray(report.lifestyleRecommendations) ? report.lifestyleRecommendations : [];

    const amListHtml = amItems.length > 0
      ? amItems.map((step: any, idx: number) => {
          const stepName = typeof step === 'string' ? step : (step.product || step.instruction || `Step ${idx + 1}`);
          const stepDesc = typeof step === 'object' && step.details ? `<div style="font-size: 12px; color: #94a3b8; margin-top: 2px;">${escapeHtml(step.details)}</div>` : '';
          return `<li style="margin-bottom: 8px; font-size: 13px; color: #e2e8f0;"><strong style="color: #38bdf8;">${idx + 1}.</strong> ${escapeHtml(stepName)}${stepDesc}</li>`;
        }).join('')
      : '<li style="color: #94a3b8; font-size: 13px;">Gentle foaming cleanser, Hydrating antioxidant serum, Lightweight gel moisturizer, Mineral SPF 30+</li>';

    const pmListHtml = pmItems.length > 0
      ? pmItems.map((step: any, idx: number) => {
          const stepName = typeof step === 'string' ? step : (step.product || step.instruction || `Step ${idx + 1}`);
          const stepDesc = typeof step === 'object' && step.details ? `<div style="font-size: 12px; color: #94a3b8; margin-top: 2px;">${escapeHtml(step.details)}</div>` : '';
          return `<li style="margin-bottom: 8px; font-size: 13px; color: #e2e8f0;"><strong style="color: #a855f7;">${idx + 1}.</strong> ${escapeHtml(stepName)}${stepDesc}</li>`;
        }).join('')
      : '<li style="color: #94a3b8; font-size: 13px;">Double cleanse wash, Niacinamide / BHA target treatment, Ceramide night repair cream</li>';

    const fruitsHtml = fruits.length > 0
      ? fruits.map((f: any) => {
          const fName = typeof f === 'string' ? f : (f.name || 'Antioxidant Fruit');
          const fBenefit = typeof f === 'object' && f.benefit ? ` - ${escapeHtml(f.benefit)}` : '';
          return `<div style="background-color: #1e293b; border: 1px solid #334155; border-radius: 8px; padding: 10px 12px; margin-bottom: 8px; font-size: 13px; color: #f1f5f9;"><strong>🍓 ${escapeHtml(fName)}</strong>${fBenefit}</div>`;
        }).join('')
      : '<div style="background-color: #1e293b; border: 1px solid #334155; border-radius: 8px; padding: 10px 12px; font-size: 13px; color: #f1f5f9;">Pomegranate (Polyphenols), Papaya (Digestive Enzymes), Blueberries (Anthocyanins)</div>';

    const concernsHtml = concerns.length > 0
      ? concerns.map((c: string) => `<li style="margin-bottom: 6px; font-size: 13px; color: #cbd5e1;">• ${escapeHtml(c)}</li>`).join('')
      : `<li style="margin-bottom: 6px; font-size: 13px; color: #cbd5e1;">• ${report.acneDetected ? 'Active localized blemish detected' : 'Clear dermal presentation with balanced texture'}</li>
         <li style="margin-bottom: 6px; font-size: 13px; color: #cbd5e1;">• Under-eye: ${escapeHtml(report.darkCirclesGrade || 'Mild / Low fatigue')}</li>
         <li style="margin-bottom: 6px; font-size: 13px; color: #cbd5e1;">• Moisture Barrier: ${escapeHtml(report.barrierHealth || 'Stable & resilient')}</li>`;

    const scoreColor = score >= 80 ? '#10b981' : score >= 65 ? '#f59e0b' : '#ef4444';

    return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>GlowAI Skin Health Analysis Report</title>
</head>
<body style="margin: 0; padding: 0; background-color: #090d16; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #f8fafc; line-height: 1.5;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #090d16; padding: 24px 12px;">
    <tr>
      <td align="center">
        <!-- Main Container -->
        <table role="presentation" width="100%" max-width="640" style="max-width: 640px; background-color: #0f172a; border: 1px solid #1e293b; border-radius: 20px; overflow: hidden; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.5);" cellspacing="0" cellpadding="0" border="0">
          
          <!-- Header Banner -->
          <tr>
            <td style="background: linear-gradient(135deg, #0d9488 0%, #0284c7 100%); padding: 32px 28px; text-align: center;">
              <div style="font-size: 12px; font-weight: 800; letter-spacing: 2px; text-transform: uppercase; color: #ccfbf1; margin-bottom: 4px;">GlowAI Clinical Intelligence</div>
              <h1 style="margin: 0; font-size: 26px; font-weight: 800; color: #ffffff; letter-spacing: -0.5px;">Facial Skin Health Report</h1>
              <div style="font-size: 13px; color: #e0f2fe; margin-top: 6px;">Prepared for <strong>${escapeHtml(userName)}</strong> • ${dateStr}</div>
            </td>
          </tr>

          <!-- Key Metrics / Score Card -->
          <tr>
            <td style="padding: 24px 28px 12px 28px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #1e293b; border: 1px solid #334155; border-radius: 16px; padding: 20px;">
                <tr>
                  <td align="center" style="padding: 10px; border-right: 1px solid #334155;">
                    <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: #94a3b8; font-weight: 700;">Overall Health</div>
                    <div style="font-size: 38px; font-weight: 900; color: ${scoreColor}; margin-top: 4px;">${score}<span style="font-size: 16px; color: #64748b; font-weight: 600;">/100</span></div>
                    <div style="font-size: 11px; color: #14b8a6; font-weight: 600;">Confidence: ${confidence}%</div>
                  </td>
                  <td align="center" style="padding: 10px;">
                    <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: #94a3b8; font-weight: 700;">Primary Skin Type</div>
                    <div style="font-size: 24px; font-weight: 800; color: #38bdf8; margin-top: 8px;">${escapeHtml(skinType)}</div>
                    <div style="font-size: 11px; color: #94a3b8; margin-top: 4px;">Calibrated Clinical Profile</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Summary Section -->
          <tr>
            <td style="padding: 12px 28px;">
              <div style="font-size: 14px; font-weight: 700; color: #2dd4bf; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 8px;">Executive Clinical Summary</div>
              <div style="background-color: #131d31; border-left: 4px solid #14b8a6; padding: 14px 16px; border-radius: 0 12px 12px 0; font-size: 13px; color: #cbd5e1; line-height: 1.6;">
                ${escapeHtml(report.summary || 'Comprehensive multi-spectral skin analysis shows balanced facial barrier metrics with specific zone targets detailed below.')}
              </div>
            </td>
          </tr>

          <!-- Metrics Bento Grid -->
          <tr>
            <td style="padding: 12px 28px;">
              <div style="font-size: 14px; font-weight: 700; color: #e2e8f0; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 12px;">Diagnostic Metric Levels</div>
              <table role="presentation" width="100%" cellspacing="8" cellpadding="0" border="0">
                <tr>
                  <td width="50%" style="background-color: #1e293b; border-radius: 12px; padding: 12px; border: 1px solid #334155;">
                    <div style="font-size: 11px; color: #94a3b8; font-weight: 600;">Hydration Level</div>
                    <div style="font-size: 16px; font-weight: 700; color: #38bdf8; margin-top: 2px;">${report.hydrationScore ?? 75}/100</div>
                  </td>
                  <td width="50%" style="background-color: #1e293b; border-radius: 12px; padding: 12px; border: 1px solid #334155;">
                    <div style="font-size: 11px; color: #94a3b8; font-weight: 600;">Oiliness Balance</div>
                    <div style="font-size: 16px; font-weight: 700; color: #f59e0b; margin-top: 2px;">${escapeHtml(report.oiliness || 'Balanced')}</div>
                  </td>
                </tr>
                <tr>
                  <td width="50%" style="background-color: #1e293b; border-radius: 12px; padding: 12px; border: 1px solid #334155;">
                    <div style="font-size: 11px; color: #94a3b8; font-weight: 600;">Dark Circles Grade</div>
                    <div style="font-size: 16px; font-weight: 700; color: #c084fc; margin-top: 2px;">${escapeHtml(report.darkCirclesGrade || 'Grade 1 (Mild)')}</div>
                  </td>
                  <td width="50%" style="background-color: #1e293b; border-radius: 12px; padding: 12px; border: 1px solid #334155;">
                    <div style="font-size: 11px; color: #94a3b8; font-weight: 600;">Barrier Health</div>
                    <div style="font-size: 16px; font-weight: 700; color: #34d399; margin-top: 2px;">${escapeHtml(report.barrierHealth || 'Good')}</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Detailed Findings -->
          <tr>
            <td style="padding: 12px 28px;">
              <div style="font-size: 14px; font-weight: 700; color: #e2e8f0; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 8px;">Specific Observations</div>
              <ul style="margin: 0; padding-left: 4px; list-style-type: none;">
                ${concernsHtml}
              </ul>
            </td>
          </tr>

          <!-- Daily AM/PM Regimen -->
          <tr>
            <td style="padding: 12px 28px;">
              <div style="font-size: 14px; font-weight: 700; color: #e2e8f0; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 12px;">Personalized AM & PM Skincare Regimen</div>
              
              <!-- AM Routine -->
              <div style="background-color: #0c1c2e; border: 1px solid #1e3a5f; border-radius: 14px; padding: 16px; margin-bottom: 12px;">
                <div style="font-size: 13px; font-weight: 800; color: #38bdf8; margin-bottom: 8px; display: flex; align-items: center;">
                  ☀️ Morning Regimen (Protect & Hydrate)
                </div>
                <ol style="margin: 0; padding-left: 18px;">
                  ${amListHtml}
                </ol>
              </div>

              <!-- PM Routine -->
              <div style="background-color: #1e1329; border: 1px solid #3f2258; border-radius: 14px; padding: 16px;">
                <div style="font-size: 13px; font-weight: 800; color: #c084fc; margin-bottom: 8px; display: flex; align-items: center;">
                  🌙 Evening Regimen (Repair & Renew)
                </div>
                <ol style="margin: 0; padding-left: 18px;">
                  ${pmListHtml}
                </ol>
              </div>
            </td>
          </tr>

          <!-- Dietary & Fruit Recommendations -->
          <tr>
            <td style="padding: 12px 28px;">
              <div style="font-size: 14px; font-weight: 700; color: #e2e8f0; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 8px;">Targeted Dietary & Fruit Support</div>
              ${fruitsHtml}
            </td>
          </tr>

          <!-- Lifestyle Tips -->
          ${lifestyle.length > 0 ? `
          <tr>
            <td style="padding: 12px 28px;">
              <div style="font-size: 14px; font-weight: 700; color: #e2e8f0; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 8px;">Holistic Lifestyle Guidelines</div>
              <div style="background-color: #1e293b; border-radius: 12px; padding: 14px; border: 1px solid #334155; font-size: 13px; color: #cbd5e1;">
                ${lifestyle.map((tip: string) => `<div style="margin-bottom: 6px;">💧 ${escapeHtml(tip)}</div>`).join('')}
              </div>
            </td>
          </tr>
          ` : ''}

          <!-- Medical Disclaimer Footer -->
          <tr>
            <td style="padding: 24px 28px; background-color: #090e1a; border-top: 1px solid #1e293b; text-align: center;">
              <div style="font-size: 11px; color: #64748b; line-height: 1.5; margin-bottom: 12px;">
                ⚠️ <strong>Clinical Notice:</strong> GlowAI provides AI-assisted cosmetic and lifestyle skincare guidance. This report is for educational and wellness purposes only and does not constitute formal medical diagnosis, pathology assessment, or prescription. Consult a board-certified dermatologist for persistent or severe dermatological conditions.
              </div>
              <div style="font-size: 11px; color: #475569;">
                Report ID: <code style="color: #64748b; font-family: monospace;">${escapeHtml(report.id || 'GLOW-' + Date.now())}</code> • Sent to ${escapeHtml(userEmail)}
              </div>
              <div style="font-size: 10px; color: #334155; margin-top: 8px;">
                © ${new Date().getFullYear()} GlowAI. All rights reserved.
              </div>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
    `.trim();
  }

  function buildSkinReportEmailText(report: any, userName: string): string {
    const score = report.overallScore ?? 85;
    const skinType = report.skinType || 'Custom';
    return `
GLOWAI FACIAL SKIN HEALTH REPORT
Prepared for: ${userName}
Date: ${new Date(report.timestamp || Date.now()).toLocaleDateString()}

=========================================
OVERALL SCORE: ${score}/100
PRIMARY SKIN TYPE: ${skinType}
HYDRATION SCORE: ${report.hydrationScore ?? 75}/100
OILINESS: ${report.oiliness || 'Balanced'}
DARK CIRCLES: ${report.darkCirclesGrade || 'Grade 1 (Mild)'}
=========================================

SUMMARY:
${report.summary || 'Balanced facial metrics with targeted routine recommendations.'}

AM ROUTINE:
${Array.isArray(report.amRoutine) ? report.amRoutine.map((s: any, i: number) => `${i + 1}. ${typeof s === 'string' ? s : s.product || s.instruction}`).join('\n') : '- Gentle cleanser\n- Antioxidant serum\n- Moisturizer\n- SPF 30+'}

PM ROUTINE:
${Array.isArray(report.pmRoutine) ? report.pmRoutine.map((s: any, i: number) => `${i + 1}. ${typeof s === 'string' ? s : s.product || s.instruction}`).join('\n') : '- Double cleanse\n- Target active serum\n- Ceramide repair cream'}

RECOMMENDED FRUITS:
${Array.isArray(report.recommendedFruits) ? report.recommendedFruits.map((f: any) => typeof f === 'string' ? f : `${f.name}: ${f.benefit}`).join('\n') : 'Pomegranate, Papaya, Blueberries'}

DISCLAIMER:
GlowAI provides AI-assisted wellness skincare insights and is not a substitute for clinical medical advice.
    `.trim();
  }

  // API Endpoint: Send Skin Analysis Report via Email
  app.post("/api/send-skin-report", async (req, res) => {
    try {
      const { email, report, userName } = req.body;

      if (!email || typeof email !== 'string' || !email.includes('@') || !email.includes('.')) {
        return res.status(400).json({
          success: false,
          message: "Valid recipient email address is required."
        });
      }

      if (!report || typeof report !== 'object') {
        return res.status(400).json({
          success: false,
          message: "Skin analysis report data is required."
        });
      }

      const trimmedEmail = email.trim();
      const resolvedName = (userName && typeof userName === 'string' && userName.trim()) || "Valued User";
      const transporter = getMailTransporter();
      const fromAddress = process.env.EMAIL_FROM || process.env.SMTP_USER || "GlowAI <no-reply@glowai.app>";

      const emailHtml = buildSkinReportEmailHtml(report, resolvedName, trimmedEmail);
      const emailText = buildSkinReportEmailText(report, resolvedName);
      const subject = `✨ Your GlowAI Skin Health Analysis Report (${report.skinType || 'Custom'} Skin - Score ${report.overallScore ?? 85}/100)`;

      if (!transporter) {
        console.log(`[EmailReport] SMTP credentials unconfigured in .env (SMTP_USER/SMTP_PASS).`);
        console.log(`[EmailReport] Dispatching via Ethereal preview mailer for: ${trimmedEmail}`);
        
        try {
          // Generate ephemeral Ethereal test inbox so the user can immediately view their real rendered email
          const testAccount = await nodemailer.createTestAccount();
          const etherealTransporter = nodemailer.createTransport({
            host: testAccount.smtp.host,
            port: testAccount.smtp.port,
            secure: testAccount.smtp.secure,
            auth: {
              user: testAccount.user,
              pass: testAccount.pass,
            },
          });

          const info = await etherealTransporter.sendMail({
            from: `"GlowAI Diagnostics" <${testAccount.user}>`,
            to: trimmedEmail,
            subject,
            text: emailText,
            html: emailHtml,
          });

          const previewUrl = nodemailer.getTestMessageUrl(info);
          console.log(`[EmailReport] Ethereal delivery successful! Message ID: ${info.messageId}`);
          if (previewUrl) {
            console.log(`[EmailReport] ✉️ VIEW DELIVERED EMAIL ONLINE: ${previewUrl}`);
          }

          return res.json({
            success: true,
            isConfigured: false,
            previewUrl: previewUrl || undefined,
            message: previewUrl 
              ? `Report generated via preview mail service. Click 'View Online Email' or configure your Gmail/SMTP in .env for direct inbox delivery.`
              : "Report sent via test service. Set SMTP_USER and SMTP_PASS in .env for direct inbox delivery."
          });
        } catch (etherealErr: any) {
          console.warn("[EmailReport] Ethereal preview generation failed:", etherealErr?.message || etherealErr);
          return res.json({
            success: false,
            isConfigured: false,
            message: "SMTP not configured. Please add SMTP_USER and SMTP_PASS in your .env file to receive emails directly in your inbox."
          });
        }
      }

      const info = await transporter.sendMail({
        from: fromAddress,
        to: trimmedEmail,
        subject,
        text: emailText,
        html: emailHtml,
      });

      console.log(`[EmailReport] Successfully sent report to ${trimmedEmail} (Message ID: ${info.messageId})`);
      return res.json({
        success: true,
        isConfigured: true,
        message: `Report successfully delivered to your inbox (${trimmedEmail})`
      });
    } catch (err: any) {
      console.error("[EmailReport] Error sending skin report email:", err);
      return res.status(500).json({
        success: false,
        message: err?.message || "Internal server error while sending email report."
      });
    }
  });

  // Check SMTP server configuration status
  app.get("/api/email-status", (req, res) => {
    const user = runtimeSmtpConfig?.user || process.env.SMTP_USER;
    const pass = runtimeSmtpConfig?.pass || process.env.SMTP_PASS;
    const isConfigured = !!(user && pass && user.trim() && pass.trim());
    res.json({
      isConfigured,
      smtpHost: runtimeSmtpConfig?.host || process.env.SMTP_HOST || "smtp.gmail.com",
      smtpUser: isConfigured && user ? (user.slice(0, 3) + "***" + user.slice(user.indexOf("@"))) : null
    });
  });

  // Configure and verify Gmail/SMTP live from the UI without restarting
  app.post("/api/configure-smtp", async (req, res) => {
    try {
      const { email, appPassword } = req.body;
      if (!email || !appPassword) {
        return res.status(400).json({ success: false, message: "Email and Google App Password are required." });
      }

      const cleanUser = String(email).trim();
      const cleanPass = String(appPassword).replace(/\s+/g, "").trim();

      if (!cleanUser.includes("@") || cleanPass.length < 8) {
        return res.status(400).json({
          success: false,
          message: "Please enter a valid Gmail address and 16-character Google App Password."
        });
      }

      console.log(`[EmailReport] Verifying Gmail credentials for: ${cleanUser}`);

      const testTransporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: cleanUser,
          pass: cleanPass,
        },
      });

      // Test the live connection to Google's SMTP servers
      await testTransporter.verify();
      console.log(`[EmailReport] Gmail credentials verified successfully for: ${cleanUser}`);

      // Save to active in-memory configuration so subsequent reports deliver immediately
      runtimeSmtpConfig = {
        host: "smtp.gmail.com",
        port: 465,
        secure: true,
        user: cleanUser,
        pass: cleanPass,
        from: `GlowAI <${cleanUser}>`
      };

      // Also persist to .env file on disk
      try {
        const envPath = path.join(process.cwd(), ".env");
        let envContent = "";
        if (fs.existsSync(envPath)) {
          envContent = fs.readFileSync(envPath, "utf-8");
        }

        const updateEnvVar = (content: string, key: string, val: string) => {
          const regex = new RegExp(`^${key}=.*$`, "m");
          if (regex.test(content)) {
            return content.replace(regex, `${key}="${val}"`);
          } else {
            return content ? `${content}\n${key}="${val}"` : `${key}="${val}"`;
          }
        };

        envContent = updateEnvVar(envContent, "SMTP_HOST", "smtp.gmail.com");
        envContent = updateEnvVar(envContent, "SMTP_PORT", "465");
        envContent = updateEnvVar(envContent, "SMTP_SECURE", "true");
        envContent = updateEnvVar(envContent, "SMTP_USER", cleanUser);
        envContent = updateEnvVar(envContent, "SMTP_PASS", cleanPass);
        envContent = updateEnvVar(envContent, "EMAIL_FROM", `GlowAI <${cleanUser}>`);

        fs.writeFileSync(envPath, envContent, "utf-8");
        process.env.SMTP_HOST = "smtp.gmail.com";
        process.env.SMTP_PORT = "465";
        process.env.SMTP_SECURE = "true";
        process.env.SMTP_USER = cleanUser;
        process.env.SMTP_PASS = cleanPass;
        process.env.EMAIL_FROM = `GlowAI <${cleanUser}>`;
      } catch (fsErr) {
        console.warn("[EmailReport] Note: Could not update .env file on disk:", fsErr);
      }

      return res.json({
        success: true,
        message: `Gmail successfully connected! Skin analysis reports will now deliver directly to your inbox.`
      });
    } catch (verifyErr: any) {
      console.error("[EmailReport] Gmail SMTP verification error:", verifyErr);
      const errText = String(verifyErr?.message || verifyErr);
      return res.status(400).json({
        success: false,
        message: errText.includes("Invalid login") || errText.includes("Username and Password not accepted") || errText.includes("535")
          ? "Gmail rejected this password. Please ensure 2-Step Verification is ON and use a 16-character Google App Password (not your personal Google account login password)."
          : `Connection to Gmail failed: ${errText}`
      });
    }
  });

  // Vite Middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`GlowAI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
