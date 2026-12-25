import { useMemo, useState } from 'react';
import { Wrench, ShieldCheck, ShieldAlert, AlertTriangle, Lightbulb, Compass } from 'lucide-react';
import {
  analyzeCarForEvent,
  getTireLabel,
  recommendEventsForGarage,
} from '../domain/raceEngineer';
import type {
  CatalogCar,
  EventProgress,
  GameEvent,
  GarageCar,
  NuzlockeRules,
} from '../domain/types';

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
}: RaceEngineerPanelProps) {
  const [advisorCarFilter, setAdvisorCarFilter] = useState<string>('ALL');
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
      }),
    [garage, catalog, events, completedEventIds, rules.minASpecPoints, advisorCarFilter],
  );

  const idealRecs = recommendations.filter((r) => r.bucket === 'ideal_100').slice(0, 12);
  const tunableRecs = recommendations.filter((r) => r.bucket === 'tunable_close').slice(0, 8);
  const overpoweredCount = recommendations.filter((r) => r.bucket === 'overpowered').length;

  const analysis = useMemo(() => {
    if (!activeCar || !activeCatalogCar || !activeEvent) return null;
    return analyzeCarForEvent({
      garageCar: activeCar,
      catalogCar: activeCatalogCar,
      event: activeEvent,
      targetASpecPoints: rules.minASpecPoints,
    });
  }, [activeCar, activeCatalogCar, activeEvent, rules.minASpecPoints]);

  return (
    <div>
      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title">
            <Compass size={18} color="#f6c75e" /> Consigliere Gare (dove fare &gt;= {rules.minASpecPoints} pt A-Spec)
          </h2>
          <span className="pill gold">{idealRecs.length} consigliate</span>
        </div>

        {aliveCars.length === 0 ? (
          <div className="alert warning">
            Aggiungi almeno un&apos;auto viva nel garage per ricevere consigli sulle gare da affrontare.
          </div>
        ) : (
          <>
            <div className="form-row">
              <div className="field">
                <label>Filtra per auto viva</label>
                <select
                  value={advisorCarFilter}
                  onChange={(e) => setAdvisorCarFilter(e.target.value)}
                >
                  <option value="ALL">Tutte le auto vive ({aliveCars.length})</option>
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
                          {rec.event.category} · Patente {rec.event.licenseRequired} · {rec.catalogCar.name}
                        </div>
                      </div>
                      <span className="pill ok">~{rec.analysis.estimatedASpecPoints} pt</span>
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn"
                        onClick={() => {
                          onSelectCar(rec.garageCar.id);
                          onSelectEvent(rec.event.id);
                        }}
                      >
                        Apri analisi dettagliata
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="alert warning">
                Nessuna gara pendente raggiunge subito {rules.minASpecPoints} punti con il setup attuale (puoi provare gomme anteriori più dure o abbassare il downforce).
              </div>
            )}

            {tunableRecs.length > 0 && (
              <div style={{ marginTop: 14 }}>
                <div className="muted" style={{ fontWeight: 700, marginBottom: 8 }}>
                  Vicine alla soglia (raggiungibili con gomme più dure / meno carico):
                </div>
                <div className="grid-3">
                  {tunableRecs.map((rec) => (
                    <div key={`tune-${rec.garageCar.id}-${rec.event.id}`} className="stat-card">
                      <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{rec.event.name}</div>
                      <div className="muted" style={{ fontSize: '0.76rem' }}>{rec.catalogCar.name}</div>
                      <div style={{ marginTop: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span className="pill warn">~{rec.analysis.estimatedASpecPoints} pt</span>
                        <button
                          type="button"
                          className="btn"
                          style={{ padding: '4px 8px', fontSize: '0.74rem' }}
                          onClick={() => {
                            onSelectCar(rec.garageCar.id);
                            onSelectEvent(rec.event.id);
                          }}
                        >
                          Vedi
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {overpoweredCount > 0 && (
              <div className="muted" style={{ marginTop: 10, fontSize: '0.78rem' }}>
                Escluse automaticamente {overpoweredCount} combinazioni troppo facili (sotto soglia, es. auto troppo potente per la gara).
              </div>
            )}
          </>
        )}
      </section>

      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title">
            <Wrench size={18} color="#f6c75e" /> Analisi Puntuale Auto vs Evento
          </h2>
          <span className="tag gold">Target: {rules.minASpecPoints} pt A-Spec</span>
        </div>

      {aliveCars.length === 0 ? (
        <div className="alert warning">
          Non ci sono auto vive nel garage. Aggiungi prima una vettura dalle Patenti Starter o dal Garage.
        </div>
      ) : (
        <>
          <div className="form-row">
            <div className="field">
              <label>Auto del Garage</label>
              <select
                value={activeCar?.id ?? ''}
                onChange={(e) => onSelectCar(e.target.value)}
              >
                {garage.map((c) => {
                  const cat = catalog.find((x) => x.id === c.catalogCarId);
                  return (
                    <option key={c.id} value={c.id}>
                      {c.nickname ? `${c.nickname} (${cat?.name})` : cat?.name ?? c.catalogCarId}
                      {c.status !== 'alive' ? ` [${c.status.toUpperCase()}]` : ''}
                    </option>
                  );
                })}
              </select>
            </div>
            <div className="field">
              <label>Evento da analizzare</label>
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
                  <div className="stat-label">Idoneità Regolamento</div>
                  <div className="stat-value" style={{ fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                    {analysis.eligible ? (
                      <>
                        <ShieldCheck size={22} color="#22c55e" /> Ammessa
                      </>
                    ) : (
                      <>
                        <ShieldAlert size={22} color="#ef4444" /> Non ammessa
                      </>
                    )}
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Stima A-Spec</div>
                  <div className="stat-value gold">
                    {analysis.estimatedASpecPoints !== null ? `${analysis.estimatedASpecPoints} pt` : 'N/D'}
                  </div>
                  <div className="muted">Confidenza: {analysis.confidence}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Peso / Potenza Auto</div>
                  <div className="stat-value" style={{ fontSize: '1.25rem' }}>
                    {analysis.powerToWeightRatio !== null ? `${analysis.powerToWeightRatio} kg/HP` : 'N/D'}
                  </div>
                  <div className="muted">Gomme Ant: {getTireLabel(activeCar.frontTire)}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Peso / Potenza Avversari</div>
                  <div className="stat-value" style={{ fontSize: '1.25rem' }}>
                    {analysis.opponentPowerToWeightRatio !== null
                      ? `${analysis.opponentPowerToWeightRatio} kg/HP`
                      : 'N/D'}
                  </div>
                  <div className="muted">Stato roster: {activeEvent.verificationStatus}</div>
                </div>
              </div>

              {analysis.issues.length > 0 && (
                <div style={{ marginBottom: 14 }}>
                  <h3 className="panel-title" style={{ fontSize: '0.95rem', marginBottom: 8 }}>
                    <AlertTriangle size={16} color="#f59e0b" /> Esiti Verifica &amp; Avvisi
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
                  <Lightbulb size={16} color="#f6c75e" /> Raccomandazioni Race Engineer
                </h3>
                {analysis.recommendations.map((rec, idx) => (
                  <div key={idx} className="alert info">
                    {rec}
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}
      </section>
    </div>
  );
}
