import { useState } from 'react';
import api from '../services/api';
import { usePermission } from '../hooks/usePermission';
import { useToast } from '../components/Toast';
import PeriodDropdown from '../components/PeriodDropdown';
import DataBpjsTab from '../components/bpjs/DataBpjsTab';
import PerhitunganBpjsTab from '../components/bpjs/PerhitunganBpjsTab';
import DetailBpjsTab from '../components/bpjs/DetailBpjsTab';
import ExportBpjsTab from '../components/bpjs/ExportBpjsTab';
import ImportBpjsTab from '../components/bpjs/ImportBpjsTab';
import ApprovalBpjsTab from '../components/bpjs/ApprovalBpjsTab';
import RiwayatBpjsTab from '../components/bpjs/RiwayatBpjsTab';
import BpjsSettingsSection from '../components/setting-bpjs/BpjsSettingsSection';

const TABS = [
  { key: 'data', label: 'Data BPJS Pegawai' },
  { key: 'perhitungan', label: 'Perhitungan BPJS' },
  { key: 'detail', label: 'Detail BPJS' },
  { key: 'export', label: 'Export BPJS' },
  { key: 'import', label: 'Import BPJS' },
  { key: 'approval', label: 'Approval BPJS' },
  { key: 'riwayat', label: 'Riwayat BPJS' },
  { key: 'setting', label: 'Setting BPJS' },
];

export default function BpjsPage() {
  const d = new Date();
  const [tab, setTab] = useState('data');
  const [month, setMonth] = useState(d.getMonth());
  const [year, setYear] = useState(d.getFullYear());
  const [menuOpen, setMenuOpen] = useState(false);
  const [showGenerateConfirm, setShowGenerateConfirm] = useState(false);
  const [generating, setGenerating] = useState(false);
  const perm = usePermission();
  const { showToast } = useToast();

  const periode = `${year}-${String(month + 1).padStart(2, '0')}`;
  const years = Array.from({ length: 5 }, (_, i) => year - 2 + i);
  const currentLabel = TABS.find(t => t.key === tab)?.label || '';

  const handleGenerateNextPeriod = async () => {
    setGenerating(true);
    try {
      const res = await api.post('/bpjs/generate-next-period', { from_periode: periode });
      if (res.data?.success === false) {
        showToast(res.data?.message || 'Tidak ada data untuk periode ini.', 'warning');
        setGenerating(false);
        setShowGenerateConfirm(false);
        return;
      }
      const msg = res.data?.message || 'Berhasil';
      showToast(msg, 'success');

      const nextP = res.data?.data?.next_periode;
      if (nextP) {
        const [y, m] = nextP.split('-');
        setYear(parseInt(y));
        setMonth(parseInt(m) - 1);
      }
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Gagal generate periode baru', 'error');
    } finally {
      setGenerating(false);
      setShowGenerateConfirm(false);
    }
  };

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <div className="flex gap-4" style={{ alignItems: 'center' }}>
          <h2 style={{ margin: 0 }}>BPJS</h2>
          <span className="badge badge-blue">{perm.roleLabel}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {perm.can('canCrud') && (
            <button className="btn btn-outline btn-sm" onClick={() => setShowGenerateConfirm(true)} disabled={generating}>
              ⟳ Generate Periode Baru
            </button>
          )}
          <div style={{ position: 'relative' }}>
            <button className="btn btn-outline btn-sm d-md-none" onClick={() => setMenuOpen(!menuOpen)}
              style={{ fontSize: 12 }}>
              {currentLabel || 'Pilih Menu'} <span style={{ marginLeft: 4 }}>{menuOpen ? '▲' : '▼'}</span>
            </button>
            {menuOpen && (
              <div style={{ position: 'absolute', top: '100%', right: 0, zIndex: 100, background: '#fff', border: '1px solid #ddd', borderRadius: 8, boxShadow: '0 4px 16px rgba(0,0,0,0.12)', minWidth: 220, marginTop: 4 }}>
                {TABS.map(t => (
                  <button key={t.key} style={{ display: 'block', width: '100%', padding: '10px 16px', border: 'none', background: tab === t.key ? 'var(--primary-light)' : 'transparent', color: tab === t.key ? 'var(--primary)' : 'inherit', textAlign: 'left', cursor: 'pointer', fontSize: 13, borderBottom: '1px solid #f0f0f0' }}
                    onClick={() => { setTab(t.key); setMenuOpen(false); }}>
                    {t.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="tab-bar d-none d-md-flex" style={{ margin: '0 24px', marginTop: -8, overflowX: 'auto', flexWrap: 'nowrap', gap: 2 }}>
        {TABS.map(t => (
          <button key={t.key} className={`tab-btn ${tab === t.key ? 'active' : ''}`}
            onClick={() => setTab(t.key)} style={{ flex: 'none', whiteSpace: 'nowrap', fontSize: 12, padding: '8px 14px', transition: 'all 0.2s' }}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="page-body">
        {tab !== 'setting' && tab !== 'data' && (
          <div className="filter-bar">
            <PeriodDropdown
              month={month}
              year={year}
              onMonthChange={setMonth}
              onYearChange={setYear}
              years={years}
            />
          </div>
        )}

        {tab === 'data' && <DataBpjsTab periode={periode} month={month} year={year} />}
        {tab === 'perhitungan' && <PerhitunganBpjsTab periode={periode} month={month} year={year} />}
        {tab === 'detail' && <DetailBpjsTab periode={periode} />}
        {tab === 'export' && <ExportBpjsTab periode={periode} month={month} year={year} />}
        {tab === 'import' && <ImportBpjsTab periode={periode} />}
        {tab === 'approval' && <ApprovalBpjsTab periode={periode} />}
        {tab === 'riwayat' && <RiwayatBpjsTab periode={periode} />}
        {tab === 'setting' && <BpjsSettingsSection />}
      </div>

      {showGenerateConfirm && (
        <div className="modal-overlay" onClick={() => setShowGenerateConfirm(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 420, textAlign: 'center' }}>
            <div className="modal-header" style={{ justifyContent: 'center' }}><h3>Generate Periode Baru</h3></div>
            <div className="modal-body">
              <p style={{ fontSize: 14, color: '#666', margin: '0 0 6px' }}>
                Salin data BPJS dari <strong>{periode}</strong> ke bulan berikutnya secara otomatis?
              </p>
              <p style={{ fontSize: 12, color: '#999', margin: '0 0 16px' }}>
                Data yang sudah ada di periode berikutnya tidak akan ditimpa.
                Hasil generate bisa diedit seperti biasa.
              </p>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
                <button className="btn btn-outline" onClick={() => setShowGenerateConfirm(false)}>Batal</button>
                <button className="btn btn-primary" onClick={handleGenerateNextPeriod} disabled={generating}>
                  {generating ? 'Memproses...' : 'Generate'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
