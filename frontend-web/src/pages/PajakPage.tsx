import { useState, useEffect, useCallback } from 'react';
import { formatRupiah } from '../utils/format';
import api from '../services/api';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import { applyPlugin } from 'jspdf-autotable';
import ApprovalStatus from '../components/ApprovalStatus';
import { usePermission } from '../hooks/usePermission';
applyPlugin(jsPDF);

const MONTHS = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const PTKP_OPTIONS = ['TK/0','TK/1','TK/2','TK/3','K/0','K/1','K/2','K/3'];

const f = (v: number) => formatRupiah(v || 0);
const pembulatan = (v: number) => Math.round((v || 0) / 1000) * 1000;
const empName = (e: { user?: { name: string }; nik?: string; id?: number } | undefined) => e?.user?.name || e?.nik || `#${e?.id}`;
const defaultForm = () => ({
  employee_id: '', metode: 'progressive', gaji_bruto: '', tunj_jabatan: '', tunj_makan: '',
  tunj_jht_perusahaan: '', tunj_pph: '', premi_asuransi: '',
  thr: '', iuran_pensiun_jht: '', ptkp_status: 'TK/0', jumlah_anak: '0',
  pph_perbulan: '',
});

interface Pph21Item {
  id: number;
  employee_id: number;
  metode?: string;
  gaji_bruto?: number;
  tunj_jabatan?: number;
  tunj_makan?: number;
  tunj_jht_perusahaan?: number;
  tunj_pph?: number;
  premi_asuransi?: number;
  thr?: number;
  iuran_pensiun_jht?: number;
  ptkp_status?: string;
  jumlah_anak?: number;
  pph_perbulan?: number;
  total_1?: number;
  biaya_jabatan_rutin?: number;
  biaya_jabatan?: number;
  ptkp?: number;
  pph_lapisan_1?: number;
  pph_lapisan_2?: number;
  pph_lapisan_3?: number;
  pph_lapisan_4?: number;
  pph_lapisan_5?: number;
  employee?: {
    user?: { name: string };
    nik?: string;
    id?: number;
  };
  verified_by?: number | null;
  verified_at?: string | null;
  approved_by?: number | null;
  approved_at?: string | null;
}

interface ComputeResult {
  bruto: number;
  jabatanMonth: number;
  jhtMonth: number;
  pengurang: number;
  netoMonth: number;
  netoYear: number;
  ptkp: number;
  pkp: number;
  lap1: number;
  lap2: number;
  lap3: number;
  lap4: number;
  lap5: number;
  totalYear: number;
  totalMonth: number;
  progresifAmount: number;
  progresifTax: number;
  progresifMonth: number;
  firstLayerMonth: number;
  ptkp_status: string;
}

export default function PajakPage() {
  const d = new Date();
  const [month, setMonth] = useState<number>(d.getMonth());
  const [year, setYear] = useState<number>(d.getFullYear());
  const [data, setData] = useState<Pph21Item[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [snackbar, setSnackbar] = useState<string | null>(null);
  const [showMonth, setShowMonth] = useState<boolean>(false);
  const [showYear, setShowYear] = useState<boolean>(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [employees, setEmployees] = useState<{ id: number; nik: string; user?: { name: string } }[]>([]);
  const [showModal, setShowModal] = useState<boolean>(false);
  const [editing, setEditing] = useState<Pph21Item | null>(null);
  const [form, setForm] = useState<ReturnType<typeof defaultForm>>(defaultForm());
  const [showEmp, setShowEmp] = useState<boolean>(false);
  const [showPtkp, setShowPtkp] = useState<boolean>(false);

  const perm = usePermission();
  const years = Array.from({length:5},(_,i) => year - 2 + i);
  const periode = `${year}-${String(month+1).padStart(2,'0')}`;
  const title = `PERHITUNGAN PPh 21 PASAL 17 - PT BPRS MITRA AGRO USAHA BULAN ${MONTHS[month].toUpperCase()} ${year}`;

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [pphRes, empRes] = await Promise.all([
        api.get('/pph21', { params: { periode, per_page: 200 } }),
        api.get('/employees', { params: { per_page: 200 } }),
      ]);
      const items: Pph21Item[] = pphRes.data.data?.data || pphRes.data.data || [];
      const emps = empRes.data.data?.data || empRes.data.data || [];
      setData(items);
      setEmployees(emps);
      if (items.length > 0 && !selectedId) setSelectedId(items[0].id);
    } catch { setSnackbar('Gagal memuat data PPh 21'); }
    finally { setLoading(false); }
  }, [periode]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const selected = data.find(d => d.id === selectedId);
  const emp = selected?.employee;

  const compute = (item: Pph21Item | undefined): ComputeResult | null => {
    if (!item) return null;
    const bruto = parseFloat(String(item.total_1)) || 0;
    const jabatanMonth = parseFloat(String(item.biaya_jabatan_rutin)) || (parseFloat(String(item.biaya_jabatan)) || 0) / 12;
    const jhtMonth = (parseFloat(String(item.iuran_pensiun_jht)) || 0) / 12;
    const pengurang = jabatanMonth + jhtMonth;
    const netoMonth = bruto - pengurang;
    const netoYear = netoMonth * 12;
    const ptkp = parseFloat(String(item.ptkp)) || 0;
    const pkp = pembulatan(netoYear - ptkp);
    const lap1 = parseFloat(String(item.pph_lapisan_1)) || 0;
    const lap2 = parseFloat(String(item.pph_lapisan_2)) || 0;
    const lap3 = parseFloat(String(item.pph_lapisan_3)) || 0;
    const lap4 = parseFloat(String(item.pph_lapisan_4)) || 0;
    const lap5 = parseFloat(String(item.pph_lapisan_5)) || 0;
    const totalYear = lap1 + lap2 + lap3 + lap4 + lap5;
    const totalMonth = parseFloat(String(item.pph_perbulan)) || totalYear / 12;
    const progresifAmount = Math.max(0, pkp - 50000000);
    const progresifTax = Math.max(lap2 + lap3 + lap4 + lap5, progresifAmount * (progresifAmount <= 200000000 ? 0.15 : progresifAmount <= 250000000 ? 0.25 : progresifAmount <= 500000000 ? 0.30 : 0.35));
    const progresifMonth = progresifTax / 12;
    const firstLayerMonth = lap1 / 12;
    return {
      bruto, jabatanMonth, jhtMonth, pengurang, netoMonth, netoYear, ptkp, pkp,
      lap1, lap2, lap3, lap4, lap5, totalYear, totalMonth,
      progresifAmount, progresifTax, progresifMonth, firstLayerMonth,
      ptkp_status: item.ptkp_status || 'TK/0',
    };
  };

  const c = compute(selected);

  const exportPDF = () => {
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const pageW = doc.internal.pageSize.getWidth();
    doc.setFontSize(8);
    doc.text(title, pageW / 2, 10, { align: 'center' });
    let y = 16;
    const sorted = [...data].sort((a, b) => ((a.employee?.user?.name || '') > (b.employee?.user?.name || '') ? 1 : -1));
    sorted.forEach((item, idx) => {
      const c2 = compute(item);
      if (!c2) return;
      const emp2 = item.employee;
      const lines = [
        `${idx + 1}. ${empName(emp2)} (${item.ptkp_status || 'TK/0'})`,
        `   BRUTO: ${f(c2.bruto)}`,
        `   NETO: ${f(c2.netoMonth)}`,
        `   PENGURANG - Jabatan: ${f(c2.jabatanMonth)} JHT: ${f(c2.jhtMonth)}`,
        `   NETO SETAHUN: ${f(c2.netoYear)}`,
        `   PTKP: ${f(c2.ptkp)} PKP: ${f(c2.pkp)}`,
        `   PPh 5%×50jt: ${f(c2.lap1)}/thn ${f(c2.firstLayerMonth)}/bln`,
        `   Progresif: ${f(c2.progresifTax)}/thn ${f(c2.progresifMonth)}/bln`,
        `   TOTAL/BLN: ${f(c2.totalMonth)}`,
      ];
      const h = lines.length * 3.5;
      if (y + h > 270) { doc.addPage(); y = 16; }
      lines.forEach(l => { doc.text(l, 10, y); y += 3.5; });
      y += 2;
    });
    doc.save(`Pajak_${periode}.pdf`);
  };

  const exportExcel = () => {
    const rows = data.map((item, i) => {
      const c2 = compute(item);
      if (!c2) return null;
      return {
        NO: i + 1, NAMA: empName(item.employee), BRUTO: c2.bruto,
        'Biaya Jabatan': c2.jabatanMonth, JHT: c2.jhtMonth,
        NETO: c2.netoMonth, 'NETO SETAHUN': c2.netoYear,
        PTKP: c2.ptkp, PKP: c2.pkp,
        'PPh 5%×50jt': c2.lap1, 'PPh Progresif': c2.progresifTax,
        'PPh/BLN': c2.totalMonth,
      } as Record<string, unknown>;
    }).filter(Boolean);
    rows.push({
      NO: '', NAMA: 'TOTAL', BRUTO: data.reduce((s, d) => s + (parseFloat(String(d.total_1)) || 0), 0),
      'Biaya Jabatan': 0, JHT: 0, NETO: 0, 'NETO SETAHUN': 0,
      PTKP: 0, PKP: 0, 'PPh 5%×50jt': 0, 'PPh Progresif': 0,
      'PPh/BLN': data.reduce((s, d) => s + (parseFloat(String(d.pph_perbulan)) || 0), 0),
    } as Record<string, unknown>);
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, 'Pajak');
    XLSX.writeFile(wb, `Pajak_${periode}.xlsx`);
  };

  const handlePrint = () => window.print();

  const openAdd = () => { setEditing(null); setForm(defaultForm()); setShowModal(true); };
  const openEdit = (item: Pph21Item) => {
    setEditing(item);
    setForm({
      employee_id: String(item.employee_id), metode: item.metode || 'progressive',
      gaji_bruto: String(item.gaji_bruto||''),
      tunj_jabatan: String(item.tunj_jabatan||''), tunj_makan: String(item.tunj_makan||''),
      tunj_jht_perusahaan: String(item.tunj_jht_perusahaan||''),
      tunj_pph: String(item.tunj_pph||''), premi_asuransi: String(item.premi_asuransi||''),
      thr: String(item.thr||''), iuran_pensiun_jht: String(item.iuran_pensiun_jht||''),
      ptkp_status: item.ptkp_status || 'TK/0', jumlah_anak: String(item.jumlah_anak||'0'),
      pph_perbulan: String(item.pph_perbulan||''),
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.employee_id) { setSnackbar('Pilih karyawan'); return; }
    const toNum = (v: string) => parseFloat(v)||0;
    const payload = {
      employee_id: parseInt(form.employee_id), periode,
      metode: form.metode || 'progressive',
      gaji_bruto: toNum(form.gaji_bruto), tunj_jabatan: toNum(form.tunj_jabatan),
      tunj_makan: toNum(form.tunj_makan), tunj_jht_perusahaan: toNum(form.tunj_jht_perusahaan),
      tunj_pph: toNum(form.tunj_pph), premi_asuransi: toNum(form.premi_asuransi),
      thr: toNum(form.thr), iuran_pensiun_jht: toNum(form.iuran_pensiun_jht),
      ptkp_status: form.ptkp_status, jumlah_anak: parseInt(form.jumlah_anak)||0,
      pph_perbulan: toNum(form.pph_perbulan),
    };
    try {
      if (editing) await api.put(`/pph21/${editing.id}`, payload);
      else await api.post('/pph21', payload);
      setSnackbar(editing ? 'Data PPh 21 diperbarui' : 'Data PPh 21 ditambahkan');
      setShowModal(false); fetchData();
    } catch (err: unknown) { setSnackbar((err as Error).message || 'Gagal menyimpan'); }
  };

  const handleDelete = async (item: Pph21Item) => {
    if (!window.confirm('Hapus data PPh 21 ini?')) return;
    try { await api.delete(`/pph21/${item.id}`); setSnackbar('Data dihapus'); fetchData(); }
    catch { setSnackbar('Gagal menghapus'); }
  };

  return (
    <div className="page pajak-page">
      <div className="page-header" style={{flexWrap:'wrap',gap:8}}>
        <div className="flex gap-4" style={{alignItems:'center'}}>
          <h2 style={{fontSize:16}}>Pajak Penghasilan</h2>
          <span className="badge badge-blue">{perm.roleLabel}</span>
        </div>
        <div className="flex gap-2" style={{flexWrap:'wrap'}}>
          <button className="btn btn-outline btn-sm" onClick={exportPDF}>PDF</button>
          <button className="btn btn-outline btn-sm" onClick={exportExcel}>Excel</button>
          <button className="btn btn-outline btn-sm" onClick={handlePrint}>Print</button>
          {perm.can('canCrud') && <button className="btn btn-primary btn-sm" onClick={openAdd}>+ Tambah</button>}
        </div>
      </div>

      <div className="filter-bar" style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap',marginBottom:16}}>
        <div className="select-wrap" style={{position:'relative'}}>
          <button className="btn btn-outline btn-sm" onClick={() => setShowMonth(!showMonth)}>
            {MONTHS[month]} <span className="arrow-down">{showMonth ? '\u25B2' : '\u25BC'}</span>
          </button>
          {showMonth && <div className="dropdown-menu" style={{position:'absolute',top:'100%',left:0,zIndex:10,background:'#fff',border:'1px solid var(--gray-300)',borderRadius:8,boxShadow:'0 4px 12px rgba(0,0,0,0.15)',maxHeight:200,overflowY:'auto'}}>
            {MONTHS.map((m, i) => <div key={m} className="dropdown-item" onClick={() => { setMonth(i); setShowMonth(false); }} style={{padding:'6px 12px',cursor:'pointer',fontSize:13}}>{m}</div>)}
          </div>}
        </div>
        <div className="select-wrap" style={{position:'relative'}}>
          <button className="btn btn-outline btn-sm" onClick={() => setShowYear(!showYear)}>
            {year} <span className="arrow-down">{showYear ? '\u25B2' : '\u25BC'}</span>
          </button>
          {showYear && <div className="dropdown-menu" style={{position:'absolute',top:'100%',left:0,zIndex:10,background:'#fff',border:'1px solid var(--gray-300)',borderRadius:8,boxShadow:'0 4px 12px rgba(0,0,0,0.15)'}}>
            {years.map(y => <div key={y} className="dropdown-item" onClick={() => { setYear(y); setShowYear(false); }} style={{padding:'6px 12px',cursor:'pointer',fontSize:13}}>{y}</div>)}
          </div>}
        </div>

        <select className="form-input" style={{maxWidth:280,fontSize:13}} value={selectedId || ''} onChange={e => setSelectedId(Number(e.target.value))}>
          <option value="">-- Pilih Pegawai --</option>
          {data.map(item => (
            <option key={item.id} value={item.id}>{empName(item.employee)} ({item.ptkp_status || 'TK/0'})</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="loading-wrap"><div className="spinner" /><p>Memuat data...</p></div>
      ) : data.length === 0 ? (
        <div className="empty-state"><h4>Tidak ada data PPh 21 untuk periode ini</h4><p>Input data PPh 21 terlebih dahulu</p></div>
      ) : !c ? (
        <div className="empty-state"><p>Pilih pegawai untuk melihat perhitungan</p></div>
      ) : (
        <>
          <div className="pajak-card" style={{background:'#fff',borderRadius:12,boxShadow:'var(--shadow)',overflow:'hidden',marginBottom:20,pageBreakInside:'avoid'}}>
            <div className="pajak-card-header" style={{background:'var(--primary)',color:'#fff',padding:'14px 20px',textAlign:'center'}}>
              <div style={{fontSize:13,fontWeight:700,letterSpacing:1}}>PERHITUNGAN PPh 21 PASAL 17</div>
              <div style={{fontSize:11,fontWeight:500,opacity:0.85}}>PT BPRS MITRA AGRO USAHA</div>
              <div style={{fontSize:10,opacity:0.75}}>Periode: {MONTHS[month]} {year}</div>
            </div>
            <div style={{padding:'16px 20px'}}>
              <div style={{fontSize:13,fontWeight:600,marginBottom:12}}>
                Pegawai: {empName(emp)}
                {selected?.metode === 'fixed' && <span className="badge badge-orange" style={{marginLeft:8,fontSize:10}}>Fixed</span>}
                {selected?.metode === 'ter' && <span className="badge badge-blue" style={{marginLeft:8,fontSize:10}}>TER</span>}
              </div>

              {selected?.metode === 'fixed' ? (
                <div className="pajak-row pajak-row-total"><span className="pajak-label">PPh PER BULAN (FIXED)</span><span className="pajak-value">{f(Number(selected?.pph_perbulan))}</span></div>
              ) : (
                <>
              <div className="pajak-row"><span className="pajak-label">BRUTO</span><span className="pajak-value">{f(c.bruto)}</span></div>
              <div className="pajak-divider" />

              <div className="pajak-section-label">PENGURANG</div>
              <div className="pajak-row"><span className="pajak-label">Jabatan</span><span className="pajak-value">{f(c.jabatanMonth)}</span></div>
              <div className="pajak-row"><span className="pajak-label">JHT</span><span className="pajak-value">{f(c.jhtMonth)}</span></div>
              <div className="pajak-divider" />

              <div className="pajak-row"><span className="pajak-label">NETO</span><span className="pajak-value">{f(c.netoMonth)}</span></div>
              <div className="pajak-row"><span className="pajak-label">NETO SETAHUN (× 12)</span><span className="pajak-value">{f(c.netoYear)}</span></div>
              <div className="pajak-row"><span className="pajak-label">PTKP ({c.ptkp_status})</span><span className="pajak-value pajak-minus">({f(c.ptkp)})</span></div>
              <div className="pajak-row pajak-row-bold"><span className="pajak-label">PKP</span><span className="pajak-value">{f(c.pkp)}</span></div>
              <div className="pajak-divider" />

              <div className="pajak-section-label">PPh 21 TERUTANG</div>
              {c.lap1 > 0 && (<><div className="pajak-row"><span className="pajak-label">5% × 50.000.000</span><span className="pajak-value">{f(c.lap1)}</span></div><div className="pajak-row pajak-row-sub"><span className="pajak-label">Perbulan</span><span className="pajak-value">{f(c.firstLayerMonth)}</span></div></>)}
              {c.lap2 > 0 && (<><div className="pajak-row"><span className="pajak-label">15% × ({f(c.progresifAmount)})</span><span className="pajak-value">{f(c.lap2)}</span></div><div className="pajak-row pajak-row-sub"><span className="pajak-label">Perbulan</span><span className="pajak-value">{f(c.progresifMonth)}</span></div></>)}
              {(c.lap3 > 0 || c.lap4 > 0 || c.lap5 > 0) && <div style={{fontSize:11,color:'var(--gray-500)',marginTop:4}}>Lapisan lanjutan: 25% {f(c.lap3)} | 30% {f(c.lap4)} | 35% {f(c.lap5)}</div>}
              <div className="pajak-divider" />
              <div className="pajak-row pajak-row-total"><span className="pajak-label">TOTAL TERHUTANG PER BULAN</span><span className="pajak-value">{f(c.totalMonth)}</span></div>
                </>
              )}
            </div>
            <div style={{padding:'10px 20px',borderTop:'1px solid var(--gray-200)',display:'flex',alignItems:'center',gap:12}}>
              <ApprovalStatus model="pph21" id={selected?.id} verifiedBy={selected?.verified_by} verifiedAt={selected?.verified_at} approvedBy={selected?.approved_by} approvedAt={selected?.approved_at} onUpdate={() => fetchData()} />
              {perm.can('canCrud') && <div style={{marginLeft:'auto',display:'flex',gap:6}}>
                <button className="btn btn-outline btn-sm" onClick={() => openEdit(selected)}>Edit</button>
                {perm.can('canDelete') && <button className="btn btn-danger btn-sm" onClick={() => handleDelete(selected)}>Hapus</button>}
              </div>}
            </div>
          </div>

          <div className="table-wrap">
            <table className="salary-table"><thead><tr className="sub-header-row"><th className="col-no">NO</th><th className="col-nama">NAMA</th><th className="col-bruto">PPh/Bln</th><th className="col-status">Status</th><th className="col-aksi">Aksi</th></tr></thead>
              <tbody>{data.map((item, i) => { const c2 = compute(item); return (<tr key={item.id} onClick={() => setSelectedId(item.id)} style={{cursor:'pointer',background: selectedId === item.id ? 'var(--primary-light)' : undefined}}><td className="col-no">{i + 1}</td><td className="col-nama">{empName(item.employee)}</td><td className="col-bruto">{c2 ? f(c2.totalMonth) : '-'}</td><td className="col-status"><ApprovalStatus model="pph21" id={item.id} verifiedBy={item.verified_by} verifiedAt={item.verified_at} approvedBy={item.approved_by} approvedAt={item.approved_at} onUpdate={() => fetchData()} /></td><td className="col-aksi" style={{textAlign:'center'}}>{perm.can('canCrud') && <><button className="btn btn-outline btn-sm" onClick={(e: React.MouseEvent) => { e.stopPropagation(); setSelectedId(item.id); }} style={{marginRight:4}}>Detail</button></>}</td></tr>); })}</tbody>
              <tfoot><tr className="total-row"><td className="col-no"></td><td className="col-nama">TOTAL</td><td className="col-bruto">{f(data.reduce((s, d) => s + (parseFloat(String(d.pph_perbulan)) || 0), 0))}</td><td className="col-status"></td><td className="col-aksi"></td></tr></tfoot>
            </table>
          </div>
        </>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{maxWidth:600}}>
            <div className="modal-header"><h3>{editing ? 'Edit PPh 21' : 'Tambah PPh 21'}</h3></div>
            <div className="modal-body">
              <div className="form-group">
                <label>Karyawan</label>
                <div className="dropdown" style={{width:'100%'}}>
                  <button className="dropdown-trigger" style={{width:'100%',justifyContent:'space-between'}}
                    onClick={() => setShowEmp(!showEmp)}>
                    {form.employee_id ? (employees.find(e => e.id === parseInt(form.employee_id))?.user?.name || 'Terpilih') : 'Pilih Karyawan'} ▾
                  </button>
                  {showEmp && <div className="dropdown-menu" style={{width:'100%'}}>
                    {employees.map(emp => (
                      <div key={emp.id} className="dropdown-item" onClick={() => { setForm({...form, employee_id: String(emp.id)}); setShowEmp(false); }}>{empName(emp)} ({emp.nik})</div>
                    ))}
                  </div>}
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Metode</label>
                  <select className="form-input" value={form.metode} onChange={e => setForm({...form, metode: e.target.value})}>
                    <option value="progressive">Progresif</option>
                    <option value="ter">TER (PP 58/2023)</option>
                    <option value="fixed">Fixed (Manual)</option>
                  </select>
                </div>
              </div>

              {form.metode === 'ter' ? (
                <div>
                  <div className="pph21-section-title" style={{fontSize:13,marginTop:12}}>Input TER (PP 58/2023)</div>
                  <div className="form-row">
                    <div className="form-group"><label>Penghasilan Bruto Bulanan</label><input className="form-input" type="number" value={form.gaji_bruto} onChange={e => setForm({...form, gaji_bruto: e.target.value})} /></div>
                    <div className="form-group">
                      <label>Status PTKP</label>
                      <div className="dropdown" style={{width:'100%'}}>
                        <button className="dropdown-trigger" style={{width:'100%',justifyContent:'space-between'}}
                          onClick={() => setShowPtkp(!showPtkp)}>{form.ptkp_status} ▾</button>
                        {showPtkp && <div className="dropdown-menu" style={{width:'100%'}}>
                          {PTKP_OPTIONS.map(p => (<div key={p} className="dropdown-item" onClick={() => { setForm({...form, ptkp_status: p}); setShowPtkp(false); }}>{p}</div>))}
                        </div>}
                      </div>
                    </div>
                  </div>
                  <p style={{fontSize:11,color:'var(--gray-500)',marginTop:4}}>Metode TER: Bruto × Tarif Efektif Bulanan (PP 58/2023).</p>
                </div>
              ) : form.metode === 'fixed' ? (
                <div>
                  <div className="pph21-section-title" style={{fontSize:13,marginTop:12}}>Input Fixed (Manual)</div>
                  <div className="form-row">
                    <div className="form-group"><label>PPh Per Bulan (Fixed)</label><input className="form-input" type="number" value={form.pph_perbulan} onChange={e => setForm({...form, pph_perbulan: e.target.value})} /></div>
                  </div>
                  <p style={{fontSize:11,color:'var(--gray-500)',marginTop:4}}>Metode Fixed: Masukkan langsung nominal PPh per bulan tanpa kalkulasi otomatis.</p>
                </div>
              ) : (
                <>
                  <div className="pph21-section-title" style={{fontSize:13,marginTop:12}}>1. Pendapatan Bruto (Bulanan)</div>
                  <div className="form-row">
                    <div className="form-group"><label>Gaji Pokok/Honor</label><input className="form-input" type="number" value={form.gaji_bruto} onChange={e => setForm({...form, gaji_bruto: e.target.value})} /></div>
                    <div className="form-group"><label>Tunj. Jabatan (Struktural)</label><input className="form-input" type="number" value={form.tunj_jabatan} onChange={e => setForm({...form, tunj_jabatan: e.target.value})} /></div>
                  </div>
                  <div className="form-row">
                    <div className="form-group"><label>Tunj. Makan</label><input className="form-input" type="number" value={form.tunj_makan} onChange={e => setForm({...form, tunj_makan: e.target.value})} /></div>
                    <div className="form-group"><label>JHT Perusahaan</label><input className="form-input" type="number" value={form.tunj_jht_perusahaan} onChange={e => setForm({...form, tunj_jht_perusahaan: e.target.value})} /></div>
                  </div>
                  <div className="form-row">
                    <div className="form-group"><label>Tunj. PPh (Gross-Up)</label><input className="form-input" type="number" value={form.tunj_pph} onChange={e => setForm({...form, tunj_pph: e.target.value})} /></div>
                    <div className="form-group"><label>Premi Asuransi (BPJS Perusahaan)</label><input className="form-input" type="number" value={form.premi_asuransi} onChange={e => setForm({...form, premi_asuransi: e.target.value})} /></div>
                  </div>
                  <div className="pph21-section-title" style={{fontSize:13}}>2. THR & Pengurang</div>
                  <div className="form-row">
                    <div className="form-group"><label>THR (setahun, sekali)</label><input className="form-input" type="number" value={form.thr} onChange={e => setForm({...form, thr: e.target.value})} /></div>
                    <div className="form-group"><label>Iuran Pensiun / JHT Pegawai</label><input className="form-input" type="number" value={form.iuran_pensiun_jht} onChange={e => setForm({...form, iuran_pensiun_jht: e.target.value})} /></div>
                  </div>
                  <div className="pph21-section-title" style={{fontSize:13}}>3. Status PTKP</div>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Status PTKP</label>
                      <div className="dropdown" style={{width:'100%'}}>
                        <button className="dropdown-trigger" style={{width:'100%',justifyContent:'space-between'}}
                          onClick={() => setShowPtkp(!showPtkp)}>{form.ptkp_status} ▾</button>
                        {showPtkp && <div className="dropdown-menu" style={{width:'100%'}}>
                          {PTKP_OPTIONS.map(p => (<div key={p} className="dropdown-item" onClick={() => { setForm({...form, ptkp_status: p}); setShowPtkp(false); }}>{p}</div>))}
                        </div>}
                      </div>
                    </div>
                    <div className="form-group"><label>Jumlah Anak (max 3)</label><input className="form-input" type="number" min="0" max="3" value={form.jumlah_anak} onChange={e => setForm({...form, jumlah_anak: e.target.value})} /></div>
                  </div>
                </>
              )}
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
