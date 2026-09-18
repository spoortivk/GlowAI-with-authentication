import React, { useEffect, useRef } from 'react';
import Lenis from 'lenis';

interface SmoothScrollProps {
  children: React.ReactNode;
}

export const SmoothScroll: React.FC<SmoothScrollProps> = ({ children }) => {
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    // Respect prefers-reduced-motion
    if (typeof window === 'undefined') return;
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mediaQuery.matches) return;

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 0.95,
      touchMultiplier: 1.2,
      infinite: false,
      prevent: (node: HTMLElement) => {
        if (!node) return false;
        // Never smooth or capture scroll inside inputs, textareas, modals, dialogs, or sub-scrollable panels
        const tag = node.tagName?.toUpperCase?.();
        if (tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'SELECT') return true;
        return (
          node.hasAttribute?.('data-lenis-prevent') ||
          !!node.closest?.('[data-lenis-prevent]') ||
          !!node.closest?.('[role="dialog"]') ||
          !!node.closest?.('textarea') ||
          !!node.closest?.('input') ||
          !!node.closest?.('.overflow-y-auto') ||
          !!node.closest?.('.overflow-auto') ||
          !!node.closest?.('.custom-scrollbar') ||
          !!node.closest?.('.fixed')
        );
      },
      ...({ allowNestedScroll: true } as any),
    });
    lenisRef.current = lenis;

    let rafId: number;
    function raf(time: number) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }
    rafId = requestAnimationFrame(raf);

    (window as any).__lenis = lenis;

    const handleMediaChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        lenis.stop();
      } else {
        lenis.start();
      }
    };
    mediaQuery.addEventListener('change', handleMediaChange);

    return () => {
      mediaQuery.removeEventListener('change', handleMediaChange);
      cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
      delete (window as any).__lenis;
    };
  }, []);

  return <>{children}</>;
};
