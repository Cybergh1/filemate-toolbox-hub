import { describe, expect, it } from 'vitest';
import { validateImages, targetBytes } from '../lib/image-tools';
describe('image tool limits', () => {
 it('accepts the supported image types', () => { expect(validateImages(['image/jpeg', 'image/png', 'image/webp'].map(type => ({type, size: 100})))).toBeNull(); });
 it('rejects unsupported images', () => { expect(validateImages([{ type: 'image/heic', size: 100 }])).toBe('Please choose JPG, PNG or WebP images.'); });
 it('limits a batch to 20 images', () => { expect(validateImages(Array.from({ length: 21 }, () => ({type: 'image/png', size: 100})))).toBe('Choose up to 20 images at a time.'); });
 it('limits each image to 50 MB', () => { expect(validateImages([{type: 'image/png', size: 50 * 1024 * 1024 + 1}])).toBe('Each image must be smaller than 50 MB.'); });
 it('converts a KB target to bytes', () => { expect(targetBytes('190', 'KB')).toBe(194560); });
 it('converts an MB target to bytes', () => { expect(targetBytes('2', 'MB')).toBe(2097152); });
 it('ignores empty or invalid targets', () => { expect(targetBytes('', 'KB')).toBeUndefined(); expect(targetBytes('-1', 'KB')).toBeUndefined(); });
});
