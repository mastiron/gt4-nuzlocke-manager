import { useMemo, useState } from 'react';
import { Flag, CheckCircle2, Trophy, ArrowLeft } from 'lucide-react';
import { useI18n, type MessageKey } from '../i18n';
import { localizeEventNote } from '../i18n/dataNotes';
import { groupEventsByCategory } from '../domain/carVisual';
import type { CatalogCar, EventCategory, EventProgress, GameEvent, GarageCar, VerificationStatus } from '../domain/types';
import { RecordRaceForm, type RecordRaceParams } from './RecordRaceForm';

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
  garage: GarageCar[];
  catalog: CatalogCar[];
  onRecordRace: (params: RecordRaceParams) => { ok: boolean; error?: string; eliminatedCar?: boolean };
}

/**
 * Events as category tiles first (with completion progress), then readable
 * event cards for the chosen category. Search jumps across all categories.
 * Cards replace the old wide table, which was hard to read on phones.
 */
export function EventsPanel({
  events,
  eventProgress,
  onToggleCompleted,
  onSendToEngineer,
  garage,
  catalog,
  onRecordRace,
}: EventsPanelProps) {
  const { locale, t } = useI18n();
  const [category, setCategory] = useState<EventCategory | 'ALL' | null>(null);
  const [onlyPending, setOnlyPending] = useState(false);
  const [search, setSearch] = useState('');
  const [recordingId, setRecordingId] = useState<string | null>(null);

  const completedIds = useMemo(
    () => new Set(eventProgress.filter((p) => p.completed).map((p) => p.eventId)),
    [eventProgress],
  );
  const groups = useMemo(
    () => groupEventsByCategory(events, completedIds),
    [events, completedIds],
  );

  const query = search.trim().toLowerCase();
  const showList = category !== null || query.length > 0;

  const filtered = useMemo(() => {
    return events.filter((e) => {
      if (!query && category && category !== 'ALL' && e.category !== category) return false;
      const prog = eventProgress.find((p) => p.eventId === e.id);
      if (onlyPending && prog?.completed) return false;
      if (query && !e.name.toLowerCase().includes(query) && !e.category.toLowerCase().includes(query)) return false;
      return true;
    });
  }, [events, eventProgress, category, onlyPending, query]);

  return (
    <section className="panel">
      <div className="panel-header">
        <h2 className="panel-title">
          <Flag size={18} color="var(--md-primary)" /> {t('events.title')}
        </h2>
        <span className="pill gold">{t('events.shown', { count: showList ? filtered.length : events.length })}</span>
      </div>

      <div className="form-row">
        <div className="field">
          <label>{t('events.searchLabel')}</label>
          <input
            type="search"
            inputMode="search"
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

      {!showList ? (
        <>
          <p className="muted picker-hint">{t('events.chooseCategory')}</p>
          <div className="make-grid">
            <button type="button" className="make-tile category-tile" onClick={() => setCategory('ALL')}>
              <span className="make-badge" aria-hidden="true">★</span>
              <span className="make-name">{t('events.allEvents')}</span>
              <span className="make-count">
                {t('events.categoryProgress', { done: completedIds.size, total: events.length })}
              </span>
            </button>
            {groups.map((g) => (
              <button
                key={g.category}
                type="button"
                className="make-tile category-tile"
                onClick={() => setCategory(g.category)}
              >
                <span className="make-badge" aria-hidden="true">
                  {g.category.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
                </span>
                <span className="make-name">{g.category}</span>
                <span className="make-count">
                  {t('events.categoryProgress', { done: g.completed, total: g.events.length })}
                </span>
                <span className="progress-bar tile-progress" aria-hidden="true">
                  <span
                    className="progress-fill"
                    style={{ width: `${g.events.length ? (g.completed / g.events.length) * 100 : 0}%` }}
                  />
                </span>
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="picker-breadcrumb">
            <button
              type="button"
              className="btn"
              onClick={() => {
                setCategory(null);
                setSearch('');
              }}
            >
              <ArrowLeft size={16} /> {t('events.allCategories')}
            </button>
            <strong>{query ? t('picker.searchResults', { count: filtered.length }) : category === 'ALL' ? t('events.allEvents') : category}</strong>
          </div>

          {filtered.length === 0 ? (
            <p className="muted empty-state">{t('picker.noResults')}</p>
          ) : (
            <div className="model-grid event-grid">
              {filtered.map((ev) => {
                const prog = eventProgress.find((p) => p.eventId === ev.id);
                return (
                  <article key={ev.id} className={`event-card ${prog?.completed ? 'completed' : ''}`}>
                    <div className="event-card-head">
                      <h3>
                        {ev.isChampionship && <Trophy size={15} color="var(--md-primary)" />} {ev.name}
                      </h3>
                      {prog?.completed ? (
                        <span className="pill ok">
                          <CheckCircle2 size={13} /> {t('events.completed')}
                          {prog.bestASpecPoints !== undefined ? ` (${prog.bestASpecPoints} pt)` : ''}
                        </span>
                      ) : (
                        <span className="pill">{t('events.todo')}</span>
                      )}
                    </div>
                    <div className="tag-row">
                      <span className="tag gold">{ev.category}</span>
                      <span className="tag">
                        {t('events.colLicense')}: {ev.licenseRequired === 'None' ? t('common.none') : ev.licenseRequired}
                      </span>
                      <span className="tag">{ev.surface}</span>
                      <span className={`tag ${ev.verificationStatus}`}>
                        {t(VERIFICATION_KEYS[ev.verificationStatus])}
                      </span>
                    </div>
                    <p className="muted event-meta">
                      {t('events.races', { count: ev.racesCount })} ·{' '}
                      {localizeEventNote(ev.regulations.notes, locale) ?? t('events.freeRegulation')}
                    </p>
                    <p className="muted event-meta" title={t('events.opponentEstimateNote')}>
                      {t('events.colOpponents')}:{' '}
                      {ev.typicalOpponentHp !== null ? `~${ev.typicalOpponentHp} HP` : t('common.na')}
                      {ev.typicalOpponentWeightKg !== null ? ` / ~${ev.typicalOpponentWeightKg} kg` : ''}
                      {' '}({t('events.opponentEstimateNote')})
                    </p>
                    <div className="event-actions">
                      <button type="button" className="btn" onClick={() => onSendToEngineer(ev.id)}>
                        {t('events.analyze')}
                      </button>
                      <button
                        type="button"
                        className="btn success"
                        onClick={() => setRecordingId(recordingId === ev.id ? null : ev.id)}
                      >
                        {t('events.recordRace')}
                      </button>
                      <button
                        type="button"
                        className="btn"
                        onClick={() => onToggleCompleted(ev.id)}
                      >
                        {prog?.completed ? t('events.reopen') : t('events.markFirst')}
                      </button>
                    </div>
                    {recordingId === ev.id && (
                      <RecordRaceForm
                        eventId={ev.id}
                        garage={garage}
                        catalog={catalog}
                        onRecordRace={onRecordRace}
                        onDone={() => setRecordingId(null)}
                      />
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
}
