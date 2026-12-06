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
  '.markdown': 'text/markdown; charset=utf-8',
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
  word: new Set(['.doc', '.docx', '.odt', '.rtf']),
  excel: new Set(['.xls', '.xlsx', '.xlsm', '.ods']),
  powerpoint: new Set(['.ppt', '.pptx', '.odp']),
  markdown: new Set(['.md', '.markdown']),
  text: new Set(['.txt', '.json', '.js', '.ts', '.css', '.html', '.log', '.xml', '.yml', '.yaml']),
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
  res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, POST, PUT, OPTIONS');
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

/**
 * Save a Buffer directly to a file inside rootDir.
 */
async function saveFileBuffer(requestedPath, rootDir, buffer) {
  const targetPath = resolveSafePath(requestedPath, rootDir);

  let existingStat = null;
  try {
    existingStat = await fsp.stat(targetPath);
  } catch (err) {
    if (err.code !== 'ENOENT') {
      const error = new Error(`Cannot access target file: ${err.message}`);
      error.statusCode = err.code === 'EACCES' ? 403 : 500;
      throw error;
    }
  }

  if (existingStat && existingStat.isDirectory()) {
    const error = new Error('Target path is a directory, not a file.');
    error.statusCode = 400;
    throw error;
  }

  try {
    await fsp.mkdir(path.dirname(targetPath), { recursive: true });
    await fsp.writeFile(targetPath, buffer);
    const stat = await fsp.stat(targetPath);
    return {
      ok: true,
      path: targetPath,
      relativePath: path.relative(path.resolve(rootDir), targetPath) || '.',
      size: stat.size,
      modifiedAt: stat.mtime.toISOString(),
    };
  } catch (err) {
    const error = new Error(`Failed to save file: ${err.message}`);
    error.statusCode = err.code === 'EACCES' || err.code === 'EROFS' ? 403 : 500;
    throw error;
  }
}

module.exports = {
  getQuickRoots,
  browseDirectory,
  buildBreadcrumbs,
  streamFileResponse,
  openFolderInVsCode,
  saveFileBuffer,
};

  },
  "./src/onlyoffice": function(module, exports, require) {
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { saveFileBuffer } = require('./filesystem');
const { resolveSafePath } = require('./security');

const fsp = fs.promises;

const ONLYOFFICE_DOC_TYPES = {
  word: new Set(['.doc', '.docx', '.odt', '.rtf', '.txt']),
  cell: new Set(['.xls', '.xlsx', '.xlsm', '.ods', '.csv']),
  slide: new Set(['.ppt', '.pptx', '.odp']),
};

/**
 * Determine OnlyOffice documentType ('word', 'cell', 'slide') from a file extension.
 */
function getOnlyOfficeDocumentType(ext) {
  const clean = String(ext || '').toLowerCase();
  for (const [docType, set] of Object.entries(ONLYOFFICE_DOC_TYPES)) {
    if (set.has(clean)) return docType;
  }
  return null;
}

/**
 * Normalize a base URL by removing trailing slashes.
 */
function normalizeBaseUrl(url) {
  return String(url || '').trim().replace(/\/+$/, '');
}

/**
 * Sign a JSON payload as an HS256 JWT token for OnlyOffice Document Server.
 */
function signJwt(payload, secret) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', String(secret))
    .update(`${header}.${body}`)
    .digest('base64url');
  return `${header}.${body}.${signature}`;
}

/**
 * Probe whether an OnlyOffice Document Server instance is reachable.
 */
async function checkOnlyOfficeStatus(onlyofficeUrl, fetchImpl = globalThis.fetch) {
  const baseUrl = normalizeBaseUrl(onlyofficeUrl || process.env.ONLYOFFICE_URL || 'http://127.0.0.1:8080');
  const apiScriptUrl = `${baseUrl}/web-apps/apps/api/documents/api.js`;

  if (typeof fetchImpl !== 'function') {
    return { ok: false, reachable: false, url: baseUrl, apiScriptUrl, error: 'Fetch API unavailable' };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    let res;
    try {
      res = await fetchImpl(`${baseUrl}/healthcheck`, { signal: controller.signal });
      if (!res.ok) {
        res = await fetchImpl(apiScriptUrl, { method: 'HEAD', signal: controller.signal });
      }
    } finally {
      clearTimeout(timer);
    }

    return {
      ok: true,
      reachable: res.ok,
      status: res.status,
      url: baseUrl,
      apiScriptUrl,
    };
  } catch (err) {
    return {
      ok: true,
      reachable: false,
      url: baseUrl,
      apiScriptUrl,
      error: err.name === 'AbortError' ? 'Connection timed out' : err.message,
    };
  }
}

/**
 * Build OnlyOffice DocsAPI.DocEditor configuration for a local file.
 */
async function buildOnlyOfficeConfig({
  requestedPath,
  rootDir,
  serverBase,
  onlyofficeUrl,
  jwtSecret,
  mode = 'edit',
  userName = 'Local User',
}) {
  const targetPath = resolveSafePath(requestedPath, rootDir);
  let stat;
  try {
    stat = await fsp.stat(targetPath);
  } catch (err) {
    const error = new Error(`File not found: ${targetPath}`);
    error.statusCode = err.code === 'EACCES' ? 403 : 404;
    throw error;
  }

  if (stat.isDirectory()) {
    const error = new Error('Target path is a directory.');
    error.statusCode = 400;
    throw error;
  }

  const ext = path.extname(targetPath).toLowerCase();
  const fileType = ext.replace(/^\./, '');
  const documentType = getOnlyOfficeDocumentType(ext);
  if (!documentType) {
    const error = new Error(`Unsupported OnlyOffice file type: ${ext || 'unknown'}`);
    error.statusCode = 400;
    throw error;
  }

  const relativePath = path.relative(path.resolve(rootDir), targetPath) || path.basename(targetPath);
  const keyHash = crypto
    .createHash('sha1')
    .update(`${relativePath}:${Math.floor(stat.mtimeMs)}:${stat.size}`)
    .digest('hex')
    .slice(0, 24);

  const cleanServerBase = normalizeBaseUrl(serverBase);
  const cleanOnlyOfficeUrl = normalizeBaseUrl(
    onlyofficeUrl || process.env.ONLYOFFICE_URL || 'http://127.0.0.1:8080'
  );
  const encodedPath = encodeURIComponent(relativePath);
  const fileUrl = `${cleanServerBase}/api/file?path=${encodedPath}`;
  const callbackUrl = `${cleanServerBase}/api/onlyoffice/callback?path=${encodedPath}`;
  const effectiveMode = mode === 'view' ? 'view' : 'edit';

  const config = {
    documentType,
    type: 'desktop',
    width: '100%',
    height: '100%',
    document: {
      fileType,
      key: `${keyHash}_${Math.floor(stat.mtimeMs)}`.slice(0, 120),
      title: path.basename(targetPath),
      url: fileUrl,
      permissions: {
        edit: effectiveMode === 'edit',
        download: true,
        print: true,
        review: true,
        comment: true,
      },
    },
    editorConfig: {
      mode: effectiveMode,
      lang: 'en',
      callbackUrl,
      user: {
        id: 'local-user',
        name: String(userName || 'Local User'),
      },
      customization: {
        autosave: true,
        forcesave: true,
        compactHeader: false,
      },
    },
  };

  const secret = jwtSecret || process.env.ONLYOFFICE_JWT_SECRET || '';
  if (secret) {
    config.token = signJwt(config, secret);
  }

  return {
    ok: true,
    apiScriptUrl: `${cleanOnlyOfficeUrl}/web-apps/apps/api/documents/api.js`,
    onlyofficeUrl: cleanOnlyOfficeUrl,
    serverBase: cleanServerBase,
    relativePath,
    config,
  };
}

/**
 * Rewrite an OnlyOffice download URL to use the configured OnlyOffice host if needed.
 */
function resolveOnlyOfficeDownloadUrl(rawUrl, onlyofficeUrl) {
  if (!rawUrl) return rawUrl;
  if (!onlyofficeUrl) return rawUrl;
  try {
    const parsedRaw = new URL(rawUrl);
    const parsedBase = new URL(normalizeBaseUrl(onlyofficeUrl));
    if (
      parsedRaw.hostname !== parsedBase.hostname &&
      (parsedRaw.hostname === 'localhost' ||
        parsedRaw.hostname === '127.0.0.1' ||
        parsedRaw.hostname === '0.0.0.0')
    ) {
      parsedRaw.protocol = parsedBase.protocol;
      parsedRaw.hostname = parsedBase.hostname;
      parsedRaw.port = parsedBase.port;
    }
    return parsedRaw.toString();
  } catch {
    return rawUrl;
  }
}

/**
 * Handle OnlyOffice Document Server callback when a document is saved (status 2 or 6).
 */
async function handleOnlyOfficeCallback({
  requestedPath,
  rootDir,
  body,
  onlyofficeUrl,
  fetchImpl = globalThis.fetch,
}) {
  const payload = typeof body === 'string' ? JSON.parse(body || '{}') : body || {};
  const status = Number(payload.status);

  // Status 2: Ready for saving after closing; Status 6: Force save
  if (status === 2 || status === 6) {
    if (!payload.url) {
      const error = new Error('Missing "url" in OnlyOffice save callback payload.');
      error.statusCode = 400;
      throw error;
    }

    if (typeof fetchImpl !== 'function') {
      const error = new Error('Fetch API unavailable for downloading saved document.');
      error.statusCode = 500;
      throw error;
    }

    const downloadUrl = resolveOnlyOfficeDownloadUrl(payload.url, onlyofficeUrl);
    const res = await fetchImpl(downloadUrl);
    if (!res.ok) {
      const error = new Error(`Failed to fetch saved document from OnlyOffice: HTTP ${res.status}`);
      error.statusCode = 502;
      throw error;
    }

    const arrayBuffer = await res.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    await saveFileBuffer(requestedPath, rootDir, buffer);
  }

  return { error: 0 };
}

module.exports = {
  getOnlyOfficeDocumentType,
  signJwt,
  checkOnlyOfficeStatus,
  buildOnlyOfficeConfig,
  handleOnlyOfficeCallback,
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
  "./src/win11Assets": function(module, exports, require) {
/**
 * Windows 11 Fluent-style SVG icons, built-in desktop wallpapers,
 * and curated Unsplash.com wallpaper fallbacks.
 */

const BUILTIN_WALLPAPERS = [
  {
    id: 'win11-bloom-dark',
    name: 'Windows 11 Bloom (Dark)',
    type: 'builtin',
    url:
      'data:image/svg+xml;utf8,' +
      encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080">
  <defs>
    <radialGradient id="bg" cx="50%" cy="48%" r="75%">
      <stop offset="0%" stop-color="#0d2a5c"/>
      <stop offset="55%" stop-color="#071530"/>
      <stop offset="100%" stop-color="#030816"/>
    </radialGradient>
    <radialGradient id="p1" cx="45%" cy="40%" r="55%">
      <stop offset="0%" stop-color="#60cdff" stop-opacity="0.92"/>
      <stop offset="55%" stop-color="#1d6fe8" stop-opacity="0.72"/>
      <stop offset="100%" stop-color="#0a2463" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="p2" cx="62%" cy="56%" r="52%">
      <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.85"/>
      <stop offset="60%" stop-color="#2563eb" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="#1e1b4b" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="p3" cx="35%" cy="62%" r="48%">
      <stop offset="0%" stop-color="#818cf8" stop-opacity="0.75"/>
      <stop offset="65%" stop-color="#1d4ed8" stop-opacity="0.4"/>
      <stop offset="100%" stop-color="#090d24" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1920" height="1080" fill="url(#bg)"/>
  <path d="M960,180 C1240,180 1420,380 1320,620 C1220,860 920,900 720,760 C520,620 680,180 960,180 Z" fill="url(#p1)"/>
  <path d="M1040,260 C1360,220 1540,480 1360,720 C1180,960 840,860 760,640 C680,420 820,290 1040,260 Z" fill="url(#p2)"/>
  <path d="M840,340 C1060,260 1240,460 1180,700 C1120,940 740,940 600,740 C460,540 620,420 840,340 Z" fill="url(#p3)"/>
</svg>`),
  },
  {
    id: 'win11-bloom-light',
    name: 'Windows 11 Bloom (Light)',
    type: 'builtin',
    url:
      'data:image/svg+xml;utf8,' +
      encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#dbeafe"/>
      <stop offset="50%" stop-color="#bfdbfe"/>
      <stop offset="100%" stop-color="#e0e7ff"/>
    </linearGradient>
    <radialGradient id="l1" cx="48%" cy="44%" r="50%">
      <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.88"/>
      <stop offset="60%" stop-color="#2563eb" stop-opacity="0.65"/>
      <stop offset="100%" stop-color="#1d4ed8" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="l2" cx="60%" cy="55%" r="48%">
      <stop offset="0%" stop-color="#93c5fd" stop-opacity="0.9"/>
      <stop offset="65%" stop-color="#3b82f6" stop-opacity="0.5"/>
      <stop offset="100%" stop-color="#6366f1" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1920" height="1080" fill="url(#bg)"/>
  <ellipse cx="960" cy="540" rx="520" ry="380" fill="url(#l1)" transform="rotate(-14 960 540)"/>
  <ellipse cx="1050" cy="580" rx="440" ry="310" fill="url(#l2)" transform="rotate(18 1050 580)"/>
</svg>`),
  },
  {
    id: 'win11-sunrise',
    name: 'Captured Motion (Sunrise)',
    type: 'builtin',
    url:
      'data:image/svg+xml;utf8,' +
      encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#1e1b4b"/>
      <stop offset="50%" stop-color="#4c1d95"/>
      <stop offset="100%" stop-color="#7c2d12"/>
    </linearGradient>
    <radialGradient id="g1" cx="50%" cy="52%" r="55%">
      <stop offset="0%" stop-color="#fb923c" stop-opacity="0.9"/>
      <stop offset="45%" stop-color="#ec4899" stop-opacity="0.65"/>
      <stop offset="100%" stop-color="#311042" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="g2" cx="35%" cy="35%" r="50%">
      <stop offset="0%" stop-color="#f472b6" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="#4c1d95" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1920" height="1080" fill="url(#bg)"/>
  <circle cx="960" cy="560" r="560" fill="url(#g1)"/>
  <circle cx="640" cy="360" r="460" fill="url(#g2)"/>
</svg>`),
  },
  {
    id: 'win11-emerald',
    name: 'Emerald Aurora',
    type: 'builtin',
    url:
      'data:image/svg+xml;utf8,' +
      encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080">
  <defs>
    <linearGradient id="bg" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#022c22"/>
      <stop offset="55%" stop-color="#064e3b"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>
    <radialGradient id="a1" cx="55%" cy="45%" r="58%">
      <stop offset="0%" stop-color="#34d399" stop-opacity="0.78"/>
      <stop offset="55%" stop-color="#0ea5e9" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="#022c22" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1920" height="1080" fill="url(#bg)"/>
  <path d="M200,850 Q780,220 1750,380 L1920,1080 L0,1080 Z" fill="url(#a1)"/>
</svg>`),
  },
  {
    id: 'win11-midnight',
    name: 'Midnight Mica',
    type: 'builtin',
    url:
      'data:image/svg+xml;utf8,' +
      encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#09090b"/>
      <stop offset="50%" stop-color="#18181b"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>
    <radialGradient id="m1" cx="72%" cy="28%" r="52%">
      <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.32"/>
      <stop offset="100%" stop-color="#09090b" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="m2" cx="25%" cy="76%" r="50%">
      <stop offset="0%" stop-color="#a855f7" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="#09090b" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1920" height="1080" fill="url(#bg)"/>
  <rect width="1920" height="1080" fill="url(#m1)"/>
  <rect width="1920" height="1080" fill="url(#m2)"/>
</svg>`),
  },
  {
    id: 'win11-ocean',
    name: 'Ocean Flow',
    type: 'builtin',
    url:
      'data:image/svg+xml;utf8,' +
      encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#082f49"/>
      <stop offset="50%" stop-color="#0c4a6e"/>
      <stop offset="100%" stop-color="#164e63"/>
    </linearGradient>
    <radialGradient id="o1" cx="40%" cy="60%" r="58%">
      <stop offset="0%" stop-color="#22d3ee" stop-opacity="0.68"/>
      <stop offset="60%" stop-color="#0284c7" stop-opacity="0.36"/>
      <stop offset="100%" stop-color="#082f49" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1920" height="1080" fill="url(#bg)"/>
  <circle cx="820" cy="600" r="620" fill="url(#o1)"/>
</svg>`),
  },
];

/**
 * Curated high-resolution Unsplash.com photos used as fallback when offline
 * or when Unsplash search is unavailable.
 */
const CURATED_UNSPLASH_PHOTOS = [
  {
    id: 'unsplash-abstract-blue',
    title: 'Abstract Blue Waves',
    author: 'Milad Fakurian',
    authorUrl: 'https://unsplash.com/@fakurian',
    thumbUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80',
    fullUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1920&q=85',
    tags: ['windows 11', 'abstract', 'blue', '3d'],
  },
  {
    id: 'unsplash-mountain-dusk',
    title: 'Alpine Ridge at Dusk',
    author: 'Benjamin Voros',
    authorUrl: 'https://unsplash.com/@vorosbenisop',
    thumbUrl: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=600&q=80',
    fullUrl: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1920&q=85',
    tags: ['nature', 'mountain', 'night', 'minimal'],
  },
  {
    id: 'unsplash-minimal-dunes',
    title: 'Minimal Desert Dunes',
    author: 'Sean Oulashin',
    authorUrl: 'https://unsplash.com/@oulashin',
    thumbUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=600&q=80',
    fullUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1920&q=85',
    tags: ['ocean', 'nature', 'minimal'],
  },
  {
    id: 'unsplash-neon-tokyo',
    title: 'Neon City Reflections',
    author: 'Jezael Melgoza',
    authorUrl: 'https://unsplash.com/@jezar',
    thumbUrl: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=600&q=80',
    fullUrl: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=1920&q=85',
    tags: ['cyberpunk', 'city', 'night'],
  },
  {
    id: 'unsplash-space-nebula',
    title: 'Deep Space Nebula',
    author: 'NASA',
    authorUrl: 'https://unsplash.com/@nasa',
    thumbUrl: 'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=600&q=80',
    fullUrl: 'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=1920&q=85',
    tags: ['space', 'dark abstract', 'night'],
  },
  {
    id: 'unsplash-modern-arch',
    title: 'Glass Architecture Curves',
    author: 'Joel Filipe',
    authorUrl: 'https://unsplash.com/@joelfilip',
    thumbUrl: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=600&q=80',
    fullUrl: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1920&q=85',
    tags: ['architecture', 'minimal', 'blue'],
  },
  {
    id: 'unsplash-aurora-forest',
    title: 'Northern Lights Mist',
    author: 'Johny Goerend',
    authorUrl: 'https://unsplash.com/@johnygoerend',
    thumbUrl: 'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=600&q=80',
    fullUrl: 'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=1920&q=85',
    tags: ['nature', 'aurora', 'space'],
  },
  {
    id: 'unsplash-dark-gradient',
    title: 'Velvet Dark Geometry',
    author: 'Pawel Czerwinski',
    authorUrl: 'https://unsplash.com/@pawel_czerwinski',
    thumbUrl: 'https://images.unsplash.com/photo-1618556450994-a6a128ef0d9d?auto=format&fit=crop&w=600&q=80',
    fullUrl: 'https://images.unsplash.com/photo-1618556450994-a6a128ef0d9d?auto=format&fit=crop&w=1920&q=85',
    tags: ['dark abstract', 'windows 11', 'minimal'],
  },
];

/**
 * Render client-side Windows 11 Fluent SVG icon helper functions.
 */
function renderWin11IconHelpers() {
  return `
    const WIN11_SVG = {
      logo: '<svg viewBox="0 0 24 24" width="22" height="22"><rect x="2" y="2" width="9" height="9" rx="1.2" fill="#0078d4"/><rect x="13" y="2" width="9" height="9" rx="1.2" fill="#2899f5"/><rect x="2" y="13" width="9" height="9" rx="1.2" fill="#006cbe"/><rect x="13" y="13" width="9" height="9" rx="1.2" fill="#1886e3"/></svg>',
      explorer: '<svg viewBox="0 0 32 32" width="24" height="24"><path d="M3 7.5A2.5 2.5 0 0 1 5.5 5h6.1a2.5 2.5 0 0 1 1.77.73L15.14 7.5H26.5A2.5 2.5 0 0 1 29 10v14.5a2.5 2.5 0 0 1-2.5 2.5h-21A2.5 2.5 0 0 1 3 24.5V7.5z" fill="#f5b82e"/><path d="M3 11h26v13.5a2.5 2.5 0 0 1-2.5 2.5h-21A2.5 2.5 0 0 1 3 24.5V11z" fill="#ffd95a"/><rect x="8" y="16" width="16" height="11" rx="1.5" fill="#0078d4"/><rect x="12.5" y="18.5" width="7" height="2" rx="1" fill="#60cdff"/></svg>',
      folder: '<svg viewBox="0 0 24 24" fill="none"><path d="M2 6a2 2 0 0 1 2-2h4.6a2 2 0 0 1 1.4.59L11.4 6H20a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6z" fill="#d99b18"/><path d="M2 8.5h20V18a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8.5z" fill="#ffd44d"/></svg>',
      thisPc: '<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="18" height="12" rx="2" fill="#38bdf8"/><rect x="4.5" y="5.5" width="15" height="9" rx="1" fill="#0f172a"/><path d="M9 18h6l1 2H8l1-2z" fill="#94a3b8"/></svg>',
      image: '<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="18" height="16" rx="2.5" fill="#1e293b" stroke="#38bdf8" stroke-width="1.5"/><circle cx="8.5" cy="9.5" r="1.8" fill="#fbbf24"/><path d="M4.5 17l4.5-4.5 3.5 3.5 2.5-2.5 4.5 3.5H4.5z" fill="#38bdf8"/></svg>',
      video: '<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="18" height="16" rx="2.5" fill="#312e81" stroke="#818cf8" stroke-width="1.5"/><path d="M10 8.8l6 3.2-6 3.2V8.8z" fill="#c7d2fe"/></svg>',
      audio: '<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="18" height="16" rx="2.5" fill="#4c1d95" stroke="#c084fc" stroke-width="1.5"/><path d="M10 15V8.5l6-1.3v6.5" stroke="#f0abfc" stroke-width="1.8" stroke-linecap="round"/><circle cx="8.8" cy="15.2" r="1.8" fill="#f0abfc"/><circle cx="14.8" cy="13.8" r="1.8" fill="#f0abfc"/></svg>',
      pdf: '<svg viewBox="0 0 24 24" fill="none"><path d="M5 3h9l5 5v13a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4 21V4.5A1.5 1.5 0 0 1 5 3z" fill="#dc2626"/><path d="M14 3v5h5" fill="#fca5a5"/><text x="11.5" y="17.5" text-anchor="middle" font-size="6.2" font-weight="700" fill="#fff" font-family="Segoe UI,sans-serif">PDF</text></svg>',
      word: '<svg viewBox="0 0 24 24" fill="none"><path d="M5 3h9l5 5v13a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4 21V4.5A1.5 1.5 0 0 1 5 3z" fill="#1d4ed8"/><path d="M14 3v5h5" fill="#93c5fd"/><text x="11.5" y="17.5" text-anchor="middle" font-size="8" font-weight="700" fill="#fff" font-family="Segoe UI,sans-serif">W</text></svg>',
      excel: '<svg viewBox="0 0 24 24" fill="none"><path d="M5 3h9l5 5v13a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4 21V4.5A1.5 1.5 0 0 1 5 3z" fill="#15803d"/><path d="M14 3v5h5" fill="#86efac"/><text x="11.5" y="17.5" text-anchor="middle" font-size="8" font-weight="700" fill="#fff" font-family="Segoe UI,sans-serif">X</text></svg>',
      powerpoint: '<svg viewBox="0 0 24 24" fill="none"><path d="M5 3h9l5 5v13a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4 21V4.5A1.5 1.5 0 0 1 5 3z" fill="#c2410c"/><path d="M14 3v5h5" fill="#fdba74"/><text x="11.5" y="17.5" text-anchor="middle" font-size="8" font-weight="700" fill="#fff" font-family="Segoe UI,sans-serif">P</text></svg>',
      csv: '<svg viewBox="0 0 24 24" fill="none"><path d="M5 3h9l5 5v13a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4 21V4.5A1.5 1.5 0 0 1 5 3z" fill="#0f766e"/><path d="M14 3v5h5" fill="#5eead4"/><path d="M7 12h9M7 15h9M7 18h9M11.5 12v6" stroke="#ccfbf1" stroke-width="1.2"/></svg>',
      text: '<svg viewBox="0 0 24 24" fill="none"><path d="M5 3h9l5 5v13a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4 21V4.5A1.5 1.5 0 0 1 5 3z" fill="#334155"/><path d="M14 3v5h5" fill="#94a3b8"/><path d="M7.5 12h8M7.5 15h8M7.5 18h5" stroke="#e2e8f0" stroke-width="1.4" stroke-linecap="round"/></svg>',
      other: '<svg viewBox="0 0 24 24" fill="none"><path d="M5 3h9l5 5v13a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4 21V4.5A1.5 1.5 0 0 1 5 3z" fill="#475569"/><path d="M14 3v5h5" fill="#cbd5e1"/></svg>',
      personalize: '<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="18" height="16" rx="2.5" fill="#1e293b" stroke="#60cdff" stroke-width="1.5"/><circle cx="9" cy="10" r="2" fill="#f472b6"/><path d="M4 17l5-5 3.5 3.5L16 12l4 5H4z" fill="#60cdff"/></svg>',
      server: '<svg viewBox="0 0 24 24" fill="none"><rect x="4" y="4" width="16" height="6.5" rx="1.5" fill="#0284c7"/><rect x="4" y="13.5" width="16" height="6.5" rx="1.5" fill="#0369a1"/><circle cx="7.5" cy="7.2" r="1" fill="#34d399"/><circle cx="7.5" cy="16.8" r="1" fill="#34d399"/></svg>',
    };

    function getWin11IconSvg(entry, size = 20) {
      let key = 'other';
      if (entry && entry.isDirectory) {
        key = 'folder';
      } else if (entry && WIN11_SVG[entry.category]) {
        key = entry.category;
      }
      return '<span class="w11-icon" style="width:' + size + 'px;height:' + size + 'px">' + WIN11_SVG[key] + '</span>';
    }
  `;
}

module.exports = {
  BUILTIN_WALLPAPERS,
  CURATED_UNSPLASH_PHOTOS,
  renderWin11IconHelpers,
};

  },
  "./src/htmlGenerator": function(module, exports, require) {
const { renderViewerStyles, renderViewerClientScript } = require('./viewerUtils');
const { renderEditorStyles, renderEditorClientScript } = require('./editorUtils');
const { BUILTIN_WALLPAPERS, renderWin11IconHelpers } = require('./win11Assets');

/**
 * Render CSS styles for the Windows 11 Desktop & File Explorer UI.
 */
function renderStyles() {
  return `
    :root {
      --bg: #1c1c1e;
      --mica: rgba(32, 32, 36, 0.86);
      --mica-solid: #202024;
      --mica-alt: rgba(43, 43, 48, 0.92);
      --panel: #27272c;
      --panel-2: #1f1f24;
      --border: rgba(255, 255, 255, 0.11);
      --border-strong: rgba(255, 255, 255, 0.18);
      --text: #f3f4f6;
      --muted: #a1a1aa;
      --accent: #60cdff;
      --accent-hover: #7dd3fc;
      --win-blue: #0078d4;
      --danger: #f87171;
      --success: #34d399;
      --radius: 8px;
    }
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      overflow: hidden;
      font-family: "Segoe UI Variable", "Segoe UI", -apple-system, BlinkMacSystemFont, Roboto, sans-serif;
      color: var(--text);
      background: #071530;
      user-select: none;
    }

    /* Windows 11 Desktop */
    .desktop-screen {
      position: fixed;
      inset: 0;
      bottom: 48px;
      background-size: cover;
      background-position: center;
      background-repeat: no-repeat;
      transition: background-image 0.35s ease;
      overflow: hidden;
    }
    .desktop-icons {
      position: absolute;
      top: 14px;
      left: 14px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      z-index: 2;
    }
    .desktop-icon {
      width: 82px;
      padding: 8px 6px;
      border-radius: 6px;
      border: 1px solid transparent;
      background: transparent;
      color: #fff;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 5px;
      cursor: pointer;
      text-align: center;
      text-shadow: 0 1px 4px rgba(0, 0, 0, 0.85);
      transition: background 0.15s, border-color 0.15s;
    }
    .desktop-icon:hover {
      background: rgba(255, 255, 255, 0.12);
      border-color: rgba(255, 255, 255, 0.18);
    }
    .desktop-icon.selected {
      background: rgba(96, 205, 255, 0.22);
      border-color: rgba(96, 205, 255, 0.45);
    }
    .desktop-icon-svg {
      width: 38px;
      height: 38px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .desktop-icon-svg svg { width: 38px; height: 38px; filter: drop-shadow(0 2px 5px rgba(0,0,0,0.45)); }
    .desktop-icon-label {
      font-size: 11.5px;
      line-height: 1.25;
      word-break: break-word;
    }

    /* Windows 11 File Explorer Window */
    .explorer-window {
      position: absolute;
      top: 22px;
      left: 110px;
      width: min(1180px, calc(100vw - 134px));
      height: calc(100vh - 92px);
      min-width: 560px;
      min-height: 380px;
      background: var(--mica);
      backdrop-filter: blur(28px) saturate(145%);
      -webkit-backdrop-filter: blur(28px) saturate(145%);
      border: 1px solid var(--border-strong);
      border-radius: 12px;
      box-shadow: 0 24px 64px rgba(0, 0, 0, 0.62);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      z-index: 10;
      transition: opacity 0.16s ease, transform 0.16s ease;
    }
    .explorer-window.maximized {
      top: 0 !important;
      left: 0 !important;
      width: 100vw !important;
      height: calc(100vh - 48px) !important;
      border-radius: 0;
      border-left: none;
      border-right: none;
      border-top: none;
    }
    .explorer-window.minimized {
      opacity: 0;
      pointer-events: none;
      transform: translateY(24px) scale(0.96);
    }
    .explorer-window.closed {
      display: none;
    }

    /* Titlebar & Tabs (Win11 Explorer style) */
    .win-titlebar {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      height: 42px;
      padding: 6px 0 0 10px;
      background: rgba(20, 20, 24, 0.72);
      gap: 8px;
      cursor: default;
    }
    .win-tabs-area {
      display: flex;
      align-items: flex-end;
      gap: 4px;
      flex: 1;
      min-width: 0;
      overflow-x: auto;
      scrollbar-width: none;
    }
    .win-tabs-area::-webkit-scrollbar { display: none; }
    .win-app-badge {
      display: flex;
      align-items: center;
      padding: 0 6px 8px 2px;
      flex-shrink: 0;
    }
    .win-tab {
      display: flex;
      align-items: center;
      gap: 8px;
      height: 34px;
      min-width: 120px;
      max-width: 210px;
      padding: 0 10px;
      border-radius: 8px 8px 0 0;
      background: transparent;
      color: var(--muted);
      font-size: 12.5px;
      cursor: pointer;
      border: 1px solid transparent;
      border-bottom: none;
      transition: background 0.12s, color 0.12s;
      flex-shrink: 0;
    }
    .win-tab:hover {
      background: rgba(255, 255, 255, 0.06);
      color: var(--text);
    }
    .win-tab.active {
      background: var(--mica-alt);
      color: var(--text);
      border-color: var(--border);
      font-weight: 500;
    }
    .win-tab-title {
      flex: 1;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .win-tab-close {
      width: 18px;
      height: 18px;
      border-radius: 4px;
      border: none;
      background: transparent;
      color: var(--muted);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 12px;
      padding: 0;
      cursor: pointer;
    }
    .win-tab-close:hover {
      background: rgba(255, 255, 255, 0.14);
      color: #fff;
    }
    .win-new-tab-btn {
      width: 28px;
      height: 28px;
      margin-bottom: 4px;
      border-radius: 6px;
      border: none;
      background: transparent;
      color: var(--text);
      font-size: 16px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      flex-shrink: 0;
    }
    .win-new-tab-btn:hover { background: rgba(255, 255, 255, 0.1); }

    .win-controls {
      display: flex;
      align-items: center;
      height: 100%;
      padding-bottom: 6px;
      flex-shrink: 0;
    }
    .win-ctrl-btn {
      width: 44px;
      height: 36px;
      border: none;
      border-radius: 0;
      background: transparent;
      color: var(--text);
      font-size: 13px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }
    .win-ctrl-btn:hover { background: rgba(255, 255, 255, 0.09); }
    .win-ctrl-btn.close:hover { background: #c42b1c; color: #fff; }

    /* Navigation & Address Bar */
    .nav-bar {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 12px;
      background: var(--mica-alt);
      border-bottom: 1px solid var(--border);
    }
    .nav-buttons {
      display: flex;
      align-items: center;
      gap: 2px;
      flex-shrink: 0;
    }
    .icon-btn {
      width: 30px;
      height: 30px;
      padding: 0;
      border: 1px solid transparent;
      border-radius: 6px;
      background: transparent;
      color: var(--text);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      font-size: 14px;
      transition: background 0.12s;
    }
    .icon-btn:hover:not(:disabled) { background: rgba(255, 255, 255, 0.08); }
    .icon-btn:disabled { opacity: 0.35; cursor: default; }

    .address-bar {
      flex: 1;
      min-width: 0;
      height: 32px;
      background: rgba(20, 20, 24, 0.7);
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 0 10px;
      display: flex;
      align-items: center;
      gap: 6px;
      overflow: hidden;
    }
    .address-bar:focus-within { border-color: var(--accent); }
    .breadcrumbs {
      display: flex;
      align-items: center;
      gap: 2px;
      overflow-x: auto;
      scrollbar-width: none;
      flex: 1;
      font-size: 12.5px;
    }
    .breadcrumbs::-webkit-scrollbar { display: none; }
    .crumb {
      background: transparent;
      border: none;
      border-radius: 4px;
      padding: 3px 7px;
      color: var(--text);
      font-size: 12.5px;
      cursor: pointer;
      white-space: nowrap;
    }
    .crumb:hover { background: rgba(255, 255, 255, 0.09); }
    .crumb-sep {
      color: var(--muted);
      font-size: 12px;
      padding: 0 1px;
    }

    .search-box {
      width: 220px;
      height: 32px;
      background: rgba(20, 20, 24, 0.7);
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 0 10px;
      display: flex;
      align-items: center;
      gap: 6px;
      flex-shrink: 0;
    }
    .search-box:focus-within { border-color: var(--accent); }
    .search-box input {
      border: none;
      background: transparent;
      color: var(--text);
      font-size: 12.5px;
      width: 100%;
      outline: none;
    }

    /* Command Bar */
    .command-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 6px 12px;
      background: rgba(34, 34, 38, 0.88);
      border-bottom: 1px solid var(--border);
      flex-wrap: wrap;
    }
    .cmd-group {
      display: flex;
      align-items: center;
      gap: 4px;
      flex-wrap: wrap;
    }
    .cmd-divider {
      width: 1px;
      height: 20px;
      background: var(--border);
      margin: 0 4px;
    }
    button, .cmd-btn {
      background: rgba(255, 255, 255, 0.05);
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 5px 10px;
      font-size: 12.5px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: background 0.12s, border-color 0.12s;
      font-family: inherit;
    }
    button:hover, .cmd-btn:hover {
      background: rgba(255, 255, 255, 0.11);
      border-color: var(--border-strong);
    }
    button.primary {
      background: var(--win-blue);
      color: #fff;
      border-color: #1886e3;
      font-weight: 500;
    }
    button.primary:hover { background: #1084e0; }
    .cmd-bar-flat {
      background: transparent;
      border-color: transparent;
    }
    .cmd-bar-flat:hover {
      background: rgba(255, 255, 255, 0.08);
      border-color: transparent;
    }
    .command-bar select {
      background: rgba(20, 20, 24, 0.75);
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 5px 8px;
      font-size: 12.5px;
      font-family: inherit;
    }

    /* Explorer Main Layout */
    .layout {
      flex: 1;
      display: flex;
      min-height: 0;
      background: rgba(25, 25, 28, 0.72);
    }
    aside {
      width: 225px;
      background: rgba(28, 28, 32, 0.65);
      border-right: 1px solid var(--border);
      padding: 10px 8px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 14px;
      flex-shrink: 0;
    }
    .aside-title {
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.04em;
      color: var(--muted);
      padding: 0 8px 4px;
    }
    .root-list {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .root-item {
      display: flex;
      align-items: center;
      gap: 9px;
      width: 100%;
      text-align: left;
      padding: 7px 10px;
      border: 1px solid transparent;
      border-radius: 6px;
      background: transparent;
      font-size: 13px;
    }
    .root-item.active, .root-item:hover {
      background: rgba(255, 255, 255, 0.08);
      border-color: transparent;
    }
    .root-item.active {
      background: rgba(96, 205, 255, 0.14);
    }
    .aside-server-card {
      margin-top: auto;
      padding: 10px;
      border-radius: 8px;
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid var(--border);
      font-size: 11.5px;
      color: var(--muted);
      line-height: 1.45;
    }

    main {
      flex: 1;
      display: flex;
      flex-direction: column;
      min-width: 0;
      background: rgba(25, 25, 28, 0.55);
    }
    .content {
      flex: 1;
      overflow-y: auto;
      padding: 8px 14px;
      user-select: text;
    }

    /* Windows 11 Details View */
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
    }
    th {
      text-align: left;
      padding: 7px 10px;
      color: var(--muted);
      border-bottom: 1px solid var(--border);
      font-weight: 500;
      font-size: 12px;
      position: sticky;
      top: 0;
      background: rgba(27, 27, 30, 0.96);
      z-index: 1;
    }
    td {
      padding: 6px 10px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.04);
      vertical-align: middle;
    }
    tr:hover td { background: rgba(255, 255, 255, 0.06); }
    .name-cell {
      display: flex;
      align-items: center;
      gap: 9px;
      cursor: pointer;
    }
    .name-cell:hover .file-name { color: var(--accent); }
    .actions-cell {
      display: flex;
      gap: 6px;
      justify-content: flex-end;
    }
    .actions-cell button {
      padding: 3px 8px;
      font-size: 11.5px;
    }

    /* Windows 11 Large Icons Grid View */
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(148px, 1fr));
      gap: 10px;
      padding-top: 4px;
    }
    .card {
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid transparent;
      border-radius: 8px;
      padding: 12px 10px 10px;
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 6px;
      cursor: pointer;
      transition: background 0.12s, border-color 0.12s;
    }
    .card:hover {
      background: rgba(255, 255, 255, 0.08);
      border-color: var(--border);
    }
    .card-icon {
      display: flex;
      align-items: center;
      justify-content: center;
      height: 48px;
    }
    .card-name {
      font-size: 12.5px;
      font-weight: 400;
      width: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .card-meta { font-size: 11px; color: var(--muted); }
    .card-actions {
      display: flex;
      gap: 4px;
      margin-top: 4px;
      flex-wrap: wrap;
      justify-content: center;
    }
    .card-actions button {
      padding: 2px 7px;
      font-size: 11px;
    }

    .w11-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .w11-icon svg { width: 100%; height: 100%; }

    /* Explorer Status Bar */
    .explorer-statusbar {
      height: 28px;
      padding: 0 14px;
      background: rgba(24, 24, 28, 0.92);
      border-top: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      font-size: 11.5px;
      color: var(--muted);
    }
    .path-text {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 11px;
    }

    /* Windows 11 Taskbar */
    .taskbar {
      position: fixed;
      left: 0;
      right: 0;
      bottom: 0;
      height: 48px;
      background: rgba(24, 24, 28, 0.84);
      backdrop-filter: blur(28px) saturate(150%);
      -webkit-backdrop-filter: blur(28px) saturate(150%);
      border-top: 1px solid rgba(255, 255, 255, 0.1);
      display: grid;
      grid-template-columns: 1fr auto 1fr;
      align-items: center;
      padding: 0 12px;
      z-index: 40;
    }
    .taskbar-left {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .taskbar-center {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .taskbar-right {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 10px;
    }
    .tb-btn {
      position: relative;
      width: 40px;
      height: 40px;
      padding: 0;
      border-radius: 6px;
      border: 1px solid transparent;
      background: transparent;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }
    .tb-btn:hover {
      background: rgba(255, 255, 255, 0.09);
      border-color: rgba(255, 255, 255, 0.08);
    }
    .tb-btn.active {
      background: rgba(255, 255, 255, 0.08);
    }
    .tb-btn.active::after {
      content: '';
      position: absolute;
      bottom: 3px;
      width: 14px;
      height: 3px;
      border-radius: 2px;
      background: var(--accent);
    }
    .tb-clock {
      text-align: right;
      font-size: 11.5px;
      line-height: 1.25;
      padding: 4px 8px;
      border-radius: 6px;
      cursor: default;
    }
    .tb-clock:hover { background: rgba(255, 255, 255, 0.08); }
    .status-pill {
      font-size: 11.5px;
      padding: 4px 10px;
      border-radius: 999px;
      background: rgba(6, 78, 59, 0.75);
      color: var(--success);
      border: 1px solid rgba(52, 211, 153, 0.35);
      cursor: pointer;
    }
    .status-pill.offline {
      background: rgba(69, 10, 10, 0.8);
      color: var(--danger);
      border-color: rgba(248, 113, 113, 0.35);
    }

    /* Start Menu */
    .start-menu {
      position: fixed;
      bottom: 58px;
      left: 50%;
      transform: translateX(-50%) translateY(12px);
      width: min(440px, 92vw);
      background: rgba(30, 30, 34, 0.92);
      backdrop-filter: blur(30px) saturate(150%);
      border: 1px solid var(--border-strong);
      border-radius: 12px;
      box-shadow: 0 20px 54px rgba(0, 0, 0, 0.65);
      padding: 18px;
      z-index: 45;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.16s ease, transform 0.16s ease;
    }
    .start-menu.open {
      opacity: 1;
      pointer-events: auto;
      transform: translateX(-50%) translateY(0);
    }
    .start-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
      margin-top: 12px;
    }
    .start-app {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      padding: 12px 8px;
      border-radius: 8px;
      border: 1px solid transparent;
      background: rgba(255, 255, 255, 0.04);
      font-size: 12px;
      text-align: center;
    }
    .start-app:hover {
      background: rgba(255, 255, 255, 0.1);
      border-color: var(--border);
    }

    /* Desktop Context Menu */
    .ctx-menu {
      position: fixed;
      min-width: 210px;
      background: rgba(34, 34, 38, 0.95);
      backdrop-filter: blur(22px);
      border: 1px solid var(--border-strong);
      border-radius: 8px;
      padding: 5px;
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.55);
      z-index: 60;
      display: none;
      flex-direction: column;
      gap: 2px;
    }
    .ctx-menu.open { display: flex; }
    .ctx-item {
      width: 100%;
      justify-content: flex-start;
      background: transparent;
      border: none;
      border-radius: 5px;
      padding: 7px 10px;
      font-size: 12.5px;
    }
    .ctx-item:hover { background: rgba(255, 255, 255, 0.1); }

    /* Modals (Preview, Wallpaper & Unsplash, Local Server) */
    .modal {
      position: fixed;
      inset: 0;
      background: rgba(2, 6, 23, 0.72);
      backdrop-filter: blur(6px);
      display: none;
      align-items: center;
      justify-content: center;
      z-index: 55;
      padding: 20px;
    }
    .modal.open { display: flex; }
    .modal-box {
      background: var(--mica-solid);
      border: 1px solid var(--border-strong);
      border-radius: 12px;
      width: min(1050px, 96vw);
      height: min(86vh, 900px);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      box-shadow: 0 24px 64px rgba(0, 0, 0, 0.7);
    }
    .modal-box.compact {
      width: min(840px, 95vw);
      height: min(82vh, 760px);
    }
    .modal-box.small {
      width: min(520px, 94vw);
      height: auto;
      max-height: 85vh;
    }
    .modal-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 12px 16px;
      border-bottom: 1px solid var(--border);
      background: rgba(255, 255, 255, 0.03);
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
      background: #090d16;
      overflow: auto;
      padding: 12px;
    }
    .modal-body.settings-body {
      display: block;
      background: var(--mica-solid);
      padding: 18px;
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

    /* Wallpaper Studio Styles */
    .wp-section-title {
      font-size: 13px;
      font-weight: 600;
      margin: 16px 0 10px;
      color: var(--text);
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .wp-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(165px, 1fr));
      gap: 10px;
    }
    .wp-card {
      position: relative;
      border-radius: 8px;
      overflow: hidden;
      border: 2px solid var(--border);
      background: #111;
      cursor: pointer;
      aspect-ratio: 16 / 10;
      transition: transform 0.12s, border-color 0.12s;
    }
    .wp-card:hover { transform: translateY(-2px); border-color: var(--accent); }
    .wp-card.active { border-color: var(--accent); box-shadow: 0 0 0 2px rgba(96, 205, 255, 0.35); }
    .wp-card img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .wp-card-label {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      padding: 14px 8px 6px;
      background: linear-gradient(transparent, rgba(0, 0, 0, 0.85));
      font-size: 11px;
      color: #fff;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .wp-search-row {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      margin-bottom: 10px;
    }
    .wp-search-row input {
      flex: 1;
      min-width: 190px;
      background: #141418;
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 7px 10px;
      font-size: 13px;
    }
    .wp-chips {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
      margin-bottom: 12px;
    }
    .wp-chip {
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 11.5px;
      background: rgba(255, 255, 255, 0.06);
    }

    .server-input {
      width: 100%;
      background: #141418;
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 8px 10px;
      font-size: 13px;
    }

    .toast {
      position: fixed;
      bottom: 62px;
      right: 18px;
      background: var(--win-blue);
      color: #fff;
      padding: 10px 16px;
      border-radius: 8px;
      border: 1px solid rgba(255, 255, 255, 0.16);
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.45);
      font-weight: 500;
      font-size: 12.5px;
      opacity: 0;
      transform: translateY(10px);
      transition: all 0.2s;
      pointer-events: none;
      z-index: 100;
    }
    .toast.show { opacity: 1; transform: translateY(0); }
    .empty { text-align: center; color: var(--muted); padding: 48px 16px; }
    ${renderViewerStyles()}
    ${renderEditorStyles()}
  `;
}

/**
 * Render the HTML body markup for the Windows 11 Desktop & File Explorer.
 */
function renderBody() {
  return `
    <div id="desktopScreen" class="desktop-screen">
      <div class="desktop-icons">
        <button id="deskExplorerBtn" class="desktop-icon" title="Open File Explorer (Local File Manager)">
          <span class="desktop-icon-svg" id="deskExplorerIcon"></span>
          <span class="desktop-icon-label">File Explorer</span>
        </button>
        <button id="deskWallpaperBtn" class="desktop-icon" title="Change Desktop Wallpaper & Unsplash">
          <span class="desktop-icon-svg" id="deskWallpaperIcon"></span>
          <span class="desktop-icon-label">Wallpapers</span>
        </button>
        <button id="deskServerBtn" class="desktop-icon" title="Local API Connection & Server Download">
          <span class="desktop-icon-svg" id="deskServerIcon"></span>
          <span class="desktop-icon-label">Local Server</span>
        </button>
      </div>

      <div id="explorerWindow" class="explorer-window" role="application" aria-label="Windows 11 File Explorer">
        <div id="explorerTitlebar" class="win-titlebar">
          <div class="win-tabs-area">
            <div class="win-app-badge" id="winExplorerBadge" title="Local File Manager"></div>
            <div id="tabStrip" style="display:flex;align-items:flex-end;gap:4px"></div>
            <button id="newTabBtn" class="win-new-tab-btn" title="New tab (Ctrl+T)">+</button>
          </div>
          <div class="win-controls">
            <button id="winMinBtn" class="win-ctrl-btn" title="Minimize">—</button>
            <button id="winMaxBtn" class="win-ctrl-btn" title="Maximize">□</button>
            <button id="winCloseBtn" class="win-ctrl-btn close" title="Close">✕</button>
          </div>
        </div>

        <div class="nav-bar">
          <div class="nav-buttons">
            <button id="backBtn" class="icon-btn" title="Back">←</button>
            <button id="forwardBtn" class="icon-btn" title="Forward">→</button>
            <button id="upBtn" class="icon-btn" title="Up to parent folder">↑</button>
            <button id="refreshBtn" class="icon-btn" title="Refresh">↻</button>
          </div>
          <div class="address-bar">
            <span id="addressBarIcon" class="w11-icon" style="width:16px;height:16px"></span>
            <div id="breadcrumbs" class="breadcrumbs"></div>
          </div>
          <div class="search-box">
            <span style="color:var(--muted);font-size:12px">🔍</span>
            <input id="searchInput" type="search" placeholder="Search files..." />
          </div>
        </div>

        <div class="command-bar">
          <div class="cmd-group">
            <button id="cmdNewTabBtn" class="cmd-bar-flat" title="Open a new Explorer tab">＋ New Tab</button>
            <div class="cmd-divider"></div>
            <button id="copyCurrentPathBtn" class="cmd-bar-flat" title="Copy current folder path">📋 Copy Folder Path</button>
            <button id="openCurrentVsCodeBtn" class="cmd-bar-flat" title="Open current folder in Visual Studio Code">💻 Open in VS Code</button>
          </div>
          <div class="cmd-group">
            <select id="sortSelect" title="Sort files">
              <option value="name">Sort: Name</option>
              <option value="size">Sort: Size</option>
              <option value="date">Sort: Modified</option>
              <option value="type">Sort: Type</option>
            </select>
            <label style="font-size:12px;display:flex;align-items:center;gap:5px;cursor:pointer;padding:0 6px">
              <input id="hiddenToggle" type="checkbox" /> Hidden
            </label>
            <button id="viewToggleBtn" title="Switch Details / Grid view">Grid</button>
            <button id="openWallpaperBtn" title="Personalize Desktop & Unsplash Wallpapers">🎨 Wallpaper</button>
            <button id="openServerBtn" title="Local API Connection & Server">🔌 Local API</button>
          </div>
        </div>

        <div class="layout">
          <aside>
            <div>
              <div class="aside-title">Quick access</div>
              <div id="rootList" class="root-list"></div>
            </div>
            <div class="aside-server-card">
              <div style="font-weight:600;color:var(--text);margin-bottom:4px">Local File Manager</div>
              <div>Run Local API on your PC:</div>
              <div style="margin-top:6px;display:flex;gap:5px;align-items:center">
                <code style="background:#141418;padding:4px 6px;border-radius:4px;border:1px solid var(--border);font-size:10.5px;flex:1;overflow-x:auto;white-space:nowrap">node local-file-server.js</code>
                <button id="copyRunCmdBtn" style="padding:4px 7px;font-size:11px" title="Copy command">📋</button>
              </div>
            </div>
          </aside>

          <main>
            <div id="contentArea" class="content"></div>
          </main>
        </div>

        <div class="explorer-statusbar">
          <div style="display:flex;align-items:center;gap:12px;min-width:0;flex:1">
            <span id="itemCountText" style="white-space:nowrap">0 items</span>
            <span style="color:var(--border-strong)">|</span>
            <span id="currentPathText" class="path-text">...</span>
          </div>
          <div style="display:flex;align-items:center;gap:4px">
            <button id="statusListBtn" class="icon-btn" style="width:24px;height:22px;font-size:12px" title="Details view">☰</button>
            <button id="statusGridBtn" class="icon-btn" style="width:24px;height:22px;font-size:12px" title="Large icons view">⊞</button>
          </div>
        </div>
      </div>
    </div>

    <!-- Windows 11 Start Menu -->
    <div id="startMenu" class="start-menu">
      <div style="display:flex;align-items:center;justify-content:space-between">
        <strong style="font-size:14px">Windows 11 — Local File Manager</strong>
        <span style="font-size:11px;color:var(--muted)">Pinned</span>
      </div>
      <div class="start-grid">
        <button id="startExplorerBtn" class="start-app">
          <span id="startExplorerIcon" style="width:28px;height:28px;display:flex;align-items:center;justify-content:center"></span>
          <span>File Explorer</span>
        </button>
        <button id="startWallpaperBtn" class="start-app">
          <span id="startWallpaperIcon" style="width:28px;height:28px;display:flex;align-items:center;justify-content:center"></span>
          <span>Wallpapers &amp; Unsplash</span>
        </button>
        <button id="startServerBtn" class="start-app">
          <span id="startServerIcon" style="width:28px;height:28px;display:flex;align-items:center;justify-content:center"></span>
          <span>Local API &amp; Server</span>
        </button>
      </div>
    </div>

    <!-- Desktop Right-Click Context Menu -->
    <div id="desktopCtxMenu" class="ctx-menu">
      <button id="ctxOpenExplorer" class="ctx-item">📂 Open File Explorer</button>
      <button id="ctxPersonalize" class="ctx-item">🎨 Personalize / Wallpapers</button>
      <button id="ctxRefresh" class="ctx-item">↻ Refresh</button>
    </div>

    <!-- Windows 11 Taskbar -->
    <footer class="taskbar">
      <div class="taskbar-left">
        <span id="statusPill" class="status-pill" title="Click to configure Local API">Connecting...</span>
      </div>
      <div class="taskbar-center">
        <button id="tbStartBtn" class="tb-btn" title="Start"></button>
        <button id="tbExplorerBtn" class="tb-btn active" title="File Explorer"></button>
        <button id="tbWallpaperBtn" class="tb-btn" title="Wallpapers & Unsplash"></button>
        <button id="tbServerBtn" class="tb-btn" title="Local API Server"></button>
      </div>
      <div class="taskbar-right">
        <div class="tb-clock">
          <div id="taskbarTime">--:--</div>
          <div id="taskbarDate" style="color:var(--muted);font-size:10.5px">--/--/----</div>
        </div>
      </div>
    </footer>

    <!-- Preview Modal -->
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

    <!-- Wallpaper & Unsplash Studio Modal -->
    <div id="wallpaperModal" class="modal">
      <div class="modal-box compact">
        <div class="modal-header">
          <div class="modal-title">🎨 Personalization — Desktop Wallpapers &amp; Unsplash.com</div>
          <button id="wallpaperCloseBtn" class="primary">✕ Done</button>
        </div>
        <div class="modal-body settings-body">
          <div class="wp-section-title" style="margin-top:0">
            <span>Built-in Windows 11 Wallpapers</span>
            <span style="font-size:11.5px;color:var(--muted);font-weight:400">Works offline</span>
          </div>
          <div id="builtinWallpaperGrid" class="wp-grid"></div>

          <div class="wp-section-title">
            <span>Create / Search Wallpaper from Unsplash.com</span>
            <span id="unsplashSourceBadge" style="font-size:11px;color:var(--accent);font-weight:400"></span>
          </div>
          <div class="wp-search-row">
            <input id="unsplashQueryInput" type="text" placeholder="Search Unsplash (e.g. windows 11, mountain, cyberpunk, minimal)..." value="windows 11 abstract" />
            <button id="unsplashSearchBtn" class="primary">🔍 Search Unsplash</button>
            <button id="unsplashRandomBtn">🎲 Random Unsplash</button>
          </div>
          <div class="wp-chips">
            <button class="wp-chip" data-wp-query="windows 11 abstract">Windows 11</button>
            <button class="wp-chip" data-wp-query="minimalist landscape">Minimal</button>
            <button class="wp-chip" data-wp-query="mountain sunset">Nature</button>
            <button class="wp-chip" data-wp-query="cyberpunk neon">Cyberpunk</button>
            <button class="wp-chip" data-wp-query="deep space nebula">Space</button>
            <button class="wp-chip" data-wp-query="modern architecture">Architecture</button>
            <button class="wp-chip" data-wp-query="dark abstract 3d">Dark Abstract</button>
          </div>

          <div class="wp-search-row">
            <input id="customWallpaperInput" type="url" placeholder="Or paste an Unsplash image URL (https://images.unsplash.com/...)" />
            <button id="applyCustomWallpaperBtn">Apply URL</button>
          </div>

          <div id="unsplashGrid" class="wp-grid"></div>
        </div>
      </div>
    </div>

    <!-- Local API & Server Modal -->
    <div id="serverModal" class="modal">
      <div class="modal-box small">
        <div class="modal-header">
          <div class="modal-title">🔌 Local API &amp; Server Connection</div>
          <button id="serverCloseBtn" class="primary">✕ Close</button>
        </div>
        <div class="modal-body settings-body" style="display:flex;flex-direction:column;gap:12px">
          <div style="font-size:12.5px;color:var(--muted)">
            Connect the Windows 11 File Explorer UI to your local Node.js server or download the standalone server file.
          </div>
          <label for="apiBaseInput" style="font-size:12px;color:var(--muted)">Local API URL:</label>
          <div style="display:flex;gap:8px">
            <input id="apiBaseInput" class="server-input" type="text" placeholder="http://127.0.0.1:3456" />
            <button id="connectBtn" class="primary">Connect</button>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;padding-top:4px">
            <button id="downloadServerBtn" class="primary" title="Download standalone local-file-server.js to run the Local API on your machine">⬇ Download Local Server</button>
          </div>
        </div>
      </div>
    </div>

    <div id="toast" class="toast"></div>
  `;
}

/**
 * Render client-side JavaScript for Windows 11 Desktop, Explorer Tabs, Wallpapers & File Preview.
 */
function renderClientScript() {
  return `
    ${renderViewerClientScript()}
    ${renderEditorClientScript()}
    ${renderWin11IconHelpers()}
    const BUILTIN_WALLPAPERS = ${JSON.stringify(BUILTIN_WALLPAPERS)};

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
      tabs: [],
      activeTabId: null,
      roots: [],
      wallpaperUrl: localStorage.getItem('lfs_wallpaper_url') || BUILTIN_WALLPAPERS[0].url,
      unsplashPhotos: [],
      windowState: 'normal', // normal | maximized | minimized | closed
    };

    const el = {
      desktopScreen: document.getElementById('desktopScreen'),
      explorerWindow: document.getElementById('explorerWindow'),
      explorerTitlebar: document.getElementById('explorerTitlebar'),
      tabStrip: document.getElementById('tabStrip'),
      newTabBtn: document.getElementById('newTabBtn'),
      cmdNewTabBtn: document.getElementById('cmdNewTabBtn'),
      winMinBtn: document.getElementById('winMinBtn'),
      winMaxBtn: document.getElementById('winMaxBtn'),
      winCloseBtn: document.getElementById('winCloseBtn'),
      backBtn: document.getElementById('backBtn'),
      forwardBtn: document.getElementById('forwardBtn'),
      upBtn: document.getElementById('upBtn'),
      refreshBtn: document.getElementById('refreshBtn'),
      breadcrumbs: document.getElementById('breadcrumbs'),
      searchInput: document.getElementById('searchInput'),
      sortSelect: document.getElementById('sortSelect'),
      hiddenToggle: document.getElementById('hiddenToggle'),
      viewToggleBtn: document.getElementById('viewToggleBtn'),
      statusListBtn: document.getElementById('statusListBtn'),
      statusGridBtn: document.getElementById('statusGridBtn'),
      itemCountText: document.getElementById('itemCountText'),
      currentPathText: document.getElementById('currentPathText'),
      openCurrentVsCodeBtn: document.getElementById('openCurrentVsCodeBtn'),
      copyCurrentPathBtn: document.getElementById('copyCurrentPathBtn'),
      openWallpaperBtn: document.getElementById('openWallpaperBtn'),
      openServerBtn: document.getElementById('openServerBtn'),
      rootList: document.getElementById('rootList'),
      contentArea: document.getElementById('contentArea'),
      statusPill: document.getElementById('statusPill'),
      apiBaseInput: document.getElementById('apiBaseInput'),
      connectBtn: document.getElementById('connectBtn'),
      downloadServerBtn: document.getElementById('downloadServerBtn'),
      copyRunCmdBtn: document.getElementById('copyRunCmdBtn'),
      previewModal: document.getElementById('previewModal'),
      modalTitle: document.getElementById('modalTitle'),
      modalBody: document.getElementById('modalBody'),
      prevMediaBtn: document.getElementById('prevMediaBtn'),
      nextMediaBtn: document.getElementById('nextMediaBtn'),
      modalCopyPathBtn: document.getElementById('modalCopyPathBtn'),
      modalOpenTabBtn: document.getElementById('modalOpenTabBtn'),
      modalDownloadBtn: document.getElementById('modalDownloadBtn'),
      modalCloseBtn: document.getElementById('modalCloseBtn'),
      wallpaperModal: document.getElementById('wallpaperModal'),
      wallpaperCloseBtn: document.getElementById('wallpaperCloseBtn'),
      builtinWallpaperGrid: document.getElementById('builtinWallpaperGrid'),
      unsplashQueryInput: document.getElementById('unsplashQueryInput'),
      unsplashSearchBtn: document.getElementById('unsplashSearchBtn'),
      unsplashRandomBtn: document.getElementById('unsplashRandomBtn'),
      unsplashSourceBadge: document.getElementById('unsplashSourceBadge'),
      unsplashGrid: document.getElementById('unsplashGrid'),
      customWallpaperInput: document.getElementById('customWallpaperInput'),
      applyCustomWallpaperBtn: document.getElementById('applyCustomWallpaperBtn'),
      serverModal: document.getElementById('serverModal'),
      serverCloseBtn: document.getElementById('serverCloseBtn'),
      startMenu: document.getElementById('startMenu'),
      desktopCtxMenu: document.getElementById('desktopCtxMenu'),
      tbStartBtn: document.getElementById('tbStartBtn'),
      tbExplorerBtn: document.getElementById('tbExplorerBtn'),
      tbWallpaperBtn: document.getElementById('tbWallpaperBtn'),
      tbServerBtn: document.getElementById('tbServerBtn'),
      taskbarTime: document.getElementById('taskbarTime'),
      taskbarDate: document.getElementById('taskbarDate'),
      toast: document.getElementById('toast'),
    };

    function initWin11ChromeIcons() {
      document.getElementById('deskExplorerIcon').innerHTML = WIN11_SVG.explorer;
      document.getElementById('deskWallpaperIcon').innerHTML = WIN11_SVG.personalize;
      document.getElementById('deskServerIcon').innerHTML = WIN11_SVG.server;
      document.getElementById('winExplorerBadge').innerHTML = WIN11_SVG.explorer;
      document.getElementById('addressBarIcon').innerHTML = WIN11_SVG.folder;
      el.tbStartBtn.innerHTML = WIN11_SVG.logo;
      el.tbExplorerBtn.innerHTML = WIN11_SVG.explorer;
      el.tbWallpaperBtn.innerHTML = WIN11_SVG.personalize;
      el.tbServerBtn.innerHTML = WIN11_SVG.server;
      document.getElementById('startExplorerIcon').innerHTML = WIN11_SVG.explorer;
      document.getElementById('startWallpaperIcon').innerHTML = WIN11_SVG.personalize;
      document.getElementById('startServerIcon').innerHTML = WIN11_SVG.server;
    }

    function updateTaskbarClock() {
      const now = new Date();
      el.taskbarTime.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      el.taskbarDate.textContent = now.toLocaleDateString();
    }

    function showToast(message) {
      el.toast.textContent = message;
      el.toast.classList.add('show');
      setTimeout(() => el.toast.classList.remove('show'), 2200);
    }

    function applyWallpaper(url, label) {
      if (!url) return;
      state.wallpaperUrl = url;
      localStorage.setItem('lfs_wallpaper_url', url);
      el.desktopScreen.style.backgroundImage = 'url("' + url.replace(/"/g, '%22') + '")';
      renderBuiltinWallpapers();
      if (label) showToast('Wallpaper applied: ' + label);
    }

    function renderBuiltinWallpapers() {
      el.builtinWallpaperGrid.innerHTML = '';
      BUILTIN_WALLPAPERS.forEach((wp) => {
        const card = document.createElement('div');
        card.className = 'wp-card' + (state.wallpaperUrl === wp.url ? ' active' : '');
        card.innerHTML =
          '<img src="' + wp.url + '" alt="' + escapeHtml(wp.name) + '" />' +
          '<div class="wp-card-label">' + escapeHtml(wp.name) + '</div>';
        card.onclick = () => applyWallpaper(wp.url, wp.name);
        el.builtinWallpaperGrid.appendChild(card);
      });
    }

    async function searchUnsplash(query, pickRandom = false) {
      const q = (query || el.unsplashQueryInput.value || 'windows 11 abstract').trim();
      el.unsplashGrid.innerHTML = '<div class="empty" style="grid-column:1/-1;padding:24px">Loading wallpapers from Unsplash.com...</div>';
      try {
        const page = pickRandom ? Math.floor(Math.random() * 5) + 1 : 1;
        const data = await apiFetch('/api/unsplash', { query: q, page: String(page) });
        state.unsplashPhotos = data.photos || [];
        el.unsplashSourceBadge.textContent = data.source === 'unsplash' ? 'Live from Unsplash.com' : 'Curated Unsplash Collection';
        renderUnsplashGrid();
        if (pickRandom && state.unsplashPhotos.length) {
          const picked = state.unsplashPhotos[Math.floor(Math.random() * state.unsplashPhotos.length)];
          applyWallpaper(picked.fullUrl, picked.title + ' (Unsplash)');
        }
      } catch (err) {
        el.unsplashGrid.innerHTML = '<div class="empty" style="grid-column:1/-1">Could not load Unsplash: ' + escapeHtml(err.message) + '</div>';
      }
    }

    function renderUnsplashGrid() {
      el.unsplashGrid.innerHTML = '';
      if (!state.unsplashPhotos.length) {
        el.unsplashGrid.innerHTML = '<div class="empty" style="grid-column:1/-1">No Unsplash photos found. Try another keyword.</div>';
        return;
      }
      state.unsplashPhotos.forEach((photo) => {
        const card = document.createElement('div');
        card.className = 'wp-card' + (state.wallpaperUrl === photo.fullUrl ? ' active' : '');
        card.title = photo.title + ' — Photo by ' + photo.author;
        card.innerHTML =
          '<img src="' + escapeHtml(photo.thumbUrl) + '" alt="' + escapeHtml(photo.title) + '" loading="lazy" />' +
          '<div class="wp-card-label">' + escapeHtml(photo.author) + ' • Unsplash</div>';
        card.onclick = () => {
          applyWallpaper(photo.fullUrl, photo.title);
          renderUnsplashGrid();
        };
        el.unsplashGrid.appendChild(card);
      });
    }

    function setExplorerWindowState(nextState) {
      state.windowState = nextState;
      el.explorerWindow.classList.remove('maximized', 'minimized', 'closed');
      if (nextState === 'maximized') {
        el.explorerWindow.classList.add('maximized');
        el.tbExplorerBtn.classList.add('active');
      } else if (nextState === 'minimized') {
        el.explorerWindow.classList.add('minimized');
        el.tbExplorerBtn.classList.add('active');
      } else if (nextState === 'closed') {
        el.explorerWindow.classList.add('closed');
        el.tbExplorerBtn.classList.remove('active');
      } else {
        el.tbExplorerBtn.classList.add('active');
      }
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

    function getActiveTab() {
      return state.tabs.find((t) => t.id === state.activeTabId) || null;
    }

    function getFolderTitle(relativePath, fullPath) {
      if (!relativePath || relativePath === '.') {
        if (fullPath) {
          const parts = fullPath.split(/[\\\\/]/).filter(Boolean);
          return parts[parts.length - 1] || 'Home';
        }
        return 'Home';
      }
      const parts = relativePath.split('/').filter(Boolean);
      return parts[parts.length - 1] || 'Home';
    }

    function createTab(initialPath = '', switchTo = true) {
      const id = 'tab-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
      const tab = {
        id,
        path: initialPath,
        title: getFolderTitle(initialPath),
        history: [initialPath],
        historyIndex: 0,
      };
      state.tabs.push(tab);
      if (switchTo) {
        state.activeTabId = id;
        renderTabs();
        browse(initialPath, { recordHistory: false });
      } else {
        renderTabs();
      }
      return tab;
    }

    function switchTab(tabId) {
      const tab = state.tabs.find((t) => t.id === tabId);
      if (!tab) return;
      state.activeTabId = tabId;
      renderTabs();
      browse(tab.path, { recordHistory: false });
    }

    function closeTab(tabId) {
      if (state.tabs.length <= 1) {
        setExplorerWindowState('closed');
        return;
      }
      const idx = state.tabs.findIndex((t) => t.id === tabId);
      if (idx === -1) return;
      state.tabs.splice(idx, 1);
      if (state.activeTabId === tabId) {
        const nextTab = state.tabs[Math.min(idx, state.tabs.length - 1)];
        state.activeTabId = nextTab.id;
        browse(nextTab.path, { recordHistory: false });
      }
      renderTabs();
    }

    function renderTabs() {
      el.tabStrip.innerHTML = '';
      state.tabs.forEach((tab) => {
        const tabEl = document.createElement('div');
        tabEl.className = 'win-tab' + (tab.id === state.activeTabId ? ' active' : '');
        tabEl.innerHTML =
          '<span class="w11-icon" style="width:15px;height:15px">' + WIN11_SVG.folder + '</span>' +
          '<span class="win-tab-title"></span>' +
          '<button class="win-tab-close" title="Close tab">✕</button>';
        tabEl.querySelector('.win-tab-title').textContent = tab.title || 'Home';
        tabEl.onclick = () => switchTab(tab.id);
        tabEl.querySelector('.win-tab-close').onclick = (e) => {
          e.stopPropagation();
          closeTab(tab.id);
        };
        el.tabStrip.appendChild(tabEl);
      });
    }

    function updateNavButtons() {
      const tab = getActiveTab();
      el.backBtn.disabled = !tab || tab.historyIndex <= 0;
      el.forwardBtn.disabled = !tab || tab.historyIndex >= tab.history.length - 1;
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
        if (!state.tabs.length) {
          createTab('', true);
        } else {
          const active = getActiveTab();
          await browse(active ? active.path : '', { recordHistory: false });
        }
      } catch (err) {
        el.statusPill.textContent = 'Offline';
        el.statusPill.classList.add('offline');
        el.contentArea.innerHTML = '<div class="empty">Cannot connect to Local API: ' + escapeHtml(err.message) + '</div>';
      }
    }

    async function loadRoots() {
      const data = await apiFetch('/api/roots');
      state.roots = data.roots || [];
      renderRoots();
    }

    function renderRoots() {
      el.rootList.innerHTML = '';
      state.roots.forEach((root) => {
        const target = root.relativePath === '.' ? '' : root.relativePath;
        const btn = document.createElement('button');
        btn.className = 'root-item' + (state.currentRelativePath === target ? ' active' : '');
        const iconSvg = target === '' ? WIN11_SVG.thisPc : WIN11_SVG.folder;
        btn.innerHTML =
          '<span class="w11-icon" style="width:18px;height:18px">' + iconSvg + '</span>' +
          '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + escapeHtml(root.label) + '</span>';
        btn.onclick = () => browse(target);
        el.rootList.appendChild(btn);
      });
    }

    function resolveEntryCategory(entry) {
      if (entry.isDirectory) return 'folder';
      const name = String(entry.name || '');
      const dotIdx = name.lastIndexOf('.');
      const ext = (entry.extension || (dotIdx >= 0 ? name.slice(dotIdx) : '')).toLowerCase();
      if (ext === '.csv' || ext === '.tsv') return 'csv';
      if (ext === '.md' || ext === '.markdown') return 'markdown';
      if (ext === '.doc' || ext === '.docx' || ext === '.odt' || ext === '.rtf') return 'word';
      if (ext === '.xls' || ext === '.xlsx' || ext === '.xlsm' || ext === '.ods') return 'excel';
      if (ext === '.ppt' || ext === '.pptx' || ext === '.odp') return 'powerpoint';
      return entry.category || 'other';
    }

    async function browse(relativePath, opts = {}) {
      const recordHistory = opts.recordHistory !== false;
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

        const tab = getActiveTab();
        if (tab) {
          tab.path = state.currentRelativePath;
          tab.title = getFolderTitle(state.currentRelativePath, data.currentPath);
          if (recordHistory) {
            const cur = tab.history[tab.historyIndex];
            if (cur !== state.currentRelativePath) {
              tab.history = tab.history.slice(0, tab.historyIndex + 1);
              tab.history.push(state.currentRelativePath);
              tab.historyIndex = tab.history.length - 1;
            }
          }
          renderTabs();
        }
        updateNavButtons();
        el.currentPathText.textContent = data.currentPath;
        el.upBtn.disabled = !data.parentPath;
        renderRoots();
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
          sep.className = 'crumb-sep';
          sep.textContent = '›';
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
      el.itemCountText.textContent = list.length + (list.length === 1 ? ' item' : ' items');

      if (!list.length) {
        el.contentArea.innerHTML = '<div class="empty">This folder is empty.</div>';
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
      table.innerHTML = '<thead><tr><th>Name</th><th>Type</th><th>Size</th><th>Date modified</th><th style="text-align:right">Actions</th></tr></thead><tbody></tbody>';
      const tbody = table.querySelector('tbody');

      list.forEach((entry) => {
        const tr = document.createElement('tr');
        const modified = entry.modifiedAt ? new Date(entry.modifiedAt).toLocaleString() : '—';
        tr.innerHTML =
          '<td><div class="name-cell">' + getWin11IconSvg(entry, 20) + '<span class="file-name"></span></div></td>' +
          '<td style="color:var(--muted)">' + escapeHtml(entry.category) + '</td>' +
          '<td style="color:var(--muted)">' + (entry.isDirectory ? '—' : formatSize(entry.size)) + '</td>' +
          '<td style="color:var(--muted)">' + escapeHtml(modified) + '</td>' +
          '<td><div class="actions-cell"></div></td>';

        tr.querySelector('.file-name').textContent = entry.name;
        tr.querySelector('.name-cell').onclick = () => openEntry(entry);

        const actions = tr.querySelector('.actions-cell');
        const copyBtn = document.createElement('button');
        copyBtn.textContent = '📋 Copy';
        copyBtn.title = 'Copy full path';
        copyBtn.onclick = (e) => { e.stopPropagation(); copyText(entry.path); };
        actions.appendChild(copyBtn);

        if (entry.isDirectory) {
          const tabBtn = document.createElement('button');
          tabBtn.textContent = '＋ Tab';
          tabBtn.title = 'Open folder in new tab';
          tabBtn.onclick = (e) => { e.stopPropagation(); createTab(entry.relativePath, true); };
          actions.appendChild(tabBtn);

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
          '<div class="card-icon">' + getWin11IconSvg(entry, 44) + '</div>' +
          '<div class="card-name"></div>' +
          '<div class="card-meta">' + (entry.isDirectory ? 'File folder' : formatSize(entry.size)) + '</div>' +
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
      el.modalBody._activeSaveHandler = null;
      el.modalBody.innerHTML = '';
      el.modalBody.style.padding = ['csv', 'word', 'excel', 'powerpoint', 'markdown'].includes(entry.category) ? '0' : '12px';

      function mountModeSwitcher(modes, initialMode, onSwitch) {
        const outer = document.createElement('div');
        outer.className = 'editor-shell';
        const bar = document.createElement('div');
        bar.className = 'editor-toolbar';
        bar.style.background = 'rgba(15,23,42,0.95)';
        const group = document.createElement('div');
        group.className = 'editor-toolbar-group';
        const stage = document.createElement('div');
        stage.style.flex = '1';
        stage.style.minHeight = '0';
        stage.style.display = 'flex';
        stage.style.flexDirection = 'column';
        stage.style.overflow = 'hidden';

        modes.forEach((m) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'editor-btn' + (m.id === initialMode ? ' active' : '');
          btn.textContent = m.label;
          btn.onclick = () => {
            group.querySelectorAll('.editor-btn').forEach((b) => b.classList.remove('active'));
            btn.classList.add('active');
            el.modalBody._activeSaveHandler = null;
            onSwitch(m.id, stage);
          };
          group.appendChild(btn);
        });

        bar.appendChild(group);
        outer.appendChild(bar);
        outer.appendChild(stage);
        el.modalBody.appendChild(outer);
        onSwitch(initialMode, stage);
      }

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
      } else if (entry.category === 'markdown') {
        el.modalBody.innerHTML = '<div class="empty">Loading Markdown editor...</div>';
        try {
          const text = await fetch(fileUrl).then((r) => r.text());
          renderMarkdownEditor(el.modalBody, text, entry);
        } catch (err) {
          el.modalBody.innerHTML = '<div class="empty">Failed to load Markdown: ' + escapeHtml(err.message) + '</div>';
        }
      } else if (entry.category === 'csv') {
        mountModeSwitcher(
          [
            { id: 'preview', label: '👁 Preview' },
            { id: 'edit', label: '✏️ Edit CSV' },
            { id: 'onlyoffice', label: '🧩 OnlyOffice Web' },
          ],
          'preview',
          async (mode, stage) => {
            if (mode === 'onlyoffice') {
              await renderOnlyOfficeEditor(stage, entry);
              return;
            }
            stage.innerHTML = '<div class="empty">Loading CSV...</div>';
            try {
              const text = await fetch(fileUrl).then((r) => r.text());
              if (mode === 'edit') {
                await renderCsvEditor(stage, text, entry);
                el.modalBody._activeSaveHandler = stage._activeSaveHandler;
              } else {
                renderCsvViewer(stage, text, entry);
              }
            } catch (err) {
              stage.innerHTML = '<div class="empty">Failed to load CSV: ' + escapeHtml(err.message) + '</div>';
            }
          }
        );
      } else if (entry.category === 'excel' || entry.category === 'word' || entry.category === 'powerpoint') {
        mountModeSwitcher(
          [
            { id: 'preview', label: '👁 Preview' },
            { id: 'edit', label: '✏️ Built-in Editor' },
            { id: 'onlyoffice', label: '🧩 OnlyOffice Web' },
          ],
          'preview',
          async (mode, stage) => {
            if (mode === 'onlyoffice') {
              await renderOnlyOfficeEditor(stage, entry);
              return;
            }
            stage.innerHTML = '<div class="empty">Loading ' + escapeHtml(entry.category) + '...</div>';
            try {
              const buffer = await fetch(fileUrl).then((r) => {
                if (!r.ok) throw new Error('HTTP ' + r.status);
                return r.arrayBuffer();
              });
              if (mode === 'edit') {
                if (entry.category === 'excel') await renderExcelEditor(stage, buffer, entry, downloadUrl);
                else if (entry.category === 'word') await renderWordEditor(stage, buffer, entry, downloadUrl);
                else await renderPowerPointEditor(stage, buffer, entry, downloadUrl);
                el.modalBody._activeSaveHandler = stage._activeSaveHandler;
              } else {
                if (entry.category === 'excel') await renderExcelViewer(stage, buffer, entry, downloadUrl);
                else if (entry.category === 'word') await renderWordViewer(stage, buffer, entry, downloadUrl);
                else await renderPowerPointViewer(stage, buffer, entry, downloadUrl);
              }
            } catch (err) {
              renderUnsupportedOfficeNotice(
                stage,
                entry,
                downloadUrl,
                'Could not load this file in browser: ' + err.message
              );
            }
          }
        );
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
      if (window._activeOnlyOfficeEditor && typeof window._activeOnlyOfficeEditor.destroyEditor === 'function') {
        try { window._activeOnlyOfficeEditor.destroyEditor(); } catch {}
        window._activeOnlyOfficeEditor = null;
      }
      el.modalBody._activeSaveHandler = null;
      cleanupViewerResources(el.modalBody);
      el.previewModal.classList.remove('open');
      el.modalBody.innerHTML = '';
    }

    function navigateMedia(delta) {
      if (!state.previewableEntries.length || state.previewIndex < 0) return;
      const nextIdx = (state.previewIndex + delta + state.previewableEntries.length) % state.previewableEntries.length;
      openPreview(state.previewableEntries[nextIdx]);
    }

    function openWallpaperStudio() {
      el.startMenu.classList.remove('open');
      renderBuiltinWallpapers();
      el.wallpaperModal.classList.add('open');
      if (!state.unsplashPhotos.length) {
        searchUnsplash(el.unsplashQueryInput.value, false);
      }
    }

    function openServerSettings() {
      el.startMenu.classList.remove('open');
      el.serverModal.classList.add('open');
    }

    function setViewMode(mode) {
      state.viewMode = mode;
      el.viewToggleBtn.textContent = mode === 'list' ? 'Grid' : 'List';
      renderEntries();
    }

    // Window dragging on titlebar
    (function enableWindowDrag() {
      let dragging = false;
      let startX = 0;
      let startY = 0;
      let origLeft = 0;
      let origTop = 0;

      el.explorerTitlebar.addEventListener('mousedown', (e) => {
        if (e.target.closest('.win-tab, .win-new-tab-btn, .win-ctrl-btn')) return;
        if (state.windowState === 'maximized') return;
        dragging = true;
        const rect = el.explorerWindow.getBoundingClientRect();
        startX = e.clientX;
        startY = e.clientY;
        origLeft = rect.left;
        origTop = rect.top;
      });

      window.addEventListener('mousemove', (e) => {
        if (!dragging) return;
        const nextLeft = Math.max(0, origLeft + (e.clientX - startX));
        const nextTop = Math.max(0, origTop + (e.clientY - startY));
        el.explorerWindow.style.left = nextLeft + 'px';
        el.explorerWindow.style.top = nextTop + 'px';
      });

      window.addEventListener('mouseup', () => { dragging = false; });

      el.explorerTitlebar.addEventListener('dblclick', (e) => {
        if (e.target.closest('.win-tab, .win-new-tab-btn, .win-ctrl-btn')) return;
        setExplorerWindowState(state.windowState === 'maximized' ? 'normal' : 'maximized');
      });
    })();

    // Event bindings
    el.newTabBtn.onclick = () => createTab(state.currentRelativePath, true);
    el.cmdNewTabBtn.onclick = () => createTab(state.currentRelativePath, true);
    el.winMinBtn.onclick = () => setExplorerWindowState('minimized');
    el.winMaxBtn.onclick = () => setExplorerWindowState(state.windowState === 'maximized' ? 'normal' : 'maximized');
    el.winCloseBtn.onclick = () => setExplorerWindowState('closed');

    el.backBtn.onclick = () => {
      const tab = getActiveTab();
      if (!tab || tab.historyIndex <= 0) return;
      tab.historyIndex -= 1;
      browse(tab.history[tab.historyIndex], { recordHistory: false });
    };
    el.forwardBtn.onclick = () => {
      const tab = getActiveTab();
      if (!tab || tab.historyIndex >= tab.history.length - 1) return;
      tab.historyIndex += 1;
      browse(tab.history[tab.historyIndex], { recordHistory: false });
    };
    el.upBtn.onclick = () => {
      const crumbs = el.breadcrumbs.querySelectorAll('.crumb');
      if (crumbs.length >= 2) crumbs[crumbs.length - 2].click();
    };
    el.refreshBtn.onclick = () => browse(state.currentRelativePath, { recordHistory: false });

    el.searchInput.oninput = (e) => { state.search = e.target.value; renderEntries(); };
    el.sortSelect.onchange = (e) => { state.sortBy = e.target.value; renderEntries(); };
    el.hiddenToggle.onchange = (e) => { state.showHidden = e.target.checked; el.refreshBtn.click(); };
    el.viewToggleBtn.onclick = () => setViewMode(state.viewMode === 'list' ? 'grid' : 'list');
    el.statusListBtn.onclick = () => setViewMode('list');
    el.statusGridBtn.onclick = () => setViewMode('grid');

    el.openCurrentVsCodeBtn.onclick = () => {
      if (!state.currentPath) {
        showToast('Error: No folder loaded');
        return;
      }
      openInVsCode(state.currentRelativePath, state.currentPath);
    };
    el.copyCurrentPathBtn.onclick = () => copyText(state.currentPath, 'Folder path copied');
    el.openWallpaperBtn.onclick = openWallpaperStudio;
    el.openServerBtn.onclick = openServerSettings;
    el.statusPill.onclick = openServerSettings;

    el.connectBtn.onclick = () => {
      state.apiBase = normalizeBase(el.apiBaseInput.value || window.location.origin);
      localStorage.setItem('lfs_api_base', state.apiBase);
      el.serverModal.classList.remove('open');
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

    // Desktop & Taskbar & Start Menu
    document.getElementById('deskExplorerBtn').onclick = () => setExplorerWindowState(state.windowState === 'maximized' ? 'maximized' : 'normal');
    document.getElementById('deskWallpaperBtn').onclick = openWallpaperStudio;
    document.getElementById('deskServerBtn').onclick = openServerSettings;

    el.tbStartBtn.onclick = (e) => {
      e.stopPropagation();
      el.startMenu.classList.toggle('open');
    };
    el.tbExplorerBtn.onclick = () => {
      if (state.windowState === 'closed' || state.windowState === 'minimized') {
        setExplorerWindowState('normal');
      } else {
        setExplorerWindowState('minimized');
      }
    };
    el.tbWallpaperBtn.onclick = openWallpaperStudio;
    el.tbServerBtn.onclick = openServerSettings;

    document.getElementById('startExplorerBtn').onclick = () => {
      el.startMenu.classList.remove('open');
      setExplorerWindowState('normal');
    };
    document.getElementById('startWallpaperBtn').onclick = openWallpaperStudio;
    document.getElementById('startServerBtn').onclick = openServerSettings;

    // Desktop context menu
    el.desktopScreen.addEventListener('contextmenu', (e) => {
      if (e.target.closest('.explorer-window, .desktop-icon')) return;
      e.preventDefault();
      el.desktopCtxMenu.style.left = Math.min(e.clientX, window.innerWidth - 220) + 'px';
      el.desktopCtxMenu.style.top = Math.min(e.clientY, window.innerHeight - 170) + 'px';
      el.desktopCtxMenu.classList.add('open');
    });
    document.getElementById('ctxOpenExplorer').onclick = () => {
      el.desktopCtxMenu.classList.remove('open');
      setExplorerWindowState('normal');
    };
    document.getElementById('ctxPersonalize').onclick = () => {
      el.desktopCtxMenu.classList.remove('open');
      openWallpaperStudio();
    };
    document.getElementById('ctxRefresh').onclick = () => {
      el.desktopCtxMenu.classList.remove('open');
      el.refreshBtn.click();
    };
    document.addEventListener('click', (e) => {
      if (!e.target.closest('#startMenu, #tbStartBtn')) el.startMenu.classList.remove('open');
      if (!e.target.closest('#desktopCtxMenu')) el.desktopCtxMenu.classList.remove('open');
    });

    // Wallpaper & Unsplash modal events
    el.wallpaperCloseBtn.onclick = () => el.wallpaperModal.classList.remove('open');
    el.wallpaperModal.onclick = (e) => { if (e.target === el.wallpaperModal) el.wallpaperModal.classList.remove('open'); };
    el.unsplashSearchBtn.onclick = () => searchUnsplash(el.unsplashQueryInput.value, false);
    el.unsplashRandomBtn.onclick = () => searchUnsplash(el.unsplashQueryInput.value, true);
    el.unsplashQueryInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') searchUnsplash(el.unsplashQueryInput.value, false);
    });
    document.querySelectorAll('.wp-chip').forEach((chip) => {
      chip.onclick = () => {
        const q = chip.getAttribute('data-wp-query');
        el.unsplashQueryInput.value = q;
        searchUnsplash(q, false);
      };
    });
    el.applyCustomWallpaperBtn.onclick = () => {
      const url = el.customWallpaperInput.value.trim();
      if (!url) return showToast('Please enter a valid image URL');
      applyWallpaper(url, 'Custom Unsplash URL');
    };

    // Server modal events
    el.serverCloseBtn.onclick = () => el.serverModal.classList.remove('open');
    el.serverModal.onclick = (e) => { if (e.target === el.serverModal) el.serverModal.classList.remove('open'); };

    // Preview modal events
    el.modalCloseBtn.onclick = closePreview;
    el.prevMediaBtn.onclick = () => navigateMedia(-1);
    el.nextMediaBtn.onclick = () => navigateMedia(1);
    el.previewModal.onclick = (e) => { if (e.target === el.previewModal) closePreview(); };

    document.addEventListener('keydown', (e) => {
      if (el.previewModal.classList.contains('open')) {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
          if (typeof el.modalBody._activeSaveHandler === 'function') {
            e.preventDefault();
            el.modalBody._activeSaveHandler();
          }
          return;
        }
        const activeTag = document.activeElement ? document.activeElement.tagName : '';
        const isEditing =
          activeTag === 'INPUT' ||
          activeTag === 'TEXTAREA' ||
          activeTag === 'SELECT' ||
          (document.activeElement && document.activeElement.isContentEditable);
        if (e.key === 'Escape') closePreview();
        if (!isEditing && e.key === 'ArrowLeft') navigateMedia(-1);
        if (!isEditing && e.key === 'ArrowRight') navigateMedia(1);
      } else if (e.key === 'Escape') {
        el.wallpaperModal.classList.remove('open');
        el.serverModal.classList.remove('open');
        el.startMenu.classList.remove('open');
      }
    });

    // Boot Windows 11 Desktop & Explorer
    initWin11ChromeIcons();
    applyWallpaper(state.wallpaperUrl);
    updateTaskbarClock();
    setInterval(updateTaskbarClock, 1000);
    checkHealthAndLoad();
  `;
}

/**
 * Generate the complete standalone HTML page for the Windows 11 File Explorer UI.
 */
function generateHtml() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Windows 11 — Local File Manager</title>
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
  saveFileBuffer,
  streamFileResponse,
} = require('./filesystem');
const {
  buildOnlyOfficeConfig,
  checkOnlyOfficeStatus,
  handleOnlyOfficeCallback,
} = require('./onlyoffice');
const { generateHtml } = require('./htmlGenerator');
const { applyCorsHeaders } = require('./security');
const { CURATED_UNSPLASH_PHOTOS } = require('./win11Assets');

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
 * Read the full incoming request body as a Buffer.
 */
function readRequestBody(req, maxBytes = 100 * 1024 * 1024) {
  if (Buffer.isBuffer(req.body)) return Promise.resolve(req.body);
  if (typeof req.body === 'string') return Promise.resolve(Buffer.from(req.body, 'utf8'));
  if (req.body && typeof req.body === 'object') {
    return Promise.resolve(Buffer.from(JSON.stringify(req.body), 'utf8'));
  }

  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      total += buf.length;
      if (total > maxBytes) {
        const err = new Error('Request payload too large.');
        err.statusCode = 413;
        reject(err);
        req.destroy();
        return;
      }
      chunks.push(buf);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function filterCuratedUnsplash(query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return CURATED_UNSPLASH_PHOTOS;
  const matches = CURATED_UNSPLASH_PHOTOS.filter((item) => {
    const haystack = (item.title + ' ' + item.tags.join(' ')).toLowerCase();
    return haystack.includes(q);
  });
  return matches.length ? matches : CURATED_UNSPLASH_PHOTOS;
}

/**
 * Search Unsplash.com photos for desktop wallpapers, with curated fallback.
 */
async function searchUnsplashWallpapers(query, page = 1, fetchImpl = globalThis.fetch) {
  const cleanQuery = String(query || 'windows 11 abstract').trim() || 'windows 11 abstract';
  const safePage = Math.max(1, Number(page) || 1);

  if (typeof fetchImpl !== 'function') {
    return { source: 'curated', query: cleanQuery, page: safePage, photos: filterCuratedUnsplash(cleanQuery) };
  }

  try {
    const accessKey = process.env.UNSPLASH_ACCESS_KEY;
    const endpoint = accessKey
      ? `https://api.unsplash.com/search/photos?query=${encodeURIComponent(cleanQuery)}&page=${safePage}&per_page=12&orientation=landscape`
      : `https://unsplash.com/napi/search/photos?query=${encodeURIComponent(cleanQuery)}&page=${safePage}&per_page=12&orientation=landscape`;

    const headers = {
      Accept: 'application/json',
      'User-Agent': 'local-file-server-on-browser/1.0',
    };
    if (accessKey) {
      headers.Authorization = `Client-ID ${accessKey}`;
    }

    const res = await fetchImpl(endpoint, { headers });
    if (!res.ok) {
      throw new Error(`Unsplash HTTP ${res.status}`);
    }
    const data = await res.json();
    const results = Array.isArray(data.results) ? data.results : [];
    const photos = results
      .filter((item) => item && item.urls && (item.urls.regular || item.urls.full))
      .map((item) => ({
        id: String(item.id || Math.random().toString(36).slice(2)),
        title: item.alt_description || item.description || cleanQuery,
        author: (item.user && item.user.name) || 'Unsplash Creator',
        authorUrl: (item.user && item.user.links && item.user.links.html) || 'https://unsplash.com',
        thumbUrl: item.urls.small || item.urls.regular,
        fullUrl: item.urls.full || item.urls.regular,
      }));

    if (!photos.length) {
      return { source: 'curated', query: cleanQuery, page: safePage, photos: filterCuratedUnsplash(cleanQuery) };
    }

    return { source: 'unsplash', query: cleanQuery, page: safePage, photos };
  } catch {
    return { source: 'curated', query: cleanQuery, page: safePage, photos: filterCuratedUnsplash(cleanQuery) };
  }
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

  if (
    (req.method === 'PUT' && pathname === '/api/file') ||
    (req.method === 'POST' && pathname === '/api/file/save')
  ) {
    try {
      const reqPath = parsedUrl.searchParams.get('path');
      if (!reqPath) {
        sendJson(res, 400, { error: 'Missing required "path" query parameter.' });
        return;
      }
      const rawBody = await readRequestBody(req);
      const contentType = String(req.headers['content-type'] || '').toLowerCase();
      let fileBuffer = rawBody;

      if (contentType.includes('application/json')) {
        let parsed;
        try {
          parsed = JSON.parse(rawBody.toString('utf8') || '{}');
        } catch {
          sendJson(res, 400, { error: 'Invalid JSON body.' });
          return;
        }
        if (typeof parsed.content !== 'string') {
          sendJson(res, 400, { error: 'Missing string "content" field in JSON body.' });
          return;
        }
        const encoding = parsed.encoding === 'base64' ? 'base64' : 'utf8';
        fileBuffer = Buffer.from(parsed.content, encoding);
      }

      const saved = await saveFileBuffer(reqPath, rootDir, fileBuffer);
      sendJson(res, 200, saved);
    } catch (err) {
      const status = err.statusCode || 500;
      sendJson(res, status, { error: err.message || 'Internal server error' });
    }
    return;
  }

  if (req.method === 'POST' && pathname === '/api/onlyoffice/config') {
    try {
      const rawBody = await readRequestBody(req);
      let body = {};
      try {
        body = JSON.parse(rawBody.toString('utf8') || '{}');
      } catch {
        sendJson(res, 400, { error: 'Invalid JSON body.' });
        return;
      }
      const reqPath = body.path || parsedUrl.searchParams.get('path');
      if (!reqPath) {
        sendJson(res, 400, { error: 'Missing required "path" parameter.' });
        return;
      }
      const serverBase = body.publicServerUrl || `http://${req.headers.host || '127.0.0.1:3456'}`;
      const result = await buildOnlyOfficeConfig({
        requestedPath: reqPath,
        rootDir,
        serverBase,
        onlyofficeUrl: body.onlyofficeUrl,
        jwtSecret: body.jwtSecret,
        mode: body.mode || 'edit',
        userName: body.userName,
      });
      sendJson(res, 200, result);
    } catch (err) {
      const status = err.statusCode || 500;
      sendJson(res, status, { error: err.message || 'Internal server error' });
    }
    return;
  }

  if (req.method === 'POST' && pathname === '/api/onlyoffice/callback') {
    try {
      const reqPath = parsedUrl.searchParams.get('path');
      if (!reqPath) {
        sendJson(res, 400, { error: 1, message: 'Missing required "path" query parameter.' });
        return;
      }
      const rawBody = await readRequestBody(req);
      const onlyofficeUrl = parsedUrl.searchParams.get('onlyofficeUrl') || '';
      const result = await handleOnlyOfficeCallback({
        requestedPath: reqPath,
        rootDir,
        body: rawBody.toString('utf8'),
        onlyofficeUrl,
        fetchImpl: options.fetchFn,
      });
      sendJson(res, 200, result);
    } catch (err) {
      const status = err.statusCode || 500;
      sendJson(res, status, { error: 1, message: err.message || 'Callback failed' });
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

    if (pathname === '/api/onlyoffice/status') {
      const targetUrl = parsedUrl.searchParams.get('url') || '';
      const status = await checkOnlyOfficeStatus(targetUrl, options.fetchFn);
      sendJson(res, 200, status);
      return;
    }

    if (pathname === '/api/unsplash') {
      const query = parsedUrl.searchParams.get('query') || 'windows 11 abstract';
      const page = parsedUrl.searchParams.get('page') || '1';
      const payload = await searchUnsplashWallpapers(query, page, options.fetchFn);
      sendJson(res, 200, payload);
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

