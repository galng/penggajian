import { useState, useEffect, useCallback } from 'react';
import { formatRupiah } from '../../utils/format';
import api from '../../services/api';
import { usePermission } from '../../hooks/usePermission';
import { useToast } from '../Toast';

interface BpjsSetting {
  id: number;
  component: string;
  company_rate: number;
  employee_rate: number;
  dasar_perhitungan: string;
  formula: string | null;
  max_wage: number | null;
  rounding_method: string;
  fixed_component: number;
  komponen_gaji: string[];
  is_active: boolean;
  approval_status: string;
  created_at: string;
  updated_at: string;
}

interface AuditLog {
  id: number;
  bpjs_setting_id: number | null;
  action: string;
  field_changed: string;
  old_value: string;
  new_value: string;
  created_at: string;
  changer?: { name: string };
  setting?: { component: string };
}

interface PendingChange {
  id: number;
  bpjs_setting_id: number;
  component: string;
  fields: string[];
  changes: { field: string; old_value: string; new_value: string }[];
  requested_by: string;
  alasan_perubahan: string;
  created_at: string;
}

interface ApprovalHistory {
  id: number;
  bpjs_setting_id: number;
  field_changed: string;
  old_value: string;
  new_value: string;
  status: string;
  alasan_perubahan: string;
  rejection_reason: string | null;
  created_at: string;
  requester?: { name: string };
  approver?: { name: string };
  setting?: { component: string };
}

const DASAR_OPTIONS = [
  { value: 'gaji_pokok', label: 'Gaji Pokok' },
  { value: 'gaji_bpjs', label: 'Gaji Pokok + Tunj. Struktural' },
  { value: 'penghasilan_tetap', label: 'Penghasilan Tetap (Gaji + Semua Tunjangan)' },
  { value: 'penghasilan_bruto', label: 'Penghasilan Bruto (Gaji + Semua Tunjangan)' },
  { value: 'custom_formula', label: 'Custom — Sesuai Pilihan Komponen Gaji' },
  { value: 'gaji', label: 'Gaji Pokok (nilai lama)' },
];

const ROUNDING_LABELS: Record<string, string> = {
  none: 'Tanpa Pembulatan',
  up: 'Dibulatkan ke Atas',
  down: 'Dibulatkan ke Bawah',
  thousands: 'Pembulatan Ribuan',
  hundreds: 'Pembulatan Ratusan',
};

/** Deskripsi dasar hitung efektif satu komponen (harus sinkron dengan BpjsController@resolveDasar). */
function dasarEfektifLabel(s: BpjsSetting): string {
  const komponen: string[] = Array.isArray(s.komponen_gaji) ? s.komponen_gaji : [];
  switch (s.dasar_perhitungan) {
    case 'custom_formula':
      return komponen.length > 0
        ? `Jumlah ${komponen.length} Komponen Terpilih`
        : 'Gaji + Tunj. Struktural (fallback, belum ada komponen dipilih)';
    case 'gaji_pokok':
    case 'gaji':
      return 'Gaji Pokok';
    case 'gaji_bpjs':
      return 'Gaji Pokok + Tunj. Struktural';
    case 'penghasilan_tetap':
    case 'penghasilan_bruto':
      return 'Gaji + Semua Tunjangan (12 komponen)';
    default:
      return ['JHT', 'JKK', 'JKM'].includes(s.component)
        ? 'Gaji + Tunj. Struktural (default lama)'
        : 'Gaji Pokok (default lama)';
  }
}

const ROUNDING_OPTIONS = [
  { value: 'none', label: 'Tanpa Pembulatan' },
  { value: 'up', label: 'Pembulatan ke Atas' },
  { value: 'down', label: 'Pembulatan ke Bawah' },
  { value: 'thousands', label: 'Pembulatan Ribuan' },
  { value: 'hundreds', label: 'Pembulatan Ratusan' },
];

const ALL_COMPONENTS = [
  { value: 'gaji_pokok', label: 'Gaji Pokok' },
  { value: 'tunj_struktural', label: 'Tunjangan Jabatan' },
  { value: 'tunj_fungsional', label: 'Tunj. Fungsional' },
  { value: 'tunj_komunikasi', label: 'Tunj. Komunikasi' },
  { value: 'tunj_jobdesc', label: 'Tunj. Job Desc' },
  { value: 'tunj_kendaraan', label: 'Tunj. Kendaraan' },
  { value: 'tunj_pendidikan', label: 'Tunj. Pendidikan' },
  { value: 'tunj_masakerja', label: 'Tunj. Masa Kerja' },
  { value: 'tunj_insentif', label: 'Tunj. Insentif' },
  { value: 'tunj_makan', label: 'Tunj. Makan / Transport' },
  { value: 'tunj_pph', label: 'Tunj. PPH' },
  { value: 'tunj_jamsostek', label: 'Tunj. Jamsostek' },
];

const COMPONENT_LABELS: Record<string, string> = {
  JHT: 'JHT (Jaminan Hari Tua)',
  JKK: 'JKK (Jaminan Kecelakaan Kerja)',
  JKM: 'JKM (Jaminan Kematian)',
  JP: 'JP (Jaminan Pensiun)',
  JPK: 'JPK / BPJS Kesehatan',
};

const COMPONENT_COLORS: Record<string, string> = {
  JHT: '#1565C0', JKK: '#E65100', JKM: '#6A1B9A', JP: '#2E7D32', JPK: '#C62828',
};

const DIRECTOR_ROLES = ['super_administrator', 'direktur_utama', 'direktur_operasional', 'direktur_bisnis'];

export default function BpjsSettingsSection() {
  const [settings, setSettings] = useState<BpjsSetting[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [pendingChanges, setPendingChanges] = useState<PendingChange[]>([]);
  const [approvalHistory, setApprovalHistory] = useState<ApprovalHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { showToast } = useToast();
  const [activeSub, setActiveSub] = useState('tarif');
  const [editForm, setEditForm] = useState<Record<string, any>>({});
  const [reasonModal, setReasonModal] = useState<{ open: boolean; settingId: number | null; action: string }>({ open: false, settingId: null, action: '' });
  const [reason, setReason] = useState('');
  const perm = usePermission();

  const isDirector = DIRECTOR_ROLES.includes(perm.role);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [setRes, pendRes, auditRes, histRes] = await Promise.all([
        api.get('/bpjs-settings'),
        api.get('/bpjs-settings/pending'),
        api.get('/bpjs-settings/audit/log', { params: { per_page: 50 } }),
        api.get('/bpjs-settings/approval-history'),
      ]);
      setSettings(setRes.data.data || []);
      setPendingChanges(pendRes.data.data || []);
      setAuditLogs(auditRes.data.data?.data || auditRes.data.data || []);
      setApprovalHistory(histRes.data.data?.data || histRes.data.data || []);
    } catch {}
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    if (settings.length > 0) {
      setEditForm(prev => {
        const form: Record<string, any> = {};
        settings.forEach(s => {
          form[s.component] = {
            company_rate: s.company_rate,
            employee_rate: s.employee_rate,
            dasar_perhitungan: s.dasar_perhitungan,
            max_wage: s.max_wage,
            rounding_method: s.rounding_method,
            fixed_component: s.fixed_component,
            komponen_gaji: s.komponen_gaji || [],
          };
        });
        return form;
      });
    }
  }, [settings]);

  const handleSave = async () => {
    const alasan = window.prompt('Alasan perubahan (wajib):');
    if (!alasan || alasan.trim() === '') { showToast('Alasan perubahan wajib diisi', 'warning'); return; }

    setSaving(true);
    try {
      const payload = {
        settings: settings.map(s => ({
          component: s.component,
          ...(editForm[s.component] || {}),
        })),
        alasan_perubahan: alasan,
      };
      const res = await api.post('/bpjs-settings/bulk', payload);
      showToast(res.data.message || 'Perubahan tarif BPJS berhasil disimpan', 'success');
      fetchData();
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
      const res = await api.post(`/bpjs-settings/${settingId}/approval`, { action });
      showToast(action === 'approve' ? 'Perubahan berhasil disetujui' : 'Perubahan berhasil diproses', 'success');
      setReasonModal({ open: false, settingId: null, action: '' });
      setReason('');
      fetchData();
    } catch (err: unknown) {
      showToast((err as { message?: string }).message || 'Gagal memproses persetujuan', 'error');
    }
  };

  const submitRejection = async () => {
    if (!reasonModal.settingId || !reason) { showToast('Alasan penolakan wajib diisi', 'warning'); return; }
    try {
      const res = await api.post(`/bpjs-settings/${reasonModal.settingId}/approval`, {
        action: 'reject', rejection_reason: reason,
      });
      showToast('Perubahan berhasil ditolak', 'warning');
      setReasonModal({ open: false, settingId: null, action: '' });
      setReason('');
      fetchData();
    } catch (err: unknown) {
      showToast((err as { message?: string }).message || 'Gagal menolak perubahan', 'error');
    }
  };

  const updateField = (comp: string, field: string, value: any) => {
    setEditForm(prev => ({
      ...prev,
      [comp]: { ...prev[comp], [field]: value },
    }));
  };

  const pendingCount = pendingChanges.length;

  const subMenus = [
    { key: 'tarif', label: 'Tarif BPJS' },
    { key: 'rumus', label: 'Rumus Perhitungan' },
    { key: 'batas', label: 'Batas Maksimum Upah' },
    { key: 'pembulatan', label: 'Pembulatan' },
    { key: 'komponen', label: 'Komponen Gaji' },
    { key: 'pending', label: `Pending Approval${pendingCount > 0 ? ` (${pendingCount})` : ''}` },
    { key: 'kepesertaan', label: 'Status Kepesertaan' },
    { key: 'akun', label: 'Mapping Akun' },
    { key: 'audit', label: 'Audit Log' },
  ];

  if (loading) {
    return <div className="loading-wrap"><div className="spinner" /><p>Memuat setting BPJS...</p></div>;
  }

  return (
    <div>
      <div style={{ background: pendingCount > 0 ? '#FFF3E0' : 'var(--primary-light)', padding: '8px 14px', borderRadius: 8, fontSize: 12, color: pendingCount > 0 ? '#E65100' : 'var(--primary)', marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span>
          {pendingCount > 0
            ? `Ada ${pendingCount} perubahan menunggu persetujuan direksi.`
            : 'Semua setting BPJS dalam status aktif.'}
        </span>
        {pendingCount > 0 && isDirector && (
          <span style={{ fontWeight: 600 }}>Anda memiliki wewenang approval</span>
        )}
      </div>

      <div className="flex gap-2" style={{ marginBottom: 16, overflowX: 'auto', flexWrap: 'nowrap', paddingBottom: 4 }}>
        {subMenus.map(m => (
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

      {activeSub === 'tarif' && (
        <TarifSection settings={settings} editForm={editForm} updateField={updateField}
          saving={saving} handleSave={handleSave} isDirector={isDirector} />
      )}
      {activeSub === 'rumus' && <RumusSection settings={settings} />}
      {activeSub === 'batas' && (
        <BatasSection settings={settings} editForm={editForm} updateField={updateField}
          saving={saving} handleSave={handleSave} isDirector={isDirector} />
      )}
      {activeSub === 'pembulatan' && (
        <PembulatanSection settings={settings} editForm={editForm} updateField={updateField}
          saving={saving} handleSave={handleSave} isDirector={isDirector} />
      )}
      {activeSub === 'komponen' && (
        <KomponenGajiSection settings={settings} editForm={editForm} updateField={updateField}
          saving={saving} handleSave={handleSave} />
      )}
      {activeSub === 'pending' && (
        <PendingApprovalSection pendingChanges={pendingChanges}
          isDirector={isDirector} handleApproval={handleApproval} />
      )}
      {activeSub === 'kepesertaan' && <KepesertaanSection />}
      {activeSub === 'akun' && <AkunSection />}
      {activeSub === 'audit' && <AuditSection auditLogs={auditLogs} approvalHistory={approvalHistory} />}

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

function TarifSection({ settings, editForm, updateField, saving, handleSave, isDirector }: {
  settings: BpjsSetting[]; editForm: Record<string, any>; updateField: (c: string, f: string, v: any) => void;
  saving: boolean; handleSave: () => void; isDirector: boolean;
}) {
  return (
    <div>
      <div style={{ background: 'var(--primary-light)', padding: '8px 14px', borderRadius: 8, fontSize: 12, color: 'var(--primary)', marginBottom: 12 }}>
        Atur persentase tarif BPJS dan dasar perhitungannya. {!isDirector && 'Perubahan akan memerlukan persetujuan direksi.'}
        <div style={{ marginTop: 4, fontSize: 11, opacity: 0.85 }}>
          Dasar hitung: Gaji Pokok · Gaji + Tunj. Struktural · Penghasilan Tetap/Bruto (Gaji + Semua Tunjangan) · Custom (sesuai tab Komponen Gaji).
        </div>
      </div>
      <div className="table-wrap">
        <table className="salary-table">
          <thead>
            <tr className="sub-header-row">
              <th>Komponen</th>
              <th>Perusahaan (%)</th>
              <th>Pegawai (%)</th>
              <th>Dasar Perhitungan</th>
              <th>Tambahan Tetap</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {settings.map(s => (
              <tr key={s.id}>
                <td style={{ fontWeight: 600 }}>
                  <span style={{ color: COMPONENT_COLORS[s.component] }}>{s.component}</span>
                  <div style={{ fontSize: 11, color: '#888' }}>{COMPONENT_LABELS[s.component]}</div>
                </td>
                <td>
                  <input className="form-input" type="number" step="0.01" style={{ width: 100 }}
                    value={editForm[s.component]?.company_rate ?? s.company_rate}
                    onChange={e => updateField(s.component, 'company_rate', parseFloat(e.target.value) || 0)} />
                </td>
                <td>
                  <input className="form-input" type="number" step="0.01" style={{ width: 100 }}
                    value={editForm[s.component]?.employee_rate ?? s.employee_rate}
                    onChange={e => updateField(s.component, 'employee_rate', parseFloat(e.target.value) || 0)} />
                </td>
                <td>
                  <select className="form-input" style={{ width: 180 }}
                    value={editForm[s.component]?.dasar_perhitungan ?? s.dasar_perhitungan}
                    onChange={e => updateField(s.component, 'dasar_perhitungan', e.target.value)}>
                    {DASAR_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </td>
                <td>
                  <input className="form-input" type="number" style={{ width: 120 }}
                    value={editForm[s.component]?.fixed_component ?? s.fixed_component}
                    onChange={e => updateField(s.component, 'fixed_component', parseFloat(e.target.value) || 0)} />
                </td>
                <td>
                  <span style={{
                    padding: '2px 8px', borderRadius: 10, fontSize: 11, fontWeight: 600,
                    background: s.approval_status === 'pending' ? '#FFF3E0' : '#E8F5E9',
                    color: s.approval_status === 'pending' ? '#E65100' : '#2E7D32',
                  }}>
                    {s.approval_status === 'pending' ? 'Pending' : 'Aktif'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex gap-2" style={{ marginTop: 12, alignItems: 'center' }}>
        <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? 'Menyimpan...' : 'Simpan Semua Tarif'}
        </button>
        {!isDirector && (
          <span style={{ fontSize: 11, color: '#888' }}>ⓘ Perubahan akan masuk antrian persetujuan direksi</span>
        )}
      </div>
    </div>
  );
}

function RumusSection({ settings }: { settings: BpjsSetting[] }) {
  return (
    <div>
      <div style={{ background: 'var(--primary-light)', padding: '8px 14px', borderRadius: 8, fontSize: 12, color: 'var(--primary)', marginBottom: 12 }}>
        Rumus perhitungan mengikuti setting Dasar Perhitungan &amp; Pembulatan di tab lain. Sistem menghitung otomatis berdasarkan rumus efektif ini.
      </div>
      {settings.map(s => {
        const baseLabel = dasarEfektifLabel(s);
        const rounding = ROUNDING_LABELS[s.rounding_method] || 'Tanpa Pembulatan';
        return (
          <div key={s.id} style={{
            background: '#fff', borderRadius: 8, border: s.approval_status === 'pending' ? '1px solid #FFB74D' : '1px solid #eee', padding: 16, marginBottom: 8,
            borderLeft: `4px solid ${COMPONENT_COLORS[s.component]}`,
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <span style={{ fontWeight: 600, color: COMPONENT_COLORS[s.component] }}>{s.component}</span>
                <div style={{ fontSize: 11, color: '#888', marginTop: 2 }}>{COMPONENT_LABELS[s.component]}</div>
              </div>
              <div className="flex gap-2" style={{ alignItems: 'center' }}>
                <span style={{ fontSize: 12, color: '#888' }}>P: {s.company_rate}% | K: {s.employee_rate}%</span>
                {s.approval_status === 'pending' && (
                  <span style={{ background: '#FFF3E0', color: '#E65100', padding: '1px 6px', borderRadius: 8, fontSize: 10, fontWeight: 600 }}>Pending</span>
                )}
              </div>
            </div>
            <div style={{ marginTop: 8, background: '#f5f5f5', padding: '8px 12px', borderRadius: 6, fontFamily: 'monospace', fontSize: 12 }}>
              ({baseLabel}) × (rate / 100){(s.fixed_component ?? 0) > 0 ? ' + Tambahan Tetap' : ''}
            </div>
            <div style={{ marginTop: 4, fontSize: 11, color: '#888' }}>
              Dasar: {DASAR_OPTIONS.find(o => o.value === s.dasar_perhitungan)?.label || s.dasar_perhitungan}
              {s.max_wage ? ` | Max: ${formatRupiah(s.max_wage)}` : ''}
              {` | ${rounding}`}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function BatasSection({ settings, editForm, updateField }: {
  settings: BpjsSetting[]; editForm: Record<string, any>; updateField: (c: string, f: string, v: any) => void;
  saving: boolean; handleSave: () => void; isDirector: boolean;
}) {
  return (
    <div>
      <div style={{ background: 'var(--primary-light)', padding: '8px 14px', borderRadius: 8, fontSize: 12, color: 'var(--primary)', marginBottom: 12 }}>
        Batas maksimum upah. Jika upah melebihi batas, perhitungan menggunakan nilai batas maksimum.
      </div>
      <div className="table-wrap">
        <table className="salary-table">
          <thead>
            <tr className="sub-header-row">
              <th>Komponen</th>
              <th>Batas Maksimum Upah</th>
              <th>Rate Perusahaan</th>
              <th>Rate Pegawai</th>
            </tr>
          </thead>
          <tbody>
            {settings.map(s => (
              <tr key={s.id}>
                <td style={{ fontWeight: 600, color: COMPONENT_COLORS[s.component] }}>{s.component}</td>
                <td>
                  <input className="form-input" type="number" style={{ width: 180 }}
                    value={editForm[s.component]?.max_wage ?? s.max_wage ?? ''}
                    onChange={e => updateField(s.component, 'max_wage', e.target.value ? parseFloat(e.target.value) : null)}
                    placeholder="Tidak ada batas" />
                </td>
                <td>{s.company_rate}%</td>
                <td>{s.employee_rate}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function PembulatanSection({ settings, editForm, updateField }: {
  settings: BpjsSetting[]; editForm: Record<string, any>; updateField: (c: string, f: string, v: any) => void;
  saving: boolean; handleSave: () => void; isDirector: boolean;
}) {
  return (
    <div>
      <div style={{ background: 'var(--primary-light)', padding: '8px 14px', borderRadius: 8, fontSize: 12, color: 'var(--primary)', marginBottom: 12 }}>
        Metode pembulatan untuk setiap komponen BPJS.
      </div>
      <div className="table-wrap">
        <table className="salary-table">
          <thead>
            <tr className="sub-header-row">
              <th>Komponen</th>
              <th>Metode Pembulatan</th>
            </tr>
          </thead>
          <tbody>
            {settings.map(s => (
              <tr key={s.id}>
                <td style={{ fontWeight: 600, color: COMPONENT_COLORS[s.component] }}>{s.component}</td>
                <td>
                  <select className="form-input" style={{ width: 200 }}
                    value={editForm[s.component]?.rounding_method ?? s.rounding_method}
                    onChange={e => updateField(s.component, 'rounding_method', e.target.value)}>
                    {ROUNDING_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function KomponenGajiSection({ settings, editForm, updateField, saving, handleSave }: {
  settings: BpjsSetting[]; editForm: Record<string, any>; updateField: (c: string, f: string, v: any) => void;
  saving: boolean; handleSave: () => void;
}) {
  return (
    <div>
      <div style={{ background: 'var(--primary-light)', padding: '8px 14px', borderRadius: 8, fontSize: 12, color: 'var(--primary)', marginBottom: 12 }}>
        Pilih komponen gaji yang menjadi dasar perhitungan untuk setiap komponen BPJS. Nilai komponen diambil dari data Semua Gaji pegawai per periode (mengikuti struktur grade).
      </div>
      <div style={{ background: '#FFF8E1', padding: '8px 14px', borderRadius: 8, fontSize: 12, color: '#8D6E00', marginBottom: 12 }}>
        ⓘ Pilihan di bawah <strong>aktif digunakan</strong> saat Dasar Perhitungan komponen terkait diset ke
        <strong> &quot;Custom — Sesuai Pilihan Komponen Gaji&quot;</strong> di tab Tarif BPJS / Batas Maksimum. Jika tidak ada yang dicentang, sistem memakai Gaji + Tunj. Struktural.
      </div>
      {settings.map(s => (
        <div key={s.id} style={{
          background: '#fff', borderRadius: 8, border: '1px solid #eee', padding: 16, marginBottom: 8,
          borderLeft: `4px solid ${COMPONENT_COLORS[s.component]}`,
        }}>
          <div style={{ fontWeight: 600, color: COMPONENT_COLORS[s.component], marginBottom: 8 }}>
            {s.component} — {COMPONENT_LABELS[s.component]}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {ALL_COMPONENTS.map(c => {
              const selected = editForm[s.component]?.komponen_gaji ?? s.komponen_gaji ?? [];
              const isChecked = selected.includes(c.value);
              return (
                <label key={c.value} style={{
                  display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer',
                  padding: '4px 10px', borderRadius: 6, fontSize: 12,
                  background: isChecked ? 'var(--primary-light)' : '#f5f5f5',
                  border: isChecked ? '1px solid var(--primary)' : '1px solid #e0e0e0',
                  userSelect: 'none',
                }}>
                  <input type="checkbox" checked={isChecked}
                    onChange={() => {
                      const current = [...selected];
                      const idx = current.indexOf(c.value);
                      if (idx >= 0) current.splice(idx, 1);
                      else current.push(c.value);
                      updateField(s.component, 'komponen_gaji', current);
                    }} />
                  {c.label}
                </label>
              );
            })}
          </div>
        </div>
      ))}
      <button className="btn btn-primary" style={{ marginTop: 8 }} onClick={handleSave} disabled={saving}>
        {saving ? 'Menyimpan...' : 'Simpan Komponen Gaji'}
      </button>
    </div>
  );
}

function PendingApprovalSection({ pendingChanges, isDirector, handleApproval }: {
  pendingChanges: PendingChange[]; isDirector: boolean; handleApproval: (id: number, action: 'approve' | 'reject') => void;
}) {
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
                  <span style={{ fontWeight: 600, fontSize: 14, color: COMPONENT_COLORS[pc.component] || '#333' }}>
                    {pc.component}
                  </span>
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
                      <td style={{ padding: '6px 8px', fontWeight: 500 }}>{ch.field}</td>
                      <td style={{ padding: '6px 8px', color: '#D32F2F' }}>{ch.old_value}</td>
                      <td style={{ padding: '6px 8px', color: '#2E7D32', fontWeight: 600 }}>{ch.new_value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {isDirector && (
                <div className="flex gap-2" style={{ marginTop: 12 }}>
                  <button className="btn btn-primary btn-sm" onClick={() => handleApproval(pc.bpjs_setting_id, 'approve')}>
                    ✓ Setujui
                  </button>
                  <button className="btn btn-danger btn-sm" onClick={() => handleApproval(pc.bpjs_setting_id, 'reject')}>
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

function KepesertaanSection() {
  return (
    <div>
      <div style={{ background: 'var(--primary-light)', padding: '8px 14px', borderRadius: 8, fontSize: 12, color: 'var(--primary)', marginBottom: 12 }}>
        Status kepesertaan BPJS pegawai dikelola di menu Data Pegawai.
      </div>
      <div style={{ textAlign: 'center', padding: 32 }}>
        <div style={{ fontSize: 40, marginBottom: 12 }}>👥</div>
        <p>Data kepesertaan BPJS (nomor BPJS Kesehatan & Ketenagakerjaan) diatur per pegawai.</p>
        <a href="/pegawai" style={{ color: 'var(--primary)', fontWeight: 600 }}>Kelola Data Pegawai →</a>
      </div>
    </div>
  );
}

function AkunSection() {
  const akunList = [
    { komponen: 'JHT', perusahaan: '521100', pegawai: '251200' },
    { komponen: 'JKK', perusahaan: '521200', pegawai: '-' },
    { komponen: 'JKM', perusahaan: '521300', pegawai: '-' },
    { komponen: 'JP', perusahaan: '521400', pegawai: '251300' },
    { komponen: 'JPK', perusahaan: '521500', pegawai: '-' },
  ];

  return (
    <div>
      <div style={{ background: 'var(--primary-light)', padding: '8px 14px', borderRadius: 8, fontSize: 12, color: 'var(--primary)', marginBottom: 12 }}>
        Mapping kode akun untuk jurnal akuntansi.
      </div>
      <div className="table-wrap">
        <table className="salary-table">
          <thead>
            <tr className="sub-header-row">
              <th>Komponen</th>
              <th>Kode Akun Perusahaan</th>
              <th>Kode Akun Pegawai</th>
            </tr>
          </thead>
          <tbody>
            {akunList.map(a => (
              <tr key={a.komponen}>
                <td style={{ fontWeight: 600 }}>{a.komponen}</td>
                <td><input className="form-input" style={{ width: 120 }} defaultValue={a.perusahaan} /></td>
                <td><input className="form-input" style={{ width: 120 }} defaultValue={a.pegawai} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AuditSection({ auditLogs, approvalHistory }: { auditLogs: AuditLog[]; approvalHistory: ApprovalHistory[] }) {
  const [tab, setTab] = useState<'logs' | 'approvals'>('logs');
  return (
    <div>
      <div style={{ background: 'var(--primary-light)', padding: '8px 14px', borderRadius: 8, fontSize: 12, color: 'var(--primary)', marginBottom: 12 }}>
        Riwayat perubahan dan approval setting BPJS.
      </div>

      <div className="flex gap-2" style={{ marginBottom: 12 }}>
        <button className={`btn btn-sm ${tab === 'logs' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTab('logs')}>Audit Log</button>
        <button className={`btn btn-sm ${tab === 'approvals' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTab('approvals')}>Riwayat Approval</button>
      </div>

      {tab === 'logs' && (
        <div className="table-wrap">
          <table className="salary-table">
            <thead>
              <tr className="sub-header-row">
                <th>Tanggal</th>
                <th>Komponen</th>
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
                  <td style={{ fontWeight: 600 }}>{log.setting?.component || '-'}</td>
                  <td style={{ fontSize: 12 }}>{log.field_changed}</td>
                  <td style={{ fontSize: 12, color: '#D32F2F' }}>{log.old_value}</td>
                  <td style={{ fontSize: 12, color: '#2E7D32' }}>{log.new_value}</td>
                  <td>{log.changer?.name || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'approvals' && (
        <div className="table-wrap">
          <table className="salary-table">
            <thead>
              <tr className="sub-header-row">
                <th>Tanggal</th>
                <th>Komponen</th>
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
                  <td style={{ fontWeight: 600 }}>{h.setting?.component || '-'}</td>
                  <td style={{ fontSize: 12 }}>{h.field_changed}</td>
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
      )}
    </div>
  );
}
