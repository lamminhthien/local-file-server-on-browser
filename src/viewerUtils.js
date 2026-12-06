/**
 * Utilities for rendering CSV tables and Office documents (Word, Excel, PowerPoint)
 * directly in the browser without external dependencies.
 */

/**
 * Escape HTML special characters to prevent XSS when inserting text into markup.
 */
function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Detect the most likely CSV delimiter from the first non-empty line.
 */
function detectCsvDelimiter(text) {
  const clean = String(text || '').replace(/^\uFEFF/, '');
  const firstLine = clean.split(/\r?\n/).find((line) => line.trim().length > 0) || '';
  const candidates = [',', ';', '\t', '|'];
  let best = ',';
  let bestCount = 0;

  for (const delim of candidates) {
    let count = 0;
    let inQuotes = false;
    for (let i = 0; i < firstLine.length; i += 1) {
      const ch = firstLine[i];
      if (ch === '"') {
        if (inQuotes && firstLine[i + 1] === '"') {
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (!inQuotes && ch === delim) {
        count += 1;
      }
    }
    if (count > bestCount) {
      bestCount = count;
      best = delim;
    }
  }
  return best;
}

/**
 * Parse CSV/TSV text into a 2D array of strings, handling quoted fields and escaped quotes.
 */
function parseCsv(text, delimiter) {
  const clean = String(text || '').replace(/^\uFEFF/, '');
  const delim = delimiter || detectCsvDelimiter(clean);
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delim) {
      row.push(field);
      field = '';
    } else if (ch === '\r') {
      if (clean[i + 1] === '\n') i += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  // Remove trailing completely empty row if present
  while (rows.length > 1 && rows[rows.length - 1].length === 1 && rows[rows.length - 1][0] === '') {
    rows.pop();
  }

  return { delimiter: delim, rows };
}

/**
 * Convert an Excel column reference (e.g. "A", "Z", "AA12") into a zero-based column index.
 */
function columnRefToIndex(ref) {
  const letters = String(ref || '').replace(/[^A-Za-z]/g, '').toUpperCase();
  let index = 0;
  for (let i = 0; i < letters.length; i += 1) {
    index = index * 26 + (letters.charCodeAt(i) - 64);
  }
  return Math.max(0, index - 1);
}

/**
 * Convert a zero-based column index into an Excel column letter (0 -> "A", 26 -> "AA").
 */
function indexToColumnRef(index) {
  let n = Number(index) + 1;
  let result = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    result = String.fromCharCode(65 + rem) + result;
    n = Math.floor((n - 1) / 26);
  }
  return result || 'A';
}

/**
 * Return CSS styles for CSV table viewer and Office document viewers.
 */
function renderViewerStyles() {
  return `
    .viewer-shell {
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      background: var(--bg);
      color: var(--text);
      overflow: hidden;
    }
    .viewer-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 8px 14px;
      background: var(--panel-2);
      border-bottom: 1px solid var(--border);
      flex-wrap: wrap;
    }
    .viewer-toolbar-group {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .viewer-badge {
      font-size: 12px;
      color: var(--muted);
      background: var(--bg);
      border: 1px solid var(--border);
      padding: 4px 10px;
      border-radius: 999px;
    }
    .viewer-search {
      background: var(--bg);
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 5px 10px;
      font-size: 12px;
      width: 200px;
    }
    .viewer-tab {
      padding: 5px 11px;
      font-size: 12px;
      border-radius: 8px;
      background: var(--bg);
      border: 1px solid var(--border);
      color: var(--muted);
    }
    .viewer-tab.active {
      background: var(--accent);
      color: #082f49;
      border-color: var(--accent);
      font-weight: 600;
    }
    .viewer-scroll {
      flex: 1;
      overflow: auto;
      padding: 0;
    }
    .data-table {
      width: max-content;
      min-width: 100%;
      border-collapse: collapse;
      font-size: 13px;
    }
    .data-table th, .data-table td {
      border: 1px solid var(--border);
      padding: 6px 10px;
      text-align: left;
      max-width: 360px;
      white-space: pre-wrap;
      word-break: break-word;
      vertical-align: top;
    }
    .data-table th {
      background: var(--panel);
      color: var(--text);
      font-weight: 600;
      position: sticky;
      top: 0;
      z-index: 2;
    }
    .data-table th.row-num, .data-table td.row-num {
      background: var(--panel-2);
      color: var(--muted);
      text-align: right;
      width: 48px;
      min-width: 48px;
      user-select: none;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 11px;
    }
    .data-table tr:nth-child(even) td:not(.row-num) {
      background: rgba(30, 41, 59, 0.4);
    }
    .office-doc-scroll {
      flex: 1;
      overflow: auto;
      padding: 24px 16px;
      background: #0b1220;
    }
    .office-doc-paper {
      max-width: 820px;
      margin: 0 auto;
      background: #ffffff;
      color: #0f172a;
      border-radius: 10px;
      padding: 32px 40px;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.35);
      line-height: 1.65;
      font-size: 15px;
    }
    .office-doc-paper h1, .office-doc-paper h2, .office-doc-paper h3,
    .office-doc-paper h4, .office-doc-paper h5, .office-doc-paper h6 {
      color: #0f172a;
      margin: 18px 0 8px;
      line-height: 1.3;
    }
    .office-doc-paper p { margin: 0 0 10px; }
    .office-doc-paper ul { margin: 4px 0 12px 22px; padding: 0; }
    .office-doc-paper table {
      width: 100%;
      border-collapse: collapse;
      margin: 14px 0;
      font-size: 13px;
    }
    .office-doc-paper th, .office-doc-paper td {
      border: 1px solid #cbd5e1;
      padding: 6px 10px;
      color: #0f172a;
      background: #fff;
      position: static;
    }
    .office-doc-paper img {
      max-width: 100%;
      height: auto;
      border-radius: 6px;
      margin: 8px 0;
    }
    .ppt-deck {
      flex: 1;
      overflow: auto;
      padding: 20px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 20px;
      background: #0b1220;
    }
    .ppt-slide {
      width: min(860px, 100%);
      min-height: 360px;
      background: linear-gradient(160deg, #1e293b 0%, #0f172a 100%);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 28px 34px;
      box-shadow: 0 12px 28px rgba(0, 0, 0, 0.35);
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .ppt-slide-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1px solid var(--border);
      padding-bottom: 8px;
      font-size: 12px;
      color: var(--muted);
    }
    .ppt-slide-title {
      font-size: 22px;
      font-weight: 700;
      color: var(--accent);
      margin: 4px 0 6px;
    }
    .ppt-slide-body p {
      margin: 0 0 8px;
      font-size: 15px;
      line-height: 1.55;
      color: var(--text);
    }
    .ppt-slide-notes {
      margin-top: auto;
      padding-top: 10px;
      border-top: 1px dashed var(--border);
      font-size: 12px;
      color: var(--muted);
    }
    .office-fallback {
      text-align: center;
      max-width: 480px;
      padding: 32px;
      background: var(--panel);
      border: 1px solid var(--border);
      border-radius: 12px;
      line-height: 1.6;
    }
  `;
}

/**
 * Render client-side JavaScript functions for CSV table and Office (Word, Excel, PowerPoint) previews.
 */
function renderViewerClientScript() {
  return `
    ${escapeHtml.toString()}
    ${detectCsvDelimiter.toString()}
    ${parseCsv.toString()}
    ${columnRefToIndex.toString()}
    ${indexToColumnRef.toString()}

    function getXmlLocalName(node) {
      return node ? (node.localName || (node.nodeName || '').split(':').pop()) : '';
    }

    function findChildElements(parent, localName) {
      const out = [];
      if (!parent || !parent.childNodes) return out;
      for (let i = 0; i < parent.childNodes.length; i += 1) {
        const child = parent.childNodes[i];
        if (child.nodeType === 1 && getXmlLocalName(child) === localName) {
          out.push(child);
        }
      }
      return out;
    }

    function findDescendantElements(parent, localName) {
      const out = [];
      if (!parent) return out;
      const walk = (node) => {
        if (!node || !node.childNodes) return;
        for (let i = 0; i < node.childNodes.length; i += 1) {
          const child = node.childNodes[i];
          if (child.nodeType === 1) {
            if (getXmlLocalName(child) === localName) out.push(child);
            walk(child);
          }
        }
      };
      walk(parent);
      return out;
    }

    function getXmlAttr(node, name) {
      if (!node || !node.attributes) return '';
      for (let i = 0; i < node.attributes.length; i += 1) {
        const attr = node.attributes[i];
        if (attr.localName === name || attr.name === name || attr.name.endsWith(':' + name)) {
          return attr.value;
        }
      }
      return '';
    }

    function parseXmlString(xmlText) {
      return new DOMParser().parseFromString(xmlText, 'application/xml');
    }

    function cleanupViewerResources(container) {
      if (container && Array.isArray(container._objectUrls)) {
        container._objectUrls.forEach((url) => URL.revokeObjectURL(url));
        container._objectUrls = [];
      }
    }

    async function unzipOpenXml(arrayBuffer) {
      const bytes = new Uint8Array(arrayBuffer);
      const view = new DataView(arrayBuffer);
      const decoder = new TextDecoder('utf-8');

      let eocdOffset = -1;
      const minOffset = Math.max(0, bytes.length - 65557);
      for (let i = bytes.length - 22; i >= minOffset; i -= 1) {
        if (view.getUint32(i, true) === 0x06054b50) {
          eocdOffset = i;
          break;
        }
      }
      if (eocdOffset < 0) {
        throw new Error('Invalid or corrupted Office OpenXML (.docx/.xlsx/.pptx) archive.');
      }

      const totalEntries = view.getUint16(eocdOffset + 10, true);
      let cdOffset = view.getUint32(eocdOffset + 16, true);
      const files = new Map();

      for (let idx = 0; idx < totalEntries; idx += 1) {
        if (cdOffset + 46 > bytes.length || view.getUint32(cdOffset, true) !== 0x02014b50) {
          break;
        }
        const method = view.getUint16(cdOffset + 10, true);
        const compressedSize = view.getUint32(cdOffset + 20, true);
        const fileNameLen = view.getUint16(cdOffset + 28, true);
        const extraLen = view.getUint16(cdOffset + 30, true);
        const commentLen = view.getUint16(cdOffset + 32, true);
        const localOffset = view.getUint32(cdOffset + 42, true);
        const fileName = decoder.decode(bytes.subarray(cdOffset + 46, cdOffset + 46 + fileNameLen));
        cdOffset += 46 + fileNameLen + extraLen + commentLen;

        if (fileName.endsWith('/')) continue;
        if (localOffset + 30 > bytes.length || view.getUint32(localOffset, true) !== 0x04034b50) continue;

        const localNameLen = view.getUint16(localOffset + 26, true);
        const localExtraLen = view.getUint16(localOffset + 28, true);
        const dataStart = localOffset + 30 + localNameLen + localExtraLen;
        const compressed = bytes.subarray(dataStart, dataStart + compressedSize);

        if (method === 0) {
          files.set(fileName, compressed);
        } else if (method === 8) {
          if (typeof DecompressionStream === 'undefined') {
            throw new Error('Your browser does not support DecompressionStream for Office previews.');
          }
          const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
          const decompressed = await new Response(stream).arrayBuffer();
          files.set(fileName, new Uint8Array(decompressed));
        }
      }

      return files;
    }

    function readZipText(files, path) {
      const data = files.get(path);
      return data ? new TextDecoder('utf-8').decode(data) : null;
    }

    function resolveZipTarget(baseDir, target) {
      const clean = String(target || '').replace(/^\\/+/, '');
      if (clean.startsWith('xl/') || clean.startsWith('word/') || clean.startsWith('ppt/')) {
        return clean;
      }
      return baseDir + clean;
    }

    function buildTableElement(rows, options = {}) {
      const { firstRowAsHeader = true, searchQuery = '', maxRows = 2000 } = options;
      const q = searchQuery.trim().toLowerCase();

      const headerRow = firstRowAsHeader && rows.length ? rows[0] : [];
      const dataRows = firstRowAsHeader ? rows.slice(1) : rows;
      const filteredRows = q
        ? dataRows.filter((r) => r.some((cell) => String(cell).toLowerCase().includes(q)))
        : dataRows;

      let colCount = headerRow.length;
      filteredRows.slice(0, maxRows).forEach((r) => {
        if (r.length > colCount) colCount = r.length;
      });
      if (colCount === 0) colCount = 1;

      const table = document.createElement('table');
      table.className = 'data-table';

      const thead = document.createElement('thead');
      const headTr = document.createElement('tr');
      const numTh = document.createElement('th');
      numTh.className = 'row-num';
      numTh.textContent = '#';
      headTr.appendChild(numTh);

      for (let c = 0; c < colCount; c += 1) {
        const th = document.createElement('th');
        th.textContent = firstRowAsHeader
          ? (headerRow[c] !== undefined && headerRow[c] !== '' ? headerRow[c] : indexToColumnRef(c))
          : indexToColumnRef(c);
        headTr.appendChild(th);
      }
      thead.appendChild(headTr);
      table.appendChild(thead);

      const tbody = document.createElement('tbody');
      const visibleRows = filteredRows.slice(0, maxRows);
      visibleRows.forEach((r, idx) => {
        const tr = document.createElement('tr');
        const numTd = document.createElement('td');
        numTd.className = 'row-num';
        numTd.textContent = String(idx + 1);
        tr.appendChild(numTd);

        for (let c = 0; c < colCount; c += 1) {
          const td = document.createElement('td');
          td.textContent = r[c] != null ? String(r[c]) : '';
          tr.appendChild(td);
        }
        tbody.appendChild(tr);
      });
      table.appendChild(tbody);

      return { table, totalRows: filteredRows.length, renderedRows: visibleRows.length, colCount };
    }

    function renderCsvViewer(container, text, entry) {
      const forcedDelimiter = entry.extension === '.tsv' ? '\\t' : undefined;
      const parsed = parseCsv(text, forcedDelimiter);
      let mode = 'table';
      let searchQuery = '';
      let maxRows = 2000;

      const shell = document.createElement('div');
      shell.className = 'viewer-shell';

      const toolbar = document.createElement('div');
      toolbar.className = 'viewer-toolbar';

      const leftGroup = document.createElement('div');
      leftGroup.className = 'viewer-toolbar-group';

      const tableBtn = document.createElement('button');
      tableBtn.className = 'viewer-tab active';
      tableBtn.textContent = '📊 Table View';

      const rawBtn = document.createElement('button');
      rawBtn.className = 'viewer-tab';
      rawBtn.textContent = '📝 Raw Text';

      const searchInput = document.createElement('input');
      searchInput.type = 'search';
      searchInput.className = 'viewer-search';
      searchInput.placeholder = 'Filter table rows...';

      leftGroup.appendChild(tableBtn);
      leftGroup.appendChild(rawBtn);
      leftGroup.appendChild(searchInput);

      const rightGroup = document.createElement('div');
      rightGroup.className = 'viewer-toolbar-group';
      const statsBadge = document.createElement('span');
      statsBadge.className = 'viewer-badge';
      const delimLabel = parsed.delimiter === '\\t' ? 'Tab' : parsed.delimiter;
      const maxCols = parsed.rows.reduce((m, r) => Math.max(m, r.length), 0);
      statsBadge.textContent = parsed.rows.length + ' rows × ' + maxCols + ' cols (delim: ' + delimLabel + ')';
      rightGroup.appendChild(statsBadge);

      toolbar.appendChild(leftGroup);
      toolbar.appendChild(rightGroup);

      const scrollArea = document.createElement('div');
      scrollArea.className = 'viewer-scroll';

      function updateBody() {
        scrollArea.innerHTML = '';
        tableBtn.classList.toggle('active', mode === 'table');
        rawBtn.classList.toggle('active', mode === 'raw');
        searchInput.style.display = mode === 'table' ? '' : 'none';

        if (mode === 'raw') {
          const pre = document.createElement('pre');
          pre.textContent = text;
          scrollArea.appendChild(pre);
          return;
        }

        if (!parsed.rows.length) {
          scrollArea.innerHTML = '<div class="empty">Empty CSV file.</div>';
          return;
        }

        const result = buildTableElement(parsed.rows, {
          firstRowAsHeader: true,
          searchQuery,
          maxRows,
        });
        scrollArea.appendChild(result.table);

        if (result.totalRows > result.renderedRows) {
          const moreBar = document.createElement('div');
          moreBar.style.cssText = 'padding:12px;text-align:center;';
          const moreBtn = document.createElement('button');
          moreBtn.textContent = 'Showing ' + result.renderedRows + ' of ' + result.totalRows + ' rows — Load all';
          moreBtn.onclick = () => {
            maxRows = result.totalRows;
            updateBody();
          };
          moreBar.appendChild(moreBtn);
          scrollArea.appendChild(moreBar);
        }
      }

      tableBtn.onclick = () => { mode = 'table'; updateBody(); };
      rawBtn.onclick = () => { mode = 'raw'; updateBody(); };
      searchInput.oninput = (e) => { searchQuery = e.target.value; updateBody(); };

      shell.appendChild(toolbar);
      shell.appendChild(scrollArea);
      container.innerHTML = '';
      container.appendChild(shell);
      updateBody();
    }

    function renderUnsupportedOfficeNotice(container, entry, downloadUrl, detail) {
      container.innerHTML =
        '<div class="office-fallback">' +
          '<div style="font-size:36px;margin-bottom:8px">📄</div>' +
          '<h3 style="margin:0 0 8px">' + escapeHtml(entry.name) + '</h3>' +
          '<p style="color:var(--muted);margin:0 0 16px">' + escapeHtml(detail) + '</p>' +
          '<button id="fallbackDownloadBtn" class="primary">⬇ Download File</button>' +
        '</div>';
      const btn = container.querySelector('#fallbackDownloadBtn');
      if (btn) btn.onclick = () => window.open(downloadUrl, '_blank');
    }

    async function renderExcelViewer(container, arrayBuffer, entry, downloadUrl) {
      if (entry.extension === '.xls') {
        renderUnsupportedOfficeNotice(
          container,
          entry,
          downloadUrl,
          'Legacy binary .xls files cannot be parsed directly in the browser. Convert to .xlsx or download to open locally.'
        );
        return;
      }

      const files = await unzipOpenXml(arrayBuffer);
      const sharedStrings = [];
      const ssXmlText = readZipText(files, 'xl/sharedStrings.xml');
      if (ssXmlText) {
        const ssDoc = parseXmlString(ssXmlText);
        findDescendantElements(ssDoc.documentElement, 'si').forEach((si) => {
          const texts = findDescendantElements(si, 't').map((t) => t.textContent || '');
          sharedStrings.push(texts.join(''));
        });
      }

      const relMap = new Map();
      const relsText = readZipText(files, 'xl/_rels/workbook.xml.rels');
      if (relsText) {
        const relsDoc = parseXmlString(relsText);
        findDescendantElements(relsDoc.documentElement, 'Relationship').forEach((rel) => {
          relMap.set(getXmlAttr(rel, 'Id'), resolveZipTarget('xl/', getXmlAttr(rel, 'Target')));
        });
      }

      const sheets = [];
      const wbText = readZipText(files, 'xl/workbook.xml');
      if (wbText) {
        const wbDoc = parseXmlString(wbText);
        findDescendantElements(wbDoc.documentElement, 'sheet').forEach((sh, idx) => {
          const name = getXmlAttr(sh, 'name') || ('Sheet ' + (idx + 1));
          const rId = getXmlAttr(sh, 'id');
          const target = relMap.get(rId) || ('xl/worksheets/sheet' + (idx + 1) + '.xml');
          sheets.push({ name, target });
        });
      }

      if (!sheets.length) {
        Array.from(files.keys())
          .filter((k) => /^xl\\/worksheets\\/sheet\\d+\\.xml$/i.test(k))
          .sort()
          .forEach((target, idx) => sheets.push({ name: 'Sheet ' + (idx + 1), target }));
      }

      function parseSheetRows(sheetPath) {
        const xmlText = readZipText(files, sheetPath);
        if (!xmlText) return [];
        const doc = parseXmlString(xmlText);
        const rows = [];

        findDescendantElements(doc.documentElement, 'row').forEach((rowEl) => {
          const rAttr = Number(getXmlAttr(rowEl, 'r'));
          const rowIndex = rAttr > 0 ? rAttr - 1 : rows.length;
          while (rows.length <= rowIndex) rows.push([]);
          const rowArr = rows[rowIndex];

          findChildElements(rowEl, 'c').forEach((cellEl) => {
            const ref = getXmlAttr(cellEl, 'r');
            const colIndex = ref ? columnRefToIndex(ref) : rowArr.length;
            if (colIndex > 300) return;

            const type = getXmlAttr(cellEl, 't');
            let value = '';
            if (type === 'inlineStr') {
              value = findDescendantElements(cellEl, 't').map((t) => t.textContent || '').join('');
            } else {
              const vEl = findChildElements(cellEl, 'v')[0];
              const rawVal = vEl ? (vEl.textContent || '') : '';
              if (type === 's') {
                value = sharedStrings[Number(rawVal)] !== undefined ? sharedStrings[Number(rawVal)] : rawVal;
              } else if (type === 'b') {
                value = rawVal === '1' ? 'TRUE' : 'FALSE';
              } else {
                value = rawVal;
              }
            }
            rowArr[colIndex] = value;
          });
        });

        return rows;
      }

      let activeSheetIdx = 0;
      let searchQuery = '';

      const shell = document.createElement('div');
      shell.className = 'viewer-shell';

      const toolbar = document.createElement('div');
      toolbar.className = 'viewer-toolbar';

      const tabsGroup = document.createElement('div');
      tabsGroup.className = 'viewer-toolbar-group';

      const rightGroup = document.createElement('div');
      rightGroup.className = 'viewer-toolbar-group';

      const searchInput = document.createElement('input');
      searchInput.type = 'search';
      searchInput.className = 'viewer-search';
      searchInput.placeholder = 'Filter rows...';

      const statsBadge = document.createElement('span');
      statsBadge.className = 'viewer-badge';

      rightGroup.appendChild(searchInput);
      rightGroup.appendChild(statsBadge);
      toolbar.appendChild(tabsGroup);
      toolbar.appendChild(rightGroup);

      const scrollArea = document.createElement('div');
      scrollArea.className = 'viewer-scroll';

      function renderActiveSheet() {
        tabsGroup.innerHTML = '';
        sheets.forEach((sh, idx) => {
          const btn = document.createElement('button');
          btn.className = 'viewer-tab' + (idx === activeSheetIdx ? ' active' : '');
          btn.textContent = sh.name;
          btn.onclick = () => {
            activeSheetIdx = idx;
            renderActiveSheet();
          };
          tabsGroup.appendChild(btn);
        });

        const currentSheet = sheets[activeSheetIdx];
        const rows = currentSheet ? parseSheetRows(currentSheet.target) : [];
        scrollArea.innerHTML = '';

        if (!rows.length) {
          statsBadge.textContent = '0 rows';
          scrollArea.innerHTML = '<div class="empty">Empty worksheet.</div>';
          return;
        }

        const result = buildTableElement(rows, {
          firstRowAsHeader: false,
          searchQuery,
          maxRows: 2000,
        });
        statsBadge.textContent = result.totalRows + ' rows × ' + result.colCount + ' cols';
        scrollArea.appendChild(result.table);
      }

      searchInput.oninput = (e) => {
        searchQuery = e.target.value;
        renderActiveSheet();
      };

      shell.appendChild(toolbar);
      shell.appendChild(scrollArea);
      container.innerHTML = '';
      container.appendChild(shell);
      renderActiveSheet();
    }

    async function renderWordViewer(container, arrayBuffer, entry, downloadUrl) {
      if (entry.extension === '.doc') {
        renderUnsupportedOfficeNotice(
          container,
          entry,
          downloadUrl,
          'Legacy binary .doc files cannot be parsed directly in the browser. Convert to .docx or download to open locally.'
        );
        return;
      }

      const files = await unzipOpenXml(arrayBuffer);
      const docXml = readZipText(files, 'word/document.xml');
      if (!docXml) {
        throw new Error('Could not find word/document.xml inside this .docx file.');
      }

      const mediaUrls = new Map();
      const objectUrls = [];
      const relsXml = readZipText(files, 'word/_rels/document.xml.rels');
      if (relsXml) {
        const relsDoc = parseXmlString(relsXml);
        findDescendantElements(relsDoc.documentElement, 'Relationship').forEach((rel) => {
          const rId = getXmlAttr(rel, 'Id');
          const target = resolveZipTarget('word/', getXmlAttr(rel, 'Target'));
          const bytes = files.get(target);
          if (bytes) {
            const url = URL.createObjectURL(new Blob([bytes]));
            mediaUrls.set(rId, url);
            objectUrls.push(url);
          }
        });
      }
      container._objectUrls = objectUrls;

      const doc = parseXmlString(docXml);
      const body = findDescendantElements(doc.documentElement, 'body')[0];

      function renderParagraph(pEl) {
        const pPr = findChildElements(pEl, 'pPr')[0];
        const styleEl = pPr ? findChildElements(pPr, 'pStyle')[0] : null;
        const styleVal = styleEl ? getXmlAttr(styleEl, 'val') : '';
        const isList = Boolean(pPr && findChildElements(pPr, 'numPr').length);

        let tag = 'p';
        if (/^Heading([1-6])$/i.test(styleVal)) {
          tag = 'h' + RegExp.$1;
        } else if (/^Title$/i.test(styleVal)) {
          tag = 'h1';
        } else if (/^Subtitle$/i.test(styleVal)) {
          tag = 'h2';
        }

        const el = document.createElement(isList ? 'li' : tag);
        const runs = [];
        for (let i = 0; i < pEl.childNodes.length; i += 1) {
          const child = pEl.childNodes[i];
          if (child.nodeType !== 1) continue;
          const lname = getXmlLocalName(child);
          if (lname === 'r') runs.push(child);
          else if (lname === 'hyperlink') {
            findChildElements(child, 'r').forEach((r) => runs.push(r));
          }
        }

        runs.forEach((rEl) => {
          const rPr = findChildElements(rEl, 'rPr')[0];
          const isBold = Boolean(rPr && findChildElements(rPr, 'b').length);
          const isItalic = Boolean(rPr && findChildElements(rPr, 'i').length);
          const isUnderline = Boolean(rPr && findChildElements(rPr, 'u').length);
          const isStrike = Boolean(rPr && findChildElements(rPr, 'strike').length);

          findDescendantElements(rEl, 'blip').forEach((blip) => {
            const embedId = getXmlAttr(blip, 'embed');
            if (embedId && mediaUrls.has(embedId)) {
              const img = document.createElement('img');
              img.src = mediaUrls.get(embedId);
              el.appendChild(img);
            }
          });

          for (let j = 0; j < rEl.childNodes.length; j += 1) {
            const node = rEl.childNodes[j];
            if (node.nodeType !== 1) continue;
            const nName = getXmlLocalName(node);
            if (nName === 't') {
              let span = document.createTextNode(node.textContent || '');
              if (isBold || isItalic || isUnderline || isStrike) {
                const wrapper = document.createElement('span');
                if (isBold) wrapper.style.fontWeight = '700';
                if (isItalic) wrapper.style.fontStyle = 'italic';
                const dec = [];
                if (isUnderline) dec.push('underline');
                if (isStrike) dec.push('line-through');
                if (dec.length) wrapper.style.textDecoration = dec.join(' ');
                wrapper.appendChild(span);
                span = wrapper;
              }
              el.appendChild(span);
            } else if (nName === 'br') {
              el.appendChild(document.createElement('br'));
            } else if (nName === 'tab') {
              el.appendChild(document.createTextNode('    '));
            }
          }
        });

        if (!el.childNodes.length) {
          el.innerHTML = '&nbsp;';
        }
        return { el, isList };
      }

      function renderWordTable(tblEl) {
        const table = document.createElement('table');
        findChildElements(tblEl, 'tr').forEach((trEl) => {
          const tr = document.createElement('tr');
          findChildElements(trEl, 'tc').forEach((tcEl) => {
            const td = document.createElement('td');
            findChildElements(tcEl, 'p').forEach((pEl) => {
              td.appendChild(renderParagraph(pEl).el);
            });
            tr.appendChild(td);
          });
          table.appendChild(tr);
        });
        return table;
      }

      const scroll = document.createElement('div');
      scroll.className = 'office-doc-scroll';
      const paper = document.createElement('div');
      paper.className = 'office-doc-paper';

      if (body) {
        let currentUl = null;
        for (let i = 0; i < body.childNodes.length; i += 1) {
          const child = body.childNodes[i];
          if (child.nodeType !== 1) continue;
          const lname = getXmlLocalName(child);
          if (lname === 'p') {
            const { el, isList } = renderParagraph(child);
            if (isList) {
              if (!currentUl) {
                currentUl = document.createElement('ul');
                paper.appendChild(currentUl);
              }
              currentUl.appendChild(el);
            } else {
              currentUl = null;
              paper.appendChild(el);
            }
          } else if (lname === 'tbl') {
            currentUl = null;
            paper.appendChild(renderWordTable(child));
          }
        }
      }

      if (!paper.childNodes.length) {
        paper.innerHTML = '<p style="color:#64748b">No readable text content found in this document.</p>';
      }

      scroll.appendChild(paper);
      container.innerHTML = '';
      container.appendChild(scroll);
    }

    async function renderPowerPointViewer(container, arrayBuffer, entry, downloadUrl) {
      if (entry.extension === '.ppt') {
        renderUnsupportedOfficeNotice(
          container,
          entry,
          downloadUrl,
          'Legacy binary .ppt files cannot be parsed directly in the browser. Convert to .pptx or download to open locally.'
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

      if (!slidePaths.length) {
        throw new Error('No slides found in this .pptx presentation.');
      }

      const shell = document.createElement('div');
      shell.className = 'viewer-shell';

      const toolbar = document.createElement('div');
      toolbar.className = 'viewer-toolbar';
      toolbar.innerHTML =
        '<div class="viewer-toolbar-group">' +
          '<span class="viewer-badge">📽️ ' + slidePaths.length + ' slides</span>' +
        '</div>' +
        '<div class="viewer-toolbar-group">' +
          '<span style="font-size:12px;color:var(--muted)">Scroll to view all slides</span>' +
        '</div>';

      const deck = document.createElement('div');
      deck.className = 'ppt-deck';

      slidePaths.forEach((slidePath, idx) => {
        const xmlText = readZipText(files, slidePath);
        if (!xmlText) return;
        const doc = parseXmlString(xmlText);

        const card = document.createElement('div');
        card.className = 'ppt-slide';

        const header = document.createElement('div');
        header.className = 'ppt-slide-header';
        header.innerHTML = '<span>Slide ' + (idx + 1) + ' / ' + slidePaths.length + '</span>';
        card.appendChild(header);

        let slideTitle = '';
        const bodyParagraphs = [];

        findDescendantElements(doc.documentElement, 'sp').forEach((sp) => {
          const ph = findDescendantElements(sp, 'ph')[0];
          const phType = ph ? getXmlAttr(ph, 'type') : '';
          const isTitle = phType === 'title' || phType === 'ctrTitle';

          const paras = findDescendantElements(sp, 'p')
            .map((p) => findDescendantElements(p, 't').map((t) => t.textContent || '').join('').trim())
            .filter(Boolean);

          if (isTitle && !slideTitle && paras.length) {
            slideTitle = paras.join(' ');
          } else {
            paras.forEach((line) => bodyParagraphs.push(line));
          }
        });

        if (slideTitle) {
          const titleEl = document.createElement('div');
          titleEl.className = 'ppt-slide-title';
          titleEl.textContent = slideTitle;
          card.appendChild(titleEl);
        }

        const bodyEl = document.createElement('div');
        bodyEl.className = 'ppt-slide-body';
        bodyParagraphs.forEach((line) => {
          const p = document.createElement('p');
          p.textContent = '• ' + line;
          bodyEl.appendChild(p);
        });

        findDescendantElements(doc.documentElement, 'tbl').forEach((tbl) => {
          const table = document.createElement('table');
          table.className = 'data-table';
          table.style.marginTop = '10px';
          findChildElements(tbl, 'tr').forEach((trEl) => {
            const tr = document.createElement('tr');
            findChildElements(trEl, 'tc').forEach((tcEl) => {
              const td = document.createElement('td');
              td.textContent = findDescendantElements(tcEl, 't').map((t) => t.textContent || '').join(' ');
              tr.appendChild(td);
            });
            table.appendChild(tr);
          });
          bodyEl.appendChild(table);
        });

        if (!slideTitle && !bodyEl.childNodes.length) {
          const emptyP = document.createElement('p');
          emptyP.style.color = 'var(--muted)';
          emptyP.textContent = '(Slide contains only graphics or no extractable text)';
          bodyEl.appendChild(emptyP);
        }
        card.appendChild(bodyEl);

        const slideNum = (slidePath.match(/slide(\\d+)\\.xml$/i) || [0, ''])[1];
        const notesXml = slideNum ? readZipText(files, 'ppt/notesSlides/notesSlide' + slideNum + '.xml') : null;
        if (notesXml) {
          const notesDoc = parseXmlString(notesXml);
          const notesText = findDescendantElements(notesDoc.documentElement, 't')
            .map((t) => t.textContent || '')
            .join(' ')
            .trim();
          if (notesText) {
            const notesEl = document.createElement('div');
            notesEl.className = 'ppt-slide-notes';
            notesEl.textContent = 'Notes: ' + notesText;
            card.appendChild(notesEl);
          }
        }

        deck.appendChild(card);
      });

      shell.appendChild(toolbar);
      shell.appendChild(deck);
      container.innerHTML = '';
      container.appendChild(shell);
    }
  `;
}

module.exports = {
  escapeHtml,
  detectCsvDelimiter,
  parseCsv,
  columnRefToIndex,
  indexToColumnRef,
  renderViewerStyles,
  renderViewerClientScript,
};
