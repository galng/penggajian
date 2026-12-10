import React, { useState, useEffect, useCallback } from 'react';
import { usePermission } from '../hooks/usePermission';
import { formatRupiah } from '../utils/format';
import api from '../services/api';
import ApprovalStatus from '../components/ApprovalStatus';

const MONTHS = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const JENIS_OPTIONS = ['qardhul_hasan', 'biasa'];
const STATUS_OPTIONS = ['active', 'lunas', 'default'];

interface LoanItem {
  id: number;
  employee_id: number;
  employee?: {
    id: number;
    nik?: string;
    user?: { name?: string };
  };
  jenis_pinjaman: string;
  total_pinjaman: number;
  angsuran_perbulan: number;
  tenor: number;
  total_terbayar: number;
  keperluan: string;
  status: string;
  verified_by?: number | null;
  verified_at?: string | null;
  approved_by?: number | null;
  approved_at?: string | null;
}

interface Employee {
  id: number;
  nik: string;
  user?: { name?: string };
  grade_info?: {
    grade_code?: string;
    tier_name?: string;
    allowances?: { tunj_makan?: number };
  };
}

interface SisaLimit {
  sisa: number;
  limit: number;
}

interface FormData {
  employee_id: string;
  jenis_pinjaman: string;
  total_pinjaman: string;
  angsuran_perbulan: string;
  tenor: string;
  keperluan: string;
  status: string;
}

export default function LoanPage() {
  const { can } = usePermission();
  const d = new Date();
  const [month, setMonth] = useState<number>(d.getMonth());
  const [year, setYear] = useState<number>(d.getFullYear());
  const [data, setData] = useState<LoanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [snackbar, setSnackbar] = useState<string | null>(null);
  const [showMonth, setShowMonth] = useState(false);
  const [showYear, setShowYear] = useState(false);
  const years = Array.from({length:5}, (_,i) => year - 2 + i);

  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<LoanItem | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [showEmp, setShowEmp] = useState(false);
  const [showJenis, setShowJenis] = useState(false);
  const [showStatus, setShowStatus] = useState(false);
  const [sisaLimit, setSisaLimit] = useState<SisaLimit | null>(null);

  const defaultForm = (): FormData => ({
    employee_id: '', jenis_pinjaman: 'qardhul_hasan', total_pinjaman: '',
    angsuran_perbulan: '', tenor: '', keperluan: '', status: 'active',
  });
  const [form, setForm] = useState<FormData>(defaultForm());

  const periode = `${year}-${String(month+1).padStart(2,'0')}`;

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/loans', { params: { per_page: 100 } });
      setData(res.data.data?.data || res.data.data || []);
    } catch { setSnackbar('Gagal memuat data pinjaman'); }
    finally { setLoading(false); }
  }, []);

  const fetchEmployees = useCallback(async () => {
    try {
      const res = await api.get('/employees', { params: { per_page: 200 } });
      setEmployees(res.data.data?.data || res.data.data || []);
    } catch {}
  }, []);

  const fetchSisaLimit = useCallback(async (empId: number) => {
    if (!empId) { setSisaLimit(null); return; }
    try {
      const res = await api.get(`/loans/sisa-limit/${empId}`);
      setSisaLimit(res.data.data);
    } catch { setSisaLimit(null); }
  }, []);

  useEffect(() => { fetchEmployees(); fetchData(); }, [fetchData, fetchEmployees]);

  const empName = (e: { user?: { name?: string }; nik?: string; id?: number }) => e?.user?.name || e?.nik || `#${e?.id}`;

  const openAdd = () => { setEditing(null); setForm(defaultForm()); setSisaLimit(null); setShowModal(true); };
  const openEdit = (item: LoanItem) => {
    setEditing(item);
    setForm({
      employee_id: String(item.employee_id),
      jenis_pinjaman: item.jenis_pinjaman || 'qardhul_hasan',
      total_pinjaman: String(item.total_pinjaman || ''),
      angsuran_perbulan: String(item.angsuran_perbulan || ''),
      tenor: String(item.tenor || ''),
      keperluan: item.keperluan || '',
      status: item.status || 'active',
    });
    fetchSisaLimit(item.employee_id);
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.employee_id) { setSnackbar('Pilih karyawan'); return; }
    if (!form.total_pinjaman) { setSnackbar('Isi jumlah pinjaman'); return; }
    const toNum = (v: string) => parseFloat(v)||0;
    const payload = {
      employee_id: parseInt(form.employee_id),
      jenis_pinjaman: form.jenis_pinjaman,
      total_pinjaman: toNum(form.total_pinjaman),
      angsuran_perbulan: toNum(form.angsuran_perbulan),
      tenor: parseInt(form.tenor)||0,
      keperluan: form.keperluan,
      status: form.status,
    };
    try {
      if (editing) await api.put(`/loans/${editing.id}`, payload);
      else await api.post('/loans', payload);
      setSnackbar(editing ? 'Data pinjaman diperbarui' : 'Pinjaman baru ditambahkan');
      setShowModal(false); fetchData();
    } catch (err: unknown) { setSnackbar((err as { response?: { data?: { message?: string } }; message?: string }).response?.data?.message || (err as { message?: string }).message || 'Gagal menyimpan'); }
  };

  const handleDelete = async (item: LoanItem) => {
    if (!window.confirm(`Hapus pinjaman ${empName(item.employee || {})} Rp ${(item.total_pinjaman||0).toLocaleString('id-ID')}?`)) return;
    try { await api.delete(`/loans/${item.id}`); setSnackbar('Data dihapus'); fetchData(); }
    catch { setSnackbar('Gagal menghapus'); }
  };

  const statusBadge = (s: string) => {
    if (s === 'active') return <span className="badge badge-green">Aktif</span>;
    if (s === 'lunas') return <span className="badge badge-blue">Lunas</span>;
    return <span className="badge badge-red">Default</span>;
  };

  const jenisLabel = (j: string) => j === 'qardhul_hasan' ? 'Qardhul Hasan' : j === 'biasa' ? 'Reguler' : j;

  return (
    <div>
      <div className="page-header">
        <h2>Pinjaman</h2>
        <div className="flex gap-2">
          {can('canCrud') && <button className="btn btn-primary" onClick={openAdd}>+ Tambah Pinjaman</button>}
        </div>
      </div>
      <div className="page-body">
        <div className="filter-bar">
          <div className="dropdown">
            <button className="dropdown-trigger" onClick={() => setShowMonth(!showMonth)}>{MONTHS[month]} ▾</button>
            {showMonth && <div className="dropdown-menu">
              {MONTHS.map((m,i) => (<div key={i} className="dropdown-item" onClick={() => { setMonth(i); setShowMonth(false); }}>{m}</div>))}
            </div>}
          </div>
          <div className="dropdown">
            <button className="dropdown-trigger" onClick={() => setShowYear(!showYear)}>{year} ▾</button>
            {showYear && <div className="dropdown-menu">
              {years.map(y => (<div key={y} className="dropdown-item" onClick={() => { setYear(y); setShowYear(false); }}>{y}</div>))}
            </div>}
          </div>
        </div>

        {loading ? <div className="loading-wrap"><div className="spinner" /><p>Memuat data...</p></div> : (
          data.length === 0 ? (
            <div className="empty-state"><h4>Belum ada data pinjaman</h4><p>Tekan + Tambah Pinjaman untuk menambah</p></div>
          ) : (
            <div className="table-wrap">
              <table className="salary-table">
                <thead>
                  <tr>
                    <th>No</th>
                    <th>Karyawan</th>
                    <th>Jenis</th>
                    <th>Jumlah Pinjaman</th>
                    <th>Angsuran/Bulan</th>
                    <th>Tenor</th>
                    <th>Terbayar</th>
                    <th>Sisa</th>
                    <th>Status</th>
                    <th>Approval</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((item, i) => {
                    const e = item.employee || {};
                    const sisa = (item.total_pinjaman || 0) - (item.total_terbayar || 0);
                    return (
                      <tr key={item.id}>
                        <td>{i + 1}</td>
                        <td className="font-semibold">{empName(e)}</td>
                        <td><span className={`badge ${item.jenis_pinjaman === 'qardhul_hasan' ? 'badge-blue' : 'badge-orange'}`}>{jenisLabel(item.jenis_pinjaman)}</span></td>
                        <td>{formatRupiah(item.total_pinjaman)}</td>
                        <td>{formatRupiah(item.angsuran_perbulan)}</td>
                        <td>{item.tenor || 0} bln</td>
                        <td>{formatRupiah(item.total_terbayar || 0)}</td>
                        <td className={sisa > 0 ? 'text-danger' : ''}>{formatRupiah(Math.max(0, sisa))}</td>
                        <td>{statusBadge(item.status)}</td>
                        <td>
                          <ApprovalStatus
                            model="loan"
                            id={item.id}
                            verifiedBy={item.verified_by}
                            verifiedAt={item.verified_at}
                            approvedBy={item.approved_by}
                            approvedAt={item.approved_at}
                            onUpdate={() => fetchData()}
                          />
                        </td>
                        <td>
                          <div className="flex gap-2">
                            {can('canCrud') && <button className="btn btn-outline btn-sm" onClick={() => openEdit(item)}>Edit</button>}
                            {can('canDelete') && <button className="btn btn-danger btn-sm" onClick={() => handleDelete(item)}>Hapus</button>}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{maxWidth:550}}>
            <div className="modal-header"><h3>{editing ? 'Edit Pinjaman' : 'Tambah Pinjaman'}</h3></div>
            <div className="modal-body">
              <div className="form-group">
                <label>Karyawan</label>
                <div className="dropdown" style={{width:'100%'}}>
                  <button className="dropdown-trigger" style={{width:'100%',justifyContent:'space-between'}}
                    onClick={() => setShowEmp(!showEmp)}>
                    {form.employee_id ? (employees.find(e => e.id === parseInt(form.employee_id))?.user?.name || 'Terpilih') : 'Pilih Karyawan'} ▾
                  </button>
                  {showEmp && <div className="dropdown-menu" style={{width:'100%',maxHeight:200,overflowY:'auto'}}>
                    {employees.map(emp => (
                      <div key={emp.id} className="dropdown-item" onClick={() => { setForm({...form, employee_id: String(emp.id)}); setShowEmp(false); fetchSisaLimit(emp.id); }}>{empName(emp)} ({emp.nik})</div>
                    ))}
                  </div>}
                </div>
                {sisaLimit && (
                  <div style={{marginTop:6,fontSize:12,color:'var(--gray-600)'}}>
                    Sisa limit: <strong>{formatRupiah(sisaLimit.sisa)}</strong>
                    {sisaLimit.limit > 0 && (
                      <span> (Max: {formatRupiah(sisaLimit.limit)})</span>
                    )}
                    {form.employee_id && sisaLimit.limit > 0 && (
                      <div style={{marginTop:4,fontStyle:'italic',fontSize:11}}>
                        Limit berdasarkan grade/position pegawai
                      </div>
                    )}
                  </div>
                )}
                {form.employee_id && (() => {
                  const emp = employees.find(e => e.id === parseInt(form.employee_id));
                  const grade = emp?.grade_info;
                  return grade?.grade_code ? (
                    <div style={{marginTop:4,fontSize:11,color:'var(--gray-500)'}}>
                      Grade: {grade.grade_code}{grade.tier_name ? ` - ${grade.tier_name}` : ''}
                    </div>
                  ) : null;
                })()}
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Jenis Pinjaman</label>
                  <div className="dropdown" style={{width:'100%'}}>
                    <button className="dropdown-trigger" style={{width:'100%',justifyContent:'space-between'}}
                      onClick={() => setShowJenis(!showJenis)}>{jenisLabel(form.jenis_pinjaman)} ▾</button>
                    {showJenis && <div className="dropdown-menu" style={{width:'100%'}}>
                      {JENIS_OPTIONS.map(j => (<div key={j} className="dropdown-item" onClick={() => { setForm({...form, jenis_pinjaman: j}); setShowJenis(false); }}>{jenisLabel(j)}</div>))}
                    </div>}
                  </div>
                </div>
                <div className="form-group">
                  <label>Status</label>
                  <div className="dropdown" style={{width:'100%'}}>
                    <button className="dropdown-trigger" style={{width:'100%',justifyContent:'space-between'}}
                      onClick={() => setShowStatus(!showStatus)}>{form.status} ▾</button>
                    {showStatus && <div className="dropdown-menu" style={{width:'100%'}}>
                      {STATUS_OPTIONS.map(s => (<div key={s} className="dropdown-item" onClick={() => { setForm({...form, status: s}); setShowStatus(false); }}>{s}</div>))}
                    </div>}
                  </div>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Jumlah Pinjaman</label><input className="form-input" type="number" min="0" value={form.total_pinjaman} onChange={e => setForm({...form, total_pinjaman: e.target.value})} /></div>
                <div className="form-group"><label>Angsuran per Bulan</label><input className="form-input" type="number" min="0" value={form.angsuran_perbulan} onChange={e => setForm({...form, angsuran_perbulan: e.target.value})} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Tenor (bulan)</label><input className="form-input" type="number" min="0" value={form.tenor} onChange={e => setForm({...form, tenor: e.target.value})} /></div>
                <div className="form-group"><label>Keperluan</label><input className="form-input" value={form.keperluan} onChange={e => setForm({...form, keperluan: e.target.value})} placeholder="Tujuan pinjaman" /></div>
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
