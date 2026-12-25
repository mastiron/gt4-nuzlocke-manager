# GT4 Spec II Nuzlocke Manager — Architettura Tecnica

## 1. Obiettivo e Target
Applicazione **offline-first Progressive Web App (PWA)** installabile su **Android, Windows e macOS** per gestire una Nuzlocke Challenge completa su **Gran Turismo 4 Spec II v1.10** con **Randomizer**.

> **Nota sui dati**: Nessun dato di gioco mancante viene inventato. Ogni record di catalogo (auto, evento, campionato, roster avversari) include un campo `verificationStatus`:
> - `verified`: confermato da fonti pubbliche ufficiali Spec II / GT4 (es. theadmiester.co.uk changelog v1.10, GT4 Spec II docs).
> - `partial`: struttura/nome evento o auto confermati, ma alcuni parametri (es. roster completo avversari o CV esatti dopo bilanciamento Spec II) vanno ancora verificati su SpecDB.
> - `unverified`: placeholder o dato stimato da confermare dall'utente o da export `GTSpecDB.Sqlite`.

## 2. Stack Tecnologico
- **Frontend**: React 19 + TypeScript 5 + Vite 6
- **Routing / State**: Stato reattivo client-side con `useState`/`useMemo` in `App.tsx`, sincronizzato con database persistente; tab di navigazione interne (nessun router)
- **Internazionalizzazione**: dizionari EN/IT tipizzati in `src/i18n/` senza dipendenze; rilevamento lingua dispositivo (`navigator.languages`, valido anche nella WebView Capacitor), fallback inglese, override manuale persistito in `localStorage`; messaggi di dominio/backup localizzati via parametro `locale`
- **Database Persistente**: **IndexedDB** tramite **Dexie.js** (con schema versionato `db.version(n)` e migrazioni automatiche)
- **Offline & Installabilità**: `vite-plugin-pwa` (Service Worker, Web App Manifest, cache asset statici e DB iniziale)
- **Stile UI**: CSS modulare / custom design system ispirato a **Gran Turismo 4 GT Mode** (palette grigio-blu metallico, oro/ambra GT, badge patenti B/A/IB/IA/S, header compatto, layout responsive mobile-first)
- **Testing**: **Vitest** (unit test su regole Nuzlocke, vincoli garage, starter patenti, Race Engineer, backup/restore, integrità dataset e i18n)
- **Icone**: `lucide-react`

## 3. Struttura del Progetto
```text
gt4-nuzlocke-manager/
├── ARCHITECTURE.md
├── public/
│   ├── assets/
│   │   └── gt4-mode-map.png        # (Da inserire dall'utente: immagine originale mappa GT4)
│   └── icons/                      # Icone PWA (192x192, 512x512)
├── src/
│   ├── data/
│   │   ├── cars.ts                 # Catalogo auto GT4 Spec II v1.10 (con verificationStatus)
│   │   ├── events.ts               # Eventi, campionati, endurance, missioni per il 100%
│   │   ├── licenses.ts             # Patenti B, A, IB, IA, S + 4 starter bronzo
│   │   └── meta.ts                 # Versione dataset e fonti citate
│   ├── i18n/
│   │   ├── messages.ts             # Dizionari EN/IT tipizzati + detectLocale
│   │   ├── index.tsx               # LanguageProvider / useI18n
│   │   └── dataNotes.ts            # Traduzioni note dataset (eventi, patenti, fonti)
│   ├── db/
│   │   ├── schema.ts               # Schema Dexie versionato (v2)
│   │   └── backup.ts               # Esportazione/Importazione JSON versionata con validazione
│   ├── domain/
│   │   ├── types.ts                # Tipi TypeScript core
│   │   ├── nuzlockeRules.ts        # Regole configurabili, validazione garage (max 6 vive), morte/ritiro
│   │   ├── raceEngineer.ts         # Analisi compatibilità, elaborazioni, roster avversari e 100 A-Spec
│   │   └── stats.ts                # Statistiche, % completamento 100%, riepilogo campionati
│   ├── components/
│   │   ├── GtModeMap.tsx           # Mappa GT4 Mode con immagine originale + hotspot navigazione
│   │   ├── GaragePanel.tsx         # Gestione garage (max 6 vive) + selezione da catalogo + tuning
│   │   ├── StarterLicenses.tsx     # Patenti starter B, A, IB, IA (bronzo) con assegnazione auto Randomizer
│   │   ├── EventsPanel.tsx         # Eventi e campionati per il 100% con filtri e stato completamento
│   │   ├── RaceEngineerPanel.tsx   # Analisi auto vs evento/avversari e stima 100 punti A-Spec
│   │   ├── RaceLogPanel.tsx        # Registro gare, campionati, eliminazioni
│   │   └── SettingsBackupPanel.tsx # Regole Nuzlocke, backup/restore JSON, gestione dataset
│   ├── App.tsx
│   ├── main.tsx
│   └── styles/gt4.css
└── tests/
    ├── nuzlockeRules.test.ts
    ├── raceEngineer.test.ts
    ├── backup.test.ts
    └── datasetIntegrity.test.ts
```

## 4. Schema Database Persistente (Dexie v2)
- `meta`: chiave-valore (`schemaVersion`, `datasetVersion`, `activeSaveId`, `createdAt`, `updatedAt`).
- `rules`: configurazione attiva delle regole Nuzlocke (`maxAliveCars: 6`, `requireStarterLicenses: ['B','A','IB','IA']`, `eliminateOnLoss: true`, `minASpecPoints: 100`, `allowFreeDealership: false`, `onePrizePerEvent: true`).
- `garageCars`: auto possedute dal giocatore (`id`, `catalogCarId`, `nickname`, `source`, `sourceDetail`, `status: 'alive' | 'dead' | 'retired'`, `acquiredAt`, `eliminatedAt`, `eliminationReason`, `upgrades`, `currentHp`, `currentWeightKg`, `frontTire`, `rearTire`, `downforceLevel`, `notes`).
- `customCatalogCars` (v2): auto aggiunte dall'utente al catalogo locale (`verificationStatus: 'unverified'`).
- `starterLicenses`: stato delle 4 patenti starter (`licenseId: 'B' | 'A' | 'IB' | 'IA'`, `medal: 'none' | 'bronze' | 'silver' | 'gold'`, `assignedGarageCarId`, `completedAt`).
- `eventProgress`: stato di completamento per ogni evento/campionato (`eventId`, `completed`, `bestPosition`, `bestASpecPoints`, `attempts`, `prizeClaimedCarId`, `completedAt`).
- `raceLogs`: registro cronologico delle gare (`id`, `timestamp`, `eventId`, `championshipName`, `garageCarId`, `position`, `aspecPoints`, `isChampionship`, `outcome: 'win' | 'loss' | 'dnf'`, `causedElimination`, `notes`).

## 5. Fonti dei Dati
1. **Gran Turismo 4 Spec II v1.10 Changelog ufficiale** (`https://theadmiester.co.uk/specii/`): nuove auto v1.10 (Mitsubishi Eclipse Spyder GTS '03, Mitsubishi Eclipse GT '06, Toyota Celica 2000GT-R '86, Toyota Celica GT-R 4WS '91), progressione sblocco eventi, fix concept/Suzuki GSX-R/4, AWD swap.
2. **GT4 Modding Hub & GTSpecDB** (`https://github.com/Nenkai/GTSpecDB`): struttura dati `SpecDB` (per eventuale import futuro di export SQLite/CSV/JSON completi estratti direttamente dalla ISO dell'utente).
3. **Wiki / guide pubbliche GT4** (StrategyWiki / GT Fandom / GTPlanet): struttura eventi GT Mode, categorie, formule empiriche punti A-Spec (rapporto peso/potenza, gomme anteriori, carico aerodinamico, nitro escluso dal calcolo).

## 6. Regole Nuzlocke (Preset Standard Configurabile)
1. **Starter**: 4 patenti **B, A, IB, IA** completate almeno al **Bronzo**, con assegnazione delle 4 auto premio Randomizer selezionate dal catalogo (nessun inserimento manuale obbligatorio).
2. **Garage massimo 6 auto vive**: non è possibile attivare/aggiungere una 7ª auto con stato `alive` senza prima eliminarne o ritirarne una.
3. **Eliminazione**: in caso di sconfitta (posizione > 1) o DNF, l'auto viene marcata `dead` e spostata nel cimitero del garage con motivazione ed evento nel registro.
4. **Obiettivo 100 punti A-Spec**: il Race Engineer segnala se una gara è compatibile e stima il margine per i 100 punti A-Spec (basandosi su potenza, peso, gomme anteriori, trazione e avversari).
5. **Un solo premio per evento** (Randomizer): tracciato per evitare riscatti duplicati.
6. **Completamento 100%**: tracciamento di tutte le categorie eventi (Beginner, Professional, Extreme, European, American, Japanese, Special Condition, Endurance, Driving Missions, Manufacturer/One-Make flaggabili).

## 7. Piano di Sviluppo e Test
1. Setup progetto Vite + React + TypeScript + PWA + Dexie + Vitest.
2. Dataset iniziale veritiero con stati `verified`/`partial`/`unverified` e funzione di import futuro di export CSV/JSON `GTSpecDB`.
3. Logica dominio (`nuzlockeRules`, `raceEngineer`, `stats`, `backup`).
4. Componenti UI in stile GT4 GT Mode con slot pronto per `gt4-mode-map.png`.
5. Test automatici completi (`vitest run`) + build di produzione (`vite build`) verificati end-to-end.

## 8. Modello di stima punti A-Spec (Race Engineer)

GT4 non ha un rating "PP": i punti di difficoltà sono i punti A-Spec (1–200 a gara, ~60 con auto pari agli avversari, ~100 se leggermente svantaggiata). La formula del gioco non è pubblica; `estimateASpecScore` in `src/domain/raceEngineer.ts` è un modello empirico calibrato su osservazioni della community (GTPlanet): potenza e peso come fattori separati (il peso non entra solo tramite il rapporto peso/potenza), gomme anteriori come fattore dominante tra gli pneumatici, somma del downforce ala penalizzante; nitro, sospensioni e cambio non influenzano i punti. La coppia motore non è modellata (dato assente nel dataset) e lo schieramento avversario è una media tipica non verificata: per questo l'analisi espone sempre intervallo probabile e livello di confidenza, e la UI dichiara la natura stimata. I valori CV/peso mancanti restano `null` e disabilitano la stima invece di essere inventati.
