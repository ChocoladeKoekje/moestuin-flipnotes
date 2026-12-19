export function toLocalDayKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDetectedDate(input: string, now: Date = new Date()): string | undefined {
  const normalized = input.toLowerCase().trim();

  const explicitMatch = normalized.match(/\b(\d{4}-\d{2}-\d{2})\b/);
  if (explicitMatch) {
    return explicitMatch[1];
  }

  const base = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (/\bovermorgen\b/.test(normalized)) {
    base.setDate(base.getDate() + 2);
    return toLocalDayKey(base);
  }

  if (/\bmorgen\b/.test(normalized)) {
    base.setDate(base.getDate() + 1);
    return toLocalDayKey(base);
  }

  if (/\bvandaag\b/.test(normalized)) {
    return toLocalDayKey(base);
  }

  if (/\bvolgende week\b/.test(normalized)) {
    base.setDate(base.getDate() + 7);
    return toLocalDayKey(base);
  }

  return undefined;
}
