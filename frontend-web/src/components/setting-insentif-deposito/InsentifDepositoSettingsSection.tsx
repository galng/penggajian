import { useState, useEffect, useCallback } from 'react';
import api from '../../services/api';
import { usePermission } from '../../hooks/usePermission';
import { useToast } from '../Toast';

interface InsentifDepositoSetting {
  id: number;
  key: string;
  label: string;
  rate_default: number;
  rate_min: number;
  rate_max: number;
  pembagi_per_tahun: number;
  catatan_laporan: string;
  is_active: boolean;
  approval_status: string;
  created_at: string;
  updated_at: string;
}

interface PendingChange {
  id: number;
  insentif_deposito_setting_id: number;
  label: string;
  fields: string[];
  changes: { field: string; old_value: string; new_value: string }[];
  requested_by: string;
  alasan_perubahan: string;
  created_at: string;
}

interface AuditLog {
  id: number;
  insentif_deposito_setting_id: number | null;
  action: string;
  field_changed: string;
  old_value: string;
  new_value: string;
  created_at: string;
  changer?: { name: string };
  setting?: { label: string };
}

interface ApprovalHistory {
  id: number;
  insentif_deposito_setting_id: number;
  field_changed: string;
  old_value: string;
  new_value: string;
  status: string;
  alasan_perubahan: string;
  rejection_reason: string | null;
  created_at: string;
  requester?: { name: string };
  approver?: { name: string };
  setting?: { label: string };
}

const DIRECTOR_ROLES = ['super_administrator', 'direktur_utama', 'direktur_operasional', 'direktur_bisnis'];

const FIELDS: { key: string; label: string; desc: string; type?: string; suffix?: string; textarea?: boolean }[] = [
  { key: 'rate_default', label: 'Rate Default', desc: 'Rate (%) yang dipakai otomatis jika persentase tidak diisi', type: 'number', suffix: '%' },
  { key: 'rate_min', label: 'Rate Minimum', desc: 'Batas bawah persentase rate yang diizinkan', type: 'number', suffix: '%' },
  { key: 'rate_max', label: 'Rate Maksimum', desc: 'Batas atas persentase rate yang diizinkan', type: 'number', suffix: '%' },
  { key: 'pembagi_per_tahun', label: 'Pembagi Perhitungan', desc: 'Pembagi per tahun pada rumus insentif', type: 'number', suffix: 'bulan' },
  { key: 'catatan_laporan', label: 'Catatan / Teks Laporan', desc: 'Catatan yang dicantumkan pada laporan insentif', type: 'text', textarea: true, suffix: '' },
];

export default function InsentifDepositoSettingsSection({ onChanged }: { onChanged?: () => void }) {
  const [settings, setSettings] = useState<InsentifDepositoSetting[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [pendingChanges, setPendingChanges] = useState<PendingChange[]>([]);
  const [approvalHistory, setApprovalHistory] = useState<ApprovalHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeSub, setActiveSub] = useState('aturan');
  const [editForm, setEditForm] = useState<Record<string, string>>({});
  const [reasonModal, setReasonModal] = useState<{ open: boolean; settingId: number | null; action: string }>({ open: false, settingId: null, action: '' });
  const [reason, setReason] = useState('');
  const { showToast } = useToast();
  const perm = usePermission();

  const isDirector = DIRECTOR_ROLES.includes(perm.role);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [setRes, pendRes, auditRes, histRes] = await Promise.all([
        api.get('/insentif-deposito-settings'),
        api.get('/insentif-deposito-settings/pending'),
        api.get('/insentif-deposito-settings/audit/log', { params: { per_page: 50 } }),
        api.get('/insentif-deposito-settings/approval-history'),
      ]);
      setSettings(setRes.data.data || []);
      setPendingChanges(pendRes.data.data || []);
      setAuditLogs(auditRes.data.data?.data || auditRes.data.data || []);
      setApprovalHistory(histRes.data.data?.data || histRes.data.data || []);
    } catch { showToast('Gagal memuat setting insentif deposito', 'error'); }
    finally { setLoading(false); }
  }, [showToast]);

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    if (settings.length > 0) {
      const s = settings[0];
      const form: Record<string, string> = {};
      FIELDS.forEach(f => { form[f.key] = String((s as unknown as Record<string, string | number>)[f.key] ?? ''); });
      setEditForm(form);
    }
  }, [settings]);

  const setting = settings[0];
  const pendingCount = pendingChanges.length;

  const handleSave = async () => {
    if (!setting) return;
    const alasan = window.prompt('Alasan perubahan (wajib):');
    if (!alasan || alasan.trim() === '') { showToast('Alasan perubahan wajib diisi', 'warning'); return; }

    const min = parseFloat(editForm.rate_min);
    const max = parseFloat(editForm.rate_max);
    if (!isNaN(min) && !isNaN(max) && min > max) {
      showToast('Rate minimum tidak boleh lebih besar dari rate maksimum', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload: Record<string, unknown> = { alasan_perubahan: alasan };
      FIELDS.forEach(f => {
        if (f.textarea || f.key === 'catatan_laporan') {
          payload[f.key] = editForm[f.key] || '';
        } else {
          payload[f.key] = parseFloat(editForm[f.key]) || 0;
        }
      });
      const res = await api.put(`/insentif-deposito-settings/${setting.id}`, payload);
      showToast(res.data.message || 'Perubahan setting insentif deposito berhasil disimpan', 'success');
      fetchData();
      onChanged?.();
    } catch (err: unknown) {
      showToast((err as { message?: string }).message || 'Gagal menyimpan perubahan', 'error');
    }
    finally { setSaving(false); }
  };

  const handleApproval = async (settingId: number, action: 'approve' | 'reject') => {
    if (action === 'reject') {
      setReasonModal({ open: true, settingId, action });
      return;
    }
    try {
      const res = await api.post(`/insentif-deposito-settings/${settingId}/approval`, { action });
      showToast(res.data.message || 'Perubahan berhasil disetujui', 'success');
      setReasonModal({ open: false, settingId: null, action: '' });
      setReason('');
      fetchData();
      onChanged?.();
    } catch (err: unknown) {
      showToast((err as { message?: string }).message || 'Gagal memproses persetujuan', 'error');
    }
  };

  const submitRejection = async () => {
    if (!reasonModal.settingId || !reason) { showToast('Alasan penolakan wajib diisi', 'warning'); return; }
    try {
      const res = await api.post(`/insentif-deposito-settings/${reasonModal.settingId}/approval`, {
        action: 'reject', rejection_reason: reason,
      });
      showToast(res.data.message || 'Perubahan berhasil ditolak', 'warning');
      setReasonModal({ open: false, settingId: null, action: '' });
      setReason('');
      fetchData();
      onChanged?.();
    } catch (err: unknown) {
      showToast((err as { message?: string }).message || 'Gagal menolak perubahan', 'error');
    }
  };

  const updateField = (key: string, value: string) => {
    setEditForm(prev => ({ ...prev, [key]: value }));
  };

  if (loading) {
    return <div className="loading-wrap"><div className="spinner" /><p>Memuat setting insentif deposito...</p></div>;
  }

  if (!setting) {
    return <div className="empty-state"><h4>Setting belum tersedia</h4><p>Hubungi administrator untuk membuat setting insentif deposito.</p></div>;
  }

  return (
    <div>
      <div style={{ background: pendingCount > 0 ? '#FFF3E0' : 'var(--primary-light)', padding: '8px 14px', borderRadius: 8, fontSize: 12, color: pendingCount > 0 ? '#E65100' : 'var(--primary)', marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span>
          {pendingCount > 0
            ? `Ada ${pendingCount} perubahan menunggu persetujuan direksi.`
            : 'Semua setting insentif deposito dalam status aktif.'}
        </span>
        {pendingCount > 0 && isDirector && (
          <span style={{ fontWeight: 600 }}>Anda memiliki wewenang approval</span>
        )}
      </div>

      <div className="flex gap-2" style={{ marginBottom: 16, overflowX: 'auto', flexWrap: 'nowrap', paddingBottom: 4 }}>
        {[
          { key: 'aturan', label: 'Aturan Insentif Deposito' },
          { key: 'pending', label: `Pending Approval${pendingCount > 0 ? ` (${pendingCount})` : ''}` },
          { key: 'audit', label: 'Audit Log' },
          { key: 'riwayat', label: 'Riwayat Approval' },
        ].map(m => (
          <button key={m.key}
            onClick={() => setActiveSub(m.key)}
            style={{
              padding: '6px 14px', borderRadius: 20, border: 'none', cursor: 'pointer', whiteSpace: 'nowrap', fontSize: 12, fontWeight: 500, transition: 'all 0.2s',
              background: activeSub === m.key ? 'var(--primary)' : '#f0f0f0',
              color: activeSub === m.key ? '#fff' : 'var(--gray-700)',
              position: 'relative',
            }}>
            {m.label}
            {m.key === 'pending' && pendingCount > 0 && (
              <span style={{
                position: 'absolute', top: -4, right: -4, background: '#D32F2F', color: '#fff',
                borderRadius: 10, padding: '1px 6px', fontSize: 10, fontWeight: 700,
              }}>{pendingCount}</span>
            )}
          </button>
        ))}
      </div>

      {activeSub === 'aturan' && (
        <AturanSection setting={setting} editForm={editForm} updateField={updateField}
          saving={saving} handleSave={handleSave} isDirector={isDirector} />
      )}
      {activeSub === 'pending' && (
        <PendingApprovalSection pendingChanges={pendingChanges}
          isDirector={isDirector} handleApproval={handleApproval} />
      )}
      {activeSub === 'audit' && <AuditSection auditLogs={auditLogs} />}
      {activeSub === 'riwayat' && <RiwayatSection approvalHistory={approvalHistory} />}

      {reasonModal.open && (
        <div className="modal-overlay" onClick={() => setReasonModal({ open: false, settingId: null, action: '' })}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 450 }}>
            <div className="modal-header"><h3>Alasan Penolakan</h3></div>
            <div className="modal-body">
              <div className="form-group">
                <label>Alasan menolak perubahan ini:</label>
                <textarea className="form-input" rows={4} value={reason}
                  onChange={e => setReason(e.target.value)}
                  placeholder="Jelaskan alasan penolakan..." />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setReasonModal({ open: false, settingId: null, action: '' })}>Batal</button>
              <button className="btn btn-danger" onClick={submitRejection}>Tolak Perubahan</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AturanSection({ setting, editForm, updateField, saving, handleSave, isDirector }: {
  setting: InsentifDepositoSetting; editForm: Record<string, string>;
  updateField: (k: string, v: string) => void;
  saving: boolean; handleSave: () => void; isDirector: boolean;
}) {
  return (
    <div>
      <div style={{ background: 'var(--primary-light)', padding: '8px 14px', borderRadius: 8, fontSize: 12, color: 'var(--primary)', marginBottom: 12 }}>
        Atur parameter insentif deposito. {!isDirector && 'Perubahan akan memerlukan persetujuan direksi.'}
      </div>

      <div style={{ background: '#fff', borderRadius: 8, border: '1px solid #eee', padding: 16, marginBottom: 12, borderLeft: '4px solid #1565c0' }}>
        <div style={{ fontWeight: 700, marginBottom: 12 }}>{setting.label}</div>
        <div className="table-wrap" style={{ boxShadow: 'none', marginBottom: 0 }}>
          <table className="salary-table" style={{ minWidth: 720 }}>
            <thead>
              <tr className="sub-header-row">
                <th style={{ width: 260, textAlign: 'left' }}>Parameter</th>
                <th style={{ width: 200 }}>Nilai</th>
                <th style={{ textAlign: 'left' }}>Keterangan</th>
              </tr>
            </thead>
            <tbody>
              {FIELDS.map(f => {
                const isTextarea = !!f.textarea;
                const isCatatan = f.key === 'catatan_laporan';
                return (
                  <tr key={f.key}>
                    <td style={{ fontWeight: 600, textAlign: 'left' }}>{f.label}</td>
                    <td>
                      {isTextarea ? (
                        <textarea className="form-textarea" rows={2} style={{ width: 260 }}
                          value={editForm[f.key] ?? ''}
                          onChange={e => updateField(f.key, e.target.value)}
                          placeholder="Catatan laporan..." />
                      ) : (
                        <input className="form-input" type="number" min="0" step="0.01" style={{ width: 120 }}
                          value={editForm[f.key] ?? ''}
                          onChange={e => updateField(f.key, e.target.value)} />
                      )}
                    </td>
                    <td style={{ textAlign: 'left', fontSize: 11, color: '#888' }}>
                      {f.desc}
                      {!isCatatan && f.suffix === '%' ? ` (${editForm[f.key] || 0}%)` : ''}
                      {f.suffix === 'bulan' ? ` (${editForm[f.key] || 12} bulan)` : ''}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div style={{ background: '#fff', borderRadius: 8, border: '1px solid #eee', padding: 16, marginBottom: 12, borderLeft: '4px solid #e65100' }}>
        <div style={{ fontWeight: 700, marginBottom: 8 }}>Pratinjau Catatan (Note)</div>
        <div style={{ background: '#f5f5f5', padding: '10px 14px', borderRadius: 6, fontSize: 12, lineHeight: 1.8, fontFamily: 'monospace' }}>
          <div>Rate default = {editForm.rate_default || 2}% | Min = {editForm.rate_min || 0}% | Max = {editForm.rate_max || 10}%</div>
          <div>Pembagi perhitungan = {editForm.pembagi_per_tahun || 12} bulan</div>
          <div>Insentif = Nominal Deposito x Rate% / 100 / {editForm.pembagi_per_tahun || 12}</div>
          {editForm.catatan_laporan ? <div style={{ marginTop: 6 }}>Catatan: {editForm.catatan_laporan}</div> : null}
        </div>
      </div>

      <div className="flex gap-2" style={{ marginTop: 12, alignItems: 'center' }}>
        <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? 'Menyimpan...' : 'Simpan Setting Insentif Deposito'}
        </button>
        {!isDirector && (
          <span style={{ fontSize: 11, color: '#888' }}>ⓘ Perubahan akan masuk antrian persetujuan direksi</span>
        )}
      </div>
    </div>
  );
}

function PendingApprovalSection({ pendingChanges, isDirector, handleApproval }: {
  pendingChanges: PendingChange[]; isDirector: boolean;
  handleApproval: (id: number, action: 'approve' | 'reject') => void;
}) {
  const FIELD_LABELS: Record<string, string> = Object.fromEntries(FIELDS.map(f => [f.key, f.label]));
  return (
    <div>
      <div style={{ background: '#FFF3E0', padding: '8px 14px', borderRadius: 8, fontSize: 12, color: '#E65100', marginBottom: 12 }}>
        {pendingChanges.length} perubahan menunggu persetujuan. {isDirector ? 'Anda dapat menyetujui atau menolak.' : 'Hubungi direktur untuk menyetujui perubahan.'}
      </div>

      {pendingChanges.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 32, color: '#888' }}>
          <div style={{ fontSize: 32, marginBottom: 8 }}>✅</div>
          <p>Tidak ada perubahan yang menunggu persetujuan.</p>
        </div>
      ) : (
        <>
          {pendingChanges.map(pc => (
            <div key={pc.id} style={{ background: '#fff', borderRadius: 8, border: '1px solid #FFB74D', padding: 16, marginBottom: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: 8 }}>
                <div>
                  <span style={{ fontWeight: 600, fontSize: 14 }}>{pc.label || 'Aturan Insentif Deposito'}</span>
                  <span style={{ fontSize: 11, color: '#888', marginLeft: 8 }}>
                    oleh {pc.requested_by || 'Unknown'} · {new Date(pc.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <span style={{
                  background: '#FFF3E0', color: '#E65100', padding: '2px 10px', borderRadius: 12, fontSize: 11, fontWeight: 600,
                }}>Pending</span>
              </div>

              <div style={{ fontSize: 12, color: '#888', marginBottom: 8 }}>
                <strong>Alasan:</strong> {pc.alasan_perubahan}
              </div>

              <table style={{ width: '100%', fontSize: 12, borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: '#f5f5f5' }}>
                    <th style={{ padding: '6px 8px', textAlign: 'left' }}>Field</th>
                    <th style={{ padding: '6px 8px', textAlign: 'left' }}>Nilai Lama</th>
                    <th style={{ padding: '6px 8px', textAlign: 'left' }}>Nilai Baru</th>
                  </tr>
                </thead>
                <tbody>
                  {pc.changes.map((ch, idx) => (
                    <tr key={idx} style={{ borderTop: '1px solid #f0f0f0' }}>
                      <td style={{ padding: '6px 8px', fontWeight: 500 }}>{FIELD_LABELS[ch.field] || ch.field}</td>
                      <td style={{ padding: '6px 8px', color: '#D32F2F' }}>{ch.old_value}</td>
                      <td style={{ padding: '6px 8px', color: '#2E7D32', fontWeight: 600 }}>{ch.new_value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {isDirector && (
                <div className="flex gap-2" style={{ marginTop: 12 }}>
                  <button className="btn btn-primary btn-sm" onClick={() => handleApproval(pc.insentif_deposito_setting_id, 'approve')}>
                    ✓ Setujui
                  </button>
                  <button className="btn btn-danger btn-sm" onClick={() => handleApproval(pc.insentif_deposito_setting_id, 'reject')}>
                    ✕ Tolak
                  </button>
                </div>
              )}
            </div>
          ))}
        </>
      )}
    </div>
  );
}

function AuditSection({ auditLogs }: { auditLogs: AuditLog[] }) {
  const FIELD_LABELS: Record<string, string> = Object.fromEntries(FIELDS.map(f => [f.key, f.label]));
  return (
    <div>
      <div style={{ background: 'var(--primary-light)', padding: '8px 14px', borderRadius: 8, fontSize: 12, color: 'var(--primary)', marginBottom: 12 }}>
        Riwayat perubahan setting insentif deposito.
      </div>
      <div className="table-wrap">
        <table className="salary-table">
          <thead>
            <tr className="sub-header-row">
              <th>Tanggal</th>
              <th>Setting</th>
              <th>Field</th>
              <th>Nilai Lama</th>
              <th>Nilai Baru</th>
              <th>Diubah Oleh</th>
            </tr>
          </thead>
          <tbody>
            {auditLogs.length === 0 ? (
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: 24, color: '#888' }}>Belum ada perubahan</td></tr>
            ) : auditLogs.map(log => (
              <tr key={log.id}>
                <td style={{ fontSize: 11 }}>{new Date(log.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</td>
                <td style={{ fontWeight: 600 }}>{log.setting?.label || '-'}</td>
                <td style={{ fontSize: 12 }}>{FIELD_LABELS[log.field_changed] || log.field_changed}</td>
                <td style={{ fontSize: 12, color: '#D32F2F' }}>{log.old_value}</td>
                <td style={{ fontSize: 12, color: '#2E7D32' }}>{log.new_value}</td>
                <td>{log.changer?.name || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function RiwayatSection({ approvalHistory }: { approvalHistory: ApprovalHistory[] }) {
  const FIELD_LABELS: Record<string, string> = Object.fromEntries(FIELDS.map(f => [f.key, f.label]));
  return (
    <div>
      <div style={{ background: 'var(--primary-light)', padding: '8px 14px', borderRadius: 8, fontSize: 12, color: 'var(--primary)', marginBottom: 12 }}>
        Riwayat persetujuan perubahan setting insentif deposito.
      </div>
      <div className="table-wrap">
        <table className="salary-table">
          <thead>
            <tr className="sub-header-row">
              <th>Tanggal</th>
              <th>Setting</th>
              <th>Field</th>
              <th>Perubahan</th>
              <th>Status</th>
              <th>Diminta Oleh</th>
              <th>Diproses Oleh</th>
            </tr>
          </thead>
          <tbody>
            {approvalHistory.length === 0 ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: 24, color: '#888' }}>Belum ada riwayat approval</td></tr>
            ) : approvalHistory.map(h => (
              <tr key={h.id}>
                <td style={{ fontSize: 11 }}>{new Date(h.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</td>
                <td style={{ fontWeight: 600 }}>{h.setting?.label || '-'}</td>
                <td style={{ fontSize: 12 }}>{FIELD_LABELS[h.field_changed] || h.field_changed}</td>
                <td style={{ fontSize: 12 }}>
                  <span style={{ color: '#D32F2F' }}>{h.old_value}</span> → <span style={{ color: '#2E7D32' }}>{h.new_value}</span>
                </td>
                <td>
                  <span style={{
                    padding: '2px 8px', borderRadius: 10, fontSize: 11, fontWeight: 600,
                    background: h.status === 'approved' ? '#E8F5E9' : '#FFEBEE',
                    color: h.status === 'approved' ? '#2E7D32' : '#D32F2F',
                  }}>{h.status === 'approved' ? 'Disetujui' : 'Ditolak'}</span>
                </td>
                <td style={{ fontSize: 12 }}>{h.requester?.name || '-'}</td>
                <td style={{ fontSize: 12 }}>{h.approver?.name || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}