import React, { useState, useEffect, useCallback } from 'react';
import { usePermission } from '../hooks/usePermission';
import { formatRupiah } from '../utils/format';
import api from '../services/api';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import { applyPlugin } from 'jspdf-autotable';
import ApprovalStatus from '../components/ApprovalStatus';
import InsentifDepositoSettingsSection from '../components/setting-insentif-deposito/InsentifDepositoSettingsSection';
applyPlugin(jsPDF);

const MONTHS = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];

interface Employee {
  id: number;
  user?: { id: number; name?: string; email?: string };
  nik?: string;
  grade_info?: {
    grade_code?: string;
    tier_name?: string;
    allowances?: { tunj_insentif?: number };
  };
}

interface IncentiveItem {
  id: number;
  employee_id: number;
  employee?: Employee;
  nama_nasabah?: string;
  nominal_depo: number;
  persentase_rate: number;
  tenor?: string;
  kelompok?: string;
  supervisor?: string;
  keterangan?: string;
  insentif_diterima?: number;
  verified_by?: number | null;
  verified_at?: string | null;
  approved_by?: number | null;
  approved_at?: string | null;
}

interface IncentiveForm {
  employee_id: string;
  nama_nasabah: string;
  nominal_depo: string;
  persentase_rate: string;
  tenor: string;
  kelompok: string;
  supervisor: string;
  keterangan: string;
}

interface DepositoSetting {
  rate_default: number;
  rate_min: number;
  rate_max: number;
  pembagi_per_tahun: number;
}

const defaultForm = (): IncentiveForm => ({
  employee_id: '', nama_nasabah: '', nominal_depo: '', persentase_rate: '',
  tenor: '12 bulan', kelompok: '', supervisor: '', keterangan: '',
});

interface GroupData {
  employee: Employee;
  items: IncentiveItem[];
}

export default function IncentivePage() {
  const { can, roleLabel } = usePermission();
  const d = new Date();
  const [month, setMonth] = useState<number>(d.getMonth());
  const [year, setYear] = useState<number>(d.getFullYear());
  const [data, setData] = useState<IncentiveItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [snackbar, setSnackbar] = useState<string | null>(null);
  const [showModal, setShowModal] = useState<boolean>(false);
  const [editing, setEditing] = useState<IncentiveItem | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [form, setForm] = useState<IncentiveForm>(defaultForm());
  const [showMonth, setShowMonth] = useState<boolean>(false);
  const [showYear, setShowYear] = useState<boolean>(false);
  const [showEmp, setShowEmp] = useState<boolean>(false);
  const [showKelompok, setShowKelompok] = useState<boolean>(false);
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [depositoSetting, setDepositoSetting] = useState<DepositoSetting>({ rate_default: 2, rate_min: 0, rate_max: 10, pembagi_per_tahun: 12 });
  const years: number[] = Array.from({length:5}, (_,i) => year - 2 + i);

  const periode = `${year}-${String(month+1).padStart(2,'0')}`;
  const title = `PERHITUNGAN INSENTIF DANA PIHAK KETIGA BULAN ${MONTHS[month].toUpperCase()} ${year}`;

  const empName = (e: Employee | Record<string, unknown>): string => (e as { user?: { name?: string } })?.user?.name || (e as { nik?: string })?.nik || `#${(e as { id?: number })?.id}`;

  const KELOMPOK_OPTIONS = ['Yeyen', 'Ali', 'Prima', 'Gita', 'Levi A', 'Agus H', 'Evi Ansori', 'Nanda', 'Tarisa', 'Dian', 'Tiara', 'Balqis', 'Hendra', 'Ranti', 'Yazid', 'Syahril', 'Tatang', 'Sugar Pranadi', 'Lainnya'];

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [insRes, empRes, setRes] = await Promise.all([
        api.get('/incentives', { params: { periode, per_page: 500 } }),
        api.get('/employees', { params: { is_active: 1, per_page: 200 } }),
        api.get('/insentif-deposito-settings'),
      ]);
      setData(insRes.data.data?.data || insRes.data.data || []);
      setEmployees(empRes.data.data?.data || empRes.data.data || []);
      const sett = (setRes.data.data || [])[0];
      if (sett) {
        setDepositoSetting({
          rate_default: parseFloat(String(sett.rate_default)) || 2,
          rate_min: parseFloat(String(sett.rate_min)) || 0,
          rate_max: parseFloat(String(sett.rate_max)) || 10,
          pembagi_per_tahun: parseFloat(String(sett.pembagi_per_tahun)) || 12,
        });
      } else {
        setDepositoSetting({ rate_default: 2, rate_min: 0, rate_max: 10, pembagi_per_tahun: 12 });
      }
    } catch { setSnackbar('Gagal memuat data'); }
    finally { setLoading(false); }
  }, [periode]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const parseTenorMonths = (tenor: string): number => {
    if (!tenor) return 12;
    const m = parseInt(tenor);
    return m > 0 ? m : 12;
  };

  const calcInsentif = (nominal: string, rate: string): number => {
    const pembagi = depositoSetting.pembagi_per_tahun || 12;
    return (parseFloat(nominal) || 0) * (parseFloat(rate) || 0) / 100 / pembagi;
  };

  const groupedData: Record<string, GroupData> = {};
  data.forEach(item => {
    const empId = item.employee_id;
    if (!groupedData[empId]) groupedData[empId] = { employee: item.employee || {} as Employee, items: [] };
    groupedData[empId].items.push(item);
  });

  const sortedGroups = Object.entries(groupedData).sort((a, b) => {
    const nameA = empName(a[1].employee || {}).toLowerCase();
    const nameB = empName(b[1].employee || {}).toLowerCase();
    return nameA.localeCompare(nameB);
  });

  const openAdd = () => {
    setEditing(null);
    const f = defaultForm();
    f.persentase_rate = String(depositoSetting.rate_default || 2);
    setForm(f);
    setShowModal(true);
  };

  const openEdit = (item: IncentiveItem) => {
    setEditing(item);
    setForm({
      employee_id: String(item.employee_id),
      nama_nasabah: item.nama_nasabah || '',
      nominal_depo: String(item.nominal_depo || ''),
      persentase_rate: String(item.persentase_rate || ''),
      tenor: item.tenor || '12 bulan',
      kelompok: item.kelompok || '',
      supervisor: item.supervisor || '',
      keterangan: item.keterangan || '',
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.employee_id || !form.nama_nasabah || !form.nominal_depo || !form.persentase_rate) {
      setSnackbar('Lengkapi data (karyawan, nama nasabah, nominal, %)'); return;
    }
    const rate = parseFloat(form.persentase_rate) || 0;
    if (rate < depositoSetting.rate_min || rate > depositoSetting.rate_max) {
      setSnackbar(`Rate harus antara ${depositoSetting.rate_min}% dan ${depositoSetting.rate_max}% (sesuai setting)`); return;
    }
    const payload: Record<string, unknown> = {
      employee_id: parseInt(form.employee_id),
      periode,
      nama_nasabah: form.nama_nasabah,
      nominal_depo: parseFloat(form.nominal_depo) || 0,
      persentase_rate: rate,
      tenor: form.tenor || null,
      kelompok: form.kelompok || null,
      supervisor: form.supervisor || null,
      keterangan: form.keterangan || null,
    };
    try {
      if (editing) await api.put(`/incentives/${editing.id}`, payload);
      else await api.post('/incentives', payload);
      setSnackbar(editing ? 'Data diperbarui' : 'Data ditambahkan');
      setShowModal(false);
      fetchData();
    } catch (err: unknown) { setSnackbar(err instanceof Error ? err.message : 'Gagal menyimpan'); }
  };

  const handleDelete = async (item: IncentiveItem) => {
    if (!window.confirm(`Hapus data nasabah ${item.nama_nasabah}?`)) return;
    try { await api.delete(`/incentives/${item.id}`); setSnackbar('Data dihapus'); fetchData(); } catch { setSnackbar('Gagal menghapus'); }
  };

  const exportPDF = () => {
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const pageW = doc.internal.pageSize.getWidth();
    let y = 10;

    doc.setFontSize(10);
    doc.text('PT. BPRS MITRA AGRO USAHA', pageW / 2, y, { align: 'center' as const });
    y += 6;
    doc.setFontSize(9);
    doc.text(title, pageW / 2, y, { align: 'center' as const });
    y += 6;

    sortedGroups.forEach(([empId, group]) => {
      const empNameStr = empName(group.employee || {});
      const groupNominals = group.items.reduce((s, i) => s + (parseFloat(String(i.nominal_depo)) || 0), 0);
      const groupInsentifs = group.items.reduce((s, i) => s + (parseFloat(String(i.insentif_diterima)) || 0), 0);

      doc.setFontSize(8);
      doc.setFont('helvetica', 'bold');
      doc.text(`${empNameStr.toUpperCase()}`, 10, y);
      y += 4;

      doc.autoTable({
        startY: y,
        head: [['No', 'Nama Nasabah', 'Nominal', '%', 'Insentif', 'Keterangan']],
        body: group.items.map((item, idx) => [
          idx + 1,
          item.nama_nasabah || '-',
          parseFloat(String(item.nominal_depo || 0)).toLocaleString('id-ID'),
          item.persentase_rate,
          parseFloat(String(item.insentif_diterima || 0)).toLocaleString('id-ID'),
          [item.tenor, item.kelompok].filter(Boolean).join(' ') || '-',
        ]),
        styles: { fontSize: 7, cellPadding: 1 },
        columnStyles: {
          0: { cellWidth: 6, halign: 'center' },
          1: { cellWidth: 55 },
          2: { cellWidth: 30, halign: 'right' },
          3: { cellWidth: 10, halign: 'center' },
          4: { cellWidth: 25, halign: 'right' },
          5: { cellWidth: 30 },
        },
        headStyles: { fontSize: 7, fillColor: [13, 71, 161], textColor: 255 },
        margin: { left: 10, right: 10 },
        tableWidth: pageW - 20,
      });

      y = doc.lastAutoTable.finalY + 2;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.text(`Total: ${groupNominals.toLocaleString('id-ID')}`, 10, y);
      doc.text(`${groupInsentifs.toLocaleString('id-ID')}`, pageW - 10, y, { align: 'right' as const });
      y += 6;

      if (y > 250) { doc.addPage(); y = 10; }
    });

    if (y > 230) { doc.addPage(); y = 10; }
    y += 4;
    const today = new Date().toLocaleDateString('id-ID', { day: 'numeric' as const, month: 'long' as const, year: 'numeric' as const });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(`Bandar Lampung, ${today}`, pageW / 2, y, { align: 'center' as const });
    y += 4;
    doc.text('PT. BPRS MITRA AGRO USAHA', pageW / 2, y, { align: 'center' as const });
    y += 12;
    doc.setFont('helvetica', 'bold');
    doc.text('Mat Amin', pageW / 2, y, { align: 'center' as const });
    y += 4;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.text('Direktur Utama', pageW / 2, y, { align: 'center' as const });

    doc.save(`Insentif_Dana_Pihak_Ketiga_${periode}.pdf`);
    setSnackbar('PDF berhasil diunduh');
  };

  const exportExcel = () => {
    const rows: Record<string, unknown>[] = [];
    sortedGroups.forEach(([empId, group]) => {
      rows.push({ NO: '', NAMA: empName(group.employee || {}).toUpperCase(), NOMINAL: '', PERSEN: '', INSENTIF: '', KETERANGAN: '' });
      group.items.forEach((item, idx) => {
        rows.push({
          NO: idx + 1,
          NAMA: item.nama_nasabah || '-',
          NOMINAL: parseFloat(String(item.nominal_depo || 0)),
          PERSEN: item.persentase_rate,
          INSENTIF: parseFloat(String(item.insentif_diterima || 0)),
          KETERANGAN: [item.tenor, item.kelompok].filter(Boolean).join(' '),
        });
      });
      rows.push({
        NO: '', NAMA: 'TOTAL',
        NOMINAL: group.items.reduce((s, i) => s + (parseFloat(String(i.nominal_depo)) || 0), 0),
        PERSEN: '',
        INSENTIF: group.items.reduce((s, i) => s + (parseFloat(String(i.insentif_diterima)) || 0), 0),
        KETERANGAN: '',
      });
      rows.push({ NO: '', NAMA: '', NOMINAL: '', PERSEN: '', INSENTIF: '', KETERANGAN: '' });
    });

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, 'Insentif');
    XLSX.writeFile(wb, `Insentif_Dana_Pihak_Ketiga_${periode}.xlsx`);
    setSnackbar('Excel berhasil diunduh');
  };

  const handlePrint = () => window.print();

  const grandTotalNominal = data.reduce((s, i) => s + (parseFloat(String(i.nominal_depo)) || 0), 0);
  const grandTotalInsentif = data.reduce((s, i) => s + (parseFloat(String(i.insentif_diterima)) || 0), 0);

  return (
    <div>
      <div className="page-header">
        <div className="flex gap-4" style={{alignItems:'center'}}>
          <h2>Insentif Dana Pihak Ketiga</h2>
          <span className="badge badge-blue">{roleLabel}</span>
        </div>
        <div className="flex gap-2">
          {showSettings ? (
            <button className="btn btn-outline btn-sm" onClick={() => setShowSettings(false)}>← Kembali ke Daftar</button>
          ) : (
            <>
              <button className="btn btn-outline btn-sm" onClick={() => setShowSettings(true)}>⚙ Setting Insentif Deposito</button>
              <button className="btn btn-outline btn-sm" onClick={exportPDF}>PDF</button>
              <button className="btn btn-outline btn-sm" onClick={exportExcel}>Excel</button>
              <button className="btn btn-outline btn-sm" onClick={handlePrint}>Print</button>
              {can('canCrud') && <button className="btn btn-primary btn-sm" onClick={openAdd}>+ Tambah</button>}
            </>
          )}
        </div>
      </div>
      <div className="page-body">
        {showSettings ? (
          <InsentifDepositoSettingsSection onChanged={fetchData} />
        ) : (
        <>
        <div className="filter-bar">
          <div className="dropdown">
            <button className="dropdown-trigger" onClick={() => setShowMonth(!showMonth)}>{MONTHS[month]} ▾</button>
            {showMonth && <div className="dropdown-menu">{MONTHS.map((m,i) => (<div key={i} className="dropdown-item" onClick={() => { setMonth(i); setShowMonth(false); }}>{m}</div>))}</div>}
          </div>
          <div className="dropdown">
            <button className="dropdown-trigger" onClick={() => setShowYear(!showYear)}>{year} ▾</button>
            {showYear && <div className="dropdown-menu">{years.map(y => (<div key={y} className="dropdown-item" onClick={() => { setYear(y); setShowYear(false); }}>{y}</div>))}</div>}
          </div>
          <span className="text-sm text-muted">{data.length} nasabah</span>
        </div>

        {loading ? (
          <div className="loading-wrap"><div className="spinner" /><p>Memuat data...</p></div>
        ) : data.length === 0 ? (
          <div className="empty-state"><h4>Belum ada data insentif</h4><p>Tekan + Tambah untuk menambah data nasabah</p></div>
        ) : (
          <div className="table-wrap">
            <table className="salary-table" id="incentive-print-area">
              <thead>
                <tr className="sub-header-row">
                  <th className="col-no">NO</th>
                  <th className="col-nama">Nama Nasabah</th>
                  <th className="col-bruto">Nominal</th>
                  <th className="col-tunj" style={{width:50}}>%</th>
                  <th className="col-thp">Insentif</th>
                  <th style={{width:120}}>Keterangan</th>
                  <th className="col-status">Status</th>
                  <th className="col-aksi" style={{width:80}}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {sortedGroups.map(([empId, group]) => {
                  const empNameStr = empName(group.employee || {});
                  const groupNominal = group.items.reduce((s, i) => s + (parseFloat(String(i.nominal_depo)) || 0), 0);
                  const groupInsentif = group.items.reduce((s, i) => s + (parseFloat(String(i.insentif_diterima)) || 0), 0);
                  return (
                    <React.Fragment key={empId}>
                      <tr className="group-header-row" style={{background:'var(--gray-100)'}}>
                        <td colSpan={8} style={{padding:'6px 12px',fontWeight:700,fontSize:13}}>
                          {empNameStr.toUpperCase()}
                          <span className="text-muted" style={{fontWeight:400,fontSize:11,marginLeft:12}}>
                            Total Nominal: {formatRupiah(groupNominal)} | Insentif: {formatRupiah(groupInsentif)}
                          </span>
                        </td>
                      </tr>
                      {group.items.map((item, idx) => (
                        <tr key={item.id}>
                          <td className="col-no">{idx + 1}</td>
                          <td className="col-nama" style={{fontWeight:500}}>{item.nama_nasabah || '-'}</td>
                          <td className="col-bruto">{formatRupiah(item.nominal_depo)}</td>
                          <td style={{textAlign:'center'}}>{item.persentase_rate}%</td>
                          <td className="col-thp" style={{color:'var(--primary)',fontWeight:700}}>{formatRupiah(item.insentif_diterima)}</td>
                          <td className="text-sm text-muted">
                            {[item.tenor, item.kelompok].filter(Boolean).join(' ')}
                          </td>
                          <td className="col-status">
                            <ApprovalStatus
                              model="incentive_deposito"
                              id={item.id}
                              verifiedBy={item.verified_by}
                              verifiedAt={item.verified_at}
                              approvedBy={item.approved_by}
                              approvedAt={item.approved_at}
                              onUpdate={() => fetchData()}
                            />
                          </td>
                          <td style={{textAlign:'center'}}>
                            <div className="flex gap-1" style={{justifyContent:'center'}}>
                              {can('canCrud') && <button className="btn btn-outline btn-sm" onClick={() => openEdit(item)} style={{padding:'1px 6px',fontSize:10}}>E</button>}
                              {can('canDelete') && <button className="btn btn-danger btn-sm" onClick={() => handleDelete(item)} style={{padding:'1px 6px',fontSize:10}}>H</button>}
                            </div>
                          </td>
                        </tr>
                      ))}
                      <tr className="total-row" style={{background:'var(--primary-light)'}}>
                        <td></td>
                        <td className="font-bold">Subtotal</td>
                        <td className="font-bold">{formatRupiah(groupNominal)}</td>
                        <td></td>
                        <td className="font-bold" style={{color:'var(--primary)'}}>{formatRupiah(groupInsentif)}</td>
                        <td></td>
                        <td></td>
                        <td></td>
                      </tr>
                    </React.Fragment>
                  );
                })}
              </tbody>
              <tfoot>
                  <tr className="total-row" style={{background:'var(--primary)',color:'#fff'}}>
                    <td></td>
                    <td className="font-bold" style={{color:'#fff'}}>GRAND TOTAL</td>
                    <td className="font-bold" style={{color:'#fff'}}>{formatRupiah(grandTotalNominal)}</td>
                    <td></td>
                    <td className="font-bold" style={{color:'#fff'}}>{formatRupiah(grandTotalInsentif)}</td>
                    <td></td>
                    <td></td>
                    <td></td>
                  </tr>
              </tfoot>
            </table>
          </div>
        )}
        </>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{maxWidth:600}}>
            <div className="modal-header"><h3>{editing ? 'Edit Nasabah' : 'Tambah Nasabah'}</h3></div>
            <div className="modal-body">
              <div className="form-group">
                <label>Marketing / Karyawan</label>
                <div className="dropdown" style={{width:'100%'}}>
                  <button className="dropdown-trigger" style={{width:'100%',justifyContent:'space-between'}} onClick={() => setShowEmp(!showEmp)}>
                    {form.employee_id ? (employees.find(e => e.id === parseInt(form.employee_id))?.user?.name || 'Terpilih') : 'Pilih Marketing'} ▾
                  </button>
                  {showEmp && <div className="dropdown-menu" style={{width:'100%'}}>
                    {employees.map(emp => (
                      <div key={emp.id} className="dropdown-item" onClick={() => { setForm({...form, employee_id: String(emp.id)}); setShowEmp(false); }}>{empName(emp)} ({emp.nik})</div>
                    ))}
                  </div>}
                </div>
                {form.employee_id && (() => {
                  const emp = employees.find(e => e.id === parseInt(form.employee_id));
                  const grade = emp?.grade_info;
                  return grade?.grade_code ? (
                    <div style={{marginTop:4,fontSize:11,color:'var(--gray-500)'}}>
                      Grade: {grade.grade_code}{grade.tier_name ? ` - ${grade.tier_name}` : ''}
                      {grade.allowances?.tunj_insentif ? ` | Insentif: Rp ${Number(grade.allowances.tunj_insentif).toLocaleString('id-ID')}` : ''}
                    </div>
                  ) : null;
                })()}
              </div>
              <div className="form-group">
                <label>Nama Nasabah</label>
                <input className="form-input" value={form.nama_nasabah} onChange={e => setForm({...form, nama_nasabah: e.target.value})} placeholder="Nama nasabah" />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Nominal Deposito (Rp)</label>
                  <input className="form-input" type="number" value={form.nominal_depo} onChange={e => setForm({...form, nominal_depo: e.target.value})} />
                </div>
                <div className="form-group">
                  <label>Rate (%)</label>
                  <input className="form-input" type="number" step="0.01" value={form.persentase_rate} onChange={e => setForm({...form, persentase_rate: e.target.value})} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Tenor</label>
                  <input className="form-input" value={form.tenor} onChange={e => setForm({...form, tenor: e.target.value})} placeholder="12 bulan" />
                </div>
                <div className="form-group">
                  <label>Kelompok</label>
                  <div className="dropdown" style={{width:'100%'}}>
                    <button className="dropdown-trigger" style={{width:'100%',justifyContent:'space-between'}}
                      onClick={() => setShowKelompok(!showKelompok)}>
                      {form.kelompok || 'Pilih Kelompok'} ▾
                    </button>
                    {showKelompok && <div className="dropdown-menu" style={{width:'100%'}}>
                      {KELOMPOK_OPTIONS.map(k => (<div key={k} className="dropdown-item" onClick={() => { setForm({...form, kelompok: k === 'Lainnya' ? '' : k}); setShowKelompok(false); }}>{k}</div>))}
                    </div>}
                  </div>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Supervisor</label>
                  <input className="form-input" value={form.supervisor} onChange={e => setForm({...form, supervisor: e.target.value})} placeholder="Nama supervisor" />
                </div>
                <div className="form-group">
                  <label>Preview Insentif</label>
                  <div className="form-input" style={{background:'var(--gray-100)',fontWeight:700,color:'var(--primary)',display:'flex',alignItems:'center',height:42}}>
                    {formatRupiah(calcInsentif(form.nominal_depo, form.persentase_rate))}/bln
                  </div>
                </div>
              </div>
              <div className="form-group">
                <label>Keterangan</label>
                <textarea className="form-textarea" value={form.keterangan} onChange={e => setForm({...form, keterangan: e.target.value})} placeholder="Catatan" rows={2} />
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
