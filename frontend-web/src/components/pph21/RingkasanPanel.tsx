import React from 'react';
import { formatRupiah } from '../../utils/format';

interface RingkasanPanelProps {
  total_2: number;
  total_3: number;
  penghasilan_netto_setahun: number;
  ptkp: number;
  pkp: number;
  total_pph_terutang: number;
  pph_perbulan: number;
  metode: string;
}

export default function RingkasanPanel(props: RingkasanPanelProps) {
  return (
    <div style={{
      marginTop: 12, padding: 12, background: '#FAFAFA', borderRadius: 8,
      border: '1px solid #E0E0E0', fontSize: 11,
    }}>
      <div style={{ fontWeight: 700, fontSize: 12, marginBottom: 8, color: 'var(--gray-800)' }}>
        Ringkasan Perhitungan
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 24px' }}>
        <Row label="Penghasilan Bruto Tahunan" value={props.total_2} />
        <Row label="Total Pengurang" value={props.total_3} />
        <Row label="Penghasilan Netto" value={props.penghasilan_netto_setahun} />
        <Row label="PTKP" value={props.ptkp} />
        <Row label="PKP" value={props.pkp} />
        <Row label="Total PPh Tahunan" value={props.total_pph_terutang} />
        <Row label="PPh Bulanan" value={props.pph_perbulan} bold />
        <Row label="Metode" value={props.metode === 'ter' ? 'TER' : props.metode === 'fixed' ? 'Fixed' : 'Progresif'} isText />
      </div>
    </div>
  );
}

function Row({ label, value, bold, isText }: { label: string; value: number | string; bold?: boolean; isText?: boolean }) {
  return (
    <div style={{
      display: 'flex', justifyContent: 'space-between', padding: '2px 0',
      borderBottom: '1px solid #f0f0f0',
    }}>
      <span style={{ color: 'var(--gray-600)' }}>{label}</span>
      <span style={{ fontWeight: bold ? 700 : 500, color: bold ? 'var(--primary)' : 'var(--gray-800)' }}>
        {isText ? value : formatRupiah(value as number)}
      </span>
    </div>
  );
}
