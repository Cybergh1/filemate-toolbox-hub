import { z } from 'zod';
import { allowedMediaUrl, type VideoPreview } from './video-tools';
const videoString = z.string().default('');
const tikwm = z.object({ code: z.number(), msg: z.string().optional(), data: z.object({ title: videoString, play: videoString, hdplay: videoString }).optional() });
const fx = z.object({ code: z.number(), message: z.string().optional(), tweet: z.object({ text: videoString, media: z.object({ videos: z.array(z.object({ url: videoString, formats: z.array(z.object({ url: z.string(), container: z.string().optional(), codec: z.string().optional(), bitrate: z.number().optional() })).optional() })).optional() }).optional() }).nullable().optional() });
export async function lookupVideo(url: string, platform: string): Promise<VideoPreview> {
  const source = new URL(url);
  const id = platform === 'x' ? source.pathname.match(/\/status\/(\d{2,20})/)?.[1] : source.pathname.match(/\/(?:video|v)\/(\d+)/)?.[1];
  const endpoint = platform === 'x' ? `https://api.fxtwitter.com/status/${id}` : `https://www.tikwm.com/api/?${new URLSearchParams({ url: id ?? url, hd: '1' })}`;
  const response = await fetch(endpoint, { headers: { 'User-Agent': 'FileMate/1.0 (filemate-toolbox-hub.lovable.app)', Accept: 'application/json' }, signal: AbortSignal.timeout(30_000), redirect: 'error' });
  if (!response.ok) throw new Error(`The free video service returned ${response.status}. Please try again later.`);
  if (platform === 'x') {
    const data = fx.parse(await response.json());
    if (data.code !== 200 || !data.tweet) throw new Error('The free X service could not find this post. It may be private, deleted, or temporarily unavailable.');
    const video = data.tweet.media?.videos?.[0];
    if (!video) throw new Error('This post does not contain a downloadable video.');
    const options = (video.formats ?? []).filter(format => format.container === 'mp4' && format.codec !== 'hevc' && allowedMediaUrl(format.url)).sort((a,b) => (b.bitrate ?? 0) - (a.bitrate ?? 0)).map((format,index) => ({label: `MP4 ${index === 0 ? '· Best compatible quality' : `· Quality ${index + 1}`}`,url:format.url}));
    if (!options.length && allowedMediaUrl(video.url)) options.push({label:'MP4 · Available quality',url:video.url});
    if (!options.length) throw new Error('The service did not return a supported video file.');
    return { title: data.tweet.text || 'X video', provider: 'FxTwitter', options };
  }
  const data = tikwm.parse(await response.json());
  if (data.code !== 0 || !data.data) throw new Error('The free TikTok service could not fetch this video. Check the public link or try again later.');
  const options = [{ label: 'HD · Available quality', url: data.data.hdplay }, {label:'Standard quality',url:data.data.play}].filter(option => allowedMediaUrl(option.url));
  if (!options.length) throw new Error('This post does not contain a downloadable video.');
  return {title: data.data.title || 'TikTok video',provider:'TikWM',options};
}
