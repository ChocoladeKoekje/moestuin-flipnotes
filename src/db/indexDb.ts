import { DBSchema, openDB } from 'idb';
import { FlipNote, NewFlipNoteInput, NoteStatus } from '../types/garden';
import { toLocalDayKey } from '../utils/dateParser';

const DB_NAME = 'moestuin-flipnotes-db';
const DB_VERSION = 1;
const STORE_NAME = 'notes';

interface FlipnotesDbSchema extends DBSchema {
  notes: {
    key: string;
    value: FlipNote;
    indexes: {
      'by-day': string;
      'by-status': NoteStatus;
    };
  };
}

function getDb() {
  return openDB<FlipnotesDbSchema>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('by-day', 'dayKey');
        store.createIndex('by-status', 'status');
      }
    },
  });
}

function createNoteId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `note-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function addNote(input: NewFlipNoteInput): Promise<FlipNote> {
  const now = new Date();
  const note: FlipNote = {
    id: createNoteId(),
    createdAt: now.toISOString(),
    dayKey: toLocalDayKey(now),
    text: input.text,
    zoneId: input.zoneId,
    bedId: input.bedId,
    stamps: input.stamps,
    detectedDate: input.detectedDate,
    status: 'open',
  };

  const db = await getDb();
  await db.put(STORE_NAME, note);
  return note;
}

export async function getAllNotes(): Promise<FlipNote[]> {
  const db = await getDb();
  const notes = await db.getAll(STORE_NAME);
  return notes.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function listNotesByDay(): Promise<Record<string, FlipNote[]>> {
  const notes = await getAllNotes();
  const grouped: Record<string, FlipNote[]> = {};

  for (const note of notes) {
    if (!grouped[note.dayKey]) {
      grouped[note.dayKey] = [];
    }
    grouped[note.dayKey].push(note);
  }

  return Object.fromEntries(
    Object.entries(grouped).sort(([dayA], [dayB]) => dayB.localeCompare(dayA)),
  );
}

export async function updateNoteStatus(id: string, status: NoteStatus): Promise<void> {
  const db = await getDb();
  const existing = await db.get(STORE_NAME, id);
  if (!existing) return;
  existing.status = status;
  await db.put(STORE_NAME, existing);
}

export async function markNotesExported(ids: string[], exportedAt: string): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(STORE_NAME, 'readwrite');
  for (const id of ids) {
    const existing = await tx.store.get(id);
    if (existing) {
      existing.exportedAt = exportedAt;
      await tx.store.put(existing);
    }
  }
  await tx.done;
}

export async function importNotesJson(rawJson: string): Promise<number> {
  const parsed = JSON.parse(rawJson) as unknown;
  if (!Array.isArray(parsed)) {
    throw new Error('JSON-back-up moet een lijst van notities bevatten.');
  }

  const db = await getDb();
  const tx = db.transaction(STORE_NAME, 'readwrite');
  let count = 0;

  for (const item of parsed) {
    if (
      typeof item === 'object' &&
      item !== null &&
      typeof (item as FlipNote).id === 'string' &&
      typeof (item as FlipNote).text === 'string'
    ) {
      const candidate = item as FlipNote;
      const createdAt =
        typeof candidate.createdAt === 'string' ? candidate.createdAt : new Date().toISOString();
      const dayKey =
        typeof candidate.dayKey === 'string'
          ? candidate.dayKey
          : toLocalDayKey(new Date(createdAt));
      const status: NoteStatus =
        candidate.status === 'open' ||
        candidate.status === 'afgerond' ||
        candidate.status === 'gearchiveerd'
          ? candidate.status
          : 'open';

      await tx.store.put({
        id: candidate.id,
        createdAt,
        dayKey,
        text: candidate.text,
        zoneId: candidate.zoneId,
        bedId: typeof candidate.bedId === 'number' ? candidate.bedId : undefined,
        stamps: Array.isArray(candidate.stamps) ? candidate.stamps : [],
        detectedDate:
          typeof candidate.detectedDate === 'string' ? candidate.detectedDate : undefined,
        status,
        exportedAt: typeof candidate.exportedAt === 'string' ? candidate.exportedAt : undefined,
      });
      count += 1;
    }
  }

  await tx.done;
  return count;
}
