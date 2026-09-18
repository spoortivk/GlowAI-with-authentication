import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Bot, Sparkles } from 'lucide-react';

interface TypingIndicatorProps {
  languageName?: string;
  size?: 'sm' | 'md';
  compact?: boolean;
}

export const TypingIndicator: React.FC<TypingIndicatorProps> = ({
  languageName,
  size = 'md',
  compact = false
}) => {
  const [phaseIndex, setPhaseIndex] = useState(0);

  const statusPhrases = [
    languageName ? `Analyzing in ${languageName}...` : 'Analyzing your query...',
    'Consulting dermatological knowledge...',
    'Formulating personalized skin regimen...',
    'Synthesizing clinical recommendations...'
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setPhaseIndex((prev) => (prev + 1) % statusPhrases.length);
    }, 2200);
    return () => clearInterval(interval);
  }, [statusPhrases.length]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -6, scale: 0.96 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className={`flex items-start gap-3 ${compact ? 'max-w-fit' : ''}`}
    >
      {/* Animated Bot Avatar with Pulsing Radar Ring */}
      <div className="relative shrink-0 mt-0.5">
        <div
          className={`${
            size === 'sm' ? 'w-7 h-7' : 'w-9 h-9'
          } rounded-2xl bg-gradient-to-tr from-teal-500/20 via-slate-800 to-cyan-500/20 border border-teal-500/40 text-teal-300 flex items-center justify-center shadow-lg shadow-teal-500/10`}
        >
          <Bot className={`${size === 'sm' ? 'w-4 h-4' : 'w-5 h-5'} animate-pulse`} />
        </div>
        {/* Glow Radar Wave */}
        <span className="absolute -inset-1 rounded-2xl bg-teal-400/20 animate-ping pointer-events-none" />
      </div>

      {/* Bubble Container */}
      <div
        className={`rounded-2xl ${
          size === 'sm' ? 'p-3' : 'p-3.5 sm:p-4'
        } bg-slate-900/90 border border-slate-700/80 backdrop-blur-md shadow-xl text-slate-200 rounded-tl-none space-y-2`}
      >
        {/* Bouncing Dots Wave */}
        <div className="flex items-center gap-1.5">
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className={`rounded-full bg-gradient-to-r from-teal-400 to-cyan-400 ${
                size === 'sm' ? 'w-2 h-2' : 'w-2.5 h-2.5'
              }`}
              animate={{
                y: [0, -6, 0],
                opacity: [0.4, 1, 0.4],
                scale: [0.85, 1.2, 0.85],
              }}
              transition={{
                duration: 1.1,
                repeat: Infinity,
                delay: i * 0.18,
                ease: 'easeInOut',
              }}
            />
          ))}

          <span className="text-[10px] font-mono font-bold text-teal-400/90 ml-1.5 tracking-wider uppercase">
            Typing
          </span>
        </div>

        {/* Dynamic Contextual Text & Sparkle */}
        {!compact && (
          <motion.div
            key={phaseIndex}
            initial={{ opacity: 0, x: -4 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 4 }}
            transition={{ duration: 0.3 }}
            className="flex items-center gap-1.5 text-[11px] text-slate-400 font-medium"
          >
            <Sparkles className="w-3 h-3 text-teal-400 shrink-0 animate-spin" />
            <span className="truncate">{statusPhrases[phaseIndex]}</span>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
};
