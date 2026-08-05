const API_BASE = 'http://localhost:8085/api/v1/audit';

document.addEventListener('DOMContentLoaded', () => {
  loadTraces();
});

function switchView(viewName) {
  document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.view-section').forEach(el => el.classList.remove('active'));

  if (viewName === 'traces') {
    document.getElementById('navTracesBtn').classList.add('active');
    document.getElementById('tracesView').classList.add('active');
    document.getElementById('pageTitle').innerText = 'Distributed Trace Logs';
    loadTraces();
  } else if (viewName === 'instances') {
    document.getElementById('navInstancesBtn').classList.add('active');
    document.getElementById('instancesView').classList.add('active');
    document.getElementById('pageTitle').innerText = 'Microservices & Instances';
    loadInstances();
  }
}

async function loadTraces() {
  const tbody = document.getElementById('tracesTableBody');
  tbody.innerHTML = `<tr><td colspan="8" class="text-center">Fetching trace logs...</td></tr>`;

  const searchReq = {
    applicationName: document.getElementById('filterAppName').value.trim() || null,
    httpMethod: document.getElementById('filterMethod').value || null,
    url: document.getElementById('filterUrl').value.trim() || null,
    statusCode: document.getElementById('filterStatus').value ? parseInt(document.getElementById('filterStatus').value) : null,
    page: 0,
    size: 25
  };

  try {
    const res = await fetch(`${API_BASE}/search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(searchReq)
    });

    if (!res.ok) throw new Error('Collector error');
    const data = await res.json();

    if (!data.content || data.content.length === 0) {
      tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding: 2rem; color: #94a3b8;">No trace logs found. Send requests to audited microservices!</td></tr>`;
      return;
    }

    tbody.innerHTML = data.content.map(t => {
      const methodBadge = getMethodBadge(t.httpMethod);
      const statusClass = t.statusCode >= 500 ? 'badge-status-5xx' : t.statusCode >= 400 ? 'badge-status-4xx' : 'badge-status-2xx';
      const formattedTime = t.createdAt ? new Date(t.createdAt).toLocaleString() : '-';

      return `
        <tr>
          <td class="code-font">${t.traceId ? t.traceId.substring(0, 8) + '...' : '-'}</td>
          <td><strong>${t.applicationName || '-'}</strong></td>
          <td>${methodBadge}</td>
          <td class="code-font">${t.url || '-'}</td>
          <td class="${statusClass}"><strong>${t.statusCode || '-'}</strong></td>
          <td>${t.durationMs != null ? t.durationMs + ' ms' : '-'}</td>
          <td style="color: #94a3b8; font-size: 0.85rem;">${formattedTime}</td>
          <td>
            <button class="btn btn-secondary" style="padding: 0.3rem 0.6rem; font-size: 0.8rem;" onclick="viewTraceTree('${t.traceId}')">
              View Waterfall
            </button>
          </td>
        </tr>
      `;
    }).join('');

  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; color: #f87171; padding: 2rem;">Error connecting to AuditMesh Collector (Port 8085). Is it running?</td></tr>`;
  }
}

async function loadInstances() {
  const container = document.getElementById('instancesGrid');
  container.innerHTML = `<div class="card text-center">Fetching microservices...</div>`;

  try {
    const res = await fetch(`${API_BASE}/instances`);
    const data = await res.json();

    if (!data || data.length === 0) {
      container.innerHTML = `<div style="color:#94a3b8; text-align:center; grid-column: 1/-1;">No microservice instances registered yet.</div>`;
      return;
    }

    container.innerHTML = data.map(inst => `
      <div class="card" style="background: rgba(30, 41, 59, 0.7); border: 1px solid rgba(255,255,255,0.1); border-radius: 12px; padding: 1.5rem;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
          <h3 style="font-size: 1.1rem; color: #38bdf8;">${inst.applicationName}</h3>
          <span class="badge" style="background: rgba(74, 222, 128, 0.2); color: #4ade80;">${inst.status}</span>
        </div>
        <div style="font-size: 0.85rem; color: #94a3b8; line-height: 1.6;">
          <div><strong>Instance ID:</strong> <span class="code-font">${inst.instanceId}</span></div>
          <div><strong>Environment:</strong> ${inst.environment}</div>
          <div><strong>Last Heartbeat:</strong> ${new Date(inst.lastHeartbeat).toLocaleTimeString()}</div>
        </div>
      </div>
    `).join('');

  } catch (err) {
    container.innerHTML = `<div style="color: #f87171; text-align:center; grid-column: 1/-1;">Unable to connect to collector service.</div>`;
  }
}

async function viewTraceTree(traceId) {
  document.getElementById('modalTraceId').innerText = `Trace ID: ${traceId}`;
  document.getElementById('modalBody').innerHTML = 'Loading waterfall call tree...';
  document.getElementById('traceModal').style.display = 'flex';

  try {
    const res = await fetch(`${API_BASE}/trace/${traceId}`);
    const tree = await res.json();

    let html = `
      <div style="background: rgba(15,23,42,0.6); padding: 1rem; border-radius: 8px; margin-bottom: 1.5rem; border: 1px solid rgba(255,255,255,0.1);">
        <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
          <span><strong>Service:</strong> ${tree.applicationName}</span>
          <span><strong>Total Duration:</strong> ${tree.durationMs} ms</span>
        </div>
        <div class="code-font" style="font-size: 0.9rem; color: #38bdf8;">
          ${tree.httpMethod || ''} ${tree.url || ''} (HTTP ${tree.statusCode || ''})
        </div>
      </div>
      <h3 style="font-size: 1rem; margin-bottom: 1rem; color: #94a3b8;">Execution Call Hierarchy:</h3>
    `;

    if (!tree.rootSpans || tree.rootSpans.length === 0) {
      html += `<div style="color: #94a3b8;">No method execution spans recorded for this HTTP request.</div>`;
    } else {
      html += tree.rootSpans.map(node => renderSpanNode(node)).join('');
    }

    document.getElementById('modalBody').innerHTML = html;

  } catch (err) {
    document.getElementById('modalBody').innerHTML = `<div style="color: #f87171;">Failed to load trace waterfall.</div>`;
  }
}

function renderSpanNode(node) {
  const isException = node.eventType === 'EXCEPTION';
  const durationText = node.durationMs != null ? `${node.durationMs} ms` : `${node.durationNanos != null ? (node.durationNanos / 1000000).toFixed(3) + ' ms' : ''}`;

  let childrenHtml = '';
  if (node.children && node.children.length > 0) {
    childrenHtml = node.children.map(child => renderSpanNode(child)).join('');
  }

  return `
    <div class="tree-node">
      <div class="tree-node-card" style="${isException ? 'border-color: #f87171;' : ''}">
        <div class="tree-node-header">
          <span style="color: ${isException ? '#f87171' : '#c084fc'}; font-family: 'JetBrains Mono', monospace;">
            ${node.className ? node.className.split('.').pop() : ''}.${node.methodName || ''}()
          </span>
          <span class="badge" style="background: rgba(255,255,255,0.05); color: #38bdf8;">${durationText}</span>
        </div>
        ${node.argumentsJson ? `<div class="tree-node-meta"><strong>Args:</strong> <span class="code-font">${escapeHtml(node.argumentsJson)}</span></div>` : ''}
        ${node.responseJson ? `<div class="tree-node-meta"><strong>Return:</strong> <span class="code-font">${escapeHtml(node.responseJson)}</span></div>` : ''}
        ${isException ? `<div class="tree-node-meta" style="color: #f87171;"><strong>Exception:</strong> ${node.exceptionClass}: ${node.exceptionMessage}</div>` : ''}
      </div>
      ${childrenHtml}
    </div>
  `;
}

function closeModal() {
  document.getElementById('traceModal').style.display = 'none';
}

function resetFilters() {
  document.getElementById('filterAppName').value = '';
  document.getElementById('filterMethod').value = '';
  document.getElementById('filterUrl').value = '';
  document.getElementById('filterStatus').value = '';
  loadTraces();
}

function getMethodBadge(method) {
  if (!method) return '<span class="badge">-</span>';
  const m = method.toUpperCase();
  if (m === 'GET') return `<span class="badge badge-get">GET</span>`;
  if (m === 'POST') return `<span class="badge badge-post">POST</span>`;
  if (m === 'PUT') return `<span class="badge badge-put">PUT</span>`;
  if (m === 'DELETE') return `<span class="badge badge-delete">DELETE</span>`;
  return `<span class="badge">${m}</span>`;
}

function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
