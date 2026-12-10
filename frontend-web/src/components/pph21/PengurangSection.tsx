import React from 'react';
import TooltipRow from './TooltipRow';

interface PengurangSectionProps {
  biaya_jabatan_rutin: number;
  biaya_jabatan_thr: number;
  biaya_jabatan: number;
  iuran_pensiun_jht: number;
  iuran_jht_pegawai: number;
  iuran_jp_pegawai: number;
  iuran_pensiun: number;
  total_3: number;
}

export default function PengurangSection(props: PengurangSectionProps) {
  const totalIuran = (props.iuran_pensiun_jht || 0) +
    (props.iuran_jht_pegawai || 0) +
    (props.iuran_jp_pegawai || 0) +
    (props.iuran_pensiun || 0);

  return (
    <div className="pph21-section" style={{ borderLeft: '3px solid #FF9800', paddingLeft: 12, marginBottom: 16 }}>
      <div className="pph21-section-title" style={{ color: '#E65100' }}>
        Pengurang (Deductions)
      </div>

      <div style={{ fontSize: 11, color: '#E65100', fontWeight: 600, marginTop: 4 }}>Biaya Jabatan</div>
      <TooltipRow
        label="Biaya Jabatan (5% × Penghasilan Bruto)"
        value={props.biaya_jabatan_rutin}
        tooltip="5% × Penghasilan Bruto, maks Rp6.000.000/tahun"
        color="orange"
        zeroLabel="Tidak Berlaku"
      />
      {props.biaya_jabatan_thr > 0 && (
        <TooltipRow
          label="Biaya Jabatan THR (sisa limit)"
          value={props.biaya_jabatan_thr}
          tooltip="Sisa limit biaya jabatan untuk THR: 5% × THR"
          color="orange"
        />
      )}

      <div style={{ fontSize: 11, color: '#E65100', fontWeight: 600, marginTop: 8 }}>Iuran-Iuran</div>
      {props.iuran_pensiun_jht > 0 && (
        <TooltipRow
          label="Iuran Pensiun / JHT Pegawai"
          value={props.iuran_pensiun_jht}
          tooltip="Iuran pensiun atau JHT (porsi pegawai)"
          sumber="BPJS / Data Pegawai"
          color="orange"
          zeroLabel="Tidak Ada"
        />
      )}
      <TooltipRow
        label="Iuran JHT Pegawai (2%)"
        value={props.iuran_jht_pegawai}
        tooltip="JHT 2% dari upah (porsi pegawai, input manual)"
        sumber="Manual Input"
        color="orange"
        zeroLabel="Tidak Ada"
      />
      <TooltipRow
        label="Iuran JP Pegawai (1%)"
        value={props.iuran_jp_pegawai}
        tooltip="JP 1% dari upah (porsi pegawai)"
        sumber="BPJS Ketenagakerjaan"
        color="orange"
        zeroLabel="Tidak Ada"
      />
      {props.iuran_pensiun > 0 && (
        <TooltipRow
          label="Iuran Pensiun (Lainnya)"
          value={props.iuran_pensiun}
          tooltip="Iuran pensiun tambahan"
          color="orange"
          zeroLabel="Tidak Ada"
        />
      )}

      <div style={{
        fontSize: 11, color: '#888', fontStyle: 'italic', marginTop: 2,
        display: totalIuran === 0 ? 'block' : 'none',
      }}>
        Total iuran belum diisi atau tidak ada
      </div>

      <TooltipRow label="Total 3 (Total Pengurang)" value={props.total_3} total color="orange"
        tooltip="Biaya Jabatan + Total Iuran (×12)" />
    </div>
  );
}
