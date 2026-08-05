const API_BASE = 'http://localhost:8085/api/v1/audit';

document.addEventListener('DOMContentLoaded', () => {
  loadTraces();
});

function switchView(viewName) {
  document.querySelectorAll('.view-section').forEach(sec => sec.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(btn => btn.classList.remove('active'));

  if (viewName === 'traces') {
    document.getElementById('tracesView').classList.add('active');
    document.getElementById('navTracesBtn').classList.add('active');
    document.getElementById('pageTitle').textContent = 'Distributed Trace Logs';
    loadTraces();
  } else if (viewName === 'instances') {
    document.getElementById('instancesView').classList.add('active');
    document.getElementById('navInstancesBtn').classList.add('active');
    document.getElementById('pageTitle').textContent = 'Microservice Instances';
    loadInstances();
  }
}

async function loadTraces() {
  const tableBody = document.getElementById('tracesTableBody');
  tableBody.innerHTML = '<tr><td colspan="8" class="text-center">Loading traces...</td></tr>';

  const payload = {
    applicationName: document.getElementById('filterAppName').value || null,
    httpMethod: document.getElementById('filterMethod').value || null,
    url: document.getElementById('filterUrl').value || null,
    statusCode: document.getElementById('filterStatusCode').value ? parseInt(document.getElementById('filterStatusCode').value) : null,
    minDurationMs: document.getElementById('filterMinDuration').value ? parseInt(document.getElementById('filterMinDuration').value) : null,
    pageNum: 0,
    pageSize: 25
  };

  try {
    const res = await fetch(`${API_BASE}/search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    renderTracesTable(data.content || []);
  } catch (err) {
    console.error(err);
    tableBody.innerHTML = `<tr><td colspan="8" class="text-center" style="color: var(--accent-red)">Failed to connect to collector service on ${API_BASE}</td></tr>`;
  }
}

function renderTracesTable(traces) {
  const tableBody = document.getElementById('tracesTableBody');
  if (traces.length === 0) {
    tableBody.innerHTML = '<tr><td colspan="8" class="text-center">No trace logs found</td></tr>';
    return;
  }

  tableBody.innerHTML = traces.map(trace => {
    const methodClass = `method-${trace.httpMethod || 'GET'}`;
    const statusClass = trace.statusCode >= 500 ? 'status-5xx' : (trace.statusCode >= 400 ? 'status-4xx' : 'status-2xx');
    const dateStr = trace.createdAt ? new Date(trace.createdAt).toLocaleString() : 'N/A';

    return `
      <tr>
        <td><span class="method-badge ${methodClass}">${trace.httpMethod || 'API'}</span></td>
        <td style="font-family: 'JetBrains Mono', monospace;">${trace.url || 'N/A'}</td>
        <td><span class="status-badge ${statusClass}">${trace.statusCode || 200}</span></td>
        <td style="font-weight: 600;">${trace.durationMs != null ? trace.durationMs + ' ms' : 'N/A'}</td>
        <td>${trace.applicationName || 'N/A'}</td>
        <td style="font-family: monospace; font-size: 12px; color: var(--text-muted);">${trace.instanceId || 'N/A'}</td>
        <td style="font-size: 13px; color: var(--text-muted);">${dateStr}</td>
        <td>
          <button class="btn btn-sm btn-primary" onclick="viewTraceTree('${trace.traceId}')">
            View Tree
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

async function loadInstances() {
  const tableBody = document.getElementById('instancesTableBody');
  tableBody.innerHTML = '<tr><td colspan="5" class="text-center">Loading registered instances...</td></tr>';

  try {
    const res = await fetch(`${API_BASE}/instances`);
    const instances = await res.json();

    if (instances.length === 0) {
      tableBody.innerHTML = '<tr><td colspan="5" class="text-center">No registered instances found</td></tr>';
      return;
    }

    tableBody.innerHTML = instances.map(inst => `
      <tr>
        <td style="font-weight: 600;">${inst.applicationName}</td>
        <td style="font-family: monospace;">${inst.instanceId}</td>
        <td>${inst.environment || 'dev'}</td>
        <td>${new Date(inst.lastHeartbeat).toLocaleString()}</td>
        <td><span class="status-badge status-2xx">${inst.status}</span></td>
      </tr>
    `).join('');
  } catch (err) {
    tableBody.innerHTML = '<tr><td colspan="5" class="text-center" style="color: var(--accent-red)">Failed to load instances</td></tr>';
  }
}

async function viewTraceTree(traceId) {
  const modal = document.getElementById('treeModal');
  const treeContent = document.getElementById('treeContent');
  modal.classList.add('active');
  treeContent.innerHTML = 'Loading call tree...';

  try {
    const res = await fetch(`${API_BASE}/trace/${traceId}/tree`);
    const tree = await res.json();

    document.getElementById('modalTraceTitle').textContent = `Trace: ${tree.httpMethod || ''} ${tree.url || ''}`;
    document.getElementById('modalTraceSub').textContent = `App: ${tree.applicationName} | Instance: ${tree.instanceId} | Total Duration: ${tree.durationMs || 0} ms | TraceId: ${tree.traceId}`;

    treeContent.innerHTML = renderSpanNodes(tree.rootSpans || []);
  } catch (err) {
    treeContent.innerHTML = '<div style="color: var(--accent-red)">Failed to load execution trace tree</div>';
  }
}

function renderSpanNodes(nodes) {
  if (!nodes || nodes.length === 0) {
    return '<p class="text-muted">No method execution spans recorded for this trace.</p>';
  }

  return nodes.map(node => `
    <div class="tree-node">
      <div class="node-card">
        <div>
          <span class="node-type">${node.eventType}</span>
          <div class="node-title">${node.className ? node.className + '.' : ''}${node.methodName || 'HTTP Handler'}</div>
          ${node.argumentsJson ? `<div style="font-size: 11px; color: var(--text-muted); margin-top: 4px;">Args: ${escapeHtml(node.argumentsJson)}</div>` : ''}
          ${node.exceptionMessage ? `<div style="font-size: 12px; color: var(--accent-red); margin-top: 4px;">⚠️ ${node.exceptionClass}: ${escapeHtml(node.exceptionMessage)}</div>` : ''}
        </div>
        <div style="font-weight: 600; font-size: 13px; color: #a5b4fc;">
          ${node.durationMs != null ? node.durationMs + ' ms' : ''}
        </div>
      </div>
      ${node.children && node.children.length > 0 ? `<div style="margin-left: 20px; margin-top: 8px;">${renderSpanNodes(node.children)}</div>` : ''}
    </div>
  `).join('');
}

function closeModal() {
  document.getElementById('treeModal').classList.remove('active');
}

function resetFilters() {
  document.getElementById('filterAppName').value = '';
  document.getElementById('filterMethod').value = '';
  document.getElementById('filterUrl').value = '';
  document.getElementById('filterStatusCode').value = '';
  document.getElementById('filterMinDuration').value = '';
  loadTraces();
}

function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
