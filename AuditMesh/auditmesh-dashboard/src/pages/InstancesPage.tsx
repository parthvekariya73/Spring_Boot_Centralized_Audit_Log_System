import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { instancesApi, type ApplicationInstance } from '../api';
import { useAuth } from '../context/AuthContext';
import {
  Server, Wifi, WifiOff, RefreshCw, Trash2, Search,
  Activity, Copy, Check, ArrowRight, ShieldCheck,
  ShieldAlert, Clock, Filter, RotateCcw, SlidersHorizontal,
  ChevronDown, Globe, ArrowDown, ArrowUp, AlertTriangle, X
} from 'lucide-react';

// ─── Custom Floating Dropdown Component ───────────────────────────────────────
interface DropdownOption<T> {
  value: T;
  label: string;
  badge?: string | number;
  icon?: React.ReactNode;
}

function CustomDropdown<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label?: string;
  options: DropdownOption<T>[];
  value: T;
  onChange: (val: T) => void;
}) {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find(o => o.value === value) || options[0];

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [open]);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
        position: 'relative',
        zIndex: open ? 100 : 1,
      }}
      ref={dropdownRef}
    >
      {label && (
        <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          {label}
        </label>
      )}

      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        style={{
          height: 38,
          padding: '0 12px',
          background: open ? 'var(--bg-elevated)' : 'var(--bg-surface)',
          border: `1px solid ${open ? 'var(--primary)' : 'var(--border)'}`,
          borderRadius: 'var(--radius-sm)',
          color: 'var(--text-primary)',
          fontSize: 12.5,
          fontWeight: 500,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          width: '100%',
          boxShadow: open ? '0 0 0 2px var(--primary-glow)' : 'none',
          transition: 'all var(--transition)',
          cursor: 'pointer',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0, overflow: 'hidden' }}>
          {selectedOption.icon}
          <span style={{ textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
            {selectedOption.label}
          </span>
          {selectedOption.badge !== undefined && (
            <span style={{
              fontSize: 10,
              padding: '1px 6px',
              borderRadius: 10,
              background: 'var(--bg-card)',
              color: 'var(--text-muted)',
              fontWeight: 600,
              flexShrink: 0,
            }}>
              {selectedOption.badge}
            </span>
          )}
        </div>

        <ChevronDown
          size={14}
          style={{
            color: 'var(--text-muted)',
            transform: open ? 'rotate(180deg)' : 'none',
            transition: 'transform 0.2s ease',
            flexShrink: 0,
          }}
        />
      </button>

      {/* Floating Dropdown Menu (Solid opaque background with high z-index) */}
      {open && (
        <div style={{
          position: 'absolute',
          top: 'calc(100% + 4px)',
          left: 0,
          right: 0,
          zIndex: 9999,
          background: 'var(--bg-elevated)',
          backgroundColor: 'var(--bg-elevated)',
          border: '1px solid var(--border-hover)',
          borderRadius: 'var(--radius-md)',
          boxShadow: '0 12px 32px rgba(0, 0, 0, 0.35), 0 4px 12px rgba(0, 0, 0, 0.15)',
          padding: 5,
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
          animation: 'fadeIn 120ms ease both',
          maxHeight: 280,
          overflowY: 'auto',
        }}>
          {options.map(opt => {
            const isSelected = opt.value === value;
            return (
              <button
                key={String(opt.value)}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  padding: '8px 12px',
                  borderRadius: 'var(--radius-sm)',
                  background: isSelected ? 'rgba(99,102,241,0.15)' : 'transparent',
                  border: isSelected ? '1px solid rgba(99,102,241,0.3)' : '1px solid transparent',
                  color: isSelected ? 'var(--primary-light)' : 'var(--text-primary)',
                  fontSize: 12.5,
                  fontWeight: isSelected ? 600 : 400,
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'background 0.15s ease',
                  width: '100%',
                }}
                onMouseEnter={e => {
                  if (!isSelected) e.currentTarget.style.background = 'var(--bg-surface)';
                }}
                onMouseLeave={e => {
                  if (!isSelected) e.currentTarget.style.background = 'transparent';
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                  {opt.icon}
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {opt.label}
                  </span>
                  {opt.badge !== undefined && (
                    <span style={{
                      fontSize: 10,
                      padding: '1px 6px',
                      borderRadius: 10,
                      background: isSelected ? 'var(--primary)' : 'var(--bg-card)',
                      color: isSelected ? '#ffffff' : 'var(--text-muted)',
                      fontWeight: 600,
                    }}>
                      {opt.badge}
                    </span>
                  )}
                </div>

                {isSelected && (
                  <Check size={14} style={{ color: 'var(--primary-light)', flexShrink: 0 }} />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function InstanceCard({
  instance,
  onDeregister,
  canDeregister = true,
}: {
  instance: ApplicationInstance;
  onDeregister: (instance: ApplicationInstance) => void;
  canDeregister?: boolean;
}) {
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);

  const isActive = instance.status === 'ACTIVE';
  const lastSeen = instance.lastHeartbeat ? new Date(instance.lastHeartbeat) : null;
  const secondsAgo = lastSeen ? Math.max(0, Math.floor((Date.now() - lastSeen.getTime()) / 1000)) : null;

  const timeAgo = secondsAgo === null
    ? 'Unknown'
    : secondsAgo < 60
    ? `${secondsAgo}s ago`
    : secondsAgo < 3600
    ? `${Math.floor(secondsAgo / 60)}m ago`
    : secondsAgo < 86400
    ? `${Math.floor(secondsAgo / 3600)}h ago`
    : `${Math.floor(secondsAgo / 86400)}d ago`;

  const totalReq = instance.requestCount ?? 0;
  const totalErr = instance.errorCount ?? 0;
  const errorRate = totalReq > 0 ? ((totalErr / totalReq) * 100).toFixed(1) : '0.0';
  const isHealthy = totalErr === 0;
  const env = (instance.environment || 'dev').toLowerCase();
  const avgMs = instance.avgResponseMs ?? 0;

  const copyInstanceId = () => {
    if (!instance.instanceId) return;
    navigator.clipboard.writeText(instance.instanceId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleViewTraces = () => {
    const params = new URLSearchParams();
    if (instance.applicationName) params.set('applicationName', instance.applicationName);
    if (instance.instanceId) params.set('instanceId', instance.instanceId);
    navigate(`/traces?${params.toString()}`);
  };

  return (
    <div
      className="glass-card"
      style={{
        padding: '20px 22px',
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        border: isActive ? '1px solid rgba(52,211,153,0.35)' : '1px solid var(--border)',
        boxShadow: isActive ? '0 0 16px rgba(52,211,153,0.08)' : 'none',
        transition: 'all var(--transition)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Active Top Accent Bar */}
      {isActive && (
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 3,
          background: 'linear-gradient(90deg, var(--success), var(--accent))',
        }} />
      )}

      {/* ─── Header: App Icon + Name + Env + Status ─── */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1 }}>
          <div style={{
            width: 44,
            height: 44,
            borderRadius: 'var(--radius-md)',
            background: isActive
              ? 'rgba(52,211,153,0.12)'
              : 'var(--bg-surface)',
            border: `1px solid ${isActive ? 'rgba(52,211,153,0.3)' : 'var(--border)'}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            color: isActive ? 'var(--success)' : 'var(--text-muted)',
            boxShadow: isActive ? '0 0 12px rgba(52,211,153,0.2)' : 'none',
          }}>
            <Server size={22} strokeWidth={2} />
          </div>

          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <span
                style={{
                  fontWeight: 700,
                  fontSize: 15,
                  color: 'var(--text-primary)',
                  wordBreak: 'break-word',
                  lineHeight: 1.3,
                }}
                title={instance.applicationName}
              >
                {instance.applicationName}
              </span>
              <span className="badge badge-primary" style={{ fontSize: 10, padding: '1px 6px', lineHeight: '14px' }}>
                v{instance.applicationVersion ?? '1.0.0'}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
              <span className={`badge badge-env-${env}`} style={{ fontSize: 10.5, padding: '1px 7px', textTransform: 'uppercase' }}>
                {instance.environment || 'dev'}
              </span>
              {(instance.hostname || instance.ipAddress) && (
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  · {instance.ipAddress || instance.hostname}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Status Pill */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          padding: '4px 10px',
          borderRadius: 20,
          background: isActive ? 'rgba(52,211,153,0.14)' : 'var(--bg-surface)',
          border: `1px solid ${isActive ? 'rgba(52,211,153,0.35)' : 'var(--border)'}`,
          color: isActive ? 'var(--success)' : 'var(--text-muted)',
          fontSize: 11,
          fontWeight: 700,
          letterSpacing: '0.04em',
          flexShrink: 0,
        }}>
          {isActive ? (
            <>
              <span className="status-dot active animate-pulse" />
              <span>ACTIVE</span>
            </>
          ) : (
            <>
              <WifiOff size={11} />
              <span>OFFLINE</span>
            </>
          )}
        </div>
      </div>

      {/* ─── Instance ID Pill Box ─── */}
      <div style={{
        background: 'var(--bg-surface)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-sm)',
        padding: '8px 12px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, flex: 1 }}>
          <span style={{ fontSize: 10.5, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>
            ID:
          </span>
          <span
            style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: 12,
              color: 'var(--text-secondary)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
            title={instance.instanceId}
          >
            {instance.instanceId}
          </span>
        </div>

        <button
          onClick={copyInstanceId}
          className="btn btn-ghost btn-icon btn-sm"
          style={{
            padding: 3,
            height: 'auto',
            color: copied ? 'var(--success)' : 'var(--text-muted)',
            flexShrink: 0,
          }}
          title="Copy Instance ID"
        >
          {copied ? <Check size={12} /> : <Copy size={12} />}
        </button>
      </div>

      {/* ─── Performance Metrics ─── */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: 8,
        background: 'var(--bg-surface)',
        borderRadius: 'var(--radius-md)',
        padding: '12px 8px',
        border: '1px solid var(--border)',
      }}>
        {/* Total Requests */}
        <div style={{ textAlign: 'center', padding: '0 4px', borderRight: '1px solid var(--border)' }}>
          <div style={{
            fontSize: 16,
            fontWeight: 800,
            color: 'var(--text-primary)',
            fontFamily: "'JetBrains Mono', monospace",
          }}>
            {totalReq.toLocaleString()}
          </div>
          <div style={{ fontSize: 10.5, color: 'var(--text-muted)', marginTop: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
            <Activity size={10} style={{ color: 'var(--primary-light)' }} />
            <span>Requests</span>
          </div>
        </div>

        {/* Error Count / Rate */}
        <div style={{ textAlign: 'center', padding: '0 4px', borderRight: '1px solid var(--border)' }}>
          <div style={{
            fontSize: 16,
            fontWeight: 800,
            color: totalErr > 0 ? 'var(--danger)' : 'var(--success)',
            fontFamily: "'JetBrains Mono', monospace",
          }}>
            {totalErr.toLocaleString()}
          </div>
          <div style={{ fontSize: 10.5, color: 'var(--text-muted)', marginTop: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
            {totalErr > 0 ? <ShieldAlert size={10} color="var(--danger)" /> : <ShieldCheck size={10} color="var(--success)" />}
            <span>{totalErr > 0 ? `${errorRate}% Err` : '0% Errors'}</span>
          </div>
        </div>

        {/* Avg Latency */}
        <div style={{ textAlign: 'center', padding: '0 4px' }}>
          <div style={{
            fontSize: 16,
            fontWeight: 800,
            color: avgMs >= 500 ? 'var(--danger)' : avgMs >= 200 ? 'var(--warning)' : 'var(--primary-light)',
            fontFamily: "'JetBrains Mono', monospace",
          }}>
            {avgMs > 0 ? `${avgMs.toFixed(0)}ms` : '0ms'}
          </div>
          <div style={{ fontSize: 10.5, color: 'var(--text-muted)', marginTop: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
            <Clock size={10} style={{ color: 'var(--accent)' }} />
            <span>Avg Latency</span>
          </div>
        </div>
      </div>

      {/* ─── Health Progress Bar ─── */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11 }}>
          <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>Instance Health</span>
          <span style={{
            fontWeight: 600,
            color: isHealthy ? 'var(--success)' : totalErr / totalReq < 0.2 ? 'var(--warning)' : 'var(--danger)',
          }}>
            {totalReq === 0 ? 'Idle / Standby' : isHealthy ? '100% Healthy' : `${(100 - Number(errorRate)).toFixed(1)}% Success`}
          </span>
        </div>
        <div style={{ height: 5, borderRadius: 3, background: 'var(--border)', overflow: 'hidden' }}>
          <div style={{
            height: '100%',
            width: totalReq === 0 ? '100%' : `${Math.max(4, 100 - Number(errorRate))}%`,
            background: totalReq === 0
              ? 'var(--text-muted)'
              : isHealthy
              ? 'var(--success)'
              : 'var(--danger)',
            borderRadius: 3,
            transition: 'width 0.4s ease',
          }} />
        </div>
      </div>

      {/* ─── Card Footer Actions ─── */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: 12,
        borderTop: '1px solid var(--border)',
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 5,
          fontSize: 11.5,
          color: 'var(--text-muted)',
        }} title={lastSeen ? lastSeen.toLocaleString() : undefined}>
          {isActive ? <Wifi size={13} style={{ color: 'var(--success)' }} /> : <Clock size={13} />}
          <span>Last heartbeat {timeAgo}</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            onClick={handleViewTraces}
            className="btn btn-primary btn-sm"
            style={{
              padding: '4px 12px',
              fontSize: 11.5,
              gap: 5,
              borderRadius: 'var(--radius-sm)',
            }}
            title="Inspect all audit traces for this specific instance"
          >
            <span>View Traces</span>
            <ArrowRight size={12} />
          </button>

          <button
            id={`btn-deregister-${instance.instanceId?.slice(0, 8)}`}
            className="btn btn-ghost btn-icon btn-sm"
            title={canDeregister ? "Deregister / Remove instance" : "Requires OPERATOR or ADMIN role to deregister instances"}
            disabled={!canDeregister}
            onClick={() => canDeregister && onDeregister(instance)}
            style={{
              color: 'var(--text-muted)',
              padding: 5,
              opacity: canDeregister ? 1 : 0.35,
              cursor: canDeregister ? 'pointer' : 'not-allowed',
            }}
            onMouseEnter={e => { if (canDeregister) e.currentTarget.style.color = 'var(--danger)'; }}
            onMouseLeave={e => { if (canDeregister) e.currentTarget.style.color = 'var(--text-muted)'; }}
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Instances Page ────────────────────────────────────────────────────────────
export default function InstancesPage({ refreshKey }: { refreshKey: number }) {
  const { isOperatorOrAdmin } = useAuth();
  const [instances, setInstances] = useState<ApplicationInstance[]>([]);
  const [loading, setLoading] = useState(true);

  // Draft filter state (user inputs)
  const [draftSearch, setDraftSearch] = useState('');
  const [draftStatus, setDraftStatus] = useState<'ALL' | 'ACTIVE' | 'OFFLINE'>('ALL');
  const [draftEnv, setDraftEnv] = useState('ALL');
  const [draftSortBy, setDraftSortBy] = useState('lastHeartbeat');
  const [draftSortDir, setDraftSortDir] = useState<'desc' | 'asc'>('desc');

  // Applied filter state (triggers API call / data refresh)
  const [appliedSearch, setAppliedSearch] = useState('');
  const [appliedStatus, setAppliedStatus] = useState<'ALL' | 'ACTIVE' | 'OFFLINE'>('ALL');
  const [appliedEnv, setAppliedEnv] = useState('ALL');
  const [appliedSortBy, setAppliedSortBy] = useState('lastHeartbeat');
  const [appliedSortDir, setAppliedSortDir] = useState<'desc' | 'asc'>('desc');

  // Pagination state (10 per page)
  const [page, setPage] = useState(0);
  const pageSize = 10;
  const [serverTotalElements, setServerTotalElements] = useState<number | null>(null);
  const [serverTotalPages, setServerTotalPages] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await instancesApi.list({
        search: appliedSearch.trim() || undefined,
        status: appliedStatus === 'ALL' ? undefined : appliedStatus,
        environment: appliedEnv === 'ALL' ? undefined : appliedEnv,
        sortBy: appliedSortBy,
        sortDir: appliedSortDir,
        page,
        size: pageSize,
      });

      if (res.data && Array.isArray(res.data)) {
        setInstances(res.data);
        setServerTotalElements(null);
        setServerTotalPages(null);
      } else if (res.data && Array.isArray(res.data.content)) {
        setInstances(res.data.content);
        setServerTotalElements(res.data.totalElements ?? res.data.content.length);
        setServerTotalPages(res.data.totalPages ?? 1);
      } else {
        setInstances([]);
        setServerTotalElements(0);
        setServerTotalPages(0);
      }
    } catch {
      setInstances([]);
      setServerTotalElements(0);
      setServerTotalPages(0);
    } finally {
      setLoading(false);
    }
  }, [refreshKey, appliedSearch, appliedStatus, appliedEnv, appliedSortBy, appliedSortDir, page]);

  useEffect(() => {
    load();
  }, [load]);

  // Apply filters button handler
  const handleApply = () => {
    setAppliedSearch(draftSearch);
    setAppliedStatus(draftStatus);
    setAppliedEnv(draftEnv);
    setAppliedSortBy(draftSortBy);
    setAppliedSortDir(draftSortDir);
    setPage(0);
  };

  // Delete Confirmation Modal State
  const [deletingInstance, setDeletingInstance] = useState<ApplicationInstance | null>(null);
  const [deregisterLoading, setDeregisterLoading] = useState(false);

  // Reset filters button handler
  const handleReset = () => {
    setDraftSearch('');
    setDraftStatus('ALL');
    setDraftEnv('ALL');
    setDraftSortBy('lastHeartbeat');
    setDraftSortDir('desc');

    setAppliedSearch('');
    setAppliedStatus('ALL');
    setAppliedEnv('ALL');
    setAppliedSortBy('lastHeartbeat');
    setAppliedSortDir('desc');
    setPage(0);
  };

  const handleDeregister = (instance: ApplicationInstance) => {
    setDeletingInstance(instance);
  };

  const handleConfirmDeregister = async () => {
    if (!deletingInstance) return;
    setDeregisterLoading(true);
    try {
      await instancesApi.deregister(deletingInstance.instanceId);
      setDeletingInstance(null);
      load();
    } catch {
      // keep modal open on error
    } finally {
      setDeregisterLoading(false);
    }
  };

  // Client-side fallback pagination if server returned raw list
  const isServerPaginated = serverTotalElements !== null;

  const clientFilteredInstances = useMemo(() => {
    if (isServerPaginated) return instances;
    return instances.filter(inst => {
      if (appliedStatus === 'ACTIVE' && inst.status !== 'ACTIVE') return false;
      if (appliedStatus === 'OFFLINE' && inst.status !== 'OFFLINE') return false;
      if (appliedEnv !== 'ALL' && inst.environment?.toLowerCase() !== appliedEnv.toLowerCase()) return false;

      if (appliedSearch.trim()) {
        const q = appliedSearch.toLowerCase().trim();
        const matchesApp = inst.applicationName?.toLowerCase().includes(q);
        const matchesId  = inst.instanceId?.toLowerCase().includes(q);
        const matchesEnv = inst.environment?.toLowerCase().includes(q);
        const matchesHost = inst.hostname?.toLowerCase().includes(q) || inst.ipAddress?.toLowerCase().includes(q);
        return matchesApp || matchesId || matchesEnv || matchesHost;
      }
      return true;
    });
  }, [instances, isServerPaginated, appliedStatus, appliedEnv, appliedSearch]);

  const totalElements = isServerPaginated ? (serverTotalElements ?? 0) : clientFilteredInstances.length;
  const totalPages = isServerPaginated ? Math.max(1, serverTotalPages ?? 1) : Math.max(1, Math.ceil(clientFilteredInstances.length / pageSize));

  const displayedInstances = useMemo(() => {
    if (isServerPaginated) return instances;
    const start = page * pageSize;
    return clientFilteredInstances.slice(start, start + pageSize);
  }, [isServerPaginated, instances, clientFilteredInstances, page, pageSize]);

  const activeCount  = instances.filter(i => i.status === 'ACTIVE').length;
  const offlineCount = instances.filter(i => i.status === 'OFFLINE').length;

  const startRecord = totalElements === 0 ? 0 : page * pageSize + 1;
  const endRecord   = Math.min((page + 1) * pageSize, totalElements);

  const hasActiveFilters = appliedSearch !== '' || appliedStatus !== 'ALL' || appliedEnv !== 'ALL' || appliedSortBy !== 'lastHeartbeat' || appliedSortDir !== 'desc';

  return (
    <div className="page-container animate-fade-in" style={{ maxWidth: 1440 }}>
      {/* ─── Top Header Bar ─── */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 16,
        marginBottom: 20,
        flexWrap: 'wrap',
      }}>
        <div>
          <div className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Server size={24} style={{ color: 'var(--primary-light)' }} />
            <span>Services &amp; Instances</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 4, fontSize: 13, color: 'var(--text-secondary)' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span className="status-dot active" />
              <strong style={{ color: 'var(--text-primary)' }}>{activeCount}</strong> Active
            </span>
            <span>·</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span className="status-dot offline" />
              <strong style={{ color: 'var(--text-primary)' }}>{offlineCount}</strong> Offline
            </span>
            <span>·</span>
            <span>
              <strong style={{ color: 'var(--text-primary)' }}>{totalElements}</strong> Total Instances
            </span>
          </div>
        </div>

        {/* Top Right Refresh Button */}
        <button
          id="btn-refresh-instances"
          className="btn btn-ghost btn-sm"
          onClick={load}
          title="Refresh instances"
          style={{ height: 36, padding: '0 14px', gap: 6 }}
        >
          <RefreshCw size={13} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} />
          <span>Refresh</span>
        </button>
      </div>

      {/* ─── Structured Multi-Filter Console ─── */}
      <div className="glass-card" style={{
        padding: '16px 20px',
        marginBottom: 24,
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
        position: 'relative',
        zIndex: 30,
        overflow: 'visible',
      }}>
        {/* Row 1: Filter Fields Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: 12,
          alignItems: 'flex-end',
          position: 'relative',
          zIndex: 25,
          overflow: 'visible',
        }}>
          {/* 1. Search Query */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Search Keyword
            </label>
            <div style={{ position: 'relative' }}>
              <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                className="form-input"
                placeholder="Service, ID, IP, host..."
                value={draftSearch}
                onChange={e => setDraftSearch(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') handleApply(); }}
                style={{ paddingLeft: 32, fontSize: 12.5, height: 38, width: '100%' }}
              />
              {draftSearch && (
                <button
                  type="button"
                  onClick={() => setDraftSearch('')}
                  style={{
                    position: 'absolute',
                    right: 8,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    fontSize: 11,
                    padding: 4,
                  }}
                  title="Clear"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* 2. Status Filter */}
          <CustomDropdown
            label="Instance Status"
            value={draftStatus}
            onChange={val => setDraftStatus(val as any)}
            options={[
              {
                value: 'ALL',
                label: 'All Statuses',
                badge: instances.length,
                icon: <Server size={13} style={{ color: 'var(--primary-light)' }} />,
              },
              {
                value: 'ACTIVE',
                label: 'Active Only',
                badge: activeCount,
                icon: <span className="status-dot active animate-pulse" style={{ width: 8, height: 8, margin: '0 2px' }} />,
              },
              {
                value: 'OFFLINE',
                label: 'Offline Only',
                badge: offlineCount,
                icon: <span className="status-dot offline" style={{ width: 8, height: 8, margin: '0 2px' }} />,
              },
            ]}
          />

          {/* 3. Environment Filter */}
          <CustomDropdown
            label="Environment"
            value={draftEnv}
            onChange={val => setDraftEnv(val)}
            options={[
              {
                value: 'ALL',
                label: 'All Environments',
                icon: <Globe size={13} style={{ color: 'var(--primary-light)' }} />,
              },
              {
                value: 'prod',
                label: 'Production (PROD)',
                icon: <span className="badge badge-env-prod" style={{ fontSize: 9, padding: '1px 5px' }}>PROD</span>,
              },
              {
                value: 'dev',
                label: 'Development (DEV)',
                icon: <span className="badge badge-env-dev" style={{ fontSize: 9, padding: '1px 5px' }}>DEV</span>,
              },
              {
                value: 'staging',
                label: 'Staging (STAGING)',
                icon: <span className="badge badge-env-staging" style={{ fontSize: 9, padding: '1px 5px' }}>STG</span>,
              },
            ]}
          />

          {/* 4. Sort Metric */}
          <CustomDropdown
            label="Sort Metric"
            value={draftSortBy}
            onChange={val => setDraftSortBy(val)}
            options={[
              {
                value: 'lastHeartbeat',
                label: 'Recent Heartbeat',
                icon: <Clock size={13} style={{ color: 'var(--accent)' }} />,
              },
              {
                value: 'applicationName',
                label: 'Application Name',
                icon: <Server size={13} style={{ color: 'var(--primary-light)' }} />,
              },
              {
                value: 'requestCount',
                label: 'Total Requests',
                icon: <Activity size={13} style={{ color: 'var(--primary-light)' }} />,
              },
              {
                value: 'errorCount',
                label: 'Error Count',
                icon: <ShieldAlert size={13} style={{ color: 'var(--danger)' }} />,
              },
              {
                value: 'avgResponseMs',
                label: 'Average Latency',
                icon: <Clock size={13} style={{ color: '#f59e0b' }} />,
              },
            ]}
          />

          {/* 5. Sort Direction */}
          <CustomDropdown
            label="Sort Order"
            value={draftSortDir}
            onChange={val => setDraftSortDir(val as any)}
            options={[
              {
                value: 'desc',
                label: 'Descending (High → Low)',
                icon: <ArrowDown size={13} style={{ color: 'var(--primary-light)' }} />,
              },
              {
                value: 'asc',
                label: 'Ascending (Low → High)',
                icon: <ArrowUp size={13} style={{ color: 'var(--primary-light)' }} />,
              },
            ]}
          />
        </div>

        {/* Row 2: Action Bar with Applied Filter Chips + Apply & Reset Buttons */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingTop: 12,
          borderTop: '1px solid var(--border)',
          gap: 12,
          flexWrap: 'wrap',
        }}>
          {/* Left: Active Filter Indicators */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 5 }}>
              <SlidersHorizontal size={13} style={{ color: 'var(--primary-light)' }} />
              <span>Active Filters:</span>
            </span>
            <span className="badge badge-primary" style={{ fontSize: 11, padding: '2px 8px' }}>
              Status: {appliedStatus}
            </span>
            {appliedEnv !== 'ALL' && (
              <span className="badge badge-env-prod" style={{ fontSize: 11, padding: '2px 8px', textTransform: 'uppercase' }}>
                Env: {appliedEnv}
              </span>
            )}
            {appliedSearch && (
              <span className="badge badge-primary" style={{ fontSize: 11, padding: '2px 8px' }}>
                Search: "{appliedSearch}"
              </span>
            )}
          </div>

          {/* Right: Reset & Apply Buttons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              onClick={handleReset}
              className="btn btn-ghost btn-sm"
              style={{ height: 36, padding: '0 14px', gap: 6, fontSize: 12.5 }}
              title="Reset all filters to default"
            >
              <RotateCcw size={13} />
              <span>Reset</span>
            </button>

            <button
              onClick={handleApply}
              className="btn btn-primary btn-sm"
              style={{ height: 36, padding: '0 18px', gap: 6, fontSize: 12.5, fontWeight: 600 }}
              title="Apply selected filters"
            >
              <Filter size={13} />
              <span>Apply Filters</span>
            </button>
          </div>
        </div>
      </div>

      {/* ─── Content Grid ─── */}
      {loading ? (
        <div className="grid-3" style={{ gap: 20 }}>
          {[...Array(6)].map((_, i) => (
            <div key={i} className="glass-card" style={{ padding: 22 }}>
              <div className="skeleton" style={{ height: 48, borderRadius: 8, marginBottom: 16 }} />
              <div className="skeleton" style={{ height: 36, borderRadius: 8, marginBottom: 16 }} />
              <div className="skeleton" style={{ height: 60, borderRadius: 8, marginBottom: 16 }} />
              <div className="skeleton" style={{ height: 32, borderRadius: 8 }} />
            </div>
          ))}
        </div>
      ) : displayedInstances.length === 0 ? (
        <div className="glass-card" style={{ padding: 64, textAlign: 'center', maxWidth: 600, margin: '40px auto' }}>
          <Server size={48} color="var(--primary-light)" style={{ margin: '0 auto 16px', opacity: 0.8 }} />
          <div style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: 16, marginBottom: 6 }}>
            {appliedSearch ? `No instances matching "${appliedSearch}"` : 'No registered instances found'}
          </div>
          <div style={{ color: 'var(--text-muted)', fontSize: 13, lineHeight: 1.5, marginBottom: 20 }}>
            {hasActiveFilters
              ? 'Try adjusting your search query or resetting the status/environment filters.'
              : 'Start your Spring Boot services with the AuditMesh Starter dependency to automatically register instances here.'}
          </div>
          {hasActiveFilters && (
            <button
              onClick={handleReset}
              className="btn btn-ghost btn-sm"
            >
              Reset All Filters
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="grid-3" style={{ gap: 20, marginBottom: 24 }}>
            {displayedInstances.map(instance => (
              <InstanceCard
                key={instance.instanceId}
                instance={instance}
                onDeregister={handleDeregister}
                canDeregister={isOperatorOrAdmin}
              />
            ))}
          </div>

          {/* ─── Pagination Bar (10 per page) ─── */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 20px',
            background: 'var(--bg-surface)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-md)',
            flexWrap: 'wrap',
            gap: 12,
          }}>
            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              Showing <strong style={{ color: 'var(--text-primary)' }}>{startRecord}</strong> to <strong style={{ color: 'var(--text-primary)' }}>{endRecord}</strong> of <strong style={{ color: 'var(--text-primary)' }}>{totalElements}</strong> instances (10 per page)
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {/* Previous Page */}
              <button
                onClick={() => setPage(p => Math.max(0, p - 1))}
                disabled={page === 0}
                className="btn btn-ghost btn-sm"
                style={{
                  padding: '4px 12px',
                  fontSize: 12,
                  opacity: page === 0 ? 0.4 : 1,
                  cursor: page === 0 ? 'not-allowed' : 'pointer',
                }}
              >
                ‹ Previous
              </button>

              {/* Page Numbers */}
              {Array.from({ length: totalPages }, (_, i) => i).map(p => {
                const isActive = page === p;
                return (
                  <button
                    key={p}
                    onClick={() => setPage(p)}
                    className={`btn btn-sm ${isActive ? 'btn-primary' : 'btn-ghost'}`}
                    style={{
                      minWidth: 32,
                      height: 32,
                      padding: '0 8px',
                      fontSize: 12,
                      borderRadius: 'var(--radius-sm)',
                      fontWeight: isActive ? 700 : 500,
                    }}
                  >
                    {p + 1}
                  </button>
                );
              })}

              {/* Next Page */}
              <button
                onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                disabled={page >= totalPages - 1}
                className="btn btn-ghost btn-sm"
                style={{
                  padding: '4px 12px',
                  fontSize: 12,
                  opacity: page >= totalPages - 1 ? 0.4 : 1,
                  cursor: page >= totalPages - 1 ? 'not-allowed' : 'pointer',
                }}
              >
                Next ›
              </button>
            </div>
          </div>
        </>
      )}

      {/* ─── High-End Deregister Confirmation Modal ─── */}
      {deletingInstance && createPortal(
        <div
          style={{
            position: 'fixed',
            inset: 0,
            width: '100vw',
            height: '100vh',
            background: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 999999,
            padding: 20,
            animation: 'fadeIn 180ms ease both',
          }}
          onClick={() => !deregisterLoading && setDeletingInstance(null)}
        >
          <div
            className="glass-card"
            style={{
              maxWidth: 460,
              width: '100%',
              padding: '26px 28px',
              borderRadius: 'var(--radius-lg)',
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border)',
              boxShadow: '0 25px 60px rgba(0, 0, 0, 0.35)',
              display: 'flex',
              flexDirection: 'column',
              gap: 18,
              position: 'relative',
              animation: 'scaleUp 180ms cubic-bezier(0.16, 1, 0.3, 1) both',
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Close Icon */}
            <button
              type="button"
              onClick={() => !deregisterLoading && setDeletingInstance(null)}
              className="btn btn-ghost btn-icon btn-sm"
              style={{ position: 'absolute', right: 14, top: 14, color: 'var(--text-muted)' }}
              title="Close modal"
              disabled={deregisterLoading}
            >
              <X size={16} />
            </button>

            {/* Header: Danger Icon + Title */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{
                width: 46,
                height: 46,
                borderRadius: 'var(--radius-md)',
                background: 'rgba(239, 68, 68, 0.12)',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--danger)',
                flexShrink: 0,
                boxShadow: '0 0 16px rgba(239, 68, 68, 0.15)',
              }}>
                <AlertTriangle size={24} />
              </div>
              <div>
                <div style={{ fontWeight: 800, fontSize: 16, color: 'var(--text-primary)' }}>
                  Deregister Service Instance?
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                  Remove this instance node from the live mesh registry.
                </div>
              </div>
            </div>

            {/* Instance Details Card Box */}
            <div style={{
              background: 'var(--bg-surface)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-md)',
              padding: '12px 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                  Service Name
                </span>
                <span style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-primary)' }}>
                  {deletingInstance.applicationName}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                  Instance ID
                </span>
                <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12, color: 'var(--text-secondary)' }}>
                  {deletingInstance.instanceId}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                  Environment
                </span>
                <span className={`badge badge-env-${(deletingInstance.environment || 'dev').toLowerCase()}`} style={{ fontSize: 10, padding: '1px 6px', textTransform: 'uppercase' }}>
                  {deletingInstance.environment || 'dev'}
                </span>
              </div>
            </div>

            {/* Explanatory Notice */}
            <div style={{
              fontSize: 12,
              color: 'var(--text-secondary)',
              lineHeight: 1.5,
              background: 'rgba(239, 68, 68, 0.06)',
              borderLeft: '3px solid var(--danger)',
              padding: '10px 12px',
              borderRadius: '0 var(--radius-sm) var(--radius-sm) 0',
            }}>
              Historical audit traces will <strong>remain stored and queryable</strong> in Trace Explorer, but active heartbeat telemetry will be stopped.
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
              <button
                type="button"
                onClick={() => setDeletingInstance(null)}
                className="btn btn-ghost"
                style={{ height: 38, padding: '0 16px', fontSize: 12.5 }}
                disabled={deregisterLoading}
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleConfirmDeregister}
                style={{
                  height: 38,
                  padding: '0 18px',
                  fontSize: 13,
                  fontWeight: 600,
                  fontFamily: 'inherit',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 7,
                  borderRadius: 'var(--radius-sm)',
                  background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                  color: '#ffffff',
                  border: '1px solid rgba(239, 68, 68, 0.9)',
                  boxShadow: '0 4px 14px rgba(220, 38, 38, 0.35)',
                  cursor: deregisterLoading ? 'not-allowed' : 'pointer',
                  transition: 'all var(--transition)',
                }}
                onMouseEnter={e => {
                  if (!deregisterLoading) {
                    e.currentTarget.style.background = 'linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)';
                    e.currentTarget.style.boxShadow = '0 6px 18px rgba(220, 38, 38, 0.5)';
                  }
                }}
                onMouseLeave={e => {
                  if (!deregisterLoading) {
                    e.currentTarget.style.background = 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)';
                    e.currentTarget.style.boxShadow = '0 4px 14px rgba(220, 38, 38, 0.35)';
                  }
                }}
                disabled={deregisterLoading}
              >
                {deregisterLoading ? (
                  <>
                    <RefreshCw size={13} style={{ animation: 'spin 1s linear infinite' }} />
                    <span style={{ color: '#ffffff' }}>Deregistering...</span>
                  </>
                ) : (
                  <>
                    <Trash2 size={14} color="#ffffff" />
                    <span style={{ color: '#ffffff' }}>Deregister Instance</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
