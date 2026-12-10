import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';
import { formatRupiah, getPeriodeLabel } from '../utils/format';
import { usePermission } from '../hooks/usePermission';
import {
  Users, Wallet, TrendingUp, ClipboardList, Settings, FileText,
  ShieldCheck, Activity, Timer, Building2, Coins, Award,
  ArrowUpRight, ArrowDownRight, Eye, Lock, Wifi, BarChart3, PieChart
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

// Keep local interface compatible with backend response
// (backend returns more fields than global types/DashboardData)
interface DashboardData {
  role: string;
  periode: string;
  total_employees: number;
  employees_active: number;
  employees_inactive: number;
  employees_training: number;
  employees_kontrak: number;
  employees_tetap: number;
  employees_pensiun: number;
  gender_count: Record<string, number>;
  status_count: Record<string, number>;
  total_payroll_processed: number;
  paid_count: number;
  total_pendapatan: number;
  total_potongan: number;
  total_take_home_pay: number;
  total_thr: number;
  total_bonus: number;
  total_lembur: number;
  total_pinjaman: number;
  total_bpjs: number;
  total_pph21: number;
  monthly_payroll: { periode: string; count: number; total: number }[];
  employee_growth: { bulan: string; count: number }[];
  turnover: { masuk: number; keluar: number; total_awal: number };
  top_performers: { nama: string; nik: string; gaji_pokok: number; position_name: string }[];
  bottom_performers: { nama: string; nik: string; gaji_pokok: number; position_name: string }[];
  recent_payrolls: { id: number; nama: string; nik: string; gaji_bersih: number; status: string }[];
}

const months = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'] as const;

interface ModuleItem {
  path: string;
  label: string;
  desc: string;
  icon: LucideIcon;
  color: string;
  key: string;
}

const modules: ModuleItem[] = [
  { path:'/gaji', label:'Payroll', desc:'Generate & Publish', icon: Wallet, color:'#0ea5e9', key:'gaji' },
  { path:'/pegawai', label:'Pegawai', desc:'Data & Riwayat', icon: Users, color:'#10b981', key:'pegawai' },
  { path:'/grade-gaji', label:'Grade', desc:'Tier & Scale', icon: Settings, color:'#6366f1', key:'grade-gaji' },
  { path:'/slip-gaji', label:'Slip', desc:'PDF & Verify', icon: FileText, color:'#f59e0b', key:'slip-gaji' },
  { path:'/lainnya', label:'System', desc:'Setting & Master', icon: ClipboardList, color:'#64748b', key:'lainnya' },
];

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const { hasMenu, roleLabel } = usePermission();
  const { user } = useAuth();
  const navigate = useNavigate();

  const isExec = ([
    'super_administrator','direktur_utama','direktur_operasional','direktur_bisnis','komisaris',
    'hrd','sdi','accounting','finance','kepala_divisi','kepala_cabang','kepala_kantor_kas',
    'supervisor','auditor_internal','spi'
  ] as string[]).includes(user?.role ?? '');

  const fetchDashboard = useCallback(async () => {
    try {
      const r = await api.get<{ data: DashboardData }>('/dashboard');
      // backend wraps in { data: {...} } or { data: { data: {...} } }
      const payload = (r.data as unknown as { data: DashboardData | { data: DashboardData } });
      const d = (payload.data as { data?: DashboardData })?.data ?? (payload.data as DashboardData);
      setData(d);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void fetchDashboard(); }, [fetchDashboard]);

  if (loading) return <div className="page-body" style={{ display:'grid', placeItems:'center', minHeight:320 }}><div className="loading-wrap"><div className="spinner"/><p>Memuat dashboard SaaS...</p></div></div>;
  if (!data) return <div className="page-body"><div className="empty-state"><h4>Gagal memuat data</h4><p style={{ fontSize:12, color:'#64748b' }}>Periksa koneksi LAN 192.168.2.197</p></div></div>;

  const maxPayroll = data.monthly_payroll?.length ? Math.max(...data.monthly_payroll.map((m) => m.total)) : 1;
  const maxGrowth = data.employee_growth?.length ? Math.max(...data.employee_growth.map((m) => m.count)) : 1;
  const quick = modules.filter((m) => hasMenu(m.key));

  // FIX: replaceAll butuh lib ES2021 -> ganti pakai regex agar kompatibel ES2020
  const roleDisplay = data.role ? data.role.replace(/_/g, ' ') : '-';

  return (
    <div className="dashboard-page" style={{ fontFamily:'Inter,system-ui,sans-serif' }}>
      {/* SaaS Header */}
      <div style={{ background:'#fff', border:'1px solid #e2e8f0', borderRadius:16, padding:16, display:'flex', flexWrap:'wrap', gap:12, justifyContent:'space-between', alignItems:'center', boxShadow:'0 1px 2px rgba(0,0,0,0.04)' }}>
        <div>
          <div style={{ fontSize:11, fontWeight:700, letterSpacing:1, color:'#0ea5e9', display:'flex', gap:6, alignItems:'center' }}><Building2 size={12}/> SAAS PAYROLL • Offline</div>
          <h2 style={{ margin:'4px 0 2px', fontSize:20, fontWeight:900 }}>Selamat datang, {user?.name || 'Pengguna'}</h2>
          <p style={{ margin:0, fontSize:12, color:'#64748b' }}>{getPeriodeLabel(data.periode)} • {roleLabel} • <span style={{ display:'inline-flex', gap:4, alignItems:'center' }}><Wifi size={12} style={{ color:'#10b981' }}/> LAN Online • 192.168.2.197</span></p>
        </div>
        <div style={{ display:'flex', gap:8, alignItems:'center', flexWrap:'wrap' }}>
          <span style={{ fontSize:11, background:'#0f172a', color:'#fff', padding:'6px 10px', borderRadius:999, fontWeight:700, display:'flex', gap:6, alignItems:'center' }}><ShieldCheck size={12}/> Hardened</span>
          <span style={{ fontSize:11, background: data.role==='super_administrator' ? '#fef2f2' : '#f0fdf4', color: data.role==='super_administrator' ? '#dc2626' : '#059669', padding:'6px 10px', borderRadius:999, fontWeight:700, border:'1px solid #e2e8f0' }}>{roleDisplay}</span>
          <button type="button" onClick={()=> navigate('/profil')} style={{ fontSize:12, background:'#fff', border:'1px solid #e2e8f0', padding:'6px 12px', borderRadius:8, display:'flex', gap:6, alignItems:'center', cursor:'pointer' }}><Eye size={14}/> Profil</button>
        </div>
      </div>

      {/* KPI SaaS */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))', gap:12, marginTop:12 }}>
        <div style={kpiCard('#0ea5e9')}><div style={kpiIcon('#0ea5e9')}><Users size={16}/></div><div style={kpiLabel}>Total Pegawai</div><div style={kpiValue}>{data.total_employees}</div><div style={kpiSub}><span style={{ color:'#10b981', display:'inline-flex', gap:2, alignItems:'center' }}><ArrowUpRight size={12}/>{data.employees_active} aktif</span> • {data.employees_kontrak} kontrak</div></div>
        <div style={kpiCard('#10b981')}><div style={kpiIcon('#10b981')}><Wallet size={16}/></div><div style={kpiLabel}>Payroll Diproses</div><div style={kpiValue}>{data.total_payroll_processed}</div><div style={kpiSub}>{data.paid_count} paid • {formatRupiah(data.total_take_home_pay).slice(0,14)}...</div></div>
        <div style={kpiCard('#f59e0b')}><div style={kpiIcon('#f59e0b')}><Coins size={16}/></div><div style={kpiLabel}>Take Home Pay</div><div style={{ ...kpiValue, fontSize:16 }}>{formatRupiah(data.total_take_home_pay)}</div><div style={kpiSub}><TrendingUp size={12} style={{ display:'inline' }}/> Periode {data.periode}</div></div>
        <div style={kpiCard('#6366f1')}><div style={kpiIcon('#6366f1')}><ShieldCheck size={16}/></div><div style={kpiLabel}>Kepatuhan</div><div style={kpiValue}>{formatRupiah(data.total_bpjs + data.total_pph21).slice(0,12)}...</div><div style={kpiSub}>BPJS {formatRupiah(data.total_bpjs).slice(0,10)} • PPh21 {formatRupiah(data.total_pph21).slice(0,10)}</div></div>
      </div>

      {/* Secondary KPI */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(140px,1fr))', gap:12, marginTop:12 }}>
        <div style={miniCard}><Award size={14} style={{ color:'#8b5cf6' }}/> THR<div style={{ fontWeight:800, marginTop:4 }}>{formatRupiah(data.total_thr)}</div></div>
        <div style={miniCard}><Activity size={14} style={{ color:'#ef4444' }}/> Lembur<div style={{ fontWeight:800, marginTop:4 }}>{formatRupiah(data.total_lembur)}</div></div>
        <div style={miniCard}><BarChart3 size={14} style={{ color:'#06b6d4' }}/> Bonus<div style={{ fontWeight:800, marginTop:4 }}>{formatRupiah(data.total_bonus)}</div></div>
        <div style={miniCard}><ClipboardList size={14} style={{ color:'#64748b' }}/> Pinjaman<div style={{ fontWeight:800, marginTop:4 }}>{formatRupiah(data.total_pinjaman)}</div></div>
        <div style={{ ...miniCard, background:'#0f172a', color:'#fff', border:'none' } as React.CSSProperties}><Timer size={14}/> Sesi<div style={{ fontWeight:800, marginTop:4, fontSize:11 }}>Maks 2 • Idle 15m • 8j</div><span style={{ fontSize:10, opacity:0.7 }}><Lock size={10} style={{ display:'inline' }}/> HttpOnly</span></div>
      </div>

      {/* Charts */}
      {isExec ? (
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(320px,1fr))', gap:12, marginTop:12 }}>
          <div style={chartCard}>
            <div style={chartHeader}><BarChart3 size={14}/> Payroll Tahunan</div>
            {data.monthly_payroll?.length===0 ? <p style={empty}>Belum ada data</p> : (
              <div style={{ display:'grid', gap:8 }}>
                {data.monthly_payroll?.map((m) => {
                  const pct = Math.max((m.total/maxPayroll)*100,3);
                  const monthNum = parseInt(m.periode.split('-')[1] ?? '1', 10);
                  const lab = months[monthNum - 1] ?? m.periode;
                  return <div key={m.periode} style={{ display:'flex', gap:8, alignItems:'center', fontSize:12 }}><span style={{ width:28, color:'#64748b', fontWeight:700 }}>{lab}</span><div style={{ flex:1, height:10, background:'#f1f5f9', borderRadius:999, overflow:'hidden' }}><div style={{ width:`${pct}%`, height:'100%', background:'linear-gradient(90deg,#0ea5e9,#0284c7)', borderRadius:999 }}/></div><span style={{ minWidth:92, textAlign:'right', fontWeight:700 }}>{formatRupiah(m.total)}</span></div>;
                })}
              </div>
            )}
          </div>
          <div style={chartCard}>
            <div style={chartHeader}><TrendingUp size={14}/> Pertumbuhan Pegawai</div>
            {data.employee_growth?.length===0 ? <p style={empty}>Belum ada data</p> : (
              <div style={{ display:'grid', gap:8 }}>
                {data.employee_growth?.map((m) => {
                  const pct = Math.max((m.count/maxGrowth)*100,3);
                  const monthNum = parseInt(m.bulan.split('-')[1] ?? '1', 10);
                  const lab = months[monthNum - 1] ?? m.bulan;
                  return <div key={m.bulan} style={{ display:'flex', gap:8, alignItems:'center', fontSize:12 }}><span style={{ width:28, color:'#64748b', fontWeight:700 }}>{lab}</span><div style={{ flex:1, height:10, background:'#f1f5f9', borderRadius:999, overflow:'hidden' }}><div style={{ width:`${pct}%`, height:'100%', background:'linear-gradient(90deg,#10b981,#059669)', borderRadius:999 }}/></div><span style={{ minWidth:32, fontWeight:700 }}>{m.count}</span></div>;
                })}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div style={{ ...chartCard, marginTop:12, background:'linear-gradient(135deg,#f0fdfa,#ecfdf5)', border:'1px solid #a7f3d0' } as React.CSSProperties}>
          <div style={{ display:'flex', gap:10, alignItems:'center' }}><div style={{ width:36, height:36, borderRadius:8, background:'#fff', display:'grid', placeItems:'center', border:'1px solid #a7f3d0' }}><Wallet size={18} style={{ color:'#059669' }}/></div><div><div style={{ fontWeight:800 }}>Akses Pegawai</div><div style={{ fontSize:12, color:'#065f46' }}>Anda dapat melihat slip gaji & profil. Hubungi Finance/HRD untuk payroll.</div></div></div>
        </div>
      )}

      {/* Turnover + Performers (exec) */}
      {isExec && (
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(320px,1fr))', gap:12, marginTop:12 }}>
          <div style={chartCard}>
            <div style={chartHeader}><PieChart size={14}/> Turnover 12 Bulan</div>
            <div style={{ display:'flex', gap:16, justifyContent:'center', padding:'12px 0', flexWrap:'wrap' }}>
              <div style={{ textAlign:'center' }}><div style={{ fontSize:22, fontWeight:900, color:'#10b981' }}>{data.turnover?.masuk ?? 0}</div><div style={{ fontSize:11, color:'#64748b' }}>Masuk</div></div>
              <div style={{ width:1, background:'#e2e8f0' }}/>
              <div style={{ textAlign:'center' }}><div style={{ fontSize:22, fontWeight:900, color:'#ef4444' }}>{data.turnover?.keluar ?? 0}</div><div style={{ fontSize:11, color:'#64748b' }}>Keluar</div></div>
              <div style={{ width:1, background:'#e2e8f0' }}/>
              <div style={{ textAlign:'center' }}><div style={{ fontSize:22, fontWeight:900, color:'#0ea5e9' }}>{data.turnover?.total_awal ?? 0}</div><div style={{ fontSize:11, color:'#64748b' }}>Awal</div></div>
            </div>
            {data.turnover?.total_awal ? <div style={{ textAlign:'center', fontSize:11, color:'#64748b' }}>Turnover: {(((data.turnover.keluar/(data.turnover.total_awal+data.turnover.masuk))*100) || 0).toFixed(1)}% • <span style={{ display:'inline-flex', gap:4, alignItems:'center' }}>{data.turnover.keluar>data.turnover.masuk ? <ArrowDownRight size={12} style={{ color:'#ef4444' }}/> : <ArrowUpRight size={12} style={{ color:'#10b981' }}/>} Net {data.turnover.masuk - data.turnover.keluar}</span></div> : null}
          </div>
          <div style={chartCard}>
            <div style={chartHeader}><Award size={14}/> Top / Bottom Gaji</div>
            <div style={{ display:'grid', gap:6 }}>
              {(data.top_performers||[]).slice(0,3).map((p,i)=><div key={`${p.nik}-${i}`} style={row}><span style={{ ...rank, color:'#059669' } as React.CSSProperties}>#{i+1}</span><div style={{ flex:1 }}><div style={{ fontWeight:700, fontSize:12 }}>{p.nama}</div><div style={{ fontSize:10, color:'#64748b' }}>{p.position_name||p.nik}</div></div><span style={{ fontWeight:800, fontSize:11, color:'#059669' }}>{formatRupiah(p.gaji_pokok)}</span></div>)}
              <div style={{ height:1, background:'#f1f5f9', margin:'6px 0' }}/>
              {(data.bottom_performers||[]).slice(0,3).map((p,i)=><div key={`${p.nik}-${i}`} style={row}><span style={{ ...rank, color:'#ef4444' } as React.CSSProperties}>#{i+1}</span><div style={{ flex:1 }}><div style={{ fontWeight:700, fontSize:12 }}>{p.nama}</div><div style={{ fontSize:10, color:'#64748b' }}>{p.position_name||p.nik}</div></div><span style={{ fontWeight:800, fontSize:11, color:'#ef4444' }}>{formatRupiah(p.gaji_pokok)}</span></div>)}
            </div>
          </div>
        </div>
      )}

      {/* Recent payrolls */}
      {data.recent_payrolls?.length ? (
        <div style={{ ...chartCard, marginTop:12 } as React.CSSProperties}>
          <div style={chartHeader}><FileText size={14}/> Slip Tertinggi Periode Ini <span role="button" tabIndex={0} style={{ marginLeft:'auto', fontSize:11, color:'#0ea5e9', cursor:'pointer', display:'flex', gap:4, alignItems:'center' }} onClick={()=> navigate('/slip-gaji')} onKeyDown={(e)=> e.key==='Enter' && navigate('/slip-gaji')}>Lihat semua <ArrowUpRight size={12}/></span></div>
          <div style={{ display:'grid', gap:6, marginTop:8 }}>
            {data.recent_payrolls.slice(0,5).map((p,i)=>(
              <div key={p.id} onClick={()=> navigate('/slip-gaji')} style={{ ...row, cursor:'pointer', background:'#f8fafc', borderRadius:8, padding:'8px 10px', border:'1px solid #f1f5f9' } as React.CSSProperties}>
                <span style={rank}>#{i+1}</span>
                <div style={{ flex:1 }}><div style={{ fontWeight:700, fontSize:12 }}>{p.nama}</div><div style={{ fontSize:11, color:'#64748b' }}>{p.nik}</div></div>
                <span style={{ fontWeight:800, fontSize:12 }}>{formatRupiah(p.gaji_bersih)}</span>
                <span style={{ ...badge, background: p.status==='paid' ? '#dcfce7' : p.status==='approved' ? '#dbeafe' : '#fef3c7', color: p.status==='paid' ? '#166534' : '#1e40af' } as React.CSSProperties}>{p.status}</span>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* Quick SaaS modules */}
      <div style={{ marginTop:12, background:'#fff', border:'1px solid #e2e8f0', borderRadius:16, padding:14, boxShadow:'0 1px 2px rgba(0,0,0,0.04)' }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:10 }}>
          <div style={{ fontWeight:800, display:'flex', gap:8, alignItems:'center' }}><ClipboardList size={16}/> Modul SaaS</div>
          <span style={{ fontSize:11, color:'#64748b' }}>{quick.length} modul tersedia untuk {roleLabel}</span>
        </div>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))', gap:10 }}>
          {quick.map((m)=>{
            const Icon=m.icon;
            return (
              <div
                key={m.path}
                role="button"
                tabIndex={0}
                onClick={()=> navigate(m.path)}
                onKeyDown={(e)=> e.key==='Enter' && navigate(m.path)}
                style={{ border:'1px solid #e2e8f0', borderRadius:12, padding:14, cursor:'pointer', background:'#fff', transition:'all 0.15s' }}
                onMouseEnter={e=> { (e.currentTarget as HTMLDivElement).style.borderColor=m.color; }}
                onMouseLeave={e=> { (e.currentTarget as HTMLDivElement).style.borderColor='#e2e8f0'; }}
              >
                <div style={{ width:32, height:32, borderRadius:8, background:m.color+'18', color:m.color, display:'grid', placeItems:'center', marginBottom:8 }}><Icon size={16}/></div>
                <div style={{ fontWeight:800, fontSize:13 }}>{m.label}</div>
                <div style={{ fontSize:11, color:'#64748b' }}>{m.desc}</div>
              </div>
            );
          })}
          {!quick.length && <div style={{ fontSize:12, color:'#64748b' }}>Tidak ada modul untuk role ini.</div>}
        </div>
      </div>

      {/* Footer SaaS */}
      <div style={{ marginTop:12, background:'#0f172a', color:'#94a3b8', borderRadius:12, padding:12, display:'flex', flexWrap:'wrap', gap:10, justifyContent:'space-between', fontSize:11 }}>
        <span style={{ display:'flex', gap:6, alignItems:'center' }}><ShieldCheck size={12} style={{ color:'#38bdf8' }}/> LAN Only v4.0 • 2 sesi • Idle 15m • Absolut 8j • Argon2id</span>
        <span style={{ display:'flex', gap:6, alignItems:'center' }}><Lock size={12}/> Audit hash-chain • Device fingerprint • No CDN</span>
      </div>
    </div>
  );
}

// styles
const kpiCard = (c:string): React.CSSProperties => ({ background:'#fff', border:'1px solid #e2e8f0', borderRadius:16, padding:14, boxShadow:'0 1px 2px rgba(0,0,0,0.04)', borderTop:`3px solid ${c}` });
const kpiIcon = (c:string): React.CSSProperties => ({ width:32, height:32, borderRadius:8, background:`${c}18`, color:c, display:'grid', placeItems:'center', marginBottom:8 });
const kpiLabel: React.CSSProperties = { fontSize:11, color:'#64748b', fontWeight:700, letterSpacing:0.3 };
const kpiValue: React.CSSProperties = { fontSize:20, fontWeight:900, marginTop:2 };
const kpiSub: React.CSSProperties = { fontSize:11, color:'#64748b', marginTop:4, display:'flex', gap:6, alignItems:'center', flexWrap:'wrap' };
const miniCard: React.CSSProperties = { background:'#fff', border:'1px solid #e2e8f0', borderRadius:12, padding:12, fontSize:12, display:'flex', flexDirection:'column', gap:4, boxShadow:'0 1px 2px rgba(0,0,0,0.04)' };
const chartCard: React.CSSProperties = { background:'#fff', border:'1px solid #e2e8f0', borderRadius:16, padding:14, boxShadow:'0 1px 2px rgba(0,0,0,0.04)' };
const chartHeader: React.CSSProperties = { fontWeight:800, fontSize:12, display:'flex', gap:6, alignItems:'center', marginBottom:10, color:'#0f172a' };
const empty: React.CSSProperties = { fontSize:12, color:'#94a3b8', textAlign:'center', padding:20 };
const row: React.CSSProperties = { display:'flex', gap:8, alignItems:'center', padding:'6px 0' };
const rank: React.CSSProperties = { width:22, fontWeight:900, fontSize:11, textAlign:'center' };
const badge: React.CSSProperties = { fontSize:10, padding:'2px 6px', borderRadius:999, fontWeight:700, textTransform:'uppercase' };
