import React from 'react';
import { motion, Variants } from 'motion/react';

export type RevealVariant = 'fadeUp' | 'fadeIn' | 'scaleIn' | 'blurReveal';

interface ScrollRevealProps {
  children: React.ReactNode;
  variant?: RevealVariant;
  delay?: number;
  duration?: number;
  className?: string;
  viewportOnce?: boolean;
}

const VARIANTS: Record<RevealVariant, Variants> = {
  fadeUp: {
    hidden: { opacity: 0, y: 32, filter: 'blur(2px)' },
    visible: { opacity: 1, y: 0, filter: 'blur(0px)' },
  },
  fadeIn: {
    hidden: { opacity: 0 },
    visible: { opacity: 1 },
  },
  scaleIn: {
    hidden: { opacity: 0, scale: 0.94, filter: 'blur(3px)' },
    visible: { opacity: 1, scale: 1, filter: 'blur(0px)' },
  },
  blurReveal: {
    hidden: { opacity: 0, filter: 'blur(10px)', y: 16 },
    visible: { opacity: 1, filter: 'blur(0px)', y: 0 },
  },
};

export const ScrollReveal: React.FC<ScrollRevealProps> = ({
  children,
  variant = 'fadeUp',
  delay = 0,
  duration = 0.55,
  className = '',
  viewportOnce = true,
}) => {
  return (
    <motion.div
      variants={VARIANTS[variant]}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: viewportOnce, margin: '-40px' }}
      transition={{
        duration,
        delay,
        ease: [0.22, 1, 0.36, 1], // Natural cubic bezier
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};
