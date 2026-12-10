import { useState, useCallback, useEffect } from 'react';
import api from '../services/api';
import { formatDate } from '../utils/format';

const ACTION_LABELS: Record<string, string> = {
  PAYROLL_GENERATE: 'Generate Payroll',
  PAYROLL_GENERATE_BULK: 'Generate Payroll Massal',
  PAYROLL_UPDATE: 'Update Payroll',
  PAYROLL_DELETE: 'Hapus Payroll',
  PAYROLL_BULK_PAY: 'Bayar Payroll Massal',
  VERIFY: 'Verifikasi',
  APPROVE: 'Setujui',
  PAY: 'Pembayaran',
  PIN_SETUP: 'Buat PIN',
  PIN_CHANGE: 'Ubah PIN',
  PIN_VERIFY_FAILED: 'PIN Verifikasi Gagal',
  PIN_APPROVE_FAILED: 'PIN Approve Gagal',
  PIN_PAY_FAILED: 'PIN Pay Gagal',
};

const ACTION_COLORS: Record<string, string> = {
  PAYROLL_GENERATE: 'badge-blue',
  PAYROLL_GENERATE_BULK: 'badge-blue',
  PAYROLL_UPDATE: 'badge-blue',
  PAYROLL_DELETE: 'badge-red',
  PAYROLL_BULK_PAY: 'badge-green',
  VERIFY: 'badge-orange',
  APPROVE: 'badge-green',
  PAY: 'badge-green',
  PIN_SETUP: 'badge-default',
  PIN_CHANGE: 'badge-default',
  PIN_VERIFY_FAILED: 'badge-red',
  PIN_APPROVE_FAILED: 'badge-red',
  PIN_PAY_FAILED: 'badge-red',
};

interface AuditLog {
  id: number;
  action: string;
  description?: string;
  ip_address?: string;
  user_agent?: string;
  model_type?: string;
  model_id?: number;
  old_values?: Record<string, unknown>;
  new_values?: Record<string, unknown>;
  hash?: string;
  previous_hash?: string;
  created_at: string;
  user?: { name?: string; email?: string };
}

interface VerifyResult {
  total_logs: number;
  valid_logs: number;
  tampered: number;
}

export default function AuditLogPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [snackbar, setSnackbar] = useState('');
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [verifyResult, setVerifyResult] = useState<VerifyResult | null>(null);
  const [verifying, setVerifying] = useState(false);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string | number> = { per_page: 50 };
      if (actionFilter) params.action = actionFilter;
      if (search.trim()) params.search = search.trim();
      const res = await api.get('/audit-logs', { params });
      setLogs(res.data.data?.data || res.data.data || []);
    } catch (err: unknown) {
      setSnackbar((err as { message?: string }).message || 'Gagal memuat log');
    } finally {
      setLoading(false);
    }
  }, [actionFilter, search]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  const handleVerifyChain = async () => {
    setVerifying(true);
    try {
      const res = await api.get('/audit-logs/verify-chain');
      setVerifyResult(res.data.data);
    } catch (err: unknown) {
      setSnackbar((err as { message?: string }).message || 'Gagal verifikasi rantai');
    } finally {
      setVerifying(false);
    }
  };

  const empName = (e: { user?: { name?: string }; nik?: string; id?: number }) => e?.user?.name || e?.nik || `#${e?.id}`;

  const actionLabel = (action: string) => ACTION_LABELS[action] || action;
  const actionColor = (action: string) => ACTION_COLORS[action] || 'badge-default';

  const uniqueActions = [...new Set(logs.map(l => l.action))];

  return (
    <div>
      <div className="page-header">
        <h2>Audit Log</h2>
        <div className="flex gap-2">
          <button className="btn btn-outline" onClick={handleVerifyChain} disabled={verifying}>
            {verifying ? 'Memverifikasi...' : 'Verifikasi Rantai Hash'}
          </button>
        </div>
      </div>
      <div className="page-body">
        <div className="filter-bar no-print">
          <div className="search-wrap">
            <input placeholder="Cari user atau deskripsi..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <select className="form-select" style={{ width: 200 }} value={actionFilter} onChange={e => setActionFilter(e.target.value)}>
            <option value="">Semua Aksi</option>
            {Object.entries(ACTION_LABELS).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
          <div className="text-sm text-muted">{logs.length} log</div>
        </div>

        {verifyResult && (
          <div className="card" style={{ marginBottom: 16, borderLeft: `4px solid ${verifyResult.tampered > 0 ? 'var(--danger)' : 'var(--success)'}` }}>
            <div className="card-body" style={{ padding: 16 }}>
              <div className="flex gap-4" style={{ alignItems: 'center', flexWrap: 'wrap' }}>
                <h4 style={{ margin: 0 }}>Hasil Verifikasi Rantai Hash</h4>
                <span className={`badge ${verifyResult.tampered > 0 ? 'badge-red' : 'badge-green'}`}>
                  {verifyResult.tampered > 0 ? `${verifyResult.tampered} rusak` : 'Semua Valid'}
                </span>
              </div>
              <div className="flex gap-4" style={{ marginTop: 8, fontSize: 13, color: '#666' }}>
                <span>Total Log: <strong>{verifyResult.total_logs}</strong></span>
                <span>Valid: <strong style={{ color: 'var(--success)' }}>{verifyResult.valid_logs}</strong></span>
                {verifyResult.tampered > 0 && (
                  <span>Rusak: <strong style={{ color: 'var(--danger)' }}>{verifyResult.tampered}</strong></span>
                )}
              </div>
            </div>
          </div>
        )}

        {loading ? (
          <div className="loading-wrap"><div className="spinner" /><p>Memuat log...</p></div>
        ) : logs.length === 0 ? (
          <div className="empty-state">
            <h4>Tidak ada log</h4>
            <p>Belum ada aktivitas yang tercatat</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="salary-table">
              <thead>
                <tr>
                  <th>No</th>
                  <th>Waktu</th>
                  <th>User</th>
                  <th>Aksi</th>
                  <th>Deskripsi</th>
                  <th>IP Address</th>
                  <th>Detail</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log, idx) => (
                  <tr key={log.id}>
                    <td>{idx + 1}</td>
                    <td style={{ whiteSpace: 'nowrap', fontSize: 12 }}>
                      {formatDate(log.created_at)} <br />
                      <span className="text-muted">{new Date(log.created_at).toLocaleTimeString('id-ID')}</span>
                    </td>
                    <td>{log.user?.name || '-'}</td>
                    <td>
                      <span className={`badge ${actionColor(log.action)}`}>
                        {actionLabel(log.action)}
                      </span>
                    </td>
                    <td style={{ maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {log.description || '-'}
                    </td>
                    <td style={{ fontSize: 12 }}>{log.ip_address || '-'}</td>
                    <td>
                      <button className="btn btn-sm btn-outline" onClick={() => setExpandedId(expandedId === log.id ? null : log.id)}>
                        {expandedId === log.id ? 'Tutup' : 'Lihat'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {expandedId && (
          <div className="card" style={{ marginTop: 16 }}>
            <div className="card-header"><h4>Detail Log #{expandedId}</h4></div>
            <div className="card-body">
              {(() => {
                const log = logs.find(l => l.id === expandedId);
                if (!log) return null;
                return (
                  <div style={{ fontSize: 13, lineHeight: 1.8 }}>
                    <div className="form-row">
                      <div className="form-group"><strong>Action:</strong> {actionLabel(log.action)}</div>
                      <div className="form-group"><strong>User:</strong> {log.user?.name || '-'} ({log.user?.email || '-'})</div>
                    </div>
                    <div className="form-row">
                      <div className="form-group"><strong>Model:</strong> {log.model_type || '-'}</div>
                      <div className="form-group"><strong>Model ID:</strong> {log.model_id || '-'}</div>
                    </div>
                    <div className="form-row">
                      <div className="form-group"><strong>IP Address:</strong> {log.ip_address || '-'}</div>
                      <div className="form-group"><strong>User Agent:</strong> <span style={{ fontSize: 11 }}>{log.user_agent || '-'}</span></div>
                    </div>
                    <div className="form-group">
                      <strong>Deskripsi:</strong>
                      <p>{log.description || '-'}</p>
                    </div>
                    {log.old_values && (
                      <div className="form-group">
                        <strong>Data Lama:</strong>
                        <pre style={{ fontSize: 11, background: '#f5f5f5', padding: 12, borderRadius: 8, maxHeight: 200, overflow: 'auto', marginTop: 4 }}>
                          {JSON.stringify(log.old_values, null, 2)}
                        </pre>
                      </div>
                    )}
                    {log.new_values && (
                      <div className="form-group">
                        <strong>Data Baru:</strong>
                        <pre style={{ fontSize: 11, background: '#f5f5f5', padding: 12, borderRadius: 8, maxHeight: 200, overflow: 'auto', marginTop: 4 }}>
                          {JSON.stringify(log.new_values, null, 2)}
                        </pre>
                      </div>
                    )}
                    <div className="form-group">
                      <strong>Hash:</strong>
                      <pre style={{ fontSize: 10, background: '#f5f5f5', padding: 12, borderRadius: 8, wordBreak: 'break-all', marginTop: 4 }}>{log.hash}</pre>
                    </div>
                    <div className="form-group">
                      <strong>Previous Hash:</strong>
                      <pre style={{ fontSize: 10, background: '#f5f5f5', padding: 12, borderRadius: 8, wordBreak: 'break-all', marginTop: 4 }}>{log.previous_hash || '(Tidak ada - log pertama)'}</pre>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        )}
      </div>

      {snackbar && (
        <div className="snackbar">
          <span>{snackbar}</span>
          <button className="snackbar-close" onClick={() => setSnackbar('')}>&times;</button>
        </div>
      )}
    </div>
  );
}
