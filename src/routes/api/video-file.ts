import { createFileRoute } from '@tanstack/react-router';
import { allowedMediaUrl } from '@/lib/video-tools';
export const Route = createFileRoute('/api/video-file')({ server: { handlers: { GET: async ({ request }) => {
  let url = new URL(request.url).searchParams.get('url') ?? '';
  if (!allowedMediaUrl(url)) return Response.json({error:'Unsupported video address.'},{status:400});
  try {
    let response: Response | undefined;
    for (let redirects = 0; redirects < 4; redirects++) {
      if (!allowedMediaUrl(url)) return Response.json({error:'Unsupported video redirect.'},{status:400});
      response = await fetch(url,{redirect:'manual',signal:AbortSignal.timeout(45_000)});
      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('Location'); await response.body?.cancel();
        if (!location) return Response.json({error:'Video link expired. Fetch a new preview.'},{status:502});
        url = new URL(location,url).href; continue;
      }
      break;
    }
    if (!response?.ok || !response.body) return Response.json({error:'This video link is unavailable or expired. Fetch a new preview.'},{status:502});
    if (!response.headers.get('Content-Type')?.startsWith('video/') && !response.headers.get('Content-Type')?.includes('octet-stream')) { await response.body.cancel(); return Response.json({error:'The service did not return a video file.'},{status:502}); }
    const limit = 100 * 1024 * 1024;
    if (Number(response.headers.get('Content-Length') ?? 0) > limit) { await response.body.cancel(); return Response.json({error:'Video downloads are limited to 100 MB.'},{status:413}); }
    let size = 0;
    const stream = response.body.pipeThrough(new TransformStream<Uint8Array,Uint8Array>({transform(chunk,controller) {size += chunk.byteLength; if (size > limit) throw new Error('Video exceeds 100 MB.'); controller.enqueue(chunk);}}));
    return new Response(stream,{headers:{'Content-Type':'video/mp4','Content-Disposition':'attachment; filename="filemate-video.mp4"','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
  } catch { return Response.json({error:'Could not download this video. Try fetching a new preview.'},{status:502}); }
} } } });
