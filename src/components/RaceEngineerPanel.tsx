import { useMemo, useRef, useState } from 'react';
import { Wrench, ShieldCheck, ShieldAlert, AlertTriangle, Lightbulb, Compass } from 'lucide-react';
import {
  analyzeCarForEvent,
  getTireLabel,
  recommendEventsForGarage,
} from '../domain/raceEngineer';
import { useI18n, type MessageKey } from '../i18n';
import { adviseUpgrades } from '../domain/upgradeAdvisor';
import { RecordRaceForm, type RecordRaceParams } from './RecordRaceForm';
import type {
  CatalogCar,
  EventProgress,
  GameEvent,
  GarageCar,
  GarageCarStatus,
  NuzlockeRules,
  VerificationStatus,
} from '../domain/types';

const CONFIDENCE_KEYS: Record<'high' | 'medium' | 'low', MessageKey> = {
  high: 'common.confidenceHigh',
  medium: 'common.confidenceMedium',
  low: 'common.confidenceLow',
};

const VERIFICATION_KEYS: Record<VerificationStatus, MessageKey> = {
  verified: 'common.verified',
  partial: 'common.partial',
  unverified: 'common.unverified',
};

const STATUS_KEYS: Record<GarageCarStatus, MessageKey> = {
  alive: 'common.alive',
  dead: 'common.eliminated',
  retired: 'common.retired',
};

interface RaceEngineerPanelProps {
  garage: GarageCar[];
  catalog: CatalogCar[];
  events: GameEvent[];
  eventProgress: EventProgress[];
  rules: NuzlockeRules;
  selectedCarId: string;
  selectedEventId: string;
  onSelectCar: (id: string) => void;
  onSelectEvent: (id: string) => void;
  onRecordRace: (params: RecordRaceParams) => { ok: boolean; error?: string; eliminatedCar?: boolean };
}

export function RaceEngineerPanel({
  garage,
  catalog,
  events,
  eventProgress,
  rules,
  selectedCarId,
  selectedEventId,
  onSelectCar,
  onSelectEvent,
  onRecordRace,
}: RaceEngineerPanelProps) {
  const { locale, t } = useI18n();
  const [advisorCarFilter, setAdvisorCarFilter] = useState<string>('ALL');
  const analysisRef = useRef<HTMLElement | null>(null);
  const [analysisFlash, setAnalysisFlash] = useState(false);

  // The detailed analysis lives below the advisor list: selecting a
  // recommendation must visibly open it (scroll + focus + highlight),
  // otherwise the tap looks like it did nothing on mobile.
  const openAnalysis = (carId: string, eventId: string) => {
    onSelectCar(carId);
    onSelectEvent(eventId);
    setAnalysisFlash(true);
    window.setTimeout(() => {
      analysisRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      analysisRef.current?.focus({ preventScroll: true });
    }, 50);
    window.setTimeout(() => setAnalysisFlash(false), 1600);
  };
  const aliveCars = garage.filter((c) => c.status === 'alive');
  const activeCar = garage.find((c) => c.id === selectedCarId) ?? aliveCars[0];
  const activeCatalogCar = activeCar
    ? catalog.find((c) => c.id === activeCar.catalogCarId)
    : undefined;
  const activeEvent = events.find((e) => e.id === selectedEventId) ?? events[0];

  const completedEventIds = useMemo(
    () => new Set(eventProgress.filter((p) => p.completed).map((p) => p.eventId)),
    [eventProgress],
  );

  const recommendations = useMemo(
    () =>
      recommendEventsForGarage({
        garage,
        catalog,
        events,
        completedEventIds,
        targetASpecPoints: rules.minASpecPoints,
        filterCarId: advisorCarFilter === 'ALL' ? undefined : advisorCarFilter,
        locale,
      }),
    [garage, catalog, events, completedEventIds, rules.minASpecPoints, advisorCarFilter, locale],
  );

  const idealRecs = recommendations.filter((r) => r.bucket === 'ideal_100').slice(0, 12);
  const tunableRecs = recommendations.filter((r) => r.bucket === 'tunable_close').slice(0, 8);
  const overpoweredCount = recommendations.filter((r) => r.bucket === 'overpowered').length;

  const upgradeAdvice = useMemo(() => {
    if (!activeCar || !activeCatalogCar || !activeEvent) return null;
    return adviseUpgrades({
      garageCar: activeCar,
      catalogCar: activeCatalogCar,
      event: activeEvent,
      targetASpecPoints: rules.minASpecPoints,
      locale,
    });
  }, [activeCar, activeCatalogCar, activeEvent, rules.minASpecPoints, locale]);

  const analysis = useMemo(() => {
    if (!activeCar || !activeCatalogCar || !activeEvent) return null;
    return analyzeCarForEvent({
      garageCar: activeCar,
      catalogCar: activeCatalogCar,
      event: activeEvent,
      targetASpecPoints: rules.minASpecPoints,
      locale,
    });
  }, [activeCar, activeCatalogCar, activeEvent, rules.minASpecPoints, locale]);

  /** Pill advisor: stima ~X pt, con intervallo probabile se disponibile. */
  const estimatePill = (rec: (typeof recommendations)[number]) => {
    const range = rec.analysis.estimatedASpecRange;
    return (
      <>
        ~{rec.analysis.estimatedASpecPoints} pt
        {range && (
          <>
            {' · '}
            {t('engineer.estimateRange', { min: range.min, max: range.max })}
          </>
        )}
      </>
    );
  };

  return (
    <div>
      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title">
            <Compass size={18} color="var(--md-primary)" />{' '}
            {t('engineer.advisorTitle', { target: rules.minASpecPoints })}
          </h2>
          <span className="pill gold">{t('engineer.recommended', { count: idealRecs.length })}</span>
        </div>

        {aliveCars.length === 0 ? (
          <div className="alert warning">
            {t('engineer.addAliveCar')}
          </div>
        ) : (
          <>
            <div className="form-row">
              <div className="field">
                <label>{t('engineer.filterCar')}</label>
                <select
                  value={advisorCarFilter}
                  onChange={(e) => setAdvisorCarFilter(e.target.value)}
                >
                  <option value="ALL">{t('engineer.allAliveCars', { count: aliveCars.length })}</option>
                  {aliveCars.map((c) => {
                    const cat = catalog.find((x) => x.id === c.catalogCarId);
                    return (
                      <option key={c.id} value={c.id}>
                        {c.nickname ? `${c.nickname} (${cat?.name})` : cat?.name ?? c.catalogCarId}
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>

            {idealRecs.length > 0 ? (
              <div className="grid-2">
                {idealRecs.map((rec) => (
                  <div key={`${rec.garageCar.id}-${rec.event.id}`} className="car-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                      <div>
                        <h3 className="car-title">{rec.event.name}</h3>
                        <div className="muted">
                          {t('engineer.licenseLine', {
                            category: rec.event.category,
                            license:
                              rec.event.licenseRequired === 'None'
                                ? t('common.none')
                                : rec.event.licenseRequired,
                            car: rec.catalogCar.name,
                          })}
                        </div>
                      </div>
                      <span className="pill ok">{estimatePill(rec)}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn"
                        onClick={() => openAnalysis(rec.garageCar.id, rec.event.id)}
                      >
                        {t('engineer.openAnalysis')}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="alert warning">
                {t('engineer.noIdeal', { target: rules.minASpecPoints })}
              </div>
            )}

            {tunableRecs.length > 0 && (
              <div style={{ marginTop: 14 }}>
                <div className="muted" style={{ fontWeight: 700, marginBottom: 8 }}>
                  {t('engineer.tunableTitle')}
                </div>
                <div className="grid-3">
                  {tunableRecs.map((rec) => (
                    <div key={`tune-${rec.garageCar.id}-${rec.event.id}`} className="stat-card">
                      <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{rec.event.name}</div>
                      <div className="muted" style={{ fontSize: '0.76rem' }}>{rec.catalogCar.name}</div>
                      <div style={{ marginTop: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span className="pill warn">{estimatePill(rec)}</span>
                        <button
                          type="button"
                          className="btn"
                          style={{ padding: '4px 8px', fontSize: '0.74rem' }}
                          onClick={() => openAnalysis(rec.garageCar.id, rec.event.id)}
                        >
                          {t('engineer.view')}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {overpoweredCount > 0 && (
              <div className="muted" style={{ marginTop: 10, fontSize: '0.78rem' }}>
                {t('engineer.overpoweredExcluded', { count: overpoweredCount })}
              </div>
            )}
          </>
        )}
      </section>

      <section
        className={`panel analysis-panel${analysisFlash ? ' flash' : ''}`}
        ref={analysisRef}
        tabIndex={-1}
        aria-label={t('engineer.analysisTitle')}
      >
        <div className="panel-header">
          <h2 className="panel-title">
            <Wrench size={18} color="var(--md-primary)" /> {t('engineer.analysisTitle')}
          </h2>
          <span className="tag gold">{t('engineer.targetTag', { target: rules.minASpecPoints })}</span>
        </div>

      {aliveCars.length === 0 ? (
        <div className="alert warning">
          {t('engineer.noAliveCars')}
        </div>
      ) : (
        <>
          <div className="form-row">
            <div className="field">
              <label>{t('engineer.garageCarLabel')}</label>
              <select
                value={activeCar?.id ?? ''}
                onChange={(e) => onSelectCar(e.target.value)}
              >
                {garage.map((c) => {
                  const cat = catalog.find((x) => x.id === c.catalogCarId);
                  return (
                    <option key={c.id} value={c.id}>
                      {c.nickname ? `${c.nickname} (${cat?.name})` : cat?.name ?? c.catalogCarId}
                      {c.status !== 'alive' ? ` [${t(STATUS_KEYS[c.status])}]` : ''}
                    </option>
                  );
                })}
              </select>
            </div>
            <div className="field">
              <label>{t('engineer.eventLabel')}</label>
              <select
                value={activeEvent?.id ?? ''}
                onChange={(e) => onSelectEvent(e.target.value)}
              >
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    [{ev.category}] {ev.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {analysis && activeCar && activeCatalogCar && activeEvent && (
            <>
              <div className="grid-stats">
                <div className="stat-card">
                  <div className="stat-label">{t('engineer.eligibility')}</div>
                  <div className="stat-value" style={{ fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                    {analysis.eligible ? (
                      <>
                        <ShieldCheck size={22} color="#22c55e" /> {t('engineer.eligible')}
                      </>
                    ) : (
                      <>
                        <ShieldAlert size={22} color="#ef4444" /> {t('engineer.notEligible')}
                      </>
                    )}
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">{t('engineer.aspecEstimate')}</div>
                  <div className="stat-value gold">
                    {analysis.estimatedASpecPoints !== null
                      ? `~${analysis.estimatedASpecPoints} pt`
                      : t('common.na')}
                  </div>
                  {analysis.estimatedASpecRange && (
                    <div className="muted">
                      {t('engineer.estimateRange', {
                        min: analysis.estimatedASpecRange.min,
                        max: analysis.estimatedASpecRange.max,
                      })}
                    </div>
                  )}
                  <div className="muted">
                    {t('engineer.confidence', { level: t(CONFIDENCE_KEYS[analysis.confidence]) })}
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">{t('engineer.carPwr')}</div>
                  <div className="stat-value" style={{ fontSize: '1.25rem' }}>
                    {analysis.powerToWeightRatio !== null
                      ? `${analysis.powerToWeightRatio} kg/HP`
                      : t('common.na')}
                  </div>
                  <div className="muted">
                    {t('engineer.frontTiresLine', { tire: getTireLabel(activeCar.frontTire, locale) })}
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">{t('engineer.opponentPwr')}</div>
                  <div className="stat-value" style={{ fontSize: '1.25rem' }}>
                    {analysis.opponentPowerToWeightRatio !== null
                      ? `${analysis.opponentPowerToWeightRatio} kg/HP`
                      : t('common.na')}
                  </div>
                  <div className="muted">
                    {t('engineer.rosterStatus', {
                      status: t(VERIFICATION_KEYS[activeEvent.verificationStatus]),
                    })}
                  </div>
                </div>
              </div>

              <p className="muted" style={{ marginTop: 0, fontSize: '0.8rem' }}>
                {t('engineer.estimateDisclaimer')}
              </p>

              {analysis.issues.length > 0 && (
                <div style={{ marginBottom: 14 }}>
                  <h3 className="panel-title" style={{ fontSize: '0.95rem', marginBottom: 8 }}>
                    <AlertTriangle size={16} color="#f59e0b" /> {t('engineer.issuesTitle')}
                  </h3>
                  {analysis.issues.map((issue) => (
                    <div
                      key={issue.code}
                      className={`alert ${
                        issue.severity === 'error'
                          ? 'error'
                          : issue.severity === 'warning'
                            ? 'warning'
                            : 'info'
                      }`}
                    >
                      {issue.message}
                    </div>
                  ))}
                </div>
              )}

              <div>
                <h3 className="panel-title" style={{ fontSize: '0.95rem', marginBottom: 8 }}>
                  <Lightbulb size={16} color="var(--md-primary)" /> {t('engineer.recommendationsTitle')}
                </h3>
                {analysis.recommendations.map((rec, idx) => (
                  <div key={idx} className="alert info">
                    {rec}
                  </div>
                ))}
              </div>

              {upgradeAdvice && (
                <div style={{ marginTop: 18 }}>
                  <h3 className="panel-title" style={{ fontSize: '0.95rem', marginBottom: 8 }}>
                    <Wrench size={16} color="var(--md-primary)" /> {t('upgrade.title')}
                  </h3>
                  <div
                    className={`alert ${
                      upgradeAdvice.verdict === 'competitive'
                        ? 'success'
                        : upgradeAdvice.verdict === 'not-competitive'
                          ? 'error'
                          : 'warning'
                    }`}
                  >
                    {t(
                      upgradeAdvice.verdict === 'competitive'
                        ? 'upgrade.verdictCompetitive'
                        : upgradeAdvice.verdict === 'borderline'
                          ? 'upgrade.verdictBorderline'
                          : upgradeAdvice.verdict === 'not-competitive'
                            ? 'upgrade.verdictNotCompetitive'
                            : 'upgrade.verdictUnknown',
                    )}
                    {upgradeAdvice.playerKgPerHp !== null &&
                      upgradeAdvice.opponentKgPerHp !== null && (
                        <div>
                          {t('upgrade.paceLine', {
                            player: upgradeAdvice.playerKgPerHp,
                            opponent: upgradeAdvice.opponentKgPerHp,
                          })}
                        </div>
                      )}
                  </div>

                  <div className="muted" style={{ fontWeight: 700, marginBottom: 8 }}>
                    {t('upgrade.planTitle')}
                  </div>
                  <ol className="upgrade-plan">
                    {upgradeAdvice.steps.map((step, idx) => (
                      <li key={step.code} className={step.dropsBelowTarget ? 'below-target' : ''}>
                        <span className="upgrade-step-name">
                          {t(`upgrade.step.${step.code}` as MessageKey)}
                          {step.lapTimeOnly && (
                            <span className="muted"> ({t('upgrade.lapTimeOnly')})</span>
                          )}
                        </span>
                        <span className="upgrade-step-projection">
                          {t('upgrade.projected', {
                            hp: step.projectedHp,
                            kg: step.projectedWeightKg,
                            points: step.projectedASpec ?? t('common.na'),
                          })}
                        </span>
                        {idx === upgradeAdvice.belowTargetFromStep && (
                          <span className="upgrade-warning">
                            {t('upgrade.belowTarget', { target: rules.minASpecPoints })}
                          </span>
                        )}
                      </li>
                    ))}
                  </ol>

                  <div className="muted" style={{ fontWeight: 700, margin: '14px 0 8px' }}>
                    {t('upgrade.setupTitle')}
                  </div>
                  <div className="table-wrap">
                    <table className="setup-table">
                      <tbody>
                        {upgradeAdvice.setup.map((row) => (
                          <tr key={row.code}>
                            <th scope="row">{t(`setup.${row.code}` as MessageKey)}</th>
                            <td>{row.value}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="muted" style={{ fontSize: '0.8rem' }}>
                    {t('upgrade.disclaimer')}
                  </p>
                </div>
              )}

              <div style={{ marginTop: 18 }}>
                <h3 className="panel-title" style={{ fontSize: '0.95rem', marginBottom: 8 }}>
                  {t('record.title')} — {activeEvent.name}
                </h3>
                <RecordRaceForm
                  eventId={activeEvent.id}
                  garage={garage}
                  catalog={catalog}
                  defaultCarId={activeCar.id}
                  onRecordRace={onRecordRace}
                />
              </div>
            </>
          )}
        </>
      )}
      </section>
    </div>
  );
}
