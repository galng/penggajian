import { useState, useCallback, useEffect } from 'react';
import api from '../services/api';
import { getMonthOptions, getPeriodeLabel, formatRupiah } from '../utils/format';
import { usePermission } from '../hooks/usePermission';
import { useToast } from '../components/Toast';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import QRCode from 'qrcode';
import ThrSlipView, { ThrSlipData } from '../components/ThrSlipView';

const monthOptions = getMonthOptions();
const now = new Date();
const curYear = String(now.getFullYear());
const curMonth = String(now.getMonth() + 1).padStart(2, '0');
const yearOptions: { label: string; value: string }[] = [];
for (let y = parseInt(curYear) - 2; y <= parseInt(curYear) + 1; y++) {
  yearOptions.push({ label: String(y), value: String(y) });
}

interface Employee {
  id: number;
  nik?: string;
  position?: string;
  employment_status?: string;
  user?: { name?: string };
}

interface Payroll {
  id: number;
  employee_id: number;
  status: string;
}

interface ThrItem {
  id: number;
  employee_id: number;
}

interface SlipData {
  id: number;
  uuid?: string;
  status: string;
  total_pendapatan: number;
  total_potongan: number;
  gaji_bersih: number;
  detail_pendapatan?: Record<string, number>;
  detail_potongan?: Record<string, number>;
}

const LABEL_MAP: Record<string, string> = {
  gaji_pokok: 'Gaji Pokok',
  tunj_fungsional: 'Tunj. Fungsional',
  tunj_komunikasi: 'Tunj. Komunikasi',
  tunj_struktural: 'Tunj. Struktural',
  tunj_jobdesc: 'Tunj. Job Desc',
  tunj_kendaraan: 'Tunj. Kendaraan',
  tunj_pendidikan: 'Tunj. Pendidikan',
  tunj_masakerja: 'Tunj. Masa Kerja',
  tunj_insentif: 'Tunj. Insentif',
  tunj_makan: 'Tunj. Makan',
  tunj_pph: 'Tunj. PPh',
  tunj_jamsostek: 'Tunj. Jamsostek',
  total_bruto: 'Total Bruto',
  tunj_makan_absensi: 'Tunj. Makan Absensi',
  transport_absensi: 'Tunj. Transport',
  insentif_produktivitas: 'Insentif Produktivitas',
  insentif_deposito: 'Insentif Deposito',
  insentif_tambahan: 'Insentif Tambahan',
  lembur: 'Lembur',
  bonus_makan_lembur: 'Bonus Makan Lembur',
  pot_angsuran: 'Pot. Angsuran',
  pot_pph: 'Pot. PPh',
  pot_bpjs: 'Pot. BPJS',
  bpjs_pegawai: 'BPJS Pegawai',
  pph_perbulan: 'PPh 21 per Bulan',
  angsuran_pinjaman: 'Angsuran Pinjaman',
  angsuran_reguler: 'Angsuran Reguler',
  angsuran_qardhul: 'Angsuran Qardhul',
  total_potongan: 'Total Potongan',
  pph_lapisan_1: 'PPh Lapisan 1 (5%)',
  pph_lapisan_2: 'PPh Lapisan 2 (15%)',
  pph_lapisan_3: 'PPh Lapisan 3 (25%)',
  pph_lapisan_4: 'PPh Lapisan 4 (30%)',
  total_pph_terutang: 'Total PPh Terutang',
  jht_pegawai: 'JHT Pegawai (2%)',
  jp_pegawai: 'JP Pegawai (1%)',
};

const PENDAPATAN_KEYS = ['gaji_pokok','tunj_fungsional','tunj_komunikasi','tunj_struktural','tunj_jobdesc','tunj_kendaraan','tunj_pendidikan','tunj_masakerja','tunj_insentif','tunj_makan','tunj_pph','tunj_jamsostek','total_bruto','tunj_makan_absensi','transport_absensi','insentif_produktivitas','insentif_deposito','insentif_tambahan','lembur','bonus_makan_lembur'];

const POTONGAN_KEYS = ['pot_angsuran','pot_pph','pot_bpjs','bpjs_pegawai','pph_perbulan','angsuran_pinjaman','jht_pegawai','jp_pegawai'];

export default function PaySlipPage() {
  const { can } = usePermission();
  const { showToast } = useToast();
  const [view, setView] = useState('dashboard');
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [payrolls, setPayrolls] = useState<Payroll[]>([]);
  const [slip, setSlip] = useState<SlipData | null>(null);
  const [thrItems, setThrItems] = useState<ThrItem[]>([]);
  const [thrSlip, setThrSlip] = useState<ThrSlipData | null>(null);
  const [month, setMonth] = useState(curMonth);
  const [year, setYear] = useState(curYear);
  const [loading, setLoading] = useState(false);
  const [loadingAction, setLoadingAction] = useState(false);
  const [namaDiserahkan, setNamaDiserahkan] = useState('');
  const [namaMenyetujui, setNamaMenyetujui] = useState('');
  const [namaPenerima, setNamaPenerima] = useState('');
  const [docHash, setDocHash] = useState('');

  const periode = `${year}-${month}`;

  const fetchEmployees = useCallback(async () => {
    try {
      const res = await api.get('/employees', { params: { per_page: 200 } });
      setEmployees(res.data.data?.data || res.data.data || []);
    } catch (err: unknown) {
      showToast('Gagal memuat data karyawan', 'error');
    }
  }, []);

  const fetchPayrolls = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/payrolls', { params: { periode, per_page: 200 } });
      setPayrolls(res.data.data?.data || res.data.data || []);
    } catch (err: unknown) {
      showToast('Gagal memuat data slip gaji', 'error');
    } finally {
      setLoading(false);
    }
  }, [periode]);

  const fetchThrItems = useCallback(async () => {
    try {
      const res = await api.get('/thr', { params: { periode, per_page: 1000 } });
      const items = res.data.data?.data || res.data.data || [];
      setThrItems(items.map((t: ThrItem) => ({ id: t.id, employee_id: t.employee_id })));
    } catch { setThrItems([]); }
  }, [periode]);

  const handleOpenThrSlip = async (thrId: number) => {
    try {
      const res = await api.get(`/thr/${thrId}/slip`);
      setThrSlip(res.data?.data || res.data);
    } catch (err: unknown) {
      showToast('Gagal memuat slip THR', 'error');
    }
  };

  const computeHash = async (data: string): Promise<string> => {
    const encoder = new TextEncoder();
    const buf = await crypto.subtle.digest('SHA-256', encoder.encode(data));
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  };

  const fetchSlip = useCallback(async (emp: Employee) => {
    setLoadingAction(true);
    try {
      const res = await api.get('/payrolls/slip', {
        params: { employee_id: emp.id, periode },
      });
      const data = res.data.data || res.data;
      setSlip(data);
      setSelectedEmployee(emp);
      const empName = emp.user?.name || emp.nik || '';
      setNamaPenerima(empName);
      if (data.uuid && data.total_pendapatan != null) {
        const raw = `${data.uuid}|${emp.id}|${periode}|${data.total_pendapatan}|${data.total_potongan}|${data.gaji_bersih}`;
        computeHash(raw).then(h => setDocHash(h));
      }
      setView('detail');
    } catch (err: unknown) {
      showToast('Gagal memuat slip gaji', 'error');
      setSlip(null);
    } finally {
      setLoadingAction(false);
    }
  }, [periode]);

  useEffect(() => { fetchEmployees(); }, [fetchEmployees]);
  useEffect(() => { fetchPayrolls(); }, [fetchPayrolls]);
  useEffect(() => { fetchThrItems(); }, [fetchThrItems]);

  const thrMap: Record<number, number> = {};
  thrItems.forEach(t => { thrMap[t.employee_id] = t.id; });

  const payrollMap: Record<number, Payroll> = {};
  payrolls.forEach(p => { payrollMap[p.employee_id] = p; });

  const getEmpPayroll = (empId: number) => payrollMap[empId] || null;
  const getEmpStatus = (empId: number) => {
    const p = getEmpPayroll(empId);
    return p ? p.status : null;
  };

  const handleGenerateAll = async () => {
    setLoadingAction(true);
    try {
      const res = await api.post('/payrolls/generate-all', { periode });
      showToast(res.data.message || 'Semua slip gaji berhasil dibuat', 'success');
      await fetchPayrolls();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      showToast(msg || 'Gagal generate slip', 'error');
    } finally {
      setLoadingAction(false);
    }
  };

  const handleSyncStatus = async () => {
    setLoadingAction(true);
    try {
      const res = await api.post('/payrolls/sync-status', { periode });
      showToast(res.data.message || 'Sinkronisasi status selesai', 'success');
      await fetchPayrolls();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      showToast(msg || 'Gagal sinkronkan status', 'error');
    } finally {
      setLoadingAction(false);
    }
  };

  const handleGenerateOne = async (emp: Employee) => {
    setLoadingAction(true);
    try {
      await api.post('/payrolls/generate', { employee_id: emp.id, periode });
      showToast('Slip gaji berhasil dibuat', 'success');
      await fetchPayrolls();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      showToast(msg || 'Gagal generate slip', 'error');
    } finally {
      setLoadingAction(false);
    }
  };

  const handleDelete = async (payrollId: number) => {
    if (!window.confirm('Hapus slip gaji ini?')) return;
    setLoadingAction(true);
    try {
      await api.delete(`/payrolls/${payrollId}`);
      showToast('Slip gaji berhasil dihapus', 'success');
      await fetchPayrolls();
    } catch (err: unknown) {
      showToast('Gagal hapus slip', 'error');
    } finally {
      setLoadingAction(false);
    }
  };

  const formatDate = () => {
    const d = new Date();
    const months = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
  };

  const generatePDF = async () => {
    if (!slip) return;
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const margin = 15;
    const contentW = pageW - margin * 2;
    const baseUrl = window.location.origin;
    const uuid = slip.uuid || '';

    const qrBase = `SLIP:${slip.id}|UUID:${uuid}|EMP:${selectedEmployee?.id}|PER:${periode}|STS:${slip.status}`;
    const qrText = docHash
      ? `${qrBase}|HASH:${docHash}|VERIFY:${baseUrl}/api/payrolls/slip/verify?uuid=${uuid}`
      : qrBase;

    let qrDataURL = '';
    try {
      qrDataURL = await QRCode.toDataURL(qrText, { width: 80, margin: 1, color: { dark: '#1a1a1a', light: '#ffffff' } });
    } catch (e) {}

    doc.saveGraphicsState();
    doc.setGState(new doc.GState({ opacity: 0.06 }));
    doc.setFontSize(36);
    doc.setTextColor(100, 100, 100);
    doc.text('DOKUMEN DIGITAL', pageW / 2, pageH / 3, { align: 'center', angle: -45 });
    doc.text('TANDA TANGAN ELEKTRONIK', pageW / 2, (pageH / 3) * 2, { align: 'center', angle: -45 });
    doc.restoreGraphicsState();

    let y = margin + 10;

    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('PT. BPRS Mitra Agro Usaha', pageW / 2, y, { align: 'center' });
    y += 7;
    doc.setFontSize(12);
    doc.text('SLIP GAJI', pageW / 2, y, { align: 'center' });
    y += 5;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(getPeriodeLabel(periode), pageW / 2, y, { align: 'center' });
    y += 5;

    if (qrDataURL) {
      doc.addImage(qrDataURL, 'PNG', pageW - margin - 25, margin + 8, 22, 22);
    }

    doc.setFontSize(6);
    doc.setTextColor(100);
    doc.text(`UUID: ${uuid || '-'}`, pageW - margin - 25, margin + 32, { align: 'center' });

    y += 2;
    doc.setDrawColor(79, 70, 229);
    doc.setLineWidth(0.5);
    doc.line(margin, y, pageW - margin, y);
    y += 5;

    const emp = selectedEmployee || {};
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    const infoLines: string[][] = [
      ['NIK', `: ${emp.nik || '-'}`, 'Nama', `: ${emp.user?.name || emp.nik || '-'}`],
      ['Jabatan', `: ${emp.position || '-'}`, 'Status', `: ${emp.employment_status || '-'}`],
      ['Periode', `: ${getPeriodeLabel(periode)}`, 'UUID', `: ${uuid || '-'}`],
    ];
    infoLines.forEach(row => {
      doc.text(row[0], margin, y);
      doc.text(row[1], margin + 18, y);
      doc.text(row[2], margin + 80, y);
      doc.text(row[3], margin + 98, y);
      y += 5;
    });

    doc.setDrawColor(79, 70, 229);
    doc.setLineWidth(0.3);
    doc.line(margin, y, pageW - margin, y);
    y += 4;

    const pendapatan = slip.detail_pendapatan || {};
    const potongan = slip.detail_potongan || {};

    const pendapatanRows = PENDAPATAN_KEYS
      .filter(k => parseFloat(String(pendapatan[k] || 0)) > 0)
      .map(k => [LABEL_MAP[k] || k, formatRupiah(pendapatan[k])]);

    const potonganRows = POTONGAN_KEYS
      .filter(k => parseFloat(String(potongan[k] || 0)) > 0)
      .map(k => [LABEL_MAP[k] || k, formatRupiah(potongan[k])]);

    const colW = contentW / 2 - 3;
    const pendBody = pendapatanRows.map(r => [r[0], r[1]]);
    pendBody.push(['Total Pendapatan', formatRupiah(slip.total_pendapatan || 0)]);

    doc.autoTable({
      startY: y,
      head: [['PENDAPATAN', '']],
      body: pendBody,
      theme: 'plain',
      styles: { fontSize: 8, cellPadding: 1.5 },
      headStyles: { fontStyle: 'bold', fontSize: 9, fillColor: [79, 70, 229], textColor: 255 },
      columnStyles: { 0: { cellWidth: colW * 0.6 }, 1: { cellWidth: colW * 0.4, halign: 'right' } },
      margin: { left: margin, right: pageW / 2 + margin / 2 },
      tableWidth: colW + 4,
    });

    const pendEndY = doc.lastAutoTable.finalY;

    const potBody = potonganRows.map(r => [r[0], r[1]]);
    potBody.push(['Total Potongan', formatRupiah(slip.total_potongan || 0)]);

    doc.autoTable({
      startY: y,
      head: [['POTONGAN', '']],
      body: potBody,
      theme: 'plain',
      styles: { fontSize: 8, cellPadding: 1.5 },
      headStyles: { fontStyle: 'bold', fontSize: 9, fillColor: [211, 47, 47], textColor: 255 },
      columnStyles: { 0: { cellWidth: colW * 0.6 }, 1: { cellWidth: colW * 0.4, halign: 'right' } },
      margin: { left: pageW / 2 + margin / 2, right: margin },
      tableWidth: colW + 4,
    });

    y = Math.max(pendEndY, doc.lastAutoTable.finalY) + 6;

    doc.setDrawColor(79, 70, 229);
    doc.setLineWidth(0.5);
    doc.line(margin, y, pageW - margin, y);
    y += 4;

    doc.setFontSize(9);
    const summary: string[][] = [
      ['Total Pendapatan', formatRupiah(slip.total_pendapatan || 0)],
      ['Total Potongan', formatRupiah(slip.total_potongan || 0)],
    ];
    summary.forEach((r, i) => {
      doc.setFont('helvetica', 'normal');
      doc.text(r[0], margin, y);
      doc.text(r[1], pageW - margin, y, { align: 'right' });
      y += 5;
    });

    doc.setDrawColor(79, 70, 229);
    doc.setLineWidth(0.5);
    doc.line(margin, y, pageW - margin, y);
    y += 4;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('GAJI BERSIH', margin, y);
    doc.text(formatRupiah(slip.gaji_bersih || 0), pageW - margin, y, { align: 'right' });
    y += 16;

    const sigW = 55;
    const sigStartX = (pageW - sigW * 3) / 2;
    const sigNama = [
      namaDiserahkan || '(........................)',
      namaMenyetujui || '(........................)',
      namaPenerima || selectedEmployee?.user?.name || selectedEmployee?.nik || '(........................)',
    ];
    const sigJabatan = ['Manager Operational', 'Direktur Utama', ''];
    const sigLabels = ['Diserahkan', 'Menyetujui', 'Penerima'];
    sigLabels.forEach((label, i) => {
      const x = sigStartX + i * sigW;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.text(label, x + sigW / 2, y, { align: 'center' });
    });
    y += 8;
    sigNama.forEach((name, i) => {
      const x = sigStartX + i * sigW;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.text(name, x + sigW / 2, y, { align: 'center' });
    });
    y += 5;
    sigJabatan.forEach((jab, i) => {
      if (!jab) return;
      const x = sigStartX + i * sigW;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.text(jab, x + sigW / 2, y, { align: 'center' });
    });
    y += 2;
    doc.setDrawColor(0);
    doc.setLineWidth(0.3);
    sigLabels.forEach((_, i) => {
      const x = sigStartX + i * sigW;
      doc.line(x, y, x + sigW, y);
    });
    y += 12;

    doc.setFontSize(7);
    doc.setTextColor(100);
    doc.text(`Dicetak: ${formatDate()}`, margin, y);

    doc.setFontSize(6);
    doc.setTextColor(130);
    doc.text(`ID: ${slip.id} | UUID: ${uuid} | Status: ${slip.status}`, margin, pageH - 10);

    doc.save(`Slip_Gaji_${selectedEmployee?.user?.name || selectedEmployee?.nik}_${periode}.pdf`);
  };

  const handleCetak = () => {
    window.print();
  };

  if (thrSlip) {
    return <ThrSlipView slip={thrSlip} onBack={() => setThrSlip(null)} />;
  }

  // Detail view
  if (view === 'detail' && selectedEmployee) {
    const empName = selectedEmployee?.user?.name || selectedEmployee?.nik || '';

    const getPendapatanList = () => {
      if (!slip || !slip.detail_pendapatan) return [];
      const dp = slip.detail_pendapatan;
      return PENDAPATAN_KEYS
        .filter(k => parseFloat(String(dp[k] || 0)) > 0)
        .map(k => ({ label: LABEL_MAP[k] || k.replace(/_/g,' ').replace(/\b\w/g, c => c.toUpperCase()), value: dp[k] }));
    };

    const getPotonganList = () => {
      if (!slip || !slip.detail_potongan) return [];
      const dp = slip.detail_potongan;
      return POTONGAN_KEYS
        .filter(k => parseFloat(String(dp[k] || 0)) > 0)
        .map(k => ({ label: LABEL_MAP[k] || k.replace(/_/g,' ').replace(/\b\w/g, c => c.toUpperCase()), value: dp[k] }));
    };

    const totalPendapatan = slip ? (parseFloat(String(slip.total_pendapatan)) || 0) : 0;
    const totalPotongan = slip ? (parseFloat(String(slip.total_potongan)) || 0) : 0;
    const gajiBersih = slip ? (parseFloat(String(slip.gaji_bersih)) || 0) : 0;

    return (
      <div className="pay-slip-page">
        <div className="page-header">
          <div className="flex gap-4" style={{ alignItems: 'center' }}>
            <button className="btn btn-outline" onClick={() => { setView('dashboard'); setSlip(null); }}>
              &larr; Kembali
            </button>
            <h2>Slip Gaji - {empName}</h2>
          </div>
          <div className="flex gap-4">
            {thrMap[selectedEmployee.id] && (
              <button className="btn btn-outline" onClick={() => handleOpenThrSlip(thrMap[selectedEmployee.id])}>
                Slip THR
              </button>
            )}
            {slip && (
              <>
                <button className="btn btn-primary" onClick={generatePDF}>Download PDF</button>
                <button className="btn btn-outline" onClick={handleCetak}>Cetak</button>
              </>
            )}
          </div>
        </div>
        <div className="page-body">
          {loadingAction ? (
            <div className="loading-wrap"><div className="spinner" /><p>Memuat slip gaji...</p></div>
          ) : !slip ? (
            <div className="empty-state"><h4>Data Tidak Tersedia</h4><p>Slip gaji untuk periode ini belum tersedia</p></div>
          ) : (
            <div className="slip-wrap" id="slip-print-area">
              <div className="slip-card">
                <div className="slip-header">
                  <div className="company">PT. BPRS Mitra Agro Usaha</div>
                  <div className="title">SLIP GAJI</div>
                  <div className="subtitle">{getPeriodeLabel(periode)}</div>
                </div>
                <hr className="slip-divider" />
                <div className="slip-info">
                  <span className="il">NIK</span>
                  <span className="iv">: {selectedEmployee?.nik || '-'}</span>
                  <span className="il">Nama</span>
                  <span className="iv">: {empName || '-'}</span>
                  <span className="il">Jabatan</span>
                  <span className="iv">: {selectedEmployee?.position || '-'}</span>
                  <span className="il">Status</span>
                  <span className="iv">: {selectedEmployee?.employment_status || '-'}</span>
                  <span className="il">Periode</span>
                  <span className="iv">: {getPeriodeLabel(periode)}</span>
                  <span className="il">UUID</span>
                  <span className="iv">: {slip?.uuid ? slip.uuid.substring(0, 8) + '...' : '-'}</span>
                </div>
                <hr className="slip-divider" />
                <div className="slip-body">
                  <div className="slip-col">
                    <div className="slip-col-title">PENDAPATAN</div>
                    {getPendapatanList().map((item, i) => (
                      <div key={i} className="slip-item">
                        <span className="sl">{item.label}</span>
                        <span className="sv">{formatRupiah(item.value)}</span>
                      </div>
                    ))}
                    <hr className="slip-divider" style={{ margin: '6px 0' }} />
                    <div className="slip-total" style={{ color: '#4F46E5' }}>
                      <span>Total Pendapatan</span>
                      <span>{formatRupiah(totalPendapatan)}</span>
                    </div>
                  </div>
                  <div className="slip-col">
                    <div className="slip-col-title">POTONGAN</div>
                    {getPotonganList().map((item, i) => (
                      <div key={i} className="slip-item">
                        <span className="sl">{item.label}</span>
                        <span className="sv" style={{ color: '#D32F2F' }}>{formatRupiah(item.value)}</span>
                      </div>
                    ))}
                    <hr className="slip-divider" style={{ margin: '6px 0' }} />
                    <div className="slip-total" style={{ color: '#D32F2F' }}>
                      <span>Total Potongan</span>
                      <span>{formatRupiah(totalPotongan)}</span>
                    </div>
                  </div>
                </div>
                <hr className="slip-divider" />
                <div className="slip-footer">
                  <div className="sf-row">
                    <span>Total Pendapatan</span>
                    <span>{formatRupiah(totalPendapatan)}</span>
                  </div>
                  <div className="sf-row">
                    <span>Total Potongan</span>
                    <span style={{ color: '#D32F2F' }}>{formatRupiah(totalPotongan)}</span>
                  </div>
                  <hr className="slip-divider" style={{ margin: '6px 0' }} />
                  <div className="sf-row">
                    <span className="bersih">GAJI BERSIH</span>
                    <span className="bersih-val">{formatRupiah(gajiBersih)}</span>
                  </div>
                </div>
                <div className="slip-sign">
                  <div className="ss-col">
                    <div className="ss-label">Diserahkan</div>
                    <div className="ss-space" />
                    <input className="ss-input" value={namaDiserahkan} onChange={e => setNamaDiserahkan(e.target.value)} placeholder="Nama" />
                    <div className="ss-jabatan">Manager Operational</div>
                  </div>
                  <div className="ss-col">
                    <div className="ss-label">Menyetujui</div>
                    <div className="ss-space" />
                    <input className="ss-input" value={namaMenyetujui} onChange={e => setNamaMenyetujui(e.target.value)} placeholder="Nama" />
                    <div className="ss-jabatan">Direktur Utama</div>
                  </div>
                  <div className="ss-col">
                    <div className="ss-label">Penerima</div>
                    <div className="ss-space" />
                    <input className="ss-input" value={namaPenerima} onChange={e => setNamaPenerima(e.target.value)} placeholder="Nama" />
                  </div>
                </div>
                <div style={{ fontSize: 9, color: '#aaa', textAlign: 'center', marginTop: 8 }}>
                  UUID: {slip?.uuid || '-'} | ID: {slip?.id || '-'}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Dashboard view
  const draftCount = payrolls.filter(p => p.status === 'draft').length;

  return (
    <div className="pay-slip-page">
      <div className="page-header">
        <h2>Slip Gaji</h2>
        <div className="flex gap-4">
          {can('canGenerate') && (
            <>
              <button className="btn btn-outline" onClick={handleSyncStatus} disabled={loadingAction}>
                {loadingAction ? 'Memproses...' : 'Sinkronkan Status'}
              </button>
              <button className="btn btn-primary" onClick={handleGenerateAll} disabled={loadingAction}>
                {loadingAction ? 'Memproses...' : 'Generate Semua'}
              </button>
            </>
          )}
        </div>
      </div>
      <div className="page-body">
        <div className="filter-bar slip-filters">
          <div className="dropdown">
            <span className="filter-label">Periode:</span>
            <select className="dropdown-trigger" value={month} onChange={e => setMonth(e.target.value)}>
              {monthOptions.map(m => (
                <option key={m.value} value={m.value}>{m.label}</option>
              ))}
            </select>
            <select className="dropdown-trigger" value={year} onChange={e => setYear(e.target.value)}>
              {yearOptions.map(y => (
                <option key={y.value} value={y.value}>{y.label}</option>
              ))}
            </select>
          </div>
          {!loadingAction && (
            <span className="summary-badge">
              {payrolls.length} slip | {draftCount} draft
            </span>
          )}
        </div>

        {loading ? (
          <div className="loading-wrap"><div className="spinner" /><p>Memuat data...</p></div>
        ) : (
          <div className="card">
            <div className="card-body" style={{ padding: 0, overflowX: 'auto' }}>
              <table className="salary-table">
                <thead>
                  <tr>
                    <th>No</th>
                    <th>NIK</th>
                    <th>Nama</th>
                    <th>Jabatan</th>
                    <th>Status</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {employees.length === 0 ? (
                    <tr><td colSpan={6} style={{ textAlign: 'center', padding: 24 }}>Tidak ada data karyawan</td></tr>
                  ) : (
                    employees.map((emp, idx) => {
                      const payroll = getEmpPayroll(emp.id);
                      const status = getEmpStatus(emp.id);
                      return (
                        <tr key={emp.id}>
                          <td>{idx + 1}</td>
                          <td>{emp.nik || '-'}</td>
                          <td>{emp.user?.name || emp.nik || `#${emp.id}`}</td>
                          <td>{emp.position || '-'}</td>
                          <td>
                            {!status ? (
                              <span className="badge badge-default">Belum</span>
                            ) : status === 'paid' ? (
                              <span className="badge badge-green">Lunas</span>
                            ) : status === 'approved' ? (
                              <span className="badge badge-green">Disetujui</span>
                            ) : status === 'verified' ? (
                              <span className="badge badge-blue">Terverifikasi</span>
                            ) : (
                              <span className="badge badge-warning">Draft</span>
                            )}
                          </td>
                          <td>
                            <div className="flex gap-2">
                              <button className="btn btn-sm btn-primary" onClick={() => fetchSlip(emp)}
                                disabled={!payroll}>
                                Lihat
                              </button>
                              {thrMap[emp.id] && (
                                <button className="btn btn-sm btn-outline" onClick={() => handleOpenThrSlip(thrMap[emp.id])}>
                                  Slip THR
                                </button>
                              )}
                              {!payroll && can('canGenerate') ? (
                                <button className="btn btn-sm btn-outline" onClick={() => handleGenerateOne(emp)}
                                  disabled={loadingAction}>
                                  Generate
                                </button>
                              ) : payroll && can('canDelete') ? (
                                <button className="btn btn-sm btn-danger" onClick={() => handleDelete(payroll.id)}
                                  disabled={loadingAction}>
                                  Hapus
                                </button>
                              ) : null}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
