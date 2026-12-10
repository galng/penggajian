import React, { useState, useEffect, useCallback } from 'react';
import { formatRupiah } from '../utils/format';
import api from '../services/api';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import { applyPlugin } from 'jspdf-autotable';
import ApprovalStatus from '../components/ApprovalStatus';
import { usePermission } from '../hooks/usePermission';
import AbsensiInsentifSettingsSection from '../components/setting-absensi/AbsensiInsentifSettingsSection';
applyPlugin(jsPDF);
import * as pdfjsLib from 'pdfjs-dist';
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

const MONTHS = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];

const NIK_PATTERNS = ['nik', 'nip', 'no_induk', 'kode', 'id_pegawai', 'employee_id', 'employee code', 'no', 'emp_id'];
const TANGGAL_PATTERNS = ['tanggal', 'date', 'tgl', 'hari/tanggal', 'hari'];
const CHECK_IN_PATTERNS = ['jam_masuk', 'check_in', 'masuk', 'checkin', 'jam in', 'in', 'clock in', 'jam masuk'];
const CHECK_OUT_PATTERNS = ['jam_keluar', 'check_out', 'keluar', 'checkout', 'jam out', 'out', 'clock out', 'jam keluar'];

interface Employee {
  id: number;
  user?: { id: number; name?: string; email?: string };
  nik?: string;
}

interface AttRecord {
  id: number;
  empId: number;
  empName: string;
  employee: Employee;
  jumlah_hadir: number;
  jumlah_sakit: number;
  jumlah_cuti: number;
  jumlah_dinas: number;
  jumlah_terlambat: number;
  jumlah_tidak_absen_sore: number;
  jumlah_lembur: number;
  tunj_per_hari: number;
  total_diterima: number;
  keterangan: string;
  verified_by?: number | null;
  verified_at?: string | null;
  approved_by?: number | null;
  approved_at?: string | null;
}

interface InsRecord {
  id: number;
  employee_id: number;
  nama_nasabah?: string;
  plafond: number;
  fund_adm: number;
  pend_adm: number;
  persentase_rate: number;
  nilai_insentif: number;
  keterangan?: string;
  verified_by?: number | null;
  verified_at?: string | null;
  approved_by?: number | null;
  approved_at?: string | null;
}

interface AttForm {
  employee_id: string;
  jumlah_hadir: string;
  jumlah_sakit: string;
  jumlah_cuti: string;
  jumlah_dinas: string;
  jumlah_terlambat: string;
  jumlah_tidak_absen_sore: string;
  jumlah_lembur: string;
  tunj_per_hari: string;
}

interface InsForm {
  employee_id: string;
  nama_nasabah: string;
  plafond: string;
  fund_adm: string;
  pend_adm: string;
  persentase_rate: string;
  nilai_insentif_display: string;
  keterangan: string;
}

interface ImportMapping {
  nik: string;
  tanggal: string;
  check_in: string;
  check_out: string;
}

interface ImportResult {
  created?: number;
  skipped?: number;
  errors?: string[];
  [key: string]: unknown;
}

export default function AbsensiIncentivePage() {
  const d = new Date();
  const [month, setMonth] = useState<number>(d.getMonth());
  const [year, setYear] = useState<number>(d.getFullYear());
  const [loading, setLoading] = useState<boolean>(true);
  const [snackbar, setSnackbar] = useState<string | null>(null);
  const [showMonth, setShowMonth] = useState<boolean>(false);
  const [showYear, setShowYear] = useState<boolean>(false);
  const [tab, setTab] = useState<string>('all');
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const years: number[] = Array.from({length:5},(_,i) => year - 2 + i);

  const [showImportModal, setShowImportModal] = useState<boolean>(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importData, setImportData] = useState<Array<Array<unknown>>>([]);
  const [importHeaders, setImportHeaders] = useState<string[]>([]);
  const [importMapping, setImportMapping] = useState<ImportMapping>({ nik: '', tanggal: '', check_in: '', check_out: '' });
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [importLoading, setImportLoading] = useState<boolean>(false);

  const perm = usePermission();
  const periode = `${year}-${String(month+1).padStart(2,'0')}`;
  const title = `DAFTAR TUNJANGAN MAKAN & TRANSPORT / INSENTIF PRODUKTIVITAS BULAN ${MONTHS[month].toUpperCase()} ${year}`;
  const empName = (e: Employee | Record<string, unknown>): string => (e as { user?: { name?: string } })?.user?.name || (e as { nik?: string })?.nik || `#${(e as { id?: number })?.id}`;

  const [attRecords, setAttRecords] = useState<AttRecord[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [showAttModal, setShowAttModal] = useState<boolean>(false);
  const [editingAtt, setEditingAtt] = useState<AttRecord | null>(null);
  const [showEmp, setShowEmp] = useState<boolean>(false);
  const [attForm, setAttForm] = useState<AttForm>({
    employee_id: '', jumlah_hadir: '', jumlah_sakit: '0', jumlah_cuti: '0',
    jumlah_dinas: '0', jumlah_terlambat: '0', jumlah_tidak_absen_sore: '0',
    jumlah_lembur: '0', tunj_per_hari: '',
  });

  const [insRecords, setInsRecords] = useState<InsRecord[]>([]);
  const [showInsModal, setShowInsModal] = useState<boolean>(false);
  const [editingIns, setEditingIns] = useState<InsRecord | null>(null);
  const [showEmpIns, setShowEmpIns] = useState<boolean>(false);
  const [showKeterangan, setShowKeterangan] = useState<boolean>(false);
  const [insForm, setInsForm] = useState<InsForm>({
    employee_id: '', nama_nasabah: '', plafond: '', fund_adm: '', pend_adm: '',
    persentase_rate: '2.00', nilai_insentif_display: '0', keterangan: 'Nasabah Baru',
  });

  const fetchEmployees = useCallback(async () => {
    try { const res = await api.get('/employees', { params: { per_page: 200 } }); setEmployees(res.data.data?.data || res.data.data || []); } catch {}
  }, []);

  const fetchGradeTunjMakan = useCallback(async (empId: number) => {
    if (!empId) return;
    try {
      const res = await api.get(`/employees/${empId}/calculate-salary`);
      const data = res.data.data || {};
      if (data.tunj_makan > 0) setAttForm(prev => ({ ...prev, tunj_per_hari: String(Math.round(data.tunj_makan)) }));
    } catch { /* user can input manually */ }
  }, []);

  useEffect(() => { fetchEmployees(); }, [fetchEmployees]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [attRes, insRes, empRes] = await Promise.all([
        api.get('/monthly-attendances', { params: { periode, per_page: 200 } }),
        api.get('/productivity-incentives', { params: { periode, per_page: 500 } }),
        api.get('/employees', { params: { is_active: 1, per_page: 200 } }),
      ]);
      const attData: Array<Record<string, unknown>> = attRes.data.data?.data || attRes.data.data || [];
      const insData: InsRecord[] = insRes.data.data?.data || insRes.data.data || [];
      const emps: Employee[] = empRes.data.data?.data || empRes.data.data || [];
      setEmployees(emps);

      const attByEmp: Record<number, Record<string, unknown>> = {};
      attData.forEach(r => { attByEmp[r.employee_id as number] = r; });
      const result: AttRecord[] = emps.map(emp => {
        const r = attByEmp[emp.id];
        if (!r) return null;
        return {
          id: r.id as number, empId: emp.id, empName: empName(emp), employee: emp,
          jumlah_hadir: r.jumlah_hadir || 0, jumlah_sakit: r.jumlah_sakit || 0,
          jumlah_cuti: r.jumlah_cuti || 0, jumlah_dinas: r.jumlah_dinas || 0,
          jumlah_terlambat: r.jumlah_terlambat || 0,
          jumlah_tidak_absen_sore: r.jumlah_tidak_absen_sore || 0,
          jumlah_lembur: r.jumlah_lembur || 0,
          tunj_per_hari: parseFloat(String(r.tunj_per_hari)) || 50000,
          total_diterima: parseFloat(String(r.total_diterima)) || 0,
          keterangan: (r.keterangan as string) || '-',
          verified_by: r.verified_by as number | null | undefined,
          verified_at: r.verified_at as string | null | undefined,
          approved_by: r.approved_by as number | null | undefined,
          approved_at: r.approved_at as string | null | undefined,
        } as AttRecord;
      }).filter(Boolean) as AttRecord[];
      setAttRecords(result);
      setInsRecords(insData);
    } catch (err: unknown) { setSnackbar(err instanceof Error ? err.message : 'Gagal memuat data'); }
    finally { setLoading(false); }
  }, [periode]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const attTotalOf = (key: keyof AttRecord): number => attRecords.reduce((s, i) => s + Number(i[key] || 0), 0);

  const openAddAtt = () => {
    setEditingAtt(null);
    setAttForm({ employee_id: '', jumlah_hadir: '', jumlah_sakit: '0', jumlah_cuti: '0', jumlah_dinas: '0', jumlah_terlambat: '0', jumlah_tidak_absen_sore: '0', jumlah_lembur: '0', tunj_per_hari: '' });
    setShowAttModal(true);
  };

  const openEditAtt = (item: AttRecord) => {
    setEditingAtt(item);
    setAttForm({
      employee_id: String(item.empId), jumlah_hadir: String(item.jumlah_hadir || ''),
      jumlah_sakit: String(item.jumlah_sakit || '0'), jumlah_cuti: String(item.jumlah_cuti || '0'),
      jumlah_dinas: String(item.jumlah_dinas || '0'), jumlah_terlambat: String(item.jumlah_terlambat || '0'),
      jumlah_tidak_absen_sore: String(item.jumlah_tidak_absen_sore || '0'),
      jumlah_lembur: String(item.jumlah_lembur || '0'), tunj_per_hari: String(item.tunj_per_hari || '50000'),
    });
    setShowAttModal(true);
  };

  const calcTotal = (hadir: string, dinas: string, tidakAbsenSore: string, tunj: string): number => {
    const hk = (parseInt(hadir) || 0) + (parseInt(dinas) || 0);
    const pot = (parseInt(tidakAbsenSore) || 0) * (parseFloat(tunj) || 0) * 0.5;
    return Math.max(0, Math.round(hk * (parseFloat(tunj) || 0) - pot));
  };

  const handleSaveAtt = async () => {
    if (!attForm.employee_id) { setSnackbar('Pilih karyawan'); return; }
    const payload: Record<string, unknown> = {
      employee_id: parseInt(attForm.employee_id), periode,
      jumlah_hadir: parseInt(attForm.jumlah_hadir) || 0,
      jumlah_sakit: parseInt(attForm.jumlah_sakit) || 0,
      jumlah_cuti: parseInt(attForm.jumlah_cuti) || 0,
      jumlah_dinas: parseInt(attForm.jumlah_dinas) || 0,
      jumlah_terlambat: parseInt(attForm.jumlah_terlambat) || 0,
      jumlah_tidak_absen_sore: parseInt(attForm.jumlah_tidak_absen_sore) || 0,
      jumlah_lembur: parseInt(attForm.jumlah_lembur) || 0,
      tunj_per_hari: parseFloat(attForm.tunj_per_hari) || 50000,
    };
    try {
      if (editingAtt) await api.put(`/monthly-attendances/${editingAtt.id}`, payload);
      else await api.post('/monthly-attendances', payload);
      setSnackbar(editingAtt ? 'Absensi diperbarui' : 'Absensi ditambahkan');
      setShowAttModal(false); fetchData();
    } catch (err: unknown) { setSnackbar(err instanceof Error ? err.message : 'Gagal menyimpan'); }
  };

  const handleDeleteAtt = async (item: AttRecord) => {
    if (!window.confirm('Hapus data absensi?')) return;
    try { await api.delete(`/monthly-attendances/${item.id}`); setSnackbar('Data dihapus'); fetchData(); } catch { setSnackbar('Gagal menghapus'); }
  };

  const f = (v: unknown): string => (v !== null && v !== undefined && v !== '' && !isNaN(Number(v))) ? Number(v).toLocaleString('id-ID', {minimumFractionDigits:2, maximumFractionDigits:2}) : '-';

  const groupedByEmp: Record<number, InsRecord[]> = {};
  insRecords.forEach(r => {
    const eid = r.employee_id;
    if (!groupedByEmp[eid]) groupedByEmp[eid] = [];
    groupedByEmp[eid].push(r);
  });

  const empMap: Record<number, Employee> = {};
  employees.forEach(e => { empMap[e.id] = e; });

  const insTotalOf = (key: keyof InsRecord): number => {
    let s = 0;
    Object.values(groupedByEmp).forEach(recs => { recs.forEach(r => { const v = parseFloat(String(r[key])); if (!isNaN(v)) s += v; }); });
    return s;
  };

  const empTotalOf = (recs: InsRecord[], key: keyof InsRecord): number => recs.reduce((s, r) => { const v = parseFloat(String(r[key])); return s + (isNaN(v) ? 0 : v); }, 0);

  const openAddIns = () => {
    setEditingIns(null);
    setInsForm({ employee_id: '', nama_nasabah: '', plafond: '', fund_adm: '', pend_adm: '', persentase_rate: '2.00', nilai_insentif_display: '0', keterangan: 'Nasabah Baru' });
    setShowInsModal(true);
  };

  const openEditIns = (item: InsRecord) => {
    setEditingIns(item);
    const ins = (parseFloat(String(item.pend_adm)) || 0) * (parseFloat(String(item.persentase_rate)) || 0) / 100;
    setInsForm({
      employee_id: String(item.employee_id), nama_nasabah: item.nama_nasabah || '',
      plafond: String(item.plafond), fund_adm: String(item.fund_adm),
      pend_adm: String(item.pend_adm), persentase_rate: String(item.persentase_rate),
      nilai_insentif_display: String(Math.round(ins)),
      keterangan: item.keterangan || 'Nasabah Lama',
    });
    setShowInsModal(true);
  };

  const handleSaveIns = async () => {
    if (!insForm.employee_id || !insForm.nama_nasabah || !insForm.plafond) { setSnackbar('Lengkapi data marketing, nama nasabah, dan plafond'); return; }
    const rate = parseFloat(insForm.persentase_rate) || 0;
    const pendAdm = parseFloat(insForm.pend_adm) || 0;
    const payload: Record<string, unknown> = {
      employee_id: parseInt(insForm.employee_id), periode,
      nama_nasabah: insForm.nama_nasabah,
      plafond: parseFloat(insForm.plafond) || 0,
      fund_adm: parseFloat(insForm.fund_adm) || 0,
      pend_adm: pendAdm, persentase_rate: rate,
      keterangan: insForm.keterangan || 'Nasabah Lama',
    };
    try {
      if (editingIns) await api.put(`/productivity-incentives/${editingIns.id}`, payload);
      else await api.post('/productivity-incentives', payload);
      setSnackbar(editingIns ? 'Insentif diperbarui' : 'Insentif ditambahkan');
      setShowInsModal(false); fetchData();
    } catch (err: unknown) { setSnackbar(err instanceof Error ? err.message : 'Gagal menyimpan'); }
  };

  const handleDeleteIns = async (item: InsRecord) => {
    if (!window.confirm('Hapus data insentif ini?')) return;
    try { await api.delete(`/productivity-incentives/${item.id}`); setSnackbar('Data dihapus'); fetchData(); } catch { setSnackbar('Gagal menghapus'); }
  };

  const handleInsFormChange = (field: keyof InsForm, value: string) => {
    const updated = { ...insForm, [field]: value };
    if (field === 'pend_adm' || field === 'persentase_rate') {
      const pa = parseFloat(field === 'pend_adm' ? value : insForm.pend_adm) || 0;
      const pr = parseFloat(field === 'persentase_rate' ? value : insForm.persentase_rate) || 0;
      updated.nilai_insentif_display = String(Math.round(pa * pr / 100));
    }
    setInsForm(updated);
  };

  const exportExcel = () => {
    if (attRecords.length === 0 && insRecords.length === 0) { setSnackbar('Tidak ada data'); return; }
    const wb = XLSX.utils.book_new();

    if (attRecords.length > 0) {
      const rows = attRecords.map((r, i) => ({
        NO: i + 1, NAMA: r.empName,
        'Tunj. Makan per Hari': r.tunj_per_hari,
        'Jumlah Hari Kerja': (r.jumlah_hadir || 0) + (r.jumlah_dinas || 0),
        'Jumlah Tunj. Diterima': r.total_diterima,
        Keterangan: r.keterangan,
      }));
      const ws = XLSX.utils.json_to_sheet(rows);
      ws['!cols'] = [{ wch: 4 }, { wch: 32 }, { wch: 18 }, { wch: 18 }, { wch: 22 }, { wch: 60 }];
      XLSX.utils.book_append_sheet(wb, ws, 'Absensi');
    }

    if (insRecords.length > 0) {
      const rows: Record<string, unknown>[] = [];
      let no = 0;
      Object.entries(groupedByEmp).forEach(([eid, recs]) => {
        const emp = empMap[parseInt(eid)];
        recs.forEach((r, ri) => {
          no++;
          rows.push({
            NO: no, 'Nama Marketing': ri === 0 ? (empName(emp) || '-') : '',
            'Nama Nasabah': r.nama_nasabah, Plafond: parseFloat(String(r.plafond)) || 0,
            'Fund Adm': parseFloat(String(r.fund_adm)) || 0, 'Pend. Adm': parseFloat(String(r.pend_adm)) || 0,
            '% Rate': parseFloat(String(r.persentase_rate)) || 0,
            'Nilai Insentif': parseFloat(String(r.nilai_insentif)) || 0,
            Keterangan: r.keterangan || '-',
          });
        });
        no++;
        rows.push({ NO: '', 'Nama Marketing': `Subtotal ${empName(emp)}`, 'Nama Nasabah': '', Plafond: empTotalOf(recs, 'plafond'), 'Fund Adm': empTotalOf(recs, 'fund_adm'), 'Pend. Adm': empTotalOf(recs, 'pend_adm'), '% Rate': '', 'Nilai Insentif': empTotalOf(recs, 'nilai_insentif'), Keterangan: '' });
      });
      const ws = XLSX.utils.json_to_sheet(rows);
      ws['!cols'] = [{ wch: 4 }, { wch: 22 }, { wch: 22 }, { wch: 16 }, { wch: 14 }, { wch: 14 }, { wch: 8 }, { wch: 16 }, { wch: 18 }];
      XLSX.utils.book_append_sheet(wb, ws, 'Insentif Produktivitas');
    }
    XLSX.writeFile(wb, `absensi_insentif_${periode}.xlsx`);
    setSnackbar('File Excel berhasil diunduh');
  };

  const exportPDF = () => {
    if (attRecords.length === 0 && insRecords.length === 0) { setSnackbar('Tidak ada data'); return; }
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const today = new Date().toLocaleDateString('id-ID', { day: 'numeric' as const, month: 'long' as const, year: 'numeric' as const });

    doc.setFontSize(9);
    doc.text('PT. BPRS MITRA AGRO USAHA', pageW / 2, 8, { align: 'center' as const });
    doc.setFontSize(6);
    doc.text(title, pageW / 2, 12, { align: 'center' as const });

    let startY = 14;

    if (attRecords.length > 0) {
      doc.setFontSize(7);
      doc.setFont(undefined, 'bold');
      doc.text('A. ABSENSI - TUNJANGAN MAKAN & TRANSPORT', 10, startY);
      doc.setFont(undefined, 'normal');
      startY += 3;
      doc.autoTable({
        head: [['NO', 'NAMA', 'Tunj. Makan\nper Hari', 'Jml Hari\nKerja', 'Jumlah Tunj.\nDiterima', 'Keterangan']],
        body: [...attRecords.map((r, i) => [i + 1, r.empName, r.tunj_per_hari, (r.jumlah_hadir || 0) + (r.jumlah_dinas || 0), r.total_diterima, r.keterangan]), ['', 'TOTAL', '', attTotalOf('jumlah_hadir') + attTotalOf('jumlah_dinas'), attTotalOf('total_diterima'), '']],
        startY,
        margin: { bottom: 40 },
        styles: { fontSize: 6, cellPadding: 1, halign: 'right', valign: 'middle' },
        columnStyles: { 0: { cellWidth: 5, halign: 'center' }, 1: { cellWidth: 40, halign: 'left' }, 5: { cellWidth: 60, halign: 'left' } },
        headStyles: { fontSize: 5.5, halign: 'center', fillColor: [13, 71, 161], textColor: 255, fontStyle: 'bold', valign: 'middle' },
        willDrawPage: (d) => { if (d.pageNumber > 1) { doc.setFontSize(7); doc.text('PT. BPRS MITRA AGRO USAHA', pageW / 2, 8, { align: 'center' as const }); doc.text(title, pageW / 2, 12, { align: 'center' as const }); } },
      });
      startY = doc.lastAutoTable.finalY + 6;
    }

    if (insRecords.length > 0) {
      doc.setFontSize(7);
      doc.setFont(undefined, 'bold');
      doc.text('B. INSENTIF PRODUKTIVITAS', 10, startY);
      doc.setFont(undefined, 'normal');
      startY += 3;

      const insBody: Array<Array<unknown>> = [];
      let no = 0;
      Object.entries(groupedByEmp).forEach(([eid, recs]) => {
        const emp = empMap[parseInt(eid)];
        recs.forEach((r, ri) => { no++; insBody.push([no, ri === 0 ? (empName(emp) || '-') : '', r.nama_nasabah, parseFloat(String(r.plafond)) || 0, parseFloat(String(r.fund_adm)) || 0, parseFloat(String(r.pend_adm)) || 0, (parseFloat(String(r.persentase_rate)) || 0) + '%', parseFloat(String(r.nilai_insentif)) || 0, r.keterangan || '-']); });
        insBody.push(['', `Subtotal (${empName(emp) || '-'})`, '', empTotalOf(recs, 'plafond'), empTotalOf(recs, 'fund_adm'), empTotalOf(recs, 'pend_adm'), '', empTotalOf(recs, 'nilai_insentif'), '']);
      });

      doc.autoTable({
        head: [['NO', 'Nama Marketing', 'Nama Nasabah', 'Plafond', 'Fund Adm', 'Pend. Adm', '% Rate', 'Nilai Insentif', 'Keterangan']],
        body: insBody,
        startY,
        margin: { bottom: 40 },
        styles: { fontSize: 6, cellPadding: 1, halign: 'right', valign: 'middle' },
        columnStyles: { 0: { cellWidth: 6, halign: 'center' }, 1: { cellWidth: 28, halign: 'left' }, 2: { cellWidth: 28, halign: 'left' }, 8: { cellWidth: 18, halign: 'left' } },
        headStyles: { fontSize: 5.5, halign: 'center', fillColor: [13, 71, 161], textColor: 255, fontStyle: 'bold', valign: 'middle' },
        didParseCell: (d) => { if (d.section === 'body' && d.cell.text?.join('')?.startsWith('Subtotal')) { d.cell.styles.fillColor = [232, 234, 246]; d.cell.styles.fontStyle = 'bold'; } },
        willDrawPage: (d) => { if (d.pageNumber > 1) { doc.setFontSize(7); doc.text('PT. BPRS MITRA AGRO USAHA', pageW / 2, 8, { align: 'center' as const }); doc.text(title, pageW / 2, 12, { align: 'center' as const }); } },
      });
    }

    const pg = doc.internal.getNumberOfPages();
    doc.setPage(pg);
    let yy = pageH - 35;
    const cw = 55, gap = 15, sx = (pageW - (cw * 2 + gap)) / 2;
    doc.setFontSize(9);
    [['Dibuat Oleh,', '(Admin)'], ['Menyetujui,', 'MAT AMIN\nDIREKTUR UTAMA']].forEach(([l, n], i) => {
      const x = sx + i * (cw + gap);
      doc.text(l, x + cw / 2, yy, { align: 'center' as const });
      doc.text(n, x + cw / 2, yy + 16, { align: 'center' as const, maxWidth: cw });
    });
    doc.setFontSize(7);
    doc.text(`Dicetak pada: ${today}`, pageW - 10, yy + 24, { align: 'right' as const });
    doc.save(`absensi_insentif_${periode}.pdf`);
    setSnackbar('File PDF berhasil diunduh');
  };

  const handlePrint = () => { window.print(); };

  const detectMapping = (headers: string[]): ImportMapping => {
    const lowerHeaders = headers.map(h => String(h || '').trim().toLowerCase().replace(/[^a-z0-9_ ]/g, ''));
    const mapping: ImportMapping = { nik: '', tanggal: '', check_in: '', check_out: '' };
    for (let i = 0; i < lowerHeaders.length; i++) {
      const h = lowerHeaders[i];
      if (!mapping.nik && NIK_PATTERNS.some(p => h === p || h.includes(p))) mapping.nik = headers[i];
      if (!mapping.tanggal && TANGGAL_PATTERNS.some(p => h === p || h.includes(p))) mapping.tanggal = headers[i];
      if (!mapping.check_in && CHECK_IN_PATTERNS.some(p => h === p || h.includes(p))) mapping.check_in = headers[i];
      if (!mapping.check_out && CHECK_OUT_PATTERNS.some(p => h === p || h.includes(p))) mapping.check_out = headers[i];
    }
    return mapping;
  };

  const parseExcelFile = (data: ArrayBuffer): { headers: string[]; rows: Array<Array<unknown>> } | null => {
    try {
      const wb = XLSX.read(data, { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const json: Array<Array<unknown>> = XLSX.utils.sheet_to_json(ws, { header: 1 });
      if (json.length < 2) { setSnackbar('File Excel tidak memiliki data yang cukup'); return null; }
      const headers = json[0].map(h => String(h || '').trim());
      const rows = json.slice(1).filter(r => r.some(c => c !== undefined && c !== null && c !== ''));
      return { headers, rows };
    } catch { setSnackbar('Gagal membaca file Excel'); return null; }
  };

  const parsePDFFile = async (data: ArrayBuffer): Promise<{ headers: string[]; rows: Array<Array<string>> } | null> => {
    try {
      const pdf = await pdfjsLib.getDocument({ data }).promise;
      const items: Array<{ x: number; y: number; text: string }> = [];
      for (let i = 1; i <= Math.min(pdf.numPages, 5); i++) {
        const page = await pdf.getPage(i);
        const tc = await page.getTextContent();
        items.push(...tc.items.map(it => ({ x: (it as { transform: number[] }).transform[4], y: (it as { transform: number[] }).transform[5], text: (it as { str: string }).str })));
      }
      items.sort((a, b) => b.y - a.y || a.x - b.x);
      const rows: Array<Array<{ x: number; y: number; text: string }>> = [];
      let current: Array<{ x: number; y: number; text: string }> = [];
      let lastY = -1;
      for (const it of items) {
        const yy = Math.round(it.y);
        if (lastY >= 0 && Math.abs(yy - lastY) > 3 && current.length > 0) {
          rows.push(current.sort((a, b) => a.x - b.x));
          current = [];
        }
        current.push(it);
        lastY = yy;
      }
      if (current.length > 0) rows.push(current.sort((a, b) => a.x - b.x));
      if (rows.length < 2) { setSnackbar('Tidak dapat mengekstrak tabel dari PDF'); return null; }
      const headers = rows[0].map(i => i.text);
      const dataRows = rows.slice(1).filter(r => r.some(c => c.text && c.text.trim())).map(r => r.map(c => c.text));
      return { headers, rows: dataRows };
    } catch { setSnackbar('Gagal membaca file PDF'); return null; }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportFile(file);
    setImportData([]);
    setImportHeaders([]);
    setImportResult(null);

    const ext = file.name.split('.').pop()?.toLowerCase();
    const buf = await file.arrayBuffer();

    let result: { headers: string[]; rows: Array<Array<unknown>> } | null = null;
    if (ext === 'xlsx' || ext === 'xls') {
      result = parseExcelFile(buf);
    } else if (ext === 'pdf') {
      result = await parsePDFFile(buf);
    } else {
      setSnackbar('Format file tidak didukung. Gunakan .xlsx, .xls, atau .pdf');
      return;
    }

    if (!result) return;
    setImportHeaders(result.headers);
    setImportData(result.rows);
    setImportMapping(detectMapping(result.headers));
  };

  const getColIdx = (colName: string): number => {
    if (!colName) return -1;
    return importHeaders.findIndex(h => String(h).trim() === String(colName).trim());
  };

  const buildImportPayload = (): Array<{ nik: string; tanggal: string; check_in: string; check_out: string }> | null => {
    const nikIdx = getColIdx(importMapping.nik);
    const tglIdx = getColIdx(importMapping.tanggal);
    const inIdx = getColIdx(importMapping.check_in);
    const outIdx = getColIdx(importMapping.check_out);

    if (nikIdx < 0 || tglIdx < 0) return null;

    return importData.map(row => {
      const nik = String(row[nikIdx] || '').trim();
      let tanggal = String(row[tglIdx] || '').trim();
      let check_in = inIdx >= 0 ? String(row[inIdx] || '').trim() : '';
      let check_out = outIdx >= 0 ? String(row[outIdx] || '').trim() : '';

      if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(tanggal)) {
        const [d, m, y] = tanggal.split('/');
        tanggal = `${y}-${m.padStart(2,'0')}-${d.padStart(2,'0')}`;
      } else if (/^\d{1,2}-\d{1,2}-\d{4}$/.test(tanggal)) {
        const [d, m, y] = tanggal.split('-');
        tanggal = `${y}-${m.padStart(2,'0')}-${d.padStart(2,'0')}`;
      }

      if (check_in && /^\d{1,2}:\d{2}$/.test(check_in)) {
        const [h, m] = check_in.split(':');
        check_in = `${h.padStart(2,'0')}:${m}`;
      } else if (check_in && /^\d{1,2}:\d{2}:\d{2}$/.test(check_in)) {
        check_in = check_in.substring(0, 5);
      } else {
        check_in = '';
      }

      if (check_out && /^\d{1,2}:\d{2}$/.test(check_out)) {
        const [h, m] = check_out.split(':');
        check_out = `${h.padStart(2,'0')}:${m}`;
      } else if (check_out && /^\d{1,2}:\d{2}:\d{2}$/.test(check_out)) {
        check_out = check_out.substring(0, 5);
      } else {
        check_out = '';
      }

      return { nik, tanggal, check_in, check_out };
    }).filter(r => r.nik && r.tanggal);
  };

  const handleSubmitImport = async () => {
    if (!importMapping.nik || !importMapping.tanggal) {
      setSnackbar('Pilih kolom NIK dan Tanggal terlebih dahulu');
      return;
    }
    const payload = buildImportPayload();
    if (!payload || payload.length === 0) {
      setSnackbar('Tidak ada data valid untuk diimpor');
      return;
    }
    setImportLoading(true);
    try {
      const res = await api.post('/attendances/import', { records: payload });
      setImportResult(res.data.data);
      setSnackbar(res.data.message);
    } catch (err: unknown) {
      setSnackbar(err instanceof Error ? err.message : 'Gagal mengimpor data');
    } finally {
      setImportLoading(false);
    }
  };

  const closeImportModal = () => {
    setShowImportModal(false);
    setImportFile(null);
    setImportData([]);
    setImportHeaders([]);
    setImportMapping({ nik: '', tanggal: '', check_in: '', check_out: '' });
    setImportResult(null);
  };

  const formatImportDate = (d: string): string => {
    if (!d) return '-';
    const [y, m, day] = d.split('-');
    return `${day}/${m}/${y}`;
  };

  const fRibuan = (v: number): string => (v || 0).toLocaleString('id-ID');

  return (
    <div>
      <div className="page-header" style={{flexWrap:'wrap',gap:8}}>
        <div className="flex gap-4" style={{alignItems:'center'}}>
          <h2 style={{fontSize:16}}>Absensi &amp; Insentif</h2>
          <span className="badge badge-blue">{perm.roleLabel}</span>
        </div>
        <div className="flex gap-2" style={{flexWrap:'wrap'}}>
          {showSettings ? (
            <button className="btn btn-outline btn-sm" onClick={() => setShowSettings(false)}>← Kembali ke Daftar</button>
          ) : (
            <>
              <button className="btn btn-outline btn-sm" onClick={() => setShowSettings(true)}>⚙ Setting Absensi &amp; Insentif</button>
              <button className="btn btn-outline btn-sm" onClick={exportPDF}>PDF</button>
              <button className="btn btn-outline btn-sm" onClick={exportExcel}>Excel</button>
              <button className="btn btn-outline btn-sm" onClick={handlePrint}>Print</button>
              {tab !== 'insentif' && perm.can('canCrud') && <button className="btn btn-success btn-sm" onClick={() => setShowImportModal(true)}>+ Import</button>}
              {tab !== 'insentif' && perm.can('canCrud') && <button className="btn btn-primary btn-sm" onClick={openAddAtt}>+ Absensi</button>}
              {tab !== 'absensi' && perm.can('canCrud') && <button className="btn btn-sm" style={{background:'var(--success)',color:'#fff'}} onClick={openAddIns}>+ Nasabah</button>}
            </>
          )}
        </div>
      </div>

      <div className="page-body">
        {showSettings ? (
          <AbsensiInsentifSettingsSection onChanged={fetchData} />
        ) : (<>
        <div className="filter-bar" style={{justifyContent:'space-between',flexWrap:'wrap',gap:8}}>
          <div className="flex gap-1">
            {['all','absensi','insentif'].map(t => (
              <button key={t} className={`btn btn-sm ${tab === t ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTab(t)} style={{fontSize:12}}>
                {t === 'all' ? 'Semua' : t === 'absensi' ? 'Absensi' : 'Insentif'}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <div className="dropdown">
              <button className="dropdown-trigger" onClick={() => setShowMonth(!showMonth)} style={{fontSize:12}}>{MONTHS[month]} ▾</button>
              {showMonth && <div className="dropdown-menu">{MONTHS.map((m,i) => (<div key={i} className="dropdown-item" onClick={() => { setMonth(i); setShowMonth(false); }}>{m}</div>))}</div>}
            </div>
            <div className="dropdown">
              <button className="dropdown-trigger" onClick={() => setShowYear(!showYear)} style={{fontSize:12}}>{year} ▾</button>
              {showYear && <div className="dropdown-menu">{years.map(y => (<div key={y} className="dropdown-item" onClick={() => { setYear(y); setShowYear(false); }}>{y}</div>))}</div>}
            </div>
          </div>
        </div>

        <div className="salary-table-title no-print" style={{fontSize:13,marginBottom:8,lineHeight:1.5}}>
          PT. BPRS MITRA AGRO USAHA<br />
          <span style={{fontSize:11}}>{title}</span>
        </div>

        {loading ? (
          <div className="loading-wrap"><div className="spinner" /><p>Memuat data...</p></div>
        ) : (
          <>
            {(tab === 'all' || tab === 'absensi') && (
              <div className="absensi-section" style={{marginBottom:tab === 'all' ? 20 : 0}}>
                <h3 className="section-title">A. ABSENSI - Tunjangan Makan &amp; Transport</h3>
                {attRecords.length === 0 ? (
                  <div className="empty-state" style={{margin:'8px 0',padding:16}}><p>Belum ada data absensi. Klik "+ Absensi" untuk menambah.</p></div>
                ) : (
                  <><div className="table-wrap">
                    <table className="salary-table">
                      <thead>
                        <tr className="sub-header-row">
                          <th className="col-no">NO</th>
                          <th className="col-nama">NAMA</th>
                          <th style={{minWidth:110,textAlign:'right'}}>Tunj. Makan / Hari</th>
                          <th style={{minWidth:70,textAlign:'center'}}>Jml Hari Kerja</th>
                          <th className="col-bruto">Jml Tunj. Diterima</th>
                          <th style={{minWidth:160,textAlign:'left'}}>Keterangan</th>
                          <th className="col-status">Status</th>
                          <th className="col-aksi">Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {attRecords.map((r, i) => (
                          <tr key={r.id}>
                            <td className="col-no">{i + 1}</td>
                            <td className="col-nama">{r.empName}</td>
                            <td style={{textAlign:'right',padding:'4px 6px'}}>{fRibuan(r.tunj_per_hari)}</td>
                            <td style={{textAlign:'center',padding:'4px 6px'}}>{(r.jumlah_hadir || 0) + (r.jumlah_dinas || 0)}</td>
                            <td className="col-bruto">{fRibuan(r.total_diterima)}</td>
                            <td style={{textAlign:'left',padding:'4px 6px',fontSize:12}}>{r.keterangan}</td>
                            <td className="col-status">
                              <ApprovalStatus
                                model="attendance"
                                id={r.id}
                                verifiedBy={r.verified_by}
                                verifiedAt={r.verified_at}
                                approvedBy={r.approved_by}
                                approvedAt={r.approved_at}
                                onUpdate={() => fetchData()}
                              />
                            </td>
                            <td className="col-aksi" style={{textAlign:'center'}}>
                              {perm.can('canCrud') && (
                                <><button className="btn btn-outline btn-sm" onClick={() => openEditAtt(r)} style={{marginRight:4}}>Edit</button>
                                <button className="btn btn-danger btn-sm" onClick={() => handleDeleteAtt(r)}>Hapus</button></>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className="total-row">
                          <td className="col-no"></td>
                          <td className="col-nama">TOTAL</td>
                          <td></td>
                          <td style={{textAlign:'center',padding:'4px 6px',fontWeight:700}}>{attTotalOf('jumlah_hadir') + attTotalOf('jumlah_dinas')}</td>
                          <td className="col-bruto">{fRibuan(attTotalOf('total_diterima'))}</td>
                          <td colSpan={3}></td>
                        </tr>
                      </tfoot>
                    </table>
                    <div style={{fontSize:11,color:'var(--gray-600)',marginTop:6,padding:'0 4px'}}>
                      <strong>Keterangan:</strong> Perjalanan Dinas = hadir penuh. Terlambat = potong insentif. Tidak Absen Sore = potong 50%. Lembur = pemicu lembur. Sakit/Cuti = tidak dapat uang makan.
                    </div>
                  </div>
                  <div className="jamsostek-print-area">
                    <div className="jamsostek-print-title"><div>PT. BPRS MITRA AGRO USAHA</div><div>{title}</div></div>
                    <p style={{fontSize:9,fontWeight:700,marginBottom:3,textAlign:'center'}}>A. ABSENSI - TUNJANGAN MAKAN & TRANSPORT</p>
                    <table className="jamsostek-print-table">
                      <thead><tr><th className="jp-th">NO</th><th className="jp-th">NAMA</th><th className="jp-th">Tunj. Makan / Hari</th><th className="jp-th">Jml Hari Kerja</th><th className="jp-th">Jml Tunj. Diterima</th><th className="jp-th">Keterangan</th></tr></thead>
                      <tbody>{attRecords.map((r,i)=>(<tr key={r.id}><td className="jp-td">{i+1}</td><td className="jp-td" style={{textAlign:'left',fontWeight:600}}>{r.empName}</td><td className="jp-td">{fRibuan(r.tunj_per_hari)}</td><td className="jp-td">{(r.jumlah_hadir||0)+(r.jumlah_dinas||0)}</td><td className="jp-td jp-total">{fRibuan(r.total_diterima)}</td><td className="jp-td" style={{textAlign:'left'}}>{r.keterangan}</td></tr>))}</tbody>
                      <tfoot><tr><td className="jp-td"></td><td className="jp-td" style={{fontWeight:700}}>TOTAL</td><td className="jp-td"></td><td className="jp-td">{attTotalOf('jumlah_hadir')+attTotalOf('jumlah_dinas')}</td><td className="jp-td jp-total">{fRibuan(attTotalOf('total_diterima'))}</td><td className="jp-td"></td></tr></tfoot>
                    </table>
                    <div className="jamsostek-print-footer">
                      <div className="signature-section">
                        <div className="signature-col"><div className="signature-label">Dibuat Oleh,</div><div className="signature-space"></div><div className="signature-name">(Admin)</div></div>
                        <div className="signature-col"><div className="signature-label">Menyetujui,</div><div className="signature-space"></div><div className="signature-name signature-utama">MAT AMIN<br />DIREKTUR UTAMA</div></div>
                      </div>
                      <div className="print-date">Dicetak pada: {new Date().toLocaleDateString('id-ID',{day:'numeric' as const,month:'long' as const,year:'numeric' as const})}</div>
                    </div>
                  </div></>
                )}
              </div>
            )}

            {(tab === 'all' || tab === 'insentif') && (
              <div className="insentif-section">
                <h3 className="section-title">B. INSENTIF PRODUKTIVITAS</h3>
                {insRecords.length === 0 ? (
                  <div className="empty-state" style={{margin:'8px 0',padding:16}}><p>Belum ada data insentif. Klik "+ Nasabah" untuk menambah.</p></div>
                ) : (
                  <><div className="table-wrap">
                    <table className="salary-table">
                      <thead>
                        <tr className="sub-header-row">
                          <th className="col-no">NO</th>
                          <th style={{minWidth:140,textAlign:'left',padding:'6px 4px'}}>Nama Marketing</th>
                          <th style={{minWidth:140,textAlign:'left',padding:'6px 4px'}}>Nama Nasabah</th>
                          <th className="col-gaji">Plafond</th>
                          <th className="col-tunj">Fund Adm</th>
                          <th className="col-tunj">Pend. Adm</th>
                          <th style={{minWidth:50,textAlign:'center',padding:'6px 4px'}}>% Rate</th>
                          <th className="col-bruto">Nilai Insentif</th>
                          <th style={{minWidth:120,textAlign:'left',padding:'6px 4px'}}>Keterangan</th>
                          <th className="col-status">Status</th>
                          <th className="col-aksi">Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {Object.entries(groupedByEmp).map(([eid, recs]) => {
                          const emp = empMap[parseInt(eid)];
                          const empLabel = empName(emp) || '-';
                          const groupIdx = Object.keys(groupedByEmp).indexOf(eid);
                          return recs.map((r, ri) => (
                            <tr key={r.id}>
                              {ri === 0 && <td className="col-no" rowSpan={recs.length} style={{verticalAlign:'middle'}}>{groupIdx + 1}</td>}
                              {ri === 0 && <td style={{minWidth:140,textAlign:'left',fontWeight:600,verticalAlign:'middle',padding:'4px 4px'}} rowSpan={recs.length}>{empLabel}</td>}
                              <td style={{padding:'4px 4px',textAlign:'left'}}>{r.nama_nasabah}</td>
                              <td className="col-gaji">{f(r.plafond)}</td>
                              <td className="col-tunj">{f(r.fund_adm)}</td>
                              <td className="col-tunj">{f(r.pend_adm)}</td>
                              <td style={{padding:'4px 4px',textAlign:'center'}}>{(parseFloat(String(r.persentase_rate)) || 0)}%</td>
                              <td className="col-bruto">{f(r.nilai_insentif)}</td>
                              <td style={{padding:'4px 4px',textAlign:'left',fontSize:12}}>{r.keterangan || '-'}</td>
                              <td className="col-status">
                                <ApprovalStatus
                                  model="incentive"
                                  id={r.id}
                                  verifiedBy={r.verified_by}
                                  verifiedAt={r.verified_at}
                                  approvedBy={r.approved_by}
                                  approvedAt={r.approved_at}
                                  onUpdate={() => fetchData()}
                                />
                              </td>
                              <td className="col-aksi" style={{textAlign:'center'}}>
                                {perm.can('canCrud') && (
                                  <><button className="btn btn-outline btn-sm" onClick={() => openEditIns(r)} style={{marginRight:4}}>Edit</button>
                                  <button className="btn btn-danger btn-sm" onClick={() => handleDeleteIns(r)}>Hapus</button></>
                                )}
                              </td>
                            </tr>
                          ));
                        })}
                      </tbody>
                      <tfoot>
                        <tr className="total-row">
                          <td className="col-no" colSpan={2} style={{fontWeight:700}}>TOTAL</td>
                          <td></td>
                          <td className="col-gaji">{f(insTotalOf('plafond'))}</td>
                          <td className="col-tunj">{f(insTotalOf('fund_adm'))}</td>
                          <td className="col-tunj">{f(insTotalOf('pend_adm'))}</td>
                          <td></td>
                          <td className="col-bruto">{f(insTotalOf('nilai_insentif'))}</td>
                          <td colSpan={3}></td>
                        </tr>
                      </tfoot>
                    </table>
                    <div style={{fontSize:11,color:'var(--gray-600)',marginTop:6,padding:'0 4px'}}>
                      <strong>Keterangan:</strong> Insentif = Pend. Adm x % Rate / 100. Nasabah Baru rate 2%, Lama rate 1% (dapat disesuaikan).
                    </div>
                  </div>
                  <div className="jamsostek-print-area" style={{pageBreakBefore:'always'}}>
                    <div className="jamsostek-print-title"><div>PT. BPRS MITRA AGRO USAHA</div><div>{title}</div></div>
                    <p style={{fontSize:9,fontWeight:700,marginBottom:3,textAlign:'center'}}>B. INSENTIF PRODUKTIVITAS</p>
                    <table className="jamsostek-print-table">
                      <thead><tr><th className="jp-th">NO</th><th className="jp-th">Nama Marketing</th><th className="jp-th">Nama Nasabah</th><th className="jp-th">Plafond</th><th className="jp-th">Fund Adm</th><th className="jp-th">Pend. Adm</th><th className="jp-th">% Rate</th><th className="jp-th">Nilai Insentif</th><th className="jp-th">Keterangan</th></tr></thead>
                      <tbody>{Object.entries(groupedByEmp).map(([eid,recs])=>{const emp=empMap[parseInt(eid)];return recs.map((r,ri)=>(<tr key={r.id}>{ri===0&&<td className="jp-td" rowSpan={recs.length} style={{textAlign:'center',verticalAlign:'middle'}}>{Object.keys(groupedByEmp).indexOf(eid)+1}</td>}{ri===0&&<td className="jp-td" rowSpan={recs.length} style={{textAlign:'left',fontWeight:600,verticalAlign:'middle'}}>{empName(emp)||'-'}</td>}<td className="jp-td" style={{textAlign:'left'}}>{r.nama_nasabah}</td><td className="jp-td">{f(r.plafond)}</td><td className="jp-td">{f(r.fund_adm)}</td><td className="jp-td">{f(r.pend_adm)}</td><td className="jp-td">{(parseFloat(String(r.persentase_rate))||0)}%</td><td className="jp-td jp-total">{f(r.nilai_insentif)}</td><td className="jp-td" style={{textAlign:'left'}}>{r.keterangan||'-'}</td></tr>));})}</tbody>
                      <tfoot><tr><td className="jp-td" colSpan={2} style={{fontWeight:700}}>TOTAL</td><td className="jp-td"></td><td className="jp-td">{f(insTotalOf('plafond'))}</td><td className="jp-td">{f(insTotalOf('fund_adm'))}</td><td className="jp-td">{f(insTotalOf('pend_adm'))}</td><td className="jp-td"></td><td className="jp-td jp-total">{f(insTotalOf('nilai_insentif'))}</td><td className="jp-td"></td></tr></tfoot>
                    </table>
                    <div className="jamsostek-print-footer">
                      <div className="signature-section">
                        <div className="signature-col"><div className="signature-label">Dibuat Oleh,</div><div className="signature-space"></div><div className="signature-name">(Admin)</div></div>
                        <div className="signature-col"><div className="signature-label">Menyetujui,</div><div className="signature-space"></div><div className="signature-name signature-utama">MAT AMIN<br />DIREKTUR UTAMA</div></div>
                      </div>
                      <div className="print-date">Dicetak pada: {new Date().toLocaleDateString('id-ID',{day:'numeric' as const,month:'long' as const,year:'numeric' as const})}</div>
                    </div>
                  </div></>
                )}
              </div>
            )}
          </>
        )}
        </>)}
      </div>

      {showAttModal && (
        <div className="modal-overlay" onClick={() => setShowAttModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{maxWidth:500}}>
            <div className="modal-header"><h3>{editingAtt ? 'Edit Absensi' : 'Tambah Absensi'}</h3></div>
            <div className="modal-body">
              <div className="form-group">
                <label>Karyawan</label>
                <div className="dropdown" style={{width:'100%'}}>
                  <button className="dropdown-trigger" style={{width:'100%',justifyContent:'space-between'}} onClick={() => setShowEmp(!showEmp)}>
                    {attForm.employee_id ? (employees.find(e => e.id === parseInt(attForm.employee_id))?.user?.name || 'Terpilih') : 'Pilih Karyawan'} ▾
                  </button>
                  {showEmp && <div className="dropdown-menu" style={{width:'100%'}}>
                    {employees.map(emp => (
                      <div key={emp.id} className="dropdown-item" onClick={() => { setAttForm({...attForm, employee_id: String(emp.id)}); setShowEmp(false); fetchGradeTunjMakan(emp.id); }}>{empName(emp)} ({emp.nik})</div>
                    ))}
                  </div>}
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Jumlah Hadir</label>
                  <input className="form-input" type="number" min="0" value={attForm.jumlah_hadir} onChange={e => setAttForm({...attForm, jumlah_hadir: e.target.value})} />
                </div>
                <div className="form-group">
                  <label>Jumlah Sakit</label>
                  <input className="form-input" type="number" min="0" value={attForm.jumlah_sakit} onChange={e => setAttForm({...attForm, jumlah_sakit: e.target.value})} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Jumlah Cuti</label>
                  <input className="form-input" type="number" min="0" value={attForm.jumlah_cuti} onChange={e => setAttForm({...attForm, jumlah_cuti: e.target.value})} />
                </div>
                <div className="form-group">
                  <label>Jumlah Dinas</label>
                  <input className="form-input" type="number" min="0" value={attForm.jumlah_dinas} onChange={e => setAttForm({...attForm, jumlah_dinas: e.target.value})} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Jumlah Terlambat</label>
                  <input className="form-input" type="number" min="0" value={attForm.jumlah_terlambat} onChange={e => setAttForm({...attForm, jumlah_terlambat: e.target.value})} />
                </div>
                <div className="form-group">
                  <label>Jumlah Tidak Absen Sore</label>
                  <input className="form-input" type="number" min="0" value={attForm.jumlah_tidak_absen_sore} onChange={e => setAttForm({...attForm, jumlah_tidak_absen_sore: e.target.value})} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Jumlah Lembur</label>
                  <input className="form-input" type="number" min="0" value={attForm.jumlah_lembur} onChange={e => setAttForm({...attForm, jumlah_lembur: e.target.value})} />
                </div>
                <div className="form-group">
                  <label>Tunj. Makan per Hari (Rp)</label>
                  <input className="form-input" type="number" min="0" value={attForm.tunj_per_hari} onChange={e => setAttForm({...attForm, tunj_per_hari: e.target.value})} />
                </div>
              </div>
              <div className="form-group">
                <label>Preview Total Diterima</label>
                <div className="form-input" style={{background:'var(--gray-100)',fontWeight:700,color:'var(--primary)',display:'flex',alignItems:'center',height:42}}>
                  {formatRupiah(calcTotal(attForm.jumlah_hadir, attForm.jumlah_dinas, attForm.jumlah_tidak_absen_sore, attForm.tunj_per_hari))}
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setShowAttModal(false)}>Batal</button>
              <button className="btn btn-primary" onClick={handleSaveAtt}>{editingAtt ? 'Update' : 'Simpan'}</button>
            </div>
          </div>
        </div>
      )}

      {showInsModal && (
        <div className="modal-overlay" onClick={() => setShowInsModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{maxWidth:600}}>
            <div className="modal-header"><h3>{editingIns ? 'Edit Nasabah' : 'Tambah Nasabah'}</h3></div>
            <div className="modal-body">
              <div className="form-group">
                <label>Marketing</label>
                <div className="dropdown" style={{width:'100%'}}>
                  <button className="dropdown-trigger" style={{width:'100%',justifyContent:'space-between'}} onClick={() => setShowEmpIns(!showEmpIns)}>
                    {insForm.employee_id ? (employees.find(e => e.id === parseInt(insForm.employee_id))?.user?.name || 'Terpilih') : 'Pilih Marketing'} ▾
                  </button>
                  {showEmpIns && <div className="dropdown-menu" style={{width:'100%'}}>
                    {employees.map(emp => (
                      <div key={emp.id} className="dropdown-item" onClick={() => { setInsForm({...insForm, employee_id: String(emp.id)}); setShowEmpIns(false); }}>{empName(emp)} ({emp.nik})</div>
                    ))}
                  </div>}
                </div>
              </div>
              <div className="form-group">
                <label>Nama Nasabah</label>
                <input className="form-input" value={insForm.nama_nasabah} onChange={e => handleInsFormChange('nama_nasabah', e.target.value)} placeholder="Nama nasabah" />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Plafond (Rp)</label>
                  <input className="form-input" type="number" min="0" value={insForm.plafond} onChange={e => handleInsFormChange('plafond', e.target.value)} />
                </div>
                <div className="form-group">
                  <label>Fund Adm (Rp)</label>
                  <input className="form-input" type="number" min="0" value={insForm.fund_adm} onChange={e => handleInsFormChange('fund_adm', e.target.value)} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Pend. Adm (Rp)</label>
                  <input className="form-input" type="number" min="0" value={insForm.pend_adm} onChange={e => handleInsFormChange('pend_adm', e.target.value)} />
                </div>
                <div className="form-group">
                  <label>Rate (%)</label>
                  <input className="form-input" type="number" step="0.01" min="0" max="100" value={insForm.persentase_rate} onChange={e => handleInsFormChange('persentase_rate', e.target.value)} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Preview Insentif</label>
                  <div className="form-input" style={{background:'var(--gray-100)',fontWeight:700,color:'var(--primary)',display:'flex',alignItems:'center',height:42}}>
                    {formatRupiah(parseInt(insForm.nilai_insentif_display) || 0)}
                  </div>
                </div>
                <div className="form-group">
                  <label>Keterangan</label>
                  <div className="dropdown" style={{width:'100%'}}>
                    <button className="dropdown-trigger" style={{width:'100%',justifyContent:'space-between'}} onClick={() => setShowKeterangan(!showKeterangan)}>
                      {insForm.keterangan || 'Pilih'} ▾
                    </button>
                    {showKeterangan && <div className="dropdown-menu" style={{width:'100%'}}>
                      {['Nasabah Baru', 'Nasabah Lama', 'Target', 'Lainnya'].map(k => (
                        <div key={k} className="dropdown-item" onClick={() => { setInsForm({...insForm, keterangan: k}); setShowKeterangan(false); }}>{k}</div>
                      ))}
                    </div>}
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setShowInsModal(false)}>Batal</button>
              <button className="btn btn-primary" onClick={handleSaveIns}>{editingIns ? 'Update' : 'Simpan'}</button>
            </div>
          </div>
        </div>
      )}

      {snackbar && <div className="snackbar"><span>{snackbar}</span><button className="snackbar-close" onClick={() => setSnackbar(null)}>✕</button></div>}
    </div>
  );
}
