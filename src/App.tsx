import { useEffect, useMemo, useState } from 'react';
import { MapPin, Award, Car, Flag, Wrench, ScrollText, Settings } from 'lucide-react';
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
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [storagePersisted, setStoragePersisted] = useState<boolean | null>(null);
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
        if (!active) return;
        setLoadError(null);
        setLoaded(true);
      } catch (err) {
        if (!active) return;
        setLoadError(
          err instanceof Error
            ? err.message
            : 'Errore sconosciuto durante l’apertura del database locale.',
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
        `Salvataggio locale non riuscito (${label}): ${
          err instanceof Error ? err.message : String(err)
        }. Esporta subito un backup JSON da "Regole & Backup" per non perdere i dati.`,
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
    persist(db.rules.put({ id: 'active', ...next }), 'regole');
  }

  function handleAddCustomCatalogCar(car: CatalogCar) {
    setCustomCatalogCars((prev) => [...prev, car]);
    persist(db.customCatalogCars.put(car), 'auto custom catalogo');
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
    persist(db.garageCars.put(newCar), 'nuova auto in garage');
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
    persist(db.starterLicenses.bulkPut(nextLicenses), 'patenti starter');
    return { ok: true };
  }

  function handleUpdateCar(updated: GarageCar) {
    setGarage((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    persist(db.garageCars.put(updated), 'aggiornamento auto');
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
        'eliminazione auto',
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
        'ritiro auto',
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
    persist(db.eventProgress.put(updated), 'progresso evento');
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

      persist(
        Promise.all([
          db.garageCars.bulkPut(result.garage),
          db.eventProgress.bulkPut(result.eventProgress),
          db.raceLogs.put(result.logEntry),
        ]),
        'registrazione gara',
      );

      return { ok: true, eliminatedCar: result.eliminatedCar };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Errore sconosciuto.' };
    }
  }

  function currentBackupPayload(): BackupPayload {
    return buildBackupPayload({
      rules,
      garageCars: garage,
      customCatalogCars,
      starterLicenses,
      eventProgress,
      raceLogs,
    });
  }

  async function handleExportBackup(): Promise<{ ok: boolean; error?: string; message?: string }> {
    try {
      const result = await exportBackupFile(currentBackupPayload());
      if (result.method === 'native-share-cancelled') {
        return { ok: false, error: 'Export annullato: il backup non è stato salvato.' };
      }
      return {
        ok: true,
        message:
          result.method === 'native-share'
            ? `Backup pronto da salvare/condividere (${result.fileName}).`
            : `Backup scaricato (${result.fileName}).`,
      };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Export del backup non riuscito.',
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
  ): Promise<{ ok: boolean; error?: string }> {
    const revalidated = parseAndValidateBackup(JSON.stringify(payload));
    if (!revalidated.ok) return revalidated;
    const validPayload = revalidated.payload;
    const importedCustomCatalog = validPayload.customCatalogCars ?? [];

    try {
      const safety = await exportBackupFile(
        currentBackupPayload(),
        backupFileName('gt4-spec-ii-nuzlocke-backup-pre-import'),
      );
      if (safety.method === 'native-share-cancelled') {
        return {
          ok: false,
          error:
            'Import annullato: il backup di sicurezza dello stato attuale non è stato salvato.',
        };
      }
    } catch (err) {
      return {
        ok: false,
        error: `Import annullato, backup di sicurezza non riuscito: ${
          err instanceof Error ? err.message : String(err)
        }`,
      };
    }

    try {
      await db.transaction(
        'rw',
        [db.rules, db.garageCars, db.customCatalogCars, db.starterLicenses, db.eventProgress, db.raceLogs],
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
        },
      );
    } catch (err) {
      return {
        ok: false,
        error: `Import non riuscito, dati precedenti intatti: ${
          err instanceof Error ? err.message : String(err)
        }`,
      };
    }

    // Stato React aggiornato solo dopo il commit della transazione.
    setRules(validPayload.rules);
    setGarage(validPayload.garageCars);
    setCustomCatalogCars(importedCustomCatalog);
    setStarterLicenses(validPayload.starterLicenses);
    setEventProgress(validPayload.eventProgress);
    setRaceLogs(validPayload.raceLogs);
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
        [db.rules, db.garageCars, db.customCatalogCars, db.starterLicenses, db.eventProgress, db.raceLogs],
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
        },
      );
    } catch (err) {
      return {
        ok: false,
        error: `Reset non riuscito, dati intatti: ${
          err instanceof Error ? err.message : String(err)
        }`,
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
    return { ok: true };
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
        {saveError && (
          <div className="alert error" role="alert" style={{ marginBottom: 12 }}>
            {saveError}{' '}
            <button type="button" className="btn" onClick={() => setSaveError(null)}>
              Ho capito
            </button>
          </div>
        )}
        {!loaded && loadError ? (
          <section className="panel">
            <div className="alert error" role="alert">
              Impossibile aprire il database locale (IndexedDB): {loadError}
            </div>
            <p className="muted">
              I tuoi dati non sono stati toccati. Cause comuni: navigazione in incognito, spazio
              esaurito o permessi del browser. Riprova; se l&apos;errore resta, esporta un backup
              appena l&apos;app si riapre.
            </p>
            <button
              type="button"
              className="btn primary"
              onClick={() => {
                setLoadError(null);
                setLoadAttempt((n) => n + 1);
              }}
            >
              Riprova a caricare
            </button>
          </section>
        ) : !loaded ? (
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
                customCatalogCount={customCatalogCars.length}
                storagePersisted={storagePersisted}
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
