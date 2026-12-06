const { renderViewerStyles, renderViewerClientScript } = require('./viewerUtils');
const { renderEditorStyles, renderEditorClientScript } = require('./editorUtils');
const { renderGitStyles, renderGitStudioHtml, renderGitClientScript } = require('./gitUi');
const { BUILTIN_WALLPAPERS, renderWin11IconHelpers } = require('./win11Assets');

/**
 * Render CSS styles for the Windows 11 Desktop & File Explorer UI.
 */
function renderStyles() {
  return `
    :root {
      --bg: #1c1c1e;
      --mica: rgba(32, 32, 36, 0.86);
      --mica-solid: #202024;
      --mica-alt: rgba(43, 43, 48, 0.92);
      --panel: #27272c;
      --panel-2: #1f1f24;
      --border: rgba(255, 255, 255, 0.11);
      --border-strong: rgba(255, 255, 255, 0.18);
      --text: #f3f4f6;
      --muted: #a1a1aa;
      --accent: #60cdff;
      --accent-hover: #7dd3fc;
      --win-blue: #0078d4;
      --danger: #f87171;
      --success: #34d399;
      --radius: 8px;
    }
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      overflow: hidden;
      font-family: "Segoe UI Variable", "Segoe UI", -apple-system, BlinkMacSystemFont, Roboto, sans-serif;
      color: var(--text);
      background: #071530;
      user-select: none;
    }

    /* Windows 11 Desktop */
    .desktop-screen {
      position: fixed;
      inset: 0;
      bottom: 48px;
      background-size: cover;
      background-position: center;
      background-repeat: no-repeat;
      transition: background-image 0.35s ease;
      overflow: hidden;
    }
    .desktop-icons {
      position: absolute;
      top: 14px;
      left: 14px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      z-index: 2;
    }
    .desktop-icon {
      width: 82px;
      padding: 8px 6px;
      border-radius: 6px;
      border: 1px solid transparent;
      background: transparent;
      color: #fff;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 5px;
      cursor: pointer;
      text-align: center;
      text-shadow: 0 1px 4px rgba(0, 0, 0, 0.85);
      transition: background 0.15s, border-color 0.15s;
    }
    .desktop-icon:hover {
      background: rgba(255, 255, 255, 0.12);
      border-color: rgba(255, 255, 255, 0.18);
    }
    .desktop-icon.selected {
      background: rgba(96, 205, 255, 0.22);
      border-color: rgba(96, 205, 255, 0.45);
    }
    .desktop-icon-svg {
      width: 38px;
      height: 38px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .desktop-icon-svg svg { width: 38px; height: 38px; filter: drop-shadow(0 2px 5px rgba(0,0,0,0.45)); }
    .desktop-icon-label {
      font-size: 11.5px;
      line-height: 1.25;
      word-break: break-word;
    }

    /* Windows 11 File Explorer Window */
    .explorer-window {
      position: absolute;
      top: 22px;
      left: 110px;
      width: min(1180px, calc(100vw - 134px));
      height: calc(100vh - 92px);
      min-width: 560px;
      min-height: 380px;
      background: var(--mica);
      backdrop-filter: blur(28px) saturate(145%);
      -webkit-backdrop-filter: blur(28px) saturate(145%);
      border: 1px solid var(--border-strong);
      border-radius: 12px;
      box-shadow: 0 24px 64px rgba(0, 0, 0, 0.62);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      z-index: 10;
      transition: opacity 0.16s ease, transform 0.16s ease;
    }
    .explorer-window.maximized {
      top: 0 !important;
      left: 0 !important;
      width: 100vw !important;
      height: calc(100vh - 48px) !important;
      border-radius: 0;
      border-left: none;
      border-right: none;
      border-top: none;
    }
    .explorer-window.minimized {
      opacity: 0;
      pointer-events: none;
      transform: translateY(24px) scale(0.96);
    }
    .explorer-window.closed {
      display: none;
    }

    /* Titlebar & Tabs (Win11 Explorer style) */
    .win-titlebar {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      height: 42px;
      padding: 6px 0 0 10px;
      background: rgba(20, 20, 24, 0.72);
      gap: 8px;
      cursor: default;
    }
    .win-tabs-area {
      display: flex;
      align-items: flex-end;
      gap: 4px;
      flex: 1;
      min-width: 0;
      overflow-x: auto;
      scrollbar-width: none;
    }
    .win-tabs-area::-webkit-scrollbar { display: none; }
    .win-app-badge {
      display: flex;
      align-items: center;
      padding: 0 6px 8px 2px;
      flex-shrink: 0;
    }
    .win-tab {
      display: flex;
      align-items: center;
      gap: 8px;
      height: 34px;
      min-width: 120px;
      max-width: 210px;
      padding: 0 10px;
      border-radius: 8px 8px 0 0;
      background: transparent;
      color: var(--muted);
      font-size: 12.5px;
      cursor: pointer;
      border: 1px solid transparent;
      border-bottom: none;
      transition: background 0.12s, color 0.12s;
      flex-shrink: 0;
    }
    .win-tab:hover {
      background: rgba(255, 255, 255, 0.06);
      color: var(--text);
    }
    .win-tab.active {
      background: var(--mica-alt);
      color: var(--text);
      border-color: var(--border);
      font-weight: 500;
    }
    .win-tab-title {
      flex: 1;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .win-tab-close {
      width: 18px;
      height: 18px;
      border-radius: 4px;
      border: none;
      background: transparent;
      color: var(--muted);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 12px;
      padding: 0;
      cursor: pointer;
    }
    .win-tab-close:hover {
      background: rgba(255, 255, 255, 0.14);
      color: #fff;
    }
    .win-new-tab-btn {
      width: 28px;
      height: 28px;
      margin-bottom: 4px;
      border-radius: 6px;
      border: none;
      background: transparent;
      color: var(--text);
      font-size: 16px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      flex-shrink: 0;
    }
    .win-new-tab-btn:hover { background: rgba(255, 255, 255, 0.1); }

    .win-controls {
      display: flex;
      align-items: center;
      height: 100%;
      padding-bottom: 6px;
      flex-shrink: 0;
    }
    .win-ctrl-btn {
      width: 44px;
      height: 36px;
      border: none;
      border-radius: 0;
      background: transparent;
      color: var(--text);
      font-size: 13px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }
    .win-ctrl-btn:hover { background: rgba(255, 255, 255, 0.09); }
    .win-ctrl-btn.close:hover { background: #c42b1c; color: #fff; }

    /* Navigation & Address Bar */
    .nav-bar {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 12px;
      background: var(--mica-alt);
      border-bottom: 1px solid var(--border);
    }
    .nav-buttons {
      display: flex;
      align-items: center;
      gap: 2px;
      flex-shrink: 0;
    }
    .icon-btn {
      width: 30px;
      height: 30px;
      padding: 0;
      border: 1px solid transparent;
      border-radius: 6px;
      background: transparent;
      color: var(--text);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      font-size: 14px;
      transition: background 0.12s;
    }
    .icon-btn:hover:not(:disabled) { background: rgba(255, 255, 255, 0.08); }
    .icon-btn:disabled { opacity: 0.35; cursor: default; }

    .address-bar {
      flex: 1;
      min-width: 0;
      height: 32px;
      background: rgba(20, 20, 24, 0.7);
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 0 10px;
      display: flex;
      align-items: center;
      gap: 6px;
      overflow: hidden;
    }
    .address-bar:focus-within { border-color: var(--accent); }
    .breadcrumbs {
      display: flex;
      align-items: center;
      gap: 2px;
      overflow-x: auto;
      scrollbar-width: none;
      flex: 1;
      font-size: 12.5px;
    }
    .breadcrumbs::-webkit-scrollbar { display: none; }
    .crumb {
      background: transparent;
      border: none;
      border-radius: 4px;
      padding: 3px 7px;
      color: var(--text);
      font-size: 12.5px;
      cursor: pointer;
      white-space: nowrap;
    }
    .crumb:hover { background: rgba(255, 255, 255, 0.09); }
    .crumb-sep {
      color: var(--muted);
      font-size: 12px;
      padding: 0 1px;
    }

    .search-box {
      width: 220px;
      height: 32px;
      background: rgba(20, 20, 24, 0.7);
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 0 10px;
      display: flex;
      align-items: center;
      gap: 6px;
      flex-shrink: 0;
    }
    .search-box:focus-within { border-color: var(--accent); }
    .search-box input {
      border: none;
      background: transparent;
      color: var(--text);
      font-size: 12.5px;
      width: 100%;
      outline: none;
    }

    /* Command Bar */
    .command-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 6px 12px;
      background: rgba(34, 34, 38, 0.88);
      border-bottom: 1px solid var(--border);
      flex-wrap: wrap;
    }
    .cmd-group {
      display: flex;
      align-items: center;
      gap: 4px;
      flex-wrap: wrap;
    }
    .cmd-divider {
      width: 1px;
      height: 20px;
      background: var(--border);
      margin: 0 4px;
    }
    button, .cmd-btn {
      background: rgba(255, 255, 255, 0.05);
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 5px 10px;
      font-size: 12.5px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: background 0.12s, border-color 0.12s;
      font-family: inherit;
    }
    button:hover, .cmd-btn:hover {
      background: rgba(255, 255, 255, 0.11);
      border-color: var(--border-strong);
    }
    button.primary {
      background: var(--win-blue);
      color: #fff;
      border-color: #1886e3;
      font-weight: 500;
    }
    button.primary:hover { background: #1084e0; }
    .cmd-bar-flat {
      background: transparent;
      border-color: transparent;
    }
    .cmd-bar-flat:hover {
      background: rgba(255, 255, 255, 0.08);
      border-color: transparent;
    }
    .command-bar select {
      background: rgba(20, 20, 24, 0.75);
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 5px 8px;
      font-size: 12.5px;
      font-family: inherit;
    }

    /* Explorer Main Layout */
    .layout {
      flex: 1;
      display: flex;
      min-height: 0;
      background: rgba(25, 25, 28, 0.72);
    }
    aside {
      width: 225px;
      background: rgba(28, 28, 32, 0.65);
      border-right: 1px solid var(--border);
      padding: 10px 8px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 14px;
      flex-shrink: 0;
    }
    .aside-title {
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.04em;
      color: var(--muted);
      padding: 0 8px 4px;
    }
    .root-list {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .root-item {
      display: flex;
      align-items: center;
      gap: 9px;
      width: 100%;
      text-align: left;
      padding: 7px 10px;
      border: 1px solid transparent;
      border-radius: 6px;
      background: transparent;
      font-size: 13px;
    }
    .root-item.active, .root-item:hover {
      background: rgba(255, 255, 255, 0.08);
      border-color: transparent;
    }
    .root-item.active {
      background: rgba(96, 205, 255, 0.14);
    }
    .aside-server-card {
      margin-top: auto;
      padding: 10px;
      border-radius: 8px;
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid var(--border);
      font-size: 11.5px;
      color: var(--muted);
      line-height: 1.45;
    }

    main {
      flex: 1;
      display: flex;
      flex-direction: column;
      min-width: 0;
      background: rgba(25, 25, 28, 0.55);
    }
    .content {
      flex: 1;
      overflow-y: auto;
      padding: 8px 14px;
      user-select: text;
    }

    /* Windows 11 Details View */
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
    }
    th {
      text-align: left;
      padding: 7px 10px;
      color: var(--muted);
      border-bottom: 1px solid var(--border);
      font-weight: 500;
      font-size: 12px;
      position: sticky;
      top: 0;
      background: rgba(27, 27, 30, 0.96);
      z-index: 1;
    }
    td {
      padding: 6px 10px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.04);
      vertical-align: middle;
    }
    tr:hover td { background: rgba(255, 255, 255, 0.06); }
    .name-cell {
      display: flex;
      align-items: center;
      gap: 9px;
      cursor: pointer;
    }
    .name-cell:hover .file-name { color: var(--accent); }
    .actions-cell {
      display: flex;
      gap: 6px;
      justify-content: flex-end;
    }
    .actions-cell button {
      padding: 3px 8px;
      font-size: 11.5px;
    }

    /* Windows 11 Large Icons Grid View */
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(148px, 1fr));
      gap: 10px;
      padding-top: 4px;
    }
    .card {
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid transparent;
      border-radius: 8px;
      padding: 12px 10px 10px;
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 6px;
      cursor: pointer;
      transition: background 0.12s, border-color 0.12s;
    }
    .card:hover {
      background: rgba(255, 255, 255, 0.08);
      border-color: var(--border);
    }
    .card-icon {
      display: flex;
      align-items: center;
      justify-content: center;
      height: 48px;
    }
    .card-name {
      font-size: 12.5px;
      font-weight: 400;
      width: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .card-meta { font-size: 11px; color: var(--muted); }
    .card-actions {
      display: flex;
      gap: 4px;
      margin-top: 4px;
      flex-wrap: wrap;
      justify-content: center;
    }
    .card-actions button {
      padding: 2px 7px;
      font-size: 11px;
    }

    .w11-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .w11-icon svg { width: 100%; height: 100%; }

    /* Explorer Status Bar */
    .explorer-statusbar {
      height: 28px;
      padding: 0 14px;
      background: rgba(24, 24, 28, 0.92);
      border-top: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      font-size: 11.5px;
      color: var(--muted);
    }
    .path-text {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 11px;
    }

    /* Windows 11 Taskbar */
    .taskbar {
      position: fixed;
      left: 0;
      right: 0;
      bottom: 0;
      height: 48px;
      background: rgba(24, 24, 28, 0.84);
      backdrop-filter: blur(28px) saturate(150%);
      -webkit-backdrop-filter: blur(28px) saturate(150%);
      border-top: 1px solid rgba(255, 255, 255, 0.1);
      display: grid;
      grid-template-columns: 1fr auto 1fr;
      align-items: center;
      padding: 0 12px;
      z-index: 40;
    }
    .taskbar-left {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .taskbar-center {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .taskbar-right {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 10px;
    }
    .tb-btn {
      position: relative;
      width: 40px;
      height: 40px;
      padding: 0;
      border-radius: 6px;
      border: 1px solid transparent;
      background: transparent;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }
    .tb-btn:hover {
      background: rgba(255, 255, 255, 0.09);
      border-color: rgba(255, 255, 255, 0.08);
    }
    .tb-btn.active {
      background: rgba(255, 255, 255, 0.08);
    }
    .tb-btn.active::after {
      content: '';
      position: absolute;
      bottom: 3px;
      width: 14px;
      height: 3px;
      border-radius: 2px;
      background: var(--accent);
    }
    .tb-clock {
      text-align: right;
      font-size: 11.5px;
      line-height: 1.25;
      padding: 4px 8px;
      border-radius: 6px;
      cursor: default;
    }
    .tb-clock:hover { background: rgba(255, 255, 255, 0.08); }
    .status-pill {
      font-size: 11.5px;
      padding: 4px 10px;
      border-radius: 999px;
      background: rgba(6, 78, 59, 0.75);
      color: var(--success);
      border: 1px solid rgba(52, 211, 153, 0.35);
      cursor: pointer;
    }
    .status-pill.offline {
      background: rgba(69, 10, 10, 0.8);
      color: var(--danger);
      border-color: rgba(248, 113, 113, 0.35);
    }

    /* Start Menu */
    .start-menu {
      position: fixed;
      bottom: 58px;
      left: 50%;
      transform: translateX(-50%) translateY(12px);
      width: min(440px, 92vw);
      background: rgba(30, 30, 34, 0.92);
      backdrop-filter: blur(30px) saturate(150%);
      border: 1px solid var(--border-strong);
      border-radius: 12px;
      box-shadow: 0 20px 54px rgba(0, 0, 0, 0.65);
      padding: 18px;
      z-index: 45;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.16s ease, transform 0.16s ease;
    }
    .start-menu.open {
      opacity: 1;
      pointer-events: auto;
      transform: translateX(-50%) translateY(0);
    }
    .start-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
      margin-top: 12px;
    }
    .start-app {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      padding: 12px 8px;
      border-radius: 8px;
      border: 1px solid transparent;
      background: rgba(255, 255, 255, 0.04);
      font-size: 12px;
      text-align: center;
    }
    .start-app:hover {
      background: rgba(255, 255, 255, 0.1);
      border-color: var(--border);
    }

    /* Desktop Context Menu */
    .ctx-menu {
      position: fixed;
      min-width: 210px;
      background: rgba(34, 34, 38, 0.95);
      backdrop-filter: blur(22px);
      border: 1px solid var(--border-strong);
      border-radius: 8px;
      padding: 5px;
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.55);
      z-index: 60;
      display: none;
      flex-direction: column;
      gap: 2px;
    }
    .ctx-menu.open { display: flex; }
    .ctx-item {
      width: 100%;
      justify-content: flex-start;
      background: transparent;
      border: none;
      border-radius: 5px;
      padding: 7px 10px;
      font-size: 12.5px;
    }
    .ctx-item:hover { background: rgba(255, 255, 255, 0.1); }

    /* Modals (Preview, Wallpaper & Unsplash, Local Server) */
    .modal {
      position: fixed;
      inset: 0;
      background: rgba(2, 6, 23, 0.72);
      backdrop-filter: blur(6px);
      display: none;
      align-items: center;
      justify-content: center;
      z-index: 55;
      padding: 20px;
    }
    .modal.open { display: flex; }
    .modal-box {
      background: var(--mica-solid);
      border: 1px solid var(--border-strong);
      border-radius: 12px;
      width: min(1050px, 96vw);
      height: min(86vh, 900px);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      box-shadow: 0 24px 64px rgba(0, 0, 0, 0.7);
    }
    .modal-box.compact {
      width: min(840px, 95vw);
      height: min(82vh, 760px);
    }
    .modal-box.small {
      width: min(520px, 94vw);
      height: auto;
      max-height: 85vh;
    }
    .modal-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 12px 16px;
      border-bottom: 1px solid var(--border);
      background: rgba(255, 255, 255, 0.03);
    }
    .modal-title {
      font-weight: 600;
      font-size: 14px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .modal-body {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #090d16;
      overflow: auto;
      padding: 12px;
    }
    .modal-body.settings-body {
      display: block;
      background: var(--mica-solid);
      padding: 18px;
    }
    .modal-body img { max-width: 100%; max-height: 100%; object-fit: contain; }
    .modal-body video { max-width: 100%; max-height: 100%; }
    .modal-body audio { width: min(600px, 90%); }
    .modal-body iframe { width: 100%; height: 100%; border: none; background: #fff; }
    .modal-body pre {
      width: 100%;
      height: 100%;
      margin: 0;
      padding: 16px;
      overflow: auto;
      color: #e2e8f0;
      font-size: 13px;
      line-height: 1.5;
    }

    /* Wallpaper Studio Styles */
    .wp-section-title {
      font-size: 13px;
      font-weight: 600;
      margin: 16px 0 10px;
      color: var(--text);
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .wp-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(165px, 1fr));
      gap: 10px;
    }
    .wp-card {
      position: relative;
      border-radius: 8px;
      overflow: hidden;
      border: 2px solid var(--border);
      background: #111;
      cursor: pointer;
      aspect-ratio: 16 / 10;
      transition: transform 0.12s, border-color 0.12s;
    }
    .wp-card:hover { transform: translateY(-2px); border-color: var(--accent); }
    .wp-card.active { border-color: var(--accent); box-shadow: 0 0 0 2px rgba(96, 205, 255, 0.35); }
    .wp-card img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .wp-card-label {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      padding: 14px 8px 6px;
      background: linear-gradient(transparent, rgba(0, 0, 0, 0.85));
      font-size: 11px;
      color: #fff;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .wp-search-row {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      margin-bottom: 10px;
    }
    .wp-search-row input {
      flex: 1;
      min-width: 190px;
      background: #141418;
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 7px 10px;
      font-size: 13px;
    }
    .wp-chips {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
      margin-bottom: 12px;
    }
    .wp-chip {
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 11.5px;
      background: rgba(255, 255, 255, 0.06);
    }

    .server-input {
      width: 100%;
      background: #141418;
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 8px 10px;
      font-size: 13px;
    }

    .toast {
      position: fixed;
      bottom: 62px;
      right: 18px;
      background: var(--win-blue);
      color: #fff;
      padding: 10px 16px;
      border-radius: 8px;
      border: 1px solid rgba(255, 255, 255, 0.16);
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.45);
      font-weight: 500;
      font-size: 12.5px;
      opacity: 0;
      transform: translateY(10px);
      transition: all 0.2s;
      pointer-events: none;
      z-index: 100;
    }
    .toast.show { opacity: 1; transform: translateY(0); }
    .empty { text-align: center; color: var(--muted); padding: 48px 16px; }
    ${renderViewerStyles()}
    ${renderEditorStyles()}
    ${renderGitStyles()}
  `;
}

/**
 * Render the HTML body markup for the Windows 11 Desktop & File Explorer.
 */
function renderBody() {
  return `
    <div id="desktopScreen" class="desktop-screen">
      <div class="desktop-icons">
        <button id="deskExplorerBtn" class="desktop-icon" title="Open File Explorer (Local File Manager)">
          <span class="desktop-icon-svg" id="deskExplorerIcon"></span>
          <span class="desktop-icon-label">File Explorer</span>
        </button>
        <button id="deskWallpaperBtn" class="desktop-icon" title="Change Desktop Wallpaper & Unsplash">
          <span class="desktop-icon-svg" id="deskWallpaperIcon"></span>
          <span class="desktop-icon-label">Wallpapers</span>
        </button>
        <button id="deskServerBtn" class="desktop-icon" title="Local API Connection & Server Download">
          <span class="desktop-icon-svg" id="deskServerIcon"></span>
          <span class="desktop-icon-label">Local Server</span>
        </button>
      </div>

      <div id="explorerWindow" class="explorer-window" role="application" aria-label="Windows 11 File Explorer">
        <div id="explorerTitlebar" class="win-titlebar">
          <div class="win-tabs-area">
            <div class="win-app-badge" id="winExplorerBadge" title="Local File Manager"></div>
            <div id="tabStrip" style="display:flex;align-items:flex-end;gap:4px"></div>
            <button id="newTabBtn" class="win-new-tab-btn" title="New tab (Ctrl+T)">+</button>
          </div>
          <div class="win-controls">
            <button id="winMinBtn" class="win-ctrl-btn" title="Minimize">—</button>
            <button id="winMaxBtn" class="win-ctrl-btn" title="Maximize">□</button>
            <button id="winCloseBtn" class="win-ctrl-btn close" title="Close">✕</button>
          </div>
        </div>

        <div class="nav-bar">
          <div class="nav-buttons">
            <button id="backBtn" class="icon-btn" title="Back">←</button>
            <button id="forwardBtn" class="icon-btn" title="Forward">→</button>
            <button id="upBtn" class="icon-btn" title="Up to parent folder">↑</button>
            <button id="refreshBtn" class="icon-btn" title="Refresh">↻</button>
          </div>
          <div class="address-bar">
            <span id="addressBarIcon" class="w11-icon" style="width:16px;height:16px"></span>
            <div id="breadcrumbs" class="breadcrumbs"></div>
          </div>
          <div class="search-box">
            <span style="color:var(--muted);font-size:12px">🔍</span>
            <input id="searchInput" type="search" placeholder="Search files..." />
          </div>
        </div>

        <div class="command-bar">
          <div class="cmd-group">
            <button id="cmdNewTabBtn" class="cmd-bar-flat" title="Open a new Explorer tab">＋ New Tab</button>
            <div class="cmd-divider"></div>
            <button id="copyCurrentPathBtn" class="cmd-bar-flat" title="Copy current folder path">📋 Copy Folder Path</button>
            <button id="openCurrentVsCodeBtn" class="cmd-bar-flat" title="Open current folder in Visual Studio Code">💻 Open in VS Code</button>
            <button id="openCurrentEditorBtn" class="cmd-bar-flat" title="Configure and open current folder in an external editor">🛠️ External Editor</button>
            <button id="openCurrentGhosttyBtn" class="cmd-bar-flat" title="Open current folder in Ghostty">👻 Ghostty</button>
            <button id="openCurrentTerminalBtn" class="cmd-bar-flat" title="Open current folder in Terminal">🖥️ Terminal</button>
            <button id="openCurrentGitBtn" class="cmd-bar-flat" title="Open Git Studio for this repository" style="display:none;color:#34d399">🌿 Git Studio</button>
          </div>
          <div class="cmd-group">
            <select id="sortSelect" title="Sort files">
              <option value="name">Sort: Name</option>
              <option value="size">Sort: Size</option>
              <option value="date">Sort: Modified</option>
              <option value="type">Sort: Type</option>
            </select>
            <label style="font-size:12px;display:flex;align-items:center;gap:5px;cursor:pointer;padding:0 6px">
              <input id="hiddenToggle" type="checkbox" /> Hidden
            </label>
            <button id="viewToggleBtn" title="Switch Details / Grid view">Grid</button>
            <button id="openWallpaperBtn" title="Personalize Desktop & Unsplash Wallpapers">🎨 Wallpaper</button>
            <button id="openServerBtn" title="Local API Connection & Server">🔌 Local API</button>
          </div>
        </div>

        <div class="layout">
          <aside>
            <div>
              <div class="aside-title">Quick access</div>
              <div id="rootList" class="root-list"></div>
            </div>
            <div class="aside-server-card">
              <div style="font-weight:600;color:var(--text);margin-bottom:4px">Local File Manager</div>
              <div>Run Local API on your PC:</div>
              <div style="margin-top:6px;display:flex;gap:5px;align-items:center">
                <code style="background:#141418;padding:4px 6px;border-radius:4px;border:1px solid var(--border);font-size:10.5px;flex:1;overflow-x:auto;white-space:nowrap">node local-file-server.js</code>
                <button id="copyRunCmdBtn" style="padding:4px 7px;font-size:11px" title="Copy command">📋</button>
              </div>
            </div>
          </aside>

          <main>
            <div id="contentArea" class="content"></div>
          </main>
        </div>

        ${renderGitStudioHtml()}

        <div class="explorer-statusbar">
          <div style="display:flex;align-items:center;gap:12px;min-width:0;flex:1">
            <span id="itemCountText" style="white-space:nowrap">0 items</span>
            <span style="color:var(--border-strong)">|</span>
            <span id="currentPathText" class="path-text">...</span>
          </div>
          <div style="display:flex;align-items:center;gap:4px">
            <button id="statusListBtn" class="icon-btn" style="width:24px;height:22px;font-size:12px" title="Details view">☰</button>
            <button id="statusGridBtn" class="icon-btn" style="width:24px;height:22px;font-size:12px" title="Large icons view">⊞</button>
          </div>
        </div>
      </div>
    </div>

    <!-- Windows 11 Start Menu -->
    <div id="startMenu" class="start-menu">
      <div style="display:flex;align-items:center;justify-content:space-between">
        <strong style="font-size:14px">Windows 11 — Local File Manager</strong>
        <span style="font-size:11px;color:var(--muted)">Pinned</span>
      </div>
      <div class="start-grid">
        <button id="startExplorerBtn" class="start-app">
          <span id="startExplorerIcon" style="width:28px;height:28px;display:flex;align-items:center;justify-content:center"></span>
          <span>File Explorer</span>
        </button>
        <button id="startWallpaperBtn" class="start-app">
          <span id="startWallpaperIcon" style="width:28px;height:28px;display:flex;align-items:center;justify-content:center"></span>
          <span>Wallpapers &amp; Unsplash</span>
        </button>
        <button id="startServerBtn" class="start-app">
          <span id="startServerIcon" style="width:28px;height:28px;display:flex;align-items:center;justify-content:center"></span>
          <span>Local API &amp; Server</span>
        </button>
      </div>
    </div>

    <!-- Desktop Right-Click Context Menu -->
    <div id="desktopCtxMenu" class="ctx-menu">
      <button id="ctxOpenExplorer" class="ctx-item">📂 Open File Explorer</button>
      <button id="ctxPersonalize" class="ctx-item">🎨 Personalize / Wallpapers</button>
      <button id="ctxRefresh" class="ctx-item">↻ Refresh</button>
    </div>

    <!-- Windows 11 Taskbar -->
    <footer class="taskbar">
      <div class="taskbar-left">
        <span id="statusPill" class="status-pill" title="Click to configure Local API">Connecting...</span>
      </div>
      <div class="taskbar-center">
        <button id="tbStartBtn" class="tb-btn" title="Start"></button>
        <button id="tbExplorerBtn" class="tb-btn active" title="File Explorer"></button>
        <button id="tbWallpaperBtn" class="tb-btn" title="Wallpapers & Unsplash"></button>
        <button id="tbServerBtn" class="tb-btn" title="Local API Server"></button>
      </div>
      <div class="taskbar-right">
        <div class="tb-clock">
          <div id="taskbarTime">--:--</div>
          <div id="taskbarDate" style="color:var(--muted);font-size:10.5px">--/--/----</div>
        </div>
      </div>
    </footer>

    <!-- Preview Modal -->
    <div id="previewModal" class="modal">
      <div class="modal-box">
        <div class="modal-header">
          <div id="modalTitle" class="modal-title">Preview</div>
          <div style="display:flex;gap:8px;align-items:center">
            <button id="prevMediaBtn">◀ Prev</button>
            <button id="nextMediaBtn">Next ▶</button>
            <button id="modalCopyPathBtn">📋 Copy Path</button>
            <button id="modalOpenTabBtn">↗ Open Tab</button>
            <button id="modalDownloadBtn">⬇ Download</button>
            <button id="modalCloseBtn" class="primary">✕ Close</button>
          </div>
        </div>
        <div id="modalBody" class="modal-body"></div>
      </div>
    </div>

    <!-- Wallpaper & Unsplash Studio Modal -->
    <div id="wallpaperModal" class="modal">
      <div class="modal-box compact">
        <div class="modal-header">
          <div class="modal-title">🎨 Personalization — Desktop Wallpapers &amp; Unsplash.com</div>
          <button id="wallpaperCloseBtn" class="primary">✕ Done</button>
        </div>
        <div class="modal-body settings-body">
          <div class="wp-section-title" style="margin-top:0">
            <span>Built-in Windows 11 Wallpapers</span>
            <span style="font-size:11.5px;color:var(--muted);font-weight:400">Works offline</span>
          </div>
          <div id="builtinWallpaperGrid" class="wp-grid"></div>

          <div class="wp-section-title">
            <span>Create / Search Wallpaper from Unsplash.com</span>
            <span id="unsplashSourceBadge" style="font-size:11px;color:var(--accent);font-weight:400"></span>
          </div>
          <div class="wp-search-row">
            <input id="unsplashQueryInput" type="text" placeholder="Search Unsplash (e.g. windows 11, mountain, cyberpunk, minimal)..." value="windows 11 abstract" />
            <button id="unsplashSearchBtn" class="primary">🔍 Search Unsplash</button>
            <button id="unsplashRandomBtn">🎲 Random Unsplash</button>
          </div>
          <div class="wp-chips">
            <button class="wp-chip" data-wp-query="windows 11 abstract">Windows 11</button>
            <button class="wp-chip" data-wp-query="minimalist landscape">Minimal</button>
            <button class="wp-chip" data-wp-query="mountain sunset">Nature</button>
            <button class="wp-chip" data-wp-query="cyberpunk neon">Cyberpunk</button>
            <button class="wp-chip" data-wp-query="deep space nebula">Space</button>
            <button class="wp-chip" data-wp-query="modern architecture">Architecture</button>
            <button class="wp-chip" data-wp-query="dark abstract 3d">Dark Abstract</button>
          </div>

          <div class="wp-search-row">
            <input id="customWallpaperInput" type="url" placeholder="Or paste an Unsplash image URL (https://images.unsplash.com/...)" />
            <button id="applyCustomWallpaperBtn">Apply URL</button>
          </div>

          <div id="unsplashGrid" class="wp-grid"></div>
        </div>
      </div>
    </div>

    <!-- Local API & Server Modal -->
    <div id="serverModal" class="modal">
      <div class="modal-box small">
        <div class="modal-header">
          <div class="modal-title">🔌 Local API &amp; Server Connection</div>
          <button id="serverCloseBtn" class="primary">✕ Close</button>
        </div>
        <div class="modal-body settings-body" style="display:flex;flex-direction:column;gap:12px">
          <div style="font-size:12.5px;color:var(--muted)">
            Connect the Windows 11 File Explorer UI to your local Node.js server or download the standalone server file.
          </div>
          <label for="apiBaseInput" style="font-size:12px;color:var(--muted)">Local API URL:</label>
          <div style="display:flex;gap:8px">
            <input id="apiBaseInput" class="server-input" type="text" placeholder="http://127.0.0.1:3456" />
            <button id="connectBtn" class="primary">Connect</button>
          </div>
          <div style="border-top:1px solid var(--border);padding-top:10px;margin-top:2px;display:flex;flex-direction:column;gap:8px">
            <label for="externalEditorInput" style="font-size:12px;color:var(--muted)">External Editor (CLI path, .app, or command):</label>
            <div style="display:flex;gap:8px">
              <input id="externalEditorInput" class="server-input" type="text" placeholder="/Applications/VSRustium.app/Contents/Resources/app/bin/code" />
              <button id="saveExternalEditorBtn" class="primary">Save</button>
            </div>
            <div style="font-size:11px;color:var(--muted)">
              Examples: <code>/Applications/VSRustium.app/Contents/Resources/app/bin/code</code>, <code>/Applications/Cursor.app</code>, <code>zed</code>
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;padding-top:4px">
            <button id="downloadServerBtn" class="primary" title="Download standalone local-file-server.js to run the Local API on your machine">⬇ Download Local Server</button>
          </div>
        </div>
      </div>
    </div>

    <div id="toast" class="toast"></div>
  `;
}

/**
 * Render client-side JavaScript for Windows 11 Desktop, Explorer Tabs, Wallpapers & File Preview.
 */
function renderClientScript() {
  return `
    ${renderViewerClientScript()}
    ${renderEditorClientScript()}
    ${renderWin11IconHelpers()}
    const BUILTIN_WALLPAPERS = ${JSON.stringify(BUILTIN_WALLPAPERS)};

    const state = {
      apiBase: localStorage.getItem('lfs_api_base') || window.location.origin,
      externalEditor: localStorage.getItem('lfs_external_editor') || '',
      currentPath: '',
      currentRelativePath: '',
      parentPath: null,
      isGitRepo: false,
      entries: [],
      viewMode: 'list',
      showHidden: false,
      search: '',
      sortBy: 'name',
      previewIndex: -1,
      previewableEntries: [],
      tabs: [],
      activeTabId: null,
      roots: [],
      wallpaperUrl: localStorage.getItem('lfs_wallpaper_url') || BUILTIN_WALLPAPERS[0].url,
      unsplashPhotos: [],
      windowState: 'normal', // normal | maximized | minimized | closed
      windowBounds: null,
      activePreview: null,
    };

    const SESSION_STORAGE_KEY = 'lfs_window_session_v1';
    let isRestoringSession = false;

    function saveSessionState() {
      if (isRestoringSession) return;
      try {
        const payload = {
          windowState: state.windowState,
          windowBounds: state.windowBounds,
          tabs: state.tabs.map((t) => ({
            id: t.id,
            type: t.type === 'git' ? 'git' : 'folder',
            path: t.path || '',
            title: t.title || '',
            history: Array.isArray(t.history) && t.history.length ? t.history.slice(-30) : [t.path || ''],
            historyIndex: typeof t.historyIndex === 'number' ? t.historyIndex : 0,
          })),
          activeTabId: state.activeTabId,
          viewMode: state.viewMode,
          showHidden: state.showHidden,
          sortBy: state.sortBy,
          search: state.search,
          gitActiveTab: typeof gitState !== 'undefined' ? gitState.activeTab : 'changes',
          preview: el.previewModal.classList.contains('open') && state.activePreview
            ? { ...state.activePreview }
            : null,
          wallpaperModalOpen: el.wallpaperModal.classList.contains('open'),
          serverModalOpen: el.serverModal.classList.contains('open'),
          unsplashQuery: el.unsplashQueryInput ? el.unsplashQueryInput.value : '',
        };
        localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(payload));
      } catch {
        // Ignore storage quota or serialization errors
      }
    }

    function loadSessionState() {
      try {
        const raw = localStorage.getItem(SESSION_STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === 'object' ? parsed : null;
      } catch {
        return null;
      }
    }

    function applyWindowBounds(bounds) {
      if (!bounds || typeof bounds.left !== 'number' || typeof bounds.top !== 'number') return;
      const maxLeft = Math.max(0, window.innerWidth - 200);
      const maxTop = Math.max(0, window.innerHeight - 120);
      const left = Math.min(Math.max(0, bounds.left), maxLeft);
      const top = Math.min(Math.max(0, bounds.top), maxTop);
      state.windowBounds = { left, top };
      el.explorerWindow.style.left = left + 'px';
      el.explorerWindow.style.top = top + 'px';
    }

    const el = {
      desktopScreen: document.getElementById('desktopScreen'),
      explorerWindow: document.getElementById('explorerWindow'),
      explorerTitlebar: document.getElementById('explorerTitlebar'),
      tabStrip: document.getElementById('tabStrip'),
      newTabBtn: document.getElementById('newTabBtn'),
      cmdNewTabBtn: document.getElementById('cmdNewTabBtn'),
      winMinBtn: document.getElementById('winMinBtn'),
      winMaxBtn: document.getElementById('winMaxBtn'),
      winCloseBtn: document.getElementById('winCloseBtn'),
      backBtn: document.getElementById('backBtn'),
      forwardBtn: document.getElementById('forwardBtn'),
      upBtn: document.getElementById('upBtn'),
      refreshBtn: document.getElementById('refreshBtn'),
      breadcrumbs: document.getElementById('breadcrumbs'),
      searchInput: document.getElementById('searchInput'),
      sortSelect: document.getElementById('sortSelect'),
      hiddenToggle: document.getElementById('hiddenToggle'),
      viewToggleBtn: document.getElementById('viewToggleBtn'),
      statusListBtn: document.getElementById('statusListBtn'),
      statusGridBtn: document.getElementById('statusGridBtn'),
      itemCountText: document.getElementById('itemCountText'),
      currentPathText: document.getElementById('currentPathText'),
      openCurrentVsCodeBtn: document.getElementById('openCurrentVsCodeBtn'),
      openCurrentEditorBtn: document.getElementById('openCurrentEditorBtn'),
      openCurrentGhosttyBtn: document.getElementById('openCurrentGhosttyBtn'),
      openCurrentTerminalBtn: document.getElementById('openCurrentTerminalBtn'),
      openCurrentGitBtn: document.getElementById('openCurrentGitBtn'),
      copyCurrentPathBtn: document.getElementById('copyCurrentPathBtn'),
      openWallpaperBtn: document.getElementById('openWallpaperBtn'),
      openServerBtn: document.getElementById('openServerBtn'),
      rootList: document.getElementById('rootList'),
      contentArea: document.getElementById('contentArea'),
      statusPill: document.getElementById('statusPill'),
      apiBaseInput: document.getElementById('apiBaseInput'),
      connectBtn: document.getElementById('connectBtn'),
      externalEditorInput: document.getElementById('externalEditorInput'),
      saveExternalEditorBtn: document.getElementById('saveExternalEditorBtn'),
      downloadServerBtn: document.getElementById('downloadServerBtn'),
      copyRunCmdBtn: document.getElementById('copyRunCmdBtn'),
      previewModal: document.getElementById('previewModal'),
      modalTitle: document.getElementById('modalTitle'),
      modalBody: document.getElementById('modalBody'),
      prevMediaBtn: document.getElementById('prevMediaBtn'),
      nextMediaBtn: document.getElementById('nextMediaBtn'),
      modalCopyPathBtn: document.getElementById('modalCopyPathBtn'),
      modalOpenTabBtn: document.getElementById('modalOpenTabBtn'),
      modalDownloadBtn: document.getElementById('modalDownloadBtn'),
      modalCloseBtn: document.getElementById('modalCloseBtn'),
      wallpaperModal: document.getElementById('wallpaperModal'),
      wallpaperCloseBtn: document.getElementById('wallpaperCloseBtn'),
      builtinWallpaperGrid: document.getElementById('builtinWallpaperGrid'),
      unsplashQueryInput: document.getElementById('unsplashQueryInput'),
      unsplashSearchBtn: document.getElementById('unsplashSearchBtn'),
      unsplashRandomBtn: document.getElementById('unsplashRandomBtn'),
      unsplashSourceBadge: document.getElementById('unsplashSourceBadge'),
      unsplashGrid: document.getElementById('unsplashGrid'),
      customWallpaperInput: document.getElementById('customWallpaperInput'),
      applyCustomWallpaperBtn: document.getElementById('applyCustomWallpaperBtn'),
      serverModal: document.getElementById('serverModal'),
      serverCloseBtn: document.getElementById('serverCloseBtn'),
      startMenu: document.getElementById('startMenu'),
      desktopCtxMenu: document.getElementById('desktopCtxMenu'),
      tbStartBtn: document.getElementById('tbStartBtn'),
      tbExplorerBtn: document.getElementById('tbExplorerBtn'),
      tbWallpaperBtn: document.getElementById('tbWallpaperBtn'),
      tbServerBtn: document.getElementById('tbServerBtn'),
      taskbarTime: document.getElementById('taskbarTime'),
      taskbarDate: document.getElementById('taskbarDate'),
      toast: document.getElementById('toast'),
    };

    function initWin11ChromeIcons() {
      document.getElementById('deskExplorerIcon').innerHTML = WIN11_SVG.explorer;
      document.getElementById('deskWallpaperIcon').innerHTML = WIN11_SVG.personalize;
      document.getElementById('deskServerIcon').innerHTML = WIN11_SVG.server;
      document.getElementById('winExplorerBadge').innerHTML = WIN11_SVG.explorer;
      document.getElementById('addressBarIcon').innerHTML = WIN11_SVG.folder;
      el.tbStartBtn.innerHTML = WIN11_SVG.logo;
      el.tbExplorerBtn.innerHTML = WIN11_SVG.explorer;
      el.tbWallpaperBtn.innerHTML = WIN11_SVG.personalize;
      el.tbServerBtn.innerHTML = WIN11_SVG.server;
      document.getElementById('startExplorerIcon').innerHTML = WIN11_SVG.explorer;
      document.getElementById('startWallpaperIcon').innerHTML = WIN11_SVG.personalize;
      document.getElementById('startServerIcon').innerHTML = WIN11_SVG.server;
    }

    function updateTaskbarClock() {
      const now = new Date();
      el.taskbarTime.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      el.taskbarDate.textContent = now.toLocaleDateString();
    }

    function showToast(message) {
      el.toast.textContent = message;
      el.toast.classList.add('show');
      setTimeout(() => el.toast.classList.remove('show'), 2200);
    }

    function applyWallpaper(url, label) {
      if (!url) return;
      state.wallpaperUrl = url;
      localStorage.setItem('lfs_wallpaper_url', url);
      el.desktopScreen.style.backgroundImage = 'url("' + url.replace(/"/g, '%22') + '")';
      renderBuiltinWallpapers();
      if (label) showToast('Wallpaper applied: ' + label);
    }

    function renderBuiltinWallpapers() {
      el.builtinWallpaperGrid.innerHTML = '';
      BUILTIN_WALLPAPERS.forEach((wp) => {
        const card = document.createElement('div');
        card.className = 'wp-card' + (state.wallpaperUrl === wp.url ? ' active' : '');
        card.innerHTML =
          '<img src="' + wp.url + '" alt="' + escapeHtml(wp.name) + '" />' +
          '<div class="wp-card-label">' + escapeHtml(wp.name) + '</div>';
        card.onclick = () => applyWallpaper(wp.url, wp.name);
        el.builtinWallpaperGrid.appendChild(card);
      });
    }

    async function searchUnsplash(query, pickRandom = false) {
      const q = (query || el.unsplashQueryInput.value || 'windows 11 abstract').trim();
      el.unsplashGrid.innerHTML = '<div class="empty" style="grid-column:1/-1;padding:24px">Loading wallpapers from Unsplash.com...</div>';
      try {
        const page = pickRandom ? Math.floor(Math.random() * 5) + 1 : 1;
        const data = await apiFetch('/api/unsplash', { query: q, page: String(page) });
        state.unsplashPhotos = data.photos || [];
        el.unsplashSourceBadge.textContent = data.source === 'unsplash' ? 'Live from Unsplash.com' : 'Curated Unsplash Collection';
        renderUnsplashGrid();
        if (pickRandom && state.unsplashPhotos.length) {
          const picked = state.unsplashPhotos[Math.floor(Math.random() * state.unsplashPhotos.length)];
          applyWallpaper(picked.fullUrl, picked.title + ' (Unsplash)');
        }
      } catch (err) {
        el.unsplashGrid.innerHTML = '<div class="empty" style="grid-column:1/-1">Could not load Unsplash: ' + escapeHtml(err.message) + '</div>';
      }
    }

    function renderUnsplashGrid() {
      el.unsplashGrid.innerHTML = '';
      if (!state.unsplashPhotos.length) {
        el.unsplashGrid.innerHTML = '<div class="empty" style="grid-column:1/-1">No Unsplash photos found. Try another keyword.</div>';
        return;
      }
      state.unsplashPhotos.forEach((photo) => {
        const card = document.createElement('div');
        card.className = 'wp-card' + (state.wallpaperUrl === photo.fullUrl ? ' active' : '');
        card.title = photo.title + ' — Photo by ' + photo.author;
        card.innerHTML =
          '<img src="' + escapeHtml(photo.thumbUrl) + '" alt="' + escapeHtml(photo.title) + '" loading="lazy" />' +
          '<div class="wp-card-label">' + escapeHtml(photo.author) + ' • Unsplash</div>';
        card.onclick = () => {
          applyWallpaper(photo.fullUrl, photo.title);
          renderUnsplashGrid();
        };
        el.unsplashGrid.appendChild(card);
      });
    }

    function setExplorerWindowState(nextState) {
      state.windowState = nextState;
      el.explorerWindow.classList.remove('maximized', 'minimized', 'closed');
      if (nextState === 'maximized') {
        el.explorerWindow.classList.add('maximized');
        el.tbExplorerBtn.classList.add('active');
      } else if (nextState === 'minimized') {
        el.explorerWindow.classList.add('minimized');
        el.tbExplorerBtn.classList.add('active');
      } else if (nextState === 'closed') {
        el.explorerWindow.classList.add('closed');
        el.tbExplorerBtn.classList.remove('active');
      } else {
        el.tbExplorerBtn.classList.add('active');
      }
      saveSessionState();
    }

    function normalizeBase(url) {
      return url.trim().replace(/\\/+$/, '');
    }

    function buildApiUrl(endpoint, params = {}) {
      const base = normalizeBase(state.apiBase);
      const url = new URL(base + endpoint);
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') {
          url.searchParams.set(k, String(v));
        }
      });
      return url.toString();
    }

    async function apiFetch(endpoint, params = {}) {
      const res = await fetch(buildApiUrl(endpoint, params));
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: res.statusText }));
        throw new Error(err.error || 'Request failed');
      }
      return res.json();
    }

    function getExternalEditorLabel(editorPath) {
      const raw = String(editorPath || '').trim();
      if (!raw) return 'External Editor';
      const normalized = raw.split(String.fromCharCode(92)).join('/');
      const parts = normalized.split('/').filter(Boolean);
      const appPart = parts.find((p) => p.toLowerCase().endsWith('.app'));
      if (appPart) return appPart.slice(0, -4);
      const last = parts[parts.length - 1] || raw;
      return last.replace(/\.(exe|cmd|bat|sh)$/i, '');
    }

    function updateExternalEditorUi() {
      const configured = Boolean(state.externalEditor);
      const label = getExternalEditorLabel(state.externalEditor);
      if (el.externalEditorInput) {
        el.externalEditorInput.value = state.externalEditor || '';
      }
      if (el.openCurrentEditorBtn) {
        el.openCurrentEditorBtn.textContent = configured ? '🛠️ ' + label : '🛠️ External Editor';
        el.openCurrentEditorBtn.title = configured
          ? 'Open current folder in ' + state.externalEditor
          : 'Configure and open current folder in an external editor';
      }
      const gitEditorBtn = document.getElementById('gitOpenEditorBtn');
      if (gitEditorBtn) {
        gitEditorBtn.textContent = configured ? '🛠️ ' + label : '🛠️ Editor';
        gitEditorBtn.title = configured
          ? 'Open repo in ' + state.externalEditor
          : 'Configure external editor in Local API settings';
      }
    }

    function saveExternalEditorSetting(value) {
      const cleaned = String(value || '').trim();
      state.externalEditor = cleaned;
      if (cleaned) {
        localStorage.setItem('lfs_external_editor', cleaned);
      } else {
        localStorage.removeItem('lfs_external_editor');
      }
      updateExternalEditorUi();
      if (state.entries && state.entries.length) {
        renderEntries();
      }
    }

    async function openInVsCode(relativePath, label) {
      try {
        const res = await fetch(buildApiUrl('/api/open-vscode', { path: relativePath || '' }), {
          method: 'POST',
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || res.statusText || 'Failed to open VS Code');
        }
        showToast('Opening in VS Code: ' + (label || data.path));
      } catch (err) {
        showToast('Error: ' + err.message);
      }
    }

    async function openInExternalEditor(relativePath, label) {
      if (!state.externalEditor) {
        openServerSettings();
        setTimeout(() => { if (el.externalEditorInput) el.externalEditorInput.focus(); }, 50);
        showToast('Set an external editor path first (e.g. /Applications/VSRustium.app/Contents/Resources/app/bin/code)');
        return;
      }
      try {
        const res = await fetch(buildApiUrl('/api/open-editor', { path: relativePath || '', editor: state.externalEditor }), {
          method: 'POST',
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || res.statusText || 'Failed to open external editor');
        }
        showToast('Opening in ' + getExternalEditorLabel(state.externalEditor) + ': ' + (label || data.path));
      } catch (err) {
        showToast('Error: ' + err.message);
      }
    }

    async function openInTerminal(relativePath, label, app = 'auto') {
      try {
        const res = await fetch(buildApiUrl('/api/open-terminal', { path: relativePath || '', app }), {
          method: 'POST',
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || res.statusText || 'Failed to open terminal');
        }
        showToast('Opening in ' + (data.app || 'Terminal') + ': ' + (label || data.path));
      } catch (err) {
        showToast('Error: ' + err.message);
      }
    }

    function formatSize(bytes) {
      if (!bytes) return '—';
      const units = ['B', 'KB', 'MB', 'GB', 'TB'];
      const i = Math.floor(Math.log(bytes) / Math.log(1024));
      return (bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1) + ' ' + units[i];
    }

    function getActiveTab() {
      return state.tabs.find((t) => t.id === state.activeTabId) || null;
    }

    function getFolderTitle(relativePath, fullPath) {
      if (!relativePath || relativePath === '.') {
        if (fullPath) {
          const parts = fullPath.split(/[\\\\/]/).filter(Boolean);
          return parts[parts.length - 1] || 'Home';
        }
        return 'Home';
      }
      const parts = relativePath.split('/').filter(Boolean);
      return parts[parts.length - 1] || 'Home';
    }

    function syncExplorerTabView(tab) {
      const isGit = Boolean(tab && tab.type === 'git');
      const win = el.explorerWindow;
      const nav = win.querySelector('.nav-bar');
      const cmd = win.querySelector('.command-bar');
      const layout = win.querySelector('.layout');
      const status = win.querySelector('.explorer-statusbar');
      if (nav) nav.style.display = isGit ? 'none' : '';
      if (cmd) cmd.style.display = isGit ? 'none' : '';
      if (layout) layout.style.display = isGit ? 'none' : '';
      if (status) status.style.display = isGit ? 'none' : '';
      if (gitEl && gitEl.view) {
        gitEl.view.classList.toggle('active', isGit);
      }
    }

    function createTab(initialPath = '', switchTo = true) {
      const id = 'tab-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
      const tab = {
        id,
        type: 'folder',
        path: initialPath,
        title: getFolderTitle(initialPath),
        history: [initialPath],
        historyIndex: 0,
      };
      state.tabs.push(tab);
      if (switchTo) {
        state.activeTabId = id;
        renderTabs();
        syncExplorerTabView(tab);
        browse(initialPath, { recordHistory: false });
      } else {
        renderTabs();
      }
      saveSessionState();
      return tab;
    }

    function openGitTab(relativePath = '') {
      const cleanPath = relativePath === '.' ? '' : (relativePath || '');
      const existing = state.tabs.find((t) => t.type === 'git' && t.path === cleanPath);
      if (existing) {
        switchTab(existing.id);
        return existing;
      }
      const id = 'tab-git-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
      const tab = {
        id,
        type: 'git',
        path: cleanPath,
        title: getFolderTitle(cleanPath, state.currentPath) + ' — Git',
        history: [cleanPath],
        historyIndex: 0,
      };
      state.tabs.push(tab);
      state.activeTabId = id;
      renderTabs();
      syncExplorerTabView(tab);
      loadGitStudio(cleanPath);
      saveSessionState();
      return tab;
    }

    function switchTab(tabId) {
      const tab = state.tabs.find((t) => t.id === tabId);
      if (!tab) return;
      state.activeTabId = tabId;
      renderTabs();
      syncExplorerTabView(tab);
      if (tab.type === 'git') {
        loadGitStudio(tab.path);
      } else {
        browse(tab.path, { recordHistory: false });
      }
      saveSessionState();
    }

    function closeTab(tabId) {
      if (state.tabs.length <= 1) {
        setExplorerWindowState('closed');
        return;
      }
      const idx = state.tabs.findIndex((t) => t.id === tabId);
      if (idx === -1) return;
      state.tabs.splice(idx, 1);
      if (state.activeTabId === tabId) {
        const nextTab = state.tabs[Math.min(idx, state.tabs.length - 1)];
        state.activeTabId = nextTab.id;
        syncExplorerTabView(nextTab);
        if (nextTab.type === 'git') {
          loadGitStudio(nextTab.path);
        } else {
          browse(nextTab.path, { recordHistory: false });
        }
      }
      renderTabs();
      saveSessionState();
    }

    function renderTabs() {
      el.tabStrip.innerHTML = '';
      state.tabs.forEach((tab) => {
        const tabEl = document.createElement('div');
        tabEl.className = 'win-tab' + (tab.id === state.activeTabId ? ' active' : '');
        const iconHtml = tab.type === 'git'
          ? '<span style="font-size:13px;line-height:1">🌿</span>'
          : '<span class="w11-icon" style="width:15px;height:15px">' + WIN11_SVG.folder + '</span>';
        tabEl.innerHTML =
          iconHtml +
          '<span class="win-tab-title"></span>' +
          '<button class="win-tab-close" title="Close tab">✕</button>';
        tabEl.querySelector('.win-tab-title').textContent = tab.title || 'Home';
        tabEl.onclick = () => switchTab(tab.id);
        tabEl.querySelector('.win-tab-close').onclick = (e) => {
          e.stopPropagation();
          closeTab(tab.id);
        };
        el.tabStrip.appendChild(tabEl);
      });
    }

    function updateNavButtons() {
      const tab = getActiveTab();
      el.backBtn.disabled = !tab || tab.historyIndex <= 0;
      el.forwardBtn.disabled = !tab || tab.historyIndex >= tab.history.length - 1;
    }

    async function copyText(text, label = 'Path copied') {
      try {
        await navigator.clipboard.writeText(text);
        showToast(label + ': ' + text);
      } catch {
        const input = document.createElement('input');
        input.value = text;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        input.remove();
        showToast(label);
      }
    }

    async function checkHealthAndLoad() {
      el.apiBaseInput.value = state.apiBase;
      updateExternalEditorUi();
      try {
        const health = await apiFetch('/api/health');
        el.statusPill.textContent = health.isVercel ? 'Cloud (Vercel)' : 'Local Connected';
        el.statusPill.classList.remove('offline');
        await loadRoots();
        if (!state.tabs.length) {
          createTab('', true);
        } else {
          const active = getActiveTab();
          syncExplorerTabView(active);
          if (active && active.type === 'git') {
            await loadGitStudio(active.path);
          } else {
            await browse(active ? active.path : '', { recordHistory: false });
          }
        }
        return true;
      } catch (err) {
        el.statusPill.textContent = 'Offline';
        el.statusPill.classList.add('offline');
        el.contentArea.innerHTML = '<div class="empty">Cannot connect to Local API: ' + escapeHtml(err.message) + '</div>';
        return false;
      }
    }

    async function loadRoots() {
      const data = await apiFetch('/api/roots');
      state.roots = data.roots || [];
      renderRoots();
    }

    function renderRoots() {
      el.rootList.innerHTML = '';
      state.roots.forEach((root) => {
        const target = root.relativePath === '.' ? '' : root.relativePath;
        const btn = document.createElement('button');
        btn.className = 'root-item' + (state.currentRelativePath === target ? ' active' : '');
        const iconSvg = target === '' ? WIN11_SVG.thisPc : WIN11_SVG.folder;
        btn.innerHTML =
          '<span class="w11-icon" style="width:18px;height:18px">' + iconSvg + '</span>' +
          '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + escapeHtml(root.label) + '</span>';
        btn.onclick = () => browse(target);
        el.rootList.appendChild(btn);
      });
    }

    function resolveEntryCategory(entry) {
      if (entry.isDirectory) return 'folder';
      const name = String(entry.name || '');
      const dotIdx = name.lastIndexOf('.');
      const ext = (entry.extension || (dotIdx >= 0 ? name.slice(dotIdx) : '')).toLowerCase();
      if (ext === '.csv' || ext === '.tsv') return 'csv';
      if (ext === '.md' || ext === '.markdown') return 'markdown';
      if (ext === '.doc' || ext === '.docx' || ext === '.odt' || ext === '.rtf') return 'word';
      if (ext === '.xls' || ext === '.xlsx' || ext === '.xlsm' || ext === '.ods') return 'excel';
      if (ext === '.ppt' || ext === '.pptx' || ext === '.odp') return 'powerpoint';
      return entry.category || 'other';
    }

    async function browse(relativePath, opts = {}) {
      const recordHistory = opts.recordHistory !== false;
      try {
        const data = await apiFetch('/api/browse', {
          path: relativePath,
          hidden: state.showHidden ? '1' : '0',
        });
        state.currentPath = data.currentPath;
        state.currentRelativePath = data.relativePath === '.' ? '' : data.relativePath;
        state.parentPath = data.parentPath;
        state.isGitRepo = Boolean(data.isGitRepo);
        if (el.openCurrentGitBtn) {
          el.openCurrentGitBtn.style.display = state.isGitRepo ? 'inline-flex' : 'none';
        }
        state.entries = (data.entries || []).map((entry) => ({
          ...entry,
          extension: entry.extension || (entry.name && entry.name.includes('.') ? '.' + entry.name.split('.').pop().toLowerCase() : ''),
          category: resolveEntryCategory(entry),
        }));

        const tab = getActiveTab();
        if (tab) {
          tab.path = state.currentRelativePath;
          tab.title = getFolderTitle(state.currentRelativePath, data.currentPath);
          if (recordHistory) {
            const cur = tab.history[tab.historyIndex];
            if (cur !== state.currentRelativePath) {
              tab.history = tab.history.slice(0, tab.historyIndex + 1);
              tab.history.push(state.currentRelativePath);
              tab.historyIndex = tab.history.length - 1;
            }
          }
          renderTabs();
        }
        updateNavButtons();
        el.currentPathText.textContent = data.currentPath;
        el.upBtn.disabled = !data.parentPath;
        renderRoots();
        renderBreadcrumbs(data.breadcrumbs);
        renderEntries();
        saveSessionState();
      } catch (err) {
        showToast('Error: ' + err.message);
      }
    }

    function renderBreadcrumbs(crumbs) {
      el.breadcrumbs.innerHTML = '';
      crumbs.forEach((crumb, idx) => {
        if (idx > 0) {
          const sep = document.createElement('span');
          sep.className = 'crumb-sep';
          sep.textContent = '›';
          el.breadcrumbs.appendChild(sep);
        }
        const btn = document.createElement('button');
        btn.className = 'crumb';
        btn.textContent = crumb.name;
        btn.onclick = () => browse(crumb.relativePath === '.' ? '' : crumb.relativePath);
        el.breadcrumbs.appendChild(btn);
      });
    }

    function getFilteredSortedEntries() {
      const q = state.search.trim().toLowerCase();
      const filtered = state.entries.filter((e) => !q || e.name.toLowerCase().includes(q));
      filtered.sort((a, b) => {
        if (a.isDirectory !== b.isDirectory) return a.isDirectory ? -1 : 1;
        if (state.sortBy === 'size') return b.size - a.size;
        if (state.sortBy === 'date') return (b.modifiedAt || '').localeCompare(a.modifiedAt || '');
        if (state.sortBy === 'type') return a.category.localeCompare(b.category);
        return a.name.localeCompare(b.name);
      });
      return filtered;
    }

    function renderEntries() {
      const list = getFilteredSortedEntries();
      state.previewableEntries = list.filter((e) => !e.isDirectory && e.category !== 'other');
      el.itemCountText.textContent = list.length + (list.length === 1 ? ' item' : ' items');

      if (!list.length) {
        el.contentArea.innerHTML = '<div class="empty">This folder is empty.</div>';
        return;
      }

      if (state.viewMode === 'grid') {
        renderGrid(list);
      } else {
        renderTable(list);
      }
    }

    function openEntry(entry) {
      if (entry.isDirectory) {
        browse(entry.relativePath);
        return;
      }
      if (entry.category === 'other') {
        window.open(buildApiUrl('/api/file', { path: entry.relativePath }), '_blank');
        return;
      }
      openPreview(entry);
    }

    function renderTable(list) {
      const table = document.createElement('table');
      table.innerHTML = '<thead><tr><th>Name</th><th>Type</th><th>Size</th><th>Date modified</th><th style="text-align:right">Actions</th></tr></thead><tbody></tbody>';
      const tbody = table.querySelector('tbody');

      list.forEach((entry) => {
        const tr = document.createElement('tr');
        const modified = entry.modifiedAt ? new Date(entry.modifiedAt).toLocaleString() : '—';
        tr.innerHTML =
          '<td><div class="name-cell">' + getWin11IconSvg(entry, 20) + '<span class="file-name"></span></div></td>' +
          '<td style="color:var(--muted)">' + escapeHtml(entry.category) + '</td>' +
          '<td style="color:var(--muted)">' + (entry.isDirectory ? '—' : formatSize(entry.size)) + '</td>' +
          '<td style="color:var(--muted)">' + escapeHtml(modified) + '</td>' +
          '<td><div class="actions-cell"></div></td>';

        tr.querySelector('.file-name').textContent = entry.name;
        tr.querySelector('.name-cell').onclick = () => openEntry(entry);

        const actions = tr.querySelector('.actions-cell');
        const copyBtn = document.createElement('button');
        copyBtn.textContent = '📋 Copy';
        copyBtn.title = 'Copy full path';
        copyBtn.onclick = (e) => { e.stopPropagation(); copyText(entry.path); };
        actions.appendChild(copyBtn);

        if (entry.isDirectory) {
          const tabBtn = document.createElement('button');
          tabBtn.textContent = '＋ Tab';
          tabBtn.title = 'Open folder in new tab';
          tabBtn.onclick = (e) => { e.stopPropagation(); createTab(entry.relativePath, true); };
          actions.appendChild(tabBtn);

          const vsCodeBtn = document.createElement('button');
          vsCodeBtn.textContent = '💻 VS Code';
          vsCodeBtn.title = 'Open folder in Visual Studio Code';
          vsCodeBtn.onclick = (e) => { e.stopPropagation(); openInVsCode(entry.relativePath, entry.name); };
          actions.appendChild(vsCodeBtn);

          if (state.externalEditor) {
            const editorBtn = document.createElement('button');
            editorBtn.textContent = '🛠️ ' + getExternalEditorLabel(state.externalEditor);
            editorBtn.title = 'Open folder in ' + state.externalEditor;
            editorBtn.onclick = (e) => { e.stopPropagation(); openInExternalEditor(entry.relativePath, entry.name); };
            actions.appendChild(editorBtn);
          }

          const termBtn = document.createElement('button');
          termBtn.textContent = '🖥️ Terminal';
          termBtn.title = 'Open folder in Ghostty / Terminal';
          termBtn.onclick = (e) => { e.stopPropagation(); openInTerminal(entry.relativePath, entry.name, 'auto'); };
          actions.appendChild(termBtn);

          if (entry.hasGit) {
            const gitBtn = document.createElement('button');
            gitBtn.textContent = '🌿 Git';
            gitBtn.title = 'Open Git Studio';
            gitBtn.style.color = '#34d399';
            gitBtn.onclick = (e) => { e.stopPropagation(); openGitTab(entry.relativePath); };
            actions.appendChild(gitBtn);
          }
        } else {
          const openBtn = document.createElement('button');
          openBtn.textContent = '👁 Open';
          openBtn.onclick = (e) => { e.stopPropagation(); openEntry(entry); };
          actions.appendChild(openBtn);
        }

        tbody.appendChild(tr);
      });

      el.contentArea.innerHTML = '';
      el.contentArea.appendChild(table);
    }

    function renderGrid(list) {
      const grid = document.createElement('div');
      grid.className = 'grid';

      list.forEach((entry) => {
        const card = document.createElement('div');
        card.className = 'card';
        card.onclick = () => openEntry(entry);
        card.innerHTML =
          '<div class="card-icon">' + getWin11IconSvg(entry, 44) + '</div>' +
          '<div class="card-name"></div>' +
          '<div class="card-meta">' + (entry.isDirectory ? 'File folder' : formatSize(entry.size)) + '</div>' +
          '<div class="card-actions"></div>';

        card.querySelector('.card-name').textContent = entry.name;
        const cardActions = card.querySelector('.card-actions');
        const copyBtn = document.createElement('button');
        copyBtn.textContent = '📋 Copy';
        copyBtn.onclick = (e) => { e.stopPropagation(); copyText(entry.path); };
        cardActions.appendChild(copyBtn);

        if (entry.isDirectory) {
          const vsCodeBtn = document.createElement('button');
          vsCodeBtn.textContent = '💻 VS Code';
          vsCodeBtn.title = 'Open folder in Visual Studio Code';
          vsCodeBtn.onclick = (e) => { e.stopPropagation(); openInVsCode(entry.relativePath, entry.name); };
          cardActions.appendChild(vsCodeBtn);

          if (state.externalEditor) {
            const editorBtn = document.createElement('button');
            editorBtn.textContent = '🛠️ ' + getExternalEditorLabel(state.externalEditor);
            editorBtn.title = 'Open folder in ' + state.externalEditor;
            editorBtn.onclick = (e) => { e.stopPropagation(); openInExternalEditor(entry.relativePath, entry.name); };
            cardActions.appendChild(editorBtn);
          }

          const termBtn = document.createElement('button');
          termBtn.textContent = '🖥️ Terminal';
          termBtn.title = 'Open folder in Ghostty / Terminal';
          termBtn.onclick = (e) => { e.stopPropagation(); openInTerminal(entry.relativePath, entry.name, 'auto'); };
          cardActions.appendChild(termBtn);

          if (entry.hasGit) {
            const gitBtn = document.createElement('button');
            gitBtn.textContent = '🌿 Git';
            gitBtn.title = 'Open Git Studio';
            gitBtn.style.color = '#34d399';
            gitBtn.onclick = (e) => { e.stopPropagation(); openGitTab(entry.relativePath); };
            cardActions.appendChild(gitBtn);
          }
        }

        grid.appendChild(card);
      });

      el.contentArea.innerHTML = '';
      el.contentArea.appendChild(grid);
    }

    async function openPreview(entry, opts = {}) {
      state.previewIndex = state.previewableEntries.findIndex((e) => e.path === entry.path);
      state.activePreview = {
        relativePath: entry.relativePath,
        name: entry.name,
        path: entry.path,
        category: entry.category,
        mode: opts.initialMode || null,
      };
      const fileUrl = buildApiUrl('/api/file', { path: entry.relativePath });
      const downloadUrl = buildApiUrl('/api/file', { path: entry.relativePath, download: '1' });

      el.modalTitle.textContent = entry.name + ' — ' + entry.path;
      el.modalCopyPathBtn.onclick = () => copyText(entry.path);
      el.modalOpenTabBtn.onclick = () => window.open(fileUrl, '_blank');
      el.modalDownloadBtn.onclick = () => window.open(downloadUrl, '_blank');

      cleanupViewerResources(el.modalBody);
      el.modalBody._activeSaveHandler = null;
      el.modalBody.innerHTML = '';
      el.modalBody.style.padding = ['csv', 'word', 'excel', 'powerpoint', 'markdown'].includes(entry.category) ? '0' : '12px';

      function mountModeSwitcher(modes, initialMode, onSwitch) {
        const effectiveInitial = (opts.initialMode && modes.some((m) => m.id === opts.initialMode))
          ? opts.initialMode
          : initialMode;
        if (state.activePreview) {
          state.activePreview.mode = effectiveInitial;
        }
        const outer = document.createElement('div');
        outer.className = 'editor-shell';
        const bar = document.createElement('div');
        bar.className = 'editor-toolbar';
        bar.style.background = 'rgba(15,23,42,0.95)';
        const group = document.createElement('div');
        group.className = 'editor-toolbar-group';
        const stage = document.createElement('div');
        stage.style.flex = '1';
        stage.style.minHeight = '0';
        stage.style.display = 'flex';
        stage.style.flexDirection = 'column';
        stage.style.overflow = 'hidden';

        modes.forEach((m) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'editor-btn' + (m.id === effectiveInitial ? ' active' : '');
          btn.textContent = m.label;
          btn.onclick = () => {
            group.querySelectorAll('.editor-btn').forEach((b) => b.classList.remove('active'));
            btn.classList.add('active');
            el.modalBody._activeSaveHandler = null;
            if (state.activePreview) {
              state.activePreview.mode = m.id;
              saveSessionState();
            }
            onSwitch(m.id, stage);
          };
          group.appendChild(btn);
        });

        bar.appendChild(group);
        outer.appendChild(bar);
        outer.appendChild(stage);
        el.modalBody.appendChild(outer);
        onSwitch(effectiveInitial, stage);
      }

      if (entry.category === 'image') {
        const img = document.createElement('img');
        img.src = fileUrl;
        img.alt = entry.name;
        el.modalBody.appendChild(img);
      } else if (entry.category === 'pdf') {
        const iframe = document.createElement('iframe');
        iframe.src = fileUrl;
        el.modalBody.appendChild(iframe);
      } else if (entry.category === 'video') {
        const video = document.createElement('video');
        video.src = fileUrl;
        video.controls = true;
        video.autoplay = true;
        el.modalBody.appendChild(video);
      } else if (entry.category === 'audio') {
        const audio = document.createElement('audio');
        audio.src = fileUrl;
        audio.controls = true;
        audio.autoplay = true;
        el.modalBody.appendChild(audio);
      } else if (entry.category === 'markdown') {
        el.modalBody.innerHTML = '<div class="empty">Loading Markdown editor...</div>';
        try {
          const text = await fetch(fileUrl).then((r) => r.text());
          renderMarkdownEditor(el.modalBody, text, entry);
        } catch (err) {
          el.modalBody.innerHTML = '<div class="empty">Failed to load Markdown: ' + escapeHtml(err.message) + '</div>';
        }
      } else if (entry.category === 'csv') {
        mountModeSwitcher(
          [
            { id: 'preview', label: '👁 Preview' },
            { id: 'edit', label: '✏️ Edit CSV' },
            { id: 'onlyoffice', label: '🧩 OnlyOffice Web' },
          ],
          'preview',
          async (mode, stage) => {
            if (mode === 'onlyoffice') {
              await renderOnlyOfficeEditor(stage, entry);
              return;
            }
            stage.innerHTML = '<div class="empty">Loading CSV...</div>';
            try {
              const text = await fetch(fileUrl).then((r) => r.text());
              if (mode === 'edit') {
                await renderCsvEditor(stage, text, entry);
                el.modalBody._activeSaveHandler = stage._activeSaveHandler;
              } else {
                renderCsvViewer(stage, text, entry);
              }
            } catch (err) {
              stage.innerHTML = '<div class="empty">Failed to load CSV: ' + escapeHtml(err.message) + '</div>';
            }
          }
        );
      } else if (entry.category === 'excel' || entry.category === 'word' || entry.category === 'powerpoint') {
        mountModeSwitcher(
          [
            { id: 'preview', label: '👁 Preview' },
            { id: 'edit', label: '✏️ Local Basic Editor' },
            { id: 'onlyoffice', label: '🧩 OnlyOffice Web' },
          ],
          'preview',
          async (mode, stage) => {
            if (mode === 'onlyoffice') {
              await renderOnlyOfficeEditor(stage, entry);
              return;
            }
            stage.innerHTML = '<div class="empty">Loading ' + escapeHtml(entry.category) + '...</div>';
            try {
              const buffer = await fetch(fileUrl).then((r) => {
                if (!r.ok) throw new Error('HTTP ' + r.status);
                return r.arrayBuffer();
              });
              if (mode === 'edit') {
                await renderLocalOfficeEditor(stage, buffer, entry);
                el.modalBody._activeSaveHandler = stage._activeSaveHandler;
              } else {
                if (entry.category === 'excel') await renderExcelViewer(stage, buffer, entry, downloadUrl);
                else if (entry.category === 'word') await renderWordViewer(stage, buffer, entry, downloadUrl);
                else await renderPowerPointViewer(stage, buffer, entry, downloadUrl);
              }
            } catch (err) {
              renderUnsupportedOfficeNotice(
                stage,
                entry,
                downloadUrl,
                'Could not load this file in browser: ' + err.message
              );
            }
          }
        );
      } else if (entry.category === 'text') {
        const pre = document.createElement('pre');
        pre.textContent = 'Loading...';
        el.modalBody.appendChild(pre);
        const text = await fetch(fileUrl).then((r) => r.text());
        pre.textContent = text;
      }

      el.previewModal.classList.add('open');
      saveSessionState();
    }

    function closePreview() {
      if (window._activeOnlyOfficeEditor && typeof window._activeOnlyOfficeEditor.destroyEditor === 'function') {
        try { window._activeOnlyOfficeEditor.destroyEditor(); } catch {}
        window._activeOnlyOfficeEditor = null;
      }
      state.activePreview = null;
      el.modalBody._activeSaveHandler = null;
      cleanupViewerResources(el.modalBody);
      el.previewModal.classList.remove('open');
      el.modalBody.innerHTML = '';
      saveSessionState();
    }

    function navigateMedia(delta) {
      if (!state.previewableEntries.length || state.previewIndex < 0) return;
      const nextIdx = (state.previewIndex + delta + state.previewableEntries.length) % state.previewableEntries.length;
      openPreview(state.previewableEntries[nextIdx]);
    }

    function openWallpaperStudio() {
      el.startMenu.classList.remove('open');
      renderBuiltinWallpapers();
      el.wallpaperModal.classList.add('open');
      saveSessionState();
      if (!state.unsplashPhotos.length) {
        searchUnsplash(el.unsplashQueryInput.value, false);
      }
    }

    function closeWallpaperStudio() {
      el.wallpaperModal.classList.remove('open');
      saveSessionState();
    }

    function openServerSettings() {
      el.startMenu.classList.remove('open');
      el.serverModal.classList.add('open');
      saveSessionState();
    }

    function closeServerSettings() {
      el.serverModal.classList.remove('open');
      saveSessionState();
    }

    function setViewMode(mode) {
      state.viewMode = mode;
      el.viewToggleBtn.textContent = mode === 'list' ? 'Grid' : 'List';
      renderEntries();
      saveSessionState();
    }

    // Window dragging on titlebar
    (function enableWindowDrag() {
      let dragging = false;
      let startX = 0;
      let startY = 0;
      let origLeft = 0;
      let origTop = 0;

      el.explorerTitlebar.addEventListener('mousedown', (e) => {
        if (e.target.closest('.win-tab, .win-new-tab-btn, .win-ctrl-btn')) return;
        if (state.windowState === 'maximized') return;
        dragging = true;
        const rect = el.explorerWindow.getBoundingClientRect();
        startX = e.clientX;
        startY = e.clientY;
        origLeft = rect.left;
        origTop = rect.top;
      });

      window.addEventListener('mousemove', (e) => {
        if (!dragging) return;
        const nextLeft = Math.max(0, origLeft + (e.clientX - startX));
        const nextTop = Math.max(0, origTop + (e.clientY - startY));
        el.explorerWindow.style.left = nextLeft + 'px';
        el.explorerWindow.style.top = nextTop + 'px';
      });

      window.addEventListener('mouseup', () => {
        if (!dragging) return;
        dragging = false;
        state.windowBounds = {
          left: el.explorerWindow.offsetLeft,
          top: el.explorerWindow.offsetTop,
        };
        saveSessionState();
      });

      el.explorerTitlebar.addEventListener('dblclick', (e) => {
        if (e.target.closest('.win-tab, .win-new-tab-btn, .win-ctrl-btn')) return;
        setExplorerWindowState(state.windowState === 'maximized' ? 'normal' : 'maximized');
      });
    })();

    // Event bindings
    el.newTabBtn.onclick = () => createTab(state.currentRelativePath, true);
    el.cmdNewTabBtn.onclick = () => createTab(state.currentRelativePath, true);
    el.winMinBtn.onclick = () => setExplorerWindowState('minimized');
    el.winMaxBtn.onclick = () => setExplorerWindowState(state.windowState === 'maximized' ? 'normal' : 'maximized');
    el.winCloseBtn.onclick = () => setExplorerWindowState('closed');

    el.backBtn.onclick = () => {
      const tab = getActiveTab();
      if (!tab || tab.historyIndex <= 0) return;
      tab.historyIndex -= 1;
      browse(tab.history[tab.historyIndex], { recordHistory: false });
    };
    el.forwardBtn.onclick = () => {
      const tab = getActiveTab();
      if (!tab || tab.historyIndex >= tab.history.length - 1) return;
      tab.historyIndex += 1;
      browse(tab.history[tab.historyIndex], { recordHistory: false });
    };
    el.upBtn.onclick = () => {
      const crumbs = el.breadcrumbs.querySelectorAll('.crumb');
      if (crumbs.length >= 2) crumbs[crumbs.length - 2].click();
    };
    el.refreshBtn.onclick = () => browse(state.currentRelativePath, { recordHistory: false });

    el.searchInput.oninput = (e) => { state.search = e.target.value; renderEntries(); saveSessionState(); };
    el.sortSelect.onchange = (e) => { state.sortBy = e.target.value; renderEntries(); saveSessionState(); };
    el.hiddenToggle.onchange = (e) => { state.showHidden = e.target.checked; saveSessionState(); el.refreshBtn.click(); };
    el.viewToggleBtn.onclick = () => setViewMode(state.viewMode === 'list' ? 'grid' : 'list');
    el.statusListBtn.onclick = () => setViewMode('list');
    el.statusGridBtn.onclick = () => setViewMode('grid');

    el.openCurrentVsCodeBtn.onclick = () => {
      if (!state.currentPath) {
        showToast('Error: No folder loaded');
        return;
      }
      openInVsCode(state.currentRelativePath, state.currentPath);
    };
    el.openCurrentEditorBtn.onclick = () => {
      if (!state.currentPath && state.externalEditor) {
        showToast('Error: No folder loaded');
        return;
      }
      openInExternalEditor(state.currentRelativePath, state.currentPath);
    };
    el.openCurrentGhosttyBtn.onclick = () => {
      if (!state.currentPath) {
        showToast('Error: No folder loaded');
        return;
      }
      openInTerminal(state.currentRelativePath, state.currentPath, 'ghostty');
    };
    el.openCurrentTerminalBtn.onclick = () => {
      if (!state.currentPath) {
        showToast('Error: No folder loaded');
        return;
      }
      openInTerminal(state.currentRelativePath, state.currentPath, 'terminal');
    };
    el.openCurrentGitBtn.onclick = () => {
      if (!state.currentPath) {
        showToast('Error: No folder loaded');
        return;
      }
      openGitTab(state.currentRelativePath);
    };
    el.copyCurrentPathBtn.onclick = () => copyText(state.currentPath, 'Folder path copied');
    el.openWallpaperBtn.onclick = openWallpaperStudio;
    el.openServerBtn.onclick = openServerSettings;
    el.statusPill.onclick = openServerSettings;

    el.connectBtn.onclick = () => {
      state.apiBase = normalizeBase(el.apiBaseInput.value || window.location.origin);
      localStorage.setItem('lfs_api_base', state.apiBase);
      if (el.externalEditorInput) {
        saveExternalEditorSetting(el.externalEditorInput.value);
      }
      closeServerSettings();
      checkHealthAndLoad();
    };
    el.saveExternalEditorBtn.onclick = () => {
      saveExternalEditorSetting(el.externalEditorInput.value);
      showToast(state.externalEditor
        ? 'External editor saved: ' + getExternalEditorLabel(state.externalEditor)
        : 'External editor cleared');
    };
    el.downloadServerBtn.onclick = () => {
      const a = document.createElement('a');
      a.href = '/api/download-server';
      a.download = 'local-file-server.js';
      document.body.appendChild(a);
      a.click();
      a.remove();
      showToast('Downloading local-file-server.js — run: node local-file-server.js');
    };
    el.copyRunCmdBtn.onclick = () => copyText('node local-file-server.js', 'Run command copied');

    // Desktop & Taskbar & Start Menu
    document.getElementById('deskExplorerBtn').onclick = () => setExplorerWindowState(state.windowState === 'maximized' ? 'maximized' : 'normal');
    document.getElementById('deskWallpaperBtn').onclick = openWallpaperStudio;
    document.getElementById('deskServerBtn').onclick = openServerSettings;

    el.tbStartBtn.onclick = (e) => {
      e.stopPropagation();
      el.startMenu.classList.toggle('open');
    };
    el.tbExplorerBtn.onclick = () => {
      if (state.windowState === 'closed' || state.windowState === 'minimized') {
        setExplorerWindowState('normal');
      } else {
        setExplorerWindowState('minimized');
      }
    };
    el.tbWallpaperBtn.onclick = openWallpaperStudio;
    el.tbServerBtn.onclick = openServerSettings;

    document.getElementById('startExplorerBtn').onclick = () => {
      el.startMenu.classList.remove('open');
      setExplorerWindowState('normal');
    };
    document.getElementById('startWallpaperBtn').onclick = openWallpaperStudio;
    document.getElementById('startServerBtn').onclick = openServerSettings;

    // Desktop context menu
    el.desktopScreen.addEventListener('contextmenu', (e) => {
      if (e.target.closest('.explorer-window, .desktop-icon')) return;
      e.preventDefault();
      el.desktopCtxMenu.style.left = Math.min(e.clientX, window.innerWidth - 220) + 'px';
      el.desktopCtxMenu.style.top = Math.min(e.clientY, window.innerHeight - 170) + 'px';
      el.desktopCtxMenu.classList.add('open');
    });
    document.getElementById('ctxOpenExplorer').onclick = () => {
      el.desktopCtxMenu.classList.remove('open');
      setExplorerWindowState('normal');
    };
    document.getElementById('ctxPersonalize').onclick = () => {
      el.desktopCtxMenu.classList.remove('open');
      openWallpaperStudio();
    };
    document.getElementById('ctxRefresh').onclick = () => {
      el.desktopCtxMenu.classList.remove('open');
      el.refreshBtn.click();
    };
    document.addEventListener('click', (e) => {
      if (!e.target.closest('#startMenu, #tbStartBtn')) el.startMenu.classList.remove('open');
      if (!e.target.closest('#desktopCtxMenu')) el.desktopCtxMenu.classList.remove('open');
    });

    // Wallpaper & Unsplash modal events
    el.wallpaperCloseBtn.onclick = closeWallpaperStudio;
    el.wallpaperModal.onclick = (e) => { if (e.target === el.wallpaperModal) closeWallpaperStudio(); };
    el.unsplashSearchBtn.onclick = () => searchUnsplash(el.unsplashQueryInput.value, false);
    el.unsplashRandomBtn.onclick = () => searchUnsplash(el.unsplashQueryInput.value, true);
    el.unsplashQueryInput.addEventListener('input', () => saveSessionState());
    el.unsplashQueryInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') searchUnsplash(el.unsplashQueryInput.value, false);
    });
    document.querySelectorAll('.wp-chip').forEach((chip) => {
      chip.onclick = () => {
        const q = chip.getAttribute('data-wp-query');
        el.unsplashQueryInput.value = q;
        saveSessionState();
        searchUnsplash(q, false);
      };
    });
    el.applyCustomWallpaperBtn.onclick = () => {
      const url = el.customWallpaperInput.value.trim();
      if (!url) return showToast('Please enter a valid image URL');
      applyWallpaper(url, 'Custom Unsplash URL');
    };

    // Server modal events
    el.serverCloseBtn.onclick = closeServerSettings;
    el.serverModal.onclick = (e) => { if (e.target === el.serverModal) closeServerSettings(); };

    // Preview modal events
    el.modalCloseBtn.onclick = closePreview;
    el.prevMediaBtn.onclick = () => navigateMedia(-1);
    el.nextMediaBtn.onclick = () => navigateMedia(1);
    el.previewModal.onclick = (e) => { if (e.target === el.previewModal) closePreview(); };

    document.addEventListener('keydown', (e) => {
      if (el.previewModal.classList.contains('open')) {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
          if (typeof el.modalBody._activeSaveHandler === 'function') {
            e.preventDefault();
            el.modalBody._activeSaveHandler();
          }
          return;
        }
        const activeTag = document.activeElement ? document.activeElement.tagName : '';
        const isEditing =
          activeTag === 'INPUT' ||
          activeTag === 'TEXTAREA' ||
          activeTag === 'SELECT' ||
          (document.activeElement && document.activeElement.isContentEditable);
        if (e.key === 'Escape') closePreview();
        if (!isEditing && e.key === 'ArrowLeft') navigateMedia(-1);
        if (!isEditing && e.key === 'ArrowRight') navigateMedia(1);
      } else if (e.key === 'Escape') {
        if (el.wallpaperModal.classList.contains('open')) closeWallpaperStudio();
        if (el.serverModal.classList.contains('open')) closeServerSettings();
        el.startMenu.classList.remove('open');
      }
    });

    ${renderGitClientScript()}

    // Boot Windows 11 Desktop & Explorer
    async function bootApp() {
      initWin11ChromeIcons();
      applyWallpaper(state.wallpaperUrl);
      updateTaskbarClock();
      setInterval(updateTaskbarClock, 1000);

      const saved = loadSessionState();
      if (saved) {
        isRestoringSession = true;
        try {
          if (saved.viewMode === 'grid' || saved.viewMode === 'list') {
            state.viewMode = saved.viewMode;
            el.viewToggleBtn.textContent = saved.viewMode === 'list' ? 'Grid' : 'List';
          }
          if (typeof saved.showHidden === 'boolean') {
            state.showHidden = saved.showHidden;
            el.hiddenToggle.checked = saved.showHidden;
          }
          if (['name', 'size', 'date', 'type'].includes(saved.sortBy)) {
            state.sortBy = saved.sortBy;
            el.sortSelect.value = saved.sortBy;
          }
          if (typeof saved.search === 'string') {
            state.search = saved.search;
            el.searchInput.value = saved.search;
          }
          if (typeof saved.unsplashQuery === 'string' && saved.unsplashQuery.trim() && el.unsplashQueryInput) {
            el.unsplashQueryInput.value = saved.unsplashQuery;
          }
          if (saved.windowBounds) {
            applyWindowBounds(saved.windowBounds);
          }
          if (['normal', 'maximized', 'minimized', 'closed'].includes(saved.windowState)) {
            setExplorerWindowState(saved.windowState);
          }
          if (Array.isArray(saved.tabs) && saved.tabs.length) {
            state.tabs = saved.tabs.map((t) => {
              const history = Array.isArray(t.history) && t.history.length ? t.history : [t.path || ''];
              const idx = typeof t.historyIndex === 'number'
                ? Math.min(Math.max(0, t.historyIndex), history.length - 1)
                : history.length - 1;
              return {
                id: String(t.id || ('tab-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6))),
                type: t.type === 'git' ? 'git' : 'folder',
                path: String(t.path || ''),
                title: String(t.title || getFolderTitle(t.path || '')),
                history,
                historyIndex: idx,
              };
            });
            const hasActive = state.tabs.some((t) => t.id === saved.activeTabId);
            state.activeTabId = hasActive ? saved.activeTabId : state.tabs[0].id;
            renderTabs();
            syncExplorerTabView(getActiveTab());
          }
        } finally {
          isRestoringSession = false;
        }
      }

      const ok = await checkHealthAndLoad();

      if (saved) {
        isRestoringSession = true;
        try {
          const active = getActiveTab();
          if (active && active.type === 'git' && saved.gitActiveTab && ['changes', 'history', 'stashes'].includes(saved.gitActiveTab)) {
            switchGitTab(saved.gitActiveTab);
          }
          if (saved.wallpaperModalOpen) openWallpaperStudio();
          if (saved.serverModalOpen) openServerSettings();
          if (ok && saved.preview && saved.preview.relativePath !== undefined) {
            const match = state.entries.find((e) => e.relativePath === saved.preview.relativePath);
            const entry = match || {
              relativePath: saved.preview.relativePath,
              name: saved.preview.name || getFolderTitle(saved.preview.relativePath),
              path: saved.preview.path || saved.preview.relativePath,
              category: saved.preview.category || 'text',
            };
            await openPreview(entry, { initialMode: saved.preview.mode });
          }
        } finally {
          isRestoringSession = false;
        }
        saveSessionState();
      }
    }

    window.addEventListener('beforeunload', saveSessionState);
    bootApp();
  `;
}

/**
 * Generate the complete standalone HTML page for the Windows 11 File Explorer UI.
 */
function generateHtml() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Windows 11 — Local File Manager</title>
  <style>${renderStyles()}</style>
</head>
<body>
  ${renderBody()}
  <script>${renderClientScript()}</script>
</body>
</html>`;
}

module.exports = {
  renderStyles,
  renderBody,
  renderClientScript,
  generateHtml,
};
