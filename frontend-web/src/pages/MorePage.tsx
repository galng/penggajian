import { useState, useCallback, useEffect, useRef } from 'react';
import { usePermission } from '../hooks/usePermission';
import api from '../services/api';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

const ROLE_LABELS: Record<string, string> = {
  super_administrator: 'Super Administrator',
  direktur_utama: 'Direktur Utama',
  direktur_operasional: 'Direktur Operasional',
  direktur_bisnis: 'Direktur Bisnis',
  komisaris: 'Komisaris',
  hrd: 'HRD',
  sdi: 'SDI',
  accounting: 'Accounting',
  finance: 'Finance',
  kepala_divisi: 'Kepala Divisi',
  kepala_cabang: 'Kepala Cabang',
  kepala_kantor_kas: 'Kepala Kantor Kas',
  supervisor: 'Supervisor',
  auditor_internal: 'Auditor Internal',
  spi: 'SPI',
  it_administrator: 'IT Administrator',
  pegawai: 'Pegawai',
};

const ROLE_ORDER = ['super_administrator', 'direktur_utama', 'direktur_operasional', 'direktur_bisnis', 'komisaris', 'hrd', 'sdi', 'accounting', 'finance', 'kepala_divisi', 'kepala_cabang', 'kepala_kantor_kas', 'supervisor', 'auditor_internal', 'spi', 'it_administrator', 'pegawai'];

const MANAGED_ROLES = [
  'super_administrator',
  'direktur_utama',
  'direktur_operasional',
  'direktur_bisnis',
  'hrd',
  'sdi',
  'accounting',
  'finance',
  'auditor_internal',
  'spi',
  'it_administrator',
  'pegawai',
];

const MENU_GROUPS = [
  {
    label: 'Modul Penggajian',
    items: [
      { key: 'gaji', label: 'Semua Gaji' },
      { key: 'thr', label: 'THR' },
      { key: 'pph21', label: 'PPh 21' },
      { key: 'pph21-setting', label: 'Setting PPh 21' },
      { key: 'bpjs', label: 'BPJS' },
      { key: 'produktivitas', label: 'Absensi + Insentif' },
      { key: 'lembur', label: 'Detail Lembur' },
      { key: 'insentif', label: 'Insentif Deposito' },
      { key: 'slip-gaji', label: 'Slip Gaji' },
      { key: 'pinjaman', label: 'Pinjaman' },
    ],
  },
  {
    label: 'Data & Master',
    items: [
      { key: 'pegawai', label: 'Data Pegawai' },
      { key: 'grade-gaji', label: 'Setting Grade Gaji' },
      { key: 'komponen-penghasilan', label: 'Komponen Penghasilan' },
      { key: 'komponen-potongan', label: 'Komponen Potongan' },
      { key: 'setting', label: 'Setting Gaji' },
      { key: 'setting-penggajian', label: 'Setting Penggajian' },
    ],
  },
  {
    label: 'Sistem',
    items: [
      { key: 'dashboard', label: 'Dashboard' },
      { key: 'audit-log', label: 'Audit Log' },
      { key: 'lainnya', label: 'Setting System' },
    ],
  },
];

const PERMISSION_FIELDS = [
  { key: 'canVerify', label: 'Verifikasi' },
  { key: 'canApprove', label: 'Menyetujui' },
  { key: 'canPay', label: 'Membayar' },
  { key: 'canManageUsers', label: 'Kelola Pengguna' },
  { key: 'canManageSettings', label: 'Kelola Pengaturan' },
  { key: 'canCrud', label: 'Tambah/Ubah' },
  { key: 'canDelete', label: 'Hapus' },
  { key: 'canPublish', label: 'Publikasi' },
  { key: 'canGenerate', label: 'Generate' },
  { key: 'canExport', label: 'Ekspor' },
  { key: 'canPrint', label: 'Cetak' },
];

interface Settings {
  company_name?: string;
  company_email?: string;
  company_phone?: string;
  company_website?: string;
  company_address?: string;
  company_notes?: string;
  geo_fencing_enabled?: string;
  geo_radius_meters?: string;
  office_latitude?: string;
  office_longitude?: string;
  favicon?: string;
  logo?: string;
  logo_light?: string;
  [key: string]: string | undefined;
}

interface LandingData {
  hero: { badge: string; title: string; subtitle: string; cta1: string; cta2: string; note: string };
  stats: { value: string; label: string }[];
  features: { title: string; desc: string; color: string }[];
  modules: { title: string; desc: string; roles: string }[];
  security: { title: string; subtitle: string; items: { title: string; desc: string }[] };
  workflow: { title: string; desc: string }[];
  roles: { name: string; desc: string; color: string }[];
}

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  employee?: { nik?: string };
}

interface FormData {
  name: string;
  email: string;
  password: string;
  role: string;
}

export default function MorePage() {
  const { can, hasMenu, role } = usePermission();
  const [tab, setTab] = useState('pengaturan');
  const [settings, setSettings] = useState<Settings>({});
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [snackbar, setSnackbar] = useState('');
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editUser, setEditUser] = useState<User | null>(null);
  const [form, setForm] = useState<FormData>({ name: '', email: '', password: '', role: 'pegawai' });
  const [saving, setSaving] = useState(false);
  const [landing, setLanding] = useState<LandingData | null>(null);
  const [landingSaving, setLandingSaving] = useState(false);
  const [rolePerms, setRolePerms] = useState<Record<string, unknown>>({});
  const [selectedRole, setSelectedRole] = useState('super_administrator');
  const [roleForm, setRoleForm] = useState<Record<string, unknown>>({});
  const [roleSaving, setRoleSaving] = useState(false);
  const printRef = useRef<HTMLDivElement | null>(null);

  const fetchLanding = useCallback(async () => {
    try {
      const res = await api.get('/landing-content/admin');
      setLanding(res.data.data);
    } catch { /* use defaults */ }
  }, []);

  const fetchSettings = useCallback(async () => {
    try {
      const res = await api.get('/settings');
      setSettings(res.data.data || {});
    } catch (err: unknown) {
      setSnackbar((err as { message?: string }).message || 'Gagal memuat pengaturan');
    }
  }, []);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/users', { params: { per_page: 100 } });
      setUsers(res.data.data?.data || res.data.data || []);
    } catch (err: unknown) {
      setSnackbar((err as { message?: string }).message || 'Gagal memuat data user');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchRolePerms = useCallback(async () => {
    try {
      const res = await api.get('/settings');
      const raw = res.data.data?.role_permissions;
      if (raw) {
        const parsed = JSON.parse(raw);
        setRolePerms(parsed);
        const firstKey = Object.keys(parsed).find(k => MANAGED_ROLES.includes(k)) || MANAGED_ROLES[0];
        setSelectedRole(firstKey);
        const p = parsed[firstKey] || {};
        setRoleForm({ ...p, menus: [...(p.menus || [])] });
      }
    } catch { /* use defaults */ }
  }, []);

  useEffect(() => {
    fetchSettings();
    if (role === 'super_administrator') {
      fetchRolePerms();
      fetchUsers();
    }
    fetchLanding();
  }, [role, fetchSettings, fetchUsers, fetchLanding, fetchRolePerms]);

  const handleSettingChange = (key: string, value: string) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const handleSaveSettings = async () => {
    setSaving(true);
    try {
      const res = await api.put('/settings', { settings });
      setSnackbar(res.data.message || 'Pengaturan berhasil disimpan');
    } catch (err: unknown) {
      setSnackbar((err as { response?: { data?: { message?: string } }; message?: string }).response?.data?.message || (err as { message?: string }).message || 'Gagal menyimpan pengaturan');
    } finally {
      setSaving(false);
    }
  };

  const handleUpload = async (key: string, file: File) => {
    setUploadingKey(key);
    try {
      const formData = new FormData();
      formData.append('key', key);
      formData.append('file', file);
      const res = await api.post('/settings/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const value = res.data.data?.value;
      if (value) {
        setSettings(prev => ({ ...prev, [key]: value }));
      }
      setSnackbar(res.data.message || `${key} berhasil diupload`);
    } catch (err: unknown) {
      setSnackbar((err as { response?: { data?: { message?: string } }; message?: string }).response?.data?.message || (err as { message?: string }).message || 'Gagal upload');
    } finally {
      setUploadingKey(null);
    }
  };

  const openModal = (user: User | null = null) => {
    if (user) {
      setEditUser(user);
      setForm({ name: user.name, email: user.email, password: '', role: user.role || 'pegawai' });
    } else {
      setEditUser(null);
      setForm({ name: '', email: '', password: '', role: 'pegawai' });
    }
    setShowModal(true);
  };

  const handleSaveUser = async () => {
    if (!form.name || !form.email) {
      setSnackbar('Nama dan Email harus diisi');
      return;
    }
    setSaving(true);
    try {
      if (editUser) {
        const payload = { ...form };
        if (!payload.password) delete payload.password;
        await api.put(`/users/${editUser.id}`, payload);
        setSnackbar('User berhasil diperbarui');
      } else {
        await api.post('/users', form);
        setSnackbar('User berhasil dibuat');
      }
      setShowModal(false);
      fetchUsers();
    } catch (err: unknown) {
      setSnackbar((err as { response?: { data?: { message?: string } }; message?: string }).response?.data?.message || (err as { message?: string }).message || 'Gagal menyimpan user');
    } finally {
      setSaving(false);
    }
  };

  const handleRoleSave = async () => {
    setRoleSaving(true);
    try {
      const updated = { ...rolePerms, [selectedRole]: roleForm };
      await api.put('/settings', { settings: { role_permissions: JSON.stringify(updated) } });
      setRolePerms(updated);
      setSnackbar('Hak akses role berhasil disimpan');
    } catch (err: unknown) {
      setSnackbar((err as { response?: { data?: { message?: string } }; message?: string }).response?.data?.message || (err as { message?: string }).message || 'Gagal menyimpan');
    } finally {
      setRoleSaving(false);
    }
  };

  const handleRoleChange = (field: string, value: boolean | string[]) => {
    setRoleForm(prev => ({ ...prev, [field]: value }));
  };

  const toggleMenu = (menuKey: string) => {
    const current = (roleForm.menus as string[]) || [];
    const updated = current.includes(menuKey)
      ? current.filter(k => k !== menuKey)
      : [...current, menuKey];
    handleRoleChange('menus', updated);
  };

  const handleDeleteUser = async (user: User) => {
    if (!window.confirm(`Hapus user "${user.name}"?`)) return;
    setSaving(true);
    try {
      await api.delete(`/users/${user.id}`);
      setSnackbar('User berhasil dihapus');
      fetchUsers();
    } catch (err: unknown) {
      setSnackbar((err as { response?: { data?: { message?: string } }; message?: string }).response?.data?.message || (err as { message?: string }).message || 'Gagal menghapus user');
    } finally {
      setSaving(false);
    }
  };

  const sortedUsers = [...users].sort((a, b) => {
    const ai = ROLE_ORDER.indexOf(a.role);
    const bi = ROLE_ORDER.indexOf(b.role);
    return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
  });

  const formatDate = () => {
    const d = new Date();
    const months = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
  };

  const generatePDF = () => {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const margin = 15;

    doc.saveGraphicsState();
    doc.setGState(new doc.GState({ opacity: 0.06 }));
    doc.setFontSize(36);
    doc.setTextColor(0, 0, 0);
    doc.text('Dokumen Digital', pageW / 2, pageH / 2, { align: 'center', angle: 45 });
    doc.restoreGraphicsState();

    let y = margin + 10;

    if (tab === 'pengaturan') {
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('Pengaturan Sistem', pageW / 2, y, { align: 'center' });
      y += 8;
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.text(`Dicetak: ${formatDate()}`, pageW - margin, y, { align: 'right' });
      y += 6;

      const rows = [
        ['Nama Perusahaan', settings.company_name || '-'],
        ['Email', settings.company_email || '-'],
        ['Telepon', settings.company_phone || '-'],
        ['Website', settings.company_website || '-'],
        ['Alamat', settings.company_address || '-'],
        ['Keterangan', settings.company_notes || '-'],
      ];

      doc.autoTable({
        startY: y,
        head: [['Pengaturan', 'Nilai']],
        body: rows,
        theme: 'striped',
        styles: { fontSize: 9, cellPadding: 4 },
        headStyles: { fillColor: [13, 71, 161], textColor: 255, fontStyle: 'bold' },
        columnStyles: { 0: { cellWidth: 50 }, 1: { cellWidth: 'auto' } },
        margin: { left: margin, right: margin },
      });

      y = doc.lastAutoTable.finalY + 10;

      const sigW = 55;
      const sigStartX = (pageW - sigW * 2) / 2;
      ['Dibuat Oleh', 'Mengetahui'].forEach((label, i) => {
        const x = sigStartX + i * (sigW + 15);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.text(label, x + sigW / 2, y, { align: 'center' });
        doc.line(x, y + 20, x + sigW, y + 20);
        doc.setFontSize(8);
        doc.text('(........................)', x + sigW / 2, y + 25, { align: 'center' });
      });
    } else {
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('Manajemen Pengguna', pageW / 2, y, { align: 'center' });
      y += 8;
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.text(`Dicetak: ${formatDate()}`, pageW - margin, y, { align: 'right' });
      y += 2;

      const bodyRows = sortedUsers.map((u, i) => [
        String(i + 1),
        u.name,
        u.email,
        ROLE_LABELS[u.role] || u.role,
        u.employee ? (u.employee.nik || 'Terhubung') : 'Mandiri',
      ]);

      doc.autoTable({
        startY: y + 2,
        head: [['No', 'Nama', 'Email', 'Role', 'Status']],
        body: bodyRows,
        theme: 'striped',
        styles: { fontSize: 8, cellPadding: 3 },
        headStyles: { fillColor: [13, 71, 161], textColor: 255, fontStyle: 'bold' },
        columnStyles: { 0: { cellWidth: 10 }, 3: { cellWidth: 35 }, 4: { cellWidth: 25 } },
        margin: { left: margin, right: margin },
      });

      y = doc.lastAutoTable.finalY + 10;

      const sigW = 55;
      const sigStartX = (pageW - sigW * 2) / 2;
      ['Dibuat Oleh', 'Mengetahui'].forEach((label, i) => {
        const x = sigStartX + i * (sigW + 15);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.text(label, x + sigW / 2, y, { align: 'center' });
        doc.line(x, y + 20, x + sigW, y + 20);
        doc.setFontSize(8);
        doc.text('(........................)', x + sigW / 2, y + 25, { align: 'center' });
      });
    }

    doc.setFontSize(7);
    doc.setTextColor(150);
    const title = tab === 'pengaturan' ? 'Pengaturan_Sistem' : 'Manajemen_Pengguna';
    doc.text(`Dokumen: ${title} | ${formatDate()}`, margin, pageH - 8);

    doc.save(`${title}_${formatDate().replace(/\s/g, '_')}.pdf`);
  };

  const handleCetak = () => {
    window.print();
  };

  const sortedUsersList = sortedUsers;

  return (
    <div className="more-page">
      <div className="page-header">
        <h2>Lainnya</h2>
        <div className="flex gap-4">
          <button className="btn btn-primary" onClick={generatePDF}>Download PDF</button>
          <button className="btn btn-outline" onClick={handleCetak}>Cetak</button>
        </div>
      </div>
      <div className="page-body">
        <div className="tab-bar no-print">
          <button className={`tab-btn ${tab === 'pengaturan' ? 'active' : ''}`} onClick={() => setTab('pengaturan')}>
            Pengaturan Sistem
          </button>
          <button className={`tab-btn ${tab === 'landing' ? 'active' : ''}`} onClick={() => setTab('landing')}>
            Landing Page
          </button>
          <button className={`tab-btn ${tab === 'users' ? 'active' : ''}`} onClick={() => setTab('users')}>
            Manajemen Pengguna
          </button>
          {hasMenu('audit-log') && (
            <button className={`tab-btn ${tab === 'audit-log' ? 'active' : ''}`} onClick={() => setTab('audit-log')}>
              Audit Log
            </button>
          )}
          {can('canManageSettings') && (
            <button className={`tab-btn ${tab === 'role-perms' ? 'active' : ''}`} onClick={() => setTab('role-perms')}>
              Hak Akses Role
            </button>
          )}
        </div>

        <div ref={printRef} id="more-print-area">
          {tab === 'pengaturan' && (
            <div className="card">
              <div className="card-header no-print">
                <h3>Pengaturan Sistem</h3>
                {can('canCrud') && (
                  <button className="btn btn-primary" onClick={handleSaveSettings} disabled={saving}>
                    {saving ? 'Menyimpan...' : 'Simpan'}
                  </button>
                )}
              </div>
              <div className="card-body">
                <div className="form-row">
                  <div className="form-group">
                    <label>Nama Perusahaan</label>
                    <input className="form-input" value={settings.company_name || ''} onChange={e => handleSettingChange('company_name', e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label>Email Perusahaan</label>
                    <input className="form-input" type="email" value={settings.company_email || ''} onChange={e => handleSettingChange('company_email', e.target.value)} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Telepon</label>
                    <input className="form-input" value={settings.company_phone || ''} onChange={e => handleSettingChange('company_phone', e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label>Website</label>
                    <input className="form-input" value={settings.company_website || ''} onChange={e => handleSettingChange('company_website', e.target.value)} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Keterangan</label>
                    <textarea className="form-textarea" rows={3} value={settings.company_notes || ''} onChange={e => handleSettingChange('company_notes', e.target.value)} placeholder="Catatan tambahan..." />
                  </div>
                </div>

                <div className="card" style={{ marginTop: 24 }}>
                  <div className="card-header no-print">
                    <h4 style={{ margin: 0, marginBottom: 4 }}>Pengaturan Geo-Fence</h4>
                    <span style={{ fontSize: 11, color: '#888' }}>Batasi akses approve/pay hanya di lokasi kantor</span>
                  </div>
                  <div className="card-body" style={{ paddingBottom: 12 }}>
                    <div className="form-row">
                      <div className="form-group">
                        <label>Aktifkan Geo-Fence</label>
                        <select className="form-select" value={settings.geo_fencing_enabled || 'false'} onChange={e => handleSettingChange('geo_fencing_enabled', e.target.value)}>
                          <option value="true">Ya</option>
                          <option value="false">Tidak</option>
                        </select>
                      </div>
                      <div className="form-group">
                        <label>Radius (meter)</label>
                        <input className="form-input" type="number" value={settings.geo_radius_meters || '100'} onChange={e => handleSettingChange('geo_radius_meters', e.target.value)} />
                      </div>
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label>Latitude Kantor</label>
                        <input className="form-input" type="number" step="any" value={settings.office_latitude || ''} onChange={e => handleSettingChange('office_latitude', e.target.value)} placeholder="-5.4500" />
                      </div>
                      <div className="form-group">
                        <label>Longitude Kantor</label>
                        <input className="form-input" type="number" step="any" value={settings.office_longitude || ''} onChange={e => handleSettingChange('office_longitude', e.target.value)} placeholder="105.2667" />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="card" style={{ marginTop: 24 }}>
                  <div className="card-header">
                    <h4 style={{ margin: 0 }}>Logo & Favicon</h4>
                  </div>
                  <div className="card-body">
                    <div className="form-row">
                      <div className="form-group">
                        <label>Favicon (ico/png, max 512KB)</label>
                        <div className="flex gap-4" style={{ alignItems: 'center', flexWrap: 'wrap' }}>
                          {settings.favicon && (
                            <img src={settings.favicon} alt="favicon" style={{ width: 32, height: 32, border: '1px solid #ddd', borderRadius: 4 }} />
                          )}
                          <input type="file" accept=".ico,.png" onChange={e => e.target.files?.[0] && handleUpload('favicon', e.target.files[0])} />
                          {uploadingKey === 'favicon' && <span className="spinner" style={{ width: 16, height: 16 }} />}
                        </div>
                      </div>
                      <div className="form-group">
                        <label>Logo (png/jpg/svg, max 512KB)</label>
                        <div className="flex gap-4" style={{ alignItems: 'center', flexWrap: 'wrap' }}>
                          {settings.logo && (
                            <img src={settings.logo} alt="logo" style={{ height: 36, border: '1px solid #ddd', borderRadius: 4 }} />
                          )}
                          <input type="file" accept="image/*" onChange={e => e.target.files?.[0] && handleUpload('logo', e.target.files[0])} />
                          {uploadingKey === 'logo' && <span className="spinner" style={{ width: 16, height: 16 }} />}
                        </div>
                      </div>
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label>Logo Light (untuk bg gelap, png/jpg/svg, max 512KB)</label>
                        <div className="flex gap-4" style={{ alignItems: 'center', flexWrap: 'wrap' }}>
                          {settings.logo_light && (
                            <img src={settings.logo_light} alt="logo light" style={{ height: 36, border: '1px solid #ddd', borderRadius: 4, background: '#333' }} />
                          )}
                          <input type="file" accept="image/*" onChange={e => e.target.files?.[0] && handleUpload('logo_light', e.target.files[0])} />
                          {uploadingKey === 'logo_light' && <span className="spinner" style={{ width: 16, height: 16 }} />}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'landing' && landing && (
            <div className="card">
              <div className="card-header no-print">
                <h3>Konten Landing Page — SaaS Payroll</h3>
                <div className="flex gap-2">
                  <a href="/" target="_blank" className="btn btn-outline btn-sm">Preview Landing</a>
                  {can('canCrud') && (
                    <button className="btn btn-primary" onClick={async () => {
                      setLandingSaving(true);
                      try {
                        const res = await api.put('/landing-content', landing);
                        setSnackbar(res.data.message || 'Konten landing page berhasil disimpan');
                      } catch (err: unknown) {
                        setSnackbar((err as { response?: { data?: { message?: string } }; message?: string }).response?.data?.message || (err as { message?: string }).message || 'Gagal menyimpan');
                      } finally { setLandingSaving(false); }
                    }} disabled={landingSaving}>
                      {landingSaving ? 'Menyimpan...' : 'Simpan Semua'}
                    </button>
                  )}
                </div>
              </div>
              <div className="card-body">
                <p style={{ fontSize:12, color:'#64748b', marginBottom:16, background:'#f0f9ff', padding:'8px 10px', borderRadius:6, border:'1px solid #bae6fd' }}>
                  Edit konten yang tampil di <strong>LandingPage.tsx</strong> (Hero, Fitur, Modul, Keamanan, Alur, Role). Perubahan langsung tampil di halaman <code>/</code> setelah disimpan. Icon otomatis dari urutan (tidak perlu diisi).
                </p>
                {/* Hero */}
                <div className="card" style={{ marginBottom: 16, border:'1px solid #e0f2fe' }}>
                  <div className="card-header"><h4>Hero Section</h4></div>
                  <div className="card-body">
                    <div className="form-row">
                      <div className="form-group" style={{ flex:1 }}><label>Badge (OFFLINE • HARDENED)</label><input className="form-input" value={landing.hero.badge} onChange={e => setLanding({ ...landing, hero: { ...landing.hero, badge: e.target.value } })} /></div>
                      <div className="form-group" style={{ flex:1 }}><label>Judul</label><input className="form-input" value={landing.hero.title} onChange={e => setLanding({ ...landing, hero: { ...landing.hero, title: e.target.value } })} /></div>
                    </div>
                    <div className="form-group"><label>Subtitle (PT BPRS ...)</label><input className="form-input" value={landing.hero.subtitle} onChange={e => setLanding({ ...landing, hero: { ...landing.hero, subtitle: e.target.value } })} /></div>
                    <div className="form-row">
                      <div className="form-group"><label>CTA 1 (Masuk Dashboard)</label><input className="form-input" value={landing.hero.cta1} onChange={e => setLanding({ ...landing, hero: { ...landing.hero, cta1: e.target.value } })} /></div>
                      <div className="form-group"><label>CTA 2 (Lihat Modul)</label><input className="form-input" value={landing.hero.cta2} onChange={e => setLanding({ ...landing, hero: { ...landing.hero, cta2: e.target.value } })} /></div>
                    </div>
                    <div className="form-group"><label>Note (• Tanpa Internet ...)</label><input className="form-input" value={landing.hero.note} onChange={e => setLanding({ ...landing, hero: { ...landing.hero, note: e.target.value } })} /></div>
                  </div>
                </div>

                {/* Stats */}
                <div className="card" style={{ marginBottom: 16 }}>
                  <div className="card-header"><h4>Statistik (4 kartu di Hero)</h4></div>
                  <div className="card-body">
                    {landing.stats.map((s, i) => (
                      <div key={i} className="form-row" style={{ marginBottom: 8, alignItems: 'end' }}>
                        <div className="form-group" style={{ flex: 1 }}><label>Nilai</label><input className="form-input" value={s.value} onChange={e => { const items=[...landing.stats]; items[i]={...items[i], value:e.target.value}; setLanding({...landing, stats:items}); }} placeholder="17" /></div>
                        <div className="form-group" style={{ flex: 2 }}><label>Label</label><input className="form-input" value={s.label} onChange={e => { const items=[...landing.stats]; items[i]={...items[i], label:e.target.value}; setLanding({...landing, stats:items}); }} placeholder="Role Akses" /></div>
                        {can('canDelete') && <button className="btn btn-sm btn-danger" style={{ marginBottom: 14 }} onClick={() => setLanding({ ...landing, stats: landing.stats.filter((_, idx) => idx !== i) })}>Hapus</button>}
                      </div>
                    ))}
                    {can('canCrud') && <button className="btn btn-sm btn-outline" onClick={() => setLanding({ ...landing, stats: [...landing.stats, { value: '', label: '' }] })}>+ Tambah Stat</button>}
                  </div>
                </div>

                {/* Features */}
                <div className="card" style={{ marginBottom: 16 }}>
                  <div className="card-header"><h4>Fitur Unggulan (6 kartu)</h4></div>
                  <div className="card-body">
                    {landing.features.map((f, i) => (
                      <div key={i} style={{ border: '1px solid #eee', borderRadius: 8, padding: 12, marginBottom: 8 }}>
                        <div className="flex justify-between" style={{ marginBottom: 8 }}><strong>Fitur #{i + 1}</strong>{can('canDelete') && <button className="btn btn-sm btn-danger" onClick={() => setLanding({ ...landing, features: landing.features.filter((_, idx) => idx !== i) })}>Hapus</button>}</div>
                        <div className="form-row">
                          <div className="form-group" style={{ flex:2 }}><label>Judul</label><input className="form-input" value={f.title} onChange={e => { const items=[...landing.features]; items[i]={...items[i], title:e.target.value}; setLanding({...landing, features:items}); }} /></div>
                          <div className="form-group" style={{ flex:1 }}><label>Warna</label><input className="form-input" value={f.color} onChange={e => { const items=[...landing.features]; items[i]={...items[i], color:e.target.value}; setLanding({...landing, features:items}); }} placeholder="#0ea5e9" /></div>
                        </div>
                        <div className="form-group"><label>Deskripsi</label><textarea className="form-textarea" rows={2} value={f.desc} onChange={e => { const items=[...landing.features]; items[i]={...items[i], desc:e.target.value}; setLanding({...landing, features:items}); }} /></div>
                      </div>
                    ))}
                    {can('canCrud') && <button className="btn btn-sm btn-outline" onClick={() => setLanding({ ...landing, features: [...landing.features, { title: '', desc: '', color: '#0ea5e9' }] })}>+ Tambah Fitur</button>}
                  </div>
                </div>

                {/* Modules */}
                <div className="card" style={{ marginBottom: 16 }}>
                  <div className="card-header"><h4>Modul Lengkap (8 kartu)</h4></div>
                  <div className="card-body">
                    {landing.modules.map((m, i) => (
                      <div key={i} style={{ border: '1px solid #eee', borderRadius: 8, padding: 12, marginBottom: 8 }}>
                        <div className="flex justify-between" style={{ marginBottom: 8 }}><strong>Modul #{i + 1}</strong>{can('canDelete') && <button className="btn btn-sm btn-danger" onClick={() => setLanding({ ...landing, modules: landing.modules.filter((_, idx) => idx !== i) })}>Hapus</button>}</div>
                        <div className="form-group"><label>Judul</label><input className="form-input" value={m.title} onChange={e => { const items=[...landing.modules]; items[i]={...items[i], title:e.target.value}; setLanding({...landing, modules:items}); }} /></div>
                        <div className="form-group"><label>Deskripsi</label><input className="form-input" value={m.desc} onChange={e => { const items=[...landing.modules]; items[i]={...items[i], desc:e.target.value}; setLanding({...landing, modules:items}); }} /></div>
                        <div className="form-group"><label>Roles (finance • accounting)</label><input className="form-input" value={m.roles} onChange={e => { const items=[...landing.modules]; items[i]={...items[i], roles:e.target.value}; setLanding({...landing, modules:items}); }} /></div>
                      </div>
                    ))}
                    {can('canCrud') && <button className="btn btn-sm btn-outline" onClick={() => setLanding({ ...landing, modules: [...landing.modules, { title: '', desc: '', roles: '' }] })}>+ Tambah Modul</button>}
                  </div>
                </div>

                {/* Security */}
                <div className="card" style={{ marginBottom: 16 }}>
                  <div className="card-header"><h4>Keamanan Hardened</h4></div>
                  <div className="card-body">
                    <div className="form-group"><label>Judul</label><input className="form-input" value={landing.security.title} onChange={e => setLanding({...landing, security:{...landing.security, title:e.target.value}})} /></div>
                    <div className="form-group"><label>Subtitle</label><input className="form-input" value={landing.security.subtitle} onChange={e => setLanding({...landing, security:{...landing.security, subtitle:e.target.value}})} /></div>
                    {landing.security.items.map((s,i)=>(
                      <div key={i} style={{ border:'1px solid #eee', borderRadius:8, padding:12, marginBottom:8 }}>
                        <div className="flex justify-between" style={{ marginBottom:8 }}><strong>Item #{i+1}</strong>{can('canDelete') && <button className="btn btn-sm btn-danger" onClick={()=>{ const items=[...landing.security.items]; items.splice(i,1); setLanding({...landing, security:{...landing.security, items}}); }}>Hapus</button>}</div>
                        <div className="form-group"><label>Judul</label><input className="form-input" value={s.title} onChange={e=>{ const items=[...landing.security.items]; items[i]={...items[i], title:e.target.value}; setLanding({...landing, security:{...landing.security, items}}); }} /></div>
                        <div className="form-group"><label>Deskripsi</label><input className="form-input" value={s.desc} onChange={e=>{ const items=[...landing.security.items]; items[i]={...items[i], desc:e.target.value}; setLanding({...landing, security:{...landing.security, items}}); }} /></div>
                      </div>
                    ))}
                    {can('canCrud') && <button className="btn btn-sm btn-outline" onClick={()=> setLanding({...landing, security:{...landing.security, items:[...landing.security.items, {title:'',desc:''}]}})}>+ Tambah Item</button>}
                  </div>
                </div>

                {/* Workflow */}
                <div className="card" style={{ marginBottom: 16 }}>
                  <div className="card-header"><h4>Alur Kerja 4 Langkah</h4></div>
                  <div className="card-body">
                    {landing.workflow.map((w,i)=>(
                      <div key={i} style={{ border:'1px solid #eee', borderRadius:8, padding:12, marginBottom:8 }}>
                        <div className="flex justify-between" style={{ marginBottom:8 }}><strong>Langkah #{i+1}</strong>{can('canDelete') && <button className="btn btn-sm btn-danger" onClick={()=> setLanding({...landing, workflow: landing.workflow.filter((_,idx)=>idx!==i)})}>Hapus</button>}</div>
                        <div className="form-group"><label>Judul</label><input className="form-input" value={w.title} onChange={e=>{ const items=[...landing.workflow]; items[i]={...items[i], title:e.target.value}; setLanding({...landing, workflow:items}); }} /></div>
                        <div className="form-group"><label>Deskripsi</label><input className="form-input" value={w.desc} onChange={e=>{ const items=[...landing.workflow]; items[i]={...items[i], desc:e.target.value}; setLanding({...landing, workflow:items}); }} /></div>
                      </div>
                    ))}
                    {can('canCrud') && <button className="btn btn-sm btn-outline" onClick={()=> setLanding({...landing, workflow:[...landing.workflow, {title:'',desc:''}]})}>+ Tambah Langkah</button>}
                  </div>
                </div>

                {/* Roles */}
                <div className="card" style={{ marginBottom: 16 }}>
                  <div className="card-header"><h4>17 Role Akses (footer badge)</h4></div>
                  <div className="card-body">
                    {landing.roles.map((r,i)=>(
                      <div key={i} style={{ border:'1px solid #eee', borderRadius:8, padding:12, marginBottom:8 }}>
                        <div className="flex justify-between" style={{ marginBottom:8 }}><strong>Role #{i+1}</strong>{can('canDelete') && <button className="btn btn-sm btn-danger" onClick={()=> setLanding({...landing, roles: landing.roles.filter((_,idx)=>idx!==i)})}>Hapus</button>}</div>
                        <div className="form-row">
                          <div className="form-group" style={{flex:1}}><label>Nama</label><input className="form-input" value={r.name} onChange={e=>{ const items=[...landing.roles]; items[i]={...items[i], name:e.target.value}; setLanding({...landing, roles:items}); }} /></div>
                          <div className="form-group" style={{flex:1}}><label>Warna</label><input className="form-input" value={r.color} onChange={e=>{ const items=[...landing.roles]; items[i]={...items[i], color:e.target.value}; setLanding({...landing, roles:items}); }} placeholder="#dc2626" /></div>
                        </div>
                        <div className="form-group"><label>Deskripsi</label><input className="form-input" value={r.desc} onChange={e=>{ const items=[...landing.roles]; items[i]={...items[i], desc:e.target.value}; setLanding({...landing, roles:items}); }} /></div>
                      </div>
                    ))}
                    {can('canCrud') && <button className="btn btn-sm btn-outline" onClick={()=> setLanding({...landing, roles:[...landing.roles, {name:'',desc:'',color:'#64748b'}]})}>+ Tambah Role</button>}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'audit-log' && (
            <div className="card">
              <div className="card-header no-print">
                <h3>Audit Log</h3>
                <a href="/audit-log" className="btn btn-primary" style={{ textDecoration: 'none' }}>Buka Halaman Audit Log</a>
              </div>
              <div className="card-body">
                <p style={{ color: '#666', fontSize: 13, lineHeight: 1.6 }}>
                  Audit Log mencatat semua aktivitas penting dalam sistem termasuk generate payroll, verifikasi, persetujuan, pembayaran, dan perubahan data.
                  Dilengkapi dengan rantai hash (hash chain) untuk menjamin integritas data log.
                </p>
                <div style={{ marginTop: 16, display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                  <div style={{ flex: 1, minWidth: 200, padding: 16, background: '#f5f5f5', borderRadius: 8 }}>
                    <strong>Fitur:</strong>
                    <ul style={{ marginTop: 8, fontSize: 13, lineHeight: 1.8, paddingLeft: 20 }}>
                      <li>Riwayat aktivitas user</li>
                      <li>Filter berdasarkan aksi</li>
                      <li>Pencarian deskripsi/user</li>
                      <li>Detail data lama & baru</li>
                    </ul>
                  </div>
                  <div style={{ flex: 1, minWidth: 200, padding: 16, background: '#f5f5f5', borderRadius: 8 }}>
                    <strong>Keamanan:</strong>
                    <ul style={{ marginTop: 8, fontSize: 13, lineHeight: 1.8, paddingLeft: 20 }}>
                      <li>Hash chain anti-tamper</li>
                      <li>Verifikasi integritas rantai</li>
                      <li>Log tidak bisa dihapus</li>
                      <li>Memenuhi standar audit</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'users' && (
            <div className="card">
              <div className="card-header no-print">
                <h3>Manajemen Pengguna</h3>
                {can('canCrud') && <button className="btn btn-primary" onClick={() => openModal()}>Tambah User</button>}
              </div>
              <div className="card-body" style={{ padding: 0, overflowX: 'auto' }}>
                {loading ? (
                  <div className="loading-wrap"><div className="spinner" /><p>Memuat...</p></div>
                ) : (
                  <table className="salary-table">
                    <thead>
                      <tr>
                        <th>No</th>
                        <th>Nama</th>
                        <th>Email</th>
                        <th>Role</th>
                        <th>Status Pegawai</th>
                        <th className="no-print">Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sortedUsersList.length === 0 ? (
                        <tr><td colSpan={6} style={{ textAlign: 'center', padding: 24 }}>Tidak ada data</td></tr>
                      ) : (
                        sortedUsersList.map((u, idx) => (
                          <tr key={u.id}>
                            <td>{idx + 1}</td>
                            <td>{u.name}</td>
                            <td>{u.email}</td>
                            <td>
                              <span className={`badge ${u.role === 'super_administrator' ? 'badge-red' : u.role === 'pegawai' ? 'badge-green' : 'badge-blue'}`}>
                                {ROLE_LABELS[u.role] || u.role}
                              </span>
                            </td>
                            <td>
                              {u.employee ? (
                                <span className="badge badge-green">{u.employee.nik || 'Terhubung'}</span>
                              ) : (
                                <span className="badge badge-orange">Mandiri</span>
                              )}
                            </td>
                            <td className="no-print">
                              <div className="flex gap-2">
                                {can('canCrud') && <button className="btn btn-sm btn-outline" onClick={() => openModal(u)} disabled={saving}>Edit</button>}
                                {can('canDelete') && <button className="btn btn-sm btn-danger" onClick={() => handleDeleteUser(u)} disabled={saving}>Hapus</button>}
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {tab === 'role-perms' && (
            <div className="card">
              <div className="card-header no-print">
                <h3>Hak Akses Role</h3>
                {can('canManageSettings') && (
                  <button className="btn btn-primary" onClick={handleRoleSave} disabled={roleSaving}>
                    {roleSaving ? 'Menyimpan...' : 'Simpan'}
                  </button>
                )}
              </div>
              <div className="card-body">
                <div className="form-group">
                  <label>Pilih Role</label>
                  <select className="form-select" value={selectedRole} onChange={e => {
                    const role = e.target.value;
                    setSelectedRole(role);
                    const p = (rolePerms[role] as Record<string, unknown>) || {};
                    setRoleForm({ ...p, menus: [...((p.menus as string[]) || [])] });
                  }}>
                    {MANAGED_ROLES.map(r => (
                      <option key={r} value={r}>{ROLE_LABELS[r] || r}</option>
                    ))}
                  </select>
                </div>

                <h4 style={{ margin: '16px 0 8px' }}>Izin Aksi</h4>
                <div className="form-row" style={{ flexWrap: 'wrap', gap: 4 }}>
                  {PERMISSION_FIELDS.map(f => (
                    <label key={f.key} className="checkbox-label" style={{ minWidth: 140, marginRight: 0 }}>
                      <input type="checkbox" checked={!!roleForm[f.key]} onChange={e => handleRoleChange(f.key, e.target.checked)} />
                      {f.label}
                    </label>
                  ))}
                </div>

                <h4 style={{ margin: '16px 0 8px' }}>Menu yang Tersedia</h4>
                <div style={{ fontSize: 12, color: '#888', marginBottom: 10 }}>
                  Menu dikelompokkan sesuai sidebar. Role di luar daftar kelola tidak ditampilkan di sini.
                </div>
                {MENU_GROUPS.map(group => {
                  const checkedKeys = (roleForm.menus as string[]) || [];
                  const allChecked = group.items.every(m => checkedKeys.includes(m.key));
                  return (
                    <div key={group.label} style={{ marginBottom: 16 }}>
                      <div className="flex gap-2" style={{ alignItems: 'center', marginBottom: 6 }}>
                        <strong style={{ fontSize: 13, color: '#0D47A1' }}>{group.label}</strong>
                        <button
                          className="btn btn-outline btn-sm"
                          onClick={() => {
                            const keys = group.items.map(m => m.key);
                            handleRoleChange('menus', allChecked
                              ? checkedKeys.filter(k => !keys.includes(k))
                              : [...new Set([...checkedKeys, ...keys])]);
                          }}
                        >
                          {allChecked ? 'Hapus Semua' : 'Pilih Semua'}
                        </button>
                      </div>
                      <div className="form-row" style={{ flexWrap: 'wrap', gap: 4 }}>
                        {group.items.map(m => {
                          const checked = checkedKeys.includes(m.key);
                          return (
                            <label key={m.key} className="checkbox-label" style={{ minWidth: 150, marginRight: 0 }}>
                              <input type="checkbox" checked={checked} onChange={() => toggleMenu(m.key)} />
                              {m.label}
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 480 }}>
            <div className="modal-header">
              <h3>{editUser ? 'Edit User' : 'Tambah User'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Nama Lengkap</label>
                <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Nama pengguna" />
              </div>
              <div className="form-group">
                <label>Email</label>
                <input className="form-input" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="email@example.com" />
              </div>
              <div className="form-group">
                <label>Password {editUser ? '(kosongkan jika tidak diubah)' : ''}</label>
                <input className="form-input" type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} placeholder={editUser ? 'Kosongkan jika tidak diubah' : 'Minimal 6 karakter'} />
              </div>
              <div className="form-group">
                <label>Role / Hak Akses</label>
                <select className="form-select" value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}>
                  {ROLE_ORDER.map(r => (
                    <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setShowModal(false)}>Batal</button>
              <button className="btn btn-primary" onClick={handleSaveUser} disabled={saving}>
                {saving ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </div>
        </div>
      )}

      {snackbar && (
        <div className="snackbar">
          <span>{snackbar}</span>
          <button className="snackbar-close" onClick={() => setSnackbar('')}>&times;</button>
        </div>
      )}
    </div>
  );
}
