/**
 * Build an .xlsx workbook from CSV/TSV text, entirely in the browser.
 * SheetJS is dynamically imported so it is only downloaded when this runs.
 * Pure (apart from the lazy import), so the CSV→cell mapping is unit-tested.
 */
import { parseCsv, detectDelimiter, type Delimiter } from './csv';

export interface CsvToXlsxOptions {
  /** Column delimiter; detected from the text when omitted. */
  delimiter?: Delimiter;
  /** Worksheet name (Excel limits this to 31 characters). */
  sheetName?: string;
}

/** Convert CSV/TSV text to the bytes of an .xlsx file. */
export async function csvToXlsx(csv: string, opts: CsvToXlsxOptions = {}): Promise<Uint8Array> {
  const delimiter = opts.delimiter ?? detectDelimiter(csv);
  const rows = parseCsv(csv, delimiter);
  const XLSX = await import('xlsx');
  const ws = XLSX.utils.aoa_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  const name = (opts.sheetName || 'Sheet1').slice(0, 31);
  XLSX.utils.book_append_sheet(wb, ws, name);
  const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
  return new Uint8Array(out);
}
