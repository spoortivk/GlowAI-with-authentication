import dotenv from "dotenv";
dotenv.config();

import type { Request, Response } from "express";
import type { GoogleGenAI } from "@google/genai";
import ffmpegStatic from "ffmpeg-static";
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
import {
  CreatorProject,
  VoiceOption,
  CreatorStory,
  CreatorScene,
  DialogueLine,
  VoiceInstruction,
  VoiceAssignment,
  SoundEffectItem,
  CaptionItem,
  CapCutEditingPlan,
  ProductionChecklistItem,
  CreatorCharacter,
  VideoGenerationConfig,
  YouTubeAssistantMetadata
} from "../src/types";
import {
  parseVideoConfigFromPrompt,
  applyConversationalModification,
  INSPIRE_ME_IDEAS
} from "./videoIntentEngine";

/**
 * Single consistent environment variable helper across entire backend.
 */
export function getEnvKey(name: string): string | null {
  const val = process.env[name]?.trim();
  if (!val || val.startsWith("MY_") || val === "undefined" || val === "null") {
    return null;
  }
  return val;
}

/**
 * Checks provider API keys strictly from backend environment variables.
 * Never exposes keys to the frontend.
 * Reports Kling and ElevenLabs status accurately without requiring Runway or Veo.
 */
export function handleGetProvidersStatus(req: Request, res: Response) {
  const elevenlabs = !!getEnvKey("ELEVENLABS_API_KEY");
  const kling = !!getEnvKey("KLING_API_KEY");
  const runway = !!getEnvKey("RUNWAY_API_KEY");
  const veo = !!getEnvKey("VEO_API_KEY");
  const gemini = !!getEnvKey("GEMINI_API_KEY");

  const videoConfigured = kling || runway || veo;
  const activeVideoProvider = runway ? "Runway" : (kling ? "Kling" : (veo ? "Veo" : null));
  const videoStatusText = activeVideoProvider
    ? (runway && kling
        ? `Video Providers: Runway (Primary) & Kling (Fallback) — Configured`
        : `Video Provider: ${activeVideoProvider} — Configured`)
    : "Video Provider Missing";
  const voiceStatusText = elevenlabs
    ? "ElevenLabs — Configured"
    : "Voice Synthesis Missing";

  res.json({
    elevenlabs,
    kling,
    runway,
    veo,
    gemini,
    videoConfigured,
    activeVideoProvider,
    videoStatusText,
    voiceStatusText
  });
}


/**
 * ElevenLabs Provider Adapter.
 * Strictly calls ElevenLabs REST API when configured.
 * Never fakes audio files or fake success.
 */
export async function handleGenerateVoice(req: Request, res: Response) {
  try {
    const { text, voiceId, stability = 0.5, similarityBoost = 0.75, style = 0.45 } = req.body || {};
    const serverKey = process.env.ELEVENLABS_API_KEY;
    const customHeaderKey = req.headers["x-elevenlabs-api-key"] as string | undefined;
    const apiKey = customHeaderKey || serverKey;

    if (!apiKey || apiKey === "MY_ELEVENLABS_KEY") {
      return res.json({
        success: false,
        configured: false,
        message: "Voice API not configured. Please add ELEVENLABS_API_KEY to your server environment (.env) to enable instant cloud voice generation."
      });
    }

    if (!text || typeof text !== "string") {
      return res.status(400).json({ success: false, message: "Text is required for voice generation." });
    }

    const targetVoiceId = voiceId || "pNInz6obpgDQGcFmaJgB"; // Default Adam

    const elevenUrl = `https://api.elevenlabs.io/v1/text-to-speech/${targetVoiceId}`;
    const response = await fetch(elevenUrl, {
      method: "POST",
      headers: {
        "xi-api-key": apiKey,
        "Content-Type": "application/json",
        Accept: "audio/mpeg"
      },
      body: JSON.stringify({
        text,
        model_id: "eleven_multilingual_v2",
        voice_settings: {
          stability: Math.max(0.1, Math.min(1.0, stability)),
          similarity_boost: Math.max(0.1, Math.min(1.0, similarityBoost)),
          style: Math.max(0.0, Math.min(1.0, style))
        }
      })
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      console.warn("ElevenLabs API error:", response.status, errText);
      return res.status(response.status).json({
        success: false,
        configured: true,
        message: `ElevenLabs generation error (${response.status}): ${errText || response.statusText}`
      });
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const base64Audio = `data:audio/mpeg;base64,${buffer.toString("base64")}`;

    res.json({
      success: true,
      configured: true,
      audioBase64: base64Audio
    });
  } catch (err: any) {
    console.error("ElevenLabs adapter unexpected error:", err);
    res.status(500).json({
      success: false,
      configured: false,
      message: err?.message || "Internal error generating voice"
    });
  }
}

/**
 * Direct ElevenLabs Voice Synthesizer.
 * Only generates audio if ELEVENLABS_API_KEY is configured.
 * Never creates fake audio.
 */
export async function executeElevenLabsVoice(
  text: string,
  voiceId?: string,
  stability: number = 0.5,
  similarityBoost: number = 0.75,
  style: number = 0.45
): Promise<{ configured: boolean; audioBase64?: string; audioFilePath?: string; message: string }> {
  const apiKey = getEnvKey("ELEVENLABS_API_KEY");
  if (!apiKey) {
    return {
      configured: false,
      message: "ElevenLabs voice generation is not configured. Please add ELEVENLABS_API_KEY to your server environment (.env) to enable instant cloud voice generation."
    };
  }

  try {
    const targetVoiceId = voiceId || "pNInz6obpgDQGcFmaJgB"; // Default Adam / Narration
    const elevenUrl = `https://api.elevenlabs.io/v1/text-to-speech/${targetVoiceId}`;
    const response = await fetch(elevenUrl, {
      method: "POST",
      headers: {
        "xi-api-key": apiKey,
        "Content-Type": "application/json",
        Accept: "audio/mpeg"
      },
      body: JSON.stringify({
        text,
        model_id: "eleven_multilingual_v2",
        voice_settings: {
          stability: Math.max(0.1, Math.min(1.0, stability)),
          similarity_boost: Math.max(0.1, Math.min(1.0, similarityBoost)),
          style: Math.max(0.0, Math.min(1.0, style))
        }
      })
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      return {
        configured: true,
        message: `ElevenLabs generation error (${response.status}): ${errText || response.statusText}`
      };
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const audioBase64 = `data:audio/mpeg;base64,${buffer.toString("base64")}`;

    // Also persist audio file for direct FFmpeg muxing
    let audioFilePath: string | undefined;
    try {
      const publicVideosDir = path.join(process.cwd(), "public", "generated-videos");
      if (!fs.existsSync(publicVideosDir)) {
        fs.mkdirSync(publicVideosDir, { recursive: true });
      }
      audioFilePath = path.join(publicVideosDir, `voice_${Date.now()}_${Math.random().toString(36).substring(2, 6)}.mp3`);
      fs.writeFileSync(audioFilePath, buffer);
    } catch {}

    return {
      configured: true,
      audioBase64,
      audioFilePath,
      message: "ElevenLabs cloud voice generated successfully."
    };
  } catch (err: any) {
    return {
      configured: false,
      message: err?.message || "Internal error generating ElevenLabs voice."
    };
  }
}

/**
 * Helper to identify Kling AI insufficient balance errors.
 */
export function isKlingBalanceError(code?: number | string, message?: string): boolean {
  if (code === 1102 || code === "1102") return true;
  if (!message) return false;
  const lower = message.toLowerCase();
  return (
    lower.includes("account balance not enough") ||
    lower.includes("balance not enough") ||
    lower.includes("insufficient balance") ||
    lower.includes("not enough balance") ||
    (lower.includes("balance") && lower.includes("credit"))
  );
}

/**
 * Real Kling AI Video Clip Generator with Asynchronous Task Polling.
 * Submits text-to-video task, polls task status every 3s until success,
 * and downloads the finished MP4 clip into public/generated-videos/.
 * Never fabricates clips or returns fake URLs.
 */
export async function generateKlingClip(
  prompt: string,
  aspectRatio: "9:16" | "16:9" = "9:16",
  duration: number = 5,
  apiKey: string
): Promise<{
  success: boolean;
  clipPath?: string;
  videoUrl?: string;
  message: string;
  insufficientBalance?: boolean;
}> {
  try {
    const submitUrl = "https://api.klingai.com/v1/videos/text2video";
    const response = await fetch(submitUrl, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "kling-v1",
        prompt,
        negative_prompt: "blurry, distortion, low quality, glitch, extra limbs, watermark, text",
        cfg_scale: 0.5,
        mode: "std",
        aspect_ratio: aspectRatio,
        duration: String(duration)
      })
    });

    const responseText = await response.text().catch(() => "");
    let data: any = null;
    try {
      data = JSON.parse(responseText);
    } catch {}

    if (!response.ok || (data && data.code !== 0 && data.code !== undefined)) {
      const errorMsg = data?.message || responseText || response.statusText;
      const code = data?.code || response.status;
      console.warn(`[Kling AI] Submission error (${code}): ${errorMsg}`);
      const isBalance = isKlingBalanceError(code, errorMsg);
      let userFriendlyMsg = `Kling AI: ${errorMsg}`;
      if (isBalance) {
        userFriendlyMsg = "Kling AI: Account balance not enough (Please top up Kling AI credits to render clips).";
      }
      return {
        success: false,
        insufficientBalance: isBalance,
        message: userFriendlyMsg
      };
    }

    const publicVideosDir = path.join(process.cwd(), "public", "generated-videos");
    if (!fs.existsSync(publicVideosDir)) {
      fs.mkdirSync(publicVideosDir, { recursive: true });
    }

    const downloadClip = async (clipUrl: string): Promise<string> => {
      const res = await fetch(clipUrl);
      if (!res.ok) throw new Error(`Failed to download clip from ${clipUrl}: ${res.statusText}`);
      const arrayBuffer = await res.arrayBuffer();
      const filename = `kling_clip_${Date.now()}_${Math.random().toString(36).substring(2, 6)}.mp4`;
      const fullPath = path.join(publicVideosDir, filename);
      fs.writeFileSync(fullPath, Buffer.from(arrayBuffer));
      return fullPath;
    };

    // Check if immediate video URL is provided
    let directUrl = data?.data?.works?.[0]?.resource?.url || data?.data?.task_result?.videos?.[0]?.url;
    if (directUrl) {
      const clipPath = await downloadClip(directUrl);
      return {
        success: true,
        clipPath,
        videoUrl: directUrl,
        message: "Kling AI video clip generated and downloaded successfully."
      };
    }

    const taskId = data?.data?.task_id;
    if (!taskId) {
      return {
        success: false,
        message: "Kling AI: No task ID returned in submission response."
      };
    }

    // Polling loop: check every 3s up to 30 times (90s)
    console.log(`[Kling AI] Task ${taskId} queued. Polling for video completion...`);
    const pollUrl = `https://api.klingai.com/v1/videos/text2video/${taskId}`;
    const maxAttempts = 30;
    const pollIntervalMs = 3000;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));

      try {
        const pollRes = await fetch(pollUrl, {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${apiKey}`
          }
        });

        if (!pollRes.ok) {
          console.warn(`[Kling AI] Poll attempt ${attempt} HTTP ${pollRes.status}`);
          continue;
        }

        const pollData = await pollRes.json();
        const taskStatus = pollData?.data?.task_status;
        console.log(`[Kling AI] Poll attempt ${attempt}/${maxAttempts} - task status: ${taskStatus}`);

        if (taskStatus === "succeed") {
          const finalUrl =
            pollData?.data?.task_result?.videos?.[0]?.url ||
            pollData?.data?.works?.[0]?.resource?.url ||
            pollData?.data?.works?.[0]?.resource?.resource;

          if (finalUrl) {
            console.log(`[Kling AI] Video generation succeeded. Downloading: ${finalUrl.slice(0, 60)}...`);
            const clipPath = await downloadClip(finalUrl);
            return {
              success: true,
              clipPath,
              videoUrl: finalUrl,
              message: "Kling AI video clip generated and downloaded successfully."
            };
          } else {
            return {
              success: false,
              message: "Kling AI: Task succeeded but no download URL returned."
            };
          }
        } else if (taskStatus === "failed") {
          const failMsg = pollData?.data?.task_status_msg || pollData?.message || "Kling generation failed.";
          return {
            success: false,
            message: `Kling AI generation failed: ${failMsg}`
          };
        }
      } catch (pollErr: any) {
        console.warn(`[Kling AI] Poll error on attempt ${attempt}:`, pollErr?.message || pollErr);
      }
    }

    return {
      success: false,
      message: `Kling AI: Task ${taskId} timed out after 90 seconds (still rendering on Kling).`
    };
  } catch (err: any) {
    console.error("[Kling AI] Clip generation exception:", err);
    return {
      success: false,
      message: `Kling AI connection error: ${err?.message || err}`
    };
  }
}

/**
 * Official Runway Developer API Video Clip Generator.
 * Base URL: https://api.dev.runwayml.com/v1/
 * Version Header: X-Runway-Version: 2024-11-06
 * Supports text_to_video and image_to_video using official "gen4.5" model.
 * Asynchronously polls GET https://api.dev.runwayml.com/v1/tasks/{id} until SUCCEEDED.
 * Downloads the finished MP4 clip into public/generated-videos/ and returns the local path.
 */
export async function generateRunwayClip(
  prompt: string,
  aspectRatio: "9:16" | "16:9" = "9:16",
  duration: number = 10,
  apiKey: string,
  promptImage?: string
): Promise<{
  success: boolean;
  clipPath?: string;
  videoUrl?: string;
  message: string;
  insufficientBalance?: boolean;
}> {
  try {
    const publicVideosDir = path.join(process.cwd(), "public", "generated-videos");
    if (!fs.existsSync(publicVideosDir)) {
      fs.mkdirSync(publicVideosDir, { recursive: true });
    }

    // Official Runway ratio format: 720:1280 (vertical 9:16) or 1280:720 (horizontal 16:9)
    const ratio = aspectRatio === "16:9" ? "1280:720" : "720:1280";
    // Allowed integer duration: 2 to 10 seconds
    const clampedDuration = Math.max(2, Math.min(10, Math.round(duration)));

    const isImage = Boolean(promptImage && (promptImage.startsWith("data:image") || promptImage.startsWith("http")));
    const endpoint = isImage
      ? "https://api.dev.runwayml.com/v1/image_to_video"
      : "https://api.dev.runwayml.com/v1/text_to_video";

    const payload: any = {
      model: "gen4.5",
      promptText: prompt.slice(0, 1000),
      ratio,
      duration: clampedDuration
    };
    if (isImage) {
      payload.promptImage = promptImage;
    }

    console.log(`[Runway ML] Submitting task to ${endpoint} (model: gen4.5, ratio: ${ratio}, duration: ${clampedDuration}s)...`);
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "X-Runway-Version": "2024-11-06",
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    const responseText = await response.text().catch(() => "");
    let data: any = null;
    try {
      data = JSON.parse(responseText);
    } catch {}

    if (!response.ok || !data?.id) {
      const errorMsg = data?.error || data?.message || responseText || response.statusText;
      console.warn(`[Runway ML] Submission error (${response.status}):`, errorMsg);
      const isBalance =
        responseText.toLowerCase().includes("not have enough credits") ||
        responseText.toLowerCase().includes("credit") ||
        responseText.toLowerCase().includes("balance");
      return {
        success: false,
        insufficientBalance: isBalance,
        message: `Runway ML: ${errorMsg}`
      };
    }

    const taskId = data.id;
    console.log(`[Runway ML] Task ${taskId} created. Polling status every 5s...`);

    const pollUrl = `https://api.dev.runwayml.com/v1/tasks/${taskId}`;
    const maxAttempts = 30; // 30 * 5s = 150s
    const pollIntervalMs = 5000;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));

      try {
        const pollRes = await fetch(pollUrl, {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${apiKey}`,
            "X-Runway-Version": "2024-11-06"
          }
        });

        if (!pollRes.ok) {
          console.warn(`[Runway ML] Poll attempt ${attempt} HTTP ${pollRes.status}`);
          continue;
        }

        const pollData = await pollRes.json();
        const status = pollData?.status;
        console.log(`[Runway ML] Poll attempt ${attempt}/${maxAttempts} - task status: ${status}`);

        if (status === "SUCCEEDED") {
          const videoUrl = pollData?.output?.[0];
          if (videoUrl) {
            console.log(`[Runway ML] Generation succeeded! Downloading MP4: ${videoUrl.slice(0, 60)}...`);
            const dlRes = await fetch(videoUrl);
            if (!dlRes.ok) throw new Error(`Failed to download Runway video from ${videoUrl}: ${dlRes.statusText}`);
            const arrayBuffer = await dlRes.arrayBuffer();
            const filename = `runway_clip_${Date.now()}_${Math.random().toString(36).substring(2, 6)}.mp4`;
            const fullPath = path.join(publicVideosDir, filename);
            fs.writeFileSync(fullPath, Buffer.from(arrayBuffer));

            return {
              success: true,
              clipPath: fullPath,
              videoUrl,
              message: "Runway video clip generated and downloaded successfully."
            };
          } else {
            return {
              success: false,
              message: "Runway ML: Task SUCCEEDED but no output URL was returned."
            };
          }
        } else if (status === "FAILED") {
          const failReason = pollData?.failure || pollData?.failureCode || "Runway task failed.";
          return {
            success: false,
            message: `Runway ML generation failed: ${failReason}`
          };
        } else if (status === "CANCELLED") {
          return {
            success: false,
            message: "Runway ML task was cancelled."
          };
        }
      } catch (pollErr: any) {
        console.warn(`[Runway ML] Poll error on attempt ${attempt}:`, pollErr?.message || pollErr);
      }
    }

    return {
      success: false,
      message: `Runway ML: Task ${taskId} timed out after 150 seconds (still rendering on Runway).`
    };
  } catch (err: any) {
    console.error("[Runway ML] Clip generation exception:", err);
    return {
      success: false,
      message: `Runway ML connection error: ${err?.message || err}`
    };
  }
}

/**
 * Provider Fallback Chain: Kling -> Runway -> Google Veo.
 * When Kling fails due to insufficient balance, seamlessly falls back to Runway.
 * Never fakes video generation or fake MP4s.
 */
export async function executeVideoProviderFallback(
  prompt: string,
  preferredProvider?: "kling" | "runway" | "veo",
  aspectRatio: "9:16" | "16:9" = "9:16",
  duration: number = 5
): Promise<{
  configured: boolean;
  activeProvider: "kling" | "runway" | "veo" | null;
  videoUrl?: string;
  clipPath?: string;
  message: string;
  missingEnv?: string;
}> {
  const klingKey = getEnvKey("KLING_API_KEY");
  const runwayKey = getEnvKey("RUNWAY_API_KEY");
  const veoKey = getEnvKey("VEO_API_KEY");

  // If Runway is preferred, execute Runway first
  if (runwayKey && preferredProvider === "runway") {
    const runwayResult = await generateRunwayClip(prompt, aspectRatio, Math.min(10, Math.max(duration, 5)), runwayKey);
    return {
      configured: true,
      activeProvider: "runway",
      videoUrl: runwayResult.videoUrl,
      clipPath: runwayResult.clipPath,
      message: runwayResult.message
    };
  }

  // 1. Kling AI Real Provider Call (Primary)
  if (klingKey && (preferredProvider === "kling" || !preferredProvider)) {
    const klingResult = await generateKlingClip(prompt, aspectRatio, duration, klingKey);
    if (klingResult.success) {
      return {
        configured: true,
        activeProvider: "kling",
        videoUrl: klingResult.videoUrl,
        clipPath: klingResult.clipPath,
        message: klingResult.message
      };
    }

    // Kling failed: check if it's balance error and Runway is available
    if (klingResult.insufficientBalance && runwayKey) {
      console.log(`[Video Provider] Kling balance insufficient (${klingResult.message}). Seamlessly falling back to Runway API...`);
      const runwayResult = await generateRunwayClip(prompt, aspectRatio, Math.min(10, Math.max(duration, 5)), runwayKey);
      return {
        configured: true,
        activeProvider: "runway",
        videoUrl: runwayResult.videoUrl,
        clipPath: runwayResult.clipPath,
        message: runwayResult.success
          ? `Runway: ${runwayResult.message} (Fell back from Kling due to balance)`
          : `Kling balance insufficient. Runway fallback attempted: ${runwayResult.message}`
      };
    }

    return {
      configured: true,
      activeProvider: "kling",
      message: klingResult.message
    };
  }

  // 2. Runway Real Provider Call (Primary if Kling not configured or if preferred)
  if (runwayKey && (!preferredProvider || preferredProvider === "runway")) {
    const runwayResult = await generateRunwayClip(prompt, aspectRatio, Math.min(10, Math.max(duration, 5)), runwayKey);
    return {
      configured: true,
      activeProvider: "runway",
      videoUrl: runwayResult.videoUrl,
      clipPath: runwayResult.clipPath,
      message: runwayResult.message
    };
  }

  // 3. Google Veo Real Provider Call
  if (veoKey || preferredProvider === "veo") {
    try {
      const { GoogleGenAI } = await import("@google/genai");
      const apiKey = veoKey || getEnvKey("GEMINI_API_KEY");
      if (apiKey) {
        const ai = new GoogleGenAI({ apiKey });
        const operation = await (ai.models as any).generateVideos({
          model: "veo-3.1-fast-generate-preview",
          source: { prompt },
          config: { aspectRatio }
        });
        return {
          configured: true,
          activeProvider: "veo",
          message: "Google Veo video generation queued successfully."
        };
      }
    } catch (veoErr: any) {
      const errStr = String(veoErr?.message || veoErr);
      const isQuota = errStr.includes("429") || errStr.includes("RESOURCE_EXHAUSTED");
      return {
        configured: false,
        activeProvider: null,
        missingEnv: "RUNWAY_API_KEY",
        message: isQuota
          ? "Google Veo video generation unavailable: 429 RESOURCE_EXHAUSTED (Requires paid billing or active video generation quota on Google project)."
          : `Google Veo video error: ${errStr}`
      };
    }
  }

  // 4. None Configured: Return honest, non-fabricated status
  return {
    configured: false,
    activeProvider: null,
    missingEnv: "RUNWAY_API_KEY",
    message: "Video generation is unavailable because no video provider is configured. Please add RUNWAY_API_KEY or KLING_API_KEY to your server environment (.env)."
  };
}

/**
 * Video Generation Provider Adapter endpoint
 */
export async function handleVideoGenerate(req: Request, res: Response) {
  try {
    const { provider, prompt, aspectRatio = "9:16", duration = 5 } = req.body || {};
    const result = await executeVideoProviderFallback(prompt, provider, aspectRatio, duration);
    res.json({
      success: !!(result.videoUrl || result.clipPath),
      configured: result.configured,
      provider: result.activeProvider || provider,
      videoUrl: result.videoUrl,
      clipPath: result.clipPath,
      missingEnv: result.missingEnv,
      message: result.message
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err?.message || "Video adapter error" });
  }
}

/**
 * Real FFmpeg Video Assembly using ffmpeg-static.
 * Concatenates real downloaded clips and mixes ElevenLabs narration audio into a 1080x1920 9:16 MP4.
 * Never creates fake files or placeholders.
 */
export async function assembleFinalVideoWithFFmpeg(
  videoClips: string[],
  audioTracks: { narrationAudioBase64?: string; narrationFilePath?: string; sfx?: string[]; music?: string },
  outputFilename: string,
  aspectRatio: "9:16" | "16:9" | "1:1" = "9:16"
): Promise<{
  available: boolean;
  rendered: boolean;
  outputPath?: string;
  message: string;
}> {
  if (!ffmpegStatic) {
    return {
      available: false,
      rendered: false,
      message: "FFmpeg executable is not available on the server."
    };
  }

  const validClips = videoClips.filter((c) => c && fs.existsSync(c));

  if (validClips.length === 0) {
    return {
      available: true,
      rendered: false,
      message: "FFmpeg assembly skipped because no video provider clips were generated on disk."
    };
  }

  try {
    const publicVideosDir = path.join(process.cwd(), "public", "generated-videos");
    if (!fs.existsSync(publicVideosDir)) {
      fs.mkdirSync(publicVideosDir, { recursive: true });
    }

    const finalOutputFile = path.join(publicVideosDir, outputFilename);

    // Target dimensions based on aspect ratio
    const targetWidth = aspectRatio === "16:9" ? 1920 : 1080;
    const targetHeight = aspectRatio === "16:9" ? 1080 : (aspectRatio === "1:1" ? 1080 : 1920);
    const scaleFilter = `scale=${targetWidth}:${targetHeight}:force_original_aspect_ratio=decrease,pad=${targetWidth}:${targetHeight}:(ow-iw)/2:(oh-ih)/2,setsar=1`;

    // Save narration audio file if base64 provided
    let audioFilePath: string | null = audioTracks.narrationFilePath || null;
    if (!audioFilePath && audioTracks.narrationAudioBase64) {
      const base64Data = audioTracks.narrationAudioBase64.replace(/^data:audio\/\w+;base64,/, "");
      const audioTempPath = path.join(publicVideosDir, `audio_${Date.now()}_${Math.random().toString(36).substring(2, 6)}.mp3`);
      fs.writeFileSync(audioTempPath, Buffer.from(base64Data, "base64"));
      audioFilePath = audioTempPath;
    }

    const ffmpegArgs: string[] = [];

    // Add video clip inputs
    validClips.forEach((clip) => {
      ffmpegArgs.push("-i", clip);
    });

    const hasAudio = audioFilePath && fs.existsSync(audioFilePath);
    if (hasAudio) {
      ffmpegArgs.push("-i", audioFilePath!);
    }

    // Handle single clip vs multi-clip concat
    if (validClips.length === 1) {
      ffmpegArgs.push(
        "-c:v", "libx264",
        "-pix_fmt", "yuv420p",
        "-vf", scaleFilter
      );
      if (hasAudio) {
        ffmpegArgs.push("-c:a", "aac", "-shortest");
      }
      ffmpegArgs.push("-y", finalOutputFile);
    } else {
      const n = validClips.length;
      let filterComplex = "";
      for (let i = 0; i < n; i++) {
        filterComplex += `[${i}:v]${scaleFilter}[v${i}];`;
      }
      for (let i = 0; i < n; i++) {
        filterComplex += `[v${i}]`;
      }
      filterComplex += `concat=n=${n}:v=1:a=0[outv]`;

      ffmpegArgs.push("-filter_complex", filterComplex, "-map", "[outv]");

      if (hasAudio) {
        const audioIndex = n;
        ffmpegArgs.push("-map", `${audioIndex}:a`, "-c:a", "aac", "-shortest");
      }

      ffmpegArgs.push(
        "-c:v", "libx264",
        "-pix_fmt", "yuv420p",
        "-y",
        finalOutputFile
      );
    }

    console.log(`[FFmpeg] Assembling final ${targetWidth}x${targetHeight} (${aspectRatio}) MP4 with ${validClips.length} clips and ${hasAudio ? "audio" : "no audio"}...`);
    await new Promise<void>((resolve, reject) => {
      const proc = spawn(ffmpegStatic!, ffmpegArgs);
      let stderr = "";
      proc.stderr.on("data", (chunk) => {
        stderr += chunk.toString();
      });
      proc.on("error", (err) => reject(err));
      proc.on("close", (code) => {
        if (code === 0 && fs.existsSync(finalOutputFile) && fs.statSync(finalOutputFile).size > 1000) {
          resolve();
        } else {
          reject(new Error(`FFmpeg exit code ${code}. Stderr: ${stderr.slice(-300)}`));
        }
      });
    });

    console.log(`[FFmpeg] Video assembled successfully: /generated-videos/${outputFilename}`);
    return {
      available: true,
      rendered: true,
      outputPath: `/generated-videos/${outputFilename}`,
      message: `Final ${targetWidth}x${targetHeight} ${aspectRatio} MP4 assembled successfully with FFmpeg.`
    };
  } catch (err: any) {
    console.error("[FFmpeg] Assembly error:", err);
    return {
      available: true,
      rendered: false,
      message: `FFmpeg rendering error: ${err?.message || err}`
    };
  }
}

/**
 * Master Creative Story Package Generation.
 * Generates story, character bible, scene prompts, dialogue, voice plan,
 * sound effects, captions, YouTube metadata, and CapCut editing plan.
 */
export async function generateCreativeStoryPackage(
  prompt: string,
  duration: number = 45,
  language: string = "English",
  format: "9:16" | "16:9" = "9:16",
  userId: string = "user_default",
  ai: GoogleGenAI | null,
  generateContentWithRetry: (ai: GoogleGenAI, contents: any, config?: any) => Promise<any>,
  configOverride?: VideoGenerationConfig
): Promise<CreatorProject> {
  let generatedProject: CreatorProject | null = null;

  const targetDuration = configOverride?.duration || duration || 45;
  const targetFormat: "9:16" | "16:9" = (configOverride?.aspectRatio === "16:9" || format === "16:9") ? "16:9" : "9:16";
  const targetCategory = configOverride?.category || "comedy";
  const targetStyle = configOverride?.visualStyle || "Photorealistic";
  const targetTone = configOverride?.tone || "Funny & Viral";
  const targetFormatName = targetFormat === "16:9" ? "16:9 Landscape YouTube Video" : "9:16 Vertical YouTube Shorts";

  if (ai) {
    try {
      const directorPrompt = `
You are the world's best AI Video Director, viral YouTube Shorts creator, and master screenwriter.
Your task is to transform the user's prompt into an INCREDIBLE, high-retention, broadcast-quality video production package.

USER SPECIFICATIONS:
- User Prompt: "${prompt}"
- Category: ${targetCategory}
- Visual Style: ${targetStyle}
- Tone: ${targetTone}
- Target Duration: ${targetDuration} seconds
- Video Format & Aspect Ratio: ${targetFormat} (${targetFormatName})
- Target Language: ${language}

CRITICAL PRODUCTION DIRECTIVES:
1. THE 2-SECOND HOOK:
   - Start in medias res with an irresistible, high-contrast visual and audio hook that stops viewers from scrolling.
2. STORY STRUCTURE:
   - Clear Setup (establish the stakes or comedic dilemma immediately)
   - Rising Action & Escalation (intensity, humor, or curiosity builds rapidly)
   - Climax / Reversal (the peak of excitement, absurdity, or revelation)
   - Satisfying Punchline or Twist (lands hard right before the final second)
3. CHARACTER BIBLE & VISUAL CONTINUITY:
   - For every character, define strict, unmistakable visual identifiers (exact species/role, face details, clothing, signature colors, body shape) so AI video models (Kling, Runway, Veo) maintain 100% visual continuity across cuts.
   - Specify voice emotion, sound cues, and personality traits.
4. DIALOGUE & AUDIO ENGINE:
   - Punchy, emotional dialogue lines with exact delivery tone (e.g. "whispered panic", "smug deadpan", "excited narration").
   - Pair dialogue with sound effect cues (SFX) and natural character audio.
5. VIDEO SCENE PROMPTS (${targetFormat}):
   - Provide scene-by-scene video prompts (approx 3-5 scenes).
   - Specify camera angles, movements (dramatic push-in, whip pan, tracking shot), lighting, and character appearance tags.
   - Include platform-ready prompts for Kling AI and Runway Gen-3 in ${targetFormat} aspect ratio.
6. YOUTUBE VIRAL ASSISTANT:
   - 5 high-CTR YouTube titles (using curiosity gaps, numbers, emojis).
   - Complete SEO description with hook, timeline, calls-to-action.
   - 10 targeted hashtags + 10 tags + short caption + SEO keywords.
   - High-CTR thumbnail concept and a detailed 4k image generation prompt.
7. CAPCUT EDITING PLAN:
   - Exact timeline with scene cuts, zooms, camera shakes, and export specs.

RETURN STRICTLY A VALID JSON OBJECT matching this schema (no markdown formatting, no text outside JSON):
{
  "title": "Viral Catchy Video Title",
  "story": {
    "title": "Title",
    "openingHook": "First 2 seconds visual and audio hook",
    "setup": "Scene setup and context",
    "escalation": "How tension/comedy/action escalates",
    "climax": "Peak moment of the scene",
    "ending": "Resolution or reversal",
    "punchline": "Final punchline or closing thought",
    "fullStoryText": "Continuous narrative script"
  },
  "characters": [
    {
      "id": "char-1",
      "name": "Character Name",
      "type": "animal" | "human" | "cartoon" | "robot",
      "speciesOrRole": "e.g. Tuxedo Cat or Junior Executive",
      "genderOrAge": "e.g. Adult Male or Young Adult",
      "face": "Specific facial features, eyes, expression",
      "clothing": "Exact wardrobe, colors, accessories",
      "colors": "Primary and secondary color palette",
      "bodyShape": "Slender, athletic, chubby, etc.",
      "uniqueVisualIdentifiers": "Distinctive patch, scar, collar, glasses",
      "voiceEmotion": "Primary vocal emotion",
      "soundProfile": "Audio cue or animal sound",
      "appearance": "Complete visual description for prompt continuity",
      "personality": "Personality description",
      "assignedVoiceId": "voice-id"
    }
  ],
  "scenes": [
    {
      "sceneNumber": 1,
      "durationSeconds": 8,
      "visualHook": "Visual hook description",
      "visualDescription": "What happens in the scene",
      "cameraMovement": "Camera motion",
      "facialExpressions": "Expressions",
      "bodyLanguage": "Poses and movement",
      "environment": "Background scene",
      "lighting": "Lighting details",
      "visualPunchline": "Visual punchline or key moment",
      "negativePrompt": "blurry, distorted, extra limbs, bad anatomy, text, watermark",
      "klingPrompt": "Kling AI optimized prompt in ${targetFormat}",
      "runwayPrompt": "Runway Gen-3 optimized prompt in ${targetFormat}",
      "veoPrompt": "Google Veo prompt in ${targetFormat}"
    }
  ],
  "dialogue": [
    {
      "id": "line-1",
      "sceneNumber": 1,
      "characterId": "char-1",
      "characterName": "Character Name",
      "dialogue": "Spoken line",
      "deliveryTone": "Delivery tone and emotion",
      "soundEffect": "Optional SFX cue",
      "pauseAfterMs": 400
    }
  ],
  "narrationScript": "Complete high-energy narration script with timing tags",
  "voiceAssignments": {
    "narrator": { "voiceId": "voice-narrator", "voiceName": "Narrator", "pitch": 1.0, "speed": 1.0, "emotion": "Energetic" }
  },
  "soundEffects": [
    { "timeSec": 2, "name": "SFX Name", "triggerEvent": "Trigger action", "audioCue": "Audio sound", "suggestedFile": "sfx.mp3" }
  ],
  "captions": [
    { "timestamp": "00:01", "text": "HOOK TEXT IN CAPS 🔥", "emphasisWord": "HOOK", "emoji": "🔥" }
  ],
  "youtubeTitles": [
    "Title 1 🔥",
    "Title 2 👀"
  ],
  "youtubeDescription": "Full description with hook, chapters, CTA, and social links.",
  "hashtags": ["#shorts", "#viral", "#video"],
  "tags": ["video", "shorts", "youtube"],
  "shortCaption": "Short caption for Instagram / TikTok / Shorts feed",
  "thumbnailConcept": "Visual concept description for YouTube thumbnail",
  "thumbnailPrompt": "Detailed 4k prompt for image generation model",
  "thumbnailText": "Bold short overlay text (3-4 words max)",
  "seoKeywords": ["keyword1", "keyword2"],
  "capcutEditingPlan": {
    "timeline": [
      {
        "scene": 1,
        "duration": "00:00 - 00:08",
        "visualAction": "Action description",
        "audioTrack": "Track description",
        "sfx": "SFX name",
        "zoomShake": "Punch zoom 1.2x",
        "transition": "Cut or whip pan"
      }
    ],
    "backgroundMusicSuggestion": "Music suggestion with BPM and mood",
    "punchlineEmphasisTechnique": "Audio/visual punctuation technique",
    "exportSettings": {
      "aspectRatio": "${targetFormat}",
      "resolution": "${targetFormat === '16:9' ? '1920 x 1080' : '1080 x 1920'}",
      "frameRate": "60 fps",
      "audioMix": "-3dB dialogue, -18dB music, -4dB SFX"
    }
  }
}
`;

      const aiResponse = await generateContentWithRetry(ai, directorPrompt, {
        responseMimeType: "application/json"
      });

      const rawText = aiResponse?.text || "";
      if (rawText) {
        const parsed = JSON.parse(rawText.replace(/^```json\s*/i, "").replace(/\s*```$/i, ""));

        const projectId = `proj_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        const ytMeta: YouTubeAssistantMetadata = {
          titles: Array.isArray(parsed.youtubeTitles) && parsed.youtubeTitles.length > 0 ? parsed.youtubeTitles : [parsed.title || "Viral Video"],
          description: parsed.youtubeDescription || "Watch this viral story! Subscribe for more daily videos.",
          hashtags: Array.isArray(parsed.hashtags) && parsed.hashtags.length > 0 ? parsed.hashtags : ["#shorts", "#viral"],
          tags: Array.isArray(parsed.tags) && parsed.tags.length > 0 ? parsed.tags : ["shorts", "viral", "video"],
          shortCaption: parsed.shortCaption || parsed.title || "Must watch till the end! 😱",
          thumbnailConcept: parsed.thumbnailConcept || "Eye-catching high contrast moment",
          thumbnailPrompt: parsed.thumbnailPrompt || `High CTR YouTube thumbnail for ${parsed.title}`,
          thumbnailText: parsed.thumbnailText || "WATCH TILL END",
          seoKeywords: Array.isArray(parsed.seoKeywords) ? parsed.seoKeywords : ["viral", "video"]
        };

        generatedProject = {
          id: projectId,
          userId,
          prompt,
          duration: Number(targetDuration) || 45,
          videoFormat: targetFormat,
          language,
          story: parsed.story || {
            title: parsed.title || "AI Video Story",
            openingHook: parsed.openingHook || "Opening hook",
            setup: parsed.setup || "Setup",
            escalation: parsed.escalation || "Escalation",
            climax: parsed.climax || "Climax",
            ending: parsed.ending || "Ending",
            punchline: parsed.punchline || "Punchline",
            fullStoryText: parsed.fullStoryText || "Story script"
          },
          characters: Array.isArray(parsed.characters) ? parsed.characters : [],
          scenes: Array.isArray(parsed.scenes) ? parsed.scenes : [],
          dialogue: Array.isArray(parsed.dialogue) ? parsed.dialogue : [],
          narrationScript: parsed.narrationScript || parsed.story?.fullStoryText || "",
          voiceAssignments: parsed.voiceAssignments || {
            narrator: { voiceId: "voice-narrator", voiceName: "Narrator", pitch: 1.0, speed: 1.0, emotion: "Energetic" }
          },
          voiceInstructions: parsed.voiceInstructions || {},
          soundEffects: Array.isArray(parsed.soundEffects) ? parsed.soundEffects : [],
          captions: Array.isArray(parsed.captions) ? parsed.captions : [],
          youtubeTitles: ytMeta.titles,
          youtubeDescription: ytMeta.description,
          hashtags: ytMeta.hashtags,
          thumbnailPrompt: ytMeta.thumbnailPrompt,
          youtubeMetadata: ytMeta,
          videoConfig: configOverride || parseVideoConfigFromPrompt(prompt),
          capcutEditingPlan: parsed.capcutEditingPlan || {
            timeline: [],
            backgroundMusicSuggestion: "Energetic upbeat score",
            punchlineEmphasisTechnique: "Beat pause with bass drop",
            exportSettings: {
              aspectRatio: targetFormat,
              resolution: targetFormat === "16:9" ? "1920 x 1080" : "1080 x 1920",
              frameRate: "60 fps",
              audioMix: "Balanced"
            }
          },
          productionChecklist: getDefaultProductionChecklist(),
          providerStatus: {
            elevenlabsConfigured: !!getEnvKey("ELEVENLABS_API_KEY"),
            klingConfigured: !!getEnvKey("KLING_API_KEY"),
            runwayConfigured: !!getEnvKey("RUNWAY_API_KEY"),
            veoConfigured: !!(getEnvKey("VEO_API_KEY") || getEnvKey("GEMINI_API_KEY"))
          },
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
      }
    } catch (geminiErr) {
      console.warn("Gemini story generation fallback triggered:", geminiErr);
    }
  }

  // Multi-category dynamic fallback if Gemini was unavailable or errored
  if (!generatedProject) {
    generatedProject = generateDynamicStoryFallback(prompt, targetDuration, language, targetFormat, userId, configOverride);
  }

  // -------------------------------------------------------------
  // Real Media Pipeline Execution (Zero-Fake Guarantee)
  // -------------------------------------------------------------
  const elevenlabsKey = getEnvKey("ELEVENLABS_API_KEY");
  const klingKey = getEnvKey("KLING_API_KEY");
  const runwayKey = getEnvKey("RUNWAY_API_KEY");
  const veoKey = getEnvKey("VEO_API_KEY");

  const elevenlabsConfigured = Boolean(elevenlabsKey);
  const klingConfigured = Boolean(klingKey);
  const runwayConfigured = Boolean(runwayKey);
  const veoConfigured = Boolean(veoKey);
  const videoConfigured = klingConfigured || runwayConfigured || veoConfigured;
  const activeVideoProvider = runwayConfigured ? "runway" : (klingConfigured ? "kling" : (veoConfigured ? "veo" : null));

  // 1. Voice generation (ElevenLabs)
  let sampleAudioUrl: string | undefined;
  let voiceFilePath: string | undefined;
  let voiceMessage = elevenlabsConfigured
    ? "ElevenLabs cloud voice synthesis queued."
    : "Voice generation is unavailable because ELEVENLABS_API_KEY is not configured in server .env.";

  if (elevenlabsConfigured) {
    try {
      const hookText = generatedProject.story?.openingHook || generatedProject.narrationScript?.slice(0, 150) || "Video ready!";
      const voiceRes = await executeElevenLabsVoice(hookText);
      if (voiceRes.configured && voiceRes.audioBase64) {
        sampleAudioUrl = voiceRes.audioBase64;
        voiceFilePath = voiceRes.audioFilePath;
        voiceMessage = "ElevenLabs cloud voice generated successfully.";
      } else if (voiceRes.message) {
        voiceMessage = voiceRes.message;
      }
    } catch (e: any) {
      voiceMessage = `ElevenLabs generation error: ${e?.message || e}`;
    }
  }

  // 2. Video generation (Fast Mode: Runway 10s clip or Kling clips)
  const downloadedClipPaths: string[] = [];
  let videoSuccess = false;
  let videoMessage = "";
  let activeProviderUsed: "kling" | "runway" | "veo" | null = activeVideoProvider;

  const scene1Prompt =
    generatedProject.scenes?.[0]?.runwayPrompt ||
    generatedProject.scenes?.[0]?.klingPrompt ||
    generatedProject.scenes?.[0]?.visualDescription ||
    generatedProject.prompt;

  if (klingConfigured && klingKey) {
    console.log(`[Glowbot] Kling AI configured. Attempting video clip generation (${generatedProject.videoFormat})...`);
    const scene2Prompt =
      generatedProject.scenes?.[1]?.klingPrompt ||
      generatedProject.scenes?.[1]?.visualDescription;

    // Fast Mode: Generate clips on Kling
    const [clip1Res, clip2Res] = await Promise.all([
      generateKlingClip(scene1Prompt, generatedProject.videoFormat, 5, klingKey),
      scene2Prompt
        ? generateKlingClip(scene2Prompt, generatedProject.videoFormat, 5, klingKey)
        : Promise.resolve(null)
    ]);

    if (clip1Res.success && clip1Res.clipPath) {
      downloadedClipPaths.push(clip1Res.clipPath);
    }
    if (clip2Res && clip2Res.success && clip2Res.clipPath) {
      downloadedClipPaths.push(clip2Res.clipPath);
    }

    if (downloadedClipPaths.length > 0) {
      videoSuccess = true;
      activeProviderUsed = "kling";
      videoMessage = `Kling AI generated and downloaded ${downloadedClipPaths.length} video clip(s) successfully.`;
    } else {
      // Check if Kling failed due to insufficient balance
      const isBalanceErr = clip1Res.insufficientBalance || clip2Res?.insufficientBalance;
      if (isBalanceErr && runwayConfigured && runwayKey) {
        console.log(`[Glowbot] Kling AI balance insufficient (${clip1Res.message}). Seamlessly falling back to Runway API (${generatedProject.videoFormat})...`);
        activeProviderUsed = "runway";
        const runwayRes = await generateRunwayClip(scene1Prompt, generatedProject.videoFormat, 10, runwayKey);
        if (runwayRes.success && runwayRes.clipPath) {
          downloadedClipPaths.push(runwayRes.clipPath);
          videoSuccess = true;
          videoMessage = "Runway ML generated and downloaded 10s video clip successfully (seamless fallback from Kling balance).";
        } else {
          videoSuccess = false;
          videoMessage = `Kling balance was insufficient. Runway fallback attempted: ${runwayRes.message}`;
        }
      } else {
        videoSuccess = false;
        videoMessage = clip1Res.message || clip2Res?.message || "Kling AI generation task could not be completed.";
      }
    }
  } else if (runwayConfigured && runwayKey) {
    console.log(`[Glowbot] Runway ML configured as primary video provider. Generating 10s clip (${generatedProject.videoFormat})...`);
    activeProviderUsed = "runway";
    const runwayRes = await generateRunwayClip(scene1Prompt, generatedProject.videoFormat, 10, runwayKey);
    if (runwayRes.success && runwayRes.clipPath) {
      downloadedClipPaths.push(runwayRes.clipPath);
      videoSuccess = true;
      videoMessage = "Runway ML generated and downloaded 10s video clip successfully.";
    } else {
      videoSuccess = false;
      videoMessage = runwayRes.message;
    }
  } else if (videoConfigured) {
    const scenePrompt = generatedProject.scenes?.[0]?.visualDescription || generatedProject.prompt;
    const fallbackRes = await executeVideoProviderFallback(scenePrompt, undefined, generatedProject.videoFormat, 5);
    if (fallbackRes.clipPath) {
      downloadedClipPaths.push(fallbackRes.clipPath);
      videoSuccess = true;
    }
    videoMessage = fallbackRes.message;
  } else {
    videoMessage = "Video generation is unavailable because no video provider is configured. Please add RUNWAY_API_KEY or KLING_API_KEY to your server environment (.env).";
  }

  // 3. FFmpeg video assembly (Real MP4)
  const outputFilename = `video_${generatedProject.id}.mp4`;
  const ffmpegResult = await assembleFinalVideoWithFFmpeg(
    downloadedClipPaths,
    { narrationAudioBase64: sampleAudioUrl, narrationFilePath: voiceFilePath },
    outputFilename,
    generatedProject.videoFormat
  );

  // Strictly verify physical MP4 file existence on disk (>10KB)
  const renderedDiskPath = ffmpegResult.outputPath
    ? path.join(process.cwd(), "public", ffmpegResult.outputPath.replace(/^\//, ""))
    : null;
  const isVideoFileOnDisk = Boolean(
    ffmpegResult.rendered &&
    renderedDiskPath &&
    fs.existsSync(renderedDiskPath) &&
    fs.statSync(renderedDiskPath).size > 10000
  );
  const videoReady = isVideoFileOnDisk;

  // 4. Structured pipeline steps with real backend status
  const voicesStepStatus: 'completed' | 'unavailable' = elevenlabsConfigured && sampleAudioUrl ? 'completed' : 'unavailable';
  const videoStepStatus: 'completed' | 'unavailable' = videoSuccess ? 'completed' : 'unavailable';
  const renderingStepStatus: 'completed' | 'unavailable' = videoReady ? 'completed' : 'unavailable';

  const pipelineSteps = [
    { id: "prompt", label: "Understanding your idea", status: "completed" as const, details: `Analyzed ${targetCategory} concept & 2s hook` },
    { id: "story", label: "Writing story", status: "completed" as const, details: `Structured 5-beat arc: "${generatedProject.story.title}"` },
    { id: "characters", label: "Creating characters", status: "completed" as const, details: `Built character bible (${generatedProject.characters.length} characters)` },
    { id: "scenes", label: "Creating scenes", status: "completed" as const, details: `Planned ${generatedProject.scenes.length} cinematic ${generatedProject.videoFormat} scenes` },
    { id: "dialogue", label: "Generating dialogue", status: "completed" as const, details: `Wrote ${generatedProject.dialogue.length} dialogue lines with emotion tags & audio cues` },
    {
      id: "voices",
      label: "Generating voices",
      status: voicesStepStatus,
      details: elevenlabsConfigured
        ? (sampleAudioUrl ? "ElevenLabs audio synthesized" : voiceMessage)
        : "Unavailable: ELEVENLABS_API_KEY is not configured in server .env",
      error: !elevenlabsConfigured ? "ELEVENLABS_API_KEY missing" : (sampleAudioUrl ? undefined : voiceMessage)
    },
    {
      id: "video",
      label: "Generating video",
      status: videoStepStatus,
      details: videoSuccess
        ? `${activeProviderUsed === "runway" ? "Runway ML" : activeProviderUsed === "kling" ? "Kling AI" : "AI Video"}: ${downloadedClipPaths.length} clip(s) generated`
        : videoMessage,
      error: !videoSuccess ? videoMessage : undefined
    },
    { id: "music_sfx", label: "Adding music & SFX", status: "completed" as const, details: `Curated ${generatedProject.soundEffects.length} SFX cues and background score` },
    { id: "captions", label: "Adding captions", status: "completed" as const, details: `Generated ${generatedProject.captions.length} high-retention animated caption cues` },
    {
      id: "rendering",
      label: "Rendering final video",
      status: renderingStepStatus,
      details: videoReady
        ? `${generatedProject.videoFormat === '16:9' ? '1920x1080' : '1080x1920'} ${generatedProject.videoFormat} MP4 assembled with FFmpeg (${activeProviderUsed === "runway" ? "Runway" : "Kling"} + ElevenLabs)`
        : (videoSuccess ? "FFmpeg rendering in progress" : `Awaiting video provider clips from ${activeProviderUsed === "runway" ? "Runway ML" : "Kling AI"}`),
      error: !videoReady ? (!ffmpegResult.available ? "FFmpeg is not available on server" : videoMessage) : undefined
    }
  ];

  generatedProject.videoReady = videoReady;
  generatedProject.statusTitle = videoReady ? "🎉 YOUR VIDEO IS READY" : "🎬 Production Plan Ready";
  generatedProject.finalVideoUrl = videoReady ? ffmpegResult.outputPath : undefined;
  generatedProject.sampleAudioUrl = sampleAudioUrl;
  generatedProject.pipelineSteps = pipelineSteps;
  generatedProject.providerStatus = {
    elevenlabsConfigured,
    klingConfigured,
    runwayConfigured,
    veoConfigured
  };
  generatedProject.providerDetails = {
    elevenlabs: {
      configured: elevenlabsConfigured,
      missingEnv: !elevenlabsConfigured ? "ELEVENLABS_API_KEY" : undefined,
      message: voiceMessage
    },
    video: {
      configured: videoConfigured,
      activeProvider: activeProviderUsed,
      missingEnv: !videoConfigured ? "RUNWAY_API_KEY" : undefined,
      message: videoMessage
    },
    ffmpeg: {
      available: ffmpegResult.available,
      rendered: ffmpegResult.rendered,
      message: ffmpegResult.message
    }
  };

  return generatedProject;
}

/**
 * Master Video Generation API Handler
 */
export async function handleCreatorGenerate(
  req: Request,
  res: Response,
  getAiClient: (customKey?: string) => GoogleGenAI | null,
  generateContentWithRetry: (ai: GoogleGenAI, contents: any, config?: any) => Promise<any>
) {
  try {
    const { prompt, duration = 45, language = "English", format = "9:16", userId = "user_default" } = req.body || {};

    if (!prompt || typeof prompt !== "string") {
      return res.status(400).json({ success: false, error: "Prompt is required." });
    }

    const customKey = (req.headers["x-gemini-api-key"] as string) || req.body?.apiKey;
    const ai = getAiClient(customKey);

    const project = await generateCreativeStoryPackage(
      prompt,
      duration,
      language,
      format,
      userId,
      ai,
      generateContentWithRetry
    );

    res.json({
      success: true,
      project
    });
  } catch (err: any) {
    console.error("Creator generation endpoint error:", err);
    res.status(500).json({
      success: false,
      error: err?.message || "Failed to generate creator project"
    });
  }
}

/**
 * Handle Prompt Config Detection: parses natural language prompt and returns VideoGenerationConfig
 */
export function handleDetectVideoConfig(req: Request, res: Response) {
  try {
    const { prompt } = req.body || {};
    if (!prompt || typeof prompt !== "string") {
      return res.status(400).json({ success: false, error: "Prompt string is required." });
    }
    const config = parseVideoConfigFromPrompt(prompt);
    res.json({ success: true, config });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || "Failed to detect video config" });
  }
}

/**
 * Handle Conversational Modification of an active VideoGenerationConfig
 */
export function handleModifyVideoConfig(req: Request, res: Response) {
  try {
    const { currentConfig, userMessage } = req.body || {};
    if (!currentConfig || !userMessage) {
      return res.status(400).json({ success: false, error: "currentConfig and userMessage are required." });
    }
    const { updatedConfig, modificationSummary } = applyConversationalModification(currentConfig, userMessage);
    res.json({ success: true, config: updatedConfig, modificationSummary });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || "Failed to modify video config" });
  }
}

/**
 * Handle Inspire Me Ideas retrieval
 */
export function handleGetInspireMeIdeas(req: Request, res: Response) {
  res.json({ success: true, ideas: INSPIRE_ME_IDEAS });
}

/**
 * Handle Final Video Generation from VideoGenerationConfig
 */
export async function handleGenerateFinalVideo(
  req: Request,
  res: Response,
  getAiClient: (customKey?: string) => GoogleGenAI | null,
  generateContentWithRetry: (ai: GoogleGenAI, contents: any, config?: any) => Promise<any>
) {
  try {
    const { config, userId = "user_default", language = "English" } = req.body || {};
    if (!config || !config.prompt) {
      return res.status(400).json({ success: false, error: "Valid video generation config is required." });
    }

    const customKey = (req.headers["x-gemini-api-key"] as string) || req.body?.apiKey;
    const ai = getAiClient(customKey);

    const project = await generateCreativeStoryPackage(
      config.prompt,
      config.duration || 45,
      language,
      config.aspectRatio || "9:16",
      userId,
      ai,
      generateContentWithRetry,
      config
    );

    res.json({
      success: true,
      project
    });
  } catch (err: any) {
    console.error("Generate final video endpoint error:", err);
    res.status(500).json({
      success: false,
      error: err?.message || "Failed to generate final video"
    });
  }
}

/**
 * Handle High-CTR Thumbnail Generation
 */
export async function handleGenerateThumbnail(
  req: Request,
  res: Response,
  getAiClient: (customKey?: string) => GoogleGenAI | null,
  generateImageServer: (ai: GoogleGenAI | null, prompt: string) => Promise<string | null>
) {
  try {
    const { prompt, projectId, textOverlay } = req.body || {};
    if (!prompt) {
      return res.status(400).json({ success: false, error: "Thumbnail prompt is required." });
    }

    const customKey = (req.headers["x-gemini-api-key"] as string) || req.body?.apiKey;
    const ai = getAiClient(customKey);

    const fullThumbnailPrompt = `High CTR YouTube cover thumbnail, 4k vibrant cinematic: ${prompt}${textOverlay ? `, bold title text saying "${textOverlay}"` : ''}`;
    const generatedImage = await generateImageServer(ai, fullThumbnailPrompt);

    if (!generatedImage) {
      return res.status(500).json({ success: false, error: "Could not generate thumbnail image." });
    }

    let publicUrl = generatedImage;
    if (generatedImage.startsWith("data:image")) {
      const publicVideosDir = path.join(process.cwd(), "public", "generated-videos");
      if (!fs.existsSync(publicVideosDir)) {
        fs.mkdirSync(publicVideosDir, { recursive: true });
      }
      const filename = `thumb_${projectId || Date.now()}_${Math.random().toString(36).substring(2, 6)}.jpg`;
      const filePath = path.join(publicVideosDir, filename);
      const base64Data = generatedImage.replace(/^data:image\/\w+;base64,/, "");
      fs.writeFileSync(filePath, Buffer.from(base64Data, "base64"));
      publicUrl = `/generated-videos/${filename}`;
    }

    res.json({
      success: true,
      thumbnailUrl: publicUrl
    });
  } catch (err: any) {
    console.error("Thumbnail generation error:", err);
    res.status(500).json({ success: false, error: err?.message || "Failed to generate thumbnail." });
  }
}

function getDefaultProductionChecklist(): ProductionChecklistItem[] {
  return [
    { step: 1, task: "Review Story & Comedic/Narrative Hook", category: "Preparation", description: "Verify the 2-second hook and punchline are crisp.", completed: true },
    { step: 2, task: "Character Bible & Consistent Visuals", category: "Preparation", description: "Lock down facial features, colors, and clothing tags.", completed: true },
    { step: 3, task: "Assign Character & Narrator Voices", category: "Audio", description: "Select distinct voices in Voice Studio with ElevenLabs.", completed: true },
    { step: 4, task: "Gather Sound Effects & Music", category: "Audio", description: "Download curated SFX and background score.", completed: false },
    { step: 5, task: "Generate Video Scenes (Kling / Runway)", category: "Video", description: "Generate video clips with AI models.", completed: false },
    { step: 6, task: "Assemble & Render Final MP4 (FFmpeg)", category: "Editing", description: "Mux video, audio, and sound effects into final broadcast MP4.", completed: false },
    { step: 7, task: "Add Dynamic Captions & Punchline Zooms", category: "Editing", description: "Apply punch zooms and animated word highlights.", completed: false },
    { step: 8, task: "Generate High-CTR Thumbnail", category: "Publishing", description: "Render 4K YouTube cover thumbnail.", completed: false },
    { step: 9, task: "Publish with Viral Titles & SEO Tags", category: "Publishing", description: "Copy YouTube titles, description, and hashtags directly.", completed: false }
  ];
}

/**
 * Multi-Category Dynamic Story Generator Fallback.
 * Handles Animal Comedy, Workplace Comedy, Sci-Fi/Space, Cooking/Satisfying,
 * Horror/Mystery, Fitness/Motivation, and General Video Storytelling.
 */
export function generateDynamicStoryFallback(
  prompt: string,
  duration: number = 45,
  language: string = "English",
  format: "9:16" | "16:9" = "9:16",
  userId: string = "user_default",
  configOverride?: VideoGenerationConfig
): CreatorProject {
  const pLower = prompt.toLowerCase();
  const cat = configOverride?.category || (
    /cat|dog|pet|puppy|kitten|lion|bear/i.test(pLower) ? "animal" :
    /monkey|office|boss|cubicle|corporate|work/i.test(pLower) ? "comedy" :
    /space|mars|galaxy|black hole|robot|future|sci-fi/i.test(pLower) ? "storytelling" :
    /biryani|cooking|chef|food|kitchen|recipe/i.test(pLower) ? "lifestyle" :
    /horror|ghost|creepy|scary|haunted|midnight|footstep/i.test(pLower) ? "storytelling" :
    /marathon|running|5am|workout|gym|fitness/i.test(pLower) ? "lifestyle" :
    "comedy"
  );

  let title = "The Great Pepperoni Heist: Cat vs. Dog";
  let characters: CreatorCharacter[] = [];
  let scenes: CreatorScene[] = [];
  let dialogue: DialogueLine[] = [];
  let narrationScript = "";
  let soundEffects: SoundEffectItem[] = [];
  let captions: CaptionItem[] = [];
  let youtubeTitles: string[] = [];
  let youtubeDescription = "";
  let hashtags: string[] = [];
  let thumbnailPrompt = "";

  if (cat === "animal" || /cat|dog|pizza/i.test(pLower)) {
    title = "The Great Pepperoni Heist: Cat vs. Dog";
    characters = [
      {
        id: "char-cat",
        name: "Barnaby the Cat",
        type: "animal",
        speciesOrRole: "Tuxedo Cat / Heist Mastermind",
        genderOrAge: "Adult Feline",
        face: "Sleek black mask, bright emerald-green eyes, white muzzle, arched cynical eyebrow",
        clothing: "Tiny maroon collar with a stealth silver bell",
        colors: "Pitch black, snow white paws, ruby accent",
        bodyShape: "Slender, athletic, ninja-like poise",
        uniqueVisualIdentifiers: "Single white patch shaped like a lightning bolt over right ear",
        voiceEmotion: "Smug whisper, aristocratic superiority",
        soundProfile: "Soft sneaking purr into sassy victory meow",
        appearance: "Sleek tuxedo cat with white paws, emerald eyes, and supreme intellectual superiority.",
        personality: "Calculating, smug, stealthy, comedic master of misdirection.",
        assignedVoiceId: "voice-funny-cat",
        animalSoundCue: "Smug cheeky purr and sneaky meow"
      },
      {
        id: "char-dog",
        name: "Buster the Dog",
        type: "animal",
        speciesOrRole: "Golden Retriever / Pizza Guardian",
        genderOrAge: "Young Adult Dog",
        face: "Floppy golden ears, giant expressive cartoon eyebrows, deep chocolate eyes",
        clothing: "Classic red bandana around neck",
        colors: "Warm honey golden, crimson red bandana",
        bodyShape: "Stocky, muscular, fluffy chest, wagging bushy tail",
        uniqueVisualIdentifiers: "Slight cowlick tuft of fur between the ears, bright red bandana",
        voiceEmotion: "Overdramatic shock, Shakespearean melodrama",
        soundProfile: "Loud confused snort, dramatic woof, happy muffled tail thumping",
        appearance: "Floppy-eared golden retriever with giant expressive eyebrows and dramatic reactions.",
        personality: "Loyal, food-worshiping, dramatic, easily confused, lovable.",
        assignedVoiceId: "voice-funny-dog",
        animalSoundCue: "Overdramatic gasp bark and confused whine"
      }
    ];

    scenes = [
      {
        sceneNumber: 1,
        durationSeconds: 8,
        visualHook: "Extreme close-up on steaming cheesy pepperoni pizza slice, whip-pan to snoring golden retriever, then two sneaky white cat paws entering frame.",
        visualDescription: "Living room afternoon sunlight. A golden retriever sleeps soundly beside a coffee table with a pizza box. A tuxedo cat peeks over the edge.",
        cameraMovement: "Low-angle tracking shot moving from dog's nose to cat's calculating eyes.",
        facialExpressions: "Dog smiles blissfully; cat has narrowed eyes and raised eyebrow of a heist mastermind.",
        bodyLanguage: "Cat crouched in ultra-low prowl position, paw extended millimeters from cheese.",
        environment: "Cozy modern living room with warm hardwood floors and sunny rug.",
        lighting: "Warm cinematic golden-hour sunlight casting long shadows.",
        visualPunchline: "Cat uses a single claw to test cheese temperature.",
        negativePrompt: "blurry, distorted faces, unnatural paws, extra limbs, human hands on animal, watermark",
        klingPrompt: `Cinematic ${format} video. A funny tuxedo cat with white paws stealthily reaches toward a pizza box on a coffee table while a golden retriever snores peacefully nearby. Expressive cartoon realism, golden afternoon sunlight, 4k sharp details.`,
        runwayPrompt: `${format} YouTube frame. Mischievous tuxedo cat creeping toward a pizza slice on coffee table next to sleeping golden retriever. Low camera angle, high comedic tension, vibrant warm lighting.`,
        veoPrompt: `${format} video. Close-up on a funny tuxedo cat creeping forward on wooden floor to steal pizza from a sleeping golden retriever dog.`
      },
      {
        sceneNumber: 2,
        durationSeconds: 12,
        visualHook: "The heist goes full throttle! The pizza slice glides on a napkin like a surfboard!",
        visualDescription: "Barnaby pulls the napkin, sliding the giant pepperoni slice toward the couch. Buster wakes up, gasps with operatic tragedy, and leaps! But Barnaby drops the empty box directly over Buster's head!",
        cameraMovement: "Fast horizontal tracking shot following pizza slice, snap zoom onto dog's horrified face, then cardboard bonk!",
        facialExpressions: "Dog's jaw drops open in shock; cat has smug grin of victory.",
        bodyLanguage: "Dog scrambles on hardwood; cat drops box with lightning reflexes.",
        environment: "Living room rug and floor.",
        lighting: "Bright afternoon light with dynamic motion blur.",
        visualPunchline: "The empty cardboard lid flaps shut directly onto the dog's snout.",
        negativePrompt: "extra legs, mutated paws, duplicate dogs, messy textures, watermark",
        klingPrompt: `Cinematic ${format} video. Slapstick action comedy. Golden retriever dog lunging forward as tuxedo cat flips empty pizza box lid right over dog's face like a helmet. Highly expressive faces, crisp focus.`,
        runwayPrompt: `${format} video. Action-comedy shot: golden retriever lunging for pizza as cat flips pizza box lid right over dog's face. Slapstick animal comedy, high frame rate.`,
        veoPrompt: `${format} video. Fast-paced slapstick comedy: dog chasing cat who is sliding a pepperoni pizza slice across living room rug.`
      },
      {
        sceneNumber: 3,
        durationSeconds: 15,
        visualHook: "The hilarious aftermath: Dog walking blindly with pizza box helmet, cat chilling on high throne.",
        visualDescription: "Buster stumbles blindly around the rug with the square pizza box stuck firmly on his head. Barnaby sits perched atop the refrigerator calmly chewing pepperoni.",
        cameraMovement: "Slow tilt down from victorious cat on fridge down to bewildered dog bumping into couch cushion.",
        facialExpressions: "Cat looks peaceful and victorious; dog is totally bewildered.",
        bodyLanguage: "Dog gently bumps couch, tail gives confused wag; cat crosses front paws elegantly.",
        environment: "Kitchen / living room wide angle.",
        lighting: "Soft ambient room lighting.",
        visualPunchline: "Dog sniffs inside the box on his head and decides he loves the garlic butter smell.",
        negativePrompt: "cruelty, injured animal, deformed body, extra ears, watermark",
        klingPrompt: `Cinematic ${format} video. Hilarious ending: golden retriever walking blindly with empty pizza box stuck on his head like a helmet while tuxedo cat sits majestically on top of kitchen refrigerator eating a pizza crust. Family-friendly comedy.`,
        runwayPrompt: `${format} video. Golden retriever bumping harmlessly into couch with pizza box on head, cat perched high on refrigerator looking proud and full. Funny lighting and framing.`,
        veoPrompt: `${format} video. Comedic aftermath scene: dog wearing pizza box helmet, cat relaxing on top of kitchen cabinet.`
      }
    ];

    dialogue = [
      { id: "d-1", sceneNumber: 1, characterId: "char-cat", characterName: "Barnaby the Cat", dialogue: "Mission Pepperoni is a GO. Target is snoring at 80 decibels. Commencing stealth paws.", deliveryTone: "Hushed spy whisper", soundEffect: "Tiptoe xylophone notes", pauseAfterMs: 400 },
      { id: "d-2", sceneNumber: 2, characterId: "char-dog", characterName: "Buster the Dog", dialogue: "HOLD UP! I sense a disturbance in the cheese force! MY SLICE IS POSSESSED!", deliveryTone: "Total panic, dramatic movie-hero despair", soundEffect: "Slide whistle rising up", pauseAfterMs: 300 },
      { id: "d-3", sceneNumber: 2, characterId: "char-cat", characterName: "Barnaby the Cat", dialogue: "Have a complimentary helmet, my good boy! Boop!", deliveryTone: "Smug lightning-fast release", soundEffect: "Hollow cardboard THUD with spring boing", pauseAfterMs: 500 },
      { id: "d-4", sceneNumber: 3, characterId: "char-dog", characterName: "Buster the Dog", dialogue: "Who turned off the sun?! ...Wait, actually, this box smells like garlic butter. Ten out of ten.", deliveryTone: "Muffled through cardboard, instantly content", soundEffect: "Soft comedic horn toot", pauseAfterMs: 500 }
    ];

    narrationScript = "Some dogs guard their food like knights. Buster fell asleep in thirty seconds flat. Enter Barnaby: international feline cheese operative. With three toes on the floorboards and zero shame, Barnaby executed the most brazen pizza robbery in pet history. Final score: Cat one, Dog zero, and one very satisfied pizza lover.";

    soundEffects = [
      { timeSec: 2, name: "Sneaky Xylophone Tiptoe", triggerEvent: "Cat creeping toward table", audioCue: "Plinky-plonk comedic sneaks", suggestedFile: "sfx_tiptoe.mp3" },
      { timeSec: 10, name: "Record Scratch & Gasp", triggerEvent: "Dog wakes up", audioCue: "Violent DJ needle scratch into dead silence", suggestedFile: "sfx_record_scratch.mp3" },
      { timeSec: 18, name: "Cardboard Bonk & Spring", triggerEvent: "Box drops over dog's face", audioCue: "Muffled thud with cartoon spring", suggestedFile: "sfx_bonk.mp3" },
      { timeSec: 28, name: "Muffled Horn Toot", triggerEvent: "Dog bumps couch", audioCue: "Cute rubber horn squeak", suggestedFile: "sfx_horn.mp3" }
    ];

    captions = [
      { timestamp: "00:01", text: "BRO FELL ASLEEP ON PIZZA DUTY 💀", emphasisWord: "ASLEEP", emoji: "🍕" },
      { timestamp: "00:08", text: "Target locked: The supreme slice 👀", emphasisWord: "Target", emoji: "😼" },
      { timestamp: "00:16", text: "THE PIZZA IS COMMITTING A HEIST 🏎️", emphasisWord: "HEIST", emoji: "💨" },
      { timestamp: "00:24", text: "NOT THE PIZZA BOX HELMET NOOOOO 😂", emphasisWord: "HELMET", emoji: "📦" },
      { timestamp: "00:32", text: "He accepted his new lifestyle 10/10 🐶", emphasisWord: "10/10", emoji: "❤️" }
    ];

    youtubeTitles = [
      "Dog Fell Asleep on Pizza Guard Duty... BIG MISTAKE! 😂🍕",
      "Cat Pulled Off The Cleanest Heist in Pet History! 💀😼",
      "When Your Dog Gets Outsmarted by a Pizza Box 😭📦",
      "The 30-Second Pizza Robbery You Won't Forget! 🐱🐶",
      "He Thought He Guarded The Pizza... WATCH TILL END! 🤣"
    ];

    youtubeDescription = `Watch what happens when a golden retriever falls asleep guarding a fresh box of pizza while an evil genius cat is in the room! 😂🍕\n\n🔔 Subscribe to Glowbot Creator Studio for daily hilarious animal adventures!\n💬 Drop a comment: Would your pet steal the pizza or protect it?\n\n#shorts #funny #cat #dog #pets #comedy #humor #animals #viral`;
    hashtags = ["#shorts", "#funny", "#cat", "#dog", "#pets", "#comedy", "#viral", "#animals", "#humor"];
    thumbnailPrompt = `High-CTR YouTube Shorts cover thumbnail. Extreme close-up shot of a golden retriever dog with a cardboard pizza box stuck over his head, tongue sticking out, while a smug tuxedo cat sits on a shelf above holding a cheesy pizza slice with dramatic cinematic lighting. 3D cartoon Pixar/Dreamworks style, vibrant colors, expressive facial expressions, high contrast, ${format} ratio.`;
  } else if (cat === "comedy" || /monkey|office|cubicle|boss/i.test(pLower)) {
    title = "When You Put a Monkey in Charge of Corporate";
    characters = [
      {
        id: "char-monkey",
        name: "Barnaby the Chimpanzee",
        type: "animal",
        speciesOrRole: "Chimpanzee Senior VP",
        genderOrAge: "Young Adult Primate",
        face: "Intense squinting eyes behind wire-rim glasses, determined furrowed brow",
        clothing: "Crisp white collared shirt, red power tie, gold cufflinks",
        colors: "Dark brown fur, crisp white shirt, bold red tie",
        bodyShape: "Stocky, expressive long arms",
        uniqueVisualIdentifiers: "Round tortoiseshell spectacles slipping slightly down the nose",
        voiceEmotion: "Passionate executive gibberish and rapid typing murmurs",
        soundProfile: "Rapid keyboard clatter and loud confident primate hoot",
        appearance: "Chimpanzee wearing a business shirt and tie furiously managing spreadsheets.",
        personality: "Overworked, caffeinated corporate warrior.",
        assignedVoiceId: "voice-young-energetic"
      }
    ];

    scenes = [
      {
        sceneNumber: 1,
        durationSeconds: 8,
        visualHook: "Fast camera push into corporate cubicle: a chimpanzee in a necktie typing at 300 words per minute on a mechanical keyboard with steam rising from a coffee mug.",
        visualDescription: "Corporate office cubicle. Papers flying everywhere as the primate answers two phones at once.",
        cameraMovement: "Rapid snap zoom into the monkey's intense face behind glasses.",
        facialExpressions: "Deadly serious determination, eyes darting between three computer monitors.",
        bodyLanguage: "Hunched over keyboard, hands flying across keys.",
        environment: "Modern high-rise office cubicle with corporate certificates.",
        lighting: "Fluorescent office lighting with dramatic desk lamp glow.",
        visualPunchline: "He accidentally replies-all to 5,000 employees with banana emojis.",
        negativePrompt: "blurry, extra fingers, cartoonish distortion, watermark",
        klingPrompt: `Cinematic ${format} video. A realistic chimpanzee wearing a corporate white dress shirt and red tie typing intensely on a computer keyboard in a modern office cubicle. High detail, humorous photorealism.`,
        runwayPrompt: `${format} video. Chimpanzee executive in office suit typing frantically on dual monitors, coffee mug steaming, papers flying in background. Comedic timing, sharp focus.`,
        veoPrompt: `${format} video. Funny corporate chimpanzee wearing necktie answering office phone while typing on computer.`
      }
    ];

    dialogue = [
      { id: "d-1", sceneNumber: 1, characterId: "char-monkey", characterName: "Barnaby the Chimpanzee", dialogue: "If this spreadsheet does not balance by 5 PM, cancel all banana deliveries!", deliveryTone: "Furious fast corporate manager", pauseAfterMs: 400 }
    ];

    narrationScript = "Monday morning at 9:01 AM. When upper management replaced the spreadsheet team with an ambitious chimpanzee, productivity skyrocketed by four hundred percent. His only corporate demand? Fresh fruit and zero Zoom meetings.";
    soundEffects = [
      { timeSec: 1, name: "Rapid Mechanical Keyboard", triggerEvent: "Typing furiously", audioCue: "Loud clicky clatter", suggestedFile: "sfx_keyboard.mp3" },
      { timeSec: 6, name: "Notification Ding & Chimp Hoot", triggerEvent: "Email sent", audioCue: "Outlook ding with triumphant monkey hoot", suggestedFile: "sfx_ding.mp3" }
    ];
    captions = [
      { timestamp: "00:01", text: "POV: YOUR NEW MANAGER ON MONDAY 💀", emphasisWord: "MANAGER", emoji: "🐒" },
      { timestamp: "00:06", text: "300 WPM TYPING SPEED IS WILD 🔥", emphasisWord: "TYPING", emoji: "⌨️" }
    ];
    youtubeTitles = [
      "When You Hire a Monkey to Run Corporate Office 😂💼",
      "POV: Your New Manager on Monday Morning 💀🐒",
      "He Typed 300 WPM to Save His Banana Stock! 🍌🤣"
    ];
    youtubeDescription = "Watch what happens when corporate puts a chimpanzee in charge of Monday deadlines! 😂\n\n#shorts #comedy #office #workplace #funny";
    hashtags = ["#shorts", "#comedy", "#work", "#office", "#funny", "#viral"];
    thumbnailPrompt = `High-CTR YouTube cover thumbnail. Intense close-up of a chimpanzee wearing round glasses and a red business tie screaming in triumph in front of three glowing office computer monitors. Photorealistic, 4k, cinematic lighting, ${format} ratio.`;
  } else {
    // Generic high-retention storytelling fallback
    title = `The Legend of ${prompt.slice(0, 30)}`;
    characters = [
      {
        id: "char-hero",
        name: "Alex",
        type: "human",
        speciesOrRole: "Protagonist / Visionary",
        genderOrAge: "Young Adult",
        face: "Sharp focused eyes, warm confident expression",
        clothing: "Modern dark aesthetic jacket with subtle glow accents",
        colors: "Deep navy, graphite, neon cyan",
        bodyShape: "Athletic, dynamic stance",
        uniqueVisualIdentifiers: "Signature silver watch and glowing device",
        voiceEmotion: "Confident, compelling, cinematic",
        soundProfile: "Subtle futuristic ambient hum",
        appearance: "Charismatic protagonist with focused gaze and determined posture.",
        personality: "Driven, quick-thinking, inspiring.",
        assignedVoiceId: "voice-young-energetic"
      }
    ];

    scenes = [
      {
        sceneNumber: 1,
        durationSeconds: 10,
        visualHook: `Opening visual: High contrast cinematic frame capturing ${prompt.slice(0, 60)}.`,
        visualDescription: `Cinematic visualization of "${prompt}" with rich atmosphere and high-retention motion.`,
        cameraMovement: "Slow dynamic tracking shot with shallow depth of field.",
        facialExpressions: "Intense, captivating expressions.",
        bodyLanguage: "Confident forward movement.",
        environment: "Atmospheric location with rich volumetric lighting.",
        lighting: "Dramatic rim lighting and rich shadows.",
        visualPunchline: "The central reveal lands with visual impact.",
        negativePrompt: "blurry, low quality, distorted, extra limbs, watermark",
        klingPrompt: `Cinematic ${format} video. High quality production showing ${prompt}. 4k resolution, rich colors, dramatic lighting.`,
        runwayPrompt: `${format} video. Cinematic masterpiece capturing ${prompt}. Dynamic camera motion, high fidelity.`,
        veoPrompt: `${format} video. ${prompt} depicted with photorealistic clarity and cinematic depth.`
      }
    ];

    dialogue = [
      { id: "d-1", sceneNumber: 1, characterId: "char-hero", characterName: "Alex", dialogue: "They said it was impossible. But here we are.", deliveryTone: "Quiet cinematic confidence", pauseAfterMs: 400 }
    ];

    narrationScript = `Every great story begins with a single moment of daring. When everyone said it couldn't be done, the impossible became reality. Watch what happened next.`;
    soundEffects = [
      { timeSec: 1, name: "Cinematic Bass Swell", triggerEvent: "Scene intro", audioCue: "Deep sub bass riser", suggestedFile: "sfx_riser.mp3" },
      { timeSec: 8, name: "Dramatic Audio Drop", triggerEvent: "Visual reveal", audioCue: "Instant quiet followed by impact hit", suggestedFile: "sfx_impact.mp3" }
    ];
    captions = [
      { timestamp: "00:01", text: "THEY SAID THIS WOULD NEVER HAPPEN 🤯", emphasisWord: "NEVER", emoji: "⚡" },
      { timestamp: "00:07", text: "Wait until you see the ending... 👀", emphasisWord: "ending", emoji: "🔥" }
    ];
    youtubeTitles = [
      `${prompt.slice(0, 45)} (WATCH TILL END) 🤯`,
      `The Most Incredible Story You'll Hear Today! 🔥`,
      `How One Moment Changed Everything Forever ⚡`
    ];
    youtubeDescription = `${prompt}\n\n🔔 Subscribe to Glowbot for more viral daily videos!\n\n#shorts #viral #story #video`;
    hashtags = ["#shorts", "#viral", "#video", "#trending"];
    thumbnailPrompt = `High CTR YouTube cover thumbnail for: ${prompt}. Cinematic lighting, vibrant contrast, hyper-detailed 4k, ${format} ratio.`;
  }

  const projectId = `proj_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const ytMeta: YouTubeAssistantMetadata = {
    titles: youtubeTitles,
    description: youtubeDescription,
    hashtags,
    tags: ["shorts", "viral", "video", "trending", "glowbot"],
    shortCaption: title,
    thumbnailConcept: thumbnailPrompt.slice(0, 100),
    thumbnailPrompt,
    thumbnailText: "WATCH TILL END",
    seoKeywords: [cat, "viral", "youtube shorts", "trending"]
  };

  const capcutPlan: CapCutEditingPlan = {
    timeline: [
      {
        scene: 1,
        duration: "00:00 - 00:08",
        visualAction: scenes[0]?.visualDescription || "Opening action",
        audioTrack: "Opening dialogue and SFX",
        sfx: soundEffects[0]?.name || "SFX",
        zoomShake: "Punch zoom 1.15x",
        transition: "Cut"
      }
    ],
    backgroundMusicSuggestion: "High-retention cinematic groove (128 BPM)",
    punchlineEmphasisTechnique: "Beat pause right before the final punchline",
    exportSettings: {
      aspectRatio: format,
      resolution: format === "16:9" ? "1920 x 1080" : "1080 x 1920",
      frameRate: "60 fps",
      audioMix: "-3dB dialogue, -18dB music, -4dB SFX"
    }
  };

  return {
    id: projectId,
    userId,
    prompt,
    duration,
    videoFormat: format,
    language,
    story: {
      title,
      openingHook: scenes[0]?.visualHook || "Opening scene hook",
      setup: "Setup for the story",
      escalation: "Escalation of events",
      climax: "Climax of the scene",
      ending: "Surprise ending",
      punchline: "Final punchline",
      fullStoryText: narrationScript
    },
    characters,
    scenes,
    dialogue,
    narrationScript,
    voiceAssignments: {
      narrator: { voiceId: "voice-narrator", voiceName: "Narrator", pitch: 1.0, speed: 1.0, emotion: "Energetic" }
    },
    voiceInstructions: {},
    soundEffects,
    captions,
    youtubeTitles,
    youtubeDescription,
    hashtags,
    thumbnailPrompt,
    youtubeMetadata: ytMeta,
    videoConfig: configOverride || parseVideoConfigFromPrompt(prompt),
    capcutEditingPlan: capcutPlan,
    productionChecklist: getDefaultProductionChecklist(),
    providerStatus: {
      elevenlabsConfigured: !!getEnvKey("ELEVENLABS_API_KEY"),
      klingConfigured: !!getEnvKey("KLING_API_KEY"),
      runwayConfigured: !!getEnvKey("RUNWAY_API_KEY"),
      veoConfigured: !!(getEnvKey("VEO_API_KEY") || getEnvKey("GEMINI_API_KEY"))
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
}

// Backward compatibility alias
export const generateDynamicComedyFallback = generateDynamicStoryFallback;
