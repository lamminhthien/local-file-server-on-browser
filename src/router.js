const fs = require('fs');
const path = require('path');
const { IS_VERCEL, ROOT_DIR } = require('./config');
const {
  browseDirectory,
  getQuickRoots,
  openFolderInEditor,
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
  getConflictFileContent,
  getConflictFiles,
  getGitCredentialsStatus,
  getGitDiff,
  getGitStatus,
  getStashDiff,
  listStashes,
  pushOrPublish,
  rebaseBranch,
  resolveConflictFile,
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
    '/api/git/conflicts': (repoRoot) => getConflictFiles(repoRoot, gitOptions),
    '/api/git/conflict-file': (repoRoot) =>
      getConflictFileContent(repoRoot, parsedUrl.searchParams.get('file') || '', gitOptions),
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
    '/api/git/conflict-resolve': (repoRoot, body) => resolveConflictFile(repoRoot, body, gitOptions),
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
    const errorPayload = { error: err.message || 'Git operation failed' };
    if (err.hasConflicts) {
      errorPayload.hasConflicts = true;
      errorPayload.operation = err.operation || null;
      errorPayload.status = err.status || null;
    }
    sendJson(res, status, errorPayload);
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

  if (req.method === 'GET' && pathname === '/api/office/jszip') {
    try {
      const script = typeof __OFFICE_JSZIP__ !== 'undefined'
        ? __OFFICE_JSZIP__
        : await fs.promises.readFile(require.resolve('jszip/dist/jszip.min.js'), 'utf8');
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
      res.end(script);
    } catch (err) {
      sendJson(res, 500, { error: 'Office editor library is unavailable. Run npm install.' });
    }
    return;
  }

  if (req.method === 'POST' && (pathname === '/api/open-vscode' || pathname === '/api/open-editor')) {
    try {
      const reqPath = parsedUrl.searchParams.get('path') || '';
      const editor = parsedUrl.searchParams.get('editor') || '';
      const opened = await openFolderInEditor(reqPath, rootDir, { ...options, editor });
      sendJson(res, 200, { ok: true, path: opened.path, editor: opened.editor });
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
