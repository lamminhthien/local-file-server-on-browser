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

  await t.test('GET /api/office/jszip serves the local Office library', async () => {
    const res = await invokeHandler('/api/office/jszip', rootDir);
    assert.equal(res.status, 200);
    assert.match(res.headers['content-type'], /javascript/);
    assert.match(res.body, /JSZip/);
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

  await t.test('POST /api/open-editor opens folder in custom external editor and validates inputs', async () => {
    const launched = [];
    const customEditor = '/Applications/VSRustium.app/Contents/Resources/app/bin/code';
    const okRes = await invokeHandler(
      `/api/open-editor?path=docs&editor=${encodeURIComponent(customEditor)}`,
      rootDir,
      {},
      'POST',
      {
        launchEditor: async (targetPath, editor) => {
          launched.push({ targetPath, editor });
          return editor;
        },
      }
    );
    assert.equal(okRes.status, 200);
    const okData = JSON.parse(okRes.body);
    assert.equal(okData.ok, true);
    assert.equal(okData.path, path.join(rootDir, 'docs'));
    assert.equal(okData.editor, customEditor);
    assert.deepEqual(launched, [{ targetPath: path.join(rootDir, 'docs'), editor: customEditor }]);

    const missingEditorRes = await invokeHandler(
      `/api/open-editor?path=docs&editor=${encodeURIComponent('/nonexistent/editor/bin/code')}`,
      rootDir,
      {},
      'POST'
    );
    assert.equal(missingEditorRes.status, 404);

    const traversalRes = await invokeHandler(
      `/api/open-editor?path=../../etc&editor=${encodeURIComponent(customEditor)}`,
      rootDir,
      {},
      'POST',
      { launchEditor: async () => customEditor }
    );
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

  await t.test('POST /api/open-terminal opens folder in Ghostty/Terminal and rejects invalid paths', async () => {
    let launched = null;
    const okRes = await invokeHandler('/api/open-terminal?path=docs&app=ghostty', rootDir, {}, 'POST', {
      launchTerminal: async (targetPath, app) => {
        launched = { targetPath, app };
        return 'ghostty';
      },
    });
    assert.equal(okRes.status, 200);
    assert.deepEqual(JSON.parse(okRes.body), {
      ok: true,
      path: path.join(rootDir, 'docs'),
      app: 'ghostty',
    });
    assert.deepEqual(launched, { targetPath: path.join(rootDir, 'docs'), app: 'ghostty' });

    const fileRes = await invokeHandler('/api/open-terminal?path=photo.png', rootDir, {}, 'POST', {
      launchTerminal: async () => 'terminal',
    });
    assert.equal(fileRes.status, 400);

    const traversalRes = await invokeHandler('/api/open-terminal?path=../../etc', rootDir, {}, 'POST', {
      launchTerminal: async () => 'terminal',
    });
    assert.equal(traversalRes.status, 403);
  });

  await t.test('Git Desktop API: status, credentials, diff, branch, commit, stash, cherry-pick, squash, rebase, publish/push', async () => {
    const { execFileSync } = require('child_process');
    const { execCmd } = require('../src/git');

    const bareRemote = path.join(rootDir, 'remote.git');
    const repoDir = path.join(rootDir, 'git-repo');
    fs.mkdirSync(bareRemote, { recursive: true });
    fs.mkdirSync(repoDir, { recursive: true });

    execFileSync('git', ['init', '--bare'], { cwd: bareRemote });
    execFileSync('git', ['init', '-b', 'main'], { cwd: repoDir });
    execFileSync('git', ['config', 'user.name', 'Test User'], { cwd: repoDir });
    execFileSync('git', ['config', 'user.email', 'test@example.com'], { cwd: repoDir });
    execFileSync('git', ['remote', 'add', 'origin', bareRemote], { cwd: repoDir });

    fs.writeFileSync(path.join(repoDir, 'README.md'), 'hello\n');
    execFileSync('git', ['add', 'README.md'], { cwd: repoDir });
    execFileSync('git', ['commit', '-m', 'init'], { cwd: repoDir });
    execFileSync('git', ['push', '-u', 'origin', 'main'], { cwd: repoDir });

    // 1. Browse detects hasGit on repo folder & isGitRepo inside it
    const rootBrowse = await invokeHandler('/api/browse', rootDir);
    const rootBrowseData = JSON.parse(rootBrowse.body);
    const repoEntry = rootBrowseData.entries.find((e) => e.name === 'git-repo');
    assert.equal(repoEntry.hasGit, true);

    const repoBrowse = await invokeHandler('/api/browse?path=git-repo', rootDir);
    assert.equal(JSON.parse(repoBrowse.body).isGitRepo, true);

    // 2. Credentials check: warns when gh is not logged in
    const unauthStatusRes = await invokeHandler('/api/git/status?path=git-repo', rootDir, {}, 'GET', {
      gitOptions: {
        execCmd: async (cmd, args, cwd, env) => {
          if (cmd === 'gh') {
            const err = new Error('You are not logged into any GitHub hosts. Run gh auth login to authenticate.');
            err.code = 1;
            err.stderr = err.message;
            throw err;
          }
          return execCmd(cmd, args, cwd, env);
        },
      },
    });
    assert.equal(unauthStatusRes.status, 200);
    const unauthData = JSON.parse(unauthStatusRes.body);
    assert.equal(unauthData.credentials.needsGhLogin, true);
    assert.match(unauthData.credentials.warning, /gh auth login/);

    // Credentials check: recognizes logged-in gh user
    const authCredRes = await invokeHandler('/api/git/credentials?path=git-repo', rootDir, {}, 'GET', {
      gitOptions: {
        execCmd: async (cmd, args, cwd, env) => {
          if (cmd === 'gh') {
            return { stdout: '', stderr: 'Logged in to github.com account octocat (keyring)' };
          }
          return execCmd(cmd, args, cwd, env);
        },
      },
    });
    const authCred = JSON.parse(authCredRes.body);
    assert.equal(authCred.ghAuthenticated, true);
    assert.equal(authCred.ghUser, 'octocat');
    assert.equal(authCred.needsGhLogin, false);

    // 3. Diff, Stage, Commit (with skipHusky), Create Branch, Publish
    fs.writeFileSync(path.join(repoDir, 'app.js'), 'console.log(1);\n');
    const diffRes = await invokeHandler('/api/git/diff?path=git-repo&file=app.js&untracked=1', rootDir);
    assert.match(JSON.parse(diffRes.body).diff, /\+console\.log\(1\);/);

    const branchRes = await invokeHandler('/api/git/branch/create?path=git-repo', rootDir, { 'content-type': 'application/json' }, 'POST', {
      body: JSON.stringify({ name: 'feature/test', checkout: true }),
    });
    assert.equal(branchRes.status, 200);

    const branchesData = JSON.parse((await invokeHandler('/api/git/branches?path=git-repo', rootDir)).body);
    assert.equal(branchesData.current, 'feature/test');
    assert.ok(branchesData.local.some((b) => b.name === 'feature/test'));
    assert.ok(branchesData.local.some((b) => b.name === 'main'));
    const branchCommitsRes = await invokeHandler('/api/git/commits?path=git-repo&branch=feature%2Ftest', rootDir);
    assert.equal(branchCommitsRes.status, 200);

    await invokeHandler('/api/git/stage?path=git-repo', rootDir, { 'content-type': 'application/json' }, 'POST', {
      body: JSON.stringify({ files: ['app.js'], stage: true }),
    });
    const commit1 = await invokeHandler('/api/git/commit?path=git-repo', rootDir, { 'content-type': 'application/json' }, 'POST', {
      body: JSON.stringify({ message: 'feat: add app', skipHusky: true }),
    });
    assert.equal(commit1.status, 200);

    // Add a second commit to test squash
    fs.writeFileSync(path.join(repoDir, 'app.js'), 'console.log(2);\n');
    await invokeHandler('/api/git/commit?path=git-repo', rootDir, { 'content-type': 'application/json' }, 'POST', {
      body: JSON.stringify({ message: 'feat: update app', stageAll: true, skipHusky: true }),
    });

    // 4. Squash last 2 commits
    const squashRes = await invokeHandler('/api/git/squash?path=git-repo', rootDir, { 'content-type': 'application/json' }, 'POST', {
      body: JSON.stringify({ count: 2, message: 'feat: squashed app', skipHusky: true }),
    });
    assert.equal(squashRes.status, 200);

    const commitsAfterSquash = JSON.parse((await invokeHandler('/api/git/commits?path=git-repo', rootDir)).body).commits;
    assert.equal(commitsAfterSquash.length, 2);
    assert.equal(commitsAfterSquash[0].subject, 'feat: squashed app');

    // 5. Publish branch with skipHusky
    const publishRes = await invokeHandler('/api/git/push?path=git-repo', rootDir, { 'content-type': 'application/json' }, 'POST', {
      body: JSON.stringify({ publish: true, skipHusky: true }),
    });
    assert.equal(publishRes.status, 200);
    assert.equal(JSON.parse(publishRes.body).published, true);

    // 6. Stash push, list, diff, pop
    fs.writeFileSync(path.join(repoDir, 'README.md'), 'stashed edit\n');
    const stashPush = await invokeHandler('/api/git/stash?path=git-repo', rootDir, { 'content-type': 'application/json' }, 'POST', {
      body: JSON.stringify({ action: 'push', message: 'wip readme', includeUntracked: true }),
    });
    assert.equal(stashPush.status, 200);
    const stashes = JSON.parse((await invokeHandler('/api/git/stashes?path=git-repo', rootDir)).body).stashes;
    assert.equal(stashes.length, 1);
    const stashDiff = JSON.parse((await invokeHandler('/api/git/stash-diff?path=git-repo&ref=stash@%7B0%7D', rootDir)).body).diff;
    assert.match(stashDiff, /\+stashed edit/);
    await invokeHandler('/api/git/stash?path=git-repo', rootDir, { 'content-type': 'application/json' }, 'POST', {
      body: JSON.stringify({ action: 'pop', ref: 'stash@{0}' }),
    });
    execFileSync('git', ['checkout', '--', 'README.md'], { cwd: repoDir });

    // 7. Switch to main & cherry-pick the squashed commit from feature/test
    const featureSha = commitsAfterSquash[0].sha;
    await invokeHandler('/api/git/branch/switch?path=git-repo', rootDir, { 'content-type': 'application/json' }, 'POST', {
      body: JSON.stringify({ name: 'main' }),
    });
    const cpRes = await invokeHandler('/api/git/cherry-pick?path=git-repo', rootDir, { 'content-type': 'application/json' }, 'POST', {
      body: JSON.stringify({ sha: featureSha }),
    });
    assert.equal(cpRes.status, 200);
    assert.equal(fs.readFileSync(path.join(repoDir, 'app.js'), 'utf8'), 'console.log(2);\n');

    // 8. Rebase feature/test onto main
    await invokeHandler('/api/git/branch/switch?path=git-repo', rootDir, { 'content-type': 'application/json' }, 'POST', {
      body: JSON.stringify({ name: 'feature/test' }),
    });
    const rebaseRes = await invokeHandler('/api/git/rebase?path=git-repo', rootDir, { 'content-type': 'application/json' }, 'POST', {
      body: JSON.stringify({ targetBranch: 'main' }),
    });
    assert.equal(rebaseRes.status, 200);

    // 9. Multi-commit cherry-pick onto a target branch
    await invokeHandler('/api/git/branch/create?path=git-repo', rootDir, { 'content-type': 'application/json' }, 'POST', {
      body: JSON.stringify({ name: 'feature/multi', startPoint: 'main', checkout: true }),
    });
    fs.writeFileSync(path.join(repoDir, 'm1.txt'), 'first\n');
    await invokeHandler('/api/git/commit?path=git-repo', rootDir, { 'content-type': 'application/json' }, 'POST', {
      body: JSON.stringify({ message: 'feat: m1', stageAll: true, skipHusky: true }),
    });
    fs.writeFileSync(path.join(repoDir, 'm2.txt'), 'second\n');
    await invokeHandler('/api/git/commit?path=git-repo', rootDir, { 'content-type': 'application/json' }, 'POST', {
      body: JSON.stringify({ message: 'feat: m2', stageAll: true, skipHusky: true }),
    });
    const multiCommits = JSON.parse((await invokeHandler('/api/git/commits?path=git-repo&branch=feature%2Fmulti', rootDir)).body).commits;
    const shaM2 = multiCommits[0].sha;
    const shaM1 = multiCommits[1].sha;

    const multiCpRes = await invokeHandler('/api/git/cherry-pick?path=git-repo', rootDir, { 'content-type': 'application/json' }, 'POST', {
      body: JSON.stringify({ shas: [shaM1, shaM2], targetBranch: 'main' }),
    });
    assert.equal(multiCpRes.status, 200);
    const multiCpData = JSON.parse(multiCpRes.body);
    assert.equal(multiCpData.count, 2);
    assert.equal(multiCpData.targetBranch, 'main');
    assert.equal(fs.readFileSync(path.join(repoDir, 'm1.txt'), 'utf8'), 'first\n');
    assert.equal(fs.readFileSync(path.join(repoDir, 'm2.txt'), 'utf8'), 'second\n');

    // 10. Cherry-pick conflict detection, conflict inspection, inline resolve, and continue
    await invokeHandler('/api/git/branch/create?path=git-repo', rootDir, { 'content-type': 'application/json' }, 'POST', {
      body: JSON.stringify({ name: 'feature/conflict', startPoint: 'main', checkout: true }),
    });
    fs.writeFileSync(path.join(repoDir, 'conflict.txt'), 'incoming version\n');
    await invokeHandler('/api/git/commit?path=git-repo', rootDir, { 'content-type': 'application/json' }, 'POST', {
      body: JSON.stringify({ message: 'feat: incoming conflict', stageAll: true, skipHusky: true }),
    });
    const conflictCommitSha = JSON.parse((await invokeHandler('/api/git/commits?path=git-repo&branch=feature%2Fconflict', rootDir)).body).commits[0].sha;

    await invokeHandler('/api/git/branch/switch?path=git-repo', rootDir, { 'content-type': 'application/json' }, 'POST', {
      body: JSON.stringify({ name: 'main' }),
    });
    fs.writeFileSync(path.join(repoDir, 'conflict.txt'), 'current version\n');
    await invokeHandler('/api/git/commit?path=git-repo', rootDir, { 'content-type': 'application/json' }, 'POST', {
      body: JSON.stringify({ message: 'feat: current conflict', stageAll: true, skipHusky: true }),
    });

    const conflictCpRes = await invokeHandler('/api/git/cherry-pick?path=git-repo', rootDir, { 'content-type': 'application/json' }, 'POST', {
      body: JSON.stringify({ shas: [conflictCommitSha], targetBranch: 'main' }),
    });
    assert.equal(conflictCpRes.status, 409);
    const conflictCpPayload = JSON.parse(conflictCpRes.body);
    assert.equal(conflictCpPayload.hasConflicts, true);
    assert.equal(conflictCpPayload.operation, 'cherry-pick');

    const conflictsListRes = await invokeHandler('/api/git/conflicts?path=git-repo', rootDir);
    assert.equal(conflictsListRes.status, 200);
    const conflictsList = JSON.parse(conflictsListRes.body);
    assert.equal(conflictsList.operation, 'cherry-pick');
    assert.equal(conflictsList.conflicts.length, 1);
    assert.equal(conflictsList.conflicts[0].path, 'conflict.txt');
    assert.ok(conflictsList.conflicts[0].markerCount >= 1);

    const conflictFileRes = await invokeHandler('/api/git/conflict-file?path=git-repo&file=conflict.txt', rootDir);
    assert.equal(conflictFileRes.status, 200);
    const conflictFileData = JSON.parse(conflictFileRes.body);
    assert.match(conflictFileData.content, /<{7}/);
    assert.match(conflictFileData.content, /current version/);
    assert.match(conflictFileData.content, /incoming version/);

    const resolveRes = await invokeHandler('/api/git/conflict-resolve?path=git-repo', rootDir, { 'content-type': 'application/json' }, 'POST', {
      body: JSON.stringify({ filePath: 'conflict.txt', strategy: 'content', content: 'merged both versions\n' }),
    });
    assert.equal(resolveRes.status, 200);

    const afterResolve = JSON.parse((await invokeHandler('/api/git/conflicts?path=git-repo', rootDir)).body);
    assert.equal(afterResolve.conflicts.length, 0);

    const continueRes = await invokeHandler('/api/git/cherry-pick?path=git-repo', rootDir, { 'content-type': 'application/json' }, 'POST', {
      body: JSON.stringify({ action: 'continue' }),
    });
    assert.equal(continueRes.status, 200);
    assert.equal(fs.readFileSync(path.join(repoDir, 'conflict.txt'), 'utf8'), 'merged both versions\n');
  });

  test('Client script has valid syntax and persists window session state across reloads', () => {
    const { generateHtml, renderClientScript } = require('../src/htmlGenerator');
    const html = generateHtml();
    assert.match(html, /id="gitCherryPickModal"/);
    assert.match(html, /id="gitConflictModal"/);
    assert.match(html, /id="gitCommitSelectionBar"/);
    assert.match(html, /id="openCurrentEditorBtn"/);
    assert.match(html, /id="externalEditorInput"/);
    assert.match(html, /id="gitOpenEditorBtn"/);

    const script = renderClientScript();
    assert.doesNotThrow(() => new Function(script));
    assert.match(script, /function getExternalEditorLabel/);
    assert.match(script, /async function openInExternalEditor/);
    assert.match(script, /lfs_window_session_v1/);
    assert.match(script, /function saveSessionState/);
    assert.match(script, /function loadSessionState/);
    assert.match(script, /async function bootApp/);
    assert.match(script, /function openCherryPickModal/);
    assert.match(script, /function openConflictModal/);
    assert.match(script, /function handleCommitRowClick/);
  });
});
