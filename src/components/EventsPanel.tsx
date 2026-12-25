import { useMemo, useState } from 'react';
import { Flag, CheckCircle2, Trophy } from 'lucide-react';
import { useI18n, type MessageKey } from '../i18n';
import { localizeEventNote } from '../i18n/dataNotes';
import type { EventCategory, EventProgress, GameEvent, VerificationStatus } from '../domain/types';

const VERIFICATION_KEYS: Record<VerificationStatus, MessageKey> = {
  verified: 'common.verified',
  partial: 'common.partial',
  unverified: 'common.unverified',
};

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
  const { locale, t } = useI18n();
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
          <Flag size={18} color="#f6c75e" /> {t('events.title')}
        </h2>
        <span className="pill gold">{t('events.shown', { count: filtered.length })}</span>
      </div>

      <div className="form-row">
        <div className="field">
          <label>{t('events.categoryLabel')}</label>
          <select value={category} onChange={(e) => setCategory(e.target.value as EventCategory | 'ALL')}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c === 'ALL' ? t('events.allCategories') : c}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>{t('events.searchLabel')}</label>
          <input
            type="text"
            placeholder={t('events.searchPlaceholder')}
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
            {t('events.onlyPending')}
          </label>
        </div>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>{t('events.colEvent')}</th>
              <th>{t('events.colCategory')}</th>
              <th>{t('events.colLicense')}</th>
              <th>{t('events.colOpponents')}</th>
              <th>{t('events.colDataStatus')}</th>
              <th>{t('events.colProgress')}</th>
              <th>{t('events.colActions')}</th>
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
                      {t('events.races', { count: ev.racesCount })} · {ev.surface} ·{' '}
                      {localizeEventNote(ev.regulations.notes, locale) ?? t('events.freeRegulation')}
                    </div>
                  </td>
                  <td>{ev.category}</td>
                  <td>{ev.licenseRequired === 'None' ? t('common.none') : ev.licenseRequired}</td>
                  <td title={t('events.opponentEstimateNote')}>
                    {ev.typicalOpponentHp !== null ? `~${ev.typicalOpponentHp} HP` : t('common.na')}
                    {ev.typicalOpponentWeightKg !== null ? ` / ~${ev.typicalOpponentWeightKg} kg` : ''}
                    <div className="muted" style={{ fontSize: '0.72rem' }}>
                      {t('events.opponentEstimateNote')}
                    </div>
                  </td>
                  <td>
                    <span className={`tag ${ev.verificationStatus}`}>
                      {t(VERIFICATION_KEYS[ev.verificationStatus])}
                    </span>
                  </td>
                  <td>
                    {prog?.completed ? (
                      <span className="pill ok">
                        <CheckCircle2 size={13} /> {t('events.completed')}
                        {prog.bestASpecPoints !== undefined ? ` (${prog.bestASpecPoints} pt)` : ''}
                      </span>
                    ) : (
                      <span className="pill">{t('events.todo')}</span>
                    )}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn"
                        onClick={() => onSendToEngineer(ev.id)}
                      >
                        {t('events.analyze')}
                      </button>
                      <button
                        type="button"
                        className={`btn ${prog?.completed ? '' : 'success'}`}
                        onClick={() => onToggleCompleted(ev.id)}
                      >
                        {prog?.completed ? t('events.reopen') : t('events.markFirst')}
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
