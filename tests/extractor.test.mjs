import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import {
  extractDocumentPages,
  isSupportedDocumentExtension,
} from '../apps/api/dist/rag/extractor.js';

const require = createRequire(import.meta.url);
const JSZip = require('../apps/api/node_modules/jszip');

test('isSupportedDocumentExtension accepts supported formats and rejects others', () => {
  assert.equal(isSupportedDocumentExtension('book.pdf'), true);
  assert.equal(isSupportedDocumentExtension('notes.md'), true);
  assert.equal(isSupportedDocumentExtension('notes.markdown'), true);
  assert.equal(isSupportedDocumentExtension('readme.txt'), true);
  assert.equal(isSupportedDocumentExtension('report.docx'), true);
  assert.equal(isSupportedDocumentExtension('slides.pptx'), true);
  assert.equal(isSupportedDocumentExtension('legacy.ppt'), false);
  assert.equal(isSupportedDocumentExtension('image.png'), false);
});

test('extractDocumentPages parses Markdown preserving heading font sizes', async () => {
  const md = Buffer.from(
    '# Unit 1: Basics\nIntro paragraph.\n## 1.1 Subtopic\nMore details.',
    'utf-8',
  );
  const pages = await extractDocumentPages(md, 'basics.md');

  assert.equal(pages.length, 1);
  assert.equal(pages[0].pageNumber, 1);
  assert.equal(pages[0].lines[0].text, 'Unit 1: Basics');
  assert.ok(pages[0].lines[0].fontSize > pages[0].lines[1].fontSize);
  assert.ok(pages[0].lines[2].fontSize > pages[0].lines[3].fontSize);
});

test('extractDocumentPages parses plain TXT cleanly', async () => {
  const txt = Buffer.from('Alpha line\n\nBeta line\nGamma line', 'utf-8');
  const pages = await extractDocumentPages(txt, 'sample.txt');

  assert.equal(pages.length, 1);
  assert.equal(pages[0].lines.length, 3);
  assert.match(pages[0].text, /Alpha line/);
  assert.match(pages[0].text, /Gamma line/);
});

test('extractDocumentPages parses PPTX slide-by-slide with XML entity decoding', async () => {
  const zip = new JSZip();
  zip.file(
    'ppt/slides/slide1.xml',
    '<p:sld><a:p><a:r><a:t>DBMS &amp; SQL</a:t></a:r></a:p><a:p><a:r><a:t>Tables &lt;rows&gt;</a:t></a:r></a:p></p:sld>',
  );
  zip.file(
    'ppt/slides/slide2.xml',
    '<p:sld><a:p><a:r><a:t>Normalization</a:t></a:r></a:p></p:sld>',
  );
  const buf = await zip.generateAsync({ type: 'nodebuffer' });

  const pages = await extractDocumentPages(buf, 'lecture.pptx');

  assert.equal(pages.length, 2);
  assert.equal(pages[0].pageNumber, 1);
  assert.equal(pages[0].lines[0].text, 'DBMS & SQL');
  assert.equal(pages[0].lines[1].text, 'Tables <rows>');
  assert.equal(pages[1].pageNumber, 2);
  assert.equal(pages[1].lines[0].text, 'Normalization');
});

test('extractDocumentPages rejects legacy binary .ppt with helpful message', async () => {
  await assert.rejects(
    () => extractDocumentPages(Buffer.from('binary'), 'old.ppt'),
    /\.pptx|\.pdf/i,
  );
});
