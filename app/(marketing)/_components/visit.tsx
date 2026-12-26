'use client';
import { useEffect } from 'react';
import { captureOrigins } from '@/lib/origins';
import { track } from '@/lib/events';

/** Counts clicks on Apply buttons by page. No cookie and nothing about the visitor (lib/events.ts). */
export default function Visit() {
  useEffect(() => {
    captureOrigins();
    const click = (e: MouseEvent) => { if ((e.target as Element).closest?.('a[href^="/apply"]')) track('cta_click', location.pathname.slice(0, 48)); };
    document.addEventListener('click', click);
    return () => document.removeEventListener('click', click);
  }, []);
  return null;
}
