export function validateImages(files: Pick<File, 'type' | 'size'>[]): string | null {
  if (files.length > 20) return 'Choose up to 20 images at a time.';
  if (files.some(file => !['image/jpeg', 'image/png', 'image/webp'].includes(file.type))) return 'Please choose JPG, PNG or WebP images.';
  if (files.some(file => file.size > 50 * 1024 * 1024)) return 'Each image must be smaller than 50 MB.';
  return null;
}
export function targetBytes(value: string, unit: string): number | undefined {
  const amount = Number(value);
  return Number.isFinite(amount) && amount > 0 ? amount * (unit === 'MB' ? 1024 * 1024 : 1024) : undefined;
}
export function formatSize(bytes: number): string {
  return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(2)} MB` : `${(bytes / 1024).toFixed(1)} KB`;
}
export async function compressImage(file: File, quality: number, target?: number): Promise<Blob> {
  const image = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    let width = image.width;
    let height = image.height;
    let q = quality / 100;
    const render = async () => {
      canvas.width = width; canvas.height = height;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Your browser could not process this image.');
      context.drawImage(image, 0, 0, width, height);
      return new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Could not compress this image.')), 'image/webp', q));
    };
    let result = await render();
    if (target) {
      while (result.size > target && q > 0.15) { q = Math.max(0.15, q - 0.1); result = await render(); }
      for (let i = 0; i < 15 && result.size > target && width > 32 && height > 32; i++) {
        width = Math.max(32, Math.round(width * 0.8)); height = Math.max(32, Math.round(height * 0.8)); result = await render();
      }
    }
    return result;
  } finally { image.close(); }
}
export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url; anchor.download = filename; document.body.appendChild(anchor); anchor.click(); anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
export async function deliverImage(blob: Blob, filename: string) {
  const file = new File([blob], filename, { type: blob.type });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: filename }); return; }
    catch (error) { if (error instanceof DOMException && error.name === 'AbortError') return; }
  }
  downloadBlob(blob, filename);
}
