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
 * Check if a directory (or any ancestor directory) contains a .git entry.
 */
async function hasGitInAncestors(dirPath) {
  let current = path.resolve(dirPath);
  while (true) {
    try {
      await fsp.access(path.join(current, '.git'));
      return true;
    } catch {
      const parent = path.dirname(current);
      if (parent === current) return false;
      current = parent;
    }
  }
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

  let hasGit = false;
  if (isDirectory && !dirent.name.startsWith('.')) {
    try {
      await fsp.access(path.join(fullPath, '.git'));
      hasGit = true;
    } catch {
      hasGit = false;
    }
  }

  const relativePath = path.relative(rootDir, fullPath) || '.';
  const category = isDirectory ? 'folder' : getFileCategory(fullPath);

  return {
    name: dirent.name,
    path: fullPath,
    relativePath,
    isDirectory,
    hasGit,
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

  const isGitRepo = await hasGitInAncestors(targetPath);

  return {
    rootDir,
    currentPath: targetPath,
    relativePath: relativeCurrent || '.',
    parentPath,
    isGitRepo,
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
 * Launch Ghostty or system Terminal for the given folder path.
 */
async function launchTerminal(targetPath, app = 'auto') {
  const preferred = String(app || 'auto').toLowerCase();

  if (process.platform === 'darwin') {
    const ghosttyPaths = [
      '/Applications/Ghostty.app',
      path.join(os.homedir(), 'Applications', 'Ghostty.app'),
    ];
    const hasGhostty = ghosttyPaths.some((p) => fs.existsSync(p));

    if (preferred === 'ghostty') {
      if (!hasGhostty) {
        const error = new Error('Ghostty.app was not found in /Applications or ~/Applications.');
        error.statusCode = 404;
        throw error;
      }
      await spawnDetached('open', ['-a', 'Ghostty', targetPath]);
      return 'ghostty';
    }

    if (preferred === 'terminal') {
      await spawnDetached('open', ['-a', 'Terminal', targetPath]);
      return 'terminal';
    }

    if (hasGhostty) {
      await spawnDetached('open', ['-a', 'Ghostty', targetPath]);
      return 'ghostty';
    }
    await spawnDetached('open', ['-a', 'Terminal', targetPath]);
    return 'terminal';
  }

  if (process.platform === 'win32') {
    try {
      await spawnDetached('wt.exe', ['-d', targetPath]);
      return 'windows-terminal';
    } catch {
      await spawnDetached('cmd.exe', ['/c', 'start', 'cmd', '/K', `cd /d "${targetPath}"`]);
      return 'cmd';
    }
  }

  const candidates = preferred === 'ghostty'
    ? [['ghostty', [`--working-directory=${targetPath}`]]]
    : preferred === 'terminal'
      ? [['x-terminal-emulator', ['--working-directory', targetPath]], ['gnome-terminal', ['--working-directory', targetPath]]]
      : [['ghostty', [`--working-directory=${targetPath}`]], ['x-terminal-emulator', ['--working-directory', targetPath]], ['gnome-terminal', ['--working-directory', targetPath]]];

  for (const [cmd, args] of candidates) {
    try {
      await spawnDetached(cmd, args);
      return cmd;
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }
  }
  const error = new Error('No supported terminal emulator (Ghostty/Terminal) was found.');
  error.statusCode = 500;
  throw error;
}

/**
 * Validate a folder inside rootDir and open it in Ghostty or Terminal.
 */
async function openFolderInTerminal(requestedPath, rootDir, options = {}) {
  if (IS_VERCEL) {
    const error = new Error('Opening a local terminal is only supported on a local server.');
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

  const launcher = options.launchTerminal || launchTerminal;
  const launchedApp = await launcher(targetPath, options.app || 'auto');
  return { path: targetPath, app: launchedApp };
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
  openFolderInTerminal,
  saveFileBuffer,
};

  },
  "./src/git": function(module, exports, require) {
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const { IS_VERCEL } = require('./config');
const { resolveSafePath } = require('./security');

const fsp = fs.promises;

/**
 * Execute a CLI command and return { stdout, stderr }.
 */
function execCmd(command, args, cwd, extraEnv = {}) {
  return new Promise((resolve, reject) => {
    execFile(
      command,
      args,
      {
        cwd,
        env: { ...process.env, ...extraEnv },
        maxBuffer: 15 * 1024 * 1024,
      },
      (err, stdout, stderr) => {
        if (err) {
          const wrapped = new Error(
            (stderr || stdout || err.message || `${command} failed`).trim()
          );
          wrapped.code = err.code;
          wrapped.stdout = stdout || '';
          wrapped.stderr = stderr || '';
          wrapped.statusCode = err.code === 'ENOENT' ? 500 : 400;
          reject(wrapped);
          return;
        }
        resolve({ stdout: stdout || '', stderr: stderr || '' });
      }
    );
  });
}

/**
 * Execute a git command in repoRoot, optionally skipping Husky hooks.
 */
async function runGit(args, repoRoot, options = {}) {
  const execFn = options.execCmd || execCmd;
  const extraEnv = { ...(options.env || {}) };
  if (options.skipHusky) {
    extraEnv.HUSKY = '0';
  }
  return execFn('git', args, repoRoot, extraEnv);
}

/**
 * Resolve a requested directory inside rootDir and verify it belongs to a Git repository.
 */
async function resolveGitRepoRoot(requestedPath, rootDir, options = {}) {
  if (IS_VERCEL) {
    const error = new Error('Git operations are only supported on a local server.');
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

  try {
    const { stdout } = await runGit(['rev-parse', '--show-toplevel'], targetPath, options);
    const repoRoot = path.resolve(stdout.trim());
    return { repoRoot, targetPath };
  } catch {
    const error = new Error('Selected folder is not inside a Git repository.');
    error.statusCode = 400;
    throw error;
  }
}

/**
 * Resolve the actual .git directory (handles worktrees and submodules).
 */
async function getGitDir(repoRoot, options = {}) {
  const { stdout } = await runGit(['rev-parse', '--git-dir'], repoRoot, options);
  const raw = stdout.trim();
  return path.isAbsolute(raw) ? raw : path.resolve(repoRoot, raw);
}

/**
 * Check active Git credentials and GitHub CLI (`gh`) authentication status.
 */
async function getGitCredentialsStatus(repoRoot, options = {}) {
  const execFn = options.execCmd || execCmd;

  const safeGitConfig = async (key) => {
    try {
      const { stdout } = await runGit(['config', '--get', key], repoRoot, options);
      return stdout.trim();
    } catch {
      return '';
    }
  };

  const [userName, userEmail, credentialHelper] = await Promise.all([
    safeGitConfig('user.name'),
    safeGitConfig('user.email'),
    safeGitConfig('credential.helper'),
  ]);

  let remotes = [];
  try {
    const { stdout } = await runGit(['remote', '-v'], repoRoot, options);
    const seen = new Set();
    remotes = stdout
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const match = /^(\S+)\s+(\S+)\s+\((fetch|push)\)$/.exec(line);
        if (!match) return null;
        return { name: match[1], url: match[2], type: match[3] };
      })
      .filter((r) => {
        if (!r || r.type !== 'push') return false;
        const key = `${r.name}:${r.url}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  } catch {
    remotes = [];
  }

  let ghInstalled = true;
  let ghAuthenticated = false;
  let ghUser = '';
  let ghHost = '';
  let ghRaw = '';

  try {
    const { stdout, stderr } = await execFn('gh', ['auth', 'status'], repoRoot, {});
    ghRaw = [stdout, stderr].filter(Boolean).join('\n').trim();
    ghAuthenticated = true;
  } catch (err) {
    if (err.code === 'ENOENT') {
      ghInstalled = false;
      ghRaw = 'GitHub CLI (gh) is not installed.';
    } else {
      ghRaw = [err.stdout, err.stderr, err.message].filter(Boolean).join('\n').trim();
      ghAuthenticated = /logged in to/i.test(ghRaw);
    }
  }

  if (ghRaw) {
    const userMatch =
      /Logged in to ([^\s]+) account ([^\s(]+)/i.exec(ghRaw) ||
      /Logged in to ([^\s]+) as ([^\s(]+)/i.exec(ghRaw);
    if (userMatch) {
      ghHost = userMatch[1];
      ghUser = userMatch[2];
    }
  }

  const needsGhLogin = !ghAuthenticated;
  const hasAnyCredential = Boolean(ghAuthenticated || credentialHelper);

  return {
    userName,
    userEmail,
    credentialHelper,
    remotes,
    ghInstalled,
    ghAuthenticated,
    ghUser,
    ghHost,
    ghRaw,
    needsGhLogin,
    hasAnyCredential,
    warning: needsGhLogin
      ? ghInstalled
        ? 'GitHub CLI (gh) is not logged in. Please run "gh auth login" in your terminal first.'
        : 'GitHub CLI (gh) is not installed or not logged in. Please install gh and run "gh auth login" first.'
      : null,
  };
}

/**
 * Parse `git status --porcelain=v2 --branch` output into structured status.
 */
async function getGitStatus(repoRoot, options = {}) {
  const { stdout } = await runGit(
    ['status', '--porcelain=v2', '--branch', '-uall'],
    repoRoot,
    options
  );

  let branch = '';
  let upstream = '';
  let ahead = 0;
  let behind = 0;
  let oid = '';
  const staged = [];
  const unstaged = [];
  const conflicts = [];

  for (const line of stdout.split(/\r?\n/)) {
    if (!line) continue;

    if (line.startsWith('# branch.oid ')) {
      oid = line.slice('# branch.oid '.length).trim();
    } else if (line.startsWith('# branch.head ')) {
      branch = line.slice('# branch.head '.length).trim();
    } else if (line.startsWith('# branch.upstream ')) {
      upstream = line.slice('# branch.upstream '.length).trim();
    } else if (line.startsWith('# branch.ab ')) {
      const m = /\+(\d+)\s+-(\d+)/.exec(line);
      if (m) {
        ahead = Number(m[1]);
        behind = Number(m[2]);
      }
    } else if (line.startsWith('1 ')) {
      const parts = line.split(' ');
      const xy = parts[1] || '..';
      const filePath = parts.slice(8).join(' ');
      if (xy[0] !== '.') {
        staged.push({ path: filePath, status: xy[0], untracked: false });
      }
      if (xy[1] !== '.') {
        unstaged.push({ path: filePath, status: xy[1], untracked: false });
      }
    } else if (line.startsWith('2 ')) {
      const [left, origPath] = line.split('\t');
      const parts = left.split(' ');
      const xy = parts[1] || '..';
      const filePath = parts.slice(9).join(' ');
      if (xy[0] !== '.') {
        staged.push({ path: filePath, origPath, status: xy[0], untracked: false });
      }
      if (xy[1] !== '.') {
        unstaged.push({ path: filePath, origPath, status: xy[1], untracked: false });
      }
    } else if (line.startsWith('u ')) {
      const parts = line.split(' ');
      const xy = parts[1] || 'UU';
      const filePath = parts.slice(10).join(' ');
      conflicts.push({ path: filePath, status: xy });
    } else if (line.startsWith('? ')) {
      const filePath = line.slice(2);
      unstaged.push({ path: filePath, status: '??', untracked: true });
    }
  }

  let inProgress = { rebase: false, cherryPick: false, merge: false };
  try {
    const gitDir = await getGitDir(repoRoot, options);
    inProgress = {
      rebase:
        fs.existsSync(path.join(gitDir, 'rebase-merge')) ||
        fs.existsSync(path.join(gitDir, 'rebase-apply')),
      cherryPick: fs.existsSync(path.join(gitDir, 'CHERRY_PICK_HEAD')),
      merge: fs.existsSync(path.join(gitDir, 'MERGE_HEAD')),
    };
  } catch {
    // Ignore if gitDir check fails.
  }

  return {
    repoRoot,
    oid,
    branch,
    upstream,
    ahead,
    behind,
    staged,
    unstaged,
    conflicts,
    inProgress,
  };
}

/**
 * Get unified diff for a changed or untracked file.
 */
async function getGitDiff(repoRoot, filePath, { staged = false, untracked = false } = {}, options = {}) {
  if (!filePath) {
    const err = new Error('Missing "file" parameter.');
    err.statusCode = 400;
    throw err;
  }

  const resolvedFile = resolveSafePath(filePath, repoRoot);

  if (untracked) {
    let raw = '';
    try {
      const stat = await fsp.stat(resolvedFile);
      if (stat.size > 256 * 1024) {
        return {
          filePath,
          staged: false,
          untracked: true,
          diff: `--- /dev/null\n+++ b/${filePath}\n@@ -0,0 +1 @@\n+[File too large to preview (${stat.size} bytes)]`,
        };
      }
      raw = await fsp.readFile(resolvedFile, 'utf8');
    } catch {
      raw = '';
    }
    const lines = raw.replace(/\r\n/g, '\n').split('\n');
    const body = lines.map((l) => `+${l}`).join('\n');
    return {
      filePath,
      staged: false,
      untracked: true,
      diff: `--- /dev/null\n+++ b/${filePath}\n@@ -0,0 +1,${lines.length} @@\n${body}`,
    };
  }

  const args = staged ? ['diff', '--cached', '--', filePath] : ['diff', '--', filePath];
  const { stdout } = await runGit(args, repoRoot, options);
  return { filePath, staged, untracked: false, diff: stdout };
}

/**
 * Stage or unstage specific files or all changes.
 */
async function stageFiles(repoRoot, { files = [], stage = true, all = false } = {}, options = {}) {
  if (all || !files.length) {
    if (stage) {
      await runGit(['add', '-A'], repoRoot, options);
    } else {
      await runGit(['reset', 'HEAD'], repoRoot, options);
    }
    return { ok: true };
  }

  if (stage) {
    await runGit(['add', '--', ...files], repoRoot, options);
  } else {
    await runGit(['reset', 'HEAD', '--', ...files], repoRoot, options);
  }
  return { ok: true };
}

/**
 * Discard unstaged changes or delete an untracked file.
 */
async function discardChanges(repoRoot, { filePath, untracked = false } = {}, options = {}) {
  if (!filePath) {
    const err = new Error('Missing "filePath" parameter.');
    err.statusCode = 400;
    throw err;
  }
  const resolvedFile = resolveSafePath(filePath, repoRoot);
  if (untracked) {
    await fsp.unlink(resolvedFile);
  } else {
    await runGit(['checkout', '--', filePath], repoRoot, options);
  }
  return { ok: true };
}

/**
 * List local and remote branches.
 */
async function getBranches(repoRoot, options = {}) {
  const format = '%(refname:short)\x1f%(HEAD)\x1f%(upstream:short)\x1f%(objectname:short)\x1f%(subject)';
  const [localRes, remoteRes] = await Promise.all([
    runGit(['branch', `--format=${format}`], repoRoot, options),
    runGit(['branch', '-r', `--format=${format}`], repoRoot, options),
  ]);

  const parse = (out) =>
    out
      .split(/\r?\n/)
      .filter(Boolean)
      .map((line) => {
        const [name, head, upstream, sha, subject] = line.split('\x1f');
        return {
          name,
          current: head === '*',
          upstream: upstream || '',
          sha: sha || '',
          subject: subject || '',
        };
      });

  const local = parse(localRes.stdout);
  const remote = parse(remoteRes.stdout).filter((b) => !b.name.endsWith('/HEAD'));
  const current = (local.find((b) => b.current) || {}).name || '';

  return { current, local, remote };
}

/**
 * Create a new branch (optionally from a base branch/commit) and check it out.
 */
async function createBranch(repoRoot, { name, startPoint = '', checkout = true } = {}, options = {}) {
  const cleanName = String(name || '').trim();
  if (!cleanName || /\s|\.\.|[\x00-\x1f~^:?*\[\\]/.test(cleanName)) {
    const err = new Error('Invalid branch name.');
    err.statusCode = 400;
    throw err;
  }

  const args = checkout ? ['checkout', '-b', cleanName] : ['branch', cleanName];
  if (startPoint && String(startPoint).trim()) {
    args.push(String(startPoint).trim());
  }
  await runGit(args, repoRoot, options);
  return { ok: true, branch: cleanName };
}

/**
 * Switch to an existing branch.
 */
async function switchBranch(repoRoot, name, options = {}) {
  const cleanName = String(name || '').trim();
  if (!cleanName) {
    const err = new Error('Missing branch name.');
    err.statusCode = 400;
    throw err;
  }
  await runGit(['checkout', cleanName], repoRoot, options);
  return { ok: true, branch: cleanName };
}

/**
 * List recent commits on the current or specified branch.
 */
async function getCommits(repoRoot, { limit = 40, branch = '' } = {}, options = {}) {
  const safeLimit = Math.min(200, Math.max(1, Number(limit) || 40));
  const args = ['log'];
  if (branch && String(branch).trim()) {
    args.push(String(branch).trim());
  }
  args.push('-n', String(safeLimit), '--format=%H%x1f%h%x1f%an%x1f%ae%x1f%ar%x1f%s%x1f%D%x1e', '--');

  try {
    const { stdout } = await runGit(args, repoRoot, options);
    const commits = stdout
      .split('\x1e')
      .map((rec) => rec.trim())
      .filter(Boolean)
      .map((rec) => {
        const [sha, shortSha, author, email, relativeDate, subject, refs] = rec.split('\x1f');
        return { sha, shortSha, author, email, relativeDate, subject, refs: refs || '' };
      });
    return { commits };
  } catch (err) {
    if (/does not have any commits yet|your current branch .* does not have any commits/i.test(err.message)) {
      return { commits: [] };
    }
    throw err;
  }
}

/**
 * Get the diff of a specific commit.
 */
async function getCommitDiff(repoRoot, sha, options = {}) {
  if (!/^[0-9a-fA-F]{4,40}$/.test(String(sha || '').trim())) {
    const err = new Error('Invalid commit SHA.');
    err.statusCode = 400;
    throw err;
  }
  const { stdout } = await runGit(['show', '--stat', '--patch', String(sha).trim()], repoRoot, options);
  return { sha, diff: stdout };
}

/**
 * Commit staged changes, optionally staging all or skipping Husky hooks.
 */
async function commitChanges(
  repoRoot,
  { message, description = '', skipHusky = false, stageAll = false } = {},
  options = {}
) {
  const cleanMsg = String(message || '').trim();
  if (!cleanMsg) {
    const err = new Error('Commit message is required.');
    err.statusCode = 400;
    throw err;
  }

  if (stageAll) {
    await runGit(['add', '-A'], repoRoot, options);
  }

  const args = ['commit', '-m', cleanMsg];
  if (String(description || '').trim()) {
    args.push('-m', String(description).trim());
  }
  if (skipHusky) {
    args.push('--no-verify');
  }

  const { stdout } = await runGit(args, repoRoot, { ...options, skipHusky });
  return { ok: true, output: stdout.trim() };
}

/**
 * Push commits or publish a new branch to origin, optionally skipping Husky hooks.
 */
async function pushOrPublish(
  repoRoot,
  { publish = false, skipHusky = false, forceWithLease = false, remote = 'origin' } = {},
  options = {}
) {
  const status = await getGitStatus(repoRoot, options);
  if (!status.branch || status.branch === '(detached)') {
    const err = new Error('Cannot push from a detached HEAD. Please switch to a branch first.');
    err.statusCode = 400;
    throw err;
  }

  const shouldPublish = publish || !status.upstream;
  const args = ['push'];
  if (shouldPublish) {
    args.push('-u', remote, status.branch);
  }
  if (forceWithLease) {
    args.push('--force-with-lease');
  }
  if (skipHusky) {
    args.push('--no-verify');
  }

  const { stdout, stderr } = await runGit(args, repoRoot, { ...options, skipHusky });
  return {
    ok: true,
    published: shouldPublish,
    branch: status.branch,
    output: [stdout, stderr].filter(Boolean).join('\n').trim(),
  };
}

/**
 * Fetch or pull from remote.
 */
async function fetchOrPull(repoRoot, action = 'fetch', options = {}) {
  if (action === 'pull') {
    const { stdout, stderr } = await runGit(['pull'], repoRoot, options);
    return { ok: true, output: [stdout, stderr].filter(Boolean).join('\n').trim() };
  }
  const { stdout, stderr } = await runGit(['fetch', '--all', '--prune'], repoRoot, options);
  return { ok: true, output: [stdout, stderr].filter(Boolean).join('\n').trim() };
}

/**
 * List all git stashes.
 */
async function listStashes(repoRoot, options = {}) {
  const { stdout } = await runGit(
    ['stash', 'list', '--format=%gd%x1f%gs%x1f%ar%x1e'],
    repoRoot,
    options
  );
  const stashes = stdout
    .split('\x1e')
    .map((rec) => rec.trim())
    .filter(Boolean)
    .map((rec) => {
      const [ref, message, relativeDate] = rec.split('\x1f');
      return { ref, message, relativeDate };
    });
  return { stashes };
}

/**
 * Show diff of a specific stash entry.
 */
async function getStashDiff(repoRoot, ref = 'stash@{0}', options = {}) {
  if (!/^stash@\{\d+\}$/.test(String(ref || ''))) {
    const err = new Error('Invalid stash reference.');
    err.statusCode = 400;
    throw err;
  }
  const { stdout } = await runGit(['stash', 'show', '-p', ref], repoRoot, options);
  return { ref, diff: stdout };
}

/**
 * Perform stash push, apply, pop, or drop.
 */
async function stashAction(
  repoRoot,
  { action = 'push', ref = 'stash@{0}', message = '', includeUntracked = true } = {},
  options = {}
) {
  if (action === 'push') {
    const args = ['stash', 'push'];
    if (includeUntracked) args.push('-u');
    if (String(message || '').trim()) {
      args.push('-m', String(message).trim());
    }
    const { stdout } = await runGit(args, repoRoot, options);
    return { ok: true, output: stdout.trim() };
  }

  if (!/^stash@\{\d+\}$/.test(String(ref || ''))) {
    const err = new Error('Invalid stash reference.');
    err.statusCode = 400;
    throw err;
  }

  if (!['apply', 'pop', 'drop'].includes(action)) {
    const err = new Error('Unsupported stash action.');
    err.statusCode = 400;
    throw err;
  }

  const { stdout } = await runGit(['stash', action, ref], repoRoot, options);
  return { ok: true, output: stdout.trim() };
}

/**
 * Cherry-pick a commit or continue/abort an in-progress cherry-pick.
 */
async function cherryPick(repoRoot, { sha = '', action = 'pick' } = {}, options = {}) {
  const env = { ...(options.env || {}), GIT_EDITOR: 'true' };
  if (action === 'continue') {
    const { stdout } = await runGit(['cherry-pick', '--continue'], repoRoot, { ...options, env });
    return { ok: true, output: stdout.trim() };
  }
  if (action === 'abort') {
    const { stdout } = await runGit(['cherry-pick', '--abort'], repoRoot, options);
    return { ok: true, output: stdout.trim() };
  }

  const cleanSha = String(sha || '').trim();
  if (!/^[0-9a-fA-F]{4,40}$/.test(cleanSha)) {
    const err = new Error('Invalid commit SHA for cherry-pick.');
    err.statusCode = 400;
    throw err;
  }
  const { stdout } = await runGit(['cherry-pick', cleanSha], repoRoot, options);
  return { ok: true, output: stdout.trim() };
}

/**
 * Squash the last N commits on the current branch into a single commit.
 */
async function squashCommits(
  repoRoot,
  { count = 2, message = '', skipHusky = false } = {},
  options = {}
) {
  const n = Number(count);
  if (!Number.isInteger(n) || n < 2 || n > 100) {
    const err = new Error('Squash count must be an integer between 2 and 100.');
    err.statusCode = 400;
    throw err;
  }
  const cleanMsg = String(message || '').trim();
  if (!cleanMsg) {
    const err = new Error('New commit message is required for squash.');
    err.statusCode = 400;
    throw err;
  }

  const { stdout: porcelain } = await runGit(['status', '--porcelain'], repoRoot, options);
  if (porcelain.trim()) {
    const err = new Error('Working tree has uncommitted changes. Please commit or stash them before squashing.');
    err.statusCode = 400;
    throw err;
  }

  await runGit(['reset', '--soft', `HEAD~${n}`], repoRoot, options);
  const commitArgs = ['commit', '-m', cleanMsg];
  if (skipHusky) {
    commitArgs.push('--no-verify');
  }
  const { stdout } = await runGit(commitArgs, repoRoot, { ...options, skipHusky });
  return { ok: true, squashed: n, output: stdout.trim() };
}

/**
 * Rebase current branch onto targetBranch, or continue/skip/abort an active rebase.
 */
async function rebaseBranch(repoRoot, { targetBranch = '', action = 'start' } = {}, options = {}) {
  const env = { ...(options.env || {}), GIT_EDITOR: 'true' };
  if (action === 'continue') {
    const { stdout } = await runGit(['rebase', '--continue'], repoRoot, { ...options, env });
    return { ok: true, output: stdout.trim() };
  }
  if (action === 'skip') {
    const { stdout } = await runGit(['rebase', '--skip'], repoRoot, options);
    return { ok: true, output: stdout.trim() };
  }
  if (action === 'abort') {
    const { stdout } = await runGit(['rebase', '--abort'], repoRoot, options);
    return { ok: true, output: stdout.trim() };
  }

  const cleanTarget = String(targetBranch || '').trim();
  if (!cleanTarget) {
    const err = new Error('Target branch is required for rebase.');
    err.statusCode = 400;
    throw err;
  }
  const { stdout } = await runGit(['rebase', cleanTarget], repoRoot, options);
  return { ok: true, output: stdout.trim() };
}

module.exports = {
  execCmd,
  runGit,
  resolveGitRepoRoot,
  getGitCredentialsStatus,
  getGitStatus,
  getGitDiff,
  stageFiles,
  discardChanges,
  getBranches,
  createBranch,
  switchBranch,
  getCommits,
  getCommitDiff,
  commitChanges,
  pushOrPublish,
  fetchOrPull,
  listStashes,
  getStashDiff,
  stashAction,
  cherryPick,
  squashCommits,
  rebaseBranch,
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
  "./src/editorUtils": function(module, exports, require) {
const { escapeHtml } = require('./viewerUtils');

/**
 * Render Markdown text into safe HTML, preserving ```mermaid blocks
 * as .mermaid-block containers for client-side Mermaid rendering.
 */
function renderMarkdownToHtml(markdown) {
  const src = String(markdown || '').replace(/\r\n/g, '\n');
  const lines = src.split('\n');
  const out = [];
  let i = 0;

  function formatInline(text) {
    let s = escapeHtml(text);
    // Inline code first so inner syntax is not formatted
    const codeTokens = [];
    s = s.replace(/`([^`]+)`/g, (_, code) => {
      const idx = codeTokens.length;
      codeTokens.push('<code>' + code + '</code>');
      return '\u0000CODE' + idx + '\u0000';
    });
    // Images ![alt](url)
    s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+&quot;([^&]*)&quot;)?\)/g, (_, alt, url) => {
      const safeUrl = /^(https?:|data:image\/|\/api\/|\.\.?\/)/i.test(url) ? url : '#';
      return '<img src="' + safeUrl + '" alt="' + alt + '" style="max-width:100%;border-radius:8px;margin:6px 0;" />';
    });
    // Links [text](url)
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, url) => {
      const safeUrl = /^(https?:|mailto:|\/|#)/i.test(url) ? url : '#';
      return '<a href="' + safeUrl + '" target="_blank" rel="noopener noreferrer">' + label + '</a>';
    });
    // Bold, italic, strikethrough
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/__([^_]+)__/g, '<strong>$1</strong>');
    s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    s = s.replace(/~~([^~]+)~~/g, '<del>$1</del>');
    // Restore inline code
    s = s.replace(/\u0000CODE(\d+)\u0000/g, (_, idx) => codeTokens[Number(idx)] || '');
    return s;
  }

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code blocks ```lang
    const fenceMatch = line.match(/^```([a-zA-Z0-9_-]*)\s*$/);
    if (fenceMatch) {
      const lang = (fenceMatch[1] || '').toLowerCase();
      const codeLines = [];
      i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // consume closing ```
      const rawCode = codeLines.join('\n');
      if (lang === 'mermaid') {
        out.push(
          '<div class="mermaid-block">' +
            '<div class="mermaid-block-header">' +
              '<span>Mermaid Diagram</span>' +
              '<button type="button" class="editor-btn mermaid-copy-btn">Copy SVG</button>' +
            '</div>' +
            '<div class="mermaid-render" data-mermaid="' + escapeHtml(rawCode) + '">Rendering diagram...</div>' +
          '</div>'
        );
      } else {
        out.push(
          '<pre class="md-code-block">' +
            (lang ? '<div class="md-code-lang">' + escapeHtml(lang) + '</div>' : '') +
            '<code>' + escapeHtml(rawCode) + '</code>' +
          '</pre>'
        );
      }
      continue;
    }

    // Blank line
    if (!line.trim()) {
      i++;
      continue;
    }

    // Horizontal rule
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) {
      out.push('<hr />');
      i++;
      continue;
    }

    // Headings #..######
    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      out.push('<h' + level + '>' + formatInline(headingMatch[2].trim()) + '</h' + level + '>');
      i++;
      continue;
    }

    // Blockquote
    if (/^\s*>\s?/.test(line)) {
      const quoteLines = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
        quoteLines.push(lines[i].replace(/^\s*>\s?/, ''));
        i++;
      }
      out.push('<blockquote>' + quoteLines.map(formatInline).join('<br />') + '</blockquote>');
      continue;
    }

    // Markdown table
    if (
      line.includes('|') &&
      i + 1 < lines.length &&
      /^\s*\|?\s*[-:]+(\s*\|\s*[-:]+)+\s*\|?\s*$/.test(lines[i + 1])
    ) {
      const parseRow = (rowStr) =>
        rowStr
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim());

      const headers = parseRow(line);
      i += 2; // skip header and separator
      const rows = [];
      while (i < lines.length && lines[i].includes('|') && lines[i].trim()) {
        rows.push(parseRow(lines[i]));
        i++;
      }
      let tbl = '<table class="md-table"><thead><tr>';
      headers.forEach((h) => {
        tbl += '<th>' + formatInline(h) + '</th>';
      });
      tbl += '</tr></thead><tbody>';
      rows.forEach((r) => {
        tbl += '<tr>';
        headers.forEach((_, idx) => {
          tbl += '<td>' + formatInline(r[idx] || '') + '</td>';
        });
        tbl += '</tr>';
      });
      tbl += '</tbody></table>';
      out.push(tbl);
      continue;
    }

    // Unordered / Task list
    if (/^\s*[-*+]\s+/.test(line)) {
      let listHtml = '<ul>';
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        const item = lines[i].replace(/^\s*[-*+]\s+/, '');
        const taskMatch = item.match(/^\[( |x|X)\]\s+(.*)$/);
        if (taskMatch) {
          const checked = taskMatch[1].toLowerCase() === 'x' ? ' checked' : '';
          listHtml += '<li class="md-task"><input type="checkbox" disabled' + checked + ' /> ' + formatInline(taskMatch[2]) + '</li>';
        } else {
          listHtml += '<li>' + formatInline(item) + '</li>';
        }
        i++;
      }
      listHtml += '</ul>';
      out.push(listHtml);
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      let listHtml = '<ol>';
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        const item = lines[i].replace(/^\s*\d+\.\s+/, '');
        listHtml += '<li>' + formatInline(item) + '</li>';
        i++;
      }
      listHtml += '</ol>';
      out.push(listHtml);
      continue;
    }

    // Paragraph
    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^```/.test(lines[i]) &&
      !/^(#{1,6})\s+/.test(lines[i]) &&
      !/^\s*>\s?/.test(lines[i]) &&
      !/^\s*[-*+]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i])
    ) {
      paraLines.push(lines[i]);
      i++;
    }
    out.push('<p>' + paraLines.map(formatInline).join(' ') + '</p>');
  }

  return out.join('\n');
}

/**
 * CSS styles for Markdown/Mermaid editor, Built-in Office editors, and OnlyOffice Web integration.
 */
function renderEditorStyles() {
  return `
    .editor-shell { display: flex; flex-direction: column; width: 100%; height: 100%; background: var(--bg); }
    .editor-toolbar {
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
      padding: 8px 12px; background: var(--panel-2); border-bottom: 1px solid var(--border); flex-wrap: wrap;
    }
    .editor-toolbar-group { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .editor-btn {
      background: var(--bg); color: var(--text); border: 1px solid var(--border);
      border-radius: 6px; padding: 5px 10px; font-size: 12px; cursor: pointer;
    }
    .editor-btn:hover { border-color: var(--accent); }
    .editor-btn.active { background: var(--accent); color: #0b1120; border-color: var(--accent); font-weight: 600; }
    .editor-btn.save-btn { background: #10b981; color: #042f2e; border-color: #10b981; font-weight: 600; }
    .editor-btn.save-btn:hover { filter: brightness(1.08); }
    .editor-dirty { font-size: 11px; color: #fbbf24; font-weight: 600; display: none; }
    .editor-dirty.visible { display: inline-block; }

    /* Markdown & Mermaid */
    .md-workspace { display: flex; flex: 1; min-height: 0; overflow: hidden; }
    .md-editor-pane { flex: 1; display: flex; flex-direction: column; border-right: 1px solid var(--border); min-width: 0; }
    .md-textarea {
      flex: 1; width: 100%; resize: none; border: none; outline: none; padding: 16px;
      background: #0b1120; color: #e2e8f0; font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 13px; line-height: 1.6;
    }
    .md-preview-pane { flex: 1; overflow: auto; padding: 20px 26px; background: var(--bg); min-width: 0; }
    .md-prose { max-width: 860px; margin: 0 auto; color: var(--text); line-height: 1.65; font-size: 14px; }
    .md-prose h1, .md-prose h2, .md-prose h3, .md-prose h4 { margin: 18px 0 10px; color: #f8fafc; border-bottom: 1px solid rgba(51,65,85,0.5); padding-bottom: 4px; }
    .md-prose p { margin: 8px 0; }
    .md-prose a { color: var(--accent); }
    .md-prose code { background: rgba(148,163,184,0.16); padding: 2px 5px; border-radius: 4px; font-size: 12.5px; }
    .md-prose blockquote { border-left: 3px solid var(--accent); margin: 10px 0; padding: 4px 12px; color: var(--muted); background: rgba(56,189,248,0.06); border-radius: 0 6px 6px 0; }
    .md-prose ul, .md-prose ol { margin: 8px 0; padding-left: 22px; }
    .md-prose li.md-task { list-style: none; margin-left: -18px; }
    .md-prose hr { border: none; border-top: 1px solid var(--border); margin: 16px 0; }
    .md-code-block { position: relative; background: #0b1120; border: 1px solid var(--border); border-radius: 8px; padding: 12px; overflow-x: auto; margin: 10px 0; }
    .md-code-block code { background: none; padding: 0; color: #e2e8f0; font-size: 12.5px; }
    .md-code-lang { font-size: 10px; text-transform: uppercase; color: var(--muted); margin-bottom: 6px; }
    .md-table { width: 100%; border-collapse: collapse; margin: 12px 0; font-size: 13px; }
    .md-table th, .md-table td { border: 1px solid var(--border); padding: 7px 10px; text-align: left; }
    .md-table th { background: var(--panel-2); color: #f8fafc; }

    .mermaid-block { border: 1px solid var(--border); border-radius: 10px; background: #0f172a; margin: 14px 0; overflow: hidden; }
    .mermaid-block-header {
      display: flex; align-items: center; justify-content: space-between; padding: 6px 12px;
      background: var(--panel-2); border-bottom: 1px solid var(--border); font-size: 11px; color: var(--muted);
    }
    .mermaid-render { padding: 16px; overflow: auto; text-align: center; }
    .mermaid-render svg { max-width: 100%; height: auto; }
    .mermaid-error { color: #fca5a5; font-size: 12px; text-align: left; white-space: pre-wrap; }

    /* Built-in Office Editors */
    .docx-editor-scroll { flex: 1; overflow: auto; background: #1e293b; padding: 24px; }
    .docx-editor-page {
      max-width: 820px; min-height: 900px; margin: 0 auto; background: #ffffff; color: #0f172a;
      padding: 44px 52px; border-radius: 6px; box-shadow: 0 12px 32px rgba(0,0,0,0.35);
      outline: none; line-height: 1.65; font-size: 14px;
    }
    .docx-editor-page p, .docx-editor-page h1, .docx-editor-page h2, .docx-editor-page h3 { margin: 0 0 10px; }

    .xlsx-editor-table td[contenteditable="true"] { cursor: text; min-width: 80px; }
    .xlsx-editor-table td[contenteditable="true"]:focus { outline: 2px solid var(--accent); background: rgba(56,189,248,0.1); }

    .pptx-editor-layout { display: flex; flex: 1; min-height: 0; overflow: hidden; }
    .pptx-editor-sidebar { width: 170px; overflow-y: auto; border-right: 1px solid var(--border); background: var(--panel-2); padding: 10px; display: flex; flex-direction: column; gap: 8px; }
    .pptx-thumb { padding: 8px 10px; border-radius: 6px; border: 1px solid var(--border); background: var(--bg); cursor: pointer; font-size: 12px; text-align: left; color: var(--text); }
    .pptx-thumb.active { border-color: var(--accent); background: rgba(56,189,248,0.14); }
    .pptx-editor-stage { flex: 1; overflow: auto; padding: 24px; display: flex; justify-content: center; align-items: flex-start; }
    .pptx-editor-card { width: 100%; max-width: 780px; background: #ffffff; color: #0f172a; border-radius: 10px; padding: 28px; box-shadow: 0 12px 32px rgba(0,0,0,0.35); display: flex; flex-direction: column; gap: 14px; }
    .pptx-editor-input { width: 100%; border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px 10px; font-size: 14px; color: #0f172a; background: #f8fafc; font-family: inherit; }
    .pptx-editor-textarea { width: 100%; min-height: 220px; border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px; font-size: 14px; color: #0f172a; background: #f8fafc; font-family: inherit; line-height: 1.5; resize: vertical; }

    /* OnlyOffice Web */
    .onlyoffice-mount { flex: 1; width: 100%; height: 100%; min-height: 520px; border: none; background: #1e293b; }
    .onlyoffice-setup { flex: 1; overflow: auto; padding: 24px; display: flex; justify-content: center; align-items: flex-start; }
    .onlyoffice-card {
      width: 100%; max-width: 680px; background: var(--panel); border: 1px solid var(--border);
      border-radius: 12px; padding: 22px; display: flex; flex-direction: column; gap: 14px;
    }
    .onlyoffice-field { display: flex; flex-direction: column; gap: 5px; font-size: 12px; color: var(--muted); }
    .onlyoffice-field input {
      background: var(--bg); color: var(--text); border: 1px solid var(--border);
      border-radius: 6px; padding: 8px 10px; font-size: 13px;
    }
    .onlyoffice-code {
      background: #0b1120; border: 1px solid var(--border); border-radius: 8px; padding: 10px 12px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; color: #7dd3fc;
      overflow-x: auto; white-space: pre-wrap; word-break: break-all;
    }
  `;
}

/**
 * Client-side JavaScript for ZIP repacking, Markdown+Mermaid editing,
 * Built-in Office editors, and OnlyOffice Web integration.
 */
function renderEditorClientScript() {
  return `
    ${renderMarkdownToHtml.toString()}

    let mermaidLoadPromise = null;
    function ensureMermaidLoaded() {
      if (window.mermaid) return Promise.resolve(window.mermaid);
      if (mermaidLoadPromise) return mermaidLoadPromise;
      mermaidLoadPromise = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js';
        script.onload = () => {
          if (window.mermaid) {
            window.mermaid.initialize({ startOnLoad: false, theme: 'dark', securityLevel: 'loose' });
            resolve(window.mermaid);
          } else {
            reject(new Error('Mermaid library failed to initialize.'));
          }
        };
        script.onerror = () => reject(new Error('Could not load Mermaid from CDN (check internet connection).'));
        document.head.appendChild(script);
      });
      return mermaidLoadPromise;
    }

    let mermaidRenderSeq = 0;
    async function renderMermaidDiagrams(container) {
      const blocks = container.querySelectorAll('.mermaid-render[data-mermaid]');
      if (!blocks.length) return;
      let mermaidApi;
      try {
        mermaidApi = await ensureMermaidLoaded();
      } catch (err) {
        blocks.forEach((el) => {
          el.innerHTML = '<div class="mermaid-error">' + escapeHtml(err.message) + '</div><pre style="text-align:left;margin-top:8px;color:#cbd5e1">' + escapeHtml(el.getAttribute('data-mermaid') || '') + '</pre>';
        });
        return;
      }

      for (const el of blocks) {
        const code = el.getAttribute('data-mermaid') || '';
        const id = 'mermaid-svg-' + (++mermaidRenderSeq);
        try {
          const result = await mermaidApi.render(id, code);
          el.innerHTML = result.svg;
        } catch (err) {
          const orphan = document.getElementById('d' + id);
          if (orphan) orphan.remove();
          el.innerHTML = '<div class="mermaid-error">Mermaid syntax error: ' + escapeHtml(err.message || String(err)) + '</div><pre style="text-align:left;margin-top:8px;color:#cbd5e1">' + escapeHtml(code) + '</pre>';
        }
      }

      container.querySelectorAll('.mermaid-copy-btn').forEach((btn) => {
        btn.onclick = () => {
          const box = btn.closest('.mermaid-block');
          const svg = box ? box.querySelector('.mermaid-render svg') : null;
          if (!svg) {
            showToast('No rendered SVG to copy');
            return;
          }
          copyText(svg.outerHTML, 'Mermaid SVG copied');
        };
      });
    }

    // CRC32 + ZIP repacker for .docx / .xlsx / .pptx direct saving
    const crcTable = (() => {
      const table = new Uint32Array(256);
      for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) {
          c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
        }
        table[n] = c >>> 0;
      }
      return table;
    })();

    function computeCrc32(bytes) {
      let crc = 0xffffffff;
      for (let i = 0; i < bytes.length; i++) {
        crc = crcTable[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
      }
      return (crc ^ 0xffffffff) >>> 0;
    }

    async function deflateBytes(bytes) {
      if (typeof CompressionStream === 'undefined') {
        return { method: 0, data: bytes };
      }
      try {
        const cs = new CompressionStream('deflate-raw');
        const writer = cs.writable.getWriter();
        writer.write(bytes);
        writer.close();
        const compressed = await new Response(cs.readable).arrayBuffer();
        return { method: 8, data: new Uint8Array(compressed) };
      } catch {
        return { method: 0, data: bytes };
      }
    }

    async function zipOpenXml(fileMap) {
      const encoder = new TextEncoder();
      const localParts = [];
      const centralParts = [];
      let offset = 0;

      for (const [name, rawData] of fileMap.entries()) {
        const nameBytes = encoder.encode(name);
        const uncompressed = rawData instanceof Uint8Array ? rawData : new Uint8Array(rawData);
        const crc = computeCrc32(uncompressed);
        const { method, data: compressed } = await deflateBytes(uncompressed);

        const localHeader = new Uint8Array(30 + nameBytes.length);
        const lv = new DataView(localHeader.buffer);
        lv.setUint32(0, 0x04034b50, true);
        lv.setUint16(4, 20, true);
        lv.setUint16(6, 0x0800, true); // UTF-8
        lv.setUint16(8, method, true);
        lv.setUint16(10, 0, true);
        lv.setUint16(12, 0, true);
        lv.setUint32(14, crc, true);
        lv.setUint32(18, compressed.length, true);
        lv.setUint32(22, uncompressed.length, true);
        lv.setUint16(26, nameBytes.length, true);
        lv.setUint16(28, 0, true);
        localHeader.set(nameBytes, 30);

        localParts.push(localHeader, compressed);

        const centralHeader = new Uint8Array(46 + nameBytes.length);
        const cv = new DataView(centralHeader.buffer);
        cv.setUint32(0, 0x02014b50, true);
        cv.setUint16(4, 20, true);
        cv.setUint16(6, 20, true);
        cv.setUint16(8, 0x0800, true);
        cv.setUint16(10, method, true);
        cv.setUint16(12, 0, true);
        cv.setUint16(14, 0, true);
        cv.setUint32(16, crc, true);
        cv.setUint32(20, compressed.length, true);
        cv.setUint32(24, uncompressed.length, true);
        cv.setUint16(28, nameBytes.length, true);
        cv.setUint16(30, 0, true);
        cv.setUint16(32, 0, true);
        cv.setUint16(34, 0, true);
        cv.setUint16(36, 0, true);
        cv.setUint32(38, 0, true);
        cv.setUint32(42, offset, true);
        centralHeader.set(nameBytes, 46);
        centralParts.push(centralHeader);

        offset += localHeader.length + compressed.length;
      }

      const centralSize = centralParts.reduce((sum, p) => sum + p.length, 0);
      const eocd = new Uint8Array(22);
      const ev = new DataView(eocd.buffer);
      ev.setUint32(0, 0x06054b50, true);
      ev.setUint16(4, 0, true);
      ev.setUint16(6, 0, true);
      ev.setUint16(8, fileMap.size, true);
      ev.setUint16(10, fileMap.size, true);
      ev.setUint32(12, centralSize, true);
      ev.setUint32(16, offset, true);
      ev.setUint16(20, 0, true);

      const totalSize = offset + centralSize + eocd.length;
      const result = new Uint8Array(totalSize);
      let cursor = 0;
      for (const part of localParts) { result.set(part, cursor); cursor += part.length; }
      for (const part of centralParts) { result.set(part, cursor); cursor += part.length; }
      result.set(eocd, cursor);
      return result;
    }

    async function saveFileToServer(relativePath, body, contentType = 'application/octet-stream') {
      const res = await fetch(buildApiUrl('/api/file', { path: relativePath }), {
        method: 'PUT',
        headers: { 'Content-Type': contentType },
        body,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || res.statusText || 'Failed to save file');
      }
      return data;
    }

    function escapeXmlText(text) {
      return String(text || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
    }

    function renderMarkdownEditor(container, initialText, entry) {
      let currentMode = 'split';
      let currentText = initialText;
      let isDirty = false;
      let previewTimer = null;

      const shell = document.createElement('div');
      shell.className = 'editor-shell';

      const toolbar = document.createElement('div');
      toolbar.className = 'editor-toolbar';
      toolbar.innerHTML =
        '<div class="editor-toolbar-group">' +
          '<button type="button" class="editor-btn" data-mode="preview">Preview</button>' +
          '<button type="button" class="editor-btn active" data-mode="split">Split</button>' +
          '<button type="button" class="editor-btn" data-mode="edit">Edit</button>' +
          '<span style="width:1px;height:18px;background:var(--border);margin:0 4px"></span>' +
          '<button type="button" class="editor-btn" data-snippet="bold" title="Bold"><b>B</b></button>' +
          '<button type="button" class="editor-btn" data-snippet="italic" title="Italic"><i>I</i></button>' +
          '<button type="button" class="editor-btn" data-snippet="h2" title="Heading 2">H2</button>' +
          '<button type="button" class="editor-btn" data-snippet="table" title="Insert Table">Table</button>' +
          '<button type="button" class="editor-btn" data-snippet="mermaid" title="Insert Mermaid Diagram">+ Mermaid</button>' +
        '</div>' +
        '<div class="editor-toolbar-group">' +
          '<span class="editor-dirty">● Unsaved</span>' +
          '<button type="button" class="editor-btn save-btn">💾 Save (Ctrl+S)</button>' +
        '</div>';

      const workspace = document.createElement('div');
      workspace.className = 'md-workspace';

      const editorPane = document.createElement('div');
      editorPane.className = 'md-editor-pane';
      const textarea = document.createElement('textarea');
      textarea.className = 'md-textarea';
      textarea.value = currentText;
      textarea.spellcheck = false;
      editorPane.appendChild(textarea);

      const previewPane = document.createElement('div');
      previewPane.className = 'md-preview-pane';
      const prose = document.createElement('div');
      prose.className = 'md-prose';
      previewPane.appendChild(prose);

      workspace.appendChild(editorPane);
      workspace.appendChild(previewPane);
      shell.appendChild(toolbar);
      shell.appendChild(workspace);
      container.innerHTML = '';
      container.appendChild(shell);

      const dirtyBadge = toolbar.querySelector('.editor-dirty');
      const saveBtn = toolbar.querySelector('.save-btn');

      function updatePreview() {
        prose.innerHTML = renderMarkdownToHtml(textarea.value);
        renderMermaidDiagrams(prose);
      }

      function applyMode(mode) {
        currentMode = mode;
        toolbar.querySelectorAll('[data-mode]').forEach((b) => {
          b.classList.toggle('active', b.getAttribute('data-mode') === mode);
        });
        editorPane.style.display = mode === 'preview' ? 'none' : 'flex';
        previewPane.style.display = mode === 'edit' ? 'none' : 'block';
        if (mode !== 'edit') updatePreview();
      }

      function insertSnippet(type) {
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const selected = textarea.value.slice(start, end) || 'text';
        let replacement = selected;
        if (type === 'bold') replacement = '**' + selected + '**';
        else if (type === 'italic') replacement = '*' + selected + '*';
        else if (type === 'h2') replacement = '\\n## ' + selected + '\\n';
        else if (type === 'table') {
          replacement = '\\n| Column 1 | Column 2 |\\n| --- | --- |\\n| Value 1 | Value 2 |\\n';
        } else if (type === 'mermaid') {
          replacement = '\\n\`\`\`mermaid\\nflowchart TD\\n  A[Start] --> B{Decision}\\n  B -->|Yes| C[Done]\\n  B -->|No| D[Retry]\\n\`\`\`\\n';
        }
        textarea.setRangeText(replacement, start, end, 'end');
        textarea.focus();
        textarea.dispatchEvent(new Event('input'));
      }

      async function saveMarkdown() {
        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving...';
        try {
          await saveFileToServer(entry.relativePath, textarea.value, 'text/markdown; charset=utf-8');
          isDirty = false;
          dirtyBadge.classList.remove('visible');
          showToast('Saved ' + entry.name);
        } catch (err) {
          showToast('Save failed: ' + err.message);
        } finally {
          saveBtn.disabled = false;
          saveBtn.textContent = '💾 Save (Ctrl+S)';
        }
      }

      toolbar.querySelectorAll('[data-mode]').forEach((btn) => {
        btn.onclick = () => applyMode(btn.getAttribute('data-mode'));
      });
      toolbar.querySelectorAll('[data-snippet]').forEach((btn) => {
        btn.onclick = () => insertSnippet(btn.getAttribute('data-snippet'));
      });
      saveBtn.onclick = saveMarkdown;

      textarea.addEventListener('input', () => {
        currentText = textarea.value;
        isDirty = true;
        dirtyBadge.classList.add('visible');
        clearTimeout(previewTimer);
        previewTimer = setTimeout(() => {
          if (currentMode !== 'edit') updatePreview();
        }, 320);
      });

      shell._saveHandler = saveMarkdown;
      container._activeSaveHandler = saveMarkdown;
      updatePreview();
    }

    async function renderCsvEditor(container, text, entry) {
      const parsed = parseCsv(text);
      const rows = parsed.rows.length ? parsed.rows.map((r) => [...r]) : [['']];
      const delimiter = parsed.delimiter || ',';

      const shell = document.createElement('div');
      shell.className = 'editor-shell';

      const toolbar = document.createElement('div');
      toolbar.className = 'editor-toolbar';
      toolbar.innerHTML =
        '<div class="editor-toolbar-group">' +
          '<button type="button" class="editor-btn" data-action="add-row">+ Row</button>' +
          '<button type="button" class="editor-btn" data-action="add-col">+ Column</button>' +
        '</div>' +
        '<div class="editor-toolbar-group">' +
          '<span class="editor-dirty">● Unsaved</span>' +
          '<button type="button" class="editor-btn save-btn">💾 Save CSV</button>' +
        '</div>';

      const scroll = document.createElement('div');
      scroll.className = 'table-scroll';
      const table = document.createElement('table');
      table.className = 'data-table xlsx-editor-table';
      const dirtyBadge = toolbar.querySelector('.editor-dirty');

      function rebuildTable() {
        const colCount = Math.max(1, ...rows.map((r) => r.length));
        table.innerHTML = '';
        const thead = document.createElement('thead');
        const hr = document.createElement('tr');
        const corner = document.createElement('th');
        corner.className = 'row-num';
        corner.textContent = '#';
        hr.appendChild(corner);
        for (let c = 0; c < colCount; c++) {
          const th = document.createElement('th');
          th.textContent = indexToColumnRef(c);
          hr.appendChild(th);
        }
        thead.appendChild(hr);
        table.appendChild(thead);

        const tbody = document.createElement('tbody');
        rows.forEach((row, rIdx) => {
          const tr = document.createElement('tr');
          const num = document.createElement('td');
          num.className = 'row-num';
          num.textContent = String(rIdx + 1);
          tr.appendChild(num);
          for (let cIdx = 0; cIdx < colCount; cIdx++) {
            const td = document.createElement('td');
            td.contentEditable = 'true';
            td.textContent = row[cIdx] !== undefined ? String(row[cIdx]) : '';
            td.addEventListener('input', () => {
              rows[rIdx][cIdx] = td.textContent;
              dirtyBadge.classList.add('visible');
            });
            tr.appendChild(td);
          }
          tbody.appendChild(tr);
        });
        table.appendChild(tbody);
      }

      async function saveCsv() {
        const csvText = rows
          .map((row) =>
            row
              .map((cell) => {
                const s = String(cell ?? '');
                if (s.includes(delimiter) || s.includes('"') || s.includes('\\n')) {
                  return '"' + s.replace(/"/g, '""') + '"';
                }
                return s;
              })
              .join(delimiter)
          )
          .join('\\n');
        await saveFileToServer(entry.relativePath, csvText, 'text/csv; charset=utf-8');
        dirtyBadge.classList.remove('visible');
        showToast('Saved ' + entry.name);
      }

      toolbar.querySelector('[data-action="add-row"]').onclick = () => {
        const cols = Math.max(1, ...rows.map((r) => r.length));
        rows.push(new Array(cols).fill(''));
        dirtyBadge.classList.add('visible');
        rebuildTable();
      };
      toolbar.querySelector('[data-action="add-col"]').onclick = () => {
        rows.forEach((r) => r.push(''));
        dirtyBadge.classList.add('visible');
        rebuildTable();
      };
      toolbar.querySelector('.save-btn').onclick = saveCsv;
      container._activeSaveHandler = saveCsv;

      scroll.appendChild(table);
      shell.appendChild(toolbar);
      shell.appendChild(scroll);
      container.innerHTML = '';
      container.appendChild(shell);
      rebuildTable();
    }

    async function renderWordEditor(container, arrayBuffer, entry, downloadUrl) {
      if (entry.extension === '.doc') {
        renderUnsupportedOfficeNotice(
          container,
          entry,
          downloadUrl,
          'Legacy binary .doc files require OnlyOffice Web to edit directly. Switch to OnlyOffice Web tab above.'
        );
        return;
      }

      const files = await unzipOpenXml(arrayBuffer);
      const docXml = readZipText(files, 'word/document.xml');
      if (!docXml) throw new Error('Could not find word/document.xml inside this .docx file.');
      const doc = parseXmlString(docXml);

      const shell = document.createElement('div');
      shell.className = 'editor-shell';
      const toolbar = document.createElement('div');
      toolbar.className = 'editor-toolbar';
      toolbar.innerHTML =
        '<div class="editor-toolbar-group">' +
          '<button type="button" class="editor-btn" data-cmd="bold"><b>B</b></button>' +
          '<button type="button" class="editor-btn" data-cmd="italic"><i>I</i></button>' +
          '<button type="button" class="editor-btn" data-cmd="underline"><u>U</u></button>' +
          '<button type="button" class="editor-btn" data-cmd="formatBlock" data-val="H1">H1</button>' +
          '<button type="button" class="editor-btn" data-cmd="formatBlock" data-val="H2">H2</button>' +
          '<button type="button" class="editor-btn" data-cmd="formatBlock" data-val="P">P</button>' +
        '</div>' +
        '<div class="editor-toolbar-group">' +
          '<span class="editor-dirty">● Unsaved</span>' +
          '<button type="button" class="editor-btn save-btn">💾 Save .docx</button>' +
        '</div>';

      const scroll = document.createElement('div');
      scroll.className = 'docx-editor-scroll';
      const page = document.createElement('div');
      page.className = 'docx-editor-page';
      page.contentEditable = 'true';

      const body = findDescendantElements(doc.documentElement, 'body')[0];
      const paragraphs = body ? findChildElements(body, 'p') : findDescendantElements(doc.documentElement, 'p');
      paragraphs.forEach((pEl) => {
        const text = findDescendantElements(pEl, 't').map((t) => t.textContent || '').join('');
        const pStyleEl = findDescendantElements(pEl, 'pStyle')[0];
        const styleVal = pStyleEl ? getXmlAttr(pStyleEl, 'val') : '';
        let tag = 'p';
        if (/^Heading1|^Title/i.test(styleVal)) tag = 'h1';
        else if (/^Heading2/i.test(styleVal)) tag = 'h2';
        else if (/^Heading3/i.test(styleVal)) tag = 'h3';
        const el = document.createElement(tag);
        el.textContent = text || '';
        if (!text) el.innerHTML = '<br />';
        page.appendChild(el);
      });

      if (!page.childNodes.length) {
        page.innerHTML = '<p><br /></p>';
      }

      const dirtyBadge = toolbar.querySelector('.editor-dirty');
      const saveBtn = toolbar.querySelector('.save-btn');
      page.addEventListener('input', () => dirtyBadge.classList.add('visible'));

      toolbar.querySelectorAll('[data-cmd]').forEach((btn) => {
        btn.onclick = () => {
          document.execCommand(btn.getAttribute('data-cmd'), false, btn.getAttribute('data-val') || null);
          page.focus();
          dirtyBadge.classList.add('visible');
        };
      });

      async function saveDocx() {
        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving...';
        try {
          const blocks = Array.from(page.children).length ? Array.from(page.children) : [page];
          const pXmlList = blocks.map((node) => {
            const tag = node.tagName ? node.tagName.toUpperCase() : 'P';
            const style = tag === 'H1' ? 'Heading1' : tag === 'H2' ? 'Heading2' : tag === 'H3' ? 'Heading3' : '';
            const pPr = style ? '<w:pPr><w:pStyle w:val="' + style + '"/></w:pPr>' : '';
            const text = (node.innerText || node.textContent || '').replace(/\\u00a0/g, ' ');
            return '<w:p>' + pPr + '<w:r><w:t xml:space="preserve">' + escapeXmlText(text) + '</w:t></w:r></w:p>';
          });
          const newDocXml =
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
            '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
              '<w:body>' + pXmlList.join('') + '<w:sectPr/></w:body>' +
            '</w:document>';
          files.set('word/document.xml', new TextEncoder().encode(newDocXml));
          const zipped = await zipOpenXml(files);
          await saveFileToServer(entry.relativePath, zipped, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
          dirtyBadge.classList.remove('visible');
          showToast('Saved ' + entry.name);
        } catch (err) {
          showToast('Save failed: ' + err.message);
        } finally {
          saveBtn.disabled = false;
          saveBtn.textContent = '💾 Save .docx';
        }
      }

      saveBtn.onclick = saveDocx;
      container._activeSaveHandler = saveDocx;
      scroll.appendChild(page);
      shell.appendChild(toolbar);
      shell.appendChild(scroll);
      container.innerHTML = '';
      container.appendChild(shell);
    }

    async function renderExcelEditor(container, arrayBuffer, entry, downloadUrl) {
      if (entry.extension === '.xls') {
        renderUnsupportedOfficeNotice(
          container,
          entry,
          downloadUrl,
          'Legacy binary .xls files require OnlyOffice Web to edit directly. Switch to OnlyOffice Web tab above.'
        );
        return;
      }

      const files = await unzipOpenXml(arrayBuffer);
      const sharedStrings = [];
      const sstXml = readZipText(files, 'xl/sharedStrings.xml');
      if (sstXml) {
        const sstDoc = parseXmlString(sstXml);
        findDescendantElements(sstDoc.documentElement, 'si').forEach((si) => {
          sharedStrings.push(findDescendantElements(si, 't').map((t) => t.textContent || '').join(''));
        });
      }

      const sheetEntries = Array.from(files.keys())
        .filter((k) => /^xl\\/worksheets\\/sheet\\d+\\.xml$/i.test(k))
        .sort()
        .map((path, idx) => ({ name: 'Sheet ' + (idx + 1), path }));

      if (!sheetEntries.length) throw new Error('No worksheets found in this workbook.');

      const workbookXml = readZipText(files, 'xl/workbook.xml');
      if (workbookXml) {
        const wbDoc = parseXmlString(workbookXml);
        const wbSheets = findDescendantElements(wbDoc.documentElement, 'sheet');
        wbSheets.forEach((s, i) => {
          if (sheetEntries[i] && getXmlAttr(s, 'name')) sheetEntries[i].name = getXmlAttr(s, 'name');
        });
      }

      const sheetDataMap = new Map();
      sheetEntries.forEach((se) => {
        const xml = readZipText(files, se.path);
        const doc = xml ? parseXmlString(xml) : null;
        const rows = [];
        if (doc) {
          findDescendantElements(doc.documentElement, 'row').forEach((rowEl) => {
            const rIdx = Math.max(0, (Number(getXmlAttr(rowEl, 'r')) || rows.length + 1) - 1);
            while (rows.length <= rIdx) rows.push([]);
            findChildElements(rowEl, 'c').forEach((cellEl) => {
              const ref = getXmlAttr(cellEl, 'r');
              const cIdx = ref ? columnRefToIndex(ref) : rows[rIdx].length;
              if (cIdx < 0) return;
              const type = getXmlAttr(cellEl, 't');
              let val = '';
              if (type === 's') {
                const vEl = findChildElements(cellEl, 'v')[0];
                val = sharedStrings[Number(vEl ? vEl.textContent : -1)] || '';
              } else if (type === 'inlineStr') {
                val = findDescendantElements(cellEl, 't').map((t) => t.textContent || '').join('');
              } else {
                const vEl = findChildElements(cellEl, 'v')[0];
                val = vEl ? vEl.textContent || '' : '';
              }
              rows[rIdx][cIdx] = val;
            });
          });
        }
        if (!rows.length) rows.push(['', '', '']);
        sheetDataMap.set(se.path, rows);
      });

      let activeSheetIdx = 0;
      const shell = document.createElement('div');
      shell.className = 'editor-shell';
      const toolbar = document.createElement('div');
      toolbar.className = 'editor-toolbar';
      const tabs = document.createElement('div');
      tabs.className = 'editor-toolbar-group';
      const actions = document.createElement('div');
      actions.className = 'editor-toolbar-group';
      actions.innerHTML =
        '<button type="button" class="editor-btn" data-action="add-row">+ Row</button>' +
        '<span class="editor-dirty">● Unsaved</span>' +
        '<button type="button" class="editor-btn save-btn">💾 Save .xlsx</button>';
      toolbar.appendChild(tabs);
      toolbar.appendChild(actions);

      const scroll = document.createElement('div');
      scroll.className = 'table-scroll';
      const table = document.createElement('table');
      table.className = 'data-table xlsx-editor-table';
      scroll.appendChild(table);
      shell.appendChild(toolbar);
      shell.appendChild(scroll);
      container.innerHTML = '';
      container.appendChild(shell);

      const dirtyBadge = actions.querySelector('.editor-dirty');
      const saveBtn = actions.querySelector('.save-btn');

      function renderSheet() {
        tabs.innerHTML = '';
        sheetEntries.forEach((se, idx) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'editor-btn' + (idx === activeSheetIdx ? ' active' : '');
          btn.textContent = se.name;
          btn.onclick = () => { activeSheetIdx = idx; renderSheet(); };
          tabs.appendChild(btn);
        });

        const rows = sheetDataMap.get(sheetEntries[activeSheetIdx].path);
        const colCount = Math.max(3, ...rows.map((r) => r.length));
        table.innerHTML = '';
        const thead = document.createElement('thead');
        const hr = document.createElement('tr');
        const corner = document.createElement('th');
        corner.className = 'row-num';
        corner.textContent = '#';
        hr.appendChild(corner);
        for (let c = 0; c < colCount; c++) {
          const th = document.createElement('th');
          th.textContent = indexToColumnRef(c);
          hr.appendChild(th);
        }
        thead.appendChild(hr);
        table.appendChild(thead);

        const tbody = document.createElement('tbody');
        rows.forEach((row, rIdx) => {
          const tr = document.createElement('tr');
          const num = document.createElement('td');
          num.className = 'row-num';
          num.textContent = String(rIdx + 1);
          tr.appendChild(num);
          for (let cIdx = 0; cIdx < colCount; cIdx++) {
            const td = document.createElement('td');
            td.contentEditable = 'true';
            td.textContent = row[cIdx] !== undefined ? String(row[cIdx]) : '';
            td.addEventListener('input', () => {
              rows[rIdx][cIdx] = td.textContent;
              dirtyBadge.classList.add('visible');
            });
            tr.appendChild(td);
          }
          tbody.appendChild(tr);
        });
        table.appendChild(tbody);
      }

      actions.querySelector('[data-action="add-row"]').onclick = () => {
        const rows = sheetDataMap.get(sheetEntries[activeSheetIdx].path);
        rows.push(['']);
        dirtyBadge.classList.add('visible');
        renderSheet();
      };

      async function saveXlsx() {
        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving...';
        try {
          const encoder = new TextEncoder();
          for (const se of sheetEntries) {
            const rows = sheetDataMap.get(se.path);
            const rowXml = rows.map((row, rIdx) => {
              const rNum = rIdx + 1;
              const cellsXml = row.map((val, cIdx) => {
                if (val === undefined || val === '') return '';
                const ref = indexToColumnRef(cIdx) + rNum;
                const str = String(val);
                if (/^-?\\d+(\\.\\d+)?$/.test(str.trim())) {
                  return '<c r="' + ref + '"><v>' + str.trim() + '</v></c>';
                }
                return '<c r="' + ref + '" t="inlineStr"><is><t>' + escapeXmlText(str) + '</t></is></c>';
              }).join('');
              return '<row r="' + rNum + '">' + cellsXml + '</row>';
            }).join('');

            const sheetXml =
              '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
              '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
                '<sheetData>' + rowXml + '</sheetData>' +
              '</worksheet>';
            files.set(se.path, encoder.encode(sheetXml));
          }
          const zipped = await zipOpenXml(files);
          await saveFileToServer(entry.relativePath, zipped, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
          dirtyBadge.classList.remove('visible');
          showToast('Saved ' + entry.name);
        } catch (err) {
          showToast('Save failed: ' + err.message);
        } finally {
          saveBtn.disabled = false;
          saveBtn.textContent = '💾 Save .xlsx';
        }
      }

      saveBtn.onclick = saveXlsx;
      container._activeSaveHandler = saveXlsx;
      renderSheet();
    }

    async function renderPowerPointEditor(container, arrayBuffer, entry, downloadUrl) {
      if (entry.extension === '.ppt') {
        renderUnsupportedOfficeNotice(
          container,
          entry,
          downloadUrl,
          'Legacy binary .ppt files require OnlyOffice Web to edit directly. Switch to OnlyOffice Web tab above.'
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

      if (!slidePaths.length) throw new Error('No slides found in this .pptx presentation.');

      const slides = slidePaths.map((slidePath) => {
        const xmlText = readZipText(files, slidePath);
        const doc = parseXmlString(xmlText);
        let title = '';
        const bodyLines = [];
        findDescendantElements(doc.documentElement, 'sp').forEach((sp) => {
          const ph = findDescendantElements(sp, 'ph')[0];
          const phType = ph ? getXmlAttr(ph, 'type') : '';
          const isTitle = phType === 'title' || phType === 'ctrTitle';
          const paras = findDescendantElements(sp, 'p')
            .map((p) => findDescendantElements(p, 't').map((t) => t.textContent || '').join('').trim())
            .filter(Boolean);
          if (isTitle && !title && paras.length) {
            title = paras.join(' ');
          } else {
            paras.forEach((line) => bodyLines.push(line));
          }
        });
        return { slidePath, title, bodyText: bodyLines.join('\\n') };
      });

      let activeSlide = 0;
      const shell = document.createElement('div');
      shell.className = 'editor-shell';
      const toolbar = document.createElement('div');
      toolbar.className = 'editor-toolbar';
      toolbar.innerHTML =
        '<div class="editor-toolbar-group"><span class="viewer-badge">📽️ ' + slides.length + ' slides</span></div>' +
        '<div class="editor-toolbar-group">' +
          '<span class="editor-dirty">● Unsaved</span>' +
          '<button type="button" class="editor-btn save-btn">💾 Save .pptx</button>' +
        '</div>';

      const layout = document.createElement('div');
      layout.className = 'pptx-editor-layout';
      const sidebar = document.createElement('div');
      sidebar.className = 'pptx-editor-sidebar';
      const stage = document.createElement('div');
      stage.className = 'pptx-editor-stage';
      layout.appendChild(sidebar);
      layout.appendChild(stage);
      shell.appendChild(toolbar);
      shell.appendChild(layout);
      container.innerHTML = '';
      container.appendChild(shell);

      const dirtyBadge = toolbar.querySelector('.editor-dirty');
      const saveBtn = toolbar.querySelector('.save-btn');

      function renderSlideEditor() {
        sidebar.innerHTML = '';
        slides.forEach((s, idx) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'pptx-thumb' + (idx === activeSlide ? ' active' : '');
          btn.textContent = (idx + 1) + '. ' + (s.title || 'Slide ' + (idx + 1));
          btn.onclick = () => { activeSlide = idx; renderSlideEditor(); };
          sidebar.appendChild(btn);
        });

        const cur = slides[activeSlide];
        stage.innerHTML = '';
        const card = document.createElement('div');
        card.className = 'pptx-editor-card';
        const titleInput = document.createElement('input');
        titleInput.className = 'pptx-editor-input';
        titleInput.placeholder = 'Slide title...';
        titleInput.value = cur.title;
        titleInput.oninput = () => {
          cur.title = titleInput.value;
          dirtyBadge.classList.add('visible');
          const thumb = sidebar.children[activeSlide];
          if (thumb) thumb.textContent = (activeSlide + 1) + '. ' + (cur.title || 'Slide ' + (activeSlide + 1));
        };

        const bodyArea = document.createElement('textarea');
        bodyArea.className = 'pptx-editor-textarea';
        bodyArea.placeholder = 'Slide content (one bullet per line)...';
        bodyArea.value = cur.bodyText;
        bodyArea.oninput = () => {
          cur.bodyText = bodyArea.value;
          dirtyBadge.classList.add('visible');
        };

        card.appendChild(titleInput);
        card.appendChild(bodyArea);
        stage.appendChild(card);
      }

      async function savePptx() {
        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving...';
        try {
          const encoder = new TextEncoder();
          slides.forEach((s) => {
            const bodyParas = s.bodyText
              .split('\\n')
              .map((line) => '<a:p><a:r><a:t>' + escapeXmlText(line) + '</a:t></a:r></a:p>')
              .join('');
            const slideXml =
              '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
              '<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">' +
                '<p:cSld><p:spTree>' +
                  '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>' +
                  '<p:grpSpPr/>' +
                  '<p:sp><p:nvSpPr><p:cNvPr id="2" name="Title"/><p:cNvSpPr/><p:nvPr><p:ph type="title"/></p:nvPr></p:nvSpPr>' +
                    '<p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:t>' + escapeXmlText(s.title) + '</a:t></a:r></a:p></p:txBody></p:sp>' +
                  '<p:sp><p:nvSpPr><p:cNvPr id="3" name="Content"/><p:cNvSpPr/><p:nvPr><p:ph idx="1"/></p:nvPr></p:nvSpPr>' +
                    '<p:txBody><a:bodyPr/><a:lstStyle/>' + bodyParas + '</p:txBody></p:sp>' +
                '</p:spTree></p:cSld>' +
              '</p:sld>';
            files.set(s.slidePath, encoder.encode(slideXml));
          });
          const zipped = await zipOpenXml(files);
          await saveFileToServer(entry.relativePath, zipped, 'application/vnd.openxmlformats-officedocument.presentationml.presentation');
          dirtyBadge.classList.remove('visible');
          showToast('Saved ' + entry.name);
        } catch (err) {
          showToast('Save failed: ' + err.message);
        } finally {
          saveBtn.disabled = false;
          saveBtn.textContent = '💾 Save .pptx';
        }
      }

      saveBtn.onclick = savePptx;
      container._activeSaveHandler = savePptx;
      renderSlideEditor();
    }

    function loadOnlyOfficeScript(apiScriptUrl) {
      if (window.DocsAPI && window.DocsAPI.DocEditor) {
        return Promise.resolve(window.DocsAPI);
      }
      return new Promise((resolve, reject) => {
        const existing = document.querySelector('script[data-onlyoffice-api]');
        if (existing) existing.remove();
        const script = document.createElement('script');
        script.src = apiScriptUrl;
        script.setAttribute('data-onlyoffice-api', '1');
        script.onload = () => {
          if (window.DocsAPI && window.DocsAPI.DocEditor) resolve(window.DocsAPI);
          else reject(new Error('DocsAPI failed to load from OnlyOffice server.'));
        };
        script.onerror = () => reject(new Error('Could not load OnlyOffice DocsAPI script from ' + apiScriptUrl));
        document.head.appendChild(script);
      });
    }

    async function renderOnlyOfficeEditor(container, entry, forceSettings = false) {
      const savedOoUrl = localStorage.getItem('lfs_onlyoffice_url') || 'http://127.0.0.1:8080';
      const defaultCallbackBase = state.apiBase.replace('127.0.0.1', 'host.docker.internal').replace('localhost', 'host.docker.internal');
      const savedCallbackUrl = localStorage.getItem('lfs_onlyoffice_callback_base') || defaultCallbackBase;
      const savedJwt = localStorage.getItem('lfs_onlyoffice_jwt') || '';

      function showSetupCard(statusMsg = '') {
        const dockerCmd = 'docker run -i -t -d -p 8080:80 --name onlyoffice-docs -e JWT_ENABLED=false --add-host=host.docker.internal:host-gateway onlyoffice/documentserver';
        container.innerHTML =
          '<div class="onlyoffice-setup">' +
            '<div class="onlyoffice-card">' +
              '<div style="display:flex;justify-content:space-between;align-items:center">' +
                '<strong style="font-size:15px">OnlyOffice Docs Web Setup</strong>' +
                '<span class="viewer-badge">' + escapeHtml(statusMsg || 'Configure & Connect') + '</span>' +
              '</div>' +
              '<p style="margin:0;font-size:12.5px;color:var(--muted);line-height:1.5">' +
                'Connect to a local OnlyOffice Document Server to edit Word, Excel, and PowerPoint with full formatting and auto-save directly to your computer.' +
              '</p>' +
              '<div class="onlyoffice-field">' +
                '<label>OnlyOffice Document Server URL</label>' +
                '<input id="ooUrlInput" type="text" value="' + escapeHtml(savedOoUrl) + '" placeholder="http://127.0.0.1:8080" />' +
              '</div>' +
              '<div class="onlyoffice-field">' +
                '<label>Callback Server URL (how OnlyOffice reaches this Local File Server)</label>' +
                '<div style="display:flex;gap:6px">' +
                  '<input id="ooCallbackInput" type="text" style="flex:1" value="' + escapeHtml(savedCallbackUrl) + '" />' +
                  '<button type="button" id="ooUseDockerHostBtn" class="editor-btn">Use host.docker.internal</button>' +
                '</div>' +
              '</div>' +
              '<div class="onlyoffice-field">' +
                '<label>JWT Secret (optional, leave empty if JWT_ENABLED=false)</label>' +
                '<input id="ooJwtInput" type="password" value="' + escapeHtml(savedJwt) + '" placeholder="Optional JWT secret" />' +
              '</div>' +
              '<div class="onlyoffice-field">' +
                '<label>Quick Install & Run OnlyOffice Web via Docker:</label>' +
                '<div class="onlyoffice-code">' + escapeHtml(dockerCmd) + '</div>' +
              '</div>' +
              '<div style="display:flex;gap:8px;justify-content:flex-end">' +
                '<button type="button" id="ooCopyDockerBtn" class="editor-btn">📋 Copy Docker Command</button>' +
                '<button type="button" id="ooLaunchBtn" class="editor-btn save-btn">🚀 Connect & Open in OnlyOffice</button>' +
              '</div>' +
            '</div>' +
          '</div>';

        container.querySelector('#ooCopyDockerBtn').onclick = () => copyText(dockerCmd, 'Docker command copied');
        container.querySelector('#ooUseDockerHostBtn').onclick = () => {
          container.querySelector('#ooCallbackInput').value = defaultCallbackBase;
        };
        container.querySelector('#ooLaunchBtn').onclick = () => {
          localStorage.setItem('lfs_onlyoffice_url', container.querySelector('#ooUrlInput').value.trim());
          localStorage.setItem('lfs_onlyoffice_callback_base', container.querySelector('#ooCallbackInput').value.trim());
          localStorage.setItem('lfs_onlyoffice_jwt', container.querySelector('#ooJwtInput').value.trim());
          renderOnlyOfficeEditor(container, entry, false);
        };
      }

      if (forceSettings) {
        showSetupCard('Settings');
        return;
      }

      container.innerHTML = '<div class="empty">Connecting to OnlyOffice Document Server...</div>';
      try {
        const status = await apiFetch('/api/onlyoffice/status', { url: savedOoUrl });
        if (!status.reachable) {
          showSetupCard('Server Not Reachable');
          return;
        }

        const cfgRes = await fetch(buildApiUrl('/api/onlyoffice/config'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            path: entry.relativePath,
            onlyofficeUrl: savedOoUrl,
            publicServerUrl: savedCallbackUrl,
            jwtSecret: savedJwt,
            mode: 'edit',
          }),
        });
        const cfgData = await cfgRes.json();
        if (!cfgRes.ok) throw new Error(cfgData.error || 'Failed to build OnlyOffice config');

        await loadOnlyOfficeScript(cfgData.apiScriptUrl);

        const shell = document.createElement('div');
        shell.className = 'editor-shell';
        const bar = document.createElement('div');
        bar.className = 'editor-toolbar';
        bar.innerHTML =
          '<div class="editor-toolbar-group">' +
            '<span class="viewer-badge">OnlyOffice Web</span>' +
            '<span style="font-size:12px;color:var(--muted)">Edits auto-save directly to disk</span>' +
          '</div>' +
          '<div class="editor-toolbar-group">' +
            '<button type="button" class="editor-btn" id="ooSettingsBtn">⚙ OnlyOffice Settings</button>' +
          '</div>';

        const mount = document.createElement('div');
        mount.id = 'onlyofficeEditorMount';
        mount.className = 'onlyoffice-mount';

        shell.appendChild(bar);
        shell.appendChild(mount);
        container.innerHTML = '';
        container.appendChild(shell);

        bar.querySelector('#ooSettingsBtn').onclick = () => renderOnlyOfficeEditor(container, entry, true);

        if (window._activeOnlyOfficeEditor && typeof window._activeOnlyOfficeEditor.destroyEditor === 'function') {
          try { window._activeOnlyOfficeEditor.destroyEditor(); } catch {}
        }
        window._activeOnlyOfficeEditor = new window.DocsAPI.DocEditor('onlyofficeEditorMount', cfgData.config);
      } catch (err) {
        showSetupCard(err.message);
      }
    }
  `;
}

module.exports = {
  renderMarkdownToHtml,
  renderEditorStyles,
  renderEditorClientScript,
};

  },
  "./src/gitUi": function(module, exports, require) {
/**
 * CSS styles for the GitHub Desktop-style Git Studio modal.
 */
function renderGitStyles() {
  return `
    .git-tab-shell {
      flex: 1;
      min-height: 0;
      display: none;
      flex-direction: column;
      background: #18181b;
      overflow: hidden;
    }
    .git-tab-shell.active {
      display: flex;
    }
    .git-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 10px 14px;
      background: #202026;
      border-bottom: 1px solid var(--border);
      flex-wrap: wrap;
    }
    .git-header-left, .git-header-right {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .git-repo-title {
      font-weight: 700;
      font-size: 13.5px;
      color: #f4f4f5;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .git-repo-path {
      font-size: 11px;
      color: var(--muted);
      max-width: 280px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .git-btn {
      background: #27272f;
      color: #f4f4f5;
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 5px 10px;
      font-size: 12px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }
    .git-btn:hover { border-color: var(--accent); background: #2f2f3a; }
    .git-btn:disabled { opacity: 0.45; cursor: not-allowed; }
    .git-btn-primary { background: #0284c7; border-color: #0ea5e9; color: #ffffff; font-weight: 600; }
    .git-btn-primary:hover { background: #0369a1; }
    .git-btn-success { background: #059669; border-color: #10b981; color: #ffffff; font-weight: 600; }
    .git-btn-success:hover { background: #047857; }
    .git-btn-danger { background: rgba(239, 68, 68, 0.16); border-color: rgba(239, 68, 68, 0.45); color: #fca5a5; }
    .git-btn-danger:hover { background: rgba(239, 68, 68, 0.28); }
    .git-btn-sm { padding: 3px 7px; font-size: 11px; }

    .git-select, .git-input, .git-textarea {
      background: #111115;
      color: #f4f4f5;
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 6px 9px;
      font-size: 12px;
      font-family: inherit;
    }
    .git-select:focus, .git-input:focus, .git-textarea:focus {
      outline: none;
      border-color: var(--accent);
    }

    .git-cred-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 7px 14px;
      font-size: 12px;
      background: #141418;
      border-bottom: 1px solid var(--border);
      flex-wrap: wrap;
    }
    .git-cred-bar.warn {
      background: rgba(245, 158, 11, 0.14);
      border-bottom-color: rgba(245, 158, 11, 0.35);
      color: #fde68a;
    }
    .git-cred-bar.ok {
      color: #cbd5e1;
    }
    .git-inprogress-bar {
      display: none;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 8px 14px;
      background: rgba(239, 68, 68, 0.15);
      border-bottom: 1px solid rgba(239, 68, 68, 0.35);
      color: #fecaca;
      font-size: 12px;
    }
    .git-inprogress-bar.visible { display: flex; }

    .git-tabs {
      display: flex;
      align-items: center;
      gap: 4px;
      padding: 6px 14px 0;
      background: #1b1b20;
      border-bottom: 1px solid var(--border);
    }
    .git-tab {
      background: transparent;
      color: var(--muted);
      border: none;
      border-bottom: 2px solid transparent;
      padding: 8px 14px;
      font-size: 12.5px;
      font-weight: 600;
      cursor: pointer;
    }
    .git-tab:hover { color: #f4f4f5; }
    .git-tab.active {
      color: var(--accent);
      border-bottom-color: var(--accent);
    }

    .git-inline-panel {
      display: none;
      padding: 10px 14px;
      background: #222229;
      border-bottom: 1px solid var(--border);
      gap: 8px;
      align-items: center;
      flex-wrap: wrap;
      font-size: 12px;
    }
    .git-inline-panel.visible { display: flex; }

    .git-workspace {
      flex: 1;
      min-height: 0;
      display: grid;
      grid-template-columns: 340px 1fr;
    }
    @media (max-width: 820px) {
      .git-workspace { grid-template-columns: 1fr; grid-template-rows: 260px 1fr; }
    }
    .git-sidebar {
      border-right: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      min-height: 0;
      background: #1a1a1f;
    }
    .git-list-scroll {
      flex: 1;
      overflow-y: auto;
      padding: 8px;
    }
    .git-section-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--muted);
      padding: 6px 6px 4px;
    }
    .git-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      padding: 6px 8px;
      border-radius: 6px;
      cursor: pointer;
      font-size: 12px;
      border: 1px solid transparent;
    }
    .git-item:hover { background: rgba(255, 255, 255, 0.05); }
    .git-item.active {
      background: rgba(96, 205, 255, 0.14);
      border-color: rgba(96, 205, 255, 0.35);
    }
    .git-item-name {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      color: #e4e4e7;
    }
    .git-badge {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 10.5px;
      font-weight: 700;
      padding: 1px 5px;
      border-radius: 4px;
      flex-shrink: 0;
    }
    .git-badge-M { background: rgba(245, 158, 11, 0.2); color: #fbbf24; }
    .git-badge-A, .git-badge-untracked { background: rgba(16, 185, 129, 0.2); color: #34d399; }
    .git-badge-D { background: rgba(239, 68, 68, 0.2); color: #f87171; }
    .git-badge-R { background: rgba(56, 189, 248, 0.2); color: #7dd3fc; }

    .git-commit-box {
      border-top: 1px solid var(--border);
      padding: 10px;
      background: #16161a;
      display: flex;
      flex-direction: column;
      gap: 7px;
    }
    .git-checkbox-row {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 11.5px;
      color: #d4d4d8;
      cursor: pointer;
      user-select: none;
    }
    .git-diff-pane {
      display: flex;
      flex-direction: column;
      min-height: 0;
      background: #0d1117;
    }
    .git-diff-head {
      padding: 8px 14px;
      background: #161b22;
      border-bottom: 1px solid var(--border);
      font-size: 12px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      color: #cbd5e1;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .git-diff-body {
      flex: 1;
      overflow: auto;
      padding: 10px 0;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 12px;
      line-height: 1.5;
    }
    .git-diff-line {
      padding: 0 14px;
      white-space: pre-wrap;
      word-break: break-all;
    }
    .git-diff-add { background: rgba(46, 160, 67, 0.2); color: #aff5b4; }
    .git-diff-del { background: rgba(248, 81, 73, 0.2); color: #ffdcd7; }
    .git-diff-hunk { background: rgba(56, 139, 253, 0.15); color: #79c0ff; padding-top: 3px; padding-bottom: 3px; }
    .git-diff-meta { color: #8b949e; }
    .git-empty {
      padding: 24px;
      text-align: center;
      color: var(--muted);
      font-size: 12.5px;
    }
  `;
}

/**
 * Render HTML markup for the Git Studio tab view inside File Explorer.
 */
function renderGitStudioHtml() {
  return `
    <div id="gitStudioView" class="git-tab-shell" role="region" aria-label="Git Studio">
        <div class="git-header">
          <div class="git-header-left">
            <div class="git-repo-title">
              <span>🌿 Git Studio</span>
              <span id="gitRepoName"></span>
            </div>
            <span id="gitRepoPath" class="git-repo-path"></span>
            <select id="gitBranchSelect" class="git-select" title="Switch branch"></select>
            <button id="gitNewBranchBtn" class="git-btn" title="Create new branch">＋ Branch</button>
            <button id="gitRebaseOpenBtn" class="git-btn" title="Rebase current branch">🔀 Rebase</button>
          </div>
          <div class="git-header-right">
            <button id="gitFetchBtn" class="git-btn" title="Fetch all remotes">🔄 Fetch</button>
            <button id="gitPullBtn" class="git-btn" title="Pull current branch">⬇️ Pull</button>
            <button id="gitPushHeaderBtn" class="git-btn git-btn-primary" title="Push or Publish branch">⬆️ Push</button>
            <button id="gitRefreshBtn" class="git-btn" title="Refresh Git status">↻</button>
            <button id="gitOpenVsCodeBtn" class="git-btn" title="Open repo in VS Code">💻 VS Code</button>
            <button id="gitOpenGhosttyBtn" class="git-btn" title="Open repo in Ghostty">👻 Ghostty</button>
            <button id="gitOpenTerminalBtn" class="git-btn" title="Open repo in Terminal">🖥️ Terminal</button>
            <button id="gitOpenFolderTabBtn" class="git-btn" title="Browse repo files in new Explorer tab">📂 Files</button>
            <button id="gitCloseBtn" class="git-btn" title="Close Git tab">✕</button>
          </div>
        </div>

        <div id="gitCredBar" class="git-cred-bar ok"></div>
        <div id="gitInProgressBar" class="git-inprogress-bar"></div>

        <div id="gitBranchPanel" class="git-inline-panel">
          <strong>New Branch:</strong>
          <input id="gitNewBranchInput" class="git-input" placeholder="feature/my-branch" style="width:200px" />
          <span style="color:var(--muted)">from</span>
          <select id="gitNewBranchBase" class="git-select"></select>
          <button id="gitCreateBranchConfirmBtn" class="git-btn git-btn-primary">Create &amp; Checkout</button>
          <button id="gitBranchPanelCancelBtn" class="git-btn">Cancel</button>
        </div>

        <div id="gitRebasePanel" class="git-inline-panel">
          <strong>Rebase current branch onto:</strong>
          <select id="gitRebaseTargetSelect" class="git-select"></select>
          <button id="gitRebaseConfirmBtn" class="git-btn git-btn-primary">Start Rebase</button>
          <button id="gitRebaseCancelBtn" class="git-btn">Cancel</button>
        </div>

        <div class="git-tabs">
          <button class="git-tab active" data-git-tab="changes">Changes <span id="gitChangesCount"></span></button>
          <button class="git-tab" data-git-tab="history">History (Cherry-pick / Squash)</button>
          <button class="git-tab" data-git-tab="stashes">Stashes <span id="gitStashesCount"></span></button>
        </div>

        <div id="gitTabChanges" class="git-workspace">
          <div class="git-sidebar">
            <div class="git-list-scroll" id="gitChangesList"></div>
            <div class="git-commit-box">
              <input id="gitCommitSummary" class="git-input" placeholder="Commit summary (required)" />
              <textarea id="gitCommitDesc" class="git-textarea" rows="2" placeholder="Description (optional)"></textarea>
              <label class="git-checkbox-row">
                <input id="gitSkipHuskyCheck" type="checkbox" />
                <span>Skip Husky / Hooks (<code>--no-verify</code>, <code>HUSKY=0</code>)</span>
              </label>
              <div style="display:flex;gap:6px">
                <button id="gitCommitBtn" class="git-btn git-btn-success" style="flex:1;justify-content:center">✓ Commit</button>
                <button id="gitPublishBtn" class="git-btn git-btn-primary" style="flex:1;justify-content:center">⬆️ Push</button>
              </div>
            </div>
          </div>
          <div class="git-diff-pane">
            <div id="gitChangesDiffHead" class="git-diff-head">Select a file to view code changes</div>
            <div id="gitChangesDiffBody" class="git-diff-body"><div class="git-empty">Select a changed file on the left to inspect its diff.</div></div>
          </div>
        </div>

        <div id="gitTabHistory" class="git-workspace" style="display:none">
          <div class="git-sidebar">
            <div style="padding:8px;border-bottom:1px solid var(--border);display:flex;flex-direction:column;gap:6px;background:#16161a">
              <div style="display:flex;gap:6px;align-items:center">
                <select id="gitHistoryBranchSelect" class="git-select" style="flex:1" title="View commits from branch"></select>
                <button id="gitToggleSquashBtn" class="git-btn git-btn-sm" title="Squash last N commits">🗜️ Squash</button>
              </div>
              <div id="gitSquashBox" style="display:none;flex-direction:column;gap:6px;padding-top:4px;border-top:1px solid var(--border)">
                <div style="display:flex;gap:6px;align-items:center;font-size:11.5px">
                  <span>Squash last</span>
                  <input id="gitSquashCount" class="git-input" type="number" min="2" max="50" value="2" style="width:60px" />
                  <span>commits</span>
                </div>
                <input id="gitSquashMessage" class="git-input" placeholder="Squashed commit message" />
                <button id="gitSquashConfirmBtn" class="git-btn git-btn-primary git-btn-sm">Squash Commits</button>
              </div>
            </div>
            <div class="git-list-scroll" id="gitCommitsList"></div>
          </div>
          <div class="git-diff-pane">
            <div id="gitHistoryDiffHead" class="git-diff-head">Select a commit to view diff</div>
            <div id="gitHistoryDiffBody" class="git-diff-body"><div class="git-empty">Click any commit on the left to inspect its changes, or click 🍒 to cherry-pick it.</div></div>
          </div>
        </div>

        <div id="gitTabStashes" class="git-workspace" style="display:none">
          <div class="git-sidebar">
            <div style="padding:8px;border-bottom:1px solid var(--border);display:flex;flex-direction:column;gap:6px;background:#16161a">
              <input id="gitStashMessage" class="git-input" placeholder="Stash message (optional)" />
              <label class="git-checkbox-row">
                <input id="gitStashUntracked" type="checkbox" checked />
                <span>Include untracked files (-u)</span>
              </label>
              <button id="gitStashPushBtn" class="git-btn git-btn-primary">📦 Stash Current Changes</button>
            </div>
            <div class="git-list-scroll" id="gitStashesList"></div>
          </div>
          <div class="git-diff-pane">
            <div id="gitStashDiffHead" class="git-diff-head">Select a stash to inspect</div>
            <div id="gitStashDiffBody" class="git-diff-body"><div class="git-empty">Select a stash entry on the left to preview its diff.</div></div>
          </div>
        </div>
    </div>
  `;
}

/**
 * Client-side JavaScript for the Git Desktop UI.
 */
function renderGitClientScript() {
  return `
    const gitState = {
      repoRelativePath: '',
      repoRoot: '',
      activeTab: 'changes',
      status: null,
      credentials: null,
      branches: null,
      selectedFile: null,
      selectedCommitSha: null,
      selectedStashRef: null,
    };

    const gitEl = {
      view: document.getElementById('gitStudioView'),
      repoName: document.getElementById('gitRepoName'),
      repoPath: document.getElementById('gitRepoPath'),
      branchSelect: document.getElementById('gitBranchSelect'),
      newBranchBtn: document.getElementById('gitNewBranchBtn'),
      rebaseOpenBtn: document.getElementById('gitRebaseOpenBtn'),
      fetchBtn: document.getElementById('gitFetchBtn'),
      pullBtn: document.getElementById('gitPullBtn'),
      pushHeaderBtn: document.getElementById('gitPushHeaderBtn'),
      refreshBtn: document.getElementById('gitRefreshBtn'),
      openVsCodeBtn: document.getElementById('gitOpenVsCodeBtn'),
      openGhosttyBtn: document.getElementById('gitOpenGhosttyBtn'),
      openTerminalBtn: document.getElementById('gitOpenTerminalBtn'),
      openFolderTabBtn: document.getElementById('gitOpenFolderTabBtn'),
      closeBtn: document.getElementById('gitCloseBtn'),
      credBar: document.getElementById('gitCredBar'),
      inProgressBar: document.getElementById('gitInProgressBar'),
      branchPanel: document.getElementById('gitBranchPanel'),
      newBranchInput: document.getElementById('gitNewBranchInput'),
      newBranchBase: document.getElementById('gitNewBranchBase'),
      createBranchConfirmBtn: document.getElementById('gitCreateBranchConfirmBtn'),
      branchPanelCancelBtn: document.getElementById('gitBranchPanelCancelBtn'),
      rebasePanel: document.getElementById('gitRebasePanel'),
      rebaseTargetSelect: document.getElementById('gitRebaseTargetSelect'),
      rebaseConfirmBtn: document.getElementById('gitRebaseConfirmBtn'),
      rebaseCancelBtn: document.getElementById('gitRebaseCancelBtn'),
      changesCount: document.getElementById('gitChangesCount'),
      stashesCount: document.getElementById('gitStashesCount'),
      tabChanges: document.getElementById('gitTabChanges'),
      tabHistory: document.getElementById('gitTabHistory'),
      tabStashes: document.getElementById('gitTabStashes'),
      changesList: document.getElementById('gitChangesList'),
      changesDiffHead: document.getElementById('gitChangesDiffHead'),
      changesDiffBody: document.getElementById('gitChangesDiffBody'),
      commitSummary: document.getElementById('gitCommitSummary'),
      commitDesc: document.getElementById('gitCommitDesc'),
      skipHuskyCheck: document.getElementById('gitSkipHuskyCheck'),
      commitBtn: document.getElementById('gitCommitBtn'),
      publishBtn: document.getElementById('gitPublishBtn'),
      historyBranchSelect: document.getElementById('gitHistoryBranchSelect'),
      toggleSquashBtn: document.getElementById('gitToggleSquashBtn'),
      squashBox: document.getElementById('gitSquashBox'),
      squashCount: document.getElementById('gitSquashCount'),
      squashMessage: document.getElementById('gitSquashMessage'),
      squashConfirmBtn: document.getElementById('gitSquashConfirmBtn'),
      commitsList: document.getElementById('gitCommitsList'),
      historyDiffHead: document.getElementById('gitHistoryDiffHead'),
      historyDiffBody: document.getElementById('gitHistoryDiffBody'),
      stashMessage: document.getElementById('gitStashMessage'),
      stashUntracked: document.getElementById('gitStashUntracked'),
      stashPushBtn: document.getElementById('gitStashPushBtn'),
      stashesList: document.getElementById('gitStashesList'),
      stashDiffHead: document.getElementById('gitStashDiffHead'),
      stashDiffBody: document.getElementById('gitStashDiffBody'),
    };

    async function gitApiGet(endpoint, params = {}) {
      return apiFetch(endpoint, { path: gitState.repoRelativePath, ...params });
    }

    async function gitApiPost(endpoint, body = {}) {
      const res = await fetch(buildApiUrl(endpoint, { path: gitState.repoRelativePath }), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || res.statusText || 'Git request failed');
      }
      return data;
    }

    function renderUnifiedDiff(container, diffText) {
      if (!diffText || !diffText.trim()) {
        container.innerHTML = '<div class="git-empty">No diff output to display.</div>';
        return;
      }
      const lines = diffText.split('\\n');
      const frag = document.createDocumentFragment();
      lines.forEach((line) => {
        const div = document.createElement('div');
        div.className = 'git-diff-line';
        if (line.startsWith('+++') || line.startsWith('---') || line.startsWith('diff ') || line.startsWith('index ')) {
          div.classList.add('git-diff-meta');
        } else if (line.startsWith('@@')) {
          div.classList.add('git-diff-hunk');
        } else if (line.startsWith('+')) {
          div.classList.add('git-diff-add');
        } else if (line.startsWith('-')) {
          div.classList.add('git-diff-del');
        }
        div.textContent = line || ' ';
        frag.appendChild(div);
      });
      container.innerHTML = '';
      container.appendChild(frag);
    }

    function renderCredentialsBanner(cred) {
      if (!cred) {
        gitEl.credBar.innerHTML = '';
        return;
      }
      const identity = [cred.userName, cred.userEmail ? '<' + cred.userEmail + '>' : ''].filter(Boolean).join(' ');
      if (cred.needsGhLogin) {
        gitEl.credBar.className = 'git-cred-bar warn';
        gitEl.credBar.innerHTML =
          '<div>⚠️ <strong>No GitHub CLI (<code>gh</code>) login detected.</strong> Please run <code>gh auth login</code> in your terminal first.' +
          (identity ? ' <span style="opacity:0.85">(git config: ' + escapeHtml(identity) + ')</span>' : '') +
          '</div>' +
          '<div style="display:flex;gap:6px">' +
            '<button id="gitCopyGhLoginBtn" class="git-btn git-btn-sm">📋 Copy gh auth login</button>' +
            '<button id="gitWarnGhosttyBtn" class="git-btn git-btn-sm">👻 Open Ghostty</button>' +
          '</div>';
        document.getElementById('gitCopyGhLoginBtn').onclick = () => copyText('gh auth login', 'Copied: gh auth login');
        document.getElementById('gitWarnGhosttyBtn').onclick = () => openInTerminal(gitState.repoRelativePath, gitState.repoRoot, 'ghostty');
      } else {
        gitEl.credBar.className = 'git-cred-bar ok';
        const ghLabel = cred.ghUser ? '🔑 gh: @' + cred.ghUser + (cred.ghHost ? ' (' + cred.ghHost + ')' : '') : '🔑 gh authenticated';
        const helperLabel = cred.credentialHelper ? ' • helper: ' + cred.credentialHelper : '';
        const idLabel = identity ? ' • git: ' + identity : '';
        gitEl.credBar.innerHTML = '<div>' + escapeHtml(ghLabel + idLabel + helperLabel) + '</div>';
      }
    }

    function renderInProgressBanner(status) {
      const ip = (status && status.inProgress) || {};
      if (!ip.rebase && !ip.cherryPick) {
        gitEl.inProgressBar.classList.remove('visible');
        gitEl.inProgressBar.innerHTML = '';
        return;
      }
      gitEl.inProgressBar.classList.add('visible');
      if (ip.rebase) {
        gitEl.inProgressBar.innerHTML =
          '<div>⚠️ <strong>Rebase in progress</strong> — resolve any conflicts, stage files, then continue or abort.</div>' +
          '<div style="display:flex;gap:6px">' +
            '<button id="gitRebaseContBtn" class="git-btn git-btn-success git-btn-sm">Continue Rebase</button>' +
            '<button id="gitRebaseSkipBtn" class="git-btn git-btn-sm">Skip</button>' +
            '<button id="gitRebaseAbortBtn" class="git-btn git-btn-danger git-btn-sm">Abort Rebase</button>' +
          '</div>';
        document.getElementById('gitRebaseContBtn').onclick = () => runRebaseAction('continue');
        document.getElementById('gitRebaseSkipBtn').onclick = () => runRebaseAction('skip');
        document.getElementById('gitRebaseAbortBtn').onclick = () => runRebaseAction('abort');
      } else if (ip.cherryPick) {
        gitEl.inProgressBar.innerHTML =
          '<div>⚠️ <strong>Cherry-pick in progress</strong> — resolve any conflicts, stage files, then continue or abort.</div>' +
          '<div style="display:flex;gap:6px">' +
            '<button id="gitCpContBtn" class="git-btn git-btn-success git-btn-sm">Continue Cherry-pick</button>' +
            '<button id="gitCpAbortBtn" class="git-btn git-btn-danger git-btn-sm">Abort Cherry-pick</button>' +
          '</div>';
        document.getElementById('gitCpContBtn').onclick = () => runCherryPickAction({ action: 'continue' });
        document.getElementById('gitCpAbortBtn').onclick = () => runCherryPickAction({ action: 'abort' });
      }
    }

    function updatePushButtons(status) {
      if (!status) return;
      const needsPublish = !status.upstream;
      const aheadText = status.ahead > 0 ? ' (' + status.ahead + '↑)' : '';
      const label = needsPublish ? '🚀 Publish Branch' : '⬆️ Push' + aheadText;
      gitEl.pushHeaderBtn.textContent = label;
      gitEl.publishBtn.textContent = label;
      if (status.behind > 0) {
        gitEl.pullBtn.textContent = '⬇️ Pull (' + status.behind + '↓)';
      } else {
        gitEl.pullBtn.textContent = '⬇️ Pull';
      }
    }

    function renderChangesList(status) {
      const staged = status.staged || [];
      const unstaged = status.unstaged || [];
      const conflicts = status.conflicts || [];
      const total = staged.length + unstaged.length + conflicts.length;
      gitEl.changesCount.textContent = total ? '(' + total + ')' : '';

      const list = gitEl.changesList;
      list.innerHTML = '';

      if (!total) {
        list.innerHTML = '<div class="git-empty">Working tree clean — no local changes.</div>';
        return;
      }

      const appendSection = (title, items, isStaged, actionBtnLabel, onActionAll) => {
        if (!items.length) return;
        const head = document.createElement('div');
        head.className = 'git-section-head';
        head.innerHTML = '<span>' + escapeHtml(title) + ' (' + items.length + ')</span>';
        if (onActionAll) {
          const allBtn = document.createElement('button');
          allBtn.className = 'git-btn git-btn-sm';
          allBtn.textContent = actionBtnLabel;
          allBtn.onclick = onActionAll;
          head.appendChild(allBtn);
        }
        list.appendChild(head);

        items.forEach((item) => {
          const row = document.createElement('div');
          const active = gitState.selectedFile &&
            gitState.selectedFile.path === item.path &&
            gitState.selectedFile.staged === isStaged;
          row.className = 'git-item' + (active ? ' active' : '');
          const badgeClass = item.untracked ? 'git-badge-untracked' : ('git-badge-' + (item.status[0] || 'M'));
          row.innerHTML =
            '<span class="git-badge ' + badgeClass + '">' + escapeHtml(item.status) + '</span>' +
            '<span class="git-item-name"></span>' +
            '<div style="display:flex;gap:4px"></div>';
          row.querySelector('.git-item-name').textContent = item.path;
          row.querySelector('.git-item-name').title = item.path;

          const btns = row.querySelector('div');
          const toggleBtn = document.createElement('button');
          toggleBtn.className = 'git-btn git-btn-sm';
          toggleBtn.textContent = isStaged ? '−' : '+';
          toggleBtn.title = isStaged ? 'Unstage file' : 'Stage file';
          toggleBtn.onclick = async (e) => {
            e.stopPropagation();
            await stageOrUnstage([item.path], !isStaged, false);
          };
          btns.appendChild(toggleBtn);

          if (!isStaged) {
            const discardBtn = document.createElement('button');
            discardBtn.className = 'git-btn git-btn-danger git-btn-sm';
            discardBtn.textContent = '↩';
            discardBtn.title = 'Discard changes';
            discardBtn.onclick = async (e) => {
              e.stopPropagation();
              await discardFile(item.path, item.untracked);
            };
            btns.appendChild(discardBtn);
          }

          row.onclick = () => selectChangedFile(item.path, isStaged, item.untracked);
          list.appendChild(row);
        });
      };

      if (conflicts.length) {
        appendSection('Conflicts', conflicts, false, null, null);
      }
      appendSection('Staged Changes', staged, true, 'Unstage All', () => stageOrUnstage([], false, true));
      appendSection('Unstaged Changes', unstaged, false, 'Stage All', () => stageOrUnstage([], true, true));
    }

    async function selectChangedFile(filePath, staged, untracked) {
      gitState.selectedFile = { path: filePath, staged, untracked };
      renderChangesList(gitState.status);
      gitEl.changesDiffHead.textContent = filePath + (staged ? ' (staged)' : untracked ? ' (untracked)' : ' (unstaged)');
      gitEl.changesDiffBody.innerHTML = '<div class="git-empty">Loading diff...</div>';
      try {
        const data = await gitApiGet('/api/git/diff', {
          file: filePath,
          staged: staged ? '1' : '0',
          untracked: untracked ? '1' : '0',
        });
        renderUnifiedDiff(gitEl.changesDiffBody, data.diff);
      } catch (err) {
        gitEl.changesDiffBody.innerHTML = '<div class="git-empty" style="color:#fca5a5">' + escapeHtml(err.message) + '</div>';
      }
    }

    async function stageOrUnstage(files, stage, all) {
      try {
        await gitApiPost('/api/git/stage', { files, stage, all });
        await refreshGitStatus();
      } catch (err) {
        showToast('Error: ' + err.message);
      }
    }

    async function discardFile(filePath, untracked) {
      if (!confirm('Discard changes to ' + filePath + '?')) return;
      try {
        await gitApiPost('/api/git/discard', { filePath, untracked });
        if (gitState.selectedFile && gitState.selectedFile.path === filePath) {
          gitState.selectedFile = null;
          gitEl.changesDiffHead.textContent = 'Select a file to view code changes';
          gitEl.changesDiffBody.innerHTML = '<div class="git-empty">Select a changed file on the left.</div>';
        }
        await refreshGitStatus();
        showToast('Discarded changes in ' + filePath);
      } catch (err) {
        showToast('Error: ' + err.message);
      }
    }

    async function refreshGitBranches() {
      const data = await gitApiGet('/api/git/branches');
      gitState.branches = data;

      const populate = (selectEl, includeRemote = false, selectedName = data.current) => {
        selectEl.innerHTML = '';
        (data.local || []).forEach((b) => {
          const opt = document.createElement('option');
          opt.value = b.name;
          opt.textContent = b.current ? '● ' + b.name : b.name;
          if (b.name === selectedName) opt.selected = true;
          selectEl.appendChild(opt);
        });
        if (includeRemote && data.remote && data.remote.length) {
          const grp = document.createElement('optgroup');
          grp.label = 'Remote';
          data.remote.forEach((b) => {
            const opt = document.createElement('option');
            opt.value = b.name;
            opt.textContent = b.name;
            grp.appendChild(opt);
          });
          selectEl.appendChild(grp);
        }
      };

      populate(gitEl.branchSelect, false, data.current);
      populate(gitEl.newBranchBase, true, data.current);
      populate(gitEl.rebaseTargetSelect, true, data.current);
      populate(gitEl.historyBranchSelect, true, data.current);
    }

    async function refreshGitCommits() {
      const branch = gitEl.historyBranchSelect.value || '';
      const data = await gitApiGet('/api/git/commits', { branch, limit: 50 });
      const commits = data.commits || [];
      gitEl.commitsList.innerHTML = '';
      if (!commits.length) {
        gitEl.commitsList.innerHTML = '<div class="git-empty">No commits found.</div>';
        return;
      }

      commits.forEach((c) => {
        const row = document.createElement('div');
        row.className = 'git-item' + (gitState.selectedCommitSha === c.sha ? ' active' : '');
        row.style.flexDirection = 'column';
        row.style.alignItems = 'stretch';
        row.innerHTML =
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px">' +
            '<span class="git-item-name" style="font-weight:600"></span>' +
            '<button class="git-btn git-btn-sm cp-btn" title="Cherry-pick this commit onto current branch">🍒</button>' +
          '</div>' +
          '<div style="display:flex;justify-content:space-between;font-size:11px;color:var(--muted)">' +
            '<span>' + escapeHtml(c.shortSha) + ' · ' + escapeHtml(c.author) + '</span>' +
            '<span>' + escapeHtml(c.relativeDate) + '</span>' +
          '</div>';
        row.querySelector('.git-item-name').textContent = c.subject;
        row.querySelector('.cp-btn').onclick = (e) => {
          e.stopPropagation();
          runCherryPickAction({ sha: c.sha });
        };
        row.onclick = () => selectCommit(c);
        gitEl.commitsList.appendChild(row);
      });
    }

    async function selectCommit(commit) {
      gitState.selectedCommitSha = commit.sha;
      gitEl.historyDiffHead.textContent = commit.shortSha + ' — ' + commit.subject;
      gitEl.historyDiffBody.innerHTML = '<div class="git-empty">Loading commit diff...</div>';
      try {
        const data = await gitApiGet('/api/git/commit-diff', { sha: commit.sha });
        renderUnifiedDiff(gitEl.historyDiffBody, data.diff);
      } catch (err) {
        gitEl.historyDiffBody.innerHTML = '<div class="git-empty" style="color:#fca5a5">' + escapeHtml(err.message) + '</div>';
      }
    }

    async function refreshGitStashes() {
      const data = await gitApiGet('/api/git/stashes');
      const stashes = data.stashes || [];
      gitEl.stashesCount.textContent = stashes.length ? '(' + stashes.length + ')' : '';
      gitEl.stashesList.innerHTML = '';

      if (!stashes.length) {
        gitEl.stashesList.innerHTML = '<div class="git-empty">No stashes saved.</div>';
        return;
      }

      stashes.forEach((s) => {
        const row = document.createElement('div');
        row.className = 'git-item' + (gitState.selectedStashRef === s.ref ? ' active' : '');
        row.style.flexDirection = 'column';
        row.style.alignItems = 'stretch';
        row.innerHTML =
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px">' +
            '<span class="git-item-name" style="font-weight:600"></span>' +
            '<span style="font-size:10.5px;color:var(--muted)">' + escapeHtml(s.ref) + '</span>' +
          '</div>' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:4px;margin-top:4px">' +
            '<span style="font-size:11px;color:var(--muted)">' + escapeHtml(s.relativeDate) + '</span>' +
            '<div style="display:flex;gap:4px">' +
              '<button class="git-btn git-btn-sm apply-btn">Apply</button>' +
              '<button class="git-btn git-btn-sm pop-btn">Pop</button>' +
              '<button class="git-btn git-btn-danger git-btn-sm drop-btn">Drop</button>' +
            '</div>' +
          '</div>';
        row.querySelector('.git-item-name').textContent = s.message;
        row.querySelector('.apply-btn').onclick = (e) => { e.stopPropagation(); runStashAction('apply', s.ref); };
        row.querySelector('.pop-btn').onclick = (e) => { e.stopPropagation(); runStashAction('pop', s.ref); };
        row.querySelector('.drop-btn').onclick = (e) => { e.stopPropagation(); runStashAction('drop', s.ref); };
        row.onclick = () => selectStash(s.ref);
        gitEl.stashesList.appendChild(row);
      });
    }

    async function selectStash(ref) {
      gitState.selectedStashRef = ref;
      gitEl.stashDiffHead.textContent = ref;
      gitEl.stashDiffBody.innerHTML = '<div class="git-empty">Loading stash diff...</div>';
      try {
        const data = await gitApiGet('/api/git/stash-diff', { ref });
        renderUnifiedDiff(gitEl.stashDiffBody, data.diff);
      } catch (err) {
        gitEl.stashDiffBody.innerHTML = '<div class="git-empty" style="color:#fca5a5">' + escapeHtml(err.message) + '</div>';
      }
    }

    async function runStashAction(action, ref) {
      try {
        await gitApiPost('/api/git/stash', {
          action,
          ref,
          message: gitEl.stashMessage.value,
          includeUntracked: gitEl.stashUntracked.checked,
        });
        if (action === 'push') gitEl.stashMessage.value = '';
        await refreshAllGit();
        showToast('Stash ' + action + ' completed');
      } catch (err) {
        showToast('Stash error: ' + err.message);
      }
    }

    async function runCherryPickAction(payload) {
      try {
        await gitApiPost('/api/git/cherry-pick', payload);
        await refreshAllGit();
        showToast('Cherry-pick completed');
      } catch (err) {
        await refreshGitStatus();
        showToast('Cherry-pick issue: ' + err.message);
      }
    }

    async function runRebaseAction(action, targetBranch = '') {
      try {
        await gitApiPost('/api/git/rebase', { action, targetBranch });
        gitEl.rebasePanel.classList.remove('visible');
        await refreshAllGit();
        showToast('Rebase ' + action + ' completed');
      } catch (err) {
        await refreshGitStatus();
        showToast('Rebase issue: ' + err.message);
      }
    }

    async function refreshGitStatus() {
      const data = await gitApiGet('/api/git/status');
      gitState.repoRoot = data.repoRoot;
      gitState.status = data.status;
      gitState.credentials = data.credentials;

      const parts = data.repoRoot.split(/[\\\\/]/).filter(Boolean);
      gitEl.repoName.textContent = parts[parts.length - 1] || data.repoRoot;
      gitEl.repoPath.textContent = data.repoRoot;
      gitEl.repoPath.title = data.repoRoot;

      renderCredentialsBanner(data.credentials);
      renderInProgressBanner(data.status);
      updatePushButtons(data.status);
      renderChangesList(data.status);
    }

    async function refreshAllGit() {
      await refreshGitStatus();
      await refreshGitBranches();
      await Promise.all([refreshGitCommits(), refreshGitStashes()]);
    }

    function switchGitTab(tabName) {
      gitState.activeTab = tabName;
      gitEl.view.querySelectorAll('[data-git-tab]').forEach((btn) => {
        btn.classList.toggle('active', btn.getAttribute('data-git-tab') === tabName);
      });
      gitEl.tabChanges.style.display = tabName === 'changes' ? 'grid' : 'none';
      gitEl.tabHistory.style.display = tabName === 'history' ? 'grid' : 'none';
      gitEl.tabStashes.style.display = tabName === 'stashes' ? 'grid' : 'none';
    }

    async function loadGitStudio(relativePath) {
      const targetPath = relativePath || '';
      const sameRepo = gitState.repoRelativePath === targetPath && gitState.status;
      gitState.repoRelativePath = targetPath;
      if (!sameRepo) {
        gitState.selectedFile = null;
        gitState.selectedCommitSha = null;
        gitState.selectedStashRef = null;
        switchGitTab('changes');
        gitEl.changesDiffBody.innerHTML = '<div class="git-empty">Loading repository...</div>';
      }
      try {
        await refreshAllGit();
        if (!sameRepo) {
          gitEl.changesDiffBody.innerHTML = '<div class="git-empty">Select a changed file on the left to inspect its diff.</div>';
        }
      } catch (err) {
        showToast('Git error: ' + err.message);
      }
    }

    // Wire Git Studio Events
    gitEl.closeBtn.onclick = () => closeTab(state.activeTabId);
    gitEl.openFolderTabBtn.onclick = () => createTab(gitState.repoRelativePath, true);
    gitEl.refreshBtn.onclick = () => refreshAllGit().catch((e) => showToast(e.message));
    gitEl.openVsCodeBtn.onclick = () => openInVsCode(gitState.repoRelativePath, gitState.repoRoot);
    gitEl.openGhosttyBtn.onclick = () => openInTerminal(gitState.repoRelativePath, gitState.repoRoot, 'ghostty');
    gitEl.openTerminalBtn.onclick = () => openInTerminal(gitState.repoRelativePath, gitState.repoRoot, 'terminal');

    gitEl.view.querySelectorAll('[data-git-tab]').forEach((btn) => {
      btn.onclick = () => switchGitTab(btn.getAttribute('data-git-tab'));
    });

    gitEl.branchSelect.onchange = async () => {
      try {
        await gitApiPost('/api/git/branch/switch', { name: gitEl.branchSelect.value });
        await refreshAllGit();
        showToast('Switched to ' + gitEl.branchSelect.value);
      } catch (err) {
        showToast('Switch failed: ' + err.message);
        await refreshGitBranches();
      }
    };

    gitEl.newBranchBtn.onclick = () => {
      gitEl.rebasePanel.classList.remove('visible');
      gitEl.branchPanel.classList.toggle('visible');
      gitEl.newBranchInput.focus();
    };
    gitEl.branchPanelCancelBtn.onclick = () => gitEl.branchPanel.classList.remove('visible');
    gitEl.createBranchConfirmBtn.onclick = async () => {
      try {
        const name = gitEl.newBranchInput.value.trim();
        await gitApiPost('/api/git/branch/create', {
          name,
          startPoint: gitEl.newBranchBase.value,
          checkout: true,
        });
        gitEl.newBranchInput.value = '';
        gitEl.branchPanel.classList.remove('visible');
        await refreshAllGit();
        showToast('Created & checked out ' + name);
      } catch (err) {
        showToast('Branch error: ' + err.message);
      }
    };

    gitEl.rebaseOpenBtn.onclick = () => {
      gitEl.branchPanel.classList.remove('visible');
      gitEl.rebasePanel.classList.toggle('visible');
    };
    gitEl.rebaseCancelBtn.onclick = () => gitEl.rebasePanel.classList.remove('visible');
    gitEl.rebaseConfirmBtn.onclick = () => runRebaseAction('start', gitEl.rebaseTargetSelect.value);

    gitEl.commitBtn.onclick = async () => {
      try {
        const message = gitEl.commitSummary.value.trim();
        if (!message) {
          showToast('Please enter a commit summary');
          return;
        }
        await gitApiPost('/api/git/commit', {
          message,
          description: gitEl.commitDesc.value.trim(),
          skipHusky: gitEl.skipHuskyCheck.checked,
        });
        gitEl.commitSummary.value = '';
        gitEl.commitDesc.value = '';
        await refreshAllGit();
        showToast('Committed changes' + (gitEl.skipHuskyCheck.checked ? ' (skipped Husky)' : ''));
      } catch (err) {
        showToast('Commit failed: ' + err.message);
      }
    };

    async function doPushOrPublish() {
      try {
        const publish = !(gitState.status && gitState.status.upstream);
        const skipHusky = gitEl.skipHuskyCheck.checked;
        const res = await gitApiPost('/api/git/push', { publish, skipHusky });
        await refreshAllGit();
        showToast((res.published ? 'Published ' : 'Pushed ') + res.branch + (skipHusky ? ' (skipped Husky)' : ''));
      } catch (err) {
        showToast('Push failed: ' + err.message);
      }
    }
    gitEl.pushHeaderBtn.onclick = doPushOrPublish;
    gitEl.publishBtn.onclick = doPushOrPublish;

    gitEl.fetchBtn.onclick = async () => {
      try {
        await gitApiPost('/api/git/fetch', {});
        await refreshAllGit();
        showToast('Fetched remotes');
      } catch (err) {
        showToast('Fetch failed: ' + err.message);
      }
    };
    gitEl.pullBtn.onclick = async () => {
      try {
        await gitApiPost('/api/git/pull', {});
        await refreshAllGit();
        showToast('Pulled latest changes');
      } catch (err) {
        showToast('Pull failed: ' + err.message);
      }
    };

    gitEl.historyBranchSelect.onchange = () => refreshGitCommits().catch((e) => showToast(e.message));
    gitEl.toggleSquashBtn.onclick = () => {
      const visible = gitEl.squashBox.style.display === 'flex';
      gitEl.squashBox.style.display = visible ? 'none' : 'flex';
    };
    gitEl.squashConfirmBtn.onclick = async () => {
      try {
        const count = Number(gitEl.squashCount.value);
        const message = gitEl.squashMessage.value.trim();
        await gitApiPost('/api/git/squash', {
          count,
          message,
          skipHusky: gitEl.skipHuskyCheck.checked,
        });
        gitEl.squashMessage.value = '';
        gitEl.squashBox.style.display = 'none';
        await refreshAllGit();
        showToast('Squashed last ' + count + ' commits');
      } catch (err) {
        showToast('Squash failed: ' + err.message);
      }
    };

    gitEl.stashPushBtn.onclick = () => runStashAction('push', 'stash@{0}');
  `;
}

module.exports = {
  renderGitStyles,
  renderGitStudioHtml,
  renderGitClientScript,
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
const { renderGitStyles, renderGitStudioHtml, renderGitClientScript } = require('./gitUi');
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
    ${renderGitStyles()}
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
            <button id="openCurrentGhosttyBtn" class="cmd-bar-flat" title="Open current folder in Ghostty">👻 Ghostty</button>
            <button id="openCurrentTerminalBtn" class="cmd-bar-flat" title="Open current folder in Terminal">🖥️ Terminal</button>
            <button id="openCurrentGitBtn" class="cmd-bar-flat" title="Open Git Studio for this repository" style="display:none;color:#34d399">🌿 Git Studio</button>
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

        ${renderGitStudioHtml()}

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
      isGitRepo: false,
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
      openCurrentGhosttyBtn: document.getElementById('openCurrentGhosttyBtn'),
      openCurrentTerminalBtn: document.getElementById('openCurrentTerminalBtn'),
      openCurrentGitBtn: document.getElementById('openCurrentGitBtn'),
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

    async function openInTerminal(relativePath, label, app = 'auto') {
      try {
        const res = await fetch(buildApiUrl('/api/open-terminal', { path: relativePath || '', app }), {
          method: 'POST',
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || res.statusText || 'Failed to open terminal');
        }
        showToast('Opening in ' + (data.app || 'Terminal') + ': ' + (label || data.path));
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

    function syncExplorerTabView(tab) {
      const isGit = Boolean(tab && tab.type === 'git');
      const win = el.explorerWindow;
      const nav = win.querySelector('.nav-bar');
      const cmd = win.querySelector('.command-bar');
      const layout = win.querySelector('.layout');
      const status = win.querySelector('.explorer-statusbar');
      if (nav) nav.style.display = isGit ? 'none' : '';
      if (cmd) cmd.style.display = isGit ? 'none' : '';
      if (layout) layout.style.display = isGit ? 'none' : '';
      if (status) status.style.display = isGit ? 'none' : '';
      if (gitEl && gitEl.view) {
        gitEl.view.classList.toggle('active', isGit);
      }
    }

    function createTab(initialPath = '', switchTo = true) {
      const id = 'tab-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
      const tab = {
        id,
        type: 'folder',
        path: initialPath,
        title: getFolderTitle(initialPath),
        history: [initialPath],
        historyIndex: 0,
      };
      state.tabs.push(tab);
      if (switchTo) {
        state.activeTabId = id;
        renderTabs();
        syncExplorerTabView(tab);
        browse(initialPath, { recordHistory: false });
      } else {
        renderTabs();
      }
      return tab;
    }

    function openGitTab(relativePath = '') {
      const cleanPath = relativePath === '.' ? '' : (relativePath || '');
      const existing = state.tabs.find((t) => t.type === 'git' && t.path === cleanPath);
      if (existing) {
        switchTab(existing.id);
        return existing;
      }
      const id = 'tab-git-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
      const tab = {
        id,
        type: 'git',
        path: cleanPath,
        title: getFolderTitle(cleanPath, state.currentPath) + ' — Git',
        history: [cleanPath],
        historyIndex: 0,
      };
      state.tabs.push(tab);
      state.activeTabId = id;
      renderTabs();
      syncExplorerTabView(tab);
      loadGitStudio(cleanPath);
      return tab;
    }

    function switchTab(tabId) {
      const tab = state.tabs.find((t) => t.id === tabId);
      if (!tab) return;
      state.activeTabId = tabId;
      renderTabs();
      syncExplorerTabView(tab);
      if (tab.type === 'git') {
        loadGitStudio(tab.path);
      } else {
        browse(tab.path, { recordHistory: false });
      }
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
        syncExplorerTabView(nextTab);
        if (nextTab.type === 'git') {
          loadGitStudio(nextTab.path);
        } else {
          browse(nextTab.path, { recordHistory: false });
        }
      }
      renderTabs();
    }

    function renderTabs() {
      el.tabStrip.innerHTML = '';
      state.tabs.forEach((tab) => {
        const tabEl = document.createElement('div');
        tabEl.className = 'win-tab' + (tab.id === state.activeTabId ? ' active' : '');
        const iconHtml = tab.type === 'git'
          ? '<span style="font-size:13px;line-height:1">🌿</span>'
          : '<span class="w11-icon" style="width:15px;height:15px">' + WIN11_SVG.folder + '</span>';
        tabEl.innerHTML =
          iconHtml +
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
        state.isGitRepo = Boolean(data.isGitRepo);
        if (el.openCurrentGitBtn) {
          el.openCurrentGitBtn.style.display = state.isGitRepo ? 'inline-flex' : 'none';
        }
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

          const termBtn = document.createElement('button');
          termBtn.textContent = '🖥️ Terminal';
          termBtn.title = 'Open folder in Ghostty / Terminal';
          termBtn.onclick = (e) => { e.stopPropagation(); openInTerminal(entry.relativePath, entry.name, 'auto'); };
          actions.appendChild(termBtn);

          if (entry.hasGit) {
            const gitBtn = document.createElement('button');
            gitBtn.textContent = '🌿 Git';
            gitBtn.title = 'Open Git Studio';
            gitBtn.style.color = '#34d399';
            gitBtn.onclick = (e) => { e.stopPropagation(); openGitTab(entry.relativePath); };
            actions.appendChild(gitBtn);
          }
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

          const termBtn = document.createElement('button');
          termBtn.textContent = '🖥️ Terminal';
          termBtn.title = 'Open folder in Ghostty / Terminal';
          termBtn.onclick = (e) => { e.stopPropagation(); openInTerminal(entry.relativePath, entry.name, 'auto'); };
          cardActions.appendChild(termBtn);

          if (entry.hasGit) {
            const gitBtn = document.createElement('button');
            gitBtn.textContent = '🌿 Git';
            gitBtn.title = 'Open Git Studio';
            gitBtn.style.color = '#34d399';
            gitBtn.onclick = (e) => { e.stopPropagation(); openGitTab(entry.relativePath); };
            cardActions.appendChild(gitBtn);
          }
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
    el.openCurrentGhosttyBtn.onclick = () => {
      if (!state.currentPath) {
        showToast('Error: No folder loaded');
        return;
      }
      openInTerminal(state.currentRelativePath, state.currentPath, 'ghostty');
    };
    el.openCurrentTerminalBtn.onclick = () => {
      if (!state.currentPath) {
        showToast('Error: No folder loaded');
        return;
      }
      openInTerminal(state.currentRelativePath, state.currentPath, 'terminal');
    };
    el.openCurrentGitBtn.onclick = () => {
      if (!state.currentPath) {
        showToast('Error: No folder loaded');
        return;
      }
      openGitTab(state.currentRelativePath);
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

    ${renderGitClientScript()}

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
  openFolderInTerminal,
  openFolderInVsCode,
  saveFileBuffer,
  streamFileResponse,
} = require('./filesystem');
const {
  cherryPick,
  commitChanges,
  createBranch,
  discardChanges,
  fetchOrPull,
  getBranches,
  getCommitDiff,
  getCommits,
  getGitCredentialsStatus,
  getGitDiff,
  getGitStatus,
  getStashDiff,
  listStashes,
  pushOrPublish,
  rebaseBranch,
  resolveGitRepoRoot,
  squashCommits,
  stageFiles,
  stashAction,
  switchBranch,
} = require('./git');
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
 * Read and parse a JSON request body safely.
 */
async function readJsonBody(req) {
  const rawBody = await readRequestBody(req);
  if (!rawBody.length) return {};
  try {
    return JSON.parse(rawBody.toString('utf8'));
  } catch {
    const err = new Error('Invalid JSON body.');
    err.statusCode = 400;
    throw err;
  }
}

/**
 * Handle Git API GET and POST endpoints.
 */
async function handleGitRoute(req, res, parsedUrl, rootDir, options) {
  const pathname = parsedUrl.pathname;
  const gitOptions = options.gitOptions || {};

  const getHandlers = {
    '/api/git/status': async (repoRoot) => {
      const [status, credentials] = await Promise.all([
        getGitStatus(repoRoot, gitOptions),
        getGitCredentialsStatus(repoRoot, gitOptions),
      ]);
      return { repoRoot, status, credentials };
    },
    '/api/git/credentials': (repoRoot) => getGitCredentialsStatus(repoRoot, gitOptions),
    '/api/git/diff': (repoRoot) =>
      getGitDiff(
        repoRoot,
        parsedUrl.searchParams.get('file') || '',
        {
          staged: parsedUrl.searchParams.get('staged') === '1',
          untracked: parsedUrl.searchParams.get('untracked') === '1',
        },
        gitOptions
      ),
    '/api/git/branches': (repoRoot) => getBranches(repoRoot, gitOptions),
    '/api/git/commits': (repoRoot) =>
      getCommits(
        repoRoot,
        {
          limit: parsedUrl.searchParams.get('limit') || 40,
          branch: parsedUrl.searchParams.get('branch') || '',
        },
        gitOptions
      ),
    '/api/git/commit-diff': (repoRoot) =>
      getCommitDiff(repoRoot, parsedUrl.searchParams.get('sha') || '', gitOptions),
    '/api/git/stashes': (repoRoot) => listStashes(repoRoot, gitOptions),
    '/api/git/stash-diff': (repoRoot) =>
      getStashDiff(repoRoot, parsedUrl.searchParams.get('ref') || 'stash@{0}', gitOptions),
  };

  const postHandlers = {
    '/api/git/stage': (repoRoot, body) => stageFiles(repoRoot, body, gitOptions),
    '/api/git/discard': (repoRoot, body) => discardChanges(repoRoot, body, gitOptions),
    '/api/git/commit': (repoRoot, body) => commitChanges(repoRoot, body, gitOptions),
    '/api/git/push': (repoRoot, body) => pushOrPublish(repoRoot, body, gitOptions),
    '/api/git/fetch': (repoRoot) => fetchOrPull(repoRoot, 'fetch', gitOptions),
    '/api/git/pull': (repoRoot) => fetchOrPull(repoRoot, 'pull', gitOptions),
    '/api/git/branch/create': (repoRoot, body) => createBranch(repoRoot, body, gitOptions),
    '/api/git/branch/switch': (repoRoot, body) => switchBranch(repoRoot, body.name, gitOptions),
    '/api/git/stash': (repoRoot, body) => stashAction(repoRoot, body, gitOptions),
    '/api/git/cherry-pick': (repoRoot, body) => cherryPick(repoRoot, body, gitOptions),
    '/api/git/squash': (repoRoot, body) => squashCommits(repoRoot, body, gitOptions),
    '/api/git/rebase': (repoRoot, body) => rebaseBranch(repoRoot, body, gitOptions),
  };

  const handler = req.method === 'GET' ? getHandlers[pathname] : req.method === 'POST' ? postHandlers[pathname] : null;
  if (!handler) return false;

  try {
    const body = req.method === 'POST' ? await readJsonBody(req) : {};
    const reqPath = parsedUrl.searchParams.get('path') ?? body.path ?? '';
    const { repoRoot } = await resolveGitRepoRoot(reqPath, rootDir, gitOptions);
    const payload = await handler(repoRoot, body);
    sendJson(res, 200, payload);
  } catch (err) {
    const status = err.statusCode || 500;
    sendJson(res, status, { error: err.message || 'Git operation failed' });
  }
  return true;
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

  if (req.method === 'POST' && pathname === '/api/open-terminal') {
    try {
      const reqPath = parsedUrl.searchParams.get('path') || '';
      const app = parsedUrl.searchParams.get('app') || 'auto';
      const opened = await openFolderInTerminal(reqPath, rootDir, { ...options, app });
      sendJson(res, 200, { ok: true, path: opened.path, app: opened.app });
    } catch (err) {
      const status = err.statusCode || 500;
      sendJson(res, status, { error: err.message || 'Internal server error' });
    }
    return;
  }

  if (pathname.startsWith('/api/git/')) {
    const handled = await handleGitRoute(req, res, parsedUrl, rootDir, options);
    if (handled) return;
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

