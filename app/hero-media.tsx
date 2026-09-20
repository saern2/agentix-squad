'use client';

import { useEffect, useRef, useState } from 'react';

/** Passive, repeating hero imagery; offscreen and reduced-motion states stay still. */
export default function HeroMedia() {
  const root = useRef<HTMLElement>(null);
  const robot = useRef<HTMLImageElement>(null);
  const journey = useRef<HTMLImageElement>(null);
  const [robotReady, setRobotReady] = useState(false);
  const [journeyReady, setJourneyReady] = useState(false);
  const [visible, setVisible] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(true);
  const [robotFailed, setRobotFailed] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const ready = robotReady && journeyReady;
  const running = ready && visible && pageVisible && !reducedMotion;

  useEffect(() => {
    // Cached images can finish before hydration installs their load handlers.
    if (robot.current?.complete && robot.current.naturalWidth > 0) setRobotReady(true);
    if (journey.current?.complete && journey.current.naturalWidth > 0) setJourneyReady(true);
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotion = () => setReducedMotion(preference.matches);
    const syncVisibility = () => setPageVisible(!document.hidden);
    syncMotion();
    syncVisibility();
    preference.addEventListener('change', syncMotion);
    document.addEventListener('visibilitychange', syncVisibility);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.15 });
    if (root.current) observer.observe(root.current);
    return () => {
      preference.removeEventListener('change', syncMotion);
      document.removeEventListener('visibilitychange', syncVisibility);
      observer.disconnect();
    };
  }, []);

  return <figure ref={root} className="hero-media" data-running={running} data-ready={ready} data-journey-ready={journeyReady} data-reduced-motion={reducedMotion} data-failed={imageFailed} data-robot-failed={robotFailed} aria-label="The learning journey: from new to AI to putting it to work">
    <div className="hero-media-stage" aria-hidden="true">
      {!robotFailed && <img ref={robot} className="hero-media-robot" src="/images/agentix-hero.webp" alt="" width="1254" height="1254" fetchPriority="high" decoding="async" onLoad={() => setRobotReady(true)} onError={() => setRobotFailed(true)} />}
      {!imageFailed && <div className="hero-media-reveal"><div className="hero-media-scene">
        <picture>
          <source media="(max-width: 600px)" srcSet="/images/agentix-journey-natural-768.webp" />
          <img ref={journey} className="hero-media-journey" src="/images/agentix-journey-natural.webp" alt="" width="1536" height="1024" decoding="async" onLoad={() => setJourneyReady(true)} onError={() => setImageFailed(true)} />
        </picture>
        <div className="hero-journey-key">
          <span><small>THE STARTING POINT</small>New to AI.</span>
          <span><small>WITH PRACTICE</small>Putting it to work.</span>
        </div>
      </div></div>}
    </div>
    <figcaption className="sr-only">A conceptual learning journey. Beginners approach the Agentix Squad doorway with questions and notebooks. On the other side, confident practitioners collaborate on useful work with a laptop. The robot and learning scene alternate automatically.</figcaption>
  </figure>;
}
