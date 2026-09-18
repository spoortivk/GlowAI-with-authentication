import React, { useState, useEffect } from 'react';
import {
  HUMAN_VOICES,
  CHARACTER_VOICES,
  ALL_VOICE_OPTIONS,
  getVoiceById
} from './voiceLibraryData';
import { VoiceOption, VoiceAssignment } from '../../types';
import {
  Volume2,
  VolumeX,
  Play,
  Square,
  Sparkles,
  Check,
  User,
  Smile,
  Sliders,
  Copy,
  CheckCheck
} from 'lucide-react';

interface VoiceStudioSectionProps {
  voiceAssignments: Record<string, VoiceAssignment>;
  onUpdateVoiceAssignment: (slot: string, assignment: VoiceAssignment) => void;
  characterSlots?: { id: string; label: string; defaultVoiceId: string }[];
}

export const VoiceStudioSection: React.FC<VoiceStudioSectionProps> = ({
  voiceAssignments,
  onUpdateVoiceAssignment,
  characterSlots = [
    { id: 'narrator', label: 'Narrator', defaultVoiceId: 'voice-comedy-narrator' },
    { id: 'character1', label: 'Character 1 (e.g. Cat)', defaultVoiceId: 'voice-funny-cat' },
    { id: 'character2', label: 'Character 2 (e.g. Dog)', defaultVoiceId: 'voice-funny-dog' },
    { id: 'character3', label: 'Character 3 (Supporting)', defaultVoiceId: 'voice-cute-mouse' }
  ]
}) => {
  const [activeCategory, setActiveCategory] = useState<'all' | 'human' | 'character'>('all');
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);
  const [targetSlot, setTargetSlot] = useState<string>('narrator');
  const [copiedText, setCopiedText] = useState<string | null>(null);

  // Active fine-tuning sliders for target slot
  const currentAssignment = voiceAssignments[targetSlot] || {
    voiceId: 'voice-comedy-narrator',
    voiceName: 'Comedy Narrator',
    pitch: 1.0,
    speed: 1.0,
    emotion: 'Playful Comedy'
  };

  // Stop speaking when component unmounts
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handlePreviewVoice = (voice: VoiceOption, customPitch?: number, customSpeed?: number) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      alert('Speech synthesis is not supported on this browser.');
      return;
    }

    if (playingVoiceId === voice.id) {
      window.speechSynthesis.cancel();
      setPlayingVoiceId(null);
      return;
    }

    window.speechSynthesis.cancel();
    setPlayingVoiceId(voice.id);

    const utterance = new SpeechSynthesisUtterance(voice.sampleLine);
    utterance.pitch = customPitch ?? voice.webSpeechPitch;
    utterance.rate = customSpeed ?? voice.webSpeechRate;

    // Pick best English voice available
    const voices = window.speechSynthesis.getVoices();
    const matchedVoice =
      voices.find((v) =>
        voice.genderOrStyle.toLowerCase().includes('female')
          ? v.lang.startsWith('en') && (v.name.includes('Female') || v.name.includes('Zira') || v.name.includes('Samantha'))
          : v.lang.startsWith('en') && (v.name.includes('Male') || v.name.includes('David') || v.name.includes('Daniel'))
      ) || voices.find((v) => v.lang.startsWith('en'));

    if (matchedVoice) {
      utterance.voice = matchedVoice;
    }

    utterance.onend = () => setPlayingVoiceId(null);
    utterance.onerror = () => setPlayingVoiceId(null);

    window.speechSynthesis.speak(utterance);
  };

  const handleSelectVoiceForSlot = (voice: VoiceOption) => {
    onUpdateVoiceAssignment(targetSlot, {
      voiceId: voice.id,
      voiceName: voice.name,
      pitch: voice.webSpeechPitch,
      speed: voice.webSpeechRate,
      emotion: voice.mood
    });
  };

  const displayedVoices =
    activeCategory === 'all'
      ? ALL_VOICE_OPTIONS
      : activeCategory === 'human'
      ? HUMAN_VOICES
      : CHARACTER_VOICES;

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(id);
    setTimeout(() => setCopiedText(null), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Voice Role Assign Bar & Fine-Tuning Inspector */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-2xl space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-teal-500/10 text-teal-400 border border-teal-500/20">
                <Sliders className="w-5 h-5" />
              </span>
              <div>
                <h3 className="text-base sm:text-lg font-black text-white tracking-wide">
                  Voice Role Studio & Assignment
                </h3>
                <p className="text-xs text-slate-400">
                  Assign distinct, consistent voices to each role in your comedy video.
                </p>
              </div>
            </div>
          </div>

          {/* Slot Selector */}
          <div className="flex items-center gap-1.5 bg-slate-950 p-1.5 rounded-2xl border border-slate-800 self-start sm:self-auto">
            {characterSlots.map((slot) => {
              const assigned = voiceAssignments[slot.id];
              const isSelected = targetSlot === slot.id;
              return (
                <button
                  key={slot.id}
                  onClick={() => setTargetSlot(slot.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    isSelected
                      ? 'bg-teal-400 text-slate-950 shadow-md shadow-teal-500/25'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                  }`}
                >
                  <span>{slot.label.split(' ')[0]}</span>
                  {assigned && (
                    <span className="ml-1.5 opacity-70 font-normal hidden lg:inline text-[11px]">
                      ({assigned.voiceName.split(' ')[0]})
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Slot Details & Sliders */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-950/60 rounded-2xl p-4 border border-slate-800/80">
          <div>
            <span className="text-[11px] font-bold text-teal-400 uppercase tracking-wider block mb-1">
              Active Role: {characterSlots.find((s) => s.id === targetSlot)?.label}
            </span>
            <div className="text-sm font-extrabold text-white">
              {currentAssignment.voiceName}
            </div>
            <div className="text-xs text-slate-400 mt-1 flex items-center gap-2">
              <span>Mood: {currentAssignment.emotion}</span>
            </div>
          </div>

          {/* Pitch Slider */}
          <div className="space-y-1">
            <div className="flex justify-between text-xs font-semibold text-slate-300">
              <span>Pitch Tuning</span>
              <span className="font-mono text-teal-400">{currentAssignment.pitch.toFixed(2)}x</span>
            </div>
            <input
              type="range"
              min="0.5"
              max="2.0"
              step="0.05"
              value={currentAssignment.pitch}
              onChange={(e) => {
                const pitch = parseFloat(e.target.value);
                onUpdateVoiceAssignment(targetSlot, { ...currentAssignment, pitch });
              }}
              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-teal-400"
            />
            <div className="flex justify-between text-[10px] text-slate-500">
              <span>Deep</span>
              <span>Normal</span>
              <span>High / Squeaky</span>
            </div>
          </div>

          {/* Speed Slider */}
          <div className="space-y-1">
            <div className="flex justify-between text-xs font-semibold text-slate-300">
              <span>Speaking Speed</span>
              <span className="font-mono text-teal-400">{currentAssignment.speed.toFixed(2)}x</span>
            </div>
            <input
              type="range"
              min="0.6"
              max="1.6"
              step="0.05"
              value={currentAssignment.speed}
              onChange={(e) => {
                const speed = parseFloat(e.target.value);
                onUpdateVoiceAssignment(targetSlot, { ...currentAssignment, speed });
              }}
              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-teal-400"
            />
            <div className="flex justify-between text-[10px] text-slate-500">
              <span>Deliberate</span>
              <span>Natural</span>
              <span>Rapid Comedic</span>
            </div>
          </div>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2 bg-slate-900 p-1.5 rounded-2xl border border-slate-800">
          <button
            onClick={() => setActiveCategory('all')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
              activeCategory === 'all'
                ? 'bg-slate-800 text-teal-300 border border-teal-500/30 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            All Voices ({ALL_VOICE_OPTIONS.length})
          </button>
          <button
            onClick={() => setActiveCategory('human')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
              activeCategory === 'human'
                ? 'bg-slate-800 text-teal-300 border border-teal-500/30 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Human Voices ({HUMAN_VOICES.length})
          </button>
          <button
            onClick={() => setActiveCategory('character')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
              activeCategory === 'character'
                ? 'bg-slate-800 text-teal-300 border border-teal-500/30 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Character & Animal Voices ({CHARACTER_VOICES.length})
          </button>
        </div>

        <span className="text-xs text-slate-400">
          Click <strong className="text-teal-400">Select for {characterSlots.find(s => s.id === targetSlot)?.label.split(' ')[0]}</strong> to assign a voice.
        </span>
      </div>

      {/* Voice Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {displayedVoices.map((voice) => {
          const isCurrentlyPlaying = playingVoiceId === voice.id;
          const isAssignedToActiveSlot = currentAssignment.voiceId === voice.id;

          return (
            <div
              key={voice.id}
              className={`rounded-3xl p-5 border transition-all relative flex flex-col justify-between overflow-hidden ${
                isAssignedToActiveSlot
                  ? 'bg-slate-900 border-teal-500/50 shadow-lg shadow-teal-500/10 ring-1 ring-teal-500/30'
                  : 'bg-slate-900/80 hover:bg-slate-900 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div>
                {/* Header tags */}
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span
                    className={`text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                      voice.category === 'human'
                        ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
                        : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                    }`}
                  >
                    {voice.category === 'human' ? 'Human Voice' : 'Character Voice'}
                  </span>

                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                    Energy: {voice.energyLevel}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <h4 className="text-base font-black text-white">{voice.name}</h4>
                  {isAssignedToActiveSlot && (
                    <span className="w-5 h-5 rounded-full bg-teal-400 text-slate-950 flex items-center justify-center text-xs font-bold shadow-sm">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </span>
                  )}
                </div>

                <p className="text-xs text-teal-400/90 font-medium mt-0.5">
                  {voice.characterType} • {voice.genderOrStyle}
                </p>

                <p className="text-xs text-slate-400 mt-2 line-clamp-2 leading-relaxed">
                  {voice.description}
                </p>

                {voice.animalSoundCue && (
                  <div className="mt-2.5 p-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-300 flex items-center gap-1.5">
                    <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />
                    <span className="truncate">Animal Cue: {voice.animalSoundCue}</span>
                  </div>
                )}

                {/* Sample line */}
                <div className="mt-3 p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/80 text-[11px] text-slate-300 italic">
                  "{voice.sampleLine}"
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handlePreviewVoice(voice)}
                  className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-sm ${
                    isCurrentlyPlaying
                      ? 'bg-rose-500 hover:bg-rose-600 text-white animate-pulse'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
                  }`}
                  title="Audition voice in browser"
                >
                  {isCurrentlyPlaying ? (
                    <>
                      <Square className="w-3.5 h-3.5" />
                      <span>Stop</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3.5 h-3.5 text-teal-400" />
                      <span>Preview</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectVoiceForSlot(voice)}
                  className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                    isAssignedToActiveSlot
                      ? 'bg-teal-500 text-slate-950 shadow-md shadow-teal-500/20'
                      : 'bg-teal-500/20 hover:bg-teal-500/30 text-teal-300 border border-teal-500/30'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{isAssignedToActiveSlot ? 'Assigned' : 'Select'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
