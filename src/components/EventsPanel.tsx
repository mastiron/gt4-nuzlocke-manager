import { useMemo, useState } from 'react';
import { Flag, CheckCircle2, ArrowLeft, Search, Wrench } from 'lucide-react';
import { useI18n } from '../i18n';
import { localizeEventNote } from '../i18n/dataNotes';
import { groupEventsByCategory } from '../domain/carVisual';
import type { CatalogCar, EventCategory, EventProgress, GameEvent, GarageCar } from '../domain/types';
import { RecordRaceForm, type RecordRaceParams } from './RecordRaceForm';
import { CategoryCover, EventCover, TrackOutline } from './EventCover';
import { racesForEvent, TRACKS } from '../data/tracks';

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
 * Events as a cover gallery, like a game shelf:
 * categories (covers) -> events (covers) -> detail with the actions.
 * Search at the top jumps straight to matching covers.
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
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);

  const completedIds = useMemo(
    () => new Set(eventProgress.filter((p) => p.completed).map((p) => p.eventId)),
    [eventProgress],
  );
  const groups = useMemo(() => groupEventsByCategory(events, completedIds), [events, completedIds]);

  const query = search.trim().toLowerCase();
  const showList = category !== null || query.length > 0;

  const filtered = useMemo(
    () =>
      events.filter((e) => {
        if (!query && category && category !== 'ALL' && e.category !== category) return false;
        if (onlyPending && completedIds.has(e.id)) return false;
        if (query && !e.name.toLowerCase().includes(query) && !e.category.toLowerCase().includes(query)) return false;
        return true;
      }),
    [events, category, onlyPending, query, completedIds],
  );

  const selected = selectedId ? events.find((e) => e.id === selectedId) : undefined;
  const selectedProg = selected ? eventProgress.find((p) => p.eventId === selected.id) : undefined;

  if (selected) {
    return (
      <section className="panel">
        <button
          type="button"
          className="btn"
          onClick={() => {
            setSelectedId(null);
            setRecording(false);
          }}
        >
          <ArrowLeft size={16} /> {t('events.allCategories')}
        </button>
        <div style={{ marginTop: 14 }}>
          <EventCover event={selected} completed={selectedProg?.completed} large />
        </div>
        <div className="event-detail-meta">
          <span className="pill">
            {t('events.colLicense')}: {selected.licenseRequired === 'None' ? t('common.none') : selected.licenseRequired}
          </span>
          <span className="pill">{t('events.races', { count: selected.racesCount })}</span>
          {selectedProg?.completed ? (
            <span className="pill ok">
              <CheckCircle2 size={13} /> {t('events.completed')}
              {selectedProg.bestASpecPoints !== undefined ? ` · ${selectedProg.bestASpecPoints} pt` : ''}
            </span>
          ) : (
            <span className="pill">{t('events.todo')}</span>
          )}
        </div>
        <p className="muted">
          {localizeEventNote(selected.regulations.notes, locale) ?? t('events.freeRegulation')}
        </p>
        <p className="muted">
          {t('events.colOpponents')}:{' '}
          {selected.typicalOpponentHp !== null ? `~${selected.typicalOpponentHp} HP` : t('common.na')}
          {selected.typicalOpponentWeightKg !== null ? ` / ~${selected.typicalOpponentWeightKg} kg` : ''}{' '}
          ({t('events.opponentEstimateNote')})
        </p>
        <h3 className="event-races-title">{t('events.racesList')}</h3>
        {racesForEvent(selected.id, selected.racesCount).some((r) => r.unknown) && (
          <p className="muted">{t('events.racesUnknown')}</p>
        )}
        <ol className="event-race-list">
          {racesForEvent(selected.id, selected.racesCount).map((race, i) => {
            const track = TRACKS[race.trackId];
            return (
              <li key={i} className="event-race-row">
                <span className="event-race-outline">
                  {track ? <TrackOutline trackId={race.trackId} size={72} /> : <Flag size={28} aria-hidden="true" />}
                </span>
                <span className="event-race-info">
                  <strong>
                    {t('events.raceN', { n: i + 1 })} · {track ? track.name : t('events.unknownTrack')}
                    {race.variant ? ` (${race.variant})` : ''}
                  </strong>
                  <span className="muted">
                    {race.laps ? `${t('events.laps', { count: race.laps })} · ` : ''}
                    {t('events.colLicense')}: {selected.licenseRequired === 'None' ? t('common.none') : selected.licenseRequired}
                    {' · '}
                    {selectedProg?.completed ? t('events.completed') : t('events.todo')}
                  </span>
                </span>
                <button type="button" className="btn" onClick={() => setRecording(true)}>
                  {t('events.recordRace')}
                </button>
              </li>
            );
          })}
        </ol>
        <button type="button" className="btn primary btn-block" onClick={() => setRecording(!recording)}>
          {t('events.recordRace')}
        </button>
        {recording && (
          <RecordRaceForm
            eventId={selected.id}
            garage={garage}
            catalog={catalog}
            onRecordRace={onRecordRace}
            onDone={() => setRecording(false)}
          />
        )}
        <div className="event-actions" style={{ marginTop: 10 }}>
          <button type="button" className="btn" onClick={() => onSendToEngineer(selected.id)}>
            <Wrench size={15} /> {t('events.analyze')}
          </button>
          <button type="button" className="btn" onClick={() => onToggleCompleted(selected.id)}>
            {selectedProg?.completed ? t('events.reopen') : t('events.markFirst')}
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="panel">
      <div className="panel-header">
        <h2 className="panel-title">
          <Flag size={18} /> {t('events.title')}
        </h2>
        <span className="pill gold">{completedIds.size}/{events.length}</span>
      </div>

      <div className="search-bar">
        <Search size={18} aria-hidden="true" />
        <input
          type="search"
          inputMode="search"
          aria-label={t('events.searchLabel')}
          placeholder={t('events.searchPlaceholder')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      <label className="checkbox-inline">
        <input type="checkbox" checked={onlyPending} onChange={(e) => setOnlyPending(e.target.checked)} />
        {t('events.onlyPending')}
      </label>

      {!showList ? (
        <div className="cover-grid">
          <button type="button" className="cover-tile" onClick={() => setCategory('ALL')}>
            <CategoryCover category={t('events.allEvents')} done={completedIds.size} total={events.length} />
            <span className="cover-caption">
              {t('events.categoryProgress', { done: completedIds.size, total: events.length })}
            </span>
          </button>
          {groups.map((g) => (
            <button key={g.category} type="button" className="cover-tile" onClick={() => setCategory(g.category)}>
              <CategoryCover category={g.category} done={g.completed} total={g.events.length} />
              <span className="cover-caption">
                {t('events.categoryProgress', { done: g.completed, total: g.events.length })}
              </span>
            </button>
          ))}
        </div>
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
            <strong>
              {query
                ? t('picker.searchResults', { count: filtered.length })
                : category === 'ALL'
                  ? t('events.allEvents')
                  : category}
            </strong>
          </div>
          {filtered.length === 0 ? (
            <p className="muted empty-state">{t('picker.noResults')}</p>
          ) : (
            <div className="cover-grid">
              {filtered.map((ev) => {
                const prog = eventProgress.find((p) => p.eventId === ev.id);
                return (
                  <button key={ev.id} type="button" className="cover-tile" onClick={() => setSelectedId(ev.id)}>
                    <EventCover event={ev} completed={prog?.completed} />
                    <span className="cover-caption">
                      {prog?.completed ? (
                        <>
                          <CheckCircle2 size={14} /> {t('events.completed')}
                          {prog.bestASpecPoints !== undefined ? ` · ${prog.bestASpecPoints} pt` : ''}
                        </>
                      ) : (
                        <>
                          {t('events.colLicense')}: {ev.licenseRequired === 'None' ? t('common.none') : ev.licenseRequired}
                          {' · '}
                          {t('events.races', { count: ev.racesCount })}
                        </>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
}
