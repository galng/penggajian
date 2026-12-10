import { useState, useEffect, useCallback } from 'react';
import { formatRupiah } from '../../utils/format';
import api from '../../services/api';
import ApprovalStatus from '../ApprovalStatus';
import { usePermission } from '../../hooks/usePermission';

interface BpjsItem {
  id: number;
  employee_id: number;
  upah_sebulan: number;
  jht_perusahaan: number;
  jkk_jkm_perusahaan: number;
  jp_perusahaan: number;
  jpk_perusahaan: number;
  total_tunjangan: number;
  jp_pegawai: number;
  jht_pegawai: number;
  total_iuran: number;
  verified_by?: number | null;
  verified_at?: string | null;
  approved_by?: number | null;
  approved_at?: string | null;
  status?: string;
  employee?: { user?: { name?: string }; nik?: string; id?: number };
}

interface Props { periode: string }

export default function ApprovalBpjsTab({ periode }: Props) {
  const [data, setData] = useState<BpjsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const perm = usePermission();

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/bpjs', { params: { periode, per_page: 200 } });
      setData(res.data.data?.data || res.data.data || []);
    } catch {}
    finally { setLoading(false); }
  }, [periode]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const empName = (e: { user?: { name?: string }; nik?: string; id?: number }) =>
    e?.user?.name || e?.nik || `#${e?.id}`;

  const pendingCount = data.filter(d => !d.verified_by).length;
  const verifiedCount = data.filter(d => d.verified_by && !d.approved_by).length;
  const approvedCount = data.filter(d => d.approved_by).length;

  return (
    <div>
      <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
        <div style={{ flex: 1, background: '#FFF3E0', borderRadius: 8, padding: '12px 16px', textAlign: 'center' }}>
          <div style={{ fontSize: 24, fontWeight: 700, color: '#E65100' }}>{pendingCount}</div>
          <div style={{ fontSize: 11, color: '#888' }}>Menunggu Verifikasi</div>
        </div>
        <div style={{ flex: 1, background: '#E3F2FD', borderRadius: 8, padding: '12px 16px', textAlign: 'center' }}>
          <div style={{ fontSize: 24, fontWeight: 700, color: '#1565C0' }}>{verifiedCount}</div>
          <div style={{ fontSize: 11, color: '#888' }}>Terverifikasi</div>
        </div>
        <div style={{ flex: 1, background: '#E8F5E9', borderRadius: 8, padding: '12px 16px', textAlign: 'center' }}>
          <div style={{ fontSize: 24, fontWeight: 700, color: '#2E7D32' }}>{approvedCount}</div>
          <div style={{ fontSize: 11, color: '#888' }}>Disetujui</div>
        </div>
        <div style={{ flex: 1, background: '#F3E5F5', borderRadius: 8, padding: '12px 16px', textAlign: 'center' }}>
          <div style={{ fontSize: 24, fontWeight: 700, color: '#7B1FA2' }}>{data.length}</div>
          <div style={{ fontSize: 11, color: '#888' }}>Total</div>
        </div>
      </div>

      {loading ? (
        <div className="loading-wrap"><div className="spinner" /><p>Memuat...</p></div>
      ) : data.length === 0 ? (
        <div className="empty-state"><h4>Belum ada data BPJS</h4></div>
      ) : (
        <div className="table-wrap">
          <table className="salary-table">
            <thead>
              <tr className="sub-header-row">
                <th className="col-no">NO</th>
                <th className="col-nama">NAMA</th>
                <th className="col-gaji">Upah</th>
                <th className="col-tunj">JHT</th>
                <th className="col-tunj">JKK+JKM</th>
                <th className="col-tunj">JP</th>
                <th className="col-tunj">JPK</th>
                <th className="col-bruto">Jml Tunjangan</th>
                <th className="col-thp">Jml Iuran</th>
                <th className="col-status">Status</th>
                <th className="col-aksi">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {data.map((r, i) => (
                <tr key={r.id}>
                  <td className="col-no">{i + 1}</td>
                  <td className="col-nama">{empName(r.employee || {})}</td>
                  <td className="col-gaji">{formatRupiah(r.upah_sebulan)}</td>
                  <td className="col-tunj">{formatRupiah(r.jht_perusahaan)}</td>
                  <td className="col-tunj">{formatRupiah(r.jkk_jkm_perusahaan)}</td>
                  <td className="col-tunj">{formatRupiah(r.jp_perusahaan)}</td>
                  <td className="col-tunj">{formatRupiah(r.jpk_perusahaan)}</td>
                  <td className="col-bruto">{formatRupiah(r.total_tunjangan)}</td>
                  <td className="col-thp">{formatRupiah(r.total_iuran)}</td>
                  <td className="col-status">
                    <ApprovalStatus model="bpjs" id={r.id}
                      verifiedBy={r.verified_by} verifiedAt={r.verified_at}
                      approvedBy={r.approved_by} approvedAt={r.approved_at}
                      onUpdate={() => fetchData()} />
                  </td>
                  <td className="col-aksi">
                    {!r.verified_by && perm.can('canVerify') && (
                      <button className="btn btn-sm btn-outline" onClick={async () => {
                        await api.post('/approval/verify', { model: 'bpjs', id: r.id });
                        fetchData();
                      }}>Verifikasi</button>
                    )}
                    {r.verified_by && !r.approved_by && perm.can('canApprove') && (
                      <button className="btn btn-sm btn-primary" onClick={async () => {
                        await api.post('/approval/approve', { model: 'bpjs', id: r.id });
                        fetchData();
                      }}>Setujui</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
