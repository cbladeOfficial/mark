import { useEffect, useRef } from 'react';
import { Capacitor } from '@capacitor/core';

/**
 * Returns true only when running inside the native Android Capacitor app.
 */
export function isAndroidNative(): boolean {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  } catch {
    return false;
  }
}

interface PinchState {
  startDist: number;
  startZoom: number;
  contentX: number;
  contentY: number;
}

/**
 * Enables two-finger pinch-to-zoom inside a scrollable document container
 * exclusively on the native Android app, keeping surrounding app chrome unscaled.
 */
export function useAndroidPinchZoom(
  scrollerRef: React.RefObject<HTMLElement | null>,
  zoom: number,
  onZoomChange?: (nextZoom: number) => void,
  minZoom = 0.35,
  maxZoom = 2.0
): void {
  const zoomRef = useRef(zoom);
  const callbackRef = useRef(onZoomChange);
  const pinchRef = useRef<PinchState | null>(null);

  useEffect(() => {
    zoomRef.current = zoom;
  }, [zoom]);

  useEffect(() => {
    callbackRef.current = onZoomChange;
  }, [onZoomChange]);

  useEffect(() => {
    if (!isAndroidNative() || !callbackRef.current) return;
    const el = scrollerRef.current;
    if (!el) return;

    const getDistance = (t0: Touch, t1: Touch): number =>
      Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 2) {
        pinchRef.current = null;
        return;
      }
      const dist = getDistance(e.touches[0], e.touches[1]);
      if (dist < 10) return;

      const rect = el.getBoundingClientRect();
      const midX = (e.touches[0].clientX + e.touches[1].clientX) / 2 - rect.left;
      const midY = (e.touches[0].clientY + e.touches[1].clientY) / 2 - rect.top;
      const startZoom = zoomRef.current;

      pinchRef.current = {
        startDist: dist,
        startZoom,
        contentX: (el.scrollLeft + midX) / startZoom,
        contentY: (el.scrollTop + midY) / startZoom,
      };
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 2 || !pinchRef.current || !callbackRef.current) return;
      e.preventDefault();

      const dist = getDistance(e.touches[0], e.touches[1]);
      if (dist < 10) return;

      const { startDist, startZoom, contentX, contentY } = pinchRef.current;
      const rawNext = startZoom * (dist / startDist);
      const nextZoom = Math.max(minZoom, Math.min(maxZoom, Number(rawNext.toFixed(2))));

      const rect = el.getBoundingClientRect();
      const midX = (e.touches[0].clientX + e.touches[1].clientX) / 2 - rect.left;
      const midY = (e.touches[0].clientY + e.touches[1].clientY) / 2 - rect.top;

      callbackRef.current(nextZoom);

      requestAnimationFrame(() => {
        el.scrollLeft = Math.max(0, contentX * nextZoom - midX);
        el.scrollTop = Math.max(0, contentY * nextZoom - midY);
      });
    };

    const clearPinch = (e: TouchEvent) => {
      if (e.touches.length < 2) {
        pinchRef.current = null;
      }
    };

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', clearPinch, { passive: true });
    el.addEventListener('touchcancel', clearPinch, { passive: true });

    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', clearPinch);
      el.removeEventListener('touchcancel', clearPinch);
    };
  }, [scrollerRef, minZoom, maxZoom]);
}
