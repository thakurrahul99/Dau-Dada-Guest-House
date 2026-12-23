import React, { useEffect, useRef, useState } from 'react';
import './ParikramaPath.css';

/**
 * Signature Neelambar detail: a thin golden Parikrama Path with a glowing diya dot
 * that travels smoothly down to the Booking Form (#book) as the visitor scrolls.
 * Renders statically when prefers-reduced-motion is enabled.
 */
export const ParikramaPath: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const railRef = useRef<HTMLDivElement | null>(null);
  const [progress, setProgress] = useState(0);
  const [diyaY, setDiyaY] = useState(0);

  useEffect(() => {
    const diya = railRef.current?.querySelector('.parikrama-rail__diya');
    if (!diya || !('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver(([entry]) => {
      diya.classList.toggle('is-visible', entry.isIntersecting);
    });
    observer.observe(diya);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (mq?.matches) {
      setProgress(1);
      const railH = railRef.current?.clientHeight ?? 0;
      setDiyaY(Math.max(0, railH - 12));
      return;
    }

    let rafId = 0;

    const updateProgress = () => {
      rafId = 0;
      const el = stageRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const viewportH = window.innerHeight || 800;
      const scrollable = Math.max(1, rect.height - viewportH * 0.45);
      const traveled = viewportH * 0.55 - rect.top;
      const next = Math.min(1, Math.max(0, traveled / scrollable));
      setProgress(next);

      const railH = railRef.current?.clientHeight ?? 0;
      setDiyaY(next * Math.max(0, railH - 12));
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateProgress);
      }
    };

    updateProgress();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <div ref={stageRef} className="parikrama-stage">
      <div ref={railRef} className="parikrama-rail" aria-hidden="true">
        <svg
          className="parikrama-rail__svg"
          viewBox="0 0 18 1000"
          preserveAspectRatio="none"
        >
          <line x1="9" y1="0" x2="9" y2="1000" className="parikrama-rail__track" />
          <line
            x1="9"
            y1="0"
            x2="9"
            y2="1000"
            className="parikrama-rail__progress"
            pathLength={1}
            strokeDasharray="1"
            strokeDashoffset={1 - progress}
          />
        </svg>
        <div
          className="parikrama-rail__diya"
          style={{ transform: `translate3d(0, ${diyaY}px, 0)` }}
        />
      </div>
      {children}
    </div>
  );
};
