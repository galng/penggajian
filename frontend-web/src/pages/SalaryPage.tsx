import React, { useState, useEffect, useCallback, useRef } from 'react';
import { formatRupiah } from '../utils/format';
import api from '../services/api';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import { applyPlugin } from 'jspdf-autotable';
import { usePermission } from '../hooks/usePermission';
import ApprovalStatus from '../components/ApprovalStatus';
applyPlugin(jsPDF);

const MONTHS = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];

const TUNJANGAN: Array<{ key: string; label: string }> = [
  { key: 'tunj_fungsional', label: 'Fungsional' },
  { key: 'tunj_komunikasi', label: 'Komunikasi' },
  { key: 'tunj_struktural', label: 'Struktural' },
  { key: 'tunj_jobdesc', label: 'Job Desc' },
  { key: 'tunj_kendaraan', label: 'Kendaraan' },
  { key: 'tunj_pendidikan', label: 'Pendidikan' },
  { key: 'tunj_masakerja', label: 'Masa Kerja' },
  { key: 'tunj_insentif', label: 'Insentive' },
  { key: 'tunj_makan', label: 'Makan' },
  { key: 'tunj_pph', label: 'PPH' },
  { key: 'tunj_jamsostek', label: 'JAMSOSTEK' },
];

const POTONGAN: Array<{ key: string; label: string }> = [
  { key: 'pot_angsuran', label: 'Angsuran' },
  { key: 'pot_pph', label: 'PPH' },
  { key: 'pot_bpjs', label: 'BPJS' },
];

const MODUL_PENDAPATAN: Array<{ key: string; label: string }> = [
  { key: 'absensi_insentif', label: 'Absensi+Insentif' },
  { key: 'lembur', label: 'Lembur' },
  { key: 'insentif_deposito', label: 'Insentif Deposito' },
];

interface SalaryItem {
  id: number;
  employee_id: number;
  employee?: Employee;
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
  notes?: string;
  total_bruto: number;
  total_potongan: number;
  take_home_pay: number;
  status?: string;
  verified_by?: number | null;
  verified_at?: string | null;
  approved_by?: number | null;
  approved_at?: string | null;
  modul?: {
    tunj_makan_absensi?: number;
    transport_absensi?: number;
    lembur?: number;
    bonus_makan_lembur?: number;
    insentif_produktivitas?: number;
    insentif_deposito?: number;
    insentif_tambahan?: number;
    pph_perbulan?: number;
    jht_pegawai?: number;
    jp_pegawai?: number;
    bpjs_pegawai?: number;
    angsuran_qardhul?: number;
    angsuran_reguler?: number;
    angsuran_pinjaman?: number;
  } | null;
  total_pendapatan?: number;
  total_potongan_net?: number;
  gaji_bersih?: number;
  kelengkapan?: KelengkapanModul | null;
  [key: string]: unknown;
}

interface KelengkapanModul {
  terisi: boolean;
  disetujui: boolean;
  lengkap: boolean;
  kurang: string[];
}

interface Employee {
  id: number;
  user?: User;
  nik?: string;
  position_id?: number | null;
  position?: {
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
  } | null;
}

interface User {
  id: number;
  name?: string;
  email?: string;
}

interface SalaryForm {
  employee_id: string;
  gaji_pokok: string;
  tunj_fungsional: string;
  tunj_komunikasi: string;
  tunj_struktural: string;
  tunj_jobdesc: string;
  tunj_kendaraan: string;
  tunj_pendidikan: string;
  tunj_masakerja: string;
  tunj_insentif: string;
  tunj_makan: string;
  tunj_pph: string;
  tunj_jamsostek: string;
  pot_angsuran: string;
  pot_pph: string;
  pot_bpjs: string;
  bpjs_pegawai: string;
  notes: string;
  [key: string]: unknown;
}

interface ClusterHeader {
  label: string;
  colSpan: number;
  className: string;
}

const initForm = (item: SalaryItem | null): SalaryForm => ({
  employee_id: item?.employee_id ?? '',
  gaji_pokok: item?.gaji_pokok ?? '',
  tunj_fungsional: item?.tunj_fungsional ?? '', tunj_komunikasi: item?.tunj_komunikasi ?? '',
  tunj_struktural: item?.tunj_struktural ?? '', tunj_jobdesc: item?.tunj_jobdesc ?? '',
  tunj_kendaraan: item?.tunj_kendaraan ?? '', tunj_pendidikan: item?.tunj_pendidikan ?? '',
  tunj_masakerja: item?.tunj_masakerja ?? '', tunj_insentif: item?.tunj_insentif ?? '',
  tunj_makan: item?.tunj_makan ?? '', tunj_pph: item?.tunj_pph ?? '',
  tunj_jamsostek: item?.tunj_jamsostek ?? '',
  pot_angsuran: item?.pot_angsuran ?? '', pot_pph: item?.pot_pph ?? '',
  pot_bpjs: item?.pot_bpjs ?? '', bpjs_pegawai: item?.bpjs_pegawai ?? '',
  notes: item?.notes ?? '',
});

const clusterHeaders: ClusterHeader[] = [
  { label: '', colSpan: 3, className: '' },
  { label: 'TUNJANGAN', colSpan: 11, className: 'cluster-tunjangan' },
  { label: 'JUMLAH', colSpan: 1, className: 'cluster-jumlah' },
  { label: 'PENDAPATAN MODUL', colSpan: 3, className: 'cluster-tunjangan' },
  { label: 'JML PEND', colSpan: 1, className: 'cluster-jumlah' },
  { label: 'POTONGAN', colSpan: 3, className: 'cluster-potongan' },
  { label: 'JML POT', colSpan: 1, className: 'cluster-jmlpot' },
  { label: 'DITERIMA', colSpan: 1, className: 'cluster-jmldtr' },
  { label: '', colSpan: 2, className: '' },
];

function isMobile() {
  return window.innerWidth < 768;
}

export default function SalaryPage() {
  const { roleLabel, can } = usePermission();
  const d = new Date();
  const [month, setMonth] = useState<number>(d.getMonth());
  const [year, setYear] = useState<number>(d.getFullYear());
  const [periode, setPeriode] = useState<string>(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`);
  const [data, setData] = useState<SalaryItem[]>([]);
  const [allData, setAllData] = useState<SalaryItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');
  const [filtered, setFiltered] = useState<SalaryItem[]>([]);
  const [snackbar, setSnackbar] = useState<string | null>(null);
  const tableRef = useRef<HTMLDivElement | null>(null);
  const [mobileView, setMobileView] = useState<boolean>(isMobile());

  const [showModal, setShowModal] = useState<boolean>(false);
  const [editing, setEditing] = useState<SalaryItem | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [form, setForm] = useState<SalaryForm>({} as SalaryForm);
  const [selectedPositionName, setSelectedPositionName] = useState<string>('');
  const [calcSource, setCalcSource] = useState<string>('');

  const [showMonth, setShowMonth] = useState<boolean>(false);
  const [showYear, setShowYear] = useState<boolean>(false);
  const [showEmp, setShowEmp] = useState<boolean>(false);

  const [expandedCard, setExpandedCard] = useState<number | null>(null);
  const [showMobileFilter, setShowMobileFilter] = useState<boolean>(false);
const [generating, setGenerating] = useState<boolean>(false);
const [showGenerateConfirm, setShowGenerateConfirm] = useState<boolean>(false);

  const years: number[] = Array.from({length:5}, (_,i) => year - 2 + i);

  useEffect(() => {
    const handler = () => setMobileView(isMobile());
    window.addEventListener('resize', handler);
    return () => window.removeEventListener('resize', handler);
  }, []);

  const fetchData = useCallback(async () => {
    const p = `${year}-${String(month+1).padStart(2,'0')}`;
    setPeriode(p);
    try {
      const res = await api.get('/salary-groups', { params: { periode: p, per_page: 200 } });
      const items: SalaryItem[] = res.data.data?.data || res.data.data || [];
      setData(items);
      setAllData(items);
    } catch { setSnackbar('Gagal memuat data gaji'); }
    finally { setLoading(false); }
  }, [month, year]);

  const fetchEmployees = useCallback(async () => {
    try {
      const res = await api.get('/employees', { params: { per_page: 200 } });
      setEmployees(res.data.data?.data || res.data.data || []);
    } catch {}
  }, []);

  useEffect(() => { fetchEmployees(); }, [fetchEmployees]);
  useEffect(() => { setLoading(true); fetchData(); }, [fetchData]);

  useEffect(() => {
    if (!search.trim()) { setFiltered(data); return; }
    const q = search.toLowerCase();
    setFiltered(data.filter(s => {
      const e = s.employee || {};
      return (e.nik||'').toLowerCase().includes(q) || (e.user?.name||'').toLowerCase().includes(q);
    }));
  }, [search, data]);

  const openAdd = () => { setEditing(null); setForm(initForm(null)); setCalcSource(''); setShowModal(true); };
  const openEdit = (item: SalaryItem) => { setEditing(item); setForm(initForm(item)); setCalcSource('tersimpan'); setShowModal(true); };

  const handleSave = async () => {
    if (!form.employee_id) { setSnackbar('Pilih karyawan'); return; }
    const payload: Record<string, unknown> = { employee_id: parseInt(form.employee_id), periode };
    TUNJANGAN.forEach(f => payload[f.key] = parseFloat(form[f.key]) || 0);
    POTONGAN.forEach(f => payload[f.key] = parseFloat(form[f.key]) || 0);
    payload.bpjs_pegawai = parseFloat(form.bpjs_pegawai) || 0;
    payload.gaji_pokok = parseFloat(form.gaji_pokok) || 0;
    payload.notes = form.notes;
    try {
      if (editing) await api.put(`/salary-groups/${editing.id}`, payload);
      else await api.post('/salary-groups', payload);
      setSnackbar(editing ? 'Data gaji diperbarui' : 'Data gaji ditambahkan');
      setShowModal(false); fetchData();
    } catch (err: unknown) { setSnackbar(err instanceof Error ? err.message : 'Gagal menyimpan'); }
  };

  const handleDelete = async (item: SalaryItem) => {
    if (!window.confirm(`Hapus gaji ${item.employee?.user?.name || item.employee_id}?`)) return;
    try { await api.delete(`/salary-groups/${item.id}`); setSnackbar('Data dihapus'); fetchData(); }
    catch { setSnackbar('Gagal menghapus'); }
  };

  const handleGenerateNextPeriod = async () => {
    setGenerating(true);
    try {
      const fromPeriode = periode;
      const res = await api.post('/salary-groups/generate-next-period', { from_periode: fromPeriode });
      const msg = res.data?.message || 'Berhasil';
      setSnackbar(msg);

      // Auto-navigate to next period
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

  const empName = (e: Employee | Record<string, unknown>): string => (e as { user?: User })?.user?.name || (e as { nik?: string })?.nik || `#${(e as { id?: number })?.id}`;

  const totalRow = (key: string): number => filtered.reduce((s, i) => s + Number(i[key]), 0);

  const modulValue = (item: SalaryItem, key: string): number => {
    const m = item.modul || {};
    if (key === 'absensi_insentif') return (Number(m.tunj_makan_absensi) || 0) + (Number(m.transport_absensi) || 0);
    if (key === 'lembur') return (Number(m.lembur) || 0) + (Number(m.bonus_makan_lembur) || 0);
    if (key === 'insentif_deposito' || key === 'insentif_produktivitas' || key === 'insentif_tambahan') return Number(m[key]) || 0;
    return Number(m[key]) || 0;
  };

  const potValue = (item: SalaryItem, key: string): number => {
    const m = item.modul || {};
    if (key === 'pot_angsuran') return (Number(m.angsuran_pinjaman) || 0) || (Number(item.pot_angsuran) || 0);
    if (key === 'pot_pph') return (Number(m.pph_perbulan) || 0) || (Number(item.pot_pph) || 0);
    if (key === 'pot_bpjs') return (Number(m.bpjs_pegawai) || 0) || (Number(item.pot_bpjs) || 0);
    return Number(item[key]) || 0;
  };

  const totalModule = (key: string): number => filtered.reduce((s, i) => s + modulValue(i, key), 0);
  const totalPot = (key: string): number => filtered.reduce((s, i) => s + potValue(i, key), 0);

  const totalPendapatanDisplay = (item: SalaryItem): number =>
    Number(item.total_pendapatan ?? 0) || (Number(item.total_bruto || 0) + totalModuleExtra(item));
  const totalModuleExtra = (item: SalaryItem): number =>
    MODUL_PENDAPATAN.reduce((s, mp) => s + modulValue(item, mp.key), 0);
  const totalPotonganDisplay = (item: SalaryItem): number =>
    Number(item.total_potongan_net ?? 0) || (Number(item.total_potongan || 0));
  const gajiBersihDisplay = (item: SalaryItem): number =>
    Number(item.gaji_bersih ?? 0) || (totalPendapatanDisplay(item) - totalPotonganDisplay(item));

  const kelengkapanInfo = (k?: KelengkapanModul | null) => {
    if (!k) return null;
    if (k.lengkap) return { label: 'SIAP', color: '#2E7D32', bg: '#E8F5E9', title: 'Semua modul terisi & disetujui' };
    if (k.terisi) return { label: 'DISETUJUI', color: '#E65100', bg: '#FFF3E0', title: 'Semua modul terisi, tapi ada yang belum disetujui' };
    return { label: 'KURANG', color: '#C62828', bg: '#FFEBEE', title: 'Belum lengkap: ' + ((k.kurang || []).join(', ') || '-') };
  };
  const thStyle = (w: number | string, align: string = 'right'): React.CSSProperties => ({ padding: '6px 8px', fontSize: 10, fontWeight: 700, color: '#444', textAlign: align as React.CSSProperties['textAlign'], minWidth: w as number, borderBottom: '1px solid #e0e0e0', background: '#f8f9fa', position: 'sticky', top: 0, zIndex: 2 });
  const tdStyle = (w: number | string, align: string = 'right'): React.CSSProperties => ({ padding: '5px 8px', fontSize: 11, textAlign: align as React.CSSProperties['textAlign'], minWidth: w as number, borderBottom: '1px solid #f5f5f5', whiteSpace: 'nowrap' });

  const exportExcel = () => {
    if (filtered.length === 0) { setSnackbar('Tidak ada data untuk diexport'); return; }
    const rows = filtered.map((item, i) => {
      const e = item.employee || {};
      return {
        'NO': i + 1, 'NAMA': empName(e),
        'Gaji Pokok': item.gaji_pokok,
        ...Object.fromEntries(TUNJANGAN.map(t => [t.label, item[t.key]])),
        'JUMLAH': item.total_bruto,
        ...Object.fromEntries(MODUL_PENDAPATAN.map(mp => [mp.label, modulValue(item, mp.key)])),
        'JML PENDAPATAN': totalPendapatanDisplay(item),
        ...Object.fromEntries(POTONGAN.map(p => [p.label, potValue(item, p.key)])),
        'JML POTONGAN': totalPotonganDisplay(item),
        'JML DITERIMA': gajiBersihDisplay(item),
        'STATUS': kelengkapanInfo(item.kelengkapan)?.label || '',
      };
    });
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = [{ wch: 4 }, { wch: 24 }, { wch: 14 }, ...TUNJANGAN.map(() => ({ wch: 12 })), { wch: 12 },
      ...MODUL_PENDAPATAN.map(() => ({ wch: 12 })), { wch: 12 },
      ...POTONGAN.map(() => ({ wch: 10 })), { wch: 14 }, { wch: 16 }, { wch: 12 }];
    XLSX.utils.book_append_sheet(wb, ws, 'Daftar Gaji');
    XLSX.writeFile(wb, `daftar_gaji_${periode}.xlsx`);
    setSnackbar('File Excel berhasil diunduh');
  };

  const exportPDF = () => {
    if (filtered.length === 0) { setSnackbar('Tidak ada data untuk diexport'); return; }
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const title = `DAFTAR GAJI PEGAWAI BULAN ${MONTHS[month].toUpperCase()} ${year}`;
    const headers = ['NO', 'NAMA', 'Gaji Pokok',
      ...TUNJANGAN.map(t => t.label), 'JUMLAH',
      ...MODUL_PENDAPATAN.map(mp => mp.label), 'JML PENDAPATAN',
      ...POTONGAN.map(p => p.label), 'JML POTONGAN', 'JML DITERIMA', 'STATUS'];
    const body = filtered.map((item, i) => {
      const e = item.employee || {};
      return [i + 1, empName(e), item.gaji_pokok,
        ...TUNJANGAN.map(t => item[t.key]), item.total_bruto,
        ...MODUL_PENDAPATAN.map(mp => modulValue(item, mp.key)), totalPendapatanDisplay(item),
        ...POTONGAN.map(p => potValue(item, p.key)), totalPotonganDisplay(item), gajiBersihDisplay(item),
        kelengkapanInfo(item.kelengkapan)?.label || ''];
    });
    const totals = ['', 'TOTAL', totalRow('gaji_pokok'),
      ...TUNJANGAN.map(t => totalRow(t.key)), totalRow('total_bruto'),
      ...MODUL_PENDAPATAN.map(mp => totalModule(mp.key)), filtered.reduce((s, i) => s + totalPendapatanDisplay(i), 0),
      ...POTONGAN.map(p => totalPot(p.key)), filtered.reduce((s, i) => s + totalPotonganDisplay(i), 0), filtered.reduce((s, i) => s + gajiBersihDisplay(i), 0),
      ''];
    body.push(totals);
    doc.setFontSize(11);
    doc.text('PT. BPRS MITRA AGRO USAHA', pageW / 2, 8, { align: 'center' });
    doc.setFontSize(8);
    doc.text(title, pageW / 2, 13, { align: 'center' });
    doc.autoTable({
      head: [headers], body, startY: 16, margin: { bottom: 40 },
      styles: { fontSize: 6, cellPadding: 1.2, halign: 'right' },
      columnStyles: { 0: { cellWidth: 6, halign: 'center' }, 1: { cellWidth: 38, halign: 'left' } },
      headStyles: { fontSize: 5.5, halign: 'center', fillColor: [13, 71, 161], textColor: 255, fontStyle: 'bold' },
      footStyles: { fillColor: [232, 234, 246], textColor: [13, 71, 161], fontStyle: 'bold' },
    });
    doc.save(`daftar_gaji_${periode}.pdf`);
    setSnackbar('File PDF berhasil diunduh');
  };

  const handlePrint = () => window.print();

  const styles: Record<string, React.CSSProperties | ((arg?: unknown) => React.CSSProperties)> = {
    container: { padding: 20, maxWidth: 1400, margin: '0 auto' as const },
    header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 },
    headerTitle: { fontSize: 20, fontWeight: 700, color: '#1a1a2e', margin: 0, display: 'flex', alignItems: 'center', gap: 8 },
    filterBar: {
      display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap',
      background: '#fff', borderRadius: 12, padding: '10px 16px',
      boxShadow: '0 1px 3px rgba(0,0,0,.06)', border: '1px solid #f0f0f0', marginBottom: 16,
    },
    badge: { fontSize: 11, fontWeight: 600, padding: '2px 10px', borderRadius: 10, background: '#E3F2FD', color: '#1565C0' },
    searchInput: {
      flex: 1, minWidth: 160, border: '1px solid #e0e0e0', borderRadius: 8, padding: '7px 12px',
      fontSize: 13, outline: 'none', background: '#f8f9fa',
    },
    btn: (variant: string = 'outline'): React.CSSProperties => ({
      padding: '6px 14px', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer',
      border: variant === 'primary' ? 'none' : '1px solid #e0e0e0',
      background: variant === 'primary' ? '#1E88E5' : variant === 'danger' ? '#fff' : '#fff',
      color: variant === 'primary' ? '#fff' : variant === 'danger' ? '#D32F2F' : '#444',
      transition: 'all .15s',
    }),
    card: {
      background: '#fff', borderRadius: 12, padding: 14,
      boxShadow: '0 1px 3px rgba(0,0,0,.06)', border: '1px solid #f0f0f0',
      cursor: 'pointer', transition: 'all .2s',
    },
    cardHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
    cardName: { fontSize: 14, fontWeight: 700, color: '#1a1a2e' },
    cardNIK: { fontSize: 11, color: '#999' },
    cardRow: { display: 'flex', justifyContent: 'space-between', padding: '3px 0', fontSize: 12 },
    cardLabel: { color: '#888' },
    cardValue: { fontWeight: 600, color: '#333' },
    totalValue: { fontWeight: 700, color: '#1E88E5' },
    badgeStatus: (status: string): React.CSSProperties => ({
      fontSize: 10, fontWeight: 600, padding: '2px 8px', borderRadius: 10,
      background: status === 'paid' ? '#E8F5E9' : status === 'approved' ? '#E3F2FD' : status === 'verified' ? '#FFF3E0' : '#f5f5f5',
      color: status === 'paid' ? '#2E7D32' : status === 'approved' ? '#1565C0' : status === 'verified' ? '#E65100' : '#999',
    }),
    sectionTitle: { fontSize: 13, fontWeight: 700, color: '#1a1a2e', margin: '12px 0 8px', paddingBottom: 6, borderBottom: '2px solid #f0f0f0' },
    iconBtn: { border: 'none', background: 'transparent', cursor: 'pointer', padding: 4, borderRadius: 6, color: '#888', fontSize: 16, lineHeight: 1 },
  };

  const renderTable = () => (
    <div className="table-wrap" ref={tableRef} style={{ borderRadius: 12, boxShadow: '0 1px 3px rgba(0,0,0,.06)', border: '1px solid #f0f0f0', overflowX: 'auto', marginBottom: 16 }}>
      <table className="salary-table" id="salary-print-area" style={{ minWidth: 2200, borderCollapse: 'collapse', fontSize: 11, width: '100%' }}>
        <thead>
          <tr className="cluster-row" style={{ background: '#f8f9fa' }}>
            {clusterHeaders.map((ch, i) => (
              <th key={i} colSpan={ch.colSpan} className={ch.className} style={{
                padding: '6px 8px', fontSize: 10, fontWeight: 700, color: '#fff', textAlign: 'center' as const,
                background: ch.className === 'cluster-tunjangan' ? '#1565C0' :
                  ch.className === 'cluster-potongan' ? '#B71C1C' :
                  ch.className === 'cluster-jumlah' ? '#2E7D32' :
                  ch.className === 'cluster-bpjs' ? '#6A1B9A' :
                  ch.className === 'cluster-jmlpot' ? '#E65100' :
                  ch.className === 'cluster-jmldtr' ? '#0D47A1' : 'transparent',
              }}>{ch.label}</th>
            ))}
          </tr>
          <tr className="sub-header-row" style={{ background: '#f8f9fa' }}>
            <th className="col-no" style={thStyle(40)}>NO</th>
            <th className="col-nama" style={thStyle(180, 'left')}>NAMA</th>
            <th className="col-gaji" style={thStyle(110)}>Gaji Pokok/Honor</th>
            {TUNJANGAN.map(t => <th key={t.key} className="col-tunj" style={thStyle(95)}>{t.label}</th>)}
            <th className="col-bruto" style={{...thStyle(110), color: '#1E88E5'}}>JUMLAH</th>
            {MODUL_PENDAPATAN.map(mp => <th key={mp.key} className="col-modul" style={thStyle(108)}>{mp.label}</th>)}
            <th className="col-jmlpend" style={{...thStyle(118), color: '#1E88E5'}}>JML PENDAPATAN</th>
            {POTONGAN.map(p => <th key={p.key} className="col-pot" style={thStyle(90)}>{p.label}</th>)}
            <th className="col-totpot" style={thStyle(110)}>JML POTONGAN</th>
            <th className="col-thp" style={{...thStyle(125), color: '#0D47A1'}}>JML DITERIMA</th>
            <th className="col-status" style={thStyle(140, 'center')}>Status</th>
            <th className="col-aksi" style={thStyle(100, 'center')}>Aksi</th>
          </tr>
        </thead>
        <tbody>
          {filtered.map((item, idx) => {
            const e = item.employee || {};
            return (
              <tr key={item.id} style={{ transition: 'background .15s' }}
                onMouseEnter={e => e.currentTarget.style.background = '#f0f7ff'}
                onMouseLeave={e => e.currentTarget.style.background = ''}
              >
                <td className="col-no" style={tdStyle(40, 'center')}>{idx + 1}</td>
                <td className="col-nama" style={{...tdStyle(180, 'left'), fontWeight: 600}}>{empName(e)}</td>
                <td className="col-gaji" style={tdStyle(110)}>{formatRupiah(item.gaji_pokok)}</td>
                {TUNJANGAN.map(t => <td key={t.key} className="col-tunj" style={tdStyle(95)}>{formatRupiah(item[t.key])}</td>)}
                <td className="col-bruto" style={{...tdStyle(110), fontWeight: 700, color: '#1E88E5'}}>{formatRupiah(item.total_bruto)}</td>
                {MODUL_PENDAPATAN.map(mp => <td key={mp.key} className="col-modul" style={{...tdStyle(108), color: '#1565C0'}}>{formatRupiah(modulValue(item, mp.key))}</td>)}
                <td className="col-jmlpend" style={{...tdStyle(118), fontWeight: 700, color: '#1E88E5'}}>{formatRupiah(totalPendapatanDisplay(item))}</td>
                {POTONGAN.map(p => <td key={p.key} className="col-pot" style={{...tdStyle(90), color: '#D32F2F'}}>{formatRupiah(potValue(item, p.key))}</td>)}
                <td className="col-totpot" style={{...tdStyle(110), fontWeight: 700, color: '#D32F2F'}}>{formatRupiah(totalPotonganDisplay(item))}</td>
                <td className="col-thp" style={{...tdStyle(125), fontWeight: 800, color: '#0D47A1', fontSize: 12}}>{formatRupiah(gajiBersihDisplay(item))}</td>
                <td className="col-status" style={tdStyle(140, 'center')}>
                  {(() => {
                    const ki = kelengkapanInfo(item.kelengkapan);
                    return ki ? (
                      <div title={ki.title} style={{ display: 'inline-block', padding: '2px 8px', borderRadius: 10, fontSize: 9, fontWeight: 700, color: ki.color, background: ki.bg, border: `1px solid ${ki.color}33`, whiteSpace: 'nowrap', marginBottom: 4 }}>{ki.label}</div>
                    ) : null;
                  })()}
                  <ApprovalStatus
                    model="salary_group" id={item.id} status={item.status}
                    verifiedBy={item.verified_by} verifiedAt={item.verified_at}
                    approvedBy={item.approved_by} approvedAt={item.approved_at}
                    onUpdate={() => fetchData()}
                  />
                </td>
                <td className="col-aksi" style={{...tdStyle(100, 'center'), whiteSpace: 'nowrap'}}>
                  {can('canCrud') && (
                    <button className="btn btn-outline btn-sm" onClick={() => openEdit(item)}
                      style={{ padding: '3px 8px', fontSize: 11, borderRadius: 6, border: '1px solid #e0e0e0', background: '#fff', cursor: 'pointer', color: '#444' }}>Edit</button>
                  )}
                  {can('canDelete') && (
                    <button className="btn btn-danger btn-sm" onClick={() => handleDelete(item)}
                      style={{ padding: '3px 8px', fontSize: 11, borderRadius: 6, border: '1px solid #e0e0e0', background: '#fff', cursor: 'pointer', color: '#D32F2F', marginLeft: 4 }}>Hapus</button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr className="total-row" style={{ background: '#f8f9fa' }}>
            <td className="col-no" style={tdStyle(40)}></td>
            <td className="col-nama font-bold" style={{...tdStyle(180, 'left'), fontWeight: 700, color: '#0D47A1'}}>TOTAL</td>
            <td className="col-gaji font-bold" style={{...tdStyle(110), fontWeight: 700}}>{formatRupiah(totalRow('gaji_pokok'))}</td>
            {TUNJANGAN.map(t => <td key={t.key} className="col-tunj font-bold" style={{...tdStyle(95), fontWeight: 700}}>{formatRupiah(totalRow(t.key))}</td>)}
            <td className="col-bruto font-bold" style={{...tdStyle(110), fontWeight: 700, color: '#1E88E5'}}>{formatRupiah(totalRow('total_bruto'))}</td>
            {MODUL_PENDAPATAN.map(mp => <td key={mp.key} className="col-modul font-bold" style={{...tdStyle(108), fontWeight: 700}}>{formatRupiah(totalModule(mp.key))}</td>)}
            <td className="col-jmlpend font-bold" style={{...tdStyle(118), fontWeight: 800, color: '#1E88E5'}}>{formatRupiah(filtered.reduce((s, i) => s + totalPendapatanDisplay(i), 0))}</td>
            {POTONGAN.map(p => <td key={p.key} className="col-pot font-bold" style={{...tdStyle(90), fontWeight: 700, color: '#D32F2F'}}>{formatRupiah(totalPot(p.key))}</td>)}
            <td className="col-totpot font-bold" style={{...tdStyle(110), fontWeight: 800, color: '#D32F2F'}}>{formatRupiah(filtered.reduce((s, i) => s + totalPotonganDisplay(i), 0))}</td>
            <td className="col-thp font-bold" style={{...tdStyle(125), fontWeight: 800, color: '#1E88E5'}}>{formatRupiah(filtered.reduce((s, i) => s + gajiBersihDisplay(i), 0))}</td>
            <td className="col-status" style={tdStyle(140)}></td>
            <td className="col-aksi" style={tdStyle(100)}></td>
          </tr>
        </tfoot>
      </table>
    </div>
  );

  const renderCard = (item: SalaryItem, idx: number) => {
    const e = item.employee || {};
    const expanded = expandedCard === item.id;
    return (
      <div key={item.id} style={{...styles.card as React.CSSProperties, marginBottom: 10 }}
        onClick={() => setExpandedCard(expanded ? null : item.id)}
        onMouseEnter={e => e.currentTarget.style.borderColor = '#1E88E5'}
        onMouseLeave={e => e.currentTarget.style.borderColor = '#f0f0f0'}
      >
        <div style={styles.cardHeader as React.CSSProperties}>
          <div>
            <div style={styles.cardName as React.CSSProperties}>{empName(e)}</div>
            <div style={styles.cardNIK as React.CSSProperties}>{e.nik || ''}</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {(() => {
              const ki = kelengkapanInfo(item.kelengkapan);
              return ki ? (
                <span title={ki.title} style={{ padding: '3px 8px', borderRadius: 10, fontSize: 9, fontWeight: 700, color: ki.color, background: ki.bg, border: `1px solid ${ki.color}33`, whiteSpace: 'nowrap' }}>{ki.label}</span>
              ) : null;
            })()}
            <ApprovalStatus
              model="salary_group" id={item.id} status={item.status}
              verifiedBy={item.verified_by} verifiedAt={item.verified_at}
              approvedBy={item.approved_by} approvedAt={item.approved_at}
              onUpdate={() => fetchData()}
            />
            <button style={styles.iconBtn as React.CSSProperties} onClick={e => { e.stopPropagation(); setExpandedCard(expanded ? null : item.id); }}>
              {expanded ? '▲' : '▼'}
            </button>
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderTop: '1px solid #f5f5f5', marginTop: 4 }}>
          <div>
            <div style={{ fontSize: 10, color: '#999' }}>Gaji Pokok</div>
            <div style={{ fontSize: 13, fontWeight: 700 }}>{formatRupiah(item.gaji_pokok)}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 10, color: '#999' }}>Take Home Pay</div>
            <div style={{ fontSize: 13, fontWeight: 800, color: '#1E88E5' }}>{formatRupiah(gajiBersihDisplay(item))}</div>
          </div>
        </div>
        {expanded && (
          <div style={{ borderTop: '1px solid #f0f0f0', paddingTop: 8, marginTop: 4 }}>
            <div style={styles.sectionTitle as React.CSSProperties}>Tunjangan</div>
            {TUNJANGAN.filter(t => Number(item[t.key]) > 0).map(t => (
              <div key={t.key} style={styles.cardRow as React.CSSProperties}>
                <span style={styles.cardLabel as React.CSSProperties}>{t.label}</span>
                <span style={styles.cardValue as React.CSSProperties}>{formatRupiah(item[t.key])}</span>
              </div>
            ))}
            <div style={styles.cardRow as React.CSSProperties}>
              <span style={{...(styles.cardLabel as React.CSSProperties), fontWeight: 700}}>Total Bruto</span>
              <span style={{...(styles.totalValue as React.CSSProperties), fontWeight: 700}}>{formatRupiah(item.total_bruto)}</span>
            </div>

            <div style={styles.sectionTitle as React.CSSProperties}>Pendapatan Modul</div>
            {MODUL_PENDAPATAN.filter(mp => modulValue(item, mp.key) > 0).map(mp => (
              <div key={mp.key} style={styles.cardRow as React.CSSProperties}>
                <span style={styles.cardLabel as React.CSSProperties}>{mp.label}</span>
                <span style={{...(styles.cardValue as React.CSSProperties), color: '#1565C0'}}>{formatRupiah(modulValue(item, mp.key))}</span>
              </div>
            ))}
            <div style={styles.cardRow as React.CSSProperties}>
              <span style={{...(styles.cardLabel as React.CSSProperties), fontWeight: 700}}>Jumlah Pendapatan</span>
              <span style={{...(styles.totalValue as React.CSSProperties), fontWeight: 700}}>{formatRupiah(totalPendapatanDisplay(item))}</span>
            </div>

            <div style={styles.sectionTitle as React.CSSProperties}>Potongan</div>
            {POTONGAN.filter(p => potValue(item, p.key) > 0).map(p => (
              <div key={p.key} style={styles.cardRow as React.CSSProperties}>
                <span style={styles.cardLabel as React.CSSProperties}>{p.label}</span>
                <span style={{...(styles.cardValue as React.CSSProperties), color: '#D32F2F'}}>{formatRupiah(potValue(item, p.key))}</span>
              </div>
            ))}
            <div style={styles.cardRow as React.CSSProperties}>
              <span style={{...(styles.cardLabel as React.CSSProperties), fontWeight: 700}}>Total Potongan</span>
              <span style={{fontWeight: 700, color: '#D32F2F'}}>{formatRupiah(totalPotonganDisplay(item))}</span>
            </div>

            <div style={{ borderTop: '2px solid #f0f0f0', marginTop: 8, paddingTop: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                <span style={{ fontWeight: 800 }}>GAJI BERSIH</span>
                <span style={{ fontWeight: 800, color: '#1E88E5' }}>{formatRupiah(gajiBersihDisplay(item))}</span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              {can('canCrud') && (
                <button onClick={e => { e.stopPropagation(); openEdit(item); }}
                  style={{...(styles.btn() as React.CSSProperties), flex: 1, textAlign: 'center'}}>Edit</button>
              )}
              {can('canDelete') && (
                <button onClick={e => { e.stopPropagation(); handleDelete(item); }}
                  style={{...(styles.btn('danger') as React.CSSProperties), flex: 1, textAlign: 'center'}}>Hapus</button>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div style={styles.container as React.CSSProperties}>
      <div style={styles.header as React.CSSProperties}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <h2 style={styles.headerTitle as React.CSSProperties}>
            <svg viewBox="0 0 24 24" width={22} height={22} fill="none" stroke="#1E88E5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/>
            </svg>
            Daftar Gaji Utama
          </h2>
          <span style={styles.badge as React.CSSProperties}>{roleLabel}</span>
        </div>
        <div className="flex gap-2" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button onClick={exportPDF} style={styles.btn() as React.CSSProperties}>PDF</button>
          <button onClick={exportExcel} style={styles.btn() as React.CSSProperties}>Excel</button>
          <button onClick={handlePrint} style={styles.btn() as React.CSSProperties}>Print</button>
          {can('canCrud') && <button onClick={() => setShowGenerateConfirm(true)} disabled={generating}
            style={{...(styles.btn() as React.CSSProperties), display: 'flex', alignItems: 'center', gap: 4 }}>
            <span style={{ fontSize: 14, lineHeight: 1 }}>⟳</span> Generate Periode Baru
          </button>}
          {can('canCrud') && <button onClick={openAdd} style={{...(styles.btn('primary') as React.CSSProperties), display: 'flex', alignItems: 'center', gap: 4 }}>
            <span style={{ fontSize: 16, lineHeight: 1 }}>+</span> Tambah Gaji
          </button>}
        </div>
      </div>

      <div style={styles.filterBar as React.CSSProperties}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <div className="dropdown" style={{ position: 'relative' }}>
            <button className="dropdown-trigger" onClick={() => setShowMonth(!showMonth)}
              style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid #e0e0e0', background: '#fff', cursor: 'pointer', fontSize: 13, display: 'flex', alignItems: 'center', gap: 4 }}>
              {MONTHS[month]} <span style={{ fontSize: 10 }}>▾</span>
            </button>
            {showMonth && <div className="dropdown-menu" style={{ position: 'absolute', top: '100%', left: 0, zIndex: 50, background: '#fff', borderRadius: 8, boxShadow: '0 4px 16px rgba(0,0,0,.12)', minWidth: 140, padding: 4, marginTop: 4 }}>
              {MONTHS.map((m,i) => (
                <div key={i} className="dropdown-item" onClick={() => { setMonth(i); setShowMonth(false); }}
                  style={{ padding: '6px 12px', cursor: 'pointer', borderRadius: 6, fontSize: 13, background: i === month ? '#E3F2FD' : '' }}>{m}</div>
              ))}
            </div>}
          </div>
          <div className="dropdown" style={{ position: 'relative' }}>
            <button className="dropdown-trigger" onClick={() => setShowYear(!showYear)}
              style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid #e0e0e0', background: '#fff', cursor: 'pointer', fontSize: 13, display: 'flex', alignItems: 'center', gap: 4 }}>
              {year} <span style={{ fontSize: 10 }}>▾</span>
            </button>
            {showYear && <div className="dropdown-menu" style={{ position: 'absolute', top: '100%', left: 0, zIndex: 50, background: '#fff', borderRadius: 8, boxShadow: '0 4px 16px rgba(0,0,0,.12)', minWidth: 100, padding: 4, marginTop: 4 }}>
              {years.map(y => (
                <div key={y} className="dropdown-item" onClick={() => { setYear(y); setShowYear(false); }}
                  style={{ padding: '6px 12px', cursor: 'pointer', borderRadius: 6, fontSize: 13, background: y === year ? '#E3F2FD' : '' }}>{y}</div>
              ))}
            </div>}
          </div>
        </div>
        <div style={{ flex: 1, minWidth: 140, position: 'relative' }}>
          <input placeholder="Cari karyawan..." value={search} onChange={e => setSearch(e.target.value)}
            style={styles.searchInput as React.CSSProperties} />
        </div>
        <div style={{ fontSize: 12, color: '#999', whiteSpace: 'nowrap' }}>{filtered.length} data</div>
        {mobileView && (
          <button onClick={() => setShowMobileFilter(!showMobileFilter)} style={styles.iconBtn as React.CSSProperties}>
            {showMobileFilter ? '✕' : '☰'}
          </button>
        )}
      </div>

      <div className="salary-table-title" id="salary-print-title" style={{ textAlign: 'center', marginBottom: 12, display: mobileView ? 'none' : 'block' }}>
        <div style={{ fontSize: 13, fontWeight: 600 }}>PT. BPRS MITRA AGRO USAHA</div>
        <div style={{ fontSize: 12, color: '#666' }}>DAFTAR GAJI PEGAWAI BULAN {MONTHS[month].toUpperCase()} {year}</div>
      </div>

      {loading ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 200 }}>
          <div className="loading-wrap"><div className="spinner" /><p>Memuat data...</p></div>
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 48, background: '#fff', borderRadius: 12, border: '1px solid #f0f0f0' }}>
          <svg viewBox="0 0 24 24" width={48} height={48} fill="none" stroke="#ccc" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: 12 }}>
            <rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/>
          </svg>
          <h4 style={{ margin: '0 0 4px', color: '#666' }}>Tidak ada data gaji</h4>
          <p style={{ fontSize: 13, color: '#999', margin: 0 }}>Tekan + Tambah Gaji untuk menambah data</p>
        </div>
      ) : mobileView ? (
        <div style={{ marginBottom: 16 }}>
          {filtered.map((item, idx) => renderCard(item, idx))}
          {filtered.length > 1 && (
            <div style={{ background: '#fff', borderRadius: 12, padding: 14, border: '1px solid #f0f0f0', marginBottom: 10 }}>
              <div style={{ fontWeight: 700, color: '#0D47A1', marginBottom: 8 }}>TOTAL</div>
              <div style={styles.cardRow as React.CSSProperties}><span style={styles.cardLabel as React.CSSProperties}>Gaji Pokok</span><span style={styles.cardValue as React.CSSProperties}>{formatRupiah(totalRow('gaji_pokok'))}</span></div>
              <div style={styles.cardRow as React.CSSProperties}><span style={styles.cardLabel as React.CSSProperties}>Total Bruto</span><span style={{...(styles.totalValue as React.CSSProperties)}}>{formatRupiah(totalRow('total_bruto'))}</span></div>
              <div style={styles.cardRow as React.CSSProperties}><span style={styles.cardLabel as React.CSSProperties}>Jumlah Pendapatan</span><span style={{...(styles.totalValue as React.CSSProperties)}}>{formatRupiah(filtered.reduce((s, i) => s + totalPendapatanDisplay(i), 0))}</span></div>
              <div style={styles.cardRow as React.CSSProperties}><span style={styles.cardLabel as React.CSSProperties}>Total Potongan</span><span style={{fontWeight: 700, color: '#D32F2F'}}>{formatRupiah(filtered.reduce((s, i) => s + totalPotonganDisplay(i), 0))}</span></div>
              <div style={{ borderTop: '2px solid #f0f0f0', marginTop: 6, paddingTop: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                  <span style={{ fontWeight: 800 }}>Take Home Pay</span>
                  <span style={{ fontWeight: 800, color: '#1E88E5' }}>{formatRupiah(filtered.reduce((s, i) => s + gajiBersihDisplay(i), 0))}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        renderTable()
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.4)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="modal-content" onClick={e => e.stopPropagation()}
            style={{ background: '#fff', borderRadius: 16, maxWidth: 600, width: '90%', maxHeight: '90vh', overflow: 'auto', boxShadow: '0 20px 60px rgba(0,0,0,.2)' }}>
            <div className="modal-header" style={{ padding: '20px 24px 0' }}>
              <h3 style={{ fontSize: 18, fontWeight: 700, color: '#0D47A1', textAlign: 'center' }}>{editing ? 'Edit Gaji' : 'Tambah Gaji'}</h3>
            </div>
            <div className="modal-body" style={{ padding: '16px 24px' }}>
              {/* Source badge */}
              {calcSource && (
                <div style={{
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                  padding: '4px 12px', borderRadius: 20, marginBottom: 12,
                  background: calcSource === 'grade' ? '#E8F5E9' : calcSource === 'position' ? '#E3F2FD' : '#FFF3E0',
                  color: calcSource === 'grade' ? '#2E7D32' : calcSource === 'position' ? '#1565C0' : '#E65100',
                  fontSize: 11, fontWeight: 600,
                }}>
                  {calcSource === 'grade' ? '📊 Grade Gaji' : calcSource === 'position' ? '📋 Default Jabatan' : calcSource === 'tersimpan' ? '💾 Data Tersimpan' : '⚠️ Belum Diatur'}
                </div>
              )}
              <div className="form-group" style={{ marginBottom: 12 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#666', display: 'block', marginBottom: 4 }}>Karyawan</label>
                <div className="dropdown" style={{ position: 'relative', width: '100%' }}>
                  <button className="dropdown-trigger" onClick={() => !editing && setShowEmp(!showEmp)}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #e0e0e0', background: editing ? '#f5f5f5' : '#fff', cursor: editing ? 'not-allowed' : 'pointer', fontSize: 13, textAlign: 'left', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    {form.employee_id ? (employees.find(e => e.id === parseInt(form.employee_id))?.user?.name || 'Terpilih') : 'Pilih Karyawan'} {!editing && '▾'}
                  </button>
                  {showEmp && !editing && <div className="dropdown-menu" style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 60, background: '#fff', borderRadius: 8, boxShadow: '0 4px 16px rgba(0,0,0,.12)', maxHeight: 200, overflowY: 'auto', marginTop: 4, padding: 4 }}>
                    {employees.map(emp => (
                      <div key={emp.id} className="dropdown-item" onClick={() => {
                        const newForm = {...form, employee_id: String(emp.id)};
                        if (!editing) {
                          api.get(`/employees/${emp.id}/calculate-salary`).then(res => {
                            const d = res.data.data;
                            setCalcSource(d?.source || 'none');
                            newForm.gaji_pokok = String(d?.gaji_pokok ?? '');
                            TUNJANGAN.forEach(t => { newForm[t.key] = String((d as Record<string, unknown>)?.[t.key] ?? ''); });
                            POTONGAN.forEach(p => { newForm[p.key] = String((d as Record<string, unknown>)?.[p.key] ?? ''); });
                            newForm.bpjs_pegawai = String(d?.bpjs_pegawai ?? '');
                            const posNama = typeof emp.position === 'object' ? emp.position?.nama : emp.position;
                            setSelectedPositionName(posNama || '');
                            setForm({...newForm});
                          }).catch(() => {
                            setCalcSource('none');
                            setForm({...newForm});
                          });
                        } else {
                          setForm(newForm);
                        }
                        setShowEmp(false);
                      }}
                        style={{ padding: '6px 12px', cursor: 'pointer', borderRadius: 6, fontSize: 13 }}>{empName(emp)} ({emp.nik})</div>
                    ))}
                  </div>}
                </div>
              </div>
              <div className="form-group" style={{ marginBottom: 12 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#666', display: 'block', marginBottom: 4 }}>Gaji Pokok / Honor</label>
                <input className="form-input" type="number" value={form.gaji_pokok}
                  disabled
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #e0e0e0', fontSize: 13, outline: 'none', background: '#f5f5f5', color: '#666', cursor: 'not-allowed' }} />
              </div>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#1565C0', margin: '12px 0 8px', paddingBottom: 4, borderBottom: '2px solid #E3F2FD' }}>TUNJANGAN</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 8 }}>
                {TUNJANGAN.map(f => (
                  <div key={f.key} className="form-group">
                    <label style={{ fontSize: 11, fontWeight: 500, color: '#888', display: 'block', marginBottom: 2 }}>{f.label}</label>
                    <input className="form-input" type="number" value={form[f.key]}
                      disabled
                      style={{ width: '100%', padding: '6px 10px', borderRadius: 6, border: '1px solid #e0e0e0', fontSize: 12, outline: 'none', background: '#f5f5f5', color: '#666', cursor: 'not-allowed' }} />
                  </div>
                ))}
              </div>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#B71C1C', margin: '12px 0 8px', paddingBottom: 4, borderBottom: '2px solid #FFCDD2' }}>POTONGAN</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 8 }}>
                {POTONGAN.map(f => (
                  <div key={f.key} className="form-group">
                    <label style={{ fontSize: 11, fontWeight: 500, color: '#888', display: 'block', marginBottom: 2 }}>{f.label}</label>
                    <input className="form-input" type="number" value={form[f.key]}
                      disabled
                      style={{ width: '100%', padding: '6px 10px', borderRadius: 6, border: '1px solid #e0e0e0', fontSize: 12, outline: 'none', background: '#f5f5f5', color: '#666', cursor: 'not-allowed' }} />
                  </div>
                ))}
                <div className="form-group">
                  <label style={{ fontSize: 11, fontWeight: 500, color: '#888', display: 'block', marginBottom: 2 }}>BPJS Pegawai</label>
                  <input className="form-input" type="number" value={form.bpjs_pegawai}
                    disabled
                    style={{ width: '100%', padding: '6px 10px', borderRadius: 6, border: '1px solid #e0e0e0', fontSize: 12, outline: 'none', background: '#f5f5f5', color: '#666', cursor: 'not-allowed' }} />
                </div>
              </div>
              <div className="form-group" style={{ marginTop: 12 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#666', display: 'block', marginBottom: 4 }}>Catatan</label>
                <textarea className="form-textarea" value={form.notes}
                  onChange={e => setForm({...form, notes: e.target.value})}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #e0e0e0', fontSize: 13, outline: 'none', minHeight: 60, resize: 'vertical' }} />
              </div>
            </div>
            <div className="modal-footer" style={{ padding: '0 24px 18px', display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button className="btn btn-outline" onClick={() => setShowModal(false)}
                style={{ padding: '8px 20px', borderRadius: 8, border: '1px solid #e0e0e0', background: '#fff', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>Batal</button>
              <button className="btn btn-primary" onClick={handleSave}
                style={{ padding: '8px 20px', borderRadius: 8, border: 'none', background: '#1E88E5', color: '#fff', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>Simpan</button>
            </div>
          </div>
        </div>
      )}

      {showGenerateConfirm && (
        <div className="modal-overlay" onClick={() => setShowGenerateConfirm(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.4)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="modal-content" onClick={e => e.stopPropagation()}
            style={{ background: '#fff', borderRadius: 16, maxWidth: 420, width: '90%', padding: 24, boxShadow: '0 20px 60px rgba(0,0,0,.2)', textAlign: 'center' }}>
            <h3 style={{ margin: '0 0 8px', fontSize: 18, fontWeight: 700, color: '#1a1a2e' }}>Generate Periode Baru</h3>
            <p style={{ fontSize: 14, color: '#666', margin: '0 0 6px' }}>
              Salin data gaji dari <strong>{periode}</strong> ke bulan berikutnya?
            </p>
            <p style={{ fontSize: 12, color: '#999', margin: '0 0 16px' }}>
              Data yang sudah ada di periode berikutnya tidak akan ditimpa.
              Hasil generate bisa diedit seperti biasa.
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
              <button onClick={() => setShowGenerateConfirm(false)}
                style={{ padding: '8px 20px', borderRadius: 8, border: '1px solid #e0e0e0', background: '#fff', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>Batal</button>
              <button onClick={handleGenerateNextPeriod} disabled={generating}
                style={{ padding: '8px 20px', borderRadius: 8, border: 'none', background: '#1E88E5', color: '#fff', cursor: 'pointer', fontSize: 13, fontWeight: 600, opacity: generating ? 0.7 : 1 }}>
                {generating ? 'Memproses...' : 'Generate'}
              </button>
            </div>
          </div>
        </div>
      )}

      {snackbar && (
        <div style={{ position: 'fixed', bottom: 20, left: '50%', transform: 'translateX(-50%)', background: '#333', color: '#fff', padding: '10px 20px', borderRadius: 10, fontSize: 13, zIndex: 300, display: 'flex', alignItems: 'center', gap: 10, boxShadow: '0 4px 16px rgba(0,0,0,.2)' }}>
          <span>{snackbar}</span>
          <button onClick={() => setSnackbar(null)} style={{ border: 'none', background: 'transparent', color: '#fff', cursor: 'pointer', fontSize: 16, lineHeight: 1 }}>✕</button>
        </div>
      )}
    </div>
  );
}
