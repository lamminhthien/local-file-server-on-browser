const { renderViewerStyles, renderViewerClientScript } = require('./viewerUtils');

/**
 * Render CSS styles for the Chrome Local File Manager UI.
 */
function renderStyles() {
  return `
    :root {
      --bg: #0f172a;
      --panel: #1e293b;
      --panel-2: #162033;
      --border: #334155;
      --text: #f1f5f9;
      --muted: #94a3b8;
      --accent: #38bdf8;
      --accent-hover: #0ea5e9;
      --danger: #f87171;
      --success: #34d399;
      --radius: 10px;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: var(--bg);
      color: var(--text);
      height: 100vh;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 18px;
      background: var(--panel);
      border-bottom: 1px solid var(--border);
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
      font-weight: 700;
      font-size: 16px;
      white-space: nowrap;
    }
    .status-pill {
      font-size: 12px;
      padding: 4px 10px;
      border-radius: 999px;
      background: #064e3b;
      color: var(--success);
      border: 1px solid #065f46;
    }
    .status-pill.offline {
      background: #450a0a;
      color: var(--danger);
      border-color: #7f1d1d;
    }
    .server-bar {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .server-bar input {
      background: var(--bg);
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 6px 10px;
      font-size: 13px;
      width: 240px;
    }
    button {
      background: var(--panel-2);
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 6px 12px;
      font-size: 13px;
      cursor: pointer;
      transition: background 0.15s, border-color 0.15s;
    }
    button:hover { background: #26354d; border-color: var(--accent); }
    button.primary {
      background: var(--accent);
      color: #082f49;
      border-color: var(--accent);
      font-weight: 600;
    }
    button.primary:hover { background: var(--accent-hover); }

    .layout {
      flex: 1;
      display: flex;
      min-height: 0;
    }
    aside {
      width: 240px;
      background: var(--panel-2);
      border-right: 1px solid var(--border);
      padding: 14px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .aside-title {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--muted);
      margin-bottom: 6px;
    }
    .root-list {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .root-item {
      display: flex;
      align-items: center;
      gap: 8px;
      width: 100%;
      text-align: left;
      padding: 8px 10px;
      border: 1px solid transparent;
      background: transparent;
    }
    .root-item.active, .root-item:hover {
      background: var(--panel);
      border-color: var(--border);
    }

    main {
      flex: 1;
      display: flex;
      flex-direction: column;
      min-width: 0;
    }
    .toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 10px 16px;
      border-bottom: 1px solid var(--border);
      background: var(--bg);
      flex-wrap: wrap;
    }
    .breadcrumbs {
      display: flex;
      align-items: center;
      gap: 4px;
      flex-wrap: wrap;
      font-size: 13px;
    }
    .crumb {
      background: transparent;
      border: none;
      padding: 4px 6px;
      color: var(--accent);
    }
    .crumb:hover { background: var(--panel); }
    .controls {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .controls input[type="search"], .controls select {
      background: var(--panel);
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 6px 10px;
      font-size: 13px;
    }
    .path-banner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 8px 16px;
      background: #0b1220;
      border-bottom: 1px solid var(--border);
      font-size: 12px;
      color: var(--muted);
    }
    .path-text {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    }
    .path-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }

    .content {
      flex: 1;
      overflow-y: auto;
      padding: 12px 16px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
    }
    th {
      text-align: left;
      padding: 8px 10px;
      color: var(--muted);
      border-bottom: 1px solid var(--border);
      font-weight: 600;
      position: sticky;
      top: 0;
      background: var(--bg);
    }
    td {
      padding: 8px 10px;
      border-bottom: 1px solid #1e293b;
      vertical-align: middle;
    }
    tr:hover td { background: var(--panel-2); }
    .name-cell {
      display: flex;
      align-items: center;
      gap: 8px;
      cursor: pointer;
    }
    .name-cell:hover .file-name { color: var(--accent); text-decoration: underline; }
    .actions-cell {
      display: flex;
      gap: 6px;
      justify-content: flex-end;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
      gap: 12px;
    }
    .card {
      background: var(--panel);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 12px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      cursor: pointer;
    }
    .card:hover { border-color: var(--accent); }
    .card-icon { font-size: 28px; }
    .card-name {
      font-size: 13px;
      font-weight: 500;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .card-meta { font-size: 11px; color: var(--muted); }
    .card-actions { display: flex; gap: 6px; margin-top: auto; flex-wrap: wrap; }

    .modal {
      position: fixed;
      inset: 0;
      background: rgba(2, 6, 23, 0.86);
      display: none;
      align-items: center;
      justify-content: center;
      z-index: 50;
      padding: 20px;
    }
    .modal.open { display: flex; }
    .modal-box {
      background: var(--panel);
      border: 1px solid var(--border);
      border-radius: 12px;
      width: min(1050px, 96vw);
      height: min(86vh, 900px);
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    .modal-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 12px 16px;
      border-bottom: 1px solid var(--border);
    }
    .modal-title {
      font-weight: 600;
      font-size: 14px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .modal-body {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #020617;
      overflow: auto;
      padding: 12px;
    }
    .modal-body img { max-width: 100%; max-height: 100%; object-fit: contain; }
    .modal-body video { max-width: 100%; max-height: 100%; }
    .modal-body audio { width: min(600px, 90%); }
    .modal-body iframe { width: 100%; height: 100%; border: none; background: #fff; }
    .modal-body pre {
      width: 100%;
      height: 100%;
      margin: 0;
      padding: 16px;
      overflow: auto;
      color: #e2e8f0;
      font-size: 13px;
      line-height: 1.5;
    }
    .toast {
      position: fixed;
      bottom: 20px;
      right: 20px;
      background: var(--accent);
      color: #082f49;
      padding: 10px 16px;
      border-radius: 8px;
      font-weight: 600;
      font-size: 13px;
      opacity: 0;
      transform: translateY(10px);
      transition: all 0.2s;
      pointer-events: none;
      z-index: 100;
    }
    .toast.show { opacity: 1; transform: translateY(0); }
    .empty { text-align: center; color: var(--muted); padding: 48px 16px; }
    ${renderViewerStyles()}
  `;
}

/**
 * Render the HTML body markup for the file manager.
 */
function renderBody() {
  return `
    <header>
      <div class="brand">
        <span>📁 Local File Manager</span>
        <span id="statusPill" class="status-pill">Connecting...</span>
      </div>
      <div class="server-bar">
        <label for="apiBaseInput" style="font-size:12px;color:var(--muted)">Local API:</label>
        <input id="apiBaseInput" type="text" placeholder="http://127.0.0.1:3456" />
        <button id="connectBtn">Connect</button>
        <button id="downloadServerBtn" class="primary" title="Download standalone local-file-server.js to run the Local API on your machine">⬇ Download Local Server</button>
      </div>
    </header>

    <div class="layout">
      <aside>
        <div>
          <div class="aside-title">Quick Access</div>
          <div id="rootList" class="root-list"></div>
        </div>
        <div style="font-size:12px;color:var(--muted);line-height:1.5">
          <strong>Run Local API:</strong> Click <em>Download Local Server</em> above, then run:
          <div style="margin-top:6px;display:flex;gap:6px;align-items:center">
            <code style="background:var(--bg);padding:4px 6px;border-radius:6px;border:1px solid var(--border);font-size:11px;flex:1;overflow-x:auto;white-space:nowrap">node local-file-server.js</code>
            <button id="copyRunCmdBtn" style="padding:4px 8px;font-size:11px" title="Copy command">📋</button>
          </div>
        </div>
      </aside>

      <main>
        <div class="toolbar">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <button id="upBtn" title="Parent folder">⬆ Up</button>
            <button id="refreshBtn" title="Refresh">↻</button>
            <div id="breadcrumbs" class="breadcrumbs"></div>
          </div>
          <div class="controls">
            <input id="searchInput" type="search" placeholder="Filter files..." />
            <select id="sortSelect">
              <option value="name">Sort: Name</option>
              <option value="size">Sort: Size</option>
              <option value="date">Sort: Modified</option>
              <option value="type">Sort: Type</option>
            </select>
            <label style="font-size:12px;display:flex;align-items:center;gap:4px;cursor:pointer">
              <input id="hiddenToggle" type="checkbox" /> Hidden
            </label>
            <button id="viewToggleBtn">Grid</button>
          </div>
        </div>

        <div class="path-banner">
          <span id="currentPathText" class="path-text">...</span>
          <div class="path-actions">
            <button id="openCurrentVsCodeBtn" title="Open current folder in Visual Studio Code">💻 Open in VS Code</button>
            <button id="copyCurrentPathBtn">📋 Copy Folder Path</button>
          </div>
        </div>

        <div id="contentArea" class="content"></div>
      </main>
    </div>

    <div id="previewModal" class="modal">
      <div class="modal-box">
        <div class="modal-header">
          <div id="modalTitle" class="modal-title">Preview</div>
          <div style="display:flex;gap:8px;align-items:center">
            <button id="prevMediaBtn">◀ Prev</button>
            <button id="nextMediaBtn">Next ▶</button>
            <button id="modalCopyPathBtn">📋 Copy Path</button>
            <button id="modalOpenTabBtn">↗ Open Tab</button>
            <button id="modalDownloadBtn">⬇ Download</button>
            <button id="modalCloseBtn" class="primary">✕ Close</button>
          </div>
        </div>
        <div id="modalBody" class="modal-body"></div>
      </div>
    </div>

    <div id="toast" class="toast"></div>
  `;
}

/**
 * Render client-side JavaScript for browsing, previewing media, and copying paths.
 */
function renderClientScript() {
  return `
    ${renderViewerClientScript()}
    const state = {
      apiBase: localStorage.getItem('lfs_api_base') || window.location.origin,
      currentPath: '',
      currentRelativePath: '',
      parentPath: null,
      entries: [],
      viewMode: 'list',
      showHidden: false,
      search: '',
      sortBy: 'name',
      previewIndex: -1,
      previewableEntries: [],
    };

    const el = {
      statusPill: document.getElementById('statusPill'),
      apiBaseInput: document.getElementById('apiBaseInput'),
      connectBtn: document.getElementById('connectBtn'),
      downloadServerBtn: document.getElementById('downloadServerBtn'),
      copyRunCmdBtn: document.getElementById('copyRunCmdBtn'),
      rootList: document.getElementById('rootList'),
      upBtn: document.getElementById('upBtn'),
      refreshBtn: document.getElementById('refreshBtn'),
      breadcrumbs: document.getElementById('breadcrumbs'),
      searchInput: document.getElementById('searchInput'),
      sortSelect: document.getElementById('sortSelect'),
      hiddenToggle: document.getElementById('hiddenToggle'),
      viewToggleBtn: document.getElementById('viewToggleBtn'),
      currentPathText: document.getElementById('currentPathText'),
      openCurrentVsCodeBtn: document.getElementById('openCurrentVsCodeBtn'),
      copyCurrentPathBtn: document.getElementById('copyCurrentPathBtn'),
      contentArea: document.getElementById('contentArea'),
      previewModal: document.getElementById('previewModal'),
      modalTitle: document.getElementById('modalTitle'),
      modalBody: document.getElementById('modalBody'),
      prevMediaBtn: document.getElementById('prevMediaBtn'),
      nextMediaBtn: document.getElementById('nextMediaBtn'),
      modalCopyPathBtn: document.getElementById('modalCopyPathBtn'),
      modalOpenTabBtn: document.getElementById('modalOpenTabBtn'),
      modalDownloadBtn: document.getElementById('modalDownloadBtn'),
      modalCloseBtn: document.getElementById('modalCloseBtn'),
      toast: document.getElementById('toast'),
    };

    function showToast(message) {
      el.toast.textContent = message;
      el.toast.classList.add('show');
      setTimeout(() => el.toast.classList.remove('show'), 2200);
    }

    function normalizeBase(url) {
      return url.trim().replace(/\\/+$/, '');
    }

    function buildApiUrl(endpoint, params = {}) {
      const base = normalizeBase(state.apiBase);
      const url = new URL(base + endpoint);
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') {
          url.searchParams.set(k, String(v));
        }
      });
      return url.toString();
    }

    async function apiFetch(endpoint, params = {}) {
      const res = await fetch(buildApiUrl(endpoint, params));
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: res.statusText }));
        throw new Error(err.error || 'Request failed');
      }
      return res.json();
    }

    async function openInVsCode(relativePath, label) {
      try {
        const res = await fetch(buildApiUrl('/api/open-vscode', { path: relativePath || '' }), {
          method: 'POST',
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || res.statusText || 'Failed to open VS Code');
        }
        showToast('Opening in VS Code: ' + (label || data.path));
      } catch (err) {
        showToast('Error: ' + err.message);
      }
    }

    function formatSize(bytes) {
      if (!bytes) return '—';
      const units = ['B', 'KB', 'MB', 'GB', 'TB'];
      const i = Math.floor(Math.log(bytes) / Math.log(1024));
      return (bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1) + ' ' + units[i];
    }

    function getIcon(entry) {
      if (entry.isDirectory) return '📁';
      const map = {
        image: '🖼️',
        pdf: '📕',
        video: '🎬',
        audio: '🎵',
        csv: '📊',
        word: '📝',
        excel: '📗',
        powerpoint: '📽️',
        text: '📄',
      };
      return map[entry.category] || '📦';
    }

    async function copyText(text, label = 'Path copied') {
      try {
        await navigator.clipboard.writeText(text);
        showToast(label + ': ' + text);
      } catch {
        const input = document.createElement('input');
        input.value = text;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        input.remove();
        showToast(label);
      }
    }

    async function checkHealthAndLoad() {
      el.apiBaseInput.value = state.apiBase;
      try {
        const health = await apiFetch('/api/health');
        el.statusPill.textContent = health.isVercel ? 'Cloud (Vercel)' : 'Local Connected';
        el.statusPill.classList.remove('offline');
        await loadRoots();
        await browse('');
      } catch (err) {
        el.statusPill.textContent = 'Offline';
        el.statusPill.classList.add('offline');
        el.contentArea.innerHTML = '<div class="empty">Cannot connect to Local API: ' + err.message + '</div>';
      }
    }

    async function loadRoots() {
      const data = await apiFetch('/api/roots');
      el.rootList.innerHTML = '';
      data.roots.forEach((root) => {
        const btn = document.createElement('button');
        btn.className = 'root-item';
        btn.innerHTML = '<span>' + root.icon + '</span><span>' + root.label + '</span>';
        btn.onclick = () => browse(root.relativePath === '.' ? '' : root.relativePath);
        el.rootList.appendChild(btn);
      });
    }

    function resolveEntryCategory(entry) {
      if (entry.isDirectory) return 'folder';
      const name = String(entry.name || '');
      const dotIdx = name.lastIndexOf('.');
      const ext = (entry.extension || (dotIdx >= 0 ? name.slice(dotIdx) : '')).toLowerCase();
      if (ext === '.csv' || ext === '.tsv') return 'csv';
      if (ext === '.doc' || ext === '.docx') return 'word';
      if (ext === '.xls' || ext === '.xlsx' || ext === '.xlsm') return 'excel';
      if (ext === '.ppt' || ext === '.pptx') return 'powerpoint';
      return entry.category || 'other';
    }

    async function browse(relativePath) {
      try {
        const data = await apiFetch('/api/browse', {
          path: relativePath,
          hidden: state.showHidden ? '1' : '0',
        });
        state.currentPath = data.currentPath;
        state.currentRelativePath = data.relativePath === '.' ? '' : data.relativePath;
        state.parentPath = data.parentPath;
        state.entries = (data.entries || []).map((entry) => ({
          ...entry,
          extension: entry.extension || (entry.name && entry.name.includes('.') ? '.' + entry.name.split('.').pop().toLowerCase() : ''),
          category: resolveEntryCategory(entry),
        }));
        el.currentPathText.textContent = data.currentPath;
        el.upBtn.disabled = !data.parentPath;
        renderBreadcrumbs(data.breadcrumbs);
        renderEntries();
      } catch (err) {
        showToast('Error: ' + err.message);
      }
    }

    function renderBreadcrumbs(crumbs) {
      el.breadcrumbs.innerHTML = '';
      crumbs.forEach((crumb, idx) => {
        if (idx > 0) {
          const sep = document.createElement('span');
          sep.textContent = '/';
          sep.style.color = 'var(--muted)';
          el.breadcrumbs.appendChild(sep);
        }
        const btn = document.createElement('button');
        btn.className = 'crumb';
        btn.textContent = crumb.name;
        btn.onclick = () => browse(crumb.relativePath === '.' ? '' : crumb.relativePath);
        el.breadcrumbs.appendChild(btn);
      });
    }

    function getFilteredSortedEntries() {
      const q = state.search.trim().toLowerCase();
      const filtered = state.entries.filter((e) => !q || e.name.toLowerCase().includes(q));
      filtered.sort((a, b) => {
        if (a.isDirectory !== b.isDirectory) return a.isDirectory ? -1 : 1;
        if (state.sortBy === 'size') return b.size - a.size;
        if (state.sortBy === 'date') return (b.modifiedAt || '').localeCompare(a.modifiedAt || '');
        if (state.sortBy === 'type') return a.category.localeCompare(b.category);
        return a.name.localeCompare(b.name);
      });
      return filtered;
    }

    function renderEntries() {
      const list = getFilteredSortedEntries();
      state.previewableEntries = list.filter((e) => !e.isDirectory && e.category !== 'other');

      if (!list.length) {
        el.contentArea.innerHTML = '<div class="empty">Empty folder or no matching files.</div>';
        return;
      }

      if (state.viewMode === 'grid') {
        renderGrid(list);
      } else {
        renderTable(list);
      }
    }

    function openEntry(entry) {
      if (entry.isDirectory) {
        browse(entry.relativePath);
        return;
      }
      if (entry.category === 'other') {
        window.open(buildApiUrl('/api/file', { path: entry.relativePath }), '_blank');
        return;
      }
      openPreview(entry);
    }

    function renderTable(list) {
      const table = document.createElement('table');
      table.innerHTML = '<thead><tr><th>Name</th><th>Type</th><th>Size</th><th>Modified</th><th style="text-align:right">Actions</th></tr></thead><tbody></tbody>';
      const tbody = table.querySelector('tbody');

      list.forEach((entry) => {
        const tr = document.createElement('tr');
        const modified = entry.modifiedAt ? new Date(entry.modifiedAt).toLocaleString() : '—';
        tr.innerHTML =
          '<td><div class="name-cell"><span>' + getIcon(entry) + '</span><span class="file-name"></span></div></td>' +
          '<td>' + entry.category + '</td>' +
          '<td>' + (entry.isDirectory ? '—' : formatSize(entry.size)) + '</td>' +
          '<td>' + modified + '</td>' +
          '<td><div class="actions-cell"></div></td>';

        tr.querySelector('.file-name').textContent = entry.name;
        tr.querySelector('.name-cell').onclick = () => openEntry(entry);

        const actions = tr.querySelector('.actions-cell');
        const copyBtn = document.createElement('button');
        copyBtn.textContent = '📋 Copy Path';
        copyBtn.onclick = (e) => { e.stopPropagation(); copyText(entry.path); };
        actions.appendChild(copyBtn);

        if (entry.isDirectory) {
          const vsCodeBtn = document.createElement('button');
          vsCodeBtn.textContent = '💻 VS Code';
          vsCodeBtn.title = 'Open folder in Visual Studio Code';
          vsCodeBtn.onclick = (e) => { e.stopPropagation(); openInVsCode(entry.relativePath, entry.name); };
          actions.appendChild(vsCodeBtn);
        } else {
          const openBtn = document.createElement('button');
          openBtn.textContent = '👁 Open';
          openBtn.onclick = (e) => { e.stopPropagation(); openEntry(entry); };
          actions.appendChild(openBtn);
        }

        tbody.appendChild(tr);
      });

      el.contentArea.innerHTML = '';
      el.contentArea.appendChild(table);
    }

    function renderGrid(list) {
      const grid = document.createElement('div');
      grid.className = 'grid';

      list.forEach((entry) => {
        const card = document.createElement('div');
        card.className = 'card';
        card.onclick = () => openEntry(entry);
        card.innerHTML =
          '<div class="card-icon">' + getIcon(entry) + '</div>' +
          '<div class="card-name"></div>' +
          '<div class="card-meta">' + (entry.isDirectory ? 'Folder' : formatSize(entry.size)) + '</div>' +
          '<div class="card-actions"></div>';

        card.querySelector('.card-name').textContent = entry.name;
        const cardActions = card.querySelector('.card-actions');
        const copyBtn = document.createElement('button');
        copyBtn.textContent = '📋 Copy';
        copyBtn.onclick = (e) => { e.stopPropagation(); copyText(entry.path); };
        cardActions.appendChild(copyBtn);

        if (entry.isDirectory) {
          const vsCodeBtn = document.createElement('button');
          vsCodeBtn.textContent = '💻 VS Code';
          vsCodeBtn.title = 'Open folder in Visual Studio Code';
          vsCodeBtn.onclick = (e) => { e.stopPropagation(); openInVsCode(entry.relativePath, entry.name); };
          cardActions.appendChild(vsCodeBtn);
        }

        grid.appendChild(card);
      });

      el.contentArea.innerHTML = '';
      el.contentArea.appendChild(grid);
    }

    async function openPreview(entry) {
      state.previewIndex = state.previewableEntries.findIndex((e) => e.path === entry.path);
      const fileUrl = buildApiUrl('/api/file', { path: entry.relativePath });
      const downloadUrl = buildApiUrl('/api/file', { path: entry.relativePath, download: '1' });

      el.modalTitle.textContent = entry.name + ' — ' + entry.path;
      el.modalCopyPathBtn.onclick = () => copyText(entry.path);
      el.modalOpenTabBtn.onclick = () => window.open(fileUrl, '_blank');
      el.modalDownloadBtn.onclick = () => window.open(downloadUrl, '_blank');

      cleanupViewerResources(el.modalBody);
      el.modalBody.innerHTML = '';
      el.modalBody.style.padding = ['csv', 'word', 'excel', 'powerpoint'].includes(entry.category) ? '0' : '12px';

      if (entry.category === 'image') {
        const img = document.createElement('img');
        img.src = fileUrl;
        img.alt = entry.name;
        el.modalBody.appendChild(img);
      } else if (entry.category === 'pdf') {
        const iframe = document.createElement('iframe');
        iframe.src = fileUrl;
        el.modalBody.appendChild(iframe);
      } else if (entry.category === 'video') {
        const video = document.createElement('video');
        video.src = fileUrl;
        video.controls = true;
        video.autoplay = true;
        el.modalBody.appendChild(video);
      } else if (entry.category === 'audio') {
        const audio = document.createElement('audio');
        audio.src = fileUrl;
        audio.controls = true;
        audio.autoplay = true;
        el.modalBody.appendChild(audio);
      } else if (entry.category === 'csv') {
        el.modalBody.innerHTML = '<div class="empty">Loading CSV table...</div>';
        try {
          const text = await fetch(fileUrl).then((r) => r.text());
          renderCsvViewer(el.modalBody, text, entry);
        } catch (err) {
          el.modalBody.innerHTML = '<div class="empty">Failed to load CSV: ' + escapeHtml(err.message) + '</div>';
        }
      } else if (entry.category === 'excel' || entry.category === 'word' || entry.category === 'powerpoint') {
        el.modalBody.innerHTML = '<div class="empty">Loading ' + escapeHtml(entry.category) + ' preview...</div>';
        try {
          const buffer = await fetch(fileUrl).then((r) => {
            if (!r.ok) throw new Error('HTTP ' + r.status);
            return r.arrayBuffer();
          });
          if (entry.category === 'excel') {
            await renderExcelViewer(el.modalBody, buffer, entry, downloadUrl);
          } else if (entry.category === 'word') {
            await renderWordViewer(el.modalBody, buffer, entry, downloadUrl);
          } else {
            await renderPowerPointViewer(el.modalBody, buffer, entry, downloadUrl);
          }
        } catch (err) {
          renderUnsupportedOfficeNotice(
            el.modalBody,
            entry,
            downloadUrl,
            'Could not preview this file in browser: ' + err.message
          );
        }
      } else if (entry.category === 'text') {
        const pre = document.createElement('pre');
        pre.textContent = 'Loading...';
        el.modalBody.appendChild(pre);
        const text = await fetch(fileUrl).then((r) => r.text());
        pre.textContent = text;
      }

      el.previewModal.classList.add('open');
    }

    function closePreview() {
      cleanupViewerResources(el.modalBody);
      el.previewModal.classList.remove('open');
      el.modalBody.innerHTML = '';
    }

    function navigateMedia(delta) {
      if (!state.previewableEntries.length || state.previewIndex < 0) return;
      const nextIdx = (state.previewIndex + delta + state.previewableEntries.length) % state.previewableEntries.length;
      openPreview(state.previewableEntries[nextIdx]);
    }

    // Event bindings
    el.connectBtn.onclick = () => {
      state.apiBase = normalizeBase(el.apiBaseInput.value || window.location.origin);
      localStorage.setItem('lfs_api_base', state.apiBase);
      checkHealthAndLoad();
    };
    el.downloadServerBtn.onclick = () => {
      const a = document.createElement('a');
      a.href = '/api/download-server';
      a.download = 'local-file-server.js';
      document.body.appendChild(a);
      a.click();
      a.remove();
      showToast('Downloading local-file-server.js — run: node local-file-server.js');
    };
    el.copyRunCmdBtn.onclick = () => copyText('node local-file-server.js', 'Run command copied');
    el.upBtn.onclick = () => {
      const crumbs = el.breadcrumbs.querySelectorAll('.crumb');
      if (crumbs.length >= 2) crumbs[crumbs.length - 2].click();
    };
    el.refreshBtn.onclick = () => {
      const crumbs = el.breadcrumbs.querySelectorAll('.crumb');
      if (crumbs.length) crumbs[crumbs.length - 1].click();
    };
    el.searchInput.oninput = (e) => { state.search = e.target.value; renderEntries(); };
    el.sortSelect.onchange = (e) => { state.sortBy = e.target.value; renderEntries(); };
    el.hiddenToggle.onchange = (e) => { state.showHidden = e.target.checked; el.refreshBtn.click(); };
    el.viewToggleBtn.onclick = () => {
      state.viewMode = state.viewMode === 'list' ? 'grid' : 'list';
      el.viewToggleBtn.textContent = state.viewMode === 'list' ? 'Grid' : 'List';
      renderEntries();
    };
    el.openCurrentVsCodeBtn.onclick = () => {
      if (!state.currentPath) {
        showToast('Error: No folder loaded');
        return;
      }
      openInVsCode(state.currentRelativePath, state.currentPath);
    };
    el.copyCurrentPathBtn.onclick = () => copyText(state.currentPath, 'Folder path copied');
    el.modalCloseBtn.onclick = closePreview;
    el.prevMediaBtn.onclick = () => navigateMedia(-1);
    el.nextMediaBtn.onclick = () => navigateMedia(1);
    el.previewModal.onclick = (e) => { if (e.target === el.previewModal) closePreview(); };

    document.addEventListener('keydown', (e) => {
      if (!el.previewModal.classList.contains('open')) return;
      if (e.key === 'Escape') closePreview();
      if (e.key === 'ArrowLeft') navigateMedia(-1);
      if (e.key === 'ArrowRight') navigateMedia(1);
    });

    checkHealthAndLoad();
  `;
}

/**
 * Generate the complete standalone HTML page for the Chrome File Manager.
 */
function generateHtml() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Local File Manager</title>
  <style>${renderStyles()}</style>
</head>
<body>
  ${renderBody()}
  <script>${renderClientScript()}</script>
</body>
</html>`;
}

module.exports = {
  renderStyles,
  renderBody,
  renderClientScript,
  generateHtml,
};
