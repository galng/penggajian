import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';
import {
  Calculator, ShieldCheck, Users, Clock, FileText, TrendingUp,
  Wallet, Award, Calendar, Briefcase, Layers, Settings,
  LogIn, ArrowRight, CheckCircle2, Lock, WifiOff,
  Menu, X, Building2, BarChart3, Coins, FileSpreadsheet,
  UserCog, Fingerprint, Database, Activity
} from 'lucide-react';

// SaaS Payroll Landing 
// Simple, fast, no external CDN per KEAMANAN_LOGIN.md

interface PayrollLanding {
  hero: { badge: string; title: string; subtitle: string; cta1: string; cta2: string; note: string };
  stats: { value: string; label: string }[];
  features: { title: string; desc: string; color: string }[];
  modules: { title: string; desc: string; roles: string }[];
  security: { title: string; subtitle: string; items: { title: string; desc: string }[] };
  workflow: { title: string; desc: string }[];
  roles: { name: string; desc: string; color: string }[];
}

const FALLBACK_DATA: PayrollLanding = {
  hero: {
    badge: 'OFFLINE • HARDENED',
    title: 'Sistem Penggajian',
    subtitle: 'PT BPRS Mitra Agro Usaha',
    cta1: 'Masuk Dashboard',
    cta2: 'Lihat Modul',
    note: '• Tanpa Internet • 100% Offline • Argon2id • MFA • Audit Hash-Chain',
  },
  stats: [
    { value: '17', label: 'Role Akses' },
    { value: '12+', label: 'Modul Payroll' },
    { value: '2 Jam', label: 'Token Expiry' },
    { value: '79', label: 'Akun Demo' },
  ],
  features: [
    { title: 'Payroll Terotomatisasi', desc: 'Generate gaji massal, slip PDF, publish & approval berjenjang.', color: '#0ea5e9' },
    { title: 'PPh 21 TER Terbaru', desc: 'Hitung PPh 21 dengan TER 2024, auto-fill komponen & mapping.', color: '#10b981' },
    { title: 'BPJS Lengkap', desc: 'Kesehatan & Ketenagakerjaan, kalkulasi preview & riwayat.', color: '#f59e0b' },
    { title: 'THR & Insentif', desc: 'THR, insentif deposito & produktivitas dengan formula fleksibel.', color: '#8b5cf6' },
    { title: 'Lembur & Absensi', desc: 'Import fingerprint, monthly attendance, tunjangan otomatis.', color: '#ef4444' },
    { title: 'Grade & Komponen', desc: 'Salary tier, grade reference, income/deduction, payroll formula.', color: '#06b6d4' },
  ],
  modules: [
    { title: 'Payroll', desc: 'Generate, publish, slip verify public', roles: 'finance • accounting • direksi' },
    { title: 'PPh 21', desc: 'TER, explain, auto-fill', roles: 'finance • accounting' },
    { title: 'BPJS', desc: 'Hitung & approval BPJS', roles: 'finance • accounting' },
    { title: 'THR', desc: 'Setting & preview THR', roles: 'finance • accounting' },
    { title: 'Lembur', desc: 'Overtime + insentif deposito', roles: 'kepala_divisi • supervisor' },
    { title: 'Pegawai', desc: 'Data, riwayat, grade, mutasi', roles: 'hrd • sdi • super_admin' },
    { title: 'Grade Gaji', desc: 'Scale, tunjangan, approval', roles: 'hrd • sdi' },
    { title: 'Audit Log', desc: 'Hash-chain, verify, SIEM ready', roles: 'super_admin • spi • auditor' },
  ],
  security: {
    title: 'Keamanan Hardened v4.0',
    subtitle: 'Zero Trust Offline — bukan sekadar login',
    items: [
      { title: 'Offline', desc: 'Windows Firewall + MikroTik VLAN' },
      { title: 'Argon2id + MFA', desc: 'Password min 12, TOTP 30s offline, recovery 8×' },
      { title: 'Sesi Ketat', desc: 'Maks 2 sesi • Idle 15m • Absolut 8j • Revoke' },
      { title: 'Audit Hash-Chain', desc: 'Tamper-evident, 248+ log, verify PASS' },
    ],
  },
  workflow: [
    { title: 'Input Pegawai', desc: 'HRD/SDI kelola data & grade' },
    { title: 'Hitung Payroll', desc: 'Finance generate gaji bulanan' },
    { title: 'Verifikasi', desc: 'Kepala divisi / supervisor verify' },
    { title: 'Approve & Cair', desc: 'Direksi approve & pay' },
  ],
  roles: [
    { name: 'Super Admin', desc: 'Full akses', color: '#dc2626' },
    { name: 'Direktur Utama', desc: 'Approve & Pay', color: '#7c3aed' },
    { name: 'Finance', desc: 'Generate payroll', color: '#059669' },
    { name: 'HRD / SDI', desc: 'Kelola pegawai', color: '#0ea5e9' },
    { name: 'Auditor / SPI', desc: 'Audit log', color: '#f59e0b' },
    { name: 'Pegawai', desc: 'Slip gaji saja', color: '#64748b' },
  ],
};

// Icon maps — keep deterministic, no need to store in DB
const STAT_ICONS = [Users, Layers, Clock, Database] as const;
const FEATURE_ICONS = [Calculator, FileSpreadsheet, ShieldCheck, Award, Calendar, Layers] as const;
const MODULE_ICONS = [Wallet, FileText, ShieldCheck, Award, Clock, Users, Briefcase, Activity] as const;
const SECURITY_ICONS = [WifiOff, Fingerprint, Lock, Database] as const;
const WORKFLOW_ICONS = [Users, Calculator, CheckCircle2, Coins] as const;

export default function LandingPage() {
  const navigate = useNavigate();
  const { token } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [settings, setSettings] = useState<{ logo?: string; favicon?: string; company_name?: string }>({});
  const [landing, setLanding] = useState<PayrollLanding>(FALLBACK_DATA);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api.get('/settings').then(res => {
      const s = res.data?.data || {};
      setSettings(s);
      if (s.favicon) {
        let link = document.querySelector<HTMLLinkElement>("link[rel*='icon']");
        if (!link) { link = document.createElement('link'); link.rel = 'icon'; document.head.appendChild(link); }
        link.href = s.favicon;
      }
    }).catch(() => {});
    api.get('/landing-content').then(res => {
      const d = res.data?.data;
      if (d && d.hero && d.stats) setLanding(d);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    const h = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', h, { passive: true });
    return () => window.removeEventListener('scroll', h);
  }, []);
  useEffect(() => {
    const c = (e: MouseEvent) => { if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMobileOpen(false); };
    document.addEventListener('mousedown', c);
    return () => document.removeEventListener('mousedown', c);
  }, []);

  if (token) { navigate('/dashboard', { replace: true }); return null; }

  return (
    <div className="lp" style={{ fontFamily: 'Inter,system-ui,sans-serif' }}>
      {/* Topbar */}
      <div style={{ background: '#0f172a', color: '#e2e8f0', fontSize: 12, padding: '6px 0' }}>
        <div className="lp-container" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <span>PT BPRS Mitra Agro Usaha — Sistem Penggajian</span>
          <span style={{ opacity: 0.8 }}>Berizin & diawasi OJK • Offline</span>
        </div>
      </div>

      {/* Navbar */}
      <nav className={`lp-nav ${scrolled ? 'lp-nav-scrolled' : ''}`} style={{ position: 'sticky', top: 0, zIndex: 50, background: scrolled ? 'rgba(255,255,255,0.96)' : '#fff', backdropFilter: 'blur(8px)', borderBottom: '1px solid #e2e8f0' }}>
        <div className="lp-container">
          <div className="lp-nav-inner" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 64 }}>
            <a href="#" className="lp-brand" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', color: '#0f172a' }}>
              {settings.logo ? <img src={settings.logo} alt="Logo" style={{ height: 36 }} /> : <div style={{ width: 36, height: 36, background: '#0ea5e9', color: '#fff', display: 'grid', placeItems: 'center', borderRadius: 8, fontWeight: 800 }}>MA</div>}
              <div><div style={{ fontWeight: 800, lineHeight: 1 }}>Mitra Agro</div><div style={{ fontSize: 11, color: '#64748b' }}>Sistem Penggajian</div></div>
            </a>
            <div className={`lp-nav-menu ${mobileOpen ? 'open' : ''}`} ref={menuRef} style={{ display: 'flex', gap: 20, alignItems: 'center' }}>
              <a href="#fitur" className="lp-nav-link" onClick={() => setMobileOpen(false)}>Fitur</a>
              <a href="#modul" className="lp-nav-link" onClick={() => setMobileOpen(false)}>Modul</a>
              <a href="#keamanan" className="lp-nav-link" onClick={() => setMobileOpen(false)}>Keamanan</a>
              <a href="#alur" className="lp-nav-link" onClick={() => setMobileOpen(false)}>Alur</a>
              <div className="lp-nav-mobile-only" style={{ display: 'none' }}><button className="lp-btn lp-btn-primary" onClick={() => navigate('/login')}>Masuk</button></div>
            </div>
            <div className="lp-nav-actions" style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <span style={{ fontSize: 11, background: '#fef3c7', color: '#92400e', padding: '4px 8px', borderRadius: 999, fontWeight: 700, display: scrolled ? 'none' : 'inline' }}>Offline</span>
              <button className="lp-btn lp-btn-primary" onClick={() => navigate('/login')} style={{ display: 'flex', gap: 6, alignItems: 'center' }}><LogIn size={16} /> Masuk</button>
              <button className={`lp-hamburger ${mobileOpen ? 'open' : ''}`} onClick={() => setMobileOpen(!mobileOpen)} aria-label="Menu" style={{ display: 'none' }}>{mobileOpen ? <X size={20} /> : <Menu size={20} />}</button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero - SaaS */}
      <section className="lp-hero" style={{ background: 'linear-gradient(135deg,#f0f9ff 0%,#e0f2fe 50%,#f0fdfa 100%)', padding: '48px 0 32px' }}>
        <div className="lp-container">
          <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 0.9fr', gap: 32, alignItems: 'center' }}>
            <div>
              <div style={{ display: 'inline-flex', gap: 8, alignItems: 'center', background: '#0f172a', color: '#fff', fontSize: 11, padding: '6px 12px', borderRadius: 999, fontWeight: 700 }}><WifiOff size={12} /> {landing.hero.badge}</div>
              <h1 style={{ fontSize: 'clamp(28px,5vw,42px)', lineHeight: 1.1, margin: '16px 0 8px', fontWeight: 900, color: '#0f172a' }}>{landing.hero.title} <span style={{ color: '#0ea5e9' }}>SaaS</span></h1>
              <p style={{ fontSize: 18, color: '#334155', fontWeight: 700, margin: 0 }}>{landing.hero.subtitle}</p>
              <p style={{ color: '#475569', marginTop: 12, fontSize: 15, lineHeight: 1.6 }}>Platform payroll terintegrasi untuk bank — hitung gaji, PPh 21, BPJS, THR, lembur & insentif dalam satu sistem. <strong>Offline-first</strong>, tanpa ketergantungan Internet, audit hash-chain, dan role 17 tingkat.</p>
              <div style={{ display: 'flex', gap: 12, marginTop: 20, flexWrap: 'wrap' }}>
                <button className="lp-btn lp-btn-primary lp-btn-lg" onClick={() => navigate('/login')} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>{landing.hero.cta1} <ArrowRight size={16} /></button>
                <a href="#modul" className="lp-btn lp-btn-outline lp-btn-lg"> {landing.hero.cta2}</a>
              </div>
              <p style={{ fontSize: 11, color: '#64748b', marginTop: 10, display: 'flex', gap: 6, alignItems: 'center' }}><ShieldCheck size={12} /> {landing.hero.note}</p>
            </div>
            {/* Visual SaaS card */}
            <div style={{ background: '#fff', borderRadius: 16, boxShadow: '0 20px 60px rgba(0,0,0,0.08)', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
              <div style={{ background: '#0f172a', color: '#fff', padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 12, fontWeight: 700, display: 'flex', gap: 8, alignItems: 'center' }}><BarChart3 size={14} /> Dashboard Payroll</span>
                <span style={{ fontSize: 10, background: '#10b981', padding: '2px 8px', borderRadius: 999 }}>Offline • Online</span>
              </div>
              <div style={{ padding: 16 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  {landing.stats.map((s, i) => {
                    const Icon = STAT_ICONS[i % STAT_ICONS.length];
                    return (
                      <div key={i} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: 12 }}>
                        <Icon size={18} style={{ color: '#0ea5e9' }} />
                        <div style={{ fontSize: 20, fontWeight: 800 }}>{s.value}</div>
                        <div style={{ fontSize: 11, color: '#64748b' }}>{s.label}</div>
                      </div>
                    );
                  })}
                </div>
                <div style={{ marginTop: 14, background: '#f0fdfa', border: '1px solid #ccfbf1', borderRadius: 10, padding: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div><div style={{ fontSize: 11, color: '#64748b' }}>Total Take Home Pay</div><div style={{ fontWeight: 800 }}>Rp 1.2 Miliar</div></div>
                  <TrendingUp size={20} style={{ color: '#10b981' }} />
                </div>
                <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
                  <span style={{ flex: 1, background: '#0ea5e9', color: '#fff', textAlign: 'center', padding: '8px', borderRadius: 8, fontSize: 12, fontWeight: 700 }}><Calculator size={12} style={{ display: 'inline', marginRight: 4 }} />Generate</span>
                  <span style={{ flex: 1, background: '#fff', border: '1px solid #e2e8f0', textAlign: 'center', padding: '8px', borderRadius: 8, fontSize: 12, fontWeight: 700 }}><FileText size={12} style={{ display: 'inline', marginRight: 4 }} />Slip PDF</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="fitur" className="lp-section" style={{ padding: '40px 0' }}>
        <div className="lp-container">
          <div style={{ textAlign: 'center', maxWidth: 640, margin: '0 auto 24px' }}>
            <h2 style={{ fontSize: 24, fontWeight: 900 }}>Fitur Unggulan SaaS</h2>
            <p style={{ color: '#64748b' }}>Semua kebutuhan penggajian bank dalam satu sistem tanpa Internet</p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: 16 }}>
            {landing.features.map((f, i) => {
              const Icon = FEATURE_ICONS[i % FEATURE_ICONS.length];
              return (
                <div key={i} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, padding: 18, transition: 'transform 0.15s' }}>
                  <div style={{ width: 40, height: 40, borderRadius: 10, background: f.color + '15', color: f.color, display: 'grid', placeItems: 'center', marginBottom: 10 }}><Icon size={20} /></div>
                  <h3 style={{ margin: '0 0 6px', fontSize: 15 }}>{f.title}</h3>
                  <p style={{ margin: 0, fontSize: 13, color: '#64748b', lineHeight: 1.5 }}>{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Modules */}
      <section id="modul" className="lp-section" style={{ background: '#f8fafc', padding: '40px 0', borderTop: '1px solid #e2e8f0', borderBottom: '1px solid #e2e8f0' }}>
        <div className="lp-container">
          <div style={{ textAlign: 'center', marginBottom: 16 }}>
            <h2 style={{ fontSize: 22, fontWeight: 900 }}>Modul Lengkap</h2>
            <p style={{ color: '#64748b', fontSize: 13 }}>Klik modul untuk masuk (butuh login sesuai role)</p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 14 }}>
            {landing.modules.map((m, i) => {
              const Icon = MODULE_ICONS[i % MODULE_ICONS.length];
              return (
                <div key={i} onClick={() => navigate('/login')} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 16, cursor: 'pointer' }}>
                  <Icon size={22} style={{ color: '#0ea5e9', marginBottom: 8 }} />
                  <h3 style={{ margin: 0, fontSize: 14 }}>{m.title}</h3>
                  <p style={{ margin: '4px 0 8px', fontSize: 12, color: '#64748b' }}>{m.desc}</p>
                  <span style={{ fontSize: 10, background: '#f1f5f9', padding: '2px 6px', borderRadius: 999, color: '#475569' }}>{m.roles}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Security */}
      <section id="keamanan" className="lp-section" style={{ padding: '40px 0' }}>
        <div className="lp-container">
          <div style={{ textAlign: 'center', marginBottom: 18 }}>
            <h2 style={{ fontSize: 22, fontWeight: 900, display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'center' }}><Lock size={20} /> {landing.security.title}</h2>
            <p style={{ color: '#64748b' }}>{landing.security.subtitle}</p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 16 }}>
            {landing.security.items.map((s, i) => {
              const Icon = SECURITY_ICONS[i % SECURITY_ICONS.length];
              return (
                <div key={i} style={{ background: '#0f172a', color: '#fff', borderRadius: 14, padding: 18 }}>
                  <Icon size={22} style={{ color: '#38bdf8', marginBottom: 8 }} />
                  <h3 style={{ margin: 0, fontSize: 14 }}>{s.title}</h3>
                  <p style={{ margin: '6px 0 0', fontSize: 12, color: '#94a3b8', lineHeight: 1.5 }}>{s.desc}</p>
                </div>
              );
            })}
          </div>
          <div style={{ marginTop: 16, background: '#fef3c7', border: '1px solid #fde68a', borderRadius: 10, padding: '10px 14px', fontSize: 12, color: '#92400e', display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <ShieldCheck size={16} /> <strong>Zero Trust:</strong> setiap request diperiksa Network + Identity + Session + Role + Permission + Audit ≠ otomatis terpercaya.
          </div>
        </div>
      </section>

      {/* Workflow */}
      <section id="alur" className="lp-section" style={{ background: '#f8fafc', padding: '40px 0', borderTop: '1px solid #e2e8f0' }}>
        <div className="lp-container">
          <div style={{ textAlign: 'center', marginBottom: 18 }}>
            <h2 style={{ fontSize: 22, fontWeight: 900 }}>Alur Kerja 4 Langkah</h2>
            <p style={{ color: '#64748b' }}>Dari input hingga pencairan — terverifikasi & diaudit</p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 16 }}>
            {landing.workflow.map((w, i) => {
              const Icon = WORKFLOW_ICONS[i % WORKFLOW_ICONS.length];
              return (
                <div key={i} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, padding: 18, textAlign: 'center' }}>
                  <div style={{ width: 48, height: 48, borderRadius: 999, background: '#0ea5e9', color: '#fff', display: 'grid', placeItems: 'center', margin: '0 auto 10px', fontWeight: 800 }}>{i + 1}</div>
                  <Icon size={20} style={{ color: '#0ea5e9', marginBottom: 6 }} />
                  <h3 style={{ margin: 0, fontSize: 14 }}>{w.title}</h3>
                  <p style={{ margin: '4px 0 0', fontSize: 12, color: '#64748b' }}>{w.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Roles */}
      <section className="lp-section" style={{ padding: '32px 0' }}>
        <div className="lp-container">
          <div style={{ textAlign: 'center', marginBottom: 14 }}>
            <h2 style={{ fontSize: 18, fontWeight: 800, display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'center' }}><UserCog size={18} /> 17 Role Akses</h2>
            <p style={{ color: '#64748b', fontSize: 12 }}>Super Admin • Direksi • HRD/SDI • Finance • Auditor • Pegawai — least privilege</p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
            {landing.roles.map(r => (
              <span key={r.name} style={{ background: r.color, color: '#fff', padding: '6px 12px', borderRadius: 999, fontSize: 12, fontWeight: 700 }}>{r.name} <span style={{ opacity: 0.8, fontWeight: 400 }}>— {r.desc}</span></span>
            ))}
          </div>
          <p style={{ textAlign: 'center', fontSize: 11, color: '#94a3b8', marginTop: 10 }}>Login wajib MFA untuk super_administrator, it_administrator, finance •<a href="/login" style={{ color: '#0ea5e9' }}> Coba demo →</a></p>
        </div>
      </section>

      {/* CTA SaaS */}
      <section className="lp-cta" style={{ background: 'linear-gradient(135deg,#0f172a,#1e293b)', color: '#fff', padding: '36px 0' }}>
        <div className="lp-container">
          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: 20, alignItems: 'center' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: 22 }}>Siap Masuk ke Sistem?</h2>
              <p style={{ margin: '8px 0 0', color: '#94a3b8', fontSize: 13 }}>Akses hanya dari jaringan internal kantor. Hubungi IT Admin untuk akun & MFA.</p>
              <div style={{ display: 'flex', gap: 12, marginTop: 16, flexWrap: 'wrap' }}>
                <button className="lp-btn lp-btn-white" onClick={() => navigate('/login')} style={{ background: '#fff', color: '#0f172a', padding: '10px 18px', borderRadius: 8, fontWeight: 800, display: 'flex', gap: 6, alignItems: 'center' }}>Masuk Sekarang <ArrowRight size={16} /></button>
                <span style={{ fontSize: 12, color: '#94a3b8', alignSelf: 'center', display: 'flex', gap: 6, alignItems: 'center' }}><Building2 size={12} /> Offline • VLAN User → Server 443</span>
              </div>
            </div>
           
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="lp-footer" style={{ background: '#020617', color: '#94a3b8', padding: '24px 0' }}>
        <div className="lp-container">
          <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr 1fr', gap: 20, fontSize: 12 }}>
            <div>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', color: '#fff', fontWeight: 800 }}><Building2 size={18} /> BPRS Mitra Agro Usaha</div>
              <p style={{ marginTop: 8, lineHeight: 1.6 }}>Sistem Penggajian — PT BPRS Mitra Agro Usaha.Seluruh data tetap di jaringan internal.</p>
              <p style={{ marginTop: 8, fontSize: 11, color: '#64748b' }}><WifiOff size={10} style={{ display: 'inline', marginRight: 4 }} /> Internet = OFF tetap LOGIN PASS</p>
            </div>
            <div>
              <div style={{ color: '#fff', fontWeight: 700 }}>Akses Offline</div>
              <p style={{ marginTop: 8, lineHeight: 1.6 }}>Server: IP server:8080 → 443 HTTPS<br /><br />SMTP: mail.intranet (opsional)</p>
            </div>
            <div>
              <div style={{ color: '#fff', fontWeight: 700 }}>Dokumen</div>
              <p style={{ marginTop: 8, lineHeight: 1.8 }}><a href="/KEAMANAN_LOGIN.md" style={{ color: '#38bdf8' }}>KEAMANAN_LOGIN.md v4.0</a><br />SOP Pengguna & IT Admin<br />Acceptance: Internet OFF → PASS</p>
            </div>
          </div>
          <div style={{ borderTop: '1px solid #1e293b', marginTop: 16, paddingTop: 12, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, fontSize: 11 }}>
            <span>© 2026 BPRS Mitra Agro Usaha. All rights reserved. • SaaS Payroll • Oflline Only</span>
            <span style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Lock size={10} /> HttpOnly • Secure • SameSite=Strict</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
