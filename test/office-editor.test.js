const test = require('node:test');
const assert = require('node:assert/strict');
const JSZip = require('jszip');
const { JSDOM } = require('jsdom');
const { renderEditorClientScript } = require('../src/editorUtils');

async function openEditor(extension, files) {
  const zip = new JSZip();
  for (const [name, content] of Object.entries(files)) zip.file(name, content);
  const original = await zip.generateAsync({ type: 'uint8array' });
  const dom = new JSDOM('<!doctype html><body><div id="editor"></div></body>', { runScripts: 'outside-only' });
  const { window } = dom;
  let downloaded;
  window.JSZip = JSZip;
  window.parseXmlString = (xml) => new window.DOMParser().parseFromString(xml, 'application/xml');
  window.showToast = () => {};
  window.setTimeout = () => 0;
  window.URL.createObjectURL = (blob) => { downloaded = blob; return 'blob:test'; };
  window.HTMLAnchorElement.prototype.click = function () {};
  window.eval(renderEditorClientScript());
  const container = window.document.getElementById('editor');
  await window.renderLocalOfficeEditor(container, original, { extension, name: 'sample' + extension });
  return {
    dom,
    container,
    original,
    async save() {
      await container._activeSaveHandler();
      assert.ok(downloaded, 'edited copy should be downloaded');
      return JSZip.loadAsync(await downloaded.arrayBuffer());
    },
  };
}

function edit(input, value) {
  input.value = value;
  input.dispatchEvent(new input.ownerDocument.defaultView.Event('input'));
}

test('local DOCX editor changes only edited text runs and preserves other parts', async () => {
  const xml = '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:rPr><w:b/></w:rPr><w:t>Before</w:t></w:r><w:r><w:t> untouched</w:t></w:r></w:p></w:body></w:document>';
  const editor = await openEditor('.docx', { 'word/document.xml': xml, 'word/media/image.png': 'image bytes' });
  edit(editor.container.querySelector('textarea'), ' After & more ');
  const result = await editor.save();
  const updated = await result.file('word/document.xml').async('string');
  assert.match(updated, / After &amp; more /);
  assert.match(updated, /<w:b\/>/);
  assert.match(updated, / untouched/);
  assert.equal(await result.file('word/media/image.png').async('string'), 'image bytes');
  assert.equal(await (await JSZip.loadAsync(editor.original)).file('word/document.xml').async('string'), xml);
  editor.dom.window.close();
});

test('local XLSX editor preserves formulas and unrelated cells', async () => {
  const ns = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const sheet = `<worksheet xmlns="${ns}"><sheetData><row r="1"><c r="A1" s="2" t="s"><v>0</v></c><c r="B1"><f>1+1</f><v>2</v></c><c r="C1"><v>4</v></c></row></sheetData><mergeCells count="1"><mergeCell ref="D1:E1"/></mergeCells></worksheet>`;
  const editor = await openEditor('.xlsx', {
    'xl/worksheets/sheet1.xml': sheet,
    'xl/sharedStrings.xml': `<sst xmlns="${ns}"><si><t>Shared</t></si></sst>`,
    'xl/workbook.xml': `<workbook xmlns="${ns}"><sheets/></workbook>`,
  });
  const inputs = editor.container.querySelectorAll('textarea');
  assert.equal(inputs[0].value, 'Shared');
  assert.equal(inputs[1].readOnly, true);
  assert.equal(inputs[2].readOnly, false);
  edit(inputs[0], 'New & text');
  edit(inputs[2], '5');
  const result = await editor.save();
  const updated = await result.file('xl/worksheets/sheet1.xml').async('string');
  assert.match(updated, /r="A1" s="2" t="inlineStr"/);
  assert.match(updated, /New &amp; text/);
  assert.match(updated, /<f>1\+1<\/f><v>2<\/v>/);
  assert.match(updated, /r="C1"><v>5<\/v>/);
  assert.match(updated, /mergeCell ref="D1:E1"/);
  assert.match(await result.file('xl/workbook.xml').async('string'), /fullCalcOnLoad="1"/);
  assert.match(await result.file('xl/sharedStrings.xml').async('string'), /Shared/);
  editor.dom.window.close();
});

test('local PPTX editor preserves slide shapes and unedited slides', async () => {
  const slide = '<p:sld xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><p:sp><a:t>Title</a:t></p:sp><p:pic/></p:sld>';
  const editor = await openEditor('.pptx', { 'ppt/slides/slide1.xml': slide, 'ppt/slides/slide2.xml': slide });
  edit(editor.container.querySelector('textarea'), 'New title');
  const result = await editor.save();
  assert.match(await result.file('ppt/slides/slide1.xml').async('string'), /New title/);
  assert.match(await result.file('ppt/slides/slide1.xml').async('string'), /<p:pic\/>/);
  assert.equal(await result.file('ppt/slides/slide2.xml').async('string'), slide);
  editor.dom.window.close();
});

test('local editor rejects unsupported legacy formats', async () => {
  const editor = await openEditor('.doc', {});
  assert.match(editor.container.textContent, /supports .docx, .xlsx and .pptx only/);
  assert.equal(editor.container._activeSaveHandler, null);
  editor.dom.window.close();
});
