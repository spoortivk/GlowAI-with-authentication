import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Mic,
  MicOff,
  Sparkles,
  Command,
  HelpCircle,
  X,
  CheckCircle2,
  Camera,
  History,
  Bot,
  FileText,
  ShoppingBag,
  User,
  Volume2
} from 'lucide-react';
import { VoiceCommandState } from '../hooks/useVoiceCommands';

interface VoiceCommandControlProps {
  voiceState: VoiceCommandState;
}

export const VoiceCommandControl: React.FC<VoiceCommandControlProps> = ({ voiceState }) => {
  const [showHelpModal, setShowHelpModal] = useState<boolean>(false);

  const {
    isSupported,
    isListening,
    transcript,
    lastCommand,
    statusMessage,
    toggleListening
  } = voiceState;

  if (!isSupported) {
    return null;
  }

  const commandsList = [
    {
      category: 'Hands-Free Actions & Shopping',
      commands: [
        { phrase: '"Start Scan" / "Begin Scan"', description: 'Navigates to scanner and starts the 10-second facial capture', icon: Camera, color: 'text-teal-400' },
        { phrase: '"Show Lenisa" / "Open Lenisa"', description: 'Opens the curated Lenisa (Laneige) luxury skincare collection', icon: Sparkles, color: 'text-pink-400' },
        { phrase: '"Open Shop" / "Cart"', description: 'Opens the Glow Care Marketplace and your active cart', icon: ShoppingBag, color: 'text-amber-400' }
      ]
    },
    {
      category: 'Tab Navigation',
      commands: [
        { phrase: '"Go to History"', description: 'Opens your past skin analysis timeline & Recharts score graph', icon: History, color: 'text-cyan-400' },
        { phrase: '"Go to Scanner" / "Camera"', description: 'Switches to the multi-spectral live camera scanner', icon: Camera, color: 'text-teal-400' },
        { phrase: '"Go to Report"', description: 'Opens your latest generated diagnostic report and zone map', icon: FileText, color: 'text-indigo-400' },
        { phrase: '"Go to Assistant" / "Chat"', description: 'Opens the multilingual Glow Skincare Assistant', icon: Bot, color: 'text-emerald-400' },
        { phrase: '"Go to Science" / "Engine"', description: 'Explores the GlowAI multi-spectral hardware architecture', icon: Sparkles, color: 'text-amber-400' }
      ]
    },
    {
      category: 'Profile & Help',
      commands: [
        { phrase: '"Open Profile"', description: 'Edits your skin profile, age, and conditions', icon: User, color: 'text-purple-400' },
        { phrase: '"Help" / "Commands"', description: 'Displays this voice command assistant cheat sheet', icon: HelpCircle, color: 'text-sky-400' }
      ]
    }
  ];


  return (
    <>
      {/* Floating Bottom-Right Voice Status Bar */}
      <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end gap-2.5 pointer-events-none">
        
        {/* Animated Speech Recognition Feedback Bubble */}
        <AnimatePresence>
          {isListening && (
            <motion.div
              initial={{ opacity: 0, y: 15, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              className="pointer-events-auto bg-slate-900/95 border border-teal-500/40 rounded-2xl p-3.5 shadow-2xl backdrop-blur-xl max-w-sm text-xs text-slate-100 space-y-2"
            >
              <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-2">
                <div className="flex items-center gap-2">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-teal-500" />
                  </span>
                  <span className="font-extrabold text-teal-300 uppercase text-[10px] tracking-wider font-mono">
                    Voice Control Active
                  </span>
                </div>

                <button
                  onClick={() => setShowHelpModal(true)}
                  className="text-[10px] text-slate-400 hover:text-teal-300 underline flex items-center gap-1 font-semibold"
                >
                  <Command className="w-3 h-3" />
                  <span>Commands</span>
                </button>
              </div>

              <div className="space-y-1">
                <p className="text-slate-300 font-medium text-[11px] leading-relaxed">
                  {statusMessage}
                </p>
                {transcript && (
                  <p className="text-[10px] text-slate-400 font-mono italic truncate max-w-[280px]">
                    Heard: "{transcript}"
                  </p>
                )}
              </div>

              {lastCommand && (
                <div className="flex items-center gap-1.5 pt-1.5 border-t border-slate-800/80 text-[11px] text-emerald-400 font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Executed: {lastCommand}</span>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Floating Toggle Button with Sound Waves */}
        <div className="pointer-events-auto flex items-center gap-2">
          
          <button
            onClick={() => setShowHelpModal(true)}
            title="Voice Commands Guide"
            className="w-10 h-10 rounded-2xl bg-slate-900/90 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white flex items-center justify-center shadow-xl backdrop-blur-md transition-all group"
          >
            <HelpCircle className="w-4 h-4 group-hover:scale-110 transition-transform" />
          </button>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={toggleListening}
            title={isListening ? 'Stop Voice Commands' : 'Start Voice Commands'}
            className={`relative flex items-center gap-2.5 px-4 py-3 rounded-2xl font-bold text-xs shadow-2xl transition-all border ${
              isListening
                ? 'bg-gradient-to-r from-teal-500 to-emerald-400 text-slate-950 border-teal-300 shadow-teal-500/30'
                : 'bg-slate-900/95 hover:bg-slate-800 text-slate-200 border-slate-800 hover:border-teal-500/40'
            }`}
          >
            {/* Animated Audio Equalizer Bars when listening */}
            {isListening ? (
              <div className="flex items-center gap-0.5 h-4">
                <span className="w-1 bg-slate-950 rounded-full animate-bounce [animation-delay:-0.3s] h-3" />
                <span className="w-1 bg-slate-950 rounded-full animate-bounce [animation-delay:-0.15s] h-4" />
                <span className="w-1 bg-slate-950 rounded-full animate-bounce h-2.5" />
                <span className="w-1 bg-slate-950 rounded-full animate-bounce [animation-delay:-0.2s] h-3.5" />
              </div>
            ) : (
              <Mic className="w-4 h-4 text-teal-400" />
            )}

            <span>{isListening ? 'Listening...' : 'Voice Control'}</span>
          </motion.button>

        </div>
      </div>

      {/* Voice Commands Cheat Sheet Modal */}
      <AnimatePresence>
        {showHelpModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-slate-900 border border-slate-800 rounded-3xl max-w-xl w-full p-6 space-y-6 shadow-2xl relative text-slate-100 max-h-[90vh] overflow-y-auto"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-teal-500/10 border border-teal-500/20 text-teal-400 flex items-center justify-center">
                    <Mic className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-white flex items-center gap-2">
                      <span>Web Speech Voice Commands</span>
                      <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-teal-500/20 text-teal-300 border border-teal-500/30">
                        Hands-Free
                      </span>
                    </h2>
                    <p className="text-xs text-slate-400">
                      Speak clearly into your microphone to navigate between views or trigger scans.
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setShowHelpModal(false)}
                  className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Commands List by Category */}
              <div className="space-y-4">
                {commandsList.map((cat, idx) => (
                  <div key={idx} className="space-y-2">
                    <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                      {cat.category}
                    </h3>
                    <div className="space-y-2">
                      {cat.commands.map((cmd, cIdx) => {
                        const Icon = cmd.icon;
                        return (
                          <div
                            key={cIdx}
                            className="bg-slate-950 p-3 rounded-2xl border border-slate-800/80 flex items-start justify-between gap-3 hover:border-slate-700 transition-colors"
                          >
                            <div className="flex items-start gap-3">
                              <div className={`p-2 rounded-xl bg-slate-900 border border-slate-800 ${cmd.color} shrink-0 mt-0.5`}>
                                <Icon className="w-4 h-4" />
                              </div>
                              <div>
                                <p className="text-xs font-bold text-white font-mono">
                                  {cmd.phrase}
                                </p>
                                <p className="text-[11px] text-slate-400 mt-0.5">
                                  {cmd.description}
                                </p>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {/* Action Button */}
              <div className="pt-2 flex items-center justify-between border-t border-slate-800">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <Volume2 className="w-4 h-4 text-teal-400" />
                  <span>Audio chime & speech confirmation enabled</span>
                </div>

                <button
                  onClick={() => {
                    setShowHelpModal(false);
                    if (!isListening) toggleListening();
                  }}
                  className="px-5 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs shadow-lg shadow-teal-500/20 transition-all flex items-center gap-2"
                >
                  <Mic className="w-4 h-4" />
                  <span>{isListening ? 'Close & Keep Listening' : 'Enable Microphone Now'}</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
