// Standalone single-file build (local Node.js server + Vercel serverless handler)
const __modules = {
  "./src/config": function(module, exports, require) {
const os = require('os');
const path = require('path');

/**
 * Resolve CLI arguments or environment variables for server configuration.
 */
function parseCliArgs(argv = process.argv.slice(2)) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--port' && argv[i + 1]) {
      args.port = Number(argv[i + 1]);
      i += 1;
    } else if (token === '--root' && argv[i + 1]) {
      args.root = argv[i + 1];
      i += 1;
    }
  }
  return args;
}

const cliArgs = parseCliArgs();

const DEFAULT_PORT = Number(cliArgs.port || process.env.PORT || 3456);
const DEFAULT_HOST = process.env.HOST || '127.0.0.1';
const IS_VERCEL = Boolean(process.env.VERCEL);

/**
 * Base root directory that the local API is allowed to access.
 * Defaults to the user's home directory locally, or process.cwd() on Vercel.
 */
const ROOT_DIR = path.resolve(
  cliArgs.root || process.env.ROOT_DIR || (IS_VERCEL ? process.cwd() : os.homedir())
);

const MIME_TYPES = {
  // Images
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.bmp': 'image/bmp',
  '.ico': 'image/x-icon',
  '.avif': 'image/avif',

  // PDF
  '.pdf': 'application/pdf',

  // Video
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.ogg': 'video/ogg',
  '.mov': 'video/quicktime',
  '.mkv': 'video/x-matroska',
  '.m4v': 'video/x-m4v',

  // Audio
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.m4a': 'audio/mp4',
  '.flac': 'audio/flac',
  '.aac': 'audio/aac',
  '.opus': 'audio/opus',

  // Text / Code
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.ts': 'text/plain; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.csv': 'text/csv; charset=utf-8',
  '.log': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.yml': 'text/yaml; charset=utf-8',
  '.yaml': 'text/yaml; charset=utf-8',
};

const EXTENSION_CATEGORIES = {
  image: new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.bmp', '.ico', '.avif']),
  pdf: new Set(['.pdf']),
  video: new Set(['.mp4', '.webm', '.ogg', '.mov', '.mkv', '.m4v']),
  audio: new Set(['.mp3', '.wav', '.m4a', '.flac', '.aac', '.opus']),
  text: new Set(['.txt', '.md', '.json', '.js', '.ts', '.css', '.html', '.csv', '.log', '.xml', '.yml', '.yaml']),
};

/**
 * Determine MIME type for a file path based on its extension.
 */
function getMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return MIME_TYPES[ext] || 'application/octet-stream';
}

/**
 * Classify a file into a preview category (image, pdf, video, audio, text, other).
 */
function getFileCategory(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  for (const [category, extensions] of Object.entries(EXTENSION_CATEGORIES)) {
    if (extensions.has(ext)) {
      return category;
    }
  }
  return 'other';
}

module.exports = {
  DEFAULT_PORT,
  DEFAULT_HOST,
  IS_VERCEL,
  ROOT_DIR,
  MIME_TYPES,
  EXTENSION_CATEGORIES,
  getMimeType,
  getFileCategory,
};

  },
  "./src/security": function(module, exports, require) {
const path = require('path');

/**
 * Apply CORS and Chrome Private Network Access headers so the UI
 * (even when hosted on Vercel HTTPS) can talk to a local Node.js server.
 */
function applyCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Range');
  res.setHeader('Access-Control-Expose-Headers', 'Content-Range, Accept-Ranges, Content-Length');
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
}

/**
 * Resolve a requested path against the allowed root directory
 * and reject any path traversal outside the root boundary.
 */
function resolveSafePath(requestedPath, rootDir) {
  const normalizedRoot = path.resolve(rootDir);
  const candidate = requestedPath ? path.resolve(normalizedRoot, requestedPath) : normalizedRoot;

  const relative = path.relative(normalizedRoot, candidate);
  const isOutside =
    relative.startsWith('..') || path.isAbsolute(relative);

  if (isOutside) {
    const error = new Error('Access denied: path is outside the allowed root directory.');
    error.statusCode = 403;
    throw error;
  }

  return candidate;
}

module.exports = {
  applyCorsHeaders,
  resolveSafePath,
};

  },
  "./src/filesystem": function(module, exports, require) {
const fs = require('fs');
const os = require('os');
const path = require('path');
const { getFileCategory, getMimeType } = require('./config');
const { resolveSafePath } = require('./security');

const fsp = fs.promises;

/**
 * Build a list of accessible quick-access folders within the allowed root.
 */
async function getQuickRoots(rootDir) {
  const home = os.homedir();
  const candidates = [
    { label: 'Root', path: rootDir, icon: '🏠' },
    { label: 'Desktop', path: path.join(home, 'Desktop'), icon: '🖥️' },
    { label: 'Documents', path: path.join(home, 'Documents'), icon: '📄' },
    { label: 'Downloads', path: path.join(home, 'Downloads'), icon: '⬇️' },
    { label: 'Pictures', path: path.join(home, 'Pictures'), icon: '🖼️' },
    { label: 'Music', path: path.join(home, 'Music'), icon: '🎵' },
    { label: 'Movies', path: path.join(home, 'Movies'), icon: '🎬' },
  ];

  const normalizedRoot = path.resolve(rootDir);
  const results = [];
  const seen = new Set();

  for (const item of candidates) {
    const resolved = path.resolve(item.path);
    if (seen.has(resolved)) continue;

    const rel = path.relative(normalizedRoot, resolved);
    if (rel.startsWith('..') || path.isAbsolute(rel)) continue;

    try {
      const stat = await fsp.stat(resolved);
      if (stat.isDirectory()) {
        seen.add(resolved);
        results.push({
          label: item.label,
          path: resolved,
          relativePath: rel || '.',
          icon: item.icon,
        });
      }
    } catch {
      // Skip folders that do not exist or are inaccessible.
    }
  }

  return results;
}

/**
 * Read a single directory entry's metadata safely.
 */
async function readEntryMetadata(dirPath, dirent, rootDir) {
  const fullPath = path.join(dirPath, dirent.name);
  let stat = null;
  let isDirectory = dirent.isDirectory();

  try {
    stat = await fsp.stat(fullPath);
    isDirectory = stat.isDirectory();
  } catch {
    // Broken symlink or restricted item; fall back to dirent info.
  }

  const relativePath = path.relative(rootDir, fullPath) || '.';
  const category = isDirectory ? 'folder' : getFileCategory(fullPath);

  return {
    name: dirent.name,
    path: fullPath,
    relativePath,
    isDirectory,
    category,
    mimeType: isDirectory ? 'inode/directory' : getMimeType(fullPath),
    size: stat && !isDirectory ? stat.size : 0,
    modifiedAt: stat ? stat.mtime.toISOString() : null,
    extension: isDirectory ? '' : path.extname(dirent.name).toLowerCase(),
  };
}

/**
 * List contents of a directory inside rootDir, returning breadcrumbs and sorted entries.
 */
async function browseDirectory(requestedPath, rootDir, options = {}) {
  const { showHidden = false } = options;
  const targetPath = resolveSafePath(requestedPath, rootDir);

  let stat;
  try {
    stat = await fsp.stat(targetPath);
  } catch (err) {
    const error = new Error(`Directory not found: ${targetPath}`);
    error.statusCode = err.code === 'EACCES' ? 403 : 404;
    throw error;
  }

  if (!stat.isDirectory()) {
    const error = new Error('Target path is not a directory.');
    error.statusCode = 400;
    throw error;
  }

  let dirents;
  try {
    dirents = await fsp.readdir(targetPath, { withFileTypes: true });
  } catch (err) {
    const error = new Error(`Permission denied reading directory: ${targetPath}`);
    error.statusCode = 403;
    throw error;
  }

  const visibleDirents = showHidden
    ? dirents
    : dirents.filter((d) => !d.name.startsWith('.'));

  const entries = await Promise.all(
    visibleDirents.map((dirent) => readEntryMetadata(targetPath, dirent, rootDir))
  );

  entries.sort((a, b) => {
    if (a.isDirectory !== b.isDirectory) {
      return a.isDirectory ? -1 : 1;
    }
    return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
  });

  const relativeCurrent = path.relative(rootDir, targetPath);
  const breadcrumbs = buildBreadcrumbs(rootDir, targetPath);
  const parentPath =
    path.resolve(targetPath) === path.resolve(rootDir)
      ? null
      : path.dirname(targetPath);

  return {
    rootDir,
    currentPath: targetPath,
    relativePath: relativeCurrent || '.',
    parentPath,
    breadcrumbs,
    totalItems: entries.length,
    entries,
  };
}

/**
 * Build clickable breadcrumb segments from rootDir down to targetPath.
 */
function buildBreadcrumbs(rootDir, targetPath) {
  const normalizedRoot = path.resolve(rootDir);
  const normalizedTarget = path.resolve(targetPath);
  const relative = path.relative(normalizedRoot, normalizedTarget);

  const crumbs = [
    {
      name: path.basename(normalizedRoot) || normalizedRoot,
      path: normalizedRoot,
      relativePath: '.',
    },
  ];

  if (!relative || relative === '.') {
    return crumbs;
  }

  const parts = relative.split(path.sep).filter(Boolean);
  let acc = normalizedRoot;
  for (const part of parts) {
    acc = path.join(acc, part);
    crumbs.push({
      name: part,
      path: acc,
      relativePath: path.relative(normalizedRoot, acc),
    });
  }

  return crumbs;
}

/**
 * Stream a file to the HTTP response with Range (206 Partial Content) support
 * for smooth video/audio seeking in Chrome.
 */
async function streamFileResponse(req, res, requestedPath, rootDir, download = false) {
  const filePath = resolveSafePath(requestedPath, rootDir);

  let stat;
  try {
    stat = await fsp.stat(filePath);
  } catch (err) {
    const error = new Error(`File not found: ${filePath}`);
    error.statusCode = err.code === 'EACCES' ? 403 : 404;
    throw error;
  }

  if (!stat.isFile()) {
    const error = new Error('Requested path is not a file.');
    error.statusCode = 400;
    throw error;
  }

  const mimeType = getMimeType(filePath);
  const fileName = path.basename(filePath);
  const encodedName = encodeURIComponent(fileName);
  const disposition = download ? 'attachment' : 'inline';

  res.setHeader('Content-Type', mimeType);
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader(
    'Content-Disposition',
    `${disposition}; filename*=UTF-8''${encodedName}`
  );

  const rangeHeader = req.headers.range;
  if (rangeHeader) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
    if (!match) {
      res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` });
      res.end();
      return;
    }

    const start = match[1] ? Number(match[1]) : 0;
    const end = match[2] ? Number(match[2]) : stat.size - 1;

    if (Number.isNaN(start) || Number.isNaN(end) || start > end || end >= stat.size) {
      res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` });
      res.end();
      return;
    }

    const chunkSize = end - start + 1;
    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${stat.size}`,
      'Content-Length': chunkSize,
    });
    fs.createReadStream(filePath, { start, end }).pipe(res);
    return;
  }

  res.writeHead(200, { 'Content-Length': stat.size });
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  fs.createReadStream(filePath).pipe(res);
}

module.exports = {
  getQuickRoots,
  browseDirectory,
  buildBreadcrumbs,
  streamFileResponse,
};

  },
  "./src/htmlGenerator": function(module, exports, require) {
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
    .card-actions { display: flex; gap: 6px; margin-top: auto; }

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
      </div>
    </header>

    <div class="layout">
      <aside>
        <div>
          <div class="aside-title">Quick Access</div>
          <div id="rootList" class="root-list"></div>
        </div>
        <div style="font-size:12px;color:var(--muted);line-height:1.5">
          <strong>Tip:</strong> Deploy this file on Vercel and point <em>Local API</em> to
          <code>http://127.0.0.1:3456</code> running on your machine, or open directly from localhost.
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
          <button id="copyCurrentPathBtn">📋 Copy Folder Path</button>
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
    const state = {
      apiBase: localStorage.getItem('lfs_api_base') || window.location.origin,
      currentPath: '',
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
      rootList: document.getElementById('rootList'),
      upBtn: document.getElementById('upBtn'),
      refreshBtn: document.getElementById('refreshBtn'),
      breadcrumbs: document.getElementById('breadcrumbs'),
      searchInput: document.getElementById('searchInput'),
      sortSelect: document.getElementById('sortSelect'),
      hiddenToggle: document.getElementById('hiddenToggle'),
      viewToggleBtn: document.getElementById('viewToggleBtn'),
      currentPathText: document.getElementById('currentPathText'),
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

    function formatSize(bytes) {
      if (!bytes) return '—';
      const units = ['B', 'KB', 'MB', 'GB', 'TB'];
      const i = Math.floor(Math.log(bytes) / Math.log(1024));
      return (bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1) + ' ' + units[i];
    }

    function getIcon(entry) {
      if (entry.isDirectory) return '📁';
      const map = { image: '🖼️', pdf: '📕', video: '🎬', audio: '🎵', text: '📄' };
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

    async function browse(relativePath) {
      try {
        const data = await apiFetch('/api/browse', {
          path: relativePath,
          hidden: state.showHidden ? '1' : '0',
        });
        state.currentPath = data.currentPath;
        state.parentPath = data.parentPath;
        state.entries = data.entries;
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

        if (!entry.isDirectory) {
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
        const copyBtn = document.createElement('button');
        copyBtn.textContent = '📋 Copy';
        copyBtn.onclick = (e) => { e.stopPropagation(); copyText(entry.path); };
        card.querySelector('.card-actions').appendChild(copyBtn);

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

      el.modalBody.innerHTML = '';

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

  },
  "./src/router": function(module, exports, require) {
const { IS_VERCEL, ROOT_DIR } = require('./config');
const { browseDirectory, getQuickRoots, streamFileResponse } = require('./filesystem');
const { generateHtml } = require('./htmlGenerator');
const { applyCorsHeaders } = require('./security');

/**
 * Send a JSON response with proper status code and headers.
 */
function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

/**
 * Route incoming HTTP requests for both local Node.js server and Vercel serverless.
 */
async function handleRequest(req, res, options = {}) {
  const rootDir = options.rootDir || ROOT_DIR;
  applyCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = parsedUrl.pathname;

  try {
    if (pathname === '/' || pathname === '/index.html') {
      const html = generateHtml();
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(req.method === 'HEAD' ? undefined : html);
      return;
    }

    if (pathname === '/api/health') {
      sendJson(res, 200, {
        ok: true,
        isVercel: IS_VERCEL,
        rootDir,
        timestamp: new Date().toISOString(),
      });
      return;
    }

    if (pathname === '/api/roots') {
      const roots = await getQuickRoots(rootDir);
      sendJson(res, 200, { rootDir, roots });
      return;
    }

    if (pathname === '/api/browse') {
      const reqPath = parsedUrl.searchParams.get('path') || '';
      const showHidden = parsedUrl.searchParams.get('hidden') === '1';
      const listing = await browseDirectory(reqPath, rootDir, { showHidden });
      sendJson(res, 200, listing);
      return;
    }

    if (pathname === '/api/file') {
      const reqPath = parsedUrl.searchParams.get('path');
      if (!reqPath) {
        sendJson(res, 400, { error: 'Missing required "path" query parameter.' });
        return;
      }
      const download = parsedUrl.searchParams.get('download') === '1';
      await streamFileResponse(req, res, reqPath, rootDir, download);
      return;
    }

    sendJson(res, 404, { error: 'Route not found' });
  } catch (err) {
    const status = err.statusCode || 500;
    sendJson(res, status, { error: err.message || 'Internal server error' });
  }
}

module.exports = {
  handleRequest,
  sendJson,
};

  }
};

const __cache = {};
function localRequire(id) {
  const normalized = id.startsWith('./') && !id.startsWith('./src/')
    ? './src/' + id.slice(2)
    : id;
  if (__cache[normalized]) return __cache[normalized].exports;
  if (!__modules[normalized]) return require(id);
  const mod = { exports: {} };
  __cache[normalized] = mod;
  __modules[normalized](mod, mod.exports, localRequire);
  return mod.exports;
}

const http = require('http');
const { DEFAULT_HOST, DEFAULT_PORT, ROOT_DIR } = localRequire('./src/config');
const { handleRequest } = localRequire('./src/router');

/**
 * Start the local HTTP server when executed directly (`node server.js`).
 */
function startServer(port = DEFAULT_PORT, host = DEFAULT_HOST, rootDir = ROOT_DIR) {
  const server = http.createServer((req, res) => {
    handleRequest(req, res, { rootDir });
  });

  server.listen(port, host, () => {
    console.log(`Local File Manager running at http://${host}:${port}`);
    console.log(`Serving root directory: ${rootDir}`);
  });

  return server;
}

if (require.main === module) {
  startServer();
}

/**
 * Export Vercel-compatible request handler as default export.
 */
module.exports = (req, res) => handleRequest(req, res);
module.exports.startServer = startServer;
module.exports.handleRequest = handleRequest;

