import React, { useEffect, useState } from 'react';
import { motion, useSpring } from 'motion/react';

export const CustomCursor: React.FC = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [isInteractive, setIsInteractive] = useState(false);
  const [isCta, setIsCta] = useState(false);

  const springConfig = { damping: 28, stiffness: 350, mass: 0.15 };
  const cursorX = useSpring(-100, springConfig);
  const cursorY = useSpring(-100, springConfig);

  useEffect(() => {
    // Only enable on desktop pointer devices
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(hover: none) or (pointer: coarse)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const handleMouseMove = (e: MouseEvent) => {
      cursorX.set(e.clientX);
      cursorY.set(e.clientY);
      if (!isVisible) setIsVisible(true);

      // Check hovered element
      const target = e.target as HTMLElement | null;
      if (target) {
        const interactiveEl = target.closest('button, a, input, select, textarea, [role="button"], label');
        const ctaEl = target.closest('.cta-glow, #start-scan-button, #instant-scan-button, #scan-completed-button');
        setIsInteractive(!!interactiveEl);
        setIsCta(!!ctaEl);
      }
    };

    const handleMouseLeave = () => setIsVisible(false);

    window.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [isVisible, cursorX, cursorY]);

  if (!isVisible) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {/* Outer soft ambient trailing ring */}
      <motion.div
        style={{
          x: cursorX,
          y: cursorY,
          translateX: '-50%',
          translateY: '-50%',
        }}
        animate={{
          scale: isCta ? 2.4 : isInteractive ? 1.6 : 1,
          opacity: isCta ? 0.9 : isInteractive ? 0.75 : 0.45,
        }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        className={`w-8 h-8 rounded-full border border-teal-400/60 shadow-[0_0_15px_rgba(45,212,191,0.35)] backdrop-blur-[0.5px] ${
          isCta ? 'bg-emerald-400/20 border-emerald-400' : isInteractive ? 'bg-teal-400/15' : 'bg-transparent'
        }`}
      />
      {/* Precision inner center dot */}
      <motion.div
        style={{
          x: cursorX,
          y: cursorY,
          translateX: '-50%',
          translateY: '-50%',
        }}
        animate={{
          scale: isInteractive ? 0.7 : 1,
          opacity: 1,
        }}
        className="w-1.5 h-1.5 rounded-full bg-teal-300 shadow-[0_0_8px_#2dd4bf]"
      />
    </div>
  );
};
