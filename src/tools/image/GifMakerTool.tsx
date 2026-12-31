import { useCallback, useState } from 'react';
import { ArrowDown, ArrowUp, Download, Film, X } from 'lucide-react';
import type { ToolDefinition } from '@/types/tool';
import { useObjectUrl } from '@/hooks/useObjectUrl';
import { useInitialFiles } from '@/hooks/useInitialFiles';
import { formatBytes } from '@/utils/format';
import { saveFile } from '@/conversion/download';
import { Button, Card, Toggle } from '@/components/ui/primitives';
import { FileDropzone } from '@/components/files/FileDropzone';
import { toast } from '@/components/ui/Toast';
import { makeGif } from './gifMaker';

function Thumb({ file }: { file: File }) {
  const url = useObjectUrl(file);
  return <img src={url} alt="" className="h-14 w-14 shrink-0 rounded border border-line object-cover" />;
}

export default function GifMakerTool(_: { tool: ToolDefinition; initialFiles?: File[] }) {
  const [files, setFiles] = useState<File[]>([]);
  const [delay, setDelay] = useState(500);
  const [width, setWidth] = useState('');
  const [loop, setLoop] = useState(true);
  const [bg, setBg] = useState('#ffffff');
  const [busy, setBusy] = useState(false);
  const [gif, setGif] = useState<{ blob: Blob; w: number; h: number; frames: number } | null>(null);

  const url = useObjectUrl(gif?.blob);

  const add = useCallback((incoming: File[]) => {
    const imgs = incoming.filter((f) => f.type.startsWith('image/'));
    if (imgs.length < incoming.length) toast.info('Some files were skipped', 'Only image files can become GIF frames.');
    setFiles((prev) => [...prev, ...imgs]);
    setGif(null);
  }, []);

  useInitialFiles(_.initialFiles, add);

  const move = (i: number, dir: -1 | 1) => {
    setFiles((prev) => {
      const next = [...prev];
      const j = i + dir;
      if (j < 0 || j >= next.length) return prev;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
    setGif(null);
  };
  const remove = (i: number) => {
    setFiles((prev) => prev.filter((_, j) => j !== i));
    setGif(null);
  };

  const build = async () => {
    if (!files.length) return;
    setBusy(true);
    setGif(null);
    try {
      const w = width.trim() ? Number(width) : undefined;
      const res = await makeGif(files, { delayMs: delay, loop, background: bg, width: Number.isFinite(w) ? w : undefined });
      // Copy into a fresh ArrayBuffer so the Blob owns standard bytes.
      const blob = new Blob([res.bytes.slice().buffer], { type: 'image/gif' });
      setGif({ blob, w: res.width, h: res.height, frames: res.frames });
    } catch (e) {
      toast.error('Could not create the GIF', e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <FileDropzone onFiles={add} accept="image/*" acceptLabel="images (PNG, JPG, WebP, …)" compact={files.length > 0} />

      {files.length > 0 && (
        <Card className="space-y-3 p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Frames ({files.length})</h2>
            <Button size="sm" variant="ghost" onClick={() => { setFiles([]); setGif(null); }}>
              Clear
            </Button>
          </div>
          <ul className="space-y-2">
            {files.map((f, i) => (
              <li key={`${f.name}-${i}`} className="flex items-center gap-3">
                <span className="w-6 shrink-0 text-right text-xs text-muted">{i + 1}</span>
                <Thumb file={f} />
                <span className="min-w-0 flex-1 truncate text-sm" title={f.name}>
                  {f.name}
                </span>
                <div className="flex shrink-0 gap-1">
                  <Button size="sm" variant="ghost" icon={<ArrowUp size={14} />} onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up" />
                  <Button size="sm" variant="ghost" icon={<ArrowDown size={14} />} onClick={() => move(i, 1)} disabled={i === files.length - 1} aria-label="Move down" />
                  <Button size="sm" variant="ghost" icon={<X size={14} />} onClick={() => remove(i)} aria-label="Remove" />
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {files.length > 0 && (
        <Card className="grid gap-4 p-4 sm:grid-cols-2">
          <div>
            <label htmlFor="gif-delay" className="label">
              Frame delay (ms)
            </label>
            <input id="gif-delay" type="number" min={0} step={10} className="input" value={delay} onChange={(e) => setDelay(Number(e.target.value))} />
            <p className="mt-1 text-xs text-muted">{delay > 0 ? `${(1000 / delay).toFixed(1)} frames per second` : 'As fast as possible'}</p>
          </div>
          <div>
            <label htmlFor="gif-width" className="label">
              Width (px) — optional
            </label>
            <input id="gif-width" type="number" min={1} max={1200} className="input" value={width} placeholder="auto (first image)" onChange={(e) => setWidth(e.target.value)} />
            <p className="mt-1 text-xs text-muted">Height keeps the first image’s ratio. Max 1200 px.</p>
          </div>
          <div className="flex items-center gap-3">
            <label htmlFor="gif-bg" className="label mb-0">
              Background
            </label>
            <input id="gif-bg" type="color" className="h-9 w-12 rounded border border-line bg-transparent" value={bg} onChange={(e) => setBg(e.target.value)} />
            <span className="text-xs text-muted">behind letter-boxed frames</span>
          </div>
          <div className="flex items-center">
            <Toggle checked={loop} onChange={setLoop} label="Loop forever" />
          </div>
          <div className="sm:col-span-2">
            <Button variant="primary" size="lg" icon={<Film size={16} />} loading={busy} disabled={busy} onClick={build}>
              {busy ? 'Building GIF…' : 'Create GIF'}
            </Button>
          </div>
        </Card>
      )}

      {gif && url && (
        <Card className="space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">
              Result · {gif.w}×{gif.h} · {gif.frames} frame{gif.frames === 1 ? '' : 's'} · {formatBytes(gif.blob.size)}
            </h2>
            <Button icon={<Download size={16} />} onClick={() => void saveFile(gif.blob, 'animation.gif')}>
              Download GIF
            </Button>
          </div>
          <div className="checker flex justify-center rounded-md border border-line p-3">
            <img src={url} alt="GIF preview" className="max-h-[60vh] max-w-full" />
          </div>
        </Card>
      )}
    </div>
  );
}
