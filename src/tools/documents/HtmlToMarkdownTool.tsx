import { useEffect, useMemo, useState } from 'react';
import type { ToolDefinition } from '@/types/tool';
import { Card, Toggle } from '@/components/ui/primitives';
import { TextPanel, CopyButton, DownloadTextButton } from '@/components/tools/common';
import { OpenTextButton } from '@/tools/text/shared';
import type TurndownService from 'turndown';

type TurndownCtor = typeof TurndownService;
let ctorPromise: Promise<TurndownCtor> | null = null;
const loadTurndown = (): Promise<TurndownCtor> =>
  (ctorPromise ??= import('turndown').then((m) => (m as unknown as { default?: TurndownCtor }).default ?? (m as unknown as TurndownCtor)));

function convert(Turndown: TurndownCtor, html: string, bullet: '-' | '*'): string {
  const td = new Turndown({ headingStyle: 'atx', codeBlockStyle: 'fenced', bulletListMarker: bullet, emDelimiter: '*' });
  return td.turndown(html);
}

export default function HtmlToMarkdownTool({ initialFiles }: { tool: ToolDefinition; initialFiles?: File[] }) {
  const [input, setInput] = useState('');
  const [name, setName] = useState('document');
  const [dash, setDash] = useState(true);
  const [Turndown, setTurndown] = useState<TurndownCtor | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    loadTurndown()
      .then((c) => alive && setTurndown(() => c))
      .catch(() => alive && setError('Could not load the converter. Check your connection and reload.'));
    return () => {
      alive = false;
    };
  }, []);

  const output = useMemo(() => {
    if (!Turndown || !input.trim()) return '';
    try {
      return convert(Turndown, input, dash ? '-' : '*');
    } catch {
      return '';
    }
  }, [Turndown, input, dash]);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[1fr_260px]">
        <div className="grid min-w-0 gap-4 md:grid-cols-2">
          <TextPanel
            id="hm-in"
            label="HTML"
            value={input}
            onChange={setInput}
            rows={16}
            placeholder={'<h1>Title</h1>\n<p>Some <strong>bold</strong> text and a <a href="https://dhurta.org">link</a>.</p>'}
            actions={<OpenTextButton accept=".html,.htm,text/html" onText={(t, n) => (setInput(t), setName(n.replace(/\.[^.]+$/, '') || 'document'))} initialFiles={initialFiles} />}
          />
          <TextPanel
            id="hm-out"
            label="Markdown"
            value={output}
            readOnly
            rows={16}
            actions={
              <>
                <CopyButton text={output} />
                <DownloadTextButton text={output} filename={`${name || 'document'}.md`} mime="text/markdown" />
              </>
            }
          />
        </div>
        <Card className="h-fit space-y-3 p-4">
          <Toggle checked={dash} onChange={setDash} label="Use “-” for bullet lists" description="Turn off to use “*” instead." />
          <p className="text-xs text-muted">Runs fully in your browser — the HTML is never uploaded.</p>
        </Card>
      </div>
      <div aria-live="polite">
        {error && <p className="text-sm text-error">{error}</p>}
        {!error && !Turndown && <p className="text-sm text-muted">Loading converter…</p>}
      </div>
    </div>
  );
}
