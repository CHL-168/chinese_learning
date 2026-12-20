// Client-side PDF-adjacent material parsers for TXT, Markdown and DOCX.
// Run: node --test tests/material-upload-parse.test.mjs
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {deflateRawSync} from 'node:zlib';
import vm from 'node:vm';

const html = readFileSync(new URL('../launch.html', import.meta.url), 'utf8');
const start = html.indexOf('/* material-parse: begin */');
const end = html.indexOf('/* material-parse: end */');
assert.ok(start > 0 && end > start, 'material-parse block missing');

const ctx = {TextDecoder, Blob, Response, DecompressionStream, Uint8Array, DataView, Error};
vm.createContext(ctx);
const api = vm.runInContext(html.slice(start, end) + '\n;({cleanMarkdownText,docxXmlToText,readDocxXml,parseMaterialUpload,materialPlainResult,cleanPdfPageText})', ctx);

function u16(n){const b=Buffer.alloc(2);b.writeUInt16LE(n);return b}
function u32(n){const b=Buffer.alloc(4);b.writeUInt32LE(n);return b}

function zipDocx(xml, method=0){
  const name = Buffer.from('word/document.xml');
  const raw = Buffer.from(xml, 'utf8');
  const data = method===8 ? deflateRawSync(raw) : raw;
  const local = Buffer.concat([
    u32(0x04034b50), u16(20), u16(0), u16(method), u16(0), u16(0), u32(0),
    u32(data.length), u32(raw.length), u16(name.length), u16(0), name, data
  ]);
  const central = Buffer.concat([
    u32(0x02014b50), u16(20), u16(20), u16(0), u16(method), u16(0), u16(0), u32(0),
    u32(data.length), u32(raw.length), u16(name.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(0), name
  ]);
  const eocd = Buffer.concat([
    u32(0x06054b50), u16(0), u16(0), u16(1), u16(1), u32(central.length), u32(local.length), u16(0)
  ]);
  return Buffer.concat([local, central, eocd]);
}

const SAMPLE_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    <w:p><w:r><w:t>週末你想去哪裡？</w:t></w:r></w:p>
    <w:p><w:r><w:t>天氣好的話，去爬山。</w:t></w:r></w:p>
  </w:body>
</w:document>`;

test('markdown cleanup keeps paragraphs and drops markup', () => {
  const text = api.cleanMarkdownText('# 週末計畫\n\n- **爬山**\n- [夜市](https://example.test)\n\n> 記得帶雨傘\n');
  assert.match(text, /週末計畫/);
  assert.match(text, /爬山/);
  assert.match(text, /夜市/);
  assert.match(text, /記得帶雨傘/);
  assert.doesNotMatch(text, /# |\*\*|https:\/\/example/);
  assert.match(text, /\n/);
});

test('docx xml extraction joins runs and keeps paragraph breaks', () => {
  const text = api.docxXmlToText('<w:p><w:r><w:t>週末</w:t></w:r><w:r><w:t>出門</w:t></w:r></w:p><w:p><w:r><w:t>爬山</w:t></w:r></w:p>');
  assert.equal(text, '週末出門\n\n爬山');
});

test('stored and deflated docx buffers extract document.xml text', async () => {
  for (const method of [0, 8]) {
    const xml = await api.readDocxXml(zipDocx(SAMPLE_XML, method));
    const text = api.docxXmlToText(xml);
    assert.match(text, /週末你想去哪裡？/);
    assert.match(text, /天氣好的話，去爬山。/);
  }
});

test('parseMaterialUpload reads txt, md, docx and rejects legacy doc', async () => {
  const txt = await api.parseMaterialUpload({name:'lesson.txt', text: async () => '第一段\n\n第二段'});
  assert.equal(txt.text, '第一段\n\n第二段');
  const md = await api.parseMaterialUpload({name:'lesson.md', text: async () => '# 標題\n\n**週末**去爬山'});
  assert.equal(md.text.includes('標題'), true);
  assert.equal(md.text.includes('週末去爬山'), true);
  const stored = zipDocx(SAMPLE_XML, 0);
  const docx = await api.parseMaterialUpload({name:'lesson.docx', arrayBuffer: async () => stored.buffer.slice(stored.byteOffset, stored.byteOffset+stored.byteLength)});
  assert.match(docx.text, /週末你想去哪裡？/);
  await assert.rejects(() => api.parseMaterialUpload({name:'old.doc', text: async () => ''}), /另存為 \.docx/);
  assert.equal(await api.parseMaterialUpload({name:'scan.pdf'}), null);
});

test('pdf text cleaner repairs duplicated glyphs and quote encoding without dropping lesson examples', () => {
  const noisy = api.cleanPdfPageText('用法或語境 ： 不不論……用用來表示論論什麼情況或件件，結都都不會改變。');
  assert.match(noisy, /「不論……」用來表示論什麼情況或件，結果都不會改變。/);
  assert.match(noisy, /結果都不會改變/);
  assert.doesNotMatch(noisy, /不不論|用用來|論論|結都都/);
  const keep = api.cleanPdfPageText('不論是工作日還是週末，他總是很早起床。他常常去圖書館。');
  assert.equal(keep, '不論是工作日還是週末，他總是很早起床。他常常去圖書館。');
  const even = api.cleanPdfPageText('不……，甚至……用用於強 某事過過了常常的程度');
  assert.match(even, /「……，甚至……」用於強 某事過了常常的程度/);
  assert.equal(api.cleanPdfPageText('論論在什麼情況下，某件事仍然會發生。'), '論在什麼情況下，某件事仍然會發生。');
});

test('upload inputs advertise PDF, Word, TXT and Markdown', () => {
  assert.match(html, /accept="\.pdf,\.docx,\.txt,\.md/);
  assert.match(html, /PDF、Word \(\.docx\)、TXT、Markdown \(\.md\)/);
  const workspace = readFileSync(new URL('../workspace.html', import.meta.url), 'utf8');
  assert.match(workspace, /accept="\.pdf,\.docx,\.txt,\.md/);
});
