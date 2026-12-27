import { useEffect, useRef, useState } from 'react';
import { clsx } from 'clsx';
import { ExternalLink, Maximize, Maximize2, Minimize2, X } from 'lucide-react';
import type { ToolDefinition } from '@/types/tool';
import { Button } from '@/components/ui/primitives';

/**
 * Dhurta Sketch (https://sketch.dhurta.com) — our own infinite creative
 * canvas — embedded in a frame so people can sketch, diagram and design
 * without leaving the suite. It is a sibling Dhurta app, so it loads directly
 * (no third-party consent gate); saving and exporting use Sketch's own menu.
 */
const ORIGIN = 'https://sketch.dhurta.com';
const SITE = `${ORIGIN}/`;

type Size = 'fit' | 'window' | 'fullscreen';

const canFullscreen = () => typeof document !== 'undefined' && !!document.documentElement.requestFullscreen && document.fullscreenEnabled !== false;

export default function SketchTool(_props: { tool: ToolDefinition; initialFiles?: File[] }) {
  const [size, setSize] = useState<Size>('fit');
  const shellRef = useRef<HTMLDivElement>(null);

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
      aria-label={full ? 'Dhurta Sketch' : undefined}
    >
      <div className="flex flex-wrap items-center gap-2 border-b border-line bg-surface px-3 py-2">
        <span className="inline-flex items-center gap-1.5 rounded border border-accent/30 bg-accent/10 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-accent" title="Dhurta Sketch runs at sketch.dhurta.com">
          Dhurta Sketch
        </span>
        <span className="hidden text-xs text-muted sm:inline">Save &amp; export from Sketch’s own menu.</span>
        <a href={SITE} target="_blank" rel="noopener noreferrer" className="inline-flex">
          <Button size="sm" icon={<ExternalLink size={14} />}>
            <span className="hidden sm:inline">Open in new tab</span>
          </Button>
        </a>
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
        title="Dhurta Sketch — infinite creative canvas"
        className="min-h-0 w-full flex-1 border-0 bg-white"
        sandbox="allow-scripts allow-same-origin allow-downloads allow-popups allow-popups-to-escape-sandbox allow-forms allow-modals allow-pointer-lock"
        allow="fullscreen; clipboard-read; clipboard-write"
        referrerPolicy="strict-origin-when-cross-origin"
      />
      {size === 'fit' && (
        <p className="border-t border-line px-3 py-2 text-xs text-muted">
          Dhurta Sketch is our infinite canvas for sketches, diagrams, design and slides. Use its own menu to save or export your work. Best on a desktop or tablet.
        </p>
      )}
    </div>
  );
}
