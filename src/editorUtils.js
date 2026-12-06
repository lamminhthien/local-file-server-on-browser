const { escapeHtml } = require('./viewerUtils');

/**
 * Render Markdown text into safe HTML, preserving ```mermaid blocks
 * as .mermaid-block containers for client-side Mermaid rendering.
 */
function renderMarkdownToHtml(markdown) {
  const src = String(markdown || '').replace(/\r\n/g, '\n');
  const lines = src.split('\n');
  const out = [];
  let i = 0;

  function formatInline(text) {
    let s = escapeHtml(text);
    // Inline code first so inner syntax is not formatted
    const codeTokens = [];
    s = s.replace(/`([^`]+)`/g, (_, code) => {
      const idx = codeTokens.length;
      codeTokens.push('<code>' + code + '</code>');
      return '\u0000CODE' + idx + '\u0000';
    });
    // Images ![alt](url)
    s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+&quot;([^&]*)&quot;)?\)/g, (_, alt, url) => {
      const safeUrl = /^(https?:|data:image\/|\/api\/|\.\.?\/)/i.test(url) ? url : '#';
      return '<img src="' + safeUrl + '" alt="' + alt + '" style="max-width:100%;border-radius:8px;margin:6px 0;" />';
    });
    // Links [text](url)
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, url) => {
      const safeUrl = /^(https?:|mailto:|\/|#)/i.test(url) ? url : '#';
      return '<a href="' + safeUrl + '" target="_blank" rel="noopener noreferrer">' + label + '</a>';
    });
    // Bold, italic, strikethrough
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/__([^_]+)__/g, '<strong>$1</strong>');
    s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    s = s.replace(/~~([^~]+)~~/g, '<del>$1</del>');
    // Restore inline code
    s = s.replace(/\u0000CODE(\d+)\u0000/g, (_, idx) => codeTokens[Number(idx)] || '');
    return s;
  }

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code blocks ```lang
    const fenceMatch = line.match(/^```([a-zA-Z0-9_-]*)\s*$/);
    if (fenceMatch) {
      const lang = (fenceMatch[1] || '').toLowerCase();
      const codeLines = [];
      i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // consume closing ```
      const rawCode = codeLines.join('\n');
      if (lang === 'mermaid') {
        out.push(
          '<div class="mermaid-block">' +
            '<div class="mermaid-block-header">' +
              '<span>Mermaid Diagram</span>' +
              '<button type="button" class="editor-btn mermaid-copy-btn">Copy SVG</button>' +
            '</div>' +
            '<div class="mermaid-render" data-mermaid="' + escapeHtml(rawCode) + '">Rendering diagram...</div>' +
          '</div>'
        );
      } else {
        out.push(
          '<pre class="md-code-block">' +
            (lang ? '<div class="md-code-lang">' + escapeHtml(lang) + '</div>' : '') +
            '<code>' + escapeHtml(rawCode) + '</code>' +
          '</pre>'
        );
      }
      continue;
    }

    // Blank line
    if (!line.trim()) {
      i++;
      continue;
    }

    // Horizontal rule
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) {
      out.push('<hr />');
      i++;
      continue;
    }

    // Headings #..######
    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      out.push('<h' + level + '>' + formatInline(headingMatch[2].trim()) + '</h' + level + '>');
      i++;
      continue;
    }

    // Blockquote
    if (/^\s*>\s?/.test(line)) {
      const quoteLines = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
        quoteLines.push(lines[i].replace(/^\s*>\s?/, ''));
        i++;
      }
      out.push('<blockquote>' + quoteLines.map(formatInline).join('<br />') + '</blockquote>');
      continue;
    }

    // Markdown table
    if (
      line.includes('|') &&
      i + 1 < lines.length &&
      /^\s*\|?\s*[-:]+(\s*\|\s*[-:]+)+\s*\|?\s*$/.test(lines[i + 1])
    ) {
      const parseRow = (rowStr) =>
        rowStr
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim());

      const headers = parseRow(line);
      i += 2; // skip header and separator
      const rows = [];
      while (i < lines.length && lines[i].includes('|') && lines[i].trim()) {
        rows.push(parseRow(lines[i]));
        i++;
      }
      let tbl = '<table class="md-table"><thead><tr>';
      headers.forEach((h) => {
        tbl += '<th>' + formatInline(h) + '</th>';
      });
      tbl += '</tr></thead><tbody>';
      rows.forEach((r) => {
        tbl += '<tr>';
        headers.forEach((_, idx) => {
          tbl += '<td>' + formatInline(r[idx] || '') + '</td>';
        });
        tbl += '</tr>';
      });
      tbl += '</tbody></table>';
      out.push(tbl);
      continue;
    }

    // Unordered / Task list
    if (/^\s*[-*+]\s+/.test(line)) {
      let listHtml = '<ul>';
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        const item = lines[i].replace(/^\s*[-*+]\s+/, '');
        const taskMatch = item.match(/^\[( |x|X)\]\s+(.*)$/);
        if (taskMatch) {
          const checked = taskMatch[1].toLowerCase() === 'x' ? ' checked' : '';
          listHtml += '<li class="md-task"><input type="checkbox" disabled' + checked + ' /> ' + formatInline(taskMatch[2]) + '</li>';
        } else {
          listHtml += '<li>' + formatInline(item) + '</li>';
        }
        i++;
      }
      listHtml += '</ul>';
      out.push(listHtml);
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      let listHtml = '<ol>';
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        const item = lines[i].replace(/^\s*\d+\.\s+/, '');
        listHtml += '<li>' + formatInline(item) + '</li>';
        i++;
      }
      listHtml += '</ol>';
      out.push(listHtml);
      continue;
    }

    // Paragraph
    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^```/.test(lines[i]) &&
      !/^(#{1,6})\s+/.test(lines[i]) &&
      !/^\s*>\s?/.test(lines[i]) &&
      !/^\s*[-*+]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i])
    ) {
      paraLines.push(lines[i]);
      i++;
    }
    out.push('<p>' + paraLines.map(formatInline).join(' ') + '</p>');
  }

  return out.join('\n');
}

/**
 * CSS styles for Markdown/Mermaid editor, Built-in Office editors, and OnlyOffice Web integration.
 */
function renderEditorStyles() {
  return `
    .editor-shell { display: flex; flex-direction: column; width: 100%; height: 100%; background: var(--bg); }
    .editor-toolbar {
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
      padding: 8px 12px; background: var(--panel-2); border-bottom: 1px solid var(--border); flex-wrap: wrap;
    }
    .editor-toolbar-group { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .editor-btn {
      background: var(--bg); color: var(--text); border: 1px solid var(--border);
      border-radius: 6px; padding: 5px 10px; font-size: 12px; cursor: pointer;
    }
    .editor-btn:hover { border-color: var(--accent); }
    .editor-btn.active { background: var(--accent); color: #0b1120; border-color: var(--accent); font-weight: 600; }
    .editor-btn.save-btn { background: #10b981; color: #042f2e; border-color: #10b981; font-weight: 600; }
    .editor-btn.save-btn:hover { filter: brightness(1.08); }
    .editor-dirty { font-size: 11px; color: #fbbf24; font-weight: 600; display: none; }
    .editor-dirty.visible { display: inline-block; }

    /* Markdown & Mermaid */
    .md-workspace { display: flex; flex: 1; min-height: 0; overflow: hidden; }
    .md-editor-pane { flex: 1; display: flex; flex-direction: column; border-right: 1px solid var(--border); min-width: 0; }
    .md-textarea {
      flex: 1; width: 100%; resize: none; border: none; outline: none; padding: 16px;
      background: #0b1120; color: #e2e8f0; font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 13px; line-height: 1.6;
    }
    .md-preview-pane { flex: 1; overflow: auto; padding: 20px 26px; background: var(--bg); min-width: 0; }
    .md-prose { max-width: 860px; margin: 0 auto; color: var(--text); line-height: 1.65; font-size: 14px; }
    .md-prose h1, .md-prose h2, .md-prose h3, .md-prose h4 { margin: 18px 0 10px; color: #f8fafc; border-bottom: 1px solid rgba(51,65,85,0.5); padding-bottom: 4px; }
    .md-prose p { margin: 8px 0; }
    .md-prose a { color: var(--accent); }
    .md-prose code { background: rgba(148,163,184,0.16); padding: 2px 5px; border-radius: 4px; font-size: 12.5px; }
    .md-prose blockquote { border-left: 3px solid var(--accent); margin: 10px 0; padding: 4px 12px; color: var(--muted); background: rgba(56,189,248,0.06); border-radius: 0 6px 6px 0; }
    .md-prose ul, .md-prose ol { margin: 8px 0; padding-left: 22px; }
    .md-prose li.md-task { list-style: none; margin-left: -18px; }
    .md-prose hr { border: none; border-top: 1px solid var(--border); margin: 16px 0; }
    .md-code-block { position: relative; background: #0b1120; border: 1px solid var(--border); border-radius: 8px; padding: 12px; overflow-x: auto; margin: 10px 0; }
    .md-code-block code { background: none; padding: 0; color: #e2e8f0; font-size: 12.5px; }
    .md-code-lang { font-size: 10px; text-transform: uppercase; color: var(--muted); margin-bottom: 6px; }
    .md-table { width: 100%; border-collapse: collapse; margin: 12px 0; font-size: 13px; }
    .md-table th, .md-table td { border: 1px solid var(--border); padding: 7px 10px; text-align: left; }
    .md-table th { background: var(--panel-2); color: #f8fafc; }

    .mermaid-block { border: 1px solid var(--border); border-radius: 10px; background: #0f172a; margin: 14px 0; overflow: hidden; }
    .mermaid-block-header {
      display: flex; align-items: center; justify-content: space-between; padding: 6px 12px;
      background: var(--panel-2); border-bottom: 1px solid var(--border); font-size: 11px; color: var(--muted);
    }
    .mermaid-render { padding: 16px; overflow: auto; text-align: center; }
    .mermaid-render svg { max-width: 100%; height: auto; }
    .mermaid-error { color: #fca5a5; font-size: 12px; text-align: left; white-space: pre-wrap; }

    /* Built-in Office Editors */
    .docx-editor-scroll { flex: 1; overflow: auto; background: #1e293b; padding: 24px; }
    .docx-editor-page {
      max-width: 820px; min-height: 900px; margin: 0 auto; background: #ffffff; color: #0f172a;
      padding: 44px 52px; border-radius: 6px; box-shadow: 0 12px 32px rgba(0,0,0,0.35);
      outline: none; line-height: 1.65; font-size: 14px;
    }
    .docx-editor-page p, .docx-editor-page h1, .docx-editor-page h2, .docx-editor-page h3 { margin: 0 0 10px; }

    .xlsx-editor-table td[contenteditable="true"] { cursor: text; min-width: 80px; }
    .xlsx-editor-table td[contenteditable="true"]:focus { outline: 2px solid var(--accent); background: rgba(56,189,248,0.1); }

    .pptx-editor-layout { display: flex; flex: 1; min-height: 0; overflow: hidden; }
    .pptx-editor-sidebar { width: 170px; overflow-y: auto; border-right: 1px solid var(--border); background: var(--panel-2); padding: 10px; display: flex; flex-direction: column; gap: 8px; }
    .pptx-thumb { padding: 8px 10px; border-radius: 6px; border: 1px solid var(--border); background: var(--bg); cursor: pointer; font-size: 12px; text-align: left; color: var(--text); }
    .pptx-thumb.active { border-color: var(--accent); background: rgba(56,189,248,0.14); }
    .pptx-editor-stage { flex: 1; overflow: auto; padding: 24px; display: flex; justify-content: center; align-items: flex-start; }
    .pptx-editor-card { width: 100%; max-width: 780px; background: #ffffff; color: #0f172a; border-radius: 10px; padding: 28px; box-shadow: 0 12px 32px rgba(0,0,0,0.35); display: flex; flex-direction: column; gap: 14px; }
    .pptx-editor-input { width: 100%; border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px 10px; font-size: 14px; color: #0f172a; background: #f8fafc; font-family: inherit; }
    .pptx-editor-textarea { width: 100%; min-height: 220px; border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px; font-size: 14px; color: #0f172a; background: #f8fafc; font-family: inherit; line-height: 1.5; resize: vertical; }

    /* OnlyOffice Web */
    .onlyoffice-mount { flex: 1; width: 100%; height: 100%; min-height: 520px; border: none; background: #1e293b; }
    .onlyoffice-setup { flex: 1; overflow: auto; padding: 24px; display: flex; justify-content: center; align-items: flex-start; }
    .onlyoffice-card {
      width: 100%; max-width: 680px; background: var(--panel); border: 1px solid var(--border);
      border-radius: 12px; padding: 22px; display: flex; flex-direction: column; gap: 14px;
    }
    .onlyoffice-field { display: flex; flex-direction: column; gap: 5px; font-size: 12px; color: var(--muted); }
    .onlyoffice-field input {
      background: var(--bg); color: var(--text); border: 1px solid var(--border);
      border-radius: 6px; padding: 8px 10px; font-size: 13px;
    }
    .onlyoffice-code {
      background: #0b1120; border: 1px solid var(--border); border-radius: 8px; padding: 10px 12px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; color: #7dd3fc;
      overflow-x: auto; white-space: pre-wrap; word-break: break-all;
    }
  `;
}

/**
 * Client-side JavaScript for ZIP repacking, Markdown+Mermaid editing,
 * Built-in Office editors, and OnlyOffice Web integration.
 */
function renderEditorClientScript() {
  return `
    ${renderMarkdownToHtml.toString()}

    let mermaidLoadPromise = null;
    function ensureMermaidLoaded() {
      if (window.mermaid) return Promise.resolve(window.mermaid);
      if (mermaidLoadPromise) return mermaidLoadPromise;
      mermaidLoadPromise = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js';
        script.onload = () => {
          if (window.mermaid) {
            window.mermaid.initialize({ startOnLoad: false, theme: 'dark', securityLevel: 'loose' });
            resolve(window.mermaid);
          } else {
            reject(new Error('Mermaid library failed to initialize.'));
          }
        };
        script.onerror = () => reject(new Error('Could not load Mermaid from CDN (check internet connection).'));
        document.head.appendChild(script);
      });
      return mermaidLoadPromise;
    }

    let mermaidRenderSeq = 0;
    async function renderMermaidDiagrams(container) {
      const blocks = container.querySelectorAll('.mermaid-render[data-mermaid]');
      if (!blocks.length) return;
      let mermaidApi;
      try {
        mermaidApi = await ensureMermaidLoaded();
      } catch (err) {
        blocks.forEach((el) => {
          el.innerHTML = '<div class="mermaid-error">' + escapeHtml(err.message) + '</div><pre style="text-align:left;margin-top:8px;color:#cbd5e1">' + escapeHtml(el.getAttribute('data-mermaid') || '') + '</pre>';
        });
        return;
      }

      for (const el of blocks) {
        const code = el.getAttribute('data-mermaid') || '';
        const id = 'mermaid-svg-' + (++mermaidRenderSeq);
        try {
          const result = await mermaidApi.render(id, code);
          el.innerHTML = result.svg;
        } catch (err) {
          const orphan = document.getElementById('d' + id);
          if (orphan) orphan.remove();
          el.innerHTML = '<div class="mermaid-error">Mermaid syntax error: ' + escapeHtml(err.message || String(err)) + '</div><pre style="text-align:left;margin-top:8px;color:#cbd5e1">' + escapeHtml(code) + '</pre>';
        }
      }

      container.querySelectorAll('.mermaid-copy-btn').forEach((btn) => {
        btn.onclick = () => {
          const box = btn.closest('.mermaid-block');
          const svg = box ? box.querySelector('.mermaid-render svg') : null;
          if (!svg) {
            showToast('No rendered SVG to copy');
            return;
          }
          copyText(svg.outerHTML, 'Mermaid SVG copied');
        };
      });
    }

    // CRC32 + ZIP repacker for .docx / .xlsx / .pptx direct saving
    const crcTable = (() => {
      const table = new Uint32Array(256);
      for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) {
          c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
        }
        table[n] = c >>> 0;
      }
      return table;
    })();

    function computeCrc32(bytes) {
      let crc = 0xffffffff;
      for (let i = 0; i < bytes.length; i++) {
        crc = crcTable[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
      }
      return (crc ^ 0xffffffff) >>> 0;
    }

    async function deflateBytes(bytes) {
      if (typeof CompressionStream === 'undefined') {
        return { method: 0, data: bytes };
      }
      try {
        const cs = new CompressionStream('deflate-raw');
        const writer = cs.writable.getWriter();
        writer.write(bytes);
        writer.close();
        const compressed = await new Response(cs.readable).arrayBuffer();
        return { method: 8, data: new Uint8Array(compressed) };
      } catch {
        return { method: 0, data: bytes };
      }
    }

    async function zipOpenXml(fileMap) {
      const encoder = new TextEncoder();
      const localParts = [];
      const centralParts = [];
      let offset = 0;

      for (const [name, rawData] of fileMap.entries()) {
        const nameBytes = encoder.encode(name);
        const uncompressed = rawData instanceof Uint8Array ? rawData : new Uint8Array(rawData);
        const crc = computeCrc32(uncompressed);
        const { method, data: compressed } = await deflateBytes(uncompressed);

        const localHeader = new Uint8Array(30 + nameBytes.length);
        const lv = new DataView(localHeader.buffer);
        lv.setUint32(0, 0x04034b50, true);
        lv.setUint16(4, 20, true);
        lv.setUint16(6, 0x0800, true); // UTF-8
        lv.setUint16(8, method, true);
        lv.setUint16(10, 0, true);
        lv.setUint16(12, 0, true);
        lv.setUint32(14, crc, true);
        lv.setUint32(18, compressed.length, true);
        lv.setUint32(22, uncompressed.length, true);
        lv.setUint16(26, nameBytes.length, true);
        lv.setUint16(28, 0, true);
        localHeader.set(nameBytes, 30);

        localParts.push(localHeader, compressed);

        const centralHeader = new Uint8Array(46 + nameBytes.length);
        const cv = new DataView(centralHeader.buffer);
        cv.setUint32(0, 0x02014b50, true);
        cv.setUint16(4, 20, true);
        cv.setUint16(6, 20, true);
        cv.setUint16(8, 0x0800, true);
        cv.setUint16(10, method, true);
        cv.setUint16(12, 0, true);
        cv.setUint16(14, 0, true);
        cv.setUint32(16, crc, true);
        cv.setUint32(20, compressed.length, true);
        cv.setUint32(24, uncompressed.length, true);
        cv.setUint16(28, nameBytes.length, true);
        cv.setUint16(30, 0, true);
        cv.setUint16(32, 0, true);
        cv.setUint16(34, 0, true);
        cv.setUint16(36, 0, true);
        cv.setUint32(38, 0, true);
        cv.setUint32(42, offset, true);
        centralHeader.set(nameBytes, 46);
        centralParts.push(centralHeader);

        offset += localHeader.length + compressed.length;
      }

      const centralSize = centralParts.reduce((sum, p) => sum + p.length, 0);
      const eocd = new Uint8Array(22);
      const ev = new DataView(eocd.buffer);
      ev.setUint32(0, 0x06054b50, true);
      ev.setUint16(4, 0, true);
      ev.setUint16(6, 0, true);
      ev.setUint16(8, fileMap.size, true);
      ev.setUint16(10, fileMap.size, true);
      ev.setUint32(12, centralSize, true);
      ev.setUint32(16, offset, true);
      ev.setUint16(20, 0, true);

      const totalSize = offset + centralSize + eocd.length;
      const result = new Uint8Array(totalSize);
      let cursor = 0;
      for (const part of localParts) { result.set(part, cursor); cursor += part.length; }
      for (const part of centralParts) { result.set(part, cursor); cursor += part.length; }
      result.set(eocd, cursor);
      return result;
    }

    async function saveFileToServer(relativePath, body, contentType = 'application/octet-stream') {
      const res = await fetch(buildApiUrl('/api/file', { path: relativePath }), {
        method: 'PUT',
        headers: { 'Content-Type': contentType },
        body,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || res.statusText || 'Failed to save file');
      }
      return data;
    }

    function escapeXmlText(text) {
      return String(text || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
    }

    function renderMarkdownEditor(container, initialText, entry) {
      let currentMode = 'split';
      let currentText = initialText;
      let isDirty = false;
      let previewTimer = null;

      const shell = document.createElement('div');
      shell.className = 'editor-shell';

      const toolbar = document.createElement('div');
      toolbar.className = 'editor-toolbar';
      toolbar.innerHTML =
        '<div class="editor-toolbar-group">' +
          '<button type="button" class="editor-btn" data-mode="preview">Preview</button>' +
          '<button type="button" class="editor-btn active" data-mode="split">Split</button>' +
          '<button type="button" class="editor-btn" data-mode="edit">Edit</button>' +
          '<span style="width:1px;height:18px;background:var(--border);margin:0 4px"></span>' +
          '<button type="button" class="editor-btn" data-snippet="bold" title="Bold"><b>B</b></button>' +
          '<button type="button" class="editor-btn" data-snippet="italic" title="Italic"><i>I</i></button>' +
          '<button type="button" class="editor-btn" data-snippet="h2" title="Heading 2">H2</button>' +
          '<button type="button" class="editor-btn" data-snippet="table" title="Insert Table">Table</button>' +
          '<button type="button" class="editor-btn" data-snippet="mermaid" title="Insert Mermaid Diagram">+ Mermaid</button>' +
        '</div>' +
        '<div class="editor-toolbar-group">' +
          '<span class="editor-dirty">● Unsaved</span>' +
          '<button type="button" class="editor-btn save-btn">💾 Save (Ctrl+S)</button>' +
        '</div>';

      const workspace = document.createElement('div');
      workspace.className = 'md-workspace';

      const editorPane = document.createElement('div');
      editorPane.className = 'md-editor-pane';
      const textarea = document.createElement('textarea');
      textarea.className = 'md-textarea';
      textarea.value = currentText;
      textarea.spellcheck = false;
      editorPane.appendChild(textarea);

      const previewPane = document.createElement('div');
      previewPane.className = 'md-preview-pane';
      const prose = document.createElement('div');
      prose.className = 'md-prose';
      previewPane.appendChild(prose);

      workspace.appendChild(editorPane);
      workspace.appendChild(previewPane);
      shell.appendChild(toolbar);
      shell.appendChild(workspace);
      container.innerHTML = '';
      container.appendChild(shell);

      const dirtyBadge = toolbar.querySelector('.editor-dirty');
      const saveBtn = toolbar.querySelector('.save-btn');

      function updatePreview() {
        prose.innerHTML = renderMarkdownToHtml(textarea.value);
        renderMermaidDiagrams(prose);
      }

      function applyMode(mode) {
        currentMode = mode;
        toolbar.querySelectorAll('[data-mode]').forEach((b) => {
          b.classList.toggle('active', b.getAttribute('data-mode') === mode);
        });
        editorPane.style.display = mode === 'preview' ? 'none' : 'flex';
        previewPane.style.display = mode === 'edit' ? 'none' : 'block';
        if (mode !== 'edit') updatePreview();
      }

      function insertSnippet(type) {
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const selected = textarea.value.slice(start, end) || 'text';
        let replacement = selected;
        if (type === 'bold') replacement = '**' + selected + '**';
        else if (type === 'italic') replacement = '*' + selected + '*';
        else if (type === 'h2') replacement = '\\n## ' + selected + '\\n';
        else if (type === 'table') {
          replacement = '\\n| Column 1 | Column 2 |\\n| --- | --- |\\n| Value 1 | Value 2 |\\n';
        } else if (type === 'mermaid') {
          replacement = '\\n\`\`\`mermaid\\nflowchart TD\\n  A[Start] --> B{Decision}\\n  B -->|Yes| C[Done]\\n  B -->|No| D[Retry]\\n\`\`\`\\n';
        }
        textarea.setRangeText(replacement, start, end, 'end');
        textarea.focus();
        textarea.dispatchEvent(new Event('input'));
      }

      async function saveMarkdown() {
        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving...';
        try {
          await saveFileToServer(entry.relativePath, textarea.value, 'text/markdown; charset=utf-8');
          isDirty = false;
          dirtyBadge.classList.remove('visible');
          showToast('Saved ' + entry.name);
        } catch (err) {
          showToast('Save failed: ' + err.message);
        } finally {
          saveBtn.disabled = false;
          saveBtn.textContent = '💾 Save (Ctrl+S)';
        }
      }

      toolbar.querySelectorAll('[data-mode]').forEach((btn) => {
        btn.onclick = () => applyMode(btn.getAttribute('data-mode'));
      });
      toolbar.querySelectorAll('[data-snippet]').forEach((btn) => {
        btn.onclick = () => insertSnippet(btn.getAttribute('data-snippet'));
      });
      saveBtn.onclick = saveMarkdown;

      textarea.addEventListener('input', () => {
        currentText = textarea.value;
        isDirty = true;
        dirtyBadge.classList.add('visible');
        clearTimeout(previewTimer);
        previewTimer = setTimeout(() => {
          if (currentMode !== 'edit') updatePreview();
        }, 320);
      });

      shell._saveHandler = saveMarkdown;
      container._activeSaveHandler = saveMarkdown;
      updatePreview();
    }

    async function renderCsvEditor(container, text, entry) {
      const parsed = parseCsv(text);
      const rows = parsed.rows.length ? parsed.rows.map((r) => [...r]) : [['']];
      const delimiter = parsed.delimiter || ',';

      const shell = document.createElement('div');
      shell.className = 'editor-shell';

      const toolbar = document.createElement('div');
      toolbar.className = 'editor-toolbar';
      toolbar.innerHTML =
        '<div class="editor-toolbar-group">' +
          '<button type="button" class="editor-btn" data-action="add-row">+ Row</button>' +
          '<button type="button" class="editor-btn" data-action="add-col">+ Column</button>' +
        '</div>' +
        '<div class="editor-toolbar-group">' +
          '<span class="editor-dirty">● Unsaved</span>' +
          '<button type="button" class="editor-btn save-btn">💾 Save CSV</button>' +
        '</div>';

      const scroll = document.createElement('div');
      scroll.className = 'table-scroll';
      const table = document.createElement('table');
      table.className = 'data-table xlsx-editor-table';
      const dirtyBadge = toolbar.querySelector('.editor-dirty');

      function rebuildTable() {
        const colCount = Math.max(1, ...rows.map((r) => r.length));
        table.innerHTML = '';
        const thead = document.createElement('thead');
        const hr = document.createElement('tr');
        const corner = document.createElement('th');
        corner.className = 'row-num';
        corner.textContent = '#';
        hr.appendChild(corner);
        for (let c = 0; c < colCount; c++) {
          const th = document.createElement('th');
          th.textContent = indexToColumnRef(c);
          hr.appendChild(th);
        }
        thead.appendChild(hr);
        table.appendChild(thead);

        const tbody = document.createElement('tbody');
        rows.forEach((row, rIdx) => {
          const tr = document.createElement('tr');
          const num = document.createElement('td');
          num.className = 'row-num';
          num.textContent = String(rIdx + 1);
          tr.appendChild(num);
          for (let cIdx = 0; cIdx < colCount; cIdx++) {
            const td = document.createElement('td');
            td.contentEditable = 'true';
            td.textContent = row[cIdx] !== undefined ? String(row[cIdx]) : '';
            td.addEventListener('input', () => {
              rows[rIdx][cIdx] = td.textContent;
              dirtyBadge.classList.add('visible');
            });
            tr.appendChild(td);
          }
          tbody.appendChild(tr);
        });
        table.appendChild(tbody);
      }

      async function saveCsv() {
        const csvText = rows
          .map((row) =>
            row
              .map((cell) => {
                const s = String(cell ?? '');
                if (s.includes(delimiter) || s.includes('"') || s.includes('\\n')) {
                  return '"' + s.replace(/"/g, '""') + '"';
                }
                return s;
              })
              .join(delimiter)
          )
          .join('\\n');
        await saveFileToServer(entry.relativePath, csvText, 'text/csv; charset=utf-8');
        dirtyBadge.classList.remove('visible');
        showToast('Saved ' + entry.name);
      }

      toolbar.querySelector('[data-action="add-row"]').onclick = () => {
        const cols = Math.max(1, ...rows.map((r) => r.length));
        rows.push(new Array(cols).fill(''));
        dirtyBadge.classList.add('visible');
        rebuildTable();
      };
      toolbar.querySelector('[data-action="add-col"]').onclick = () => {
        rows.forEach((r) => r.push(''));
        dirtyBadge.classList.add('visible');
        rebuildTable();
      };
      toolbar.querySelector('.save-btn').onclick = saveCsv;
      container._activeSaveHandler = saveCsv;

      scroll.appendChild(table);
      shell.appendChild(toolbar);
      shell.appendChild(scroll);
      container.innerHTML = '';
      container.appendChild(shell);
      rebuildTable();
    }

    let officeZipPromise;
    function loadOfficeZip() {
      if (window.JSZip) return Promise.resolve(window.JSZip);
      if (!officeZipPromise) {
        officeZipPromise = new Promise((resolve, reject) => {
          const script = document.createElement('script');
          script.src = buildApiUrl('/api/office/jszip');
          script.onload = () => window.JSZip ? resolve(window.JSZip) : reject(new Error('JSZip failed to initialize.'));
          script.onerror = () => reject(new Error('Could not load the local Office library.'));
          document.head.appendChild(script);
        }).catch((err) => { officeZipPromise = null; throw err; });
      }
      return officeZipPromise;
    }

    async function renderLocalOfficeEditor(container, arrayBuffer, entry) {
      container._activeSaveHandler = null;
      if (!['.docx', '.xlsx', '.pptx'].includes(entry.extension)) {
        container.innerHTML = '<div class="empty">The local editor supports .docx, .xlsx and .pptx only. Convert this file to one of these formats first.</div>';
        return;
      }

      const JSZip = await loadOfficeZip();
      const zip = await JSZip.loadAsync(arrayBuffer);
      const xmlNamespace = 'http://www.w3.org/XML/1998/namespace';
      const wordNamespace = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
      const sheetNamespace = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
      const drawingNamespace = 'http://schemas.openxmlformats.org/drawingml/2006/main';
      const parts = [];
      const changes = new Set();
      let sharedStrings = [];

      async function readXml(name) {
        const file = zip.file(name);
        if (!file) throw new Error('Missing Office document part: ' + name);
        const xml = parseXmlString(await file.async('string'));
        if (xml.getElementsByTagName('parsererror').length) throw new Error('Invalid XML in ' + name);
        return xml;
      }

      if (entry.extension === '.docx') {
        parts.push({ name: 'Document', path: 'word/document.xml', xml: await readXml('word/document.xml') });
      } else {
        const pattern = entry.extension === '.xlsx'
          ? /^xl\\/worksheets\\/sheet\\d+\\.xml$/
          : /^ppt\\/slides\\/slide\\d+\\.xml$/;
        const paths = Object.keys(zip.files).filter((name) => pattern.test(name)).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
        for (const name of paths) parts.push({ name: name.split('/').pop(), path: name, xml: await readXml(name) });
        if (!parts.length) throw new Error('No editable sheets or slides were found.');
        if (entry.extension === '.xlsx' && zip.file('xl/sharedStrings.xml')) {
          const strings = await readXml('xl/sharedStrings.xml');
          sharedStrings = Array.from(strings.getElementsByTagNameNS(sheetNamespace, 'si')).map((si) =>
            Array.from(si.getElementsByTagNameNS(sheetNamespace, 't')).map((node) => node.textContent).join('')
          );
        }
      }

      const shell = document.createElement('div');
      shell.className = 'editor-shell';
      const toolbar = document.createElement('div');
      toolbar.className = 'editor-toolbar';
      toolbar.innerHTML = '<span>Basic text and existing cells only. Formatting and layout are not editable; formulas are read-only and recalculate in a spreadsheet app. Downloads a copy; signatures may become invalid.</span>' +
        '<button type="button" class="editor-btn save-btn">Download edited copy</button>';
      const content = document.createElement('div');
      content.className = 'onlyoffice-setup';
      const list = document.createElement('div');
      list.className = 'onlyoffice-card';
      content.appendChild(list);
      shell.appendChild(toolbar);
      shell.appendChild(content);
      container.innerHTML = '';
      container.appendChild(shell);

      function addInput(label, value, onChange, readOnly = false) {
        const wrapper = document.createElement('label');
        wrapper.className = 'onlyoffice-field';
        const caption = document.createElement('span');
        caption.textContent = label;
        const input = document.createElement('textarea');
        input.className = 'pptx-editor-textarea';
        input.style.minHeight = '44px';
        input.value = value;
        input.readOnly = readOnly;
        input.addEventListener('input', () => onChange(input.value));
        wrapper.appendChild(caption);
        wrapper.appendChild(input);
        list.appendChild(wrapper);
      }

      for (const part of parts) {
        const heading = document.createElement('strong');
        heading.textContent = part.name;
        list.appendChild(heading);
        if (entry.extension !== '.xlsx') {
          const ns = entry.extension === '.docx' ? wordNamespace : drawingNamespace;
          const nodes = Array.from(part.xml.getElementsByTagNameNS(ns, 't'));
          nodes.forEach((node, index) => addInput('Text run ' + (index + 1), node.textContent, (value) => {
            node.textContent = value;
            node.setAttributeNS(xmlNamespace, 'xml:space', 'preserve');
            changes.add(part);
          }));
        } else {
          const cells = Array.from(part.xml.getElementsByTagNameNS(sheetNamespace, 'c'));
          cells.forEach((cell) => {
            const type = cell.getAttribute('t') || '';
            const formula = cell.getElementsByTagNameNS(sheetNamespace, 'f')[0];
            const valueNode = cell.getElementsByTagNameNS(sheetNamespace, 'v')[0];
            let value = valueNode ? valueNode.textContent : '';
            if (type === 's') value = sharedStrings[Number(value)] || '';
            if (type === 'inlineStr') {
              value = Array.from(cell.getElementsByTagNameNS(sheetNamespace, 't')).map((node) => node.textContent).join('');
            }
            const readOnly = Boolean(formula) || !['', 'n', 's', 'inlineStr', 'str'].includes(type);
            addInput((cell.getAttribute('r') || 'Cell') + (readOnly ? ' (read-only)' : ''), value, (next) => {
              const children = Array.from(cell.childNodes);
              children.forEach((node) => {
                if (node.nodeType === 1 && node.namespaceURI === sheetNamespace && ['v', 'is'].includes(node.localName)) cell.removeChild(node);
              });
              const extension = Array.from(cell.childNodes).find((node) => node.nodeType === 1 && node.namespaceURI === sheetNamespace && node.localName === 'extLst') || null;
              if ((type === '' || type === 'n') && /^-?(?:\\d+\\.?\\d*|\\.\\d+)(?:[eE][+-]?\\d+)?$/.test(next.trim())) {
                cell.removeAttribute('t');
                const v = part.xml.createElementNS(sheetNamespace, 'v');
                v.textContent = next.trim();
                cell.insertBefore(v, extension);
              } else {
                cell.setAttribute('t', 'inlineStr');
                const inline = part.xml.createElementNS(sheetNamespace, 'is');
                const text = part.xml.createElementNS(sheetNamespace, 't');
                text.setAttributeNS(xmlNamespace, 'xml:space', 'preserve');
                text.textContent = next;
                inline.appendChild(text);
                cell.insertBefore(inline, extension);
              }
              changes.add(part);
            }, readOnly);
          });
        }
      }

      async function downloadCopy() {
        const button = toolbar.querySelector('.save-btn');
        button.disabled = true;
        try {
          for (const part of changes) zip.file(part.path, new XMLSerializer().serializeToString(part.xml));
          if (entry.extension === '.xlsx' && changes.size && zip.file('xl/workbook.xml')) {
            const workbook = await readXml('xl/workbook.xml');
            let calc = workbook.getElementsByTagNameNS(sheetNamespace, 'calcPr')[0];
            if (!calc) {
              calc = workbook.createElementNS(sheetNamespace, 'calcPr');
              const following = Array.from(workbook.documentElement.childNodes).find((node) =>
                node.nodeType === 1 && node.namespaceURI === sheetNamespace && ['oleSize', 'customWorkbookViews', 'pivotCaches', 'smartTagPr', 'smartTagTypes', 'webPublishing', 'fileRecoveryPr', 'webPublishObjects', 'extLst'].includes(node.localName)
              ) || null;
              workbook.documentElement.insertBefore(calc, following);
            }
            calc.setAttribute('fullCalcOnLoad', '1');
            calc.setAttribute('forceFullCalc', '1');
            zip.file('xl/workbook.xml', new XMLSerializer().serializeToString(workbook));
          }
          const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = entry.name.slice(0, -entry.extension.length) + ' (edited)' + entry.extension;
          document.body.appendChild(link);
          link.click();
          link.remove();
          setTimeout(() => URL.revokeObjectURL(url), 60000);
          showToast('Downloaded an edited copy; the original is unchanged.');
        } catch (err) {
          showToast('Download failed: ' + err.message);
        } finally {
          button.disabled = false;
        }
      }
      toolbar.querySelector('.save-btn').onclick = downloadCopy;
      container._activeSaveHandler = downloadCopy;
    }

    async function renderWordEditor(container, arrayBuffer, entry, downloadUrl) {
      if (entry.extension === '.doc') {
        renderUnsupportedOfficeNotice(
          container,
          entry,
          downloadUrl,
          'Legacy binary .doc files require OnlyOffice Web to edit directly. Switch to OnlyOffice Web tab above.'
        );
        return;
      }

      const files = await unzipOpenXml(arrayBuffer);
      const docXml = readZipText(files, 'word/document.xml');
      if (!docXml) throw new Error('Could not find word/document.xml inside this .docx file.');
      const doc = parseXmlString(docXml);

      const shell = document.createElement('div');
      shell.className = 'editor-shell';
      const toolbar = document.createElement('div');
      toolbar.className = 'editor-toolbar';
      toolbar.innerHTML =
        '<div class="editor-toolbar-group">' +
          '<button type="button" class="editor-btn" data-cmd="bold"><b>B</b></button>' +
          '<button type="button" class="editor-btn" data-cmd="italic"><i>I</i></button>' +
          '<button type="button" class="editor-btn" data-cmd="underline"><u>U</u></button>' +
          '<button type="button" class="editor-btn" data-cmd="formatBlock" data-val="H1">H1</button>' +
          '<button type="button" class="editor-btn" data-cmd="formatBlock" data-val="H2">H2</button>' +
          '<button type="button" class="editor-btn" data-cmd="formatBlock" data-val="P">P</button>' +
        '</div>' +
        '<div class="editor-toolbar-group">' +
          '<span class="editor-dirty">● Unsaved</span>' +
          '<button type="button" class="editor-btn save-btn">💾 Save .docx</button>' +
        '</div>';

      const scroll = document.createElement('div');
      scroll.className = 'docx-editor-scroll';
      const page = document.createElement('div');
      page.className = 'docx-editor-page';
      page.contentEditable = 'true';

      const body = findDescendantElements(doc.documentElement, 'body')[0];
      const paragraphs = body ? findChildElements(body, 'p') : findDescendantElements(doc.documentElement, 'p');
      paragraphs.forEach((pEl) => {
        const text = findDescendantElements(pEl, 't').map((t) => t.textContent || '').join('');
        const pStyleEl = findDescendantElements(pEl, 'pStyle')[0];
        const styleVal = pStyleEl ? getXmlAttr(pStyleEl, 'val') : '';
        let tag = 'p';
        if (/^Heading1|^Title/i.test(styleVal)) tag = 'h1';
        else if (/^Heading2/i.test(styleVal)) tag = 'h2';
        else if (/^Heading3/i.test(styleVal)) tag = 'h3';
        const el = document.createElement(tag);
        el.textContent = text || '';
        if (!text) el.innerHTML = '<br />';
        page.appendChild(el);
      });

      if (!page.childNodes.length) {
        page.innerHTML = '<p><br /></p>';
      }

      const dirtyBadge = toolbar.querySelector('.editor-dirty');
      const saveBtn = toolbar.querySelector('.save-btn');
      page.addEventListener('input', () => dirtyBadge.classList.add('visible'));

      toolbar.querySelectorAll('[data-cmd]').forEach((btn) => {
        btn.onclick = () => {
          document.execCommand(btn.getAttribute('data-cmd'), false, btn.getAttribute('data-val') || null);
          page.focus();
          dirtyBadge.classList.add('visible');
        };
      });

      async function saveDocx() {
        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving...';
        try {
          const blocks = Array.from(page.children).length ? Array.from(page.children) : [page];
          const pXmlList = blocks.map((node) => {
            const tag = node.tagName ? node.tagName.toUpperCase() : 'P';
            const style = tag === 'H1' ? 'Heading1' : tag === 'H2' ? 'Heading2' : tag === 'H3' ? 'Heading3' : '';
            const pPr = style ? '<w:pPr><w:pStyle w:val="' + style + '"/></w:pPr>' : '';
            const text = (node.innerText || node.textContent || '').replace(/\\u00a0/g, ' ');
            return '<w:p>' + pPr + '<w:r><w:t xml:space="preserve">' + escapeXmlText(text) + '</w:t></w:r></w:p>';
          });
          const newDocXml =
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
            '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
              '<w:body>' + pXmlList.join('') + '<w:sectPr/></w:body>' +
            '</w:document>';
          files.set('word/document.xml', new TextEncoder().encode(newDocXml));
          const zipped = await zipOpenXml(files);
          await saveFileToServer(entry.relativePath, zipped, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
          dirtyBadge.classList.remove('visible');
          showToast('Saved ' + entry.name);
        } catch (err) {
          showToast('Save failed: ' + err.message);
        } finally {
          saveBtn.disabled = false;
          saveBtn.textContent = '💾 Save .docx';
        }
      }

      saveBtn.onclick = saveDocx;
      container._activeSaveHandler = saveDocx;
      scroll.appendChild(page);
      shell.appendChild(toolbar);
      shell.appendChild(scroll);
      container.innerHTML = '';
      container.appendChild(shell);
    }

    async function renderExcelEditor(container, arrayBuffer, entry, downloadUrl) {
      if (entry.extension === '.xls') {
        renderUnsupportedOfficeNotice(
          container,
          entry,
          downloadUrl,
          'Legacy binary .xls files require OnlyOffice Web to edit directly. Switch to OnlyOffice Web tab above.'
        );
        return;
      }

      const files = await unzipOpenXml(arrayBuffer);
      const sharedStrings = [];
      const sstXml = readZipText(files, 'xl/sharedStrings.xml');
      if (sstXml) {
        const sstDoc = parseXmlString(sstXml);
        findDescendantElements(sstDoc.documentElement, 'si').forEach((si) => {
          sharedStrings.push(findDescendantElements(si, 't').map((t) => t.textContent || '').join(''));
        });
      }

      const sheetEntries = Array.from(files.keys())
        .filter((k) => /^xl\\/worksheets\\/sheet\\d+\\.xml$/i.test(k))
        .sort()
        .map((path, idx) => ({ name: 'Sheet ' + (idx + 1), path }));

      if (!sheetEntries.length) throw new Error('No worksheets found in this workbook.');

      const workbookXml = readZipText(files, 'xl/workbook.xml');
      if (workbookXml) {
        const wbDoc = parseXmlString(workbookXml);
        const wbSheets = findDescendantElements(wbDoc.documentElement, 'sheet');
        wbSheets.forEach((s, i) => {
          if (sheetEntries[i] && getXmlAttr(s, 'name')) sheetEntries[i].name = getXmlAttr(s, 'name');
        });
      }

      const sheetDataMap = new Map();
      sheetEntries.forEach((se) => {
        const xml = readZipText(files, se.path);
        const doc = xml ? parseXmlString(xml) : null;
        const rows = [];
        if (doc) {
          findDescendantElements(doc.documentElement, 'row').forEach((rowEl) => {
            const rIdx = Math.max(0, (Number(getXmlAttr(rowEl, 'r')) || rows.length + 1) - 1);
            while (rows.length <= rIdx) rows.push([]);
            findChildElements(rowEl, 'c').forEach((cellEl) => {
              const ref = getXmlAttr(cellEl, 'r');
              const cIdx = ref ? columnRefToIndex(ref) : rows[rIdx].length;
              if (cIdx < 0) return;
              const type = getXmlAttr(cellEl, 't');
              let val = '';
              if (type === 's') {
                const vEl = findChildElements(cellEl, 'v')[0];
                val = sharedStrings[Number(vEl ? vEl.textContent : -1)] || '';
              } else if (type === 'inlineStr') {
                val = findDescendantElements(cellEl, 't').map((t) => t.textContent || '').join('');
              } else {
                const vEl = findChildElements(cellEl, 'v')[0];
                val = vEl ? vEl.textContent || '' : '';
              }
              rows[rIdx][cIdx] = val;
            });
          });
        }
        if (!rows.length) rows.push(['', '', '']);
        sheetDataMap.set(se.path, rows);
      });

      let activeSheetIdx = 0;
      const shell = document.createElement('div');
      shell.className = 'editor-shell';
      const toolbar = document.createElement('div');
      toolbar.className = 'editor-toolbar';
      const tabs = document.createElement('div');
      tabs.className = 'editor-toolbar-group';
      const actions = document.createElement('div');
      actions.className = 'editor-toolbar-group';
      actions.innerHTML =
        '<button type="button" class="editor-btn" data-action="add-row">+ Row</button>' +
        '<span class="editor-dirty">● Unsaved</span>' +
        '<button type="button" class="editor-btn save-btn">💾 Save .xlsx</button>';
      toolbar.appendChild(tabs);
      toolbar.appendChild(actions);

      const scroll = document.createElement('div');
      scroll.className = 'table-scroll';
      const table = document.createElement('table');
      table.className = 'data-table xlsx-editor-table';
      scroll.appendChild(table);
      shell.appendChild(toolbar);
      shell.appendChild(scroll);
      container.innerHTML = '';
      container.appendChild(shell);

      const dirtyBadge = actions.querySelector('.editor-dirty');
      const saveBtn = actions.querySelector('.save-btn');

      function renderSheet() {
        tabs.innerHTML = '';
        sheetEntries.forEach((se, idx) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'editor-btn' + (idx === activeSheetIdx ? ' active' : '');
          btn.textContent = se.name;
          btn.onclick = () => { activeSheetIdx = idx; renderSheet(); };
          tabs.appendChild(btn);
        });

        const rows = sheetDataMap.get(sheetEntries[activeSheetIdx].path);
        const colCount = Math.max(3, ...rows.map((r) => r.length));
        table.innerHTML = '';
        const thead = document.createElement('thead');
        const hr = document.createElement('tr');
        const corner = document.createElement('th');
        corner.className = 'row-num';
        corner.textContent = '#';
        hr.appendChild(corner);
        for (let c = 0; c < colCount; c++) {
          const th = document.createElement('th');
          th.textContent = indexToColumnRef(c);
          hr.appendChild(th);
        }
        thead.appendChild(hr);
        table.appendChild(thead);

        const tbody = document.createElement('tbody');
        rows.forEach((row, rIdx) => {
          const tr = document.createElement('tr');
          const num = document.createElement('td');
          num.className = 'row-num';
          num.textContent = String(rIdx + 1);
          tr.appendChild(num);
          for (let cIdx = 0; cIdx < colCount; cIdx++) {
            const td = document.createElement('td');
            td.contentEditable = 'true';
            td.textContent = row[cIdx] !== undefined ? String(row[cIdx]) : '';
            td.addEventListener('input', () => {
              rows[rIdx][cIdx] = td.textContent;
              dirtyBadge.classList.add('visible');
            });
            tr.appendChild(td);
          }
          tbody.appendChild(tr);
        });
        table.appendChild(tbody);
      }

      actions.querySelector('[data-action="add-row"]').onclick = () => {
        const rows = sheetDataMap.get(sheetEntries[activeSheetIdx].path);
        rows.push(['']);
        dirtyBadge.classList.add('visible');
        renderSheet();
      };

      async function saveXlsx() {
        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving...';
        try {
          const encoder = new TextEncoder();
          for (const se of sheetEntries) {
            const rows = sheetDataMap.get(se.path);
            const rowXml = rows.map((row, rIdx) => {
              const rNum = rIdx + 1;
              const cellsXml = row.map((val, cIdx) => {
                if (val === undefined || val === '') return '';
                const ref = indexToColumnRef(cIdx) + rNum;
                const str = String(val);
                if (/^-?\\d+(\\.\\d+)?$/.test(str.trim())) {
                  return '<c r="' + ref + '"><v>' + str.trim() + '</v></c>';
                }
                return '<c r="' + ref + '" t="inlineStr"><is><t>' + escapeXmlText(str) + '</t></is></c>';
              }).join('');
              return '<row r="' + rNum + '">' + cellsXml + '</row>';
            }).join('');

            const sheetXml =
              '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
              '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
                '<sheetData>' + rowXml + '</sheetData>' +
              '</worksheet>';
            files.set(se.path, encoder.encode(sheetXml));
          }
          const zipped = await zipOpenXml(files);
          await saveFileToServer(entry.relativePath, zipped, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
          dirtyBadge.classList.remove('visible');
          showToast('Saved ' + entry.name);
        } catch (err) {
          showToast('Save failed: ' + err.message);
        } finally {
          saveBtn.disabled = false;
          saveBtn.textContent = '💾 Save .xlsx';
        }
      }

      saveBtn.onclick = saveXlsx;
      container._activeSaveHandler = saveXlsx;
      renderSheet();
    }

    async function renderPowerPointEditor(container, arrayBuffer, entry, downloadUrl) {
      if (entry.extension === '.ppt') {
        renderUnsupportedOfficeNotice(
          container,
          entry,
          downloadUrl,
          'Legacy binary .ppt files require OnlyOffice Web to edit directly. Switch to OnlyOffice Web tab above.'
        );
        return;
      }

      const files = await unzipOpenXml(arrayBuffer);
      const slidePaths = Array.from(files.keys())
        .filter((k) => /^ppt\\/slides\\/slide\\d+\\.xml$/i.test(k))
        .sort((a, b) => {
          const na = Number((a.match(/slide(\\d+)\\.xml$/i) || [0, 0])[1]);
          const nb = Number((b.match(/slide(\\d+)\\.xml$/i) || [0, 0])[1]);
          return na - nb;
        });

      if (!slidePaths.length) throw new Error('No slides found in this .pptx presentation.');

      const slides = slidePaths.map((slidePath) => {
        const xmlText = readZipText(files, slidePath);
        const doc = parseXmlString(xmlText);
        let title = '';
        const bodyLines = [];
        findDescendantElements(doc.documentElement, 'sp').forEach((sp) => {
          const ph = findDescendantElements(sp, 'ph')[0];
          const phType = ph ? getXmlAttr(ph, 'type') : '';
          const isTitle = phType === 'title' || phType === 'ctrTitle';
          const paras = findDescendantElements(sp, 'p')
            .map((p) => findDescendantElements(p, 't').map((t) => t.textContent || '').join('').trim())
            .filter(Boolean);
          if (isTitle && !title && paras.length) {
            title = paras.join(' ');
          } else {
            paras.forEach((line) => bodyLines.push(line));
          }
        });
        return { slidePath, title, bodyText: bodyLines.join('\\n') };
      });

      let activeSlide = 0;
      const shell = document.createElement('div');
      shell.className = 'editor-shell';
      const toolbar = document.createElement('div');
      toolbar.className = 'editor-toolbar';
      toolbar.innerHTML =
        '<div class="editor-toolbar-group"><span class="viewer-badge">📽️ ' + slides.length + ' slides</span></div>' +
        '<div class="editor-toolbar-group">' +
          '<span class="editor-dirty">● Unsaved</span>' +
          '<button type="button" class="editor-btn save-btn">💾 Save .pptx</button>' +
        '</div>';

      const layout = document.createElement('div');
      layout.className = 'pptx-editor-layout';
      const sidebar = document.createElement('div');
      sidebar.className = 'pptx-editor-sidebar';
      const stage = document.createElement('div');
      stage.className = 'pptx-editor-stage';
      layout.appendChild(sidebar);
      layout.appendChild(stage);
      shell.appendChild(toolbar);
      shell.appendChild(layout);
      container.innerHTML = '';
      container.appendChild(shell);

      const dirtyBadge = toolbar.querySelector('.editor-dirty');
      const saveBtn = toolbar.querySelector('.save-btn');

      function renderSlideEditor() {
        sidebar.innerHTML = '';
        slides.forEach((s, idx) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'pptx-thumb' + (idx === activeSlide ? ' active' : '');
          btn.textContent = (idx + 1) + '. ' + (s.title || 'Slide ' + (idx + 1));
          btn.onclick = () => { activeSlide = idx; renderSlideEditor(); };
          sidebar.appendChild(btn);
        });

        const cur = slides[activeSlide];
        stage.innerHTML = '';
        const card = document.createElement('div');
        card.className = 'pptx-editor-card';
        const titleInput = document.createElement('input');
        titleInput.className = 'pptx-editor-input';
        titleInput.placeholder = 'Slide title...';
        titleInput.value = cur.title;
        titleInput.oninput = () => {
          cur.title = titleInput.value;
          dirtyBadge.classList.add('visible');
          const thumb = sidebar.children[activeSlide];
          if (thumb) thumb.textContent = (activeSlide + 1) + '. ' + (cur.title || 'Slide ' + (activeSlide + 1));
        };

        const bodyArea = document.createElement('textarea');
        bodyArea.className = 'pptx-editor-textarea';
        bodyArea.placeholder = 'Slide content (one bullet per line)...';
        bodyArea.value = cur.bodyText;
        bodyArea.oninput = () => {
          cur.bodyText = bodyArea.value;
          dirtyBadge.classList.add('visible');
        };

        card.appendChild(titleInput);
        card.appendChild(bodyArea);
        stage.appendChild(card);
      }

      async function savePptx() {
        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving...';
        try {
          const encoder = new TextEncoder();
          slides.forEach((s) => {
            const bodyParas = s.bodyText
              .split('\\n')
              .map((line) => '<a:p><a:r><a:t>' + escapeXmlText(line) + '</a:t></a:r></a:p>')
              .join('');
            const slideXml =
              '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
              '<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">' +
                '<p:cSld><p:spTree>' +
                  '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>' +
                  '<p:grpSpPr/>' +
                  '<p:sp><p:nvSpPr><p:cNvPr id="2" name="Title"/><p:cNvSpPr/><p:nvPr><p:ph type="title"/></p:nvPr></p:nvSpPr>' +
                    '<p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:t>' + escapeXmlText(s.title) + '</a:t></a:r></a:p></p:txBody></p:sp>' +
                  '<p:sp><p:nvSpPr><p:cNvPr id="3" name="Content"/><p:cNvSpPr/><p:nvPr><p:ph idx="1"/></p:nvPr></p:nvSpPr>' +
                    '<p:txBody><a:bodyPr/><a:lstStyle/>' + bodyParas + '</p:txBody></p:sp>' +
                '</p:spTree></p:cSld>' +
              '</p:sld>';
            files.set(s.slidePath, encoder.encode(slideXml));
          });
          const zipped = await zipOpenXml(files);
          await saveFileToServer(entry.relativePath, zipped, 'application/vnd.openxmlformats-officedocument.presentationml.presentation');
          dirtyBadge.classList.remove('visible');
          showToast('Saved ' + entry.name);
        } catch (err) {
          showToast('Save failed: ' + err.message);
        } finally {
          saveBtn.disabled = false;
          saveBtn.textContent = '💾 Save .pptx';
        }
      }

      saveBtn.onclick = savePptx;
      container._activeSaveHandler = savePptx;
      renderSlideEditor();
    }

    function loadOnlyOfficeScript(apiScriptUrl) {
      if (window.DocsAPI && window.DocsAPI.DocEditor) {
        return Promise.resolve(window.DocsAPI);
      }
      return new Promise((resolve, reject) => {
        const existing = document.querySelector('script[data-onlyoffice-api]');
        if (existing) existing.remove();
        const script = document.createElement('script');
        script.src = apiScriptUrl;
        script.setAttribute('data-onlyoffice-api', '1');
        script.onload = () => {
          if (window.DocsAPI && window.DocsAPI.DocEditor) resolve(window.DocsAPI);
          else reject(new Error('DocsAPI failed to load from OnlyOffice server.'));
        };
        script.onerror = () => reject(new Error('Could not load OnlyOffice DocsAPI script from ' + apiScriptUrl));
        document.head.appendChild(script);
      });
    }

    async function renderOnlyOfficeEditor(container, entry, forceSettings = false) {
      const savedOoUrl = localStorage.getItem('lfs_onlyoffice_url') || 'http://127.0.0.1:8080';
      const defaultCallbackBase = state.apiBase.replace('127.0.0.1', 'host.docker.internal').replace('localhost', 'host.docker.internal');
      const savedCallbackUrl = localStorage.getItem('lfs_onlyoffice_callback_base') || defaultCallbackBase;
      const savedJwt = localStorage.getItem('lfs_onlyoffice_jwt') || '';

      function showSetupCard(statusMsg = '') {
        const dockerCmd = 'docker run -i -t -d -p 8080:80 --name onlyoffice-docs -e JWT_ENABLED=false --add-host=host.docker.internal:host-gateway onlyoffice/documentserver';
        container.innerHTML =
          '<div class="onlyoffice-setup">' +
            '<div class="onlyoffice-card">' +
              '<div style="display:flex;justify-content:space-between;align-items:center">' +
                '<strong style="font-size:15px">OnlyOffice Docs Web Setup</strong>' +
                '<span class="viewer-badge">' + escapeHtml(statusMsg || 'Configure & Connect') + '</span>' +
              '</div>' +
              '<p style="margin:0;font-size:12.5px;color:var(--muted);line-height:1.5">' +
                'Connect to a local OnlyOffice Document Server to edit Word, Excel, and PowerPoint with full formatting and auto-save directly to your computer.' +
              '</p>' +
              '<div class="onlyoffice-field">' +
                '<label>OnlyOffice Document Server URL</label>' +
                '<input id="ooUrlInput" type="text" value="' + escapeHtml(savedOoUrl) + '" placeholder="http://127.0.0.1:8080" />' +
              '</div>' +
              '<div class="onlyoffice-field">' +
                '<label>Callback Server URL (how OnlyOffice reaches this Local File Server)</label>' +
                '<div style="display:flex;gap:6px">' +
                  '<input id="ooCallbackInput" type="text" style="flex:1" value="' + escapeHtml(savedCallbackUrl) + '" />' +
                  '<button type="button" id="ooUseDockerHostBtn" class="editor-btn">Use host.docker.internal</button>' +
                '</div>' +
              '</div>' +
              '<div class="onlyoffice-field">' +
                '<label>JWT Secret (optional, leave empty if JWT_ENABLED=false)</label>' +
                '<input id="ooJwtInput" type="password" value="' + escapeHtml(savedJwt) + '" placeholder="Optional JWT secret" />' +
              '</div>' +
              '<div class="onlyoffice-field">' +
                '<label>Quick Install & Run OnlyOffice Web via Docker:</label>' +
                '<div class="onlyoffice-code">' + escapeHtml(dockerCmd) + '</div>' +
              '</div>' +
              '<div style="display:flex;gap:8px;justify-content:flex-end">' +
                '<button type="button" id="ooCopyDockerBtn" class="editor-btn">📋 Copy Docker Command</button>' +
                '<button type="button" id="ooLaunchBtn" class="editor-btn save-btn">🚀 Connect & Open in OnlyOffice</button>' +
              '</div>' +
            '</div>' +
          '</div>';

        container.querySelector('#ooCopyDockerBtn').onclick = () => copyText(dockerCmd, 'Docker command copied');
        container.querySelector('#ooUseDockerHostBtn').onclick = () => {
          container.querySelector('#ooCallbackInput').value = defaultCallbackBase;
        };
        container.querySelector('#ooLaunchBtn').onclick = () => {
          localStorage.setItem('lfs_onlyoffice_url', container.querySelector('#ooUrlInput').value.trim());
          localStorage.setItem('lfs_onlyoffice_callback_base', container.querySelector('#ooCallbackInput').value.trim());
          localStorage.setItem('lfs_onlyoffice_jwt', container.querySelector('#ooJwtInput').value.trim());
          renderOnlyOfficeEditor(container, entry, false);
        };
      }

      if (forceSettings) {
        showSetupCard('Settings');
        return;
      }

      container.innerHTML = '<div class="empty">Connecting to OnlyOffice Document Server...</div>';
      try {
        const status = await apiFetch('/api/onlyoffice/status', { url: savedOoUrl });
        if (!status.reachable) {
          showSetupCard('Server Not Reachable');
          return;
        }

        const cfgRes = await fetch(buildApiUrl('/api/onlyoffice/config'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            path: entry.relativePath,
            onlyofficeUrl: savedOoUrl,
            publicServerUrl: savedCallbackUrl,
            jwtSecret: savedJwt,
            mode: 'edit',
          }),
        });
        const cfgData = await cfgRes.json();
        if (!cfgRes.ok) throw new Error(cfgData.error || 'Failed to build OnlyOffice config');

        await loadOnlyOfficeScript(cfgData.apiScriptUrl);

        const shell = document.createElement('div');
        shell.className = 'editor-shell';
        const bar = document.createElement('div');
        bar.className = 'editor-toolbar';
        bar.innerHTML =
          '<div class="editor-toolbar-group">' +
            '<span class="viewer-badge">OnlyOffice Web</span>' +
            '<span style="font-size:12px;color:var(--muted)">Edits auto-save directly to disk</span>' +
          '</div>' +
          '<div class="editor-toolbar-group">' +
            '<button type="button" class="editor-btn" id="ooSettingsBtn">⚙ OnlyOffice Settings</button>' +
          '</div>';

        const mount = document.createElement('div');
        mount.id = 'onlyofficeEditorMount';
        mount.className = 'onlyoffice-mount';

        shell.appendChild(bar);
        shell.appendChild(mount);
        container.innerHTML = '';
        container.appendChild(shell);

        bar.querySelector('#ooSettingsBtn').onclick = () => renderOnlyOfficeEditor(container, entry, true);

        if (window._activeOnlyOfficeEditor && typeof window._activeOnlyOfficeEditor.destroyEditor === 'function') {
          try { window._activeOnlyOfficeEditor.destroyEditor(); } catch {}
        }
        window._activeOnlyOfficeEditor = new window.DocsAPI.DocEditor('onlyofficeEditorMount', cfgData.config);
      } catch (err) {
        showSetupCard(err.message);
      }
    }
  `;
}

module.exports = {
  renderMarkdownToHtml,
  renderEditorStyles,
  renderEditorClientScript,
};
