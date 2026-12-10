import { useState, useEffect, useCallback } from 'react';
import { formatRupiah } from '../../utils/format';
import api from '../../services/api';
import { useToast } from '../Toast';

interface OvertimeSetting {
  id: number;
  key: string;
  label: string;
  divisor_upah_per_jam: number;
  uu_jam1_multiplier: number;
  uu_selanjutnya_multiplier: number;
  peraturan_jam1_multiplier: number;
  bonus_makan: number;
  bonus_makan_min_jam: number;
  hari_kerja_8jam_multiplier: number;
  hari_kerja_9jam_multiplier: number;
  hari_kerja_10_12jam_multiplier: number;
  luar_hari_kerja_3jam_multiplier: number;
  luar_hari_kerja_max_jam: number;
  is_active: boolean;
  approval_status: string;
  created_at: string;
  updated_at: string;
}

interface AuditLog {
  id: number;
  overtime_setting_id: number | null;
  action: string;
  field_changed: string;
  old_value: string;
  new_value: string;
  created_at: string;
  changer?: { name: string };
  setting?: { label: string };
}

const FIELDS: { key: string; label: string; desc: string; suffix?: string }[] = [
  { key: 'divisor_upah_per_jam', label: 'Pembagi Upah Per Jam', desc: 'Upah Per Jam = Gaji Diterima / {v}' },
  { key: 'uu_jam1_multiplier', label: 'UU Ketenagakerjaan - Jam Pertama', desc: 'Jam Pertama = Upah/Jam x {v}', suffix: 'x' },
  { key: 'uu_selanjutnya_multiplier', label: 'UU Ketenagakerjaan - Jam Selanjutnya', desc: 'Jam Selanjutnya = Upah/Jam x {v}', suffix: 'x' },
  { key: 'peraturan_jam1_multiplier', label: 'Peraturan Perusahaan - 1 Jam', desc: '1 jam x jam lembur = (Upah/Jam x {v}) x Jam Lembur', suffix: 'x' },
  { key: 'bonus_makan', label: 'Uang Makan Lembur', desc: 'Diberikan otomatis jika jam lembur minimal', suffix: 'Rp' },
  { key: 'bonus_makan_min_jam', label: 'Minimal Jam Uang Makan', desc: 'Uang makan diberikan jika jam lembur >= {v} jam', suffix: 'jam' },
  { key: 'hari_kerja_8jam_multiplier', label: 'Hari Kerja - Jam 1 s/d 8', desc: '1 - 8 Jam Lembur = x {v}', suffix: 'x' },
  { key: 'hari_kerja_9jam_multiplier', label: 'Hari Kerja - Jam 9', desc: '9 Jam Lembur = x {v}', suffix: 'x' },
  { key: 'hari_kerja_10_12jam_multiplier', label: 'Hari Kerja - Jam 10 s/d 12', desc: '10 - 12 Jam Lembur = x {v}', suffix: 'x' },
  { key: 'luar_hari_kerja_3jam_multiplier', label: 'Luar Hari Kerja - Jam 1 s/d 3', desc: '1-3 Jam diberikan upah lembur {v}x Upah', suffix: 'x' },
  { key: 'luar_hari_kerja_max_jam', label: 'Maks Jam Lembur Luar Hari Kerja', desc: 'Maksimal lembur {v} jam', suffix: 'jam' },
];

export default function OvertimeSettingsSection({ onChanged }: { onChanged?: () => void }) {
  const [settings, setSettings] = useState<OvertimeSetting[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeSub, setActiveSub] = useState('aturan');
  const [editForm, setEditForm] = useState<Record<string, string>>({});
  const { showToast } = useToast();

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [setRes, auditRes] = await Promise.all([
        api.get('/overtime-settings'),
        api.get('/overtime-settings/audit/log', { params: { per_page: 50 } }),
      ]);
      setSettings(setRes.data.data || []);
      setAuditLogs(auditRes.data.data?.data || auditRes.data.data || []);
    } catch { showToast('Gagal memuat setting lembur', 'error'); }
    finally { setLoading(false); }
  }, [showToast]);

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    if (settings.length > 0) {
      const s = settings[0];
      const form: Record<string, string> = {};
      FIELDS.forEach(f => { form[f.key] = String((s as Record<string, number>)[f.key] ?? ''); });
      setEditForm(form);
    }
  }, [settings]);

  const setting = settings[0];

  const handleSave = async () => {
    if (!setting) return;

    setSaving(true);
    try {
      const payload: Record<string, unknown> = {};
      FIELDS.forEach(f => { payload[f.key] = parseFloat(editForm[f.key]) || 0; });
      const res = await api.put(`/overtime-settings/${setting.id}`, payload);
      showToast(res.data.message || 'Setting lembur berhasil disimpan', 'success');
      fetchData();
      onChanged?.();
    } catch (err: unknown) {
      showToast((err as { message?: string }).message || 'Gagal menyimpan perubahan', 'error');
    }
    finally { setSaving(false); }
  };

  const updateField = (key: string, value: string) => {
    setEditForm(prev => ({ ...prev, [key]: value }));
  };

  if (loading) {
    return <div className="loading-wrap"><div className="spinner" /><p>Memuat setting lembur...</p></div>;
  }

  if (!setting) {
    return <div className="empty-state"><h4>Setting belum tersedia</h4><p>Hubungi administrator untuk membuat setting lembur.</p></div>;
  }

  return (
    <div>
      <div className="flex gap-2" style={{ marginBottom: 16, overflowX: 'auto', flexWrap: 'nowrap', paddingBottom: 4 }}>
        {[
          { key: 'aturan', label: 'Aturan Perhitungan' },
          { key: 'simulator', label: 'Simulator Perhitungan' },
          { key: 'audit', label: 'Riwayat Perubahan' },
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
          </button>
        ))}
      </div>

      {activeSub === 'aturan' && (
        <AturanSection setting={setting} editForm={editForm} updateField={updateField}
          saving={saving} handleSave={handleSave} />
      )}
      {activeSub === 'simulator' && <SimulatorSection editForm={editForm} />}
      {activeSub === 'audit' && <AuditSection auditLogs={auditLogs} />}
    </div>
  );
}

function AturanSection({ setting, editForm, updateField, saving, handleSave }: {
  setting: OvertimeSetting; editForm: Record<string, string>;
  updateField: (k: string, v: string) => void;
  saving: boolean; handleSave: () => void;
}) {
  return (
    <div>
      <div style={{ background: 'var(--primary-light)', padding: '8px 14px', borderRadius: 8, fontSize: 12, color: 'var(--primary)', marginBottom: 12 }}>
        Atur parameter perhitungan lembur. Perubahan langsung tersimpan dan diterapkan.
      </div>

      <div style={{ background: '#fff', borderRadius: 8, border: '1px solid #eee', padding: 16, marginBottom: 12, borderLeft: '4px solid #1565c0' }}>
        <div style={{ fontWeight: 700, marginBottom: 12 }}>{setting.label}</div>
        <div className="table-wrap" style={{ boxShadow: 'none', marginBottom: 0 }}>
          <table className="salary-table" style={{ minWidth: 900 }}>
            <thead>
              <tr className="sub-header-row">
                <th style={{ width: 260, textAlign: 'left' }}>Parameter</th>
                <th style={{ width: 120 }}>Nilai</th>
                <th style={{ textAlign: 'left' }}>Keterangan</th>
              </tr>
            </thead>
            <tbody>
              {FIELDS.map(f => {
                const v = parseFloat(editForm[f.key] as string) || 0;
                return (
                  <tr key={f.key}>
                    <td style={{ fontWeight: 600, textAlign: 'left' }}>{f.label}</td>
                    <td>
                      <input className="form-input" type="number" min="0" step="0.01" style={{ width: 100 }}
                        value={editForm[f.key] ?? ''}
                        onChange={e => updateField(f.key, e.target.value)} />
                    </td>
                    <td style={{ textAlign: 'left', fontSize: 11, color: '#888' }}>
                      {f.desc.replace('{v}', String(v))}{f.suffix && f.suffix !== 'x' && f.suffix !== 'jam' ? ` (${formatRupiah(v)})` : ''}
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
          <div>Ketentuan perhitungan lembur dihari kerja</div>
          <div>1 - 8 Jam Lembur = x {editForm.hari_kerja_8jam_multiplier || 2}</div>
          <div>9 Jam Lembur = x {editForm.hari_kerja_9jam_multiplier || 3}</div>
          <div>10 - 12 Jam Lembur = x {editForm.hari_kerja_10_12jam_multiplier || 4}</div>
          <div style={{ marginTop: 6 }}>Range Ketentuan perhitungan lembur diluar hari kerja:</div>
          <div>1-3 Jam diberikan upah lembur {editForm.luar_hari_kerja_3jam_multiplier || 3}x Upah</div>
          <div>&gt; 3 Jam diberikan upah lembur sesuai dg jam lembur dan maksimal lembur {editForm.luar_hari_kerja_max_jam || 8} jam</div>
          <div>Uang Makan {formatRupiah(editForm.bonus_makan || 50000)} apabila lembur minimal {editForm.bonus_makan_min_jam || 3} jam</div>
        </div>
      </div>

      <div className="flex gap-2" style={{ marginTop: 12, alignItems: 'center' }}>
        <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? 'Menyimpan...' : 'Simpan Setting Lembur'}
        </button>
        <span style={{ fontSize: 11, color: '#888' }}>ⓘ Perubahan langsung diterapkan tanpa persetujuan</span>
      </div>
    </div>
  );
}

function SimulatorSection({ editForm }: { editForm: Record<string, string> }) {
  const [gaji, setGaji] = useState('5000000');
  const [jam, setJam] = useState('2');
  const [statusHari, setStatusHari] = useState<'kerja' | 'libur'>('kerja');

  const num = (key: string, fallback: number) => parseFloat(editForm[key] as string) || fallback;

  const divisor = num('divisor_upah_per_jam', 173);
  const uuJam1Mult = num('uu_jam1_multiplier', 1);
  const uuLanjutMult = num('uu_selanjutnya_multiplier', 2);
  const peraturanMult = num('peraturan_jam1_multiplier', 1);
  const bonusMakan = num('bonus_makan', 50000);
  const bonusMinJam = num('bonus_makan_min_jam', 3);
  const maxJam = num('luar_hari_kerja_max_jam', 8);

  const gajiNum = Math.max(0, parseFloat(gaji) || 0);
  const jamNum = Math.max(0, parseFloat(jam) || 0);
  const upahPerJam = divisor > 0 ? gajiNum / divisor : 0;
  const uuJam1 = upahPerJam * uuJam1Mult;
  const uuSelanjutnya = upahPerJam * uuLanjutMult;
  const perusahaan = (upahPerJam * peraturanMult) * jamNum;
  const bonus = jamNum >= bonusMinJam ? bonusMakan : 0;
  const totalDiterima = uuSelanjutnya + perusahaan + bonus;

  const overMax = statusHari === 'libur' && jamNum > maxJam;

  return (
    <div>
      <div style={{ background: 'var(--primary-light)', padding: '8px 14px', borderRadius: 8, fontSize: 12, color: 'var(--primary)', marginBottom: 12 }}>
        Simulasikan hasil perhitungan lembur berdasarkan setting yang sedang diedit. Nilai berubah langsung saat parameter diganti.
      </div>

      <div style={{ background: '#fff', borderRadius: 8, border: '1px solid #eee', padding: 16, marginBottom: 12, borderLeft: '4px solid #1565c0' }}>
        <div style={{ fontWeight: 700, marginBottom: 12 }}>Input Simulasi</div>
        <div className="flex gap-2" style={{ flexWrap: 'wrap', gap: 16 }}>
          <div style={{ minWidth: 200 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Gaji Diterima (Rp)</label>
            <input className="form-input" type="number" min="0" step="1000" style={{ width: '100%' }}
              value={gaji}
              onChange={e => setGaji(e.target.value)} />
          </div>
          <div style={{ minWidth: 140 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Jam Lembur</label>
            <input className="form-input" type="number" min="0" max="24" step="0.5" style={{ width: '100%' }}
              value={jam}
              onChange={e => setJam(e.target.value)} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Status Hari</label>
            <div className="flex gap-2">
              <button className={`btn btn-sm ${statusHari === 'kerja' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setStatusHari('kerja')}>Hari Kerja</button>
              <button className={`btn btn-sm ${statusHari === 'libur' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setStatusHari('libur')}>Luar Hari Kerja</button>
            </div>
          </div>
        </div>
      </div>

      {overMax && (
        <div style={{ background: '#FFF3E0', padding: '8px 14px', borderRadius: 8, fontSize: 12, color: '#E65100', marginBottom: 12 }}>
          ⚠ Jam lembur {jamNum} jam melebihi maksimal {maxJam} jam untuk lembur luar hari kerja.
        </div>
      )}

      <div style={{ background: '#fff', borderRadius: 8, border: '1px solid #eee', padding: 16, marginBottom: 12, borderLeft: '4px solid #2e7d32' }}>
        <div style={{ fontWeight: 700, marginBottom: 12 }}>Hasil Perhitungan</div>
        <div className="table-wrap" style={{ boxShadow: 'none', marginBottom: 0 }}>
          <table className="salary-table" style={{ minWidth: 640 }}>
            <tbody>
              <tr>
                <td style={{ fontWeight: 600, textAlign: 'left', width: 260 }}>Upah Per Jam (Gaji / {divisor})</td>
                <td style={{ textAlign: 'right', fontWeight: 700 }}>{formatRupiah(upahPerJam)}</td>
              </tr>
              <tr>
                <td style={{ textAlign: 'left', fontSize: 12, color: '#888' }}>UU Ketenagakerjaan - Jam Pertama (1/{divisor} x Gaji)</td>
                <td style={{ textAlign: 'right' }}>{jamNum >= 1 ? formatRupiah(uuJam1) : '-'}</td>
              </tr>
              <tr>
                <td style={{ textAlign: 'left', fontSize: 12, color: '#888' }}>UU Ketenagakerjaan - Jam Selanjutnya (1/{divisor} x Gaji x {uuLanjutMult})</td>
                <td style={{ textAlign: 'right' }}>{jamNum >= 1 ? formatRupiah(uuSelanjutnya) : '-'}</td>
              </tr>
              <tr>
                <td style={{ textAlign: 'left', fontSize: 12, color: '#888' }}>Peraturan Perusahaan ({peraturanMult} jam x jam lembur)</td>
                <td style={{ textAlign: 'right' }}>{jamNum >= 1 ? formatRupiah(perusahaan) : '-'}</td>
              </tr>
              <tr>
                <td style={{ textAlign: 'left', fontSize: 12, color: '#888' }}>Uang Makan ({formatRupiah(bonusMakan)} jika {'>='} {bonusMinJam} jam)</td>
                <td style={{ textAlign: 'right' }}>{bonus > 0 ? formatRupiah(bonus) : 'Rp 0'}</td>
              </tr>
              <tr style={{ background: 'var(--primary-light)' }}>
                <td style={{ fontWeight: 800, textAlign: 'left' }}>Total Diterima</td>
                <td style={{ textAlign: 'right', fontWeight: 800 }}>{formatRupiah(totalDiterima)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div style={{ background: '#f5f5f5', borderRadius: 8, padding: '12px 16px', fontSize: 12, lineHeight: 1.8 }}>
        <strong>Ketentuan yang berlaku:</strong>
        {statusHari === 'kerja' ? (
          <div>
            <div>1 - 8 Jam Lembur = x {num('hari_kerja_8jam_multiplier', 2)}</div>
            <div>9 Jam Lembur = x {num('hari_kerja_9jam_multiplier', 3)}</div>
            <div>10 - 12 Jam Lembur = x {num('hari_kerja_10_12jam_multiplier', 4)}</div>
          </div>
        ) : (
          <div>
            <div>1-3 Jam diberikan upah lembur {num('luar_hari_kerja_3jam_multiplier', 3)}x Upah</div>
            <div>{'>'} 3 Jam diberikan upah lembur sesuai dengan jam lembur, maksimal {maxJam} jam</div>
          </div>
        )}
      </div>
    </div>
  );
}

function AuditSection({ auditLogs }: { auditLogs: AuditLog[] }) {
  const FIELD_LABELS: Record<string, string> = Object.fromEntries(FIELDS.map(f => [f.key, f.label]));
  return (
    <div>
      <div style={{ background: 'var(--primary-light)', padding: '8px 14px', borderRadius: 8, fontSize: 12, color: 'var(--primary)', marginBottom: 12 }}>
        Riwayat perubahan setting lembur.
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
