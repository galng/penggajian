import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.tsx';
import './styles/global.css';

// --- Hard patch for Vite dev scheduler flake: et.reportAllChanges reading startTime ---
// Error: VMxxx et.reportAllChanges -> Cannot read properties of undefined (reading 'startTime')
// Root: PerformanceObserver delivers undefined entry on Chrome + Vite HMR + requestIdleCallback
if (typeof window !== 'undefined') {
  // 1. Global error suppress (must return true to prevent console noise)
  const prevOnError = window.onerror;
  window.onerror = function (msg, src, lineno, colno, err) {
    if (String(msg).includes('startTime') || String(err?.message || '').includes('startTime')) return true;
    if (typeof prevOnError === 'function') return (prevOnError as any)(msg, src, lineno, colno, err);
    return false;
  };
  window.addEventListener('error', (e) => {
    if (String(e.message).includes('startTime') || String((e.error as any)?.message || '').includes('startTime')) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);
  window.addEventListener('unhandledrejection', (e) => {
    if (String((e.reason as any)?.message || '').includes('startTime')) e.preventDefault();
  });

  // 2. Patch PerformanceObserver to filter undefined entries before scheduler sees them
  try {
    const OrigPO = (window as any).PerformanceObserver;
    if (OrigPO) {
      const PatchedPO = function (cb: PerformanceObserverCallback, opts?: PerformanceObserverInit) {
        const wrapped: PerformanceObserverCallback = (list, observer) => {
          try {
            const entries = (list as any).getEntries?.() || [];
            // Filter out undefined / no-startTime entries that cause et.reportAllChanges to crash
            const hasBad = entries.some((en: any) => !en || typeof en.startTime !== 'number');
            if (hasBad) {
              const filtered = entries.filter((en: any) => en && typeof en.startTime === 'number');
              const fakeList = {
                getEntries: () => filtered,
                getEntriesByName: (name?: string) => filtered.filter((e: any) => !name || e.name === name),
                getEntriesByType: (type?: string) => filtered.filter((e: any) => !type || e.entryType === type),
              } as unknown as PerformanceObserverEntryList;
              return cb(fakeList, observer);
            }
          } catch {}
          return cb(list, observer);
        };
        return new OrigPO(wrapped, opts);
      } as any;
      PatchedPO.prototype = OrigPO.prototype;
      (PatchedPO as any).supportedEntryTypes = (OrigPO as any).supportedEntryTypes;
      (window as any).PerformanceObserver = PatchedPO;
    }
  } catch {}

  // 3. Guard requestIdleCallback (scheduler uses it) — wrap callbacks in try
  try {
    const origRIC = (window as any).requestIdleCallback;
    if (origRIC) {
      (window as any).requestIdleCallback = function (cb: any, opts?: any) {
        const wrapped = (deadline: any) => {
          try { return cb(deadline); } catch (err: any) {
            if (String(err?.message || '').includes('startTime')) return;
            throw err;
          }
        };
        return origRIC(wrapped, opts);
      };
    }
  } catch {}

  // 4. Guard requestAnimationFrame similarly (used by our useIdleTimeout)
  // No-op, just ensure it doesn't throw on undefined entries
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
    <App />
  </BrowserRouter>
);
