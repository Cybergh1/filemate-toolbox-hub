import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { validateVideoUrl } from '@/lib/video-tools';
import { lookupVideo } from '@/lib/video-provider.server';
export const Route = createFileRoute('/api/video')({ server: { handlers: { POST: async ({ request }) => {
  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) return Response.json({error:'This request must come from FileMate.'},{status:403});
  if (Number(request.headers.get('Content-Length') ?? 0) > 4096) return Response.json({error:'The video link is too long.'},{status:413});
  try {
    const input = z.object({url:z.string().max(2048),platform:z.enum(['x','tiktok']),consent:z.literal(true)}).parse(await request.json());
    const error = validateVideoUrl(input.url,input.platform);
    if (error) return Response.json({error},{status:400});
    return Response.json(await lookupVideo(input.url,input.platform),{headers:{'Cache-Control':'no-store'}});
  } catch (error) {
    if (error instanceof z.ZodError) return Response.json({error:'Enter a valid video link and allow the selected service to fetch it.'},{status:400});
    return Response.json({error: error instanceof Error && error.name === 'TimeoutError' ? 'The free video service timed out. Please try again later.' : error instanceof Error && !error.message.includes('JSON') && !error.message.includes('fetch failed') ? error.message : 'The free video service is unavailable. Please try again later.'},{status:502});
  }
} } } });
