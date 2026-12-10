import { useEffect, useState } from 'react';
import { formatRupiah, getPeriodeLabel } from '../utils/format';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import QRCode from 'qrcode';

export interface ThrSlipData {
  id: number;
  employee_id: number;
  periode: string;
  jumlah: number;
  tanggal_bayar: string | null;
  status: string;
  keterangan: string | null;
  employee?: {
    id: number;
    nik?: string;
    position?: string;
    employment_status?: string;
    nama?: string;
    user?: { name?: string };
  } | null;
  formula?: {
    gaji_bruto?: number;
    masa_kerja?: number;
    pengali?: number;
    ratio?: number;
    batas_bulan?: number;
    proporsional?: number;
    jumlah?: number;
  } | null;
}

interface Props {
  slip: ThrSlipData;
  onBack: () => void;
}

const STATUS_LABEL: Record<string, string> = {
  pending: 'Pending',
  dibayar: 'Dibayar',
  dibatalkan: 'Dibatalkan',
};

function formatTanggal(date: string | null | undefined): string {
  if (!date) return '';
  const d = new Date(date);
  if (isNaN(d.getTime())) return '';
  const months = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

export default function ThrSlipView({ slip, onBack }: Props) {
  const [namaDiserahkan, setNamaDiserahkan] = useState('');
  const [namaMenyetujui, setNamaMenyetujui] = useState('');
  const [namaPenerima, setNamaPenerima] = useState('');

  useEffect(() => {
    const empName = slip.employee?.nama || slip.employee?.user?.name || slip.employee?.nik || '';
    setNamaPenerima(empName);
  }, [slip]);

  const empName = slip.employee?.nama || slip.employee?.user?.name || slip.employee?.nik || '-';
  const statusLabel = STATUS_LABEL[slip.status] || slip.status;

  const formatNow = () => {
    const d = new Date();
    const months = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
  };

  const generatePDF = async () => {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const margin = 15;
    const contentW = pageW - margin * 2;

    const qrBase = `THR:${slip.id}|EMP:${slip.employee_id}|PER:${slip.periode}|STS:${slip.status}`;
    let qrDataURL = '';
    try {
      qrDataURL = await QRCode.toDataURL(qrBase, { width: 80, margin: 1, color: { dark: '#1a1a1a', light: '#ffffff' } });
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
    doc.text('SLIP THR', pageW / 2, y, { align: 'center' });
    y += 5;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Tunjangan Hari Raya - ${getPeriodeLabel(slip.periode)}`, pageW / 2, y, { align: 'center' });
    y += 5;

    if (qrDataURL) {
      doc.addImage(qrDataURL, 'PNG', pageW - margin - 25, margin + 8, 22, 22);
    }

    y += 2;
    doc.setDrawColor(79, 70, 229);
    doc.setLineWidth(0.5);
    doc.line(margin, y, pageW - margin, y);
    y += 5;

    const emp = slip.employee || {} as NonNullable<ThrSlipData['employee']>;
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    const infoLines: string[][] = [
      ['NIK', `: ${emp.nik || '-'}`, 'Nama', `: ${empName}`],
      ['Jabatan', `: ${emp.position || '-'}`, 'Status', `: ${emp.employment_status || '-'}`],
      ['Periode', `: ${getPeriodeLabel(slip.periode)}`, 'Status THR', `: ${statusLabel}`],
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
    y += 5;

    const formula = slip.formula || {};
    const hasFormula = formula.gaji_bruto != null;

    const body: string[][] = [];
    if (hasFormula) {
      body.push(['Gaji Bruto (dasar perhitungan)', formatRupiah(formula.gaji_bruto)]);
      body.push(['Masa Kerja', `${formula.masa_kerja ?? 0} bulan`]);
      body.push(['Pengali', `${formula.pengali ?? 1.5}×`]);
      body.push(['Rasio', `${formula.ratio ?? 1}`]);
    }
    if (slip.keterangan) {
      body.push(['Keterangan', slip.keterangan]);
    }
    body.push(['Jumlah THR', formatRupiah(slip.jumlah)]);

    doc.autoTable({
      startY: y,
      head: [['RINCIAN PERHITUNGAN', '']],
      body,
      theme: 'plain',
      styles: { fontSize: 9, cellPadding: 2.5 },
      headStyles: { fontStyle: 'bold', fontSize: 10, fillColor: [79, 70, 229], textColor: 255 },
      columnStyles: { 0: { cellWidth: contentW * 0.62 }, 1: { cellWidth: contentW * 0.38, halign: 'right' } },
      margin: { left: margin, right: margin },
      tableWidth: contentW,
    });

    y = doc.lastAutoTable.finalY + 6;

    doc.setDrawColor(79, 70, 229);
    doc.setLineWidth(0.5);
    doc.line(margin, y, pageW - margin, y);
    y += 7;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('TOTAL THR', margin, y);
    doc.text(formatRupiah(slip.jumlah), pageW - margin, y, { align: 'right' });
    y += 16;

    const sigW = 55;
    const sigStartX = (pageW - sigW * 3) / 2;
    const sigNama = [
      namaDiserahkan || '(........................)',
      namaMenyetujui || '(........................)',
      namaPenerima || empName,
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
    doc.text(`Dicetak: ${formatNow()}`, margin, y);

    doc.setFontSize(6);
    doc.setTextColor(130);
    doc.text(`ID: ${slip.id} | Status: ${statusLabel}`, margin, pageH - 10);

    doc.save(`Slip_THR_${empName}_${slip.periode}.pdf`);
  };

  const handleCetak = () => {
    window.print();
  };

  return (
    <div className="pay-slip-page">
      <div className="page-header">
        <div className="flex gap-4" style={{ alignItems: 'center' }}>
          <button className="btn btn-outline" onClick={onBack}>
            &larr; Kembali
          </button>
          <h2>Slip THR - {empName}</h2>
        </div>
        <div className="flex gap-4">
          <button className="btn btn-primary" onClick={generatePDF}>Download PDF</button>
          <button className="btn btn-outline" onClick={handleCetak}>Cetak</button>
        </div>
      </div>
      <div className="page-body">
        <div className="slip-wrap" id="slip-print-area">
          <div className="slip-card">
            <div className="slip-header">
              <div className="company">PT. BPRS Mitra Agro Usaha</div>
              <div className="title">SLIP THR</div>
              <div className="subtitle">Tunjangan Hari Raya - {getPeriodeLabel(slip.periode)}</div>
            </div>
            <hr className="slip-divider" />
            <div className="slip-info">
              <span className="il">NIK</span>
              <span className="iv">: {slip.employee?.nik || '-'}</span>
              <span className="il">Nama</span>
              <span className="iv">: {empName}</span>
              <span className="il">Jabatan</span>
              <span className="iv">: {slip.employee?.position || '-'}</span>
              <span className="il">Status</span>
              <span className="iv">: {slip.employee?.employment_status || '-'}</span>
              <span className="il">Periode</span>
              <span className="iv">: {getPeriodeLabel(slip.periode)}</span>
              <span className="il">Status THR</span>
              <span className="iv">: {statusLabel}</span>
            </div>
            <hr className="slip-divider" />
            <div className="slip-body" style={{ display: 'block' }}>
              <div className="slip-col-title">RINCIAN PERHITUNGAN</div>
              <div className="slip-item">
                <span className="sl">Gaji Bruto (dasar perhitungan)</span>
                <span className="sv">{formatRupiah(slip.formula?.gaji_bruto)}</span>
              </div>
              <div className="slip-item">
                <span className="sl">Masa Kerja</span>
                <span className="sv">{slip.formula?.masa_kerja ?? 0} bulan</span>
              </div>
              <div className="slip-item">
                <span className="sl">Pengali</span>
                <span className="sv">{slip.formula?.pengali ?? 1.5}×</span>
              </div>
              <div className="slip-item">
                <span className="sl">Rasio</span>
                <span className="sv">{slip.formula?.ratio ?? 1}</span>
              </div>
              {slip.keterangan && (
                <div className="slip-item">
                  <span className="sl">Keterangan</span>
                  <span className="sv">{slip.keterangan}</span>
                </div>
              )}
              {slip.tanggal_bayar && (
                <div className="slip-item">
                  <span className="sl">Tanggal Bayar</span>
                  <span className="sv">{formatTanggal(slip.tanggal_bayar)}</span>
                </div>
              )}
            </div>
            <hr className="slip-divider" />
            <div className="slip-footer">
              <div className="sf-row">
                <span className="bersih">TOTAL THR</span>
                <span className="bersih-val">{formatRupiah(slip.jumlah)}</span>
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
              ID: {slip.id} | Status: {statusLabel}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
