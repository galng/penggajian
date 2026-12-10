import React, { useState, useEffect, useCallback } from 'react';
import { usePermission } from '../hooks/usePermission';
import api from '../services/api';

interface IncomeComponent {
  id: number;
  type: 'tetap' | 'tidak_tetap';
  code: string;
  name: string;
  description: string | null;
  formula: string | null;
  has_formula: boolean;
  is_active: boolean;
  applies_to_grade: boolean;
  applies_to_branch: boolean;
  applies_to_position: boolean;
  applies_to_division: boolean;
  default_value: number;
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

interface KomponenPenghasilanPageProps {
  embedded?: boolean;
}

export default function KomponenPenghasilanPage({ embedded }: KomponenPenghasilanPageProps = {}) {
  const { can } = usePermission();
  const [tab, setTab] = useState<'tetap' | 'tidak_tetap'>('tetap');
  const [items, setItems] = useState<IncomeComponent[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<IncomeComponent | null>(null);
  const [saving, setSaving] = useState(false);
  const [snackbar, setSnackbar] = useState<{ message: string; type: SnackbarType } | null>(null);

  const showSnackbar = (message: string, type: SnackbarType = 'info') => setSnackbar({ message, type });

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (search) params.search = search;
      if (tab) params.type = tab;
      const res = await api.get('/income-components', { params });
      setItems(res.data.data || []);
    } catch {
      showSnackbar('Gagal memuat data', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, tab]);

  useEffect(() => { fetch(); }, [fetch]);

  const tetapItems = items.filter(i => i.type === 'tetap');
  const tidakTetapItems = items.filter(i => i.type === 'tidak_tetap');
  const currentItems = tab === 'tetap' ? tetapItems : tidakTetapItems;

  const countAktif = currentItems.filter(i => i.is_active).length;
  const countFormula = currentItems.filter(i => i.has_formula).length;

  const openAdd = () => {
    setEditing(null);
    setModal(true);
  };

  const openEdit = (item: IncomeComponent) => {
    setEditing(item);
    setModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const fd = new FormData(form);
    const payload: Record<string, unknown> = {
      type: fd.get('type') as string,
      code: (fd.get('code') as string)?.trim().toUpperCase(),
      name: (fd.get('name') as string)?.trim(),
      description: (fd.get('description') as string)?.trim() || null,
      formula: (fd.get('formula') as string)?.trim() || null,
      has_formula: fd.get('has_formula') === 'on',
      is_active: fd.get('is_active') === 'on',
      applies_to_grade: fd.get('applies_to_grade') === 'on',
      applies_to_branch: fd.get('applies_to_branch') === 'on',
      applies_to_position: fd.get('applies_to_position') === 'on',
      applies_to_division: fd.get('applies_to_division') === 'on',
      default_value: parseFloat(fd.get('default_value') as string) || 0,
      sort_order: parseInt(fd.get('sort_order') as string) || 0,
    };

    if (!payload.code || !payload.name) {
      showSnackbar('Kode dan nama harus diisi', 'error');
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        await api.put(`/income-components/${editing.id}`, payload);
        showSnackbar('Komponen diperbarui', 'success');
      } else {
        await api.post('/income-components', payload);
        showSnackbar('Komponen ditambahkan', 'success');
      }
      setModal(false);
      fetch();
    } catch {
      showSnackbar('Gagal menyimpan', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (item: IncomeComponent) => {
    try {
      await api.patch(`/income-components/${item.id}/toggle-active`);
      showSnackbar(item.is_active ? 'Komponen dinonaktifkan' : 'Komponen diaktifkan', 'success');
      fetch();
    } catch {
      showSnackbar('Gagal mengubah status', 'error');
    }
  };

  const handleDelete = async (item: IncomeComponent) => {
    if (!window.confirm(`Hapus komponen "${item.code} - ${item.name}"?`)) return;
    try {
      await api.delete(`/income-components/${item.id}`);
      showSnackbar('Komponen dihapus', 'success');
      fetch();
    } catch {
      showSnackbar('Gagal menghapus', 'error');
    }
  };

  const renderBerlaku = (item: IncomeComponent) => {
    const labels: { key: keyof IncomeComponent; label: string }[] = [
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
        .income-component-page { animation: fadeIn 0.3s ease; }
        .income-component-page .card { border: 1px solid #e8e8e8; box-shadow: 0 1px 4px rgba(0,0,0,0.04); border-radius: 10px; background: #fff; transition: box-shadow 0.2s; }
        .income-component-page .card:hover { box-shadow: 0 2px 12px rgba(0,0,0,0.08); }
        .income-component-page .card-header { padding: 14px 18px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #f0f0f0; }
        .income-component-page .card-header h4 { margin: 0; font-size: 14px; font-weight: 600; color: #333; }
        .summary-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 14px; margin-bottom: 18px; }
        .summary-card { background: #fff; border: 1px solid #e8e8e8; border-radius: 10px; padding: 16px 18px; box-shadow: 0 1px 4px rgba(0,0,0,0.04); transition: all 0.2s; }
        .summary-card:hover { box-shadow: 0 2px 12px rgba(0,0,0,0.08); transform: translateY(-1px); }
        .summary-card .label { font-size: 11px; color: #888; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px; }
        .summary-card .value { font-size: 22px; font-weight: 700; }
        .filter-bar { display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 14px; align-items: center; }
        .filter-bar input, .filter-bar select { padding: 8px 12px; border: 1px solid #d0d0d0; border-radius: 6px; font-size: 13px; outline: none; transition: border-color 0.2s; }
        .filter-bar input:focus, .filter-bar select:focus { border-color: #1E88E5; }
        .income-component-page table { width: 100%; border-collapse: collapse; font-size: 12px; }
        .income-component-page table th { background: #f8f9fa; text-align: left; padding: 10px 12px; font-weight: 600; color: #555; border-bottom: 2px solid #e8e8e8; white-space: nowrap; }
        .income-component-page table td { padding: 10px 12px; border-bottom: 1px solid #f0f0f0; vertical-align: middle; }
        .income-component-page table tr:hover td { background: #f8f9ff; }
        .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.4); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 16px; animation: fadeIn 0.2s ease; }
        .modal-content { background: #fff; border-radius: 12px; max-width: 640px; width: 100%; max-height: 90vh; overflow-y: auto; box-shadow: 0 8px 32px rgba(0,0,0,0.2); animation: fadeIn 0.25s ease; }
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
        .tab-bar { display: flex; gap: 4px; margin-bottom: 14px; overflow-x: auto; flex-wrap: nowrap; }
        .tab-btn { padding: 8px 18px; border: none; background: #f5f5f5; border-radius: 6px; font-size: 12px; cursor: pointer; transition: all 0.2s; white-space: nowrap; font-weight: 500; color: #666; }
        .tab-btn.active { background: #1E88E5; color: #fff; }
        .tab-btn:hover:not(.active) { background: #e8e8e8; }
        .toggle-switch { display: inline-flex; align-items: center; gap: 6px; cursor: pointer; }
        .empty-state { text-align: center; padding: 32px 16px; color: #999; font-size: 13px; }
        @media (max-width: 640px) { .form-row { grid-template-columns: 1fr; } .checkbox-grid { grid-template-columns: 1fr; } .summary-cards { grid-template-columns: 1fr 1fr; } }
      `}</style>

      {snackbar && <Snackbar message={snackbar.message} type={snackbar.type} onClose={() => setSnackbar(null)} />}

      <div className="income-component-page">
        {!embedded && (
        <div className="page-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>Komponen Penghasilan</h2>
          <p style={{ margin: 0, fontSize: 12, color: '#888' }}>Atur seluruh jenis pendapatan pegawai</p>
        </div>
        )}

        <div className="summary-cards">
          <div className="summary-card">
            <div className="label">Total {tab === 'tetap' ? 'Tetap' : 'Tidak Tetap'}</div>
            <div className="value" style={{ color: '#1E88E5' }}>{currentItems.length}</div>
          </div>
          <div className="summary-card">
            <div className="label">Aktif</div>
            <div className="value" style={{ color: '#43A047' }}>{countAktif}</div>
          </div>
          <div className="summary-card">
            <div className="label">Nonaktif</div>
            <div className="value" style={{ color: '#E53935' }}>{currentItems.length - countAktif}</div>
          </div>
          <div className="summary-card">
            <div className="label">Dengan Formula</div>
            <div className="value" style={{ color: '#FB8C00' }}>{countFormula}</div>
          </div>
        </div>

        <div className="tab-bar">
          <button className={`tab-btn ${tab === 'tetap' ? 'active' : ''}`} onClick={() => setTab('tetap')}>Pendapatan Tetap</button>
          <button className={`tab-btn ${tab === 'tidak_tetap' ? 'active' : ''}`} onClick={() => setTab('tidak_tetap')}>Pendapatan Tidak Tetap</button>
        </div>

        <div className="filter-bar">
          <input
            placeholder="Cari kode atau nama..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ flex: 1, minWidth: 200 }}
          />
          {can('canCrud') && (
            <button className="btn btn-primary btn-sm" onClick={openAdd}
              style={{ padding: '8px 18px', fontSize: 12, borderRadius: 6, border: 'none', background: '#1E88E5', color: '#fff', cursor: 'pointer', fontWeight: 500, transition: 'all 0.2s' }}>
              + Tambah Komponen
            </button>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h4>{tab === 'tetap' ? 'Pendapatan Tetap' : 'Pendapatan Tidak Tetap'}</h4>
            <span style={{ fontSize: 11, color: '#888' }}>{currentItems.length} komponen</span>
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
                    <th>Nama Komponen</th>
                    <th>Formula</th>
                    <th>Berlaku</th>
                    <th>Nilai Default</th>
                    <th>Urutan</th>
                    <th>Status</th>
                    <th style={{ width: 140 }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {currentItems.map((item, idx) => (
                    <tr key={item.id} style={{ opacity: item.is_active ? 1 : 0.5 }}>
                      <td style={{ color: '#999' }}>{idx + 1}</td>
                      <td><code style={{ fontSize: 11, background: '#f5f5f5', padding: '2px 6px', borderRadius: 3 }}>{item.code}</code></td>
                      <td className="font-semibold">{item.name}</td>
                      <td style={{ fontSize: 11 }}>
                        {item.has_formula ? (
                          <span style={{ color: '#FB8C00', fontWeight: 500 }}>{item.formula || 'Ada'}</span>
                        ) : (
                          <span style={{ color: '#999' }}>Manual</span>
                        )}
                      </td>
                      <td>{renderBerlaku(item)}</td>
                      <td>{item.default_value > 0 ? `Rp ${Intl.NumberFormat('id-ID').format(item.default_value)}` : '-'}</td>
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
                  {currentItems.length === 0 && (
                    <tr><td colSpan={9} className="empty-state">Belum ada komponen {tab === 'tetap' ? 'pendapatan tetap' : 'pendapatan tidak tetap'}</td></tr>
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
              <h3>{editing ? 'Edit Komponen Penghasilan' : 'Tambah Komponen Penghasilan'}</h3>
            </div>
            <form onSubmit={handleSave}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label>Kode</label>
                    <input name="code" defaultValue={editing?.code || ''} placeholder="CONTOH_KODE" required
                      onChange={e => { const t = e.target; t.value = t.value.toUpperCase().replace(/[^A-Z0-9_]/g, ''); }} />
                  </div>
                  <div className="form-group">
                    <label>Tipe</label>
                    <select name="type" defaultValue={editing?.type || tab}>
                      <option value="tetap">Pendapatan Tetap</option>
                      <option value="tidak_tetap">Pendapatan Tidak Tetap</option>
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label>Nama Komponen</label>
                  <input name="name" defaultValue={editing?.name || ''} placeholder="Nama komponen penghasilan" required />
                </div>
                <div className="form-group">
                  <label>Deskripsi</label>
                  <textarea name="description" defaultValue={editing?.description || ''} placeholder="Deskripsi (opsional)" rows={2} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>
                      <input type="checkbox" name="has_formula" defaultChecked={editing?.has_formula || false} style={{ width: 'auto', marginRight: 6 }} />
                      Gunakan Formula
                    </label>
                  </div>
                  <div className="form-group">
                    <label>Nilai Default (Rp)</label>
                    <input name="default_value" type="number" defaultValue={editing?.default_value || 0} min={0} />
                  </div>
                </div>
                <div className="form-group">
                  <label>Formula</label>
                  <input name="formula" defaultValue={editing?.formula || ''} placeholder="Grade & Masa Kerja" />
                </div>
                <div className="form-group">
                  <label>Urutan</label>
                  <input name="sort_order" type="number" defaultValue={editing?.sort_order || 0} min={0} style={{ width: 100 }} />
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
                <div className="form-group">
                  <label><input type="checkbox" name="is_active" defaultChecked={editing ? editing.is_active : true} style={{ width: 'auto', marginRight: 6 }} /> Aktif</label>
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
