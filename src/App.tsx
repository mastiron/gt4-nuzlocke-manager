import { useEffect, useMemo, useState } from 'react';
import { Home, Award, Car, Flag, Wrench, ScrollText, Settings, Ellipsis, GraduationCap, Scale, ChevronRight } from 'lucide-react';
import { CATALOG_CARS } from './data/cars';
import { GAME_EVENTS } from './data/events';
import { DATASET_META } from './data/meta';
import { db } from './db/schema';
import {
  backupFileName,
  buildBackupPayload,
  exportBackupFile,
  parseAndValidateBackup,
} from './db/backup';
import type { BackupPayload } from './domain/types';
import {
  applyRaceResult,
  canAcquireFromSource,
  canAddAliveCar,
  createGarageCarFromCatalog,
  createInitialStarterLicenses,
  DEFAULT_NUZLOCKE_RULES,
  deleteRaceLog,
  updateRaceLog,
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
  SpecRaceLogEntry,
  StarterLicenseId,
  StarterLicenseProgress,
} from './domain/types';
import { GtModeMap, type AppTab } from './components/GtModeMap';
import { StarterLicensesPanel } from './components/StarterLicensesPanel';
import { GaragePanel } from './components/GaragePanel';
import { EventsPanel } from './components/EventsPanel';
import { RaceEngineerPanel } from './components/RaceEngineerPanel';
import { RaceLogPanel } from './components/RaceLogPanel';
import { SpecRacePanel } from './components/SpecRacePanel';
import { SettingsBackupPanel } from './components/SettingsBackupPanel';
import { Onboarding } from './components/Onboarding';
import { markOnboardingDone, readOnboardingDone } from './domain/onboarding';
import { nextPendingEvent } from './domain/carVisual';
import { useI18n } from './i18n';
import { APP_BUILD_LABEL } from './version';

export function App() {
  const { locale, t } = useI18n();
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [storagePersisted, setStoragePersisted] = useState<boolean | null>(null);
  const [activeTab, setActiveTab] = useState<AppTab>('map');
  const [showTutorial, setShowTutorial] = useState(() => !readOnboardingDone(window.localStorage));

  const [rules, setRules] = useState<NuzlockeRules>(DEFAULT_NUZLOCKE_RULES);
  const [garage, setGarage] = useState<GarageCar[]>([]);
  const [customCatalogCars, setCustomCatalogCars] = useState<CatalogCar[]>([]);
  const [starterLicenses, setStarterLicenses] = useState<StarterLicenseProgress[]>(
    createInitialStarterLicenses(),
  );
  const [eventProgress, setEventProgress] = useState<EventProgress[]>([]);
  const [raceLogs, setRaceLogs] = useState<RaceLogEntry[]>([]);
  const [specLogs, setSpecLogs] = useState<SpecRaceLogEntry[]>([]);

  const allCatalogCars = useMemo(
    () => [...CATALOG_CARS, ...customCatalogCars],
    [customCatalogCars],
  );

  const [engineerCarId, setEngineerCarId] = useState('');
  const [engineerEventId, setEngineerEventId] = useState(GAME_EVENTS[0]?.id ?? '');

  // Caricamento iniziale da IndexedDB (Dexie v2).
  // Se IndexedDB fallisce (quota, browser in incognito, DB corrotto) l'app
  // deve dirlo e offrire un retry, non restare su "Caricamento..." per sempre.
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        // Chiedi al browser di non sfrattare i dati locali (best effort:
        // su alcuni browser serve l'installazione come PWA per ottenerlo).
        if (navigator.storage?.persist) {
          try {
            const persisted = await navigator.storage.persist();
            if (active) setStoragePersisted(persisted);
          } catch {
            if (active) setStoragePersisted(false);
          }
        }

        const [storedRules, storedGarage, storedCustomCatalog, storedLicenses, storedProgress, storedLogs, storedSpecLogs] =
          await Promise.all([
            db.rules.get('active'),
            db.garageCars.toArray(),
            db.customCatalogCars.toArray(),
            db.starterLicenses.toArray(),
            db.eventProgress.toArray(),
            db.raceLogs.orderBy('timestamp').reverse().toArray(),
            db.specRaceLogs.orderBy('timestamp').reverse().toArray(),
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
        setSpecLogs(storedSpecLogs);
        await db.meta.bulkPut([
          { key: 'schemaVersion', value: DATASET_META.schemaVersion },
          { key: 'datasetVersion', value: DATASET_META.datasetVersion },
        ]);
        if (!active) return;
        setLoadError(null);
        setLoaded(true);
      } catch (err) {
        if (!active) return;
        setLoadError(
          err instanceof Error
            ? err.message
            : t('app.unknownDbError'),
        );
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [loadAttempt]);

  /**
   * Scrittura Dexie con gestione errori: niente fire-and-forget silenzioso.
   * Lo stato React è già aggiornato in modo ottimistico; se il salvataggio
   * fallisce l'utente deve saperlo subito, per esportare un backup.
   */
  function persist(write: Promise<unknown>, label: string) {
    write.catch((err: unknown) => {
      console.error(`Salvataggio fallito (${label})`, err);
      setSaveError(
        t('app.saveFailed', {
          label,
          error: err instanceof Error ? err.message : String(err),
        }),
      );
    });
  }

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
    persist(db.rules.put({ id: 'active', ...next }), t('persist.rules'));
  }

  function handleAddCustomCatalogCar(car: CatalogCar) {
    setCustomCatalogCars((prev) => [...prev, car]);
    persist(db.customCatalogCars.put(car), t('persist.customCar'));
  }

  function handleAddCar(params: {
    catalogCarId: string;
    source: CarAcquisitionSource;
    sourceDetail?: string;
    nickname?: string;
  }): { ok: boolean; error?: string; created?: GarageCar } {
    const sourceCheck = canAcquireFromSource(params.source, rules, locale);
    if (!sourceCheck.allowed) return { ok: false, error: sourceCheck.reason };

    const limitCheck = canAddAliveCar(garage, rules, locale);
    if (!limitCheck.allowed) return { ok: false, error: limitCheck.reason };

    const catalogCar = allCatalogCars.find((c) => c.id === params.catalogCarId);
    if (!catalogCar) return { ok: false, error: t('app.carNotFound') };

    const newCar = createGarageCarFromCatalog(catalogCar, params.source, {
      nickname: params.nickname,
      sourceDetail: params.sourceDetail,
    });

    setGarage((prev) => [...prev, newCar]);
    persist(db.garageCars.put(newCar), t('persist.newGarageCar'));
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
      sourceDetail: t('app.starterSourceDetail', {
        license: params.licenseId,
        medal: t(`common.${params.medal}` as const),
      }),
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
    persist(db.starterLicenses.bulkPut(nextLicenses), t('persist.starterLicenses'));
    return { ok: true };
  }

  function handleUpdateCar(updated: GarageCar) {
    setGarage((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    persist(db.garageCars.put(updated), t('persist.carUpdate'));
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
      persist(
        db.garageCars.put({ ...target, status: 'dead', eliminatedAt: now, eliminationReason: reason }),
        t('persist.carElimination'),
      );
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
      persist(
        db.garageCars.put({ ...target, status: 'retired', eliminatedAt: now, eliminationReason: reason }),
        t('persist.carRetirement'),
      );
    }
  }

  function handleToggleEventCompleted(eventId: string) {
    const existing = eventProgress.find((p) => p.eventId === eventId);
    const now = new Date().toISOString();
    const updated: EventProgress = existing
      ? {
          ...existing,
          completed: !existing.completed,
          manualCompleted: !existing.completed,
          completedAt: !existing.completed ? now : undefined,
        }
      : {
          // Segnare completato a mano non deve inventare posizione/tentativi:
          // quelli li registra solo il log gare.
          eventId,
          completed: true,
          manualCompleted: true,
          attempts: 0,
          completedAt: now,
        };

    setEventProgress((prev) =>
      existing ? prev.map((p) => (p.eventId === eventId ? updated : p)) : [...prev, updated],
    );
    persist(db.eventProgress.put(updated), t('persist.eventProgress'));
  }

  function handleRecordRace(params: {
    eventId: string;
    garageCarId: string;
    position?: number;
    aspecPoints?: number;
    dnf: boolean;
    markEventCompleted: boolean;
    notes?: string;
  }): { ok: boolean; error?: string; eliminatedCar?: boolean } {
    const ev = GAME_EVENTS.find((e) => e.id === params.eventId);
    const gCar = garage.find((c) => c.id === params.garageCarId);
    const catCar = gCar ? allCatalogCars.find((c) => c.id === gCar.catalogCarId) : undefined;
    if (!ev || !gCar || !catCar) return { ok: false, error: t('app.invalidEventOrCar') };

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
        locale,
      });

      setGarage(result.garage);
      setEventProgress(result.eventProgress);
      setRaceLogs(result.raceLogs);

      persist(
        Promise.all([
          db.garageCars.bulkPut(result.garage),
          db.eventProgress.bulkPut(result.eventProgress),
          db.raceLogs.put(result.logEntry),
        ]),
        t('persist.raceRecord'),
      );

      return { ok: true, eliminatedCar: result.eliminatedCar };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : t('app.unknownError') };
    }
  }

  function handleDeleteRaceLog(logId: string) {
    const result = deleteRaceLog({ garage, eventProgress, raceLogs, logId });
    setGarage(result.garage);
    setEventProgress(result.eventProgress);
    setRaceLogs(result.raceLogs);
    persist(
      Promise.all([
        db.garageCars.bulkPut(result.garage),
        db.eventProgress.bulkPut(result.eventProgress),
        db.raceLogs.delete(logId),
      ]),
      t('persist.raceRecord'),
    );
  }

  function handleUpdateRaceLog(logId: string, position?: number, aspecPoints?: number) {
    const result = updateRaceLog({ eventProgress, raceLogs, logId, position, aspecPoints, rules, locale });
    setEventProgress(result.eventProgress);
    setRaceLogs(result.raceLogs);
    const updated = result.raceLogs.find((l) => l.id === logId);
    persist(
      Promise.all([
        db.eventProgress.bulkPut(result.eventProgress),
        ...(updated ? [db.raceLogs.put(updated)] : []),
      ]),
      t('persist.raceRecord'),
    );
  }

  function handleRecordSpecRace(entry: SpecRaceLogEntry) {
    setSpecLogs((prev) => [entry, ...prev]);
    persist(db.specRaceLogs.put(entry), t('persist.raceRecord'));
  }

  function handleDeleteSpecLog(logId: string) {
    setSpecLogs((prev) => prev.filter((l) => l.id !== logId));
    persist(db.specRaceLogs.delete(logId), t('persist.raceRecord'));
  }

  function currentBackupPayload(): BackupPayload {
    return buildBackupPayload({
      rules,
      garageCars: garage,
      customCatalogCars,
      starterLicenses,
      eventProgress,
      raceLogs,
      specRaceLogs: specLogs,
    });
  }

  async function handleExportBackup(): Promise<{ ok: boolean; error?: string; message?: string }> {
    try {
      const result = await exportBackupFile(currentBackupPayload(), undefined, locale);
      if (result.method === 'native-share-cancelled') {
        return { ok: false, error: t('app.exportCancelled') };
      }
      return {
        ok: true,
        message:
          result.method === 'native-share'
            ? t('app.exportReady', { fileName: result.fileName })
            : t('app.exportDownloaded', { fileName: result.fileName }),
      };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : t('app.exportFailed'),
      };
    }
  }

  /**
   * Import già confermato dall'utente in UI (riepilogo mostrato nel pannello).
   * Ordine di sicurezza:
   * 1. rivalida il payload (difesa in profondità);
   * 2. esporta un backup automatico dello stato corrente: se l'export
   *    fallisce o viene annullato, l'import NON parte;
   * 3. sostituisce i dati in una transazione Dexie;
   * 4. aggiorna lo stato React solo dopo il commit riuscito.
   */
  async function handleImportBackup(
    payload: BackupPayload,
    options?: { exportSafetyBackup?: boolean },
  ): Promise<{ ok: boolean; error?: string }> {
    const revalidated = parseAndValidateBackup(JSON.stringify(payload), locale);
    if (!revalidated.ok) return revalidated;
    const validPayload = revalidated.payload;
    const importedCustomCatalog = validPayload.customCatalogCars ?? [];

    // Safety export is opt-in only: by default import goes straight
    // ahead after the summary confirmation, with no extra export.
    if (options?.exportSafetyBackup) {
    try {
      const safety = await exportBackupFile(
        currentBackupPayload(),
        backupFileName('gt4-spec-ii-nuzlocke-backup-pre-import'),
        locale,
      );
      if (safety.method === 'native-share-cancelled') {
        return {
          ok: false,
          error: t('app.importCancelledSafety'),
        };
      }
    } catch (err) {
      return {
        ok: false,
        error: t('app.importCancelledSafetyFailed', {
          error: err instanceof Error ? err.message : String(err),
        }),
      };
    }
    }

    try {
      await db.transaction(
        'rw',
        [db.rules, db.garageCars, db.customCatalogCars, db.starterLicenses, db.eventProgress, db.raceLogs, db.specRaceLogs],
        async () => {
          await db.rules.put({ id: 'active', ...validPayload.rules });
          await db.garageCars.clear();
          await db.garageCars.bulkPut(validPayload.garageCars);
          await db.customCatalogCars.clear();
          await db.customCatalogCars.bulkPut(importedCustomCatalog);
          await db.starterLicenses.clear();
          await db.starterLicenses.bulkPut(validPayload.starterLicenses);
          await db.eventProgress.clear();
          await db.eventProgress.bulkPut(validPayload.eventProgress);
          await db.raceLogs.clear();
          await db.raceLogs.bulkPut(validPayload.raceLogs);
          await db.specRaceLogs.clear();
          await db.specRaceLogs.bulkPut(validPayload.specRaceLogs ?? []);
        },
      );
    } catch (err) {
      return {
        ok: false,
        error: t('app.importFailed', {
          error: err instanceof Error ? err.message : String(err),
        }),
      };
    }

    // Stato React aggiornato solo dopo il commit della transazione.
    setRules(validPayload.rules);
    setGarage(validPayload.garageCars);
    setCustomCatalogCars(importedCustomCatalog);
    setStarterLicenses(validPayload.starterLicenses);
    setEventProgress(validPayload.eventProgress);
    setRaceLogs(validPayload.raceLogs);
    setSpecLogs(validPayload.specRaceLogs ?? []);
    return { ok: true };
  }

  /**
   * Reset già confermato dall'utente in UI. includeCustomCatalog è una scelta
   * esplicita mostrata nel pannello (default: sì, reset completo).
   * Stato React aggiornato solo dopo il commit.
   */
  async function handleResetRun(options: {
    includeCustomCatalog: boolean;
  }): Promise<{ ok: boolean; error?: string }> {
    const initLicenses = createInitialStarterLicenses();
    try {
      await db.transaction(
        'rw',
        [db.rules, db.garageCars, db.customCatalogCars, db.starterLicenses, db.eventProgress, db.raceLogs, db.specRaceLogs],
        async () => {
          await db.rules.put({ id: 'active', ...DEFAULT_NUZLOCKE_RULES });
          await db.garageCars.clear();
          if (options.includeCustomCatalog) {
            await db.customCatalogCars.clear();
          }
          await db.starterLicenses.clear();
          await db.starterLicenses.bulkPut(initLicenses);
          await db.eventProgress.clear();
          await db.raceLogs.clear();
          await db.specRaceLogs.clear();
        },
      );
    } catch (err) {
      return {
        ok: false,
        error: t('app.resetFailed', {
          error: err instanceof Error ? err.message : String(err),
        }),
      };
    }

    setRules(DEFAULT_NUZLOCKE_RULES);
    setGarage([]);
    if (options.includeCustomCatalog) {
      setCustomCatalogCars([]);
    }
    setStarterLicenses(initLicenses);
    setEventProgress([]);
    setRaceLogs([]);
    setSpecLogs([]);
    return { ok: true };
  }

  // Five destinations only: Advice, Log, Backup and Tutorial live
  // inside "More", so bottom-bar labels never overlap on a phone.
  const navItems: Array<{ id: AppTab; label: string; icon: React.ReactNode }> = [
    { id: 'map', label: t('nav.map'), icon: <Home size={22} /> },
    { id: 'garage', label: t('nav.garage'), icon: <Car size={22} /> },
    { id: 'events', label: t('nav.events'), icon: <Flag size={22} /> },
    { id: 'licenses', label: t('nav.licenses'), icon: <Award size={22} /> },
    { id: 'more', label: t('nav.more'), icon: <Ellipsis size={22} /> },
  ];
  const navActive = (id: AppTab) =>
    id === 'more'
      ? ['more', 'engineer', 'spec', 'log', 'settings'].includes(activeTab)
      : activeTab === id;

  return (
    <div className="app-shell">
      <header className="gt-header">
        <div className="gt-header-inner">
          <div className="brand">
            <div className="brand-mark" aria-hidden="true">
              <svg width="28" height="28" viewBox="0 0 48 48" fill="none">
                <polygon points="38,10 25,22 17,31 23,26" fill="#e53935" />
                <circle cx="24" cy="24" r="3.2" fill="#e53935" />
                <circle cx="24" cy="24" r="1.3" fill="#000000" />
              </svg>
            </div>
            <div>
              <h1 className="brand-title">Spec II Nuzlocke Manager</h1>
              <p className="brand-sub">{t('app.brandSub')}</p>
            </div>
          </div>
          <div className="header-pills">
            <span className="pill gold">
              {t('app.alivePill', { alive: stats.aliveCars, max: rules.maxAliveCars })}
            </span>
            <span className="pill">
              {t('app.licensesPill', { done: stats.starterLicensesDone, total: stats.starterLicensesTotal })}
            </span>
            <span className="pill ok">{stats.completionPercent}%</span>
          </div>
        </div>
      </header>

      <nav className="gt-nav" aria-label={t('app.mainNav')}>
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`nav-btn ${navActive(item.id) ? 'active' : ''}`}
            aria-current={navActive(item.id) ? 'page' : undefined}
            onClick={() => setActiveTab(item.id)}
          >
            {item.icon} {item.label}
          </button>
        ))}
      </nav>

      <main className="gt-main">
        {saveError && (
          <div className="alert error" role="alert" style={{ marginBottom: 12 }}>
            {saveError}{' '}
            <button type="button" className="btn" onClick={() => setSaveError(null)}>
              {t('app.understood')}
            </button>
          </div>
        )}
        {!loaded && loadError ? (
          <section className="panel">
            <div className="alert error" role="alert">
              {t('app.loadError', { error: loadError })}
            </div>
            <p className="muted">
              {t('app.loadErrorHelp')}
            </p>
            <button
              type="button"
              className="btn primary"
              onClick={() => {
                setLoadError(null);
                setLoadAttempt((n) => n + 1);
              }}
            >
              {t('app.retryLoad')}
            </button>
          </section>
        ) : !loaded ? (
          <section className="panel">{t('app.loading')}</section>
        ) : (
          <>
            {activeTab === 'map' && (
              <GtModeMap
                stats={stats}
                maxAliveCars={rules.maxAliveCars}
                garage={garage}
                catalog={allCatalogCars}
                nextEvent={nextPendingEvent(
                  GAME_EVENTS,
                  new Set(eventProgress.filter((p) => p.completed).map((p) => p.eventId)),
                )}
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
                garage={garage}
                catalog={allCatalogCars}
                onRecordRace={handleRecordRace}
                onSendToEngineer={(evId) => {
                  setEngineerEventId(evId);
                  setActiveTab('engineer');
                }}
              />
            )}
            {activeTab === 'more' && (
              <section className="panel">
                <div className="panel-header">
                  <h2 className="panel-title">{t('more.title')}</h2>
                </div>
                <div className="more-menu">
                  {([
                    { id: 'engineer' as AppTab, icon: <Wrench size={22} />, title: t('nav.engineer'), desc: t('more.engineerDesc') },
                    { id: 'spec' as AppTab, icon: <Scale size={22} />, title: t('nav.spec'), desc: t('more.specDesc') },
                    { id: 'log' as AppTab, icon: <ScrollText size={22} />, title: t('nav.log'), desc: t('more.logDesc') },
                    { id: 'settings' as AppTab, icon: <Settings size={22} />, title: t('nav.settings'), desc: t('more.settingsDesc') },
                  ]).map((item) => (
                    <button key={item.id} type="button" className="more-item" onClick={() => setActiveTab(item.id)}>
                      <span className="more-item-icon">{item.icon}</span>
                      <span className="more-item-text">
                        <span className="more-item-title">{item.title}</span>
                        <span className="more-item-desc">{item.desc}</span>
                      </span>
                      <ChevronRight size={20} className="more-item-chevron" />
                    </button>
                  ))}
                  <button type="button" className="more-item" onClick={() => setShowTutorial(true)}>
                    <span className="more-item-icon"><GraduationCap size={22} /></span>
                    <span className="more-item-text">
                      <span className="more-item-title">{t('more.tutorial')}</span>
                      <span className="more-item-desc">{t('more.tutorialDesc')}</span>
                    </span>
                    <ChevronRight size={20} className="more-item-chevron" />
                  </button>
                </div>
              </section>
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
                onRecordRace={handleRecordRace}
              />
            )}
            {activeTab === 'spec' && (
              <SpecRacePanel
                garage={garage}
                catalog={allCatalogCars}
                events={GAME_EVENTS}
                specLogs={specLogs}
                onRecordSpecRace={handleRecordSpecRace}
                onDeleteSpecLog={handleDeleteSpecLog}
              />
            )}
            {activeTab === 'log' && (
              <RaceLogPanel
                garage={garage}
                catalog={allCatalogCars}
                events={GAME_EVENTS}
                raceLogs={raceLogs}
                onRecordRace={handleRecordRace}
                onDeleteRaceLog={handleDeleteRaceLog}
                onUpdateRaceLog={handleUpdateRaceLog}
              />
            )}
            {activeTab === 'settings' && (
              <SettingsBackupPanel
                rules={rules}
                customCatalogCount={customCatalogCars.length}
                storagePersisted={storagePersisted}
                onUpdateRules={persistRules}
                onExportBackup={handleExportBackup}
                onImportBackup={handleImportBackup}
                onResetRun={handleResetRun}
                onOpenTutorial={() => setShowTutorial(true)}
              />
            )}
          </>
        )}
      </main>

      {showTutorial && loaded && (
        <Onboarding
          onClose={() => {
            markOnboardingDone(window.localStorage);
            setShowTutorial(false);
          }}
        />
      )}

      <footer className="footer-note">
        {APP_BUILD_LABEL} · {t('app.footer', { version: DATASET_META.datasetVersion })}
      </footer>
    </div>
  );
}
export default App;
