const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { Writable } = require('node:stream');
const { handleRequest } = require('../server');

function createTempWorkspace() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lfs-test-'));
  fs.mkdirSync(path.join(dir, 'docs'));
  fs.writeFileSync(path.join(dir, 'photo.png'), 'fake-png-bytes');
  fs.writeFileSync(path.join(dir, 'docs', 'manual.pdf'), 'fake-pdf-bytes');
  fs.writeFileSync(path.join(dir, 'clip.mp4'), '0123456789abcdef');
  fs.writeFileSync(path.join(dir, 'song.mp3'), 'audio-bytes');
  fs.writeFileSync(path.join(dir, '.secret'), 'hidden-file');
  return dir;
}

async function invokeHandler(reqPath, rootDir, headers = {}, method = 'GET') {
  const req = {
    url: reqPath,
    method,
    headers: { host: '127.0.0.1:3456', ...headers },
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

  await handleRequest(req, res, { rootDir });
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
});
