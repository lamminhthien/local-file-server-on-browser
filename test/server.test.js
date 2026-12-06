const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { Writable } = require('node:stream');
const { handleRequest } = require('../server');
const {
  escapeHtml,
  detectCsvDelimiter,
  parseCsv,
  columnRefToIndex,
  indexToColumnRef,
} = require('../src/viewerUtils');
const { renderMarkdownToHtml } = require('../src/editorUtils');

function createTempWorkspace() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lfs-test-'));
  fs.mkdirSync(path.join(dir, 'docs'));
  fs.writeFileSync(path.join(dir, 'photo.png'), 'fake-png-bytes');
  fs.writeFileSync(path.join(dir, 'docs', 'manual.pdf'), 'fake-pdf-bytes');
  fs.writeFileSync(path.join(dir, 'clip.mp4'), '0123456789abcdef');
  fs.writeFileSync(path.join(dir, 'song.mp3'), 'audio-bytes');
  fs.writeFileSync(path.join(dir, 'report.csv'), 'name,age\nAlice,30\n');
  fs.writeFileSync(path.join(dir, 'notes.docx'), 'fake-docx');
  fs.writeFileSync(path.join(dir, 'budget.xlsx'), 'fake-xlsx');
  fs.writeFileSync(path.join(dir, 'deck.pptx'), 'fake-pptx');
  fs.writeFileSync(path.join(dir, '.secret'), 'hidden-file');
  return dir;
}

async function invokeHandler(reqPath, rootDir, headers = {}, method = 'GET', options = {}) {
  const req = {
    url: reqPath,
    method,
    headers: { host: '127.0.0.1:3456', ...headers },
    body: options.body,
  };

  const responseHeaders = {};
  let statusCode = 200;
  const chunks = [];

  const res = new Writable({
    write(chunk, _encoding, callback) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      callback();
    },
  });

  res.setHeader = (name, value) => {
    responseHeaders[name.toLowerCase()] = value;
  };
  res.writeHead = (code, hdrs = {}) => {
    statusCode = code;
    for (const [k, v] of Object.entries(hdrs)) {
      responseHeaders[k.toLowerCase()] = v;
    }
  };

  const finished = new Promise((resolve) => {
    res.on('finish', resolve);
  });

  await handleRequest(req, res, { rootDir, ...options });
  await finished;

  return {
    status: statusCode,
    headers: responseHeaders,
    body: Buffer.concat(chunks).toString('utf8'),
  };
}

test('Local File Manager server API and HTML generation', async (t) => {
  const rootDir = createTempWorkspace();
  t.after(() => {
    fs.rmSync(rootDir, { recursive: true, force: true });
  });

  await t.test('GET / serves generated HTML', async () => {
    const res = await invokeHandler('/', rootDir);
    assert.equal(res.status, 200);
    assert.match(res.headers['content-type'], /text\/html/);
    assert.match(res.body, /Local File Manager/);
    assert.match(res.body, /Copy Folder Path/);
    assert.match(res.body, /Open in VS Code/);
    assert.match(res.body, /openInVsCode/);
    assert.match(res.body, /Download Local Server/);
    assert.match(res.body, /renderCsvViewer/);
    assert.match(res.body, /renderWordViewer/);
    assert.match(res.body, /renderExcelViewer/);
    assert.match(res.body, /renderPowerPointViewer/);
    assert.match(res.body, /Windows 11 File Explorer/);
    assert.match(res.body, /BUILTIN_WALLPAPERS/);
    assert.match(res.body, /searchUnsplash/);
    assert.match(res.body, /WIN11_SVG/);
    assert.match(res.body, /renderMarkdownEditor/);
    assert.match(res.body, /renderMermaidDiagrams/);
    assert.match(res.body, /renderOnlyOfficeEditor/);
    assert.match(res.body, /renderWordEditor/);
    assert.match(res.body, /renderExcelEditor/);
    assert.match(res.body, /renderPowerPointEditor/);

    const vm = require('node:vm');
    const scriptMatch = res.body.match(/<script>([\s\S]*)<\/script>/);
    assert.ok(scriptMatch, 'Generated HTML should contain client script');
    new vm.Script(scriptMatch[1]);
  });

  await t.test('GET /api/unsplash returns Unsplash results and falls back to curated photos', async () => {
    const mockFetch = async () => ({
      ok: true,
      async json() {
        return {
          results: [
            {
              id: 'u-123',
              alt_description: 'Blue Waves',
              user: { name: 'Jane Doe', links: { html: 'https://unsplash.com/@janedoe' } },
              urls: {
                small: 'https://images.unsplash.com/photo-test-small',
                full: 'https://images.unsplash.com/photo-test-full',
              },
            },
          ],
        };
      },
    });

    const okRes = await invokeHandler('/api/unsplash?query=ocean&page=1', rootDir, {}, 'GET', {
      fetchFn: mockFetch,
    });
    assert.equal(okRes.status, 200);
    const okData = JSON.parse(okRes.body);
    assert.equal(okData.source, 'unsplash');
    assert.equal(okData.photos.length, 1);
    assert.equal(okData.photos[0].id, 'u-123');
    assert.equal(okData.photos[0].author, 'Jane Doe');

    const fallbackRes = await invokeHandler('/api/unsplash?query=cyberpunk', rootDir, {}, 'GET', {
      fetchFn: async () => {
        throw new Error('offline');
      },
    });
    assert.equal(fallbackRes.status, 200);
    const fallbackData = JSON.parse(fallbackRes.body);
    assert.equal(fallbackData.source, 'curated');
    assert.ok(fallbackData.photos.length >= 1);
  });

  await t.test('GET /api/download-server returns standalone local-file-server.js bundle', async () => {
    const res = await invokeHandler('/api/download-server', rootDir);
    assert.equal(res.status, 200);
    assert.match(res.headers['content-type'], /application\/javascript/);
    assert.equal(res.headers['content-disposition'], 'attachment; filename="local-file-server.js"');
    assert.match(res.body, /startServer/);
    assert.match(res.body, /handleRequest/);
  });

  await t.test('GET /api/health returns CORS and Private-Network headers', async () => {
    const res = await invokeHandler('/api/health', rootDir);
    assert.equal(res.status, 200);
    assert.equal(res.headers['access-control-allow-origin'], '*');
    assert.equal(res.headers['access-control-allow-private-network'], 'true');
    const data = JSON.parse(res.body);
    assert.equal(data.ok, true);
    assert.equal(data.rootDir, rootDir);
  });

  await t.test('GET /api/browse lists entries and classifies media types', async () => {
    const res = await invokeHandler('/api/browse', rootDir);
    assert.equal(res.status, 200);
    const data = JSON.parse(res.body);
    const names = data.entries.map((e) => e.name);
    assert.ok(names.includes('docs'));
    assert.ok(names.includes('photo.png'));
    assert.ok(names.includes('clip.mp4'));
    assert.ok(names.includes('song.mp3'));
    assert.ok(!names.includes('.secret'));

    const png = data.entries.find((e) => e.name === 'photo.png');
    assert.equal(png.category, 'image');
    const mp4 = data.entries.find((e) => e.name === 'clip.mp4');
    assert.equal(mp4.category, 'video');
    const mp3 = data.entries.find((e) => e.name === 'song.mp3');
    assert.equal(mp3.category, 'audio');
    const csv = data.entries.find((e) => e.name === 'report.csv');
    assert.equal(csv.category, 'csv');
    const docx = data.entries.find((e) => e.name === 'notes.docx');
    assert.equal(docx.category, 'word');
    const xlsx = data.entries.find((e) => e.name === 'budget.xlsx');
    assert.equal(xlsx.category, 'excel');
    const pptx = data.entries.find((e) => e.name === 'deck.pptx');
    assert.equal(pptx.category, 'powerpoint');
  });

  await t.test('Path traversal outside rootDir is blocked with 403', async () => {
    const res = await invokeHandler('/api/browse?path=../../etc', rootDir);
    assert.equal(res.status, 403);
  });

  await t.test('GET /api/file supports Range requests for video/audio seeking', async () => {
    const res = await invokeHandler('/api/file?path=clip.mp4', rootDir, {
      range: 'bytes=0-3',
    });
    assert.equal(res.status, 206);
    assert.equal(res.headers['content-range'], 'bytes 0-3/16');
    assert.equal(res.body, '0123');
  });

  await t.test('POST /api/open-vscode opens folder and rejects invalid paths', async () => {
    const opened = [];
    const mockLauncher = async (targetPath) => {
      opened.push(targetPath);
    };

    const okRes = await invokeHandler('/api/open-vscode?path=docs', rootDir, {}, 'POST', {
      launchVsCode: mockLauncher,
    });
    assert.equal(okRes.status, 200);
    assert.match(okRes.headers['access-control-allow-methods'], /POST/);
    const okData = JSON.parse(okRes.body);
    assert.equal(okData.ok, true);
    assert.equal(okData.path, path.join(rootDir, 'docs'));
    assert.deepEqual(opened, [path.join(rootDir, 'docs')]);

    const fileRes = await invokeHandler('/api/open-vscode?path=photo.png', rootDir, {}, 'POST', {
      launchVsCode: mockLauncher,
    });
    assert.equal(fileRes.status, 400);

    const traversalRes = await invokeHandler('/api/open-vscode?path=../../etc', rootDir, {}, 'POST', {
      launchVsCode: mockLauncher,
    });
    assert.equal(traversalRes.status, 403);
  });

  await t.test('viewerUtils parses CSV with quotes, newlines, and delimiters', () => {
    const raw = '\uFEFF"Name","Bio","Score"\r\n"Alice, A.","Line 1\nLine 2","95"\r\n"Bob ""B""","Simple","100"\r\n';
    const parsed = parseCsv(raw);
    assert.equal(parsed.delimiter, ',');
    assert.deepEqual(parsed.rows, [
      ['Name', 'Bio', 'Score'],
      ['Alice, A.', 'Line 1\nLine 2', '95'],
      ['Bob "B"', 'Simple', '100'],
    ]);

    assert.equal(detectCsvDelimiter('a;b;c\n1;2;3'), ';');
    assert.equal(detectCsvDelimiter('a\tb\tc\n1\t2\t3'), '\t');
    assert.equal(columnRefToIndex('A1'), 0);
    assert.equal(columnRefToIndex('Z10'), 25);
    assert.equal(columnRefToIndex('AA1'), 26);
    assert.equal(indexToColumnRef(0), 'A');
    assert.equal(indexToColumnRef(26), 'AA');
    assert.equal(escapeHtml('<script>"x"</script>'), '&lt;script&gt;&quot;x&quot;&lt;/script&gt;');
  });

  await t.test('PUT /api/file saves edited content directly to disk and blocks traversal', async () => {
    const saveRes = await invokeHandler(
      '/api/file?path=docs/readme.md',
      rootDir,
      { 'content-type': 'text/markdown; charset=utf-8' },
      'PUT',
      { body: '# Updated\n\n```mermaid\nflowchart TD\n  A-->B\n```\n' }
    );
    assert.equal(saveRes.status, 200);
    assert.match(saveRes.headers['access-control-allow-methods'], /PUT/);
    const savedData = JSON.parse(saveRes.body);
    assert.equal(savedData.ok, true);
    assert.equal(
      fs.readFileSync(path.join(rootDir, 'docs', 'readme.md'), 'utf8'),
      '# Updated\n\n```mermaid\nflowchart TD\n  A-->B\n```\n'
    );

    const traversalRes = await invokeHandler(
      '/api/file?path=../../evil.txt',
      rootDir,
      { 'content-type': 'text/plain' },
      'PUT',
      { body: 'nope' }
    );
    assert.equal(traversalRes.status, 403);
  });

  await t.test('OnlyOffice config, status, and save callback write updated document to disk', async () => {
    const statusRes = await invokeHandler('/api/onlyoffice/status?url=http://127.0.0.1:8080', rootDir, {}, 'GET', {
      fetchFn: async () => ({ ok: true, status: 200 }),
    });
    assert.equal(statusRes.status, 200);
    const statusData = JSON.parse(statusRes.body);
    assert.equal(statusData.reachable, true);

    const cfgRes = await invokeHandler(
      '/api/onlyoffice/config',
      rootDir,
      { 'content-type': 'application/json' },
      'POST',
      {
        body: JSON.stringify({
          path: 'notes.docx',
          onlyofficeUrl: 'http://127.0.0.1:8080',
          publicServerUrl: 'http://host.docker.internal:3456',
          jwtSecret: 'test-secret',
        }),
      }
    );
    assert.equal(cfgRes.status, 200);
    const cfgData = JSON.parse(cfgRes.body);
    assert.equal(cfgData.config.documentType, 'word');
    assert.equal(cfgData.config.document.fileType, 'docx');
    assert.match(cfgData.config.document.url, /^http:\/\/host\.docker\.internal:3456\/api\/file\?path=notes\.docx$/);
    assert.match(cfgData.config.editorConfig.callbackUrl, /^http:\/\/host\.docker\.internal:3456\/api\/onlyoffice\/callback\?path=notes\.docx$/);
    assert.ok(cfgData.config.token);

    const cbRes = await invokeHandler(
      '/api/onlyoffice/callback?path=notes.docx',
      rootDir,
      { 'content-type': 'application/json' },
      'POST',
      {
        body: JSON.stringify({ status: 2, url: 'http://127.0.0.1:8080/cache/updated.docx' }),
        fetchFn: async () => ({
          ok: true,
          status: 200,
          arrayBuffer: async () => Buffer.from('updated-docx-bytes'),
        }),
      }
    );
    assert.equal(cbRes.status, 200);
    assert.deepEqual(JSON.parse(cbRes.body), { error: 0 });
    assert.equal(fs.readFileSync(path.join(rootDir, 'notes.docx'), 'utf8'), 'updated-docx-bytes');
  });

  await t.test('renderMarkdownToHtml renders markdown and mermaid blocks safely', () => {
    const md = [
      '# Title',
      '',
      'Hello **world** and `code`.',
      '',
      '| A | B |',
      '| --- | --- |',
      '| 1 | 2 |',
      '',
      '```mermaid',
      'graph TD',
      '  A-->B',
      '```',
    ].join('\n');
    const html = renderMarkdownToHtml(md);
    assert.match(html, /<h1>Title<\/h1>/);
    assert.match(html, /<strong>world<\/strong>/);
    assert.match(html, /<code>code<\/code>/);
    assert.match(html, /<table class="md-table">/);
    assert.match(html, /class="mermaid-render" data-mermaid="graph TD\n  A--&gt;B"/);
  });
});
