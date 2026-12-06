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
 * Count Git conflict marker blocks (<<<<<<<) in a text string.
 */
function countConflictMarkers(text) {
  if (!text) return 0;
  const matches = text.match(/^<{7}(?:\s|$)/gm);
  return matches ? matches.length : 0;
}

/**
 * Attach structured conflict details to a git error if the repository is now in a conflicted state.
 */
async function wrapConflictError(err, repoRoot, operation, options = {}) {
  try {
    const status = await getGitStatus(repoRoot, options);
    const hasConflicts =
      (status.conflicts && status.conflicts.length > 0) ||
      Boolean(status.inProgress && (status.inProgress.cherryPick || status.inProgress.rebase || status.inProgress.merge));
    if (hasConflicts) {
      err.statusCode = 409;
      err.hasConflicts = true;
      err.operation = operation;
      err.status = status;
    }
  } catch {
    // Keep original error if status inspection fails.
  }
  return err;
}

/**
 * Cherry-pick one or more commits (optionally switching to targetBranch first),
 * or continue/skip/abort an in-progress cherry-pick.
 */
async function cherryPick(
  repoRoot,
  { sha = '', shas = [], targetBranch = '', action = 'pick' } = {},
  options = {}
) {
  const env = { ...(options.env || {}), GIT_EDITOR: 'true' };
  if (action === 'continue') {
    try {
      const { stdout } = await runGit(['cherry-pick', '--continue'], repoRoot, { ...options, env });
      return { ok: true, output: stdout.trim() };
    } catch (err) {
      throw await wrapConflictError(err, repoRoot, 'cherry-pick', options);
    }
  }
  if (action === 'skip') {
    try {
      const { stdout } = await runGit(['cherry-pick', '--skip'], repoRoot, { ...options, env });
      return { ok: true, output: stdout.trim() };
    } catch (err) {
      throw await wrapConflictError(err, repoRoot, 'cherry-pick', options);
    }
  }
  if (action === 'abort') {
    const { stdout } = await runGit(['cherry-pick', '--abort'], repoRoot, options);
    return { ok: true, output: stdout.trim() };
  }

  const rawList = Array.isArray(shas) && shas.length ? shas : [sha];
  const cleanShas = rawList.map((s) => String(s || '').trim()).filter(Boolean);
  if (!cleanShas.length || cleanShas.some((s) => !/^[0-9a-fA-F]{4,40}$/.test(s))) {
    const err = new Error('Invalid commit SHA for cherry-pick.');
    err.statusCode = 400;
    throw err;
  }

  const cleanTarget = String(targetBranch || '').trim();
  let switchedBranch = false;
  if (cleanTarget) {
    const status = await getGitStatus(repoRoot, options);
    if (status.branch !== cleanTarget) {
      await runGit(['checkout', cleanTarget], repoRoot, options);
      switchedBranch = true;
    }
  }

  try {
    const { stdout } = await runGit(['cherry-pick', ...cleanShas], repoRoot, { ...options, env });
    return {
      ok: true,
      count: cleanShas.length,
      targetBranch: cleanTarget || '',
      switchedBranch,
      output: stdout.trim(),
    };
  } catch (err) {
    throw await wrapConflictError(err, repoRoot, 'cherry-pick', options);
  }
}

/**
 * Inspect currently conflicted files along with conflict marker counts.
 */
async function getConflictFiles(repoRoot, options = {}) {
  const status = await getGitStatus(repoRoot, options);
  const ip = status.inProgress || {};
  const operation = ip.cherryPick
    ? 'cherry-pick'
    : ip.rebase
      ? 'rebase'
      : ip.merge
        ? 'merge'
        : null;

  const files = await Promise.all(
    (status.conflicts || []).map(async (item) => {
      let markerCount = 0;
      let missing = false;
      let binary = false;
      try {
        const resolved = resolveSafePath(item.path, repoRoot);
        const stat = await fsp.stat(resolved);
        if (stat.size <= 512 * 1024) {
          const buf = await fsp.readFile(resolved);
          if (buf.includes(0)) {
            binary = true;
          } else {
            markerCount = countConflictMarkers(buf.toString('utf8'));
          }
        }
      } catch {
        missing = true;
      }
      return {
        path: item.path,
        status: item.status,
        markerCount,
        binary,
        missing,
      };
    })
  );

  return {
    operation,
    branch: status.branch,
    inProgress: ip,
    conflicts: files,
  };
}

/**
 * Read a conflicted file's raw contents for inline resolution.
 */
async function getConflictFileContent(repoRoot, filePath, options = {}) {
  if (!filePath) {
    const err = new Error('Missing "file" parameter.');
    err.statusCode = 400;
    throw err;
  }
  const resolved = resolveSafePath(filePath, repoRoot);
  const stat = await fsp.stat(resolved);
  if (stat.size > 1024 * 1024) {
    const err = new Error('Conflicted file is too large to edit inline (> 1 MB). Please open it in VS Code.');
    err.statusCode = 400;
    throw err;
  }
  const buf = await fsp.readFile(resolved);
  if (buf.includes(0)) {
    const err = new Error('Binary file cannot be edited inline. Use Current/Incoming or open in VS Code.');
    err.statusCode = 400;
    throw err;
  }
  const content = buf.toString('utf8');
  return {
    filePath,
    content,
    markerCount: countConflictMarkers(content),
  };
}

/**
 * Resolve a conflicted file using 'ours', 'theirs', edited 'content', or 'mark-resolved'.
 */
async function resolveConflictFile(
  repoRoot,
  { filePath = '', strategy = 'content', content = '' } = {},
  options = {}
) {
  if (!filePath) {
    const err = new Error('Missing "filePath" parameter.');
    err.statusCode = 400;
    throw err;
  }
  const resolved = resolveSafePath(filePath, repoRoot);

  if (strategy === 'ours') {
    await runGit(['checkout', '--ours', '--', filePath], repoRoot, options);
    await runGit(['add', '--', filePath], repoRoot, options);
    return { ok: true, filePath, strategy };
  }
  if (strategy === 'theirs') {
    await runGit(['checkout', '--theirs', '--', filePath], repoRoot, options);
    await runGit(['add', '--', filePath], repoRoot, options);
    return { ok: true, filePath, strategy };
  }
  if (strategy === 'mark-resolved') {
    await runGit(['add', '-A', '--', filePath], repoRoot, options);
    return { ok: true, filePath, strategy };
  }
  if (strategy === 'content') {
    await fsp.writeFile(resolved, String(content), 'utf8');
    await runGit(['add', '--', filePath], repoRoot, options);
    return { ok: true, filePath, strategy };
  }

  const err = new Error('Unsupported conflict resolution strategy.');
  err.statusCode = 400;
  throw err;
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
    try {
      const { stdout } = await runGit(['rebase', '--continue'], repoRoot, { ...options, env });
      return { ok: true, output: stdout.trim() };
    } catch (err) {
      throw await wrapConflictError(err, repoRoot, 'rebase', options);
    }
  }
  if (action === 'skip') {
    try {
      const { stdout } = await runGit(['rebase', '--skip'], repoRoot, { ...options, env });
      return { ok: true, output: stdout.trim() };
    } catch (err) {
      throw await wrapConflictError(err, repoRoot, 'rebase', options);
    }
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
  try {
    const { stdout } = await runGit(['rebase', cleanTarget], repoRoot, { ...options, env });
    return { ok: true, output: stdout.trim() };
  } catch (err) {
    throw await wrapConflictError(err, repoRoot, 'rebase', options);
  }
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
  getConflictFiles,
  getConflictFileContent,
  resolveConflictFile,
  squashCommits,
  rebaseBranch,
};
