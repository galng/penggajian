import { useState, useEffect, useCallback } from 'react';
import { formatRupiah } from '../../utils/format';
import api from '../../services/api';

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
  employee?: { user?: { name?: string }; nik?: string; id?: number };
}

interface BpjsSetting {
  component: string;
  company_rate: number;
  employee_rate: number;
  fixed_component: number;
}

interface Props { periode: string }

export default function DetailBpjsTab({ periode }: Props) {
  const [data, setData] = useState<BpjsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<BpjsItem | null>(null);
  const [settings, setSettings] = useState<BpjsSetting[]>([]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [bpjsRes, setRes] = await Promise.all([
        api.get('/bpjs', { params: { periode, per_page: 200 } }),
        api.get('/bpjs-settings'),
      ]);
      setData(bpjsRes.data.data?.data || bpjsRes.data.data || []);
      setSettings(setRes.data.data || []);
    } catch {}
    finally { setLoading(false); }
  }, [periode]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const getRate = (comp: string) => settings.find(s => s.component === comp);

  const empName = (e: { user?: { name?: string }; nik?: string; id?: number }) =>
    e?.user?.name || e?.nik || `#${e?.id}`;

  return (
    <div>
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
                <th className="col-gaji">Upah Sebulan</th>
                <th className="col-tunj">JHT</th>
                <th className="col-tunj">JKK+JKM</th>
                <th className="col-tunj">JP</th>
                <th className="col-tunj">JPK</th>
                <th className="col-thp">Total Iuran</th>
                <th className="col-aksi">Detail</th>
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
                  <td className="col-thp">{formatRupiah(r.total_iuran)}</td>
                  <td className="col-aksi">
                    <button className="btn btn-outline btn-sm" onClick={() => setSelected(r)}>Detail</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selected && (
        <div className="modal-overlay" onClick={() => setSelected(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 500 }}>
            <div className="modal-header">
              <h3>Detail BPJS — {empName(selected.employee || {})}</h3>
            </div>
            <div className="modal-body">
              <div style={{ borderBottom: '2px solid var(--primary)', paddingBottom: 8, marginBottom: 12, fontWeight: 600, fontSize: 14, color: 'var(--primary)' }}>
                BPJS PERUSAHAAN
              </div>

              <DetailRow label="Gaji BPJS" value={selected.upah_sebulan} />
              <div style={{ height: 1, background: '#eee', margin: '8px 0' }} />

              <DetailRow label="JHT" value={selected.jht_perusahaan}
                rate={getRate('JHT')?.company_rate}
                formula={`${formatRupiah(selected.upah_sebulan)} × ${getRate('JHT')?.company_rate || 3.7}%`} />
              <DetailRow label="JKK" value={selected.jkk_jkm_perusahaan}
                rate={Number(getRate('JKK')?.company_rate || 0) + Number(getRate('JKM')?.company_rate || 0)}
                formula={`${formatRupiah(selected.upah_sebulan)} × ${(Number(getRate('JKK')?.company_rate || 0) + Number(getRate('JKM')?.company_rate || 0)).toFixed(2)}%`} />
              <DetailRow label="JP" value={selected.jp_perusahaan}
                rate={getRate('JP')?.company_rate}
                formula={`${formatRupiah(selected.upah_sebulan)} × ${getRate('JP')?.company_rate || 2}%`} />
              <DetailRow label="JPK" value={selected.jpk_perusahaan}
                rate={getRate('JPK')?.company_rate}
                formula={`${formatRupiah(selected.upah_sebulan)} × ${getRate('JPK')?.company_rate || 5}%`} />

              <div style={{ height: 1, background: '#eee', margin: '8px 0' }} />
              <DetailRow label="Jumlah Tunjangan" value={selected.total_tunjangan} isTotal />

              <div style={{ borderBottom: '2px solid var(--warning)', paddingBottom: 8, marginTop: 12, marginBottom: 12, fontWeight: 600, fontSize: 14, color: '#E65100' }}>
                POTONGAN PEGAWAI
              </div>

              <DetailRow label="JP Pegawai" value={selected.jp_pegawai}
                rate={getRate('JP')?.employee_rate}
                formula={`${formatRupiah(selected.upah_sebulan)} × ${getRate('JP')?.employee_rate || 1}%`} />
              <DetailRow label="JHT Pegawai" value={selected.jht_pegawai}
                rate={getRate('JHT')?.employee_rate}
                formula={
                  getRate('JHT')?.fixed_component
                    ? `${formatRupiah(selected.upah_sebulan)} × ${getRate('JHT')?.employee_rate || 2}% + ${formatRupiah(getRate('JHT')!.fixed_component)}`
                    : `${formatRupiah(selected.upah_sebulan)} × ${getRate('JHT')?.employee_rate || 2}%`
                } />

              <div style={{ height: 1, background: '#eee', margin: '8px 0' }} />
              <DetailRow label="Jumlah Iuran" value={selected.total_iuran} isTotal />
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setSelected(null)}>Tutup</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function DetailRow({ label, value, rate, formula, isTotal }: {
  label: string; value: number; rate?: number; formula?: string; isTotal?: boolean;
}) {
  return (
    <div style={{
      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      padding: '6px 0', fontWeight: isTotal ? 700 : 400,
      fontSize: isTotal ? 14 : 13, color: isTotal ? 'var(--primary)' : 'inherit',
    }}>
      <div>
        <div>{label}</div>
        {rate !== undefined && <div style={{ fontSize: 11, color: '#888' }}>{rate}%</div>}
        {formula && <div style={{ fontSize: 10, color: '#aaa', marginTop: 1 }}>= {formula}</div>}
      </div>
      <div style={{ fontWeight: isTotal ? 700 : 500 }}>
        = {formatRupiah(value)}
      </div>
    </div>
  );
}
