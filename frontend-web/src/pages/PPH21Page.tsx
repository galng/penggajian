import React, { useState, useEffect, useCallback, useRef } from 'react';
import { formatRupiah } from '../utils/format';
import api from '../services/api';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import { applyPlugin } from 'jspdf-autotable';
import ApprovalStatus from '../components/ApprovalStatus';
import { usePermission } from '../hooks/usePermission';
import PendapatanSection from '../components/pph21/PendapatanSection';
import PengurangSection from '../components/pph21/PengurangSection';
import PajakSection from '../components/pph21/PajakSection';
import RingkasanPanel from '../components/pph21/RingkasanPanel';
import PPH21SettingComponent from '../components/pph21/PPH21SettingComponent';
applyPlugin(jsPDF);

const MONTHS = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const PTKP_OPTIONS = ['TK/0','TK/1','TK/2','TK/3','K/0','K/1','K/2','K/3'];

interface Employee {
  id: number;
  user?: { id: number; name?: string; email?: string };
  nik?: string;
  grade?: string;
}

interface PPH21Item {
  id: number;
  employee_id: number;
  employee?: Employee;
  metode?: string;
  gaji_bruto: number;
  tunj_jabatan: number;
  tunj_makan: number;
  tunj_jht_perusahaan: number;
  tunj_pph: number;
  premi_asuransi: number;
  thr: number;
  iuran_pensiun_jht: number;
  iuran_jht_pegawai: number;
  iuran_jp_pegawai: number;
  iuran_pensiun: number;
  ptkp_status: string;
  jumlah_anak: number;
  pph_perbulan: number;
  total_1: number;
  total_2: number;
  total_3: number;
  penghasilan_netto_setahun: number;
  ptkp: number;
  pkp: number;
  pkp_sebelum_pembulatan?: number;
  total_pph_terutang: number;
  pph_lapisan_1: number;
  pph_lapisan_2: number;
  pph_lapisan_3: number;
  pph_lapisan_4: number;
  pph_lapisan_5: number;
  biaya_jabatan: number;
  biaya_jabatan_rutin?: number;
  biaya_jabatan_thr?: number;
  version?: number;
  verified_by?: number | null;
  verified_at?: string | null;
  approved_by?: number | null;
  approved_at?: string | null;
  sumber_data?: Array<{ komponen: string; label: string; nilai: number; sumber_label: string; formula_tooltip: string }>;
  [key: string]: unknown;
}

interface PPH21Form {
  employee_id: string;
  metode: string;
  gaji_bruto: string;
  tunj_jabatan: string;
  tunj_makan: string;
  tunj_jht_perusahaan: string;
  tunj_pph: string;
  premi_asuransi: string;
  thr: string;
  iuran_pensiun_jht: string;
  iuran_jht_pegawai: string;
  iuran_jp_pegawai: string;
  iuran_pensiun: string;
  ptkp_status: string;
  jumlah_anak: string;
  pph_perbulan: string;
}

export default function PPH21Page() {
  const d = new Date();
  const [month, setMonth] = useState<number>(d.getMonth());
  const [year, setYear] = useState<number>(d.getFullYear());
  const [data, setData] = useState<PPH21Item[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [snackbar, setSnackbar] = useState<string | null>(null);
  const printRef = useRef<HTMLDivElement | null>(null);

  const [showModal, setShowModal] = useState<boolean>(false);
  const [editing, setEditing] = useState<PPH21Item | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const defaultForm = (): PPH21Form => ({
    employee_id: '', metode: 'progressive', gaji_bruto: '', tunj_jabatan: '', tunj_makan: '',
    tunj_jht_perusahaan: '', tunj_pph: '', premi_asuransi: '',
    thr: '', iuran_pensiun_jht: '', iuran_jht_pegawai: '', iuran_jp_pegawai: '', iuran_pensiun: '',
    ptkp_status: 'TK/0', jumlah_anak: '0',
    pph_perbulan: '',
  });
  const [form, setForm] = useState<PPH21Form>(defaultForm());
  const [showMonth, setShowMonth] = useState<boolean>(false);
  const [showYear, setShowYear] = useState<boolean>(false);
  const [showEmp, setShowEmp] = useState<boolean>(false);
  const [showPtkp, setShowPtkp] = useState<boolean>(false);
  const [showTerQuick, setShowTerQuick] = useState<boolean>(false);
  const [terForm, setTerForm] = useState<{ gaji_bruto: string; ptkp_status: string }>({ gaji_bruto: '', ptkp_status: 'TK/0' });
  const [terResult, setTerResult] = useState<Record<string, unknown> | null>(null);
  const [showTerForm, setShowTerForm] = useState<boolean>(false);
  const [view, setView] = useState<'detail' | 'ringkasan' | 'setting'>('detail');
  const [detailItem, setDetailItem] = useState<PPH21Item | null>(null);
  const [autoFillData, setAutoFillData] = useState<Record<string, unknown> | null>(null);
  const [fetchingAuto, setFetchingAuto] = useState(false);
  const [showGenerateConfirm, setShowGenerateConfirm] = useState<boolean>(false);
  const [generating, setGenerating] = useState<boolean>(false);

  const perm = usePermission();
  const years: number[] = Array.from({length:5}, (_,i) => year - 2 + i);
  const periode = `${year}-${String(month+1).padStart(2,'0')}`;
  const title = `PPh 21 BULAN ${MONTHS[month].toUpperCase()} ${year}`;

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/pph21', { params: { periode, per_page: 100 } });
      setData(res.data.data?.data || res.data.data || []);
    } catch { setSnackbar('Gagal memuat data PPh 21'); }
    finally { setLoading(false); }
  }, [periode]);

  const fetchEmployees = useCallback(async () => {
    try {
      const res = await api.get('/employees', { params: { per_page: 200 } });
      setEmployees(res.data.data?.data || res.data.data || []);
    } catch {}
  }, []);

  useEffect(() => { fetchEmployees(); fetchData(); }, [fetchData, fetchEmployees]);

  const fetchAutoFill = useCallback(async (employeeId: string) => {
    if (!employeeId) return;
    setFetchingAuto(true);
    try {
      const res = await api.get('/pph21/auto-fill', { params: { employee_id: employeeId, periode } });
      if (res.data.success && res.data.data?.payload) {
        const p = res.data.data.payload as Record<string, unknown>;
        setAutoFillData(res.data.data);
        setForm(prev => ({
          ...prev,
          gaji_bruto: String(p.gaji_bruto ?? prev.gaji_bruto),
          tunj_jabatan: String(p.tunj_jabatan ?? prev.tunj_jabatan),
          tunj_makan: String(p.tunj_makan ?? prev.tunj_makan),
          tunj_jht_perusahaan: String(p.tunj_jht_perusahaan ?? prev.tunj_jht_perusahaan),
          tunj_pph: String(p.tunj_pph ?? prev.tunj_pph),
          premi_asuransi: String(p.premi_asuransi ?? prev.premi_asuransi),
          thr: String(p.thr ?? prev.thr),
          iuran_jht_pegawai: String(p.iuran_jht_pegawai ?? prev.iuran_jht_pegawai),
          iuran_jp_pegawai: String(p.iuran_jp_pegawai ?? prev.iuran_jp_pegawai),
          iuran_pensiun: String(p.iuran_pensiun ?? prev.iuran_pensiun),
          ptkp_status: String(p.ptkp_status ?? prev.ptkp_status),
          jumlah_anak: String(p.jumlah_anak ?? prev.jumlah_anak),
        }));
      }
    } catch {}
    finally { setFetchingAuto(false); }
  }, [periode]);

  const openAdd = () => { setEditing(null); setForm(defaultForm()); setAutoFillData(null); setShowModal(true); };

  const openEdit = (item: PPH21Item) => {
    setEditing(item);
    setForm({
      employee_id: String(item.employee_id), metode: item.metode || 'progressive',
      gaji_bruto: String(item.gaji_bruto||''),
      tunj_jabatan: String(item.tunj_jabatan||''), tunj_makan: String(item.tunj_makan||''),
      tunj_jht_perusahaan: String(item.tunj_jht_perusahaan||''),
      tunj_pph: String(item.tunj_pph||''), premi_asuransi: String(item.premi_asuransi||''),
      thr: String(item.thr||''), iuran_pensiun_jht: String(item.iuran_pensiun_jht||''),
      iuran_jht_pegawai: String(item.iuran_jht_pegawai||''),
      iuran_jp_pegawai: String(item.iuran_jp_pegawai||''),
      iuran_pensiun: String(item.iuran_pensiun||''),
      ptkp_status: item.ptkp_status || 'TK/0', jumlah_anak: String(item.jumlah_anak||'0'),
      pph_perbulan: String(item.pph_perbulan||''),
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.employee_id) { setSnackbar('Pilih karyawan'); return; }
    const toNum = (v: string) => parseFloat(v)||0;
    const payload: Record<string, unknown> = {
      employee_id: parseInt(form.employee_id), periode,
      metode: form.metode || 'progressive',
      gaji_bruto: toNum(form.gaji_bruto), tunj_jabatan: toNum(form.tunj_jabatan),
      tunj_makan: toNum(form.tunj_makan), tunj_jht_perusahaan: toNum(form.tunj_jht_perusahaan),
      tunj_pph: toNum(form.tunj_pph), premi_asuransi: toNum(form.premi_asuransi),
      thr: toNum(form.thr), iuran_pensiun_jht: toNum(form.iuran_pensiun_jht),
      iuran_jht_pegawai: toNum(form.iuran_jht_pegawai),
      iuran_jp_pegawai: toNum(form.iuran_jp_pegawai),
      iuran_pensiun: toNum(form.iuran_pensiun),
      ptkp_status: form.ptkp_status, jumlah_anak: parseInt(form.jumlah_anak)||0,
      pph_perbulan: toNum(form.pph_perbulan),
    };
    try {
      if (editing) await api.put(`/pph21/${editing.id}`, payload);
      else await api.post('/pph21', payload);
      setSnackbar(editing ? 'Data PPh 21 diperbarui' : 'Data PPh 21 ditambahkan');
      setShowModal(false); fetchData();
    } catch (err: unknown) { setSnackbar(err instanceof Error ? err.message : 'Gagal menyimpan'); }
  };

  const handleDelete = async (item: PPH21Item) => {
    if (!window.confirm('Hapus data PPh 21 ini?')) return;
    try { await api.delete(`/pph21/${item.id}`); setSnackbar('Data dihapus'); fetchData(); }
    catch { setSnackbar('Gagal menghapus'); }
  };

  const handleGenerateNextPeriod = async () => {
    setGenerating(true);
    try {
      const res = await api.post('/pph21/generate-next-period', { from_periode: periode });
      const msg = res.data?.message || 'Berhasil';
      setSnackbar(msg);

      const nextP = res.data?.data?.next_periode;
      if (nextP) {
        const [y, m] = nextP.split('-');
        setYear(parseInt(y));
        setMonth(parseInt(m) - 1);
      }
      fetchData();
    } catch (err: unknown) {
      setSnackbar(err instanceof Error ? err.message : 'Gagal generate periode baru');
    } finally {
      setGenerating(false);
      setShowGenerateConfirm(false);
    }
  };

  const empName = (e: Employee | Record<string, unknown>): string =>
    (e as { user?: { name?: string } })?.user?.name ||
    (e as { nik?: string })?.nik ||
    `#${(e as { id?: number })?.id}`;

  const getSumber = (item: PPH21Item, komponen: string): string => {
    if (!item.sumber_data) return '';
    const found = item.sumber_data.find((s: { komponen: string }) => s.komponen === komponen);
    return found?.sumber_label || '';
  };

  const renderDetail = (item: PPH21Item) => (
    <>
      <PendapatanSection
        gaji_bruto={item.gaji_bruto} tunj_jabatan={item.tunj_jabatan}
        tunj_makan={item.tunj_makan} tunj_jht_perusahaan={item.tunj_jht_perusahaan}
        tunj_pph={item.tunj_pph} premi_asuransi={item.premi_asuransi}
        total_1={item.total_1} thr={item.thr} total_2={item.total_2}
        sumber_gaji={getSumber(item,'gaji_pokok')}
        sumber_tunj_jabatan={getSumber(item,'tunj_jabatan')}
        sumber_tunj_makan={getSumber(item,'tunj_makan')}
        sumber_jht={getSumber(item,'jht_perusahaan')}
        sumber_tunj_pph={getSumber(item,'tunj_pph')}
        sumber_premi={getSumber(item,'premi_asuransi')}
        sumber_thr={getSumber(item,'thr')}
      />
      <PengurangSection
        biaya_jabatan_rutin={item.biaya_jabatan_rutin ?? item.biaya_jabatan}
        biaya_jabatan_thr={item.biaya_jabatan_thr || 0}
        biaya_jabatan={item.biaya_jabatan}
        iuran_pensiun_jht={item.iuran_pensiun_jht}
        iuran_jht_pegawai={item.iuran_jht_pegawai || 0}
        iuran_jp_pegawai={item.iuran_jp_pegawai || 0}
        iuran_pensiun={item.iuran_pensiun || 0}
        total_3={item.total_3}
      />
      <PajakSection
        penghasilan_netto_setahun={item.penghasilan_netto_setahun}
        ptkp={item.ptkp} ptkp_status={item.ptkp_status || 'TK/0'}
        pkp={item.pkp} pkp_sebelum_pembulatan={item.pkp_sebelum_pembulatan || 0}
        lapisan_pph={[
          {lapisan:1,rentang:'0 - 60 jt',tarif:'5%',dpp:item.pkp>0?Math.min(item.pkp,60000000):0,pph:item.pph_lapisan_1,status:item.pph_lapisan_1>0?'used':'unused'},
          {lapisan:2,rentang:'60 jt - 250 jt',tarif:'15%',dpp:item.pkp>60000000?Math.min(item.pkp-60000000,190000000):0,pph:item.pph_lapisan_2,status:item.pph_lapisan_2>0?'used':'unused'},
          {lapisan:3,rentang:'250 jt - 500 jt',tarif:'25%',dpp:0,pph:item.pph_lapisan_3,status:item.pph_lapisan_3>0?'used':'unused'},
          {lapisan:4,rentang:'500 jt - 5 M',tarif:'30%',dpp:0,pph:item.pph_lapisan_4,status:item.pph_lapisan_4>0?'used':'unused'},
          {lapisan:5,rentang:'> 5 M',tarif:'35%',dpp:0,pph:item.pph_lapisan_5,status:item.pph_lapisan_5>0?'used':'unused'},
        ]}
        total_pph_terutang={item.total_pph_terutang}
        pph_perbulan={item.pph_perbulan}
        metode={item.metode || 'progressive'}
        version={item.version || 1}
      />
      <RingkasanPanel
        total_2={item.total_2} total_3={item.total_3}
        penghasilan_netto_setahun={item.penghasilan_netto_setahun}
        ptkp={item.ptkp} pkp={item.pkp}
        total_pph_terutang={item.total_pph_terutang}
        pph_perbulan={item.pph_perbulan}
        metode={item.metode || 'progressive'}
      />
    </>
  );

  const Rprint = ({ item }: { item: PPH21Item; idx: number }) => (
    <div className="pp21-emp">
      <div className="pp21-emp-header">{empName(item.employee || {})}</div>
      <div style={{fontSize:10,color:'#666',marginBottom:4}}>Metode: {item.metode} | Versi: {item.version || 1}</div>
      <PendapatanSection gaji_bruto={item.gaji_bruto} tunj_jabatan={item.tunj_jabatan}
        tunj_makan={item.tunj_makan} tunj_jht_perusahaan={item.tunj_jht_perusahaan}
        tunj_pph={item.tunj_pph} premi_asuransi={item.premi_asuransi}
        total_1={item.total_1} thr={item.thr} total_2={item.total_2} />
      <PengurangSection biaya_jabatan_rutin={item.biaya_jabatan_rutin ?? item.biaya_jabatan}
        biaya_jabatan_thr={item.biaya_jabatan_thr || 0} biaya_jabatan={item.biaya_jabatan}
        iuran_pensiun_jht={item.iuran_pensiun_jht} iuran_jht_pegawai={item.iuran_jht_pegawai || 0}
        iuran_jp_pegawai={item.iuran_jp_pegawai || 0} iuran_pensiun={item.iuran_pensiun || 0}
        total_3={item.total_3} />
      <PajakSection penghasilan_netto_setahun={item.penghasilan_netto_setahun}
        ptkp={item.ptkp} ptkp_status={item.ptkp_status || 'TK/0'}
        pkp={item.pkp} pkp_sebelum_pembulatan={item.pkp_sebelum_pembulatan || 0}
        lapisan_pph={[
          {lapisan:1,rentang:'0 - 60 jt',tarif:'5%',dpp:item.pkp>0?Math.min(item.pkp,60000000):0,pph:item.pph_lapisan_1,status:item.pph_lapisan_1>0?'used':'unused'},
          {lapisan:2,rentang:'60 jt - 250 jt',tarif:'15%',dpp:item.pkp>60000000?Math.min(item.pkp-60000000,190000000):0,pph:item.pph_lapisan_2,status:item.pph_lapisan_2>0?'used':'unused'},
          {lapisan:3,rentang:'250 jt - 500 jt',tarif:'25%',dpp:0,pph:item.pph_lapisan_3,status:item.pph_lapisan_3>0?'used':'unused'},
          {lapisan:4,rentang:'500 jt - 5 M',tarif:'30%',dpp:0,pph:item.pph_lapisan_4,status:item.pph_lapisan_4>0?'used':'unused'},
          {lapisan:5,rentang:'> 5 M',tarif:'35%',dpp:0,pph:item.pph_lapisan_5,status:item.pph_lapisan_5>0?'used':'unused'},
        ]}
        total_pph_terutang={item.total_pph_terutang} pph_perbulan={item.pph_perbulan}
        metode={item.metode || 'progressive'} version={item.version || 1} />
      <RingkasanPanel total_2={item.total_2} total_3={item.total_3}
        penghasilan_netto_setahun={item.penghasilan_netto_setahun}
        ptkp={item.ptkp} pkp={item.pkp} total_pph_terutang={item.total_pph_terutang}
        pph_perbulan={item.pph_perbulan} metode={item.metode || 'progressive'} />
      <div style={{ textAlign:'center', marginTop:12, fontSize:9, color:'#999' }}>
        TTD: __________ (Admin) & TTD: __________ (Direktur Utama)
      </div>
      <div className="pp21-print-date">
        Dicetak: {new Date().toLocaleDateString('id-ID', { day:'numeric', month:'long', year:'numeric' })}
      </div>
    </div>
  );

  const exportPDF = () => {
    if (data.length === 0) { setSnackbar('Tidak ada data'); return; }
    const doc = new jsPDF({ orientation:'portrait', unit:'mm', format:'a4' });
    const pageW = doc.internal.pageSize.getWidth();
    const leftX = 14, rightX = pageW - 14;
    const drawRow = (y: number, label: string, value: number, isTotal?: boolean) => {
      doc.setFontSize(isTotal ? 9 : 8);
      doc.setFont(undefined, isTotal ? 'bold' : 'normal');
      doc.text(label, leftX, y);
      doc.text(formatRupiah(value), rightX, y, { align:'right' });
      if (isTotal) doc.line(leftX, y + 1.5, rightX, y + 1.5);
      return y + (isTotal ? 6 : 5);
    };
    const drawSection = (y: number, t: string) => {
      doc.setFontSize(9); doc.setFont(undefined,'bold'); doc.setTextColor(13,71,161);
      doc.text(t, leftX, y); doc.setTextColor(0); doc.setFontSize(8); doc.setFont(undefined,'normal');
      return y + 5;
    };
    data.forEach((item, idx) => {
      if (idx > 0) doc.addPage();
      let y = 20;
      doc.setFontSize(12); doc.setFont(undefined,'bold');
      doc.text('PT. BPRS MITRA AGRO USAHA', pageW/2, y, { align:'center' });
      doc.setFontSize(9); doc.text(title, pageW/2, y+5, { align:'center' }); y += 12;
      doc.setFontSize(10); doc.setTextColor(13,71,161);
      doc.text(empName(item.employee || {}), leftX, y); doc.setTextColor(0); y += 8;
      y = drawSection(y, '1. Pendapatan Bruto');
      y = drawRow(y, 'Gaji Pokok', item.gaji_bruto);
      y = drawRow(y, 'Tunj. Jabatan', item.tunj_jabatan);
      y = drawRow(y, 'Tunj. Makan', item.tunj_makan);
      y = drawRow(y, 'JHT Perusahaan', item.tunj_jht_perusahaan);
      y = drawRow(y, 'Tunj. PPh', item.tunj_pph);
      y = drawRow(y, 'Premi Asuransi', item.premi_asuransi);
      y = drawRow(y, 'Total 1', item.total_1, true);
      y = drawRow(y, 'THR', item.thr);
      y = drawRow(y, 'Total 2', item.total_2, true);
      y = drawSection(y, '2. Pengurang');
      y = drawRow(y, 'Biaya Jabatan', item.biaya_jabatan);
      y = drawRow(y, 'Iuran Pensiun/JHT', item.iuran_pensiun_jht);
      y = drawRow(y, 'Iuran JHT Pegawai', item.iuran_jht_pegawai || 0);
      y = drawRow(y, 'Iuran JP Pegawai', item.iuran_jp_pegawai || 0);
      y = drawRow(y, 'Iuran Pensiun', item.iuran_pensiun || 0);
      y = drawRow(y, 'Total 3', item.total_3, true);
      y = drawSection(y, '3. PKP & PTKP');
      y = drawRow(y, 'Penghasilan Nett', item.penghasilan_netto_setahun);
      y = drawRow(y, 'PTKP ('+(item.ptkp_status||'TK/0')+')', item.ptkp);
      y = drawRow(y, 'PKP', item.pkp, true);
      doc.setFontSize(7); doc.text('PKP dibulatkan ribuan ke bawah', leftX, y); y += 5;
      y = drawSection(y, '4. PPh Progresif');
      [
        {key:'pph_lapisan_1',label:'5% (s.d Rp60jt)'},
        {key:'pph_lapisan_2',label:'15% (Rp60-250jt)'},
        {key:'pph_lapisan_3',label:'25% (Rp250-500jt)'},
        {key:'pph_lapisan_4',label:'30% (Rp500jt-5M)'},
        {key:'pph_lapisan_5',label:'35% (>Rp5M)'},
      ].forEach(l => { if(item[l.key] > 0) y = drawRow(y, l.label, item[l.key]); });
      if (!item.pph_lapisan_1 && !item.pph_lapisan_2 && !item.pph_lapisan_3 && !item.pph_lapisan_4 && !item.pph_lapisan_5) {
        doc.setFontSize(7); doc.text('Tidak ada lapisan (PKP=0)', leftX, y); y += 5;
      }
      y = drawRow(y, 'Total PPh Terutang', item.total_pph_terutang, true);
      y = drawRow(y, 'PPh Per Bulan', item.pph_perbulan, true); y += 4;
      doc.setFontSize(7);
      doc.text('Versi: '+(item.version||1)+' | Metode: '+(item.metode||'Progresif'), leftX, y);
    });
    doc.save(`pph21_${periode}.pdf`);
    setSnackbar('PDF berhasil diunduh');
  };

  const exportExcel = () => {
    if (data.length === 0) { setSnackbar('Tidak ada data'); return; }
    const rows = data.map((item, i) => ({
      NO: i + 1, NAMA: empName(item.employee || {}),
      'Gaji Pokok': item.gaji_bruto, 'Tunj. Jabatan': item.tunj_jabatan,
      'Tunj. Makan': item.tunj_makan, 'JHT Perusahaan': item.tunj_jht_perusahaan,
      'Tunj. PPh': item.tunj_pph, 'Premi Asuransi': item.premi_asuransi,
      'Total 1': item.total_1, THR: item.thr, 'Total 2': item.total_2,
      'Biaya Jabatan': item.biaya_jabatan, 'Iuran Pensiun/JHT': item.iuran_pensiun_jht,
      'Iuran JHT Peg': item.iuran_jht_pegawai, 'Iuran JP Peg': item.iuran_jp_pegawai,
      'Iuran Pensiun': item.iuran_pensiun, 'Total 3': item.total_3,
      'Nett Setahun': item.penghasilan_netto_setahun, PTKP: item.ptkp,
      'Status PTKP': item.ptkp_status, PKP: item.pkp,
      '5%': item.pph_lapisan_1, '15%': item.pph_lapisan_2,
      '25%': item.pph_lapisan_3, '30%': item.pph_lapisan_4,
      '35%': item.pph_lapisan_5, 'Total PPh': item.total_pph_terutang,
      'PPh/Bulan': item.pph_perbulan, Versi: item.version || 1,
    }));
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, 'PPh 21');
    XLSX.writeFile(wb, `pph21_${periode}.xlsx`);
    setSnackbar('Excel berhasil diunduh');
  };

  const handlePrint = () => window.print();

  return (
    <div>
      <div className="page-header">
        <div className="flex gap-4" style={{alignItems:'center'}}>
          <h2>PPh 21</h2>
          <span className="badge badge-blue">{perm.roleLabel}</span>
        </div>
        <div className="flex gap-2">
          <button className="btn btn-outline" onClick={exportPDF}>PDF</button>
          <button className="btn btn-outline" onClick={exportExcel}>Excel</button>
          <button className="btn btn-outline" onClick={handlePrint}>Print</button>
          <button className="btn btn-outline" onClick={() => setShowTerQuick(!showTerQuick)}>
            {showTerQuick ? 'Tutup TER' : 'Kalkulasi TER'}
          </button>
          {perm.can('canCrud') && <button className="btn btn-outline" onClick={() => setShowGenerateConfirm(true)} disabled={generating}>
            ⟳ Generate Periode Baru
          </button>}
          {perm.can('canCrud') && <button className="btn btn-primary" onClick={openAdd}>+ Tambah PPh 21</button>}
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

        <div className="flex gap-2" style={{marginBottom:12}}>
          <button className={`btn btn-sm ${view === 'detail' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setView('detail')}>Detail</button>
          <button className={`btn btn-sm ${view === 'ringkasan' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setView('ringkasan')}>Ringkasan</button>
          <button className={`btn btn-sm ${view === 'setting' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setView('setting')}>Setting PPh 21</button>
        </div>

        {view === 'setting' ? (
          <PPH21SettingComponent />
        ) : view === 'ringkasan' ? (
          <>
            {loading ? <div className="loading-wrap"><div className="spinner" /><p>Memuat data...</p></div> : data.length === 0 ? (
              <div className="empty-state"><h4>Belum ada data PPh 21</h4></div>
            ) : (
              <><div className="table-wrap">
                <table className="salary-table pphfix-table">
                  <thead>
                    <tr className="cluster-row">
                      <th className="cluster-identitas" colSpan={2}>Identitas</th>
                      <th className="cluster-pendapatan">Gaji Pokok</th>
                      <th className="cluster-tunjangan">Total 1</th>
                      <th className="cluster-potongan" colSpan={3}>PPH</th>
                      <th className="cluster-output">Output</th>
                    </tr>
                    <tr className="sub-header-row">
                      <th className="col-no">NO</th>
                      <th className="col-nama">NAMA</th>
                      <th className="col-gaji">Gaji Pokok</th>
                      <th className="col-bruto">Total 1</th>
                      <th className="col-pot">PKP</th>
                      <th className="col-metode" style={{width:60}}>Metode</th>
                      <th className="col-tunj">PPh/Bulan</th>
                      <th className="col-aksi" style={{width:60,textAlign:'center'}}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.map((r, i) => (
                      <tr key={r.id}>
                        <td className="col-no">{i + 1}</td>
                        <td className="col-nama">{empName(r.employee || {})}</td>
                        <td className="col-gaji">{formatRupiah(r.gaji_bruto)}</td>
                        <td className="col-bruto">{formatRupiah(r.total_1)}</td>
                        <td className="col-pot">{formatRupiah(r.pkp)}</td>
                        <td className="col-metode" style={{textAlign:'center'}}>
                          <span className={`badge ${r.metode === 'ter' ? 'badge-blue' : 'badge-orange'}`} style={{fontSize:10}}>
                            {r.metode === 'ter' ? 'TER' : 'Progresif'}
                          </span>
                        </td>
                        <td className="col-thp" style={{color:'var(--primary-dark)',fontWeight:800}}>{formatRupiah(r.pph_perbulan)}</td>
                        <td className="col-aksi" style={{textAlign:'center'}}>
                          <button className="btn btn-outline btn-sm" onClick={() => setDetailItem(r)}>Detail</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="total-row">
                      <td className="col-no"></td>
                      <td className="col-nama" style={{fontWeight:700}}>TOTAL</td>
                      <td className="col-gaji">{formatRupiah(data.reduce((s, i) => s + Number(i.gaji_bruto), 0))}</td>
                      <td className="col-bruto">{formatRupiah(data.reduce((s, i) => s + Number(i.total_1), 0))}</td>
                      <td className="col-pot">{formatRupiah(data.reduce((s, i) => s + Number(i.pkp), 0))}</td>
                      <td className="col-metode"></td>
                      <td className="col-thp">{formatRupiah(data.reduce((s, i) => s + Number(i.pph_perbulan), 0))}</td>
                      <td className="col-aksi"></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
              <div style={{marginTop:8,fontSize:11,color:'var(--gray-600)'}}>
                Klik "Detail" untuk rincian lengkap (tooltip, formula, sumber data).
              </div>
              </>
            )}

            {detailItem && (
              <div className="modal-overlay" onClick={() => setDetailItem(null)}>
                <div className="modal-content" onClick={e => e.stopPropagation()} style={{maxWidth:560,maxHeight:'85vh',overflowY:'auto'}}>
                  <div className="modal-header">
                    <h3>Detail PPh 21</h3>
                    <span style={{fontSize:11,color:'#999'}}>
                      Versi {detailItem.version || 1} | {detailItem.metode === 'ter' ? 'TER' : 'Progresif'}
                    </span>
                  </div>
                  <div className="modal-body">
                    <div style={{fontWeight:700,fontSize:15,marginBottom:4}}>{empName(detailItem.employee || {})}</div>
                    {detailItem.sumber_data && Array.isArray(detailItem.sumber_data) && (
                      <div style={{fontSize:10,color:'#888',marginBottom:12,display:'flex',flexWrap:'wrap',gap:4}}>
                        {(detailItem.sumber_data as Array<Record<string, unknown>>).slice(0, 6).map((s, i) => (
                          <span key={i} style={{background:'#f0f0f0',padding:'1px 6px',borderRadius:4}}>
                            {s.label as string}: {s.sumber_label as string || '\u2014'}
                          </span>
                        ))}
                      </div>
                    )}
                    {renderDetail(detailItem)}
                  </div>
                  <div className="modal-footer">
                    <button className="btn btn-outline" onClick={() => setDetailItem(null)}>Tutup</button>
                  </div>
                </div>
              </div>
            )}
          </>
        ) : (
        <>
        {showTerQuick && (
          <div className="card" style={{marginBottom:16}}>
            <div className="card-body">
              <h4 style={{marginBottom:12}}>Kalkulasi Cepat PPh 21 Metode TER (PP 58/2023)</h4>
              <div className="form-row">
                <div className="form-group">
                  <label>Penghasilan Bruto Bulanan</label>
                  <input className="form-input" type="number" value={terForm.gaji_bruto}
                    onChange={e => setTerForm({...terForm, gaji_bruto: e.target.value})} placeholder="Rp" />
                </div>
                <div className="form-group">
                  <label>Status PTKP</label>
                  <div className="dropdown" style={{width:'100%'}}>
                    <button className="dropdown-trigger" style={{width:'100%',justifyContent:'space-between'}}
                      onClick={() => setShowPtkp(!showPtkp)}>{terForm.ptkp_status} ▾</button>
                    {showPtkp && <div className="dropdown-menu" style={{width:'100%'}}>
                      {PTKP_OPTIONS.map(p => (<div key={p} className="dropdown-item" onClick={() => { setTerForm({...terForm, ptkp_status: p}); setShowPtkp(false); }}>{p}</div>))}
                    </div>}
                  </div>
                </div>
              </div>
              <button className="btn btn-primary" onClick={async () => {
                if (!terForm.gaji_bruto) return setSnackbar('Masukkan gaji bruto');
                try {
                  const res = await api.post('/pph21/ter/calculate', { gaji_bruto: parseFloat(terForm.gaji_bruto), ptkp_status: terForm.ptkp_status });
                  setTerResult(res.data.data);
                } catch (err: unknown) { setSnackbar(err instanceof Error ? err.message : 'Gagal kalkulasi TER'); }
              }}>Hitung</button>
              {terResult && (
                <div style={{marginTop:12,padding:12,background:'var(--gray-50)',borderRadius:8}}>
                  <div className="pph21-row"><span>Kategori TER</span><span><strong>{terResult.kategori_label as string} ({terResult.kategori_ter as string})</strong></span></div>
                  <div className="pph21-row"><span>Tarif Efektif</span><span><strong>{terResult.tarif_efektif as number}%</strong></span></div>
                  <div className="pph21-row pph21-total"><span>PPh 21 TER (per bulan)</span><span><strong>{formatRupiah(terResult.pph_ter as number)}</strong></span></div>
                  <div style={{fontSize:11,color:'var(--gray-500)',marginTop:8}}>
                    Bruto Rp {parseFloat(terForm.gaji_bruto).toLocaleString('id-ID')} x {terResult.tarif_efektif as number}% = {formatRupiah(terResult.pph_ter as number)}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
        <div ref={printRef} id="pph21-print-area" className="pph21-print-area">
          <div className="pph21-print-title">
            <div>PT. BPRS MITRA AGRO USAHA</div>
            <div>{title}</div>
          </div>
          {data.map((item, idx) => <Rprint key={item.id} item={item} idx={idx} />)}
        </div>

        {loading ? <div className="loading-wrap"><div className="spinner" /><p>Sedang Memuat data...</p></div> : (
          data.length === 0 ? (
            <div className="empty-state"><h4>Belum ada data PPh 21</h4><p>Tekan + Tambah PPh 21 untuk menambah</p></div>
          ) : data.map(item => {
            const isExpanded = expandedId === item.id;
            return (
              <div key={item.id} className="card pph21-card">
                <div className="card-header card-clickable" onClick={() => setExpandedId(isExpanded ? null : item.id)}>
                  <div className="flex items-center justify-between">
                    <div>
                      <strong style={{color:'var(--primary-dark)'}}>{empName(item.employee || {})}</strong>
                      <span className={`badge ${item.metode === 'ter' ? 'badge-blue' : 'badge-orange'}`} style={{marginLeft:8,fontSize:10}}>
                        {item.metode === 'ter' ? 'TER' : 'Progresif'}
                      </span>
                      <span style={{fontSize:9,color:'#999',marginLeft:6}}>v{item.version || 1}</span>
                    </div>
                    <div className="flex gap-3 items-center">
                      <span style={{fontSize:12}} className="text-muted">PPh/bulan: <strong className="text-primary">{formatRupiah(item.pph_perbulan)}</strong></span>
                      <ApprovalStatus
                        model="pph21"
                        id={item.id}
                        verifiedBy={item.verified_by}
                        verifiedAt={item.verified_at}
                        approvedBy={item.approved_by}
                        approvedAt={item.approved_at}
                        onUpdate={() => fetchData()}
                      />
                      <span style={{color:'var(--gray-500)',fontSize:12}}>{isExpanded ? '\u25b2' : '\u25bc'}</span>
                    </div>
                  </div>
                </div>
                {isExpanded && renderDetail(item)}
                {isExpanded && (
                  <div className="card-footer pph21-actions">
                    {perm.can('canCrud') && <button className="btn btn-outline btn-sm" onClick={() => openEdit(item)}>Edit</button>}
                    {perm.can('canDelete') && <button className="btn btn-danger btn-sm" onClick={() => handleDelete(item)}>Hapus</button>}
                  </div>
                )}
              </div>
            );
          })
        )}
        </>
      )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{maxWidth:650}}>
            <div className="modal-header"><h3>{editing ? 'Edit PPh 21' : 'Tambah PPh 21'}</h3></div>
            <div className="modal-body" style={{maxHeight:'70vh',overflowY:'auto'}}>
              <div className="form-group">
                <label>Karyawan</label>
                <div className="dropdown" style={{width:'100%'}}>
                  <button className="dropdown-trigger" style={{width:'100%',justifyContent:'space-between'}}
                    onClick={() => setShowEmp(!showEmp)}>
                    {form.employee_id ? (employees.find(e => e.id === parseInt(form.employee_id))?.user?.name || 'Terpilih') : 'Pilih Karyawan'} ▾
                  </button>
                  {showEmp && <div className="dropdown-menu" style={{width:'100%',maxHeight:250,overflowY:'auto'}}>
                    {employees.map(emp => (
                      <div key={emp.id} className="dropdown-item" onClick={() => { setForm({...form, employee_id: String(emp.id)}); setShowEmp(false); fetchAutoFill(String(emp.id)); }}>
                        {empName(emp)} ({emp.nik}){emp.grade ? ' ['+emp.grade+']' : ''}
                      </div>
                    ))}
                  </div>}
                </div>
                {fetchingAuto && <span style={{fontSize:11,color:'#999'}}>Memuat data otomatis...</span>}
                {autoFillData && !fetchingAuto && (
                  <div style={{marginTop:4,fontSize:10,color:'#888',display:'flex',flexWrap:'wrap',gap:4}}>
                    {(autoFillData as Record<string, unknown>).komponen && Array.isArray((autoFillData as Record<string, unknown>).komponen) &&
                      ((autoFillData as Record<string, unknown>).komponen as Array<Record<string, unknown>>).slice(0, 8).map((k, i) => (
                        <span key={i} style={{background:'#E8F5E9',padding:'1px 5px',borderRadius:3}}>
                          {k.label as string}: {k.terisi ? 'Rp'+Number(k.nilai).toLocaleString('id-ID') : '\u2014'}
                        </span>
                    ))}
                  </div>
                )}
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Metode</label>
                  <div className="dropdown" style={{width:'100%'}}>
                    <button className="dropdown-trigger" style={{width:'100%',justifyContent:'space-between'}}
                      onClick={() => setShowTerForm(!showTerForm)}>
                      {form.metode === 'ter' ? 'TER (PP 58/2023)' : form.metode === 'fixed' ? 'Fixed (Manual)' : 'Progresif'} ▾
                    </button>
                    {showTerForm && <div className="dropdown-menu" style={{width:'100%'}}>
                      <div className="dropdown-item" onClick={() => { setForm({...form, metode: 'progressive'}); setShowTerForm(false); }}>Progresif</div>
                      <div className="dropdown-item" onClick={() => { setForm({...form, metode: 'ter'}); setShowTerForm(false); }}>TER (PP 58/2023)</div>
                      <div className="dropdown-item" onClick={() => { setForm({...form, metode: 'fixed'}); setShowTerForm(false); }}>Fixed (Manual)</div>
                    </div>}
                  </div>
                </div>
              </div>
              {form.metode === 'ter' ? (
                <div>
                  <div className="pph21-section-title" style={{fontSize:13}}>Input TER (PP 58/2023)</div>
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
                  <p style={{fontSize:11,color:'var(--gray-500)',marginTop:4}}>Metode TER: Bruto x Tarif Efektif Bulanan (PP 58/2023).</p>
                </div>
              ) : form.metode === 'fixed' ? (
                <div>
                  <div className="pph21-section-title" style={{fontSize:13}}>Input Fixed (Manual)</div>
                  <div className="form-group"><label>PPh Per Bulan (Fixed)</label><input className="form-input" type="number" value={form.pph_perbulan} onChange={e => setForm({...form, pph_perbulan: e.target.value})} /></div>
                  <p style={{fontSize:11,color:'var(--gray-500)',marginTop:4}}>Metode Fixed: Input langsung nominal PPh per bulan.</p>
                </div>
              ) : (
              <React.Fragment>
                <div className="pph21-section-title" style={{fontSize:13}}>1. Pendapatan Bruto (Bulanan)</div>
                <div className="form-row">
                  <div className="form-group"><label>Gaji Pokok/Honor</label><input className="form-input" type="number" value={form.gaji_bruto} onChange={e => setForm({...form, gaji_bruto: e.target.value})} /></div>
                  <div className="form-group"><label>Tunj. Jabatan</label><input className="form-input" type="number" value={form.tunj_jabatan} onChange={e => setForm({...form, tunj_jabatan: e.target.value})} /></div>
                </div>
                <div className="form-row">
                  <div className="form-group"><label>Tunj. Makan</label><input className="form-input" type="number" value={form.tunj_makan} onChange={e => setForm({...form, tunj_makan: e.target.value})} /></div>
                  <div className="form-group"><label>JHT Perusahaan</label><input className="form-input" type="number" value={form.tunj_jht_perusahaan} onChange={e => setForm({...form, tunj_jht_perusahaan: e.target.value})} /></div>
                </div>
                <div className="form-row">
                  <div className="form-group"><label>Tunj. PPh (Gross-Up)</label><input className="form-input" type="number" value={form.tunj_pph} onChange={e => setForm({...form, tunj_pph: e.target.value})} /></div>
                  <div className="form-group"><label>Premi Asuransi</label><input className="form-input" type="number" value={form.premi_asuransi} onChange={e => setForm({...form, premi_asuransi: e.target.value})} /></div>
                </div>
                <div className="pph21-section-title" style={{fontSize:13}}>2. THR & Pengurang</div>
                <div className="form-row">
                  <div className="form-group"><label>THR (setahun)</label><input className="form-input" type="number" value={form.thr} onChange={e => setForm({...form, thr: e.target.value})} /></div>
                  <div className="form-group"><label>Iuran Pensiun/JHT (bln)</label><input className="form-input" type="number" value={form.iuran_pensiun_jht} onChange={e => setForm({...form, iuran_pensiun_jht: e.target.value})} /></div>
                </div>
                <div className="form-row">
                  <div className="form-group"><label>Iuran JHT Pegawai (bln)</label><input className="form-input" type="number" value={form.iuran_jht_pegawai} onChange={e => setForm({...form, iuran_jht_pegawai: e.target.value})} /></div>
                  <div className="form-group"><label>Iuran JP Pegawai (bln)</label><input className="form-input" type="number" value={form.iuran_jp_pegawai} onChange={e => setForm({...form, iuran_jp_pegawai: e.target.value})} /></div>
                </div>
                <div className="form-row">
                  <div className="form-group"><label>Iuran Pensiun (bln)</label><input className="form-input" type="number" value={form.iuran_pensiun} onChange={e => setForm({...form, iuran_pensiun: e.target.value})} /></div>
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
              </React.Fragment>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setShowModal(false)}>Batal</button>
              <button className="btn btn-primary" onClick={handleSave}>Simpan</button>
            </div>
          </div>
        </div>
      )}

      {snackbar && <div className="snackbar"><span>{snackbar}</span><button className="snackbar-close" onClick={() => setSnackbar(null)}>x</button></div>}

      {showGenerateConfirm && (
        <div className="modal-overlay" onClick={() => setShowGenerateConfirm(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 420, textAlign: 'center' }}>
            <div className="modal-header" style={{ justifyContent: 'center' }}><h3>Generate Periode Baru</h3></div>
            <div className="modal-body">
              <p style={{ fontSize: 14, color: '#666', margin: '0 0 6px' }}>
                Salin data PPh 21 dari <strong>{periode}</strong> ke bulan berikutnya secara otomatis?
              </p>
              <p style={{ fontSize: 12, color: '#999', margin: '0 0 16px' }}>
                Data yang sudah ada di periode berikutnya tidak akan ditimpa.
                Hasil generate bisa diedit seperti biasa.
              </p>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
                <button className="btn btn-outline" onClick={() => setShowGenerateConfirm(false)}>Batal</button>
                <button className="btn btn-primary" onClick={handleGenerateNextPeriod} disabled={generating}>
                  {generating ? 'Memproses...' : 'Generate'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

