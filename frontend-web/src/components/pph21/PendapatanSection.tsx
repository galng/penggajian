import React from 'react';
import TooltipRow from './TooltipRow';

interface PendapatanSectionProps {
  gaji_bruto: number;
  tunj_jabatan: number;
  tunj_makan: number;
  tunj_jht_perusahaan: number;
  tunj_pph: number;
  premi_asuransi: number;
  total_1: number;
  thr: number;
  total_2: number;
  sumber_gaji?: string;
  sumber_tunj_jabatan?: string;
  sumber_tunj_makan?: string;
  sumber_jht?: string;
  sumber_tunj_pph?: string;
  sumber_premi?: string;
  sumber_thr?: string;
}

export default function PendapatanSection(props: PendapatanSectionProps) {
  return (
    <div className="pph21-section" style={{ borderLeft: '3px solid #4CAF50', paddingLeft: 12, marginBottom: 16 }}>
      <div className="pph21-section-title" style={{ color: '#2E7D32' }}>
        Pendapatan (Penghasilan Bruto)
      </div>

      <TooltipRow
        label="Gaji Pokok"
        value={props.gaji_bruto}
        tooltip="Gaji pokok dari Master Grade Gaji"
        sumber={props.sumber_gaji || 'Grade Gaji'}
        color="green"
        zeroLabel="Grade Belum Tersedia"
      />
      <TooltipRow
        label="Tunjangan Jabatan"
        value={props.tunj_jabatan}
        tooltip="Tunjangan tetap berdasarkan jabatan"
        sumber={props.sumber_tunj_jabatan || 'Struktur Gaji'}
        color="green"
        zeroLabel="Tidak Ada"
      />
      <TooltipRow
        label="Tunjangan Makan"
        value={props.tunj_makan}
        tooltip="Tunjangan makan bulanan × 12"
        sumber={props.sumber_tunj_makan || 'Grade Gaji / Pegawai'}
        color="green"
        zeroLabel="Tidak Ada"
      />
      <TooltipRow
        label="JHT Perusahaan"
        value={props.tunj_jht_perusahaan}
        tooltip="Jaminan Hari Tua yang dibayar perusahaan (input manual)"
        sumber="Manual Input"
        color="green"
        zeroLabel="Belum Dihitung"
      />
      {props.tunj_pph > 0 && (
        <TooltipRow
          label="Tunjangan PPh"
          value={props.tunj_pph}
          tooltip="Tunjangan PPh untuk metode Gross Up"
          sumber={props.sumber_tunj_pph || 'Grade Gaji'}
          color="green"
          zeroLabel="Tidak Pakai Gross Up"
        />
      )}
      <TooltipRow
        label="Premi Asuransi"
        value={props.premi_asuransi}
        tooltip="Premi asuransi jiwa/kesehatan dibayar perusahaan"
        sumber={props.sumber_premi || 'BPJS / Data Pegawai'}
        color="green"
        zeroLabel="Tidak Ada"
      />

      <TooltipRow label="Total 1 (Pendapatan Bruto Bln)" value={props.total_1} total color="blue"
        tooltip="Gaji + Tunj Jabatan + Tunj Makan + JHT + Tunj PPh + Premi" />

      <TooltipRow
        label="THR (Tunjangan Hari Raya)"
        value={props.thr}
        tooltip="THR dibayarkan sekali setahun"
        sumber={props.sumber_thr || 'Modul THR'}
        color="green"
        zeroLabel="Belum Ada / Belum Dibayar"
      />

      <TooltipRow label="Total 2 (Pendapatan Bruto Tahunan)" value={props.total_2} total color="blue"
        tooltip="Total 1 × 12 + THR" />
    </div>
  );
}
