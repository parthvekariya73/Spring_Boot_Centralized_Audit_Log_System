import { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useSearchParams, useNavigate, Link } from 'react-router-dom';
import { searchApi, type TraceItem, type SpanNode } from '../api';
import {
  ArrowLeft, Copy, Check, Clock, AlertCircle, CheckCircle2,
  FileText, Activity, Layers, Terminal, CornerDownRight,
  ChevronDown, ChevronRight, ArrowRight, RefreshCw, Cpu,
  Search, ShieldAlert, X, Server, Globe, Calendar, User, Zap, Database, Hash, AlertTriangle
} from 'lucide-react';

// ─── Status helpers ────────────────────────────────────────────────────────────
function statusMeta(code: number) {
  if (code >= 500) return { label: 'Server Error', bg: 'rgba(239,68,68,0.14)', color: '#f87171', border: 'rgba(239,68,68,0.32)' };
  if (code >= 400) return { label: 'Client Error', bg: 'rgba(245,158,11,0.14)', color: '#fbbf24', border: 'rgba(245,158,11,0.32)' };
  if (code >= 300) return { label: 'Redirect',     bg: 'rgba(6,182,212,0.14)',  color: '#22d3ee', border: 'rgba(6,182,212,0.32)' };
  if (code >= 200) return { label: 'OK / Success', bg: 'rgba(52,211,153,0.14)', color: '#34d399', border: 'rgba(52,211,153,0.32)' };
  return { label: 'Unknown', bg: 'rgba(255,255,255,0.06)', color: 'var(--text-secondary)', border: 'var(--border)' };
}

// ─── Component Type Color Helper ───────────────────────────────────────────────
function getComponentColor(type?: string) {
  switch (type?.toUpperCase()) {
    case 'HTTP_REQUEST':       return { bg: 'rgba(124,58,237,0.14)',  color: 'var(--primary-light)', border: 'rgba(124,58,237,0.32)' };
    case 'CONTROLLER':         return { bg: 'rgba(6,182,212,0.14)',   color: 'var(--accent)',        border: 'rgba(6,182,212,0.32)' };
    case 'SERVICE':            return { bg: 'rgba(52,211,153,0.14)',  color: 'var(--success)',       border: 'rgba(52,211,153,0.32)' };
    case 'REPOSITORY':
    case 'DATABASE':           return { bg: 'rgba(245,158,11,0.14)',  color: 'var(--warning)',       border: 'rgba(245,158,11,0.32)' };
    case 'EXCEPTION':          return { bg: 'rgba(239,68,68,0.14)',   color: 'var(--danger)',        border: 'rgba(239,68,68,0.32)' };
    case 'BUSINESS_OPERATION': return { bg: 'rgba(236,72,153,0.14)',  color: '#f472b6',              border: 'rgba(236,72,153,0.32)' };
    case 'FEIGN_CLIENT':
    case 'HTTP_CLIENT':        return { bg: 'rgba(59,130,246,0.14)',  color: '#60a5fa',              border: 'rgba(59,130,246,0.32)' };
    default:                   return { bg: 'var(--bg-card)',          color: 'var(--text-secondary)', border: 'var(--border)' };
  }
}

// ─── Colorized JSON Viewer Component ──────────────────────────────────────────
function ColorizedJson({
  jsonString,
  title,
  emptyMessage,
}: {
  jsonString?: string;
  title?: string;
  emptyMessage?: string;
}) {
  const [copied, setCopied] = useState(false);
  const [wrap, setWrap] = useState(true);

  const formatted = useMemo(() => {
    if (!jsonString || jsonString.trim() === '') return '';
    try {
      const parsed = JSON.parse(jsonString);
      // Clean Spring ResponseEntity wrapper { headers: {}, body: {...}, statusCode: "OK", statusCodeValue: 200 }
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        if ('body' in parsed && ('statusCode' in parsed || 'statusCodeValue' in parsed || 'headers' in parsed)) {
          return JSON.stringify(parsed.body, null, 2);
        }
      }
      return JSON.stringify(parsed, null, 2);
    } catch {
      return jsonString;
    }
  }, [jsonString]);

  const copy = () => {
    if (!formatted) return;
    navigator.clipboard.writeText(formatted);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!formatted || formatted.trim() === '' || formatted === 'null' || formatted === '{}' || formatted === '[]') {
    return (
      <div style={{
        padding: '36px 20px',
        textAlign: 'center',
        background: 'var(--bg-card)',
        borderRadius: 'var(--radius-md)',
        border: '1px dashed var(--border)',
        color: 'var(--text-muted)',
        fontSize: 13,
      }}>
        <div style={{ marginBottom: 4, fontWeight: 500 }}>📭 Empty Payload</div>
        <div style={{ fontSize: 11.5 }}>{emptyMessage || 'No data was captured for this request/response'}</div>
      </div>
    );
  }

  const lines = formatted.split('\n');

  return (
    <div style={{
      background: 'var(--bg-card)',
      border: '1px solid var(--border)',
      borderRadius: 'var(--radius-md)',
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column',
    }}>
      {/* Top Header toolbar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '10px 16px',
        background: 'var(--bg-surface)',
        borderBottom: '1px solid var(--border)',
        fontSize: 12,
        gap: 8,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, color: 'var(--text-primary)', minWidth: 0 }}>
          <FileText size={14} style={{ color: 'var(--primary-light)', flexShrink: 0 }} />
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{title || 'JSON Payload'}</span>
          <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 400, flexShrink: 0 }}>
            ({lines.length} lines · {new Blob([formatted]).size} bytes)
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          <button
            onClick={() => setWrap(v => !v)}
            className={`btn btn-sm ${wrap ? 'btn-ghost' : 'btn-primary'}`}
            style={{
              padding: '3px 10px',
              fontSize: 11,
              height: 'auto',
              border: wrap ? '1px solid var(--border)' : undefined,
            }}
            title={wrap ? 'Click to unwrap lines (horizontal scroll)' : 'Click to wrap long lines'}
          >
            {wrap ? 'Wrap: ON' : 'Wrap: OFF'}
          </button>
          <button
            onClick={copy}
            className="btn btn-ghost btn-sm"
            style={{
              padding: '3px 9px',
              fontSize: 11,
              height: 'auto',
              color: copied ? 'var(--success)' : 'var(--text-primary)',
              gap: 4,
              border: '1px solid var(--border)',
            }}
          >
            {copied ? <Check size={12} /> : <Copy size={12} />}
            {copied ? 'Copied!' : 'Copy JSON'}
          </button>
        </div>
      </div>

      {/* Code viewport with line numbers */}
      <div style={{
        padding: '14px 16px',
        maxHeight: 520,
        overflow: 'auto',
        fontFamily: "'JetBrains Mono', monospace",
        fontSize: 12,
        lineHeight: 1.6,
      }}>
        <table style={{
          width: wrap ? '100%' : 'max-content',
          minWidth: '100%',
          borderCollapse: 'collapse',
        }}>
          <tbody>
            {lines.map((line, idx) => (
              <tr key={idx} style={{ verticalAlign: 'top' }}>
                <td style={{
                  userSelect: 'none',
                  textAlign: 'right',
                  paddingRight: 14,
                  color: 'var(--text-muted)',
                  fontSize: 11,
                  opacity: 0.5,
                  width: 38,
                  minWidth: 38,
                  flexShrink: 0,
                }}>
                  {idx + 1}
                </td>
                <td style={{
                  whiteSpace: wrap ? 'pre-wrap' : 'pre',
                  wordBreak: wrap ? 'break-word' : 'normal',
                  overflowWrap: wrap ? 'anywhere' : 'normal',
                  color: 'var(--text-primary)',
                }}>
                  {renderHighlightedLine(line)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function renderHighlightedLine(line: string) {
  const keyMatch = line.match(/^(\s*)(".*?")(\s*:)(.*)$/);
  if (keyMatch) {
    const [, indent, key, colon, rest] = keyMatch;
    return (
      <>
        <span>{indent}</span>
        <span style={{ color: 'var(--primary-light)', fontWeight: 500 }}>{key}</span>
        <span style={{ color: 'var(--text-muted)' }}>{colon}</span>
        {renderHighlightedValue(rest)}
      </>
    );
  }
  return renderHighlightedValue(line);
}

function renderHighlightedValue(val: string) {
  const parts = val.split(/(".*?"|\btrue\b|\bfalse\b|\bnull\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g);
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith('"') && part.endsWith('"')) {
          return <span key={i} style={{ color: 'var(--success)' }}>{part}</span>;
        }
        if (part === 'true' || part === 'false') {
          return <span key={i} style={{ color: 'var(--accent)' }}>{part}</span>;
        }
        if (part === 'null') {
          return <span key={i} style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>{part}</span>;
        }
        if (/^-?\d+(\.\d+)?$/.test(part)) {
          return <span key={i} style={{ color: 'var(--warning)' }}>{part}</span>;
        }
        return <span key={i}>{part}</span>;
      })}
    </>
  );
}

// ─── Flatten all spans helper ──────────────────────────────────────────────────
function flattenSpans(nodes: SpanNode[], depth = 0): { span: SpanNode; depth: number }[] {
  const result: { span: SpanNode; depth: number }[] = [];
  for (const node of nodes) {
    result.push({ span: node, depth });
    if (node.children?.length > 0) {
      result.push(...flattenSpans(node.children, depth + 1));
    }
  }
  return result;
}

// ─── Waterfall Node ────────────────────────────────────────────────────────────
function WaterfallNode({
  span,
  depth,
  totalTraceMs,
  selectedSpanId,
  onSelectSpan,
}: {
  span: SpanNode;
  depth: number;
  totalTraceMs: number;
  selectedSpanId: string | null;
  onSelectSpan: (s: SpanNode) => void;
}) {
  const [open, setOpen] = useState(true);
  const hasChildren = span.children?.length > 0;
  const isSelected = selectedSpanId === span.spanId;
  const isError = span.eventType === 'EXCEPTION' || !!span.exceptionClass;
  const compColor = getComponentColor(span.functionType ?? span.eventType);
  const duration = span.durationMs ?? 0;
  const pct = totalTraceMs > 0 ? Math.min(100, Math.max(2, (duration / totalTraceMs) * 100)) : 100;

  return (
    <div style={{ marginLeft: depth > 0 ? 20 : 0, position: 'relative' }}>
      {depth > 0 && (
        <div style={{
          position: 'absolute',
          left: -12,
          top: 18,
          width: 10,
          height: 2,
          background: 'var(--border)',
        }} />
      )}

      <div
        onClick={() => onSelectSpan(span)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '10px 14px',
          borderRadius: 'var(--radius-md)',
          marginBottom: 6,
          cursor: 'pointer',
          background: isSelected
            ? 'var(--primary-glow)'
            : isError
            ? 'var(--danger-bg)'
            : 'var(--bg-card)',
          border: '1.5px solid',
          borderColor: isSelected
            ? 'var(--primary)'
            : isError
            ? 'rgba(239,68,68,0.35)'
            : 'var(--border)',
          boxShadow: isSelected ? '0 0 12px var(--primary-glow)' : 'none',
          transition: 'all var(--transition)',
        }}
        onMouseEnter={e => {
          if (!isSelected) e.currentTarget.style.borderColor = 'var(--border-hover)';
        }}
        onMouseLeave={e => {
          if (!isSelected) e.currentTarget.style.borderColor = isError ? 'rgba(239,68,68,0.35)' : 'var(--border)';
        }}
      >
        {hasChildren ? (
          <button
            onClick={e => { e.stopPropagation(); setOpen(v => !v); }}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              color: 'var(--text-secondary)', padding: 2, display: 'flex',
            }}
          >
            {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </button>
        ) : (
          <div style={{ width: 14 }} />
        )}

        <span style={{
          fontSize: 10,
          fontWeight: 600,
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
          padding: '2px 8px',
          borderRadius: 20,
          background: compColor.bg,
          color: compColor.color,
          border: `1px solid ${compColor.border}`,
          flexShrink: 0,
        }}>
          {span.functionType ?? span.eventType}
        </span>

        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flex: 1, minWidth: 0 }}>
          {span.className && (
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              {span.className.split('.').pop()}.
            </span>
          )}
          <span style={{
            fontSize: 13,
            fontWeight: 600,
            color: 'var(--text-primary)',
            fontFamily: "'JetBrains Mono', monospace",
          }}>
            {span.methodName || span.eventType}
          </span>
          <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>()</span>

          {span.businessRequestType && (
            <span style={{
              fontSize: 10,
              padding: '1px 6px',
              borderRadius: 4,
              background: 'rgba(167,139,250,0.14)',
              color: 'var(--primary-light)',
              marginLeft: 6,
            }}>
              {span.businessRequestType}
            </span>
          )}
        </div>

        {isError && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--danger)', fontSize: 11, fontWeight: 600 }}>
            <AlertCircle size={13} />
            <span>Exception</span>
          </div>
        )}

        <div style={{ width: 140, display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          <div style={{ flex: 1, height: 6, borderRadius: 3, background: 'var(--border)', overflow: 'hidden' }}>
            <div style={{
              height: '100%',
              width: `${pct}%`,
              borderRadius: 3,
              background: isError ? 'var(--danger)' : compColor.color,
              transition: 'width 0.4s ease',
            }} />
          </div>
          <span style={{
            fontSize: 12,
            fontFamily: "'JetBrains Mono', monospace",
            fontWeight: 600,
            color: duration >= 500 ? 'var(--danger)' : duration >= 150 ? 'var(--warning)' : 'var(--success)',
            width: 48,
            textAlign: 'right',
          }}>
            {duration}ms
          </span>
        </div>

        <span style={{
          color: isSelected ? 'var(--primary-light)' : 'var(--text-muted)',
          display: 'flex',
          alignItems: 'center',
          opacity: isSelected ? 1 : 0.6,
          transform: isSelected ? 'translateX(2px)' : 'none',
          transition: 'all var(--transition)',
        }}>
          <ArrowRight size={13} />
        </span>
      </div>

      {open && hasChildren && (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {span.children.map(child => (
            <WaterfallNode
              key={child.spanId}
              span={child}
              depth={depth + 1}
              totalTraceMs={totalTraceMs}
              selectedSpanId={selectedSpanId}
              onSelectSpan={onSelectSpan}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Span Inspector ────────────────────────────────────────────────────────────
function SpanInspector({ span, totalTraceMs, onClose }: { span: SpanNode; totalTraceMs: number; onClose: () => void }) {
  const [activeTab, setActiveTab] = useState<'args' | 'response' | 'exception'>('response');
  const compColor = getComponentColor(span.functionType ?? span.eventType);
  const duration = span.durationMs ?? 0;
  const pct = totalTraceMs > 0 ? ((duration / totalTraceMs) * 100).toFixed(1) : '100';

  useEffect(() => {
    if (span.exceptionClass) {
      setActiveTab('exception');
    } else if (span.responseJson && span.responseJson !== 'null') {
      setActiveTab('response');
    } else if (span.argumentsJson && span.argumentsJson !== 'null') {
      setActiveTab('args');
    } else {
      setActiveTab('response');
    }
  }, [span]);

  const fullClass = span.className || '';
  const simpleClass = fullClass ? fullClass.split('.').pop() : '';
  const derivedPackage = span.packagePath || (fullClass.includes('.') ? fullClass.substring(0, fullClass.lastIndexOf('.')) : '');

  return (
    <div style={{
      background: 'var(--bg-card)',
      border: '1.5px solid var(--border-hover)',
      borderRadius: 'var(--radius-md)',
      padding: 18,
      display: 'flex',
      flexDirection: 'column',
      gap: 16,
      animation: 'fadeIn 200ms ease both',
    }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ flex: 1, minWidth: 0, overflow: 'hidden' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
            <span style={{
              fontSize: 10.5,
              fontWeight: 600,
              padding: '2px 8px',
              borderRadius: 20,
              background: compColor.bg,
              color: compColor.color,
              border: `1px solid ${compColor.border}`,
              textTransform: 'uppercase',
              flexShrink: 0,
            }}>
              {span.functionType ?? span.eventType}
            </span>
            <span style={{
              fontSize: 11,
              color: 'var(--text-muted)',
              fontFamily: "'JetBrains Mono', monospace",
              background: 'var(--bg-surface)',
              padding: '1px 6px',
              borderRadius: 4,
              border: '1px solid var(--border)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              maxWidth: 260,
            }} title={`Span ID: ${span.spanId}`}>
              ID: {span.spanId}
            </span>
          </div>

          <div style={{
            fontSize: 14.5,
            fontWeight: 700,
            color: 'var(--text-primary)',
            fontFamily: "'JetBrains Mono', monospace",
            wordBreak: 'break-word',
            overflowWrap: 'anywhere',
            lineHeight: 1.4,
          }}>
            {simpleClass ? (
              <>
                <span style={{ color: 'var(--primary-light)' }}>{simpleClass}</span>
                <span style={{ color: 'var(--text-muted)' }}>.</span>
              </>
            ) : null}
            <span>{span.methodName || span.eventType}</span>
            <span style={{ color: 'var(--text-muted)' }}>()</span>
          </div>

          {derivedPackage && (
            <div style={{
              fontSize: 11,
              color: 'var(--text-secondary)',
              marginTop: 6,
              fontFamily: "'JetBrains Mono', monospace",
              wordBreak: 'break-all',
              overflowWrap: 'anywhere',
              background: 'var(--bg-surface)',
              padding: '4px 8px',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border)',
              display: 'flex',
              alignItems: 'flex-start',
              gap: 6,
            }} title={derivedPackage}>
              <span style={{ color: 'var(--text-muted)', fontWeight: 500, flexShrink: 0 }}>pkg:</span>
              <span style={{ color: 'var(--text-secondary)', userSelect: 'all' }}>{derivedPackage}</span>
            </div>
          )}

          {/* Span Diagnostics (v2.1) */}
          {(span.dbQueryCount !== undefined || span.cacheHit !== undefined || span.errorType) && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
              {span.dbQueryCount !== undefined && span.dbQueryCount > 0 && (
                <span style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: 11,
                  fontWeight: 600,
                  color: '#f59e0b',
                  background: 'rgba(245, 158, 11, 0.12)',
                  padding: '2px 7px',
                  borderRadius: 4,
                  border: '1px solid rgba(245, 158, 11, 0.3)',
                }}>
                  <Database size={11} />
                  <span>{span.dbQueryCount} DB {span.dbQueryCount === 1 ? 'Query' : 'Queries'}</span>
                </span>
              )}

              {span.cacheHit !== undefined && (
                <span style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: 11,
                  fontWeight: 600,
                  color: span.cacheHit ? 'var(--success)' : 'var(--text-muted)',
                  background: span.cacheHit ? 'var(--success-bg)' : 'var(--bg-surface)',
                  padding: '2px 7px',
                  borderRadius: 4,
                  border: `1px solid ${span.cacheHit ? 'rgba(52,211,153,0.3)' : 'var(--border)'}`,
                }}>
                  <Zap size={11} />
                  <span>{span.cacheHit ? 'Cache HIT' : 'Cache MISS'}</span>
                </span>
              )}

              {span.errorType && (
                <span style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: 11,
                  fontWeight: 600,
                  color: 'var(--danger)',
                  background: 'var(--danger-bg)',
                  padding: '2px 7px',
                  borderRadius: 4,
                  border: '1px solid rgba(239,68,68,0.3)',
                }}>
                  <AlertTriangle size={11} />
                  <span>{span.errorType}</span>
                </span>
              )}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          <div style={{
            textAlign: 'right',
            background: 'var(--bg-surface)',
            padding: '6px 12px',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border)',
          }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--primary-light)', fontFamily: "'JetBrains Mono', monospace" }}>
              {duration} ms
            </div>
            <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{pct}% of trace</div>
          </div>

          <button onClick={onClose} className="btn btn-ghost btn-icon btn-sm" title="Close inspector">
            <X size={14} />
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8, borderBottom: '1px solid var(--border)', paddingBottom: 8 }}>
        <button
          onClick={() => setActiveTab('response')}
          className={`btn btn-sm ${activeTab === 'response' ? 'btn-primary' : 'btn-ghost'}`}
          style={{ padding: '5px 12px', fontSize: 12 }}
        >
          Return Value {span.responseJson && span.responseJson !== 'null' && '✓'}
        </button>
        <button
          onClick={() => setActiveTab('args')}
          className={`btn btn-sm ${activeTab === 'args' ? 'btn-primary' : 'btn-ghost'}`}
          style={{ padding: '5px 12px', fontSize: 12 }}
        >
          Method Arguments {span.argumentsJson && span.argumentsJson !== 'null' && '✓'}
        </button>
        {span.exceptionClass && (
          <button
            onClick={() => setActiveTab('exception')}
            className={`btn btn-sm ${activeTab === 'exception' ? 'btn-danger' : 'btn-ghost'}`}
            style={{ padding: '5px 12px', fontSize: 12, color: 'var(--danger)' }}
          >
            <AlertCircle size={12} />
            Exception Details
          </button>
        )}
      </div>

      <div>
        {activeTab === 'response' && (
          <ColorizedJson jsonString={span.responseJson} title="Method Return Value (Response)" />
        )}
        {activeTab === 'args' && (
          <ColorizedJson jsonString={span.argumentsJson} title="Method Input Parameters (Arguments)" />
        )}
        {activeTab === 'exception' && span.exceptionClass && (
          <div style={{
            background: 'var(--danger-bg)',
            border: '1px solid rgba(239,68,68,0.3)',
            borderRadius: 'var(--radius-md)',
            padding: 16,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--danger)', fontWeight: 700, fontSize: 14 }}>
              <AlertCircle size={16} />
              <span>{span.exceptionClass}</span>
            </div>
            {span.exceptionMessage && (
              <div style={{ color: 'var(--text-primary)', marginTop: 8, fontSize: 13, background: 'var(--bg-card)', padding: '8px 12px', borderRadius: 6 }}>
                {span.exceptionMessage}
              </div>
            )}
            {span.exceptionStackTrace && (
              <div style={{ marginTop: 12 }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 4 }}>Stack Trace:</div>
                <pre style={{
                  margin: 0,
                  fontSize: 11,
                  fontFamily: "'JetBrains Mono', monospace",
                  color: 'var(--text-secondary)',
                  background: 'var(--bg-surface)',
                  padding: 12,
                  borderRadius: 6,
                  maxHeight: 240,
                  overflow: 'auto',
                  whiteSpace: 'pre-wrap',
                }}>
                  {span.exceptionStackTrace}
                </pre>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main Trace Detail Page ────────────────────────────────────────────────────
export default function TraceDetailPage() {
  const { traceId: paramTraceId } = useParams<{ traceId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const traceId = paramTraceId || searchParams.get('traceId') || '';
  const [trace, setTrace] = useState<TraceItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSpan, setSelectedSpan] = useState<SpanNode | null>(null);
  const [mainTab, setMainTab] = useState<'waterfall' | 'payloads' | 'spans_list' | 'raw_json'>('waterfall');
  const [copiedId, setCopiedId] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [manualTraceInput, setManualTraceInput] = useState('');

  const loadTrace = useCallback(async (id: string) => {
    if (!id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await searchApi.getTrace(id);
      setTrace(res.data);
      if (res.data?.rootSpans?.[0]) {
        setSelectedSpan(res.data.rootSpans[0]);
      }
    } catch {
      setError('Trace not found or failed to load from collector.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTrace(traceId);
  }, [traceId, loadTrace]);

  const copyTraceId = useCallback(() => {
    if (!traceId) return;
    navigator.clipboard.writeText(traceId);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  }, [traceId]);

  const copyUrl = useCallback(() => {
    if (!trace?.url) return;
    navigator.clipboard.writeText(trace.url);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  }, [trace?.url]);

  const allSpans = useMemo(() => {
    return trace?.rootSpans ? flattenSpans(trace.rootSpans) : [];
  }, [trace]);

  const { effectiveRequestBody, effectiveResponseBody, hasSpringWrapper } = useMemo(() => {
    let req = trace?.requestBody;
    let res = trace?.responseBody;

    // If top-level trace doesn't have requestBody, search child spans for arguments
    if (!req || req === 'null' || req.trim() === '' || req === '{}' || req === '[]') {
      for (const { span } of allSpans) {
        if (span.argumentsJson && span.argumentsJson !== 'null' && span.argumentsJson.trim() !== '' && span.argumentsJson !== '[]') {
          req = span.argumentsJson;
          break;
        }
      }
    }

    // If top-level trace doesn't have responseBody, search child spans for return value
    if (!res || res === 'null' || res.trim() === '' || res === '{}') {
      for (const { span } of allSpans) {
        if (span.responseJson && span.responseJson !== 'null' && span.responseJson.trim() !== '') {
          res = span.responseJson;
          break;
        }
      }
    }

    // Check if response is wrapped in ResponseEntity
    let cleanedRes = res;
    let isWrapped = false;
    if (res) {
      try {
        const parsed = JSON.parse(res);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          if ('body' in parsed && ('statusCode' in parsed || 'statusCodeValue' in parsed || 'headers' in parsed)) {
            cleanedRes = typeof parsed.body === 'string' ? parsed.body : JSON.stringify(parsed.body, null, 2);
            isWrapped = true;
          }
        }
      } catch {
        // keep raw
      }
    }

    return {
      effectiveRequestBody: req,
      effectiveResponseBody: cleanedRes,
      hasSpringWrapper: isWrapped,
    };
  }, [trace, allSpans]);

  const totalDuration = trace?.durationMs ?? 0;
  const statusInfo = statusMeta(trace?.statusCode ?? 200);
  const env = (trace?.environment || 'dev').toLowerCase();
  const hasPayload = !!(effectiveRequestBody || effectiveResponseBody);

  // If no trace ID provided at all
  if (!traceId) {
    return (
      <div className="page-container animate-fade-in">
        <div className="page-header">
          <div>
            <div className="page-title">Trace Waterfall &amp; Detail Inspector</div>
            <div className="page-subtitle">Inspect comprehensive execution traces and HTTP payloads</div>
          </div>
        </div>

        <div className="glass-card" style={{ padding: 48, maxWidth: 640, margin: '0 auto', textAlign: 'center' }}>
          <Activity size={42} style={{ color: 'var(--primary-light)', margin: '0 auto 16px' }} />
          <div style={{ fontSize: 18, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 8 }}>
            Enter a Trace ID to Inspect
          </div>
          <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 24 }}>
            Enter any 64-character Trace GUID from your logs or select a trace from Trace Explorer.
          </div>

          <form
            onSubmit={e => {
              e.preventDefault();
              if (manualTraceInput.trim()) {
                navigate(`/traces/${manualTraceInput.trim()}`);
              }
            }}
            style={{ display: 'flex', gap: 10, maxWidth: 480, margin: '0 auto' }}
          >
            <input
              className="form-input"
              placeholder="e.g. 97ee650896ba42e308aff1469f775441..."
              value={manualTraceInput}
              onChange={e => setManualTraceInput(e.target.value)}
              style={{ flex: 1 }}
            />
            <button type="submit" className="btn btn-primary" style={{ gap: 6 }}>
              <Search size={14} />
              Inspect
            </button>
          </form>

          <div style={{ marginTop: 24 }}>
            <Link to="/traces" className="btn btn-ghost btn-sm" style={{ gap: 6 }}>
              <ArrowLeft size={13} />
              Browse in Trace Explorer
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container animate-fade-in" style={{ maxWidth: 1440 }}>
      {/* ─── Back Navigation Header ─── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
        <button
          onClick={() => navigate('/traces')}
          className="btn btn-ghost btn-sm"
          style={{ gap: 6, fontSize: 12.5 }}
        >
          <ArrowLeft size={14} />
          Back to Trace Explorer
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            onClick={() => loadTrace(traceId)}
            className="btn btn-ghost btn-sm"
            style={{ gap: 6, fontSize: 12 }}
            title="Reload trace"
          >
            <RefreshCw size={13} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} />
            Refresh
          </button>

          <button
            onClick={copyTraceId}
            className="btn btn-ghost btn-sm"
            style={{
              gap: 5,
              fontSize: 12,
              color: copiedId ? 'var(--success)' : 'var(--text-primary)',
            }}
            title="Copy trace GUID"
          >
            {copiedId ? <Check size={13} /> : <Copy size={13} />}
            <span>{copiedId ? 'Copied ID' : 'Copy Trace ID'}</span>
          </button>
        </div>
      </div>

      {/* ─── Main API Hero Card ─── */}
      <div className="glass-card" style={{ padding: '20px 24px', marginBottom: 20 }}>
        {loading ? (
          <div>
            <div className="skeleton" style={{ height: 24, width: '40%', marginBottom: 12 }} />
            <div className="skeleton" style={{ height: 16, width: '70%' }} />
          </div>
        ) : error ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, color: 'var(--danger)' }}>
            <ShieldAlert size={24} />
            <div>
              <div style={{ fontWeight: 600, fontSize: 15 }}>{error}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                Trace ID: {traceId}
              </div>
            </div>
          </div>
        ) : trace ? (
          <div>
            {/* Title row: Method + Full URL + Status + Duration + Env */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 16,
              flexWrap: 'wrap',
              marginBottom: 16,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 300 }}>
                <span className={`badge method-${trace.httpMethod?.toLowerCase()}`} style={{ fontSize: 13, padding: '4px 10px', fontWeight: 700 }}>
                  {trace.httpMethod}
                </span>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1, minWidth: 0 }}>
                  <span
                    style={{
                      fontSize: 17,
                      fontWeight: 600,
                      color: 'var(--text-primary)',
                      fontFamily: "'JetBrains Mono', monospace",
                      wordBreak: 'break-all',
                    }}
                  >
                    {trace.url}
                  </span>

                  <button
                    onClick={copyUrl}
                    className="btn btn-ghost btn-icon btn-sm"
                    title="Copy full Endpoint URL"
                    style={{ color: copiedUrl ? 'var(--success)' : 'var(--text-muted)', padding: 4 }}
                  >
                    {copiedUrl ? <Check size={13} /> : <Copy size={13} />}
                  </button>
                </div>
              </div>

              {/* Status & Latency Pills */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '5px 12px',
                  borderRadius: 20,
                  background: statusInfo.bg,
                  color: statusInfo.color,
                  border: `1px solid ${statusInfo.border}`,
                  fontSize: 13,
                  fontWeight: 700,
                }}>
                  {trace.statusCode < 400 ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
                  <span>{trace.statusCode}</span>
                  <span style={{ fontSize: 11, fontWeight: 500, opacity: 0.9 }}>{statusInfo.label}</span>
                </div>

                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '5px 12px',
                  borderRadius: 20,
                  background: 'var(--bg-surface)',
                  color: totalDuration >= 500 ? 'var(--danger)' : totalDuration >= 200 ? 'var(--warning)' : 'var(--success)',
                  border: '1px solid var(--border)',
                  fontSize: 13,
                  fontWeight: 700,
                  fontFamily: "'JetBrains Mono', monospace",
                }}>
                  <Clock size={13} />
                  <span>{totalDuration}ms</span>
                </div>

                <span className={`badge badge-env-${env}`} style={{ fontSize: 12, padding: '4px 10px' }}>
                  {trace.environment || 'dev'}
                </span>
              </div>
            </div>

            {/* Metadata Summary Ribbon */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: 12,
              paddingTop: 16,
              borderTop: '1px solid var(--border)',
            }}>
              {/* Application Card */}
              <div style={{
                background: 'var(--bg-surface)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-md)',
                padding: '10px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: 5,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  <Cpu size={13} style={{ color: 'var(--primary-light)' }} />
                  <span>Application</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginTop: 1 }}>
                  <span style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: 13, wordBreak: 'break-all' }}>
                    {trace.applicationName}
                  </span>
                  {trace.applicationVersion && (
                    <span className="badge badge-primary" style={{ fontSize: 10, padding: '1px 6px', lineHeight: '14px' }}>
                      v{trace.applicationVersion}
                    </span>
                  )}
                </div>
              </div>

              {/* Instance ID Card */}
              <div style={{
                background: 'var(--bg-surface)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-md)',
                padding: '10px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: 5,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  <Server size={13} style={{ color: 'var(--accent)' }} />
                  <span>Instance ID</span>
                </div>
                <div style={{ marginTop: 1 }}>
                  <span style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: 12,
                    color: 'var(--text-secondary)',
                    wordBreak: 'break-all',
                  }} title={trace.instanceId}>
                    {trace.instanceId || '—'}
                  </span>
                </div>
              </div>

              {/* Client IP & User Agent Card */}
              <div style={{
                background: 'var(--bg-surface)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-md)',
                padding: '10px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: 5,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  <Globe size={13} style={{ color: '#f59e0b' }} />
                  <span>Client IP / User Agent</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginTop: 1 }}>
                  <span style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: 11.5,
                    color: 'var(--text-primary)',
                    background: 'var(--bg-card)',
                    padding: '1px 6px',
                    borderRadius: 4,
                    border: '1px solid var(--border)',
                  }}>
                    {trace.clientIp || '127.0.0.1'}
                  </span>
                  <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>·</span>
                  <span style={{
                    fontSize: 11.5,
                    color: 'var(--text-secondary)',
                    background: 'var(--bg-card)',
                    padding: '1px 6px',
                    borderRadius: 4,
                    border: '1px solid var(--border)',
                  }} title={trace.userAgent}>
                    {trace.userAgent?.split('/')[0] || 'Client'}
                  </span>
                </div>
              </div>

              {/* Timestamp Card */}
              <div style={{
                background: 'var(--bg-surface)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-md)',
                padding: '10px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: 5,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  <Calendar size={13} style={{ color: '#34d399' }} />
                  <span>Timestamp</span>
                </div>
                <div style={{ color: 'var(--text-secondary)', fontSize: 12, marginTop: 1 }}>
                  {trace.createdAt ? new Date(trace.createdAt).toLocaleString() : '—'}
                </div>
              </div>

              {/* Execution Spans Card */}
              <div style={{
                background: 'var(--bg-surface)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-md)',
                padding: '10px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: 5,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  <Layers size={13} style={{ color: 'var(--primary-light)' }} />
                  <span>Execution Spans</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 1 }}>
                  <span style={{ fontWeight: 700, color: 'var(--primary-light)', fontSize: 13.5 }}>
                    {allSpans.length}
                  </span>
                  <span style={{ color: 'var(--text-secondary)', fontSize: 12 }}>
                    Methods / Operations
                  </span>
                </div>
              </div>

              {/* User Tracking & Action Card (v2.1) */}
              <div style={{
                background: 'var(--bg-surface)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-md)',
                padding: '10px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: 5,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  <User size={13} style={{ color: '#a855f7' }} />
                  <span>User &amp; Action</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginTop: 1 }}>
                  <span style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: 12,
                    fontWeight: 600,
                    color: 'var(--text-primary)',
                  }}>
                    {trace.userId || 'system / anonymous'}
                  </span>
                  {trace.actionType && (
                    <span style={{
                      fontSize: 10,
                      fontWeight: 700,
                      padding: '1px 6px',
                      borderRadius: 4,
                      background: 'rgba(168, 85, 247, 0.15)',
                      color: '#a855f7',
                      border: '1px solid rgba(168, 85, 247, 0.3)',
                    }}>
                      {trace.actionType}
                    </span>
                  )}
                  {trace.correlationId && (
                    <span style={{
                      fontSize: 10.5,
                      color: 'var(--text-muted)',
                      fontFamily: "'JetBrains Mono', monospace",
                      background: 'var(--bg-card)',
                      padding: '1px 5px',
                      borderRadius: 3,
                      border: '1px solid var(--border)',
                    }} title={`Correlation ID: ${trace.correlationId}`}>
                      <Hash size={10} style={{ display: 'inline', marginRight: 2 }} />
                      {trace.correlationId.slice(0, 12)}…
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {/* ─── Tabs Navigation Bar ─── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 18 }}>
        {[
          { id: 'waterfall',  label: 'Execution Waterfall & Call Tree',  icon: Activity, badge: allSpans.length },
          { id: 'payloads',   label: 'Request & Response Body',         icon: FileText, badge: hasPayload ? 'Payload' : undefined },
          { id: 'spans_list', label: 'Method Audit Log',                icon: Terminal, badge: allSpans.length },
          { id: 'raw_json',   label: 'Raw Trace JSON',                  icon: CornerDownRight },
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = mainTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setMainTab(tab.id as any)}
              className={`btn ${isActive ? 'btn-primary' : 'btn-ghost'}`}
              style={{
                fontSize: 13,
                padding: '8px 16px',
                borderRadius: 'var(--radius-sm)',
                gap: 8,
              }}
            >
              <Icon size={14} />
              <span>{tab.label}</span>
              {tab.badge && (
                <span style={{
                  fontSize: 10.5,
                  padding: '1px 7px',
                  borderRadius: 10,
                  background: isActive ? 'rgba(255,255,255,0.25)' : 'var(--bg-card)',
                  color: isActive ? '#ffffff' : 'var(--text-secondary)',
                  fontWeight: 600,
                }}>
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ─── Tab Content ─── */}
      {trace && (
        <div>
          {/* TAB 1: WATERFALL */}
          {mainTab === 'waterfall' && (
            <div style={{ display: 'grid', gridTemplateColumns: selectedSpan ? '1.15fr 1fr' : '1fr', gap: 20 }}>
              <div>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 12,
                }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Activity size={14} style={{ color: 'var(--primary-light)' }} />
                    <span>Call Hierarchy &amp; Latency Flame Graph</span>
                  </div>
                  <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                    Click any method to inspect parameters &amp; return values
                  </span>
                </div>

                <div className="glass-card" style={{ padding: 16 }}>
                  {(trace.rootSpans ?? []).map(span => (
                    <WaterfallNode
                      key={span.spanId}
                      span={span}
                      depth={0}
                      totalTraceMs={totalDuration}
                      selectedSpanId={selectedSpan?.spanId ?? null}
                      onSelectSpan={s => setSelectedSpan(s)}
                    />
                  ))}

                  {(!trace.rootSpans || trace.rootSpans.length === 0) && (
                    <div style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)', fontSize: 13 }}>
                      No child method spans recorded for this trace.
                    </div>
                  )}
                </div>
              </div>

              {selectedSpan && (
                <div>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: 12,
                  }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Terminal size={14} style={{ color: 'var(--accent)' }} />
                      <span>Method Inspector</span>
                    </div>
                  </div>

                  <SpanInspector
                    span={selectedSpan}
                    totalTraceMs={totalDuration}
                    onClose={() => setSelectedSpan(null)}
                  />
                </div>
              )}
            </div>
          )}

          {/* TAB 2: PAYLOADS */}
          {mainTab === 'payloads' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
              <div>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 13.5,
                  fontWeight: 600,
                  color: 'var(--text-primary)',
                  marginBottom: 12,
                }}>
                  <span className={`badge method-${trace.httpMethod?.toLowerCase()}`}>
                    {trace.httpMethod}
                  </span>
                  <span>HTTP Request Body</span>
                </div>

                <ColorizedJson
                  jsonString={effectiveRequestBody}
                  title={`Request Body (${trace.httpMethod} ${trace.url})`}
                  emptyMessage={`No request body payload captured for ${trace.httpMethod} request`}
                />
              </div>

              <div>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 13.5,
                  fontWeight: 600,
                  color: 'var(--text-primary)',
                  marginBottom: 12,
                }}>
                  <div style={{
                    padding: '2px 8px',
                    borderRadius: 20,
                    background: statusInfo.bg,
                    color: statusInfo.color,
                    fontSize: 11,
                    fontWeight: 700,
                  }}>
                    HTTP {trace.statusCode}
                  </div>
                  <span>HTTP Response Body</span>
                  {hasSpringWrapper && (
                    <span style={{
                      fontSize: 10.5,
                      padding: '1px 6px',
                      borderRadius: 4,
                      background: 'rgba(52,211,153,0.12)',
                      color: 'var(--success)',
                      border: '1px solid rgba(52,211,153,0.25)',
                      fontWeight: 600,
                    }}>
                      data response only
                    </span>
                  )}
                </div>

                <ColorizedJson
                  jsonString={effectiveResponseBody}
                  title={`Response Body (${trace.statusCode} ${statusInfo.label})`}
                  emptyMessage="No response body captured for this request"
                />
              </div>
            </div>
          )}

          {/* TAB 3: SPANS AUDIT LIST */}
          {mainTab === 'spans_list' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="glass-card" style={{ overflow: 'hidden' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Component</th>
                      <th>Class &amp; Method</th>
                      <th>Package</th>
                      <th>Duration</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allSpans.map(({ span }) => {
                      const compColor = getComponentColor(span.functionType ?? span.eventType);
                      const isErr = span.eventType === 'EXCEPTION' || !!span.exceptionClass;
                      return (
                        <tr key={span.spanId}>
                          <td>
                            <span style={{
                              fontSize: 10.5,
                              fontWeight: 600,
                              padding: '2px 8px',
                              borderRadius: 20,
                              background: compColor.bg,
                              color: compColor.color,
                              border: `1px solid ${compColor.border}`,
                              textTransform: 'uppercase',
                            }}>
                              {span.functionType ?? span.eventType}
                            </span>
                          </td>
                          <td>
                            <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontFamily: "'JetBrains Mono', monospace", fontSize: 13 }}>
                              {span.className ? `${span.className.split('.').pop()}.${span.methodName}()` : span.methodName || span.eventType}
                            </div>
                          </td>
                          <td style={{ fontSize: 11.5, color: 'var(--text-muted)', fontFamily: "'JetBrains Mono', monospace" }}>
                            {span.packagePath || '—'}
                          </td>
                          <td>
                            <span style={{
                              fontFamily: "'JetBrains Mono', monospace",
                              fontWeight: 600,
                              color: (span.durationMs ?? 0) >= 200 ? 'var(--warning)' : 'var(--text-primary)',
                            }}>
                              {span.durationMs ?? 0}ms
                            </span>
                          </td>
                          <td>
                            {isErr ? (
                              <span className="badge badge-danger">Exception</span>
                            ) : (
                              <span className="badge badge-success">Success</span>
                            )}
                          </td>
                          <td>
                            <button
                              onClick={() => {
                                setSelectedSpan(span);
                                setMainTab('waterfall');
                              }}
                              className="btn btn-ghost btn-sm"
                              style={{ padding: '4px 10px', fontSize: 11.5 }}
                            >
                              Inspect Span
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: RAW JSON */}
          {mainTab === 'raw_json' && (
            <div>
              <div style={{ marginBottom: 12, fontSize: 13, color: 'var(--text-secondary)' }}>
                Complete raw JSON representation from collector for trace <code style={{ color: 'var(--primary-light)' }}>{traceId}</code>:
              </div>
              <ColorizedJson jsonString={JSON.stringify(trace, null, 2)} title={`Full Trace Object (${traceId})`} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
