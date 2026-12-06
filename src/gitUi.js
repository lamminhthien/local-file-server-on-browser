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
