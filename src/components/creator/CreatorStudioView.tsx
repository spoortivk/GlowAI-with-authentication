import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Clapperboard,
  Sparkles,
  Play,
  Volume2,
  Copy,
  Check,
  Download,
  FileText,
  Video,
  ListOrdered,
  Layers,
  MessageSquare,
  Wand2,
  Sliders,
  FolderDown,
  Trash2,
  RefreshCw,
  AlertCircle,
  ExternalLink,
  ChevronRight,
  Folder,
  Save,
  CheckCircle2,
  Clock,
  Hash,
  Image as ImageIcon,
  Smile,
  Music,
  Maximize2,
  Share2,
  CheckCheck
} from 'lucide-react';
import {
  CreatorProject,
  UserProfile,
  VoiceAssignment,
  VoiceInstruction,
  ProvidersStatusResponse
} from '../../types';
import {
  fetchProvidersStatus,
  generateCreatorProject,
  generateElevenLabsVoice,
  triggerVideoProvider
} from '../../services/creatorService';
import {
  saveCreatorProject,
  getUserCreatorProjects,
  deleteCreatorProject
} from '../../lib/firebase';
import { VoiceStudioSection } from './VoiceStudioSection';
import { AudioPlayerWidget } from './AudioPlayerWidget';
import {
  downloadProjectZip,
  downloadTextFile,
  buildProjectTextFiles
} from './exportZipHelper';
import { generateDynamicComedyFallback } from '../../../server/creatorStudioHandler';

interface CreatorStudioViewProps {
  userProfile: UserProfile;
}

type StudioTab =
  | 'overview'
  | 'voice-studio'
  | 'story'
  | 'scenes'
  | 'dialogue'
  | 'audio-plan'
  | 'captions'
  | 'youtube'
  | 'capcut'
  | 'export';

const SAMPLE_PROMPTS = [
  'Make a very funny 45-second story about a cat stealing pizza from a dog.',
  'A tiny chihuahua who genuinely believes he is a fearsome Siberian tiger.',
  'A mischievous racoon accidentally ordering $400 of marshmallows on a smart speaker.',
  'A dramatic frog attempting to cross a busy sidewalk like a spy action movie hero.'
];

export const CreatorStudioView: React.FC<CreatorStudioViewProps> = ({ userProfile }) => {
  const [promptInput, setPromptInput] = useState('Make a very funny 45-second story about a cat stealing pizza from a dog.');
  const [duration, setDuration] = useState<number>(45);
  const [language, setLanguage] = useState<string>('English');
  const [activeTab, setActiveTab] = useState<StudioTab>('overview');

  const [project, setProject] = useState<CreatorProject | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStep, setGenerationStep] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Provider Statuses
  const [providers, setProviders] = useState<ProvidersStatusResponse>({
    elevenlabs: false,
    kling: false,
    runway: false,
    veo: false,
    gemini: true
  });

  // ElevenLabs real audio state
  const [isGeneratingAudio, setIsGeneratingAudio] = useState(false);
  const [realAudioUrl, setRealAudioUrl] = useState<string | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);

  // Copied notifications
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');

  // Saved Projects List Modal
  const [savedProjects, setSavedProjects] = useState<CreatorProject[]>([]);
  const [isProjectsModalOpen, setIsProjectsModalOpen] = useState(false);

  // Initial load: Fetch provider status & saved projects
  useEffect(() => {
    fetchProvidersStatus().then(setProviders).catch(console.warn);
    if (userProfile?.userId) {
      getUserCreatorProjects(userProfile.userId).then((list) => {
        setSavedProjects(list);
        // If no project loaded yet, load the latest one or generate initial project
        if (list.length > 0 && !project) {
          setProject(list[0]);
        }
      }).catch(console.warn);
    }
  }, [userProfile?.userId]);

  // Handle Initial Generation if none exists
  useEffect(() => {
    if (!project && !isGenerating) {
      const initial = generateDynamicComedyFallback(
        promptInput,
        45,
        'English',
        '9:16',
        userProfile?.userId || 'user_default'
      );
      setProject(initial);
    }
  }, []);

  const handleGenerate = async (targetPrompt?: string) => {
    const promptToUse = targetPrompt || promptInput;
    if (!promptToUse.trim()) return;

    setIsGenerating(true);
    setErrorMessage(null);
    setGenerationStep('Brainstorming viral 2-second hook and comedy escalation...');

    try {
      setTimeout(() => setGenerationStep('Scripting snappy character dialogue & animal sound cues...'), 800);
      setTimeout(() => setGenerationStep('Drafting 9:16 video prompts for Kling, Runway, and Veo...'), 1600);
      setTimeout(() => setGenerationStep('Building CapCut timeline & sound effects sync...'), 2400);

      const generated = await generateCreatorProject({
        prompt: promptToUse,
        duration,
        language,
        format: '9:16',
        userId: userProfile?.userId || 'user_default'
      });

      setProject(generated);
      setRealAudioUrl(null); // Reset previous audio

      // Auto save project
      if (userProfile?.userId) {
        saveCreatorProject(userProfile.userId, generated).then(() => {
          getUserCreatorProjects(userProfile.userId).then(setSavedProjects);
        });
      }

      setActiveTab('overview');
    } catch (err: any) {
      console.warn('Generation error, using robust fallback:', err);
      const fallback = generateDynamicComedyFallback(
        promptToUse,
        duration,
        language,
        '9:16',
        userProfile?.userId || 'user_default'
      );
      setProject(fallback);
      setRealAudioUrl(null);
    } finally {
      setIsGenerating(false);
      setGenerationStep('');
    }
  };

  const handleSaveCurrentProject = async () => {
    if (!project || !userProfile?.userId) return;
    setSaveStatus('saving');
    try {
      await saveCreatorProject(userProfile.userId, project);
      const updatedList = await getUserCreatorProjects(userProfile.userId);
      setSavedProjects(updatedList);
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus('idle'), 2500);
    } catch (err) {
      console.warn('Failed to save project:', err);
      setSaveStatus('idle');
    }
  };

  const handleDeleteProject = async (projectId: string) => {
    if (!userProfile?.userId) return;
    await deleteCreatorProject(userProfile.userId, projectId);
    const updated = await getUserCreatorProjects(userProfile.userId);
    setSavedProjects(updated);
    if (project?.id === projectId) {
      if (updated.length > 0) {
        setProject(updated[0]);
      } else {
        const fallback = generateDynamicComedyFallback(
          promptInput,
          45,
          'English',
          '9:16',
          userProfile.userId
        );
        setProject(fallback);
      }
    }
  };

  const handleCopyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleGenerateElevenLabsAudio = async () => {
    if (!project) return;
    setIsGeneratingAudio(true);
    setAudioError(null);

    const narratorVoiceId =
      project.voiceAssignments?.narrator?.voiceId || 'voice-comedy-narrator';
    // Map internal ID to ElevenLabs voice ID
    const elevenId =
      narratorVoiceId === 'voice-comedy-narrator'
        ? 'TX3LPaxmHKxFdv7VOQHJ'
        : 'pNInz6obpgDQGcFmaJgB';

    try {
      const response = await generateElevenLabsVoice({
        text: project.narrationScript || project.story.fullStoryText,
        voiceId: elevenId,
        stability: 0.5,
        similarityBoost: 0.8
      });

      if (response.configured && response.audioBase64) {
        setRealAudioUrl(response.audioBase64);
        // Persist real audio asset reference
        const updatedProj: CreatorProject = {
          ...project,
          realAudioAssets: {
            ...project.realAudioAssets,
            narration: {
              url: response.audioBase64,
              generatedAt: new Date().toISOString(),
              voiceId: elevenId
            }
          }
        };
        setProject(updatedProj);
        if (userProfile?.userId) {
          saveCreatorProject(userProfile.userId, updatedProj);
        }
      } else {
        setAudioError(
          response.message ||
            'ElevenLabs API key is not configured on the server. You can copy the narration script below to ElevenLabs or audition in Voice Studio.'
        );
      }
    } catch (err: any) {
      setAudioError(err?.message || 'Error generating ElevenLabs audio.');
    } finally {
      setIsGeneratingAudio(false);
    }
  };

  const tabs = [
    { id: 'overview', label: 'Studio Overview', icon: Clapperboard },
    { id: 'voice-studio', label: 'Voice Studio', icon: Sliders },
    { id: 'story', label: 'Funny Story', icon: Smile },
    { id: 'scenes', label: 'Scene Prompts', icon: Video },
    { id: 'dialogue', label: 'Dialogue & Audio', icon: MessageSquare },
    { id: 'audio-plan', label: 'Narration & Audio', icon: Volume2 },
    { id: 'captions', label: 'Captions', icon: FileText },
    { id: 'youtube', label: 'YouTube Metadata', icon: Hash },
    { id: 'capcut', label: 'CapCut Plan', icon: Layers },
    { id: 'export', label: 'Export Package', icon: FolderDown }
  ] as const;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Banner & Header */}
      <div className="relative bg-gradient-to-r from-slate-900 via-slate-900/90 to-slate-950 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl overflow-hidden">
        <div className="absolute -right-12 -bottom-12 w-64 h-64 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute right-8 top-8 opacity-10">
          <Clapperboard className="w-40 h-40 text-teal-400" />
        </div>

        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/10 border border-teal-500/25 text-teal-400 text-xs font-black uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Glowbot Creator Studio • YouTube Shorts Engine</span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight leading-tight">
            Create <span className="text-gradient-teal">Hilarious YouTube Shorts</span> with Expressive Voices
          </h1>

          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
            Generate genuinely funny comedic stories, 9:16 vertical video prompts for Kling & Runway, animal voice designs, CapCut timelines, and natural narration that hooks viewers in the first 2 seconds.
          </p>

          {/* Provider Status Badges */}
          <div className="flex items-center flex-wrap gap-2 pt-2">
            <span
              className={`text-[11px] font-bold px-2.5 py-1 rounded-xl border flex items-center gap-1.5 ${
                providers.elevenlabs
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                  : 'bg-slate-800 text-slate-400 border-slate-700'
              }`}
              title={providers.elevenlabs ? 'ElevenLabs connected' : 'ElevenLabs unconfigured on server'}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${providers.elevenlabs ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'}`} />
              ElevenLabs: {providers.elevenlabs ? 'Connected' : 'Copy Mode'}
            </span>

            <span
              className={`text-[11px] font-bold px-2.5 py-1 rounded-xl border flex items-center gap-1.5 ${
                providers.kling || providers.runway || providers.veo
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                  : 'bg-slate-800 text-slate-400 border-slate-700'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${providers.kling || providers.runway || providers.veo ? 'bg-emerald-400' : 'bg-slate-500'}`} />
              Video AI: Kling • Runway • Veo (9:16 Copy-Ready)
            </span>

            <button
              onClick={() => setIsProjectsModalOpen(true)}
              className="text-[11px] font-bold px-3 py-1 rounded-xl bg-teal-500/20 hover:bg-teal-500/30 text-teal-300 border border-teal-500/30 flex items-center gap-1.5 transition-all ml-auto"
            >
              <Folder className="w-3 h-3" />
              <span>My Projects ({savedProjects.length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Generation Prompt Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-2xl space-y-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="flex-1 relative">
            <input
              type="text"
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              placeholder="e.g. Make a very funny 45-second story about a cat stealing pizza from a dog."
              onKeyDown={(e) => e.key === 'Enter' && !isGenerating && handleGenerate()}
              className="w-full bg-slate-950 border border-slate-800 focus:border-teal-500 rounded-2xl px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:outline-none transition-all pr-10 font-medium"
            />
          </div>

          {/* Duration Selector */}
          <div className="flex items-center gap-2 bg-slate-950 p-1.5 rounded-2xl border border-slate-800 self-start sm:self-auto shrink-0">
            {[30, 45, 60].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDuration(d)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  duration === d
                    ? 'bg-teal-400 text-slate-950 shadow-md shadow-teal-500/20'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {d}s
              </button>
            ))}
          </div>

          {/* Generate Button */}
          <button
            type="button"
            disabled={isGenerating || !promptInput.trim()}
            onClick={() => handleGenerate()}
            className="px-6 py-3 rounded-2xl bg-gradient-to-r from-teal-400 to-emerald-400 hover:from-teal-300 hover:to-emerald-300 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-xl shadow-teal-500/25 transition-all hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
          >
            {isGenerating ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Writing Comedy...</span>
              </>
            ) : (
              <>
                <Wand2 className="w-4 h-4" />
                <span>Generate Video Kit</span>
              </>
            )}
          </button>
        </div>

        {/* Generation Progress Indicator */}
        {isGenerating && (
          <div className="bg-slate-950/80 rounded-2xl p-3 border border-teal-500/20 flex items-center gap-3 animate-pulse">
            <span className="w-3 h-3 rounded-full bg-teal-400 animate-ping" />
            <span className="text-xs text-teal-300 font-bold">{generationStep}</span>
          </div>
        )}

        {/* Quick Sample Prompts Pills */}
        <div className="flex items-center gap-2 flex-wrap pt-1">
          <span className="text-[11px] font-bold text-slate-400">Try funny idea:</span>
          {SAMPLE_PROMPTS.map((sample, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setPromptInput(sample);
                handleGenerate(sample);
              }}
              className="text-[11px] px-2.5 py-1 rounded-xl bg-slate-950/70 hover:bg-slate-800 text-slate-300 border border-slate-800 hover:border-slate-700 transition-all truncate max-w-xs"
            >
              {sample}
            </button>
          ))}
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-slate-800 scrollbar-thin">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as StudioTab)}
              className={`flex items-center gap-2 px-4 py-2 rounded-2xl text-xs sm:text-sm font-bold transition-all shrink-0 ${
                isActive
                  ? 'bg-teal-400 text-slate-950 shadow-md shadow-teal-500/20'
                  : 'bg-slate-900/90 text-slate-400 hover:text-slate-200 hover:bg-slate-800 border border-slate-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}

        {project && (
          <button
            onClick={handleSaveCurrentProject}
            disabled={saveStatus === 'saving'}
            className="flex items-center gap-1.5 px-3 py-2 rounded-2xl text-xs font-bold transition-all shrink-0 ml-auto bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300"
          >
            {saveStatus === 'saved' ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-teal-400" />
                <span className="text-teal-400">Saved to Cloud</span>
              </>
            ) : (
              <>
                <Save className="w-3.5 h-3.5" />
                <span>Save Project</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Tab Contents */}
      {project && (
        <div className="space-y-6">
          {/* TAB 1: STUDIO OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Executive Comedy Overview Card */}
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-teal-400">
                      Project: {project.id}
                    </span>
                    <h2 className="text-xl sm:text-2xl font-black text-white mt-0.5">
                      {project.story.title}
                    </h2>
                    <p className="text-xs text-slate-400 mt-1">
                      {project.duration} Seconds • Vertical {project.videoFormat} (YouTube Shorts) • {project.scenes.length} Scenes
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleCopyText(project.story.fullStoryText, 'full-story')}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-all border border-slate-700"
                    >
                      {copiedId === 'full-story' ? <Check className="w-3.5 h-3.5 text-teal-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedId === 'full-story' ? 'Copied' : 'Copy Story'}</span>
                    </button>

                    <button
                      onClick={() => downloadProjectZip(project)}
                      className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 text-xs font-black transition-all shadow-md shadow-teal-500/20"
                    >
                      <FolderDown className="w-3.5 h-3.5" />
                      <span>Download ZIP</span>
                    </button>
                  </div>
                </div>

                {/* Opening Hook Highlight */}
                <div className="bg-gradient-to-r from-teal-500/10 via-emerald-500/10 to-transparent border-l-4 border-teal-400 p-4 rounded-r-2xl">
                  <span className="text-[11px] font-black text-teal-400 uppercase tracking-wider block mb-1">
                    🎯 2-Second Opening Hook (First Laugh):
                  </span>
                  <p className="text-sm font-bold text-white leading-relaxed">
                    "{project.story.openingHook}"
                  </p>
                </div>

                {/* Killer Punchline Highlight */}
                <div className="bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-transparent border-l-4 border-amber-400 p-4 rounded-r-2xl">
                  <span className="text-[11px] font-black text-amber-400 uppercase tracking-wider block mb-1">
                    💥 Final Punchline:
                  </span>
                  <p className="text-sm font-bold text-white leading-relaxed">
                    "{project.story.punchline}"
                  </p>
                </div>

                {/* Story read-through summary */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Full Narrative Script
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed whitespace-pre-line bg-slate-950/60 p-4 rounded-2xl border border-slate-800/80">
                    {project.story.fullStoryText}
                  </p>
                </div>
              </div>

              {/* Characters & Voice Cast Overview */}
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-black text-white">Cast & Voice Roles</h3>
                  <button
                    onClick={() => setActiveTab('voice-studio')}
                    className="text-xs text-teal-400 hover:text-teal-300 font-bold flex items-center gap-1"
                  >
                    <span>Open Voice Studio</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {project.characters.map((char) => (
                    <div key={char.id} className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-white">{char.name}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-teal-300 uppercase font-bold">
                          {char.type}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 line-clamp-2">{char.personality}</p>
                      {char.animalSoundCue && (
                        <div className="text-[11px] text-amber-300 bg-amber-500/10 p-2 rounded-xl border border-amber-500/20">
                          🐾 {char.animalSoundCue}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: VOICE STUDIO */}
          {activeTab === 'voice-studio' && (
            <VoiceStudioSection
              voiceAssignments={project.voiceAssignments}
              onUpdateVoiceAssignment={(slot, updated) => {
                const newAssignments = {
                  ...project.voiceAssignments,
                  [slot]: updated
                };
                const updatedProj = { ...project, voiceAssignments: newAssignments };
                setProject(updatedProj);
                if (userProfile?.userId) {
                  saveCreatorProject(userProfile.userId, updatedProj);
                }
              }}
            />
          )}

          {/* TAB 3: STORY TAB */}
          {activeTab === 'story' && (
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-6">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <h3 className="text-lg font-black text-white">Comedy Narrative Breakdown</h3>
                  <p className="text-xs text-slate-400">The 6 key pillars of viral comedic storytelling.</p>
                </div>
                <button
                  onClick={() => handleCopyText(project.story.fullStoryText, 'story-tab')}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-all border border-slate-700"
                >
                  {copiedId === 'story-tab' ? <Check className="w-3.5 h-3.5 text-teal-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedId === 'story-tab' ? 'Copied' : 'Copy Story'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-1">
                  <span className="text-[10px] font-bold text-teal-400 uppercase tracking-wider">1. 2-Second Opening Hook</span>
                  <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-semibold">{project.story.openingHook}</p>
                </div>

                <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-1">
                  <span className="text-[10px] font-bold text-teal-400 uppercase tracking-wider">2. Comedic Setup</span>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{project.story.setup}</p>
                </div>

                <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-1">
                  <span className="text-[10px] font-bold text-teal-400 uppercase tracking-wider">3. Escalating Chaos</span>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{project.story.escalation}</p>
                </div>

                <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-1">
                  <span className="text-[10px] font-bold text-teal-400 uppercase tracking-wider">4. Absurd Climax</span>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{project.story.climax}</p>
                </div>

                <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-1">
                  <span className="text-[10px] font-bold text-teal-400 uppercase tracking-wider">5. Surprising Family Twist</span>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{project.story.ending}</p>
                </div>

                <div className="bg-slate-950 p-4 rounded-2xl border border-amber-500/30 bg-amber-500/5 space-y-1">
                  <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider">6. Final Punchline</span>
                  <p className="text-xs sm:text-sm text-white font-bold leading-relaxed">{project.story.punchline}</p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: SCENE PROMPTS TAB */}
          {activeTab === 'scenes' && (
            <div className="space-y-6">
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-2">
                <h3 className="text-lg font-black text-white">Vertical (9:16) Scene-by-Scene Prompts</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Tailored specifically for Kling AI, Runway Gen-3, and Google Veo with character consistency, lighting cues, camera movement, and negative prompts.
                </p>
              </div>

              <div className="space-y-4">
                {project.scenes.map((scene) => (
                  <div
                    key={scene.sceneNumber}
                    className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                      <div className="flex items-center gap-2">
                        <span className="w-7 h-7 rounded-xl bg-teal-500/20 text-teal-300 font-black text-xs flex items-center justify-center border border-teal-500/30">
                          {scene.sceneNumber}
                        </span>
                        <div>
                          <h4 className="text-sm font-black text-white">Scene {scene.sceneNumber} ({scene.durationSeconds}s)</h4>
                          <span className="text-[11px] text-teal-400 font-medium">{scene.visualHook}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          onClick={() => handleCopyText(scene.klingPrompt, `kling-${scene.sceneNumber}`)}
                          className="px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition-all flex items-center gap-1"
                        >
                          {copiedId === `kling-${scene.sceneNumber}` ? <Check className="w-3 h-3 text-teal-400" /> : <Copy className="w-3 h-3" />}
                          <span>Copy Kling</span>
                        </button>

                        <button
                          onClick={() => handleCopyText(scene.runwayPrompt, `runway-${scene.sceneNumber}`)}
                          className="px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition-all flex items-center gap-1"
                        >
                          {copiedId === `runway-${scene.sceneNumber}` ? <Check className="w-3 h-3 text-teal-400" /> : <Copy className="w-3 h-3" />}
                          <span>Copy Runway</span>
                        </button>

                        <button
                          onClick={() => handleCopyText(scene.veoPrompt, `veo-${scene.sceneNumber}`)}
                          className="px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition-all flex items-center gap-1"
                        >
                          {copiedId === `veo-${scene.sceneNumber}` ? <Check className="w-3 h-3 text-teal-400" /> : <Copy className="w-3 h-3" />}
                          <span>Copy Veo</span>
                        </button>
                      </div>
                    </div>

                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-medium">
                      {scene.visualDescription}
                    </p>

                    {/* Metadata Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-950/70 p-3 rounded-2xl border border-slate-800/80">
                      <div>
                        <span className="text-[10px] text-slate-500 uppercase font-bold block">Camera</span>
                        <span className="text-slate-300 font-medium">{scene.cameraMovement}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 uppercase font-bold block">Expressions</span>
                        <span className="text-slate-300 font-medium">{scene.facialExpressions}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 uppercase font-bold block">Lighting</span>
                        <span className="text-slate-300 font-medium">{scene.lighting}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 uppercase font-bold block">Punchline</span>
                        <span className="text-amber-400 font-bold">{scene.visualPunchline}</span>
                      </div>
                    </div>

                    {/* Negative prompt */}
                    <div className="text-[11px] text-slate-400 bg-slate-950/40 p-2.5 rounded-xl border border-slate-800/50">
                      <strong className="text-rose-400">Negative Prompt:</strong> {scene.negativePrompt}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: DIALOGUE & ANIMAL AUDIO TAB */}
          {activeTab === 'dialogue' && (
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-6">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <h3 className="text-lg font-black text-white">Dialogue & Animal Sound Design</h3>
                  <p className="text-xs text-slate-400">
                    Combining expressive character voices with comedic animal sound effects and punchline pauses.
                  </p>
                </div>
                <button
                  onClick={() => {
                    const text = project.dialogue.map(d => `${d.characterName}: "${d.dialogue}" (${d.animalSound || ''})`).join('\n');
                    handleCopyText(text, 'dialogue-tab');
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-all border border-slate-700"
                >
                  {copiedId === 'dialogue-tab' ? <Check className="w-3.5 h-3.5 text-teal-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedId === 'dialogue-tab' ? 'Copied' : 'Copy Dialogue'}</span>
                </button>
              </div>

              <div className="space-y-4">
                {project.dialogue.map((line, idx) => (
                  <div key={line.id} className="bg-slate-950 p-4 sm:p-5 rounded-2xl border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black text-teal-400">{line.characterName}</span>
                        <span className="text-[10px] text-slate-500 font-mono">Scene {line.sceneNumber}</span>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-900 text-slate-400 border border-slate-800">
                        Tone: {line.deliveryTone}
                      </span>
                    </div>

                    <p className="text-sm text-white font-semibold leading-relaxed">
                      "{line.dialogue}"
                    </p>

                    <div className="flex items-center gap-2 flex-wrap pt-1 text-xs">
                      {line.animalSound && (
                        <span className="px-2.5 py-1 rounded-xl bg-amber-500/10 text-amber-300 border border-amber-500/20 text-[11px] font-medium">
                          🐾 Animal Reaction: {line.animalSound}
                        </span>
                      )}
                      {line.soundEffect && (
                        <span className="px-2.5 py-1 rounded-xl bg-cyan-500/10 text-cyan-300 border border-cyan-500/20 text-[11px] font-medium">
                          🔊 Sound Effect: {line.soundEffect}
                        </span>
                      )}
                      <span className="px-2.5 py-1 rounded-xl bg-slate-900 text-slate-400 border border-slate-800 text-[11px]">
                        ⏱️ Pause: {line.pauseAfterMs}ms
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 6: AUDIO PLAN & ELEVENLABS TAB */}
          {activeTab === 'audio-plan' && (
            <div className="space-y-6">
              {/* ElevenLabs Generator Bar */}
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-black text-white">Narration & ElevenLabs Audio Studio</h3>
                    <p className="text-xs text-slate-400">
                      Generate real broadcast-quality audio narration or copy instructions directly to ElevenLabs.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleCopyText(project.narrationScript, 'copy-narration')}
                      className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition-all flex items-center gap-1.5"
                    >
                      {copiedId === 'copy-narration' ? <Check className="w-3.5 h-3.5 text-teal-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>Copy to ElevenLabs</span>
                    </button>

                    <button
                      onClick={handleGenerateElevenLabsAudio}
                      disabled={isGeneratingAudio}
                      className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-teal-400 to-emerald-400 hover:from-teal-300 hover:to-emerald-300 text-slate-950 text-xs font-black transition-all shadow-md shadow-teal-500/20 flex items-center gap-1.5 disabled:opacity-50"
                    >
                      {isGeneratingAudio ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Generating Audio...</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>Generate Audio via ElevenLabs</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {audioError && (
                  <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{audioError}</span>
                  </div>
                )}

                {/* Audio Player Widget */}
                <AudioPlayerWidget
                  audioUrl={realAudioUrl || undefined}
                  title={`${project.story.title} - Full Narration`}
                  subtitle="Natural Speech Delivery with Comedic Timing"
                  isRealAudio={!!realAudioUrl}
                  fallbackInstructionText="ElevenLabs API key is currently not configured on the server. You can audition voices using browser speech in Voice Studio or paste this script into ElevenLabs."
                />
              </div>

              {/* Character Voice Instructions Detailed Specs */}
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
                <h3 className="text-base font-black text-white">Voice Performance Directions</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {Object.entries(project.voiceInstructions).map(([charName, rawInst]) => {
                    const inst = rawInst as VoiceInstruction;
                    return (
                      <div key={charName} className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-2 text-xs">
                        <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                          <strong className="text-teal-400 text-sm">{charName}</strong>
                          <span className="text-slate-400">{inst.role}</span>
                        </div>
                        <div><strong className="text-slate-300">Mood & Emotion:</strong> <span className="text-slate-400">{inst.mood} ({inst.emotion})</span></div>
                        <div><strong className="text-slate-300">Speed & Pitch:</strong> <span className="text-slate-400">{inst.speakingSpeed} • {inst.pitch}</span></div>
                        <div><strong className="text-slate-300">Pronunciation:</strong> <span className="text-slate-400">{inst.pronunciationNotes}</span></div>
                        <div><strong className="text-slate-300">Pauses:</strong> <span className="text-slate-400">{inst.pauseInstructions}</span></div>
                        <div><strong className="text-slate-300">Laughs & Reactions:</strong> <span className="text-amber-400">{inst.reactionNotes}</span></div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 7: CAPTIONS TAB */}
          {activeTab === 'captions' && (
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-6">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <h3 className="text-lg font-black text-white">High-Retention Captions & Timings</h3>
                  <p className="text-xs text-slate-400">
                    Fast-paced YouTube Shorts subtitles with punchline keyword highlights and emojis.
                  </p>
                </div>
                <button
                  onClick={() => {
                    const text = project.captions.map(c => `[${c.timestamp}] ${c.text} ${c.emoji || ''}`).join('\n');
                    handleCopyText(text, 'captions-tab');
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-all border border-slate-700"
                >
                  {copiedId === 'captions-tab' ? <Check className="w-3.5 h-3.5 text-teal-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedId === 'captions-tab' ? 'Copied' : 'Copy Captions'}</span>
                </button>
              </div>

              <div className="space-y-3">
                {project.captions.map((cap, idx) => (
                  <div key={idx} className="flex items-center justify-between bg-slate-950 p-3.5 rounded-2xl border border-slate-800 text-xs">
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-teal-400 font-bold bg-teal-500/10 px-2 py-0.5 rounded-lg border border-teal-500/20">
                        {cap.timestamp}
                      </span>
                      <span className="text-white font-bold text-sm">
                        {cap.text} {cap.emoji}
                      </span>
                    </div>
                    {cap.emphasisWord && (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-amber-500/15 text-amber-300 border border-amber-500/30">
                        Emphasize: "{cap.emphasisWord}"
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 8: YOUTUBE DETAILS TAB */}
          {activeTab === 'youtube' && (
            <div className="space-y-6">
              {/* Titles */}
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
                <h3 className="text-lg font-black text-white">5 High-CTR YouTube Shorts Titles</h3>
                <div className="space-y-2">
                  {project.youtubeTitles.map((title, idx) => (
                    <div key={idx} className="flex items-center justify-between bg-slate-950 p-3.5 rounded-2xl border border-slate-800">
                      <span className="text-sm font-bold text-white leading-relaxed">{title}</span>
                      <button
                        onClick={() => handleCopyText(title, `title-${idx}`)}
                        className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors shrink-0 ml-2"
                        title="Copy Title"
                      >
                        {copiedId === `title-${idx}` ? <Check className="w-3.5 h-3.5 text-teal-400" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Description & Hashtags */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-black text-white">YouTube Description</h4>
                    <button
                      onClick={() => handleCopyText(project.youtubeDescription, 'desc')}
                      className="text-xs text-teal-400 font-bold flex items-center gap-1"
                    >
                      {copiedId === 'desc' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedId === 'desc' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <textarea
                    readOnly
                    value={project.youtubeDescription}
                    rows={6}
                    className="w-full bg-slate-950 border border-slate-800 rounded-2xl p-3 text-xs text-slate-300 focus:outline-none resize-none font-mono"
                  />
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-black text-white">Hashtags</h4>
                    <button
                      onClick={() => handleCopyText(project.hashtags.join(' '), 'tags')}
                      className="text-xs text-teal-400 font-bold flex items-center gap-1"
                    >
                      {copiedId === 'tags' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedId === 'tags' ? 'Copied' : 'Copy All'}</span>
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {project.hashtags.map((tag, idx) => (
                      <span key={idx} className="px-2.5 py-1 rounded-xl bg-slate-950 text-teal-300 border border-slate-800 text-xs font-mono">
                        {tag}
                      </span>
                    ))}
                  </div>

                  {/* Thumbnail Prompt */}
                  <div className="pt-3 border-t border-slate-800/80 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white">Thumbnail AI Prompt</span>
                      <button
                        onClick={() => handleCopyText(project.thumbnailPrompt, 'thumb-prompt')}
                        className="text-xs text-teal-400 font-bold flex items-center gap-1"
                      >
                        {copiedId === 'thumb-prompt' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedId === 'thumb-prompt' ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                    <p className="text-xs text-slate-400 bg-slate-950 p-3 rounded-xl border border-slate-800 leading-relaxed">
                      {project.thumbnailPrompt}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 9: CAPCUT EDITING PLAN */}
          {activeTab === 'capcut' && (
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <h3 className="text-lg font-black text-white">CapCut Editing Plan & Export Timeline</h3>
                  <p className="text-xs text-slate-400">
                    Step-by-step editing timeline with zoom keyframes, camera shake, and 1080x1920 9:16 export specs.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-xl bg-teal-500/15 text-teal-300 border border-teal-500/30 text-xs font-bold">
                    Export: {project.capcutEditingPlan.exportSettings.resolution} ({project.capcutEditingPlan.exportSettings.aspectRatio})
                  </span>
                </div>
              </div>

              {/* Music & Punchline Tips */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-1">
                  <span className="text-[10px] font-bold text-teal-400 uppercase tracking-wider flex items-center gap-1">
                    <Music className="w-3 h-3" />
                    Background Music Track
                  </span>
                  <p className="text-xs text-slate-300 leading-relaxed font-medium">
                    {project.capcutEditingPlan.backgroundMusicSuggestion}
                  </p>
                </div>

                <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-1">
                  <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    Punchline Emphasis Technique
                  </span>
                  <p className="text-xs text-slate-300 leading-relaxed font-medium">
                    {project.capcutEditingPlan.punchlineEmphasisTechnique}
                  </p>
                </div>
              </div>

              {/* Timeline Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[10px]">
                      <th className="py-2.5 px-3">Scene & Time</th>
                      <th className="py-2.5 px-3">Visual Action</th>
                      <th className="py-2.5 px-3">Audio & SFX</th>
                      <th className="py-2.5 px-3">Zoom / Shake</th>
                      <th className="py-2.5 px-3">Transition</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {project.capcutEditingPlan.timeline.map((t) => (
                      <tr key={t.scene} className="hover:bg-slate-800/30">
                        <td className="py-3 px-3 font-mono text-teal-400 font-bold whitespace-nowrap">
                          Scene {t.scene} ({t.duration})
                        </td>
                        <td className="py-3 px-3 text-slate-200 font-medium">{t.visualAction}</td>
                        <td className="py-3 px-3 text-slate-400">
                          <div>{t.audioTrack}</div>
                          {t.sfx && <div className="text-cyan-400 font-semibold text-[11px]">SFX: {t.sfx}</div>}
                        </td>
                        <td className="py-3 px-3 text-amber-300 font-semibold">{t.zoomShake}</td>
                        <td className="py-3 px-3 text-slate-400">{t.transition}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 10: EXPORT PACKAGE */}
          {activeTab === 'export' && (
            <div className="space-y-6">
              {/* ZIP Download Card */}
              <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 border border-slate-800 rounded-3xl p-6 shadow-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <FolderDown className="w-5 h-5 text-teal-400" />
                    <h3 className="text-lg font-black text-white">Complete Project Package (ZIP)</h3>
                  </div>
                  <p className="text-xs text-slate-400 max-w-xl leading-relaxed">
                    Downloads a zero-dependency ZIP archive containing all 13 production files (story, scene prompts, dialogue, voice instructions, sound effects, captions, titles, CapCut plan, and checklist).
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => downloadProjectZip(project)}
                  className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-teal-400 to-emerald-400 hover:from-teal-300 hover:to-emerald-300 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-xl shadow-teal-500/25 transition-all hover:scale-105 active:scale-95 shrink-0"
                >
                  <FolderDown className="w-4 h-4" />
                  <span>Download All Files (.ZIP)</span>
                </button>
              </div>

              {/* Individual Text Files Grid */}
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
                <h4 className="text-sm font-black text-white">Download Individual Files</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {buildProjectTextFiles(project).map((f) => (
                    <div
                      key={f.name}
                      className="bg-slate-950 p-3 rounded-2xl border border-slate-800 flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-2 truncate">
                        <FileText className="w-4 h-4 text-teal-400 shrink-0" />
                        <span className="font-mono text-slate-200 truncate">{f.name}</span>
                      </div>
                      <button
                        onClick={() => downloadTextFile(f.name, f.content)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-teal-300 transition-colors ml-2 shrink-0"
                        title={`Download ${f.name}`}
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Complete Production Checklist */}
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-black text-white">Production & Upload Checklist</h4>
                  <span className="text-xs text-slate-400 font-mono">
                    {project.productionChecklist.filter(c => c.completed).length} / {project.productionChecklist.length} Complete
                  </span>
                </div>

                <div className="space-y-2">
                  {project.productionChecklist.map((item) => (
                    <div
                      key={item.step}
                      onClick={() => {
                        const updatedChecklist = project.productionChecklist.map(c =>
                          c.step === item.step ? { ...c, completed: !c.completed } : c
                        );
                        const updated = { ...project, productionChecklist: updatedChecklist };
                        setProject(updated);
                        if (userProfile?.userId) {
                          saveCreatorProject(userProfile.userId, updated);
                        }
                      }}
                      className="flex items-start gap-3 bg-slate-950 p-3.5 rounded-2xl border border-slate-800 hover:border-slate-700 cursor-pointer transition-all select-none"
                    >
                      <span className={`w-5 h-5 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                        item.completed ? 'bg-teal-400 text-slate-950' : 'bg-slate-800 text-slate-600 border border-slate-700'
                      }`}>
                        {item.completed && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </span>
                      <div className="space-y-0.5">
                        <div className="text-xs font-bold text-white flex items-center gap-2">
                          <span>{item.task}</span>
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-900 text-slate-400 font-mono">
                            {item.category}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400">{item.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* My Projects Modal */}
      {isProjectsModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-2xl w-full p-6 space-y-5 shadow-2xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-2">
                <Folder className="w-5 h-5 text-teal-400" />
                <h3 className="text-lg font-black text-white">My Saved Creator Projects</h3>
              </div>
              <button
                onClick={() => setIsProjectsModalOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                ✕
              </button>
            </div>

            {savedProjects.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-xs">
                No saved creator projects yet. Generate your first video project to save!
              </div>
            ) : (
              <div className="space-y-3">
                {savedProjects.map((proj) => (
                  <div
                    key={proj.id}
                    className="bg-slate-950 p-4 rounded-2xl border border-slate-800 flex items-center justify-between gap-3 hover:border-teal-500/40 transition-all"
                  >
                    <div className="space-y-1 truncate">
                      <h4 className="text-sm font-extrabold text-white truncate">{proj.story.title}</h4>
                      <p className="text-xs text-slate-400 truncate">"{proj.prompt}"</p>
                      <span className="text-[10px] text-slate-500 font-mono block">
                        {new Date(proj.updatedAt || proj.createdAt).toLocaleString()} • {proj.duration}s • {proj.scenes.length} Scenes
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => {
                          setProject(proj);
                          setIsProjectsModalOpen(false);
                          setActiveTab('overview');
                        }}
                        className="px-3 py-1.5 rounded-xl bg-teal-500/20 hover:bg-teal-500/30 text-teal-300 text-xs font-bold border border-teal-500/30 transition-all"
                      >
                        Open
                      </button>

                      <button
                        onClick={() => handleDeleteProject(proj.id)}
                        className="p-1.5 rounded-xl text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                        title="Delete project"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
