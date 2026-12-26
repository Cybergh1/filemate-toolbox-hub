import { createFileRoute, Link } from '@tanstack/react-router';
import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { ArrowDownToLine, ArrowUpRight, Check, ChevronRight, Copy, FileText, Files, History, Image as ImageIcon, Instagram, Music2, Play, Plus, Share2, ShieldCheck, Video, X } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useTheme } from '@/components/filemate-shell';
import { compressImage, deliverImage, formatSize, targetBytes, validateImages } from '@/lib/image-tools';
import { compressPdf, convertMp3, validateSingleFile } from '@/lib/file-processing';
import { validateVideoUrl, type VideoPreview } from '@/lib/video-tools';

export const Route = createFileRoute('/')({
  validateSearch: (search: Record<string, unknown>): { tab?: string; tool?: string; platform?: string } => ({
    ...(typeof search['tab'] === 'string' ? { tab: search['tab'] } : {}),
    ...(typeof search['tool'] === 'string' ? { tool: search['tool'] } : {}),
    ...(typeof search['platform'] === 'string' ? { platform: search['platform'] } : {}),
  }),
  head: () => ({ meta: [{ title: 'FileMate — Your everyday toolkit' }, { name: 'description', content: 'Less fuss. More space. A simple toolkit for video, audio, images and PDFs.' }, { property: 'og:title', content: 'FileMate — Your everyday toolkit' }, { property: 'og:description', content: 'Download, convert and compress. Four tools. One place.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] }),
  component: Index,
});
const tools = [
  { id: 'video', title: 'Video Downloader', description: 'Your videos, saved offline.', icon: Video },
  { id: 'audio', title: 'MP4 to MP3', description: 'Your video, now audio.', icon: Music2 },
  { id: 'image', title: 'Image Compressor', description: 'Smaller photos. More space.', icon: ImageIcon },
  { id: 'pdf', title: 'PDF Compressor', description: 'Lighten your documents.', icon: FileText },
];
type Activity = { name: string; before: number; after: number; time: string; kind: string };
type Result = { file: File; blob: Blob; name: string };
function Dropdown({ value, onChange, label, options }: { value: string; onChange: (value: string) => void; label: string; options: string[] }) {
  return <Select value={value} onValueChange={onChange}><SelectTrigger aria-label={label} className="filemate-select"><SelectValue /></SelectTrigger><SelectContent>{options.map(option => <SelectItem key={option} value={option}>{option}</SelectItem>)}</SelectContent></Select>;
}
function Index() {
  const { tab = 'tools', tool, platform } = Route.useSearch();
  const [activities, setActivities] = useState<Activity[]>([]);
  const selected = tools.find(item => item.id === tool);
  if (tab === 'history') return <HistoryPage activities={activities} clear={() => setActivities([])} />;
  if (tab === 'settings') return <Settings />;
  if (selected) return <ToolPage key={tool} tool={selected} platform={platform} onComplete={activity => setActivities(previous => [activity, ...previous])} />;
  return <Home />;
}
function Home() {
  const [message, setMessage] = useState('');
  const copy = async () => { try { await navigator.clipboard.writeText(window.location.origin); setMessage('Link copied!'); } catch { setMessage('Could not copy the link. Please copy the address from your browser.'); } };
  const share = async () => { try { if (navigator.share) await navigator.share({ title: 'FileMate', text: 'Four tools. One place.', url: window.location.origin }); else await copy(); } catch (error) { if (!(error instanceof DOMException && error.name === 'AbortError')) setMessage('Sharing is unavailable. Try Copy link instead.'); } };
  const social = (type: string) => {
    const url = encodeURIComponent(window.location.origin);
    const links: Record<string, string> = { X: `https://twitter.com/intent/tweet?url=${url}`, WhatsApp: `https://wa.me/?text=Try%20FileMate%20${url}`, Facebook: `https://www.facebook.com/sharer/sharer.php?u=${url}` };
    const destination = links[type];
    if (destination) window.open(destination, '_blank', 'noopener,noreferrer'); else void share();
  };
  return <div className="home-page page-enter">
    <section className="intro"><p className="eyebrow">YOUR EVERYDAY TOOLKIT</p><h1>Less fuss.<br />More space.</h1><p className="subtitle">Download, convert and compress.</p></section>
    <section className="tool-list" aria-label="File tools">{tools.map(({ id, title, description, icon: Icon }) => <Link className="tool-card" key={id} to="/" search={{ tool: id }}><span className="tool-icon"><Icon size={30} strokeWidth={1.7} /></span><span className="tool-copy"><strong>{title}</strong><span>{description}</span></span><ChevronRight size={17} className="card-chevron" /></Link>)}</section>
    <p className="tool-tagline">Four tools. One place.</p>
    <section className="share-card" aria-label="Share FileMate"><div className="share-heading"><h2>Share FileMate</h2><span>Spread the word</span></div><div className="social-row">
      <button className="social social-x" aria-label="Share on X" onClick={() => social('X')}>𝕏</button>
      <button className="social social-whatsapp" aria-label="Share on WhatsApp" onClick={() => social('WhatsApp')}><svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M8 25l-4 2 1-5a12 12 0 1 1 3 3Z" stroke="currentColor" strokeWidth="2"/><path d="M11 9c-3 4 4 12 8 11l2-3-4-2-1 2c-2-1-4-3-4-5l2-1-2-3Z" fill="currentColor"/></svg></button>
      <button className="social social-facebook" aria-label="Share on Facebook" onClick={() => social('Facebook')}><span>f</span></button>
      <button className="social social-snapchat" aria-label="Share on Snapchat" onClick={() => social('Snapchat')}><svg viewBox="0 0 28 28" aria-hidden="true"><path d="M14 3c-5 0-6 4-6 8l-2-1-1 2 3 2c-1 4-3 5-5 6l3 2 3 1 2-1 3 2 3-2 2 1 3-1 3-2c-2-1-4-2-5-6l3-2-1-2-2 1c0-4-1-8-6-8Z" fill="currentColor"/></svg></button>
      <button className="social social-instagram" aria-label="Share on Instagram" onClick={() => social('Instagram')}><Instagram size={25} /></button>
    </div><div className="share-actions"><button onClick={() => void share()}><ArrowUpRight size={15} />Share</button><button onClick={() => void copy()}>{message === 'Link copied!' ? <Check size={14} /> : <Copy size={14} />} {message === 'Link copied!' ? 'Copied!' : 'Copy link'}</button></div>{message && <p className="status-text" role="status">{message}</p>}</section>
    <details className="blog"><summary><Play size={10} fill="currentColor" />Blog</summary><div className="blog-content"><p className="eyebrow">FILEMATE BLOG · 1 MIN READ</p><h2>How to shrink a photo for a 200 KB upload limit</h2><p>Try a target of 190 KB to leave a little room for different file-size measurements.</p><ol><li>Open Image Compressor and choose your photo.</li><li>Enter 190 under Target size per image and select KB.</li><li>Compress your image, then save the result.</li></ol><Link to="/" search={{ tool: 'image' }} className="text-link">Try Image Compressor <ArrowUpRight size={14} /></Link><p className="eyebrow second-article">FILEMATE BLOG · 1 MIN READ</p><h2>How to save a TikTok video</h2><p>Only download videos you own or have permission to save. Choose TikTok in Video Downloader, then paste the public video link. Free TikWM and FxTwitter services fetch public links with your permission.</p><Link to="/" search={{ tool: 'video' }} className="text-link">Open Video Downloader <ArrowUpRight size={14} /></Link></div></details>
  </div>;
}
function ToolPage({ tool, platform, onComplete }: { tool: typeof tools[number]; platform: string | undefined; onComplete: (activity: Activity) => void }) {
  const Icon = tool.icon;
  return <div className="page-enter"><div className="tool-title"><span className="small-tool-icon"><Icon size={27} strokeWidth={1.7} /></span><div><h1>{tool.title}</h1><p className="subtitle">{tool.id === 'audio' ? 'Keep the sound. Leave the video.' : tool.id === 'image' ? 'A single photo or a whole batch.' : tool.id === 'pdf' ? 'Smaller documents. Text stays searchable.' : tool.description}</p></div></div>
    {tool.id === 'video' ? <VideoTool platform={platform} /> : <FileTool kind={tool.id} onComplete={onComplete} />}
  </div>;
}
function VideoTool({ platform }: { platform: string | undefined }) {
  const [url, setUrl] = useState('');
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<VideoPreview | null>(null);
  const [selected, setSelected] = useState('');
  const [videoFile, setVideoFile] = useState<Blob | null>(null);
  const [message, setMessage] = useState('');
  const source = platform === 'x' ? 'X' : 'TikTok';
  if (!platform) return <section className="video-source"><h2>Where’s your video?</h2><div className="platform-grid">{['TikTok', 'X'].map(label => <Link key={label} to="/" search={{ tool: 'video', platform: label === 'X' ? 'x' : 'tiktok' }} className="platform-card"><span className="platform-top"><span className={label === 'TikTok' ? 'tiktok-symbol' : 'x-symbol'}>{label === 'TikTok' ? '♪' : '𝕏'}</span><ArrowUpRight size={15} /></span><strong>{label}</strong><span>{label === 'TikTok' ? 'Short videos & clips' : 'Videos from your feed'}</span></Link>)}</div></section>;
  const fetchPreview = async () => {
    const error = validateVideoUrl(url, platform);
    if (error) { setMessage(error); return; }
    if (!consent) { setMessage('Please allow the selected service to fetch this public link.'); return; }
    setBusy(true); setMessage(''); setPreview(null); setVideoFile(null);
    try {
      const response = await fetch('/api/video', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url,platform,consent})});
      const data = await response.json() as VideoPreview & {error?: string};
      if (!response.ok) throw new Error(data.error ?? 'Could not fetch this video.');
      setPreview(data); setSelected(data.options[0]?.url ?? '');
    } catch(error) { setMessage(error instanceof Error ? error.message : 'Could not fetch this video.'); }
    finally { setBusy(false); }
  };
  const prepareDownload = async () => {
    setBusy(true); setMessage(''); setVideoFile(null);
    try {
      const response = await fetch(`/api/video-file?${new URLSearchParams({url:selected})}`);
      if (!response.ok) { const data = await response.json() as {error?: string}; throw new Error(data.error ?? 'Could not prepare this video.'); }
      const file = await response.blob();
      if (!file.size) throw new Error('The video file is empty. Fetch a new preview.');
      setVideoFile(file);
    } catch(error) { setMessage(error instanceof Error ? error.message : 'Could not prepare this video.'); }
    finally { setBusy(false); }
  };
  return <div className="video-form"><div className="source-selected"><span className={source === 'TikTok' ? 'tiktok-symbol' : 'x-symbol'}>{source === 'TikTok' ? '♪' : '𝕏'}</span><strong>{source}</strong><Link to="/" search={{ tool: 'video' }}>Change</Link></div><label htmlFor="video-url">{source} video link</label><input id="video-url" type="url" value={url} onChange={event => { setUrl(event.target.value); setMessage(''); setPreview(null); setVideoFile(null); }} placeholder={source === 'TikTok' ? 'https://www.tiktok.com/@…/video/…' : 'https://x.com/…/status/…'} /><label className="video-consent"><input type="checkbox" checked={consent} onChange={event => { setConsent(event.target.checked); if (!event.target.checked) {setPreview(null);setVideoFile(null);} }} />I own this video or have permission to save it, and allow {source === 'X' ? 'FxTwitter' : 'TikWM'} to receive this public link.</label><button className="primary-button" disabled={busy} onClick={() => void fetchPreview()}>{busy ? 'Working…' : 'Fetch preview'} <ArrowUpRight size={16} /></button><p className="helper">Copy the video link from {source} and paste it above.</p><p className="device-note">Free service · no API key required. Availability and quality depend on the source. Downloads up to 100 MB.</p>{preview && <section className="result-card"><h2>{preview.title}</h2><p>Provided by {preview.provider}</p><div className="video-quality-options">{preview.options.map(option => <button key={option.url} aria-pressed={option.url === selected} onClick={() => { setSelected(option.url);setVideoFile(null); }}>{option.label}</button>)}</div>{videoFile ? <><p className="lime-text">Ready to save · {formatSize(videoFile.size)}</p><button className="primary-button" onClick={() => void deliverImage(videoFile, 'filemate-video.mp4')}><ArrowDownToLine size={16} />Save video</button></> : <button className="primary-button" disabled={busy} onClick={() => void prepareDownload()}>{busy ? 'Preparing…' : 'Prepare download'}</button>}</section>}{message && <p role="status" className="notice">{message}</p>}</div>;
}
function FileTool({ kind, onComplete }: { kind: string; onComplete: (activity: Activity) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [quality, setQuality] = useState(80);
  const [target, setTarget] = useState('');
  const [unit, setUnit] = useState(kind === 'pdf' ? 'MB' : 'KB');
  const [level, setLevel] = useState('Balanced');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<Result[]>([]);
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState('');
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  const isImage = kind === 'image';
  const isPdf = kind === 'pdf';
  const accept = isImage ? 'image/jpeg,image/png,image/webp' : isPdf ? 'application/pdf,.pdf' : 'video/mp4,.mp4';
  const choose = (selected: File[]) => {
    const error = isImage ? validateImages(selected) : validateSingleFile(selected, kind);
    setMessage(error ?? ''); if (error) return; setFiles(selected); setResults([]);
  };
  const changed = (event: ChangeEvent<HTMLInputElement>) => { choose(Array.from(event.target.files ?? [])); event.target.value = ''; };
  const drop = (event: DragEvent) => { event.preventDefault(); setDragging(false); if (busy) return; choose(Array.from(event.dataTransfer.files)); };
  const run = async () => {
    const active = new AbortController(); controller.current = active;
    setBusy(true); setMessage(''); setResults([]); setProgress('Preparing your file…');
    try {
      const processed: Result[] = [];
      for (const file of files) {
        active.signal.throwIfAborted();
        const blob = isImage ? await compressImage(file, quality, targetBytes(target, unit)) : isPdf ? await compressPdf(file, level, targetBytes(target, unit), active.signal, setProgress) : await convertMp3(file, active.signal, setProgress);
        active.signal.throwIfAborted();
        const name = file.name.replace(/\.[^.]+$/, '') + (isImage ? '-compressed.webp' : isPdf ? '-compressed.pdf' : '.mp3');
        processed.push({ file, blob, name });
        onComplete({ name: file.name, before: file.size, after: blob.size, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), kind });
      }
      setResults(processed); setMessage(isImage ? `${processed.length === 1 ? 'Your image is' : 'Your images are'} ready to save.` : isPdf ? 'Your PDF is ready to save.' : 'Your MP3 is ready to save.');
    } catch (error) {
      if (!active.signal.aborted) setMessage(error instanceof Error && error.message.includes('encrypted') ? 'Password-protected PDFs cannot be compressed. Choose an unlocked copy.' : error instanceof Error ? error.message : 'Could not process this file. Try another file.');
    } finally { if (!active.signal.aborted) { setBusy(false); setProgress(''); } }
  };
  const Icon = isImage ? ImageIcon : isPdf ? FileText : Plus;
  return <><input ref={input} type="file" accept={accept} multiple={isImage} className="visually-hidden" aria-label={isImage ? 'Upload images' : isPdf ? 'Upload PDF' : 'Upload MP4'} onChange={changed} />
    <button className={`upload-area ${dragging ? 'dragging' : ''}`} disabled={busy} onClick={() => input.current?.click()} onDragOver={event => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={drop}><Icon size={30} strokeWidth={1.6} /><strong>{files.length ? `${files.length === 1 ? files[0]?.name : `${files.length} images selected`}` : isImage ? 'Choose your photos' : isPdf ? 'Choose your PDF' : 'Choose an MP4'}</strong><span>{files.length ? `${formatSize(files.reduce((total, file) => total + file.size, 0))} · Click to change` : isImage ? 'JPG, PNG or WebP · up to 20 images' : isPdf ? 'Up to 60 MB · choose a document' : 'Up to 50 MB · MP3 audio at 128 kbps'}</span></button>
    {kind !== 'audio' && <section className="compression-settings"><div className="settings-title"><h2>{isImage ? 'Compression settings' : 'Compression level'}</h2>{isImage && <span>Applied to every photo</span>}</div>
      {isImage ? <><div className="field-heading"><label htmlFor="quality">Quality</label><span className="lime-text">{quality}%</span></div><input id="quality" type="range" min="10" max="100" value={quality} onChange={event => setQuality(Number(event.target.value))} /></> : <><div className="compression-levels" role="group" aria-label="Compression level">{[{ title: 'Light', sub: 'Best detail' }, { title: 'Balanced', sub: 'Recommended' }, { title: 'Strong', sub: 'Smallest size' }].map(({ title, sub }) => <button key={title} aria-pressed={level === title} onClick={() => setLevel(title)}><strong>{title}</strong><span>{sub}</span></button>)}</div><p className="helper">Stronger compression reduces image detail. Text, links and page layout are kept.</p></>}
      <div className="field-heading"><label htmlFor="target">{isImage ? 'Target size per image' : 'Target file size'}</label><span>optional</span></div><div className="target-fields"><input id="target" type="number" min="1" value={target} onChange={event => setTarget(event.target.value)} placeholder={isImage ? 'e.g. 500' : 'e.g. 2'} /><Dropdown value={unit} onChange={setUnit} label={isImage ? 'Target size unit' : 'PDF target size unit'} options={['KB', 'MB']} /></div><p className="helper">{isImage ? 'To meet your target, we lower quality first, then dimensions if needed.' : 'Some PDFs cannot reach every target size.'}</p></section>}
    <button className="primary-button" disabled={!files.length || busy} onClick={() => void run()}>{busy ? isImage ? 'Compressing…' : isPdf ? 'Compressing PDF…' : 'Converting…' : isImage ? `Compress ${files.length > 1 ? 'images' : 'image'}` : isPdf ? 'Compress PDF' : 'Convert to MP3'}</button>
    {busy && <><p className="notice" role="status">{progress}</p><button className="text-button" onClick={() => { controller.current?.abort(); setBusy(false); setProgress(''); setMessage('Processing cancelled.'); }}>Cancel processing</button></>}
    {message && <p role="status" className={results.length ? 'success-notice' : 'notice'}>{message}</p>}
    {results.map(result => <div className="result-card" key={result.name}><div><Icon size={20} /><strong>{result.file.name}</strong></div><p>{formatSize(result.file.size)} <span>→</span> {formatSize(result.blob.size)}</p><span className="result-status">{kind === 'audio' ? 'MP3 audio · 128 kbps' : targetBytes(target, unit) ? result.blob.size <= (targetBytes(target, unit) ?? 0) ? 'Target reached' : 'Target not reached — try a smaller size' : result.blob.size < result.file.size ? `${Math.round((1 - result.blob.size / result.file.size) * 100)}% smaller` : isPdf ? 'Already optimized — original kept' : 'This image is already well compressed'}</span><button className="primary-button" onClick={() => void deliverImage(result.blob, result.name)}><ArrowDownToLine size={16} />{isImage ? 'Save image' : isPdf ? 'Save PDF' : 'Save MP3'}</button></div>)}
    <p className="device-note">{isImage ? 'Processed on your device. Your originals stay untouched. Animated images export as a still frame.' : isPdf ? 'Your PDF stays on your device. Text and page layout are preserved; supported JPEG images are optimized.' : 'Converted on your device. MP3 at 128 kbps · up to 10 minutes. Keep this screen open.'}</p>
  </>;
}
function HistoryPage({ activities, clear }: { activities: Activity[]; clear: () => void }) {
  return <div className="page-enter"><p className="eyebrow">RECENT ACTIVITY</p><div className="history-heading"><h1>History</h1>{activities.length > 0 && <button className="text-button" onClick={clear}>Clear history</button>}</div><p className="subtitle">Your recent actions from this session.</p>{activities.length ? <div className="activity-list">{activities.map((activity, index) => <div className="activity-card" key={`${activity.name}-${index}`}><span className="small-tool-icon"><ImageIcon size={23} /></span><div><strong>{activity.name}</strong><p>{formatSize(activity.before)} → {formatSize(activity.after)}</p><span>{activity.time} · {activity.kind === 'audio' ? 'MP3 converted' : activity.kind === 'pdf' ? 'PDF compressed' : 'Image compressed'}</span></div><Check size={16} className="lime-text" /></div>)}</div> : <div className="empty-state"><span className="empty-icon"><History size={36} strokeWidth={1.3} /></span><strong>No activity yet</strong><p>Files you process will appear here.</p><Link to="/" search={{}} className="text-link">Explore the tools <ArrowUpRight size={14} /></Link></div>}</div>;
}
function Settings() {
  const { light, setLight } = useTheme();
  const [contact, setContact] = useState(false);
  return <div className="page-enter"><h1>Settings</h1><p className="subtitle">Make yourself at home.</p><section className="settings-card"><h2>Appearance</h2><label>Theme</label><Dropdown label="Theme" value={light ? 'Light' : 'Dark'} onChange={value => setLight(value === 'Light')} options={['Dark', 'Light']} /></section><section className="settings-card information-card"><h2>Help & information</h2><Link to="/help">Help & tips <ArrowUpRight size={15} /></Link><Link to="/privacy">Privacy <ArrowUpRight size={15} /></Link><button onClick={() => setContact(!contact)}>Contact support <ArrowUpRight size={15} /></button>{contact && <p className="helper contact-notice" role="status">A support email has not been added yet. For tool guidance, visit Help & tips.</p>}</section><div className="settings-brand"><Files size={25} className="lime-text" /><div><strong>FileMate</strong><p>Your files, ready to share.</p></div></div></div>;
}
