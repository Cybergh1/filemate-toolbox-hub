import { createFileRoute, Link } from '@tanstack/react-router';
export const Route = createFileRoute('/help')({
 head: () => ({ meta: [{ title: 'Help & tips — FileMate' }, { name: 'description', content: 'Quick answers for using FileMate’s file tools.' }, { property: 'og:title', content: 'Help & tips — FileMate' }, { property: 'og:description', content: 'Get more from your everyday toolkit.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] }),
 component: Help,
});
function Help() {
 return <article className="information-page page-enter"><p className="eyebrow">A LITTLE GUIDANCE</p><h1>Help & tips</h1><p className="subtitle">A few answers, when you need them.</p>{[
 ['How do I compress an image?', 'Choose Image Compressor, select your JPG, PNG or WebP photos, adjust quality and tap Compress image. When processing finishes, tap Save image.'],
 ['Can I set a target file size?', 'Yes. Enter a target in KB or MB. We lower image quality first, then dimensions. Targets are best-effort; check the result before uploading it to another website.'],
 ['Which files can I choose?', 'Images: JPG, PNG or WebP, up to 20 at a time and 50 MB per image. The MP4 screen accepts files up to 50 MB; the PDF screen accepts files up to 60 MB.'],
 ['How do I convert an MP4 to MP3?', 'Choose an MP4 with a supported audio track, up to 50 MB and 10 minutes long. Tap Convert to MP3, keep the screen open, then Save MP3. Audio is encoded at 128 kbps on your device. Some audio formats are not supported by every browser.'],
 ['How does PDF compression work?', 'Choose a PDF up to 60 MB. Pick Light, Balanced or Strong and optionally a target size. The tool optimizes supported RGB JPEG images and PDF storage without flattening pages. Text stays searchable. Password-protected and signed PDFs are rejected; already optimized files may not shrink.'],
 ['How do I download a video?', 'Choose TikTok or X, paste a public link, and confirm that you have permission to save the video and send the link to the named service. Fetch preview, choose an available quality, then Prepare download and Save video. Free TikWM and FxTwitter services may fail for private, deleted or unavailable videos. Downloads are limited to 100 MB.'],
 ['Where did my download go?', 'Check your browser’s downloads or your phone’s Files app. On supported phones, Save image opens a share sheet where you can save the file. History shows this session’s actions, not copies of your files.'],
 ['Why is my image not smaller?', 'Already-compressed images may have little room to shrink. Try lower quality or a target size. The result is saved as WebP, so check that your destination accepts this format.'],
 ['Which videos am I allowed to download?', 'Only save content you own or have permission to download. Respect the creator’s rights and the platform’s rules.'],
 ].map(([title, answer]) => <details className="help-question" key={title}><summary>{title}</summary><p>{answer}</p></details>)}<Link to="/" search={{}} className="text-link">Back to your toolkit →</Link></article>;
}
