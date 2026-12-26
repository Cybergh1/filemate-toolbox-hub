import { describe, expect, it } from 'vitest';
import { allowedMediaUrl, validateVideoUrl } from '../lib/video-tools';
describe('video address safety', () => {
 it('accepts public TikTok and X post links', () => {expect(validateVideoUrl('https://www.tiktok.com/@tiktok/video/7460937381265411370','tiktok')).toBeNull();expect(validateVideoUrl('https://x.com/test/status/12345','x')).toBeNull();});
 it('accepts TikTok short links', () => { expect(validateVideoUrl('https://vm.tiktok.com/abc/','tiktok')).toBeNull(); });
 it('rejects unrelated hosts, credentials and insecure links', () => { for(const url of ['https://x.com.evil.test/a/status/12345','http://x.com/a/status/12345','https://u:p@x.com/a/status/12345']) expect(validateVideoUrl(url,'x')).not.toBeNull(); });
 it('rejects X profile links', () => {expect(validateVideoUrl('https://x.com/example','x')).not.toBeNull();});
 it('allows only known media hosts', () => {expect(allowedMediaUrl('https://video.twimg.com/a.mp4')).toBe(true);expect(allowedMediaUrl('https://v16.tiktokcdn-us.com/video')).toBe(true);});
 it('rejects arbitrary hosts and ports', () => {for(const url of ['http://127.0.0.1/video','https://example.com/video','https://video.twimg.com.evil.test/video','https://video.twimg.com:444/video','https://user:pass@video.twimg.com/video']) expect(allowedMediaUrl(url)).toBe(false);});
});
