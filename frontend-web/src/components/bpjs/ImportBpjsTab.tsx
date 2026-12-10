import { useState, useRef } from 'react';
import api from '../../services/api';
import * as XLSX from 'xlsx';

interface Props { periode: string }

export default function ImportBpjsTab({ periode }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<any[]>([]);
  const [snackbar, setSnackbar] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);

    const reader = new FileReader();
    reader.onload = (evt) => {
      const data = new Uint8Array(evt.target?.result as ArrayBuffer);
      const wb = XLSX.read(data, { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows: any[] = XLSX.utils.sheet_to_json(ws);
      setPreview(rows.slice(0, 5));
    };
    reader.readAsArrayBuffer(f);
  };

  const handleImport = async () => {
    if (!file) { setSnackbar('Pilih file Excel terlebih dahulu'); return; }
    setImporting(true);
    try {
      const reader = new FileReader();
      reader.onload = async (evt) => {
        const data = new Uint8Array(evt.target?.result as ArrayBuffer);
        const wb = XLSX.read(data, { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows: any[] = XLSX.utils.sheet_to_json(ws);
        let imported = 0, errors = 0;
        for (const row of rows) {
          try {
            const nik = String(row['NIK'] || row['nik'] || '');
            if (!nik) continue;
            const empRes = await api.get('/employees', { params: { search: nik, per_page: 1 } });
            const empList = empRes.data.data?.data || empRes.data.data || [];
            if (empList.length === 0) { errors++; continue; }
            const emp = empList[0];
            const upah = parseFloat(row['Upah Sebulan'] || row['upah_sebulan'] || 0);
            await api.post('/bpjs', { employee_id: emp.id, periode, upah_sebulan: upah });
            imported++;
          } catch { errors++; }
        }
        setSnackbar(`Import selesai: ${imported} berhasil, ${errors} gagal`);
        setFile(null);
        setPreview([]);
        if (fileRef.current) fileRef.current.value = '';
        setImporting(false);
      };
      reader.readAsArrayBuffer(file);
    } catch {
      setSnackbar('Gagal import file');
      setImporting(false);
    }
  };

  const downloadTemplate = () => {
    const template = [
      { 'NIK': 'EMP-001', 'Nama': 'Contoh Pegawai', 'Upah Sebulan': 7900000 },
    ];
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(template);
    XLSX.utils.book_append_sheet(wb, ws, 'Template BPJS');
    XLSX.writeFile(wb, 'template_import_bpjs.xlsx');
  };

  return (
    <div>
      <div style={{ background: 'var(--primary-light)', padding: '8px 14px', borderRadius: 8, fontSize: 12, color: 'var(--primary)', marginBottom: 12 }}>
        Import data BPJS dari file Excel. Download template terlebih dahulu untuk melihat format yang diharapkan.
      </div>

      <div className="flex gap-2" style={{ marginBottom: 16 }}>
        <button className="btn btn-outline" onClick={downloadTemplate}>Download Template</button>
      </div>

      <div style={{ border: '2px dashed var(--gray-300)', borderRadius: 12, padding: 32, textAlign: 'center', background: '#fafafa' }}>
        <input ref={fileRef} type="file" accept=".xlsx,.xls" onChange={handleFile} style={{ display: 'none' }} id="bpjs-import-input" />
        <label htmlFor="bpjs-import-input" style={{ cursor: 'pointer' }}>
          <div style={{ fontSize: 32, marginBottom: 8 }}>📂</div>
          <div style={{ fontWeight: 600 }}>{file ? file.name : 'Klik untuk pilih file Excel'}</div>
          <div style={{ fontSize: 12, color: '#888', marginTop: 4 }}>Format: .xlsx atau .xls</div>
        </label>
      </div>

      {preview.length > 0 && (
        <div style={{ marginTop: 16 }}>
          <h4 style={{ marginBottom: 8 }}>Pratinjau ({preview.length} baris pertama)</h4>
          <div className="table-wrap">
            <table className="salary-table">
              <thead>
                <tr><th>#</th>{Object.keys(preview[0]).map(k => <th key={k}>{k}</th>)}</tr>
              </thead>
              <tbody>
                {preview.map((row, i) => (
                  <tr key={i}><td>{i + 1}</td>{Object.keys(preview[0]).map(k => <td key={k}>{row[k]}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
          <button className="btn btn-primary" style={{ marginTop: 12 }} onClick={handleImport} disabled={importing}>
            {importing ? 'Mengimport...' : 'Import Data'}
          </button>
        </div>
      )}

      {snackbar && <div className="snackbar"><span>{snackbar}</span><button className="snackbar-close" onClick={() => setSnackbar(null)}>✕</button></div>}
    </div>
  );
}
