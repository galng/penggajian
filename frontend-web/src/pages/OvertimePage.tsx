import React, { useState, useEffect, useCallback } from 'react';
import { usePermission } from '../hooks/usePermission';
import { formatRupiah } from '../utils/format';
import api from '../services/api';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import { applyPlugin } from 'jspdf-autotable';
import ApprovalStatus from '../components/ApprovalStatus';
import OvertimeSettingsSection from '../components/setting-overtime/OvertimeSettingsSection';
applyPlugin(jsPDF);

const MONTHS = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const NOTE_DATE = 'Bandar Lampung, 25 Juni 2026';

interface OvertimeCalcSetting {
  divisor_upah_per_jam: number;
  uu_jam1_multiplier: number;
  uu_selanjutnya_multiplier: number;
  peraturan_jam1_multiplier: number;
  bonus_makan: number;
  bonus_makan_min_jam: number;
  hari_kerja_8jam_multiplier: number;
  hari_kerja_9jam_multiplier: number;
  hari_kerja_10_12jam_multiplier: number;
  luar_hari_kerja_3jam_multiplier: number;
  luar_hari_kerja_max_jam: number;
}

const DEFAULT_SETTING: OvertimeCalcSetting = {
  divisor_upah_per_jam: 173,
  uu_jam1_multiplier: 1,
  uu_selanjutnya_multiplier: 2,
  peraturan_jam1_multiplier: 1,
  bonus_makan: 50000,
  bonus_makan_min_jam: 3,
  hari_kerja_8jam_multiplier: 2,
  hari_kerja_9jam_multiplier: 3,
  hari_kerja_10_12jam_multiplier: 4,
  luar_hari_kerja_3jam_multiplier: 3,
  luar_hari_kerja_max_jam: 8,
};

interface Employee {
  id: number;
  user?: { id: number; name?: string; email?: string };
  nik?: string;
  is_active?: boolean;
  grade_info?: {
    allowances?: { tunj_makan?: number };
  };
}

interface OvertimeRow {
  id: number;
  empName: string;
  employee: Employee;
  gajiDiterima: number;
  upahPerJam: number;
  jamLembur: number;
  uuJam1: number;
  uuSelanjutnya: number;
  peraturanPerusahaan: number;
  bonusMakan: number;
  totalDiterima: number;
  savedId: number | null;
  dirty: boolean;
  verified_by?: number | null;
  verified_at?: string | null;
  approved_by?: number | null;
  approved_at?: string | null;
}

const calcUU = (upahPerJam: number, s: OvertimeCalcSetting): { jam1: number; lanjut: number } => ({
  jam1: upahPerJam * s.uu_jam1_multiplier,
  lanjut: upahPerJam * s.uu_selanjutnya_multiplier,
});

const calcPerusahaan = (upahPerJam: number, totalJam: number, s: OvertimeCalcSetting): number =>
  (upahPerJam * s.peraturan_jam1_multiplier) * totalJam;

const getBonus = (jam: number, s: OvertimeCalcSetting): number =>
  jam >= s.bonus_makan_min_jam ? s.bonus_makan : 0;

const buildNoteLines = (s: OvertimeCalcSetting): string[] => [
  'Note :',
  'Ketentuan perhitungan lembur dihari kerja',
  `1 - 8 Jam Lembur = x ${s.hari_kerja_8jam_multiplier}`,
  `9 Jam Lembur = x ${s.hari_kerja_9jam_multiplier}`,
  `10 - 12 Jam Lembur = x ${s.hari_kerja_10_12jam_multiplier}`,
  '',
  'Range Ketentuan perhitungan lembur diluar hari kerja:',
  `1-3 Jam diberikan upah lembur ${s.luar_hari_kerja_3jam_multiplier}x Upah`,
  `> 3 Jam diberikan upah lembur sesuai dg jam lembur dan maksimal lembur ${s.luar_hari_kerja_max_jam} jam`,
  '',
  `Uang Makan ${formatRupiah(s.bonus_makan)} apabila lembur minimal ${s.bonus_makan_min_jam} jam`,
];

const NoteSection = ({ isPrint = false, setting = DEFAULT_SETTING }: { isPrint?: boolean; setting?: OvertimeCalcSetting }) => (
  <div className={isPrint ? 'overtime-note-print' : 'overtime-note-screen'}>
    <div className="note-left">
      {buildNoteLines(setting).map((l, i) => l === '' ? <div key={i} className="note-spacer" /> : <div key={i}>{l}</div>)}
    </div>
    <div className="note-right">
      <div>{NOTE_DATE}</div>
      <div>PT BPRS Mitra Agro Usaha</div>
      <div className="note-sign">Mat Amin</div>
    </div>
  </div>
);

const DetailBreakdown = ({ r, s, periode }: { r: OvertimeRow; s: OvertimeCalcSetting; periode: string }) => (
  <table className="overtime-print-table overtime-detail-table">
    <tbody>
      <tr>
        <th className="op-th dtl-label" colSpan={2}>PERINCIAN PERHITUNGAN LEMBUR</th>
      </tr>
      <tr>
        <td className="op-td dtl-label">Nama Pegawai</td>
        <td className="op-td dtl-val">{r.empName}</td>
      </tr>
      <tr>
        <td className="op-td dtl-label">Periode</td>
        <td className="op-td dtl-val">{periode}</td>
      </tr>
      <tr>
        <td className="op-td dtl-label">Gaji Diterima</td>
        <td className="op-td dtl-val">{formatRupiah(r.gajiDiterima)}</td>
      </tr>
      <tr>
        <td className="op-td dtl-label">Jam Lembur</td>
        <td className="op-td dtl-val">{r.jamLembur} jam</td>
      </tr>
      <tr>
        <td className="op-td dtl-label">Upah Per Jam (Gaji / {s.divisor_upah_per_jam})</td>
        <td className="op-td dtl-val">{formatRupiah(r.upahPerJam)}</td>
      </tr>
      <tr>
        <td className="op-td dtl-label">UU Ketenagakerjaan - Jam Pertama (1/{s.divisor_upah_per_jam} x Gaji)</td>
        <td className="op-td dtl-val">{formatRupiah(r.jamLembur >= 1 ? r.uuJam1 : 0)}</td>
      </tr>
      <tr>
        <td className="op-td dtl-label">UU Ketenagakerjaan - Jam Selanjutnya (1/{s.divisor_upah_per_jam} x Gaji x {s.uu_selanjutnya_multiplier})</td>
        <td className="op-td dtl-val">{formatRupiah(r.jamLembur >= 1 ? r.uuSelanjutnya : 0)}</td>
      </tr>
      <tr>
        <td className="op-td dtl-label">Peraturan Perusahaan ({s.peraturan_jam1_multiplier} jam x jam lembur)</td>
        <td className="op-td dtl-val">{formatRupiah(r.jamLembur >= 1 ? r.peraturanPerusahaan : 0)}</td>
      </tr>
      <tr>
        <td className="op-td dtl-label">Uang Makan</td>
        <td className="op-td dtl-val">{formatRupiah(r.bonusMakan)}</td>
      </tr>
      <tr>
        <td className="op-td dtl-label dtl-total">Total Diterima</td>
        <td className="op-td dtl-val dtl-total">{formatRupiah(r.totalDiterima)}</td>
      </tr>
    </tbody>
  </table>
);

export default function OvertimePage() {
  const { can } = usePermission();
  const d = new Date();
  const [month, setMonth] = useState<number>(d.getMonth());
  const [year, setYear] = useState<number>(d.getFullYear());
  const [rows, setRows] = useState<OvertimeRow[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [salaryData, setSalaryData] = useState<Record<number, number>>({});
  const [calcSetting, setCalcSetting] = useState<OvertimeCalcSetting>(DEFAULT_SETTING);
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [snackbar, setSnackbar] = useState<string | null>(null);
  const [showMonth, setShowMonth] = useState<boolean>(false);
  const [showYear, setShowYear] = useState<boolean>(false);
  const [savedData, setSavedData] = useState<Array<Record<string, unknown>>>([]);
  const [detailItem, setDetailItem] = useState<OvertimeRow | null>(null);
  const years: number[] = Array.from({length:5}, (_,i) => year - 2 + i);

  const periode = `${year}-${String(month+1).padStart(2,'0')}`;
  const title = `Daftar Lembur Pegawai BULAN ${MONTHS[month].toUpperCase()} ${year}`;
  const today = new Date().toLocaleDateString('id-ID', { day: 'numeric' as const, month: 'long' as const, year: 'numeric' as const });

  const empName = (e: Employee | Record<string, unknown>): string => (e as { user?: { name?: string } })?.user?.name || (e as { nik?: string })?.nik || `#${(e as { id?: number })?.id}`;

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [salRes, empRes, ovtRes, settingRes] = await Promise.all([
        api.get('/salary-groups', { params: { periode, per_page: 200 } }),
        api.get('/employees', { params: { is_active: 1, per_page: 200 } }),
        api.get('/overtimes', { params: { periode, per_page: 200 } }),
        api.get('/overtime-settings'),
      ]);
      const sals: Array<Record<string, unknown>> = salRes.data.data?.data || salRes.data.data || [];
      const emps: Employee[] = empRes.data.data?.data || empRes.data.data || [];
      const ovts: Array<Record<string, unknown>> = ovtRes.data.data?.data || ovtRes.data.data || [];
      const ovtSettings: Array<Record<string, unknown>> = settingRes.data.data || [];

      setEmployees(emps);
      setSavedData(ovts);

      const cs: OvertimeCalcSetting = ovtSettings.length > 0 ? {
        divisor_upah_per_jam: parseFloat(String(ovtSettings[0].divisor_upah_per_jam)) || DEFAULT_SETTING.divisor_upah_per_jam,
        uu_jam1_multiplier: parseFloat(String(ovtSettings[0].uu_jam1_multiplier)) || DEFAULT_SETTING.uu_jam1_multiplier,
        uu_selanjutnya_multiplier: parseFloat(String(ovtSettings[0].uu_selanjutnya_multiplier)) || DEFAULT_SETTING.uu_selanjutnya_multiplier,
        peraturan_jam1_multiplier: parseFloat(String(ovtSettings[0].peraturan_jam1_multiplier)) || DEFAULT_SETTING.peraturan_jam1_multiplier,
        bonus_makan: parseFloat(String(ovtSettings[0].bonus_makan)) || DEFAULT_SETTING.bonus_makan,
        bonus_makan_min_jam: parseFloat(String(ovtSettings[0].bonus_makan_min_jam)) || DEFAULT_SETTING.bonus_makan_min_jam,
        hari_kerja_8jam_multiplier: parseFloat(String(ovtSettings[0].hari_kerja_8jam_multiplier)) || DEFAULT_SETTING.hari_kerja_8jam_multiplier,
        hari_kerja_9jam_multiplier: parseFloat(String(ovtSettings[0].hari_kerja_9jam_multiplier)) || DEFAULT_SETTING.hari_kerja_9jam_multiplier,
        hari_kerja_10_12jam_multiplier: parseFloat(String(ovtSettings[0].hari_kerja_10_12jam_multiplier)) || DEFAULT_SETTING.hari_kerja_10_12jam_multiplier,
        luar_hari_kerja_3jam_multiplier: parseFloat(String(ovtSettings[0].luar_hari_kerja_3jam_multiplier)) || DEFAULT_SETTING.luar_hari_kerja_3jam_multiplier,
        luar_hari_kerja_max_jam: parseFloat(String(ovtSettings[0].luar_hari_kerja_max_jam)) || DEFAULT_SETTING.luar_hari_kerja_max_jam,
      } : DEFAULT_SETTING;
      setCalcSetting(cs);

      const salMap: Record<number, number> = {};
      sals.forEach(s => { salMap[s.employee_id as number] = parseFloat(String(s.gaji_pokok)) || 0; });
      setSalaryData(salMap);

      const ovtMap: Record<number, Record<string, unknown>> = {};
      ovts.forEach(o => { ovtMap[o.employee_id as number] = o; });

      const initial: OvertimeRow[] = emps
        .filter(e => e.is_active !== false)
        .map(emp => {
          const gaji = salMap[emp.id] || 0;
          const upahPerJam = gaji > 0 ? gaji / cs.divisor_upah_per_jam : 0;
          const saved = ovtMap[emp.id];
          const jam = saved ? (parseFloat(String(saved.total_jam_lembur)) || 0) : 0;
          const uu = calcUU(upahPerJam, cs);
          const perusahaan = calcPerusahaan(upahPerJam, jam, cs);
          const bonusAmount = getBonus(jam, cs);
          return {
            id: emp.id,
            empName: empName(emp),
            employee: emp,
            gajiDiterima: gaji,
            upahPerJam,
            jamLembur: jam,
            uuJam1: uu.jam1,
            uuSelanjutnya: uu.lanjut,
            peraturanPerusahaan: perusahaan,
            bonusMakan: bonusAmount,
            totalDiterima: uu.lanjut + perusahaan + bonusAmount,
            savedId: saved ? (saved.id as number) : null,
            dirty: false,
            verified_by: saved?.verified_by as number | null | undefined,
            verified_at: saved?.verified_at as string | null | undefined,
            approved_by: saved?.approved_by as number | null | undefined,
            approved_at: saved?.approved_at as string | null | undefined,
          };
        });
      setRows(initial);
    } catch (err: unknown) { setSnackbar(err instanceof Error ? err.message : 'Gagal memuat data'); }
    finally { setLoading(false); }
  }, [periode]);

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    if (detailItem) document.body.classList.add('overtime-detail-print');
    else document.body.classList.remove('overtime-detail-print');
    return () => document.body.classList.remove('overtime-detail-print');
  }, [detailItem]);

  const updateJam = (empId: number, val: string) => {
    const jam = Math.max(0, parseFloat(val) || 0);
    setRows(prev => prev.map(r => {
      if (r.id !== empId) return r;
      const uu = calcUU(r.upahPerJam, calcSetting);
      const perusahaan = calcPerusahaan(r.upahPerJam, jam, calcSetting);
      const bonusAmount = getBonus(jam, calcSetting);
      return {
        ...r,
        jamLembur: jam,
        uuJam1: uu.jam1,
        uuSelanjutnya: uu.lanjut,
        peraturanPerusahaan: perusahaan,
        bonusMakan: bonusAmount,
        totalDiterima: uu.lanjut + perusahaan + bonusAmount,
        dirty: true,
      };
    }));
  };

  const saveRow = async (r: OvertimeRow) => {
    if (r.jamLembur <= 0 && !r.savedId) { setSnackbar('Jam lembur 0, tidak perlu disimpan'); return; }
    const gaji = r.gajiDiterima;
    const upah = gaji / calcSetting.divisor_upah_per_jam;
    const uu = calcUU(upah, calcSetting);
    const perusahaan = calcPerusahaan(upah, r.jamLembur, calcSetting);
    const bonusMakan = r.jamLembur >= calcSetting.bonus_makan_min_jam;
    const payload: Record<string, unknown> = {
      employee_id: r.id, periode,
      gaji_diterima: gaji, upah_perjam: upah,
      total_jam_lembur: r.jamLembur,
      lembur_uu_jam1: uu.jam1, lembur_uu_selanjutnya: uu.lanjut,
      total_lembur_uu: uu.jam1 + uu.lanjut,
      lembur_hari_kerja_8jam: Math.min(r.jamLembur, 8),
      lembur_hari_kerja_9jam: r.jamLembur > 8 && r.jamLembur <= 9 ? 1 : 0,
      lembur_hari_kerja_10_12jam: r.jamLembur > 9 ? r.jamLembur - 9 : 0,
      lembur_luar_hari_kerja: 0,
      total_lembur_perusahaan: perusahaan,
      bonus_makan: bonusMakan,
      bonus_makan_amount: bonusMakan ? getBonus(r.jamLembur, calcSetting) : 0,
    };
    try {
      if (r.savedId) await api.put(`/overtimes/${r.savedId}`, payload);
      else {
        const res = await api.post('/overtimes', payload);
        r.savedId = res.data.data?.id;
      }
      r.dirty = false;
      setSnackbar('Data lembur tersimpan');
      fetchData();
    } catch (err: unknown) { setSnackbar(err instanceof Error ? err.message : 'Gagal menyimpan'); }
  };

  const deleteRow = async (r: OvertimeRow) => {
    if (!r.savedId) return;
    if (!window.confirm('Hapus data lembur?')) return;
    try { await api.delete(`/overtimes/${r.savedId}`); setSnackbar('Data dihapus'); fetchData(); } catch { setSnackbar('Gagal menghapus'); }
  };

  const activeRows = rows.filter(r => r.jamLembur > 0 || r.savedId);

  const totals = {
    gaji: activeRows.reduce((s, r) => s + r.gajiDiterima, 0),
    jam: activeRows.reduce((s, r) => s + r.jamLembur, 0),
    uuJam1: activeRows.reduce((s, r) => s + r.uuJam1, 0),
    uuSelanjutnya: activeRows.reduce((s, r) => s + r.uuSelanjutnya, 0),
    peraturan: activeRows.reduce((s, r) => s + r.peraturanPerusahaan, 0),
    bonus: activeRows.reduce((s, r) => s + r.bonusMakan, 0),
    diterima: activeRows.reduce((s, r) => s + r.totalDiterima, 0),
  };

  const exportExcel = () => {
    if (activeRows.length === 0) { setSnackbar('Tidak ada data'); return; }
    const xlsRows: Array<Record<string, unknown>> = activeRows.map((r, i) => ({
      NO: i + 1, NAMA: r.empName,
      'Gaji Diterima': r.gajiDiterima,
      'Jam Lembur': r.jamLembur,
      'UU - Jam Pertama (1/173 x Gaji)': r.jamLembur >= 1 ? r.uuJam1 : 0,
      'UU - Jam Selanjutnya (1/173 x Gaji x 2)': r.jamLembur >= 1 ? r.uuSelanjutnya : 0,
      'Perusahaan - 1 jam x jam lembur': r.jamLembur >= 1 ? r.peraturanPerusahaan : 0,
      'Uang Makan': r.bonusMakan,
      'Total Diterima': r.totalDiterima,
    }));
    xlsRows.push({
      NO: '', NAMA: 'TOTAL',
      'Gaji Diterima': totals.gaji,
      'Jam Lembur': totals.jam,
      'UU - Jam Pertama (1/173 x Gaji)': totals.uuJam1,
      'UU - Jam Selanjutnya (1/173 x Gaji x 2)': totals.uuSelanjutnya,
      'Perusahaan - 1 jam x jam lembur': totals.peraturan,
      'Uang Makan': totals.bonus,
      'Total Diterima': totals.diterima,
    });
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(xlsRows);
    ws['!cols'] = [
      { wch: 4 }, { wch: 24 },
      { wch: 16 }, { wch: 12 },
      { wch: 22 }, { wch: 24 },
      { wch: 22 }, { wch: 12 }, { wch: 16 },
    ];
    XLSX.utils.book_append_sheet(wb, ws, 'Lembur');
    XLSX.writeFile(wb, `lembur_${periode}.xlsx`);
    setSnackbar('File Excel berhasil diunduh');
  };

  const exportPDF = () => {
    if (activeRows.length === 0) { setSnackbar('Tidak ada data'); return; }
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const todayStr = today;

    const headers = ['NO', 'NAMA', 'Gaji\nDiterima', 'Jam\nLembur', 'UU Jam Pertama\n(1/173 x Gaji)', 'UU Jam Selanjutnya\n(1/173 x Gaji x 2)', 'Perusahaan\n(1 jam x jam lembur)', 'Total\nDiterima'];
    const body: Array<Array<unknown>> = activeRows.map((r, i) => [
      i + 1, r.empName, r.gajiDiterima, r.jamLembur,
      r.jamLembur >= 1 ? r.uuJam1 : 0,
      r.jamLembur >= 1 ? r.uuSelanjutnya : 0,
      r.jamLembur >= 1 ? r.peraturanPerusahaan : 0,
      r.totalDiterima,
    ]);
    body.push(['', 'TOTAL', totals.gaji, totals.jam, totals.uuJam1, totals.uuSelanjutnya, totals.peraturan, totals.diterima]);

    doc.setFontSize(10);
    doc.text('PT. BPRS MITRA AGRO USAHA', pageW / 2, 8, { align: 'center' as const });
    doc.setFontSize(7);
    doc.text(title, pageW / 2, 12, { align: 'center' as const });

    doc.autoTable({
      head: [headers],
      body,
      startY: 15,
      margin: { bottom: 55 },
      styles: { fontSize: 6, cellPadding: 1, halign: 'right', valign: 'middle' },
      columnStyles: {
        0: { cellWidth: 5, halign: 'center' },
        1: { cellWidth: 30, halign: 'left' },
      },
      headStyles: {
        fontSize: 5, halign: 'center', fillColor: [13, 71, 161],
        textColor: 255, fontStyle: 'bold', valign: 'middle',
      },
      footStyles: { fillColor: [232, 234, 246], textColor: [13, 71, 161], fontStyle: 'bold' },
      willDrawPage: (d: { pageNumber: number }) => {
        if (d.pageNumber > 1) {
          doc.setFontSize(8);
          doc.text('PT. BPRS MITRA AGRO USAHA', pageW / 2, 8, { align: 'center' as const });
          doc.setFontSize(6);
          doc.text(title, pageW / 2, 12, { align: 'center' as const });
        }
      },
    });

    const pg = doc.internal.getNumberOfPages();
    doc.setPage(pg);
    let yy = pageH - 52;
    doc.setFontSize(7);
    doc.setFont(undefined, 'bold');
    doc.text('Note :', 10, yy);
    doc.setFont(undefined, 'normal');
    yy += 4;
    buildNoteLines(calcSetting).slice(1).forEach(l => {
      if (l === '') { yy += 3; return; }
      doc.text(l, 10, yy);
      yy += 3.4;
    });
    doc.setFontSize(8);
    doc.text(NOTE_DATE, pageW - 70, pageH - 44, { align: 'center' as const });
    doc.text('PT BPRS Mitra Agro Usaha', pageW - 70, pageH - 40, { align: 'center' as const });
    doc.setFont(undefined, 'bold');
    doc.text('Mat Amin', pageW - 70, pageH - 36, { align: 'center' as const });
    doc.setFont(undefined, 'normal');
    doc.setFontSize(7);
    doc.text(`Dicetak pada: ${todayStr}`, pageW - 10, pageH - 8, { align: 'right' as const });

    doc.save(`lembur_${periode}.pdf`);
    setSnackbar('File PDF berhasil diunduh');
  };

  const handlePrint = () => { window.print(); };
  const handlePrintDetail = () => { window.print(); };

  const printTable = (
    <table className="overtime-print-table">
      <thead>
        <tr>
          <th className="op-th op-cluster" colSpan={2}>Identitas</th>
          <th className="op-th op-cluster" colSpan={2}>Gaji Diterima & Jam Lembur</th>
          <th className="op-th op-cluster" colSpan={2}>Perhitungan UU Ketenagakerjaan</th>
          <th className="op-th op-cluster">Peraturan Perusahaan</th>
          <th className="op-th op-cluster" colSpan={2}>Total</th>
        </tr>
        <tr>
          <th className="op-th">NO</th>
          <th className="op-th">NAMA</th>
          <th className="op-th">Gaji Diterima</th>
          <th className="op-th">Jam Lembur</th>
          <th className="op-th">Jam Pertama<br/>(1/173 x Gaji)</th>
          <th className="op-th">Jam Selanjutnya<br/>(1/173 x Gaji x 2)</th>
          <th className="op-th">1 jam x jam lembur</th>
          <th className="op-th">Total Diterima</th>
          <th className="op-th">Jumlah</th>
        </tr>
      </thead>
      <tbody>
        {activeRows.map((r, i) => (
          <tr key={r.id}>
            <td className="op-td">{i + 1}</td>
            <td className="op-td">{r.empName}</td>
            <td className="op-td">{formatRupiah(r.gajiDiterima)}</td>
            <td className="op-td">{r.jamLembur}</td>
            <td className="op-td">{r.jamLembur >= 1 ? formatRupiah(r.uuJam1) : '-'}</td>
            <td className="op-td">{r.jamLembur >= 1 ? formatRupiah(r.uuSelanjutnya) : '-'}</td>
            <td className="op-td">{r.jamLembur >= 1 ? formatRupiah(r.peraturanPerusahaan) : '-'}</td>
            <td className="op-td">{r.jamLembur >= 1 ? formatRupiah(r.totalDiterima) : '-'}</td>
            <td className="op-td"></td>
          </tr>
        ))}
        <tr className="op-total">
          <td className="op-td" colSpan={2}>TOTAL</td>
          <td className="op-td">{formatRupiah(totals.gaji)}</td>
          <td className="op-td">{totals.jam}</td>
          <td className="op-td">{formatRupiah(totals.uuJam1)}</td>
          <td className="op-td">{formatRupiah(totals.uuSelanjutnya)}</td>
          <td className="op-td">{formatRupiah(totals.peraturan)}</td>
          <td className="op-td">{formatRupiah(totals.diterima)}</td>
          <td className="op-td">{formatRupiah(totals.diterima)}</td>
        </tr>
      </tbody>
    </table>
  );

  return (
    <div>
      <div className="page-header">
        <h2>Lembur Pegawai</h2>
        <div className="flex gap-2">
          {showSettings ? (
            <button className="btn btn-outline" onClick={() => setShowSettings(false)}>← Kembali ke Daftar</button>
          ) : (
            <>
              <button className="btn btn-primary" onClick={() => setShowSettings(true)}>⚙ Setting Detail Lembur</button>
              <button className="btn btn-outline" onClick={exportPDF}>PDF</button>
              <button className="btn btn-outline" onClick={exportExcel}>Excel</button>
              <button className="btn btn-outline" onClick={handlePrint}>Print</button>
            </>
          )}
        </div>
      </div>
      <div className="page-body">
        {showSettings ? (
          <OvertimeSettingsSection onChanged={fetchData} />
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
          <div style={{marginLeft:'auto',fontSize:12,color:'var(--gray-500)'}}>
            {activeRows.length} pegawai dengan lembur
          </div>
        </div>

        <div id="overtime-print-area" className="pph21-print-area">
          <div className="pph21-print-title">
            <div>PT. BPRS MITRA AGRO USAHA</div>
            <div>{title}</div>
          </div>
          {printTable}
          <NoteSection isPrint setting={calcSetting} />
        </div>

        <div className="salary-table-title no-print">
          <div style={{fontSize:'13px',marginBottom:'2px'}}>PT. BPRS MITRA AGRO USAHA</div>
          {title}
        </div>

        <div className="no-print" style={{background:'var(--primary-light)',padding:'8px 12px',borderRadius:'var(--radius)',marginBottom:12,fontSize:12,color:'var(--primary)'}}>
          <strong>Aturan Perhitungan:</strong> Upah/Jam = Gaji Diterima / {calcSetting.divisor_upah_per_jam}. UU: Jam Pertama = 1/{calcSetting.divisor_upah_per_jam} x Gaji, Jam Selanjutnya = 1/{calcSetting.divisor_upah_per_jam} x Gaji x {calcSetting.uu_selanjutnya_multiplier}. Perusahaan: {calcSetting.peraturan_jam1_multiplier} jam x jam lembur. Uang Makan {formatRupiah(calcSetting.bonus_makan)} jika {'>='} {calcSetting.bonus_makan_min_jam} jam.
        </div>

        {loading ? <div className="loading-wrap"><div className="spinner" /><p>Memuat data...</p></div> : rows.length === 0 ? (
          <div className="empty-state"><h4>Tidak ada data</h4><p>Pastikan data gaji sudah diinput</p></div>
        ) : (
          <div className="table-wrap">
            <table className="salary-table lembur-table">
              <thead>
                <tr className="cluster-row">
                  <th className="cluster-identitas" colSpan={2} style={{background:'#37474f'}}>Identitas</th>
                  <th className="cluster-pendapatan" colSpan={3} style={{background:'#1565c0'}}>Gaji Diterima & Jam Lembur</th>
                  <th className="cluster-tunjangan" colSpan={2} style={{background:'#6a1b9a'}}>Perhitungan UU Ketenagakerjaan</th>
                  <th className="cluster-potongan" style={{background:'#e65100'}}>Peraturan Perusahaan</th>
                  <th className="cluster-jumlah" colSpan={2} style={{background:'#2e7d32'}}>Total</th>
                  <th className="cluster-jmldtr" style={{background:'#455a64'}}>Status</th>
                </tr>
                <tr className="sub-header-row">
                  <th className="col-no">NO</th>
                  <th className="col-nama">NAMA</th>
                  <th className="col-gaji">Gaji Diterima</th>
                  <th className="col-pot" style={{minWidth:70}}>Jam Lembur</th>
                  <th className="col-tunj" style={{width:50,textAlign:'center',padding:0}}>Aksi</th>
                  <th className="col-tunj">Jam Pertama<br/>(1/173 x Gaji)</th>
                  <th className="col-tunj">Jam Selanjutnya<br/>(1/173 x Gaji x 2)</th>
                  <th className="col-tunj">1 jam x jam lembur</th>
                  <th className="col-bruto">Total Diterima</th>
                  <th className="col-thp">Jumlah</th>
                  <th className="col-status">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => {
                  const isActive = r.jamLembur > 0 || r.savedId;
                  return (
                    <tr key={r.id} style={isActive ? {} : {opacity:0.5}}>
                      <td className="col-no">{i + 1}</td>
                      <td className="col-nama">{r.empName}</td>
                      <td className="col-gaji">{formatRupiah(r.gajiDiterima)}</td>
                      <td className="col-pot">
                        <input
                          type="number"
                          min="0"
                          max="24"
                          step="0.5"
                          value={r.jamLembur || ''}
                          onChange={e => updateJam(r.id, e.target.value)}
                          style={{width:55,padding:'1px 4px',textAlign:'right',border:'1px solid #ccc',borderRadius:3,fontSize:11}}
                          placeholder="0"
                        />
                      </td>
                      <td style={{textAlign:'center',padding:0,whiteSpace:'nowrap'}}>
                        <button className="btn btn-outline btn-sm" onClick={() => setDetailItem(r)} style={{padding:'1px 6px',fontSize:10}}>Detail</button>
                        {r.dirty && can('canCrud') && (
                          <button className="btn btn-primary btn-sm" onClick={() => saveRow(r)} style={{padding:'1px 6px',fontSize:10}}>Simpan</button>
                        )}
                        {r.savedId && !r.dirty && can('canDelete') && (
                          <button className="btn btn-danger btn-sm" onClick={() => deleteRow(r)} style={{padding:'1px 6px',fontSize:10}}>Hps</button>
                        )}
                      </td>
                      <td className="col-tunj">{r.jamLembur >= 1 ? formatRupiah(r.uuJam1) : '-'}</td>
                      <td className="col-tunj">{r.jamLembur >= 1 ? formatRupiah(r.uuSelanjutnya) : '-'}</td>
                      <td className="col-tunj" style={{fontWeight:700}}>{r.jamLembur >= 1 ? formatRupiah(r.peraturanPerusahaan) : '-'}</td>
                      <td className="col-bruto">{r.jamLembur >= 1 ? formatRupiah(r.totalDiterima) : '-'}</td>
                      <td className="col-thp">-</td>
                      <td className="col-status">
                        {r.savedId ? (
                          <ApprovalStatus
                            model="overtime"
                            id={r.savedId}
                            verifiedBy={r.verified_by}
                            verifiedAt={r.verified_at}
                            approvedBy={r.approved_by}
                            approvedAt={r.approved_at}
                            onUpdate={() => fetchData()}
                          />
                        ) : '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="total-row">
                  <td className="col-no"></td>
                  <td className="col-nama" style={{fontWeight:700}}>TOTAL</td>
                  <td className="col-gaji">{formatRupiah(totals.gaji)}</td>
                  <td className="col-pot">{totals.jam}</td>
                  <td></td>
                  <td className="col-tunj">{formatRupiah(totals.uuJam1)}</td>
                  <td className="col-tunj">{formatRupiah(totals.uuSelanjutnya)}</td>
                  <td className="col-tunj" style={{fontWeight:700}}>{formatRupiah(totals.peraturan)}</td>
                  <td className="col-bruto" style={{fontWeight:700}}>{formatRupiah(totals.diterima)}</td>
                  <td className="col-thp" style={{fontWeight:800}}>{formatRupiah(totals.diterima)}</td>
                  <td className="col-status"></td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}

        </>
        )}
      </div>

      {detailItem && (
        <div className="modal-overlay" onClick={() => setDetailItem(null)}>
          <div className="modal-content overtime-detail-modal" onClick={e => e.stopPropagation()} style={{maxWidth:520}}>
            <div className="modal-header"><h3>Detail Lembur: {detailItem.empName}</h3></div>
            <div className="modal-body">
              <DetailBreakdown r={detailItem} s={calcSetting} periode={`${MONTHS[month]} ${year}`} />
            </div>
            <div className="modal-footer">
              <button className="btn btn-primary" onClick={handlePrintDetail}>🖨 Cetak</button>
              <button className="btn btn-outline" onClick={() => setDetailItem(null)}>Tutup</button>
            </div>
          </div>
        </div>
      )}

      {detailItem && (
        <div className="overtime-detail-print-area">
          <div className="pph21-print-title">
            <div>PT. BPRS MITRA AGRO USAHA</div>
            <div>DETAIL LEMBUR {detailItem.empName.toUpperCase()} - {MONTHS[month].toUpperCase()} {year}</div>
          </div>
          <DetailBreakdown r={detailItem} s={calcSetting} periode={`${MONTHS[month]} ${year}`} />
          <NoteSection isPrint setting={calcSetting} />
        </div>
      )}

      {snackbar && <div className="snackbar"><span>{snackbar}</span><button className="snackbar-close" onClick={() => setSnackbar(null)}>✕</button></div>}
    </div>
  );
}
