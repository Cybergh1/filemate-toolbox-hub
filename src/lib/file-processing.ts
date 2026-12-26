export const pdfQualities: Record<string, number> = { Light: 0.85, Balanced: 0.65, Strong: 0.4 };
export function pcm16(samples: Float32Array): Int16Array {
  return Int16Array.from(samples, sample => {
    const clamped = Math.max(-1, Math.min(1, sample));
    return Math.round(clamped * (clamped < 0 ? 32768 : 32767));
  });
}
export function validateSingleFile(files: Pick<File, 'name' | 'size'>[], kind: string): string | null {
  if (files.length !== 1) return 'Choose one file at a time.';
  const file = files[0];
  if (!file || file.size === 0) return 'This file is empty. Choose another file.';
  const limit = kind === 'pdf' ? 60 : 50;
  if (file.size > limit * 1024 * 1024) return `Choose a file smaller than ${limit} MB.`;
  if (!file.name.toLowerCase().endsWith(kind === 'pdf' ? '.pdf' : '.mp4')) return `Please choose ${kind === 'pdf' ? 'a PDF' : 'an MP4'} file.`;
  return null;
}
const yieldToBrowser = () => new Promise<void>(resolve => setTimeout(resolve, 0));
export async function convertMp3(file: File, signal: AbortSignal, progress: (text: string) => void): Promise<Blob> {
  const { Mp3Encoder } = await import('@breezystack/lamejs');
  signal.throwIfAborted();
  progress('Reading the audio track…');
  const context = new AudioContext();
  let audio: AudioBuffer;
  try { audio = await context.decodeAudioData(await file.arrayBuffer()); }
  catch { throw new Error('This MP4 has no supported audio track. Try an MP4 with AAC audio in a recent browser.'); }
  finally { await context.close(); }
  signal.throwIfAborted();
  if (audio.duration > 600) throw new Error('Choose a video up to 10 minutes long for on-device conversion.');
  const channels = Math.min(audio.numberOfChannels, 2);
  // Resample consistently, including audio at rates unsupported by the encoder.
  const offline = new OfflineAudioContext(channels, Math.ceil(audio.duration * 44100), 44100);
  const source = offline.createBufferSource(); source.buffer = audio; source.connect(offline.destination); source.start();
  const buffer = await offline.startRendering();
  signal.throwIfAborted();
  const left = buffer.getChannelData(0);
  const right = channels === 2 ? buffer.getChannelData(1) : undefined;
  const encoder = new Mp3Encoder(channels, 44100, 128);
  const chunks: ArrayBuffer[] = [];
  for (let offset = 0; offset < buffer.length; offset += 1152) {
    signal.throwIfAborted();
    const encoded = encoder.encodeBuffer(pcm16(left.subarray(offset, offset + 1152)), right ? pcm16(right.subarray(offset, offset + 1152)) : undefined);
    if (encoded.length) chunks.push(new Uint8Array(encoded).buffer);
    if (offset % (1152 * 80) === 0) { progress(`Converting to MP3… ${Math.round(offset / buffer.length * 100)}%`); await yieldToBrowser(); }
  }
  chunks.push(new Uint8Array(encoder.flush()).buffer);
  return new Blob(chunks, { type: 'audio/mpeg' });
}
export async function compressPdf(file: File, level: string, target: number | undefined, signal: AbortSignal, progress: (text: string) => void): Promise<Blob> {
  const { PDFDocument, PDFRawStream, PDFName, PDFNumber, PDFDict } = await import('pdf-lib');
  signal.throwIfAborted();
  progress('Reading your document…');
  const document = await PDFDocument.load(await file.arrayBuffer(), { updateMetadata: false });
  const objects = document.context.enumerateIndirectObjects();
  for (const [, object] of objects) {
    if (object instanceof PDFDict && (object.has(PDFName.of('ByteRange')) || object.get(PDFName.of('FT'))?.toString() === '/Sig')) throw new Error('Digitally signed PDFs cannot be compressed without invalidating their signatures.');
  }
  const images = objects.filter(([, object]) => object instanceof PDFRawStream && object.dict.get(PDFName.of('Subtype'))?.toString() === '/Image');
  const passes = target ? [pdfQualities[level] ?? 0.65, 0.35, 0.15] : [pdfQualities[level] ?? 0.65];
  let smallest = file as Blob;
  for (const quality of passes) {
    for (const [index, [ref, object]] of images.entries()) {
      signal.throwIfAborted();
      if (!(object instanceof PDFRawStream)) continue;
      const dict = object.dict;
      // Leave masks, indexed/CMYK images, special decoding and non-JPEG streams intact.
      if (!['/DCTDecode', '[ /DCTDecode ]'].includes(dict.get(PDFName.of('Filter'))?.toString() ?? '') || dict.get(PDFName.of('ColorSpace'))?.toString() !== '/DeviceRGB' || dict.get(PDFName.of('BitsPerComponent'))?.toString() !== '8' || ['SMask', 'Mask', 'Decode', 'DecodeParms'].some(key => dict.has(PDFName.of(key)))) continue;
      progress(`Optimizing images… ${index + 1}/${images.length}`);
      const bytes = new Uint8Array(object.getContents());
      let bitmap: ImageBitmap;
      try { bitmap = await createImageBitmap(new Blob([bytes.buffer], { type: 'image/jpeg' })); }
      catch { continue; }
      try {
        if (bitmap.width * bitmap.height > 24_000_000) continue;
        const canvas = window.document.createElement('canvas'); canvas.width = bitmap.width; canvas.height = bitmap.height;
        const context = canvas.getContext('2d'); if (!context) throw new Error('This browser cannot optimize PDF images.');
        context.drawImage(bitmap, 0, 0);
        const compressed = await new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Could not optimize a PDF image.')), 'image/jpeg', quality));
        if (compressed.size < bytes.length) {
          const next = dict.clone(document.context); next.set(PDFName.of('Length'), PDFNumber.of(compressed.size));
          document.context.assign(ref, PDFRawStream.of(next, new Uint8Array(await compressed.arrayBuffer())));
        }
      } finally { bitmap.close(); }
      await yieldToBrowser();
    }
    signal.throwIfAborted(); progress('Saving the optimized PDF…');
    const saved = await document.save({ useObjectStreams: true });
    const candidate = new Blob([new Uint8Array(saved).buffer], { type: 'application/pdf' });
    if (candidate.size < smallest.size) smallest = candidate;
    if (!target || smallest.size <= target) break;
  }
  return smallest;
}
