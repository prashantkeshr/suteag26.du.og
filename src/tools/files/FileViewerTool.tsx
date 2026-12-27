import { useCallback, useEffect, useRef, useState } from 'react';
import { clsx } from 'clsx';
import { Download, Maximize, Minimize2, X } from 'lucide-react';
import type { ToolDefinition } from '@/types/tool';
import { detectFile, type DetectedFile } from '@/filesystem/detect';
import { useObjectUrl } from '@/hooks/useObjectUrl';
import { useInitialFiles } from '@/hooks/useInitialFiles';
import { formatBytes } from '@/utils/format';
import { saveFile } from '@/conversion/download';
import { Button, Card } from '@/components/ui/primitives';
import { FileDropzone } from '@/components/files/FileDropzone';

const TEXT_LIMIT = 512 * 1024; // show at most 512 KB of text
const prettyJson = (s: string) => {
  try {
    return JSON.stringify(JSON.parse(s), null, 2);
  } catch {
    return s;
  }
};

/** Kinds we can show text for (read as UTF-8). */
const isTextual = (d: DetectedFile) =>
  d.kind === 'text' || d.kind === 'data' || /^(text\/|application\/(json|xml|javascript|x-ndjson|x-yaml|yaml))/.test(d.mime);

function PreviewBody({ d, url }: { d: DetectedFile; url: string | undefined }) {
  const [text, setText] = useState<string | null>(null);
  const [truncated, setTruncated] = useState(false);

  useEffect(() => {
    let alive = true;
    if (!isTextual(d)) {
      setText(null);
      return;
    }
    void d.file.slice(0, TEXT_LIMIT + 1).text().then((raw) => {
      if (!alive) return;
      const cut = raw.length > TEXT_LIMIT;
      const body = cut ? raw.slice(0, TEXT_LIMIT) : raw;
      setText(/json/.test(d.mime) || /\.json$/i.test(d.name) ? prettyJson(body) : body);
      setTruncated(cut);
    });
    return () => {
      alive = false;
    };
  }, [d]);

  if (!url) return <div className="flex h-full items-center justify-center text-sm text-muted">Loading…</div>;

  if (d.kind === 'image')
    return (
      <div className="flex h-full w-full items-center justify-center bg-black/80">
        <img src={url} alt={`Preview of ${d.name}`} className="max-h-full max-w-full object-contain" />
      </div>
    );
  if (d.kind === 'video')
    return (
      <div className="flex h-full w-full items-center justify-center bg-black">
        <video src={url} controls className="max-h-full max-w-full" />
      </div>
    );
  if (d.kind === 'audio')
    return (
      <div className="flex h-full w-full items-center justify-center bg-surface2 p-6">
        <audio src={url} controls className="w-full max-w-lg" />
      </div>
    );
  if (d.kind === 'pdf')
    return <iframe src={url} title={`Preview of ${d.name}`} className="h-full w-full border-0 bg-white" />;

  if (isTextual(d))
    return (
      <div className="h-full overflow-auto bg-surface">
        <pre className="whitespace-pre-wrap break-words p-4 font-mono text-xs leading-relaxed text-fg">{text}{truncated && '\n\n… (truncated — download to see the whole file)'}</pre>
      </div>
    );

  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 bg-surface2 p-6 text-center text-sm text-muted">
      <p>No in-browser preview for {d.label}.</p>
      <p className="text-xs">Download it to open in another app.</p>
    </div>
  );
}

function PreviewCard({ d, onRemove }: { d: DetectedFile; onRemove: () => void }) {
  const url = useObjectUrl(d.file);
  const [fs, setFs] = useState(false);
  const shellRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onFs = () => {
      if (!document.fullscreenElement) setFs(false);
    };
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const toggleFullscreen = async () => {
    if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => {});
      return;
    }
    if (shellRef.current?.requestFullscreen) {
      try {
        await shellRef.current.requestFullscreen();
        setFs(true);
      } catch {
        /* ignore */
      }
    }
  };

  return (
    <Card className="overflow-hidden p-0">
      <div className="flex flex-wrap items-center gap-2 border-b border-line bg-surface px-3 py-2">
        <span className="min-w-0 flex-1 truncate text-sm font-medium" title={d.name}>
          {d.name}
        </span>
        <span className="shrink-0 text-xs text-muted">
          {d.label} · {formatBytes(d.size)}
        </span>
        <Button size="sm" icon={<Download size={14} />} onClick={() => saveFile(d.file, d.name)} aria-label={`Download ${d.name}`}>
          <span className="hidden sm:inline">Download</span>
        </Button>
        <Button size="sm" icon={<Maximize size={14} />} onClick={toggleFullscreen} title="View full screen">
          <span className="hidden sm:inline">Full screen</span>
        </Button>
        <Button size="sm" variant="ghost" icon={<X size={14} />} onClick={onRemove} aria-label={`Remove ${d.name}`} />
      </div>
      <div
        ref={shellRef}
        className={clsx('relative bg-surface', fs ? 'flex h-full w-full flex-col' : 'h-[min(70vh,620px)] min-h-[320px]')}
      >
        {fs && (
          <div className="flex items-center justify-between border-b border-line bg-surface px-3 py-2">
            <span className="truncate text-sm font-medium">{d.name}</span>
            <Button size="sm" variant="primary" icon={<Minimize2 size={14} />} onClick={toggleFullscreen} title="Exit full screen (Esc)">
              Exit full screen
            </Button>
          </div>
        )}
        <div className="min-h-0 flex-1">
          <PreviewBody d={d} url={url} />
        </div>
      </div>
    </Card>
  );
}

export default function FileViewerTool({ initialFiles }: { tool: ToolDefinition; initialFiles?: File[] }) {
  const [items, setItems] = useState<DetectedFile[]>([]);

  const add = useCallback(async (files: File[]) => {
    const detected = await Promise.all(files.map((f) => detectFile(f)));
    setItems((prev) => [...detected, ...prev]);
  }, []);

  useInitialFiles(initialFiles, add);

  return (
    <div className="space-y-4">
      <FileDropzone onFiles={add} acceptLabel="any image, video, audio, PDF, text or data file" compact={items.length > 0} />
      {items.map((d, i) => (
        <PreviewCard key={`${d.name}-${d.size}-${i}`} d={d} onRemove={() => setItems((prev) => prev.filter((_, j) => j !== i))} />
      ))}
    </div>
  );
}
