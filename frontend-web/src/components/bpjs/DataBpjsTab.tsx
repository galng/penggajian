import { useState, useEffect, useCallback } from 'react';
import { formatRupiah } from '../../utils/format';
import api from '../../services/api';
import ApprovalStatus from '../ApprovalStatus';
import { usePermission } from '../../hooks/usePermission';

interface BpjsItem {
  id: number;
  employee_id: number;
  employee?: { user?: { name?: string }; nik?: string; id?: number };
  upah_sebulan: number;
  jht_perusahaan: number;
  jkk_jkm_perusahaan: number;
  jp_perusahaan: number;
  jpk_perusahaan: number;
  total_tunjangan: number;
  jp_pegawai: number;
  jht_pegawai: number;
  total_iuran: number;
  verified_by?: number | null;
  verified_at?: string | null;
  approved_by?: number | null;
  approved_at?: string | null;
  status?: string;
}

interface Employee {
  id: number;
  nik: string;
  user?: { name?: string };
}

interface Props {
  periode: string;
  month: number;
  year: number;
}

const MONTHS = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];

export default function DataBpjsTab({ periode, month: propMonth, year: propYear }: Props) {
  const [data, setData] = useState<BpjsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<BpjsItem | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [form, setForm] = useState<{ employee_id: string; upah_sebulan: string }>({ employee_id: '', upah_sebulan: '' });
  const [showEmp, setShowEmp] = useState(false);
  const [snackbar, setSnackbar] = useState<string | null>(null);
  const [showMonth, setShowMonth] = useState(false);
  const [showYear, setShowYear] = useState(false);
  const [month, setMonth] = useState(propMonth);
  const [year, setYear] = useState(propYear);
  const perm = usePermission();

  const effectivePeriode = `${year}-${String(month + 1).padStart(2, '0')}`;
  const currentYear = new Date().getFullYear();
  const years = Array.from(
    { length: currentYear + 10 - (Math.min(currentYear - 30, propYear - 5)) + 1 },
    (_, i) => Math.min(currentYear - 30, propYear - 5) + i
  );
  const title = `DAFTAR TUNJANGAN JAMSOSTEK / BPJS PEGAWAI PT BPRS MITRA AGRO USAHA BULAN ${MONTHS[month].toUpperCase()} ${year}`;

  useEffect(() => {
    setMonth(propMonth);
    setYear(propYear);
  }, [propMonth, propYear]);

  const fetchGradeUpah = useCallback(async (empId: number) => {
    if (!empId) return;
    try {
      const res = await api.get(`/employees/${empId}/calculate-salary`);
      const d = res.data.data || {};
      const total = (d.gaji_pokok || 0) + (d.tunj_struktural || 0);
      if (total > 0) setForm(prev => ({ ...prev, upah_sebulan: String(Math.round(total)) }));
    } catch {}
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/bpjs', { params: { periode: effectivePeriode, per_page: 200 } });
      setData(res.data.data?.data || res.data.data || []);
    } catch { setSnackbar('Gagal memuat data BPJS'); }
    finally { setLoading(false); }
  }, [effectivePeriode]);

  const fetchEmployees = useCallback(async () => {
    try { const res = await api.get('/employees', { params: { per_page: 200 } }); setEmployees(res.data.data?.data || res.data.data || []); } catch {}
  }, []);

  useEffect(() => { fetchEmployees(); fetchData(); }, [fetchData, fetchEmployees]);

  const openAdd = () => { setEditing(null); setForm({ employee_id: '', upah_sebulan: '' }); setShowModal(true); };
  const openEdit = (item: BpjsItem) => { setEditing(item); setForm({ employee_id: String(item.employee_id), upah_sebulan: String(item.upah_sebulan || '') }); setShowModal(true); if (item.employee_id) fetchGradeUpah(item.employee_id); };

  const handleSave = async () => {
    if (!form.employee_id) { setSnackbar('Pilih karyawan'); return; }
    const payload = { employee_id: parseInt(form.employee_id), periode: effectivePeriode, upah_sebulan: parseFloat(form.upah_sebulan) || 0 };
    try {
      if (editing) await api.put(`/bpjs/${editing.id}`, payload); else await api.post('/bpjs', payload);
      setSnackbar(editing ? 'Data BPJS diperbarui' : 'Data BPJS ditambahkan');
      setShowModal(false); fetchData();
    } catch (err: unknown) { setSnackbar((err as { message?: string }).message || 'Gagal menyimpan'); }
  };

  const handleDelete = async (item: BpjsItem) => {
    if (!window.confirm('Hapus data BPJS?')) return;
    try { await api.delete(`/bpjs/${item.id}`); setSnackbar('Data dihapus'); fetchData(); } catch { setSnackbar('Gagal menghapus'); }
  };

  const empName = (e: { user?: { name?: string }; nik?: string; id?: number }) => e?.user?.name || e?.nik || `#${e?.id}`;
  const f = (v: number | string | null | undefined) => (Number(v) || 0).toLocaleString('id-ID');
  const totalOf = (key: keyof BpjsItem) => data.reduce((s, i) => s + Number(i[key] || 0), 0);

  return (
    <div>
      <div className="flex gap-2" style={{ marginBottom: 12 }}>
        {perm.can('canCrud') && <button className="btn btn-primary" onClick={openAdd}>+ Tambah BPJS</button>}
        <button className="btn btn-outline" onClick={() => api.post('/bpjs/calculate-all', { periode: effectivePeriode }).then(() => { setSnackbar('Perhitungan ulang berhasil'); fetchData(); }).catch(() => setSnackbar('Gagal'))}>
          Hitung Ulang Semua
        </button>
      </div>

      <div className="filter-bar" style={{ marginBottom: 12 }}>
        <div className="dropdown">
          <button className="dropdown-trigger" onClick={() => setShowMonth(!showMonth)}>{MONTHS[month]} ▾</button>
          {showMonth && <div className="dropdown-menu">
            {MONTHS.map((m, i) => (<div key={i} className="dropdown-item" onClick={() => { setMonth(i); setShowMonth(false); }}>{m}</div>))}
          </div>}
        </div>
        <div className="dropdown">
          <button className="dropdown-trigger" onClick={() => setShowYear(!showYear)}>{year} ▾</button>
          {showYear && <div className="dropdown-menu" style={{ maxHeight: 240, overflowY: 'auto' }}>
            {years.map(y => (<div key={y} className="dropdown-item" onClick={() => { setYear(y); setShowYear(false); }}>{y}</div>))}
          </div>}
        </div>
      </div>

      {loading ? (
        <div className="loading-wrap"><div className="spinner" /><p>Memuat data...</p></div>
      ) : data.length === 0 ? (
        <div className="empty-state"><div className="empty-icon">🛡️</div><h4>Belum ada data BPJS</h4><p>Tekan + Tambah BPJS atau Hitung Ulang Semua</p></div>
      ) : (
        <>
          <div className="salary-table-title">
            <div style={{ fontSize: '13px', marginBottom: '2px' }}>PT. BPRS MITRA AGRO USAHA</div>
            {title}
          </div>
          <div className="table-wrap">
            <table className="salary-table bpjs-table">
              <thead>
                <tr className="cluster-row">
                  <th colSpan={3}></th>
                  <th className="cluster-tunjangan" colSpan={4}>TUNJANGAN DITANGGUNG PERUSAHAAN</th>
                  <th className="cluster-jumlah" colSpan={4}>JUMLAH</th>
                  <th colSpan={2}></th>
                </tr>
                <tr className="sub-header-row">
                  <th className="col-no">NO</th>
                  <th className="col-nama">NAMA</th>
                  <th className="col-gaji">GAJI + Tunj. Jabatan</th>
                  <th className="col-tunj">JHT</th>
                  <th className="col-tunj">JKK+JKM</th>
                  <th className="col-tunj">JP</th>
                  <th className="col-tunj">JPK</th>
                  <th className="col-bruto">JML TUNJANGAN</th>
                  <th className="col-tunj">JP PEGAWAI</th>
                  <th className="col-tunj">JHT PEGAWAI</th>
                  <th className="col-thp">JML IURAN</th>
                  <th className="col-status">Status</th>
                  <th className="col-aksi">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {data.map((r, i) => (
                  <tr key={r.id}>
                    <td className="col-no">{i + 1}</td>
                    <td className="col-nama">{empName(r.employee || {})}</td>
                    <td className="col-gaji">{formatRupiah(r.upah_sebulan)}</td>
                    <td className="col-tunj">{formatRupiah(r.jht_perusahaan)}</td>
                    <td className="col-tunj">{formatRupiah(r.jkk_jkm_perusahaan)}</td>
                    <td className="col-tunj">{formatRupiah(r.jp_perusahaan)}</td>
                    <td className="col-tunj">{formatRupiah(r.jpk_perusahaan)}</td>
                    <td className="col-bruto">{formatRupiah(r.total_tunjangan)}</td>
                    <td className="col-tunj">{formatRupiah(r.jp_pegawai)}</td>
                    <td className="col-tunj">{formatRupiah(r.jht_pegawai)}</td>
                    <td className="col-thp">{formatRupiah(r.total_iuran)}</td>
                    <td className="col-status">
                      <ApprovalStatus model="bpjs" id={r.id}
                        verifiedBy={r.verified_by} verifiedAt={r.verified_at}
                        approvedBy={r.approved_by} approvedAt={r.approved_at}
                        onUpdate={() => fetchData()} />
                    </td>
                    <td className="col-aksi">
                      {perm.can('canCrud') && (
                        <div className="flex gap-2" style={{ whiteSpace: 'nowrap' }}>
                          <button className="btn btn-outline btn-sm" onClick={() => openEdit(r)}>Edit</button>
                          <button className="btn btn-danger btn-sm" onClick={() => handleDelete(r)}>Hapus</button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="total-row">
                  <td className="col-no"></td>
                  <td className="col-nama" style={{ fontWeight: 700 }}>TOTAL</td>
                  <td className="col-gaji">{formatRupiah(totalOf('upah_sebulan'))}</td>
                  <td className="col-tunj">{formatRupiah(totalOf('jht_perusahaan'))}</td>
                  <td className="col-tunj">{formatRupiah(totalOf('jkk_jkm_perusahaan'))}</td>
                  <td className="col-tunj">{formatRupiah(totalOf('jp_perusahaan'))}</td>
                  <td className="col-tunj">{formatRupiah(totalOf('jpk_perusahaan'))}</td>
                  <td className="col-bruto">{formatRupiah(totalOf('total_tunjangan'))}</td>
                  <td className="col-tunj">{formatRupiah(totalOf('jp_pegawai'))}</td>
                  <td className="col-tunj">{formatRupiah(totalOf('jht_pegawai'))}</td>
                  <td className="col-thp">{formatRupiah(totalOf('total_iuran'))}</td>
                  <td className="col-status"></td>
                  <td className="col-aksi"></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 450 }}>
            <div className="modal-header"><h3>{editing ? 'Edit BPJS' : 'Tambah BPJS'}</h3></div>
            <div className="modal-body">
              <div className="form-group">
                <label>Karyawan</label>
                <div className="dropdown" style={{ width: '100%' }}>
                  <button className="dropdown-trigger" style={{ width: '100%', justifyContent: 'space-between' }} onClick={() => setShowEmp(!showEmp)}>
                    {form.employee_id ? (employees.find(e => e.id === parseInt(form.employee_id))?.user?.name || 'Terpilih') : 'Pilih Karyawan'} ▾
                  </button>
                  {showEmp && <div className="dropdown-menu" style={{ width: '100%' }}>
                    {employees.map(emp => (
                      <div key={emp.id} className="dropdown-item" onClick={() => { setForm({ ...form, employee_id: String(emp.id) }); setShowEmp(false); fetchGradeUpah(emp.id); }}>
                        {empName(emp)} ({emp.nik})
                      </div>
                    ))}
                  </div>}
                </div>
              </div>
              <div className="form-group">
                <label>Upah Sebulan (Gaji + Tunj. Jabatan)</label>
                <input className="form-input" type="number" value={form.upah_sebulan} onChange={e => setForm({ ...form, upah_sebulan: e.target.value })} />
              </div>
              <div style={{ background: 'var(--primary-light)', padding: 12, borderRadius: 8, fontSize: 12, color: 'var(--primary)' }}>
                Perhitungan otomatis menggunakan tarif dari Setting &gt; Setting BPJS.
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setShowModal(false)}>Batal</button>
              <button className="btn btn-primary" onClick={handleSave}>Simpan</button>
            </div>
          </div>
        </div>
      )}

      {snackbar && <div className="snackbar"><span>{snackbar}</span><button className="snackbar-close" onClick={() => setSnackbar(null)}>✕</button></div>}
    </div>
  );
}
