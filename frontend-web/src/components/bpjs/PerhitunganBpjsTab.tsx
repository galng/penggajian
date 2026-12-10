import { useState, useEffect, useCallback } from 'react';
import { formatRupiah } from '../../utils/format';
import api from '../../services/api';

interface SalaryItem {
  id: number;
  gaji_pokok: number;
  tunj_struktural: number;
  tunj_fungsional?: number;
  tunj_komunikasi?: number;
  tunj_jobdesc?: number;
  tunj_kendaraan?: number;
  tunj_pendidikan?: number;
  tunj_masakerja?: number;
  tunj_insentif?: number;
  tunj_makan?: number;
  tunj_pph?: number;
  tunj_jamsostek?: number;
  employee?: { id: number; nik: string; user?: { name: string } };
}

interface CalcResult {
  empName: string;
  employee: { id: number; nik: string; user?: { name: string } };
  dpp: number;
  jht: number;
  jkkJkm: number;
  jp: number;
  jpk: number;
  totalTunj: number;
  jpPegawai: number;
  jhtPegawai: number;
  totalIuran: number;
}

interface Props {
  periode: string;
  month: number;
  year: number;
}

export default function PerhitunganBpjsTab({ periode }: Props) {
  const [data, setData] = useState<CalcResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [snackbar, setSnackbar] = useState<string | null>(null);
  const [settings, setSettings] = useState<any[]>([]);

  const fetchSettings = useCallback(async () => {
    try {
      const res = await api.get('/bpjs-settings');
      setSettings(res.data.data || []);
    } catch {}
  }, []);

  useEffect(() => { fetchSettings(); }, [fetchSettings]);

  const round = (v: number) => Math.round(v * 100) / 100;

  const SALARY_COMPONENTS = [
    'gaji_pokok', 'tunj_struktural', 'tunj_fungsional', 'tunj_komunikasi',
    'tunj_jobdesc', 'tunj_kendaraan', 'tunj_pendidikan', 'tunj_masakerja',
    'tunj_insentif', 'tunj_makan', 'tunj_pph', 'tunj_jamsostek',
  ] as const;

  const applyRounding = (v: number, method?: string | null): number => {
    switch (method) {
      case 'up': return Math.ceil(v);
      case 'down': return Math.floor(v);
      case 'thousands': return Math.round(v / 1000) * 1000;
      case 'hundreds': return Math.round(v / 100) * 100;
      default: return round(v);
    }
  };

  const resolveDasar = (s: any, component: string, baseGaji: number, baseBpjs: number, map: Record<string, number>): number => {
    const sum = (keys: readonly string[]) => keys.reduce((acc, k) => acc + Number(map[k] || 0), 0);
    switch (s?.dasar_perhitungan) {
      case 'custom_formula': {
        const komponen: string[] = Array.isArray(s?.komponen_gaji) ? s.komponen_gaji : [];
        return komponen.length > 0 ? sum(komponen) : baseBpjs;
      }
      case 'gaji_pokok':
      case 'gaji':
        return baseGaji;
      case 'gaji_bpjs':
        return baseBpjs;
      case 'penghasilan_tetap':
      case 'penghasilan_bruto':
        return sum(SALARY_COMPONENTS);
      default:
        return ['JHT', 'JKK', 'JKM'].includes(component) ? baseBpjs : baseGaji;
    }
  };

  const calcWithSettings = (item: SalaryItem, bpjsSettings: any[]) => {
    const e = item.employee || { id: 0, nik: '' };
    const map: Record<string, number> = {};
    SALARY_COMPONENTS.forEach(k => { map[k] = Number((item as unknown as Record<string, unknown>)[k] || 0); });
    const baseGaji = map.gaji_pokok;
    const baseBpjs = baseGaji + map.tunj_struktural;

    const getRate = (comp: string) => bpjsSettings.find((s: any) => s.component === comp);

    const jht = getRate('JHT');
    const jkk = getRate('JKK');
    const jkm = getRate('JKM');
    const jp = getRate('JP');
    const jpk = getRate('JPK');

    const jhtDasar = resolveDasar(jht, 'JHT', baseGaji, baseBpjs, map);
    const jkkDasar = resolveDasar(jkk, 'JKK', baseGaji, baseBpjs, map);
    const jkmDasar = resolveDasar(jkm, 'JKM', baseGaji, baseBpjs, map);
    const jpDasar = resolveDasar(jp, 'JP', baseGaji, baseBpjs, map);
    const jpkDasar = resolveDasar(jpk, 'JPK', baseGaji, baseBpjs, map);

    const jhtD = jht?.max_wage && jhtDasar > jht.max_wage ? jht.max_wage : jhtDasar;
    const jkkD = jkk?.max_wage && jkkDasar > jkk.max_wage ? jkk.max_wage : jkkDasar;
    const jkmD = jkm?.max_wage && jkmDasar > jkm.max_wage ? jkm.max_wage : jkmDasar;
    const jpD = jp?.max_wage && jpDasar > jp.max_wage ? jp.max_wage : jpDasar;
    const jpkD = jpk?.max_wage && jpkDasar > jpk.max_wage ? jpk.max_wage : jpkDasar;

    const jhtAmt = applyRounding(jhtD * ((jht?.company_rate || 0) / 100), jht?.rounding_method);
    const jkkAmt = applyRounding(jkkD * ((jkk?.company_rate || 0) / 100), jkk?.rounding_method);
    const jkmAmt = applyRounding(jkmD * ((jkm?.company_rate || 0) / 100), jkm?.rounding_method);
    const jpAmt = applyRounding(jpD * ((jp?.company_rate || 0) / 100), jp?.rounding_method);
    const jpkAmt = applyRounding(jpkD * ((jpk?.company_rate || 0) / 100), jpk?.rounding_method);
    const totalTunj = round(jhtAmt + jkkAmt + jkmAmt + jpAmt + jpkAmt);

    const jpPeg = applyRounding(jpD * ((jp?.employee_rate || 0) / 100), jp?.rounding_method);
    const jhtPeg = applyRounding((jhtD * ((jht?.employee_rate || 0) / 100)) + (jht?.fixed_component || 0), jht?.rounding_method);

    return {
      empName: e?.user?.name || e?.nik || `#${e?.id}`,
      employee: e,
      dpp: baseBpjs,
      jht: jhtAmt,
      jkkJkm: round(jkkAmt + jkmAmt),
      jp: jpAmt,
      jpk: jpkAmt,
      totalTunj,
      jpPegawai: jpPeg,
      jhtPegawai: jhtPeg,
      totalIuran: round(totalTunj + jpPeg + jhtPeg),
    };
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [salRes, setRes] = await Promise.all([
        api.get('/salary-groups', { params: { periode, per_page: 200 } }),
        api.get('/bpjs-settings'),
      ]);
      const raw: SalaryItem[] = salRes.data.data?.data || salRes.data.data || [];
      const bpjsSettings = setRes.data.data || [];
      setSettings(bpjsSettings);
      setData(raw.filter(i => i.employee).map(item => calcWithSettings(item, bpjsSettings)));
    } catch { setSnackbar('Gagal memuat data'); }
    finally { setLoading(false); }
  }, [periode]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const f = (v: number | string | null | undefined) => (Number(v) || 0).toLocaleString('id-ID');
  const totalOf = (key: string) => data.reduce((s, i) => s + Number(i[key as keyof CalcResult]), 0);

  return (
    <div>
      <div className="flex gap-2" style={{ marginBottom: 12 }}>
        <button className="btn btn-outline" onClick={fetchData}>Perbarui</button>
      </div>

      <div style={{ background: 'var(--primary-light)', padding: '8px 14px', borderRadius: 8, fontSize: 12, color: 'var(--primary)', marginBottom: 12 }}>
        Perhitungan menggunakan tarif dari menu Setting Penggajian &gt; Setting BPJS. Ubah tarif di menu tersebut untuk menyesuaikan perhitungan.
      </div>

      {loading ? (
        <div className="loading-wrap"><div className="spinner" /><p>Memuat data...</p></div>
      ) : data.length === 0 ? (
        <div className="empty-state"><h4>Tidak ada data</h4></div>
      ) : (
        <div className="table-wrap">
          <table className="salary-table">
            <thead>
              <tr className="cluster-row">
                <th colSpan={3}></th>
                <th className="cluster-tunjangan" colSpan={4}>TUNJANGAN DITANGGUNG PERUSAHAAN</th>
                <th className="cluster-jumlah" colSpan={4}>JUMLAH</th>
              </tr>
              <tr className="sub-header-row">
                <th className="col-no">NO</th>
                <th className="col-nama">NAMA</th>
                <th className="col-gaji">Gaji + Tunj. Jabatan</th>
                <th className="col-tunj">JHT</th>
                <th className="col-tunj">JKK+JKM</th>
                <th className="col-tunj">JP</th>
                <th className="col-tunj">JPK</th>
                <th className="col-bruto">JML TUNJANGAN</th>
                <th className="col-tunj">JP PEGAWAI</th>
                <th className="col-tunj">JHT PEGAWAI</th>
                <th className="col-thp">JML IURAN</th>
              </tr>
            </thead>
            <tbody>
              {data.map((r, i) => (
                <tr key={i}>
                  <td className="col-no">{i + 1}</td>
                  <td className="col-nama">{r.empName}</td>
                  <td className="col-gaji">{formatRupiah(r.dpp)}</td>
                  <td className="col-tunj">{formatRupiah(r.jht)}</td>
                  <td className="col-tunj">{formatRupiah(r.jkkJkm)}</td>
                  <td className="col-tunj">{formatRupiah(r.jp)}</td>
                  <td className="col-tunj">{formatRupiah(r.jpk)}</td>
                  <td className="col-bruto">{formatRupiah(r.totalTunj)}</td>
                  <td className="col-tunj">{formatRupiah(r.jpPegawai)}</td>
                  <td className="col-tunj">{formatRupiah(r.jhtPegawai)}</td>
                  <td className="col-thp">{formatRupiah(r.totalIuran)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="total-row">
                <td></td><td style={{ fontWeight: 700 }}>TOTAL</td>
                <td>{formatRupiah(totalOf('dpp'))}</td>
                <td>{formatRupiah(totalOf('jht'))}</td>
                <td>{formatRupiah(totalOf('jkkJkm'))}</td>
                <td>{formatRupiah(totalOf('jp'))}</td>
                <td>{formatRupiah(totalOf('jpk'))}</td>
                <td>{formatRupiah(totalOf('totalTunj'))}</td>
                <td>{formatRupiah(totalOf('jpPegawai'))}</td>
                <td>{formatRupiah(totalOf('jhtPegawai'))}</td>
                <td>{formatRupiah(totalOf('totalIuran'))}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      {settings.length > 0 && (
        <div style={{ marginTop: 16, background: '#f8f9fa', borderRadius: 8, padding: 12, fontSize: 12 }}>
          <strong style={{ color: 'var(--gray-700)' }}>Tarif Aktif:</strong>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginTop: 6 }}>
            {settings.map((s: any) => (
              <span key={s.component} style={{ background: '#fff', padding: '4px 10px', borderRadius: 6, border: '1px solid #e0e0e0' }}>
                {s.component}: <strong>{s.company_rate}%</strong> (P) / <strong>{s.employee_rate}%</strong> (K)
                {s.max_wage ? ` / Max: ${formatRupiah(s.max_wage)}` : ''}
              </span>
            ))}
          </div>
        </div>
      )}

      {snackbar && <div className="snackbar"><span>{snackbar}</span><button className="snackbar-close" onClick={() => setSnackbar(null)}>✕</button></div>}
    </div>
  );
}
