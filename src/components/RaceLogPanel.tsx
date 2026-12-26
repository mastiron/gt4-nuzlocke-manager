import { useState } from 'react';
import { ScrollText, Plus } from 'lucide-react';
import { intlLocale, useI18n } from '../i18n';
import type { CatalogCar, GameEvent, GarageCar, RaceLogEntry } from '../domain/types';

interface RaceLogPanelProps {
  garage: GarageCar[];
  catalog: CatalogCar[];
  events: GameEvent[];
  raceLogs: RaceLogEntry[];
  onRecordRace: (params: {
    eventId: string;
    garageCarId: string;
    position?: number;
    aspecPoints?: number;
    dnf: boolean;
    markEventCompleted: boolean;
    notes?: string;
  }) => { ok: boolean; error?: string; eliminatedCar?: boolean };
  onDeleteRaceLog: (logId: string) => void;
  onUpdateRaceLog: (logId: string, position?: number, aspecPoints?: number) => void;
}

const clampPosition = (value: number) => Math.max(1, Math.min(6, value || 1));
const clampASpecPoints = (value: number) => Math.max(0, Math.min(250, value || 0));

export function RaceLogPanel({
  garage,
  catalog,
  events,
  raceLogs,
  onRecordRace,
  onDeleteRaceLog,
  onUpdateRaceLog,
}: RaceLogPanelProps) {
  const { locale, t } = useI18n();
  const aliveCars = garage.filter((c) => c.status === 'alive');
  const [eventId, setEventId] = useState(events[0]?.id ?? '');
  const [garageCarId, setGarageCarId] = useState(aliveCars[0]?.id ?? '');
  const [position, setPosition] = useState('');
  const [aspecPoints, setAspecPoints] = useState('');
  const [editingLogId, setEditingLogId] = useState<string | null>(null);
  const [editPosition, setEditPosition] = useState('');
  const [editAspec, setEditAspec] = useState('');
  const [dnf, setDnf] = useState(false);
  const [markCompleted, setMarkCompleted] = useState(true);
  const [notes, setNotes] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error' | 'warning'; text: string } | null>(null);

  return (
    <div>
      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title">
            <Plus size={18} color="var(--md-primary)" /> {t('log.recordTitle')}
          </h2>
        </div>

        {feedback && <div className={`alert ${feedback.type}`}>{feedback.text}</div>}

        {aliveCars.length === 0 ? (
          <div className="alert warning">
            {t('log.addAliveCar')}
          </div>
        ) : (
          <>
            <div className="form-row">
              <div className="field">
                <label>{t('log.eventLabel')}</label>
                <select value={eventId} onChange={(e) => setEventId(e.target.value)}>
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      [{ev.category}] {ev.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>{t('log.carLabel')}</label>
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
                <label>{t('record.positionOptional')}</label>
                <input
                  type="number"
                  min={1}
                  max={6}
                  placeholder="1"
                  value={position}
                  onChange={(e) => setPosition(e.target.value)}
                />
              </div>
              <div className="field">
                <label>{t('record.aspecOptional')}</label>
                <input
                  type="number"
                  min={0}
                  max={250}
                  placeholder="100"
                  value={aspecPoints}
                  onChange={(e) => setAspecPoints(e.target.value)}
                />
              </div>
              <div className="field">
                <label>{t('log.notesLabel')}</label>
                <input
                  type="text"
                  placeholder={t('log.notesPlaceholder')}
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
                {t('log.dnf')}
              </label>
              <label className="checkbox-inline">
                <input
                  type="checkbox"
                  checked={markCompleted}
                  onChange={(e) => setMarkCompleted(e.target.checked)}
                />
                {t('log.markCompleted')}
              </label>
            </div>

            <button
              type="button"
              className="btn primary"
              onClick={() => {
                const chosenCarId = aliveCars.some((c) => c.id === garageCarId)
                  ? garageCarId
                  : aliveCars[0].id;
                const parsedPosition = position.trim() ? clampPosition(Number(position)) : undefined;
                const res = onRecordRace({
                  eventId,
                  garageCarId: chosenCarId,
                  position: parsedPosition,
                  aspecPoints: aspecPoints.trim() ? clampASpecPoints(Number(aspecPoints)) : undefined,
                  dnf,
                  markEventCompleted: (parsedPosition === undefined || parsedPosition === 1) && !dnf && markCompleted,
                  notes: notes.trim() || undefined,
                });
                if (!res.ok) {
                  setFeedback({ type: 'error', text: res.error ?? t('log.recordError') });
                } else if (res.eliminatedCar) {
                  setFeedback({
                    type: 'warning',
                    text: t('log.eliminatedFeedback'),
                  });
                } else {
                  setFeedback({
                    type: 'success',
                    text: t('log.savedFeedback'),
                  });
                }
                setNotes('');
              }}
            >
              {t('log.save')}
            </button>
          </>
        )}
      </section>

      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title">
            <ScrollText size={18} color="var(--md-primary)" /> {t('log.historyTitle', { count: raceLogs.length })}
          </h2>
        </div>

        {raceLogs.length === 0 ? (
          <p className="muted">{t('log.empty')}</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{t('log.colDate')}</th>
                  <th>{t('log.colEvent')}</th>
                  <th>{t('log.colCar')}</th>
                  <th>{t('log.colOutcome')}</th>
                  <th>A-Spec</th>
                  <th>{t('log.colNotes')}</th>
                </tr>
              </thead>
              <tbody>
                {raceLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="muted">
                      {new Date(log.timestamp).toLocaleDateString(intlLocale(locale))}
                    </td>
                    <td>
                      <strong>{log.eventName}</strong>
                      {log.isChampionship && (
                        <span className="tag gold" style={{ marginLeft: 6 }}>
                          {t('log.championshipTag')}
                        </span>
                      )}
                    </td>
                    <td>{log.carLabel}</td>
                    <td>
                      <span
                        className={`pill ${
                          log.outcome === 'win' && !log.causedElimination ? 'ok' : 'bad'
                        }`}
                      >
                        {log.outcome === 'dnf' ? 'DNF' : log.position !== undefined ? `${log.position}°` : t('events.completed')}
                        {log.causedElimination ? ` · ${t('log.eliminatedTag')}` : ''}
                      </span>
                    </td>
                    <td>{log.aspecPoints !== undefined ? `${log.aspecPoints} pt` : '—'}</td>
                    <td className="muted">{log.notes ?? '—'}</td>
                    <td>
                      {editingLogId === log.id ? (
                        <span style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <input type="number" min={1} max={6} placeholder="1" style={{ width: 64 }}
                            value={editPosition} onChange={(e) => setEditPosition(e.target.value)} />
                          <input type="number" min={0} max={250} placeholder="100" style={{ width: 76 }}
                            value={editAspec} onChange={(e) => setEditAspec(e.target.value)} />
                          <button type="button" className="btn success" onClick={() => {
                            onUpdateRaceLog(log.id,
                              editPosition.trim() ? clampPosition(Number(editPosition)) : undefined,
                              editAspec.trim() ? clampASpecPoints(Number(editAspec)) : undefined);
                            setEditingLogId(null);
                            setFeedback({ type: 'success', text: t('record.updated') });
                          }}>{t('record.edit')}</button>
                        </span>
                      ) : (
                        <span style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <button type="button" className="btn" onClick={() => {
                            setEditingLogId(log.id);
                            setEditPosition(log.position !== undefined ? String(log.position) : '');
                            setEditAspec(log.aspecPoints !== undefined ? String(log.aspecPoints) : '');
                          }}>{t('record.edit')}</button>
                          <button type="button" className="btn danger" onClick={() => {
                            onDeleteRaceLog(log.id);
                            setFeedback({ type: 'success', text: t('record.deleted') });
                          }}>{t('record.undo')}</button>
                        </span>
                      )}
                    </td>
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
