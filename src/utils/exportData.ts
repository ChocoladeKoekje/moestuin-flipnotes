import { FlipNote } from '../types/garden';
import { toLocalDayKey } from './dateParser';

function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function escapeCsvCell(value: string | number | undefined): string {
  const str = value === undefined ? '' : String(value);
  const escaped = str.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function exportNotesJson(notes: FlipNote[]): string {
  const exportedAt = new Date().toISOString();
  const day = toLocalDayKey();
  downloadFile(
    JSON.stringify(notes, null, 2),
    `moestuin-flipnotes-${day}.json`,
    'application/json;charset=utf-8',
  );
  return exportedAt;
}

export function exportNotesCsv(notes: FlipNote[]): string {
  const exportedAt = new Date().toISOString();
  const day = toLocalDayKey();
  const headers = [
    'id',
    'createdAt',
    'dayKey',
    'zoneId',
    'bedId',
    'stamps',
    'detectedDate',
    'status',
    'exportedAt',
    'text',
  ];

  const rows = notes.map((n) =>
    [
      escapeCsvCell(n.id),
      escapeCsvCell(n.createdAt),
      escapeCsvCell(n.dayKey),
      escapeCsvCell(n.zoneId),
      escapeCsvCell(n.bedId),
      escapeCsvCell(n.stamps.join('|')),
      escapeCsvCell(n.detectedDate),
      escapeCsvCell(n.status),
      escapeCsvCell(n.exportedAt),
      escapeCsvCell(n.text),
    ].join(';'),
  );

  const csvContent = `\uFEFF${[headers.join(';'), ...rows].join('\r\n')}`;
  downloadFile(csvContent, `moestuin-flipnotes-${day}.csv`, 'text/csv;charset=utf-8');
  return exportedAt;
}
