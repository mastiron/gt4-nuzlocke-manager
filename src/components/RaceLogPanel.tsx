import { useState } from 'react';
import { ScrollText, Plus } from 'lucide-react';
import type { CatalogCar, GameEvent, GarageCar, RaceLogEntry } from '../domain/types';

interface RaceLogPanelProps {
  garage: GarageCar[];
  catalog: CatalogCar[];
  events: GameEvent[];
  raceLogs: RaceLogEntry[];
  onRecordRace: (params: {
    eventId: string;
    garageCarId: string;
    position: number;
    aspecPoints: number;
    dnf: boolean;
    markEventCompleted: boolean;
    notes?: string;
  }) => { ok: boolean; error?: string; eliminatedCar?: boolean };
}

export function RaceLogPanel({
  garage,
  catalog,
  events,
  raceLogs,
  onRecordRace,
}: RaceLogPanelProps) {
  const aliveCars = garage.filter((c) => c.status === 'alive');
  const [eventId, setEventId] = useState(events[0]?.id ?? '');
  const [garageCarId, setGarageCarId] = useState(aliveCars[0]?.id ?? '');
  const [position, setPosition] = useState(1);
  const [aspecPoints, setAspecPoints] = useState(100);
  const [dnf, setDnf] = useState(false);
  const [markCompleted, setMarkCompleted] = useState(true);
  const [notes, setNotes] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error' | 'warning'; text: string } | null>(null);

  return (
    <div>
      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title">
            <Plus size={18} color="#f6c75e" /> Registra Gara / Campionato
          </h2>
        </div>

        {feedback && <div className={`alert ${feedback.type}`}>{feedback.text}</div>}

        {aliveCars.length === 0 ? (
          <div className="alert warning">
            Aggiungi almeno un&apos;auto viva nel garage per poter registrare una gara.
          </div>
        ) : (
          <>
            <div className="form-row">
              <div className="field">
                <label>Evento</label>
                <select value={eventId} onChange={(e) => setEventId(e.target.value)}>
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      [{ev.category}] {ev.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Auto utilizzata</label>
                <select
                  value={garageCarId || aliveCars[0]?.id}
                  onChange={(e) => setGarageCarId(e.target.value)}
                >
                  {aliveCars.map((car) => {
                    const cat = catalog.find((c) => c.id === car.catalogCarId);
                    return (
                      <option key={car.id} value={car.id}>
                        {car.nickname ? `${car.nickname} (${cat?.name})` : cat?.name ?? car.catalogCarId}
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="field">
                <label>Posizione finale</label>
                <input
                  type="number"
                  min={1}
                  max={6}
                  value={position}
                  onChange={(e) => setPosition(Math.max(1, Number(e.target.value) || 1))}
                />
              </div>
              <div className="field">
                <label>Punti A-Spec ottenuti</label>
                <input
                  type="number"
                  min={0}
                  max={250}
                  value={aspecPoints}
                  onChange={(e) => setAspecPoints(Math.max(0, Number(e.target.value) || 0))}
                />
              </div>
              <div className="field">
                <label>Note (opzionale)</label>
                <input
                  type="text"
                  placeholder="es. Gomme N3, pit al giro 12..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </div>

            <div className="tag-row" style={{ gap: 16, marginBottom: 12 }}>
              <label className="checkbox-inline">
                <input
                  type="checkbox"
                  checked={dnf}
                  onChange={(e) => setDnf(e.target.checked)}
                />
                DNF / Ritiro in gara
              </label>
              <label className="checkbox-inline">
                <input
                  type="checkbox"
                  checked={markCompleted}
                  onChange={(e) => setMarkCompleted(e.target.checked)}
                />
                Segna evento completato (se 1°)
              </label>
            </div>

            <button
              type="button"
              className="btn primary"
              onClick={() => {
                const chosenCarId = aliveCars.some((c) => c.id === garageCarId)
                  ? garageCarId
                  : aliveCars[0].id;
                const res = onRecordRace({
                  eventId,
                  garageCarId: chosenCarId,
                  position,
                  aspecPoints,
                  dnf,
                  markEventCompleted: position === 1 && !dnf && markCompleted,
                  notes: notes.trim() || undefined,
                });
                if (!res.ok) {
                  setFeedback({ type: 'error', text: res.error ?? 'Errore nella registrazione.' });
                } else if (res.eliminatedCar) {
                  setFeedback({
                    type: 'warning',
                    text: 'Gara registrata: secondo le regole Nuzlocke attive, l’auto è stata eliminata.',
                  });
                } else {
                  setFeedback({
                    type: 'success',
                    text: 'Gara registrata con successo nel log persistente.',
                  });
                }
                setNotes('');
              }}
            >
              Salva Risultato
            </button>
          </>
        )}
      </section>

      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title">
            <ScrollText size={18} color="#f6c75e" /> Registro Storico ({raceLogs.length})
          </h2>
        </div>

        {raceLogs.length === 0 ? (
          <p className="muted">Nessuna gara registrata finora.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Evento</th>
                  <th>Auto</th>
                  <th>Esito</th>
                  <th>A-Spec</th>
                  <th>Note</th>
                </tr>
              </thead>
              <tbody>
                {raceLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="muted">{new Date(log.timestamp).toLocaleDateString('it-IT')}</td>
                    <td>
                      <strong>{log.eventName}</strong>
                      {log.isChampionship && <span className="tag gold" style={{ marginLeft: 6 }}>Camp.</span>}
                    </td>
                    <td>{log.carLabel}</td>
                    <td>
                      <span
                        className={`pill ${
                          log.outcome === 'win' && !log.causedElimination ? 'ok' : 'bad'
                        }`}
                      >
                        {log.outcome === 'dnf' ? 'DNF' : `${log.position}°`}
                        {log.causedElimination ? ' · ELIMINATA' : ''}
                      </span>
                    </td>
                    <td>{log.aspecPoints} pt</td>
                    <td className="muted">{log.notes ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
