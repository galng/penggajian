import { useState, useEffect, useCallback } from 'react';
import api from '../../services/api';
import { usePermission } from '../../hooks/usePermission';
import { useToast } from '../Toast';

interface MappingItem {
  id: number;
  komponen_pph21: string;
  label: string;
  sumber_data: string;
  field_sumber: string | null;
  formula_tooltip: string | null;
  is_auto: boolean;
  is_active: boolean;
  urutan: number;
}

const SUMBER_OPTIONS = [
  { value: 'salary_tier', label: 'Grade Gaji (Salary Tier)' },
  { value: 'employee', label: 'Data Pegawai' },
  { value: 'bpjs', label: 'BPJS' },
  { value: 'thr', label: 'THR' },
  { value: 'manual', label: 'Manual (Input Langsung)' },
];

const FIELD_OPTIONS: Record<string, { value: string; label: string }[]> = {
  salary_tier: [
    { value: 'gaji_pokok', label: 'Gaji Pokok' },
    { value: 'tunj_fungsional', label: 'Tunj. Fungsional' },
    { value: 'tunj_komunikasi', label: 'Tunj. Komunikasi' },
    { value: 'tunj_struktural', label: 'Tunj. Struktural' },
    { value: 'tunj_jobdesc', label: 'Tunj. Job Desc' },
    { value: 'tunj_kendaraan', label: 'Tunj. Kendaraan' },
    { value: 'tunj_pendidikan', label: 'Tunj. Pendidikan' },
    { value: 'tunj_masakerja', label: 'Tunj. Masa Kerja' },
    { value: 'tunj_insentif', label: 'Tunj. Insentif' },
    { value: 'tunj_makan', label: 'Tunj. Makan' },
    { value: 'tunj_pph', label: 'Tunj. PPH' },
    { value: 'tunj_jamsostek', label: 'Tunj. JAMSOSTEK' },
  ],
  employee: [
    { value: 'ptkp_status', label: 'Status PTKP' },
    { value: 'gaji_pokok', label: 'Gaji Pokok (manual)' },
  ],
  bpjs: [
    { value: 'jht_perusahaan', label: 'JHT Perusahaan' },
    { value: 'jkk_jkm_perusahaan', label: 'JKK+JKM Perusahaan' },
    { value: 'jp_perusahaan', label: 'JP Perusahaan' },
    { value: 'jpk_perusahaan', label: 'JPK Perusahaan' },
    { value: 'jp_pegawai', label: 'JP Pegawai' },
    { value: 'jht_pegawai', label: 'JHT Pegawai' },
    { value: 'total_tunjangan', label: 'Total Tunjangan' },
    { value: 'total_iuran', label: 'Total Iuran' },
  ],
  thr: [],
  manual: [],
};

export default function PPH21SettingComponent() {
  const { can } = usePermission();
  const { showToast } = useToast();
  const [mappings, setMappings] = useState<MappingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<Record<string, string | boolean>>({});
  const [previewModal, setPreviewModal] = useState(false);
  const [previewData, setPreviewData] = useState<any[]>([]);
  const [previewEmpId, setPreviewEmpId] = useState('');
  const [previewPeriode, setPreviewPeriode] = useState('');
  const [previewLoading, setPreviewLoading] = useState(false);
  const [addModal, setAddModal] = useState(false);
  const [addForm, setAddForm] = useState({
    komponen_pph21: '',
    label: '',
    sumber_data: 'manual',
    field_sumber: '',
    formula_tooltip: '',
    is_auto: false,
    is_active: true,
  });
  const [saving, setSaving] = useState(false);

  const fetch = useCallback(async () => {
    setLoading(true);
    try { const r = await api.get('/pph21-component-mappings'); setMappings(r.data.data || []); }
    catch { showToast('Gagal memuat mapping PPh 21', 'error'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  const openAdd = () => {
    setAddForm({
      komponen_pph21: '',
      label: '',
      sumber_data: 'manual',
      field_sumber: '',
      formula_tooltip: '',
      is_auto: false,
      is_active: true,
    });
    setAddModal(true);
  };

  const handleAdd = async () => {
    if (!addForm.komponen_pph21.trim() || !addForm.label.trim()) {
      showToast('Kode dan label komponen wajib diisi', 'warning');
      return;
    }
    setSaving(true);
    try {
      await api.post('/pph21-component-mappings', {
        ...addForm,
        komponen_pph21: addForm.komponen_pph21.trim().toLowerCase().replace(/\s+/g, '_'),
        field_sumber: (FIELD_OPTIONS[addForm.sumber_data]?.length ?? 0) > 0 ? (addForm.field_sumber || null) : null,
        formula_tooltip: addForm.formula_tooltip || null,
      });
      showToast('Komponen berhasil ditambahkan', 'success');
      setAddModal(false);
      fetch();
    } catch {
      showToast('Gagal menambahkan komponen (kode mungkin sudah dipakai)', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (m: MappingItem) => {
    if (!window.confirm(`Hapus komponen "${m.label}"?`)) return;
    try {
      await api.delete(`/pph21-component-mappings/${m.id}`);
      showToast('Komponen dihapus', 'success');
      fetch();
    } catch {
      showToast('Gagal menghapus komponen', 'error');
    }
  };

  const startEdit = (m: MappingItem) => {
    setEditingId(m.id);
    setEditForm({
      sumber_data: m.sumber_data,
      field_sumber: m.field_sumber || '',
      is_auto: m.is_auto,
      is_active: m.is_active,
    });
  };

  const cancelEdit = () => { setEditingId(null); setEditForm({}); };

  const handleSave = async (id: number) => {
    try {
      await api.put('/pph21-component-mappings/bulk', {
        mappings: [{
          id,
          sumber_data: editForm.sumber_data as string,
          field_sumber: editForm.field_sumber as string || null,
          is_auto: !!editForm.is_auto,
          is_active: !!editForm.is_active,
        }],
      });
      showToast('Mapping berhasil diperbarui', 'success');
      setEditingId(null);
      fetch();
    } catch { showToast('Gagal menyimpan mapping', 'error'); }
  };

  const openPreview = async () => {
    if (!previewEmpId || !previewPeriode) { showToast('Pilih employee dan periode terlebih dahulu', 'warning'); return; }
    setPreviewLoading(true);
    try {
      const r = await api.get('/pph21-component-mappings/auto-fill-preview', {
        params: { employee_id: previewEmpId, periode: previewPeriode },
      });
      setPreviewData(r.data.data || []);
    } catch { showToast('Gagal preview auto-fill', 'error'); }
    finally { setPreviewLoading(false); }
  };

  const sumberLabel = (v: string) => SUMBER_OPTIONS.find(o => o.value === v)?.label || v;

  return (
    <div>
      <div className="page-header">
        <div className="flex gap-4" style={{ alignItems: 'center' }}>
          <h3>Setting Komponen PPh 21</h3>
        </div>
        {can('canCrud') && (
          <div className="flex gap-2">
            <button className="btn btn-primary btn-sm" onClick={openAdd}>
              Tambah Komponen
            </button>
            <button className="btn btn-outline btn-sm" onClick={() => { setPreviewModal(true); setPreviewEmpId(''); setPreviewPeriode(''); setPreviewData([]); }}>
              Preview Auto-Fill
            </button>
          </div>
        )}
      </div>

      <div style={{ background: '#E3F2FD', borderRadius: 8, padding: '10px 14px', marginBottom: 12, fontSize: 12, color: '#1565C0', lineHeight: 1.6 }}>
        <strong>Informasi:</strong> Mapping ini bersifat <strong>read-only reference</strong> — menentukan dari mana nilai setiap komponen PPh 21 diambil.
        Data tidak mengubah struktur Grade Gaji yang sudah ada. Komponen yang <em>nonaktif</em> tidak akan muncul di form perhitungan PPh 21.
      </div>

      {loading ? (
        <div className="loading-wrap"><div className="spinner" /><p>Memuat mapping...</p></div>
      ) : mappings.length === 0 ? (
        <div className="empty-state"><h4>Belum ada mapping</h4></div>
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table className="employee-table" style={{ minWidth: 650, fontSize: 13 }}>
              <thead>
                <tr>
                  <th style={{ width: 30 }}>#</th>
                  <th>Komponen</th>
                  <th>Label</th>
                  <th>Sumber Data</th>
                  <th>Field Sumber</th>
                  <th>Auto</th>
                  <th>Aktif</th>
                  <th>Tooltip</th>
                  <th style={{ width: 120 }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {mappings.map((m, i) => {
                  const isEditing = editingId === m.id;
                  return (
                    <tr key={m.id}>
                      <td style={{ color: '#999', fontSize: 11 }}>{i + 1}</td>
                      <td><code style={{ fontSize: 11 }}>{m.komponen_pph21}</code></td>
                      <td style={{ fontWeight: 600 }}>{m.label}</td>
                      {isEditing ? (
                        <>
                          <td>
                            <select className="form-input" style={{ fontSize: 11, padding: '2px 4px' }}
                              value={editForm.sumber_data as string}
                              onChange={e => setEditForm({ ...editForm, sumber_data: e.target.value, field_sumber: '' })}>
                              {SUMBER_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                            </select>
                          </td>
                          <td>
                            {(FIELD_OPTIONS[editForm.sumber_data as string]?.length ?? 0) > 0 ? (
                              <select className="form-input" style={{ fontSize: 11, padding: '2px 4px' }}
                                value={editForm.field_sumber as string}
                                onChange={e => setEditForm({ ...editForm, field_sumber: e.target.value })}>
                                <option value="">-- Pilih Field --</option>
                                {(FIELD_OPTIONS[editForm.sumber_data as string] || []).map(o => (
                                  <option key={o.value} value={o.value}>{o.label}</option>
                                ))}
                              </select>
                            ) : (
                              <span style={{ fontSize: 11, color: '#999' }}>—</span>
                            )}
                          </td>
                          <td>
                            <input type="checkbox" checked={!!editForm.is_auto}
                              onChange={e => setEditForm({ ...editForm, is_auto: e.target.checked })} />
                          </td>
                          <td>
                            <input type="checkbox" checked={!!editForm.is_active}
                              onChange={e => setEditForm({ ...editForm, is_active: e.target.checked })} />
                          </td>
                          <td style={{ fontSize: 11, color: '#888', maxWidth: 150 }}>{m.formula_tooltip || '-'}</td>
                          <td>
                            <div className="flex gap-1">
                              <button className="btn btn-primary btn-sm" style={{ fontSize: 11 }} onClick={() => handleSave(m.id)}>Simpan</button>
                              <button className="btn btn-outline btn-sm" style={{ fontSize: 11 }} onClick={cancelEdit}>Batal</button>
                            </div>
                          </td>
                        </>
                      ) : (
                        <>
                          <td><span className="badge" style={{ fontSize: 10, background: '#E3F2FD', color: '#1565C0' }}>{sumberLabel(m.sumber_data)}</span></td>
                          <td style={{ fontSize: 12 }}>{m.field_sumber || <span style={{ color: '#999' }}>—</span>}</td>
                          <td>{m.is_auto ? <span style={{ color: '#2E7D32', fontWeight: 600 }}>Ya</span> : <span style={{ color: '#E65100' }}>Tidak</span>}</td>
                          <td>{m.is_active ? <span style={{ color: '#2E7D32' }}>Aktif</span> : <span style={{ color: '#C62828' }}>Nonaktif</span>}</td>
                          <td style={{ fontSize: 11, color: '#888', maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.formula_tooltip || '-'}</td>
                          <td>
                            {can('canCrud') && (
                              <div className="flex gap-1">
                                <button className="btn btn-outline btn-sm" style={{ fontSize: 11 }} onClick={() => startEdit(m)}>Edit</button>
                                <button className="btn btn-outline btn-sm" style={{ fontSize: 11, color: '#C62828' }} onClick={() => handleDelete(m)}>Hapus</button>
                              </div>
                            )}
                          </td>
                        </>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {addModal && (
        <div className="modal-overlay" onClick={() => setAddModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 560 }}>
            <div className="modal-header"><h3>Tambah Komponen PPh 21</h3></div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label>Kode Komponen *</label>
                  <input className="form-input" value={addForm.komponen_pph21} onChange={e => setAddForm({ ...addForm, komponen_pph21: e.target.value })} placeholder="contoh: tunj_keluarga" />
                </div>
                <div className="form-group">
                  <label>Label / Nama *</label>
                  <input className="form-input" value={addForm.label} onChange={e => setAddForm({ ...addForm, label: e.target.value })} placeholder="contoh: Tunjangan Keluarga" />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Sumber Data</label>
                  <select className="form-input" value={addForm.sumber_data} onChange={e => setAddForm({ ...addForm, sumber_data: e.target.value, field_sumber: '' })}>
                    {SUMBER_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Field Sumber</label>
                  {(FIELD_OPTIONS[addForm.sumber_data]?.length ?? 0) > 0 ? (
                    <select className="form-input" value={addForm.field_sumber} onChange={e => setAddForm({ ...addForm, field_sumber: e.target.value })}>
                      <option value="">-- Pilih Field --</option>
                      {(FIELD_OPTIONS[addForm.sumber_data] || []).map(o => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </select>
                  ) : (
                    <span style={{ fontSize: 12, color: '#999' }}>—</span>
                  )}
                </div>
              </div>
              <div className="form-group">
                <label>Keterangan / Tooltip</label>
                <input className="form-input" value={addForm.formula_tooltip} onChange={e => setAddForm({ ...addForm, formula_tooltip: e.target.value })} placeholder="opsional" />
              </div>
              <div className="form-row">
                <div className="form-group" style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                  <input type="checkbox" checked={addForm.is_auto} onChange={e => setAddForm({ ...addForm, is_auto: e.target.checked })} />
                  <label style={{ margin: 0 }}>Auto (diisi otomatis)</label>
                </div>
                <div className="form-group" style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                  <input type="checkbox" checked={addForm.is_active} onChange={e => setAddForm({ ...addForm, is_active: e.target.checked })} />
                  <label style={{ margin: 0 }}>Aktif</label>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setAddModal(false)}>Batal</button>
              <button className="btn btn-primary" onClick={handleAdd} disabled={saving}>
                {saving ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </div>
        </div>
      )}

      {previewModal && (
        <div className="modal-overlay" onClick={() => setPreviewModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 700 }}>
            <div className="modal-header"><h3>Preview Auto-Fill Komponen PPh 21</h3></div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label>ID Pegawai</label>
                  <input className="form-input" type="number" value={previewEmpId} onChange={e => setPreviewEmpId(e.target.value)} placeholder="Masukkan employee_id" />
                </div>
                <div className="form-group">
                  <label>Periode</label>
                  <input className="form-input" value={previewPeriode} onChange={e => setPreviewPeriode(e.target.value)} placeholder="YYYY-MM" />
                </div>
              </div>
              <button className="btn btn-primary" onClick={openPreview} disabled={previewLoading} style={{ marginBottom: 12 }}>
                {previewLoading ? 'Memuat...' : 'Preview'}
              </button>
              {previewData.length > 0 && (
                <div className="table-wrap">
                  <table className="employee-table" style={{ minWidth: 500, fontSize: 12 }}>
                    <thead>
                      <tr>
                        <th>Komponen</th>
                        <th>Label</th>
                        <th>Sumber</th>
                        <th>Nilai</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {previewData.map((p: any) => (
                        <tr key={p.id}>
                          <td><code style={{ fontSize: 10 }}>{p.komponen_pph21}</code></td>
                          <td style={{ fontWeight: 600 }}>{p.label}</td>
                          <td style={{ fontSize: 11 }}>{p.sumber_label}</td>
                          <td style={{ fontWeight: 700 }}>{new Intl.NumberFormat('id-ID').format(p.nilai)}</td>
                          <td>
                            {p.terisi ? (
                              <span className="badge" style={{ fontSize: 10, background: '#E8F5E9', color: '#2E7D32' }}>Terisi</span>
                            ) : (
                              <span className="badge" style={{ fontSize: 10, background: '#FFEBEE', color: '#C62828' }}>Kosong</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setPreviewModal(false)}>Tutup</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
