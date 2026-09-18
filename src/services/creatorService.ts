import {
  CreatorGenerateRequest,
  CreatorGenerateResponse,
  CreatorProject,
  ElevenLabsGenerateRequest,
  ElevenLabsGenerateResponse,
  ProvidersStatusResponse,
  VideoGenerationConfig
} from '../types';

export async function fetchProvidersStatus(): Promise<ProvidersStatusResponse> {
  try {
    const res = await fetch('/api/creator/providers/status');
    if (!res.ok) throw new Error('Failed to fetch provider status');
    return await res.json();
  } catch (err) {
    console.warn('Providers status fetch fallback:', err);
    return {
      elevenlabs: false,
      kling: false,
      runway: false,
      veo: false,
      gemini: true
    };
  }
}

export async function generateCreatorProject(
  payload: CreatorGenerateRequest,
  customGeminiKey?: string
): Promise<CreatorProject> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json'
  };
  if (customGeminiKey) {
    headers['x-gemini-api-key'] = customGeminiKey;
  }

  const response = await fetch('/api/creator/generate', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.error || 'Failed to generate creator project.');
  }

  const data: CreatorGenerateResponse = await response.json();
  if (!data.success || !data.project) {
    throw new Error(data.message || 'Generation failed to return project.');
  }

  return data.project;
}

export async function generateElevenLabsVoice(
  payload: ElevenLabsGenerateRequest,
  customElevenLabsKey?: string
): Promise<ElevenLabsGenerateResponse> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json'
  };
  if (customElevenLabsKey) {
    headers['x-elevenlabs-api-key'] = customElevenLabsKey;
  }

  const response = await fetch('/api/creator/generate-voice', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    return {
      success: false,
      configured: false,
      message: errData.message || `Voice generation request failed (${response.status})`
    };
  }

  return await response.json();
}

export async function triggerVideoProvider(
  provider: 'kling' | 'runway' | 'veo',
  prompt: string,
  duration: number = 5
): Promise<{ success: boolean; configured: boolean; message: string }> {
  try {
    const response = await fetch('/api/creator/video-generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ provider, prompt, duration, aspectRatio: '9:16' })
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      return { success: false, configured: false, message: err.message || 'Video request failed' };
    }

    return await response.json();
  } catch (err: any) {
    return { success: false, configured: false, message: err?.message || 'Video provider error' };
  }
}

/**
 * Detects optimal VideoGenerationConfig from a natural language prompt
 */
export async function detectVideoConfig(prompt: string): Promise<VideoGenerationConfig> {
  const res = await fetch('/api/creator/detect-config', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to detect video config');
  }
  const data = await res.json();
  return data.config;
}

/**
 * Applies conversational modifications to an active VideoGenerationConfig
 */
export async function modifyVideoConfig(
  currentConfig: VideoGenerationConfig,
  userMessage: string
): Promise<{ config: VideoGenerationConfig; modificationSummary?: string }> {
  const res = await fetch('/api/creator/modify-config', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ currentConfig, userMessage })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to modify video config');
  }
  return await res.json();
}

/**
 * Executes full video generation from VideoGenerationConfig
 */
export async function generateFinalVideo(
  config: VideoGenerationConfig,
  userId: string = 'user_default',
  language: string = 'English',
  customKey?: string
): Promise<CreatorProject> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json'
  };
  if (customKey) {
    headers['x-gemini-api-key'] = customKey;
  }

  const res = await fetch('/api/creator/generate-final', {
    method: 'POST',
    headers,
    body: JSON.stringify({ config, userId, language })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to generate final video');
  }
  const data = await res.json();
  if (!data.success || !data.project) {
    throw new Error(data.error || 'Failed to generate video project');
  }
  return data.project;
}

/**
 * Generates a 4K viral YouTube thumbnail for the project
 */
export async function generateThumbnail(
  prompt: string,
  projectId?: string,
  textOverlay?: string,
  customKey?: string
): Promise<string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json'
  };
  if (customKey) {
    headers['x-gemini-api-key'] = customKey;
  }

  const res = await fetch('/api/creator/generate-thumbnail', {
    method: 'POST',
    headers,
    body: JSON.stringify({ prompt, projectId, textOverlay })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to generate thumbnail');
  }
  const data = await res.json();
  if (!data.success || !data.thumbnailUrl) {
    throw new Error(data.error || 'Thumbnail generation failed');
  }
  return data.thumbnailUrl;
}

/**
 * Retrieves the 10 professional category ideas
 */
export async function getInspireMeIdeas(): Promise<any[]> {
  const res = await fetch('/api/creator/inspire-ideas');
  if (!res.ok) {
    return [];
  }
  const data = await res.json();
  return data.ideas || [];
}
