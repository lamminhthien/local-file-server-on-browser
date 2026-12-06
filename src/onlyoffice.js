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
