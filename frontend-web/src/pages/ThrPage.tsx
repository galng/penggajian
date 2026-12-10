import React, { useState, useEffect, useCallback } from 'react';
import { formatRupiah } from '../utils/format';
import api from '../services/api';
import { usePermission } from '../hooks/usePermission';
import { useToast } from '../components/Toast';
import PeriodDropdown from '../components/PeriodDropdown';
import ThrSlipView, { ThrSlipData } from '../components/ThrSlipView';

interface Employee {
  id: number;
  user?: { id: number; name?: string; email?: string };
  nik?: string;
}

interface ThrItem {
  id: number;
  employee_id: number;
  employee?: Employee;
  periode: string;
  jumlah: number;
  tanggal_bayar: string | null;
  status: string;
  keterangan: string | null;
  created_by?: number | null;
  verified_by?: number | null;
  verified_at?: string | null;
}

interface ThrSettings {
  thr_pengali: number;
  thr_proporsional: number;
  thr_batas_bulan: number;
}

const DEFAULT_SETTINGS: ThrSettings = { thr_pengali: 1.5, thr_proporsional: 1, thr_batas_bulan: 12 };

type CalcDetail = {
  employee_id: number;
  nama: string;
  masa_kerja: number;
  gaji_bruto: number;
  pengali: number;
  ratio: number;
  jumlah: number;
  status: string;
};

export default function ThrPage() {
  const d = new Date();
  const [month, setMonth] = useState(d.getMonth());
  const [year, setYear] = useState(d.getFullYear());
  const [data, setData] = useState<ThrItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<ThrItem | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [showEmp, setShowEmp] = useState(false);
  const [showGenerateConfirm, setShowGenerateConfirm] = useState(false);
  const [generating, setGenerating] = useState(false);

  const [settings, setSettings] = useState<ThrSettings>(DEFAULT_SETTINGS);
  const [showSettings, setShowSettings] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsForm, setSettingsForm] = useState<ThrSettings>(DEFAULT_SETTINGS);

  const [showCalcConfirm, setShowCalcConfirm] = useState(false);
  const [calculating, setCalculating] = useState(false);
  const [calcResult, setCalcResult] = useState<{ summary: string; created: number; updated: number; skipped: number; details: CalcDetail[] } | null>(null);

  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewInfo, setPreviewInfo] = useState<{ masa_kerja: number; gaji_bruto: number; pengali: number; ratio: number; jumlah: number } | null>(null);
  const [previewMsg, setPreviewMsg] = useState<string | null>(null);

  const [slipData, setSlipData] = useState<ThrSlipData | null>(null);

  const perm = usePermission();
  const { showToast } = useToast();
  const periode = `${year}-${String(month+1).padStart(2,'0')}`;
  const currentYear = new Date().getFullYear();
  const years = Array.from(
    { length: currentYear + 10 - (Math.min(currentYear - 30, year - 5)) + 1 },
    (_, i) => Math.min(currentYear - 30, year - 5) + i
  );

  const defaultForm = () => ({
    employee_id: '', jumlah: '', tanggal_bayar: '', status: 'pending', keterangan: '',
  });
  const [form, setForm] = useState(defaultForm());

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/thr', { params: { periode, per_page: 100 } });
      setData(res.data.data?.data || res.data.data || []);
    } catch { showToast('Gagal memuat THR', 'error'); }
    finally { setLoading(false); }
  }, [periode]);

  const fetchEmployees = useCallback(async () => {
    try { const res = await api.get('/employees', { params: { per_page: 200 } }); setEmployees(res.data.data?.data || res.data.data || []); } catch {}
  }, []);

  const fetchSettings = useCallback(async () => {
    try {
      const res = await api.get('/thr/settings');
      const s = res.data?.data;
      if (s) setSettings({ thr_pengali: Number(s.thr_pengali ?? 1.5), thr_proporsional: Number(s.thr_proporsional ?? 1), thr_batas_bulan: Number(s.thr_batas_bulan ?? 12) });
    } catch {}
  }, []);

  useEffect(() => { fetchEmployees(); fetchData(); fetchSettings(); }, [fetchData, fetchEmployees, fetchSettings]);

  const openAdd = () => { setEditing(null); setForm(defaultForm()); setPreviewInfo(null); setPreviewMsg(null); setShowModal(true); };
  const openEdit = (item: ThrItem) => {
    setEditing(item);
    setForm({
      employee_id: String(item.employee_id),
      jumlah: String(item.jumlah),
      tanggal_bayar: item.tanggal_bayar || '',
      status: item.status,
      keterangan: item.keterangan || '',
    });
    setPreviewInfo(null);
    setPreviewMsg(null);
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.employee_id) { showToast('Pilih karyawan', 'warning'); return; }
    const payload = {
      employee_id: parseInt(form.employee_id),
      periode,
      jumlah: parseFloat(form.jumlah) || 0,
      tanggal_bayar: form.tanggal_bayar || null,
      status: form.status,
      keterangan: form.keterangan || null,
    };
    try {
      if (editing) await api.put(`/thr/${editing.id}`, payload);
      else await api.post('/thr', payload);
      showToast(editing ? 'THR diperbarui' : 'THR ditambahkan', 'success');
      setShowModal(false); fetchData();
    } catch { showToast('Gagal menyimpan', 'error'); }
  };

  const handleDelete = async (item: ThrItem) => {
    if (!window.confirm('Hapus THR ini?')) return;
    try { await api.delete(`/thr/${item.id}`); showToast('Data THR dihapus', 'success'); fetchData(); } catch { showToast('Gagal menghapus', 'error'); }
  };

  const handleOpenSlip = async (item: ThrItem) => {
    try {
      const res = await api.get(`/thr/${item.id}/slip`);
      setSlipData(res.data?.data || res.data);
    } catch { showToast('Gagal memuat slip THR', 'error'); }
  };

  const handleGenerateNextPeriod = async () => {
    setGenerating(true);
    try {
      const res = await api.post('/thr/generate-next-period', { from_periode: periode });
      const msg = res.data?.message || 'Berhasil';
      showToast(msg, 'success');

      const nextP = res.data?.data?.next_periode;
      if (nextP) {
        const [y, m] = nextP.split('-');
        setYear(parseInt(y));
        setMonth(parseInt(m) - 1);
      }
      fetchData();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Gagal generate periode baru', 'error');
    } finally {
      setGenerating(false);
      setShowGenerateConfirm(false);
    }
  };

  const empName = (e?: Employee | Record<string, unknown>) =>
    (e as { user?: { name?: string } })?.user?.name || (e as { nik?: string })?.nik || '-';

  const openSettings = () => { setSettingsForm({ ...settings }); setShowSettings(true); };

  const handleSaveSettings = async () => {
    setSavingSettings(true);
    try {
      const res = await api.post('/thr/settings', {
        thr_pengali: settingsForm.thr_pengali,
        thr_proporsional: settingsForm.thr_proporsional,
        thr_batas_bulan: settingsForm.thr_batas_bulan,
      });
      const s = res.data?.data;
      if (s) setSettings({ thr_pengali: Number(s.thr_pengali), thr_proporsional: Number(s.thr_proporsional), thr_batas_bulan: Number(s.thr_batas_bulan) });
      showToast('Pengaturan THR disimpan', 'success');
      setShowSettings(false);
    } catch {
      showToast('Gagal menyimpan pengaturan', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleCalculate = async () => {
    setCalculating(true);
    try {
      const res = await api.post('/thr/calculate', { periode });
      const dd = res.data?.data;
      setCalcResult({
        summary: res.data?.message || 'Perhitungan selesai',
        created: dd?.created ?? 0,
        updated: dd?.updated ?? 0,
        skipped: dd?.skipped ?? 0,
        details: dd?.details || [],
      });
      showToast('Perhitungan THR selesai', 'success');
      fetchData();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Gagal menghitung THR', 'error');
    } finally {
      setCalculating(false);
      setShowCalcConfirm(false);
    }
  };

  const closeCalcResult = () => setCalcResult(null);

  const loadPreview = async (empId?: number) => {
    const id = empId ?? (form.employee_id ? parseInt(form.employee_id) : null);
    if (!id) { showToast('Pilih karyawan dulu', 'warning'); return; }
    setPreviewLoading(true);
    setPreviewInfo(null);
    setPreviewMsg(null);
    try {
      const res = await api.post('/thr/preview', { employee_id: id, periode });
      const d = res.data?.data;
      setPreviewInfo(d);
      setForm(prev => ({ ...prev, employee_id: String(id), jumlah: String(d.jumlah ?? 0) }));
    } catch (err: unknown) {
      setPreviewInfo(null);
      setPreviewMsg(err instanceof Error ? err.message : 'Gagal menghitung THR.');
    } finally {
      setPreviewLoading(false);
    }
  };

  const statusLabelCalc = (s: string) => {
    if (s === 'created') return 'Baru';
    if (s === 'updated') return 'Diperbarui';
    if (s === 'already_paid') return 'Sudah Dibayar';
    return s;
  };

  const badgeColor = (s: string) => {
    if (s === 'dibayar') return 'badge-green';
    if (s === 'dibatalkan') return 'badge-red';
    return 'badge-orange';
  };
  const statusLabel = (s: string) => {
    if (s === 'dibayar') return 'Dibayar';
    if (s === 'dibatalkan') return 'Dibatalkan';
    return 'Pending';
  };

  if (slipData) {
    return <ThrSlipView slip={slipData} onBack={() => setSlipData(null)} />;
  }

  return (
    <div>
      <div className="page-header">
        <div className="flex gap-3" style={{ alignItems: 'center' }}>
          <h2>THR - Tunjangan Hari Raya</h2>
          <span className="badge badge-blue">{perm.roleLabel}</span>
        </div>
        <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
          {perm.can('canCrud') && (
            <>
              <button className="btn btn-outline" onClick={openSettings}>⚙ Setting THR</button>
              <button className="btn btn-outline" onClick={() => setShowCalcConfirm(true)} disabled={calculating}>
                {calculating ? 'Memproses...' : 'Hitung Otomatis'}
              </button>
            </>
          )}
          {perm.can('canCrud') && (
            <button className="btn btn-outline" onClick={() => setShowGenerateConfirm(true)} disabled={generating}>
              {generating ? 'Memproses...' : 'Generate Periode Baru'}
            </button>
          )}
          {perm.can('canCrud') && (
            <button className="btn btn-primary" onClick={openAdd}>+ Tambah THR</button>
          )}
        </div>
      </div>
      <div className="page-body">
        <div className="filter-bar">
          <PeriodDropdown
            month={month}
            year={year}
            onMonthChange={setMonth}
            onYearChange={setYear}
            years={years}
          />
          <span className="summary-badge" title="Pengali THR, proporsional, batas bulan">
            Setting: {settings.thr_pengali}× gaji · Proporsional {settings.thr_proporsional === 1 ? `< ${settings.thr_batas_bulan} bln` : 'Off'}
          </span>
        </div>

        {loading ? <div className="loading-wrap"><div className="spinner" /><p>Memuat...</p></div> : data.length === 0 ? (
          <div className="empty-state"><h4>Belum ada data THR</h4></div>
        ) : (
          <div className="table-wrap">
            <table className="salary-table">
              <thead>
                <tr>
                  <th>No</th>
                  <th>Nama</th>
                  <th>Jumlah</th>
                  <th>Tgl Bayar</th>
                  <th>Status</th>
                  <th>Ket</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {data.map((r, i) => (
                  <tr key={r.id}>
                    <td>{i + 1}</td>
                    <td>{empName(r.employee)}</td>
                    <td style={{fontWeight:700}}>{formatRupiah(r.jumlah)}</td>
                    <td>{r.tanggal_bayar || '-'}</td>
                    <td><span className={`badge ${badgeColor(r.status)}`}>{statusLabel(r.status)}</span></td>
                    <td style={{fontSize:11,color:'#888',maxWidth:120,overflow:'hidden',textOverflow:'ellipsis'}}>{r.keterangan || '-'}</td>
                    <td>
                      <div className="flex gap-1">
                        {r.status === 'dibayar' && <button className="btn btn-primary btn-sm" onClick={() => handleOpenSlip(r)}>Slip</button>}
                        {perm.can('canCrud') && <button className="btn btn-outline btn-sm" onClick={() => openEdit(r)}>Edit</button>}
                        {perm.can('canDelete') && <button className="btn btn-danger btn-sm" onClick={() => handleDelete(r)}>Hapus</button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{maxWidth:500}}>
            <div className="modal-header"><h3>{editing ? 'Edit THR' : 'Tambah THR'}</h3></div>
            <div className="modal-body">
              <div className="form-group">
                <label>Karyawan</label>
                <div className="dropdown" style={{width:'100%'}}>
                  <button className="dropdown-trigger" style={{width:'100%',justifyContent:'space-between'}}
                    onClick={() => setShowEmp(!showEmp)}>
                    {form.employee_id ? (employees.find(e => e.id === parseInt(form.employee_id))?.user?.name || 'Terpilih') : 'Pilih Karyawan'} ▾
                  </button>
                  {showEmp && <div className="dropdown-menu" style={{width:'100%',maxHeight:200,overflowY:'auto'}}>
                    {employees.map(emp => (
                      <div key={emp.id} className="dropdown-item" onClick={() => { setShowEmp(false); loadPreview(emp.id); }}>
                        {empName(emp)} ({emp.nik})
                      </div>
                    ))}
                  </div>}
                </div>
              </div>
              <div className="form-row">
                <div className="form-group" style={{flex:1}}>
                  <label>Jumlah {previewInfo && <span style={{fontWeight:400,color:'#888',fontSize:11}}>(terhitung)</span>}</label>
                  <div className="flex gap-1" style={{alignItems:'center'}}>
                    <input className="form-input" style={{flex:1}} type="number" value={form.jumlah} onChange={e => setForm({...form, jumlah: e.target.value})} />
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => loadPreview()} disabled={previewLoading}>
                      {previewLoading ? '...' : 'Hitung'}
                    </button>
                  </div>
                </div>
                <div className="form-group"><label>Tanggal Bayar</label><input className="form-input" type="date" value={form.tanggal_bayar} onChange={e => setForm({...form, tanggal_bayar: e.target.value})} /></div>
              </div>
              {previewInfo && (
                <div className="badge badge-blue" style={{margin:'4px 0 0',fontWeight:400,fontSize:11,lineHeight:1.6}}>
                  Gaji bruto {formatRupiah(previewInfo.gaji_bruto)} · masa kerja {previewInfo.masa_kerja} bln · rasio {previewInfo.ratio} × {previewInfo.pengali}× = {formatRupiah(previewInfo.jumlah)}
                </div>
              )}
              {previewMsg && (
                <div style={{margin:'4px 0 0',fontSize:11,color:'#C62828'}}>{previewMsg}</div>
              )}
              <div className="form-row">
                <div className="form-group">
                  <label>Status</label>
                  <select className="form-input" value={form.status} onChange={e => setForm({...form, status: e.target.value})}>
                    <option value="pending">Pending</option>
                    <option value="dibayar">Dibayar</option>
                    <option value="dibatalkan">Dibatalkan</option>
                  </select>
                </div>
                <div className="form-group"><label>Keterangan</label><input className="form-input" value={form.keterangan} onChange={e => setForm({...form, keterangan: e.target.value})} /></div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setShowModal(false)}>Batal</button>
              <button className="btn btn-primary" onClick={handleSave}>Simpan</button>
            </div>
          </div>
        </div>
      )}

      {showGenerateConfirm && (
        <div className="modal-overlay" onClick={() => setShowGenerateConfirm(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 420, textAlign: 'center' }}>
            <div className="modal-header" style={{ justifyContent: 'center' }}><h3>Generate Periode Baru</h3></div>
            <div className="modal-body">
              <p style={{ fontSize: 14, color: '#666', margin: '0 0 6px' }}>
                Salin data THR dari <strong>{periode}</strong> ke bulan berikutnya secara otomatis?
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

      {showSettings && (
        <div className="modal-overlay" onClick={() => setShowSettings(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 460 }}>
            <div className="modal-header"><h3>Setting THR</h3></div>
            <div className="modal-body">
              <p style={{ fontSize: 12, color: '#666', margin: '0 0 6px' }}>
                Rumus THR = <strong>gaji bruto (Salary Group) × pengali × rasio</strong>
              </p>
              <p style={{ fontSize: 12, color: '#666', margin: '0 0 16px' }}>
                Rasio = 1 untuk masa kerja ≥ <strong>{settingsForm.thr_batas_bulan}</strong> bulan.<br/>
                Rasio = masa kerja / <strong>{settingsForm.thr_batas_bulan}</strong> untuk masa kerja di bawahnya (proporsional).<br/>
                <span style={{ color: '#1976D2' }}>Contoh: gaji 5.000.000 × {settingsForm.thr_pengali}× × {settingsForm.thr_proporsional === 1 ? `6/${settingsForm.thr_batas_bulan}` : '1'} = {formatRupiah(5000000 * settingsForm.thr_pengali * (settingsForm.thr_proporsional === 1 ? 6 / settingsForm.thr_batas_bulan : 1))}</span>
              </p>
              <div className="form-group">
                <label>Pengali (berapa kali gaji)</label>
                <input className="form-input" type="number" step="0.5" min="0" max="24"
                  value={settingsForm.thr_pengali}
                  onChange={e => setSettingsForm({ ...settingsForm, thr_pengali: parseFloat(e.target.value) || 0 })} />
                <div style={{ fontSize: 11, color: '#888', marginTop: 4 }}>Contoh 1.5 = satu setengah gaji.</div>
              </div>
              <div className="form-group">
                <label>Batas masa kerja (bulan) untuk THR penuh</label>
                <input className="form-input" type="number" min="1" max="36"
                  value={settingsForm.thr_batas_bulan}
                  onChange={e => setSettingsForm({ ...settingsForm, thr_batas_bulan: parseInt(e.target.value) || 12 })} />
                <div style={{ fontSize: 11, color: '#888', marginTop: 4 }}>Contoh 12: karyawan &lt; 1 tahun mendapat THR proporsional.</div>
              </div>
              <label className="checkbox-wrap" style={{ marginTop: 8 }}>
                <input type="checkbox"
                  checked={settingsForm.thr_proporsional === 1}
                  onChange={e => setSettingsForm({ ...settingsForm, thr_proporsional: e.target.checked ? 1 : 0 })} />
                <span>Terapkan proporsional untuk masa kerja di bawah 1 tahun</span>
              </label>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setShowSettings(false)}>Batal</button>
              <button className="btn btn-primary" onClick={handleSaveSettings} disabled={savingSettings}>
                {savingSettings ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showCalcConfirm && (
        <div className="modal-overlay" onClick={() => setShowCalcConfirm(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 460, textAlign: 'center' }}>
            <div className="modal-header" style={{ justifyContent: 'center' }}><h3>Hitung Otomatis THR</h3></div>
            <div className="modal-body">
              <p style={{ fontSize: 14, color: '#666', margin: '0 0 6px' }}>
                Hitung & isi jumlah THR untuk semua pegawai periode <strong>{periode}</strong>?
              </p>
              <p style={{ fontSize: 12, color: '#999', margin: '0 0 16px' }}>
                Menggunakan gaji bruto (Salary Group) × pengali {settings.thr_pengali}×
                {settings.thr_proporsional === 1 ? `, proporsional untuk masa kerja < ${settings.thr_batas_bulan} bulan` : ''}.
                Data yang sudah dibayar tidak akan diubah.
              </p>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
                <button className="btn btn-outline" onClick={() => setShowCalcConfirm(false)}>Batal</button>
                <button className="btn btn-primary" onClick={handleCalculate} disabled={calculating}>
                  {calculating ? 'Memproses...' : 'Hitung & Simpan'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {calcResult && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: 720, maxHeight: '85vh', display: 'flex', flexDirection: 'column' }}>
            <div className="modal-header">
              <h3>Hasil Hitung THR - {periode}</h3>
            </div>
            <div className="modal-body" style={{ overflowY: 'auto' }}>
              <p style={{ fontSize: 13, color: '#555', margin: '0 0 12px' }}>{calcResult.summary}</p>
              <div className="flex gap-2" style={{ marginBottom: 12 }}>
                <span className="badge badge-green">Baru: {calcResult.created}</span>
                <span className="badge badge-blue">Diupdate: {calcResult.updated}</span>
                <span className="badge badge-orange">Dilewati: {calcResult.skipped}</span>
              </div>
              <div className="table-wrap">
                <table className="salary-table">
                  <thead>
                    <tr>
                      <th>No</th>
                      <th>Nama</th>
                      <th>Masa Kerja</th>
                      <th>Gaji Bruto</th>
                      <th>Rasio</th>
                      <th>Jumlah THR</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {calcResult.details.map((r, i) => (
                      <tr key={r.employee_id}>
                        <td>{i + 1}</td>
                        <td>{r.nama}</td>
                        <td>{r.masa_kerja} bln</td>
                        <td>{formatRupiah(r.gaji_bruto)}</td>
                        <td>{r.ratio}</td>
                        <td style={{ fontWeight: 700 }}>{formatRupiah(r.jumlah)}</td>
                        <td><span className={`badge ${r.status === 'already_paid' ? 'badge-orange' : r.status === 'created' ? 'badge-green' : 'badge-blue'}`}>{statusLabelCalc(r.status)}</span></td>
                      </tr>
                    ))}
                    {calcResult.details.length === 0 && (
                      <tr><td colSpan={7} style={{ textAlign: 'center', color: '#888', padding: 16 }}>Tidak ada pegawai yang dihitung.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-primary" onClick={closeCalcResult}>Tutup</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
