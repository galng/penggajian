import { useState } from 'react';
import api from '../services/api';
import { usePermission } from '../hooks/usePermission';
import { ApprovalStatusProps } from '../types';

const PAYABLE_MODELS = ['payroll', 'salary_group'];

export default function ApprovalStatus({ model, id, verifiedBy, verifiedAt, approvedBy, approvedAt, status, onUpdate }: ApprovalStatusProps) {
  const { can } = usePermission();
  const [loading, setLoading] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [actionType, setActionType] = useState('');

  const getPosition = (): Promise<{ latitude?: number; longitude?: number }> => new Promise((resolve) => {
    if (!navigator.geolocation) return resolve({});
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
      () => resolve({}),
      { timeout: 5000, enableHighAccuracy: true }
    );
  });

  const openPinModal = (type: string) => {
    setPin('');
    setPinError('');
    setActionType(type);
    setShowPinModal(true);
  };

  const handlePinSubmit = async () => {
    if (!pin || pin.length !== 6) {
      setPinError('PIN harus 6 digit');
      return;
    }
    setLoading(true);
    setPinError('');

    try {
      const geo = await getPosition();
      let endpoint = '';
      const payload: Record<string, unknown> = { model, id, security_pin: pin, ...geo };

      if (actionType === 'verify') {
        endpoint = '/approval/verify';
      } else if (actionType === 'approve') {
        endpoint = '/approval/approve';
      } else if (actionType === 'pay') {
        endpoint = '/approval/pay';
      }

      const res = await api.post(endpoint, payload);
      if (onUpdate) onUpdate(res.data.data);
      setShowPinModal(false);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      setPinError(e.response?.data?.message || e.message || 'Gagal memproses');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setShowPinModal(false);
    setPin('');
    setPinError('');
  };

  const statusLabel = status || (approvedAt ? 'approved' : verifiedAt ? 'verified' : 'draft');

  return (
    <>
      <div className="approval-status">
        {statusLabel === 'paid' ? (
          <span className="badge badge-green" title={`Dibayar ${approvedAt ? new Date(approvedAt).toLocaleDateString('id-ID') : ''}`}>
            Lunas
          </span>
        ) : statusLabel === 'approved' ? (
          <span className="badge badge-green">Disetujui</span>
        ) : statusLabel === 'verified' ? (
          <span className="badge badge-blue">Terverifikasi</span>
        ) : (
          <span className="badge badge-orange">Draft</span>
        )}

        <div className="flex gap-2" style={{ marginTop: 4 }}>
          {can('canVerify') && statusLabel === 'draft' && (
            <button className="btn btn-sm btn-outline" onClick={() => openPinModal('verify')} disabled={loading}>
              Verifikasi
            </button>
          )}
          {can('canApprove') && statusLabel === 'verified' && (
            <button className="btn btn-sm btn-success" onClick={() => openPinModal('approve')} disabled={loading}>
              Setujui
            </button>
          )}
          {can('canPay') && statusLabel === 'approved' && PAYABLE_MODELS.includes(model) && (
            <button className="btn btn-sm btn-primary" onClick={() => openPinModal('pay')} disabled={loading}>
              Bayarkan
            </button>
          )}
        </div>
      </div>

      {showPinModal && (
        <div className="modal-overlay" onClick={handleClose}>
          <div className="modal-content" style={{ maxWidth: 400 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>
                {actionType === 'verify' ? 'Verifikasi Data' :
                 actionType === 'approve' ? 'Setujui Data' :
                 'Bayarkan Payroll'}
              </h3>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: 12, fontSize: 13, color: '#666', textAlign: 'center' }}>
                Masukkan PIN keamanan 6 digit untuk melanjutkan
              </p>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                className="form-input"
                placeholder="******"
                value={pin}
                onChange={(e) => { setPin(e.target.value.replace(/\D/g, '')); setPinError(''); }}
                autoFocus
                style={{ fontSize: 24, letterSpacing: 8, textAlign: 'center', padding: '12px 16px' }}
              />
              {pinError && <p style={{ color: '#D32F2F', fontSize: 12, marginTop: 6, textAlign: 'center' }}>{pinError}</p>}
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={handleClose} disabled={loading}>Batal</button>
              <button className="btn btn-primary" onClick={handlePinSubmit} disabled={loading || pin.length !== 6}>
                {loading ? 'Memproses...' :
                 actionType === 'verify' ? 'Verifikasi' :
                 actionType === 'approve' ? 'Setujui' : 'Bayarkan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
