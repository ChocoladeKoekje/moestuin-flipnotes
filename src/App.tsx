import { useEffect, useMemo, useRef, useState } from 'react';
import { BEDS, ZONES } from './config/gardenSeed';
import {
  addNote,
  getAllNotes,
  importNotesJson,
  listNotesByDay,
  markNotesExported,
  updateNoteStatus,
} from './db/indexDb';
import { ActionStamp, FlipNote, NoteStatus, ZoneId } from './types/garden';
import { parseDetectedDate, toLocalDayKey } from './utils/dateParser';
import { exportNotesCsv, exportNotesJson } from './utils/exportData';

const STAMPS: ActionStamp[] = ['water', 'dieven', 'mest', 'compost', 'oogst', 'plaag', 'gaas'];

export function App() {
  const [text, setText] = useState('');
  const [zoneId, setZoneId] = useState<ZoneId | ''>('');
  const [bedId, setBedId] = useState<number | ''>('');
  const [stamps, setStamps] = useState<ActionStamp[]>([]);
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [notesByDay, setNotesByDay] = useState<Record<string, FlipNote[]>>({});
  const [feedback, setFeedback] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  async function refresh() {
    const grouped = await listNotesByDay();
    setNotesByDay(grouped);
  }

  useEffect(() => {
    void refresh();
  }, []);

  function toggleStamp(stamp: ActionStamp) {
    setStamps((prev) =>
      prev.includes(stamp) ? prev.filter((item) => item !== stamp) : [...prev, stamp],
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;

    await addNote({
      text: trimmed,
      zoneId: zoneId || undefined,
      bedId: bedId === '' ? undefined : bedId,
      stamps,
      detectedDate: parseDetectedDate(trimmed),
    });

    setText('');
    setStamps([]);
    setFeedback('Notitie opgeslagen.');
    await refresh();
  }

  async function handleStatus(id: string, status: NoteStatus) {
    await updateNoteStatus(id, status);
    await refresh();
  }

  async function handleExport(format: 'json' | 'csv') {
    const all = await getAllNotes();
    if (all.length === 0) {
      setFeedback('Geen notities om te exporteren.');
      return;
    }

    const exportedAt = format === 'json' ? exportNotesJson(all) : exportNotesCsv(all);
    await markNotesExported(
      all.map((n) => n.id),
      exportedAt,
    );
    setFeedback(`${format.toUpperCase()}-export gereed (${all.length} notities).`);
    await refresh();
  }

  async function handleRestoreFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const content = await file.text();
      const importedCount = await importNotesJson(content);
      setFeedback(`${importedCount} notitie(s) hersteld uit JSON.`);
      await refresh();
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : 'Kon JSON-bestand niet terugzetten.',
      );
    }
  }

  const upcomingNotes = useMemo(() => {
    const todayKey = toLocalDayKey();
    return Object.values(notesByDay)
      .flat()
      .filter((n) => n.status === 'open' && n.detectedDate && n.detectedDate >= todayKey)
      .sort((a, b) => (a.detectedDate ?? '').localeCompare(b.detectedDate ?? ''));
  }, [notesByDay]);

  const dayEntries = useMemo(() => {
    return Object.entries(notesByDay)
      .map(([dayKey, notes]) => [
        dayKey,
        onlyOpen ? notes.filter((n) => n.status === 'open') : notes,
      ] as const)
      .filter(([, notes]) => notes.length > 0);
  }, [notesByDay, onlyOpen]);

  return (
    <main className="app">
      <header className="topbar">
        <h1>Moestuin Flipnotes</h1>
        <div className="actions">
          <button type="button" onClick={() => void handleExport('json')}>
            JSON
          </button>
          <button type="button" onClick={() => void handleExport('csv')}>
            CSV
          </button>
          <button type="button" onClick={() => fileInputRef.current?.click()}>
            Herstel JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => void handleRestoreFile(e)}
          />
        </div>
      </header>

      {feedback && <p className="feedback">{feedback}</p>}

      <form className="composer" onSubmit={(e) => void handleSubmit(e)}>
        <textarea
          rows={2}
          placeholder="Snelle observatie... (bijv. 'Bak 4 dieven, morgen checken')"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <div className="selectors">
          <select
            value={zoneId}
            onChange={(e) => setZoneId((e.target.value || '') as ZoneId | '')}
          >
            <option value="">Geen zone</option>
            {ZONES.map((z) => (
              <option key={z.id} value={z.id}>
                {z.name} — {z.cropFocus}
              </option>
            ))}
          </select>

          <select
            value={bedId}
            onChange={(e) => setBedId(e.target.value ? Number(e.target.value) : '')}
          >
            <option value="">Geen bak</option>
            {BEDS.map((b) => (
              <option key={b.id} value={b.id}>
                {b.label}
              </option>
            ))}
          </select>

          <button type="submit">Opslaan</button>
        </div>

        <div className="stamps">
          {STAMPS.map((stamp) => (
            <button
              key={stamp}
              type="button"
              className={stamps.includes(stamp) ? 'chip active' : 'chip'}
              onClick={() => toggleStamp(stamp)}
            >
              {stamp}
            </button>
          ))}
        </div>
      </form>

      {upcomingNotes.length > 0 && (
        <section className="upcoming">
          <h2>Komend</h2>
          <ul>
            {upcomingNotes.map((n) => (
              <li key={n.id}>
                <strong>{n.detectedDate}</strong> — {n.text}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="toolbar">
        <label>
          <input
            type="checkbox"
            checked={onlyOpen}
            onChange={(e) => setOnlyOpen(e.target.checked)}
          />
          Alleen open acties
        </label>
      </div>

      <section className="timeline">
        {dayEntries.map(([dayKey, notes]) => (
          <div key={dayKey} className="day-group">
            <h2>{dayKey}</h2>
            {notes.map((note) => (
              <article key={note.id} className="note-card">
                <p>{note.text}</p>
                <div className="meta">
                  {note.zoneId && <span>{note.zoneId}</span>}
                  {note.bedId && <span>Bak {note.bedId}</span>}
                  {note.stamps.length > 0 && <span>Stempels: {note.stamps.join(', ')}</span>}
                  {note.detectedDate && <span>Komend: {note.detectedDate}</span>}
                  <span>Status: {note.status}</span>
                </div>
                <div className="note-actions">
                  {note.status !== 'afgerond' && (
                    <button
                      type="button"
                      onClick={() => void handleStatus(note.id, 'afgerond')}
                    >
                      Afgerond
                    </button>
                  )}
                  {note.status !== 'gearchiveerd' && (
                    <button
                      type="button"
                      onClick={() => void handleStatus(note.id, 'gearchiveerd')}
                    >
                      Archiveer
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        ))}
      </section>
    </main>
  );
}
