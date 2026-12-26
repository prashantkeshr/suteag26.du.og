import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import type { ToolDefinition } from '@/types/tool';
import { Button, Card, Select, TextInput } from '@/components/ui/primitives';
import { TextPanel } from '@/components/tools/common';
import { OpenTextButton } from '@/tools/text/shared';
import { downloadBlob } from '@/conversion/download';
import { toast } from '@/components/ui/Toast';
import { parseCsv, detectDelimiter, type Delimiter } from './csv';
import { csvToXlsx } from './xlsxExport';

const DELIMS = [
  { value: 'auto', label: 'Detect automatically' },
  { value: ',', label: 'Comma (,)' },
  { value: ';', label: 'Semicolon (;)' },
  { value: '\t', label: 'Tab' },
  { value: '|', label: 'Pipe (|)' },
];

export default function CsvExcelTool({ initialFiles }: { tool: ToolDefinition; initialFiles?: File[] }) {
  const [input, setInput] = useState('');
  const [name, setName] = useState('data');
  const [delim, setDelim] = useState('auto');
  const [busy, setBusy] = useState(false);

  const info = useMemo(() => {
    if (!input.trim()) return null;
    try {
      const d = delim === 'auto' ? detectDelimiter(input) : (delim as Delimiter);
      const rows = parseCsv(input, d);
      return { rows: rows.length, cols: rows[0]?.length ?? 0, preview: rows.slice(0, 10) };
    } catch {
      return null;
    }
  }, [input, delim]);

  async function download() {
    if (!input.trim()) return;
    setBusy(true);
    try {
      const bytes = await csvToXlsx(input, { delimiter: delim === 'auto' ? undefined : (delim as Delimiter), sheetName: name || 'Sheet1' });
      downloadBlob(new Blob([bytes as BlobPart], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `${name || 'data'}.xlsx`);
    } catch (err) {
      toast.error((err as Error).message || 'Could not build the Excel file.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[1fr_260px]">
        <TextPanel
          id="cx-in"
          label="CSV / TSV"
          value={input}
          onChange={setInput}
          rows={16}
          placeholder={'name,city,age\nAsha,Pune,31\nRavi,"Delhi, NCR",28'}
          actions={<OpenTextButton accept=".csv,.tsv,.txt,text/csv" onText={(t, n) => (setInput(t), setName(n.replace(/\.[^.]+$/, '') || 'data'))} initialFiles={initialFiles} />}
        />
        <Card className="h-fit space-y-3 p-4">
          <Select label="Delimiter" value={delim} onChange={(e) => setDelim(e.target.value)} options={DELIMS} />
          <TextInput label="File name" value={name} onChange={(e) => setName(e.target.value)} hint="Saved as <name>.xlsx" />
          <Button variant="primary" icon={<Download size={16} />} onClick={download} disabled={!info} loading={busy} className="w-full">
            Download Excel (.xlsx)
          </Button>
          {info && (
            <p className="text-xs text-muted">
              {info.rows} rows · {info.cols} columns
            </p>
          )}
        </Card>
      </div>
      {info && info.preview.length > 0 && (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <tbody className="divide-y divide-line">
              {info.preview.map((r, i) => (
                <tr key={i} className={i === 0 ? 'bg-surface2 font-medium' : ''}>
                  {r.slice(0, 12).map((c, j) => (
                    <td key={j} className="max-w-[240px] truncate whitespace-nowrap px-3 py-1.5">
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {info.rows > 10 && <p className="border-t border-line px-3 py-2 text-xs text-muted">Showing 10 of {info.rows} rows</p>}
        </Card>
      )}
    </div>
  );
}
