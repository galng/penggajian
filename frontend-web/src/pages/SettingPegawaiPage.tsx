import { useState, useEffect, useCallback } from 'react';
import { usePermission } from '../hooks/usePermission';
import api from '../services/api';

interface EmployeeItem {
  id: number;
  nik: string;
  user?: { id: number; name?: string };
  position?: { id: number; nama: string } | string | null;
  position_id?: number | null;
  employment_status?: string;
  join_date?: string | null;
  is_active?: boolean;
}

interface PositionItem {
  id: number;
  nama: string;
  gaji_pokok: number;
  tunj_fungsional: number;
  tunj_komunikasi: number;
  tunj_struktural: number;
  tunj_jobdesc: number;
  tunj_kendaraan: number;
  tunj_pendidikan: number;
  tunj_masakerja: number;
  tunj_insentif: number;
  tunj_makan: number;
  tunj_pph: number;
  tunj_jamsostek: number;
  pot_angsuran: number;
  pot_pph: number;
  pot_bpjs: number;
  bpjs_pegawai: number;
  is_active: boolean;
}

interface SalaryCalc {
  tahun_kerja: number;
  source: 'grade' | 'position' | 'none';
  gaji_pokok: number;
  tunj_fungsional: number;
  tunj_komunikasi: number;
  tunj_struktural: number;
  tunj_jobdesc: number;
  tunj_kendaraan: number;
  tunj_pendidikan: number;
  tunj_masakerja: number;
  tunj_insentif: number;
  tunj_makan: number;
  tunj_pph: number;
  tunj_jamsostek: number;
  pot_angsuran: number;
  pot_pph: number;
  pot_bpjs: number;
  bpjs_pegawai: number;
  total: number;
  total_potongan: number;
  take_home_pay: number;
}

const FIELD_LABELS: Record<string, string> = {
  gaji_pokok: 'Gaji Pokok',
  tunj_fungsional: 'Fungsional',
  tunj_komunikasi: 'Komunikasi / Internet',
  tunj_struktural: 'Struktural',
  tunj_jobdesc: 'Job Desc',
  tunj_kendaraan: 'Kendaraan',
  tunj_pendidikan: 'J. Pendidikan',
  tunj_masakerja: 'Masa Kerja',
  tunj_insentif: 'Insentive',
  tunj_makan: 'Makan / Transport',
  tunj_pph: 'PPH',
  tunj_jamsostek: 'JAMSOSTEK',
  pot_angsuran: 'Pot. Angsuran',
  pot_pph: 'Pot. PPh',
  pot_bpjs: 'Pot. BPJS',
  bpjs_pegawai: 'BPJS Pegawai',
};

const ALL_FIELDS = Object.keys(FIELD_LABELS);
const TUNJANGAN_FIELDS = ALL_FIELDS.slice(0, 12);
const POTONGAN_FIELDS = ALL_FIELDS.slice(12, 15);
const BPJS_FIELD = 'bpjs_pegawai';

const formatCurrency = (v: number) => new Intl.NumberFormat('id-ID').format(v || 0);

export function SettingPegawaiTab({ can }: { can: (perm: string) => boolean }) {
  const [employees, setEmployees] = useState<EmployeeItem[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [search, setSearch] = useState('');
  const [filtered, setFiltered] = useState<EmployeeItem[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [selectedEmp, setSelectedEmp] = useState<EmployeeItem | null>(null);
  const [calc, setCalc] = useState<SalaryCalc | null>(null);
  const [benefits, setBenefits] = useState<any[]>([]);
  const [loadingCalc, setLoadingCalc] = useState(false);
  const [snackbar, setSnackbar] = useState<string | null>(null);

  useEffect(() => {
    setLoadingList(true);
    api.get('/employees', { params: { per_page: 200 } })
      .then(res => { setEmployees(res.data.data?.data || []); })
      .catch(() => setSnackbar('Gagal memuat data pegawai'))
      .finally(() => setLoadingList(false));
  }, []);

  useEffect(() => {
    if (!search.trim()) { setFiltered(employees); return; }
    const q = search.toLowerCase();
    setFiltered(employees.filter(e =>
      (e.nik || '').toLowerCase().includes(q) ||
      (e.user?.name || '').toLowerCase().includes(q) ||
      ((typeof e.position === 'object' ? e.position?.nama : e.position) || '').toLowerCase().includes(q)
    ));
  }, [search, employees]);

  const loadCalculation = useCallback(async (emp: EmployeeItem) => {
    setLoadingCalc(true);
    setSelectedId(emp.id);
    setSelectedEmp(emp);
    try {
      const res = await api.get(`/employees/${emp.id}/calculate-salary`);
      setCalc(res.data.data as SalaryCalc);
      // Load benefits
      try {
        const gradeCode = (res.data.data as any).grade_code;
        if (gradeCode) {
          const benRes = await api.get('/benefit-pegawai');
          const all: any[] = benRes.data.data || [];
          setBenefits(all.filter((b: any) => {
            if (b.is_active === false) return false;
            if (!b.grade_range) return false;
            return b.grade_range.split(/[,;\s]+/).some((r: string) => {
              const trimmed = r.trim().toLowerCase();
              if (!trimmed) return false;
              if (trimmed.includes('-')) {
                const parts = trimmed.split('-');
                if (parts.length === 2) return gradeCode.toLowerCase() >= parts[0].trim() && gradeCode.toLowerCase() <= parts[1].trim();
              }
              return gradeCode.toLowerCase().includes(trimmed) || trimmed.includes(gradeCode.toLowerCase());
            });
          }));
        }
      } catch { setBenefits([]); }
    } catch {
      setSnackbar('Gagal memuat kalkulasi gaji');
      setCalc(null);
    } finally {
      setLoadingCalc(false);
    }
  }, []);

  const sourceLabel = (s: string) => {
    if (s === 'grade') return 'Grade Gaji (Masa Kerja)';
    if (s === 'position') return 'Default Jabatan';
    return 'Belum diatur';
  };

  const totalTunjangan = calc
    ? TUNJANGAN_FIELDS.reduce((sum, k) => sum + ((calc as Record<string, number>)[k] ?? 0), 0)
    : 0;

  return (
    <div className="setting-pegawai-layout">
      {/* Employee List */}
      <div className="card setting-pegawai-list">
        <div className="card-header" style={{ padding: '12px 16px' }}>
          <h4>Daftar Pegawai</h4>
        </div>
        <div style={{ padding: '0 12px 8px' }}>
          <input
            className="form-input"
            placeholder="Cari NIK, nama, jabatan..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div className="setting-pegawai-list-body">
          {loadingList ? (
            <div className="loading-wrap" style={{ padding: 24 }}><div className="spinner" /><p>Memuat...</p></div>
          ) : filtered.length === 0 ? (
            <div className="empty-state" style={{ padding: 24 }}>
              <p>Tidak ada data pegawai</p>
            </div>
          ) : (
            filtered.map(emp => (
              <div
                key={emp.id}
                className={`setting-pegawai-item ${selectedId === emp.id ? 'active' : ''}`}
                onClick={() => loadCalculation(emp)}
              >
                <div className="setting-pegawai-item-name">
                  {emp.user?.name || '-'}
                </div>
                <div className="setting-pegawai-item-info">
                  <span className="font-mono">{emp.nik}</span>
                  <span className="badge badge-blue" style={{ fontSize: 10 }}>
                    {typeof emp.position === 'object' ? emp.position?.nama : emp.position || '-'}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Read-only Salary Breakdown */}
      <div className="card setting-pegawai-form">
        {!selectedId ? (
          <div className="empty-state" style={{ padding: 48 }}>
            <h4>Pilih Pegawai</h4>
            <p>Klik pegawai dari daftar di samping untuk melihat komponen gaji</p>
          </div>
        ) : loadingCalc ? (
          <div className="loading-wrap" style={{ padding: 48 }}><div className="spinner" /><p>Menghitung gaji...</p></div>
        ) : calc ? (
          <>
            <div className="card-header">
              <h4>Komponen Gaji: {selectedEmp?.user?.name || '-'}</h4>
            </div>
            <div className="card-body" style={{ padding: 16 }}>
              {/* Info Pegawai */}
              <div className="setting-info-grid">
                <div><strong>NIK</strong><span>{selectedEmp?.nik || '-'}</span></div>
                <div><strong>Jabatan</strong><span>
                  {typeof selectedEmp?.position === 'object' ? selectedEmp.position?.nama : selectedEmp?.position || '-'}
                </span></div>
                <div><strong>Status</strong><span>{selectedEmp?.employment_status || '-'}</span></div>
                <div><strong>Masa Kerja</strong><span>{calc.tahun_kerja} tahun</span></div>
              </div>

              {/* Source info */}
              <div className="section-title" style={{ marginTop: 16, marginBottom: 12 }}>
                Sumber Komponen Gaji
              </div>
              <div style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                padding: '6px 14px', borderRadius: 20,
                background: calc.source === 'grade' ? '#E8F5E9' : calc.source === 'position' ? '#E3F2FD' : '#FFF3E0',
                color: calc.source === 'grade' ? '#2E7D32' : calc.source === 'position' ? '#1565C0' : '#E65100',
                fontSize: 12, fontWeight: 600, marginBottom: 16,
              }}>
                <span>{
                  calc.source === 'grade' ? '📊' : calc.source === 'position' ? '📋' : '⚠️'
                }</span>
                {sourceLabel(calc.source)}
              </div>

              {/* Tunjangan */}
              <div className="section-title" style={{ marginBottom: 8 }}>Tunjangan</div>
              <div className="setting-total-ringkasan">
                {TUNJANGAN_FIELDS.map(k => (
                  <div key={k} className="setting-total-item">
                    <span>{FIELD_LABELS[k]}</span>
                    <span className="font-semibold">Rp{formatCurrency((calc as Record<string, number>)[k] ?? 0)}</span>
                  </div>
                ))}
                <div className="setting-total-item setting-total-grand">
                  <span>Total Tunjangan</span>
                  <span className="font-bold">Rp{formatCurrency(totalTunjangan)}</span>
                </div>
              </div>

              {/* Potongan */}
              <div className="section-title" style={{ marginTop: 16, marginBottom: 8 }}>Potongan</div>
              <div className="setting-total-ringkasan">
                {POTONGAN_FIELDS.map(k => (
                  <div key={k} className="setting-total-item">
                    <span>{FIELD_LABELS[k]}</span>
                    <span className="font-semibold">Rp{formatCurrency((calc as Record<string, number>)[k] ?? 0)}</span>
                  </div>
                ))}
                <div className="setting-total-item">
                  <span>{FIELD_LABELS[BPJS_FIELD]}</span>
                  <span className="font-semibold">Rp{formatCurrency((calc as Record<string, number>)[BPJS_FIELD] ?? 0)}</span>
                </div>
                <div className="setting-total-item setting-total-grand">
                  <span>Total Potongan</span>
                  <span className="font-bold">Rp{formatCurrency(calc.total_potongan + (calc as Record<string, number>)[BPJS_FIELD])}</span>
                </div>
              </div>

              {/* Benefit Pegawai */}
              <div className="section-title" style={{ marginTop: 16, marginBottom: 8 }}>Benefit Pegawai</div>
              {benefits.length > 0 ? (
                <div style={{display:'flex',flexWrap:'wrap',gap:6,marginBottom:4}}>
                  {benefits.map((b: any) => (
                    <div key={b.id} style={{
                      display:'flex',alignItems:'center',gap:6,padding:'5px 10px',background:'#f0f4ff',borderRadius:8,border:'1px solid #dce3f0',fontSize:12
                    }}>
                      <span style={{fontWeight:600,color:'#1a1a2e'}}>{b.benefit_name}</span>
                      {b.nominal_value ? <span style={{fontSize:10,background:'#E8F5E9',color:'#2E7D32',padding:'1px 6px',borderRadius:4}}>Rp{formatCurrency(Number(b.nominal_value))}</span> : null}
                      {b.benefit_type ? <span style={{fontSize:10,color:'#888',textTransform:'capitalize'}}>{b.benefit_type}</span> : null}
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{fontSize:12,color:'#bbb',marginBottom:4}}>Tidak ada benefit untuk grade ini</div>
              )}

              {/* Take Home Pay */}
              <div className="section-title" style={{ marginTop: 16, marginBottom: 8 }}>Take Home Pay</div>
              <div className="setting-total-ringkasan">
                <div className="setting-total-item">
                  <span>Total Tunjangan</span>
                  <span>Rp{formatCurrency(totalTunjangan)}</span>
                </div>
                <div className="setting-total-item">
                  <span>Total Potongan</span>
                  <span>Rp{formatCurrency(calc.total_potongan + (calc as Record<string, number>)[BPJS_FIELD])}</span>
                </div>
                <div className="setting-total-item setting-total-grand">
                  <span>Take Home Pay</span>
                  <span className="font-bold" style={{ fontSize: 16 }}>Rp{formatCurrency(calc.take_home_pay)}</span>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="empty-state" style={{ padding: 48 }}>
            <p>Gagal memuat data gaji</p>
          </div>
        )}
      </div>

      {snackbar && (
        <div className="snackbar snackbar-bottom">
          <span>{snackbar}</span>
          <button className="snackbar-close" onClick={() => setSnackbar(null)}>✕</button>
        </div>
      )}
    </div>
  );
}

/* ========= Master Jabatan Tab ========= */
export function MasterJabatanTab({ can }: { can: (perm: string) => boolean }) {
  const [data, setData] = useState<PositionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filtered, setFiltered] = useState<PositionItem[]>([]);
  const [snackbar, setSnackbar] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);

  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<PositionItem | null>(null);
  const [form, setForm] = useState<Record<string, string | number | boolean>>({});
  const [saving, setSaving] = useState(false);

  const initForm = (item: PositionItem | null) => ({
    nama: item?.nama || '',
    is_active: item?.is_active ?? true,
    ...Object.fromEntries(ALL_FIELDS.map(k => [k, item?.[k as keyof PositionItem] ?? 0])),
  });

  const fetchData = useCallback(async () => {
    try {
      const res = await api.get('/positions', { params: { per_page: 50, page } });
      const d = res.data.data;
      setData(d.data || []);
      setLastPage(d.last_page || 1);
    } catch { setSnackbar('Gagal memuat data jabatan'); }
    finally { setLoading(false); }
  }, [page]);

  useEffect(() => { setLoading(true); fetchData(); }, [fetchData]);

  useEffect(() => {
    if (!search.trim()) { setFiltered(data); return; }
    const q = search.toLowerCase();
    setFiltered(data.filter(e => e.nama.toLowerCase().includes(q)));
  }, [search, data]);

  const handleChange = (key: string, value: string | boolean | number) => {
    if (key === 'nama' || key === 'is_active') {
      setForm({ ...form, [key]: value });
    } else {
      setForm({ ...form, [key]: parseFloat(value as string) || 0 });
    }
  };

  const handleSave = async () => {
    if (!form.nama) { setSnackbar('Nama jabatan harus diisi'); return; }
    setSaving(true);
    try {
      const payload = { ...form };
      if (editing) {
        await api.put(`/positions/${editing.id}`, payload);
        setSnackbar('Jabatan diperbarui');
      } else {
        await api.post('/positions', payload);
        setSnackbar('Jabatan baru ditambahkan');
      }
      setShowModal(false);
      fetchData();
    } catch (err: unknown) {
      setSnackbar(err instanceof Error ? (err as { response?: { data?: { message?: string } } }).response?.data?.message || err.message : 'Gagal menyimpan');
    } finally { setSaving(false); }
  };

  const handleDelete = async (item: PositionItem) => {
    if (!window.confirm(`Hapus jabatan ${item.nama}?`)) return;
    try { await api.delete(`/positions/${item.id}`); setSnackbar('Data dihapus'); fetchData(); }
    catch { setSnackbar('Gagal menghapus'); }
  };

  return (
    <div>
      <div className="filter-bar">
        <div className="search-wrap">
          <input placeholder="Cari nama jabatan..." value={search}
            onChange={e => setSearch(e.target.value)} />
        </div>
        {can('canCrud') && <button className="btn btn-primary" onClick={() => { setEditing(null); setForm(initForm(null)); setShowModal(true); }}>+ Tambah Jabatan</button>}
      </div>

      {loading ? <div className="loading-wrap"><div className="spinner" /><p>Memuat data...</p></div> : (
        <div>
          {filtered.length === 0 ? (
            <div className="empty-state" style={{ padding: 32 }}>
              <h4>Tidak ada data jabatan</h4>
              <p>Tekan tombol + Tambah Jabatan untuk menambah master jabatan</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="employee-table">
                <thead>
                  <tr>
                    <th>No</th>
                    <th>Nama Jabatan</th>
                    <th>Gaji Pokok</th>
                    <th>Aktif</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((item, idx) => (
                    <tr key={item.id}>
                      <td>{idx + 1}</td>
                      <td className="font-semibold">{item.nama}</td>
                      <td>Rp{formatCurrency(item.gaji_pokok)}</td>
                      <td>{item.is_active ? <span className="badge badge-green">Aktif</span> : <span className="badge badge-red">Nonaktif</span>}</td>
                      <td>
                        <div className="flex gap-2">
                          {can('canCrud') && <button className="btn btn-outline btn-sm" onClick={() => { setEditing(item); setForm(initForm(item)); setShowModal(true); }}>Edit</button>}
                          {can('canDelete') && <button className="btn btn-danger btn-sm" onClick={() => handleDelete(item)}>Hapus</button>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {lastPage > 1 && (
                <div className="pagination">
                  {Array.from({length: lastPage}, (_, i) => i + 1).map(p => (
                    <button key={p} className={`btn btn-sm ${p === page ? 'btn-primary' : 'btn-outline'}`}
                      onClick={() => setPage(p)}>{p}</button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content modal-wide" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3>{editing ? 'Edit Jabatan' : 'Tambah Jabatan Baru'}</h3></div>
            <div className="modal-body">
              <div className="form-group">
                <label>Nama Jabatan *</label>
                <input className="form-input" value={form.nama as string}
                  onChange={e => handleChange('nama', e.target.value)} placeholder="Nama jabatan" />
              </div>
              <div className="form-group">
                <label>Aktif</label>
                <select className="form-select" value={String(form.is_active)}
                  onChange={e => handleChange('is_active', e.target.value === 'true')}>
                  <option value="true">Aktif</option>
                  <option value="false">Nonaktif</option>
                </select>
              </div>
              <div className="section-title" style={{marginTop:16}}>Default Komponen Gaji</div>
              <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(200px,1fr))',gap:8}}>
                {ALL_FIELDS.map(k => (
                  <div key={k} className="form-group">
                    <label>{FIELD_LABELS[k]}</label>
                    <input className="form-input" type="number" min="0" value={form[k] as number}
                      onChange={e => handleChange(k, e.target.value)} />
                  </div>
                ))}
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setShowModal(false)}>Batal</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </div>
        </div>
      )}

      {snackbar && (
        <div className="snackbar snackbar-bottom">
          <span>{snackbar}</span>
          <button className="snackbar-close" onClick={() => setSnackbar(null)}>✕</button>
        </div>
      )}
    </div>
  );
}

export default function SettingPegawaiPage() {
  const { can } = usePermission();
  const [tab, setTab] = useState<'pegawai' | 'jabatan'>('pegawai');

  return (
    <div>
      <div className="page-header">
        <h2>Setting Gaji</h2>
      </div>
      <div className="tab-bar" style={{ margin: '0 24px', marginTop: -8 }}>
        <button className={`tab-btn ${tab === 'pegawai' ? 'active' : ''}`} onClick={() => setTab('pegawai')}>
          Setting Pegawai
        </button>
        <button className={`tab-btn ${tab === 'jabatan' ? 'active' : ''}`} onClick={() => setTab('jabatan')}>
          Master Jabatan
        </button>
      </div>
      <div className="page-body" style={{ paddingTop: 4 }}>
        {tab === 'pegawai' ? <SettingPegawaiTab can={can} /> : <MasterJabatanTab can={can} />}
      </div>
    </div>
  );
}
