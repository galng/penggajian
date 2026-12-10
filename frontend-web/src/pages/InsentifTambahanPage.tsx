import { useState, useEffect, useCallback } from 'react';
import { usePermission } from '../hooks/usePermission';
import { formatRupiah } from '../utils/format';
import api from '../services/api';
import ApprovalStatus from '../components/ApprovalStatus';

const MONTHS = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const JENIS_OPTIONS = [
  { value: 'bonus', label: 'Bonus' },
  { value: 'reward', label: 'Reward' },
  { value: 'thr', label: 'THR' },
  { value: 'khusus', label: 'Khusus' },
];

interface Employee {
  id: number;
  nik: string;
  user?: { name: string };
}

interface InsentifItem {
  id: number;
  employee_id: number;
  jenis: string;
  jumlah: number;
  keterangan: string | null;
  employee?: Employee;
  verified_by?: number | null;
  verified_at?: string | null;
  approved_by?: number | null;
  approved_at?: string | null;
}

export default function InsentifTambahanPage() {
  const { can } = usePermission();
  const d = new Date();
  const [month, setMonth] = useState<number>(d.getMonth());
  const [year, setYear] = useState<number>(d.getFullYear());
  const [data, setData] = useState<InsentifItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [snackbar, setSnackbar] = useState<string | null>(null);
  const [showModal, setShowModal] = useState<boolean>(false);
  const [editing, setEditing] = useState<InsentifItem | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [form, setForm] = useState<{ employee_id: string; jenis: string; jumlah: string; keterangan: string }>({ employee_id: '', jenis: 'bonus', jumlah: '', keterangan: '' });
  const [showMonth, setShowMonth] = useState<boolean>(false);
  const [showYear, setShowYear] = useState<boolean>(false);
  const [showEmp, setShowEmp] = useState<boolean>(false);
  const years = Array.from({length:5}, (_,i) => year - 2 + i);

  const periode = `${year}-${String(month+1).padStart(2,'0')}`;

  const empName = (e: Employee | undefined | null) => {
    if (!e) return '-';
    return e.user?.name || e.nik || `#${e.id}`;
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [insRes, empRes] = await Promise.all([
        api.get('/insentif-tambahan', { params: { periode, per_page: 500 } }),
        api.get('/employees', { params: { is_active: 1, per_page: 200 } }),
      ]);
      setData(insRes.data.data?.data || insRes.data.data || []);
      setEmployees(empRes.data.data?.data || empRes.data.data || []);
    } catch { setSnackbar('Gagal memuat data'); }
    finally { setLoading(false); }
  }, [periode]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const openAdd = () => {
    setEditing(null);
    setForm({ employee_id: '', jenis: 'bonus', jumlah: '', keterangan: '' });
    setShowModal(true);
  };

  const openEdit = (item: InsentifItem) => {
    setEditing(item);
    setForm({
      employee_id: String(item.employee_id),
      jenis: item.jenis || 'bonus',
      jumlah: String(item.jumlah || ''),
      keterangan: item.keterangan || '',
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.employee_id) { setSnackbar('Pilih karyawan'); return; }
    if (!form.jumlah) { setSnackbar('Jumlah harus diisi'); return; }
    const payload = {
      employee_id: parseInt(form.employee_id),
      periode,
      jenis: form.jenis,
      jumlah: parseFloat(form.jumlah) || 0,
      keterangan: form.keterangan || null,
    };
    try {
      if (editing) await api.put(`/insentif-tambahan/${editing.id}`, payload);
      else await api.post('/insentif-tambahan', payload);
      setSnackbar(editing ? 'Data diperbarui' : 'Data ditambahkan');
      setShowModal(false);
      fetchData();
    } catch (err: unknown) { setSnackbar((err as Error).message || 'Gagal menyimpan'); }
  };

  const handleDelete = async (item: InsentifItem) => {
    if (!window.confirm('Hapus data insentif tambahan ini?')) return;
    try { await api.delete(`/insentif-tambahan/${item.id}`); setSnackbar('Data dihapus'); fetchData(); } catch { setSnackbar('Gagal menghapus'); }
  };

  const getJenisBadge = (jenis: string): React.CSSProperties => {
    const colors: Record<string, string> = { bonus: '#4CAF50', reward: '#FF9800', thr: '#2196F3', khusus: '#9C27B0' };
    return { background: colors[jenis] || '#999', color: '#fff', padding: '2px 8px', borderRadius: 12, fontSize: 11, fontWeight: 600 };
  };

  return (
    <div>
      <div className="page-header">
        <h2>Insentif Tambahan</h2>
        {can('canCrud') && <button className="btn btn-primary" onClick={openAdd}>+ Tambah Insentif Tambahan</button>}
      </div>
      <div className="page-body">
        <div className="filter-bar">
          <div className="dropdown">
            <button className="dropdown-trigger" onClick={() => setShowMonth(!showMonth)}>{MONTHS[month]} ▾</button>
            {showMonth && <div className="dropdown-menu">{MONTHS.map((m,i) => (<div key={i} className="dropdown-item" onClick={() => { setMonth(i); setShowMonth(false); }}>{m}</div>))}</div>}
          </div>
          <div className="dropdown">
            <button className="dropdown-trigger" onClick={() => setShowYear(!showYear)}>{year} ▾</button>
            {showYear && <div className="dropdown-menu">{years.map(y => (<div key={y} className="dropdown-item" onClick={() => { setYear(y); setShowYear(false); }}>{y}</div>))}</div>}
          </div>
        </div>

        {loading ? <div className="loading-wrap"><div className="spinner" /><p>Sedang Memuat data...</p></div> : data.length === 0 ? (
          <div className="empty-state"><h4>Belum ada data insentif tambahan</h4><p>Tekan + Tambah Insentif Tambahan untuk menambah</p></div>
        ) : (
          <div className="table-wrap">
            <table className="salary-table">
              <thead>
                <tr className="sub-header-row">
                  <th>NO</th>
                  <th>Karyawan</th>
                  <th>Jenis</th>
                  <th>Jumlah</th>
                  <th>Keterangan</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {data.map((r, i) => {
                  const e: Employee | undefined = r.employee;
                  return (
                    <tr key={r.id}>
                      <td>{i + 1}</td>
                      <td className="font-semibold">{empName(e)}</td>
                      <td><span style={getJenisBadge(r.jenis)}>{r.jenis.toUpperCase()}</span></td>
                      <td className="font-bold" style={{color:'var(--primary)'}}>{formatRupiah(r.jumlah)}</td>
                      <td className="text-sm text-muted">{r.keterangan || '-'}</td>
                      <td>
                        <ApprovalStatus
                          model="insentif_tambahan"
                          id={r.id}
                          verifiedBy={r.verified_by}
                          verifiedAt={r.verified_at}
                          approvedBy={r.approved_by}
                          approvedAt={r.approved_at}
                          onUpdate={() => fetchData()}
                        />
                      </td>
                      <td>
                        <div className="flex gap-2">
                          {can('canCrud') && <button className="btn btn-outline btn-sm" onClick={() => openEdit(r)}>Edit</button>}
                          {can('canDelete') && <button className="btn btn-danger btn-sm" onClick={() => handleDelete(r)}>Hps</button>}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="total-row">
                  <td></td>
                  <td className="font-bold">TOTAL</td>
                  <td></td>
                  <td className="font-bold" style={{color:'var(--primary)'}}>{formatRupiah(data.reduce((s, i) => s + Number(i.jumlah), 0))}</td>
                  <td></td>
                  <td></td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{maxWidth:500}}>
            <div className="modal-header"><h3>{editing ? 'Edit Insentif Tambahan' : 'Tambah Insentif Tambahan'}</h3></div>
            <div className="modal-body">
              <div className="form-group">
                <label>Karyawan</label>
                <div className="dropdown" style={{width:'100%'}}>
                  <button className="dropdown-trigger" style={{width:'100%',justifyContent:'space-between'}} onClick={() => setShowEmp(!showEmp)}>
                    {form.employee_id ? (employees.find(e => e.id === parseInt(form.employee_id))?.user?.name || 'Terpilih') : 'Pilih Karyawan'} ▾
                  </button>
                  {showEmp && <div className="dropdown-menu" style={{width:'100%'}}>
                    {employees.map(emp => (<div key={emp.id} className="dropdown-item" onClick={() => { setForm({...form, employee_id: String(emp.id)}); setShowEmp(false); }}>{empName(emp)} ({emp.nik})</div>))}
                  </div>}
                </div>
              </div>
              <div className="form-group">
                <label>Jenis</label>
                <select className="form-select" value={form.jenis} onChange={e => setForm({...form, jenis: e.target.value})}>
                  {JENIS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Jumlah (Rp)</label>
                <input className="form-input" type="number" value={form.jumlah} onChange={e => setForm({...form, jumlah: e.target.value})} />
              </div>
              <div className="form-group">
                <label>Keterangan</label>
                <textarea className="form-textarea" value={form.keterangan} onChange={e => setForm({...form, keterangan: e.target.value})} rows={2} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setShowModal(false)}>Batal</button>
              <button className="btn btn-primary" onClick={handleSave}>{editing ? 'Update' : 'Simpan'}</button>
            </div>
          </div>
        </div>
      )}

      {snackbar && <div className="snackbar"><span>{snackbar}</span><button className="snackbar-close" onClick={() => setSnackbar(null)}>✕</button></div>}
    </div>
  );
}
