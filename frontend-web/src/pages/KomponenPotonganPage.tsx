import React, { useState, useEffect, useCallback } from 'react';
import { usePermission } from '../hooks/usePermission';
import api from '../services/api';

interface DeductionComponent {
  id: number;
  code: string;
  name: string;
  description: string | null;
  formula_type: 'percentage' | 'fixed' | 'formula';
  percentage_value: number;
  fixed_amount: number;
  max_amount: number | null;
  formula: string | null;
  is_auto_payroll: boolean;
  is_active: boolean;
  applies_to_grade: boolean;
  applies_to_branch: boolean;
  applies_to_position: boolean;
  applies_to_division: boolean;
  sort_order: number;
}

type SnackbarType = 'success' | 'error' | 'info';

function Snackbar({ message, type, onClose }: { message: string; type: SnackbarType; onClose: () => void }) {
  useEffect(() => { const t = setTimeout(onClose, 3000); return () => clearTimeout(t); }, [onClose]);
  const colors: Record<SnackbarType, { bg: string; border: string }> = {
    success: { bg: '#E8F5E9', border: '#43A047' },
    error: { bg: '#FFEBEE', border: '#E53935' },
    info: { bg: '#E3F2FD', border: '#1E88E5' },
  };
  const c = colors[type];
  return (
    <div style={{ position: 'fixed', top: 16, right: 16, zIndex: 9999, background: c.bg, borderLeft: `4px solid ${c.border}`, borderRadius: 8, padding: '12px 20px', boxShadow: '0 4px 20px rgba(0,0,0,0.12)', display: 'flex', alignItems: 'center', gap: 12, minWidth: 280, maxWidth: 420, animation: 'slideIn 0.25s ease' }}>
      <span style={{ flex: 1, fontSize: 13, color: '#333' }}>{message}</span>
      <button onClick={onClose} style={{ border: 'none', background: 'none', cursor: 'pointer', fontSize: 18, lineHeight: 1, color: '#666', padding: 0 }}>&times;</button>
    </div>
  );
}

interface KomponenPotonganPageProps {
  embedded?: boolean;
}

export default function KomponenPotonganPage({ embedded }: KomponenPotonganPageProps = {}) {
  const { can } = usePermission();
  const [items, setItems] = useState<DeductionComponent[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<DeductionComponent | null>(null);
  const [saving, setSaving] = useState(false);
  const [snackbar, setSnackbar] = useState<{ message: string; type: SnackbarType } | null>(null);
  const [filterAuto, setFilterAuto] = useState<string>('');

  const showSnackbar = (message: string, type: SnackbarType = 'info') => setSnackbar({ message, type });

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (search) params.search = search;
      if (filterAuto) params.is_auto_payroll = filterAuto;
      const res = await api.get('/deduction-components', { params });
      setItems(res.data.data || []);
    } catch {
      showSnackbar('Gagal memuat data', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, filterAuto]);

  useEffect(() => { fetch(); }, [fetch]);

  const countAktif = items.filter(i => i.is_active).length;
  const countAuto = items.filter(i => i.is_auto_payroll).length;
  const countPercentage = items.filter(i => i.formula_type === 'percentage').length;

  const openAdd = () => { setEditing(null); setModal(true); };
  const openEdit = (item: DeductionComponent) => { setEditing(item); setModal(true); };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const fd = new FormData(form);

    const formulaType = fd.get('formula_type') as string;
    const payload: Record<string, unknown> = {
      code: (fd.get('code') as string)?.trim().toUpperCase(),
      name: (fd.get('name') as string)?.trim(),
      description: (fd.get('description') as string)?.trim() || null,
      formula_type: formulaType,
      percentage_value: formulaType === 'percentage' ? parseFloat(fd.get('percentage_value') as string) || 0 : 0,
      fixed_amount: formulaType === 'fixed' ? parseFloat(fd.get('fixed_amount') as string) || 0 : 0,
      max_amount: fd.get('max_amount') ? parseFloat(fd.get('max_amount') as string) || null : null,
      formula: fd.get('formula') as string || null,
      is_auto_payroll: fd.get('is_auto_payroll') === 'on',
      is_active: fd.get('is_active') === 'on',
      applies_to_grade: fd.get('applies_to_grade') === 'on',
      applies_to_branch: fd.get('applies_to_branch') === 'on',
      applies_to_position: fd.get('applies_to_position') === 'on',
      applies_to_division: fd.get('applies_to_division') === 'on',
      sort_order: parseInt(fd.get('sort_order') as string) || 0,
    };

    if (!payload.code || !payload.name) {
      showSnackbar('Kode dan nama harus diisi', 'error');
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        await api.put(`/deduction-components/${editing.id}`, payload);
        showSnackbar('Potongan diperbarui', 'success');
      } else {
        await api.post('/deduction-components', payload);
        showSnackbar('Potongan ditambahkan', 'success');
      }
      setModal(false);
      fetch();
    } catch {
      showSnackbar('Gagal menyimpan', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (item: DeductionComponent) => {
    try {
      await api.patch(`/deduction-components/${item.id}/toggle-active`);
      showSnackbar(item.is_active ? 'Potongan dinonaktifkan' : 'Potongan diaktifkan', 'success');
      fetch();
    } catch {
      showSnackbar('Gagal mengubah status', 'error');
    }
  };

  const handleDelete = async (item: DeductionComponent) => {
    if (!window.confirm(`Hapus potongan "${item.code} - ${item.name}"?`)) return;
    try {
      await api.delete(`/deduction-components/${item.id}`);
      showSnackbar('Potongan dihapus', 'success');
      fetch();
    } catch {
      showSnackbar('Gagal menghapus', 'error');
    }
  };

  const renderFormulaType = (item: DeductionComponent) => {
    const map: Record<string, { label: string; bg: string; color: string }> = {
      percentage: { label: 'Persentase', bg: '#E8F5E9', color: '#2E7D32' },
      fixed: { label: 'Nominal Tetap', bg: '#FFF3E0', color: '#E65100' },
      formula: { label: 'Formula', bg: '#E3F2FD', color: '#1565C0' },
    };
    const m = map[item.formula_type] || map.fixed;
    return <span className="badge" style={{ background: m.bg, color: m.color, fontSize: 11, padding: '2px 8px', borderRadius: 4, fontWeight: 500 }}>{m.label}</span>;
  };

  const renderNilai = (item: DeductionComponent) => {
    switch (item.formula_type) {
      case 'percentage':
        return <span style={{ fontWeight: 600, color: '#2E7D32' }}>{item.percentage_value}%</span>;
      case 'fixed':
        return <span>Rp {Intl.NumberFormat('id-ID').format(item.fixed_amount)}</span>;
      case 'formula':
        return <span style={{ fontSize: 11, color: '#1565C0' }}>{item.formula || '-'}</span>;
      default:
        return '-';
    }
  };

  const renderBerlaku = (item: DeductionComponent) => {
    const labels: { key: keyof DeductionComponent; label: string }[] = [
      { key: 'applies_to_grade', label: 'Grade' },
      { key: 'applies_to_branch', label: 'Cabang' },
      { key: 'applies_to_position', label: 'Jabatan' },
      { key: 'applies_to_division', label: 'Divisi' },
    ];
    const aktif = labels.filter(l => item[l.key]);
    if (aktif.length === 0) return <span style={{ color: '#999', fontSize: 11 }}>-</span>;
    return (
      <span style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
        {aktif.map(l => (
          <span key={l.key} className="badge" style={{
            background: '#E8F5E9', color: '#2E7D32', fontSize: 10, padding: '2px 6px',
            borderRadius: 4, fontWeight: 500
          }}>{l.label}</span>
        ))}
      </span>
    );
  };

  return (
    <div style={embedded ? {} : { padding: '0 24px' }}>
      <style>{`
        @keyframes slideIn { from { opacity: 0; transform: translateX(40px); } to { opacity: 1; transform: translateX(0); } }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        .deduction-page { animation: fadeIn 0.3s ease; }
        .deduction-page .card { border: 1px solid #e8e8e8; box-shadow: 0 1px 4px rgba(0,0,0,0.04); border-radius: 10px; background: #fff; transition: box-shadow 0.2s; }
        .deduction-page .card:hover { box-shadow: 0 2px 12px rgba(0,0,0,0.08); }
        .deduction-page .card-header { padding: 14px 18px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #f0f0f0; }
        .deduction-page .card-header h4 { margin: 0; font-size: 14px; font-weight: 600; color: #333; }
        .summary-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 14px; margin-bottom: 18px; }
        .summary-card { background: #fff; border: 1px solid #e8e8e8; border-radius: 10px; padding: 16px 18px; box-shadow: 0 1px 4px rgba(0,0,0,0.04); transition: all 0.2s; }
        .summary-card:hover { box-shadow: 0 2px 12px rgba(0,0,0,0.08); transform: translateY(-1px); }
        .summary-card .label { font-size: 11px; color: #888; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px; }
        .summary-card .value { font-size: 22px; font-weight: 700; }
        .filter-bar { display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 14px; align-items: center; }
        .filter-bar input, .filter-bar select { padding: 8px 12px; border: 1px solid #d0d0d0; border-radius: 6px; font-size: 13px; outline: none; transition: border-color 0.2s; }
        .filter-bar input:focus, .filter-bar select:focus { border-color: #1E88E5; }
        .deduction-page table { width: 100%; border-collapse: collapse; font-size: 12px; }
        .deduction-page table th { background: #f8f9fa; text-align: left; padding: 10px 12px; font-weight: 600; color: #555; border-bottom: 2px solid #e8e8e8; white-space: nowrap; }
        .deduction-page table td { padding: 10px 12px; border-bottom: 1px solid #f0f0f0; vertical-align: middle; }
        .deduction-page table tr:hover td { background: #f8f9ff; }
        .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.4); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 16px; animation: fadeIn 0.2s ease; }
        .modal-content { background: #fff; border-radius: 12px; max-width: 680px; width: 100%; max-height: 90vh; overflow-y: auto; box-shadow: 0 8px 32px rgba(0,0,0,0.2); animation: fadeIn 0.25s ease; }
        .modal-header { padding: 18px 20px; border-bottom: 1px solid #e8e8e8; }
        .modal-header h3 { margin: 0; font-size: 16px; font-weight: 600; }
        .modal-body { padding: 18px 20px; }
        .modal-footer { padding: 14px 20px; display: flex; gap: 8px; justify-content: flex-end; border-top: 1px solid #e8e8e8; }
        .form-group { margin-bottom: 14px; }
        .form-group label { display: block; font-size: 12px; font-weight: 500; color: #555; margin-bottom: 4px; }
        .form-group input, .form-group select, .form-group textarea { width: 100%; padding: 8px 12px; border: 1px solid #d0d0d0; border-radius: 6px; font-size: 13px; outline: none; transition: border-color 0.2s; background: #fff; box-sizing: border-box; }
        .form-group input:focus, .form-group select:focus, .form-group textarea:focus { border-color: #1E88E5; }
        .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
        .checkbox-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
        .checkbox-grid label { display: flex; align-items: center; gap: 6px; font-size: 12px; cursor: pointer; }
        .checkbox-grid input[type="checkbox"] { width: auto; }
        .toggle-switch { display: inline-flex; align-items: center; gap: 6px; cursor: pointer; }
        .empty-state { text-align: center; padding: 32px 16px; color: #999; font-size: 13px; }
        @media (max-width: 640px) { .form-row { grid-template-columns: 1fr; } .checkbox-grid { grid-template-columns: 1fr; } .summary-cards { grid-template-columns: 1fr 1fr; } }
      `}</style>

      {snackbar && <Snackbar message={snackbar.message} type={snackbar.type} onClose={() => setSnackbar(null)} />}

      <div className="deduction-page">
        {!embedded && (
        <div className="page-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>Komponen Potongan</h2>
          <p style={{ margin: 0, fontSize: 12, color: '#888' }}>Atur seluruh pengurangan gaji pegawai</p>
        </div>
        )}

        <div className="summary-cards">
          <div className="summary-card">
            <div className="label">Total Potongan</div>
            <div className="value" style={{ color: '#1E88E5' }}>{items.length}</div>
          </div>
          <div className="summary-card">
            <div className="label">Aktif</div>
            <div className="value" style={{ color: '#43A047' }}>{countAktif}</div>
          </div>
          <div className="summary-card">
            <div className="label">Nonaktif</div>
            <div className="value" style={{ color: '#E53935' }}>{items.length - countAktif}</div>
          </div>
          <div className="summary-card">
            <div className="label">Otomatis Payroll</div>
            <div className="value" style={{ color: '#FB8C00' }}>{countAuto}</div>
          </div>
          <div className="summary-card">
            <div className="label">Persentase</div>
            <div className="value" style={{ color: '#7B1FA2' }}>{countPercentage}</div>
          </div>
        </div>

        <div className="filter-bar">
          <input
            placeholder="Cari kode atau nama potongan..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ flex: 1, minWidth: 200 }}
          />
          <select value={filterAuto} onChange={e => setFilterAuto(e.target.value)} style={{ width: 160 }}>
            <option value="">Semua Status Payroll</option>
            <option value="1">Otomatis Payroll</option>
            <option value="0">Manual Payroll</option>
          </select>
          {can('canCrud') && (
            <button className="btn btn-primary btn-sm" onClick={openAdd}
              style={{ padding: '8px 18px', fontSize: 12, borderRadius: 6, border: 'none', background: '#1E88E5', color: '#fff', cursor: 'pointer', fontWeight: 500, transition: 'all 0.2s' }}>
              + Tambah Potongan
            </button>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h4>Daftar Komponen Potongan</h4>
            <span style={{ fontSize: 11, color: '#888' }}>{items.length} komponen</span>
          </div>
          {loading ? (
            <div className="loading-wrap" style={{ padding: 32 }}><div className="spinner" /><p>Memuat...</p></div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table>
                <thead>
                  <tr>
                    <th style={{ width: 40 }}>No</th>
                    <th>Kode</th>
                    <th>Nama Potongan</th>
                    <th>Jenis</th>
                    <th>Nilai</th>
                    <th>Maksimum</th>
                    <th>Berlaku</th>
                    <th>Otomatis</th>
                    <th>Urutan</th>
                    <th>Status</th>
                    <th style={{ width: 140 }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, idx) => (
                    <tr key={item.id} style={{ opacity: item.is_active ? 1 : 0.5 }}>
                      <td style={{ color: '#999' }}>{idx + 1}</td>
                      <td><code style={{ fontSize: 11, background: '#f5f5f5', padding: '2px 6px', borderRadius: 3 }}>{item.code}</code></td>
                      <td className="font-semibold">{item.name}</td>
                      <td>{renderFormulaType(item)}</td>
                      <td>{renderNilai(item)}</td>
                      <td style={{ fontSize: 11 }}>{item.max_amount ? `Rp ${Intl.NumberFormat('id-ID').format(item.max_amount)}` : '-'}</td>
                      <td>{renderBerlaku(item)}</td>
                      <td>
                        {item.is_auto_payroll ? (
                          <span style={{ color: '#43A047', fontWeight: 600, fontSize: 12 }}>Ya</span>
                        ) : (
                          <span style={{ color: '#999', fontSize: 12 }}>Tidak</span>
                        )}
                      </td>
                      <td style={{ color: '#888', fontSize: 11 }}>{item.sort_order}</td>
                      <td>
                        <label className="toggle-switch" onClick={() => can('canCrud') && handleToggle(item)}>
                          <div style={{ width: 32, height: 18, borderRadius: 9, background: item.is_active ? '#43A047' : '#ccc', position: 'relative', transition: 'background 0.2s' }}>
                            <div style={{ width: 14, height: 14, borderRadius: '50%', background: '#fff', position: 'absolute', top: 2, left: item.is_active ? 16 : 2, transition: 'left 0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.2)' }} />
                          </div>
                          <span style={{ fontSize: 11, color: item.is_active ? '#43A047' : '#999' }}>{item.is_active ? 'Aktif' : 'Nonaktif'}</span>
                        </label>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 4 }}>
                          {can('canCrud') && (
                            <button className="btn btn-outline btn-sm" onClick={() => openEdit(item)}
                              style={{ fontSize: 11, padding: '4px 10px', borderRadius: 4, border: '1px solid #d0d0d0', background: '#fff', cursor: 'pointer', transition: 'all 0.15s' }}>
                              Edit
                            </button>
                          )}
                          {can('canDelete') && (
                            <button className="btn btn-outline btn-sm" onClick={() => handleDelete(item)}
                              style={{ fontSize: 11, padding: '4px 10px', borderRadius: 4, border: '1px solid #d0d0d0', background: '#fff', cursor: 'pointer', color: '#E53935', transition: 'all 0.15s' }}>
                              Hapus
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {items.length === 0 && (
                    <tr><td colSpan={11} className="empty-state">Belum ada komponen potongan</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {modal && (
        <div className="modal-overlay" onClick={() => setModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editing ? 'Edit Komponen Potongan' : 'Tambah Komponen Potongan'}</h3>
            </div>
            <form onSubmit={handleSave}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label>Kode</label>
                    <input name="code" defaultValue={editing?.code || ''} placeholder="CONTOH_POTONGAN" required
                      onChange={e => { const t = e.target; t.value = t.value.toUpperCase().replace(/[^A-Z0-9_]/g, ''); }} />
                  </div>
                  <div className="form-group">
                    <label>Nama Potongan</label>
                    <input name="name" defaultValue={editing?.name || ''} placeholder="Nama potongan" required />
                  </div>
                </div>
                <div className="form-group">
                  <label>Deskripsi</label>
                  <textarea name="description" defaultValue={editing?.description || ''} placeholder="Deskripsi (opsional)" rows={2} />
                </div>
                <div className="form-group">
                  <label>Jenis Formula</label>
                  <select name="formula_type" defaultValue={editing?.formula_type || 'fixed'}
                    onChange={e => {
                      const form = e.target.closest('form') as HTMLFormElement;
                      const percGroup = form.querySelector('.percentage-group') as HTMLElement;
                      const fixedGroup = form.querySelector('.fixed-group') as HTMLElement;
                      const formulaGroup = form.querySelector('.formula-group') as HTMLElement;
                      if (percGroup) percGroup.style.display = e.target.value === 'percentage' ? '' : 'none';
                      if (fixedGroup) fixedGroup.style.display = e.target.value === 'fixed' ? '' : 'none';
                      if (formulaGroup) formulaGroup.style.display = e.target.value === 'formula' ? '' : 'none';
                    }}>
                    <option value="percentage">Persentase</option>
                    <option value="fixed">Nominal Tetap</option>
                    <option value="formula">Formula</option>
                  </select>
                </div>
                <div className="percentage-group" style={{ display: editing?.formula_type === 'percentage' ? '' : 'none' }}>
                  <div className="form-group">
                    <label>Persentase (%)</label>
                    <input name="percentage_value" type="number" defaultValue={editing?.percentage_value || 0} min={0} max={100} step="0.01" />
                  </div>
                </div>
                <div className="fixed-group" style={{ display: editing?.formula_type === 'fixed' ? '' : 'none' }}>
                  <div className="form-group">
                    <label>Nominal Tetap (Rp)</label>
                    <input name="fixed_amount" type="number" defaultValue={editing?.fixed_amount || 0} min={0} />
                  </div>
                </div>
                <div className="formula-group" style={{ display: editing?.formula_type === 'formula' ? '' : 'none' }}>
                  <div className="form-group">
                    <label>Formula</label>
                    <input name="formula" defaultValue={editing?.formula || ''} placeholder="TER - PTKP" />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Maksimum Potongan (Rp)</label>
                    <input name="max_amount" type="number" defaultValue={editing?.max_amount ?? ''} min={0} placeholder="Kosongkan jika tanpa batas" />
                  </div>
                  <div className="form-group">
                    <label>Urutan</label>
                    <input name="sort_order" type="number" defaultValue={editing?.sort_order || 0} min={0} />
                  </div>
                </div>
                <div className="form-group">
                  <label>Berlaku Berdasarkan</label>
                  <div className="checkbox-grid">
                    <label><input type="checkbox" name="applies_to_grade" defaultChecked={editing?.applies_to_grade || false} /> Grade</label>
                    <label><input type="checkbox" name="applies_to_branch" defaultChecked={editing?.applies_to_branch || false} /> Cabang</label>
                    <label><input type="checkbox" name="applies_to_position" defaultChecked={editing?.applies_to_position || false} /> Jabatan</label>
                    <label><input type="checkbox" name="applies_to_division" defaultChecked={editing?.applies_to_division || false} /> Divisi</label>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label><input type="checkbox" name="is_auto_payroll" defaultChecked={editing?.is_auto_payroll || false} style={{ width: 'auto', marginRight: 6 }} /> Otomatis Payroll</label>
                  </div>
                  <div className="form-group">
                    <label><input type="checkbox" name="is_active" defaultChecked={editing ? editing.is_active : true} style={{ width: 'auto', marginRight: 6 }} /> Aktif</label>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setModal(false)}
                  style={{ padding: '8px 18px', borderRadius: 6, border: '1px solid #d0d0d0', background: '#fff', cursor: 'pointer', fontSize: 13 }}>Batal</button>
                <button type="submit" className="btn btn-primary" disabled={saving}
                  style={{ padding: '8px 18px', borderRadius: 6, border: 'none', background: saving ? '#90CAF9' : '#1E88E5', color: '#fff', cursor: 'pointer', fontSize: 13, fontWeight: 500, transition: 'all 0.2s' }}>
                  {saving ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
