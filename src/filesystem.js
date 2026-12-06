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
