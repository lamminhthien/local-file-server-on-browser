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
