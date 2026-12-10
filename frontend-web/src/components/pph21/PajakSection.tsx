import React from 'react';
import TooltipRow from './TooltipRow';

interface LapisanPPh {
  lapisan: number;
  rentang: string;
  tarif: string;
  dpp: number;
  pph: number;
  status: 'used' | 'unused';
}

interface PajakSectionProps {
  penghasilan_netto_setahun: number;
  ptkp: number;
  ptkp_status: string;
  pkp: number;
  pkp_sebelum_pembulatan: number;
  lapisan_pph: LapisanPPh[];
  total_pph_terutang: number;
  pph_perbulan: number;
  metode: string;
  version?: number;
}

export default function PajakSection(props: PajakSectionProps) {
  return (
    <div className="pph21-section" style={{ borderLeft: '3px solid #F44336', paddingLeft: 12, marginBottom: 16 }}>
      <div className="pph21-section-title" style={{ color: '#D32F2F' }}>
        Pajak (PPh 21)
      </div>

      <TooltipRow label="Penghasilan Netto Setahun" value={props.penghasilan_netto_setahun} total color="red"
        tooltip="Total 2 - Total 3" />

      <TooltipRow
        label={`PTKP (${props.ptkp_status})`}
        value={props.ptkp}
        tooltip="Penghasilan Tidak Kena Pajak berdasarkan status"
        sumber="Data Pegawai"
        color="red"
        zeroLabel="Status PTKP Belum Dipilih"
      />

      <div style={{ fontSize: 10, color: '#999', marginTop: 2, marginBottom: 4 }}>
        PKP sebelum pembulatan: Rp {(props.pkp_sebelum_pembulatan || props.pkp || 0).toLocaleString('id-ID')}
      </div>
      <TooltipRow label="PKP (Penghasilan Kena Pajak)" value={props.pkp} total color="red"
        tooltip="Netto - PTKP, dibulatkan ribuan ke bawah" />

      <div style={{ fontSize: 11, color: '#D32F2F', fontWeight: 600, marginTop: 8 }}>
        PPh Progresif (Pasal 17 UU HPP)
      </div>
      {props.lapisan_pph && props.lapisan_pph.length > 0 ? props.lapisan_pph.map((l, i) => (
        <div key={i} className="pph21-row pph21-dual" style={{
          opacity: l.status === 'unused' ? 0.5 : 1,
        }}>
          <span className="pph21-label" style={{
            display: 'flex', alignItems: 'center', gap: 4,
            color: l.status === 'unused' ? '#999' : '#D32F2F',
          }}>
            <span style={{
              display: 'inline-block', width: 8, height: 8, borderRadius: '50%',
              background: l.status === 'used' ? '#D32F2F' : '#ddd',
              marginRight: 4,
            }} />
            {l.status === 'used'
              ? `Lapisan ${l.lapisan}: ${l.rentang} (${l.tarif})`
              : `Lapisan ${l.lapisan}: ${l.rentang} (${l.tarif}) — Tidak Digunakan`}
          </span>
          <span className="pph21-value">
            {l.status === 'used' ? (
              <>
                <span className="pph21-dpp">{l.dpp.toLocaleString('id-ID')}</span>
                <span className="pph21-tax" style={{ color: '#D32F2F' }}>
                  Rp {(l.pph || 0).toLocaleString('id-ID')}
                </span>
              </>
            ) : (
              <span style={{ color: '#ccc', fontSize: 10 }}>—</span>
            )}
          </span>
        </div>
      )) : (
        <div className="pph21-note">Tidak ada lapisan (PKP = 0)</div>
      )}

      <TooltipRow label="Total PPh Terutang (Setahun)" value={props.total_pph_terutang} total color="red"
        tooltip="Jumlah seluruh tarif progresif" />
      <TooltipRow label="PPh Per Bulan" value={props.pph_perbulan} total color="red"
        tooltip="Total PPh Terutang ÷ 12" />

      <div style={{
        marginTop: 8, padding: '6px 10px', background: '#f5f5f5', borderRadius: 6,
        fontSize: 11, display: 'flex', justifyContent: 'space-between', color: '#666',
      }}>
        <span>Metode: <strong>{props.metode === 'ter' ? 'TER (PP 58/2023)' : props.metode === 'fixed' ? 'Fixed Manual' : 'Progresif'}</strong></span>
        {props.version && <span>Versi: <strong>{props.version}</strong></span>}
      </div>
    </div>
  );
}
