import { useEffect, useMemo, useState } from 'react';
import { MapPin, Award, Car, Flag, Wrench, ScrollText, Settings } from 'lucide-react';
import { CATALOG_CARS } from './data/cars';
import { GAME_EVENTS } from './data/events';
import { DATASET_META } from './data/meta';
import { db } from './db/schema';
import { buildBackupPayload, downloadBackupFile, parseAndValidateBackup } from './db/backup';
import {
  applyRaceResult,
  canAcquireFromSource,
  canAddAliveCar,
  createGarageCarFromCatalog,
  createInitialStarterLicenses,
  DEFAULT_NUZLOCKE_RULES,
} from './domain/nuzlockeRules';
import { computeRunStats } from './domain/stats';
import type {
  CarAcquisitionSource,
  CatalogCar,
  EventProgress,
  GarageCar,
  MedalTier,
  NuzlockeRules,
  RaceLogEntry,
  StarterLicenseId,
  StarterLicenseProgress,
} from './domain/types';
import { GtModeMap, type AppTab } from './components/GtModeMap';
import { StarterLicensesPanel } from './components/StarterLicensesPanel';
import { GaragePanel } from './components/GaragePanel';
import { EventsPanel } from './components/EventsPanel';
import { RaceEngineerPanel } from './components/RaceEngineerPanel';
import { RaceLogPanel } from './components/RaceLogPanel';
import { SettingsBackupPanel } from './components/SettingsBackupPanel';

export function App() {
  const [loaded, setLoaded] = useState(false);
  const [activeTab, setActiveTab] = useState<AppTab>('map');

  const [rules, setRules] = useState<NuzlockeRules>(DEFAULT_NUZLOCKE_RULES);
  const [garage, setGarage] = useState<GarageCar[]>([]);
  const [customCatalogCars, setCustomCatalogCars] = useState<CatalogCar[]>([]);
  const [starterLicenses, setStarterLicenses] = useState<StarterLicenseProgress[]>(
    createInitialStarterLicenses(),
  );
  const [eventProgress, setEventProgress] = useState<EventProgress[]>([]);
  const [raceLogs, setRaceLogs] = useState<RaceLogEntry[]>([]);

  const allCatalogCars = useMemo(
    () => [...CATALOG_CARS, ...customCatalogCars],
    [customCatalogCars],
  );

  const [engineerCarId, setEngineerCarId] = useState('');
  const [engineerEventId, setEngineerEventId] = useState(GAME_EVENTS[0]?.id ?? '');

  // Caricamento iniziale da IndexedDB (Dexie v2)
  useEffect(() => {
    let active = true;
    async function load() {
      const [storedRules, storedGarage, storedCustomCatalog, storedLicenses, storedProgress, storedLogs] =
        await Promise.all([
          db.rules.get('active'),
          db.garageCars.toArray(),
          db.customCatalogCars.toArray(),
          db.starterLicenses.toArray(),
          db.eventProgress.toArray(),
          db.raceLogs.orderBy('timestamp').reverse().toArray(),
        ]);

      if (!active) return;

      if (storedRules) {
        const { id: _ignored, ...rest } = storedRules;
        setRules(rest);
      } else {
        await db.rules.put({ id: 'active', ...DEFAULT_NUZLOCKE_RULES });
      }

      setGarage(storedGarage);
      setCustomCatalogCars(storedCustomCatalog);

      if (storedLicenses.length > 0) {
        setStarterLicenses(storedLicenses);
      } else {
        const initLicenses = createInitialStarterLicenses();
        await db.starterLicenses.bulkPut(initLicenses);
        setStarterLicenses(initLicenses);
      }

      setEventProgress(storedProgress);
      setRaceLogs(storedLogs);
      await db.meta.bulkPut([
        { key: 'schemaVersion', value: DATASET_META.schemaVersion },
        { key: 'datasetVersion', value: DATASET_META.datasetVersion },
      ]);
      setLoaded(true);
    }

    load();
    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(
    () =>
      computeRunStats({
        garage,
        starterLicenses,
        events: GAME_EVENTS,
        eventProgress,
        raceLogs,
      }),
    [garage, starterLicenses, eventProgress, raceLogs],
  );

  function persistRules(next: NuzlockeRules) {
    setRules(next);
    void db.rules.put({ id: 'active', ...next });
  }

  function handleAddCustomCatalogCar(car: CatalogCar) {
    setCustomCatalogCars((prev) => [...prev, car]);
    void db.customCatalogCars.put(car);
  }

  function handleAddCar(params: {
    catalogCarId: string;
    source: CarAcquisitionSource;
    sourceDetail?: string;
    nickname?: string;
  }): { ok: boolean; error?: string; created?: GarageCar } {
    const sourceCheck = canAcquireFromSource(params.source, rules);
    if (!sourceCheck.allowed) return { ok: false, error: sourceCheck.reason };

    const limitCheck = canAddAliveCar(garage, rules);
    if (!limitCheck.allowed) return { ok: false, error: limitCheck.reason };

    const catalogCar = allCatalogCars.find((c) => c.id === params.catalogCarId);
    if (!catalogCar) return { ok: false, error: 'Vettura non trovata nel catalogo.' };

    const newCar = createGarageCarFromCatalog(catalogCar, params.source, {
      nickname: params.nickname,
      sourceDetail: params.sourceDetail,
    });

    setGarage((prev) => [...prev, newCar]);
    void db.garageCars.put(newCar);
    return { ok: true, created: newCar };
  }

  function handleAssignStarter(params: {
    licenseId: StarterLicenseId;
    medal: MedalTier;
    catalogCarId: string;
    nickname?: string;
  }): { ok: boolean; error?: string } {
    const res = handleAddCar({
      catalogCarId: params.catalogCarId,
      source: `starter_${params.licenseId}` as CarAcquisitionSource,
      sourceDetail: `Patente ${params.licenseId} (${params.medal})`,
      nickname: params.nickname,
    });
    if (!res.ok || !res.created) return { ok: false, error: res.error };

    const now = new Date().toISOString();
    const nextLicenses = starterLicenses.map((l) =>
      l.licenseId === params.licenseId
        ? {
            ...l,
            medal: params.medal,
            assignedGarageCarId: res.created!.id,
            completedAt: now,
          }
        : l,
    );
    setStarterLicenses(nextLicenses);
    void db.starterLicenses.bulkPut(nextLicenses);
    return { ok: true };
  }

  function handleUpdateCar(updated: GarageCar) {
    setGarage((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    void db.garageCars.put(updated);
  }

  function handleEliminateCar(carId: string, reason: string) {
    const now = new Date().toISOString();
    setGarage((prev) =>
      prev.map((c) =>
        c.id === carId ? { ...c, status: 'dead', eliminatedAt: now, eliminationReason: reason } : c,
      ),
    );
    const target = garage.find((c) => c.id === carId);
    if (target) {
      void db.garageCars.put({ ...target, status: 'dead', eliminatedAt: now, eliminationReason: reason });
    }
  }

  function handleRetireCar(carId: string, reason: string) {
    const now = new Date().toISOString();
    setGarage((prev) =>
      prev.map((c) =>
        c.id === carId ? { ...c, status: 'retired', eliminatedAt: now, eliminationReason: reason } : c,
      ),
    );
    const target = garage.find((c) => c.id === carId);
    if (target) {
      void db.garageCars.put({ ...target, status: 'retired', eliminatedAt: now, eliminationReason: reason });
    }
  }

  function handleToggleEventCompleted(eventId: string) {
    const existing = eventProgress.find((p) => p.eventId === eventId);
    const now = new Date().toISOString();
    const updated: EventProgress = existing
      ? {
          ...existing,
          completed: !existing.completed,
          completedAt: !existing.completed ? now : undefined,
        }
      : {
          eventId,
          completed: true,
          attempts: 1,
          bestPosition: 1,
          completedAt: now,
        };

    setEventProgress((prev) =>
      existing ? prev.map((p) => (p.eventId === eventId ? updated : p)) : [...prev, updated],
    );
    void db.eventProgress.put(updated);
  }

  function handleRecordRace(params: {
    eventId: string;
    garageCarId: string;
    position: number;
    aspecPoints: number;
    dnf: boolean;
    markEventCompleted: boolean;
    notes?: string;
  }): { ok: boolean; error?: string; eliminatedCar?: boolean } {
    const ev = GAME_EVENTS.find((e) => e.id === params.eventId);
    const gCar = garage.find((c) => c.id === params.garageCarId);
    const catCar = gCar ? allCatalogCars.find((c) => c.id === gCar.catalogCarId) : undefined;
    if (!ev || !gCar || !catCar) return { ok: false, error: 'Evento o auto non validi.' };

    try {
      const result = applyRaceResult({
        garage,
        eventProgress,
        raceLogs,
        event: ev,
        garageCarId: params.garageCarId,
        catalogCarName: catCar.name,
        position: params.position,
        aspecPoints: params.aspecPoints,
        dnf: params.dnf,
        markEventCompleted: params.markEventCompleted,
        notes: params.notes,
        rules,
      });

      setGarage(result.garage);
      setEventProgress(result.eventProgress);
      setRaceLogs(result.raceLogs);

      void Promise.all([
        db.garageCars.bulkPut(result.garage),
        db.eventProgress.bulkPut(result.eventProgress),
        db.raceLogs.put(result.logEntry),
      ]);

      return { ok: true, eliminatedCar: result.eliminatedCar };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Errore sconosciuto.' };
    }
  }

  function handleExportBackup() {
    const payload = buildBackupPayload({
      rules,
      garageCars: garage,
      customCatalogCars,
      starterLicenses,
      eventProgress,
      raceLogs,
    });
    downloadBackupFile(payload);
  }

  async function handleImportBackup(rawJson: string): Promise<{ ok: boolean; error?: string }> {
    const parsed = parseAndValidateBackup(rawJson);
    if (!parsed.ok) return parsed;

    const { payload } = parsed;
    const importedCustomCatalog = payload.customCatalogCars ?? [];
    setRules(payload.rules);
    setGarage(payload.garageCars);
    setCustomCatalogCars(importedCustomCatalog);
    setStarterLicenses(payload.starterLicenses);
    setEventProgress(payload.eventProgress);
    setRaceLogs(payload.raceLogs);

    await db.transaction(
      'rw',
      [db.rules, db.garageCars, db.customCatalogCars, db.starterLicenses, db.eventProgress, db.raceLogs],
      async () => {
        await db.rules.put({ id: 'active', ...payload.rules });
        await db.garageCars.clear();
        await db.garageCars.bulkPut(payload.garageCars);
        await db.customCatalogCars.clear();
        await db.customCatalogCars.bulkPut(importedCustomCatalog);
        await db.starterLicenses.clear();
        await db.starterLicenses.bulkPut(payload.starterLicenses);
        await db.eventProgress.clear();
        await db.eventProgress.bulkPut(payload.eventProgress);
        await db.raceLogs.clear();
        await db.raceLogs.bulkPut(payload.raceLogs);
      },
    );
    return { ok: true };
  }

  async function handleResetRun() {
    const initLicenses = createInitialStarterLicenses();
    setRules(DEFAULT_NUZLOCKE_RULES);
    setGarage([]);
    setStarterLicenses(initLicenses);
    setEventProgress([]);
    setRaceLogs([]);

    await db.transaction(
      'rw',
      [db.rules, db.garageCars, db.starterLicenses, db.eventProgress, db.raceLogs],
      async () => {
        await db.rules.put({ id: 'active', ...DEFAULT_NUZLOCKE_RULES });
        await db.garageCars.clear();
        await db.starterLicenses.clear();
        await db.starterLicenses.bulkPut(initLicenses);
        await db.eventProgress.clear();
        await db.raceLogs.clear();
      },
    );
  }

  const navItems: Array<{ id: AppTab; label: string; icon: React.ReactNode }> = [
    { id: 'map', label: 'GT Mode', icon: <MapPin size={15} /> },
    { id: 'licenses', label: 'Patenti', icon: <Award size={15} /> },
    { id: 'garage', label: 'Garage', icon: <Car size={15} /> },
    { id: 'events', label: 'Eventi', icon: <Flag size={15} /> },
    { id: 'engineer', label: 'Race Engineer', icon: <Wrench size={15} /> },
    { id: 'log', label: 'Registro', icon: <ScrollText size={15} /> },
    { id: 'settings', label: 'Regole & Backup', icon: <Settings size={15} /> },
  ];

  return (
    <div className="app-shell">
      <header className="gt-header">
        <div className="gt-header-inner">
          <div className="brand">
            <div className="brand-mark">GT4</div>
            <div>
              <h1 className="brand-title">Spec II Nuzlocke Manager</h1>
              <p className="brand-sub">v1.10 · Randomizer · Offline-first PWA</p>
            </div>
          </div>
          <div className="header-pills">
            <span className="pill gold">
              {stats.aliveCars}/{rules.maxAliveCars} Vive
            </span>
            <span className="pill">
              Patenti {stats.starterLicensesDone}/{stats.starterLicensesTotal}
            </span>
            <span className="pill ok">{stats.completionPercent}%</span>
          </div>
        </div>
      </header>

      <nav className="gt-nav" aria-label="Navigazione principale">
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`nav-btn ${activeTab === item.id ? 'active' : ''}`}
            onClick={() => setActiveTab(item.id)}
          >
            {item.icon} {item.label}
          </button>
        ))}
      </nav>

      <main className="gt-main">
        {!loaded ? (
          <section className="panel">Caricamento database locale IndexedDB...</section>
        ) : (
          <>
            {activeTab === 'map' && (
              <GtModeMap
                stats={stats}
                maxAliveCars={rules.maxAliveCars}
                onNavigate={setActiveTab}
              />
            )}
            {activeTab === 'licenses' && (
              <StarterLicensesPanel
                catalog={allCatalogCars}
                garage={garage}
                starterLicenses={starterLicenses}
                onAssignStarter={handleAssignStarter}
                onAddCustomCatalogCar={handleAddCustomCatalogCar}
              />
            )}
            {activeTab === 'garage' && (
              <GaragePanel
                catalog={allCatalogCars}
                garage={garage}
                rules={rules}
                onAddCar={handleAddCar}
                onUpdateCar={handleUpdateCar}
                onEliminateCar={handleEliminateCar}
                onRetireCar={handleRetireCar}
                onAddCustomCatalogCar={handleAddCustomCatalogCar}
              />
            )}
            {activeTab === 'events' && (
              <EventsPanel
                events={GAME_EVENTS}
                eventProgress={eventProgress}
                onToggleCompleted={handleToggleEventCompleted}
                onSendToEngineer={(evId) => {
                  setEngineerEventId(evId);
                  setActiveTab('engineer');
                }}
              />
            )}
            {activeTab === 'engineer' && (
              <RaceEngineerPanel
                garage={garage}
                catalog={allCatalogCars}
                events={GAME_EVENTS}
                eventProgress={eventProgress}
                rules={rules}
                selectedCarId={engineerCarId}
                selectedEventId={engineerEventId}
                onSelectCar={setEngineerCarId}
                onSelectEvent={setEngineerEventId}
              />
            )}
            {activeTab === 'log' && (
              <RaceLogPanel
                garage={garage}
                catalog={allCatalogCars}
                events={GAME_EVENTS}
                raceLogs={raceLogs}
                onRecordRace={handleRecordRace}
              />
            )}
            {activeTab === 'settings' && (
              <SettingsBackupPanel
                rules={rules}
                onUpdateRules={persistRules}
                onExportBackup={handleExportBackup}
                onImportBackup={handleImportBackup}
                onResetRun={handleResetRun}
              />
            )}
          </>
        )}
      </main>

      <footer className="footer-note">
        GT4 Spec II v1.10 Nuzlocke Manager · Dataset v{DATASET_META.datasetVersion} · Salvataggio locale persistente (IndexedDB) + Backup JSON
      </footer>
    </div>
  );
}
export default App;
