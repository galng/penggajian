import axios from 'axios';

interface ApiError extends Error {
  status?: number;
  errors?: Record<string, string[]> | null;
  code?: string;
}

// Hybrid token store — LAN v4.0: memory primary, sessionStorage fallback for reload
// Spec says HttpOnly ideal, but for bearer SPA we persist in sessionStorage (tab-scoped) to survive reload
let memoryToken: string | null = (() => {
  try {
    return sessionStorage.getItem('auth_token') || localStorage.getItem('auth_token');
  } catch { return null; }
})();

export function setMemoryToken(t: string | null) {
  memoryToken = t;
  try {
    if (t) {
      sessionStorage.setItem('auth_token', t);
      // also keep localStorage for legacy reload across tabs (can be removed for strict)
      localStorage.setItem('auth_token', t);
    } else {
      sessionStorage.removeItem('auth_token');
      localStorage.removeItem('auth_token');
      localStorage.removeItem('auth_user');
    }
  } catch {}
}
export function getMemoryToken(): string | null {
  if (memoryToken) return memoryToken;
  try {
    const s = sessionStorage.getItem('auth_token') || localStorage.getItem('auth_token');
    if (s) memoryToken = s;
    return s;
  } catch { return memoryToken; }
}

const api = axios.create({
  baseURL: '/api',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

function getDeviceFingerprint(): string {
  try {
    const ua = navigator.userAgent;
    const lang = navigator.language;
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const screen = `${window.screen.width}x${window.screen.height}`;
    return btoa(`${ua}|${lang}|${tz}|${screen}`).slice(0, 64);
  } catch { return 'unknown'; }
}

api.interceptors.request.use(
  (config) => {
    const tok = getMemoryToken();
    if (tok && config.headers) {
      config.headers.Authorization = `Bearer ${tok}`;
    }
    if (config.headers) {
      config.headers['X-Device-Fingerprint'] = getDeviceFingerprint();
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      const { status, data } = error.response;
      if (status === 403 && data?.code === 'LAN_ONLY') {
        const err = new Error('Akses ditolak. Sistem hanya dapat diakses dari jaringan internal kantor (LAN).') as ApiError;
        err.status = 403; err.code = 'LAN_ONLY';
        return Promise.reject(err);
      }
      if (status === 423) {
        const msg = data?.message || 'Akun terkunci sementara.';
        const err = new Error(msg) as ApiError;
        err.status = 423; err.code = data?.code || 'ACCOUNT_LOCKED';
        return Promise.reject(err);
      }
      if (status === 401) {
        const code = data?.code || '';
        let msg = data?.message || 'Sesi berakhir. Silakan login kembali.';
        if (code === 'IDLE_TIMEOUT') msg = 'Sesi berakhir karena idle 15 menit.';
        if (code === 'ABSOLUTE_TIMEOUT') msg = 'Sesi melebihi 8 jam. Silakan login kembali.';
        if (code === 'ACCOUNT_INACTIVE') msg = 'Akun dinonaktifkan.';
        const path = window.location.pathname;
        // Only auto-redirect if not already on login/2fa, and not during MFA verify
        const isAuthPath = path.includes('/login') || path.includes('/2fa');
        // For 401 during /me, clear token silently
        if (!isAuthPath && status === 401 && !code) {
          // ignore for now
        }
        if (!isAuthPath && (code === 'IDLE_TIMEOUT' || code === 'ABSOLUTE_TIMEOUT' || code === 'ACCOUNT_INACTIVE')) {
          setMemoryToken(null);
          setTimeout(() => { window.location.href = '/login'; }, 1200);
        } else if (!isAuthPath && status === 401 && data?.message === 'Unauthenticated.') {
          // Don't auto-redirect on every 401 to avoid loop; let AuthContext handle
        }
        const err = new Error(msg) as ApiError;
        err.status = 401; err.code = code;
        return Promise.reject(err);
      }
      let message = data?.message || data?.error || 'Terjadi kesalahan pada server';
      if (data?.errors) {
        const firstError = Object.values(data.errors).flat();
        if (firstError.length > 0) message = firstError[0] as string;
      }
      const err = new Error(message) as ApiError;
      err.status = status;
      err.errors = data?.errors || null;
      err.code = data?.code || undefined;
      return Promise.reject(err);
    }
    if (error.request) {
      return Promise.reject(new Error('Tidak dapat terhubung ke server LAN (192.168.2.197). Periksa koneksi LAN Anda.'));
    }
    return Promise.reject(error);
  }
);

export default api;
