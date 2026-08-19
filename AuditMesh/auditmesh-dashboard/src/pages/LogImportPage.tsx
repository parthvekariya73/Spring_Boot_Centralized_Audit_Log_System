import { useState, useCallback, useEffect } from 'react';
import { importApi, type ImportJob } from '../api';
import { Upload, CheckCircle, XCircle, Clock, RefreshCw, FileText } from 'lucide-react';

// ─── Status icon ───────────────────────────────────────────────────────────────
function StatusIcon({ status }: { status: ImportJob['status'] }) {
  switch (status) {
    case 'COMPLETED':  return <CheckCircle size={15} color="var(--success)" />;
    case 'FAILED':     return <XCircle     size={15} color="var(--danger)" />;
    case 'PROCESSING': return <RefreshCw   size={15} color="var(--primary)" style={{ animation: 'spin 1s linear infinite' }} />;
    default:           return <Clock       size={15} color="var(--text-muted)" />;
  }
}

function formatBytes(bytes: number): string {
  if (!bytes) return '0 B';
  if (bytes < 1024)        return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

// ─── Log Import Page ───────────────────────────────────────────────────────────
export default function LogImportPage({ refreshKey }: { refreshKey: number }) {
  const [jobs, setJobs]         = useState<ImportJob[]>([]);
  const [loading, setLoading]   = useState(false);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [format, setFormat]     = useState('JSON_BATCH');
  const [appName, setAppName]   = useState('');
  const [lastJobId, setLastJobId] = useState<string | null>(null);

  const loadJobs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await importApi.list(0, 20);
      setJobs(res.data.content);
    } catch { setJobs([]); }
    finally { setLoading(false); }
  }, [refreshKey]);

  useEffect(() => { loadJobs(); }, [loadJobs]);

  // Poll active job
  useEffect(() => {
    if (!lastJobId) return;
    const job = jobs.find(j => j.id === lastJobId);
    if (!job || job.status === 'COMPLETED' || job.status === 'FAILED') return;
    const timer = setTimeout(() => loadJobs(), 2000);
    return () => clearTimeout(timer);
  }, [jobs, lastJobId, loadJobs]);

  const handleFile = async (file: File) => {
    if (!file) return;
    setUploading(true);
    try {
      const res = await importApi.upload(file, appName || undefined, format);
      setLastJobId(res.data.id);
      await loadJobs();
    } catch (e: any) {
      alert('Upload failed: ' + (e.response?.data?.error ?? e.message));
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  return (
    <div className="page-container animate-fade-in">
      <div className="page-header">
        <div>
          <div className="page-title">Log Import</div>
          <div className="page-subtitle">Bulk import audit logs from JSON, CSV, or legacy format files</div>
        </div>
      </div>

      {/* Upload panel */}
      <div className="glass-card" style={{ padding: 24, marginBottom: 20 }}>
        {/* Options row */}
        <div className="flex gap-3" style={{ marginBottom: 16, flexWrap: 'wrap' }}>
          <div>
            <label style={{ fontSize: 11, color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>
              File Format
            </label>
            <select
              id="select-import-format"
              className="form-input"
              style={{ width: 200 }}
              value={format}
              onChange={e => setFormat(e.target.value)}
            >
              <option value="JSON_BATCH">JSON Batch (NDJSON / Array)</option>
              <option value="OLD_VERSION_LOG">Legacy Pipe-Delimited Log</option>
              <option value="CSV">CSV (with header)</option>
            </select>
          </div>
          <div style={{ flex: 1, minWidth: 160 }}>
            <label style={{ fontSize: 11, color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>
              Application Name (optional)
            </label>
            <input
              id="input-import-app-name"
              className="form-input"
              placeholder="order-service"
              value={appName}
              onChange={e => setAppName(e.target.value)}
            />
          </div>
        </div>

        {/* Drag & drop zone */}
        <div
          id="drop-zone"
          onDragOver={e => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => document.getElementById('file-input')?.click()}
          style={{
            border: `2px dashed ${dragging ? 'var(--primary)' : 'var(--border)'}`,
            borderRadius: 'var(--radius-lg)',
            padding: '40px 24px',
            textAlign: 'center',
            cursor: 'pointer',
            background: dragging ? 'var(--primary-glow)' : 'var(--bg-card)',
            transition: 'all var(--transition)',
          }}
          onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--border-hover)')}
          onMouseLeave={e => !dragging && (e.currentTarget.style.borderColor = 'var(--border)')}
        >
          <input
            id="file-input"
            type="file"
            style={{ display: 'none' }}
            accept=".json,.log,.csv,.ndjson,.txt"
            onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])}
          />
          {uploading ? (
            <div>
              <RefreshCw size={32} color="var(--primary)" style={{ margin: '0 auto 12px', animation: 'spin 1s linear infinite' }} />
              <div style={{ color: 'var(--text-primary)', fontWeight: 600 }}>Uploading…</div>
            </div>
          ) : (
            <div>
              <Upload size={32} color="var(--text-muted)" style={{ margin: '0 auto 12px' }} />
              <div style={{ color: 'var(--text-primary)', fontWeight: 600, marginBottom: 4 }}>
                Drag & drop a log file, or click to browse
              </div>
              <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                Supports .json, .ndjson, .log, .csv — max 100 MB
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Jobs list */}
      <div className="glass-card" style={{ overflow: 'hidden' }}>
        <div style={{
          padding: '16px 20px 12px',
          borderBottom: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-primary)' }}>
            Import History
          </div>
          <button id="btn-refresh-jobs" className="btn btn-ghost btn-icon btn-sm" onClick={loadJobs}>
            <RefreshCw size={13} />
          </button>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Status</th>
                <th>File</th>
                <th>Format</th>
                <th>Application</th>
                <th>Size</th>
                <th>Processed</th>
                <th>Skipped</th>
                <th>Submitted</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i}>
                    {[...Array(8)].map((_, j) => (
                      <td key={j}><div className="skeleton" style={{ height: 13, borderRadius: 4 }} /></td>
                    ))}
                  </tr>
                ))
              ) : jobs.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>
                    <FileText size={28} style={{ margin: '0 auto 8px', display: 'block', opacity: 0.4 }} />
                    No import jobs yet
                  </td>
                </tr>
              ) : jobs.map(job => (
                <tr key={job.id}
                  style={{ background: job.id === lastJobId ? 'rgba(99,102,241,0.05)' : undefined }}>
                  <td>
                    <div className="flex items-center gap-2">
                      <StatusIcon status={job.status} />
                      <span style={{
                        fontSize: 11, fontWeight: 600,
                        color: job.status === 'COMPLETED' ? 'var(--success)'
                          : job.status === 'FAILED' ? 'var(--danger)'
                          : job.status === 'PROCESSING' ? 'var(--primary-light)'
                          : 'var(--text-muted)',
                      }}>
                        {job.status}
                      </span>
                    </div>
                    {job.errorMessage && (
                      <div
                        title={job.errorMessage}
                        style={{ fontSize: 10, color: 'var(--danger)', marginTop: 2, maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', cursor: 'help' }}
                      >
                        {job.errorMessage}
                      </div>
                    )}
                  </td>
                  <td style={{ fontSize: 12, color: 'var(--text-primary)', cursor: 'help' }} title={job.fileName}>{job.fileName}</td>
                  <td><span className="badge badge-info" style={{ fontSize: 9 }}>{job.fileFormat}</span></td>
                  <td style={{ fontSize: 12, cursor: 'help' }} title={job.applicationName ?? ''}>{job.applicationName ?? '—'}</td>
                  <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{formatBytes(job.fileSize)}</td>
                  <td style={{ color: 'var(--success)', fontWeight: 600 }}>{(job.recordsProcessed ?? 0).toLocaleString()}</td>
                  <td style={{ color: (job.recordsSkipped ?? 0) > 0 ? 'var(--warning)' : 'var(--text-muted)' }}>
                    {(job.recordsSkipped ?? 0).toLocaleString()}
                  </td>
                  <td style={{ fontSize: 11, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                    {new Date(job.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
