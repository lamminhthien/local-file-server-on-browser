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

    /* Multi-commit selection bar */
    .git-commit-selection-bar {
      display: none;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      padding: 6px 8px;
      background: rgba(31, 111, 235, 0.16);
      border-bottom: 1px solid rgba(56, 139, 253, 0.35);
      font-size: 11.5px;
      color: #dbeafe;
    }
    .git-commit-selection-bar.visible { display: flex; }
    .git-commits-list { user-select: none; }
    .git-item.selected {
      background: rgba(31, 111, 235, 0.22);
      border-color: rgba(56, 139, 253, 0.55);
    }
    .git-multi-summary {
      margin: 0 14px 12px;
      padding: 10px 12px;
      background: #161b22;
      border: 1px solid #30363d;
      border-radius: 6px;
      font-family: inherit;
    }
    .git-multi-summary-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 8px;
      font-size: 12.5px;
      font-weight: 600;
      color: #f0f6fc;
    }
    .git-multi-summary-list {
      display: flex;
      flex-direction: column;
      gap: 4px;
      max-height: 150px;
      overflow-y: auto;
    }
    .git-multi-summary-row {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 11.5px;
      color: #c9d1d9;
    }
    .git-multi-summary-sha {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      color: #79c0ff;
      flex-shrink: 0;
    }

    /* GitHub Desktop-style Popup Modals */
    .ghd-modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 1200;
      display: none;
      align-items: center;
      justify-content: center;
      background: rgba(1, 4, 9, 0.72);
      backdrop-filter: blur(3px);
      padding: 16px;
    }
    .ghd-modal-backdrop.open { display: flex; }
    .ghd-dialog {
      width: min(520px, 95vw);
      max-height: 86vh;
      display: flex;
      flex-direction: column;
      background: #161b22;
      color: #e6edf3;
      border: 1px solid #30363d;
      border-radius: 8px;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.65);
      overflow: hidden;
      font-size: 13px;
    }
    .ghd-dialog.wide {
      width: min(760px, 96vw);
    }
    .ghd-dialog-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 12px 16px;
      background: #1c2128;
      border-bottom: 1px solid #30363d;
    }
    .ghd-dialog-title {
      font-size: 14px;
      font-weight: 600;
      color: #f0f6fc;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .ghd-dialog-close {
      background: transparent;
      border: none;
      color: #8b949e;
      font-size: 16px;
      cursor: pointer;
      padding: 2px 6px;
      border-radius: 4px;
      line-height: 1;
    }
    .ghd-dialog-close:hover { background: rgba(177, 186, 196, 0.14); color: #f0f6fc; }
    .ghd-dialog-body {
      padding: 14px 16px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 12px;
      min-height: 0;
    }
    .ghd-dialog-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 12px 16px;
      background: #1c2128;
      border-top: 1px solid #30363d;
      flex-wrap: wrap;
    }
    .ghd-footer-right {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-left: auto;
    }
    .ghd-btn {
      background: #21262d;
      color: #c9d1d9;
      border: 1px solid #363b42;
      border-radius: 6px;
      padding: 6px 12px;
      font-size: 12.5px;
      font-weight: 500;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .ghd-btn:hover:not(:disabled) { background: #30363d; border-color: #8b949e; color: #f0f6fc; }
    .ghd-btn:disabled { opacity: 0.45; cursor: not-allowed; }
    .ghd-btn-primary {
      background: #1f6feb;
      border-color: #388bfd;
      color: #ffffff;
      font-weight: 600;
    }
    .ghd-btn-primary:hover:not(:disabled) { background: #388bfd; }
    .ghd-btn-success {
      background: #238636;
      border-color: #2ea043;
      color: #ffffff;
      font-weight: 600;
    }
    .ghd-btn-success:hover:not(:disabled) { background: #2ea043; }
    .ghd-btn-danger {
      background: rgba(248, 81, 73, 0.12);
      border-color: rgba(248, 81, 73, 0.45);
      color: #ff7b72;
    }
    .ghd-btn-danger:hover:not(:disabled) { background: rgba(248, 81, 73, 0.24); color: #ffa198; }
    .ghd-btn-sm { padding: 4px 8px; font-size: 11.5px; }

    /* Cherry-pick branch picker */
    .ghd-commit-preview {
      background: #0d1117;
      border: 1px solid #30363d;
      border-radius: 6px;
      padding: 8px 10px;
      max-height: 110px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .ghd-commit-preview-row {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 12px;
      color: #c9d1d9;
    }
    .ghd-commit-preview-sha {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 11px;
      color: #79c0ff;
      background: rgba(56, 139, 253, 0.14);
      padding: 1px 5px;
      border-radius: 4px;
      flex-shrink: 0;
    }
    .ghd-commit-preview-subj {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      flex: 1;
    }
    .ghd-filter-wrap {
      position: relative;
      display: flex;
      align-items: center;
    }
    .ghd-filter-icon {
      position: absolute;
      left: 10px;
      color: #8b949e;
      font-size: 12px;
      pointer-events: none;
    }
    .ghd-filter-input {
      width: 100%;
      background: #0d1117;
      color: #f0f6fc;
      border: 1px solid #30363d;
      border-radius: 6px;
      padding: 7px 10px 7px 30px;
      font-size: 12.5px;
      font-family: inherit;
    }
    .ghd-filter-input:focus { outline: none; border-color: #388bfd; box-shadow: 0 0 0 2px rgba(56, 139, 253, 0.25); }
    .ghd-branch-list {
      border: 1px solid #30363d;
      border-radius: 6px;
      background: #0d1117;
      max-height: 240px;
      overflow-y: auto;
    }
    .ghd-branch-group-label {
      padding: 6px 10px;
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #8b949e;
      background: #161b22;
      border-bottom: 1px solid #21262d;
      position: sticky;
      top: 0;
    }
    .ghd-branch-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 8px 10px;
      cursor: pointer;
      border-bottom: 1px solid #21262d;
    }
    .ghd-branch-row:last-child { border-bottom: none; }
    .ghd-branch-row:hover:not(.disabled) { background: rgba(177, 186, 196, 0.08); }
    .ghd-branch-row.selected {
      background: #1f6feb;
      color: #ffffff;
    }
    .ghd-branch-row.selected .ghd-branch-meta,
    .ghd-branch-row.selected .ghd-branch-pill {
      color: rgba(255, 255, 255, 0.88);
      border-color: rgba(255, 255, 255, 0.35);
      background: rgba(255, 255, 255, 0.14);
    }
    .ghd-branch-row.disabled {
      opacity: 0.48;
      cursor: not-allowed;
    }
    .ghd-branch-left {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
      flex: 1;
    }
    .ghd-branch-name {
      font-weight: 600;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .ghd-branch-pill {
      font-size: 10.5px;
      padding: 1px 6px;
      border-radius: 10px;
      border: 1px solid #30363d;
      background: #21262d;
      color: #8b949e;
      flex-shrink: 0;
    }
    .ghd-branch-meta {
      font-size: 11px;
      color: #8b949e;
      max-width: 170px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .ghd-callout {
      padding: 9px 12px;
      border-radius: 6px;
      background: #1c2128;
      border: 1px solid #30363d;
      font-size: 12px;
      color: #c9d1d9;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    /* Conflict resolution popup */
    .ghd-conflict-summary {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 8px 12px;
      border-radius: 6px;
      font-size: 12.5px;
      font-weight: 600;
    }
    .ghd-conflict-summary.unresolved {
      background: rgba(210, 153, 34, 0.15);
      border: 1px solid rgba(210, 153, 34, 0.4);
      color: #e3b341;
    }
    .ghd-conflict-summary.resolved {
      background: rgba(46, 160, 67, 0.16);
      border: 1px solid rgba(46, 160, 67, 0.45);
      color: #3fb950;
    }
    .ghd-conflict-list {
      border: 1px solid #30363d;
      border-radius: 6px;
      background: #0d1117;
      max-height: 220px;
      overflow-y: auto;
    }
    .ghd-conflict-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 9px 12px;
      border-bottom: 1px solid #21262d;
      flex-wrap: wrap;
    }
    .ghd-conflict-row:last-child { border-bottom: none; }
    .ghd-conflict-row.active { background: rgba(56, 139, 253, 0.12); }
    .ghd-conflict-file-info {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
      flex: 1;
    }
    .ghd-conflict-path {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 12px;
      color: #e6edf3;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .ghd-conflict-badge {
      font-size: 11px;
      padding: 1px 7px;
      border-radius: 10px;
      font-weight: 600;
      flex-shrink: 0;
    }
    .ghd-conflict-badge.warn { background: rgba(210, 153, 34, 0.2); color: #e3b341; }
    .ghd-conflict-badge.ok { background: rgba(46, 160, 67, 0.2); color: #3fb950; }
    .ghd-conflict-actions {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-shrink: 0;
    }
    .ghd-inline-resolver {
      display: none;
      flex-direction: column;
      gap: 8px;
      padding: 10px 12px;
      background: #0d1117;
      border: 1px solid #30363d;
      border-radius: 6px;
    }
    .ghd-inline-resolver.open { display: flex; }
    .ghd-resolver-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
    }
    .ghd-hunks-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
      max-height: 200px;
      overflow-y: auto;
    }
    .ghd-hunk-card {
      border: 1px solid #30363d;
      border-radius: 6px;
      overflow: hidden;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 11.5px;
    }
    .ghd-hunk-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      padding: 5px 8px;
      background: #161b22;
      border-bottom: 1px solid #30363d;
      font-family: inherit;
      flex-wrap: wrap;
    }
    .ghd-hunk-ours {
      background: rgba(46, 160, 67, 0.14);
      border-bottom: 1px dashed #30363d;
      padding: 6px 8px;
      white-space: pre-wrap;
      color: #aff5b4;
      max-height: 90px;
      overflow-y: auto;
    }
    .ghd-hunk-theirs {
      background: rgba(56, 139, 253, 0.14);
      padding: 6px 8px;
      white-space: pre-wrap;
      color: #a5d6ff;
      max-height: 90px;
      overflow-y: auto;
    }
    .ghd-resolver-textarea {
      width: 100%;
      min-height: 150px;
      max-height: 240px;
      resize: vertical;
      background: #090d13;
      color: #e6edf3;
      border: 1px solid #30363d;
      border-radius: 6px;
      padding: 8px 10px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 12px;
      line-height: 1.45;
    }
    .ghd-resolver-textarea:focus { outline: none; border-color: #388bfd; }
    .ghd-resolver-foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
      font-size: 11.5px;
      color: #8b949e;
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
            <button id="gitOpenEditorBtn" class="git-btn" title="Open repo in external editor">🛠️ Editor</button>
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
            <div id="gitCommitSelectionBar" class="git-commit-selection-bar">
              <span id="gitCommitSelectionLabel">0 commits selected</span>
              <div style="display:flex;gap:5px">
                <button id="gitSelectionCherryPickBtn" class="git-btn git-btn-primary git-btn-sm">🍒 Cherry-pick…</button>
                <button id="gitSelectionClearBtn" class="git-btn git-btn-sm" title="Clear selection">✕</button>
              </div>
            </div>
            <div class="git-list-scroll git-commits-list" id="gitCommitsList"></div>
          </div>
          <div class="git-diff-pane">
            <div id="gitHistoryDiffHead" class="git-diff-head">Select a commit to view diff (Shift+Click to select multiple)</div>
            <div id="gitHistoryDiffBody" class="git-diff-body"><div class="git-empty">Click any commit on the left to inspect its changes, Shift+Click to select multiple commits, or click 🍒 to cherry-pick.</div></div>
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

    <!-- GitHub Desktop-style Cherry-pick Target Branch Popup -->
    <div id="gitCherryPickModal" class="ghd-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="gitCpModalTitle">
      <div class="ghd-dialog">
        <div class="ghd-dialog-header">
          <div id="gitCpModalTitle" class="ghd-dialog-title">🍒 Cherry-pick commit</div>
          <button id="gitCpModalCloseBtn" class="ghd-dialog-close" title="Close">✕</button>
        </div>
        <div class="ghd-dialog-body">
          <div id="gitCpCommitPreview" class="ghd-commit-preview"></div>
          <div class="ghd-filter-wrap">
            <span class="ghd-filter-icon">🔍</span>
            <input id="gitCpBranchFilter" class="ghd-filter-input" type="text" placeholder="Filter branches" autocomplete="off" />
          </div>
          <div id="gitCpBranchList" class="ghd-branch-list"></div>
          <div id="gitCpCallout" class="ghd-callout">Select a target branch to copy the selected commit(s) to.</div>
        </div>
        <div class="ghd-dialog-footer">
          <div class="ghd-footer-right">
            <button id="gitCpCancelBtn" class="ghd-btn">Cancel</button>
            <button id="gitCpConfirmBtn" class="ghd-btn ghd-btn-primary" disabled>Copy commit</button>
          </div>
        </div>
      </div>
    </div>

    <!-- GitHub Desktop-style Conflict Resolution Popup -->
    <div id="gitConflictModal" class="ghd-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="gitConflictModalTitle">
      <div class="ghd-dialog wide">
        <div class="ghd-dialog-header">
          <div id="gitConflictModalTitle" class="ghd-dialog-title">⚠️ Resolve conflicts before cherry-picking</div>
          <button id="gitConflictModalCloseBtn" class="ghd-dialog-close" title="Close">✕</button>
        </div>
        <div class="ghd-dialog-body">
          <div id="gitConflictIntro" style="font-size:12.5px;color:#8b949e">
            Open the conflicted files in VS Code or resolve them inline below, then continue.
          </div>
          <div id="gitConflictSummaryBar" class="ghd-conflict-summary unresolved">
            <span id="gitConflictSummaryText">Checking conflicts...</span>
            <button id="gitConflictRecheckBtn" class="ghd-btn ghd-btn-sm">↻ Re-check</button>
          </div>
          <div id="gitConflictFilesList" class="ghd-conflict-list"></div>
          <div id="gitInlineResolver" class="ghd-inline-resolver">
            <div class="ghd-resolver-head">
              <strong id="gitResolverFileName" style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px"></strong>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <button id="gitResolverUseOursBtn" class="ghd-btn ghd-btn-sm">Use Current (Ours)</button>
                <button id="gitResolverUseTheirsBtn" class="ghd-btn ghd-btn-sm">Use Incoming (Theirs)</button>
                <button id="gitResolverCloseBtn" class="ghd-btn ghd-btn-sm">Hide editor</button>
              </div>
            </div>
            <div id="gitResolverHunks" class="ghd-hunks-list"></div>
            <textarea id="gitResolverTextarea" class="ghd-resolver-textarea" spellcheck="false"></textarea>
            <div class="ghd-resolver-foot">
              <span id="gitResolverMarkerStatus">0 conflict markers remaining</span>
              <button id="gitResolverSaveBtn" class="ghd-btn ghd-btn-success ghd-btn-sm">✓ Save &amp; Mark Resolved</button>
            </div>
          </div>
        </div>
        <div class="ghd-dialog-footer">
          <button id="gitConflictAbortBtn" class="ghd-btn ghd-btn-danger">Abort Cherry-pick</button>
          <div class="ghd-footer-right">
            <button id="gitConflictCloseFooterBtn" class="ghd-btn">Close</button>
            <button id="gitConflictContinueBtn" class="ghd-btn ghd-btn-success" disabled>Continue Cherry-pick</button>
          </div>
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
      commits: [],
      selectedFile: null,
      selectedCommitSha: null,
      selectedCommitShas: [],
      commitSelectionAnchor: -1,
      selectedStashRef: null,
      cpModal: {
        open: false,
        commits: [],
        sourceBranch: '',
        targetBranch: '',
        filter: '',
      },
      conflictModal: {
        open: false,
        operation: 'cherry-pick',
        trackedFiles: [],
        activeConflicts: {},
        editingFile: null,
        editingContent: '',
      },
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
      openEditorBtn: document.getElementById('gitOpenEditorBtn'),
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
      commitSelectionBar: document.getElementById('gitCommitSelectionBar'),
      commitSelectionLabel: document.getElementById('gitCommitSelectionLabel'),
      selectionCherryPickBtn: document.getElementById('gitSelectionCherryPickBtn'),
      selectionClearBtn: document.getElementById('gitSelectionClearBtn'),
      commitsList: document.getElementById('gitCommitsList'),
      historyDiffHead: document.getElementById('gitHistoryDiffHead'),
      historyDiffBody: document.getElementById('gitHistoryDiffBody'),
      stashMessage: document.getElementById('gitStashMessage'),
      stashUntracked: document.getElementById('gitStashUntracked'),
      stashPushBtn: document.getElementById('gitStashPushBtn'),
      stashesList: document.getElementById('gitStashesList'),
      stashDiffHead: document.getElementById('gitStashDiffHead'),
      stashDiffBody: document.getElementById('gitStashDiffBody'),
      // Cherry-pick popup elements
      cpModal: document.getElementById('gitCherryPickModal'),
      cpModalTitle: document.getElementById('gitCpModalTitle'),
      cpModalCloseBtn: document.getElementById('gitCpModalCloseBtn'),
      cpCommitPreview: document.getElementById('gitCpCommitPreview'),
      cpBranchFilter: document.getElementById('gitCpBranchFilter'),
      cpBranchList: document.getElementById('gitCpBranchList'),
      cpCallout: document.getElementById('gitCpCallout'),
      cpCancelBtn: document.getElementById('gitCpCancelBtn'),
      cpConfirmBtn: document.getElementById('gitCpConfirmBtn'),
      // Conflict popup elements
      conflictModal: document.getElementById('gitConflictModal'),
      conflictModalTitle: document.getElementById('gitConflictModalTitle'),
      conflictModalCloseBtn: document.getElementById('gitConflictModalCloseBtn'),
      conflictIntro: document.getElementById('gitConflictIntro'),
      conflictSummaryBar: document.getElementById('gitConflictSummaryBar'),
      conflictSummaryText: document.getElementById('gitConflictSummaryText'),
      conflictRecheckBtn: document.getElementById('gitConflictRecheckBtn'),
      conflictFilesList: document.getElementById('gitConflictFilesList'),
      inlineResolver: document.getElementById('gitInlineResolver'),
      resolverFileName: document.getElementById('gitResolverFileName'),
      resolverUseOursBtn: document.getElementById('gitResolverUseOursBtn'),
      resolverUseTheirsBtn: document.getElementById('gitResolverUseTheirsBtn'),
      resolverCloseBtn: document.getElementById('gitResolverCloseBtn'),
      resolverHunks: document.getElementById('gitResolverHunks'),
      resolverTextarea: document.getElementById('gitResolverTextarea'),
      resolverMarkerStatus: document.getElementById('gitResolverMarkerStatus'),
      resolverSaveBtn: document.getElementById('gitResolverSaveBtn'),
      conflictAbortBtn: document.getElementById('gitConflictAbortBtn'),
      conflictCloseFooterBtn: document.getElementById('gitConflictCloseFooterBtn'),
      conflictContinueBtn: document.getElementById('gitConflictContinueBtn'),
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
        const err = new Error(data.error || res.statusText || 'Git request failed');
        err.status = res.status;
        err.data = data;
        throw err;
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
      const conflictCount = (status && status.conflicts ? status.conflicts.length : 0);
      if (!ip.rebase && !ip.cherryPick && !ip.merge) {
        gitEl.inProgressBar.classList.remove('visible');
        gitEl.inProgressBar.innerHTML = '';
        return;
      }
      gitEl.inProgressBar.classList.add('visible');
      const resolveBtnHtml = '<button id="gitOpenConflictPopupBtn" class="git-btn git-btn-primary git-btn-sm">⚠️ Resolve Conflicts' + (conflictCount ? ' (' + conflictCount + ')' : '') + '…</button>';
      if (ip.rebase) {
        gitEl.inProgressBar.innerHTML =
          '<div>⚠️ <strong>Rebase in progress</strong> — resolve any conflicts, then continue or abort.</div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
            resolveBtnHtml +
            '<button id="gitRebaseContBtn" class="git-btn git-btn-success git-btn-sm">Continue Rebase</button>' +
            '<button id="gitRebaseSkipBtn" class="git-btn git-btn-sm">Skip</button>' +
            '<button id="gitRebaseAbortBtn" class="git-btn git-btn-danger git-btn-sm">Abort Rebase</button>' +
          '</div>';
        document.getElementById('gitOpenConflictPopupBtn').onclick = () => openConflictModal('rebase');
        document.getElementById('gitRebaseContBtn').onclick = () => runRebaseAction('continue');
        document.getElementById('gitRebaseSkipBtn').onclick = () => runRebaseAction('skip');
        document.getElementById('gitRebaseAbortBtn').onclick = () => runRebaseAction('abort');
      } else if (ip.cherryPick) {
        gitEl.inProgressBar.innerHTML =
          '<div>⚠️ <strong>Cherry-pick in progress</strong> — resolve any conflicts, then continue or abort.</div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
            resolveBtnHtml +
            '<button id="gitCpContBtn" class="git-btn git-btn-success git-btn-sm">Continue Cherry-pick</button>' +
            '<button id="gitCpAbortBtn" class="git-btn git-btn-danger git-btn-sm">Abort Cherry-pick</button>' +
          '</div>';
        document.getElementById('gitOpenConflictPopupBtn').onclick = () => openConflictModal('cherry-pick');
        document.getElementById('gitCpContBtn').onclick = () => runCherryPickAction({ action: 'continue' });
        document.getElementById('gitCpAbortBtn').onclick = () => runCherryPickAction({ action: 'abort' });
      } else if (ip.merge) {
        gitEl.inProgressBar.innerHTML =
          '<div>⚠️ <strong>Merge in progress</strong> — resolve conflicts before committing.</div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap">' + resolveBtnHtml + '</div>';
        document.getElementById('gitOpenConflictPopupBtn').onclick = () => openConflictModal('merge');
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
          if (title === 'Conflicts') {
            const fixBtn = document.createElement('button');
            fixBtn.className = 'git-btn git-btn-primary git-btn-sm';
            fixBtn.textContent = 'Resolve';
            fixBtn.title = 'Open conflict resolution popup for this file';
            fixBtn.onclick = (e) => {
              e.stopPropagation();
              openConflictModal(null, item.path);
            };
            btns.appendChild(fixBtn);
          }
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
        appendSection('Conflicts', conflicts, false, 'Resolve Popup…', () => openConflictModal());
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

    function getSelectedCommitsChronological() {
      const selectedSet = new Set(gitState.selectedCommitShas);
      // gitState.commits is newest-first; cherry-pick must apply oldest-first
      return gitState.commits.filter((c) => selectedSet.has(c.sha)).reverse();
    }

    function updateCommitSelectionBar() {
      const count = gitState.selectedCommitShas.length;
      if (count > 0) {
        gitEl.commitSelectionBar.classList.add('visible');
        gitEl.commitSelectionLabel.textContent = count === 1 ? '1 commit selected' : count + ' commits selected';
        gitEl.selectionCherryPickBtn.textContent = count === 1 ? '🍒 Cherry-pick…' : '🍒 Cherry-pick ' + count + '…';
      } else {
        gitEl.commitSelectionBar.classList.remove('visible');
      }
    }

    function renderCommitRows() {
      const commits = gitState.commits || [];
      const selectedSet = new Set(gitState.selectedCommitShas);
      gitEl.commitsList.innerHTML = '';
      if (!commits.length) {
        gitEl.commitsList.innerHTML = '<div class="git-empty">No commits found.</div>';
        updateCommitSelectionBar();
        return;
      }

      commits.forEach((c, idx) => {
        const row = document.createElement('div');
        const isSelected = selectedSet.has(c.sha);
        row.className = 'git-item' + (isSelected ? ' selected' : '') + (gitState.selectedCommitSha === c.sha ? ' active' : '');
        row.style.flexDirection = 'column';
        row.style.alignItems = 'stretch';
        row.innerHTML =
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px">' +
            '<span class="git-item-name" style="font-weight:600"></span>' +
            '<button class="git-btn git-btn-sm cp-btn" title="Cherry-pick onto target branch…">🍒</button>' +
          '</div>' +
          '<div style="display:flex;justify-content:space-between;font-size:11px;color:var(--muted)">' +
            '<span>' + escapeHtml(c.shortSha) + ' · ' + escapeHtml(c.author) + '</span>' +
            '<span>' + escapeHtml(c.relativeDate) + '</span>' +
          '</div>';
        row.querySelector('.git-item-name').textContent = c.subject;
        row.querySelector('.cp-btn').onclick = (e) => {
          e.stopPropagation();
          if (selectedSet.has(c.sha) && gitState.selectedCommitShas.length > 1) {
            openCherryPickModal(getSelectedCommitsChronological());
          } else {
            gitState.selectedCommitSha = c.sha;
            gitState.selectedCommitShas = [c.sha];
            gitState.commitSelectionAnchor = idx;
            renderCommitRows();
            openCherryPickModal([c]);
          }
        };
        row.onclick = (e) => handleCommitRowClick(c, idx, e);
        gitEl.commitsList.appendChild(row);
      });
      updateCommitSelectionBar();
    }

    function handleCommitRowClick(commit, idx, e) {
      if (e && e.shiftKey && gitState.commitSelectionAnchor >= 0) {
        if (window.getSelection) {
          const sel = window.getSelection();
          if (sel && sel.removeAllRanges) sel.removeAllRanges();
        }
        const start = Math.min(gitState.commitSelectionAnchor, idx);
        const end = Math.max(gitState.commitSelectionAnchor, idx);
        gitState.selectedCommitShas = gitState.commits.slice(start, end + 1).map((item) => item.sha);
        gitState.selectedCommitSha = commit.sha;
      } else if (e && (e.metaKey || e.ctrlKey)) {
        const exists = gitState.selectedCommitShas.includes(commit.sha);
        if (exists) {
          gitState.selectedCommitShas = gitState.selectedCommitShas.filter((s) => s !== commit.sha);
        } else {
          gitState.selectedCommitShas = [...gitState.selectedCommitShas, commit.sha];
        }
        gitState.commitSelectionAnchor = idx;
        gitState.selectedCommitSha = commit.sha;
      } else {
        gitState.selectedCommitShas = [commit.sha];
        gitState.commitSelectionAnchor = idx;
        gitState.selectedCommitSha = commit.sha;
      }
      renderCommitRows();
      selectCommit(commit);
    }

    async function refreshGitCommits() {
      const branch = gitEl.historyBranchSelect.value || '';
      const data = await gitApiGet('/api/git/commits', { branch, limit: 50 });
      const commits = data.commits || [];
      gitState.commits = commits;
      const validSet = new Set(commits.map((c) => c.sha));
      gitState.selectedCommitShas = gitState.selectedCommitShas.filter((sha) => validSet.has(sha));
      if (!validSet.has(gitState.selectedCommitSha)) {
        gitState.selectedCommitSha = null;
        gitState.commitSelectionAnchor = -1;
      }
      renderCommitRows();
    }

    async function selectCommit(commit) {
      gitState.selectedCommitSha = commit.sha;
      const selectedCommits = getSelectedCommitsChronological();
      if (selectedCommits.length > 1) {
        gitEl.historyDiffHead.textContent = selectedCommits.length + ' commits selected — showing ' + commit.shortSha + ' (' + commit.subject + ')';
      } else {
        gitEl.historyDiffHead.textContent = commit.shortSha + ' — ' + commit.subject;
      }
      gitEl.historyDiffBody.innerHTML = '<div class="git-empty">Loading commit diff...</div>';
      try {
        const data = await gitApiGet('/api/git/commit-diff', { sha: commit.sha });
        renderUnifiedDiff(gitEl.historyDiffBody, data.diff);
        if (selectedCommits.length > 1) {
          const summary = document.createElement('div');
          summary.className = 'git-multi-summary';
          summary.innerHTML =
            '<div class="git-multi-summary-head">' +
              '<span>' + selectedCommits.length + ' commits selected (oldest → newest)</span>' +
              '<button id="gitMultiDiffCpBtn" class="git-btn git-btn-primary git-btn-sm">🍒 Cherry-pick ' + selectedCommits.length + ' commits…</button>' +
            '</div>' +
            '<div class="git-multi-summary-list">' +
              selectedCommits.map((sc) =>
                '<div class="git-multi-summary-row">' +
                  '<span class="git-multi-summary-sha">' + escapeHtml(sc.shortSha) + '</span>' +
                  '<span>' + escapeHtml(sc.subject) + '</span>' +
                '</div>'
              ).join('') +
            '</div>';
          gitEl.historyDiffBody.insertBefore(summary, gitEl.historyDiffBody.firstChild);
          const cpBtn = document.getElementById('gitMultiDiffCpBtn');
          if (cpBtn) cpBtn.onclick = () => openCherryPickModal(selectedCommits);
        }
      } catch (err) {
        gitEl.historyDiffBody.innerHTML = '<div class="git-empty" style="color:#fca5a5">' + escapeHtml(err.message) + '</div>';
      }
    }

    // ---- GitHub Desktop-style Cherry-pick Target Branch Popup ----
    function openCherryPickModal(commitsList) {
      const commits = (commitsList || []).filter(Boolean);
      if (!commits.length) return;
      const sourceBranch = gitEl.historyBranchSelect.value || (gitState.branches && gitState.branches.current) || '';
      const localBranches = (gitState.branches && gitState.branches.local) || [];

      // Pre-select the checked-out branch if it differs from sourceBranch, otherwise first eligible local branch
      let defaultTarget = '';
      const currentBranch = (gitState.branches && gitState.branches.current) || '';
      if (currentBranch && currentBranch !== sourceBranch) {
        defaultTarget = currentBranch;
      } else {
        const other = localBranches.find((b) => b.name !== sourceBranch);
        defaultTarget = other ? other.name : '';
      }

      gitState.cpModal = {
        open: true,
        commits,
        sourceBranch,
        targetBranch: defaultTarget,
        filter: '',
      };

      const n = commits.length;
      gitEl.cpModalTitle.textContent = n === 1 ? '🍒 Cherry-pick 1 commit' : '🍒 Cherry-pick ' + n + ' commits';
      gitEl.cpCommitPreview.innerHTML = commits
        .map((c) =>
          '<div class="ghd-commit-preview-row">' +
            '<span class="ghd-commit-preview-sha">' + escapeHtml(c.shortSha) + '</span>' +
            '<span class="ghd-commit-preview-subj" title="' + escapeHtml(c.subject) + '">' + escapeHtml(c.subject) + '</span>' +
          '</div>'
        )
        .join('');
      gitEl.cpBranchFilter.value = '';
      renderCherryPickBranchList();
      gitEl.cpModal.classList.add('open');
      setTimeout(() => gitEl.cpBranchFilter.focus(), 30);
    }

    function closeCherryPickModal() {
      gitState.cpModal.open = false;
      gitEl.cpModal.classList.remove('open');
    }

    function updateCherryPickModalCta() {
      const n = gitState.cpModal.commits.length;
      const target = gitState.cpModal.targetBranch;
      const source = gitState.cpModal.sourceBranch;
      const commitWord = n === 1 ? '1 commit' : n + ' commits';

      if (target) {
        gitEl.cpConfirmBtn.disabled = false;
        gitEl.cpConfirmBtn.textContent = 'Copy ' + commitWord + ' to ' + target;
        gitEl.cpCallout.innerHTML =
          '<span>🍒</span><span>Copy <strong>' + escapeHtml(commitWord) + '</strong>' +
          (source ? ' from <code>' + escapeHtml(source) + '</code>' : '') +
          ' to <code>' + escapeHtml(target) + '</code>.</span>';
      } else {
        gitEl.cpConfirmBtn.disabled = true;
        gitEl.cpConfirmBtn.textContent = 'Copy ' + commitWord;
        gitEl.cpCallout.innerHTML = '<span>ℹ️</span><span>Select a target branch to copy ' + escapeHtml(commitWord) + ' to.</span>';
      }
    }

    function renderCherryPickBranchList() {
      const localBranches = (gitState.branches && gitState.branches.local) || [];
      const query = (gitState.cpModal.filter || '').trim().toLowerCase();
      const sourceBranch = gitState.cpModal.sourceBranch;
      const filtered = localBranches.filter((b) => !query || b.name.toLowerCase().includes(query));

      gitEl.cpBranchList.innerHTML = '';
      const groupHead = document.createElement('div');
      groupHead.className = 'ghd-branch-group-label';
      groupHead.textContent = 'Local branches (' + filtered.length + ')';
      gitEl.cpBranchList.appendChild(groupHead);

      if (!filtered.length) {
        const empty = document.createElement('div');
        empty.className = 'git-empty';
        empty.textContent = 'No matching local branches.';
        gitEl.cpBranchList.appendChild(empty);
        updateCherryPickModalCta();
        return;
      }

      filtered.forEach((b) => {
        const isSameSource = Boolean(sourceBranch && b.name === sourceBranch);
        const isSelected = gitState.cpModal.targetBranch === b.name && !isSameSource;
        const row = document.createElement('div');
        row.className = 'ghd-branch-row' + (isSelected ? ' selected' : '') + (isSameSource ? ' disabled' : '');
        if (isSameSource) {
          row.title = 'Cannot cherry-pick commits onto the same source branch';
        }
        row.innerHTML =
          '<div class="ghd-branch-left">' +
            '<span>🌿</span>' +
            '<span class="ghd-branch-name"></span>' +
            (b.current ? '<span class="ghd-branch-pill">current</span>' : '') +
            (isSameSource ? '<span class="ghd-branch-pill">source</span>' : '') +
          '</div>' +
          '<span class="ghd-branch-meta"></span>';
        row.querySelector('.ghd-branch-name').textContent = b.name;
        row.querySelector('.ghd-branch-meta').textContent = (b.sha ? b.sha + ' · ' : '') + (b.subject || '');

        if (!isSameSource) {
          row.onclick = () => {
            gitState.cpModal.targetBranch = b.name;
            renderCherryPickBranchList();
          };
          row.ondblclick = () => {
            gitState.cpModal.targetBranch = b.name;
            confirmCherryPickModal();
          };
        }
        gitEl.cpBranchList.appendChild(row);
      });

      updateCherryPickModalCta();
    }

    async function confirmCherryPickModal() {
      const targetBranch = gitState.cpModal.targetBranch;
      const shas = gitState.cpModal.commits.map((c) => c.sha);
      if (!targetBranch || !shas.length) return;
      gitEl.cpConfirmBtn.disabled = true;
      gitEl.cpConfirmBtn.textContent = 'Cherry-picking...';
      closeCherryPickModal();
      await runCherryPickAction({ shas, targetBranch });
    }

    // ---- GitHub Desktop-style Conflict Resolution Popup ----
    function getConflictOpLabels(op) {
      if (op === 'rebase') {
        return {
          title: '⚠️ Resolve conflicts before rebasing',
          abort: 'Abort Rebase',
          cont: 'Continue Rebase',
        };
      }
      if (op === 'merge') {
        return {
          title: '⚠️ Resolve conflicts before merging',
          abort: 'Close',
          cont: 'All Conflicts Resolved',
        };
      }
      return {
        title: '⚠️ Resolve conflicts before cherry-picking',
        abort: 'Abort Cherry-pick',
        cont: 'Continue Cherry-pick',
      };
    }

    async function openConflictModal(preferredOp = null, focusFilePath = null) {
      gitState.conflictModal.open = true;
      gitState.conflictModal.trackedFiles = [];
      gitState.conflictModal.activeConflicts = {};
      gitState.conflictModal.editingFile = null;
      gitState.conflictModal.editingContent = '';
      gitEl.inlineResolver.classList.remove('open');
      gitEl.conflictModal.classList.add('open');
      await refreshConflictModal(preferredOp);
      if (focusFilePath) {
        await openInlineConflictResolver(focusFilePath);
      }
    }

    function closeConflictModal() {
      gitState.conflictModal.open = false;
      gitState.conflictModal.editingFile = null;
      gitEl.inlineResolver.classList.remove('open');
      gitEl.conflictModal.classList.remove('open');
    }

    async function refreshConflictModal(preferredOp = null) {
      try {
        const data = await gitApiGet('/api/git/conflicts');
        const op = data.operation || preferredOp || gitState.conflictModal.operation || 'cherry-pick';
        gitState.conflictModal.operation = op;

        const labels = getConflictOpLabels(op);
        gitEl.conflictModalTitle.textContent = labels.title;
        gitEl.conflictAbortBtn.textContent = labels.abort;
        gitEl.conflictAbortBtn.style.display = op === 'merge' ? 'none' : '';
        gitEl.conflictContinueBtn.textContent = labels.cont;

        const activeMap = {};
        (data.conflicts || []).forEach((f) => {
          activeMap[f.path] = f;
          if (!gitState.conflictModal.trackedFiles.includes(f.path)) {
            gitState.conflictModal.trackedFiles.push(f.path);
          }
        });
        gitState.conflictModal.activeConflicts = activeMap;

        const unresolvedCount = (data.conflicts || []).length;
        if (unresolvedCount > 0) {
          gitEl.conflictSummaryBar.className = 'ghd-conflict-summary unresolved';
          gitEl.conflictSummaryText.textContent =
            '⚠️ ' + unresolvedCount + (unresolvedCount === 1 ? ' conflicted file remaining' : ' conflicted files remaining');
          gitEl.conflictContinueBtn.disabled = true;
        } else {
          gitEl.conflictSummaryBar.className = 'ghd-conflict-summary resolved';
          gitEl.conflictSummaryText.textContent = '✅ All conflicts resolved — ready to continue';
          gitEl.conflictContinueBtn.disabled = false;
        }

        renderConflictFilesList();
      } catch (err) {
        showToast('Failed to inspect conflicts: ' + err.message);
      }
    }

    function renderConflictFilesList() {
      const tracked = gitState.conflictModal.trackedFiles;
      const activeMap = gitState.conflictModal.activeConflicts;
      gitEl.conflictFilesList.innerHTML = '';

      if (!tracked.length) {
        gitEl.conflictFilesList.innerHTML = '<div class="git-empty">No conflicted files detected.</div>';
        return;
      }

      tracked.forEach((filePath) => {
        const conflict = activeMap[filePath];
        const isResolved = !conflict;
        const isEditing = gitState.conflictModal.editingFile === filePath;
        const row = document.createElement('div');
        row.className = 'ghd-conflict-row' + (isEditing ? ' active' : '');

        const statusBadge = isResolved
          ? '<span class="ghd-conflict-badge ok">✓ Resolved</span>'
          : '<span class="ghd-conflict-badge warn">' +
              (conflict.binary ? 'Binary conflict' : conflict.markerCount > 0 ? conflict.markerCount + (conflict.markerCount === 1 ? ' conflict' : ' conflicts') : 'Unstaged') +
            '</span>';

        row.innerHTML =
          '<div class="ghd-conflict-file-info">' +
            '<span>' + (isResolved ? '✅' : '⚠️') + '</span>' +
            '<span class="ghd-conflict-path"></span>' +
            statusBadge +
          '</div>' +
          '<div class="ghd-conflict-actions"></div>';

        const pathEl = row.querySelector('.ghd-conflict-path');
        pathEl.textContent = filePath;
        pathEl.title = filePath;

        const actions = row.querySelector('.ghd-conflict-actions');
        if (!isResolved) {
          const vsBtn = document.createElement('button');
          vsBtn.className = 'ghd-btn ghd-btn-sm';
          vsBtn.textContent = '💻 VS Code';
          vsBtn.title = 'Open repository in VS Code';
          vsBtn.onclick = () => openInVsCode(gitState.repoRelativePath, gitState.repoRoot);
          actions.appendChild(vsBtn);

          if (state.externalEditor) {
            const editorBtn = document.createElement('button');
            editorBtn.className = 'ghd-btn ghd-btn-sm';
            editorBtn.textContent = '🛠️ ' + getExternalEditorLabel(state.externalEditor);
            editorBtn.title = 'Open repository in ' + state.externalEditor;
            editorBtn.onclick = () => openInExternalEditor(gitState.repoRelativePath, gitState.repoRoot);
            actions.appendChild(editorBtn);
          }

          if (!conflict.binary && !conflict.missing) {
            const resolveBtn = document.createElement('button');
            resolveBtn.className = 'ghd-btn ghd-btn-primary ghd-btn-sm';
            resolveBtn.textContent = isEditing ? 'Editing…' : 'Resolve';
            resolveBtn.onclick = () => openInlineConflictResolver(filePath);
            actions.appendChild(resolveBtn);
          }

          if (conflict.markerCount === 0) {
            const markBtn = document.createElement('button');
            markBtn.className = 'ghd-btn ghd-btn-success ghd-btn-sm';
            markBtn.textContent = '✓ Mark Resolved';
            markBtn.onclick = () => resolveConflictStrategy(filePath, 'mark-resolved');
            actions.appendChild(markBtn);
          }
        }

        gitEl.conflictFilesList.appendChild(row);
      });
    }

    function parseConflictHunks(text) {
      const regex = /^<{7}[^\\r\\n]*\\r?\\n([\\s\\S]*?)^={7}\\r?\\n([\\s\\S]*?)^>{7}[^\\r\\n]*(?:\\r?\\n|$)/gm;
      const hunks = [];
      let match;
      while ((match = regex.exec(text)) !== null) {
        hunks.push({
          start: match.index,
          end: match.index + match[0].length,
          ours: match[1],
          theirs: match[2],
        });
      }
      return hunks;
    }

    function renderConflictHunks(text) {
      const hunks = parseConflictHunks(text);
      gitEl.resolverHunks.innerHTML = '';
      gitEl.resolverMarkerStatus.textContent =
        hunks.length === 0
          ? '✅ 0 conflict markers remaining'
          : '⚠️ ' + hunks.length + (hunks.length === 1 ? ' conflict block remaining' : ' conflict blocks remaining');

      hunks.forEach((hunk, i) => {
        const card = document.createElement('div');
        card.className = 'ghd-hunk-card';
        card.innerHTML =
          '<div class="ghd-hunk-bar">' +
            '<strong>Conflict #' + (i + 1) + '</strong>' +
            '<div style="display:flex;gap:5px;flex-wrap:wrap">' +
              '<button class="ghd-btn ghd-btn-sm accept-ours">Accept Current</button>' +
              '<button class="ghd-btn ghd-btn-sm accept-theirs">Accept Incoming</button>' +
              '<button class="ghd-btn ghd-btn-sm accept-both">Accept Both</button>' +
            '</div>' +
          '</div>' +
          '<div class="ghd-hunk-ours"></div>' +
          '<div class="ghd-hunk-theirs"></div>';
        card.querySelector('.ghd-hunk-ours').textContent = hunk.ours || '(empty — current)';
        card.querySelector('.ghd-hunk-theirs').textContent = hunk.theirs || '(empty — incoming)';
        card.querySelector('.accept-ours').onclick = () => applyHunkChoice(hunk, hunk.ours);
        card.querySelector('.accept-theirs').onclick = () => applyHunkChoice(hunk, hunk.theirs);
        card.querySelector('.accept-both').onclick = () => applyHunkChoice(hunk, hunk.ours + hunk.theirs);
        gitEl.resolverHunks.appendChild(card);
      });
    }

    function applyHunkChoice(hunk, replacement) {
      const current = gitEl.resolverTextarea.value;
      const updated = current.slice(0, hunk.start) + replacement + current.slice(hunk.end);
      gitEl.resolverTextarea.value = updated;
      gitState.conflictModal.editingContent = updated;
      renderConflictHunks(updated);
    }

    async function openInlineConflictResolver(filePath) {
      try {
        const data = await gitApiGet('/api/git/conflict-file', { file: filePath });
        gitState.conflictModal.editingFile = filePath;
        gitState.conflictModal.editingContent = data.content || '';
        gitEl.resolverFileName.textContent = filePath;
        gitEl.resolverTextarea.value = gitState.conflictModal.editingContent;
        renderConflictHunks(gitState.conflictModal.editingContent);
        gitEl.inlineResolver.classList.add('open');
        renderConflictFilesList();
      } catch (err) {
        showToast('Cannot open inline resolver: ' + err.message);
      }
    }

    async function resolveConflictStrategy(filePath, strategy, content = '') {
      try {
        await gitApiPost('/api/git/conflict-resolve', { filePath, strategy, content });
        if (gitState.conflictModal.editingFile === filePath) {
          gitState.conflictModal.editingFile = null;
          gitEl.inlineResolver.classList.remove('open');
        }
        await refreshGitStatus();
        await refreshConflictModal();
        showToast('Resolved ' + filePath);
      } catch (err) {
        showToast('Resolve failed: ' + err.message);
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
        const res = await gitApiPost('/api/git/cherry-pick', payload);
        if (gitState.conflictModal.open) {
          closeConflictModal();
        }
        gitState.selectedCommitShas = [];
        gitState.commitSelectionAnchor = -1;
        await refreshAllGit();
        if (payload.action === 'abort') {
          showToast('Cherry-pick aborted');
        } else if (res && res.targetBranch) {
          const n = res.count || 1;
          showToast('Copied ' + n + (n === 1 ? ' commit' : ' commits') + ' to ' + res.targetBranch);
        } else {
          showToast('Cherry-pick completed');
        }
      } catch (err) {
        await refreshGitStatus();
        const hasConflicts =
          (err.data && err.data.hasConflicts) ||
          (gitState.status && ((gitState.status.conflicts && gitState.status.conflicts.length > 0) || (gitState.status.inProgress && gitState.status.inProgress.cherryPick)));
        if (hasConflicts) {
          showToast('Cherry-pick hit conflicts — resolve them in the popup');
          if (gitState.conflictModal.open) {
            gitState.conflictModal.trackedFiles = [];
            gitState.conflictModal.editingFile = null;
            gitEl.inlineResolver.classList.remove('open');
            await refreshConflictModal('cherry-pick');
          } else {
            await openConflictModal('cherry-pick');
          }
        } else {
          showToast('Cherry-pick issue: ' + err.message);
        }
      }
    }

    async function runRebaseAction(action, targetBranch = '') {
      try {
        await gitApiPost('/api/git/rebase', { action, targetBranch });
        gitEl.rebasePanel.classList.remove('visible');
        if (gitState.conflictModal.open) {
          closeConflictModal();
        }
        await refreshAllGit();
        showToast('Rebase ' + action + ' completed');
      } catch (err) {
        await refreshGitStatus();
        const hasConflicts =
          (err.data && err.data.hasConflicts) ||
          (gitState.status && ((gitState.status.conflicts && gitState.status.conflicts.length > 0) || (gitState.status.inProgress && gitState.status.inProgress.rebase)));
        if (hasConflicts) {
          showToast('Rebase hit conflicts — resolve them in the popup');
          if (gitState.conflictModal.open) {
            gitState.conflictModal.trackedFiles = [];
            gitState.conflictModal.editingFile = null;
            gitEl.inlineResolver.classList.remove('open');
            await refreshConflictModal('rebase');
          } else {
            await openConflictModal('rebase');
          }
        } else {
          showToast('Rebase issue: ' + err.message);
        }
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
      if (typeof saveSessionState === 'function') saveSessionState();
    }

    async function loadGitStudio(relativePath) {
      const targetPath = relativePath || '';
      const sameRepo = gitState.repoRelativePath === targetPath && gitState.status;
      gitState.repoRelativePath = targetPath;
      if (!sameRepo) {
        gitState.selectedFile = null;
        gitState.selectedCommitSha = null;
        gitState.selectedCommitShas = [];
        gitState.commitSelectionAnchor = -1;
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
    gitEl.openEditorBtn.onclick = () => openInExternalEditor(gitState.repoRelativePath, gitState.repoRoot);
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

    // Multi-commit selection bar events
    gitEl.selectionCherryPickBtn.onclick = () => {
      const selected = getSelectedCommitsChronological();
      if (selected.length) openCherryPickModal(selected);
    };
    gitEl.selectionClearBtn.onclick = () => {
      gitState.selectedCommitShas = [];
      gitState.commitSelectionAnchor = -1;
      renderCommitRows();
    };

    // Cherry-pick popup events
    gitEl.cpModalCloseBtn.onclick = closeCherryPickModal;
    gitEl.cpCancelBtn.onclick = closeCherryPickModal;
    gitEl.cpModal.onclick = (e) => {
      if (e.target === gitEl.cpModal) closeCherryPickModal();
    };
    gitEl.cpBranchFilter.oninput = () => {
      gitState.cpModal.filter = gitEl.cpBranchFilter.value;
      renderCherryPickBranchList();
    };
    gitEl.cpBranchFilter.onkeydown = (e) => {
      if (e.key === 'Enter' && gitState.cpModal.targetBranch) {
        e.preventDefault();
        confirmCherryPickModal();
      }
    };
    gitEl.cpConfirmBtn.onclick = confirmCherryPickModal;

    // Conflict resolution popup events
    gitEl.conflictModalCloseBtn.onclick = closeConflictModal;
    gitEl.conflictCloseFooterBtn.onclick = closeConflictModal;
    gitEl.conflictModal.onclick = (e) => {
      if (e.target === gitEl.conflictModal) closeConflictModal();
    };
    gitEl.conflictRecheckBtn.onclick = async () => {
      await refreshGitStatus();
      await refreshConflictModal();
    };
    gitEl.resolverCloseBtn.onclick = () => {
      gitState.conflictModal.editingFile = null;
      gitEl.inlineResolver.classList.remove('open');
      renderConflictFilesList();
    };
    gitEl.resolverTextarea.oninput = () => {
      gitState.conflictModal.editingContent = gitEl.resolverTextarea.value;
      renderConflictHunks(gitEl.resolverTextarea.value);
    };
    gitEl.resolverUseOursBtn.onclick = () => {
      if (gitState.conflictModal.editingFile) {
        resolveConflictStrategy(gitState.conflictModal.editingFile, 'ours');
      }
    };
    gitEl.resolverUseTheirsBtn.onclick = () => {
      if (gitState.conflictModal.editingFile) {
        resolveConflictStrategy(gitState.conflictModal.editingFile, 'theirs');
      }
    };
    gitEl.resolverSaveBtn.onclick = () => {
      if (gitState.conflictModal.editingFile) {
        resolveConflictStrategy(
          gitState.conflictModal.editingFile,
          'content',
          gitEl.resolverTextarea.value
        );
      }
    };
    gitEl.conflictAbortBtn.onclick = async () => {
      const op = gitState.conflictModal.operation;
      if (op === 'rebase') {
        await runRebaseAction('abort');
      } else if (op === 'cherry-pick') {
        await runCherryPickAction({ action: 'abort' });
      } else {
        closeConflictModal();
      }
    };
    gitEl.conflictContinueBtn.onclick = async () => {
      const op = gitState.conflictModal.operation;
      if (op === 'rebase') {
        await runRebaseAction('continue');
      } else if (op === 'cherry-pick') {
        await runCherryPickAction({ action: 'continue' });
      } else {
        closeConflictModal();
      }
    };

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (gitState.cpModal.open) closeCherryPickModal();
        else if (gitState.conflictModal.open) closeConflictModal();
      }
    });
  `;
}

module.exports = {
  renderGitStyles,
  renderGitStudioHtml,
  renderGitClientScript,
};
