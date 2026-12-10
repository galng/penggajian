import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

export default function PinSetupPage() {
  const navigate = useNavigate();
  const [hasPin, setHasPin] = useState<boolean | null>(null);
  const [pin, setPin] = useState<string>('');
  const [pinConfirm, setPinConfirm] = useState<string>('');
  const [currentPin, setCurrentPin] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    api.get('/pin/status').then(res => {
      setHasPin(res.data.data.has_pin);
    }).catch(() => setHasPin(false));
  }, []);

  const handleSetup = async () => {
    setError('');
    setSuccess('');

    if (pin.length !== 6 || pinConfirm.length !== 6) {
      setError('PIN harus 6 digit');
      return;
    }
    if (pin !== pinConfirm) {
      setError('PIN dan Konfirmasi PIN tidak sama');
      return;
    }

    setLoading(true);
    try {
      if (hasPin) {
        await api.post('/pin/change', {
          current_pin: currentPin,
          new_pin: pin,
          new_pin_confirmation: pinConfirm,
        });
        setSuccess('PIN berhasil diubah!');
      } else {
        await api.post('/pin/setup', {
          security_pin: pin,
          security_pin_confirmation: pinConfirm,
        });
        setSuccess('PIN berhasil dibuat!');
        setHasPin(true);
      }
      setPin('');
      setPinConfirm('');
      setCurrentPin('');
    } catch (err: unknown) {
      setError((err as Error).message || 'Gagal memproses PIN');
    } finally {
      setLoading(false);
    }
  };

  if (hasPin === null) {
    return <div className="loading-wrap"><div className="spinner" /><p>Memuat...</p></div>;
  }

  return (
    <div>
      <div className="page-header">
        <h2>Pengaturan PIN Keamanan</h2>
      </div>
      <div className="page-body">
        <div style={{ maxWidth: 420, margin: '0 auto' }}>
          <div className="card" style={{ padding: 24, textAlign: 'center' }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>🔐</div>
            <h3 style={{ marginBottom: 8 }}>
              {hasPin ? 'Ubah PIN Keamanan' : 'Buat PIN Keamanan'}
            </h3>
            <p style={{ fontSize: 13, color: '#666', marginBottom: 20 }}>
              PIN 6 digit digunakan untuk verifikasi dan persetujuan data payroll
            </p>

            {hasPin && (
              <div className="form-group">
                <label>PIN Saat Ini</label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
className="form-input"
                  value={currentPin}
                  onChange={e => setCurrentPin(e.target.value.replace(/\D/g, ''))}
                  style={{ fontSize: 20, letterSpacing: 6, textAlign: 'center' }}
                />
              </div>
            )}

            <div className="form-group">
              <label>PIN Baru (6 digit)</label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                className="form-control"
                value={pin}
                onChange={e => setPin(e.target.value.replace(/\D/g, ''))}
                placeholder="******"
                style={{ fontSize: 20, letterSpacing: 6, textAlign: 'center' }}
              />
            </div>

            <div className="form-group">
              <label>Konfirmasi PIN Baru</label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                className="form-control"
                value={pinConfirm}
                onChange={e => setPinConfirm(e.target.value.replace(/\D/g, ''))}
                placeholder="******"
                style={{ fontSize: 20, letterSpacing: 6, textAlign: 'center' }}
              />
            </div>

            {error && <p style={{ color: '#D32F2F', fontSize: 13, marginBottom: 8 }}>{error}</p>}
            {success && <p style={{ color: '#2E7D32', fontSize: 13, marginBottom: 8 }}>{success}</p>}

            <button
              className="btn btn-primary"
              style={{ width: '100%', marginTop: 8 }}
              onClick={handleSetup}
              disabled={loading || (hasPin && currentPin.length !== 6) || pin.length !== 6 || pinConfirm.length !== 6}
            >
              {loading ? 'Memproses...' : hasPin ? 'Ubah PIN' : 'Buat PIN'}
            </button>

            <button
              className="btn btn-outline"
              style={{ width: '100%', marginTop: 8 }}
              onClick={() => navigate(-1)}
            >
              Kembali
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
