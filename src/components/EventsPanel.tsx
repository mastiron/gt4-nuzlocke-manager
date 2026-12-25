import { useMemo, useState } from 'react';
import { Flag, CheckCircle2, Trophy } from 'lucide-react';
import type { EventCategory, EventProgress, GameEvent } from '../domain/types';

interface EventsPanelProps {
  events: GameEvent[];
  eventProgress: EventProgress[];
  onToggleCompleted: (eventId: string) => void;
  onSendToEngineer: (eventId: string) => void;
}

const CATEGORIES: Array<EventCategory | 'ALL'> = [
  'ALL',
  'Beginner',
  'Professional',
  'Extreme',
  'European',
  'American',
  'Japanese',
  'Special Condition',
  'Endurance',
  'Driving Mission',
];

export function EventsPanel({
  events,
  eventProgress,
  onToggleCompleted,
  onSendToEngineer,
}: EventsPanelProps) {
  const [category, setCategory] = useState<EventCategory | 'ALL'>('ALL');
  const [onlyPending, setOnlyPending] = useState(false);
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((e) => {
      if (category !== 'ALL' && e.category !== category) return false;
      const prog = eventProgress.find((p) => p.eventId === e.id);
      if (onlyPending && prog?.completed) return false;
      if (q && !e.name.toLowerCase().includes(q) && !e.category.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [events, eventProgress, category, onlyPending, search]);

  return (
    <section className="panel">
      <div className="panel-header">
        <h2 className="panel-title">
          <Flag size={18} color="#f6c75e" /> Eventi &amp; Campionati (Completamento 100%)
        </h2>
        <span className="pill gold">{filtered.length} mostrati</span>
      </div>

      <div className="form-row">
        <div className="field">
          <label>Categoria</label>
          <select value={category} onChange={(e) => setCategory(e.target.value as EventCategory | 'ALL')}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c === 'ALL' ? 'Tutte le categorie' : c}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Cerca evento</label>
          <input
            type="text"
            placeholder="es. Sunday, DTM, Le Mans..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="field" style={{ justifyContent: 'flex-end' }}>
          <label className="checkbox-inline" style={{ paddingBottom: 8 }}>
            <input
              type="checkbox"
              checked={onlyPending}
              onChange={(e) => setOnlyPending(e.target.checked)}
            />
            Mostra solo da completare
          </label>
        </div>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Evento</th>
              <th>Categoria</th>
              <th>Patente</th>
              <th>Avversari (stima)</th>
              <th>Stato dati</th>
              <th>Progresso</th>
              <th>Azioni</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((ev) => {
              const prog = eventProgress.find((p) => p.eventId === ev.id);
              return (
                <tr key={ev.id}>
                  <td>
                    <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                      {ev.isChampionship && <Trophy size={14} color="#f6c75e" />}
                      {ev.name}
                    </div>
                    <div className="muted" style={{ fontSize: '0.76rem' }}>
                      {ev.racesCount} gare · {ev.surface} · {ev.regulations.notes ?? 'Libero'}
                    </div>
                  </td>
                  <td>{ev.category}</td>
                  <td>{ev.licenseRequired}</td>
                  <td>
                    {ev.typicalOpponentHp !== null ? `~${ev.typicalOpponentHp} HP` : 'N/D'}
                    {ev.typicalOpponentWeightKg !== null ? ` / ~${ev.typicalOpponentWeightKg} kg` : ''}
                  </td>
                  <td>
                    <span className={`tag ${ev.verificationStatus}`}>{ev.verificationStatus}</span>
                  </td>
                  <td>
                    {prog?.completed ? (
                      <span className="pill ok">
                        <CheckCircle2 size={13} /> Completato
                        {prog.bestASpecPoints !== undefined ? ` (${prog.bestASpecPoints} pt)` : ''}
                      </span>
                    ) : (
                      <span className="pill">Da fare</span>
                    )}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn"
                        onClick={() => onSendToEngineer(ev.id)}
                      >
                        Analizza
                      </button>
                      <button
                        type="button"
                        className={`btn ${prog?.completed ? '' : 'success'}`}
                        onClick={() => onToggleCompleted(ev.id)}
                      >
                        {prog?.completed ? 'Riapri' : 'Segna 1°'}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
