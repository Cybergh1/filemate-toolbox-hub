export type VideoOption = { label: string; url: string };
export type VideoPreview = { title: string; provider: string; options: VideoOption[] };
export function validateVideoUrl(value: string, platform: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return 'Please use a public HTTPS video link.';
    if (platform === 'x') {
      if (!['x.com','www.x.com','twitter.com','www.twitter.com'].includes(url.hostname) || !/\/status\/\d{2,20}(?:\/|$)/.test(url.pathname)) return 'Please paste a public X video link.';
    } else if (!['tiktok.com','www.tiktok.com','m.tiktok.com','vm.tiktok.com','vt.tiktok.com'].includes(url.hostname) || url.pathname === '/') return 'Please paste a public TikTok video link.';
    return null;
  } catch { return `Please paste a valid ${platform === 'x' ? 'X' : 'TikTok'} video link.`; }
}
export function allowedMediaUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && !url.port && (url.hostname === 'video.twimg.com' || ['tiktokcdn.com','tiktokcdn-us.com','tikwm.com'].some(host => url.hostname === host || url.hostname.endsWith(`.${host}`)));
  } catch { return false; }
}
