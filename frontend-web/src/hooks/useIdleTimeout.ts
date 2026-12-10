import { useEffect, useRef, useState, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';

const WARN_AT = 14 * 60 * 1000;
const LOGOUT_AT = 15 * 60 * 1000;

export function useIdleTimeout() {
  const { token } = useAuth();
  // Use ref for logout to avoid re-creating timers on every render
  const logoutRef = useRef<() => Promise<void>>(async () => {});
  const auth = useAuth() as any;
  useEffect(() => { logoutRef.current = auth.logout; }, [auth.logout]);

  const [warn, setWarn] = useState(false);
  const [countdown, setCountdown] = useState(60);
  const warnTimerRef = useRef<number | null>(null);
  const logoutTimerRef = useRef<number | null>(null);
  const countdownRef = useRef<number | null>(null);
  const lastResetRef = useRef<number>(0);

  const clearTimers = useCallback(() => {
    if (warnTimerRef.current) { window.clearTimeout(warnTimerRef.current); warnTimerRef.current = null; }
    if (logoutTimerRef.current) { window.clearTimeout(logoutTimerRef.current); logoutTimerRef.current = null; }
    if (countdownRef.current) { window.clearInterval(countdownRef.current); countdownRef.current = null; }
  }, []);

  const reset = useCallback(() => {
    // Debounce: ignore resets within 1s to avoid scheduler thrash (fixes startTime error)
    const now = Date.now();
    if (now - lastResetRef.current < 1000) return;
    lastResetRef.current = now;

    setWarn(false);
    setCountdown(60);
    clearTimers();
    if (!token) return;

    warnTimerRef.current = window.setTimeout(() => {
      setWarn(true);
      setCountdown(60);
      countdownRef.current = window.setInterval(() => {
        setCountdown(c => {
          if (c <= 1) {
            if (countdownRef.current) { window.clearInterval(countdownRef.current); countdownRef.current = null; }
            return 0;
          }
          return c - 1;
        });
      }, 1000);
    }, WARN_AT);

    logoutTimerRef.current = window.setTimeout(async () => {
      try { await logoutRef.current(); } catch {}
      window.location.href = '/login';
    }, LOGOUT_AT);
  }, [token, clearTimers]);

  useEffect(() => {
    if (!token) {
      setWarn(false);
      clearTimers();
      return;
    }
    // Passive, debounced handler
    let ticking = false;
    const handler = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        ticking = false;
        reset();
      });
    };
    const events: (keyof WindowEventMap)[] = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart'];
    events.forEach(e => window.addEventListener(e, handler, { passive: true }));
    reset();
    return () => {
      events.forEach(e => window.removeEventListener(e, handler));
      clearTimers();
    };
  }, [token, reset, clearTimers]);

  const extend = useCallback(() => {
    lastResetRef.current = 0; // force
    reset();
  }, [reset]);

  return { warn, countdown, extend, reset };
}
