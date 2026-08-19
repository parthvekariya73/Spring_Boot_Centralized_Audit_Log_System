import { useState, useEffect, useMemo, useCallback } from 'react';
import { searchApi, type TraceItem, type SpanNode } from '../api';
import {
  X, ChevronDown, ChevronRight, AlertCircle, Clock,
  Copy, Check, FileText,
  Activity, Layers, ArrowRight, CornerDownRight, CheckCircle2,
  Terminal, ShieldAlert, Cpu, Server, Globe, Calendar
} from 'lucide-react';

// ─── Status helpers ────────────────────────────────────────────────────────────
function statusMeta(code: number) {
  if (code >= 500) return { label: 'Server Error', bg: 'rgba(239,68,68,0.16)', color: '#f87171', border: 'rgba(239,68,68,0.35)' };
  if (code >= 400) return { label: 'Client Error', bg: 'rgba(245,158,11,0.16)', color: '#fbbf24', border: 'rgba(245,158,11,0.35)' };
  if (code >= 300) return { label: 'Redirect',     bg: 'rgba(6,182,212,0.16)',  color: '#22d3ee', border: 'rgba(6,182,212,0.35)' };
  if (code >= 200) return { label: 'OK / Success', bg: 'rgba(52,211,153,0.16)', color: '#34d399', border: 'rgba(52,211,153,0.35)' };
  return { label: 'Unknown', bg: 'rgba(255,255,255,0.06)', color: 'var(--text-secondary)', border: 'var(--border)' };
}

// ─── Function / Component Color ────────────────────────────────────────────────
function getComponentColor(type?: string) {
  switch (type?.toUpperCase()) {
    case 'HTTP_REQUEST':       return { bg: 'rgba(124,58,237,0.16)',  color: '#a78bfa', border: 'rgba(124,58,237,0.35)' };
    case 'CONTROLLER':         return { bg: 'rgba(6,182,212,0.16)',   color: '#22d3ee', border: 'rgba(6,182,212,0.35)' };
    case 'SERVICE':            return { bg: 'rgba(52,211,153,0.16)',  color: '#34d399', border: 'rgba(52,211,153,0.35)' };
    case 'REPOSITORY':
    case 'DATABASE':           return { bg: 'rgba(245,158,11,0.16)',  color: '#fbbf24', border: 'rgba(245,158,11,0.35)' };
    case 'EXCEPTION':          return { bg: 'rgba(239,68,68,0.16)',   color: '#f87171', border: 'rgba(239,68,68,0.35)' };
    case 'BUSINESS_OPERATION': return { bg: 'rgba(236,72,153,0.16)',  color: '#f472b6', border: 'rgba(236,72,153,0.35)' };
    case 'FEIGN_CLIENT':
    case 'HTTP_CLIENT':        return { bg: 'rgba(59,130,246,0.16)',  color: '#60a5fa', border: 'rgba(59,130,246,0.35)' };
    default:                   return { bg: 'rgba(255,255,255,0.08)', color: 'var(--text-secondary)', border: 'var(--border)' };
  }
}

// ─── JSON Pretty & Syntax Highlighter ──────────────────────────────────────────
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
        padding: '32px 20px',
        textAlign: 'center',
        background: 'var(--bg-surface)',
        borderRadius: 'var(--radius-md)',
        border: '1px dashed var(--border)',
        color: 'var(--text-muted)',
        fontSize: 13,
      }}>
        <div style={{ marginBottom: 4, fontWeight: 500 }}>📭 Empty Payload</div>
        <div style={{ fontSize: 11 }}>{emptyMessage || 'No data was captured for this request/response'}</div>
      </div>
    );
  }

  // Syntax highlighting for JSON lines
  const lines = formatted.split('\n');

  return (
    <div style={{
      background: 'var(--bg-surface)',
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
        padding: '8px 14px',
        background: 'var(--bg-elevated)',
        borderBottom: '1px solid var(--border)',
        fontSize: 12,
        gap: 8,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, color: 'var(--text-primary)', minWidth: 0 }}>
          <FileText size={13} style={{ color: 'var(--primary-light)', flexShrink: 0 }} />
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{title || 'JSON Payload'}</span>
          <span style={{ fontSize: 10.5, color: 'var(--text-muted)', fontWeight: 400, flexShrink: 0 }}>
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
        padding: '12px 14px',
        maxHeight: 460,
        overflow: 'auto',
        fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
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
                {/* Line number */}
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
                {/* Code line */}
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

// ─── Simple Regex-based JSON Token Highlighter ────────────────────────────────
function renderHighlightedLine(line: string) {
  // Key matcher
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
  // Highlight strings, numbers, booleans, null
  const parts = val.split(/(".*?"|\btrue\b|\bfalse\b|\bnull\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g);
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith('"') && part.endsWith('"')) {
          return <span key={i} style={{ color: '#34d399' }}>{part}</span>;
        }
        if (part === 'true' || part === 'false') {
          return <span key={i} style={{ color: '#38bdf8', fontWeight: 600 }}>{part}</span>;
        }
        if (part === 'null') {
          return <span key={i} style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>{part}</span>;
        }
        if (/^-?\d+(\.\d+)?$/.test(part)) {
          return <span key={i} style={{ color: '#fbbf24' }}>{part}</span>;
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

// ─── Interactive Waterfall Span Tree Node ──────────────────────────────────────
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
      {/* Visual connector line for nested children */}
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

      {/* Span Card Row */}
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
            ? 'rgba(239,68,68,0.08)'
            : 'var(--bg-card)',
          border: '1.5px solid',
          borderColor: isSelected
            ? 'var(--primary-light)'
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
        {/* Expand/collapse button */}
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

        {/* Component Badge */}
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

        {/* Method & Class path */}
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
              color: '#c4b5fd',
              marginLeft: 6,
            }}>
              {span.businessRequestType}
            </span>
          )}
        </div>

        {/* Error icon indicator */}
        {isError && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--danger)', fontSize: 11, fontWeight: 600 }}>
            <AlertCircle size={13} />
            <span>Exception</span>
          </div>
        )}

        {/* Latency timing bar */}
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

        {/* View Details arrow icon */}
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

      {/* Children recursive */}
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

// ─── Selected Span Inspector Panel ─────────────────────────────────────────────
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
      background: 'var(--bg-elevated)',
      border: '1.5px solid var(--border-hover)',
      borderRadius: 'var(--radius-md)',
      padding: 18,
      display: 'flex',
      flexDirection: 'column',
      gap: 16,
      animation: 'fadeIn 200ms ease both',
    }}>
      {/* Header */}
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
              background: 'var(--bg-card)',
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
              background: 'var(--bg-card)',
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
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          <div style={{
            textAlign: 'right',
            background: 'var(--bg-card)',
            padding: '6px 12px',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border)',
          }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--primary-light)', fontFamily: "'JetBrains Mono', monospace" }}>
              {duration} ms
            </div>
            <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{pct}% of trace</div>
          </div>

          <button
            onClick={onClose}
            className="btn btn-ghost btn-icon btn-sm"
            title="Close inspector"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Tabs */}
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

      {/* Content */}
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

// ─── Main Modal Component ──────────────────────────────────────────────────────
export default function TraceWaterfallModal({
  traceId,
  onClose,
}: {
  traceId: string;
  onClose: () => void;
}) {
  const [trace, setTrace] = useState<TraceItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSpan, setSelectedSpan] = useState<SpanNode | null>(null);
  const [mainTab, setMainTab] = useState<'waterfall' | 'payloads' | 'spans_list' | 'raw_json'>('waterfall');
  const [copiedId, setCopiedId] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  // Fetch Trace Tree
  useEffect(() => {
    setLoading(true);
    setError(null);
    searchApi.getTrace(traceId)
      .then(res => {
        setTrace(res.data);
        // Auto-select root span or first span
        if (res.data?.rootSpans?.[0]) {
          setSelectedSpan(res.data.rootSpans[0]);
        }
      })
      .catch(() => setError('Failed to load trace details from collector'))
      .finally(() => setLoading(false));
  }, [traceId]);

  // Handle ESC key to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const copyTraceId = useCallback(() => {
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

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 999,
        background: 'rgba(5, 8, 18, 0.75)',
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px 24px',
        animation: 'fadeIn 200ms ease both',
      }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        style={{
          width: '96vw',
          maxWidth: 1380,
          height: '92vh',
          background: 'var(--bg-base)',
          border: '1.5px solid var(--border-hover)',
          borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--glass-shadow)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* ─── Top Main Header Bar ─── */}
        <div style={{
          padding: '16px 24px',
          background: 'var(--bg-surface)',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          flexWrap: 'wrap',
        }}>
          {/* Left: Method + URL + Status Badge */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 320 }}>
            {trace && (
              <span className={`badge method-${trace.httpMethod?.toLowerCase()}`} style={{ fontSize: 12, padding: '4px 10px', fontWeight: 700 }}>
                {trace.httpMethod}
              </span>
            )}

            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1, minWidth: 0 }}>
              <span
                style={{
                  fontSize: 15,
                  fontWeight: 600,
                  color: 'var(--text-primary)',
                  fontFamily: "'JetBrains Mono', monospace",
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
                title={trace?.url}
              >
                {trace?.url || traceId}
              </span>

              {trace?.url && (
                <button
                  onClick={copyUrl}
                  className="btn btn-ghost btn-icon btn-sm"
                  title="Copy Endpoint URL"
                  style={{ color: copiedUrl ? 'var(--success)' : 'var(--text-muted)', padding: 4 }}
                >
                  {copiedUrl ? <Check size={12} /> : <Copy size={12} />}
                </button>
              )}
            </div>
          </div>

          {/* Right: Badges & Controls */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {trace && (
              <>
                {/* Status code pill */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '4px 10px',
                  borderRadius: 20,
                  background: statusInfo.bg,
                  color: statusInfo.color,
                  border: `1px solid ${statusInfo.border}`,
                  fontSize: 12,
                  fontWeight: 700,
                }}>
                  {trace.statusCode < 400 ? <CheckCircle2 size={13} /> : <AlertCircle size={13} />}
                  <span>{trace.statusCode}</span>
                  <span style={{ fontSize: 10.5, fontWeight: 500, opacity: 0.85 }}>{statusInfo.label}</span>
                </div>

                {/* Duration pill */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '4px 10px',
                  borderRadius: 20,
                  background: 'var(--bg-card)',
                  color: totalDuration >= 500 ? 'var(--danger)' : totalDuration >= 200 ? 'var(--warning)' : 'var(--success)',
                  border: '1px solid var(--border)',
                  fontSize: 12,
                  fontWeight: 700,
                  fontFamily: "'JetBrains Mono', monospace",
                }}>
                  <Clock size={12} />
                  <span>{totalDuration}ms</span>
                </div>

                {/* Env badge */}
                <span className={`badge badge-env-${env}`} style={{ fontSize: 11, padding: '3px 8px' }}>
                  {trace.environment || 'dev'}
                </span>
              </>
            )}

            {/* Copy Trace ID */}
            <button
              onClick={copyTraceId}
              className="btn btn-ghost btn-sm"
              style={{
                gap: 5,
                fontSize: 11.5,
                color: copiedId ? 'var(--success)' : 'var(--text-secondary)',
              }}
              title="Copy full trace ID"
            >
              {copiedId ? <Check size={12} /> : <Copy size={12} />}
              <span>{copiedId ? 'Copied ID' : 'Copy ID'}</span>
            </button>

            {/* Close button */}
            <button
              id="btn-close-trace-inspector"
              onClick={onClose}
              className="btn btn-ghost btn-icon"
              title="Close (Esc)"
              style={{ borderRadius: '50%', padding: 7 }}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* ─── Metadata Summary Ribbon ─── */}
        {trace && (
          <div style={{
            padding: '12px 24px',
            background: 'var(--bg-elevated)',
            borderBottom: '1px solid var(--border)',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
            gap: 10,
          }}>
            {/* Application Card */}
            <div style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-md)',
              padding: '8px 12px',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10.5, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                <Cpu size={12} style={{ color: 'var(--primary-light)' }} />
                <span>Application</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <span style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: 12.5, wordBreak: 'break-all' }}>
                  {trace.applicationName}
                </span>
                {trace.applicationVersion && (
                  <span className="badge badge-primary" style={{ fontSize: 9.5, padding: '1px 5px', lineHeight: '13px' }}>
                    v{trace.applicationVersion}
                  </span>
                )}
              </div>
            </div>

            {/* Instance ID Card */}
            <div style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-md)',
              padding: '8px 12px',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10.5, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                <Server size={12} style={{ color: 'var(--accent)' }} />
                <span>Instance ID</span>
              </div>
              <div>
                <span style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 11.5,
                  color: 'var(--text-secondary)',
                  wordBreak: 'break-all',
                }} title={trace.instanceId}>
                  {trace.instanceId || '—'}
                </span>
              </div>
            </div>

            {/* Client IP & User Agent Card */}
            <div style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-md)',
              padding: '8px 12px',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10.5, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                <Globe size={12} style={{ color: '#f59e0b' }} />
                <span>Client IP / User Agent</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                <span style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 11,
                  color: 'var(--text-primary)',
                  background: 'var(--bg-surface)',
                  padding: '1px 5px',
                  borderRadius: 4,
                  border: '1px solid var(--border)',
                }}>
                  {trace.clientIp || '127.0.0.1'}
                </span>
                <span style={{ color: 'var(--text-muted)', fontSize: 10 }}>·</span>
                <span style={{
                  fontSize: 11,
                  color: 'var(--text-secondary)',
                  background: 'var(--bg-surface)',
                  padding: '1px 5px',
                  borderRadius: 4,
                  border: '1px solid var(--border)',
                }} title={trace.userAgent}>
                  {trace.userAgent?.split('/')[0] || 'Client'}
                </span>
              </div>
            </div>

            {/* Timestamp Card */}
            <div style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-md)',
              padding: '8px 12px',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10.5, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                <Calendar size={12} style={{ color: '#34d399' }} />
                <span>Timestamp</span>
              </div>
              <div style={{ color: 'var(--text-secondary)', fontSize: 11.5 }}>
                {trace.createdAt ? new Date(trace.createdAt).toLocaleString() : '—'}
              </div>
            </div>

            {/* Execution Breakdown Card */}
            <div style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-md)',
              padding: '8px 12px',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10.5, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                <Layers size={12} style={{ color: 'var(--primary-light)' }} />
                <span>Execution Breakdown</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontWeight: 700, color: 'var(--primary-light)', fontSize: 12.5 }}>
                  {allSpans.length}
                </span>
                <span style={{ color: 'var(--text-secondary)', fontSize: 11.5 }}>
                  Methods / Spans
                </span>
              </div>
            </div>
          </div>
        )}

        {/* ─── Navigation Tabs ─── */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          padding: '10px 24px',
          background: 'var(--bg-surface)',
          borderBottom: '1px solid var(--border)',
        }}>
          {[
            { id: 'waterfall',  label: 'Waterfall & Call Tree',  icon: Activity, badge: allSpans.length },
            { id: 'payloads',   label: 'Request & Response Body', icon: FileText, badge: hasPayload ? 'Payload' : undefined },
            { id: 'spans_list', label: 'Method Audit List',       icon: Terminal, badge: allSpans.length },
            { id: 'raw_json',   label: 'Raw Trace JSON',          icon: CornerDownRight },
          ].map(tab => {
            const Icon = tab.icon;
            const isActive = mainTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setMainTab(tab.id as any)}
                className={`btn btn-sm ${isActive ? 'btn-primary' : 'btn-ghost'}`}
                style={{
                  fontSize: 12.5,
                  padding: '6px 14px',
                  borderRadius: 'var(--radius-sm)',
                  gap: 6,
                }}
              >
                <Icon size={13} />
                <span>{tab.label}</span>
                {tab.badge && (
                  <span style={{
                    fontSize: 10,
                    padding: '1px 6px',
                    borderRadius: 10,
                    background: isActive ? 'rgba(255,255,255,0.25)' : 'var(--bg-card)',
                    color: isActive ? '#ffffff' : 'var(--text-muted)',
                  }}>
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* ─── Tab Content Body ─── */}
        <div style={{ flex: 1, overflow: 'auto', padding: 24 }}>
          {loading && (
            <div style={{ textAlign: 'center', padding: 60, color: 'var(--text-muted)' }}>
              <div className="skeleton" style={{ width: 220, height: 16, margin: '0 auto 12px' }} />
              <div style={{ fontSize: 13 }}>Loading full trace waterfall from AuditMesh collector…</div>
            </div>
          )}

          {error && (
            <div style={{
              textAlign: 'center',
              padding: 48,
              background: 'var(--danger-bg)',
              border: '1px solid rgba(239,68,68,0.3)',
              borderRadius: 'var(--radius-md)',
              color: 'var(--danger)',
            }}>
              <ShieldAlert size={32} style={{ margin: '0 auto 8px' }} />
              <div style={{ fontWeight: 700, fontSize: 15 }}>{error}</div>
              <div style={{ fontSize: 12, marginTop: 4, color: 'var(--text-secondary)' }}>
                Please verify collector connectivity or check if trace ID is valid.
              </div>
            </div>
          )}

          {!loading && !error && trace && (
            <>
              {/* TAB 1: WATERFALL & CALL TREE */}
              {mainTab === 'waterfall' && (
                <div style={{ display: 'grid', gridTemplateColumns: selectedSpan ? '1.1fr 1fr' : '1fr', gap: 20 }}>
                  {/* Left Column: Waterfall Tree */}
                  <div>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: 12,
                    }}>
                      <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Activity size={13} style={{ color: 'var(--primary-light)' }} />
                        <span>Execution Hierarchy ({allSpans.length} Spans)</span>
                      </div>
                      <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        Click any span to view arguments &amp; response
                      </span>
                    </div>

                    <div style={{
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--radius-md)',
                      padding: 16,
                    }}>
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
                        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)', fontSize: 13 }}>
                          No child spans recorded for this trace.
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right Column: Span Inspector Drawer */}
                  {selectedSpan && (
                    <div>
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: 12,
                      }}>
                        <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                          <Terminal size={13} style={{ color: 'var(--accent)' }} />
                          <span>Method Inspector Details</span>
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

              {/* TAB 2: REQUEST & RESPONSE PAYLOADS */}
              {mainTab === 'payloads' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                  {/* Request Payload */}
                  <div>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      fontSize: 13,
                      fontWeight: 600,
                      color: 'var(--text-primary)',
                      marginBottom: 10,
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

                  {/* Response Payload */}
                  <div>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      fontSize: 13,
                      fontWeight: 600,
                      color: 'var(--text-primary)',
                      marginBottom: 10,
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
                          fontSize: 10,
                          padding: '1px 5px',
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
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)', fontWeight: 500 }}>
                    Chronological audit log of all method executions and business operations in this trace:
                  </div>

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
                                <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontFamily: "'JetBrains Mono', monospace", fontSize: 12.5 }}>
                                  {span.className ? `${span.className.split('.').pop()}.${span.methodName}()` : span.methodName || span.eventType}
                                </div>
                              </td>
                              <td style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: "'JetBrains Mono', monospace" }}>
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
                                  style={{ padding: '3px 8px', fontSize: 11 }}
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

              {/* TAB 4: RAW JSON DUMP */}
              {mainTab === 'raw_json' && (
                <div>
                  <div style={{ marginBottom: 12, fontSize: 13, color: 'var(--text-secondary)' }}>
                    Complete raw JSON data received from AuditMesh Collector:
                  </div>
                  <ColorizedJson jsonString={JSON.stringify(trace, null, 2)} title={`Full Trace Tree (${traceId})`} />
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
