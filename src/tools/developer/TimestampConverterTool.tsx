import { useMemo, useState } from 'react';
import type { ToolDefinition } from '@/types/tool';
import { Button, Card } from '@/components/ui/primitives';
import { CopyButton, InfoTable } from '@/components/tools/common';
import { detectUnit, fromEpoch, toEpochSeconds, toEpochMillis, relative, type Unit } from './timestamp';

function pad(n: number) {
  return String(n).padStart(2, '0');
}
/** Format a Date as the value a <input type="datetime-local"> expects, in local time. */
function toLocalInput(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export default function TimestampConverterTool(_: { tool: ToolDefinition }) {
  const [epoch, setEpoch] = useState(() => String(Math.floor(Date.now() / 1000)));
  const [unit, setUnit] = useState<Unit | 'auto'>('auto');
  const [dateStr, setDateStr] = useState(() => toLocalInput(new Date()));

  // --- epoch -> date ---
  const epochNum = epoch.trim() === '' ? NaN : Number(epoch.trim());
  const effectiveUnit: Unit = unit === 'auto' ? detectUnit(epochNum) : (unit as Unit);
  const epochDate = Number.isFinite(epochNum) ? fromEpoch(epochNum, effectiveUnit) : null;
  const epochValid = !!epochDate && !Number.isNaN(epochDate.getTime());

  const utcFmt = useMemo(() => new Intl.DateTimeFormat('en-GB', { dateStyle: 'full', timeStyle: 'long', timeZone: 'UTC' }), []);
  const localFmt = useMemo(() => new Intl.DateTimeFormat(undefined, { dateStyle: 'full', timeStyle: 'long' }), []);
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;

  // --- date -> epoch ---
  const parsedDate = dateStr ? new Date(dateStr) : null;
  const dateValid = !!parsedDate && !Number.isNaN(parsedDate.getTime());

  const setNow = () => {
    setEpoch(String(Math.floor(Date.now() / 1000)));
    setUnit('auto');
    setDateStr(toLocalInput(new Date()));
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button size="sm" onClick={setNow}>
          Use current time
        </Button>
      </div>

      <Card className="space-y-3 p-4">
        <h2 className="section-title">Timestamp → date</h2>
        <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
          <div>
            <label htmlFor="ts-epoch" className="label">
              Unix timestamp
            </label>
            <input
              id="ts-epoch"
              className="input font-mono"
              value={epoch}
              onChange={(e) => setEpoch(e.target.value)}
              spellCheck={false}
              inputMode="numeric"
              aria-invalid={!!epoch.trim() && !epochValid}
            />
          </div>
          <div>
            <label htmlFor="ts-unit" className="label">
              Unit
            </label>
            <select id="ts-unit" className="input" value={unit} onChange={(e) => setUnit(e.target.value as Unit | 'auto')}>
              <option value="auto">Auto ({effectiveUnit === 's' ? 'seconds' : 'ms'})</option>
              <option value="s">Seconds</option>
              <option value="ms">Milliseconds</option>
            </select>
          </div>
        </div>
        {epoch.trim() && !epochValid && <p className="text-sm text-error">Enter a numeric Unix timestamp.</p>}
        {epochValid && (
          <InfoTable
            rows={[
              ['Local', `${localFmt.format(epochDate!)}`],
              ['Time zone', tz],
              ['UTC', utcFmt.format(epochDate!)],
              ['ISO 8601', epochDate!.toISOString()],
              ['Relative', relative(epochDate!)],
            ]}
          />
        )}
      </Card>

      <Card className="space-y-3 p-4">
        <h2 className="section-title">Date → timestamp</h2>
        <div>
          <label htmlFor="ts-date" className="label">
            Date &amp; time (your local zone)
          </label>
          <input id="ts-date" type="datetime-local" step={1} className="input" value={dateStr} onChange={(e) => setDateStr(e.target.value)} aria-invalid={!!dateStr && !dateValid} />
        </div>
        {dateValid && (
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex items-center justify-between gap-2 rounded-md border border-line p-3">
              <div>
                <div className="text-xs text-muted">Seconds</div>
                <div className="font-mono text-lg">{toEpochSeconds(parsedDate!)}</div>
              </div>
              <CopyButton text={String(toEpochSeconds(parsedDate!))} />
            </div>
            <div className="flex items-center justify-between gap-2 rounded-md border border-line p-3">
              <div>
                <div className="text-xs text-muted">Milliseconds</div>
                <div className="font-mono text-lg">{toEpochMillis(parsedDate!)}</div>
              </div>
              <CopyButton text={String(toEpochMillis(parsedDate!))} />
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
