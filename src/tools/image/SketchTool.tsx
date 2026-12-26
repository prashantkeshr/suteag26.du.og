import { useEffect, useRef, useState } from 'react';
import { clsx } from 'clsx';
import { ExternalLink, Maximize, Maximize2, Minimize2, ShieldAlert, X } from 'lucide-react';
import type { ToolDefinition } from '@/types/tool';
import { useStore } from '@/storage/store';
import { APP } from '@/app/config';
import { Button, Card, Toggle } from '@/components/ui/primitives';

/**
 * Excalidraw (https://excalidraw.com) embedded as an external sketch board,
 * the same way the Photopea editor is embedded. Excalidraw keeps drawings in
 * the browser; saving and exporting use Excalidraw's own menu. We only frame
 * it, label it clearly as a third-party service, and offer full-screen modes.
 */
const ORIGIN = 'https://excalidraw.com';
const SITE = `${ORIGIN}/`;

type Size = 'fit' | 'window' | 'fullscreen';

const canFullscreen = () => typeof document !== 'undefined' && !!document.documentElement.requestFullscreen && document.fullscreenEnabled !== false;

export default function SketchTool(_props: { tool: ToolDefinition; initialFiles?: File[] }) {
  const autoLoad = useStore((s) => s.settings.sketchAutoLoad);
  const updateSettings = useStore((s) => s.updateSettings);

  const [started, setStarted] = useState(autoLoad);
  const [remember, setRemember] = useState(false);
  const [size, setSize] = useState<Size>('fit');
  const shellRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (autoLoad) setStarted(true);
  }, [autoLoad]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && size === 'window') setSize('fit');
    };
    const onFs = () => {
      if (!document.fullscreenElement && size === 'fullscreen') setSize('fit');
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('fullscreenchange', onFs);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('fullscreenchange', onFs);
    };
  }, [size]);

  useEffect(() => {
    if (size !== 'window') return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [size]);

  const goFullscreen = async () => {
    if (!canFullscreen() || !shellRef.current) {
      setSize('window');
      return;
    }
    try {
      await shellRef.current.requestFullscreen();
      setSize('fullscreen');
    } catch {
      setSize('window');
    }
  };
  const exitSize = async () => {
    if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
    setSize('fit');
  };

  if (!started) {
    return (
      <Card className="mx-auto max-w-2xl space-y-4 p-6">
        <div className="flex items-start gap-3">
          <ShieldAlert size={22} className="mt-0.5 shrink-0 text-warning" aria-hidden />
          <div className="space-y-2 text-sm">
            <h2 className="text-base font-semibold">Excalidraw is an external service</h2>
            <p className="text-muted">
              The sketch board is a separate, free web app from <strong className="text-fg">excalidraw.com</strong>, shown here in a frame. Loading it contacts Excalidraw’s servers and their{' '}
              <a href="https://excalidraw.com/#privacy" target="_blank" rel="noopener noreferrer" className="link">
                privacy policy
              </a>{' '}
              applies. Excalidraw keeps your drawing in your own browser, but {APP.name} cannot check or control what a third-party app does.
            </p>
            <p className="text-muted">Save and export your drawing with Excalidraw’s own menu (PNG, SVG or its .excalidraw file).</p>
          </div>
        </div>
        <Toggle checked={remember} onChange={setRemember} label="Load the sketch board automatically next time" />
        <div className="flex flex-wrap gap-2">
          <Button
            variant="primary"
            size="lg"
            icon={<ExternalLink size={16} />}
            onClick={() => {
              if (remember) updateSettings({ sketchAutoLoad: true });
              setStarted(true);
            }}
          >
            Load sketch board
          </Button>
          <a href={SITE} target="_blank" rel="noopener noreferrer">
            <Button size="lg">Open excalidraw.com in a new tab</Button>
          </a>
        </div>
      </Card>
    );
  }

  const full = size !== 'fit';

  return (
    <div
      ref={shellRef}
      className={clsx(
        'flex flex-col overflow-hidden bg-surface',
        size === 'fit' && 'h-[calc(100dvh-150px)] min-h-[560px] rounded-lg border border-line',
        size === 'window' && 'fixed inset-0 z-[80]',
        size === 'fullscreen' && 'h-full w-full',
      )}
      role={full ? 'dialog' : undefined}
      aria-modal={full || undefined}
      aria-label={full ? 'Sketch board' : undefined}
    >
      <div className="flex flex-wrap items-center gap-2 border-b border-line bg-surface px-3 py-2">
        <span className="inline-flex items-center gap-1.5 rounded border border-warning/30 bg-warning/10 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-warning" title="This board runs on excalidraw.com">
          <ExternalLink size={12} aria-hidden /> External · Excalidraw
        </span>
        <span className="hidden text-xs text-muted sm:inline">Save &amp; export from Excalidraw’s own menu.</span>
        <div className="ml-auto flex gap-1">
          {size === 'fit' ? (
            <>
              <Button size="sm" icon={<Maximize2 size={14} />} onClick={() => setSize('window')} title="Fill the browser window">
                <span className="hidden sm:inline">Full window</span>
              </Button>
              <Button size="sm" icon={<Maximize size={14} />} onClick={goFullscreen} title="Use the whole screen">
                <span className="hidden sm:inline">Fullscreen</span>
              </Button>
            </>
          ) : (
            <Button size="sm" variant="primary" icon={size === 'window' ? <X size={14} /> : <Minimize2 size={14} />} onClick={exitSize} title="Back to normal size (Esc)">
              Exit full size
            </Button>
          )}
        </div>
      </div>
      <iframe
        src={SITE}
        title="Excalidraw sketch board (external service from excalidraw.com)"
        className="min-h-0 w-full flex-1 border-0 bg-white"
        sandbox="allow-scripts allow-same-origin allow-downloads allow-popups allow-popups-to-escape-sandbox allow-forms allow-modals allow-pointer-lock"
        allow="fullscreen; clipboard-read; clipboard-write"
        referrerPolicy="strict-origin-when-cross-origin"
      />
      {size === 'fit' && (
        <p className="border-t border-line px-3 py-2 text-xs text-muted">
          Use Excalidraw’s menu to export as PNG or SVG, or save the editable <em>.excalidraw</em> file. Best on a desktop or tablet.{' '}
          <button className="link" onClick={() => updateSettings({ sketchAutoLoad: false })} hidden={!autoLoad}>
            Stop loading automatically
          </button>
        </p>
      )}
    </div>
  );
}
