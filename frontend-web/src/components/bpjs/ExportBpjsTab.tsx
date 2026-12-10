import { useState, useEffect, useCallback } from 'react';
import { formatRupiah } from '../../utils/format';
import api from '../../services/api';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import { applyPlugin } from 'jspdf-autotable';

applyPlugin(jsPDF);

interface BpjsItem {
  id: number;
  employee_id: number;
  upah_sebulan: number;
  jht_perusahaan: number;
  jkk_jkm_perusahaan: number;
  jp_perusahaan: number;
  jpk_perusahaan: number;
  total_tunjangan: number;
  jp_pegawai: number;
  jht_pegawai: number;
  total_iuran: number;
  employee?: { user?: { name?: string }; nik?: string; id?: number };
}

interface Props { periode: string; month: number; year: number }

const MONTHS = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];

export default function ExportBpjsTab({ periode, month, year }: Props) {
  const [data, setData] = useState<BpjsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [snackbar, setSnackbar] = useState<string | null>(null);

  const title = `DAFTAR TUNJANGAN JAMSOSTEK / BPJS PEGAWAI PT BPRS MITRA AGRO USAHA BULAN ${MONTHS[month].toUpperCase()} ${year}`;

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/bpjs', { params: { periode, per_page: 500 } });
      setData(res.data.data?.data || res.data.data || []);
    } catch {}
    finally { setLoading(false); }
  }, [periode]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const empName = (e: { user?: { name?: string }; nik?: string; id?: number }) =>
    e?.user?.name || e?.nik || `#${e?.id}`;
  const f = (v: number | string | null | undefined) => (Number(v) || 0).toLocaleString('id-ID');
  const totalOf = (key: keyof BpjsItem) => data.reduce((s, i) => s + Number(i[key] || 0), 0);

  const exportExcel = () => {
    if (data.length === 0) { setSnackbar('Tidak ada data'); return; }
    const rows = data.map((r, i) => ({
      NO: i + 1, NAMA: empName(r.employee || {}),
      'Upah Sebulan': r.upah_sebulan,
      'JHT': r.jht_perusahaan,
      'JKK+JKM': r.jkk_jkm_perusahaan,
      'JP': r.jp_perusahaan,
      'JPK': r.jpk_perusahaan,
      'JML TUNJANGAN': r.total_tunjangan,
      'JP Pegawai': r.jp_pegawai,
      'JHT Pegawai': r.jht_pegawai,
      'JML IURAN': r.total_iuran,
    }));
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = [{ wch: 4 }, { wch: 24 }, { wch: 16 }, { wch: 14 }, { wch: 14 }, { wch: 12 }, { wch: 14 }, { wch: 16 }, { wch: 14 }, { wch: 14 }, { wch: 16 }];
    XLSX.utils.book_append_sheet(wb, ws, 'BPJS');
    const ketRows = [
      { 'Keterangan': '' },
      { 'Keterangan': `JHT (${(data[0]?.jht_perusahaan / (data[0]?.upah_sebulan || 1) * 100).toFixed(1)}%)` },
      { 'Keterangan': `JKK + JKM (${(data[0]?.jkk_jkm_perusahaan / (data[0]?.upah_sebulan || 1) * 100).toFixed(2)}%)` },
      { 'Keterangan': `JP (${(data[0]?.jp_perusahaan / (data[0]?.upah_sebulan || 1) * 100).toFixed(1)}%)` },
      { 'Keterangan': `JPK (${(data[0]?.jpk_perusahaan / (data[0]?.upah_sebulan || 1) * 100).toFixed(1)}%)` },
    ];
    const wsKet = XLSX.utils.json_to_sheet(ketRows);
    XLSX.utils.book_append_sheet(wb, wsKet, 'Keterangan');
    XLSX.writeFile(wb, `bpjs_${periode}.xlsx`);
    setSnackbar('File Excel berhasil diunduh');
  };

  const exportPDF = () => {
    if (data.length === 0) { setSnackbar('Tidak ada data'); return; }
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const today = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

    const headers = ['NO', 'NAMA', 'Upah Sebulan', 'JHT', 'JKK+JKM', 'JP', 'JPK', 'JUMLAH\nTUNJANGAN', 'JP\nPegawai', 'JHT\nPegawai', 'JUMLAH\nIURAN'];
    const body = data.map((r, i) => [i + 1, empName(r.employee || {}), r.upah_sebulan, r.jht_perusahaan, r.jkk_jkm_perusahaan, r.jp_perusahaan, r.jpk_perusahaan, r.total_tunjangan, r.jp_pegawai, r.jht_pegawai, r.total_iuran]);
    body.push(['', 'TOTAL', totalOf('upah_sebulan'), totalOf('jht_perusahaan'), totalOf('jkk_jkm_perusahaan'), totalOf('jp_perusahaan'), totalOf('jpk_perusahaan'), totalOf('total_tunjangan'), totalOf('jp_pegawai'), totalOf('jht_pegawai'), totalOf('total_iuran')]);

    doc.setFontSize(10);
    doc.text('PT. BPRS MITRA AGRO USAHA', pageW / 2, 8, { align: 'center' });
    doc.setFontSize(7);
    doc.text(title, pageW / 2, 12, { align: 'center' });

    doc.autoTable({
      head: [headers], body, startY: 15, margin: { bottom: 40 },
      styles: { fontSize: 6, cellPadding: 1, halign: 'right', valign: 'middle' },
      columnStyles: { 0: { cellWidth: 5, halign: 'center' }, 1: { cellWidth: 30, halign: 'left' } },
      headStyles: { fontSize: 5.5, halign: 'center', fillColor: [13, 71, 161], textColor: 255, fontStyle: 'bold', valign: 'middle' },
      footStyles: { fillColor: [232, 234, 246], textColor: [13, 71, 161], fontStyle: 'bold' },
      willDrawPage: (d: { pageNumber: number }) => {
        if (d.pageNumber > 1) {
          doc.setFontSize(8); doc.text('PT. BPRS MITRA AGRO USAHA', pageW / 2, 8, { align: 'center' });
          doc.setFontSize(6); doc.text(title, pageW / 2, 12, { align: 'center' });
        }
      },
    });

    const pg = doc.internal.getNumberOfPages();
    doc.setPage(pg);
    const yy = pageH - 40;
    const cw = 55, gap = 15, sx = (pageW - (cw * 2 + gap)) / 2;
    doc.setFontSize(9);
    [['Dibuat Oleh,', '(Admin)'], ['Menyetujui,', 'DIREKTUR UTAMA']].forEach(([l, n], i) => {
      const x = sx + i * (cw + gap); doc.text(l, x + cw / 2, yy, { align: 'center' }); doc.text(n, x + cw / 2, yy + 16, { align: 'center', maxWidth: cw });
    });
    doc.setFontSize(7);
    doc.text(`Dicetak pada: ${today}`, pageW - 10, yy + 24, { align: 'right' });
    doc.save(`bpjs_${periode}.pdf`);
    setSnackbar('File PDF berhasil diunduh');
  };

  return (
    <div>
      <div className="flex gap-2" style={{ marginBottom: 16 }}>
        <button className="btn btn-primary" onClick={exportExcel} disabled={data.length === 0}>Export Excel</button>
        <button className="btn btn-outline" onClick={exportPDF} disabled={data.length === 0}>Export PDF</button>
      </div>

      {loading ? (
        <div className="loading-wrap"><div className="spinner" /><p>Memuat...</p></div>
      ) : data.length === 0 ? (
        <div className="empty-state"><h4>Tidak ada data untuk diexport</h4></div>
      ) : (
        <div style={{ background: '#f8f9fa', borderRadius: 8, padding: 12, fontSize: 12 }}>
          <strong>{data.length} data pegawai</strong> siap di-export untuk periode <strong>{periode}</strong>
        </div>
      )}
      {snackbar && <div className="snackbar"><span>{snackbar}</span><button className="snackbar-close" onClick={() => setSnackbar(null)}>✕</button></div>}
    </div>
  );
}
