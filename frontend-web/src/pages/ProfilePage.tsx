import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';

export default function ProfilePage() {
  const { user } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [saving, setSaving] = useState(false);
  const [snackbar, setSnackbar] = useState('');
  const [sec, setSec] = useState<any>(null);
  const [devices, setDevices] = useState<any[]>([]);

  useEffect(()=>{
    api.get('/security/overview').then(r=>setSec(r.data.data)).catch(()=>{});
    api.get('/devices').then(r=>setDevices(r.data.data||[])).catch(()=>{});
  },[]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload: Record<string, string> = { name, email };
      if (password) {
        payload.current_password = currentPassword;
        payload.password = password;
        payload.password_confirmation = passwordConfirmation;
      }
      await api.put('/profile', payload);
      setSnackbar('Profil berhasil diperbarui');
      setCurrentPassword('');
      setPassword('');
      setPasswordConfirmation('');
    } catch (err: unknown) {
      const msg = (err as { message?: string }).message || 'Gagal menyimpan profil';
      setSnackbar(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="more-page">
      <div className="page-header">
        <h2>Profil Saya</h2>
        <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? 'Menyimpan...' : 'Simpan'}
        </button>
      </div>
      <div className="page-body">
        <div className="card">
          <div className="card-header"><h3>Informasi Akun</h3></div>
          <div className="card-body">
            <div className="form-row">
              <div className="form-group">
                <label>Nama Lengkap</label>
                <input className="form-input" value={name} onChange={e => setName(e.target.value)} />
              </div>
              <div className="form-group">
                <label>Email</label>
                <input className="form-input" type="email" value={email} onChange={e => setEmail(e.target.value)} />
              </div>
            </div>
            <div className="form-group">
              <label>Role</label>
              <input className="form-input" value={user?.role || '-'} disabled />
            </div>
          </div>
        </div>

        <div className="card" style={{ marginTop: 16 }}>
          <div className="card-header"><h3>Ganti Password</h3></div>
          <div className="card-body">
            <div className="form-group">
              <label>Password Saat Ini</label>
              <input className="form-input" type="password" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} placeholder="Diperlukan jika ingin ganti password" />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Password Baru <span style={{fontSize:11, color:'#64748b'}}>(min 12 karakter)</span></label>
                <input className="form-input" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Minimal 12 karakter — tidak boleh umum / sama dengan 5 terakhir" />
              </div>
              <div className="form-group">
                <label>Konfirmasi Password Baru</label>
                <input className="form-input" type="password" value={passwordConfirmation} onChange={e => setPasswordConfirmation(e.target.value)} placeholder="Ulangi password baru" />
              </div>
            </div>
          </div>
        </div>
      </div>

        <div className="card" style={{marginTop:16}}>
          <div className="card-header"><h3>Keamanan — LAN Only v4.0</h3></div>
          <div className="card-body" style={{fontSize:12}}>
            {sec ? (
              <>
                <p><strong>MFA:</strong> {sec.mfa_enabled ? 'Aktif' : 'Tidak aktif'} {sec.mfa_required && !sec.mfa_enabled && <span style={{color:'#dc2626'}}>• Wajib untuk role Anda!</span>}</p>
                <p><strong>Sesi aktif:</strong> {sec.active_sessions} / 2 • Idle 15 menit • Absolut 8 jam</p>
                <p><strong>Password diubah:</strong> {sec.password_changed_at ? new Date(sec.password_changed_at).toLocaleString('id-ID') : '-'}</p>
                {sec.must_change_password && <p style={{color:'#dc2626'}}>Anda wajib ganti password sementara!</p>}
                <div style={{display:'flex', gap:8, marginTop:8}}>
                  <a className="btn btn-sm btn-outline" href="/2fa-setup">Setup MFA</a>
                  <a className="btn btn-sm btn-outline" href="/sesi">Kelola Sesi</a>
                </div>
              </>
            ) : <p>Memuat status keamanan...</p>}
            {devices.length>0 && (
              <div style={{marginTop:12}}>
                <strong>Trusted Devices</strong>
                <ul style={{marginTop:6}}>
                  {devices.map((d:any)=> <li key={d.id}>{d.device_name} — {d.ip_address} — {new Date(d.last_seen_at).toLocaleString('id-ID')}</li>)}
                </ul>
              </div>
            )}
          </div>
        </div>

      {snackbar && (
        <div className="snackbar">
          <span>{snackbar}</span>
          <button className="snackbar-close" onClick={() => setSnackbar('')}>&times;</button>
        </div>
      )}
    </div>
  );
}
