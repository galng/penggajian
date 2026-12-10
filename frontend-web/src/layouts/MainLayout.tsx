import React, { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { usePermission } from '../hooks/usePermission';
import { useIdleTimeout } from '../hooks/useIdleTimeout';
import api from '../services/api';

const gajiSubItems = [
  
  { path: '/pph21', label: 'PPh 21', menuKey: 'pph21' },
  { path: '/thr', label: 'THR', menuKey: 'thr' },
  { path: '/bpjs', label: 'BPJS', menuKey: 'bpjs' },
  { path: '/produktivitas', label: 'Absensi+Insentif', menuKey: 'produktivitas' },
  { path: '/lembur', label: 'Detail Lembur', menuKey: 'lembur' },
  { path: '/insentif', label: 'Insentif Deposito', menuKey: 'insentif' },
  { path: '/pinjaman', label: 'Pinjaman', menuKey: 'pinjaman' },
  { path: '/gaji', label: 'Semua Gaji', menuKey: 'gaji' },
  { path: '/slip-gaji', label: 'Slip Gaji', menuKey: 'slip-gaji' },
];

export default function MainLayout() {
  const { user, logout } = useAuth();
  const { hasMenu, can } = usePermission();
  const { warn, countdown, extend } = useIdleTimeout();
  const navigate = useNavigate();
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    return localStorage.getItem('sidebar_collapsed') === 'true';
  });
  const [gajiExpanded, setGajiExpanded] = useState(false);
  const [logo, setLogo] = useState<string | null>(null);

  useEffect(() => {
    api.get('/settings').then(res => {
      const data = res.data?.data || {};
      if (data.logo) setLogo(data.logo);
      if (data.favicon) {
        let link = document.querySelector<HTMLLinkElement>("link[rel*='icon']");
        if (!link) {
          link = document.createElement('link');
          link.rel = 'icon';
          document.head.appendChild(link);
        }
        link.href = data.favicon;
      }
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (gajiSubItems.some(i => location.pathname.startsWith(i.path))) {
      setGajiExpanded(true);
    }
  }, [location.pathname]);

  useEffect(() => {
    localStorage.setItem('sidebar_collapsed', String(sidebarCollapsed));
  }, [sidebarCollapsed]);

  const closeSidebar = () => setSidebarOpen(false);
  const toggleCollapse = () => setSidebarCollapsed(c => !c);

  const handleLogout = () => { logout(); navigate('/login'); };

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `sidebar-link ${isActive ? 'active' : ''}`;

  return (
    <div className="app-layout">
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''} ${sidebarCollapsed ? 'collapsed' : ''}`}>
        <div className="sidebar-header">
          {logo ? (
            <img src={logo} alt="Logo" className="sidebar-logo" />
          ) : (
            <div className="sidebar-brand">PENGGAJIAN</div>
          )}
          <span className="sidebar-sub">Sistem Penggajian</span>
        </div>

        <nav className="sidebar-nav">
          {hasMenu('dashboard') && (
            <NavLink to="/dashboard" end className={linkClass} onClick={closeSidebar} title="Dashboard">
              <svg className="si" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
              <span className="sl">Dashboard</span>
            </NavLink>
          )}

          {hasMenu('pegawai') && (
            <NavLink to="/pegawai" className={linkClass} onClick={closeSidebar} title="Data Pegawai">
              <svg className="si" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
              <span className="sl">Data Pegawai</span>
            </NavLink>
          )}

          {hasMenu('grade-gaji') && (
            <NavLink to="/grade-gaji" className={linkClass} onClick={closeSidebar} title="Setting Grade Gaji">
              <svg className="si" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
              <span className="sl">Setting Grade Gaji</span>
            </NavLink>
          )}

          {gajiSubItems.some(i => hasMenu(i.menuKey)) && (
            <div className="sidebar-group">
              <button
                className={`sidebar-group-btn ${gajiExpanded ? 'expanded' : ''}`}
                onClick={() => setGajiExpanded(!gajiExpanded)}
                title="Modul Penggajian"
              >
                <svg className="si" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
                <span className="sl">Modul Penggajian</span>
                <svg className="sg-arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
              </button>
              {gajiExpanded && (
                <div className="sidebar-sub">
                  {gajiSubItems.filter(i => hasMenu(i.menuKey)).map(item => (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={item.path === '/gaji'}
                      className={({ isActive }) => `sidebar-sub-link ${isActive ? 'active' : ''}`}
                      onClick={closeSidebar}
                    >
                      {item.label}
                    </NavLink>
                  ))}
                </div>
              )}
            </div>
          )}

           {hasMenu('lainnya') && (
            <NavLink to="/lainnya" className={linkClass} onClick={closeSidebar} title="Setting System">
              <svg className="si" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
              <span className="sl">Setting System</span>
            </NavLink>
          )}

          {hasMenu('audit-log') && (
            <NavLink to="/audit-log" className={linkClass} onClick={closeSidebar} title="Audit Log">
              <svg className="si" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
              <span className="sl">Audit Log</span>
            </NavLink>
          )}

          <NavLink to="/profil" className={linkClass} onClick={closeSidebar} title="Profil">
            <svg className="si" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            <span className="sl">Profil</span>
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="sidebar-user-avatar">
              {(user?.name || 'U')[0].toUpperCase()}
            </div>
            <div className="sidebar-user-info">
              <span className="sidebar-user-name">{user?.name || 'Pengguna'}</span>
              <span className="sidebar-user-role">{user?.role || '-'}</span>
            </div>
          </div>
          <div className="sidebar-footer-actions">
            <button className="sidebar-toggle-collapse" onClick={toggleCollapse} title={sidebarCollapsed ? 'Perluas' : 'Ciutkan'}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
            </button>
            {(can('canVerify') || can('canApprove') || can('canPay')) && (
              <NavLink to="/pin-setup" className="sidebar-footer-btn" onClick={closeSidebar} title="PIN Setup">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
              </NavLink>
            )}
            <button className="sidebar-footer-btn" onClick={handleLogout} title="Logout">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
            </button>
          </div>
          <span className="sidebar-copyright">&copy; BPRS MAU All Rights Reserved</span>
        </div>
      </aside>

      {sidebarOpen && <div className="sidebar-overlay" onClick={closeSidebar} />}

      <div className={`app-main ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
        <header className="app-topbar">
          <button className="sidebar-toggle" onClick={() => setSidebarOpen(!sidebarOpen)}>
            <span /><span /><span />
          </button>
          <div className="topbar-brand">
            <span className="topbar-brand-name">PENGGAJIAN</span>
            <span className="topbar-brand-sub">BPRS MAU</span>
          </div>
          <div className="topbar-right">
            <div className="topbar-user">
              <span className="topbar-user-name">{user?.name || 'Pengguna'}</span>
              <span className="topbar-user-role">{user?.role || '-'}</span>
            </div>
            <button className="btn btn-outline btn-sm" onClick={handleLogout}>Logout</button>
          </div>
        </header>
        <main className="main-content">
          <Outlet />
        </main>
        <footer className="app-footer">
          <span>&copy; 2026 BPRS MAU — All Rights Reserved • LAN Only v4.0 • Idle 15m • Abs 8j</span>
        </footer>
      </div>
      {warn && (
        <div style={{position:'fixed', inset:0, background:'rgba(0,0,0,0.4)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:9999}}>
          <div style={{background:'#fff', padding:24, borderRadius:12, maxWidth:380, textAlign:'center', boxShadow:'0 10px 30px rgba(0,0,0,0.2)'}}>
            <h3 style={{margin:0}}>Sesi akan berakhir dalam {countdown} detik</h3>
            <p style={{fontSize:12, color:'#64748b', marginTop:8}}>Tidak ada aktivitas selama 14 menit. Klik Perpanjang untuk tetap login.</p>
            <button className="btn btn-primary" style={{marginTop:12}} onClick={extend}>Perpanjang Sesi</button>
          </div>
        </div>
      )}
    </div>
  );
}
