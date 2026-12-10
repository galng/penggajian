import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function LoginPage() {
  const { login, requiresMfa, verifyMfa } = useAuth() as any;
  const navigate = useNavigate();
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [mfaCode, setMfaCode] = useState<string>('');
  const [failedCount, setFailedCount] = useState(0);
  const [lockInfo, setLockInfo] = useState('');

  useEffect(() => {
    if (failedCount >= 3) {
      setLockInfo('Perhatian: 3 percobaan gagal. CAPTCHA lokal akan muncul pada implementasi penuh v4.1.');
    }
  }, [failedCount]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLockInfo('');
    if (!email.trim()) { setError('Email tidak boleh kosong'); return; }
    if (!password.trim()) { setError('Password tidak boleh kosong'); return; }
    if (password.length < 12) {
      setError('Password minimal 12 karakter');
      return;
    }
    setLoading(true);
    try {
      await login(email.trim(), password);
      // if MFA required, UI will switch to MFA input
      if (!requiresMfa) {
        // navigate handled by AppRoutes, but ensure
      }
    } catch (err: any) {
      const msg = err?.message || 'Login gagal. Periksa email dan password.';
      setError(msg);
      setFailedCount(c => c + 1);
      if (err?.status === 423) {
        setLockInfo(msg);
      }
      if (err?.code === 'LAN_ONLY') {
        setError('Sistem hanya dapat diakses dari jaringan internal kantor.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!mfaCode.trim()) { setError('Kode MFA tidak boleh kosong'); return; }
    setLoading(true);
    try {
      await verifyMfa(mfaCode.trim());
      navigate('/dashboard');
    } catch (err: any) {
      setError(err?.message || 'Kode MFA tidak valid.');
    } finally {
      setLoading(false);
    }
  };

  // MFA view
  if (requiresMfa) {
    return (
      <div className="login-page">
        <form className="login-card" onSubmit={handleMfa}>
          <h1>Verifikasi MFA</h1>
          <p>Masukkan kode 6 digit dari aplikasi authenticator Anda.</p>
          {error && <div className="login-error">{error}</div>}
          <div className="form-group">
            <label>Kode TOTP / Recovery Code</label>
            <input type="text" className="form-input" value={mfaCode}
              onChange={e => setMfaCode(e.target.value)} placeholder="123456 atau AAAA-BBBB"
              disabled={loading} autoFocus maxLength={11} />
            <small style={{color:'#64748b'}}>100% offline, tidak membutuhkan Internet.</small>
          </div>
          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={loading}>
            {loading ? 'Memverifikasi...' : 'Verifikasi'}
          </button>
          <p style={{marginTop:12, fontSize:12, color:'#64748b'}}>Role privilegi (Finance / IT Admin) wajib MFA per kebijakan v4.0.</p>
        </form>
      </div>
    );
  }

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={handleSubmit}>
        <h1>Selamat Datang</h1>
        <p>Silakan login — <span style={{fontSize:11, background:'#fef3c7', padding:'2px 6px', borderRadius:4}}>Offline</span></p>
        <div style={{background:'#f0f9ff', border:'1px solid #bae6fd', padding:8, borderRadius:6, fontSize:12, marginBottom:12}}>
          <strong>Mode:</strong> Offline • Maks 2 sesi • Idle 15 menit • Absolut 8 jam
        </div>
        {error && <div className="login-error">{error}</div>}
        {lockInfo && <div style={{background:'#fef2f2', border:'1px solid #fecaca', padding:8, borderRadius:6, fontSize:12, marginBottom:8}}>{lockInfo}</div>}
        <div className="form-group">
          <label>Email</label>
          <input type="email" className="form-input" value={email}
            onChange={e => setEmail(e.target.value)} placeholder="nama@internal"
            disabled={loading} autoFocus />
        </div>
        <div className="form-group">
          <label>Password <span style={{fontWeight:400, fontSize:11, color:'#64748b'}}>(min 12 karakter)</span></label>
          <div className="password-input-wrap">
            <input type={showPassword ? 'text' : 'password'} className="form-input" value={password}
              onChange={e => setPassword(e.target.value)} placeholder="••••••••••••"
              disabled={loading} />
            <button type="button" className="password-toggle" onClick={() => setShowPassword(!showPassword)}>
              {showPassword ? 'Sembunyikan' : 'Tampilkan'}
            </button>
          </div>
        </div>
        <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={loading}>
          {loading ? 'Memproses...' : 'Login'}
        </button>
        <div style={{marginTop:16, fontSize:11, color:'#94a3b8', textAlign:'center'}}>
          semua verifikasi dilakukan lokal (offline).<br/>
          Hubungi Tim IT jika akun terkunci (5 gagal → 15 menit, eksponensial max 24 jam).
        </div>
      </form>
    </div>
  );
}
