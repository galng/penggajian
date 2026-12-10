import { useState, useEffect, useCallback } from 'react';
import { usePermission } from '../hooks/usePermission';
import KomponenPenghasilanPage from './KomponenPenghasilanPage';
import KomponenPotonganPage from './KomponenPotonganPage';
import api from '../services/api';

interface PositionOption {
  id: number;
  nama: string;
  kategori?: string;
  is_active?: boolean;
}

interface EmployeeItem {
  id: number;
  nik: string;
  user?: { id: number; name?: string };
  position?: PositionOption | string | null;
  position_id?: number | null;
  employment_status?: string;
  join_date?: string | null;
  is_active?: boolean;
  grade?: string;
  department?: string;
  cabang?: string;
}

interface GradeScale {
  id: number;
  grade_code: string;
  grade_name?: string;
  level?: number;
  urutan?: number;
  kategori?: string | null;
  min_salary?: number;
  max_salary?: number;
  min_kerja?: number;
  max_kerja?: number | null;
  minimal_pendidikan?: string;
  is_active: boolean;
  keterangan?: string;
}

interface SalaryTier {
  id: number;
  position_id: number;
  nama: string | null;
  grade_code: string | null;
  min_tahun: number;
  max_tahun: number | null;
  gaji_pokok: number;
  min_gaji: number;
  max_gaji: number;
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
  is_active: boolean;
  position?: PositionOption;
}

const formatCurrency = (v: number | string | null | undefined) =>
  new Intl.NumberFormat('id-ID').format(Number(v) || 0);

const FIELD_LABELS: Record<string, string> = {
  gaji_pokok: 'Gaji Pokok',
  tunj_fungsional: 'Fungsional',
  tunj_komunikasi: 'Komunikasi / Internet',
  tunj_struktural: 'Struktural',
  tunj_jobdesc: 'Job Desc',
  tunj_kendaraan: 'Kendaraan',
  tunj_pendidikan: 'J. Pendidikan',
  tunj_masakerja: 'Masa Kerja',
  tunj_insentif: 'Insentive',
  tunj_makan: 'Makan / Transport',
  tunj_pph: 'PPH',
  tunj_jamsostek: 'JAMSOSTEK',
};

const NUMERIC_FIELDS = Object.keys(FIELD_LABELS);

const SUB_MENUS = [
  { key: 'grade-pegawai', label: 'Grade Pegawai' },
  { key: 'struktur-gaji', label: 'Struktur Gaji' },
  { key: 'komponen-penghasilan', label: 'Komponen Penghasilan' },
  { key: 'komponen-potongan', label: 'Komponen Potongan' },
  { key: 'formula', label: 'Formula Perhitungan' },
  { key: 'kenaikan-gaji', label: 'Kenaikan Gaji' },
  { key: 'histori-gaji', label: 'Histori Gaji' },
  { key: 'simulasi', label: 'Simulasi Payroll' },
  { key: 'mapping-grade', label: 'Mapping Grade - Jabatan' },
  { key: 'benefit', label: 'Benefit Pegawai' },
  { key: 'approval', label: 'Approval Gaji' },
  { key: 'salary-planning', label: 'Salary Planning' },
  { key: 'dashboard', label: 'Dashboard' },
];

const pendidikanOpts = ['SD', 'SMP', 'SMA/SMK', 'D1', 'D2', 'D3', 'S1', 'S2', 'S3'];

const getGradeStyle = (code: string | null): React.CSSProperties => {
  if (!code) return {};
  const level = code.charAt(0);
  const colors: Record<string, [string, string]> = {
    A: ['#FFF3E0', '#E65100'], B: ['#E3F2FD', '#1565C0'],
    C: ['#E8F5E9', '#2E7D32'], D: ['#F3E5F5', '#7B1FA2'],
  };
  const c = colors[level] || ['#f5f5f5', '#666'];
  return { background: c[0], color: c[1], fontWeight: 700 };
};

export default function GradeGajiPage() {
  const { can } = usePermission();
  const [subMenu, setSubMenu] = useState('grade-pegawai');
  const [snackbar, setSnackbar] = useState<string | null>(null);
  const [snackbarType, setSnackbarType] = useState<'success' | 'error' | 'info'>('info');
  const [positions, setPositions] = useState<PositionOption[]>([]);
  const [employees, setEmployees] = useState<EmployeeItem[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    api.get('/positions/list').then(r => setPositions(r.data.data || [])).catch(() => {});
    api.get('/employees', { params: { per_page: 500 } })
      .then(r => setEmployees(r.data.data?.data || []))
      .catch(() => {});
  }, []);

  const currentLabel = SUB_MENUS.find(m => m.key === subMenu)?.label || '';

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <h2 style={{ margin: 0 }}>Setting Grade & Gaji</h2>
        <div style={{ position: 'relative' }}>
          <button className="btn btn-outline btn-sm d-md-none" onClick={() => setMenuOpen(!menuOpen)}
            style={{ fontSize: 12 }}>
            {currentLabel || 'Pilih Menu'} <span style={{ marginLeft: 4 }}>{menuOpen ? '▲' : '▼'}</span>
          </button>
          {menuOpen && (
            <div style={{ position: 'absolute', top: '100%', right: 0, zIndex: 100, background: '#fff', border: '1px solid #ddd', borderRadius: 8, boxShadow: '0 4px 16px rgba(0,0,0,0.12)', minWidth: 220, marginTop: 4 }}>
              {SUB_MENUS.map(m => (
                <button key={m.key} style={{ display: 'block', width: '100%', padding: '10px 16px', border: 'none', background: subMenu === m.key ? 'var(--primary-light)' : 'transparent', color: subMenu === m.key ? 'var(--primary)' : 'inherit', textAlign: 'left', cursor: 'pointer', fontSize: 13, borderBottom: '1px solid #f0f0f0' }}
                  onClick={() => { setSubMenu(m.key); setMenuOpen(false); }}>
                  {m.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="tab-bar d-none d-md-flex" style={{ margin: '0 24px', marginTop: -8, overflowX: 'auto', flexWrap: 'nowrap', gap: 2 }}>
        {SUB_MENUS.map(m => (
          <button key={m.key} className={`tab-btn ${subMenu === m.key ? 'active' : ''}`}
            onClick={() => setSubMenu(m.key)} style={{ flex: 'none', whiteSpace: 'nowrap', fontSize: 12, padding: '8px 14px', transition: 'all 0.2s' }}>
            {m.label}
          </button>
        ))}
      </div>

      <div className="page-body" style={{ paddingTop: 4 }}>
        {subMenu === 'grade-pegawai' && <GradePegawaiSection positions={positions} employees={employees} can={can} setSnackbar={setSnackbar} />}
        {subMenu === 'struktur-gaji' && <StrukturGajiSection positions={positions} employees={employees} can={can} setSnackbar={setSnackbar} />}
        {subMenu === 'komponen-penghasilan' && <KomponenPenghasilanPage embedded />}
        {subMenu === 'komponen-potongan' && <KomponenPotonganPage embedded />}
        {subMenu === 'formula' && <FormulaSection can={can} setSnackbar={setSnackbar} />}
        {subMenu === 'kenaikan-gaji' && <KenaikanGajiSection can={can} setSnackbar={setSnackbar} />}
        {subMenu === 'histori-gaji' && <HistoriGajiSection employees={employees} can={can} setSnackbar={setSnackbar} />}
        {subMenu === 'simulasi' && <SimulasiSection employees={employees} can={can} setSnackbar={setSnackbar} />}
        {subMenu === 'mapping-grade' && <MappingGradeSection positions={positions} can={can} setSnackbar={setSnackbar} />}
        {subMenu === 'benefit' && <BenefitSection can={can} setSnackbar={setSnackbar} />}
        {subMenu === 'approval' && <ApprovalSection can={can} setSnackbar={setSnackbar} />}
        {subMenu === 'salary-planning' && <SalaryPlanningSection employees={employees} can={can} setSnackbar={setSnackbar} />}
        {subMenu === 'dashboard' && <DashboardSection employees={employees} positions={positions} can={can} setSnackbar={setSnackbar} />}

      </div>

      {snackbar && (
        <div style={{
          position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', zIndex: 300,
          padding: '12px 20px', borderRadius: 10, fontSize: 13, fontWeight: 500,
          boxShadow: '0 4px 20px rgba(0,0,0,0.2)',
          display: 'flex', alignItems: 'center', gap: 12,
          animation: 'slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
          background: snackbar.includes('gagal') || snackbar.includes('ditolak') ? '#D32F2F' :
                      snackbar.includes('berhasil') || snackbar.includes('disetujui') || snackbar.includes('diaktifkan') ? '#2E7D32' :
                      snackbar.includes('dinonaktifkan') ? '#E65100' : '#333',
          color: '#fff', maxWidth: '90vw'
        }}>
          <div style={{
            width: 6, height: 6, borderRadius: '50%', flexShrink: 0,
            background: '#fff', opacity: 0.7
          }} />
          <span style={{ flex: 1 }}>{snackbar}</span>
          <button onClick={() => setSnackbar(null)} style={{
            background: 'rgba(255,255,255,0.2)', border: 'none', color: '#fff',
            cursor: 'pointer', borderRadius: 6, padding: '4px 10px', fontSize: 13, fontWeight: 600
          }}>Tutup</button>
        </div>
      )}
    </div>
  );
}

/* ===================================================================
   1. GRADE PEGAWAI
   =================================================================== */
function GradePegawaiSection({ positions, employees, can, setSnackbar }: {
  positions: PositionOption[]; employees: EmployeeItem[]; can: (p: string) => boolean; setSnackbar: (s: string | null) => void;
}) {
  const [grades, setGrades] = useState<GradeScale[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<GradeScale | null>(null);
  const [form, setForm] = useState<Record<string, string | number | boolean | null>>({});
  const [saving, setSaving] = useState(false);
  const [approvalModal, setApprovalModal] = useState(false);
  const [pendingApproval, setPendingApproval] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [showAudit, setShowAudit] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [showImport, setShowImport] = useState(false);
  const [importResult, setImportResult] = useState<string | null>(null);
  const [exportLoading, setExportLoading] = useState(false);
  const [errorField, setErrorField] = useState<string | null>(null);
  const [submittingAction, setSubmittingAction] = useState<number | null>(null);

  // Per-grade history modal
  const [historyModal, setHistoryModal] = useState(false);
  const [historyGrade, setHistoryGrade] = useState<GradeScale | null>(null);
  const [historyData, setHistoryData] = useState<any[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const fetch = useCallback(async () => {
    setLoading(true);
    try { const res = await api.get('/grade-refs/scale'); setGrades(res.data.data || []); }
    catch { setSnackbar('Gagal memuat grade'); }
    finally { setLoading(false); }
  }, [setSnackbar]);

  const fetchApprovals = useCallback(async () => {
    try {
      const res = await api.get('/grade-refs/scale/approvals');
      setPendingApproval(res.data.data || []);
    } catch {}
  }, []);

  const fetchAuditLogs = useCallback(async () => {
    try {
      const res = await api.get('/grade-refs/scale/audit');
      setAuditLogs(res.data.data || []);
    } catch {}
  }, []);

  const loadHistory = async (g: GradeScale) => {
    setHistoryGrade(g);
    setHistoryLoading(true);
    setHistoryModal(true);
    try {
      const res = await api.get(`/grade-refs/scale/${g.id}/history`);
      setHistoryData(res.data.data || []);
    } catch {
      setHistoryData([]);
    }
    setHistoryLoading(false);
  };

  useEffect(() => { fetch(); fetchApprovals(); }, [fetch, fetchApprovals]);

  const filteredGrades = grades.filter(g =>
    !search || g.grade_code.toLowerCase().includes(search.toLowerCase()) ||
    (g.grade_name || '').toLowerCase().includes(search.toLowerCase())
  );

  const openAdd = () => {
    setEditing(null);
    setErrorField(null);
    setForm({ grade_code: '', grade_name: '', level: 1, urutan: 1, kategori: '', min_kerja: 0, max_kerja: null, minimal_pendidikan: '', status: 'aktif', keterangan: '', is_active: true });
    setModal(true);
  };

  const openEdit = (g: GradeScale) => {
    setEditing(g);
    setErrorField(null);
    setForm({
      grade_code: g.grade_code, grade_name: g.grade_name || g.grade_code, level: g.level ?? 1,
      urutan: g.urutan ?? 1, kategori: g.kategori || '', min_kerja: g.min_kerja ?? 0,
      max_kerja: g.max_kerja ?? null, minimal_pendidikan: g.minimal_pendidikan || '',
      status: g.is_active ? 'aktif' : 'nonaktif', keterangan: g.keterangan || '', is_active: g.is_active,
    });
    setModal(true);
  };

  const handleSave = async () => {
    if (!form.grade_code || !String(form.grade_code).trim()) {
      setErrorField('grade_code');
      setSnackbar('Kode grade harus diisi');
      return;
    }
    setErrorField(null);
    setSaving(true);
    try {
      const payload: Record<string, unknown> = { ...form, is_active: form.status === 'aktif' };
      if (payload.max_kerja === '' || payload.max_kerja === null) payload.max_kerja = null;
      if (editing) { await api.put(`/grade-refs/scale/${editing.id}`, payload); showNotif('Grade berhasil diperbarui'); }
      else { await api.post('/grade-refs/scale', payload); showNotif('Grade baru berhasil ditambahkan'); }
      setModal(false); fetch(); fetchApprovals(); fetchAuditLogs();
    } catch (err: any) {
      showNotif(err?.message || 'Gagal menyimpan grade');
    }
    finally { setSaving(false); }
  };

  const handleDelete = async (g: GradeScale) => {
    if (!window.confirm(`Hapus grade ${g.grade_code}? Data yang terhapus dapat dipulihkan oleh administrator.`)) return;
    setSubmittingAction(g.id);
    try { await api.delete(`/grade-refs/scale/${g.id}`); showNotif(`Grade ${g.grade_code} berhasil dihapus`); fetch(); fetchAuditLogs(); }
    catch { showNotif('Gagal menghapus grade'); }
    finally { setSubmittingAction(null); }
  };

  const handleToggleActive = async (g: GradeScale) => {
    setSubmittingAction(g.id);
    try {
      await api.put(`/grade-refs/scale/${g.id}`, { is_active: !g.is_active });
      showNotif(g.is_active ? `Grade ${g.grade_code} dinonaktifkan` : `Grade ${g.grade_code} diaktifkan`);
      fetch(); fetchAuditLogs();
    } catch { showNotif('Gagal mengubah status'); }
    finally { setSubmittingAction(null); }
  };

  const handleCopy = async (g: GradeScale) => {
    setSubmittingAction(g.id);
    try {
      await api.post('/grade-refs/scale/copy', { id: g.id });
      showNotif(`Grade ${g.grade_code} berhasil digandakan`);
      fetch(); fetchAuditLogs();
    } catch { showNotif('Gagal menggandakan grade'); }
    finally { setSubmittingAction(null); }
  };

  const handleApproval = async (id: number, action: 'approve' | 'reject') => {
    setSubmittingAction(id);
    try {
      await api.post(`/grade-refs/scale/approval/${id}`, { action });
      showNotif(action === 'approve' ? 'Perubahan grade disetujui' : 'Perubahan grade ditolak');
      fetchApprovals(); fetch(); fetchAuditLogs();
    } catch { showNotif('Gagal memproses approval'); }
    finally { setSubmittingAction(null); }
  };

  const handleExport = async () => {
    setExportLoading(true);
    try {
      const res = await api.get('/grade-refs/scale/export', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a'); link.href = url;
      link.setAttribute('download', `grade-pegawai-${new Date().toISOString().slice(0,10)}.csv`);
      document.body.appendChild(link); link.click(); link.remove();
      window.URL.revokeObjectURL(url);
      showNotif('Data grade berhasil diexport');
    } catch { showNotif('Gagal export data grade'); }
    finally { setExportLoading(false); }
  };

  const handleImport = async () => {
    if (!importFile) { showNotif('Pilih file CSV terlebih dahulu'); return; }
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('file', importFile);
      const res = await api.post('/grade-refs/scale/import', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setImportResult(res.data.message || `Import berhasil: ${res.data.data?.imported || 0} data`);
      showNotif(res.data.message || 'Import berhasil');
      setShowImport(false); setImportFile(null); fetch(); fetchAuditLogs();
    } catch (err: unknown) {
      const msg = (err as any)?.message || 'Gagal import';
      setImportResult(msg);
      showNotif(msg);
    }
    finally { setSaving(false); }
  };

  const showNotif = (msg: string) => {
    setSnackbar(msg);
  };

  const pegawaiPerGrade = (code: string) =>
    employees.filter(e => e.grade === code || (e.position && typeof e.position === 'object' && (e.position as PositionOption).nama?.startsWith(code)));

  const levelLabel = (lvl: number | string | undefined) => {
    const v = typeof lvl === 'string' ? parseInt(lvl) : (lvl ?? 0);
    if (v >= 80) return 'Direksi';
    if (v >= 60) return 'General Manager';
    if (v >= 40) return 'Manager';
    if (v >= 20) return 'Supervisor';
    return 'Staff';
  };

  return (
    <div>
      {/* Summary stats cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(150px,1fr))', gap: 8, marginBottom: 12 }}>
        {[
          { label: 'Total Grade', value: grades.length, bg: '#E3F2FD', color: '#1565C0' },
          { label: 'Aktif', value: grades.filter(g => g.is_active).length, bg: '#E8F5E9', color: '#2E7D32' },
          { label: 'Nonaktif', value: grades.filter(g => !g.is_active).length, bg: '#FFEBEE', color: '#C62828' },
          { label: 'Pegawai Terkait', value: employees.filter(e => e.grade).length, bg: '#FFF3E0', color: '#E65100' },
          { label: 'Menunggu Approve', value: pendingApproval.length, bg: '#F3E5F5', color: '#7B1FA2' },
        ].map((s, i) => (
          <div key={i} style={{
            background: s.bg, borderRadius: 8, padding: '10px 12px', textAlign: 'center',
            transition: 'transform 0.15s, box-shadow 0.15s', cursor: 'default'
          }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = 'translateY(-2px)'; (e.currentTarget as HTMLElement).style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = ''; (e.currentTarget as HTMLElement).style.boxShadow = ''; }}>
            <div style={{ fontSize: 20, fontWeight: 800, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: 11, color: 'var(--gray-600)', marginTop: 2 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Filter and actions bar */}
      <div className="filter-bar">
        <div className="search-wrap" style={{ minWidth: 180, flex: 1 }}>
          <input className="form-input" placeholder="Cari kode atau nama grade..."
            value={search} onChange={e => setSearch(e.target.value)}
            style={{ fontSize: 13 }} />
        </div>
        {can('canCrud') && (
          <div className="flex gap-2" style={{ flexWrap: 'wrap', alignItems: 'center' }}>
            <button className="btn btn-outline btn-sm" onClick={() => { setShowImport(true); setImportFile(null); setImportResult(null); }} style={{ fontSize: 12 }}>Import</button>
            <button className="btn btn-outline btn-sm" onClick={handleExport} disabled={exportLoading} style={{ fontSize: 12 }}>
              {exportLoading ? 'Export...' : 'Export'}
            </button>
            {pendingApproval.length > 0 && can('canDelete') && (
              <button className="btn btn-outline btn-sm" onClick={() => { fetchApprovals(); setApprovalModal(true); }} style={{ fontSize: 12 }}>
                Approval {pendingApproval.length > 0 && <span className="badge badge-red" style={{ marginLeft: 4, fontSize: 10 }}>{pendingApproval.length}</span>}
              </button>
            )}
            <button className="btn btn-outline btn-sm" onClick={() => { fetchAuditLogs(); setShowAudit(true); }} style={{ fontSize: 12 }}>Audit Log</button>
            <button className="btn btn-primary" onClick={openAdd} style={{ fontSize: 12 }}>+ Tambah Grade</button>
          </div>
        )}
      </div>

      {/* Grade table */}
      {loading ? (
        <div className="loading-wrap"><div className="spinner" /><p>Memuat data grade...</p></div>
      ) : (
        <div className="card" style={{ border: '1px solid #e8e8e8', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
          <div className="table-wrap" style={{ borderRadius: 8, overflow: 'hidden' }}>
            <table className="employee-table" style={{ minWidth: 800 }}>
              <thead>
                <tr style={{ background: 'var(--gray-50)' }}>
                  <th style={{ width: 30 }}>No</th>
                  <th>Kode Grade</th>
                  <th>Nama Grade</th>
                  <th>Level</th>
                  <th>Urutan</th>
                  <th>Klasifikasi</th>
                  <th>Range Masa Kerja</th>
                  <th>Min. Pendidikan</th>
                  <th>Status</th>
                  <th style={{ minWidth: 180 }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredGrades.length === 0 ? (
                  <tr>
                    <td colSpan={10} style={{ textAlign: 'center', padding: 32, color: 'var(--gray-500)' }}>
                      {search ? 'Tidak ada grade yang cocok dengan pencarian' : 'Belum ada data grade. Tambahkan grade baru untuk memulai.'}
                    </td>
                  </tr>
                ) : filteredGrades.map((g, i) => (
                  <tr key={g.id} style={{ transition: 'all 0.15s', opacity: g.is_active ? 1 : 0.6 }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#f8f9ff'}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = ''}>
                    <td style={{ color: 'var(--gray-500)', fontSize: 11 }}>{i + 1}</td>
                    <td>
                      <span className="badge" style={{ ...getGradeStyle(g.grade_code), fontSize: 12, padding: '3px 12px' }}>
                        {g.grade_code}
                      </span>
                    </td>
                    <td className="font-semibold">{g.grade_name || g.grade_code}</td>
                    <td style={{ fontSize: 13 }}>{g.level ?? '-'}</td>
                    <td style={{ fontSize: 13 }}>{g.urutan ?? '-'}</td>
                    <td>
                      <span className="badge" style={{
                        fontSize: 10, background: (g.level ?? 0) >= 80 ? '#F3E5F5' : (g.level ?? 0) >= 40 ? '#E3F2FD' : '#E8F5E9',
                        color: (g.level ?? 0) >= 80 ? '#7B1FA2' : (g.level ?? 0) >= 40 ? '#1565C0' : '#2E7D32'
                      }}>
                        {levelLabel(g.level)}
                      </span>
                    </td>
                    <td style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
                      {g.min_kerja ?? 0} - {g.max_kerja ?? '~'} tahun
                    </td>
                    <td style={{ fontSize: 12 }}>{g.minimal_pendidikan || '-'}</td>
                    <td>
                      <div style={{
                        display: 'inline-flex', alignItems: 'center', gap: 4,
                        cursor: 'pointer', userSelect: 'none'
                      }} onClick={() => can('canCrud') && handleToggleActive(g)}>
                        <div style={{
                          width: 36, height: 20, borderRadius: 10,
                          background: g.is_active ? '#43A047' : '#ccc',
                          position: 'relative', transition: 'background 0.2s',
                          opacity: submittingAction === g.id ? 0.5 : 1
                        }}>
                          <div style={{
                            width: 16, height: 16, borderRadius: '50%',
                            background: '#fff', position: 'absolute', top: 2,
                            left: g.is_active ? 18 : 2,
                            transition: 'left 0.2s',
                            boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
                          }} />
                        </div>
                        <span style={{ fontSize: 11, color: g.is_active ? '#43A047' : '#999' }}>
                          {g.is_active ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </div>
                    </td>
                    <td>
                      <div className="flex gap-1" style={{ flexWrap: 'wrap' }}>
                        {can('canCrud') && (
                          <button className="btn btn-outline btn-sm" onClick={() => openEdit(g)}
                            style={{ fontSize: 11, padding: '2px 8px' }}
                            disabled={submittingAction === g.id}>
                            Edit
                          </button>
                        )}
                        {can('canCrud') && (
                          <button className="btn btn-outline btn-sm" onClick={() => handleCopy(g)}
                            style={{ fontSize: 11, padding: '2px 8px' }}
                            disabled={submittingAction === g.id}>
                            Copy
                          </button>
                        )}
                        {can('canCrud') && (
                          <button className="btn btn-outline btn-sm" onClick={() => loadHistory(g)}
                            style={{ fontSize: 11, padding: '2px 8px' }}>
                            Riwayat
                          </button>
                        )}
                        {can('canDelete') && (
                          <button className="btn btn-danger btn-sm" onClick={() => handleDelete(g)}
                            style={{ fontSize: 11, padding: '2px 8px' }}
                            disabled={submittingAction === g.id}>
                            Hapus
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filteredGrades.length > 0 && (
            <div style={{ padding: '8px 14px', fontSize: 12, color: 'var(--gray-500)', borderTop: '1px solid var(--gray-200)', textAlign: 'right' }}>
              Menampilkan {filteredGrades.length} dari {grades.length} grade
            </div>
          )}
        </div>
      )}

      {/* Approval Modal */}
      {approvalModal && (
        <div className="modal-overlay" onClick={() => setApprovalModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 640 }}>
            <div className="modal-header"><h3>Approval Perubahan Grade</h3></div>
            <div className="modal-body" style={{ maxHeight: 400, overflowY: 'auto' }}>
              {pendingApproval.length === 0 ? (
                <div style={{ padding: 24, textAlign: 'center', color: 'var(--gray-500)' }}>
                  <p style={{ fontSize: 14, marginBottom: 4 }}>Tidak ada perubahan yang menunggu approval</p>
                  <p style={{ fontSize: 12 }}>Semua perubahan grade sudah diproses</p>
                </div>
              ) : (
                <table className="employee-table" style={{ minWidth: 400, fontSize: 12 }}>
                  <thead>
                    <tr>
                      <th>Grade</th>
                      <th>Perubahan</th>
                      <th>Oleh</th>
                      <th>Tanggal</th>
                      <th>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendingApproval.map((a: any) => (
                      <tr key={a.id}>
                        <td><span className="badge" style={getGradeStyle(a.grade_code)}>{a.grade_code}</span></td>
                        <td style={{ fontSize: 12 }}>{a.change_summary || 'Update data'}</td>
                        <td style={{ fontSize: 12 }}>{a.user_name || '-'}</td>
                        <td style={{ fontSize: 11, whiteSpace: 'nowrap' }}>
                          {a.created_at ? new Date(a.created_at).toLocaleDateString('id-ID', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-'}
                        </td>
                        <td>
                          <div className="flex gap-1">
                            <button className="btn btn-primary btn-sm" onClick={() => handleApproval(a.id, 'approve')}
                              disabled={submittingAction === a.id}
                              style={{ fontSize: 11, padding: '3px 10px' }}>Setujui</button>
                            <button className="btn btn-danger btn-sm" onClick={() => handleApproval(a.id, 'reject')}
                              disabled={submittingAction === a.id}
                              style={{ fontSize: 11, padding: '3px 10px' }}>Tolak</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setApprovalModal(false)}>Tutup</button>
            </div>
          </div>
        </div>
      )}

      {/* Audit Log Modal */}
      {showAudit && (
        <div className="modal-overlay" onClick={() => setShowAudit(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 750 }}>
            <div className="modal-header"><h3>Audit Log Seluruh Grade</h3></div>
            <div className="modal-body" style={{ maxHeight: 420, overflowY: 'auto' }}>
              {auditLogs.length === 0 ? (
                <div style={{ padding: 24, textAlign: 'center', color: 'var(--gray-500)' }}>
                  <p>Belum ada aktivitas tercatat</p>
                </div>
              ) : (
                <table className="employee-table" style={{ minWidth: 500, fontSize: 12 }}>
                  <thead>
                    <tr>
                      <th>Waktu</th>
                      <th>User</th>
                      <th>Aksi</th>
                      <th>Grade</th>
                      <th>Detail</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditLogs.map((log: any) => {
                      const actionBg = log.action === 'deleted' ? '#FFEBEE' : log.action === 'created' ? '#E8F5E9' : log.action === 'updated' ? '#FFF3E0' : '#E3F2FD';
                      const actionColor = log.action === 'deleted' ? '#C62828' : log.action === 'created' ? '#2E7D32' : log.action === 'updated' ? '#E65100' : '#1565C0';
                      return (
                        <tr key={log.id}>
                          <td style={{ fontSize: 11, whiteSpace: 'nowrap' }}>
                            {log.created_at ? new Date(log.created_at).toLocaleDateString('id-ID', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-'}
                          </td>
                          <td style={{ fontSize: 12 }}>{log.user_name || '-'}</td>
                          <td>
                            <span className="badge" style={{
                              fontSize: 10, background: actionBg, color: actionColor,
                              fontWeight: 600
                            }}>
                              {log.action === 'created' ? 'Dibuat' : log.action === 'updated' ? 'Diubah' : log.action === 'deleted' ? 'Dihapus' : log.action}
                            </span>
                          </td>
                          <td style={{ fontSize: 12, fontWeight: 600 }}>{log.grade_code}</td>
                          <td style={{ fontSize: 11, maxWidth: 250, overflow: 'hidden', textOverflow: 'ellipsis' }}>{log.detail || '-'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setShowAudit(false)}>Tutup</button>
            </div>
          </div>
        </div>
      )}

      {/* Per-grade History Modal */}
      {historyModal && (
        <div className="modal-overlay" onClick={() => setHistoryModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 700 }}>
            <div className="modal-header">
              <h3>Riwayat Perubahan: {historyGrade?.grade_code || ''}</h3>
            </div>
            <div className="modal-body" style={{ maxHeight: 420, overflowY: 'auto' }}>
              {historyLoading ? (
                <div className="loading-wrap" style={{ padding: 32 }}><div className="spinner" /><p>Memuat riwayat...</p></div>
              ) : historyData.length === 0 ? (
                <div style={{ padding: 24, textAlign: 'center', color: 'var(--gray-500)' }}>
                  <p style={{ fontSize: 14, marginBottom: 4 }}>Belum ada riwayat perubahan</p>
                  <p style={{ fontSize: 12 }}>Riwayat akan muncul saat grade ini dibuat atau diubah</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {historyData.map((log: any, idx: number) => {
                    const actionBg = log.action === 'deleted' ? '#FFEBEE' : log.action === 'created' ? '#E8F5E9' : log.action === 'updated' ? '#FFF3E0' : '#E3F2FD';
                    const actionColor = log.action === 'deleted' ? '#C62828' : log.action === 'created' ? '#2E7D32' : log.action === 'updated' ? '#E65100' : '#1565C0';
                    return (
                      <div key={log.id || idx} style={{
                        border: '1px solid #e8e8e8', borderRadius: 8, padding: 12,
                        transition: 'box-shadow 0.15s',
                        borderLeft: `3px solid ${actionColor}`
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                            <span className="badge" style={{ background: actionBg, color: actionColor, fontSize: 10 }}>
                              {log.action === 'created' ? 'Dibuat' : log.action === 'updated' ? 'Diubah' : log.action === 'deleted' ? 'Dihapus' : log.action}
                            </span>
                            <span style={{ fontSize: 12, color: 'var(--gray-600)' }}>oleh {log.user_name || 'System'}</span>
                          </div>
                          <span style={{ fontSize: 11, color: 'var(--gray-500)' }}>
                            {log.created_at ? new Date(log.created_at).toLocaleDateString('id-ID', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-'}
                          </span>
                        </div>
                        <p style={{ fontSize: 12, color: 'var(--gray-700)', margin: 0 }}>{log.detail || '-'}</p>
                        {log.old_values && log.new_values && log.action === 'updated' && (
                          <details style={{ marginTop: 6 }}>
                            <summary style={{ fontSize: 11, cursor: 'pointer', color: 'var(--gray-500)' }}>Lihat perubahan detail</summary>
                            <div style={{ marginTop: 6, fontSize: 11, background: '#f9f9f9', borderRadius: 4, padding: 8 }}>
                              {Object.entries(log.new_values as Record<string, unknown>).map(([key, val]) => {
                                const oldVal = (log.old_values as Record<string, unknown>)[key];
                                if (String(oldVal) === String(val)) return null;
                                return (
                                  <div key={key} style={{ marginBottom: 2 }}>
                                    <strong>{key}:</strong>{' '}
                                    <span style={{ color: '#C62828', textDecoration: 'line-through' }}>{String(oldVal ?? '-')}</span>
                                    {' → '}
                                    <span style={{ color: '#2E7D32' }}>{String(val ?? '-')}</span>
                                  </div>
                                );
                              })}
                            </div>
                          </details>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setHistoryModal(false)}>Tutup</button>
            </div>
          </div>
        </div>
      )}

      {/* Import Modal */}
      {showImport && (
        <div className="modal-overlay" onClick={() => setShowImport(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 480 }}>
            <div className="modal-header"><h3>Import Grade dari CSV</h3></div>
            <div className="modal-body">
              <div style={{ background: '#FFF3E0', borderRadius: 6, padding: '10px 12px', marginBottom: 12, fontSize: 12, color: '#E65100', lineHeight: 1.6 }}>
                <strong>Format CSV:</strong><br />
                Kolom: kode_grade, nama_grade, level, urutan, kategori, min_kerja, max_kerja, min_pendidikan, status, keterangan
              </div>
              <input className="form-input" type="file" accept=".csv"
                onChange={e => setImportFile(e.target.files?.[0] || null)} />
              {importResult && (
                <div style={{
                  marginTop: 8, padding: '8px 12px', borderRadius: 6, fontSize: 12,
                  background: importResult.includes('berhasil') ? '#E8F5E9' : '#FFEBEE',
                  color: importResult.includes('berhasil') ? '#2E7D32' : '#C62828'
                }}>
                  {importResult}
                </div>
              )}
              {importFile && (
                <div style={{ marginTop: 6, fontSize: 11, color: 'var(--gray-500)' }}>
                  File: {importFile.name} ({(importFile.size / 1024).toFixed(1)} KB)
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => { setShowImport(false); setImportResult(null); }}>Batal</button>
              <button className="btn btn-primary" onClick={handleImport} disabled={!importFile || saving}>
                {saving ? 'Import...' : 'Import'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Grade Form Modal */}
      {modal && (
        <div className="modal-overlay" onClick={() => setModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 600 }}>
            <div className="modal-header">
              <h3>{editing ? 'Edit Grade' : 'Tambah Grade Baru'}</h3>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label>Kode Grade <span style={{ color: 'var(--danger)' }}>*</span></label>
                  <input className="form-input"
                    value={form.grade_code as string}
                    onChange={e => { setForm({ ...form, grade_code: e.target.value.toUpperCase() }); setErrorField(null); }}
                    placeholder="Contoh: A1, MANAGER"
                    style={{ borderColor: errorField === 'grade_code' ? 'var(--danger)' : undefined }} />
                  {errorField === 'grade_code' && (
                    <span style={{ fontSize: 11, color: 'var(--danger)', marginTop: 2 }}>Kode grade wajib diisi</span>
                  )}
                </div>
                <div className="form-group">
                  <label>Nama Grade</label>
                  <input className="form-input" value={form.grade_name as string}
                    onChange={e => setForm({ ...form, grade_name: e.target.value })}
                    placeholder="Nama lengkap grade" />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Level Grade</label>
                  <input className="form-input" type="number" min="0" value={form.level as number}
                    onChange={e => setForm({ ...form, level: parseInt(e.target.value) || 0 })}
                    placeholder="Contoh: 10, 20, 30" />
                </div>
                <div className="form-group">
                  <label>Urutan Grade</label>
                  <input className="form-input" type="number" min="0" value={form.urutan as number}
                    onChange={e => setForm({ ...form, urutan: parseInt(e.target.value) || 0 })}
                    placeholder="Urutan tampilan" />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Kategori</label>
                  <select className="form-select" value={form.kategori as string}
                    onChange={e => setForm({ ...form, kategori: e.target.value })}>
                    <option value="">Pilih Kategori</option>
                    <option value="eksekutif">Eksekutif</option>
                    <option value="staff">Staff</option>
                    <option value="non_staff">Non Staff</option>
                    <option value="training">Training</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Min. Pendidikan</label>
                  <select className="form-select" value={form.minimal_pendidikan as string}
                    onChange={e => setForm({ ...form, minimal_pendidikan: e.target.value })}>
                    <option value="">Pilih Pendidikan</option>
                    {pendidikanOpts.map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Minimum Masa Kerja (tahun)</label>
                  <input className="form-input" type="number" min="0" value={form.min_kerja as number}
                    onChange={e => setForm({ ...form, min_kerja: parseInt(e.target.value) || 0 })} />
                </div>
                <div className="form-group">
                  <label>Maksimum Masa Kerja (tahun)</label>
                  <input className="form-input" type="number" min="0" value={form.max_kerja as number ?? ''}
                    onChange={e => setForm({ ...form, max_kerja: e.target.value ? parseInt(e.target.value) : null })}
                    placeholder="Kosongkan jika tidak terbatas" />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Status Grade</label>
                  <select className="form-select" value={form.status as string}
                    onChange={e => setForm({ ...form, status: e.target.value })}>
                    <option value="aktif">Aktif</option>
                    <option value="nonaktif">Nonaktif</option>
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Keterangan</label>
                <textarea className="form-textarea" value={form.keterangan as string}
                  onChange={e => setForm({ ...form, keterangan: e.target.value })}
                  placeholder="Catatan tambahan tentang grade ini..." rows={2} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setModal(false)}>Batal</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Simpan Grade'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ===================================================================
   2. STRUKTUR GAJI
   =================================================================== */
interface SalaryTierExt extends SalaryTier {
  berlaku_mulai?: string | null;
  berlaku_sampai?: string | null;
  version?: number;
  pot_angsuran?: number;
  pot_pph?: number;
  pot_bpjs?: number;
  bpjs_pegawai?: number;
  position?: PositionOption;
}

const TIER_LABELS: Record<string, string> = {
  tunj_makan: 'Uang Makan', tunj_kendaraan: 'Uang Transport',
  tunj_struktural: 'Tunj. Jabatan', tunj_komunikasi: 'Tunj. Komunikasi',
  tunj_fungsional: 'Tunj. Risiko', tunj_pendidikan: 'Tunj. Keluarga',
  tunj_insentif: 'Tunj. Kinerja', tunj_jobdesc: 'Tunj. Kemahalan',
  tunj_jamsostek: 'Tunj. Shift', tunj_pph: 'Tunj. Kehadiran',
  tunj_masakerja: 'Bonus Tetap',
};

const TIER_FIELDS = Object.keys(TIER_LABELS);

function StrukturGajiSection({ positions, employees, can, setSnackbar }: {
  positions: PositionOption[]; employees: EmployeeItem[]; can: (p: string) => boolean; setSnackbar: (s: string | null) => void;
}) {
  const [tiers, setTiers] = useState<SalaryTierExt[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterPos, setFilterPos] = useState('');
  const [filterGrade, setFilterGrade] = useState('');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<SalaryTierExt | null>(null);
  const [form, setForm] = useState<Record<string, string | number | boolean | null>>({});
  const [saving, setSaving] = useState(false);
  const [grades, setGrades] = useState<GradeScale[]>([]);
  const [submittingTier, setSubmittingTier] = useState<number | null>(null);

  // History modal
  const [historyModal, setHistoryModal] = useState(false);
  const [historyTier, setHistoryTier] = useState<SalaryTierExt | null>(null);
  const [historyData, setHistoryData] = useState<any[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Approval modal
  const [approvalModal, setApprovalModal] = useState(false);
  const [pendingApprovals, setPendingApprovals] = useState<any[]>([]);

  // Audit modal
  const [auditModal, setAuditModal] = useState(false);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);

  // Preview slip modal
  const [previewModal, setPreviewModal] = useState(false);
  const [previewData, setPreviewData] = useState<any>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  useEffect(() => {
    api.get('/grade-refs/scale').then(r => setGrades(r.data.data || [])).catch(() => {});
  }, []);

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (filterPos) params.position_id = filterPos;
      if (filterGrade) params.grade_code = filterGrade;
      const res = await api.get('/salary-tiers', { params });
      setTiers(res.data.data || []);
    } catch { setSnackbar('Gagal memuat struktur gaji'); }
    finally { setLoading(false); }
  }, [filterPos, filterGrade, setSnackbar]);

  const fetchApprovals = useCallback(async () => {
    try {
      const res = await api.get('/salary-tiers/approvals');
      setPendingApprovals(res.data.data || []);
    } catch {}
  }, []);

  const fetchAuditLogs = useCallback(async () => {
    try {
      const res = await api.get('/salary-tiers/audit');
      setAuditLogs(res.data.data || []);
    } catch {}
  }, []);

  useEffect(() => { fetch(); fetchApprovals(); }, [fetch, fetchApprovals]);

  const loadHistory = async (t: SalaryTierExt) => {
    setHistoryTier(t);
    setHistoryLoading(true);
    setHistoryModal(true);
    try {
      const res = await api.get(`/salary-tiers/${t.id}/history`);
      setHistoryData(res.data.data?.data || []);
    } catch { setHistoryData([]); }
    setHistoryLoading(false);
  };

  const loadPreview = async (t: SalaryTierExt) => {
    setPreviewLoading(true);
    setPreviewModal(true);
    try {
      const res = await api.get(`/salary-tiers/${t.id}/preview-slip`);
      setPreviewData(res.data.data);
    } catch { setPreviewData(null); }
    setPreviewLoading(false);
  };

  const filteredTiers = tiers.filter(t => {
    if (search) {
      const q = search.toLowerCase();
      const match = (t.position?.nama || '').toLowerCase().includes(q) ||
        (t.grade_code || '').toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });

  const gradesList = [...new Set(tiers.map(t => t.grade_code).filter(Boolean))] as string[];

  const initForm = (item: SalaryTierExt | null) => ({
    position_id: item?.position_id ?? (filterPos || ''),
    grade_code: item?.grade_code || '',
    min_tahun: item?.min_tahun ?? 0,
    max_tahun: item?.max_tahun ?? null,
    min_gaji: item?.min_gaji ?? 0,
    max_gaji: item?.max_gaji ?? 0,
    gaji_pokok: item?.gaji_pokok ?? 0,
    tunj_makan: item?.tunj_makan ?? 0, tunj_kendaraan: item?.tunj_kendaraan ?? 0,
    tunj_struktural: item?.tunj_struktural ?? 0, tunj_komunikasi: item?.tunj_komunikasi ?? 0,
    tunj_fungsional: item?.tunj_fungsional ?? 0, tunj_pendidikan: item?.tunj_pendidikan ?? 0,
    tunj_insentif: item?.tunj_insentif ?? 0, tunj_jobdesc: item?.tunj_jobdesc ?? 0,
    tunj_jamsostek: item?.tunj_jamsostek ?? 0, tunj_pph: item?.tunj_pph ?? 0,
    tunj_masakerja: item?.tunj_masakerja ?? 0,
    pot_angsuran: item?.pot_angsuran ?? 0, pot_pph: item?.pot_pph ?? 0,
    pot_bpjs: item?.pot_bpjs ?? 0, bpjs_pegawai: item?.bpjs_pegawai ?? 0,
    berlaku_mulai: item?.berlaku_mulai || '',
    berlaku_sampai: item?.berlaku_sampai || '',
    is_active: item?.is_active ?? true,
  });

  const openAdd = () => { setEditing(null); setForm(initForm(null)); setModal(true); };
  const openEdit = (item: SalaryTierExt) => { setEditing(item); setForm(initForm(item)); setModal(true); };

  const handleChange = (key: string, value: string | boolean | number | null) => {
    if (['grade_code', 'position_id', 'is_active', 'berlaku_mulai', 'berlaku_sampai'].includes(key)) {
      setForm({ ...form, [key]: value });
    } else {
      setForm({ ...form, [key]: parseFloat(value as string) || 0 });
    }
  };

  const handleSave = async () => {
    if (!form.position_id) { setSnackbar('Pilih jabatan terlebih dahulu'); return; }
    setSaving(true);
    try {
      const payload = { ...form };
      if (payload.max_tahun === '' || payload.max_tahun === null) payload.max_tahun = null;
      if (payload.berlaku_mulai === '') payload.berlaku_mulai = null;
      if (payload.berlaku_sampai === '') payload.berlaku_sampai = null;
      if (editing) { await api.put(`/salary-tiers/${editing.id}`, payload); setSnackbar('Struktur gaji berhasil diperbarui'); }
      else { await api.post('/salary-tiers', payload); setSnackbar('Struktur gaji baru berhasil ditambahkan'); }
      setModal(false); fetch(); fetchAuditLogs();
    } catch { setSnackbar('Gagal menyimpan struktur gaji'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (item: SalaryTierExt) => {
    if (!window.confirm(`Hapus struktur gaji untuk ${item.position?.nama || 'jabatan ini'}?`)) return;
    setSubmittingTier(item.id);
    try { await api.delete(`/salary-tiers/${item.id}`); setSnackbar('Struktur gaji berhasil dihapus'); fetch(); fetchAuditLogs(); }
    catch { setSnackbar('Gagal menghapus struktur gaji'); }
    finally { setSubmittingTier(null); }
  };

  const handleToggleActive = async (item: SalaryTierExt) => {
    setSubmittingTier(item.id);
    try {
      await api.put(`/salary-tiers/${item.id}`, { is_active: !item.is_active });
      setSnackbar(item.is_active ? 'Struktur gaji dinonaktifkan' : 'Struktur gaji diaktifkan');
      fetch(); fetchAuditLogs();
    } catch { setSnackbar('Gagal mengubah status'); }
    finally { setSubmittingTier(null); }
  };

  const handleSaveVersion = async (item: SalaryTierExt) => {
    setSubmittingTier(item.id);
    try {
      const summary = prompt('Catatan versi (opsional):');
      await api.post(`/salary-tiers/${item.id}/save-version`, { change_summary: summary || '' });
      setSnackbar(`Versi ${(item.version || 1) + 1} berhasil disimpan`);
      fetch(); fetchAuditLogs();
    } catch { setSnackbar('Gagal menyimpan versi'); }
    finally { setSubmittingTier(null); }
  };

  const handleApproval = async (id: number, action: 'approve' | 'reject') => {
    setSubmittingTier(id);
    try {
      await api.post(`/salary-tiers/approval/${id}`, { action });
      setSnackbar(action === 'approve' ? 'Perubahan disetujui' : 'Perubahan ditolak');
      fetchApprovals(); fetch(); fetchAuditLogs();
    } catch { setSnackbar('Gagal memproses approval'); }
    finally { setSubmittingTier(null); }
  };

  const totalTunjangan = (t: SalaryTierExt) =>
    TIER_FIELDS.reduce((s, k) => s + (Number(t[k as keyof SalaryTierExt]) || 0), 0);

  const totalPotongan = (t: SalaryTierExt) =>
    (Number(t.pot_angsuran || 0) + Number(t.pot_pph || 0) + Number(t.pot_bpjs || 0) + Number(t.bpjs_pegawai || 0));

  const takeHomePay = (t: SalaryTierExt) =>
    (Number(t.gaji_pokok || 0) + totalTunjangan(t) - totalPotongan(t));

  return (
    <div>
      {/* Summary cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(160px,1fr))', gap: 8, marginBottom: 12 }}>
        {[
          { label: 'Total Struktur', value: tiers.length, bg: '#E3F2FD', color: '#1565C0' },
          { label: 'Aktif', value: tiers.filter(t => t.is_active).length, bg: '#E8F5E9', color: '#2E7D32' },
          { label: 'Menunggu Approve', value: pendingApprovals.length, bg: '#F3E5F5', color: '#7B1FA2' },
          { label: 'Total Jabatan', value: new Set(tiers.map(t => t.position_id)).size, bg: '#FFF3E0', color: '#E65100' },
        ].map((s, i) => (
          <div key={i} style={{
            background: s.bg, borderRadius: 8, padding: '10px 12px', textAlign: 'center',
            transition: 'transform 0.15s, box-shadow 0.15s', cursor: 'default'
          }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = 'translateY(-2px)'; (e.currentTarget as HTMLElement).style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = ''; (e.currentTarget as HTMLElement).style.boxShadow = ''; }}>
            <div style={{ fontSize: 20, fontWeight: 800, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: 11, color: 'var(--gray-600)', marginTop: 2 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Filter bar */}
      <div className="filter-bar">
        <div className="search-wrap" style={{ minWidth: 160, flex: 1 }}>
          <input className="form-input" placeholder="Cari grade atau jabatan..."
            value={search} onChange={e => setSearch(e.target.value)}
            style={{ fontSize: 13 }} />
        </div>
        <select className="form-select" value={filterPos} onChange={e => setFilterPos(e.target.value)}
          style={{ width: 160, fontSize: 12 }}>
          <option value="">Semua Jabatan</option>
          {positions.map(p => <option key={p.id} value={p.id}>{p.nama}</option>)}
        </select>
        <select className="form-select" value={filterGrade} onChange={e => setFilterGrade(e.target.value)}
          style={{ width: 140, fontSize: 12 }}>
          <option value="">Semua Grade</option>
          {gradesList.map(g => <option key={g} value={g}>{g}</option>)}
        </select>
        {can('canCrud') && (
          <div className="flex gap-2" style={{ flexWrap: 'wrap', alignItems: 'center' }}>
            {pendingApprovals.length > 0 && can('canDelete') && (
              <button className="btn btn-outline btn-sm" onClick={() => { fetchApprovals(); setApprovalModal(true); }}
                style={{ fontSize: 12 }}>
                Approval <span className="badge badge-red" style={{ marginLeft: 4, fontSize: 10 }}>{pendingApprovals.length}</span>
              </button>
            )}
            <button className="btn btn-outline btn-sm" onClick={() => { fetchAuditLogs(); setAuditModal(true); }} style={{ fontSize: 12 }}>Audit Log</button>
            <button className="btn btn-primary" onClick={openAdd} style={{ fontSize: 12 }}>+ Tambah Struktur</button>
          </div>
        )}
      </div>

      {/* Table */}
      {loading ? (
        <div className="loading-wrap"><div className="spinner" /><p>Memuat struktur gaji...</p></div>
      ) : (
        <div className="card" style={{ border: '1px solid #e8e8e8', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
          <div className="table-wrap" style={{ borderRadius: 8, overflow: 'hidden' }}>
            <table className="employee-table" style={{ minWidth: 1000, fontSize: 12 }}>
              <thead>
                <tr style={{ background: 'var(--gray-50)' }}>
                  <th style={{ width: 30 }}>No</th>
                  <th>Grade</th>
                  <th>Jabatan</th>
                  <th>Gaji Pokok</th>
                  <th>Range Gaji</th>
                  <th>Masa Kerja</th>
                  <th>Berlaku</th>
                  <th>Versi</th>
                  <th>Status</th>
                  <th style={{ minWidth: 200 }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredTiers.length === 0 ? (
                  <tr>
                    <td colSpan={10} style={{ textAlign: 'center', padding: 32, color: 'var(--gray-500)' }}>
                      {search || filterPos || filterGrade ? 'Tidak ada struktur yang cocok dengan filter' : 'Belum ada data struktur gaji'}
                    </td>
                  </tr>
                ) : filteredTiers.map((t, i) => (
                  <tr key={t.id} style={{ transition: 'all 0.15s', opacity: t.is_active ? 1 : 0.55 }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#f8f9ff'}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = ''}>
                    <td style={{ color: 'var(--gray-500)', fontSize: 11 }}>{i + 1}</td>
                    <td>
                      {t.grade_code
                        ? <span className="badge" style={{ ...getGradeStyle(t.grade_code), fontSize: 11 }}>{t.grade_code}</span>
                        : <span className="text-muted" style={{ fontSize: 11 }}>-</span>}
                    </td>
                    <td className="font-semibold" style={{ fontSize: 12 }}>{t.position?.nama || '-'}</td>
                    <td className="font-semibold" style={{ fontSize: 12 }}>Rp{formatCurrency(t.gaji_pokok)}</td>
                    <td style={{ fontSize: 11, whiteSpace: 'nowrap' }}>
                      Rp{formatCurrency(t.min_gaji)} - Rp{formatCurrency(t.max_gaji)}
                    </td>
                    <td style={{ fontSize: 11, whiteSpace: 'nowrap' }}>
                      {t.min_tahun} - {t.max_tahun ?? '~'} thn
                    </td>
                    <td style={{ fontSize: 11, whiteSpace: 'nowrap' }}>
                      {t.berlaku_mulai ? new Date(t.berlaku_mulai).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'}
                      {t.berlaku_sampai ? ' s.d. ' + new Date(t.berlaku_sampai).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : ''}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <span className="badge" style={{ background: '#E3F2FD', color: '#1565C0', fontSize: 10 }}>v{t.version ?? 1}</span>
                    </td>
                    <td>
                      <div style={{
                        display: 'inline-flex', alignItems: 'center', gap: 4,
                        cursor: can('canCrud') ? 'pointer' : 'default', userSelect: 'none'
                      }} onClick={() => can('canCrud') && handleToggleActive(t)}>
                        <div style={{
                          width: 32, height: 18, borderRadius: 9,
                          background: t.is_active ? '#43A047' : '#ccc',
                          position: 'relative', transition: 'background 0.2s',
                          opacity: submittingTier === t.id ? 0.5 : 1
                        }}>
                          <div style={{
                            width: 14, height: 14, borderRadius: '50%',
                            background: '#fff', position: 'absolute', top: 2,
                            left: t.is_active ? 16 : 2,
                            transition: 'left 0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
                          }} />
                        </div>
                        <span style={{ fontSize: 11, color: t.is_active ? '#43A047' : '#999' }}>
                          {t.is_active ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </div>
                    </td>
                    <td>
                      <div className="flex gap-1" style={{ flexWrap: 'wrap' }}>
                        {can('canCrud') && (
                          <button className="btn btn-outline btn-sm" onClick={() => openEdit(t)}
                            style={{ fontSize: 11, padding: '2px 8px' }}
                            disabled={submittingTier === t.id}>Edit</button>
                        )}
                        {can('canCrud') && (
                          <button className="btn btn-outline btn-sm" onClick={() => handleSaveVersion(t)}
                            style={{ fontSize: 11, padding: '2px 8px' }}
                            disabled={submittingTier === t.id}>Simpan Versi</button>
                        )}
                        <button className="btn btn-outline btn-sm" onClick={() => loadPreview(t)}
                          style={{ fontSize: 11, padding: '2px 8px' }}>Preview</button>
                        {can('canCrud') && (
                          <button className="btn btn-outline btn-sm" onClick={() => loadHistory(t)}
                            style={{ fontSize: 11, padding: '2px 8px' }}>Riwayat</button>
                        )}
                        {can('canDelete') && (
                          <button className="btn btn-danger btn-sm" onClick={() => handleDelete(t)}
                            style={{ fontSize: 11, padding: '2px 8px' }}
                            disabled={submittingTier === t.id}>Hapus</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filteredTiers.length > 0 && (
            <div style={{ padding: '8px 14px', fontSize: 12, color: 'var(--gray-500)', borderTop: '1px solid var(--gray-200)', textAlign: 'right' }}>
              Menampilkan {filteredTiers.length} dari {tiers.length} struktur gaji
            </div>
          )}
        </div>
      )}

      {/* ADD / EDIT MODAL */}
      {modal && (
        <div className="modal-overlay" onClick={() => setModal(false)}>
          <div className="modal-content modal-wide" onClick={e => e.stopPropagation()} style={{ maxWidth: 680 }}>
            <div className="modal-header"><h3>{editing ? 'Edit Struktur Gaji' : 'Tambah Struktur Gaji Baru'}</h3></div>
            <div className="modal-body" style={{ maxHeight: '65vh', overflowY: 'auto' }}>
              {/* Basic Info */}
              <div className="form-row">
                <div className="form-group">
                  <label>Grade</label>
                  <select className="form-select" value={form.grade_code as string}
                    onChange={e => handleChange('grade_code', e.target.value)}>
                    <option value="">Pilih Grade</option>
                    {grades.filter(g => g.is_active).map(g => (
                      <option key={g.id} value={g.grade_code}>{g.grade_code} - {g.grade_name || g.grade_code}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Jabatan <span style={{ color: 'var(--danger)' }}>*</span></label>
                  <select className="form-select" value={form.position_id as string}
                    onChange={e => handleChange('position_id', e.target.value)}>
                    <option value="">Pilih Jabatan</option>
                    {positions.map(p => <option key={p.id} value={p.id}>{p.nama}</option>)}
                  </select>
                </div>
              </div>

              <div className="section-title" style={{ marginTop: 8 }}>Gaji Pokok dan Range</div>
              <div className="form-row">
                <div className="form-group">
                  <label>Gaji Pokok</label>
                  <input className="form-input" type="number" value={form.gaji_pokok as number}
                    onChange={e => handleChange('gaji_pokok', e.target.value)} />
                </div>
                <div className="form-group">
                  <label>Gaji Minimum</label>
                  <input className="form-input" type="number" value={form.min_gaji as number}
                    onChange={e => handleChange('min_gaji', e.target.value)} />
                </div>
                <div className="form-group">
                  <label>Gaji Maksimum</label>
                  <input className="form-input" type="number" value={form.max_gaji as number}
                    onChange={e => handleChange('max_gaji', e.target.value)} />
                </div>
              </div>

              <div className="section-title">Komponen Tunjangan</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(170px,1fr))', gap: 8 }}>
                {TIER_FIELDS.map(key => (
                  <div key={key} className="form-group">
                    <label>{TIER_LABELS[key]}</label>
                    <input className="form-input" type="number" value={form[key] as number}
                      onChange={e => handleChange(key, e.target.value)} />
                  </div>
                ))}
              </div>

              <div className="section-title">Komponen Potongan</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(170px,1fr))', gap: 8 }}>
                {[
                  ['pot_angsuran', 'Pot. Angsuran'], ['pot_pph', 'Pot. PPh'],
                  ['pot_bpjs', 'Pot. BPJS'], ['bpjs_pegawai', 'BPJS Pegawai'],
                ].map(([key, label]) => (
                  <div key={key} className="form-group">
                    <label>{label}</label>
                    <input className="form-input" type="number" value={form[key] as number}
                      onChange={e => handleChange(key, e.target.value)} />
                  </div>
                ))}
              </div>

              <div className="section-title">Masa Kerja & Masa Berlaku</div>
              <div className="form-row">
                <div className="form-group">
                  <label>Min Masa Kerja (tahun)</label>
                  <input className="form-input" type="number" min="0" value={form.min_tahun as number}
                    onChange={e => handleChange('min_tahun', e.target.value)} />
                </div>
                <div className="form-group">
                  <label>Max Masa Kerja (tahun)</label>
                  <input className="form-input" type="number" min="0" value={form.max_tahun as number ?? ''}
                    onChange={e => handleChange('max_tahun', e.target.value || null)}
                    placeholder="Kosongkan jika tidak terbatas" />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Berlaku Mulai</label>
                  <input className="form-input" type="date" value={form.berlaku_mulai as string}
                    onChange={e => handleChange('berlaku_mulai', e.target.value)} />
                </div>
                <div className="form-group">
                  <label>Berlaku Sampai</label>
                  <input className="form-input" type="date" value={form.berlaku_sampai as string}
                    onChange={e => handleChange('berlaku_sampai', e.target.value)} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Status</label>
                  <select className="form-select" value={String(form.is_active)}
                    onChange={e => handleChange('is_active', e.target.value === 'true')}>
                    <option value="true">Aktif</option>
                    <option value="false">Nonaktif</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setModal(false)}>Batal</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Simpan Struktur'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* HISTORY MODAL */}
      {historyModal && (
        <div className="modal-overlay" onClick={() => setHistoryModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 700 }}>
            <div className="modal-header">
              <h3>Riwayat Perubahan: {historyTier?.position?.nama || historyTier?.grade_code || ''}</h3>
            </div>
            <div className="modal-body" style={{ maxHeight: 420, overflowY: 'auto' }}>
              {historyLoading ? (
                <div className="loading-wrap" style={{ padding: 32 }}><div className="spinner" /><p>Memuat riwayat...</p></div>
              ) : historyData.length === 0 ? (
                <div style={{ padding: 24, textAlign: 'center', color: 'var(--gray-500)' }}>
                  <p style={{ fontSize: 14 }}>Belum ada riwayat perubahan</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {historyData.map((h: any, idx: number) => {
                    const bg = h.action === 'deleted' ? '#FFEBEE' : h.action === 'created' ? '#E8F5E9' : h.action === 'updated' ? '#FFF3E0' : '#E3F2FD';
                    const color = h.action === 'deleted' ? '#C62828' : h.action === 'created' ? '#2E7D32' : h.action === 'updated' ? '#E65100' : '#1565C0';
                    return (
                      <div key={h.id || idx} style={{ border: '1px solid #e8e8e8', borderRadius: 8, padding: 12, borderLeft: `3px solid ${color}` }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                            <span className="badge" style={{ background: bg, color, fontSize: 10 }}>
                              {h.action === 'created' ? 'Dibuat' : h.action === 'updated' ? 'Diubah' : h.action === 'versioned' ? 'Versi' : h.action === 'deleted' ? 'Dihapus' : h.action}
                            </span>
                            {h.version && <span style={{ fontSize: 11, color: 'var(--gray-500)' }}>v{h.version}</span>}
                            <span style={{ fontSize: 11, color: 'var(--gray-600)' }}>oleh {h.user?.name || h.user_name || 'System'}</span>
                          </div>
                          <span style={{ fontSize: 11, color: 'var(--gray-500)' }}>
                            {h.created_at ? new Date(h.created_at).toLocaleDateString('id-ID', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-'}
                          </span>
                        </div>
                        <p style={{ fontSize: 12, color: 'var(--gray-700)', margin: 0 }}>{h.change_summary || h.detail || '-'}</p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setHistoryModal(false)}>Tutup</button>
            </div>
          </div>
        </div>
      )}

      {/* APPROVAL MODAL */}
      {approvalModal && (
        <div className="modal-overlay" onClick={() => setApprovalModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 640 }}>
            <div className="modal-header"><h3>Approval Perubahan Struktur Gaji</h3></div>
            <div className="modal-body" style={{ maxHeight: 400, overflowY: 'auto' }}>
              {pendingApprovals.length === 0 ? (
                <div style={{ padding: 24, textAlign: 'center', color: 'var(--gray-500)' }}>
                  <p>Tidak ada perubahan yang menunggu approval</p>
                </div>
              ) : (
                <table className="employee-table" style={{ minWidth: 400, fontSize: 12 }}>
                  <thead><tr><th>Grade</th><th>Jabatan</th><th>Perubahan</th><th>Oleh</th><th>Aksi</th></tr></thead>
                  <tbody>
                    {pendingApprovals.map((a: any) => (
                      <tr key={a.id}>
                        <td><span className="badge" style={getGradeStyle(a.grade_code)}>{a.grade_code || '-'}</span></td>
                        <td style={{ fontSize: 12 }}>{a.position_name || '-'}</td>
                        <td style={{ fontSize: 11 }}>{a.change_summary || '-'}</td>
                        <td style={{ fontSize: 11 }}>{a.user_name || '-'}</td>
                        <td>
                          <div className="flex gap-1">
                            <button className="btn btn-primary btn-sm" onClick={() => handleApproval(a.id, 'approve')}
                              disabled={submittingTier === a.id}
                              style={{ fontSize: 11, padding: '3px 10px' }}>Setujui</button>
                            <button className="btn btn-danger btn-sm" onClick={() => handleApproval(a.id, 'reject')}
                              disabled={submittingTier === a.id}
                              style={{ fontSize: 11, padding: '3px 10px' }}>Tolak</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setApprovalModal(false)}>Tutup</button>
            </div>
          </div>
        </div>
      )}

      {/* AUDIT LOG MODAL */}
      {auditModal && (
        <div className="modal-overlay" onClick={() => setAuditModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 700 }}>
            <div className="modal-header"><h3>Audit Log Struktur Gaji</h3></div>
            <div className="modal-body" style={{ maxHeight: 400, overflowY: 'auto' }}>
              {auditLogs.length === 0 ? (
                <div style={{ padding: 24, textAlign: 'center', color: 'var(--gray-500)' }}><p>Belum ada aktivitas</p></div>
              ) : (
                <table className="employee-table" style={{ minWidth: 500, fontSize: 12 }}>
                  <thead><tr><th>Waktu</th><th>User</th><th>Aksi</th><th>Detail</th></tr></thead>
                  <tbody>
                    {auditLogs.map((l: any) => (
                      <tr key={l.id}>
                        <td style={{ fontSize: 11, whiteSpace: 'nowrap' }}>
                          {l.created_at ? new Date(l.created_at).toLocaleDateString('id-ID', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-'}
                        </td>
                        <td style={{ fontSize: 11 }}>{l.user_name || '-'}</td>
                        <td>
                          <span className="badge" style={{
                            fontSize: 10,
                            background: l.action === 'deleted' ? '#FFEBEE' : l.action === 'created' ? '#E8F5E9' : l.action === 'updated' ? '#FFF3E0' : '#E3F2FD',
                            color: l.action === 'deleted' ? '#C62828' : l.action === 'created' ? '#2E7D32' : l.action === 'updated' ? '#E65100' : '#1565C0',
                          }}>
                            {l.action}
                          </span>
                        </td>
                        <td style={{ fontSize: 11, maxWidth: 250 }}>{l.detail || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setAuditModal(false)}>Tutup</button>
            </div>
          </div>
        </div>
      )}

      {/* PREVIEW SLIP MODAL */}
      {previewModal && (
        <div className="modal-overlay" onClick={() => setPreviewModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 600 }}>
            <div className="modal-header"><h3>Preview Slip Gaji</h3></div>
            <div className="modal-body" style={{ maxHeight: 500, overflowY: 'auto' }}>
              {previewLoading ? (
                <div className="loading-wrap" style={{ padding: 32 }}><div className="spinner" /><p>Memuat preview...</p></div>
              ) : previewData ? (
                <div>
                  <div style={{ textAlign: 'center', marginBottom: 12, paddingBottom: 8, borderBottom: '2px solid var(--gray-900)' }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--primary-dark)' }}>PREVIEW SLIP GAJI</div>
                    <div style={{ fontSize: 12, color: 'var(--gray-500)', marginTop: 2 }}>
                      {previewData.position} - {previewData.grade_code}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--gray-500)' }}>
                      Berlaku: {previewData.berlaku_mulai ? new Date(previewData.berlaku_mulai).toLocaleDateString('id-ID') : '-'} s.d. {previewData.berlaku_sampai ? new Date(previewData.berlaku_sampai).toLocaleDateString('id-ID') : '~'} | v{previewData.version}
                    </div>
                  </div>

                  <div style={{ marginBottom: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid var(--gray-200)', fontSize: 13, fontWeight: 600 }}>
                      <span>Gaji Pokok</span>
                      <span>Rp{formatCurrency(previewData.gaji_pokok)}</span>
                    </div>
                  </div>

                  <div className="section-title" style={{ fontSize: 12 }}>Tunjangan</div>
                  {Object.entries(previewData.tunjangan || {}).map(([label, val]: [string, any]) => (
                    <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0', fontSize: 12 }}>
                      <span style={{ color: 'var(--gray-700)' }}>{label}</span>
                      <span>Rp{formatCurrency(val)}</span>
                    </div>
                  ))}
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderTop: '1px solid var(--gray-300)', marginTop: 4, fontSize: 13, fontWeight: 700, color: '#1565C0' }}>
                    <span>Total Tunjangan</span>
                    <span>Rp{formatCurrency(previewData.total_tunjangan)}</span>
                  </div>

                  <div className="section-title" style={{ fontSize: 12, marginTop: 8 }}>Potongan</div>
                  {Object.entries(previewData.potongan || {}).map(([label, val]: [string, any]) => (
                    <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0', fontSize: 12 }}>
                      <span style={{ color: 'var(--gray-700)' }}>{label}</span>
                      <span>Rp{formatCurrency(val)}</span>
                    </div>
                  ))}
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderTop: '1px solid var(--gray-300)', marginTop: 4, fontSize: 13, fontWeight: 700, color: '#C62828' }}>
                    <span>Total Potongan</span>
                    <span>Rp{formatCurrency(previewData.total_potongan)}</span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 12px', marginTop: 10, background: '#1a1a2e', color: '#fff', borderRadius: 8, fontSize: 16, fontWeight: 800 }}>
                    <span>Take Home Pay</span>
                    <span>Rp{formatCurrency(previewData.take_home_pay)}</span>
                  </div>
                </div>
              ) : (
                <div style={{ padding: 24, textAlign: 'center', color: 'var(--gray-500)' }}><p>Gagal memuat preview</p></div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setPreviewModal(false)}>Tutup</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ===================================================================
   3. KOMPONEN PENGHASILAN
   =================================================================== */
interface KomponenItem {
  id: number;
  kode: string;
  label: string;
  jenis: 'penghasilan' | 'potongan';
  kategori?: 'tetap' | 'tidak-tetap' | null;
  tipe?: string | null;
  formula?: string | null;
  max_value?: string | null;
  is_auto?: boolean;
  is_active: boolean;
}

/* ===================================================================
   4. KOMPONEN POTONGAN
   =================================================================== */
/* ===================================================================
   5. FORMULA PERHITUNGAN GAJI
   =================================================================== */
interface PayrollFormula {
  id: number;
  name: string;
  description: string | null;
  category: string;
  formula_text: string;
  variables: string[] | null;
  is_active: boolean;
  is_system: boolean;
  sort_order: number;
  created_by: number | null;
  creator?: { id: number; name: string } | null;
}

const FORMULA_REFERENCE = [
  {
    title: 'Operator Matematika', color: '#E3F2FD', textColor: '#1565C0',
    items: [
      { symbol: '+', desc: 'Penjumlahan', example: 'gaji_pokok + tunjangan' },
      { symbol: '-', desc: 'Pengurangan', example: 'total_gaji - potongan' },
      { symbol: '*', desc: 'Perkalian', example: 'gaji_pokok * 0.05' },
      { symbol: '/', desc: 'Pembagian', example: 'gaji_pokok / 173' },
      { symbol: '( )', desc: 'Kurung', example: '(gaji + tunj) * 0.5' },
    ],
  },
  {
    title: 'Variabel Payroll', color: '#E8F5E9', textColor: '#2E7D32',
    items: [
      { symbol: 'gaji_pokok', desc: 'Gaji pokok pegawai', example: 'gaji_pokok * 12' },
      { symbol: 'masa_kerja', desc: 'Lama kerja (tahun)', example: 'IF(masa_kerja>=5,...)' },
      { symbol: 'hari_kerja', desc: 'Jumlah hari kerja', example: 'gaji_pokok / hari_kerja' },
      { symbol: 'jml_alpha', desc: 'Jumlah alpha', example: 'jml_alpha * 50000' },
      { symbol: 'total_tunjangan', desc: 'Total tunjangan', example: 'gaji_pokok + total_tunjangan' },
      { symbol: 'total_potongan', desc: 'Total potongan', example: 'total_gaji - total_potongan' },
    ],
  },
  {
    title: 'Rumus Kondisional', color: '#FFF3E0', textColor: '#E65100',
    items: [
      { symbol: 'IF(cond, a, b)', desc: 'Jika kondisi true = a, false = b', example: 'IF(masa_kerja>5, 500000, 0)' },
      { symbol: 'AND(a, b)', desc: 'True jika keduanya true', example: 'IF(AND(a>5, b>0), n, 0)' },
      { symbol: 'OR(a, b)', desc: 'True jika salah satu true', example: 'IF(OR(a>5, b>0), n, 0)' },
      { symbol: 'MIN(a, b)', desc: 'Nilai terkecil', example: 'MIN(potongan, maks_pot)' },
      { symbol: 'MAX(a, b)', desc: 'Nilai terbesar', example: 'MAX(bonus, 0)' },
    ],
  },
  {
    title: 'Function', color: '#F3E5F5', textColor: '#7B1FA2',
    items: [
      { symbol: 'ROUND(x, 2)', desc: 'Pembulatan desimal', example: 'ROUND(gaji_pokok/173, 2)' },
      { symbol: 'PERSEN(n, %)', desc: 'Persentase dari nilai', example: 'PERSEN(gaji_pokok, 5)' },
      { symbol: 'HARI_KERJA(periode)', desc: 'Hari kerja dalam periode', example: 'HARI_KERJA("2026-01")' },
      { symbol: 'IF(grade="A", n, 0)', desc: 'Kondisi berdasarkan grade', example: 'IF(grade_code="A", 100000, 0)' },
    ],
  },
];

const VARIABLE_DEFAULTS: Record<string, number> = {
  gaji_pokok: 5000000,
  masa_kerja: 5,
  hari_kerja: 22,
  jml_alpha: 2,
  total_tunjangan: 1500000,
  total_potongan: 500000,
  bonus: 1000000,
  insentif: 750000,
  lembur: 300000,
  bpjs: 250000,
  pph21: 150000,
  status_kawin: 1,
  jumlah_anak: 2,
  jam_lembur_1: 2,
  jam_lembur_2: 1,
  total_menit_terlambat: 60,
  maks_pot_terlambat: 300000,
  pencapaian: 85,
  target_bonus: 1000000,
  bulan_kerja: 6,
  tunj_tetap: 500000,
  grade_code: 0,
};

function FormulaSection({ can, setSnackbar }: {
  can: (p: string) => boolean; setSnackbar: (s: string | null) => void;
}) {
  const [formulas, setFormulas] = useState<PayrollFormula[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'engine' | 'builder' | 'tester'>('engine');
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<PayrollFormula | null>(null);
  const [saving, setSaving] = useState(false);
  const [testFormula, setTestFormula] = useState('');
  const [testResults, setTestResults] = useState<{ formula: string; sample_values: Record<string, number>; result: number | string } | null>(null);
  const [testValues, setTestValues] = useState<Record<string, number>>({ ...VARIABLE_DEFAULTS });
  const [testLoading, setTestLoading] = useState(false);

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (search) params.search = search;
      const res = await api.get('/payroll-formulas', { params });
      setFormulas(res.data.data || []);
    } catch { setSnackbar('Gagal memuat formula'); }
    finally { setLoading(false); }
  }, [search, setSnackbar]);

  useEffect(() => { fetch(); }, [fetch]);

  const openAdd = () => { setEditing(null); setModal(true); };
  const openEdit = (f: PayrollFormula) => { setEditing(f); setModal(true); };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const fd = new FormData(form);
    const name = (fd.get('name') as string)?.trim();
    const formulaText = (fd.get('formula_text') as string)?.trim();
    if (!name || !formulaText) { setSnackbar('Nama dan formula harus diisi'); return; }

    const desc = (fd.get('description') as string)?.trim() || null;
    const category = fd.get('category') as string;
    const varsInput = (fd.get('variables') as string)?.trim();
    const variables = varsInput ? varsInput.split(',').map(v => v.trim()).filter(Boolean) : [];

    setSaving(true);
    try {
      const payload = { name, description: desc, category, formula_text: formulaText, variables, is_active: true };
      if (editing) {
        await api.put(`/payroll-formulas/${editing.id}`, payload);
        setSnackbar('Formula diperbarui');
      } else {
        await api.post('/payroll-formulas', payload);
        setSnackbar('Formula ditambahkan');
      }
      setModal(false);
      fetch();
    } catch { setSnackbar('Gagal menyimpan'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (f: PayrollFormula) => {
    if (f.is_system) { setSnackbar('Formula sistem tidak bisa dihapus'); return; }
    if (!window.confirm(`Hapus formula "${f.name}"?`)) return;
    try { await api.delete(`/payroll-formulas/${f.id}`); setSnackbar('Formula dihapus'); fetch(); }
    catch { setSnackbar('Gagal menghapus'); }
  };

  const handleToggle = async (f: PayrollFormula) => {
    try { await api.patch(`/payroll-formulas/${f.id}/toggle-active`); fetch(); }
    catch { setSnackbar('Gagal mengubah status'); }
  };

  const runTest = async () => {
    if (!testFormula.trim()) { setSnackbar('Masukkan formula untuk diuji'); return; }
    setTestLoading(true);
    try {
      const res = await api.post('/payroll-formulas/simulate', {
        formula_text: testFormula,
        sample_values: testValues,
      });
      setTestResults(res.data.data);
    } catch { setSnackbar('Gagal menguji formula'); }
    finally { setTestLoading(false); }
  };

  const insertVar = (varname: string) => {
    setTestFormula(prev => prev + `{${varname}} `);
  };

  const loadFormulaToTest = (f: PayrollFormula) => {
    setTestFormula(f.formula_text);
    if (f.variables) {
      const vals = { ...VARIABLE_DEFAULTS };
      f.variables.forEach(v => { if (!(v in vals)) vals[v] = 0; });
      setTestValues(vals);
    }
    setActiveTab('tester');
  };

  const formulaInputStyle = {
    width: '100%', padding: '10px 14px', border: '1px solid #d0d0d0', borderRadius: 6,
    fontSize: 13, outline: 'none', fontFamily: 'monospace', transition: 'border-color 0.2s',
    background: '#fafafa', minHeight: 48, lineHeight: 1.5,
  };

  return (
    <div>
      <style>{`
        @keyframes slideIn { from { opacity: 0; transform: translateX(40px); } to { opacity: 1; transform: translateX(0); } }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        .formula-engine { animation: fadeIn 0.3s ease; }
        .formula-engine .tab-bar { display: flex; gap: 4px; margin-bottom: 14px; overflow-x: auto; flex-wrap: nowrap; }
        .formula-engine .tab-btn { padding: 8px 18px; border: none; background: #f5f5f5; border-radius: 6px; font-size: 12px; cursor: pointer; transition: all 0.2s; white-space: nowrap; font-weight: 500; color: #666; }
        .formula-engine .tab-btn.active { background: #1E88E5; color: #fff; }
        .formula-engine .tab-btn:hover:not(.active) { background: #e8e8e8; }
        .card { border: 1px solid #e8e8e8; box-shadow: 0 1px 4px rgba(0,0,0,0.04); border-radius: 10px; background: #fff; transition: box-shadow 0.2s; margin-bottom: 14px; }
        .card:hover { box-shadow: 0 2px 12px rgba(0,0,0,0.08); }
        .card-header { padding: 14px 18px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #f0f0f0; }
        .card-header h4 { margin: 0; font-size: 14px; font-weight: 600; color: #333; }
        .card-body { padding: 16px; }
        .form-group { margin-bottom: 14px; }
        .form-group label { display: block; font-size: 12px; font-weight: 500; color: #555; margin-bottom: 4px; }
        .form-group input, .form-group select, .form-group textarea { width: 100%; padding: 8px 12px; border: 1px solid #d0d0d0; border-radius: 6px; font-size: 13px; outline: none; transition: border-color 0.2s; background: #fff; box-sizing: border-box; }
        .form-group input:focus, .form-group select:focus, .form-group textarea:focus { border-color: #1E88E5; }
        .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.4); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 16px; animation: fadeIn 0.2s ease; }
        .modal-content { background: #fff; border-radius: 12px; max-width: 640px; width: 100%; max-height: 90vh; overflow-y: auto; box-shadow: 0 8px 32px rgba(0,0,0,0.2); animation: fadeIn 0.25s ease; }
        .modal-header { padding: 18px 20px; border-bottom: 1px solid #e8e8e8; }
        .modal-header h3 { margin: 0; font-size: 16px; font-weight: 600; }
        .modal-body { padding: 18px 20px; }
        .modal-footer { padding: 14px 20px; display: flex; gap: 8px; justify-content: flex-end; border-top: 1px solid #e8e8e8; }
        .chip { display: inline-flex; align-items: center; gap: 4px; padding: 3px 10px; border-radius: 12px; font-size: 11px; font-weight: 500; cursor: pointer; transition: all 0.15s; border: none; }
        .chip:hover { filter: brightness(0.95); }
        .ref-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 10px; }
        .ref-card { border: 1px solid #e8e8e8; border-radius: 8px; overflow: hidden; transition: box-shadow 0.2s; }
        .ref-card:hover { box-shadow: 0 4px 12px rgba(0,0,0,0.08); }
        .ref-header { padding: 8px 14px; font-weight: 600; font-size: 13px; }
        .ref-body { padding: 10px 14px; font-size: 12px; }
        .ref-item { display: flex; justify-content: space-between; align-items: center; padding: 4px 0; border-bottom: 1px solid #f5f5f5; }
        .ref-item:last-child { border-bottom: none; }
        .ref-symbol { font-family: monospace; font-weight: 600; font-size: 12px; cursor: pointer; padding: 2px 6px; border-radius: 3px; transition: background 0.15s; }
        .ref-symbol:hover { background: #e3f2fd; }
        .terminal-box { background: #1a1a2e; color: #00e676; padding: 16px 20px; border-radius: 8px; font-family: monospace; font-size: 14px; text-align: center; letter-spacing: 0.5px; }
        .summary-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; margin-bottom: 14px; }
        .summary-card { background: #fff; border: 1px solid #e8e8e8; border-radius: 10px; padding: 14px 16px; box-shadow: 0 1px 4px rgba(0,0,0,0.04); transition: all 0.2s; }
        .summary-card:hover { box-shadow: 0 2px 12px rgba(0,0,0,0.08); transform: translateY(-1px); }
        .summary-card .label { font-size: 11px; color: #888; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px; }
        .summary-card .value { font-size: 20px; font-weight: 700; }
        .filter-bar { display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 14px; align-items: center; }
        .filter-bar input { padding: 8px 12px; border: 1px solid #d0d0d0; border-radius: 6px; font-size: 13px; outline: none; flex: 1; min-width: 200px; transition: border-color 0.2s; }
        .filter-bar input:focus { border-color: #1E88E5; }
        table { width: 100%; border-collapse: collapse; font-size: 12px; }
        table th { background: #f8f9fa; text-align: left; padding: 10px 12px; font-weight: 600; color: #555; border-bottom: 2px solid #e8e8e8; white-space: nowrap; }
        table td { padding: 10px 12px; border-bottom: 1px solid #f0f0f0; vertical-align: middle; }
        table tr:hover td { background: #f8f9ff; }
        .var-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 8px; margin-top: 8px; }
        .var-item { display: flex; align-items: center; gap: 6px; }
        .var-item label { font-size: 11px; min-width: 80px; color: #555; }
        .var-item input { width: 100%; padding: 6px 8px; border: 1px solid #d0d0d0; border-radius: 4px; font-size: 12px; outline: none; }
        .badge-system { background: #E3F2FD; color: #1565C0; font-size: 10px; padding: 2px 8px; border-radius: 4px; font-weight: 500; }
        @media (max-width: 640px) { .ref-grid { grid-template-columns: 1fr; } .var-grid { grid-template-columns: 1fr 1fr; } }
      `}</style>

      <div className="formula-engine">
        <div className="tab-bar">
          <button className={`tab-btn ${activeTab === 'engine' ? 'active' : ''}`} onClick={() => setActiveTab('engine')}>Engine Formula</button>
          <button className={`tab-btn ${activeTab === 'builder' ? 'active' : ''}`} onClick={() => setActiveTab('builder')}>Kelola Formula</button>
          <button className={`tab-btn ${activeTab === 'tester' ? 'active' : ''}`} onClick={() => setActiveTab('tester')}>Uji Formula</button>
        </div>

        {activeTab === 'engine' && (
          <>
            <div className="card">
              <div className="card-header"><h4>Engine Formula Perhitungan Gaji</h4></div>
              <div className="card-body">
                <div className="terminal-box">
                  <strong>Total Gaji = Gaji Pokok + Seluruh Tunjangan + Bonus + Insentif + Lembur - Potongan - BPJS - PPh21</strong>
                </div>
                <p style={{ fontSize: 12, color: '#888', marginTop: 12, marginBottom: 0, textAlign: 'center' }}>
                  Engine payroll ini digunakan untuk menghitung gaji bersih pegawai secara otomatis berdasarkan formula yang telah ditentukan. Administrator dapat membuat formula sendiri sesuai kebutuhan.
                </p>
              </div>
            </div>

            <div className="ref-grid">
              {FORMULA_REFERENCE.map((section, i) => (
                <div key={i} className="ref-card">
                  <div className="ref-header" style={{ background: section.color, color: section.textColor }}>{section.title}</div>
                  <div className="ref-body">
                    {section.items.map((item, j) => (
                      <div key={j} className="ref-item">
                        <span className="ref-symbol" onClick={() => {
                          navigator.clipboard.writeText(item.symbol);
                          setSnackbar(`Disalin: ${item.symbol}`);
                        }} title="Klik untuk salin">{item.symbol}</span>
                        <span style={{ color: '#888', fontSize: 11 }}>{item.desc}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="card">
              <div className="card-header"><h4>Contoh Penerapan Formula</h4></div>
              <div className="card-body">
                <div className="ref-grid">
                  <div className="ref-card">
                    <div className="ref-header" style={{ background: '#FFF3E0', color: '#E65100' }}>IF (Masa Kerja &gt; 5 Tahun)</div>
                    <div className="ref-body">
                      <div style={{ fontSize: 12, lineHeight: 1.8 }}>
                        <strong>Tambahkan Tunjangan Loyalitas</strong>
                        <div style={{ marginTop: 6, background: '#f5f5f5', padding: '6px 10px', borderRadius: 4, fontFamily: 'monospace', fontSize: 11 }}>
                          = IF(masa_kerja &gt; 5, gaji_pokok * 0.05, 0)
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="ref-card">
                    <div className="ref-header" style={{ background: '#E3F2FD', color: '#1565C0' }}>Potongan Terlambat</div>
                    <div className="ref-body">
                      <div style={{ fontSize: 12, lineHeight: 1.8 }}>
                        <strong>Perhitungan denda keterlambatan</strong>
                        <div style={{ marginTop: 6, background: '#f5f5f5', padding: '6px 10px', borderRadius: 4, fontFamily: 'monospace', fontSize: 11 }}>
                          = MIN(menit_terlambat * rate_per_menit, maks_pot)
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="ref-card">
                    <div className="ref-header" style={{ background: '#E8F5E9', color: '#2E7D32' }}>Insentif Target</div>
                    <div className="ref-body">
                      <div style={{ fontSize: 12, lineHeight: 1.8 }}>
                        <strong>Bonus pencapaian berdasarkan target</strong>
                        <div style={{ marginTop: 6, background: '#f5f5f5', padding: '6px 10px', borderRadius: 4, fontFamily: 'monospace', fontSize: 11 }}>
                          = IF(pencapaian &gt;= 100, bonus * 1.5, bonus * 0.5)
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {activeTab === 'builder' && (
          <>
            <div className="summary-cards">
              <div className="summary-card">
                <div className="label">Total Formula</div>
                <div className="value" style={{ color: '#1E88E5' }}>{formulas.length}</div>
              </div>
              <div className="summary-card">
                <div className="label">Aktif</div>
                <div className="value" style={{ color: '#43A047' }}>{formulas.filter(f => f.is_active).length}</div>
              </div>
              <div className="summary-card">
                <div className="label">Sistem</div>
                <div className="value" style={{ color: '#FB8C00' }}>{formulas.filter(f => f.is_system).length}</div>
              </div>
              <div className="summary-card">
                <div className="label">Kustom</div>
                <div className="value" style={{ color: '#7B1FA2' }}>{formulas.filter(f => !f.is_system).length}</div>
              </div>
            </div>

            <div className="filter-bar">
              <input placeholder="Cari formula..." value={search} onChange={e => setSearch(e.target.value)} />
              {can('canCrud') && (
                <button className="btn btn-primary btn-sm" onClick={openAdd}
                  style={{ padding: '8px 18px', fontSize: 12, borderRadius: 6, border: 'none', background: '#1E88E5', color: '#fff', cursor: 'pointer', fontWeight: 500 }}>
                  + Formula Baru
                </button>
              )}
            </div>

            <div className="card">
              <div className="card-header"><h4>Daftar Formula Payroll</h4></div>
              {loading ? (
                <div className="loading-wrap" style={{ padding: 32 }}><div className="spinner" /><p>Memuat...</p></div>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table>
                    <thead>
                      <tr>
                        <th style={{ width: 40 }}>No</th>
                        <th>Nama Formula</th>
                        <th>Kategori</th>
                        <th>Formula</th>
                        <th>Variabel</th>
                        <th>Status</th>
                        <th style={{ width: 160 }}>Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {formulas.map((f, idx) => (
                        <tr key={f.id} style={{ opacity: f.is_active ? 1 : 0.5 }}>
                          <td style={{ color: '#999' }}>{idx + 1}</td>
                          <td>
                            <span className="font-semibold">{f.name}</span>
                            {f.is_system && <span className="badge-system" style={{ marginLeft: 6 }}>Sistem</span>}
                          </td>
                          <td>
                            <span className="badge" style={{
                              background: f.category === 'main_formula' ? '#E3F2FD' : f.category === 'component_formula' ? '#E8F5E9' : f.category === 'conditional' ? '#FFF3E0' : '#F3E5F5',
                              color: f.category === 'main_formula' ? '#1565C0' : f.category === 'component_formula' ? '#2E7D32' : f.category === 'conditional' ? '#E65100' : '#7B1FA2',
                              fontSize: 10, padding: '2px 8px', borderRadius: 4, fontWeight: 500,
                            }}>
                              {f.category === 'main_formula' ? 'Utama' : f.category === 'component_formula' ? 'Komponen' : f.category === 'conditional' ? 'Kondisional' : 'Kustom'}
                          </span>
                          </td>
                          <td><code style={{ fontSize: 10, background: '#f5f5f5', padding: '2px 6px', borderRadius: 3, wordBreak: 'break-all' }}>{f.formula_text}</code></td>
                          <td style={{ fontSize: 10 }}>{f.variables?.join(', ') || '-'}</td>
                          <td>
                            <label className="toggle-switch" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }} onClick={() => can('canCrud') && handleToggle(f)}>
                              <div style={{ width: 32, height: 18, borderRadius: 9, background: f.is_active ? '#43A047' : '#ccc', position: 'relative', transition: 'background 0.2s' }}>
                                <div style={{ width: 14, height: 14, borderRadius: '50%', background: '#fff', position: 'absolute', top: 2, left: f.is_active ? 16 : 2, transition: 'left 0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.2)' }} />
                              </div>
                              <span style={{ fontSize: 11, color: f.is_active ? '#43A047' : '#999' }}>{f.is_active ? 'Aktif' : 'Nonaktif'}</span>
                            </label>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: 4 }}>
                              {can('canCrud') && !f.is_system && (
                                <button className="btn btn-outline btn-sm" onClick={() => openEdit(f)}
                                  style={{ fontSize: 11, padding: '4px 10px', borderRadius: 4, border: '1px solid #d0d0d0', background: '#fff', cursor: 'pointer' }}>Edit</button>
                              )}
                              <button className="btn btn-outline btn-sm" onClick={() => loadFormulaToTest(f)}
                                style={{ fontSize: 11, padding: '4px 10px', borderRadius: 4, border: '1px solid #d0d0d0', background: '#fff', cursor: 'pointer', color: '#1E88E5' }}>Uji</button>
                              {can('canDelete') && !f.is_system && (
                                <button className="btn btn-outline btn-sm" onClick={() => handleDelete(f)}
                                  style={{ fontSize: 11, padding: '4px 10px', borderRadius: 4, border: '1px solid #d0d0d0', background: '#fff', cursor: 'pointer', color: '#E53935' }}>Hapus</button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                      {formulas.length === 0 && (
                        <tr><td colSpan={7} style={{ textAlign: 'center', padding: 24, color: '#999' }}>Belum ada formula</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}

        {activeTab === 'tester' && (
          <div>
            <div className="card">
              <div className="card-header"><h4>Uji Formula Payroll</h4></div>
              <div className="card-body">
                <div className="form-group">
                  <label>Formula</label>
                  <textarea value={testFormula} onChange={e => setTestFormula(e.target.value)}
                    placeholder="Contoh: gaji_pokok + total_tunjangan - total_potongan"
                    style={{ ...formulaInputStyle, minHeight: 60, resize: 'vertical' }} rows={3} />
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 14 }}>
                  {Object.keys(VARIABLE_DEFAULTS).map(v => (
                    <button key={v} className="chip" onClick={() => insertVar(v)}
                      style={{ background: '#E3F2FD', color: '#1565C0' }}>
                      {'{'+v+'}'}
                    </button>
                  ))}
                </div>

                <div className="form-group">
                  <label>Sample Values (untuk pengujian)</label>
                  <div className="var-grid">
                    {Object.entries(testValues).map(([key, val]) => (
                      <div key={key} className="var-item">
                        <label>{key}</label>
                        <input type="number" value={val}
                          onChange={e => setTestValues(prev => ({ ...prev, [key]: parseFloat(e.target.value) || 0 }))} />
                      </div>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="btn btn-primary" onClick={runTest} disabled={testLoading}
                    style={{ padding: '8px 24px', borderRadius: 6, border: 'none', background: testLoading ? '#90CAF9' : '#1E88E5', color: '#fff', cursor: 'pointer', fontSize: 13, fontWeight: 500 }}>
                    {testLoading ? 'Menguji...' : 'Jalankan Uji'}
                  </button>
                  <button className="btn btn-outline" onClick={() => { setTestFormula(''); setTestResults(null); }}
                    style={{ padding: '8px 18px', borderRadius: 6, border: '1px solid #d0d0d0', background: '#fff', cursor: 'pointer', fontSize: 13 }}>Reset</button>
                </div>
              </div>
            </div>

            {testResults && (
              <div className="card" style={{ borderLeft: `4px solid ${typeof testResults.result === 'number' ? '#43A047' : '#E53935'}` }}>
                <div className="card-header"><h4>Hasil Pengujian</h4></div>
                <div className="card-body">
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                    <div>
                      <div style={{ fontSize: 11, color: '#888', marginBottom: 4 }}>Formula</div>
                      <div style={{ fontFamily: 'monospace', fontSize: 13, background: '#f5f5f5', padding: '8px 12px', borderRadius: 4 }}>
                        {testResults.formula}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: 11, color: '#888', marginBottom: 4 }}>Hasil</div>
                      <div style={{ fontSize: 24, fontWeight: 700, color: typeof testResults.result === 'number' ? '#43A047' : '#E53935' }}>
                        {typeof testResults.result === 'number'
                          ? `Rp ${Intl.NumberFormat('id-ID').format(testResults.result)}`
                          : testResults.result}
                      </div>
                    </div>
                  </div>
                  <div style={{ marginTop: 12 }}>
                    <div style={{ fontSize: 11, color: '#888', marginBottom: 4 }}>Sample Values</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {Object.entries(testResults.sample_values).map(([k, v]) => (
                        <span key={k} className="chip" style={{ background: '#f5f5f5', color: '#555', cursor: 'default' }}>
                          {k}: {v}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {modal && (
        <div className="modal-overlay" onClick={() => setModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3>{editing ? 'Edit Formula' : 'Tambah Formula Baru'}</h3></div>
            <form onSubmit={handleSave}>
              <div className="modal-body">
                <div className="form-group">
                  <label>Nama Formula</label>
                  <input name="name" defaultValue={editing?.name || ''} placeholder="Nama formula" required />
                </div>
                <div className="form-group">
                  <label>Deskripsi</label>
                  <textarea name="description" defaultValue={editing?.description || ''} placeholder="Deskripsi formula" rows={2} />
                </div>
                <div className="form-group">
                  <label>Kategori</label>
                  <select name="category" defaultValue={editing?.category || 'custom'}>
                    <option value="main_formula">Formula Utama</option>
                    <option value="component_formula">Formula Komponen</option>
                    <option value="conditional">Kondisional</option>
                    <option value="custom">Kustom</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Formula Text</label>
                  <textarea name="formula_text" defaultValue={editing?.formula_text || ''}
                    placeholder="Contoh: gaji_pokok + total_tunjangan - total_potongan"
                    style={{ minHeight: 80, fontFamily: 'monospace', fontSize: 12 }} rows={4} required />
                  <div style={{ fontSize: 11, color: '#888', marginTop: 4 }}>
                    Gunakan {'{nama_variabel}'} untuk variabel. Tersedia: {Object.keys(VARIABLE_DEFAULTS).join(', ')}
                  </div>
                </div>
                <div className="form-group">
                  <label>Variabel (pisahkan dengan koma)</label>
                  <input name="variables" defaultValue={editing?.variables?.join(', ') || ''} placeholder="gaji_pokok, total_tunjangan, bonus" />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setModal(false)}
                  style={{ padding: '8px 18px', borderRadius: 6, border: '1px solid #d0d0d0', background: '#fff', cursor: 'pointer', fontSize: 13 }}>Batal</button>
                <button type="submit" disabled={saving}
                  style={{ padding: '8px 18px', borderRadius: 6, border: 'none', background: saving ? '#90CAF9' : '#1E88E5', color: '#fff', cursor: 'pointer', fontSize: 13, fontWeight: 500 }}>
                  {saving ? 'Menyimpan...' : 'Simpan Formula'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/* ===================================================================
   6. SETTING KENAIKAN GAJI
   =================================================================== */
interface SalaryIncreaseRule {
  id: number;
  name: string;
  description: string | null;
  based_on: string;
  increase_type: 'nominal' | 'persentase';
  mode: 'otomatis' | 'manual';
  value: number;
  min_value: number | null;
  max_value: number | null;
  period: string;
  condition_label: string | null;
  condition_operator: string | null;
  condition_value: string | null;
  reference_type: string | null;
  reference_id: number | null;
  is_active: boolean;
  sort_order: number;
}

const BASED_ON_OPTIONS = [
  { value: 'masa_kerja', label: 'Masa Kerja' },
  { value: 'grade', label: 'Grade' },
  { value: 'jabatan', label: 'Jabatan' },
  { value: 'penilaian_kinerja', label: 'Penilaian Kinerja' },
  { value: 'kpi', label: 'KPI' },
  { value: 'performance', label: 'Performance' },
  { value: 'promosi', label: 'Promosi' },
  { value: 'mutasi', label: 'Mutasi' },
];

const PERIOD_OPTIONS = [
  { value: 'tahunan', label: 'Tahunan' },
  { value: 'semester', label: 'Semester' },
  { value: 'kuartal', label: 'Kuartal' },
  { value: 'bulanan', label: 'Bulanan' },
];

const GRADE_OPTIONS = ['A', 'B', 'C', 'D', 'E'];

function KenaikanGajiSection({ can, setSnackbar }: {
  can: (p: string) => boolean; setSnackbar: (s: string | null) => void;
}) {
  const [rules, setRules] = useState<SalaryIncreaseRule[]>([]);
  const [positions, setPositions] = useState<{ id: number; nama: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterBased, setFilterBased] = useState('');
  const [filterMode, setFilterMode] = useState('');
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<SalaryIncreaseRule | null>(null);
  const [saving, setSaving] = useState(false);

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (search) params.search = search;
      if (filterBased) params.based_on = filterBased;
      if (filterMode) params.mode = filterMode;
      const res = await api.get('/salary-increase-settings', { params });
      setRules(res.data.data || []);
    } catch { setSnackbar('Gagal memuat data'); }
    finally { setLoading(false); }
  }, [search, filterBased, filterMode, setSnackbar]);

  useEffect(() => { fetch(); }, [fetch]);

  useEffect(() => {
    api.get('/positions/list').then(r => setPositions(r.data.data || [])).catch(() => {});
  }, []);

  const openAdd = () => { setEditing(null); setModal(true); };
  const openEdit = (r: SalaryIncreaseRule) => { setEditing(r); setModal(true); };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const fd = new FormData(form);
    const name = (fd.get('name') as string)?.trim();
    if (!name) { setSnackbar('Nama harus diisi'); return; }

    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        name,
        description: (fd.get('description') as string)?.trim() || null,
        based_on: fd.get('based_on') as string,
        increase_type: fd.get('increase_type') as string,
        mode: fd.get('mode') as string,
        value: parseFloat(fd.get('value') as string) || 0,
        min_value: (fd.get('min_value') as string) ? parseFloat(fd.get('min_value') as string) : null,
        max_value: (fd.get('max_value') as string) ? parseFloat(fd.get('max_value') as string) : null,
        period: fd.get('period') as string,
        condition_label: (fd.get('condition_label') as string)?.trim() || null,
        condition_operator: (fd.get('condition_operator') as string)?.trim() || null,
        condition_value: (fd.get('condition_value') as string)?.trim() || null,
        is_active: fd.get('is_active') === 'on',
        sort_order: parseInt(fd.get('sort_order') as string) || 0,
      };

      if (editing) {
        await api.put(`/salary-increase-settings/${editing.id}`, payload);
        setSnackbar('Setting diperbarui');
      } else {
        await api.post('/salary-increase-settings', payload);
        setSnackbar('Setting ditambahkan');
      }
      setModal(false);
      fetch();
    } catch { setSnackbar('Gagal menyimpan'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (r: SalaryIncreaseRule) => {
    if (!window.confirm(`Hapus rule "${r.name}"?`)) return;
    try { await api.delete(`/salary-increase-settings/${r.id}`); setSnackbar('Dihapus'); fetch(); }
    catch { setSnackbar('Gagal menghapus'); }
  };

  const handleToggle = async (r: SalaryIncreaseRule) => {
    try { await api.patch(`/salary-increase-settings/${r.id}/toggle-active`); fetch(); }
    catch { setSnackbar('Gagal mengubah status'); }
  };

  const countByMode = (mode: string) => rules.filter(r => r.mode === mode).length;
  const countByType = (type: string) => rules.filter(r => r.increase_type === type).length;

  const basedOnLabel = (v: string) => BASED_ON_OPTIONS.find(o => o.value === v)?.label || v;
  const periodLabel = (v: string) => PERIOD_OPTIONS.find(o => o.value === v)?.label || v;

  return (
    <div>
      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        .kenaikan-gaji { animation: fadeIn 0.3s ease; }
        .kenaikan-gaji .card { border: 1px solid #e8e8e8; box-shadow: 0 1px 4px rgba(0,0,0,0.04); border-radius: 10px; background: #fff; transition: box-shadow 0.2s; margin-bottom: 14px; }
        .kenaikan-gaji .card:hover { box-shadow: 0 2px 12px rgba(0,0,0,0.08); }
        .kenaikan-gaji .card-header { padding: 14px 18px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #f0f0f0; }
        .kenaikan-gaji .card-header h4 { margin: 0; font-size: 14px; font-weight: 600; color: #333; }
        .summary-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; margin-bottom: 14px; }
        .summary-card { background: #fff; border: 1px solid #e8e8e8; border-radius: 10px; padding: 14px 16px; box-shadow: 0 1px 4px rgba(0,0,0,0.04); transition: all 0.2s; }
        .summary-card:hover { box-shadow: 0 2px 12px rgba(0,0,0,0.08); transform: translateY(-1px); }
        .summary-card .label { font-size: 11px; color: #888; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px; }
        .summary-card .value { font-size: 20px; font-weight: 700; }
        .filter-bar { display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 14px; align-items: center; }
        .filter-bar input, .filter-bar select { padding: 8px 12px; border: 1px solid #d0d0d0; border-radius: 6px; font-size: 13px; outline: none; transition: border-color 0.2s; background: #fff; }
        .filter-bar input:focus, .filter-bar select:focus { border-color: #1E88E5; }
        table { width: 100%; border-collapse: collapse; font-size: 12px; }
        table th { background: #f8f9fa; text-align: left; padding: 10px 12px; font-weight: 600; color: #555; border-bottom: 2px solid #e8e8e8; white-space: nowrap; }
        table td { padding: 10px 12px; border-bottom: 1px solid #f0f0f0; vertical-align: middle; }
        table tr:hover td { background: #f8f9ff; }
        .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.4); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 16px; animation: fadeIn 0.2s ease; }
        .modal-content { background: #fff; border-radius: 12px; max-width: 680px; width: 100%; max-height: 90vh; overflow-y: auto; box-shadow: 0 8px 32px rgba(0,0,0,0.2); animation: fadeIn 0.25s ease; }
        .modal-header { padding: 18px 20px; border-bottom: 1px solid #e8e8e8; }
        .modal-header h3 { margin: 0; font-size: 16px; font-weight: 600; }
        .modal-body { padding: 18px 20px; }
        .modal-footer { padding: 14px 20px; display: flex; gap: 8px; justify-content: flex-end; border-top: 1px solid #e8e8e8; }
        .form-group { margin-bottom: 14px; }
        .form-group label { display: block; font-size: 12px; font-weight: 500; color: #555; margin-bottom: 4px; }
        .form-group input, .form-group select, .form-group textarea { width: 100%; padding: 8px 12px; border: 1px solid #d0d0d0; border-radius: 6px; font-size: 13px; outline: none; transition: border-color 0.2s; background: #fff; box-sizing: border-box; }
        .form-group input:focus, .form-group select:focus, .form-group textarea:focus { border-color: #1E88E5; }
        .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
        @media (max-width: 640px) { .form-row { grid-template-columns: 1fr; } .summary-cards { grid-template-columns: 1fr 1fr; } }
      `}</style>

      <div className="kenaikan-gaji">
        <div className="summary-cards">
          <div className="summary-card">
            <div className="label">Total Rule</div>
            <div className="value" style={{ color: '#1E88E5' }}>{rules.length}</div>
          </div>
          <div className="summary-card">
            <div className="label">Aktif</div>
            <div className="value" style={{ color: '#43A047' }}>{rules.filter(r => r.is_active).length}</div>
          </div>
          <div className="summary-card">
            <div className="label">Otomatis</div>
            <div className="value" style={{ color: '#FB8C00' }}>{countByMode('otomatis')}</div>
          </div>
          <div className="summary-card">
            <div className="label">Manual</div>
            <div className="value" style={{ color: '#7B1FA2' }}>{countByMode('manual')}</div>
          </div>
          <div className="summary-card">
            <div className="label">Persentase</div>
            <div className="value" style={{ color: '#E65100' }}>{countByType('persentase')}</div>
          </div>
          <div className="summary-card">
            <div className="label">Nominal</div>
            <div className="value" style={{ color: '#1565C0' }}>{countByType('nominal')}</div>
          </div>
        </div>

        <div className="filter-bar">
          <input placeholder="Cari rule..." value={search} onChange={e => setSearch(e.target.value)} style={{ flex: 1, minWidth: 160 }} />
          <select value={filterBased} onChange={e => setFilterBased(e.target.value)} style={{ width: 160 }}>
            <option value="">Semua Basis</option>
            {BASED_ON_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <select value={filterMode} onChange={e => setFilterMode(e.target.value)} style={{ width: 140 }}>
            <option value="">Semua Mode</option>
            <option value="otomatis">Otomatis</option>
            <option value="manual">Manual</option>
          </select>
          {can('canCrud') && (
            <button className="btn btn-primary btn-sm" onClick={openAdd}
              style={{ padding: '8px 18px', fontSize: 12, borderRadius: 6, border: 'none', background: '#1E88E5', color: '#fff', cursor: 'pointer', fontWeight: 500 }}>
              + Rule Baru
            </button>
          )}
        </div>

        <div className="card">
          <div className="card-header"><h4>Daftar Setting Kenaikan Gaji</h4></div>
          {loading ? (
            <div className="loading-wrap" style={{ padding: 32 }}><div className="spinner" /><p>Memuat...</p></div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table>
                <thead>
                  <tr>
                    <th style={{ width: 40 }}>No</th>
                    <th>Nama</th>
                    <th>Berdasarkan</th>
                    <th>Jenis</th>
                    <th>Nilai</th>
                    <th>Min - Maks</th>
                    <th>Periode</th>
                    <th>Kondisi</th>
                    <th>Mode</th>
                    <th>Status</th>
                    <th style={{ width: 120 }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {rules.map((r, idx) => (
                    <tr key={r.id} style={{ opacity: r.is_active ? 1 : 0.5 }}>
                      <td style={{ color: '#999' }}>{idx + 1}</td>
                      <td className="font-semibold">{r.name}</td>
                      <td><span className="badge" style={{ background: '#E3F2FD', color: '#1565C0', fontSize: 10, padding: '2px 8px', borderRadius: 4, fontWeight: 500 }}>{basedOnLabel(r.based_on)}</span></td>
                      <td>{r.increase_type === 'persentase' ? <span style={{ color: '#E65100', fontWeight: 600 }}>%</span> : <span style={{ color: '#1565C0', fontWeight: 600 }}>Rp</span>}</td>
                      <td style={{ fontWeight: 600 }}>{r.increase_type === 'persentase' ? `${r.value}%` : `Rp ${Intl.NumberFormat('id-ID').format(r.value)}`}</td>
                      <td style={{ fontSize: 11 }}>
                        {r.min_value != null ? (r.increase_type === 'persentase' ? `${r.min_value}%` : `Rp ${Intl.NumberFormat('id-ID').format(r.min_value)}`) : '-'}
                        {' - '}
                        {r.max_value != null ? (r.increase_type === 'persentase' ? `${r.max_value}%` : `Rp ${Intl.NumberFormat('id-ID').format(r.max_value)}`) : '-'}
                      </td>
                      <td style={{ fontSize: 11 }}>{periodLabel(r.period)}</td>
                      <td style={{ fontSize: 11 }}>{r.condition_label || '-'}</td>
                      <td>
                        <span className="badge" style={{
                          background: r.mode === 'otomatis' ? '#E8F5E9' : '#FFF3E0',
                          color: r.mode === 'otomatis' ? '#2E7D32' : '#E65100',
                          fontSize: 10, padding: '2px 8px', borderRadius: 4, fontWeight: 500,
                        }}>{r.mode === 'otomatis' ? 'Otomatis' : 'Manual'}</span>
                      </td>
                      <td>
                        <label className="toggle-switch" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }} onClick={() => can('canCrud') && handleToggle(r)}>
                          <div style={{ width: 32, height: 18, borderRadius: 9, background: r.is_active ? '#43A047' : '#ccc', position: 'relative', transition: 'background 0.2s' }}>
                            <div style={{ width: 14, height: 14, borderRadius: '50%', background: '#fff', position: 'absolute', top: 2, left: r.is_active ? 16 : 2, transition: 'left 0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.2)' }} />
                          </div>
                          <span style={{ fontSize: 11, color: r.is_active ? '#43A047' : '#999' }}>{r.is_active ? 'Aktif' : 'Nonaktif'}</span>
                        </label>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 4 }}>
                          {can('canCrud') && (
                            <button className="btn btn-outline btn-sm" onClick={() => openEdit(r)}
                              style={{ fontSize: 11, padding: '4px 10px', borderRadius: 4, border: '1px solid #d0d0d0', background: '#fff', cursor: 'pointer' }}>Edit</button>
                          )}
                          {can('canDelete') && (
                            <button className="btn btn-outline btn-sm" onClick={() => handleDelete(r)}
                              style={{ fontSize: 11, padding: '4px 10px', borderRadius: 4, border: '1px solid #d0d0d0', background: '#fff', cursor: 'pointer', color: '#E53935' }}>Hapus</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {rules.length === 0 && (
                    <tr><td colSpan={11} style={{ textAlign: 'center', padding: 24, color: '#999' }}>Belum ada rule kenaikan gaji</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {modal && (
        <div className="modal-overlay" onClick={() => setModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3>{editing ? 'Edit Rule Kenaikan Gaji' : 'Tambah Rule Kenaikan Gaji'}</h3></div>
            <form onSubmit={handleSave}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label>Nama Rule</label>
                    <input name="name" defaultValue={editing?.name || ''} placeholder="Nama rule" required />
                  </div>
                  <div className="form-group">
                    <label>Berdasarkan</label>
                    <select name="based_on" defaultValue={editing?.based_on || 'masa_kerja'}
                      onChange={e => {
                        const form = e.target.closest('form') as HTMLFormElement;
                        const condGroup = form.querySelector('.cond-group') as HTMLElement;
                        const refGroup = form.querySelector('.ref-group') as HTMLElement;
                        if (condGroup) condGroup.style.display = e.target.value === 'penilaian_kinerja' || e.target.value === 'kpi' || e.target.value === 'masa_kerja' ? '' : e.target.value === 'grade' || e.target.value === 'jabatan' ? '' : 'none';
                        if (refGroup) refGroup.style.display = e.target.value === 'grade' || e.target.value === 'jabatan' ? '' : 'none';
                      }}>
                      {BASED_ON_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label>Deskripsi</label>
                  <textarea name="description" defaultValue={editing?.description || ''} placeholder="Deskripsi (opsional)" rows={2} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Jenis Kenaikan</label>
                    <select name="increase_type" defaultValue={editing?.increase_type || 'persentase'}
                      onChange={e => {
                        const form = e.target.closest('form') as HTMLFormElement;
                        const valLabel = form?.querySelector('.val-label') as HTMLElement;
                        if (valLabel) valLabel.textContent = e.target.value === 'persentase' ? 'Nilai (%)' : 'Nilai (Rp)';
                      }}>
                      <option value="persentase">Persentase (%)</option>
                      <option value="nominal">Nominal (Rp)</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="val-label">{editing?.increase_type === 'nominal' ? 'Nilai (Rp)' : 'Nilai (%)'}</label>
                    <input name="value" type="number" defaultValue={editing?.value || 0} min={0} required />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Minimum</label>
                    <input name="min_value" type="number" defaultValue={editing?.min_value ?? ''} min={0} placeholder="Opsional" />
                  </div>
                  <div className="form-group">
                    <label>Maksimum</label>
                    <input name="max_value" type="number" defaultValue={editing?.max_value ?? ''} min={0} placeholder="Opsional" />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Periode</label>
                    <select name="period" defaultValue={editing?.period || 'tahunan'}>
                      {PERIOD_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Mode</label>
                    <select name="mode" defaultValue={editing?.mode || 'otomatis'}>
                      <option value="otomatis">Otomatis</option>
                      <option value="manual">Manual</option>
                    </select>
                  </div>
                </div>
                <div className="form-group cond-group" style={{ display: editing?.based_on && ['grade', 'jabatan', 'masa_kerja', 'penilaian_kinerja', 'kpi'].includes(editing.based_on) ? '' : 'none' }}>
                  <label>Kondisi</label>
                  <div className="form-row">
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label style={{ fontSize: 11 }}>Label (untuk display)</label>
                      <input name="condition_label" defaultValue={editing?.condition_label || ''} placeholder="Contoh: >= 5 Tahun" />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label style={{ fontSize: 11 }}>Nilai</label>
                      <input name="condition_value" defaultValue={editing?.condition_value || ''} placeholder="Contoh: 5" />
                    </div>
                  </div>
                </div>
                <div className="form-group ref-group" style={{ display: editing?.based_on === 'grade' || editing?.based_on === 'jabatan' ? '' : 'none' }}>
                  <label>Referensi</label>
                  {editing?.based_on === 'grade' || (!editing && false) ? (
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {GRADE_OPTIONS.map(g => (
                        <label key={g} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, cursor: 'pointer' }}>
                          <input type="radio" name="condition_value" value={g} defaultChecked={editing?.condition_value === g} /> {g}
                        </label>
                      ))}
                    </div>
                  ) : (
                    <select name="reference_id" defaultValue={editing?.reference_id || ''}>
                      <option value="">Pilih Jabatan</option>
                      {positions.map(p => <option key={p.id} value={p.id}>{p.nama}</option>)}
                    </select>
                  )}
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Urutan</label>
                    <input name="sort_order" type="number" defaultValue={editing?.sort_order || 0} min={0} />
                  </div>
                  <div className="form-group">
                    <label><input type="checkbox" name="is_active" defaultChecked={editing ? editing.is_active : true} style={{ width: 'auto', marginRight: 6 }} /> Aktif</label>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setModal(false)}
                  style={{ padding: '8px 18px', borderRadius: 6, border: '1px solid #d0d0d0', background: '#fff', cursor: 'pointer', fontSize: 13 }}>Batal</button>
                <button type="submit" disabled={saving}
                  style={{ padding: '8px 18px', borderRadius: 6, border: 'none', background: saving ? '#90CAF9' : '#1E88E5', color: '#fff', cursor: 'pointer', fontSize: 13, fontWeight: 500 }}>
                  {saving ? 'Menyimpan...' : 'Simpan Rule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/* ===================================================================
   7. HISTORI GAJI
   =================================================================== */
function HistoriGajiSection({ employees, can, setSnackbar }: {
  employees: EmployeeItem[]; can: (p: string) => boolean; setSnackbar: (s: string | null) => void;
}) {
  const [search, setSearch] = useState('');
  const [selectedEmp, setSelectedEmp] = useState<number | null>(null);
  const [riwayat, setRiwayat] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState<Record<string, any>>({});
  const [saving, setSaving] = useState(false);

  const filtered = employees.filter(e =>
    !search || (e.user?.name || '').toLowerCase().includes(search.toLowerCase()) ||
    e.nik.toLowerCase().includes(search.toLowerCase())
  );

  const loadRiwayat = async (empId: number) => {
    setSelectedEmp(empId);
    setLoading(true);
    try {
      const res = await api.get(`/employees/${empId}/riwayat/gaji`);
      setRiwayat(res.data.data || []);
    } catch { setRiwayat([]); }
    finally { setLoading(false); }
  };

  const selectedName = employees.find(e => e.id === selectedEmp)?.user?.name || '';

  const openAdd = () => {
    setEditing(null);
    setForm({ gaji_pokok: '', gaji_lama: '', alasan: '', sk_number: '', tanggal_mulai: '', notes: '', lampiran: '' });
    setModal(true);
  };

  const openEdit = (item: any) => {
    setEditing(item);
    setForm({
      gaji_pokok: item.gaji_pokok ?? '',
      gaji_lama: item.gaji_lama ?? '',
      alasan: item.alasan ?? '',
      sk_number: item.sk_number ?? '',
      tanggal_mulai: item.tanggal_mulai ?? '',
      notes: item.notes ?? '',
      lampiran: '',
    });
    setModal(true);
  };

  const handleSave = async () => {
    if (!selectedEmp) return;
    setSaving(true);
    try {
      const payload: Record<string, any> = {};
      if (form.gaji_pokok !== '') payload.gaji_pokok = Number(form.gaji_pokok);
      if (form.gaji_lama !== '') payload.gaji_lama = Number(form.gaji_lama);
      if (form.alasan) payload.alasan = form.alasan;
      if (form.sk_number) payload.sk_number = form.sk_number;
      if (form.tanggal_mulai) payload.tanggal_mulai = form.tanggal_mulai;
      if (form.notes) payload.notes = form.notes;

      if (editing) {
        await api.put(`/employees/${selectedEmp}/riwayat/gaji/${editing.id}`, payload);
        setSnackbar('Histori gaji diperbarui');
      } else {
        await api.post(`/employees/${selectedEmp}/riwayat/gaji`, payload);
        setSnackbar('Histori gaji ditambahkan');
      }
      setModal(false);
      loadRiwayat(selectedEmp);
    } catch (e: any) {
      setSnackbar(e?.response?.data?.message || 'Gagal menyimpan');
    } finally { setSaving(false); }
  };

  const handleDelete = async (item: any) => {
    if (!window.confirm(`Hapus histori gaji ini?`)) return;
    try {
      await api.delete(`/employees/${selectedEmp}/riwayat/gaji/${item.id}`);
      setSnackbar('Histori gaji dihapus');
      loadRiwayat(selectedEmp!);
    } catch { setSnackbar('Gagal menghapus'); }
  };

  return (
    <div className="setting-pegawai-layout">
      <div className="card setting-pegawai-list" style={{ border: '1px solid #e8e8e8' }}>
        <div className="card-header" style={{ padding: '10px 14px' }}><h4 style={{ margin: 0, fontSize: 14 }}>Pilih Pegawai</h4></div>
        <div style={{ padding: '0 12px 8px' }}>
          <input className="form-input" placeholder="Cari NIK, nama..." value={search}
            onChange={e => setSearch(e.target.value)} style={{ fontSize: 13 }} />
        </div>
        <div className="setting-pegawai-list-body">
          {filtered.length === 0 ? (
            <div style={{ padding: 24, textAlign: 'center', color: 'var(--gray-500)', fontSize: 13 }}>Tidak ada pegawai</div>
          ) : filtered.map(emp => (
            <div key={emp.id}
              className={`setting-pegawai-item ${selectedEmp === emp.id ? 'active' : ''}`}
              onClick={() => loadRiwayat(emp.id)}
              style={{ transition: 'all 0.15s', cursor: 'pointer', padding: '10px 14px' }}>
              <div className="setting-pegawai-item-name">{emp.user?.name || '-'}</div>
              <div className="setting-pegawai-item-info">
                <span className="font-mono">{emp.nik}</span>
                <span style={{ fontSize: 11, color: 'var(--gray-500)' }}>
                  {typeof emp.position === 'object' ? (emp.position as PositionOption).nama : emp.position || '-'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="card setting-pegawai-form" style={{ border: '1px solid #e8e8e8' }}>
        {!selectedEmp ? (
          <div style={{ padding: 48, textAlign: 'center', color: 'var(--gray-500)' }}>
            <h4 style={{ margin: '0 0 8px', fontSize: 15 }}>Pilih Pegawai</h4>
            <p style={{ fontSize: 13, margin: 0 }}>Pilih pegawai untuk melihat histori gaji</p>
          </div>
        ) : loading ? (
          <div className="loading-wrap" style={{ padding: 48 }}><div className="spinner" /><p>Memuat histori...</p></div>
        ) : (
          <>
            <div className="card-header" style={{ padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h4 style={{ margin: 0, fontSize: 14 }}>Histori Gaji: {selectedName}</h4>
              {can('canCrud') && <button className="btn btn-primary btn-sm" onClick={openAdd}>+ Tambah Histori</button>}
            </div>
            {riwayat.length === 0 ? (
              <div style={{ padding: 48, textAlign: 'center', color: 'var(--gray-500)' }}>
                <h4 style={{ margin: '0 0 8px', fontSize: 15 }}>Belum ada histori</h4>
                <p style={{ fontSize: 13, margin: 0 }}>Belum ada perubahan gaji untuk pegawai ini</p>
              </div>
            ) : (
            <div className="table-wrap" style={{ overflowX: 'auto' }}>
              <table className="employee-table" style={{ fontSize: 12, minWidth: 1000 }}>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Gaji Lama</th>
                    <th>Gaji Baru</th>
                    <th>Selisih</th>
                    <th>Alasan</th>
                    <th>No SK</th>
                    <th>Tgl Berlaku</th>
                    <th>User Pengubah</th>
                    <th>Lampiran</th>
                    <th>Status</th>
                    {can('canCrud') && <th>Aksi</th>}
                  </tr>
                </thead>
                <tbody>
                  {riwayat.map((r: any, i: number) => (
                    <tr key={r.id || i} style={{ transition: 'background 0.15s' }}
                      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#f8f9ff'}
                      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = ''}>
                      <td>{i + 1}</td>
                      <td>Rp{formatCurrency(r.gaji_lama || 0)}</td>
                      <td className="font-semibold">Rp{formatCurrency(r.gaji_pokok || 0)}</td>
                      <td style={{ color: '#43A047', fontWeight: 600 }}>+Rp{formatCurrency(Math.abs((r.gaji_pokok || 0) - (r.gaji_lama || 0)))}</td>
                      <td style={{ fontSize: 11 }}>{r.alasan || r.notes || '-'}</td>
                      <td>{r.sk_number || '-'}</td>
                      <td>{r.tanggal_mulai || '-'}</td>
                      <td style={{ fontSize: 11 }}>{r.creator?.name || 'Sistem'}</td>
                      <td>{r.lampiran ? <a href={r.lampiran} target="_blank" rel="noopener noreferrer" style={{ color: '#1565C0', textDecoration: 'underline', fontSize: 11 }}>Lihat</a> : '-'}</td>
                      <td><span className="badge" style={{
                        background: r.approved ? '#E8F5E9' : r.verified ? '#E3F2FD' : '#FFF3E0',
                        color: r.approved ? '#2E7D32' : r.verified ? '#1565C0' : '#E65100',
                        fontSize: 11
                      }}>
                        {r.approved ? 'Disetujui' : r.verified ? 'Terverifikasi' : 'Draft'}
                      </span></td>
                      {can('canCrud') && (
                        <td>
                          <div className="flex gap-1">
                            <button className="btn btn-outline btn-sm" style={{ fontSize: 11, padding: '2px 8px' }} onClick={() => openEdit(r)}>Edit</button>
                            <button className="btn btn-outline btn-sm" style={{ fontSize: 11, padding: '2px 8px', color: '#d32f2f' }} onClick={() => handleDelete(r)}>Hapus</button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            )}
          </>
        )}
      </div>

      {modal && (
        <div className="modal-overlay" onClick={() => setModal(false)} style={{ animation: 'fadeIn 0.15s ease' }}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 540, animation: 'slideUp 0.2s ease', borderRadius: 12, overflow: 'hidden' }}>
            <div className="modal-header" style={{ padding: '18px 24px', borderBottom: '1px solid #eef0f4', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: '#1a1a2e' }}>{editing ? 'Edit Histori Gaji' : 'Tambah Histori Gaji'}</h3>
              <button onClick={() => setModal(false)} style={{ background: 'none', border: 'none', fontSize: 20, color: '#999', cursor: 'pointer', lineHeight: 1, padding: '0 4px' }}>&times;</button>
            </div>
            <div className="modal-body" style={{ padding: '20px 24px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px 16px' }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: '#555', marginBottom: 4 }}>Gaji Baru</label>
                  <input type="number" value={form.gaji_pokok} onChange={e => setForm(p => ({ ...p, gaji_pokok: e.target.value }))}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #d0d5dd', fontSize: 13, outline: 'none', transition: 'border-color 0.2s', boxSizing: 'border-box' }}
                    onFocus={e => e.target.style.borderColor = '#1E88E5'} onBlur={e => e.target.style.borderColor = '#d0d5dd'}
                    placeholder="0" />
                  <span style={{ fontSize: 10, color: '#aaa', marginTop: 2, display: 'block' }}>dalam Rupiah (Rp)</span>
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: '#555', marginBottom: 4 }}>Gaji Lama</label>
                  <input type="number" value={form.gaji_lama} onChange={e => setForm(p => ({ ...p, gaji_lama: e.target.value }))}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #d0d5dd', fontSize: 13, outline: 'none', transition: 'border-color 0.2s', boxSizing: 'border-box' }}
                    onFocus={e => e.target.style.borderColor = '#1E88E5'} onBlur={e => e.target.style.borderColor = '#d0d5dd'}
                    placeholder="0" />
                  <span style={{ fontSize: 10, color: '#aaa', marginTop: 2, display: 'block' }}>dalam Rupiah (Rp)</span>
                </div>
              </div>
              <div className="form-group" style={{ marginTop: 12, marginBottom: 0 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: '#555', marginBottom: 4 }}>Alasan Perubahan</label>
                <textarea rows={2} value={form.alasan} onChange={e => setForm(p => ({ ...p, alasan: e.target.value }))}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #d0d5dd', fontSize: 13, outline: 'none', transition: 'border-color 0.2s', resize: 'vertical', boxSizing: 'border-box', fontFamily: 'inherit' }}
                  onFocus={e => e.target.style.borderColor = '#1E88E5'} onBlur={e => e.target.style.borderColor = '#d0d5dd'}
                  placeholder="Contoh: Kenaikan grade, promosi jabatan, dsb." />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px 16px', marginTop: 12 }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: '#555', marginBottom: 4 }}>Nomor SK</label>
                  <input value={form.sk_number} onChange={e => setForm(p => ({ ...p, sk_number: e.target.value }))}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #d0d5dd', fontSize: 13, outline: 'none', transition: 'border-color 0.2s', boxSizing: 'border-box' }}
                    onFocus={e => e.target.style.borderColor = '#1E88E5'} onBlur={e => e.target.style.borderColor = '#d0d5dd'}
                    placeholder="Nomor surat keputusan" />
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: '#555', marginBottom: 4 }}>Tanggal Berlaku</label>
                  <input type="date" value={form.tanggal_mulai} onChange={e => setForm(p => ({ ...p, tanggal_mulai: e.target.value }))}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #d0d5dd', fontSize: 13, outline: 'none', transition: 'border-color 0.2s', boxSizing: 'border-box', colorScheme: 'light' }}
                    onFocus={e => e.target.style.borderColor = '#1E88E5'} onBlur={e => e.target.style.borderColor = '#d0d5dd'} />
                </div>
              </div>
              <div className="form-group" style={{ marginTop: 12, marginBottom: 0 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: '#555', marginBottom: 4 }}>Catatan Tambahan</label>
                <textarea rows={2} value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #d0d5dd', fontSize: 13, outline: 'none', transition: 'border-color 0.2s', resize: 'vertical', boxSizing: 'border-box', fontFamily: 'inherit' }}
                  onFocus={e => e.target.style.borderColor = '#1E88E5'} onBlur={e => e.target.style.borderColor = '#d0d5dd'}
                  placeholder="Catatan internal (opsional)" />
              </div>
            </div>
            <div className="modal-footer" style={{ padding: '16px 24px', display: 'flex', gap: 8, justifyContent: 'flex-end', borderTop: '1px solid #eef0f4', background: '#fafbfc' }}>
              <button onClick={() => setModal(false)}
                style={{ padding: '9px 20px', borderRadius: 8, border: '1px solid #d0d5dd', background: '#fff', color: '#333', cursor: 'pointer', fontSize: 13, fontWeight: 500, transition: 'all 0.15s' }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#f5f5f5'} onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = '#fff'}>
                Batal
              </button>
              <button onClick={handleSave} disabled={saving}
                style={{ padding: '9px 20px', borderRadius: 8, border: 'none', background: saving ? '#90CAF9' : '#1E88E5', color: '#fff', cursor: saving ? 'not-allowed' : 'pointer', fontSize: 13, fontWeight: 500, transition: 'all 0.15s' }}
                onMouseEnter={e => { if (!saving) (e.currentTarget as HTMLElement).style.background = '#1976D2'; }} onMouseLeave={e => { if (!saving) (e.currentTarget as HTMLElement).style.background = '#1E88E5'; }}>
                {saving ? 'Menyimpan...' : 'Simpan Histori'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ===================================================================
   8. SIMULASI PAYROLL
   =================================================================== */
function SimulasiSection({ employees, can, setSnackbar }: {
  employees: EmployeeItem[]; can: (p: string) => boolean; setSnackbar: (s: string | null) => void;
}) {
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [calc, setCalc] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const filtered = employees.filter(e =>
    !search || (e.user?.name || '').toLowerCase().includes(search.toLowerCase()) ||
    e.nik.toLowerCase().includes(search.toLowerCase())
  );

  const loadSimulasi = async (empId: number) => {
    setSelectedId(empId);
    setLoading(true);
    try { const res = await api.get(`/employees/${empId}/calculate-salary`); setCalc(res.data.data); }
    catch { setCalc(null); }
    finally { setLoading(false); }
  };

  const emp = employees.find(e => e.id === selectedId);

  const toggleExpand = (key: string) => setExpanded(p => ({ ...p, [key]: !p[key] }));

  const tunjFields = [
    { key: 'tunj_fungsional', label: 'Fungsional' },
    { key: 'tunj_komunikasi', label: 'Komunikasi' },
    { key: 'tunj_struktural', label: 'Struktural' },
    { key: 'tunj_jobdesc', label: 'Job Desc' },
    { key: 'tunj_kendaraan', label: 'Kendaraan' },
    { key: 'tunj_pendidikan', label: 'J. Pendidikan' },
    { key: 'tunj_masakerja', label: 'Masa Kerja' },
    { key: 'tunj_insentif', label: 'Insentif' },
    { key: 'tunj_makan', label: 'Makan' },
    { key: 'tunj_pph', label: 'PPH' },
    { key: 'tunj_jamsostek', label: 'Jamsostek' },
  ];

  return (
    <div className="setting-pegawai-layout">
      <div className="card setting-pegawai-list" style={{ border: '1px solid #e8e8e8' }}>
        <div className="card-header" style={{ padding: '10px 14px' }}><h4 style={{ margin: 0, fontSize: 14 }}>Pilih Pegawai</h4></div>
        <div style={{ padding: '0 12px 8px' }}>
          <input className="form-input" placeholder="Cari NIK, nama..." value={search}
            onChange={e => setSearch(e.target.value)} style={{ fontSize: 13 }} />
        </div>
        <div className="setting-pegawai-list-body">
          {filtered.length === 0 ? (
            <div style={{ padding: 24, textAlign: 'center', color: 'var(--gray-500)', fontSize: 13 }}>Tidak ada pegawai</div>
          ) : filtered.map(emp => (
            <div key={emp.id}
              className={`setting-pegawai-item ${selectedId === emp.id ? 'active' : ''}`}
              onClick={() => loadSimulasi(emp.id)}
              style={{ transition: 'all 0.15s', cursor: 'pointer', padding: '10px 14px' }}>
              <div className="setting-pegawai-item-name">{emp.user?.name || '-'}</div>
              <div className="setting-pegawai-item-info">
                <span className="font-mono">{emp.nik}</span>
                <span style={{ fontSize: 11, color: 'var(--gray-500)' }}>
                  {typeof emp.position === 'object' ? (emp.position as PositionOption).nama : emp.position || '-'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="card setting-pegawai-form" style={{ border: '1px solid #e8e8e8' }}>
        {!selectedId ? (
          <div style={{ padding: 48, textAlign: 'center', color: 'var(--gray-500)' }}>
            <h4 style={{ margin: '0 0 8px', fontSize: 15 }}>Simulasi Payroll</h4>
            <p style={{ fontSize: 13, margin: 0 }}>Pilih pegawai untuk simulasi perhitungan gaji</p>
          </div>
        ) : loading ? (
          <div className="loading-wrap" style={{ padding: 48 }}><div className="spinner" /><p>Menghitung...</p></div>
        ) : calc ? (
          <div style={{ padding: 16, fontSize: 13 }}>
            {/* Employee Info */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16, padding: '12px 16px', background: '#f8f9ff', borderRadius: 10, border: '1px solid #e8ecf1', flexWrap: 'wrap' }}>
              <div style={{ minWidth: 140, flex: 1 }}><span style={{ color: '#888', fontSize: 11 }}>NIK</span><br /><span style={{ fontWeight: 500 }}>{emp?.nik || '-'}</span></div>
              <div style={{ minWidth: 140, flex: 1 }}><span style={{ color: '#888', fontSize: 11 }}>Jabatan</span><br /><span style={{ fontWeight: 500 }}>{typeof emp?.position === 'object' ? (emp.position as PositionOption).nama : emp?.position || '-'}</span></div>
              <div style={{ minWidth: 100, flex: 1 }}><span style={{ color: '#888', fontSize: 11 }}>Grade</span><br /><span style={{ fontWeight: 500 }}>{calc.grade_code || '-'}</span></div>
              <div style={{ minWidth: 100, flex: 1 }}><span style={{ color: '#888', fontSize: 11 }}>Masa Kerja</span><br /><span style={{ fontWeight: 500 }}>{calc.tahun_kerja || 0} tahun</span></div>
            </div>

            {/* Summary Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(160px,1fr))', gap: 10, marginBottom: 16 }}>
              {[
                { label: 'Gaji Pokok', value: calc.gaji_pokok || 0, border: '#1565C0', bg: '#f0f4ff' },
                { label: 'Total Tunjangan', value: calc.total || 0, border: '#2E7D32', bg: '#f0faf0' },
                { label: 'PPh21/bln', value: calc.pph_perbulan || 0, border: '#7B1FA2', bg: '#f8f0fc' },
                { label: 'BPJS Pegawai', value: calc.bpjs_pegawai || 0, border: '#00838F', bg: '#f0f9fa' },
                { label: 'THR + Bonus', value: (calc.thr?.monthly || 0) + (calc.bonus?.total || 0), border: '#E65100', bg: '#fff8f0' },
                { label: 'Total Potongan', value: (calc.total_potongan || 0) + (calc.pph_perbulan || 0), border: '#d32f2f', bg: '#fff5f5' },
              ].map(card => (
                <div key={card.label} style={{ border: `1px solid ${card.border}20`, borderRadius: 10, padding: '10px 12px', background: card.bg, transition: 'transform 0.15s, box-shadow 0.15s' }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = 'translateY(-1px)'; (e.currentTarget as HTMLElement).style.boxShadow = '0 2px 8px rgba(0,0,0,0.06)'; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = ''; (e.currentTarget as HTMLElement).style.boxShadow = ''; }}>
                  <div style={{ fontSize: 11, color: '#666', marginBottom: 4 }}>{card.label}</div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: '#1a1a2e' }}>Rp{formatCurrency(card.value)}</div>
                </div>
              ))}
            </div>

            {/* Take Home Pay - Highlighted */}
            {calc.take_home_pay !== undefined && (
              <div style={{ border: '2px solid #1a1a2e', borderRadius: 12, padding: '14px 18px', background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)', marginBottom: 16, textAlign: 'center', transition: 'transform 0.15s, box-shadow 0.15s' }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = 'translateY(-1px)'; (e.currentTarget as HTMLElement).style.boxShadow = '0 4px 16px rgba(26,26,46,0.2)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = ''; (e.currentTarget as HTMLElement).style.boxShadow = ''; }}>
                <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)', marginBottom: 6, letterSpacing: 1, textTransform: 'uppercase' }}>Take Home Pay</div>
                <div style={{ fontSize: 28, fontWeight: 800, color: '#fff', letterSpacing: 1 }}>Rp{formatCurrency(calc.take_home_pay)}</div>
                <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)', marginTop: 4 }}>
                  Pendapatan Rp{formatCurrency(calc.total_pendapatan || calc.total || 0)} - Potongan Rp{formatCurrency((calc.total_potongan || 0) + (calc.pph_perbulan || 0))}
                </div>
              </div>
            )}

            {/* Expandable: Rincian Tunjangan */}
            <div style={{ border: '1px solid #e8ecf1', borderRadius: 10, marginBottom: 8, overflow: 'hidden' }}>
              <div onClick={() => toggleExpand('tunjangan')} style={{ padding: '10px 14px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', userSelect: 'none', transition: 'background 0.15s' }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#f8f9ff'}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = ''}>
                <span style={{ fontWeight: 600, fontSize: 13, color: '#2E7D32' }}>Rincian Tunjangan</span>
                <span style={{ fontSize: 14, color: '#888', transition: 'transform 0.2s', transform: expanded.tunjangan ? 'rotate(90deg)' : '' }}>{'>'}</span>
              </div>
              {expanded.tunjangan && (
                <div style={{ padding: '4px 14px 12px', display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(180px,1fr))', gap: 4 }}>
                  {tunjFields.map(f => (
                    <div key={f.key} style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 8px', background: '#f9f9f9', borderRadius: 6, fontSize: 12 }}>
                      <span style={{ color: '#555' }}>{f.label}</span>
                      <span style={{ fontWeight: 600 }}>Rp{formatCurrency(Number(calc[f.key]) || 0)}</span>
                    </div>
                  ))}
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 8px', background: '#e8f5e9', borderRadius: 6, fontSize: 12, fontWeight: 600 }}>
                    <span>Total Tunjangan</span>
                    <span>Rp{formatCurrency(calc.total || 0)}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Expandable: Rincian Pajak PPh21 */}
            <div style={{ border: '1px solid #e8ecf1', borderRadius: 10, marginBottom: 8, overflow: 'hidden' }}>
              <div onClick={() => toggleExpand('pajak')} style={{ padding: '10px 14px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', userSelect: 'none', transition: 'background 0.15s' }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#f8f9ff'}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = ''}>
                <span style={{ fontWeight: 600, fontSize: 13, color: '#7B1FA2' }}>Rincian Pajak PPh21</span>
                <span style={{ fontSize: 14, color: '#888', transition: 'transform 0.2s', transform: expanded.pajak ? 'rotate(90deg)' : '' }}>{'>'}</span>
              </div>
              {expanded.pajak && (
                <div style={{ padding: '4px 14px 12px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(200px,1fr))', gap: 4, fontSize: 12 }}>
                    {[
                      { label: 'Penghasilan Netto/thn', value: calc.penghasilan_netto_setahun },
                      { label: 'PTKP', value: calc.ptkp },
                      { label: 'PKP', value: calc.pkp },
                      { label: 'PPh Lapisan 1 (5%)', value: calc.pph_lapisan_1 },
                      { label: 'PPh Lapisan 2 (15%)', value: calc.pph_lapisan_2 },
                      { label: 'PPh Lapisan 3 (25%)', value: calc.pph_lapisan_3 },
                      { label: 'PPh Lapisan 4 (30%)', value: calc.pph_lapisan_4 },
                      { label: 'PPh Lapisan 5 (35%)', value: calc.pph_lapisan_5 },
                      { label: 'Total PPh Terutang/thn', value: calc.total_pph_terutang },
                    ].map(item => (
                      <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 8px', background: '#f9f9f9', borderRadius: 6 }}>
                        <span style={{ color: '#555' }}>{item.label}</span>
                        <span style={{ fontWeight: 600 }}>Rp{formatCurrency(Number(item.value) || 0)}</span>
                      </div>
                    ))}
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 8px', background: '#f3e5f5', borderRadius: 6, fontWeight: 600 }}>
                      <span>PPh Per Bulan</span>
                      <span>Rp{formatCurrency(calc.pph_perbulan || 0)}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Expandable: Rincian BPJS */}
            <div style={{ border: '1px solid #e8ecf1', borderRadius: 10, marginBottom: 8, overflow: 'hidden' }}>
              <div onClick={() => toggleExpand('bpjs')} style={{ padding: '10px 14px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', userSelect: 'none', transition: 'background 0.15s' }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#f8f9ff'}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = ''}>
                <span style={{ fontWeight: 600, fontSize: 13, color: '#00838F' }}>Rincian BPJS</span>
                <span style={{ fontSize: 14, color: '#888', transition: 'transform 0.2s', transform: expanded.bpjs ? 'rotate(90deg)' : '' }}>{'>'}</span>
              </div>
              {expanded.bpjs && calc.bpjs && (
                <div style={{ padding: '4px 14px 12px' }}>
                  <div style={{ fontSize: 11, color: '#888', marginBottom: 6 }}>Upah BPJS: Rp{formatCurrency(calc.bpjs.upah_sebulan || 0)}</div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(200px,1fr))', gap: 4, fontSize: 12 }}>
                    <div style={{ gridColumn: '1 / -1', fontSize: 11, fontWeight: 600, color: '#00838F', padding: '2px 0' }}>Ditanggung Perusahaan</div>
                    {[
                      { label: 'JHT (3.7%)', value: calc.bpjs.jht_perusahaan },
                      { label: 'JKK + JKM (0.54%)', value: calc.bpjs.jkk_jkm_perusahaan },
                      { label: 'JP (2%)', value: calc.bpjs.jp_perusahaan },
                      { label: 'JPK / Kesehatan (5%)', value: calc.bpjs.jpk_perusahaan },
                    ].map(item => (
                      <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 8px', background: '#f0f9fa', borderRadius: 6 }}>
                        <span style={{ color: '#555' }}>{item.label}</span>
                        <span style={{ fontWeight: 600 }}>Rp{formatCurrency(Number(item.value) || 0)}</span>
                      </div>
                    ))}
                    <div style={{ gridColumn: '1 / -1', fontSize: 11, fontWeight: 600, color: '#d32f2f', padding: '4px 0 2px' }}>Ditanggung Pegawai</div>
                    {[
                      { label: 'JHT (2%)', value: calc.bpjs.jht_pegawai },
                      { label: 'JP (1%)', value: calc.bpjs.jp_pegawai },
                    ].map(item => (
                      <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 8px', background: '#fff5f5', borderRadius: 6 }}>
                        <span style={{ color: '#555' }}>{item.label}</span>
                        <span style={{ fontWeight: 600 }}>Rp{formatCurrency(Number(item.value) || 0)}</span>
                      </div>
                    ))}
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 8px', background: '#e0f2f1', borderRadius: 6, fontWeight: 600 }}>
                      <span>Total Iuran Pegawai</span>
                      <span>Rp{formatCurrency(calc.bpjs_pegawai || 0)}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Expandable: Rincian Potongan */}
            <div style={{ border: '1px solid #e8ecf1', borderRadius: 10, marginBottom: 8, overflow: 'hidden' }}>
              <div onClick={() => toggleExpand('potongan')} style={{ padding: '10px 14px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', userSelect: 'none', transition: 'background 0.15s' }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#f8f9ff'}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = ''}>
                <span style={{ fontWeight: 600, fontSize: 13, color: '#d32f2f' }}>Rincian Potongan</span>
                <span style={{ fontSize: 14, color: '#888', transition: 'transform 0.2s', transform: expanded.potongan ? 'rotate(90deg)' : '' }}>{'>'}</span>
              </div>
              {expanded.potongan && (
                <div style={{ padding: '4px 14px 12px', display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(200px,1fr))', gap: 4, fontSize: 12 }}>
                  {[
                    { label: 'Pot. Angsuran', value: calc.pot_angsuran },
                    { label: 'Pot. PPh', value: calc.pot_pph },
                    { label: 'Pot. BPJS', value: calc.pot_bpjs },
                    { label: 'BPJS Pegawai', value: calc.bpjs_pegawai },
                    { label: 'PPh21 / Bulan', value: calc.pph_perbulan },
                  ].map(item => (
                    <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 8px', background: '#f9f9f9', borderRadius: 6 }}>
                      <span style={{ color: '#555' }}>{item.label}</span>
                      <span style={{ fontWeight: 600 }}>Rp{formatCurrency(Number(item.value) || 0)}</span>
                    </div>
                  ))}
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 8px', background: '#ffebee', borderRadius: 6, fontWeight: 600 }}>
                    <span>Total Potongan</span>
                    <span>Rp{formatCurrency((calc.total_potongan || 0) + (calc.pph_perbulan || 0))}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div style={{ padding: 48, textAlign: 'center', color: 'var(--gray-500)' }}><p style={{ fontSize: 13 }}>Gagal memuat data</p></div>
        )}
      </div>
    </div>
  );
}

/* ===================================================================
   9. MAPPING GRADE KE JABATAN
   =================================================================== */
interface MappingItem {
  id: number;
  position_id: number;
  grade_code: string;
  is_active: boolean;
  position?: PositionOption;
}

function MappingGradeSection({ positions, can, setSnackbar }: {
  positions: PositionOption[]; can: (p: string) => boolean; setSnackbar: (s: string | null) => void;
}) {
  const [mappings, setMappings] = useState<MappingItem[]>([]);
  const [grades, setGrades] = useState<GradeScale[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<MappingItem | null>(null);
  const [form, setForm] = useState<Record<string, string | boolean | number | null>>({});
  const [saving, setSaving] = useState(false);

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const [resMap, resGrade] = await Promise.all([
        api.get('/mapping-grade-jabatan'),
        api.get('/grade-refs/scale'),
      ]);
      setMappings(resMap.data.data || []);
      setGrades(resGrade.data.data || []);
    } catch { setSnackbar('Gagal memuat data'); }
    finally { setLoading(false); }
  }, [setSnackbar]);

  useEffect(() => { fetch(); }, [fetch]);

  const posMap = positions.filter(p => p.is_active !== false).map(p => {
    const gs = mappings.filter(m => m.position_id === p.id && m.is_active).map(m => m.grade_code);
    return { position: p, grades: [...new Set(gs)] };
  });
  const filtered = posMap.filter(g =>
    !search || g.position.nama.toLowerCase().includes(search.toLowerCase()) ||
    g.grades.some(c => c.toLowerCase().includes(search.toLowerCase()))
  );

  const totalMappings = mappings.length;
  const activeMappings = mappings.filter(m => m.is_active).length;
  const positionsWithGrade = posMap.filter(g => g.grades.length > 0).length;

  const openAdd = () => {
    setEditing(null);
    setForm({ position_id: '', grade_code: '', is_active: true });
    setModal(true);
  };

  const openEdit = (item: MappingItem) => {
    setEditing(item);
    setForm({ position_id: item.position_id, grade_code: item.grade_code, is_active: item.is_active });
    setModal(true);
  };

  const handleSave = async () => {
    if (!form.position_id || !form.grade_code) { setSnackbar('Pilih jabatan dan grade'); return; }
    setSaving(true);
    try {
      const payload = { position_id: Number(form.position_id), grade_code: form.grade_code, is_active: true };
      if (editing) { await api.put(`/mapping-grade-jabatan/${editing.id}`, payload); setSnackbar('Mapping diperbarui'); }
      else { await api.post('/mapping-grade-jabatan', payload); setSnackbar('Mapping ditambahkan'); }
      setModal(false); fetch();
    } catch (e: any) { setSnackbar(e?.response?.data?.message || 'Gagal menyimpan'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (item: MappingItem) => {
    if (!window.confirm(`Hapus mapping grade ${item.grade_code} dari jabatan ini?`)) return;
    try { await api.delete(`/mapping-grade-jabatan/${item.id}`); setSnackbar('Mapping dihapus'); fetch(); }
    catch { setSnackbar('Gagal menghapus'); }
  };

  const totalGradesPerPosition = (pos: any) => mappings.filter(m => m.position_id === pos.position.id).length;

  return (
    <div style={{ padding: 0 }}>
      {/* Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(150px,1fr))', gap: 8, marginBottom: 12 }}>
        {[
          { label: 'Total Mapping', value: totalMappings, bg: '#E3F2FD', color: '#1565C0' },
          { label: 'Mapping Aktif', value: activeMappings, bg: '#E8F5E9', color: '#2E7D32' },
          { label: 'Jabatan Terisi', value: `${positionsWithGrade}/${posMap.length}`, bg: '#FFF3E0', color: '#E65100' },
        ].map(c => (
          <div key={c.label} style={{ background: c.bg, borderRadius: 10, padding: '10px 14px', transition: 'transform 0.15s, box-shadow 0.15s' }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = 'translateY(-1px)'; (e.currentTarget as HTMLElement).style.boxShadow = '0 2px 8px rgba(0,0,0,0.06)'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = ''; (e.currentTarget as HTMLElement).style.boxShadow = ''; }}>
            <div style={{ fontSize: 11, color: '#666', marginBottom: 2 }}>{c.label}</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: c.color }}>{c.value}</div>
          </div>
        ))}
      </div>

      {/* Search + Add */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 10, alignItems: 'center' }}>
        <input placeholder="Cari jabatan atau grade..." value={search} onChange={e => setSearch(e.target.value)}
          style={{ flex: 1, padding: '8px 12px', borderRadius: 8, border: '1px solid #d0d5dd', fontSize: 13, outline: 'none' }} />
        {can('canCrud') && <button onClick={openAdd}
          style={{ padding: '8px 16px', borderRadius: 8, border: 'none', background: '#1E88E5', color: '#fff', fontSize: 13, fontWeight: 500, cursor: 'pointer', whiteSpace: 'nowrap' }}
          onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#1976D2'}
          onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = '#1E88E5'}>
          + Tambah Mapping
        </button>}
      </div>

      {/* Table */}
      <div className="card" style={{ border: '1px solid #e8e8e8', borderRadius: 10, overflow: 'hidden' }}>
        {loading ? <div className="loading-wrap" style={{ padding: 32 }}><div className="spinner" /><p>Memuat...</p></div> : (
        <div className="table-wrap" style={{ overflowX: 'auto' }}>
          <table className="employee-table" style={{ minWidth: 650, fontSize: 12 }}>
            <thead>
              <tr>
                <th>No</th>
                <th>Jabatan</th>
                <th>Kategori</th>
                <th>Grade Terkait</th>
                <th>Jml</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: 28, color: 'var(--gray-500)' }}>{search ? 'Tidak ditemukan' : 'Belum ada data mapping'}</td></tr>
              ) : filtered.map((g, i) => (
                <tr key={g.position.id} style={{ transition: 'background 0.15s' }}
                  onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#f8f9ff'}
                  onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = ''}>
                  <td>{i + 1}</td>
                  <td className="font-semibold">{g.position.nama}</td>
                  <td style={{ fontSize: 11, color: '#888' }}>{(g.position as any).kategori || '-'}</td>
                  <td>
                    <span style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                      {g.grades.length > 0 ? g.grades.map((code, j) => (
                        <span key={j} className="badge" style={{ ...getGradeStyle(code), padding: '2px 10px', borderRadius: 12, fontSize: 11 }}>{code}</span>
                      )) : <span style={{ color: '#bbb' }}>-</span>}
                    </span>
                  </td>
                  <td style={{ textAlign: 'center', fontWeight: 600 }}>{totalGradesPerPosition(g)}</td>
                  <td>
                    <div className="flex gap-1">
                      {can('canCrud') && <button className="btn btn-outline btn-sm" style={{ fontSize: 11, padding: '2px 8px', borderRadius: 6 }} onClick={() => {
                        const mapItems = mappings.filter(m => m.position_id === g.position.id);
                        if (mapItems.length > 0) openEdit(mapItems[0]);
                        else setSnackbar('Tidak ada mapping untuk jabatan ini');
                      }}>Edit</button>}
                      {can('canCrud') && <button className="btn btn-outline btn-sm" style={{ fontSize: 11, padding: '2px 8px', borderRadius: 6, color: '#d32f2f' }} onClick={() => {
                        const mapItems = mappings.filter(m => m.position_id === g.position.id);
                        if (mapItems.length > 0 && window.confirm(`Reset semua mapping untuk ${g.position.nama}?`)) {
                          Promise.all(mapItems.map(m => api.delete(`/mapping-grade-jabatan/${m.id}`)))
                            .then(() => { setSnackbar('Mapping dihapus'); fetch(); })
                            .catch(() => setSnackbar('Gagal menghapus'));
                        }
                      }}>Reset</button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        )}
      </div>

      {modal && (
        <div className="modal-overlay" onClick={() => setModal(false)} style={{ animation: 'fadeIn 0.15s ease' }}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 460, animation: 'slideUp 0.2s ease', borderRadius: 12, overflow: 'hidden' }}>
            <div className="modal-header" style={{ padding: '16px 20px', borderBottom: '1px solid #eef0f4', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 600, color: '#1a1a2e' }}>{editing ? 'Edit Mapping Grade' : 'Tambah Mapping Grade'}</h3>
              <button onClick={() => setModal(false)} style={{ background: 'none', border: 'none', fontSize: 20, color: '#999', cursor: 'pointer' }}>&times;</button>
            </div>
            <div className="modal-body" style={{ padding: '16px 20px' }}>
              <div className="form-group" style={{ marginBottom: 14 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: '#555', marginBottom: 4 }}>Jabatan</label>
                <select value={form.position_id as number || ''} onChange={e => setForm(p => ({ ...p, position_id: e.target.value }))}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #d0d5dd', fontSize: 13, outline: 'none', background: '#fff' }}>
                  <option value="">-- Pilih Jabatan --</option>
                  {positions.filter(p => p.is_active !== false).map(p => (
                    <option key={p.id} value={p.id}>{p.nama} {p.kategori ? `(${p.kategori})` : ''}</option>
                  ))}
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: '#555', marginBottom: 4 }}>Grade</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  {grades.filter(g => g.is_active).map(g => (
                    <label key={g.id} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 10px', borderRadius: 8, border: `1px solid ${form.grade_code === g.grade_code ? '#1E88E5' : '#e0e0e0'}`, background: form.grade_code === g.grade_code ? '#E3F2FD' : '#fafafa', cursor: 'pointer', fontSize: 12, transition: 'all 0.15s' }}
                      onClick={() => setForm(p => ({ ...p, grade_code: g.grade_code }))}>
                      <span className="badge" style={{ ...getGradeStyle(g.grade_code), padding: '1px 8px', borderRadius: 8, fontSize: 11 }}>{g.grade_code}</span>
                      <span style={{ color: '#555', flex: 1 }}>{g.grade_name || ''}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div className="modal-footer" style={{ padding: '14px 20px', display: 'flex', gap: 8, justifyContent: 'flex-end', borderTop: '1px solid #eef0f4', background: '#fafbfc' }}>
              <button onClick={() => setModal(false)}
                style={{ padding: '8px 18px', borderRadius: 8, border: '1px solid #d0d5dd', background: '#fff', color: '#333', cursor: 'pointer', fontSize: 13, fontWeight: 500 }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#f5f5f5'}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = '#fff'}>
                Batal
              </button>
              <button onClick={handleSave} disabled={saving}
                style={{ padding: '8px 18px', borderRadius: 8, border: 'none', background: saving ? '#90CAF9' : '#1E88E5', color: '#fff', cursor: saving ? 'not-allowed' : 'pointer', fontSize: 13, fontWeight: 500 }}
                onMouseEnter={e => { if (!saving) (e.currentTarget as HTMLElement).style.background = '#1976D2'; }}
                onMouseLeave={e => { if (!saving) (e.currentTarget as HTMLElement).style.background = '#1E88E5'; }}>
                {saving ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ===================================================================
   10. BENEFIT PEGAWAI}

/* ===================================================================
   10. BENEFIT PEGAWAI
   =================================================================== */
interface BenefitItem {
  id: number;
  grade_range: string;
  benefit_name: string;
  is_active: boolean;
}

function BenefitSection({ can, setSnackbar }: {
  can: (p: string) => boolean; setSnackbar: (s: string | null) => void;
}) {
  const [items, setItems] = useState<BenefitItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedGrade, setSelectedGrade] = useState<string | null>(null);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<BenefitItem | null>(null);
  const [form, setForm] = useState<Record<string, string | boolean | number | null>>({});
  const [saving, setSaving] = useState(false);

  const BENEFIT_TYPES = ['fasilitas', 'tunjangan', 'asuransi', 'layanan', 'penghargaan'];
  const BENEFIT_CATEGORIES = ['tetap', 'berkala', 'insidental'];

  const fetch = useCallback(async () => {
    setLoading(true);
    try { const res = await api.get('/benefit-pegawai'); setItems(res.data.data || []); }
    catch { setSnackbar('Gagal memuat benefit'); }
    finally { setLoading(false); }
  }, [setSnackbar]);

  useEffect(() => { fetch(); }, [fetch]);

  const grouped = items.reduce<Record<string, BenefitItem[]>>((acc, item) => {
    if (!acc[item.grade_range]) acc[item.grade_range] = [];
    acc[item.grade_range].push(item);
    return acc;
  }, {});

  const gradeRanges = Object.keys(grouped).sort();
  const filteredRanges = gradeRanges.filter(g => !selectedGrade || g === selectedGrade);

  const totalActive = items.filter(i => i.is_active).length;
  const totalTypes = new Set(items.map(i => i.benefit_type).filter(Boolean)).size;

  const openAdd = () => {
    setEditing(null);
    setForm({ grade_range: '', benefit_name: '', description: '', nominal_value: '', benefit_type: '', category: '', sort_order: 0, is_active: true });
    setModal(true);
  };

  const openEdit = (item: BenefitItem) => {
    setEditing(item);
    setForm({
      grade_range: item.grade_range, benefit_name: item.benefit_name,
      description: (item as any).description || '', nominal_value: (item as any).nominal_value || '',
      benefit_type: (item as any).benefit_type || '', category: (item as any).category || '',
      sort_order: (item as any).sort_order || 0, is_active: item.is_active,
    });
    setModal(true);
  };

  const handleSave = async () => {
    if (!form.grade_range || !form.benefit_name) { setSnackbar('Grade range dan nama benefit harus diisi'); return; }
    setSaving(true);
    try {
      const payload: Record<string, any> = {
        grade_range: form.grade_range, benefit_name: form.benefit_name, is_active: true,
      };
      if (form.description) payload.description = form.description;
      if (form.nominal_value !== '' && form.nominal_value !== null) payload.nominal_value = Number(form.nominal_value);
      if (form.benefit_type) payload.benefit_type = form.benefit_type;
      if (form.category) payload.category = form.category;
      if (form.sort_order !== '' && form.sort_order !== null) payload.sort_order = Number(form.sort_order);

      if (editing) { await api.put(`/benefit-pegawai/${editing.id}`, payload); setSnackbar('Benefit diperbarui'); }
      else { await api.post('/benefit-pegawai', payload); setSnackbar('Benefit ditambahkan'); }
      setModal(false); fetch();
    } catch { setSnackbar('Gagal menyimpan'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (item: BenefitItem) => {
    if (!window.confirm(`Hapus benefit "\${item.benefit_name}" untuk \${item.grade_range}?`)) return;
    try { await api.delete(`/benefit-pegawai/${item.id}`); setSnackbar('Benefit dihapus'); fetch(); }
    catch { setSnackbar('Gagal menghapus'); }
  };

  const handleToggleActive = async (item: BenefitItem) => {
    try { await api.patch(`/benefit-pegawai/${item.id}/toggle-active`); setSnackbar(item.is_active ? 'Benefit dinonaktifkan' : 'Benefit diaktifkan'); fetch(); }
    catch { setSnackbar('Gagal mengubah status'); }
  };

  return (
    <div style={{ padding: 0 }}>
      {/* Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(150px,1fr))', gap: 8, marginBottom: 12 }}>
        {[
          { label: 'Total Benefit', value: items.length, bg: '#E3F2FD', color: '#1565C0' },
          { label: 'Benefit Aktif', value: totalActive, bg: '#E8F5E9', color: '#2E7D32' },
          { label: 'Grade Range', value: gradeRanges.length, bg: '#FFF3E0', color: '#E65100' },
          { label: 'Tipe Benefit', value: totalTypes, bg: '#F3E5F5', color: '#7B1FA2' },
        ].map(c => (
          <div key={c.label} style={{ background: c.bg, borderRadius: 10, padding: '10px 14px', transition: 'transform 0.15s, box-shadow 0.15s' }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = 'translateY(-1px)'; (e.currentTarget as HTMLElement).style.boxShadow = '0 2px 8px rgba(0,0,0,0.06)'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = ''; (e.currentTarget as HTMLElement).style.boxShadow = ''; }}>
            <div style={{ fontSize: 11, color: '#666', marginBottom: 2 }}>{c.label}</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: c.color }}>{c.value}</div>
          </div>
        ))}
      </div>

      {/* Filter + Add */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 10, alignItems: 'center', flexWrap: 'wrap' }}>
        <input placeholder="Cari benefit..." value={search} onChange={e => setSearch(e.target.value)}
          style={{ flex: 1, minWidth: 150, padding: '8px 12px', borderRadius: 8, border: '1px solid #d0d5dd', fontSize: 13, outline: 'none' }} />
        <select value={selectedGrade || ''} onChange={e => setSelectedGrade(e.target.value || null)}
          style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid #d0d5dd', fontSize: 13, outline: 'none', background: '#fff' }}>
          <option value="">Semua Grade</option>
          {gradeRanges.map(g => <option key={g} value={g}>{g}</option>)}
        </select>
        {can('canCrud') && <button onClick={openAdd}
          style={{ padding: '8px 16px', borderRadius: 8, border: 'none', background: '#1E88E5', color: '#fff', fontSize: 13, fontWeight: 500, cursor: 'pointer', whiteSpace: 'nowrap' }}
          onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#1976D2'}
          onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = '#1E88E5'}>
          + Tambah Benefit
        </button>}
      </div>

      {/* Card-based layout */}
      {loading ? (
        <div className="loading-wrap" style={{ padding: 32 }}><div className="spinner" /><p>Memuat...</p></div>
      ) : filteredRanges.length === 0 ? (
        <div className="card" style={{ border: '1px solid #e8e8e8', borderRadius: 10, padding: 32, textAlign: 'center', color: 'var(--gray-500)' }}>
          {search || selectedGrade ? 'Tidak ditemukan' : 'Belum ada data benefit'}
        </div>
      ) : (
        filteredRanges.map(grade => {
          const benefits = grouped[grade];
          const allActive = benefits.every(b => b.is_active);
          const filteredBenefits = benefits.filter(b =>
            !search || b.benefit_name.toLowerCase().includes(search.toLowerCase()) ||
            (b as any).description?.toLowerCase().includes(search.toLowerCase())
          );
          if (filteredBenefits.length === 0 && search) return null;
          return (
            <div key={grade} className="card" style={{ border: '1px solid #e8e8e8', borderRadius: 10, overflow: 'hidden', marginBottom: 10, opacity: allActive ? 1 : 0.6 }}>
              <div style={{ padding: '10px 16px', borderBottom: '1px solid #eef0f4', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#fafbfc' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="badge" style={{ ...getGradeStyle(grade), padding: '3px 12px', borderRadius: 12, fontSize: 12 }}>{grade}</span>
                  <span style={{ fontSize: 12, color: '#888' }}>{filteredBenefits.length} benefit</span>
                </div>
                <span style={{ fontSize: 11, color: allActive ? '#43A047' : '#999' }}>{allActive ? 'Aktif' : 'Nonaktif'}</span>
              </div>
              <div style={{ padding: '8px 16px 12px', display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(220px,1fr))', gap: 6 }}>
                {filteredBenefits.map(v => {
                  const desc = (v as any).description;
                  const nominal = (v as any).nominal_value;
                  const tip = (v as any).benefit_type;
                  return (
                    <div key={v.id} style={{
                      display: 'flex', alignItems: 'flex-start', gap: 8, padding: '8px 10px', background: v.is_active ? '#f8f9ff' : '#f5f5f5', borderRadius: 8,
                      transition: 'all 0.15s', border: '1px solid transparent',
                    }}
                      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = '#d0d5dd'; (e.currentTarget as HTMLElement).style.background = '#fff'; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'transparent'; (e.currentTarget as HTMLElement).style.background = v.is_active ? '#f8f9ff' : '#f5f5f5'; }}>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: 13, color: '#1a1a2e' }}>{v.benefit_name}</div>
                        {desc && <div style={{ fontSize: 11, color: '#888', marginTop: 1 }}>{desc}</div>}
                        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 3 }}>
                          {nominal !== null && nominal !== '' && <span style={{ fontSize: 10, background: '#E8F5E9', color: '#2E7D32', padding: '1px 6px', borderRadius: 4 }}>Rp{formatCurrency(Number(nominal))}</span>}
                          {tip && <span style={{ fontSize: 10, background: '#E3F2FD', color: '#1565C0', padding: '1px 6px', borderRadius: 4, textTransform: 'capitalize' }}>{tip}</span>}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 2, flexShrink: 0, alignItems: 'center' }}>
                        {can('canCrud') && <button className="btn btn-outline btn-sm" style={{ fontSize: 10, padding: '1px 6px', borderRadius: 4 }} onClick={() => openEdit(v)}>Edit</button>}
                        {can('canCrud') && <button className="btn btn-outline btn-sm" style={{ fontSize: 10, padding: '1px 6px', borderRadius: 4, color: '#d32f2f' }} onClick={() => handleDelete(v)}>Hapus</button>}
                        {can('canCrud') && (
                          v.is_active
                            ? <button className="btn btn-outline btn-sm" style={{ fontSize: 10, padding: '1px 6px', borderRadius: 4, color: '#999' }} onClick={() => handleToggleActive(v)}>Nonaktifkan</button>
                            : <button className="btn btn-outline btn-sm" style={{ fontSize: 10, padding: '1px 6px', borderRadius: 4, color: '#2E7D32' }} onClick={() => handleToggleActive(v)}>Aktifkan</button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })
      )}

      {modal && (
        <div className="modal-overlay" onClick={() => setModal(false)} style={{ animation: 'fadeIn 0.15s ease' }}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 520, animation: 'slideUp 0.2s ease', borderRadius: 12, overflow: 'hidden' }}>
            <div className="modal-header" style={{ padding: '16px 20px', borderBottom: '1px solid #eef0f4', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 600, color: '#1a1a2e' }}>{editing ? 'Edit Benefit' : 'Tambah Benefit Baru'}</h3>
              <button onClick={() => setModal(false)} style={{ background: 'none', border: 'none', fontSize: 20, color: '#999', cursor: 'pointer' }}>&times;</button>
            </div>
            <div className="modal-body" style={{ padding: '16px 20px', maxHeight: '60vh', overflowY: 'auto' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px 14px' }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: '#555', marginBottom: 4 }}>Grade Range</label>
                  <input value={form.grade_range as string || ''} onChange={e => setForm(p => ({ ...p, grade_range: e.target.value }))}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #d0d5dd', fontSize: 13, outline: 'none', boxSizing: 'border-box' }}
                    onFocus={e => e.target.style.borderColor = '#1E88E5'} onBlur={e => e.target.style.borderColor = '#d0d5dd'}
                    placeholder="A1-A2, Staff" />
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: '#555', marginBottom: 4 }}>Nama Benefit</label>
                  <input value={form.benefit_name as string || ''} onChange={e => setForm(p => ({ ...p, benefit_name: e.target.value }))}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #d0d5dd', fontSize: 13, outline: 'none', boxSizing: 'border-box' }}
                    onFocus={e => e.target.style.borderColor = '#1E88E5'} onBlur={e => e.target.style.borderColor = '#d0d5dd'}
                    placeholder="Kendaraan Dinas, Laptop, dll" />
                </div>
              </div>
              <div className="form-group" style={{ marginTop: 10, marginBottom: 0 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: '#555', marginBottom: 4 }}>Deskripsi</label>
                <textarea rows={2} value={form.description as string || ''} onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #d0d5dd', fontSize: 13, outline: 'none', resize: 'vertical', boxSizing: 'border-box', fontFamily: 'inherit' }}
                  onFocus={e => e.target.style.borderColor = '#1E88E5'} onBlur={e => e.target.style.borderColor = '#d0d5dd'}
                  placeholder="Deskripsi benefit (opsional)" />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px 14px', marginTop: 10 }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: '#555', marginBottom: 4 }}>Nilai (Rp)</label>
                  <input type="number" value={form.nominal_value as number || ''} onChange={e => setForm(p => ({ ...p, nominal_value: e.target.value }))}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #d0d5dd', fontSize: 13, outline: 'none', boxSizing: 'border-box' }}
                    onFocus={e => e.target.style.borderColor = '#1E88E5'} onBlur={e => e.target.style.borderColor = '#d0d5dd'}
                    placeholder="0" />
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: '#555', marginBottom: 4 }}>Tipe</label>
                  <select value={form.benefit_type as string || ''} onChange={e => setForm(p => ({ ...p, benefit_type: e.target.value }))}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #d0d5dd', fontSize: 13, outline: 'none', background: '#fff', boxSizing: 'border-box' }}>
                    <option value="">Pilih tipe</option>
                    {BENEFIT_TYPES.map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
                  </select>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px 14px', marginTop: 10 }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: '#555', marginBottom: 4 }}>Kategori</label>
                  <select value={form.category as string || ''} onChange={e => setForm(p => ({ ...p, category: e.target.value }))}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #d0d5dd', fontSize: 13, outline: 'none', background: '#fff', boxSizing: 'border-box' }}>
                    <option value="">Pilih kategori</option>
                    {BENEFIT_CATEGORIES.map(c => <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
                  </select>
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: '#555', marginBottom: 4 }}>Urutan</label>
                  <input type="number" value={form.sort_order as number || 0} onChange={e => setForm(p => ({ ...p, sort_order: e.target.value }))}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #d0d5dd', fontSize: 13, outline: 'none', boxSizing: 'border-box' }}
                    onFocus={e => e.target.style.borderColor = '#1E88E5'} onBlur={e => e.target.style.borderColor = '#d0d5dd'} />
                </div>
              </div>
              <div className="form-group" style={{ marginTop: 10, marginBottom: 0 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 500, color: '#555', cursor: 'pointer' }}>
                  <input type="checkbox" checked={form.is_active as boolean !== false} onChange={e => setForm(p => ({ ...p, is_active: e.target.checked }))} style={{ width: 'auto' }} />
                  Aktif
                </label>
              </div>
            </div>
            <div className="modal-footer" style={{ padding: '14px 20px', display: 'flex', gap: 8, justifyContent: 'flex-end', borderTop: '1px solid #eef0f4', background: '#fafbfc' }}>
              <button onClick={() => setModal(false)}
                style={{ padding: '8px 18px', borderRadius: 8, border: '1px solid #d0d5dd', background: '#fff', color: '#333', cursor: 'pointer', fontSize: 13, fontWeight: 500 }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#f5f5f5'}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = '#fff'}>
                Batal
              </button>
              <button onClick={handleSave} disabled={saving}
                style={{ padding: '8px 18px', borderRadius: 8, border: 'none', background: saving ? '#90CAF9' : '#1E88E5', color: '#fff', cursor: saving ? 'not-allowed' : 'pointer', fontSize: 13, fontWeight: 500 }}
                onMouseEnter={e => { if (!saving) (e.currentTarget as HTMLElement).style.background = '#1976D2'; }}
                onMouseLeave={e => { if (!saving) (e.currentTarget as HTMLElement).style.background = '#1E88E5'; }}>
                {saving ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ===================================================================
   11. APPROVAL PERUBAHAN GAJI
   =================================================================== */
interface ApprovalItem {
  id: number;
  type: 'grade' | 'tier';
  grade_code: string;
  grade_name?: string;
  position_name?: string;
  action: string;
  change_summary: string;
  user_name: string;
  version?: number;
  created_at: string;
}

function ApprovalSection({ can, setSnackbar }: {
  can: (p: string) => boolean; setSnackbar: (s: string | null) => void;
}) {
  const [approvals, setApprovals] = useState<ApprovalItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionModal, setActionModal] = useState<{ item: ApprovalItem; action: 'approve' | 'reject' } | null>(null);
  const [reason, setReason] = useState('');
  const [processing, setProcessing] = useState(false);
  const [tab, setTab] = useState<'pending' | 'processed'>('pending');
  const [processedList, setProcessedList] = useState<ApprovalItem[]>([]);

  const fetchApprovals = useCallback(async () => {
    setLoading(true);
    try {
      const [resGrade, resTier] = await Promise.all([
        api.get('/grade-refs/scale/approvals'),
        api.get('/salary-tiers/approvals'),
      ]);
      const gradeItems: ApprovalItem[] = (resGrade.data.data || []).map((a: any) => ({
        ...a, type: 'grade' as const,
      }));
      const tierItems: ApprovalItem[] = (resTier.data.data || []).map((a: any) => ({
        ...a, type: 'tier' as const,
      }));
      setApprovals([...gradeItems, ...tierItems].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()));
    } catch { setSnackbar('Gagal memuat approval'); }
    finally { setLoading(false); }
  }, [setSnackbar]);

  useEffect(() => { fetchApprovals(); }, [fetchApprovals]);

  const handleAction = async () => {
    if (!actionModal) return;
    setProcessing(true);
    try {
      const { item, action } = actionModal;
      const endpoint = item.type === 'grade'
        ? `/grade-refs/scale/approval/${item.id}`
        : `/salary-tiers/approval/${item.id}`;
      await api.post(endpoint, { action, reason: action === 'reject' ? reason : undefined });
      setSnackbar(action === 'approve' ? 'Approval disetujui' : 'Approval ditolak');
      setActionModal(null);
      setReason('');
      setProcessedList(p => [...p, { ...item, action: action === 'approve' ? 'approved' : 'rejected' }]);
      fetchApprovals();
    } catch (e: any) { setSnackbar(e?.response?.data?.message || 'Gagal memproses'); }
    finally { setProcessing(false); }
  };

  const totalPending = approvals.length;
  const hasGradeApprovals = approvals.some(a => a.type === 'grade');
  const hasTierApprovals = approvals.some(a => a.type === 'tier');

  return (
    <div>
      {/* Workflow Diagram */}
      <div className="card" style={{ border: '1px solid #e8e8e8', borderRadius: 10, marginBottom: 12 }}>
        <div className="card-header" style={{ padding: '10px 14px' }}><h4 style={{ margin: 0, fontSize: 14 }}>Workflow Approval Perubahan Gaji</h4></div>
        <div style={{ padding: '16px 16px 20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0, flexWrap: 'wrap' }}>
            {[
              { role: 'HR', desc: 'Entry perubahan', color: '#E3F2FD', border: '#1565C0' },
              { role: 'Manager HR', desc: 'Verifikasi', color: '#FFF3E0', border: '#E65100' },
              { role: 'Direktur', desc: 'Approve final', color: '#E8F5E9', border: '#2E7D32' },
              { role: 'Approved', desc: 'Selesai', color: '#C8E6C9', border: '#1B5E20' },
            ].map((step, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center' }}>
                <div style={{ textAlign: 'center', padding: '0 8px' }}>
                  <div style={{
                    width: 56, height: 56, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: step.color, border: `2px solid ${step.border}`, margin: '0 auto 4px',
                    fontSize: 18, fontWeight: 800, color: step.border
                  }}>{i + 1}</div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: '#333' }}>{step.role}</div>
                  <div style={{ fontSize: 10, color: '#999' }}>{step.desc}</div>
                </div>
                {i < 3 && <div style={{ color: '#ccc', fontSize: 20, fontWeight: 300, margin: '0 4px' }}>{'>'}</div>}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Fitur + Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
        <div className="card" style={{ border: '1px solid #e8e8e8', borderRadius: 10, overflow: 'hidden' }}>
          <div style={{ padding: '8px 14px', fontWeight: 600, fontSize: 13, borderBottom: '1px solid #e8e8e8', background: '#fafbfc' }}>Fitur</div>
          <div style={{ padding: '8px 14px 10px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2px 12px', fontSize: 12, lineHeight: 2 }}>
            {['Approval Bertingkat', 'Digital Signature', 'PIN Approval', 'Catatan Revisi', 'Reject & Resubmit'].map((f, j) => (
              <div key={j} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ color: '#43A047', fontSize: 14 }}>{'>'}</span>
                <span>{f}</span>
              </div>
            ))}
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <div style={{ background: '#E3F2FD', borderRadius: 10, padding: '10px 14px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <div style={{ fontSize: 11, color: '#666' }}>Pending Approval</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#1565C0' }}>{totalPending}</div>
          </div>
          <div style={{ background: '#E8F5E9', borderRadius: 10, padding: '10px 14px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <div style={{ fontSize: 11, color: '#666' }}>Tipe</div>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#2E7D32' }}>
              Grade {hasGradeApprovals ? `(${approvals.filter(a => a.type === 'grade').length})` : '0'} / Tier {hasTierApprovals ? `(${approvals.filter(a => a.type === 'tier').length})` : '0'}
            </div>
          </div>
        </div>
      </div>

      {/* Tab */}
      <div style={{ display: 'flex', gap: 0, marginBottom: 10, borderBottom: '2px solid #e8e8e8' }}>
        {(['pending', 'processed'] as const).map(t => (
          <div key={t} onClick={() => setTab(t)} style={{
            padding: '8px 18px', fontSize: 13, fontWeight: 600, cursor: 'pointer',
            color: tab === t ? '#1565C0' : '#888',
            borderBottom: tab === t ? '2px solid #1565C0' : '2px solid transparent',
            marginBottom: -2, transition: 'all 0.15s',
          }}>{t === 'pending' ? 'Pending' : 'Diproses'}</div>
        ))}
      </div>

      {/* Pending List */}
      {tab === 'pending' && (
        <div className="card" style={{ border: '1px solid #e8e8e8', borderRadius: 10, overflow: 'hidden' }}>
          {loading ? (
            <div className="loading-wrap" style={{ padding: 32 }}><div className="spinner" /><p>Memuat...</p></div>
          ) : approvals.length === 0 ? (
            <div style={{ padding: 32, textAlign: 'center', color: 'var(--gray-500)', fontSize: 13 }}>Tidak ada approval yang pending</div>
          ) : (
            <div className="table-wrap" style={{ overflowX: 'auto' }}>
              <table className="employee-table" style={{ minWidth: 650, fontSize: 12 }}>
                <thead>
                  <tr>
                    <th>No</th>
                    <th>Tipe</th>
                    <th>Grade / Jabatan</th>
                    <th>Perubahan</th>
                    <th>Diajukan Oleh</th>
                    <th>Tanggal</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {approvals.map((item, i) => (
                    <tr key={`${item.type}-${item.id}`} style={{ transition: 'background 0.15s' }}
                      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#f8f9ff'}
                      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = ''}>
                      <td>{i + 1}</td>
                      <td>
                        <span style={{
                          padding: '2px 8px', borderRadius: 6, fontSize: 10, fontWeight: 600,
                          background: item.type === 'grade' ? '#E3F2FD' : '#FFF3E0',
                          color: item.type === 'grade' ? '#1565C0' : '#E65100',
                        }}>{item.type === 'grade' ? 'Grade' : 'Struktur Gaji'}</span>
                      </td>
                      <td>
                        <span className="font-semibold">{item.grade_code || item.position_name || '-'}</span>
                        {item.grade_name && <span style={{ fontSize: 10, color: '#888', marginLeft: 4 }}>{item.grade_name}</span>}
                      </td>
                      <td style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.change_summary || '-'}</td>
                      <td style={{ fontSize: 11 }}>{item.user_name}</td>
                      <td style={{ fontSize: 11, color: '#888' }}>{item.created_at ? new Date(item.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'}</td>
                      <td>
                        <div style={{ display: 'flex', gap: 4 }}>
                          {can('canCrud') && (
                            <>
                              <button onClick={() => setActionModal({ item, action: 'approve' })}
                                style={{ padding: '4px 10px', borderRadius: 6, border: 'none', background: '#4CAF50', color: '#fff', fontSize: 11, fontWeight: 500, cursor: 'pointer' }}
                                onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#43A047'}
                                onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = '#4CAF50'}>
                                Setujui
                              </button>
                              <button onClick={() => setActionModal({ item, action: 'reject' })}
                                style={{ padding: '4px 10px', borderRadius: 6, border: '1px solid #ef5350', background: '#fff', color: '#d32f2f', fontSize: 11, fontWeight: 500, cursor: 'pointer' }}
                                onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#ffebee'}
                                onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = '#fff'}>
                                Tolak
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Processed List */}
      {tab === 'processed' && (
        <div className="card" style={{ border: '1px solid #e8e8e8', borderRadius: 10, overflow: 'hidden' }}>
          {processedList.length === 0 ? (
            <div style={{ padding: 32, textAlign: 'center', color: 'var(--gray-500)', fontSize: 13 }}>Belum ada approval yang diproses</div>
          ) : (
            <div className="table-wrap" style={{ overflowX: 'auto' }}>
              <table className="employee-table" style={{ minWidth: 650, fontSize: 12 }}>
                <thead>
                  <tr>
                    <th>No</th>
                    <th>Tipe</th>
                    <th>Grade / Jabatan</th>
                    <th>Perubahan</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {processedList.map((item, i) => (
                    <tr key={`proc-${item.type}-${item.id}`}>
                      <td>{i + 1}</td>
                      <td>
                        <span style={{
                          padding: '2px 8px', borderRadius: 6, fontSize: 10, fontWeight: 600,
                          background: item.type === 'grade' ? '#E3F2FD' : '#FFF3E0',
                          color: item.type === 'grade' ? '#1565C0' : '#E65100',
                        }}>{item.type === 'grade' ? 'Grade' : 'Struktur'}</span>
                      </td>
                      <td className="font-semibold">{item.grade_code || item.position_name || '-'}</td>
                      <td>{item.change_summary || '-'}</td>
                      <td>
                        <span style={{
                          padding: '2px 8px', borderRadius: 6, fontSize: 10, fontWeight: 600,
                          background: item.action === 'approved' ? '#E8F5E9' : '#FFEBEE',
                          color: item.action === 'approved' ? '#2E7D32' : '#C62828',
                        }}>{item.action === 'approved' ? 'Disetujui' : 'Ditolak'}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Action Modal */}
      {actionModal && (
        <div className="modal-overlay" onClick={() => setActionModal(null)} style={{ animation: 'fadeIn 0.15s ease' }}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 420, animation: 'slideUp 0.2s ease', borderRadius: 12, overflow: 'hidden' }}>
            <div className="modal-header" style={{ padding: '16px 20px', borderBottom: '1px solid #eef0f4', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 600, color: '#1a1a2e' }}>
                {actionModal.action === 'approve' ? 'Setujui Approval' : 'Tolak Approval'}
              </h3>
              <button onClick={() => setActionModal(null)} style={{ background: 'none', border: 'none', fontSize: 20, color: '#999', cursor: 'pointer' }}>&times;</button>
            </div>
            <div className="modal-body" style={{ padding: '16px 20px' }}>
              <div style={{ marginBottom: 12, fontSize: 13 }}>
                <div style={{ color: '#555', marginBottom: 4 }}>Perubahan:</div>
                <div style={{ fontWeight: 600, color: '#1a1a2e' }}>{actionModal.item.change_summary || '-'}</div>
                <div style={{ marginTop: 6, fontSize: 12, color: '#888' }}>
                  Grade: <strong>{actionModal.item.grade_code || '-'}</strong>
                  {actionModal.item.position_name && <> | Jabatan: <strong>{actionModal.item.position_name}</strong></>}
                  {actionModal.item.version && <> | Versi: <strong>{actionModal.item.version}</strong></>}
                </div>
              </div>
              {actionModal.action === 'reject' && (
                <div className="form-group">
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: '#555', marginBottom: 4 }}>Alasan Penolakan</label>
                  <textarea rows={3} value={reason} onChange={e => setReason(e.target.value)}
                    placeholder='Masukkan alasan penolakan...'
                    style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #d0d5dd', fontSize: 13, outline: 'none', resize: 'vertical', boxSizing: 'border-box', fontFamily: 'inherit' }}
                    onFocus={e => e.target.style.borderColor = '#1E88E5'} onBlur={e => e.target.style.borderColor = '#d0d5dd'} />
                </div>
              )}
            </div>
            <div className="modal-footer" style={{ padding: '14px 20px', display: 'flex', gap: 8, justifyContent: 'flex-end', borderTop: '1px solid #eef0f4', background: '#fafbfc' }}>
              <button onClick={() => { setActionModal(null); setReason(''); }}
                style={{ padding: '8px 18px', borderRadius: 8, border: '1px solid #d0d5dd', background: '#fff', color: '#333', cursor: 'pointer', fontSize: 13, fontWeight: 500 }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#f5f5f5'}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = '#fff'}>
                Batal
              </button>
              <button onClick={handleAction} disabled={processing || (actionModal.action === 'reject' && !reason.trim())}
                style={{
                  padding: '8px 18px', borderRadius: 8, border: 'none',
                  background: processing ? (actionModal.action === 'approve' ? '#A5D6A7' : '#EF9A9A') : (actionModal.action === 'approve' ? '#4CAF50' : '#ef5350'),
                  color: '#fff', cursor: processing ? 'not-allowed' : 'pointer', fontSize: 13, fontWeight: 500
                }}
                onMouseEnter={e => { if (!processing) (e.currentTarget as HTMLElement).style.background = actionModal.action === 'approve' ? '#43A047' : '#d32f2f'; }}
                onMouseLeave={e => { if (!processing) (e.currentTarget as HTMLElement).style.background = actionModal.action === 'approve' ? '#4CAF50' : '#ef5350'; }}>
                {processing ? 'Memproses...' : (actionModal.action === 'approve' ? 'Setujui' : 'Tolak')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ===================================================================
   12. SALARY PLANNING
   =================================================================== */
interface SalaryPlanData {
  year: number;
  total_employees: number;
  total_salary_tiers: number;
  annual_payroll: { total_pendapatan: number; total_potongan: number; total_thp: number; total_slips: number };
  total_thr: number;
  total_bonus: number;
  avg_monthly_salary: number;
  avg_gaji_pokok: number;
  salary_growth: number;
  avg_increase_rate: number;
  budget_payroll: number;
  salary_group: { total_gaji_pokok: number; total_bruto: number; total_thp: number; avg_thp: number; emp_count: number };
  monthly_forecast: { bulan: string; actual: number | null; forecast: number | null }[];
  increase_settings: { name: string; based_on: string; increase_type: string; value: number; period: string }[];
}

function SalaryPlanningSection({ employees, can, setSnackbar }: {
  employees: EmployeeItem[]; can: (p: string) => boolean; setSnackbar: (s: string | null) => void;
}) {
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);
  const [data, setData] = useState<SalaryPlanData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchPlan = useCallback(async (y: number) => {
    setLoading(true);
    try { const res = await api.get(`/salary-planning?year=${y}`); setData(res.data.data); }
    catch { setData(null); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchPlan(year); }, [year, fetchPlan]);

  const formatCurrency = (v: number) => Math.round(v).toLocaleString('id-ID');

  return (
    <div>
      <div className="card" style={{ border: '1px solid #e8e8e8', borderRadius: 10 }}>
        <div className="card-header" style={{ padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <h4 style={{ margin: 0, fontSize: 14 }}>Salary Planning - Anggaran Gaji Tahunan</h4>
          <select value={year} onChange={e => setYear(Number(e.target.value))}
            style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid #d0d5dd', fontSize: 12, outline: 'none', background: '#fff' }}>
            {[currentYear, currentYear - 1, currentYear - 2].map(y => <option key={y} value={y}>Tahun {y}</option>)}
          </select>
        </div>
        <div className="card-body" style={{ padding: 16 }}>
          {loading ? (
            <div className="loading-wrap" style={{ padding: 32 }}><div className="spinner" /><p>Memuat...</p></div>
          ) : !data ? (
            <div style={{ padding: 32, textAlign: 'center', color: 'var(--gray-500)', fontSize: 13 }}>Gagal memuat data perencanaan gaji</div>
          ) : (
            <>
              {/* Summary Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(160px,1fr))', gap: 8, marginBottom: 14 }}>
                {[
                  { label: 'Total Pegawai', value: String(data.total_employees), bg: '#E3F2FD', color: '#1565C0' },
                  { label: 'Rata-rata Gaji/bln', value: `Rp${formatCurrency(data.avg_monthly_salary)}`, bg: '#FFF3E0', color: '#E65100' },
                  { label: 'Estimasi THR/thn', value: `Rp${formatCurrency(data.total_thr)}`, bg: '#E8F5E9', color: '#2E7D32' },
                  { label: 'Estimasi Bonus/thn', value: `Rp${formatCurrency(data.total_bonus)}`, bg: '#F3E5F5', color: '#7B1FA2' },
                  { label: 'Budget Payroll', value: `Rp${formatCurrency(data.budget_payroll)}`, bg: '#FFEBEE', color: '#C62828' },
                  { label: 'Kenaikan/thn', value: `${data.salary_growth > 0 ? '+' : ''}${data.salary_growth}%`, bg: '#E0F2F1', color: '#00695C' },
                  { label: 'THP Tahunan', value: `Rp${formatCurrency(data.annual_payroll.total_thp)}`, bg: '#FCE4EC', color: '#AD1457' },
                  { label: 'Rata-rata Kenaikan', value: `${data.avg_increase_rate}%`, bg: '#EDE7F6', color: '#4527A0' },
                ].map((item, i) => (
                  <div key={i} style={{
                    background: item.bg, borderRadius: 8, padding: '10px 12px',
                    transition: 'transform 0.15s, box-shadow 0.15s', cursor: 'default'
                  }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = 'translateY(-1px)'; (e.currentTarget as HTMLElement).style.boxShadow = '0 2px 8px rgba(0,0,0,0.06)'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = ''; (e.currentTarget as HTMLElement).style.boxShadow = ''; }}>
                    <div style={{ fontSize: 10, color: '#666', marginBottom: 2 }}>{item.label}</div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: item.color }}>{item.value}</div>
                  </div>
                ))}
              </div>

              {/* Breakdown */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 10, marginBottom: 14 }}>
                <div className="card" style={{ border: '1px solid #e8e8e8', borderRadius: 10, overflow: 'hidden' }}>
                  <div style={{ padding: '8px 14px', fontWeight: 600, fontSize: 12, borderBottom: '1px solid #e8e8e8', background: '#fafbfc' }}>Ringkasan Tahunan {data.year}</div>
                  <div style={{ padding: '8px 14px 12px', fontSize: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid #f0f0f0' }}>
                      <span style={{ color: '#555' }}>Total Pendapatan</span>
                      <span style={{ fontWeight: 600 }}>Rp{formatCurrency(data.annual_payroll.total_pendapatan)}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid #f0f0f0' }}>
                      <span style={{ color: '#555' }}>Total Potongan</span>
                      <span style={{ fontWeight: 600, color: '#d32f2f' }}>Rp{formatCurrency(data.annual_payroll.total_potongan)}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid #f0f0f0' }}>
                      <span style={{ color: '#555' }}>Total THP</span>
                      <span style={{ fontWeight: 700, color: '#1565C0' }}>Rp{formatCurrency(data.annual_payroll.total_thp)}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
                      <span style={{ color: '#555' }}>Total Slip Gaji</span>
                      <span style={{ fontWeight: 600 }}>{data.annual_payroll.total_slips}</span>
                    </div>
                  </div>
                </div>

                <div className="card" style={{ border: '1px solid #e8e8e8', borderRadius: 10, overflow: 'hidden' }}>
                  <div style={{ padding: '8px 14px', fontWeight: 600, fontSize: 12, borderBottom: '1px solid #e8e8e8', background: '#fafbfc' }}>THR & Bonus</div>
                  <div style={{ padding: '8px 14px 12px', fontSize: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid #f0f0f0' }}>
                      <span style={{ color: '#555' }}>THR</span>
                      <span style={{ fontWeight: 600, color: '#2E7D32' }}>Rp{formatCurrency(data.total_thr)}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid #f0f0f0' }}>
                      <span style={{ color: '#555' }}>Bonus</span>
                      <span style={{ fontWeight: 600, color: '#7B1FA2' }}>Rp{formatCurrency(data.total_bonus)}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
                      <span style={{ color: '#555' }}>Rata-rata Gaji Pokok</span>
                      <span style={{ fontWeight: 600 }}>Rp{formatCurrency(data.avg_gaji_pokok)}</span>
                    </div>
                  </div>
                </div>

                <div className="card" style={{ border: '1px solid #e8e8e8', borderRadius: 10, overflow: 'hidden' }}>
                  <div style={{ padding: '8px 14px', fontWeight: 600, fontSize: 12, borderBottom: '1px solid #e8e8e8', background: '#fafbfc' }}>Kenaikan Gaji</div>
                  <div style={{ padding: '8px 14px 12px', fontSize: 12 }}>
                    {data.increase_settings.length > 0 ? data.increase_settings.map((s, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: i < data.increase_settings.length - 1 ? '1px solid #f0f0f0' : 'none' }}>
                        <span style={{ color: '#555' }}>{s.name}</span>
                        <span style={{ fontWeight: 600, color: '#00695C' }}>
                          {s.increase_type === 'persentase' ? `${s.value}%` : `Rp${formatCurrency(s.value)}`}
                          <span style={{ fontSize: 10, color: '#888', marginLeft: 4 }}>({s.based_on?.replace(/_/g, ' ')})</span>
                        </span>
                      </div>
                    )) : <div style={{ padding: '4px 0', color: '#999' }}>Belum ada aturan kenaikan</div>}
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', marginTop: 4, borderTop: '2px solid #e0f2f1', fontWeight: 600 }}>
                      <span>Rata-rata Kenaikan</span>
                      <span style={{ color: '#00695C' }}>{data.avg_increase_rate}%</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Monthly Forecast */}
              <div className="card" style={{ border: '1px solid #e8e8e8', borderRadius: 10, overflow: 'hidden' }}>
                <div style={{ padding: '8px 14px', fontWeight: 600, fontSize: 12, borderBottom: '1px solid #e8e8e8', background: '#fafbfc' }}>Forecast Bulanan - {data.year}</div>
                <div className="table-wrap" style={{ overflowX: 'auto' }}>
                  <table className="employee-table" style={{ minWidth: 500, fontSize: 12 }}>
                    <thead>
                      <tr>
                        <th>Bulan</th>
                        <th>Periode</th>
                        <th>Aktual (Rp)</th>
                        <th>Forecast (Rp)</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.monthly_forecast.map((m, i) => {
                        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
                        const monthIdx = parseInt(m.bulan.split('-')[1]) - 1;
                        return (
                          <tr key={m.bulan} style={{ transition: 'background 0.15s' }}
                            onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#f8f9ff'}
                            onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = ''}>
                            <td style={{ fontWeight: 600 }}>{monthNames[monthIdx] || m.bulan}</td>
                            <td style={{ fontSize: 11, color: '#888' }}>{m.bulan}</td>
                            <td style={{ fontWeight: m.actual !== null ? 600 : 400 }}>
                              {m.actual !== null ? `Rp${formatCurrency(m.actual)}` : '-'}
                            </td>
                            <td style={{ fontWeight: m.forecast !== null ? 600 : 400, color: m.forecast !== null ? '#E65100' : '#999' }}>
                              {m.forecast !== null ? `Rp${formatCurrency(m.forecast)}` : '-'}
                            </td>
                            <td>
                              <span style={{
                                padding: '2px 8px', borderRadius: 6, fontSize: 10, fontWeight: 600,
                                background: m.actual !== null ? '#E8F5E9' : '#FFF3E0',
                                color: m.actual !== null ? '#2E7D32' : '#E65100',
                              }}>{m.actual !== null ? 'Realisasi' : 'Proyeksi'}</span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* ===================================================================
   13. DASHBOARD GRADE & GAJI
   =================================================================== */
interface GradeDashboardData {
  total_grade_aktif: number;
  total_employees: number;
  pegawai_per_grade: { grade_code: string; total: number }[];
  distribusi_jabatan: { kategori: string; total: number }[];
  max_distribusi: number;
  total_beban_gaji_bulanan: number;
  total_tunjangan_bulanan: number;
  total_potongan_bulanan: number;
  estimasi_payroll_bulan_berjalan: number;
  payroll_count: number;
  rata_gaji_per_grade: { grade_code: string; avg_gaji: number; total_tier: number }[];
  rata_gaji_per_divisi: { divisi: string; avg_gaji: number; total: number }[];
  komposisi_gaji: { gaji_pokok: number; tunjangan: number; total_bruto: number } | Record<string, never>;
  kenaikan_gaji_tahunan: { tahun: string; avg_gaji: number; avg_thp: number; emp_count: number }[];
  sebaran_grade: { grade_code: string; grade_name: string; kategori: string; level: number; min_salary: number; max_salary: number }[];
  top_10_grade: { grade_code: string; total: number }[];
  budget_vs_realisasi: { periode: string; budget: number; realisasi: number }[];
  rentang_gaji: { label: string; count: number; persentase: number }[];
  grade_tanpa_struktur: { grade_code: string; grade_name: string | null }[];
  tier_akan_berakhir: { id: number; nama: string; grade_code: string; position_name: string; berlaku_sampai: string }[];
  role: string;
  periode: string;
  sg_count: number;
}

function DashboardSection({ employees, positions, can, setSnackbar }: {
  employees: EmployeeItem[]; positions: PositionOption[]; can: (p: string) => boolean; setSnackbar: (s: string | null) => void;
}) {
  const [data, setData] = useState<GradeDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    try { const res = await api.get('/dashboard-grade'); setData(res.data.data); }
    catch { setData(null); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchDashboard(); }, [fetchDashboard]);

  const fmt = (v: number) => Math.round(v).toLocaleString('id-ID');

  if (loading) return <div className="loading-wrap" style={{ padding: 48 }}><div className="spinner" /><p>Memuat dashboard...</p></div>;
  if (!data) return <div style={{ padding: 48, textAlign: 'center', color: 'var(--gray-500)', fontSize: 13 }}>Gagal memuat data dashboard</div>;

  const maxDist = data.max_distribusi || 1;
  const totalWithSalary = data.rentang_gaji.reduce((s, r) => s + r.count, 0) || 1;

  return (
    <div>
      {/* Row 1: Summary Cards - 8 widgets */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(170px,1fr))', gap: 8, marginBottom: 14 }}>
        {[
          { label: 'Total Grade Aktif', value: String(data.total_grade_aktif), bg: '#E3F2FD', color: '#1565C0' },
          { label: 'Jumlah Pegawai', value: `${data.total_employees} org`, bg: '#FFF3E0', color: '#E65100' },
          { label: 'Beban Gaji/bln', value: `Rp${fmt(data.total_beban_gaji_bulanan)}`, bg: '#E8F5E9', color: '#2E7D32' },
          { label: 'Rata-rata Gaji Grade', value: data.rata_gaji_per_grade.length > 0 ? `Rp${fmt(data.rata_gaji_per_grade.reduce((s, g) => s + g.avg_gaji, 0) / data.rata_gaji_per_grade.length)}` : 'Rp0', bg: '#F3E5F5', color: '#7B1FA2' },
          { label: 'Tunjangan/bln', value: `Rp${fmt(data.total_tunjangan_bulanan)}`, bg: '#E0F2F1', color: '#00695C' },
          { label: 'Potongan/bln', value: `Rp${fmt(data.total_potongan_bulanan)}`, bg: '#FCE4EC', color: '#C62828' },
          { label: 'Estimasi Payroll', value: `Rp${fmt(data.estimasi_payroll_bulan_berjalan)}`, bg: '#FFF8E1', color: '#F57F17' },
          { label: 'Rata-rata/Divisi', value: data.rata_gaji_per_divisi.length > 0 ? `Rp${fmt(data.rata_gaji_per_divisi.reduce((s, d) => s + d.avg_gaji, 0) / data.rata_gaji_per_divisi.length)}` : 'Rp0', bg: '#EDE7F6', color: '#4527A0' },
        ].map((w, i) => (
          <div key={i} style={{ background: w.bg, borderRadius: 8, padding: '10px 12px', transition: 'transform 0.15s, box-shadow 0.15s', cursor: 'default' }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = 'translateY(-1px)'; (e.currentTarget as HTMLElement).style.boxShadow = '0 2px 8px rgba(0,0,0,0.06)'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = ''; (e.currentTarget as HTMLElement).style.boxShadow = ''; }}>
            <div style={{ fontSize: 10, color: 'var(--gray-600)', marginBottom: 2 }}>{w.label}</div>
            <div style={{ fontSize: 16, fontWeight: 700, color: w.color }}>{w.value}</div>
          </div>
        ))}
      </div>

      {/* Row 2: Distribusi Jabatan + Komposisi Gaji */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 10, marginBottom: 14 }}>
        <div className="card" style={{ border: '1px solid #e8e8e8', borderRadius: 10, overflow: 'hidden' }}>
          <div style={{ padding: '8px 14px', fontWeight: 600, fontSize: 12, borderBottom: '1px solid #e8e8e8', background: '#fafbfc' }}>Distribusi Pegawai per Jabatan</div>
          <div style={{ padding: 10 }}>
            {data.distribusi_jabatan.length === 0 ? (
              <div style={{ padding: 16, textAlign: 'center', color: '#999', fontSize: 12 }}>Belum ada data</div>
            ) : data.distribusi_jabatan.map((d, i) => (
              <div key={i} style={{ marginBottom: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 2 }}>
                  <span style={{ fontWeight: 500 }}>{d.kategori.charAt(0).toUpperCase() + d.kategori.slice(1).replace('_', ' ')}</span>
                  <span style={{ fontWeight: 600 }}>{d.total}</span>
                </div>
                <div style={{ height: 7, background: '#eee', borderRadius: 4, overflow: 'hidden' }}>
                  <div style={{ width: `${(d.total / maxDist) * 100}%`, height: 7, background: 'linear-gradient(90deg, #1E88E5, #42A5F5)', borderRadius: 4, transition: 'width 0.3s ease' }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card" style={{ border: '1px solid #e8e8e8', borderRadius: 10, overflow: 'hidden' }}>
          <div style={{ padding: '8px 14px', fontWeight: 600, fontSize: 12, borderBottom: '1px solid #e8e8e8', background: '#fafbfc' }}>Komposisi Gaji (Pokok vs Tunjangan)</div>
          <div style={{ padding: 12 }}>
            {!data.komposisi_gaji || Object.keys(data.komposisi_gaji).length === 0 ? (
              <div style={{ padding: 16, textAlign: 'center', color: '#999', fontSize: 12 }}>Belum ada data payroll periode ini</div>
            ) : (
              <>
                <div style={{ display: 'flex', gap: 10, marginBottom: 10 }}>
                  {[
                    { label: 'Gaji Pokok', pct: (data.komposisi_gaji as any).gaji_pokok || 0, color: '#1565C0' },
                    { label: 'Tunjangan', pct: (data.komposisi_gaji as any).tunjangan || 0, color: '#43A047' },
                  ].map((item, i) => (
                    <div key={i} style={{ flex: 1, textAlign: 'center', padding: '8px 10px', borderRadius: 8, background: item.color + '15' }}>
                      <div style={{ fontSize: 18, fontWeight: 700, color: item.color }}>{item.pct}%</div>
                      <div style={{ fontSize: 11, color: '#555', marginTop: 2 }}>{item.label}</div>
                    </div>
                  ))}
                </div>
                <div style={{ height: 10, background: '#eee', borderRadius: 5, overflow: 'hidden', display: 'flex' }}>
                  <div style={{ width: `${(data.komposisi_gaji as any).gaji_pokok || 0}%`, height: 10, background: '#1565C0', borderRadius: '5px 0 0 5px', transition: 'width 0.3s' }} />
                  <div style={{ width: `${(data.komposisi_gaji as any).tunjangan || 0}%`, height: 10, background: '#43A047', borderRadius: '0 5px 5px 0', transition: 'width 0.3s' }} />
                </div>
                <div style={{ marginTop: 8, fontSize: 11, color: '#888', textAlign: 'center' }}>Total Bruto: Rp{fmt((data.komposisi_gaji as any).total_bruto || 0)}</div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Row 3: Sebaran Grade + Top 10 Grade */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 10, marginBottom: 14 }}>
        <div className="card" style={{ border: '1px solid #e8e8e8', borderRadius: 10, overflow: 'hidden' }}>
          <div style={{ padding: '8px 14px', fontWeight: 600, fontSize: 12, borderBottom: '1px solid #e8e8e8', background: '#fafbfc' }}>Sebaran Grade</div>
          <div style={{ padding: 8, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 6 }}>
            {data.sebaran_grade.length === 0 ? (
              <div style={{ padding: 16, textAlign: 'center', color: '#999', fontSize: 12, gridColumn: '1 / -1' }}>Belum ada grade aktif</div>
            ) : data.sebaran_grade.map((g, i) => (
              <div key={i} style={{ padding: '8px 10px', borderRadius: 8, background: '#f8f9ff', border: '1px solid #e8ecf1', transition: 'all 0.15s' }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = '#1565C0'; (e.currentTarget as HTMLElement).style.background = '#fff'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = '#e8ecf1'; (e.currentTarget as HTMLElement).style.background = '#f8f9ff'; }}>
                <div style={{ fontWeight: 700, fontSize: 13, color: '#1a1a2e' }}>{g.grade_code}</div>
                <div style={{ fontSize: 10, color: '#888', marginTop: 1 }}>{g.grade_name}</div>
                <div style={{ fontSize: 10, color: '#1565C0', marginTop: 2 }}>Rp{fmt(g.min_salary)} - Rp{fmt(g.max_salary)}</div>
                <div style={{ fontSize: 10, color: '#888' }}>Level {g.level || '-'} | {g.kategori}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="card" style={{ border: '1px solid #e8e8e8', borderRadius: 10, overflow: 'hidden' }}>
          <div style={{ padding: '8px 14px', fontWeight: 600, fontSize: 12, borderBottom: '1px solid #e8e8e8', background: '#fafbfc' }}>Top 10 Grade Terbanyak</div>
          <div style={{ padding: 8 }}>
            {data.top_10_grade.length === 0 ? (
              <div style={{ padding: 16, textAlign: 'center', color: '#999', fontSize: 12 }}>Belum ada data</div>
            ) : (
              <div style={{ display: 'grid', gap: 4 }}>
                {data.top_10_grade.map((g, i) => {
                  const maxTop = data.top_10_grade[0]?.total || 1;
                  return (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '5px 8px', borderRadius: 6, transition: 'background 0.15s' }}
                      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#f0f4ff'}
                      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = ''}>
                      <span style={{ fontSize: 11, fontWeight: 700, color: '#888', width: 18 }}>{i + 1}</span>
                      <span style={{ flex: 1, fontSize: 12, fontWeight: 600 }}>{g.grade_code}</span>
                      <span style={{ fontSize: 12, fontWeight: 700, color: '#1565C0' }}>{g.total}</span>
                      <div style={{ width: 60, height: 6, background: '#eee', borderRadius: 3, overflow: 'hidden' }}>
                        <div style={{ width: `${(g.total / maxTop) * 100}%`, height: 6, background: '#1565C0', borderRadius: 3 }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Row 4: Budget vs Realisasi + Rentang Gaji */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 10, marginBottom: 14 }}>
        <div className="card" style={{ border: '1px solid #e8e8e8', borderRadius: 10, overflow: 'hidden' }}>
          <div style={{ padding: '8px 14px', fontWeight: 600, fontSize: 12, borderBottom: '1px solid #e8e8e8', background: '#fafbfc' }}>Budget Payroll vs Realisasi ({data.periode.substring(0, 4)})</div>
          <div className="table-wrap" style={{ overflowX: 'auto' }}>
            <table className="employee-table" style={{ minWidth: 400, fontSize: 11 }}>
              <thead>
                <tr>
                  <th>Bulan</th>
                  <th>Budget</th>
                  <th>Realisasi</th>
                  <th>Selisih</th>
                </tr>
              </thead>
              <tbody>
                {data.budget_vs_realisasi.length === 0 ? (
                  <tr><td colSpan={4} style={{ textAlign: 'center', padding: 20, color: '#999' }}>Belum ada data</td></tr>
                ) : data.budget_vs_realisasi.map((m, i) => {
                  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
                  const monthIdx = parseInt(m.periode.split('-')[1]) - 1;
                  const selisih = m.budget - m.realisasi;
                  return (
                    <tr key={i} style={{ transition: 'background 0.15s' }}
                      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#f8f9ff'}
                      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = ''}>
                      <td style={{ fontWeight: 600 }}>{monthNames[monthIdx] || m.periode}</td>
                      <td>Rp{fmt(m.budget)}</td>
                      <td>Rp{fmt(m.realisasi)}</td>
                      <td style={{ color: selisih >= 0 ? '#2E7D32' : '#C62828', fontWeight: 600 }}>
                        {selisih >= 0 ? '' : '-'}Rp{fmt(Math.abs(selisih))}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card" style={{ border: '1px solid #e8e8e8', borderRadius: 10, overflow: 'hidden' }}>
          <div style={{ padding: '8px 14px', fontWeight: 600, fontSize: 12, borderBottom: '1px solid #e8e8e8', background: '#fafbfc' }}>Rentang Gaji Pegawai</div>
          <div style={{ padding: 10 }}>
            {data.rentang_gaji.length === 0 ? (
              <div style={{ padding: 16, textAlign: 'center', color: '#999', fontSize: 12 }}>Belum ada data</div>
            ) : data.rentang_gaji.map((r, i) => {
              const maxRentang = Math.max(...data.rentang_gaji.map(x => x.count), 1);
              return (
                <div key={i} style={{ marginBottom: 5 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 1 }}>
                    <span style={{ fontWeight: 500 }}>{r.label}</span>
                    <span style={{ fontWeight: 600 }}>{r.count} org ({r.persentase}%)</span>
                  </div>
                  <div style={{ height: 6, background: '#eee', borderRadius: 3, overflow: 'hidden' }}>
                    <div style={{ width: `${(r.count / maxRentang) * 100}%`, height: 6, background: i < 2 ? '#E65100' : i < 4 ? '#1565C0' : '#2E7D32', borderRadius: 3, transition: 'width 0.3s' }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Row 5: Kenaikan Gaji Tahunan */}
      <div className="card" style={{ border: '1px solid #e8e8e8', borderRadius: 10, overflow: 'hidden', marginBottom: 14 }}>
        <div style={{ padding: '8px 14px', fontWeight: 600, fontSize: 12, borderBottom: '1px solid #e8e8e8', background: '#fafbfc' }}>Kenaikan Gaji Tahunan (Year-over-Year)</div>
        <div className="table-wrap" style={{ overflowX: 'auto' }}>
          <table className="employee-table" style={{ minWidth: 500, fontSize: 11 }}>
            <thead>
              <tr>
                <th>Tahun</th>
                <th>Rata-rata Gaji Pokok</th>
                <th>Rata-rata THP</th>
                <th>Jml Pegawai</th>
                <th>Pertumbuhan</th>
              </tr>
            </thead>
            <tbody>
              {data.kenaikan_gaji_tahunan.length === 0 ? (
                <tr><td colSpan={5} style={{ textAlign: 'center', padding: 20, color: '#999' }}>Belum ada data tahunan</td></tr>
              ) : data.kenaikan_gaji_tahunan.map((y, i) => {
                const prev = data.kenaikan_gaji_tahunan[i - 1];
                const growth = prev ? ((y.avg_gaji - prev.avg_gaji) / prev.avg_gaji * 100) : 0;
                return (
                  <tr key={i} style={{ transition: 'background 0.15s' }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#f8f9ff'}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = ''}>
                    <td style={{ fontWeight: 600 }}>{y.tahun}</td>
                    <td>Rp{fmt(y.avg_gaji)}</td>
                    <td>Rp{fmt(y.avg_thp)}</td>
                    <td>{y.emp_count}</td>
                    <td style={{ fontWeight: 600, color: growth >= 0 ? '#2E7D32' : '#C62828' }}>
                      {growth >= 0 ? '+' : ''}{growth.toFixed(1)}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Row 6: Notifikasi */}
      <div className="card" style={{ border: '1px solid #e8e8e8', borderRadius: 10, overflow: 'hidden' }}>
        <div style={{ padding: '8px 14px', fontWeight: 600, fontSize: 12, borderBottom: '1px solid #e8e8e8', background: '#fafbfc' }}>Notifikasi</div>
        <div style={{ padding: 10 }}>
          {data.grade_tanpa_struktur.length > 0 && (
            <div style={{ background: '#FFF3E0', padding: '8px 12px', borderRadius: 6, fontSize: 12, color: '#E65100', marginBottom: 6 }}>
              <div style={{ fontWeight: 600, marginBottom: 3 }}>Grade belum memiliki struktur gaji:</div>
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                {data.grade_tanpa_struktur.map((g, i) => (
                  <span key={i} style={{ background: '#fff', padding: '1px 8px', borderRadius: 4, fontSize: 11, color: '#E65100', fontWeight: 500, border: '1px solid #FFE0B2' }}>
                    {g.grade_code}{g.grade_name ? ` (${g.grade_name})` : ''}
                  </span>
                ))}
              </div>
            </div>
          )}
          {data.grade_tanpa_struktur.length === 0 && (
            <div style={{ background: '#E8F5E9', padding: '8px 12px', borderRadius: 6, fontSize: 12, color: '#2E7D32', marginBottom: 6 }}>
              Semua grade sudah memiliki struktur gaji
            </div>
          )}
          {data.tier_akan_berakhir.length > 0 && (
            <div style={{ background: '#FFF3E0', padding: '8px 12px', borderRadius: 6, fontSize: 12, color: '#E65100' }}>
              <div style={{ fontWeight: 600, marginBottom: 3 }}>Struktur gaji akan berakhir (30 hari):</div>
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                {data.tier_akan_berakhir.map((t, i) => (
                  <span key={i} style={{ background: '#fff', padding: '1px 8px', borderRadius: 4, fontSize: 11, color: '#E65100', fontWeight: 500, border: '1px solid #FFE0B2' }}>
                    {t.nama || t.grade_code} - {t.position_name} (sampai {new Date(t.berlaku_sampai).toLocaleDateString('id-ID')})
                  </span>
                ))}
              </div>
            </div>
          )}
          {data.tier_akan_berakhir.length === 0 && data.grade_tanpa_struktur.length === 0 && (
            <div style={{ padding: 8, textAlign: 'center', color: '#999', fontSize: 12 }}>Tidak ada notifikasi</div>
          )}
        </div>
      </div>
    </div>
  );
}
