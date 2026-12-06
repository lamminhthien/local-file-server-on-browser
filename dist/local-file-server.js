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
  '.log': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.yml': 'text/yaml; charset=utf-8',
  '.yaml': 'text/yaml; charset=utf-8',

  // Tabular (CSV / TSV)
  '.csv': 'text/csv; charset=utf-8',
  '.tsv': 'text/tab-separated-values; charset=utf-8',

  // Office Documents
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xls': 'application/vnd.ms-excel',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.xlsm': 'application/vnd.ms-excel.sheet.macroEnabled.12',
  '.ppt': 'application/vnd.ms-powerpoint',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
};

const EXTENSION_CATEGORIES = {
  image: new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.bmp', '.ico', '.avif']),
  pdf: new Set(['.pdf']),
  video: new Set(['.mp4', '.webm', '.ogg', '.mov', '.mkv', '.m4v']),
  audio: new Set(['.mp3', '.wav', '.m4a', '.flac', '.aac', '.opus']),
  csv: new Set(['.csv', '.tsv']),
  word: new Set(['.doc', '.docx']),
  excel: new Set(['.xls', '.xlsx', '.xlsm']),
  powerpoint: new Set(['.ppt', '.pptx']),
  text: new Set(['.txt', '.md', '.json', '.js', '.ts', '.css', '.html', '.log', '.xml', '.yml', '.yaml']),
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
  res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, POST, OPTIONS');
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
const { spawn } = require('child_process');
const { IS_VERCEL, getFileCategory, getMimeType } = require('./config');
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

/**
 * Spawn a detached process and resolve once it starts, or reject on error.
 */
function spawnDetached(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
    });
    child.once('error', reject);
    child.once('spawn', () => {
      child.unref();
      resolve();
    });
  });
}

/**
 * Launch Visual Studio Code for the given folder path.
 */
async function launchVsCode(targetPath) {
  if (process.platform === 'darwin') {
    try {
      await spawnDetached('code', [targetPath]);
      return;
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
      await spawnDetached('open', ['-a', 'Visual Studio Code', targetPath]);
      return;
    }
  }

  const command = process.platform === 'win32' ? 'code.cmd' : 'code';
  try {
    await spawnDetached(command, [targetPath]);
  } catch (err) {
    if (err.code === 'ENOENT') {
      const error = new Error('Visual Studio Code CLI ("code") was not found in PATH.');
      error.statusCode = 500;
      throw error;
    }
    throw err;
  }
}

/**
 * Validate a folder inside rootDir and open it in Visual Studio Code.
 */
async function openFolderInVsCode(requestedPath, rootDir, options = {}) {
  if (IS_VERCEL) {
    const error = new Error('Opening Visual Studio Code is only supported on a local server.');
    error.statusCode = 400;
    throw error;
  }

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

  const launcher = options.launchVsCode || launchVsCode;
  await launcher(targetPath);
  return targetPath;
}

module.exports = {
  getQuickRoots,
  browseDirectory,
  buildBreadcrumbs,
  streamFileResponse,
  openFolderInVsCode,
};

  },
  "./src/viewerUtils": function(module, exports, require) {
/**
 * Utilities for rendering CSV tables and Office documents (Word, Excel, PowerPoint)
 * directly in the browser without external dependencies.
 */

/**
 * Escape HTML special characters to prevent XSS when inserting text into markup.
 */
function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Detect the most likely CSV delimiter from the first non-empty line.
 */
function detectCsvDelimiter(text) {
  const clean = String(text || '').replace(/^\uFEFF/, '');
  const firstLine = clean.split(/\r?\n/).find((line) => line.trim().length > 0) || '';
  const candidates = [',', ';', '\t', '|'];
  let best = ',';
  let bestCount = 0;

  for (const delim of candidates) {
    let count = 0;
    let inQuotes = false;
    for (let i = 0; i < firstLine.length; i += 1) {
      const ch = firstLine[i];
      if (ch === '"') {
        if (inQuotes && firstLine[i + 1] === '"') {
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (!inQuotes && ch === delim) {
        count += 1;
      }
    }
    if (count > bestCount) {
      bestCount = count;
      best = delim;
    }
  }
  return best;
}

/**
 * Parse CSV/TSV text into a 2D array of strings, handling quoted fields and escaped quotes.
 */
function parseCsv(text, delimiter) {
  const clean = String(text || '').replace(/^\uFEFF/, '');
  const delim = delimiter || detectCsvDelimiter(clean);
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delim) {
      row.push(field);
      field = '';
    } else if (ch === '\r') {
      if (clean[i + 1] === '\n') i += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  // Remove trailing completely empty row if present
  while (rows.length > 1 && rows[rows.length - 1].length === 1 && rows[rows.length - 1][0] === '') {
    rows.pop();
  }

  return { delimiter: delim, rows };
}

/**
 * Convert an Excel column reference (e.g. "A", "Z", "AA12") into a zero-based column index.
 */
function columnRefToIndex(ref) {
  const letters = String(ref || '').replace(/[^A-Za-z]/g, '').toUpperCase();
  let index = 0;
  for (let i = 0; i < letters.length; i += 1) {
    index = index * 26 + (letters.charCodeAt(i) - 64);
  }
  return Math.max(0, index - 1);
}

/**
 * Convert a zero-based column index into an Excel column letter (0 -> "A", 26 -> "AA").
 */
function indexToColumnRef(index) {
  let n = Number(index) + 1;
  let result = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    result = String.fromCharCode(65 + rem) + result;
    n = Math.floor((n - 1) / 26);
  }
  return result || 'A';
}

/**
 * Return CSS styles for CSV table viewer and Office document viewers.
 */
function renderViewerStyles() {
  return `
    .viewer-shell {
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      background: var(--bg);
      color: var(--text);
      overflow: hidden;
    }
    .viewer-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 8px 14px;
      background: var(--panel-2);
      border-bottom: 1px solid var(--border);
      flex-wrap: wrap;
    }
    .viewer-toolbar-group {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .viewer-badge {
      font-size: 12px;
      color: var(--muted);
      background: var(--bg);
      border: 1px solid var(--border);
      padding: 4px 10px;
      border-radius: 999px;
    }
    .viewer-search {
      background: var(--bg);
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 5px 10px;
      font-size: 12px;
      width: 200px;
    }
    .viewer-tab {
      padding: 5px 11px;
      font-size: 12px;
      border-radius: 8px;
      background: var(--bg);
      border: 1px solid var(--border);
      color: var(--muted);
    }
    .viewer-tab.active {
      background: var(--accent);
      color: #082f49;
      border-color: var(--accent);
      font-weight: 600;
    }
    .viewer-scroll {
      flex: 1;
      overflow: auto;
      padding: 0;
    }
    .data-table {
      width: max-content;
      min-width: 100%;
      border-collapse: collapse;
      font-size: 13px;
    }
    .data-table th, .data-table td {
      border: 1px solid var(--border);
      padding: 6px 10px;
      text-align: left;
      max-width: 360px;
      white-space: pre-wrap;
      word-break: break-word;
      vertical-align: top;
    }
    .data-table th {
      background: var(--panel);
      color: var(--text);
      font-weight: 600;
      position: sticky;
      top: 0;
      z-index: 2;
    }
    .data-table th.row-num, .data-table td.row-num {
      background: var(--panel-2);
      color: var(--muted);
      text-align: right;
      width: 48px;
      min-width: 48px;
      user-select: none;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 11px;
    }
    .data-table tr:nth-child(even) td:not(.row-num) {
      background: rgba(30, 41, 59, 0.4);
    }
    .office-doc-scroll {
      flex: 1;
      overflow: auto;
      padding: 24px 16px;
      background: #0b1220;
    }
    .office-doc-paper {
      max-width: 820px;
      margin: 0 auto;
      background: #ffffff;
      color: #0f172a;
      border-radius: 10px;
      padding: 32px 40px;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.35);
      line-height: 1.65;
      font-size: 15px;
    }
    .office-doc-paper h1, .office-doc-paper h2, .office-doc-paper h3,
    .office-doc-paper h4, .office-doc-paper h5, .office-doc-paper h6 {
      color: #0f172a;
      margin: 18px 0 8px;
      line-height: 1.3;
    }
    .office-doc-paper p { margin: 0 0 10px; }
    .office-doc-paper ul { margin: 4px 0 12px 22px; padding: 0; }
    .office-doc-paper table {
      width: 100%;
      border-collapse: collapse;
      margin: 14px 0;
      font-size: 13px;
    }
    .office-doc-paper th, .office-doc-paper td {
      border: 1px solid #cbd5e1;
      padding: 6px 10px;
      color: #0f172a;
      background: #fff;
      position: static;
    }
    .office-doc-paper img {
      max-width: 100%;
      height: auto;
      border-radius: 6px;
      margin: 8px 0;
    }
    .ppt-deck {
      flex: 1;
      overflow: auto;
      padding: 20px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 20px;
      background: #0b1220;
    }
    .ppt-slide {
      width: min(860px, 100%);
      min-height: 360px;
      background: linear-gradient(160deg, #1e293b 0%, #0f172a 100%);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 28px 34px;
      box-shadow: 0 12px 28px rgba(0, 0, 0, 0.35);
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .ppt-slide-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1px solid var(--border);
      padding-bottom: 8px;
      font-size: 12px;
      color: var(--muted);
    }
    .ppt-slide-title {
      font-size: 22px;
      font-weight: 700;
      color: var(--accent);
      margin: 4px 0 6px;
    }
    .ppt-slide-body p {
      margin: 0 0 8px;
      font-size: 15px;
      line-height: 1.55;
      color: var(--text);
    }
    .ppt-slide-notes {
      margin-top: auto;
      padding-top: 10px;
      border-top: 1px dashed var(--border);
      font-size: 12px;
      color: var(--muted);
    }
    .office-fallback {
      text-align: center;
      max-width: 480px;
      padding: 32px;
      background: var(--panel);
      border: 1px solid var(--border);
      border-radius: 12px;
      line-height: 1.6;
    }
  `;
}

/**
 * Render client-side JavaScript functions for CSV table and Office (Word, Excel, PowerPoint) previews.
 */
function renderViewerClientScript() {
  return `
    ${escapeHtml.toString()}
    ${detectCsvDelimiter.toString()}
    ${parseCsv.toString()}
    ${columnRefToIndex.toString()}
    ${indexToColumnRef.toString()}

    function getXmlLocalName(node) {
      return node ? (node.localName || (node.nodeName || '').split(':').pop()) : '';
    }

    function findChildElements(parent, localName) {
      const out = [];
      if (!parent || !parent.childNodes) return out;
      for (let i = 0; i < parent.childNodes.length; i += 1) {
        const child = parent.childNodes[i];
        if (child.nodeType === 1 && getXmlLocalName(child) === localName) {
          out.push(child);
        }
      }
      return out;
    }

    function findDescendantElements(parent, localName) {
      const out = [];
      if (!parent) return out;
      const walk = (node) => {
        if (!node || !node.childNodes) return;
        for (let i = 0; i < node.childNodes.length; i += 1) {
          const child = node.childNodes[i];
          if (child.nodeType === 1) {
            if (getXmlLocalName(child) === localName) out.push(child);
            walk(child);
          }
        }
      };
      walk(parent);
      return out;
    }

    function getXmlAttr(node, name) {
      if (!node || !node.attributes) return '';
      for (let i = 0; i < node.attributes.length; i += 1) {
        const attr = node.attributes[i];
        if (attr.localName === name || attr.name === name || attr.name.endsWith(':' + name)) {
          return attr.value;
        }
      }
      return '';
    }

    function parseXmlString(xmlText) {
      return new DOMParser().parseFromString(xmlText, 'application/xml');
    }

    function cleanupViewerResources(container) {
      if (container && Array.isArray(container._objectUrls)) {
        container._objectUrls.forEach((url) => URL.revokeObjectURL(url));
        container._objectUrls = [];
      }
    }

    async function unzipOpenXml(arrayBuffer) {
      const bytes = new Uint8Array(arrayBuffer);
      const view = new DataView(arrayBuffer);
      const decoder = new TextDecoder('utf-8');

      let eocdOffset = -1;
      const minOffset = Math.max(0, bytes.length - 65557);
      for (let i = bytes.length - 22; i >= minOffset; i -= 1) {
        if (view.getUint32(i, true) === 0x06054b50) {
          eocdOffset = i;
          break;
        }
      }
      if (eocdOffset < 0) {
        throw new Error('Invalid or corrupted Office OpenXML (.docx/.xlsx/.pptx) archive.');
      }

      const totalEntries = view.getUint16(eocdOffset + 10, true);
      let cdOffset = view.getUint32(eocdOffset + 16, true);
      const files = new Map();

      for (let idx = 0; idx < totalEntries; idx += 1) {
        if (cdOffset + 46 > bytes.length || view.getUint32(cdOffset, true) !== 0x02014b50) {
          break;
        }
        const method = view.getUint16(cdOffset + 10, true);
        const compressedSize = view.getUint32(cdOffset + 20, true);
        const fileNameLen = view.getUint16(cdOffset + 28, true);
        const extraLen = view.getUint16(cdOffset + 30, true);
        const commentLen = view.getUint16(cdOffset + 32, true);
        const localOffset = view.getUint32(cdOffset + 42, true);
        const fileName = decoder.decode(bytes.subarray(cdOffset + 46, cdOffset + 46 + fileNameLen));
        cdOffset += 46 + fileNameLen + extraLen + commentLen;

        if (fileName.endsWith('/')) continue;
        if (localOffset + 30 > bytes.length || view.getUint32(localOffset, true) !== 0x04034b50) continue;

        const localNameLen = view.getUint16(localOffset + 26, true);
        const localExtraLen = view.getUint16(localOffset + 28, true);
        const dataStart = localOffset + 30 + localNameLen + localExtraLen;
        const compressed = bytes.subarray(dataStart, dataStart + compressedSize);

        if (method === 0) {
          files.set(fileName, compressed);
        } else if (method === 8) {
          if (typeof DecompressionStream === 'undefined') {
            throw new Error('Your browser does not support DecompressionStream for Office previews.');
          }
          const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
          const decompressed = await new Response(stream).arrayBuffer();
          files.set(fileName, new Uint8Array(decompressed));
        }
      }

      return files;
    }

    function readZipText(files, path) {
      const data = files.get(path);
      return data ? new TextDecoder('utf-8').decode(data) : null;
    }

    function resolveZipTarget(baseDir, target) {
      const clean = String(target || '').replace(/^\\/+/, '');
      if (clean.startsWith('xl/') || clean.startsWith('word/') || clean.startsWith('ppt/')) {
        return clean;
      }
      return baseDir + clean;
    }

    function buildTableElement(rows, options = {}) {
      const { firstRowAsHeader = true, searchQuery = '', maxRows = 2000 } = options;
      const q = searchQuery.trim().toLowerCase();

      const headerRow = firstRowAsHeader && rows.length ? rows[0] : [];
      const dataRows = firstRowAsHeader ? rows.slice(1) : rows;
      const filteredRows = q
        ? dataRows.filter((r) => r.some((cell) => String(cell).toLowerCase().includes(q)))
        : dataRows;

      let colCount = headerRow.length;
      filteredRows.slice(0, maxRows).forEach((r) => {
        if (r.length > colCount) colCount = r.length;
      });
      if (colCount === 0) colCount = 1;

      const table = document.createElement('table');
      table.className = 'data-table';

      const thead = document.createElement('thead');
      const headTr = document.createElement('tr');
      const numTh = document.createElement('th');
      numTh.className = 'row-num';
      numTh.textContent = '#';
      headTr.appendChild(numTh);

      for (let c = 0; c < colCount; c += 1) {
        const th = document.createElement('th');
        th.textContent = firstRowAsHeader
          ? (headerRow[c] !== undefined && headerRow[c] !== '' ? headerRow[c] : indexToColumnRef(c))
          : indexToColumnRef(c);
        headTr.appendChild(th);
      }
      thead.appendChild(headTr);
      table.appendChild(thead);

      const tbody = document.createElement('tbody');
      const visibleRows = filteredRows.slice(0, maxRows);
      visibleRows.forEach((r, idx) => {
        const tr = document.createElement('tr');
        const numTd = document.createElement('td');
        numTd.className = 'row-num';
        numTd.textContent = String(idx + 1);
        tr.appendChild(numTd);

        for (let c = 0; c < colCount; c += 1) {
          const td = document.createElement('td');
          td.textContent = r[c] != null ? String(r[c]) : '';
          tr.appendChild(td);
        }
        tbody.appendChild(tr);
      });
      table.appendChild(tbody);

      return { table, totalRows: filteredRows.length, renderedRows: visibleRows.length, colCount };
    }

    function renderCsvViewer(container, text, entry) {
      const forcedDelimiter = entry.extension === '.tsv' ? '\\t' : undefined;
      const parsed = parseCsv(text, forcedDelimiter);
      let mode = 'table';
      let searchQuery = '';
      let maxRows = 2000;

      const shell = document.createElement('div');
      shell.className = 'viewer-shell';

      const toolbar = document.createElement('div');
      toolbar.className = 'viewer-toolbar';

      const leftGroup = document.createElement('div');
      leftGroup.className = 'viewer-toolbar-group';

      const tableBtn = document.createElement('button');
      tableBtn.className = 'viewer-tab active';
      tableBtn.textContent = '📊 Table View';

      const rawBtn = document.createElement('button');
      rawBtn.className = 'viewer-tab';
      rawBtn.textContent = '📝 Raw Text';

      const searchInput = document.createElement('input');
      searchInput.type = 'search';
      searchInput.className = 'viewer-search';
      searchInput.placeholder = 'Filter table rows...';

      leftGroup.appendChild(tableBtn);
      leftGroup.appendChild(rawBtn);
      leftGroup.appendChild(searchInput);

      const rightGroup = document.createElement('div');
      rightGroup.className = 'viewer-toolbar-group';
      const statsBadge = document.createElement('span');
      statsBadge.className = 'viewer-badge';
      const delimLabel = parsed.delimiter === '\\t' ? 'Tab' : parsed.delimiter;
      const maxCols = parsed.rows.reduce((m, r) => Math.max(m, r.length), 0);
      statsBadge.textContent = parsed.rows.length + ' rows × ' + maxCols + ' cols (delim: ' + delimLabel + ')';
      rightGroup.appendChild(statsBadge);

      toolbar.appendChild(leftGroup);
      toolbar.appendChild(rightGroup);

      const scrollArea = document.createElement('div');
      scrollArea.className = 'viewer-scroll';

      function updateBody() {
        scrollArea.innerHTML = '';
        tableBtn.classList.toggle('active', mode === 'table');
        rawBtn.classList.toggle('active', mode === 'raw');
        searchInput.style.display = mode === 'table' ? '' : 'none';

        if (mode === 'raw') {
          const pre = document.createElement('pre');
          pre.textContent = text;
          scrollArea.appendChild(pre);
          return;
        }

        if (!parsed.rows.length) {
          scrollArea.innerHTML = '<div class="empty">Empty CSV file.</div>';
          return;
        }

        const result = buildTableElement(parsed.rows, {
          firstRowAsHeader: true,
          searchQuery,
          maxRows,
        });
        scrollArea.appendChild(result.table);

        if (result.totalRows > result.renderedRows) {
          const moreBar = document.createElement('div');
          moreBar.style.cssText = 'padding:12px;text-align:center;';
          const moreBtn = document.createElement('button');
          moreBtn.textContent = 'Showing ' + result.renderedRows + ' of ' + result.totalRows + ' rows — Load all';
          moreBtn.onclick = () => {
            maxRows = result.totalRows;
            updateBody();
          };
          moreBar.appendChild(moreBtn);
          scrollArea.appendChild(moreBar);
        }
      }

      tableBtn.onclick = () => { mode = 'table'; updateBody(); };
      rawBtn.onclick = () => { mode = 'raw'; updateBody(); };
      searchInput.oninput = (e) => { searchQuery = e.target.value; updateBody(); };

      shell.appendChild(toolbar);
      shell.appendChild(scrollArea);
      container.innerHTML = '';
      container.appendChild(shell);
      updateBody();
    }

    function renderUnsupportedOfficeNotice(container, entry, downloadUrl, detail) {
      container.innerHTML =
        '<div class="office-fallback">' +
          '<div style="font-size:36px;margin-bottom:8px">📄</div>' +
          '<h3 style="margin:0 0 8px">' + escapeHtml(entry.name) + '</h3>' +
          '<p style="color:var(--muted);margin:0 0 16px">' + escapeHtml(detail) + '</p>' +
          '<button id="fallbackDownloadBtn" class="primary">⬇ Download File</button>' +
        '</div>';
      const btn = container.querySelector('#fallbackDownloadBtn');
      if (btn) btn.onclick = () => window.open(downloadUrl, '_blank');
    }

    async function renderExcelViewer(container, arrayBuffer, entry, downloadUrl) {
      if (entry.extension === '.xls') {
        renderUnsupportedOfficeNotice(
          container,
          entry,
          downloadUrl,
          'Legacy binary .xls files cannot be parsed directly in the browser. Convert to .xlsx or download to open locally.'
        );
        return;
      }

      const files = await unzipOpenXml(arrayBuffer);
      const sharedStrings = [];
      const ssXmlText = readZipText(files, 'xl/sharedStrings.xml');
      if (ssXmlText) {
        const ssDoc = parseXmlString(ssXmlText);
        findDescendantElements(ssDoc.documentElement, 'si').forEach((si) => {
          const texts = findDescendantElements(si, 't').map((t) => t.textContent || '');
          sharedStrings.push(texts.join(''));
        });
      }

      const relMap = new Map();
      const relsText = readZipText(files, 'xl/_rels/workbook.xml.rels');
      if (relsText) {
        const relsDoc = parseXmlString(relsText);
        findDescendantElements(relsDoc.documentElement, 'Relationship').forEach((rel) => {
          relMap.set(getXmlAttr(rel, 'Id'), resolveZipTarget('xl/', getXmlAttr(rel, 'Target')));
        });
      }

      const sheets = [];
      const wbText = readZipText(files, 'xl/workbook.xml');
      if (wbText) {
        const wbDoc = parseXmlString(wbText);
        findDescendantElements(wbDoc.documentElement, 'sheet').forEach((sh, idx) => {
          const name = getXmlAttr(sh, 'name') || ('Sheet ' + (idx + 1));
          const rId = getXmlAttr(sh, 'id');
          const target = relMap.get(rId) || ('xl/worksheets/sheet' + (idx + 1) + '.xml');
          sheets.push({ name, target });
        });
      }

      if (!sheets.length) {
        Array.from(files.keys())
          .filter((k) => /^xl\\/worksheets\\/sheet\\d+\\.xml$/i.test(k))
          .sort()
          .forEach((target, idx) => sheets.push({ name: 'Sheet ' + (idx + 1), target }));
      }

      function parseSheetRows(sheetPath) {
        const xmlText = readZipText(files, sheetPath);
        if (!xmlText) return [];
        const doc = parseXmlString(xmlText);
        const rows = [];

        findDescendantElements(doc.documentElement, 'row').forEach((rowEl) => {
          const rAttr = Number(getXmlAttr(rowEl, 'r'));
          const rowIndex = rAttr > 0 ? rAttr - 1 : rows.length;
          while (rows.length <= rowIndex) rows.push([]);
          const rowArr = rows[rowIndex];

          findChildElements(rowEl, 'c').forEach((cellEl) => {
            const ref = getXmlAttr(cellEl, 'r');
            const colIndex = ref ? columnRefToIndex(ref) : rowArr.length;
            if (colIndex > 300) return;

            const type = getXmlAttr(cellEl, 't');
            let value = '';
            if (type === 'inlineStr') {
              value = findDescendantElements(cellEl, 't').map((t) => t.textContent || '').join('');
            } else {
              const vEl = findChildElements(cellEl, 'v')[0];
              const rawVal = vEl ? (vEl.textContent || '') : '';
              if (type === 's') {
                value = sharedStrings[Number(rawVal)] !== undefined ? sharedStrings[Number(rawVal)] : rawVal;
              } else if (type === 'b') {
                value = rawVal === '1' ? 'TRUE' : 'FALSE';
              } else {
                value = rawVal;
              }
            }
            rowArr[colIndex] = value;
          });
        });

        return rows;
      }

      let activeSheetIdx = 0;
      let searchQuery = '';

      const shell = document.createElement('div');
      shell.className = 'viewer-shell';

      const toolbar = document.createElement('div');
      toolbar.className = 'viewer-toolbar';

      const tabsGroup = document.createElement('div');
      tabsGroup.className = 'viewer-toolbar-group';

      const rightGroup = document.createElement('div');
      rightGroup.className = 'viewer-toolbar-group';

      const searchInput = document.createElement('input');
      searchInput.type = 'search';
      searchInput.className = 'viewer-search';
      searchInput.placeholder = 'Filter rows...';

      const statsBadge = document.createElement('span');
      statsBadge.className = 'viewer-badge';

      rightGroup.appendChild(searchInput);
      rightGroup.appendChild(statsBadge);
      toolbar.appendChild(tabsGroup);
      toolbar.appendChild(rightGroup);

      const scrollArea = document.createElement('div');
      scrollArea.className = 'viewer-scroll';

      function renderActiveSheet() {
        tabsGroup.innerHTML = '';
        sheets.forEach((sh, idx) => {
          const btn = document.createElement('button');
          btn.className = 'viewer-tab' + (idx === activeSheetIdx ? ' active' : '');
          btn.textContent = sh.name;
          btn.onclick = () => {
            activeSheetIdx = idx;
            renderActiveSheet();
          };
          tabsGroup.appendChild(btn);
        });

        const currentSheet = sheets[activeSheetIdx];
        const rows = currentSheet ? parseSheetRows(currentSheet.target) : [];
        scrollArea.innerHTML = '';

        if (!rows.length) {
          statsBadge.textContent = '0 rows';
          scrollArea.innerHTML = '<div class="empty">Empty worksheet.</div>';
          return;
        }

        const result = buildTableElement(rows, {
          firstRowAsHeader: false,
          searchQuery,
          maxRows: 2000,
        });
        statsBadge.textContent = result.totalRows + ' rows × ' + result.colCount + ' cols';
        scrollArea.appendChild(result.table);
      }

      searchInput.oninput = (e) => {
        searchQuery = e.target.value;
        renderActiveSheet();
      };

      shell.appendChild(toolbar);
      shell.appendChild(scrollArea);
      container.innerHTML = '';
      container.appendChild(shell);
      renderActiveSheet();
    }

    async function renderWordViewer(container, arrayBuffer, entry, downloadUrl) {
      if (entry.extension === '.doc') {
        renderUnsupportedOfficeNotice(
          container,
          entry,
          downloadUrl,
          'Legacy binary .doc files cannot be parsed directly in the browser. Convert to .docx or download to open locally.'
        );
        return;
      }

      const files = await unzipOpenXml(arrayBuffer);
      const docXml = readZipText(files, 'word/document.xml');
      if (!docXml) {
        throw new Error('Could not find word/document.xml inside this .docx file.');
      }

      const mediaUrls = new Map();
      const objectUrls = [];
      const relsXml = readZipText(files, 'word/_rels/document.xml.rels');
      if (relsXml) {
        const relsDoc = parseXmlString(relsXml);
        findDescendantElements(relsDoc.documentElement, 'Relationship').forEach((rel) => {
          const rId = getXmlAttr(rel, 'Id');
          const target = resolveZipTarget('word/', getXmlAttr(rel, 'Target'));
          const bytes = files.get(target);
          if (bytes) {
            const url = URL.createObjectURL(new Blob([bytes]));
            mediaUrls.set(rId, url);
            objectUrls.push(url);
          }
        });
      }
      container._objectUrls = objectUrls;

      const doc = parseXmlString(docXml);
      const body = findDescendantElements(doc.documentElement, 'body')[0];

      function renderParagraph(pEl) {
        const pPr = findChildElements(pEl, 'pPr')[0];
        const styleEl = pPr ? findChildElements(pPr, 'pStyle')[0] : null;
        const styleVal = styleEl ? getXmlAttr(styleEl, 'val') : '';
        const isList = Boolean(pPr && findChildElements(pPr, 'numPr').length);

        let tag = 'p';
        if (/^Heading([1-6])$/i.test(styleVal)) {
          tag = 'h' + RegExp.$1;
        } else if (/^Title$/i.test(styleVal)) {
          tag = 'h1';
        } else if (/^Subtitle$/i.test(styleVal)) {
          tag = 'h2';
        }

        const el = document.createElement(isList ? 'li' : tag);
        const runs = [];
        for (let i = 0; i < pEl.childNodes.length; i += 1) {
          const child = pEl.childNodes[i];
          if (child.nodeType !== 1) continue;
          const lname = getXmlLocalName(child);
          if (lname === 'r') runs.push(child);
          else if (lname === 'hyperlink') {
            findChildElements(child, 'r').forEach((r) => runs.push(r));
          }
        }

        runs.forEach((rEl) => {
          const rPr = findChildElements(rEl, 'rPr')[0];
          const isBold = Boolean(rPr && findChildElements(rPr, 'b').length);
          const isItalic = Boolean(rPr && findChildElements(rPr, 'i').length);
          const isUnderline = Boolean(rPr && findChildElements(rPr, 'u').length);
          const isStrike = Boolean(rPr && findChildElements(rPr, 'strike').length);

          findDescendantElements(rEl, 'blip').forEach((blip) => {
            const embedId = getXmlAttr(blip, 'embed');
            if (embedId && mediaUrls.has(embedId)) {
              const img = document.createElement('img');
              img.src = mediaUrls.get(embedId);
              el.appendChild(img);
            }
          });

          for (let j = 0; j < rEl.childNodes.length; j += 1) {
            const node = rEl.childNodes[j];
            if (node.nodeType !== 1) continue;
            const nName = getXmlLocalName(node);
            if (nName === 't') {
              let span = document.createTextNode(node.textContent || '');
              if (isBold || isItalic || isUnderline || isStrike) {
                const wrapper = document.createElement('span');
                if (isBold) wrapper.style.fontWeight = '700';
                if (isItalic) wrapper.style.fontStyle = 'italic';
                const dec = [];
                if (isUnderline) dec.push('underline');
                if (isStrike) dec.push('line-through');
                if (dec.length) wrapper.style.textDecoration = dec.join(' ');
                wrapper.appendChild(span);
                span = wrapper;
              }
              el.appendChild(span);
            } else if (nName === 'br') {
              el.appendChild(document.createElement('br'));
            } else if (nName === 'tab') {
              el.appendChild(document.createTextNode('    '));
            }
          }
        });

        if (!el.childNodes.length) {
          el.innerHTML = '&nbsp;';
        }
        return { el, isList };
      }

      function renderWordTable(tblEl) {
        const table = document.createElement('table');
        findChildElements(tblEl, 'tr').forEach((trEl) => {
          const tr = document.createElement('tr');
          findChildElements(trEl, 'tc').forEach((tcEl) => {
            const td = document.createElement('td');
            findChildElements(tcEl, 'p').forEach((pEl) => {
              td.appendChild(renderParagraph(pEl).el);
            });
            tr.appendChild(td);
          });
          table.appendChild(tr);
        });
        return table;
      }

      const scroll = document.createElement('div');
      scroll.className = 'office-doc-scroll';
      const paper = document.createElement('div');
      paper.className = 'office-doc-paper';

      if (body) {
        let currentUl = null;
        for (let i = 0; i < body.childNodes.length; i += 1) {
          const child = body.childNodes[i];
          if (child.nodeType !== 1) continue;
          const lname = getXmlLocalName(child);
          if (lname === 'p') {
            const { el, isList } = renderParagraph(child);
            if (isList) {
              if (!currentUl) {
                currentUl = document.createElement('ul');
                paper.appendChild(currentUl);
              }
              currentUl.appendChild(el);
            } else {
              currentUl = null;
              paper.appendChild(el);
            }
          } else if (lname === 'tbl') {
            currentUl = null;
            paper.appendChild(renderWordTable(child));
          }
        }
      }

      if (!paper.childNodes.length) {
        paper.innerHTML = '<p style="color:#64748b">No readable text content found in this document.</p>';
      }

      scroll.appendChild(paper);
      container.innerHTML = '';
      container.appendChild(scroll);
    }

    async function renderPowerPointViewer(container, arrayBuffer, entry, downloadUrl) {
      if (entry.extension === '.ppt') {
        renderUnsupportedOfficeNotice(
          container,
          entry,
          downloadUrl,
          'Legacy binary .ppt files cannot be parsed directly in the browser. Convert to .pptx or download to open locally.'
        );
        return;
      }

      const files = await unzipOpenXml(arrayBuffer);
      const slidePaths = Array.from(files.keys())
        .filter((k) => /^ppt\\/slides\\/slide\\d+\\.xml$/i.test(k))
        .sort((a, b) => {
          const na = Number((a.match(/slide(\\d+)\\.xml$/i) || [0, 0])[1]);
          const nb = Number((b.match(/slide(\\d+)\\.xml$/i) || [0, 0])[1]);
          return na - nb;
        });

      if (!slidePaths.length) {
        throw new Error('No slides found in this .pptx presentation.');
      }

      const shell = document.createElement('div');
      shell.className = 'viewer-shell';

      const toolbar = document.createElement('div');
      toolbar.className = 'viewer-toolbar';
      toolbar.innerHTML =
        '<div class="viewer-toolbar-group">' +
          '<span class="viewer-badge">📽️ ' + slidePaths.length + ' slides</span>' +
        '</div>' +
        '<div class="viewer-toolbar-group">' +
          '<span style="font-size:12px;color:var(--muted)">Scroll to view all slides</span>' +
        '</div>';

      const deck = document.createElement('div');
      deck.className = 'ppt-deck';

      slidePaths.forEach((slidePath, idx) => {
        const xmlText = readZipText(files, slidePath);
        if (!xmlText) return;
        const doc = parseXmlString(xmlText);

        const card = document.createElement('div');
        card.className = 'ppt-slide';

        const header = document.createElement('div');
        header.className = 'ppt-slide-header';
        header.innerHTML = '<span>Slide ' + (idx + 1) + ' / ' + slidePaths.length + '</span>';
        card.appendChild(header);

        let slideTitle = '';
        const bodyParagraphs = [];

        findDescendantElements(doc.documentElement, 'sp').forEach((sp) => {
          const ph = findDescendantElements(sp, 'ph')[0];
          const phType = ph ? getXmlAttr(ph, 'type') : '';
          const isTitle = phType === 'title' || phType === 'ctrTitle';

          const paras = findDescendantElements(sp, 'p')
            .map((p) => findDescendantElements(p, 't').map((t) => t.textContent || '').join('').trim())
            .filter(Boolean);

          if (isTitle && !slideTitle && paras.length) {
            slideTitle = paras.join(' ');
          } else {
            paras.forEach((line) => bodyParagraphs.push(line));
          }
        });

        if (slideTitle) {
          const titleEl = document.createElement('div');
          titleEl.className = 'ppt-slide-title';
          titleEl.textContent = slideTitle;
          card.appendChild(titleEl);
        }

        const bodyEl = document.createElement('div');
        bodyEl.className = 'ppt-slide-body';
        bodyParagraphs.forEach((line) => {
          const p = document.createElement('p');
          p.textContent = '• ' + line;
          bodyEl.appendChild(p);
        });

        findDescendantElements(doc.documentElement, 'tbl').forEach((tbl) => {
          const table = document.createElement('table');
          table.className = 'data-table';
          table.style.marginTop = '10px';
          findChildElements(tbl, 'tr').forEach((trEl) => {
            const tr = document.createElement('tr');
            findChildElements(trEl, 'tc').forEach((tcEl) => {
              const td = document.createElement('td');
              td.textContent = findDescendantElements(tcEl, 't').map((t) => t.textContent || '').join(' ');
              tr.appendChild(td);
            });
            table.appendChild(tr);
          });
          bodyEl.appendChild(table);
        });

        if (!slideTitle && !bodyEl.childNodes.length) {
          const emptyP = document.createElement('p');
          emptyP.style.color = 'var(--muted)';
          emptyP.textContent = '(Slide contains only graphics or no extractable text)';
          bodyEl.appendChild(emptyP);
        }
        card.appendChild(bodyEl);

        const slideNum = (slidePath.match(/slide(\\d+)\\.xml$/i) || [0, ''])[1];
        const notesXml = slideNum ? readZipText(files, 'ppt/notesSlides/notesSlide' + slideNum + '.xml') : null;
        if (notesXml) {
          const notesDoc = parseXmlString(notesXml);
          const notesText = findDescendantElements(notesDoc.documentElement, 't')
            .map((t) => t.textContent || '')
            .join(' ')
            .trim();
          if (notesText) {
            const notesEl = document.createElement('div');
            notesEl.className = 'ppt-slide-notes';
            notesEl.textContent = 'Notes: ' + notesText;
            card.appendChild(notesEl);
          }
        }

        deck.appendChild(card);
      });

      shell.appendChild(toolbar);
      shell.appendChild(deck);
      container.innerHTML = '';
      container.appendChild(shell);
    }
  `;
}

module.exports = {
  escapeHtml,
  detectCsvDelimiter,
  parseCsv,
  columnRefToIndex,
  indexToColumnRef,
  renderViewerStyles,
  renderViewerClientScript,
};

  },
  "./src/htmlGenerator": function(module, exports, require) {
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

  },
  "./src/router": function(module, exports, require) {
const fs = require('fs');
const path = require('path');
const { IS_VERCEL, ROOT_DIR } = require('./config');
const {
  browseDirectory,
  getQuickRoots,
  openFolderInVsCode,
  streamFileResponse,
} = require('./filesystem');
const { generateHtml } = require('./htmlGenerator');
const { applyCorsHeaders } = require('./security');

const BUNDLE_PATH = path.join(__dirname, '..', 'dist', 'local-file-server.js');

/**
 * Load the standalone single-file server bundle for download.
 */
async function readServerBundle() {
  try {
    return await fs.promises.readFile(BUNDLE_PATH);
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
    const fallbackPath = require.main && require.main.filename;
    if (fallbackPath && fallbackPath.endsWith('.js')) {
      return fs.promises.readFile(fallbackPath);
    }
    const notFound = new Error('Standalone server bundle not found. Run "npm run build:single" first.');
    notFound.statusCode = 404;
    throw notFound;
  }
}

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

  const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = parsedUrl.pathname;

  if (req.method === 'POST' && pathname === '/api/open-vscode') {
    try {
      const reqPath = parsedUrl.searchParams.get('path') || '';
      const openedPath = await openFolderInVsCode(reqPath, rootDir, options);
      sendJson(res, 200, { ok: true, path: openedPath });
    } catch (err) {
      const status = err.statusCode || 500;
      sendJson(res, status, { error: err.message || 'Internal server error' });
    }
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  try {
    if (pathname === '/' || pathname === '/index.html') {
      const html = generateHtml();
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(req.method === 'HEAD' ? undefined : html);
      return;
    }

    if (pathname === '/api/download-server') {
      const bundle = await readServerBundle();
      res.writeHead(200, {
        'Content-Type': 'application/javascript; charset=utf-8',
        'Content-Disposition': 'attachment; filename="local-file-server.js"',
        'Content-Length': bundle.length,
      });
      res.end(req.method === 'HEAD' ? undefined : bundle);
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

