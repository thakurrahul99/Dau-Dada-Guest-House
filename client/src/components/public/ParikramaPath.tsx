import React, { useEffect, useRef, useState } from 'react';
import './ParikramaPath.css';

/**
 * Signature Neelambar detail: a thin golden Parikrama Path that draws smoothly
 * along the journey from Guest House overview down to the Booking Form (#book).
 * Renders statically when prefers-reduced-motion is enabled.
 */
export const ParikramaPath: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (mq?.matches) {
      setProgress(1);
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
      <div className="parikrama-rail" aria-hidden="true">
        <svg
          className="parikrama-rail__svg"
          viewBox="0 0 18 1000"
          preserveAspectRatio="none"
        >
          <line
            x1="9"
            y1="0"
            x2="9"
            y2="1000"
            className="parikrama-rail__track"
          />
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
        <div className="parikrama-rail__endcap" />
      </div>
      {children}
    </div>
  );
};