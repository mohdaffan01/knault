import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import {
  extractDocumentPages,
  isSupportedDocumentExtension,
} from '../../rag/extractor.js';

describe('extractor', () => {
  it('accepts supported formats and rejects others', () => {
    expect(isSupportedDocumentExtension('book.pdf')).toBe(true);
    expect(isSupportedDocumentExtension('notes.md')).toBe(true);
    expect(isSupportedDocumentExtension('notes.markdown')).toBe(true);
    expect(isSupportedDocumentExtension('readme.txt')).toBe(true);
    expect(isSupportedDocumentExtension('report.docx')).toBe(true);
    expect(isSupportedDocumentExtension('slides.pptx')).toBe(true);
    expect(isSupportedDocumentExtension('legacy.ppt')).toBe(false);
    expect(isSupportedDocumentExtension('image.png')).toBe(false);
  });

  it('parses Markdown preserving heading font sizes', async () => {
    const md = Buffer.from(
      '# Unit 1: Basics\nIntro paragraph.\n## 1.1 Subtopic\nMore details.',
      'utf-8',
    );
    const pages = await extractDocumentPages(md, 'basics.md');

    expect(pages).toHaveLength(1);
    expect(pages[0].pageNumber).toBe(1);
    expect(pages[0].lines[0].text).toBe('Unit 1: Basics');
    expect(pages[0].lines[0].fontSize).toBeGreaterThan(pages[0].lines[1].fontSize);
    expect(pages[0].lines[2].fontSize).toBeGreaterThan(pages[0].lines[3].fontSize);
  });

  it('parses plain TXT cleanly', async () => {
    const txt = Buffer.from('Alpha line\n\nBeta line\nGamma line', 'utf-8');
    const pages = await extractDocumentPages(txt, 'sample.txt');

    expect(pages).toHaveLength(1);
    expect(pages[0].lines).toHaveLength(3);
    expect(pages[0].text).toMatch(/Alpha line/);
    expect(pages[0].text).toMatch(/Gamma line/);
  });

  it('parses PPTX slide-by-slide with XML entity decoding', async () => {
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

    expect(pages).toHaveLength(2);
    expect(pages[0].pageNumber).toBe(1);
    expect(pages[0].lines[0].text).toBe('DBMS & SQL');
    expect(pages[0].lines[1].text).toBe('Tables <rows>');
    expect(pages[1].pageNumber).toBe(2);
    expect(pages[1].lines[0].text).toBe('Normalization');
  });

  it('rejects legacy binary .ppt with helpful message', async () => {
    await expect(
      extractDocumentPages(Buffer.from('binary'), 'old.ppt'),
    ).rejects.toThrow(/\.pptx|\.pdf/i);
  });
});
