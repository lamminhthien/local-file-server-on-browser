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
 * Resolve and validate an external editor command or executable path.
 */
function resolveEditorCommand(editor) {
  const raw = typeof editor === 'string' ? editor.trim() : '';
  if (!raw) return '';
  if (raw.includes('\0')) {
    const error = new Error('Invalid external editor path.');
    error.statusCode = 400;
    throw error;
  }
  if (raw === '~') return os.homedir();
  if (raw.startsWith('~/') || raw.startsWith('~\\')) {
    return path.join(os.homedir(), raw.slice(2));
  }
  return raw;
}

/**
 * Return true if the command string looks like a filesystem path rather than a bare binary name.
 */
function isPathLikeCommand(cmd) {
  return (
    path.isAbsolute(cmd) ||
    cmd.startsWith('./') ||
    cmd.startsWith('../') ||
    cmd.includes('/') ||
    cmd.includes('\\') ||
    (process.platform === 'win32' && /^[a-zA-Z]:/.test(cmd))
  );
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
 * Launch VS Code or a custom external editor (CLI binary, .app bundle, or command) for targetPath.
 */
async function launchEditor(targetPath, editor = '') {
  const cmd = resolveEditorCommand(editor);
  if (!cmd || cmd.toLowerCase() === 'vscode' || cmd.toLowerCase() === 'code') {
    await launchVsCode(targetPath);
    return 'vscode';
  }

  if (process.platform === 'darwin' && cmd.toLowerCase().endsWith('.app')) {
    const appTarget = isPathLikeCommand(cmd) ? path.resolve(cmd) : cmd;
    if (isPathLikeCommand(cmd) && !fs.existsSync(appTarget)) {
      const error = new Error(`External editor not found: ${appTarget}`);
      error.statusCode = 404;
      throw error;
    }
    await spawnDetached('open', ['-a', appTarget, targetPath]);
    return appTarget;
  }

  if (isPathLikeCommand(cmd)) {
    const resolvedPath = path.resolve(cmd);
    if (!fs.existsSync(resolvedPath)) {
      const error = new Error(`External editor not found: ${resolvedPath}`);
      error.statusCode = 404;
      throw error;
    }
    await spawnDetached(resolvedPath, [targetPath]);
    return resolvedPath;
  }

  try {
    await spawnDetached(cmd, [targetPath]);
    return cmd;
  } catch (err) {
    if (err.code === 'ENOENT') {
      const error = new Error(`External editor "${cmd}" was not found in PATH.`);
      error.statusCode = 404;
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
 * Validate a folder inside rootDir and open it in VS Code or a configured external editor.
 */
async function openFolderInEditor(requestedPath, rootDir, options = {}) {
  if (IS_VERCEL) {
    const error = new Error('Opening an external editor is only supported on a local server.');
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

  const editor = options.editor ? String(options.editor).trim() : '';
  if (options.launchEditor) {
    const launched = await options.launchEditor(targetPath, editor);
    return { path: targetPath, editor: launched || editor || 'vscode' };
  }
  if ((!editor || editor.toLowerCase() === 'vscode' || editor.toLowerCase() === 'code') && options.launchVsCode) {
    await options.launchVsCode(targetPath);
    return { path: targetPath, editor: 'vscode' };
  }

  const launched = await launchEditor(targetPath, editor);
  return { path: targetPath, editor: launched };
}

/**
 * Validate a folder inside rootDir and open it in Visual Studio Code.
 */
async function openFolderInVsCode(requestedPath, rootDir, options = {}) {
  const opened = await openFolderInEditor(requestedPath, rootDir, options);
  return opened.path;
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
  openFolderInEditor,
  openFolderInVsCode,
  openFolderInTerminal,
  saveFileBuffer,
};
