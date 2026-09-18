import React, { useState } from 'react';
import {
  Film,
  Sparkles,
  Sliders,
  Play,
  Clock,
  Ratio,
  Palette,
  Volume2,
  Music,
  Smile,
  Subtitles,
  ChevronDown,
  ChevronUp,
  Wand2,
  User,
  Zap,
  Loader2,
  Check
} from 'lucide-react';
import { VideoGenerationConfig } from '../../types';

interface DynamicVideoConfigCardProps {
  config: VideoGenerationConfig;
  onGenerate: (config: VideoGenerationConfig) => void;
  onUpdateConfig?: (updated: VideoGenerationConfig) => void;
  onConversationalEdit?: (modificationPrompt: string) => void;
  isGenerating?: boolean;
}

export const DynamicVideoConfigCard: React.FC<DynamicVideoConfigCardProps> = ({
  config,
  onGenerate,
  onUpdateConfig,
  onConversationalEdit,
  isGenerating = false
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [localConfig, setLocalConfig] = useState<VideoGenerationConfig>(config);

  const durationOptions = [10, 15, 20, 30, 45, 60, 180];
  const aspectOptions: Array<{ label: string; value: '9:16' | '16:9'; format: 'YouTube Short' | 'YouTube Video'; icon: string }> = [
    { label: '9:16 Vertical (Shorts)', value: '9:16', format: 'YouTube Short', icon: '📱' },
    { label: '16:9 Landscape (Video)', value: '16:9', format: 'YouTube Video', icon: '🖥️' }
  ];
  const styleOptions: Array<VideoGenerationConfig['visualStyle']> = [
    'Photorealistic',
    '3D Pixar Cartoon',
    'Cinematic',
    'Anime / Manga',
    'Documentary',
    'Claymation'
  ];
  const toneOptions = [
    'Funny & Viral',
    'Dramatic & Cinematic',
    'Educational & Fast-Paced',
    'Whimsical & Cute',
    'Dark & Mysterious',
    'Inspiring & Uplifting'
  ];

  const suggestionPills = [
    localConfig.duration === 15 ? 'Make it 30s' : 'Make it 15s',
    localConfig.aspectRatio === '9:16' ? 'Change to 16:9' : 'Change to 9:16',
    localConfig.visualStyle === '3D Pixar Cartoon' ? 'Make it Photorealistic' : 'Make it 3D Pixar Cartoon',
    'Make it funnier',
    localConfig.captions ? 'Turn off captions' : 'Turn on captions',
    'Use female narrator'
  ];

  const updateSetting = <K extends keyof VideoGenerationConfig>(key: K, value: VideoGenerationConfig[K]) => {
    const updated = { ...localConfig, [key]: value };
    // Synchronize format if aspectRatio changes
    if (key === 'aspectRatio') {
      updated.format = value === '16:9' ? 'YouTube Video' : 'YouTube Short';
    }
    setLocalConfig(updated);
    onUpdateConfig?.(updated);
  };

  const handlePillClick = (pill: string) => {
    if (onConversationalEdit) {
      onConversationalEdit(pill);
    } else {
      // Local quick apply
      if (pill.includes('15s')) updateSetting('duration', 15);
      else if (pill.includes('30s')) updateSetting('duration', 30);
      else if (pill.includes('16:9')) updateSetting('aspectRatio', '16:9');
      else if (pill.includes('9:16')) updateSetting('aspectRatio', '9:16');
      else if (pill.includes('Photorealistic')) updateSetting('visualStyle', 'Photorealistic');
      else if (pill.includes('3D Pixar Cartoon')) updateSetting('visualStyle', '3D Pixar Cartoon');
      else if (pill.includes('Turn off captions')) updateSetting('captions', false);
      else if (pill.includes('Turn on captions')) updateSetting('captions', true);
    }
  };

  return (
    <div className="w-full my-3 rounded-2xl border border-purple-500/30 bg-gradient-to-br from-slate-900/95 via-purple-950/40 to-slate-900/95 p-5 shadow-2xl backdrop-blur-xl text-white">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-purple-500/20 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-tr from-pink-500 to-purple-600 shadow-lg shadow-purple-500/30">
            <Film className="h-6 w-6 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold tracking-tight text-white sm:text-lg">
                AI Video Blueprint
              </h3>
              <span className="inline-flex items-center rounded-full bg-purple-500/20 px-2.5 py-0.5 text-xs font-semibold text-purple-300 border border-purple-500/30">
                <Sparkles className="mr-1 h-3 w-3 text-pink-400" />
                {localConfig.category.toUpperCase()}
              </span>
            </div>
            <p className="text-xs text-slate-300">
              {localConfig.format} • {localConfig.aspectRatio} • {localConfig.duration}s
            </p>
          </div>
        </div>

        <button
          onClick={() => setIsEditing(!isEditing)}
          className="flex items-center gap-1.5 rounded-xl border border-purple-400/30 bg-purple-950/60 px-3 py-1.5 text-xs font-medium text-purple-200 hover:bg-purple-900/60 hover:text-white transition-all duration-200"
        >
          <Sliders className="h-3.5 w-3.5 text-pink-400" />
          {isEditing ? 'Hide Settings' : 'Edit Settings'}
          {isEditing ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
      </div>

      {/* Idea Summary Card */}
      <div className="mt-4 rounded-xl border border-white/10 bg-white/5 p-3.5">
        <div className="flex items-start gap-2.5">
          <Wand2 className="h-4 w-4 text-pink-400 shrink-0 mt-0.5" />
          <div>
            <span className="text-xs font-semibold text-pink-300 uppercase tracking-wider block mb-0.5">
              Detected Story Concept
            </span>
            <p className="text-sm font-medium text-slate-100 leading-snug">
              {localConfig.ideaSummary || localConfig.prompt}
            </p>
          </div>
        </div>
      </div>

      {/* Quick Specs Grid */}
      <div className="mt-3.5 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        <div className="rounded-lg border border-white/5 bg-slate-800/40 p-2.5">
          <div className="flex items-center gap-1.5 text-slate-400 mb-1">
            <Clock className="h-3.5 w-3.5 text-blue-400" />
            <span>Duration</span>
          </div>
          <span className="font-semibold text-slate-200">{localConfig.duration} Seconds</span>
        </div>

        <div className="rounded-lg border border-white/5 bg-slate-800/40 p-2.5">
          <div className="flex items-center gap-1.5 text-slate-400 mb-1">
            <Ratio className="h-3.5 w-3.5 text-pink-400" />
            <span>Aspect Ratio</span>
          </div>
          <span className="font-semibold text-slate-200">{localConfig.aspectRatio}</span>
        </div>

        <div className="rounded-lg border border-white/5 bg-slate-800/40 p-2.5">
          <div className="flex items-center gap-1.5 text-slate-400 mb-1">
            <Palette className="h-3.5 w-3.5 text-purple-400" />
            <span>Style</span>
          </div>
          <span className="font-semibold text-slate-200 truncate block">{localConfig.visualStyle}</span>
        </div>

        <div className="rounded-lg border border-white/5 bg-slate-800/40 p-2.5">
          <div className="flex items-center gap-1.5 text-slate-400 mb-1">
            <Smile className="h-3.5 w-3.5 text-amber-400" />
            <span>Tone</span>
          </div>
          <span className="font-semibold text-slate-200 truncate block">{localConfig.tone}</span>
        </div>
      </div>

      {/* Characters Pill List */}
      {localConfig.characters && localConfig.characters.length > 0 && (
        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-400 flex items-center gap-1">
            <User className="h-3 w-3 text-pink-400" />
            Characters:
          </span>
          {localConfig.characters.map((c, i) => (
            <span
              key={c.id || i}
              className="inline-flex items-center rounded-full bg-slate-800/80 border border-purple-500/20 px-2.5 py-1 text-xs font-medium text-slate-200"
            >
              <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-emerald-400" />
              {c.name}
              {c.role && <span className="ml-1 text-slate-400">({c.role})</span>}
            </span>
          ))}
        </div>
      )}

      {/* Voice & Sound Badges */}
      <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-slate-300">
        <span className="inline-flex items-center gap-1 rounded-md bg-purple-900/30 px-2 py-0.5 border border-purple-500/20 text-purple-300">
          <Volume2 className="h-3 w-3 text-purple-400" />
          {localConfig.voiceMode || 'Multi-Character Voice'}
        </span>
        <span className="inline-flex items-center gap-1 rounded-md bg-pink-900/30 px-2 py-0.5 border border-pink-500/20 text-pink-300">
          <Music className="h-3 w-3 text-pink-400" />
          {localConfig.musicStyle || 'Dynamic Music'}
        </span>
        <span className="inline-flex items-center gap-1 rounded-md bg-blue-900/30 px-2 py-0.5 border border-blue-500/20 text-blue-300">
          <Subtitles className="h-3 w-3 text-blue-400" />
          Captions: {localConfig.captions ? 'ON' : 'OFF'}
        </span>
      </div>

      {/* Expandable Interactive Edit Settings Panel */}
      {isEditing && (
        <div className="mt-4 rounded-xl border border-purple-500/30 bg-slate-950/70 p-4 space-y-4 animate-in fade-in duration-200">
          {/* Duration Chips */}
          <div>
            <label className="text-xs font-semibold text-slate-300 mb-1.5 block">
              Video Duration (Seconds):
            </label>
            <div className="flex flex-wrap gap-2">
              {durationOptions.map((sec) => (
                <button
                  key={sec}
                  onClick={() => updateSetting('duration', sec)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${
                    localConfig.duration === sec
                      ? 'bg-gradient-to-r from-pink-500 to-purple-600 text-white shadow-md shadow-purple-500/20'
                      : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {sec}s
                </button>
              ))}
            </div>
          </div>

          {/* Aspect Ratio Toggle */}
          <div>
            <label className="text-xs font-semibold text-slate-300 mb-1.5 block">
              Format & Aspect Ratio:
            </label>
            <div className="grid grid-cols-2 gap-2">
              {aspectOptions.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => {
                    updateSetting('aspectRatio', opt.value);
                    updateSetting('format', opt.format);
                  }}
                  className={`p-2.5 rounded-lg text-xs font-medium flex items-center justify-center gap-2 transition-all ${
                    localConfig.aspectRatio === opt.value
                      ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold shadow-md'
                      : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <span>{opt.icon}</span>
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Visual Style Selection */}
          <div>
            <label className="text-xs font-semibold text-slate-300 mb-1.5 block">
              Visual Style:
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {styleOptions.map((style) => (
                <button
                  key={style}
                  onClick={() => updateSetting('visualStyle', style)}
                  className={`p-2 rounded-lg text-xs transition-all text-center ${
                    localConfig.visualStyle === style
                      ? 'bg-purple-600/80 border border-purple-400 text-white font-semibold'
                      : 'bg-slate-800/60 border border-white/5 text-slate-300 hover:bg-slate-700/60'
                  }`}
                >
                  {style}
                </button>
              ))}
            </div>
          </div>

          {/* Tone Selector */}
          <div>
            <label className="text-xs font-semibold text-slate-300 mb-1.5 block">
              Tone & Atmosphere:
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {toneOptions.map((tone) => (
                <button
                  key={tone}
                  onClick={() => updateSetting('tone', tone)}
                  className={`p-2 rounded-lg text-xs transition-all text-center ${
                    localConfig.tone === tone
                      ? 'bg-pink-600/80 border border-pink-400 text-white font-semibold'
                      : 'bg-slate-800/60 border border-white/5 text-slate-300 hover:bg-slate-700/60'
                  }`}
                >
                  {tone}
                </button>
              ))}
            </div>
          </div>

          {/* Captions & Mode Toggles */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10 text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={localConfig.captions}
                onChange={(e) => updateSetting('captions', e.target.checked)}
                className="rounded border-slate-700 bg-slate-800 text-purple-600 focus:ring-purple-500 h-4 w-4"
              />
              <span>Include animated high-retention captions</span>
            </label>

            <div className="flex items-center gap-1.5">
              <span className="text-slate-400">Mode:</span>
              <button
                onClick={() => updateSetting('mode', 'fast')}
                className={`px-2.5 py-1 rounded text-xs ${
                  localConfig.mode === 'fast'
                    ? 'bg-amber-500/30 border border-amber-400 text-amber-200 font-semibold'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                Fast (10s Clip)
              </button>
              <button
                onClick={() => updateSetting('mode', 'high_quality')}
                className={`px-2.5 py-1 rounded text-xs ${
                  localConfig.mode === 'high_quality'
                    ? 'bg-purple-500/30 border border-purple-400 text-purple-200 font-semibold'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                High Quality
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Conversational Suggestion Pills */}
      <div className="mt-4 pt-3 border-t border-white/10">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-medium text-slate-400 flex items-center gap-1">
            <Zap className="h-3 w-3 text-amber-400" />
            Quick conversational tweaks:
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {suggestionPills.map((pill, idx) => (
            <button
              key={idx}
              disabled={isGenerating}
              onClick={() => handlePillClick(pill)}
              className="rounded-full bg-slate-800/80 hover:bg-purple-900/50 border border-purple-500/20 px-2.5 py-1 text-xs text-slate-300 hover:text-white transition-all duration-150 disabled:opacity-50"
            >
              💬 "{pill}"
            </button>
          ))}
        </div>
      </div>

      {/* Primary Action Button: Generate Video */}
      <div className="mt-4 pt-3">
        <button
          onClick={() => onGenerate(localConfig)}
          disabled={isGenerating}
          className={`w-full py-3.5 px-6 rounded-xl font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-xl transition-all duration-200 ${
            isGenerating
              ? 'bg-purple-900/60 text-purple-200 cursor-not-allowed border border-purple-500/30'
              : 'bg-gradient-to-r from-pink-500 via-purple-600 to-indigo-600 hover:from-pink-400 hover:via-purple-500 hover:to-indigo-500 text-white shadow-purple-500/30 hover:shadow-purple-500/50 hover:scale-[1.01] active:scale-[0.99]'
          }`}
        >
          {isGenerating ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin text-pink-400" />
              <span>Directing & Generating Video (~30-60s)...</span>
            </>
          ) : (
            <>
              <Play className="h-5 w-5 fill-white text-white" />
              <span>Generate Video ({localConfig.duration}s • {localConfig.aspectRatio})</span>
            </>
          )}
        </button>
        <p className="mt-2 text-center text-xs text-slate-400">
          Uses Kling AI & Runway Gen-3 video clips, ElevenLabs voice narration, and FFmpeg MP4 assembly.
        </p>
      </div>
    </div>
  );
};
export default DynamicVideoConfigCard;
