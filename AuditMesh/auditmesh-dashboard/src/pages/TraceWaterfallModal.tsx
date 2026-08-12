import { useState, useEffect } from 'react';
import { searchApi, type TraceItem, type SpanNode } from '../api';
import { X, ChevronDown, ChevronRight, AlertCircle, Clock, Code2 } from 'lucide-react';

// ─── Span color by type ────────────────────────────────────────────────────────
function spanColor(type?: string) {
  switch (type?.toUpperCase()) {
    case 'HTTP_REQUEST':      return 'var(--primary)';
    case 'CONTROLLER':        return 'var(--accent)';
    case 'SERVICE':           return 'var(--success)';
    case 'REPOSITORY':        return 'var(--warning)';
    case 'EXCEPTION':         return 'var(--danger)';
    case 'BUSINESS_OPERATION':return '#a78bfa';
    case 'LISTENER':          return '#f472b6';
    case 'SCHEDULER':         return '#fb923c';
    default:                  return 'var(--text-secondary)';
  }
}

// ─── Span Row ──────────────────────────────────────────────────────────────────
function SpanRow({ span, depth }: { span: SpanNode; depth: number }) {
  const [open, setOpen] = useState(depth < 2);
  const [showJson, setShowJson] = useState(false);
  const hasChildren = span.children?.length > 0;
  const isError = span.eventType === 'EXCEPTION' || !!span.exceptionClass;
  const color = spanColor(span.functionType ?? span.eventType);

  return (
    <div style={{ marginLeft: depth * 20 }}>
      {/* Span header row */}
      <div
        onClick={() => hasChildren && setOpen(v => !v)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '8px 12px',
          borderRadius: 'var(--radius-sm)',
          marginBottom: 3,
          cursor: hasChildren ? 'pointer' : 'default',
          background: isError ? 'rgba(239,68,68,0.06)' : 'var(--bg-card)',
          border: `1px solid ${isError ? 'rgba(239,68,68,0.2)' : 'var(--border)'}`,
          transition: 'all var(--transition)',
        }}
        onMouseEnter={e => (e.currentTarget.style.borderColor = isError ? 'rgba(239,68,68,0.4)' : 'var(--border-hover)')}
        onMouseLeave={e => (e.currentTarget.style.borderColor = isError ? 'rgba(239,68,68,0.2)' : 'var(--border)')}
      >
        {/* Expand toggle */}
        {hasChildren
          ? (open ? <ChevronDown size={13} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                  : <ChevronRight size={13} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />)
          : <div style={{ width: 13, flexShrink: 0 }} />
        }

        {/* Color dot */}
        <div style={{
          width: 8, height: 8, borderRadius: '50%', flexShrink: 0,
          background: color, boxShadow: `0 0 6px ${color}60`,
        }} />

        {/* Type badge */}
        <span style={{
          fontSize: 10, fontWeight: 700, textTransform: 'uppercase',
          letterSpacing: '0.08em', color,
          background: `${color}18`, padding: '1px 6px', borderRadius: 20,
          flexShrink: 0,
        }}>
          {span.functionType ?? span.eventType}
        </span>

        {/* Class.method */}
        {span.className && (
          <span style={{ fontSize: 12, color: 'var(--text-secondary)', flexShrink: 0 }}>
            {span.className.split('.').pop()}.
          </span>
        )}
        {span.methodName && (
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>
            {span.methodName}()
          </span>
        )}

        {/* Business type */}
        {span.businessRequestType && (
          <span style={{ fontSize: 10, color: '#a78bfa', background: 'rgba(167,139,250,0.12)', padding: '1px 6px', borderRadius: 20 }}>
            {span.businessRequestType}
          </span>
        )}

        <div style={{ flex: 1 }} />

        {/* Error icon */}
        {isError && <AlertCircle size={13} color="var(--danger)" />}

        {/* Duration */}
        {span.durationMs != null && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 3, fontSize: 11, color: 'var(--text-muted)', flexShrink: 0 }}>
            <Clock size={11} />
            {span.durationMs}ms
          </div>
        )}

        {/* JSON toggle */}
        {(span.argumentsJson || span.responseJson) && (
          <button
            onClick={e => { e.stopPropagation(); setShowJson(v => !v); }}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              color: 'var(--text-muted)', padding: '2px 4px',
            }}
            title="Toggle args/response JSON"
          >
            <Code2 size={12} />
          </button>
        )}
      </div>

      {/* JSON details */}
      {showJson && (
        <div style={{
          marginLeft: 20, marginBottom: 6,
          background: 'var(--bg-elevated)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-sm)',
          padding: 12,
          fontSize: 11,
          fontFamily: '"JetBrains Mono", monospace',
          color: 'var(--text-secondary)',
          overflowX: 'auto',
          maxHeight: 200,
          overflowY: 'auto',
        }}>
          {span.argumentsJson && (
            <>
              <div style={{ color: 'var(--text-muted)', marginBottom: 4 }}>Arguments:</div>
              <pre style={{ margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                {tryPrettyJson(span.argumentsJson)}
              </pre>
            </>
          )}
          {span.responseJson && (
            <>
              <div style={{ color: 'var(--text-muted)', marginTop: 8, marginBottom: 4 }}>Response:</div>
              <pre style={{ margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                {tryPrettyJson(span.responseJson)}
              </pre>
            </>
          )}
          {span.exceptionClass && (
            <>
              <div style={{ color: 'var(--danger)', marginTop: 8, marginBottom: 4 }}>Exception:</div>
              <div style={{ color: 'var(--danger)' }}>{span.exceptionClass}: {span.exceptionMessage}</div>
              {span.exceptionStackTrace && (
                <pre style={{ margin: '4px 0 0', color: 'var(--text-muted)', fontSize: 10, whiteSpace: 'pre-wrap' }}>
                  {span.exceptionStackTrace}
                </pre>
              )}
            </>
          )}
        </div>
      )}

      {/* Children */}
      {open && hasChildren && (
        <div>
          {span.children.map(child => (
            <SpanRow key={child.spanId} span={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

function tryPrettyJson(str: string): string {
  try { return JSON.stringify(JSON.parse(str), null, 2); }
  catch { return str; }
}

// ─── Trace Waterfall Modal ─────────────────────────────────────────────────────
export default function TraceWaterfallModal({
  traceId, onClose,
}: {
  traceId: string;
  onClose: () => void;
}) {
  const [trace, setTrace] = useState<TraceItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    searchApi.getTrace(traceId)
      .then(res => setTrace(res.data))
      .catch(() => setError('Failed to load trace tree'))
      .finally(() => setLoading(false));
  }, [traceId]);

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 200,
      background: 'rgba(0,0,0,0.7)',
      backdropFilter: 'blur(4px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 24,
    }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div style={{
        width: '100%', maxWidth: 900,
        maxHeight: '90vh',
        background: 'var(--bg-elevated)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-xl)',
        display: 'flex', flexDirection: 'column',
        overflow: 'hidden',
        boxShadow: 'var(--shadow-lg)',
      }}>
        {/* Modal header */}
        <div style={{
          padding: '18px 24px',
          borderBottom: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-primary)' }}>
              Trace Waterfall
            </div>
            <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
              {traceId}
            </div>
          </div>
          <button
            id="btn-close-waterfall"
            onClick={onClose}
            style={{
              background: 'none', border: '1px solid var(--border)',
              borderRadius: 8, padding: '6px 8px', cursor: 'pointer',
              color: 'var(--text-secondary)',
            }}
          >
            <X size={15} />
          </button>
        </div>

        {/* Trace meta */}
        {trace && (
          <div style={{
            padding: '12px 24px',
            borderBottom: '1px solid var(--border)',
            display: 'flex', gap: 20, flexWrap: 'wrap',
            background: 'var(--bg-surface)',
          }}>
            {[
              { label: 'App', value: trace.applicationName },
              { label: 'Method', value: trace.httpMethod },
              { label: 'URL', value: trace.url },
              { label: 'Status', value: trace.statusCode },
              { label: 'Duration', value: `${trace.durationMs}ms` },
              { label: 'IP', value: trace.clientIp },
            ].map(({ label, value }) => (
              <div key={label}>
                <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</div>
                <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)', marginTop: 2 }}>{value}</div>
              </div>
            ))}
          </div>
        )}

        {/* Span tree */}
        <div style={{ flex: 1, overflow: 'auto', padding: 20 }}>
          {loading && (
            <div style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>
              Loading trace tree…
            </div>
          )}
          {error && (
            <div style={{ textAlign: 'center', padding: 48, color: 'var(--danger)' }}>
              {error}
            </div>
          )}
          {!loading && !error && trace && (
            <div>
              {(trace.rootSpans ?? []).map(span => (
                <SpanRow key={span.spanId} span={span} depth={0} />
              ))}
              {(!trace.rootSpans || trace.rootSpans.length === 0) && (
                <div style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>
                  No spans found for this trace.
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
