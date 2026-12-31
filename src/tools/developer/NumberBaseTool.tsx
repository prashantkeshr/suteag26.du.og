import { useMemo, useState } from 'react';
import type { ToolDefinition } from '@/types/tool';
import { Card } from '@/components/ui/primitives';
import { CopyButton } from '@/components/tools/common';
import { parseInBase, toBase, groupDigits, MIN_BASE, MAX_BASE } from './numberBase';

const PRESETS: { base: number; label: string; group?: number }[] = [
  { base: 2, label: 'Binary', group: 4 },
  { base: 8, label: 'Octal' },
  { base: 10, label: 'Decimal', group: 3 },
  { base: 16, label: 'Hexadecimal', group: 4 },
];

const FROM_OPTIONS = [
  { v: 16, label: 'Hex (16)' },
  { v: 10, label: 'Decimal (10)' },
  { v: 8, label: 'Octal (8)' },
  { v: 2, label: 'Binary (2)' },
];

export default function NumberBaseTool(_: { tool: ToolDefinition }) {
  const [input, setInput] = useState('ff');
  const [fromBase, setFromBase] = useState(16);
  const [customBase, setCustomBase] = useState(12);

  const value = useMemo(() => parseInBase(input, fromBase), [input, fromBase]);
  const valid = value !== null;

  const rows = PRESETS.map((p) => ({
    ...p,
    out: valid ? toBase(value!, p.base) : '',
  }));
  const customValid = customBase >= MIN_BASE && customBase <= MAX_BASE;
  const customOut = valid && customValid ? toBase(value!, customBase) : '';

  return (
    <div className="space-y-4">
      <Card className="space-y-3 p-4">
        <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
          <div>
            <label htmlFor="nb-in" className="label">
              Value
            </label>
            <input
              id="nb-in"
              className="input font-mono"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              spellCheck={false}
              placeholder="e.g. ff"
              aria-invalid={!!input.trim() && !valid}
            />
          </div>
          <div>
            <label htmlFor="nb-from" className="label">
              Input base
            </label>
            <select id="nb-from" className="input" value={fromBase} onChange={(e) => setFromBase(Number(e.target.value))}>
              {FROM_OPTIONS.map((o) => (
                <option key={o.v} value={o.v}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        {input.trim() && !valid && <p className="text-sm text-error">Not a valid base-{fromBase} number.</p>}
      </Card>

      <div className="grid gap-3 sm:grid-cols-2">
        {rows.map((r) => (
          <Card key={r.base} className="space-y-1 p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">
                {r.label} <span className="text-muted">· base {r.base}</span>
              </h2>
              <CopyButton text={r.out} />
            </div>
            <p className="break-all font-mono text-lg">{r.out ? (r.group ? groupDigits(r.out, r.group) : r.out) : '—'}</p>
          </Card>
        ))}
      </div>

      <Card className="space-y-2 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-sm font-semibold">Any base</h2>
          <input
            type="number"
            min={MIN_BASE}
            max={MAX_BASE}
            className="input w-24"
            value={customBase}
            onChange={(e) => setCustomBase(Number(e.target.value))}
            aria-label="Custom base (2–36)"
          />
          <span className="text-xs text-muted">2–36</span>
          <div className="ml-auto">
            <CopyButton text={customOut} />
          </div>
        </div>
        <p className="break-all font-mono text-lg">{customOut || (valid ? 'Enter a base from 2 to 36' : '—')}</p>
      </Card>

      {valid && (
        <p className="text-xs text-muted">
          {value! >= 0n ? `${value!.toString()} in decimal · ${toBase(value! < 0n ? -value! : value!, 2).length} bits` : 'Negative value'}
        </p>
      )}
    </div>
  );
}
