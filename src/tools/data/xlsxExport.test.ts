import { describe, it, expect } from 'vitest';
import { csvToXlsx } from './xlsxExport';

async function readBack(bytes: Uint8Array) {
  const XLSX = await import('xlsx');
  const wb = XLSX.read(bytes, { type: 'array' });
  const ws = wb.Sheets[wb.SheetNames[0]];
  return { wb, ws, XLSX };
}

describe('csvToXlsx', () => {
  it('maps CSV rows and columns into real worksheet cells', async () => {
    const bytes = await csvToXlsx('name,city\nAsha,Pune\nRavi,Delhi');
    const { ws } = await readBack(bytes);
    expect(ws['A1'].v).toBe('name');
    expect(ws['B1'].v).toBe('city');
    expect(ws['A2'].v).toBe('Asha');
    expect(ws['B3'].v).toBe('Delhi');
  });

  it('keeps Hindi and other Unicode text intact', async () => {
    const bytes = await csvToXlsx('शहर\nपुणे');
    const { ws } = await readBack(bytes);
    expect(ws['A1'].v).toBe('शहर');
    expect(ws['A2'].v).toBe('पुणे');
  });

  it('uses the given sheet name, truncated to Excel’s 31-char limit', async () => {
    const bytes = await csvToXlsx('a\n1', { sheetName: 'x'.repeat(40) });
    const { wb } = await readBack(bytes);
    expect(wb.SheetNames[0]).toBe('x'.repeat(31));
  });

  it('produces a valid ZIP-based xlsx (PK header)', async () => {
    const bytes = await csvToXlsx('a,b\n1,2');
    expect(bytes[0]).toBe(0x50); // 'P'
    expect(bytes[1]).toBe(0x4b); // 'K'
  });
});
