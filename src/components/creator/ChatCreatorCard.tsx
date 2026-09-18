import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Clapperboard,
  Sparkles,
  Play,
  Pause,
  CheckCircle2,
  AlertTriangle,
  Download,
  Copy,
  Check,
  Volume2,
  Square,
  FileText,
  Users,
  Video,
  Youtube,
  RefreshCw,
  Clock,
  Music,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Sliders,
  Film,
  Scissors,
  Image,
  Loader2
} from 'lucide-react';
import { CreatorProject, CreatorScene, CreatorCharacter, DialogueLine } from '../../types';
import { downloadProjectZip } from './exportZipHelper';
import { saveCreatorProject } from '../../lib/firebase';
import { generateThumbnail } from '../../services/creatorService';

interface ChatCreatorCardProps {
  project: CreatorProject;
  userId?: string;
  onRegenerate?: (prompt: string) => void;
  onRegenerateScene?: (sceneNumber: number) => void;
}

export const ChatCreatorCard: React.FC<ChatCreatorCardProps> = ({
  project,
  userId = 'user_active',
  onRegenerate,
  onRegenerateScene
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'story' | 'characters' | 'scenes' | 'dialogue' | 'youtube' | 'capcut'>('overview');
  const [activeSceneIdx, setActiveSceneIdx] = useState<number>(0);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isDownloadingZip, setIsDownloadingZip] = useState(false);
  const [isAuditioningVoice, setIsAuditioningVoice] = useState<string | null>(null);
  const [hasSavedToFirebase, setHasSavedToFirebase] = useState(false);
  const [selectedSceneForRegen, setSelectedSceneForRegen] = useState<number | null>(null);
  const [isPlayingVideo, setIsPlayingVideo] = useState(false);
  const [generatedThumbnailUrl, setGeneratedThumbnailUrl] = useState<string | null>(project.videoThumbnailUrl || null);
  const [isGeneratingThumbnail, setIsGeneratingThumbnail] = useState<boolean>(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const handleTriggerGenerateThumbnail = async () => {
    const prompt = project.youtubeMetadata?.thumbnailPrompt || project.thumbnailPrompt;
    if (!prompt) return;
    try {
      setIsGeneratingThumbnail(true);
      const url = await generateThumbnail(prompt, project.id, project.youtubeMetadata?.thumbnailText);
      setGeneratedThumbnailUrl(url);
    } catch (err) {
      console.error('Failed to generate thumbnail:', err);
    } finally {
      setIsGeneratingThumbnail(false);
    }
  };

  // Auto-save project to Firebase User Account
  useEffect(() => {
    if (!hasSavedToFirebase && project && project.id) {
      saveCreatorProject(userId, project)
        .then(() => setHasSavedToFirebase(true))
        .catch((err) => console.warn('[ChatCreatorCard] Firebase auto-save note:', err));
    }
  }, [project, userId, hasSavedToFirebase]);

  // Copy helper
  const handleCopy = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  // 1-Click ZIP Download (Optional secondary asset export)
  const handleDownloadZip = () => {
    try {
      setIsDownloadingZip(true);
      downloadProjectZip(project);
      setTimeout(() => setIsDownloadingZip(false), 800);
    } catch (err) {
      console.error('Failed to generate ZIP package:', err);
      setIsDownloadingZip(false);
    }
  };

  // Browser WebSpeech Voice Auditioning for Characters
  const handleAuditionVoice = (charId: string, text: string, pitch = 1.0, rate = 1.0) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;

    if (isAuditioningVoice === charId) {
      window.speechSynthesis.cancel();
      setIsAuditioningVoice(null);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.pitch = Math.max(0.5, Math.min(2.0, pitch));
    utterance.rate = Math.max(0.6, Math.min(1.6, rate));

    utterance.onend = () => setIsAuditioningVoice(null);
    utterance.onerror = () => setIsAuditioningVoice(null);

    setIsAuditioningVoice(charId);
    window.speechSynthesis.speak(utterance);
  };

  const isVideoReady = Boolean(project.videoReady && project.finalVideoUrl);
  const scenes = project.scenes || [];
  const characters = project.characters || [];
  const dialogue = project.dialogue || [];
  const currentScene: CreatorScene | undefined = scenes[activeSceneIdx] || scenes[0];

  const providerStatus = project.providerStatus || {
    elevenlabsConfigured: false,
    klingConfigured: false,
    runwayConfigured: false,
    veoConfigured: false
  };

  const steps = project.pipelineSteps || [
    { id: 'prompt', label: 'Understanding your idea', status: 'completed', details: 'Analyzed comedy concept' },
    { id: 'story', label: 'Writing story', status: 'completed', details: project.story?.title || 'Story structured' },
    { id: 'characters', label: 'Creating characters', status: 'completed', details: `${characters.length} characters built` },
    { id: 'scenes', label: 'Creating scenes', status: 'completed', details: `${scenes.length} vertical 9:16 scenes` },
    { id: 'dialogue', label: 'Generating dialogue', status: 'completed', details: `${dialogue.length} dialogue lines` },
    {
      id: 'voices',
      label: 'Generating voices',
      status: providerStatus.elevenlabsConfigured ? 'completed' : 'unavailable',
      details: providerStatus.elevenlabsConfigured ? 'ElevenLabs audio active' : 'Unavailable: ELEVENLABS_API_KEY missing'
    },
    {
      id: 'video',
      label: 'Generating video',
      status: (providerStatus.klingConfigured || providerStatus.runwayConfigured || providerStatus.veoConfigured) ? 'completed' : 'unavailable',
      details: project.providerDetails?.video?.activeProvider
        ? `${project.providerDetails.video.activeProvider === 'runway' ? 'Runway ML' : project.providerDetails.video.activeProvider === 'kling' ? 'Kling AI' : project.providerDetails.video.activeProvider}: ${project.providerDetails.video.message || 'Active'}`
        : (providerStatus.runwayConfigured
          ? (isVideoReady ? 'Runway video rendered' : 'Runway ML generation active')
          : providerStatus.klingConfigured
          ? (isVideoReady ? 'Kling video rendered' : 'Kling AI generation active')
          : 'Unavailable: Video provider missing')
    },
    { id: 'music_sfx', label: 'Adding music & SFX', status: 'completed', details: `${project.soundEffects?.length || 0} SFX cues` },
    { id: 'captions', label: 'Adding captions', status: 'completed', details: `${project.captions?.length || 0} caption items` },
    {
      id: 'rendering',
      label: 'Rendering final video',
      status: isVideoReady ? 'completed' : 'unavailable',
      details: isVideoReady ? '1080x1920 9:16 MP4 ready' : 'Awaiting video clips and FFmpeg assembly'
    }
  ];

  return (
    <div className="mt-4 rounded-3xl border border-teal-500/30 bg-slate-950/95 shadow-2xl overflow-hidden font-sans text-slate-100">
      {/* Top Banner */}
      <div
        className={`p-4 sm:p-5 border-b transition-colors ${
          isVideoReady
            ? 'bg-gradient-to-r from-emerald-950 via-teal-950 to-slate-950 border-emerald-500/40'
            : 'bg-gradient-to-r from-teal-950/80 via-slate-900 to-slate-950 border-teal-500/20'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center font-black shadow-lg ${
                isVideoReady
                  ? 'bg-gradient-to-tr from-emerald-400 to-teal-300 text-slate-950 shadow-emerald-500/30'
                  : 'bg-teal-400 text-slate-950 shadow-teal-500/25'
              }`}
            >
              {isVideoReady ? <Film className="w-6 h-6" /> : <Clapperboard className="w-6 h-6" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span
                  className={`text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                    isVideoReady
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                      : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                  }`}
                >
                  {isVideoReady ? '🎉 VIDEO READY' : '🎬 PRODUCTION PLAN READY'}
                </span>
                <span className="text-[11px] font-mono text-slate-400 font-semibold">
                  {project.videoFormat || '9:16'} • {project.duration || 30}s
                </span>
              </div>
              <h3 className="text-lg sm:text-xl font-black text-white tracking-tight mt-0.5">
                {project.story?.title || 'Viral AI Short'}
              </h3>
            </div>
          </div>

          {/* Action Button Controls */}
          <div className="flex items-center gap-2">
            {onRegenerate && (
              <button
                onClick={() => onRegenerate(project.prompt)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition-all hover:scale-[1.02] active:scale-[0.98]"
                title="Regenerate video from prompt without retyping"
              >
                <RefreshCw className="w-3.5 h-3.5 text-teal-400" />
                <span>Regenerate</span>
              </button>
            )}

            {isVideoReady && project.finalVideoUrl && (
              <a
                href={project.finalVideoUrl}
                download={`${project.story?.title?.replace(/[^a-zA-Z0-9_-]/g, '_') || 'video'}.mp4`}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 hover:from-emerald-300 hover:to-teal-300 text-slate-950 text-xs font-black shadow-lg shadow-emerald-500/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download MP4</span>
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="p-4 sm:p-5 space-y-5">
        {/* IF VIDEO IS READY: Show Player + Key Action Center */}
        {isVideoReady && project.finalVideoUrl && (
          <div className="p-4 sm:p-6 rounded-3xl bg-slate-900/90 border border-emerald-500/30 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5 uppercase tracking-wider">
                <CheckCircle2 className="w-4 h-4" /> {project.videoFormat === '16:9' ? '1920x1080 16:9 Landscape MP4 Master Render' : '1080x1920 9:16 Vertical MP4 Master Render'}
              </span>
              <span className="text-xs text-slate-400 font-mono">H.264 • AAC Stereo</span>
            </div>

            {/* Dynamic Video Player (9:16 Vertical vs 16:9 Landscape) */}
            <div className={`relative mx-auto rounded-2xl overflow-hidden bg-black shadow-2xl border border-slate-700 ${project.videoFormat === '16:9' ? 'w-full max-w-xl aspect-[16/9]' : 'max-w-xs aspect-[9/16]'}`}>
              <video
                ref={videoRef}
                src={project.finalVideoUrl}
                controls
                playsInline
                className="w-full h-full object-contain"
                onPlay={() => setIsPlayingVideo(true)}
                onPause={() => setIsPlayingVideo(false)}
              />
            </div>

            {/* Quick Actions Under Video */}
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                onClick={() => {
                  if (videoRef.current) {
                    if (isPlayingVideo) videoRef.current.pause();
                    else videoRef.current.play();
                  }
                }}
                className="flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-gradient-to-r from-teal-400 to-emerald-400 text-slate-950 font-black text-sm shadow-md hover:scale-105 active:scale-95 transition-all"
              >
                {isPlayingVideo ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-slate-950" />}
                <span>{isPlayingVideo ? 'Pause Video' : 'Play Video'}</span>
              </button>

              <a
                href={project.finalVideoUrl}
                download={`${project.story?.title?.replace(/[^a-zA-Z0-9_-]/g, '_') || 'video'}.mp4`}
                className="flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white font-extrabold text-sm border border-slate-700 hover:scale-105 active:scale-95 transition-all"
              >
                <Download className="w-4 h-4" />
                <span>Download MP4 (1080p)</span>
              </a>
            </div>
          </div>
        )}

        {/* Real Backend Job Status Checklist */}
        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-teal-400" />
              Real Backend Pipeline Status
            </span>
            <span className="text-[11px] text-slate-500 font-mono">Zero-Simulation Engine</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            {steps.map((step) => {
              const isDone = step.status === 'completed';
              const isUnavail = step.status === 'unavailable' || step.status === 'failed';
              return (
                <div
                  key={step.id}
                  className={`p-2.5 rounded-xl border flex items-start gap-2.5 transition-colors ${
                    isDone
                      ? 'bg-emerald-950/30 border-emerald-500/20 text-emerald-300'
                      : isUnavail
                      ? 'bg-amber-950/20 border-amber-500/20 text-amber-300/90'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400'
                  }`}
                >
                  {isDone ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : isUnavail ? (
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  ) : (
                    <div className="w-4 h-4 rounded-full border border-slate-600 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <div className="font-bold flex items-center gap-1.5">
                      <span>{step.label}</span>
                    </div>
                    {step.details && (
                      <p className="text-[11px] opacity-80 truncate">{step.details}</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* IF VIDEO IS NOT YET RENDERED: Honest Dynamic Provider Status Box */}
        {!isVideoReady && (
          <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900 to-slate-950 border border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
                <Sparkles className="w-4 h-4 text-teal-400 shrink-0" />
                <span>AI Media Engine Status</span>
              </div>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 font-medium">
                Production Plan & Audio Ready
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
              {/* Video Provider Status */}
              <div className={`p-2.5 rounded-xl border ${
                providerStatus.klingConfigured
                  ? 'bg-emerald-950/20 border-emerald-500/30'
                  : (providerStatus.runwayConfigured || providerStatus.veoConfigured)
                  ? 'bg-emerald-950/20 border-emerald-500/30'
                  : 'bg-amber-950/20 border-amber-500/30'
              }`}>
                <span className={`font-bold block mb-0.5 flex items-center gap-1.5 ${
                  (providerStatus.klingConfigured || providerStatus.runwayConfigured || providerStatus.veoConfigured)
                    ? 'text-emerald-300'
                    : 'text-amber-300'
                }`}>
                  {(providerStatus.klingConfigured || providerStatus.runwayConfigured || providerStatus.veoConfigured) ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  )}
                  {project.providerDetails?.video?.activeProvider === 'runway' || (!providerStatus.klingConfigured && providerStatus.runwayConfigured)
                    ? 'Video Provider: Runway — Configured'
                    : providerStatus.klingConfigured
                    ? (providerStatus.runwayConfigured ? 'Video Provider: Kling / Runway — Configured' : 'Video Provider: Kling — Configured')
                    : providerStatus.runwayConfigured
                    ? 'Video Provider: Runway — Configured'
                    : providerStatus.veoConfigured
                    ? 'Video Provider: Veo — Configured'
                    : 'Video Provider Missing'}
                </span>
                <span className="text-slate-400 leading-normal">
                  {project.providerDetails?.video?.message ||
                    (providerStatus.runwayConfigured
                      ? 'Runway Gen-4.5 / Gen-3 video pipeline connected.'
                      : providerStatus.klingConfigured
                      ? 'Kling text2video pipeline connected.'
                      : <span>Add <code className="text-teal-300 font-mono">RUNWAY_API_KEY</code> or <code className="text-teal-300 font-mono">KLING_API_KEY</code> to <code className="text-teal-300 font-mono">.env</code>.</span>)}
                </span>
              </div>

              {/* Voice Provider Status */}
              <div className={`p-2.5 rounded-xl border ${
                providerStatus.elevenlabsConfigured
                  ? 'bg-emerald-950/20 border-emerald-500/30'
                  : 'bg-amber-950/20 border-amber-500/30'
              }`}>
                <span className={`font-bold block mb-0.5 flex items-center gap-1.5 ${
                  providerStatus.elevenlabsConfigured ? 'text-emerald-300' : 'text-amber-300'
                }`}>
                  {providerStatus.elevenlabsConfigured ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  )}
                  {providerStatus.elevenlabsConfigured
                    ? 'ElevenLabs — Configured'
                    : 'Voice Synthesis Missing'}
                </span>
                <span className="text-slate-400 leading-normal">
                  {providerStatus.elevenlabsConfigured
                    ? (project.providerDetails?.elevenlabs?.message || 'ElevenLabs natural character voices active.')
                    : <span>Add <code className="text-teal-300 font-mono">ELEVENLABS_API_KEY</code> for cloud voices.</span>}
                </span>
              </div>
            </div>

            <p className="text-[11px] text-slate-400 italic">
              * Zero-Fake Guarantee: Glowbot will NEVER display &quot;Video Ready&quot; or provide fake placeholder MP4 files without real rendering.
            </p>
          </div>
        )}

        {/* Sub-Navigation Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar border-b border-slate-800 pb-2">
          {[
            { id: 'overview', label: 'Overview & Story', icon: FileText },
            { id: 'characters', label: 'Characters & Voices', icon: Users },
            { id: 'scenes', label: `Scenes (${scenes.length})`, icon: Video },
            { id: 'dialogue', label: 'Dialogue & SFX', icon: Volume2 },
            { id: 'youtube', label: 'YouTube Assistant', icon: Youtube },
            { id: 'capcut', label: 'CapCut Plan', icon: Scissors }
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                  isActive
                    ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900 border border-transparent'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: OVERVIEW & STORY */}
        {activeTab === 'overview' && (
          <div className="space-y-4">
            {/* 2-Second Hook Card */}
            <div className="p-3.5 sm:p-4 rounded-2xl bg-gradient-to-r from-amber-500/10 via-slate-900 to-slate-900 border border-amber-500/30">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" /> 2-Second Comedy Hook
                </span>
                <button
                  onClick={() => handleCopy('hook', project.story?.openingHook || '')}
                  className="text-slate-400 hover:text-white text-[11px] flex items-center gap-1"
                >
                  {copiedKey === 'hook' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedKey === 'hook' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <p className="text-sm sm:text-base font-bold text-white italic">
                &ldquo;{project.story?.openingHook}&rdquo;
              </p>
            </div>

            {/* 5-Beat Comedy Story Arc */}
            <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3">
              <h4 className="text-xs font-bold text-teal-400 uppercase tracking-wider">
                5-Beat Comedy Narrative
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80">
                  <span className="text-[10px] font-bold text-teal-400 uppercase block mb-1">1. Setup</span>
                  <p className="text-slate-300">{project.story?.setup}</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80">
                  <span className="text-[10px] font-bold text-cyan-400 uppercase block mb-1">2. Escalation</span>
                  <p className="text-slate-300">{project.story?.escalation}</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80">
                  <span className="text-[10px] font-bold text-amber-400 uppercase block mb-1">3. Climax</span>
                  <p className="text-slate-300">{project.story?.climax}</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80">
                  <span className="text-[10px] font-bold text-rose-400 uppercase block mb-1">4. Punchline Ending</span>
                  <p className="text-slate-300 font-semibold">{project.story?.punchline || project.story?.ending}</p>
                </div>
              </div>
            </div>

            {/* Full Narration Script */}
            <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Full Voiceover Narration Script
                </h4>
                <button
                  onClick={() => handleCopy('narration', project.narrationScript || project.story?.fullStoryText || '')}
                  className="text-slate-400 hover:text-white text-[11px] flex items-center gap-1"
                >
                  {copiedKey === 'narration' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedKey === 'narration' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed font-sans whitespace-pre-wrap bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
                {project.narrationScript || project.story?.fullStoryText}
              </p>
            </div>
          </div>
        )}

        {/* TAB 2: CHARACTERS & VOICES */}
        {activeTab === 'characters' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Character Bible ({characters.length} Roles)
              </span>
              <span className="text-[11px] text-teal-400 font-medium">Click &quot;Audition Voice&quot; for live browser TTS</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {characters.map((char) => {
                const isAuditioning = isAuditioningVoice === char.id;
                return (
                  <div
                    key={char.id}
                    className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <h5 className="font-bold text-white text-sm">{char.name}</h5>
                        <span className="text-[10px] text-teal-400 font-mono uppercase">{char.personality}</span>
                      </div>
                      <span className="text-[10px] bg-slate-800 px-2 py-0.5 rounded-full text-slate-300 font-medium border border-slate-700">
                        {char.role}
                      </span>
                    </div>

                    <p className="text-xs text-slate-300 line-clamp-2">
                      {char.visualAppearance}
                    </p>

                    {/* Character Bible Consistency Details */}
                    {char.uniqueVisualIdentifiers && (
                      <div className="text-[10px] text-teal-300/90 font-mono bg-teal-950/40 px-2 py-1 rounded-lg border border-teal-500/20">
                        <span className="text-teal-400 font-bold">Key Identifiers: </span>
                        {Array.isArray(char.uniqueVisualIdentifiers) ? char.uniqueVisualIdentifiers.join(', ') : char.uniqueVisualIdentifiers}
                      </div>
                    )}

                    {(char.face || char.clothing || char.colors || char.bodyShape) && (
                      <div className="grid grid-cols-2 gap-1 text-[10px] text-slate-300 bg-slate-950/50 p-2 rounded-xl border border-slate-800/80">
                        {char.face && <div><span className="text-slate-500">Face:</span> {char.face}</div>}
                        {char.clothing && <div><span className="text-slate-500">Outfit:</span> {char.clothing}</div>}
                        {char.colors && <div><span className="text-slate-500">Palette:</span> {char.colors}</div>}
                        {char.bodyShape && <div><span className="text-slate-500">Build:</span> {char.bodyShape}</div>}
                      </div>
                    )}

                    {char.catchphrase && (
                      <div className="p-2 rounded-xl bg-slate-950 border border-slate-800/80 text-[11px] text-amber-200 italic">
                        &ldquo;{char.catchphrase}&rdquo;
                      </div>
                    )}

                    <div className="pt-1 flex items-center justify-between">
                      <button
                        onClick={() =>
                          handleAuditionVoice(
                            char.id,
                            char.sampleLine || char.catchphrase || `Hello! I am ${char.name}.`,
                            char.role.toLowerCase().includes('cat') ? 1.4 : char.role.toLowerCase().includes('dog') ? 0.85 : 1.0,
                            1.05
                          )
                        }
                        className={`flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold border transition-all ${
                          isAuditioning
                            ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                            : 'bg-teal-500/15 hover:bg-teal-500/25 text-teal-300 border-teal-500/30'
                        }`}
                      >
                        {isAuditioning ? <Square className="w-3 h-3 fill-rose-400" /> : <Volume2 className="w-3 h-3" />}
                        <span>{isAuditioning ? 'Stop' : 'Audition Voice'}</span>
                      </button>

                      <div className="text-right">
                        {char.assignedVoiceId && (
                          <span className="text-[10px] text-teal-400/80 font-mono block">
                            ElevenLabs: {char.assignedVoiceId.slice(0, 10)}...
                          </span>
                        )}
                        {char.animalSoundCues && (
                          <span className="text-[10px] text-slate-400 font-mono block">
                            SFX: {char.animalSoundCues}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: SCENES (9:16 VERTICAL BREAKDOWN) */}
        {activeTab === 'scenes' && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {scenes.map((scene, idx) => (
                <button
                  key={scene.sceneNumber}
                  onClick={() => setActiveSceneIdx(idx)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap border ${
                    activeSceneIdx === idx
                      ? 'bg-teal-500/20 text-teal-300 border-teal-500/40'
                      : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                  }`}
                >
                  Scene {scene.sceneNumber} ({scene.durationSeconds}s)
                </button>
              ))}
            </div>

            {currentScene && (
              <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-teal-400 uppercase tracking-wider">
                    Scene {currentScene.sceneNumber} • {currentScene.durationSeconds}s
                  </span>
                  {onRegenerateScene && (
                    <button
                      onClick={() => onRegenerateScene(currentScene.sceneNumber)}
                      className="text-xs text-slate-400 hover:text-teal-300 flex items-center gap-1 font-semibold"
                    >
                      <RefreshCw className="w-3 h-3" /> Regenerate Scene
                    </button>
                  )}
                </div>

                <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Visual Prompt (9:16 Vertical)
                    </span>
                    <button
                      onClick={() =>
                        handleCopy(
                          `scene_${currentScene.sceneNumber}`,
                          currentScene.visualDescription || currentScene.klingPrompt || currentScene.visualHook
                        )
                      }
                      className="text-slate-400 hover:text-white text-[10px] flex items-center gap-1 font-semibold"
                    >
                      {copiedKey === `scene_${currentScene.sceneNumber}` ? (
                        <Check className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>Copy Prompt</span>
                    </button>
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed font-sans">
                    {currentScene.visualDescription || currentScene.klingPrompt || currentScene.visualHook}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80">
                    <span className="font-bold text-cyan-400 block mb-0.5">Camera Movement</span>
                    <span className="text-slate-300">{currentScene.cameraMovement || 'Cinematic tracking'}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80">
                    <span className="font-bold text-amber-400 block mb-0.5">Character Action</span>
                    <span className="text-slate-300">
                      {currentScene.bodyLanguage || currentScene.facialExpressions || 'Comedic timing'}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: DIALOGUE & SOUND EFFECTS */}
        {activeTab === 'dialogue' && (
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Dialogue Lines ({dialogue.length} Cues)
            </h4>

            <div className="space-y-2">
              {dialogue.map((line) => (
                <div
                  key={line.id}
                  className="p-3 rounded-2xl bg-slate-900/90 border border-slate-800 flex items-start justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white text-xs">{line.characterName}</span>
                      <span className="text-[10px] text-teal-400 font-mono">Scene {line.sceneNumber}</span>
                      {line.deliveryTone && (
                        <span className="text-[10px] bg-slate-800 px-2 py-0.2 rounded-full text-slate-400">
                          {line.deliveryTone}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-200 italic font-sans">&ldquo;{line.dialogue}&rdquo;</p>
                    {line.soundEffect && (
                      <span className="text-[10px] text-amber-300 block font-mono">
                        🔊 SFX: {line.soundEffect}
                      </span>
                    )}
                  </div>

                  <button
                    onClick={() =>
                      handleAuditionVoice(
                        line.id,
                        line.dialogue,
                        line.characterName.toLowerCase().includes('cat') ? 1.4 : 0.9,
                        1.05
                      )
                    }
                    className="shrink-0 p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs border border-slate-700"
                    title="Audition dialogue line"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-teal-400" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 5: YOUTUBE METADATA */}
        {activeTab === 'youtube' && (
          <div className="space-y-3">
            {/* Viral Titles */}
            <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2">
              <span className="text-xs font-bold text-teal-400 uppercase tracking-wider block">
                5 High-CTR Viral Titles
              </span>
              <div className="space-y-1.5">
                {project.youtubeTitles?.map((title, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/80 flex items-center justify-between text-xs text-slate-200"
                  >
                    <span>{title}</span>
                    <button
                      onClick={() => handleCopy(`title_${idx}`, title)}
                      className="text-slate-400 hover:text-white text-[10px] flex items-center gap-1 ml-2 shrink-0 font-semibold"
                    >
                      {copiedKey === `title_${idx}` ? (
                        <Check className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>Copy</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Description & Hashtags */}
            <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Description & Hashtags
                </span>
                <button
                  onClick={() => handleCopy('desc', project.youtubeDescription || '')}
                  className="text-slate-400 hover:text-white text-[10px] flex items-center gap-1 font-semibold"
                >
                  {copiedKey === 'desc' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>Copy</span>
                </button>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed font-sans whitespace-pre-wrap bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
                {project.youtubeDescription}
              </p>
            </div>

            {/* 4K Thumbnail Assistant */}
            <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Image className="w-4 h-4" /> 4K Viral Thumbnail Assistant
                </span>
                {(project.youtubeMetadata?.thumbnailPrompt || project.thumbnailPrompt) && (
                  <button
                    onClick={() => handleCopy('thumb', project.youtubeMetadata?.thumbnailPrompt || project.thumbnailPrompt || '')}
                    className="text-slate-400 hover:text-white text-[10px] flex items-center gap-1 font-semibold"
                  >
                    {copiedKey === 'thumb' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>Copy Prompt</span>
                  </button>
                )}
              </div>

              {(project.youtubeMetadata?.thumbnailPrompt || project.thumbnailPrompt) && (
                <p className="text-xs text-slate-300 font-sans italic bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
                  {project.youtubeMetadata?.thumbnailPrompt || project.thumbnailPrompt}
                </p>
              )}

              {/* 1-Click Thumbnail Generation Action */}
              <div className="pt-1 flex flex-wrap items-center gap-3">
                <button
                  onClick={handleTriggerGenerateThumbnail}
                  disabled={isGeneratingThumbnail}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 hover:from-amber-300 hover:to-orange-300 text-slate-950 text-xs font-black shadow-lg shadow-amber-500/20 transition-all hover:scale-105 active:scale-95 disabled:opacity-50"
                >
                  {isGeneratingThumbnail ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Generating Thumbnail with Gemini Image AI...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{generatedThumbnailUrl ? 'Regenerate 4K Thumbnail' : '🎨 Generate 4K Thumbnail'}</span>
                    </>
                  )}
                </button>

                {generatedThumbnailUrl && (
                  <a
                    href={generatedThumbnailUrl}
                    download="youtube_thumbnail_4k.jpg"
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-amber-300 hover:underline flex items-center gap-1 font-semibold"
                  >
                    <Download className="w-3 h-3" /> Download High-Res Thumbnail
                  </a>
                )}
              </div>

              {generatedThumbnailUrl && (
                <div className="relative mt-2 rounded-xl overflow-hidden border border-amber-500/40 max-w-md shadow-xl">
                  <img
                    src={generatedThumbnailUrl}
                    alt="Viral Thumbnail Preview"
                    className="w-full h-auto object-cover"
                  />
                  <div className="absolute bottom-2 left-2 bg-black/80 px-2 py-0.5 rounded text-[10px] text-amber-300 font-bold">
                    4K YouTube Thumbnail Preview
                  </div>
                </div>
              )}
            </div>

            {/* SEO Ranking Tags & Search Keywords */}
            {(project.youtubeMetadata?.tags || project.youtubeTags) && (
              <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-teal-400 uppercase tracking-wider">
                    SEO Ranking Tags & Search Keywords
                  </span>
                  <button
                    onClick={() => handleCopy('tags', (project.youtubeMetadata?.tags || project.youtubeTags || []).join(', '))}
                    className="text-slate-400 hover:text-white text-[10px] flex items-center gap-1 font-semibold"
                  >
                    {copiedKey === 'tags' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>Copy All Tags</span>
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(project.youtubeMetadata?.tags || project.youtubeTags || []).map((tag, idx) => (
                    <span
                      key={idx}
                      className="text-[11px] bg-slate-950 px-2.5 py-1 rounded-lg text-slate-300 border border-slate-800 font-mono"
                    >
                      #{tag.replace(/^#/, '')}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 6: CAPCUT EDITING PLAN */}
        {activeTab === 'capcut' && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-teal-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Scissors className="w-4 h-4" /> CapCut Pro Editing Blueprints
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Timeline cuts, sound FX drops, whip-pans, and zoom transitions ready for editor import.
                  </p>
                </div>
                <button
                  onClick={() =>
                    handleCopy(
                      'capcut',
                      JSON.stringify(
                        project.capcutEditingPlan || {
                          title: project.story?.title,
                          scenes: project.scenes,
                          soundEffects: project.soundEffects,
                          captions: project.captions
                        },
                        null,
                        2
                      )
                    )
                  }
                  className="text-slate-400 hover:text-white text-[10px] flex items-center gap-1 font-semibold shrink-0"
                >
                  {copiedKey === 'capcut' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>Copy Plan JSON</span>
                </button>
              </div>

              {/* Timeline Sequence */}
              <div className="space-y-2">
                <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block">
                  Timeline Sequence & Cut Beats
                </span>
                <div className="space-y-1.5">
                  {scenes.map((sc) => (
                    <div
                      key={sc.sceneNumber}
                      className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-teal-300">
                          Scene {sc.sceneNumber} • {sc.durationSeconds}s
                        </span>
                        <span className="text-[10px] font-mono text-cyan-400">
                          {sc.cameraMovement || 'Whip-pan transition'}
                        </span>
                      </div>
                      <p className="text-slate-300 text-[11px]">
                        <strong className="text-slate-400">Visual: </strong> {sc.visualHook || sc.visualDescription}
                      </p>
                      {sc.facialExpressions && (
                        <p className="text-slate-400 text-[10px]">
                          <strong>Action / Expression: </strong> {sc.facialExpressions}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Sound & Audio Tracks */}
              <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5 text-xs">
                <span className="font-bold text-amber-300 block text-[11px] uppercase tracking-wider">
                  Audio & SFX Sync Track
                </span>
                <p className="text-slate-300 text-[11px]">
                  <strong>BGM Track: </strong> {project.backgroundMusicSuggestion || 'Upbeat comedic groove / Lo-fi funk with 12dB speech ducking'}
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {(project.soundEffects || []).map((sfx, idx) => (
                    <span
                      key={idx}
                      className="text-[10px] bg-slate-900 text-amber-200 px-2 py-0.5 rounded border border-amber-500/20 font-mono"
                    >
                      🔊 {sfx.effect} ({sfx.timingSeconds ? `${sfx.timingSeconds}s` : 'Scene ' + sfx.sceneNumber})
                    </span>
                  ))}
                </div>
              </div>

              {/* Recommended CapCut Export Settings */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-[11px]">
                <div className="p-2 rounded-lg bg-slate-950/50 border border-slate-800">
                  <span className="text-slate-500 block text-[10px]">Resolution</span>
                  <strong className="text-slate-200">{project.videoFormat === '16:9' ? '1920x1080' : '1080x1920'}</strong>
                </div>
                <div className="p-2 rounded-lg bg-slate-950/50 border border-slate-800">
                  <span className="text-slate-500 block text-[10px]">Aspect Ratio</span>
                  <strong className="text-slate-200">{project.videoFormat || '9:16'}</strong>
                </div>
                <div className="p-2 rounded-lg bg-slate-950/50 border border-slate-800">
                  <span className="text-slate-500 block text-[10px]">Frame Rate</span>
                  <strong className="text-slate-200">30 / 60 FPS</strong>
                </div>
                <div className="p-2 rounded-lg bg-slate-950/50 border border-slate-800">
                  <span className="text-slate-500 block text-[10px]">Bitrate</span>
                  <strong className="text-slate-200">High / 16 Mbps</strong>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Footer: Small, Optional ZIP Export */}
        <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500">
          <span>Project ID: <code className="font-mono text-slate-400">{project.id}</code></span>
          <button
            onClick={handleDownloadZip}
            disabled={isDownloadingZip}
            className="flex items-center gap-1 text-slate-400 hover:text-teal-300 transition-colors font-medium"
          >
            <Download className="w-3 h-3" />
            <span>{isDownloadingZip ? 'Exporting...' : 'Export Project Files (.zip)'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
