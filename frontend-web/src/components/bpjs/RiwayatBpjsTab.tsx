import { useState, useEffect, useCallback } from 'react';
import { formatRupiah } from '../../utils/format';
import api from '../../services/api';

interface HistoryItem {
  id: number;
  employee_id: number;
  periode: string;
  upah_sebulan: number;
  jht_perusahaan: number;
  jkk_jkm_perusahaan: number;
  jp_perusahaan: number;
  jpk_perusahaan: number;
  total_tunjangan: number;
  jp_pegawai: number;
  jht_pegawai: number;
  total_iuran: number;
  created_at: string;
  employee?: { user?: { name?: string }; nik?: string; id?: number };
}

interface Props { periode: string }

export default function RiwayatBpjsTab({ periode }: Props) {
  const [data, setData] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPeriode, setSelectedPeriode] = useState(periode);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/bpjs', { params: { periode: selectedPeriode, per_page: 200 } });
      setData(res.data.data?.data || res.data.data || []);
    } catch {}
    finally { setLoading(false); }
  }, [selectedPeriode]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const empName = (e: { user?: { name?: string }; nik?: string; id?: number }) =>
    e?.user?.name || e?.nik || `#${e?.id}`;

  const totalOf = (key: keyof HistoryItem) => data.reduce((s, i) => s + Number(i[key] || 0), 0);

  return (
    <div>
      <div className="flex gap-2" style={{ marginBottom: 16, alignItems: 'center' }}>
        <label style={{ fontSize: 13, fontWeight: 500 }}>Periode:</label>
        <input className="form-input" type="month" value={selectedPeriode}
          onChange={e => setSelectedPeriode(e.target.value)} style={{ width: 180 }} />
      </div>

      {loading ? (
        <div className="loading-wrap"><div className="spinner" /><p>Memuat...</p></div>
      ) : data.length === 0 ? (
        <div className="empty-state"><h4>Tidak ada data untuk periode {selectedPeriode}</h4></div>
      ) : (
        <div>
          <div style={{ fontSize: 12, color: '#888', marginBottom: 8 }}>
            Menampilkan {data.length} data untuk periode {selectedPeriode}
          </div>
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
                  <th className="col-tunj">JP Pegawai</th>
                  <th className="col-tunj">JHT Pegawai</th>
                  <th className="col-thp">Jml Iuran</th>
                  <th>Tanggal</th>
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
                    <td className="col-tunj">{formatRupiah(r.jp_pegawai)}</td>
                    <td className="col-tunj">{formatRupiah(r.jht_pegawai)}</td>
                    <td className="col-thp">{formatRupiah(r.total_iuran)}</td>
                    <td style={{ fontSize: 11, color: '#888' }}>
                      {r.created_at ? new Date(r.created_at).toLocaleDateString('id-ID') : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="total-row">
                  <td></td><td style={{ fontWeight: 700 }}>TOTAL</td>
                  <td>{formatRupiah(totalOf('upah_sebulan'))}</td>
                  <td>{formatRupiah(totalOf('jht_perusahaan'))}</td>
                  <td>{formatRupiah(totalOf('jkk_jkm_perusahaan'))}</td>
                  <td>{formatRupiah(totalOf('jp_perusahaan'))}</td>
                  <td>{formatRupiah(totalOf('jpk_perusahaan'))}</td>
                  <td>{formatRupiah(totalOf('total_tunjangan'))}</td>
                  <td>{formatRupiah(totalOf('jp_pegawai'))}</td>
                  <td>{formatRupiah(totalOf('jht_pegawai'))}</td>
                  <td>{formatRupiah(totalOf('total_iuran'))}</td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
