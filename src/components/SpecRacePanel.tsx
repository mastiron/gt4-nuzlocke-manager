import { useMemo, useState } from 'react';
import { Scale, Flag, Wrench, ScrollText } from 'lucide-react';
import { intlLocale, useI18n, type MessageKey } from '../i18n';
import type {
  CatalogCar,
  GameEvent,
  GarageCar,
  SpecRaceLogEntry,
  TireCompound,
} from '../domain/types';
import {
  buildSpecField,
  createSpecRaceLog,
  eventTargetKgPerHp,
  type SpecPartCode,
} from '../domain/specRace';
import { getTireLabel } from '../domain/raceEngineer';
import { setupAdvice } from '../domain/upgradeAdvisor';
import { CarVisual } from './ManufacturerLogo';

interface SpecRacePanelProps {
  garage: GarageCar[];
  catalog: CatalogCar[];
  events: GameEvent[];
  specLogs: SpecRaceLogEntry[];
  onRecordSpecRace: (entry: SpecRaceLogEntry) => void;
  onDeleteSpecLog: (logId: string) => void;
}

const TIRES: TireCompound[] = [
  'N1_Economy', 'N2_Comfort', 'N3_Street',
  'S1_SportsHard', 'S2_SportsMedium', 'S3_SportsSoft',
  'R1_RacingSuperHard', 'R2_RacingHard', 'R3_RacingMedium',
  'R4_RacingSoft', 'R5_Qualifying', 'Dirt', 'Snow',
];

export function SpecRacePanel({
  garage,
  catalog,
  events,
  specLogs,
  onRecordSpecRace,
  onDeleteSpecLog,
}: SpecRacePanelProps) {
  const { locale, t } = useI18n();
  const aliveCars = garage.filter((c) => c.status === 'alive');
  const [mode, setMode] = useState<'event' | 'free'>('event');
  const firstWithTarget = events.find((e) => eventTargetKgPerHp(e) !== null);
  const [eventId, setEventId] = useState(firstWithTarget?.id ?? events[0]?.id ?? '');
  const [freeTarget, setFreeTarget] = useState('5.0');
  const [requiredTire, setRequiredTire] = useState<TireCompound>('S2_SportsMedium');
  const [selectedCarId, setSelectedCarId] = useState(aliveCars[0]?.id ?? '');
  const [position, setPosition] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const event = mode === 'event' ? events.find((e) => e.id === eventId) ?? null : null;
  const eventTarget = event ? eventTargetKgPerHp(event) : null;
  const parsedFree = Number.parseFloat(freeTarget.replace(',', '.'));
  const target =
    mode === 'event'
      ? eventTarget
      : Number.isFinite(parsedFree) && parsedFree > 0
        ? parsedFree
        : null;

  const field = useMemo(
    () =>
      target === null
        ? null
        : buildSpecField({
            garage: aliveCars,
            catalog,
            targetKgPerHp: target,
            requiredTire,
            event,
            locale,
          }),
    // aliveCars identity changes each render; garage is the real input.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [garage, catalog, target, requiredTire, event, locale],
  );

  const selected =
    field?.garage.find((e) => e.garageCar.id === selectedCarId) ?? field?.garage[0];
  const surface = event?.surface ?? 'Tarmac';
  const setup = selected
    ? setupAdvice(
        selected.catalogCar.drivetrain,
        surface,
        selected.catalogCar.baseWeightKg,
        locale,
      )
    : [];

  const partLabel = (code: SpecPartCode) => t(`spec.part.${code}` as MessageKey);
  const partList = (codes: SpecPartCode[]) =>
    codes.length ? codes.map(partLabel).join(', ') : '—';

  function handleRecord() {
    if (!selected || target === null) return;
    const pos = Number.parseInt(position, 10);
    onRecordSpecRace(
      createSpecRaceLog({
        event,
        freeTargetLabel: t('spec.freeTargetLabel', { target: target.toFixed(2) }),
        garageCar: selected.garageCar,
        carLabel: selected.garageCar.nickname || selected.catalogCar.name,
        position: Number.isFinite(pos) && pos > 0 ? pos : undefined,
        targetKgPerHp: target,
        requiredTire,
        compliant: selected.compliance.compliant,
      }),
    );
    setFeedback(t('spec.recorded'));
  }

  return (
    <div>
      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title"><Scale size={18} /> {t('spec.title')}</h2>
        </div>
        <p>{t('spec.intro')}</p>
        <div className="alert warning">{t('spec.honestLimit')}</div>

        <div className="form-row">
          <div className="field">
            <label>{t('spec.modeEvent')} / {t('spec.modeFree')}</label>
            <select value={mode} onChange={(e) => setMode(e.target.value as 'event' | 'free')}>
              <option value="event">{t('spec.modeEvent')}</option>
              <option value="free">{t('spec.modeFree')}</option>
            </select>
          </div>
          {mode === 'event' ? (
            <div className="field">
              <label>{t('spec.event')}</label>
              <select value={eventId} onChange={(e) => setEventId(e.target.value)}>
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    [{ev.category}] {ev.name}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="field">
              <label>{t('spec.targetKgHp')}</label>
              <input
                inputMode="decimal"
                value={freeTarget}
                onChange={(e) => setFreeTarget(e.target.value)}
              />
            </div>
          )}
          <div className="field">
            <label>{t('spec.requiredTire')}</label>
            <select
              value={requiredTire}
              onChange={(e) => setRequiredTire(e.target.value as TireCompound)}
            >
              {TIRES.map((tire) => (
                <option key={tire} value={tire}>{getTireLabel(tire, locale)}</option>
              ))}
            </select>
          </div>
        </div>

        {target === null ? (
          <div className="alert warning">{t('spec.noEventTarget')}</div>
        ) : (
          <p className="muted">
            {t('spec.band', { band: field?.bandPct ?? 10, target: target.toFixed(2) })}
            {event ? ` · ${event.name} · ${event.surface}` : ''}
          </p>
        )}
      </section>

      {field && (
        <section className="panel">
          <div className="panel-header">
            <h2 className="panel-title"><Flag size={18} /> {t('spec.garageTitle')}</h2>
          </div>
          <div className="spec-list">
            {field.garage.map((entry) => (
              <button
                key={entry.garageCar.id}
                type="button"
                className={`spec-row ${selected?.garageCar.id === entry.garageCar.id ? 'selected' : ''}`}
                onClick={() => setSelectedCarId(entry.garageCar.id)}
              >
                <CarVisual car={entry.catalogCar} compact />
                <span className="spec-row-main">
                  <span className="spec-row-name">
                    {entry.garageCar.nickname || entry.catalogCar.name}
                  </span>
                  <span className="muted">
                    {entry.catalogCar.name} ·{' '}
                    {entry.kgPerHp !== null
                      ? `${entry.kgPerHp.toFixed(2)} kg/HP · ${t('spec.delta', {
                          delta: `${entry.deltaPct !== null && entry.deltaPct > 0 ? '+' : ''}${entry.deltaPct ?? '—'}`,
                        })}`
                      : t('spec.unknownSpecs')}
                    {entry.estimatedASpecPoints !== null
                      ? ` · ~${entry.estimatedASpecPoints} pt`
                      : ''}
                  </span>
                </span>
                <span className="spec-chips">
                  <span className={`status-chip ${entry.inBand ? 'status-available' : 'status-factory'}`}>
                    {entry.inBand ? t('spec.inBand') : t('spec.outBand')}
                  </span>
                  <span className={`status-chip ${entry.compliance.compliant ? 'status-available' : 'status-unavailable'}`}>
                    {entry.compliance.compliant ? t('spec.compliant') : t('spec.notCompliant')}
                  </span>
                </span>
              </button>
            ))}
          </div>

          <h3>{t('spec.catalogTitle')}</h3>
          <div className="spec-list">
            {field.catalogSuggestions.map((s) => (
              <div key={s.catalogCar.id} className="spec-row static">
                <CarVisual car={s.catalogCar} compact />
                <span className="spec-row-main">
                  <span className="spec-row-name">
                    {s.catalogCar.name}
                  </span>
                  <span className="muted">
                    {s.kgPerHp.toFixed(2)} kg/HP ·{' '}
                    {t('spec.delta', { delta: `${s.deltaPct > 0 ? '+' : ''}${s.deltaPct}` })}
                  </span>
                </span>
                <span className="status-chip status-available">{t('spec.inBand')}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {selected && (
        <section className="panel">
          <div className="panel-header">
            <h2 className="panel-title">
              <Wrench size={18} /> {t('spec.rulesTitle')} ·{' '}
              {selected.garageCar.nickname || selected.catalogCar.name}
            </h2>
          </div>
          <p>{t('spec.rulesAllowed')}</p>
          <p>{t('spec.rulesForbidden')}</p>
          <ul className="spec-rules">
            <li><strong>{t('spec.allowedInstalled')}:</strong> {partList(selected.compliance.allowedInstalled)}</li>
            <li><strong>{t('spec.allowedMissing')}:</strong> {partList(selected.compliance.allowedMissing)}</li>
            <li><strong>{t('spec.forbiddenInstalled')}:</strong> {partList(selected.compliance.forbiddenInstalled)}</li>
            {!selected.compliance.tireOk && <li>{t('spec.tireWrong')}</li>}
          </ul>

          <h3>{t('spec.setupTitle')} · {selected.catalogCar.drivetrain} · {surface}</h3>
          <table className="setup-table">
            <tbody>
              {setup.map((row) => (
                <tr key={row.code}>
                  <th scope="row">{t(`setup.${row.code}` as MessageKey)}</th>
                  <td>{row.value}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <h3>{t('spec.recordTitle')}</h3>
          {feedback && <div className="alert success">{feedback}</div>}
          <div className="form-row">
            <div className="field">
              <label>{t('spec.recordCar')}</label>
              <select
                value={selected.garageCar.id}
                onChange={(e) => setSelectedCarId(e.target.value)}
              >
                {(field?.garage ?? []).map((entry) => (
                  <option key={entry.garageCar.id} value={entry.garageCar.id}>
                    {entry.garageCar.nickname || entry.catalogCar.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>{t('spec.position')}</label>
              <input
                inputMode="numeric"
                value={position}
                onChange={(e) => setPosition(e.target.value)}
              />
            </div>
          </div>
          <button type="button" className="btn primary btn-block" onClick={handleRecord}>
            {t('spec.record')}
          </button>
        </section>
      )}

      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title"><ScrollText size={18} /> {t('spec.logTitle')}</h2>
        </div>
        {specLogs.length === 0 ? (
          <p className="muted">{t('spec.logEmpty')}</p>
        ) : (
          <div className="spec-list">
            {specLogs.map((log) => (
              <div key={log.id} className="spec-row static">
                <span className="spec-row-main">
                  <span className="spec-row-name">{log.eventName} · {log.carLabel}</span>
                  <span className="muted">
                    {new Date(log.timestamp).toLocaleDateString(intlLocale(locale))}
                    {log.position ? ` · P${log.position}` : ''} · {log.targetKgPerHp.toFixed(2)} kg/HP ·{' '}
                    {getTireLabel(log.requiredTire, locale)}
                  </span>
                </span>
                <span className={`status-chip ${log.compliant ? 'status-available' : 'status-unavailable'}`}>
                  {log.compliant ? t('spec.compliant') : t('spec.notCompliant')}
                </span>
                <button type="button" className="btn" onClick={() => onDeleteSpecLog(log.id)}>
                  {t('spec.deleteLog')}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
