import { useEffect, useState } from 'react';
import api from '../services/api';

export default function SecuritySessionsPage() {
  const [data, setData] = useState<any>(null);
  const [msg, setMsg] = useState('');
  const load = async () => {
    try { const res = await api.get('/sessions'); setData(res.data.data); } catch (e:any){ setMsg(e.message); }
  };
  useEffect(()=>{ load(); },[]);
  const revoke = async (id:number) => {
    if (!confirm('Cabut sesi ini?')) return;
    try { await api.delete(`/sessions/${id}`); setMsg('Sesi dicabut.'); load(); } catch(e:any){ setMsg(e.message); }
  };
  const logoutAll = async () => {
    if (!confirm('Cabut semua sesi lain?')) return;
    await api.post('/logout-all'); load();
  };
  if (!data) return <div className="more-page"><p>Memuat sesi...</p></div>;
  return (
    <div className="more-page">
      <div className="page-header"><h2>Sesi Aktif — Maks 2 (LAN v4.0)</h2><button className="btn btn-outline" onClick={logoutAll}>Logout Semua</button></div>
      <div className="page-body">
        <div className="card"><div className="card-body">
          <p style={{fontSize:12, color:'#64748b'}}>Idle 15 menit • Absolut 8 jam • Token 2 jam • Abilities ['access-api']</p>
          <table style={{width:'100%', fontSize:12}}>
            <thead><tr><th>ID</th><th>IP</th><th>Device</th><th>Created</th><th>Last Active</th><th>Expires</th><th>Aksi</th></tr></thead>
            <tbody>
              {data.sessions.map((s:any)=>(
                <tr key={s.id} style={{background: s.is_current ? '#ecfdf5' : 'transparent'}}>
                  <td>{s.id} {s.is_current && '(saat ini)'}</td>
                  <td>{s.ip_address||'-'}</td>
                  <td>{s.device_name||'-'}</td>
                  <td>{new Date(s.created_at).toLocaleString('id-ID')}</td>
                  <td>{new Date(s.last_active_at).toLocaleString('id-ID')}</td>
                  <td>{s.expires_at ? new Date(s.expires_at).toLocaleString('id-ID') : '-'}</td>
                  <td>{!s.is_current && <button className="btn btn-sm btn-danger" onClick={()=>revoke(s.id)}>Cabut</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p style={{fontSize:11, color:'#94a3b8', marginTop:8}}>Maks sesi: {data.max_sessions} • Sesi aktif: {data.sessions.length}</p>
        </div></div>
        {msg && <div style={{marginTop:12, padding:8, background:'#f0f9ff', borderRadius:6, fontSize:12}}>{msg}</div>}
      </div>
    </div>
  );
}
