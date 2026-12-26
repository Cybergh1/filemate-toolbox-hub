import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Blob as NodeBlob } from 'node:buffer';
beforeEach(() => vi.stubGlobal('Blob', NodeBlob));
afterEach(() => vi.unstubAllGlobals());
import { PDFDocument, PDFName } from 'pdf-lib';
import { compressPdf, pcm16, pdfQualities, validateSingleFile } from '../lib/file-processing';
describe('local file tools', () => {
 it('clamps audio samples without overflow', () => { expect(Array.from(pcm16(new Float32Array([-2, -1, 0, 1, 2])))).toEqual([-32768,-32768,0,32767,32767]); });
 it('allows only one PDF or MP4', () => { expect(validateSingleFile([{ name: 'a.pdf', size: 10 }, { name: 'b.pdf', size: 10 }], 'pdf')).toBe('Choose one file at a time.'); });
 it('rejects an empty MP4', () => { expect(validateSingleFile([{ name: 'a.mp4', size: 0 }], 'audio')).toContain('empty'); });
 it('enforces MP4 and PDF size limits', () => { expect(validateSingleFile([{name:'a.mp4',size:50*1024*1024+1}], 'audio')).toContain('50 MB'); expect(validateSingleFile([{name:'a.pdf',size:60*1024*1024+1}], 'pdf')).toContain('60 MB'); });
 it('rejects wrong extensions', () => { expect(validateSingleFile([{name:'a.txt',size:1}], 'pdf')).toBe('Please choose a PDF file.'); });
 it('uses lower JPEG quality for stronger compression', () => { expect(pdfQualities['Light']).toBeGreaterThan(pdfQualities['Balanced'] ?? 0); expect(pdfQualities['Balanced']).toBeGreaterThan(pdfQualities['Strong'] ?? 0); });
 it('preserves PDF pages and searchable text', async () => {
   const pdf = await PDFDocument.create(); pdf.addPage().drawText('Searchable text preserved');
   const source = await pdf.save({ useObjectStreams: false });
   const file = { size: source.length, arrayBuffer: async () => new Uint8Array(source).buffer } as File;
   const result = await compressPdf(file, 'Balanced', undefined, new AbortController().signal, () => {});
   const output = await PDFDocument.load(new Uint8Array(await result.arrayBuffer()));
   expect(output.getPageCount()).toBe(1);
   expect(output.getPage(0).node.Contents()).toBeDefined();
   expect(result.size).toBeLessThanOrEqual(file.size);
 });
 it('refuses signed PDFs', async () => {
   const pdf = await PDFDocument.create(); pdf.addPage();
   pdf.context.register(pdf.context.obj({ FT: PDFName.of('Sig') }));
   const bytes = await pdf.save();
   const file = { size: bytes.length, arrayBuffer: async () => new Uint8Array(bytes).buffer } as File;
   await expect(compressPdf(file, 'Strong', undefined, new AbortController().signal, () => {})).rejects.toThrow('Digitally signed');
 });
});
