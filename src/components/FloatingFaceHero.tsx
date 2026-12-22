import React, { useState, useEffect, useRef } from 'react';
import { motion, useScroll, useTransform, useSpring, useMotionValue, MotionValue } from 'motion/react';
import { Sparkles, Camera, Bot, ArrowRight, ShieldCheck, Activity } from 'lucide-react';
import { HERO_FACE_CARDS, FaceCardAsset } from '../assets/faces';

interface FloatingFaceHeroProps {
  onStartAnalysis: () => void;
  onAskGlowbot: () => void;
  isAuthenticated?: boolean;
  onLoginClick?: () => void;
  userName?: string;
}

interface CardConfigItem {
  card: FaceCardAsset;
  positionClass: string;
  baseRotate: number;
  scale: number;
  depth: number;
  zIndex: number;
  floatDelay: number;
  hideOnMobile: boolean;
  hideOnTablet: boolean;
  scrollX?: MotionValue<number>;
  scrollY?: MotionValue<number>;
}

interface FloatingFaceCardProps {
  item: CardConfigItem;
  idx: number;
  isReducedMotion: boolean;
  smoothMouseX: MotionValue<number>;
  smoothMouseY: MotionValue<number>;
  scrollFade: MotionValue<number>;
}

const FloatingFaceCard: React.FC<FloatingFaceCardProps> = ({
  item,
  idx,
  isReducedMotion,
  smoothMouseX,
  smoothMouseY,
  scrollFade
}) => {
  const { card, positionClass, baseRotate, scale, depth, zIndex, floatDelay, hideOnMobile, hideOnTablet, scrollX, scrollY } = item;

  const mouseOffsetX = useTransform(smoothMouseX, (v: number) => v * depth);
  const mouseOffsetY = useTransform(smoothMouseY, (v: number) => v * depth);

  const xMotion = isReducedMotion ? 0 : (scrollX || mouseOffsetX);
  const yMotion = isReducedMotion ? 0 : (scrollY || mouseOffsetY);

  return (
    <motion.div
      style={{
        x: xMotion,
        y: yMotion,
        opacity: scrollFade,
        zIndex
      }}
      className={`absolute ${positionClass} ${hideOnMobile ? 'hidden sm:block' : 'block'} ${hideOnTablet ? 'hidden lg:block' : 'block'} transition-opacity duration-300 pointer-events-auto`}
    >
      {/* Continuous Idle Float + Tilt Container */}
      <motion.div
        animate={
          isReducedMotion
            ? {}
            : {
                y: [-6, 6, -6],
                rotate: [baseRotate - 1, baseRotate + 1, baseRotate - 1]
              }
        }
        transition={{
          duration: 6.5 + (idx % 3),
          ease: 'easeInOut',
          repeat: Infinity,
          delay: floatDelay
        }}
        whileHover={{
          scale: scale * 1.08,
          rotate: baseRotate * 0.5,
          zIndex: 40,
          transition: { duration: 0.3 }
        }}
        className="group relative cursor-pointer"
        style={{
          transform: `scale(${scale}) rotate(${baseRotate}deg)`,
          transformStyle: 'preserve-3d'
        }}
      >
        {/* Backlight Ambient Glow */}
        <div className="absolute -inset-1 rounded-3xl bg-gradient-to-tr from-teal-500/20 via-cyan-400/20 to-emerald-400/10 opacity-0 group-hover:opacity-100 blur-xl transition-all duration-500 -z-10" />

        {/* Main Portrait Card */}
        <div className="relative w-32 h-44 sm:w-40 sm:h-52 md:w-48 md:h-64 rounded-2xl sm:rounded-3xl overflow-hidden border border-slate-700/60 group-hover:border-teal-400/60 bg-slate-900/90 shadow-2xl shadow-slate-950/80 backdrop-blur-md transition-all duration-300">
          <img
            src={card.imageUrl}
            alt={card.alt}
            loading="lazy"
            className="w-full h-full object-cover object-center filter brightness-[0.93] contrast-[1.05] group-hover:brightness-100 group-hover:scale-105 transition-all duration-500"
          />

          {/* Gradient Depth Vignette */}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent pointer-events-none" />

          {/* Top Optical Channel Indicator */}
          <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-slate-950/80 border border-slate-700/80 backdrop-blur-md text-[9px] font-mono font-bold text-teal-300">
            <span className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-pulse" />
            <span>8-SPECTRA</span>
          </div>

          {/* Bottom Clinical Telemetry Tag */}
          <div className="absolute bottom-2.5 inset-x-2.5">
            <div className="px-2.5 py-1.5 rounded-xl bg-slate-950/85 border border-slate-800 group-hover:border-teal-500/40 backdrop-blur-md space-y-0.5 transition-colors">
              <p className="text-[10px] font-black text-white truncate tracking-wide">
                {card.name}
              </p>
              <p className="text-[9px] font-mono text-teal-400 truncate">
                {card.telemetryTag}
              </p>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

export const FloatingFaceHero: React.FC<FloatingFaceHeroProps> = ({
  onStartAnalysis,
  onAskGlowbot,
  isAuthenticated,
  onLoginClick,
  userName
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isReducedMotion, setIsReducedMotion] = useState(false);

  // Mouse interaction for subtle 3D parallax
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const smoothMouseX = useSpring(mouseX, { stiffness: 45, damping: 25 });
  const smoothMouseY = useSpring(mouseY, { stiffness: 45, damping: 25 });

  // Scroll progress for gentle outward dispersal as user scrolls down
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end start']
  });

  const scrollOutwardTL = useTransform(scrollYProgress, [0, 1], [0, -60]);
  const scrollOutwardTR = useTransform(scrollYProgress, [0, 1], [0, 60]);
  const scrollOutwardBL = useTransform(scrollYProgress, [0, 1], [0, -70]);
  const scrollOutwardBR = useTransform(scrollYProgress, [0, 1], [0, 70]);
  const scrollFade = useTransform(scrollYProgress, [0, 0.85], [1, 0.25]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setIsReducedMotion(mediaQuery.matches);

    const handleMediaChange = (e: MediaQueryListEvent) => {
      setIsReducedMotion(e.matches);
    };
    mediaQuery.addEventListener('change', handleMediaChange);
    return () => mediaQuery.removeEventListener('change', handleMediaChange);
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isReducedMotion || typeof window === 'undefined') return;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(x * 35);
    mouseY.set(y * 35);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  // Card layout configuration (angles, positions, scales, depth factors)
  const cardConfigs: CardConfigItem[] = [
    // 0: Top Left (High angle, dewy hydration)
    {
      card: HERO_FACE_CARDS[0],
      positionClass: 'top-[3%] left-[4%] sm:left-[6%] lg:left-[8%]',
      baseRotate: -8,
      scale: 0.94,
      depth: 0.75,
      zIndex: 14,
      floatDelay: 0,
      hideOnMobile: false,
      hideOnTablet: false,
      scrollX: scrollOutwardTL,
      scrollY: scrollOutwardTL
    },
    // 1: Top Center (Slightly tilted, refined glass complexion)
    {
      card: HERO_FACE_CARDS[1],
      positionClass: 'top-[1%] left-[46%] sm:left-[48%] -translate-x-1/2',
      baseRotate: 3,
      scale: 0.96,
      depth: 0.6,
      zIndex: 12,
      floatDelay: 1.4,
      hideOnMobile: true,
      hideOnTablet: false,
      scrollX: undefined,
      scrollY: scrollOutwardTL
    },
    // 2: Top Right (Melanin radiance, glowing outline)
    {
      card: HERO_FACE_CARDS[2],
      positionClass: 'top-[5%] right-[4%] sm:right-[6%] lg:right-[8%]',
      baseRotate: 10,
      scale: 0.95,
      depth: 0.8,
      zIndex: 15,
      floatDelay: 2.8,
      hideOnMobile: false,
      hideOnTablet: false,
      scrollX: scrollOutwardTR,
      scrollY: scrollOutwardTL
    },
    // 3: Mid Left Foreground (Firm barrier, crisp prominence)
    {
      card: HERO_FACE_CARDS[3],
      positionClass: 'top-[42%] left-[1%] sm:left-[3%] lg:left-[5%]',
      baseRotate: -5,
      scale: 1.05,
      depth: 1.25,
      zIndex: 22,
      floatDelay: 2.1,
      hideOnMobile: true,
      hideOnTablet: false,
      scrollX: scrollOutwardBL,
      scrollY: undefined
    },
    // 4: Mid Right Foreground (Mature vitality, crisp prominence)
    {
      card: HERO_FACE_CARDS[4],
      positionClass: 'top-[40%] right-[1%] sm:right-[3%] lg:right-[5%]',
      baseRotate: 7,
      scale: 1.05,
      depth: 1.25,
      zIndex: 22,
      floatDelay: 0.9,
      hideOnMobile: false,
      hideOnTablet: false,
      scrollX: scrollOutwardBR,
      scrollY: undefined
    },
    // 5: Bottom Left (Microbiome balance, relaxed tilt)
    {
      card: HERO_FACE_CARDS[5],
      positionClass: 'bottom-[4%] left-[6%] sm:left-[10%] lg:left-[13%]',
      baseRotate: 8,
      scale: 0.92,
      depth: 0.85,
      zIndex: 16,
      floatDelay: 2.5,
      hideOnMobile: true,
      hideOnTablet: true,
      scrollX: scrollOutwardBL,
      scrollY: scrollOutwardBL
    },
    // 6: Bottom Right (Sun-defended golden glow)
    {
      card: HERO_FACE_CARDS[6],
      positionClass: 'bottom-[3%] right-[6%] sm:right-[10%] lg:right-[13%]',
      baseRotate: -9,
      scale: 0.93,
      depth: 0.85,
      zIndex: 16,
      floatDelay: 1.7,
      hideOnMobile: false,
      hideOnTablet: false,
      scrollX: scrollOutwardBR,
      scrollY: scrollOutwardBR
    }
  ];

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative w-full min-h-[92vh] lg:min-h-[96vh] flex items-center justify-center overflow-hidden bg-slate-950 select-none"
      style={{ perspective: '1200px' }}
    >
      {/* ========================================================
          1. CINEMATIC BACKGROUND MESH & GLOW
      ======================================================== */}
      {/* Radial Center Spotlight */}
      <div className="absolute inset-0 pointer-events-none -z-10 flex items-center justify-center">
        <div className="w-[45rem] h-[45rem] sm:w-[60rem] sm:h-[60rem] bg-gradient-to-tr from-teal-500/10 via-cyan-500/15 to-emerald-500/10 rounded-full blur-[140px] opacity-75" />
        <div className="absolute w-[28rem] h-[28rem] bg-teal-400/10 rounded-full blur-[90px]" />
      </div>

      {/* Subtle Futuristic Background Grid Pattern */}
      <div
        className="absolute inset-0 pointer-events-none -z-10 opacity-[0.035]"
        style={{
          backgroundImage: `linear-gradient(to right, rgba(255, 255, 255, 0.4) 1px, transparent 1px), linear-gradient(to bottom, rgba(255, 255, 255, 0.4) 1px, transparent 1px)`,
          backgroundSize: '4rem 4rem'
        }}
      />

      {/* ========================================================
          2. FLOATING 3D FACE PORTRAIT PANELS
      ======================================================== */}
      <div className="absolute inset-0 pointer-events-none w-full h-full max-w-[1500px] mx-auto">
        {cardConfigs.map((item, idx) => (
          <FloatingFaceCard
            key={item.card.id}
            item={item}
            idx={idx}
            isReducedMotion={isReducedMotion}
            smoothMouseX={smoothMouseX}
            smoothMouseY={smoothMouseY}
            scrollFade={scrollFade}
          />
        ))}
      </div>

      {/* ========================================================
          3. CENTRAL HERO TYPOGRAPHY & CALL TO ACTIONS
      ======================================================== */}
      <div className="relative z-30 max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-6 pt-6 sm:pt-10">
        
        {/* Top Brand Eyebrow Badge */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-teal-500/10 border border-teal-500/30 text-teal-300 text-xs font-black uppercase tracking-widest shadow-lg shadow-teal-500/10 backdrop-blur-md"
        >
          <Sparkles className="w-3.5 h-3.5 text-teal-400 animate-spin" />
          <span>
            {isAuthenticated && userName && userName !== 'User'
              ? `Welcome back, ${userName} • AI Skin Intelligence`
              : 'AI-Powered Skin Intelligence Platform'}
          </span>
        </motion.div>

        {/* Brand Master Title: GLOWAI */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.1, ease: 'easeOut' }}
          className="space-y-1"
        >
          <p className="text-sm sm:text-base font-black text-teal-400 font-mono tracking-[0.35em] uppercase">
            GLOWAI
          </p>

          {/* Central Hero Tagline */}
          <h1 className="text-4xl sm:text-6xl md:text-7xl font-black text-white tracking-tight leading-[1.08] font-display">
            Understand Your Skin.
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-300 via-cyan-300 to-emerald-400">
              Powered by AI.
            </span>
          </h1>
        </motion.div>

        {/* Secondary Subtitle */}
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.25, ease: 'easeOut' }}
          className="text-slate-300 text-sm sm:text-base md:text-lg max-w-2xl mx-auto leading-relaxed font-sans font-medium"
        >
          AI-powered facial skin analysis and personalized skincare intelligence.
          Clinical multi-spectral biometrics, tailored AM/PM regimens, and conversational guidance.
        </motion.p>

        {/* Action Buttons: START YOUR SCAN + MEET GLOWBOT */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.35, ease: 'easeOut' }}
          className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-2"
        >
          {/* Primary CTA: START YOUR SCAN */}
          <button
            onClick={onStartAnalysis}
            className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-gradient-to-r from-teal-400 via-cyan-400 to-emerald-400 hover:from-teal-300 hover:to-emerald-300 text-slate-950 font-black text-sm sm:text-base tracking-wide flex items-center justify-center gap-2.5 shadow-xl shadow-teal-500/25 hover:shadow-teal-500/40 transition-all hover:scale-[1.03] active:scale-[0.98] cursor-pointer"
          >
            <Camera className="w-5 h-5" />
            <span>START YOUR SCAN</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          {/* Secondary CTA: MEET GLOWBOT */}
          <button
            onClick={onAskGlowbot}
            className="w-full sm:w-auto px-7 py-4 rounded-2xl bg-slate-900/90 hover:bg-slate-800 text-white font-bold text-sm sm:text-base border border-slate-700/80 hover:border-teal-500/40 flex items-center justify-center gap-2.5 shadow-xl transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer backdrop-blur-xl"
          >
            <Bot className="w-5 h-5 text-teal-400" />
            <span>MEET GLOWBOT</span>
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse ml-1" />
          </button>
        </motion.div>

        {/* Clinical Trust & Technology Metrics Row */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.5 }}
          className="pt-6 sm:pt-10 flex flex-wrap items-center justify-center gap-6 sm:gap-10 text-slate-400 text-xs font-medium border-t border-slate-800/80"
        >
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-teal-400" />
            <span>98.6% Classification Metric</span>
          </div>
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-cyan-400" />
            <span>8-Band Optical Spectroscopy</span>
          </div>
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-400" />
            <span>Zero-Knowledge Face Privacy</span>
          </div>
        </motion.div>

      </div>

    </div>
  );
};

export default FloatingFaceHero;
