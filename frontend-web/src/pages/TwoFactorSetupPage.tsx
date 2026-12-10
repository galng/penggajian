import { useState } from 'react';
import api from '../services/api';

export default function TwoFactorSetupPage() {
  const [password, setPassword] = useState('');
  const [secret, setSecret] = useState('');
  const [url, setUrl] = useState('');
  const [codes, setCodes] = useState<string[]>([]);
  const [verifyCode, setVerifyCode] = useState('');
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSetup = async () => {
    setMsg(''); setLoading(true);
    try {
      const res = await api.post('/2fa/setup', { password });
      setSecret(res.data.data.secret);
      setUrl(res.data.data.otpauth_url);
      setCodes(res.data.data.recovery_codes);
      setMsg('Scan QR atau masukkan secret manual. Simpan recovery codes — hanya tampil sekali!');
    } catch (e:any) { setMsg(e.message); }
    finally { setLoading(false); }
  };

  const handleConfirm = async () => {
    setMsg(''); setLoading(true);
    try {
      await api.post('/2fa/confirm', { code: verifyCode });
      setMsg('MFA berhasil diaktifkan.');
    } catch (e:any) { setMsg(e.message); }
    finally { setLoading(false); }
  };

  return (
    <div className="more-page">
      <div className="page-header"><h2>Setup MFA / TOTP (LAN Offline)</h2></div>
      <div className="page-body">
        <div className="card"><div className="card-body">
          <p style={{fontSize:12, color:'#64748b'}}>MFA TOTP 6 digit · 30 detik · offline. Wajib untuk super_administrator, it_administrator, finance.</p>
          <div className="form-group">
            <label>Password saat ini (untuk verifikasi)</label>
            <input type="password" className="form-input" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Password Anda" />
          </div>
          <button className="btn btn-primary" onClick={handleSetup} disabled={loading || !password}>{loading?'Memproses...':'Generate Secret'}</button>
          {secret && (
            <div style={{marginTop:16, background:'#f8fafc', padding:12, borderRadius:8}}>
              <p><strong>Secret:</strong> <code>{secret}</code></p>
              <p style={{fontSize:12, wordBreak:'break-all'}}><strong>otpauth:</strong> {url}</p>
              {codes.length>0 && (
                <div>
                  <strong>Recovery Codes (simpan aman):</strong>
                  <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:6, marginTop:8}}>
                    {codes.map(c=> <code key={c} style={{background:'#fef3c7', padding:'4px 8px', borderRadius:4}}>{c}</code>)}
                  </div>
                </div>
              )}
              <div className="form-group" style={{marginTop:12}}>
                <label>Kode TOTP (6 digit pertama untuk konfirmasi)</label>
                <input className="form-input" value={verifyCode} onChange={e=>setVerifyCode(e.target.value)} placeholder="123456" maxLength={6} />
                <button className="btn btn-primary" style={{marginTop:8}} onClick={handleConfirm} disabled={loading}>Konfirmasi & Aktifkan MFA</button>
              </div>
            </div>
          )}
          {msg && <div style={{marginTop:12, padding:8, background:'#f0f9ff', borderRadius:6, fontSize:12}}>{msg}</div>}
        </div></div>
      </div>
    </div>
  );
}
