import { useRef, useState } from 'react';
import { Settings, Download, Upload, RotateCcw, Database, TriangleAlert } from 'lucide-react';
import { DATASET_META } from '../data/meta';
import { parseAndValidateBackup, summarizeBackup } from '../db/backup';
import type { BackupPayload, NuzlockeRules } from '../domain/types';

interface SettingsBackupPanelProps {
  rules: NuzlockeRules;
  customCatalogCount: number;
  storagePersisted: boolean | null;
  onUpdateRules: (next: NuzlockeRules) => void;
  onExportBackup: () => Promise<{ ok: boolean; error?: string; message?: string }>;
  onImportBackup: (payload: BackupPayload) => Promise<{ ok: boolean; error?: string }>;
  onResetRun: (options: { includeCustomCatalog: boolean }) => Promise<{
    ok: boolean;
    error?: string;
  }>;
}

type Status = { type: 'success' | 'error'; text: string } | null;

export function SettingsBackupPanel({
  rules,
  customCatalogCount,
  storagePersisted,
  onUpdateRules,
  onExportBackup,
  onImportBackup,
  onResetRun,
}: SettingsBackupPanelProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [status, setStatus] = useState<Status>(null);
  const [busy, setBusy] = useState(false);
  // Backup letto e validato, in attesa di conferma esplicita prima di sovrascrivere.
  const [pendingImport, setPendingImport] = useState<BackupPayload | null>(null);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [resetCustomCatalog, setResetCustomCatalog] = useState(true);

  async function handleExport() {
    setBusy(true);
    try {
      const res = await onExportBackup();
      setStatus(
        res.ok
          ? { type: 'success', text: res.message ?? 'Backup esportato.' }
          : { type: 'error', text: res.error ?? 'Export non riuscito.' },
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleFileSelected(file: File) {
    const text = await file.text();
    const parsed = parseAndValidateBackup(text);
    if (!parsed.ok) {
      setPendingImport(null);
      setStatus({ type: 'error', text: `Backup non importato: ${parsed.error}` });
      return;
    }
    // Niente import immediato: prima il riepilogo e la conferma.
    setStatus(null);
    setConfirmingReset(false);
    setPendingImport(parsed.payload);
  }

  async function confirmImport() {
    if (!pendingImport) return;
    setBusy(true);
    try {
      const res = await onImportBackup(pendingImport);
      if (res.ok) {
        setPendingImport(null);
        setStatus({
          type: 'success',
          text: 'Backup importato. Il backup di sicurezza dello stato precedente è stato esportato prima della sostituzione.',
        });
      } else {
        setStatus({ type: 'error', text: res.error ?? 'Errore durante l’importazione.' });
      }
    } finally {
      setBusy(false);
    }
  }

  async function confirmReset() {
    setBusy(true);
    try {
      const res = await onResetRun({ includeCustomCatalog: resetCustomCatalog });
      if (res.ok) {
        setConfirmingReset(false);
        setStatus({
          type: 'success',
          text: resetCustomCatalog
            ? 'Run azzerata, incluse le auto custom del catalogo.'
            : 'Run azzerata. Le auto custom del catalogo sono state mantenute.',
        });
      } else {
        setStatus({ type: 'error', text: res.error ?? 'Reset non riuscito.' });
      }
    } finally {
      setBusy(false);
    }
  }

  const pendingSummary = pendingImport ? summarizeBackup(pendingImport) : null;

  return (
    <div>
      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title">
            <Settings size={18} color="#f6c75e" /> Regole Nuzlocke Attive
          </h2>
        </div>

        <div className="form-row">
          <div className="field">
            <label>Massimo auto vive in garage</label>
            <input
              type="number"
              min={1}
              max={20}
              value={rules.maxAliveCars}
              onChange={(e) =>
                onUpdateRules({ ...rules, maxAliveCars: Math.max(1, Number(e.target.value) || 6) })
              }
            />
          </div>
          <div className="field">
            <label>Soglia obiettivo punti A-Spec</label>
            <input
              type="number"
              min={1}
              max={200}
              value={rules.minASpecPoints}
              onChange={(e) =>
                onUpdateRules({ ...rules, minASpecPoints: Math.max(1, Number(e.target.value) || 100) })
              }
            />
          </div>
        </div>

        <div className="grid-2" style={{ marginTop: 8 }}>
          <label className="checkbox-inline">
            <input
              type="checkbox"
              checked={rules.eliminateOnLoss}
              onChange={(e) => onUpdateRules({ ...rules, eliminateOnLoss: e.target.checked })}
            />
            Elimina l&apos;auto in caso di sconfitta o DNF
          </label>
          <label className="checkbox-inline">
            <input
              type="checkbox"
              checked={rules.eliminateOnBelowMinASpec}
              onChange={(e) =>
                onUpdateRules({ ...rules, eliminateOnBelowMinASpec: e.target.checked })
              }
            />
            Elimina l&apos;auto se vince sotto la soglia A-Spec
          </label>
          <label className="checkbox-inline">
            <input
              type="checkbox"
              checked={rules.allowFreeDealership}
              onChange={(e) => onUpdateRules({ ...rules, allowFreeDealership: e.target.checked })}
            />
            Consenti acquisti liberi da concessionario / usate
          </label>
          <label className="checkbox-inline">
            <input
              type="checkbox"
              checked={rules.onePrizePerEvent}
              onChange={(e) => onUpdateRules({ ...rules, onePrizePerEvent: e.target.checked })}
            />
            Un solo premio Randomizer per evento
          </label>
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title">
            <Download size={18} color="#f6c75e" /> Backup &amp; Ripristino (JSON versionato)
          </h2>
        </div>

        {status && <div className={`alert ${status.type}`}>{status.text}</div>}

        <p className="muted" style={{ marginTop: 0 }}>
          Archiviazione locale persistente:{' '}
          {storagePersisted === null
            ? 'non verificata su questo browser'
            : storagePersisted
              ? 'attiva (il browser non dovrebbe sfrattare i dati)'
              : 'non concessa dal browser: esporta backup JSON regolarmente'}
          .
        </p>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn primary" disabled={busy} onClick={handleExport}>
            <Download size={16} /> Esporta Backup JSON
          </button>
          <button
            type="button"
            className="btn"
            disabled={busy}
            onClick={() => fileRef.current?.click()}
          >
            <Upload size={16} /> Importa Backup JSON
          </button>
          <button
            type="button"
            className="btn danger"
            disabled={busy}
            onClick={() => {
              setPendingImport(null);
              setStatus(null);
              setResetCustomCatalog(true);
              setConfirmingReset(true);
            }}
          >
            <RotateCcw size={16} /> Reset Run
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            style={{ display: 'none' }}
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (!file) return;
              await handleFileSelected(file);
            }}
          />
        </div>

        {pendingImport && pendingSummary && (
          <div className="alert error" role="alertdialog" aria-label="Conferma importazione backup" style={{ marginTop: 14 }}>
            <p style={{ marginTop: 0 }}>
              <TriangleAlert size={16} /> <strong>Confermi l’importazione?</strong> I dati attuali
              (garage, patenti, eventi, registro, regole) verranno <strong>sostituiti</strong> da
              quelli del file. Prima della sostituzione verrà esportato automaticamente un backup
              di sicurezza dello stato attuale: se l’export non riesce, l’import viene annullato.
            </p>
            <ul style={{ margin: '0 0 12px', paddingLeft: 18 }}>
              <li>
                Esportato il: {new Date(pendingSummary.exportedAt).toLocaleString('it-IT')} ·
                schema v{pendingSummary.schemaVersion} · dataset {pendingSummary.datasetVersion}
              </li>
              <li>Auto in garage: {pendingSummary.counts.garageCars}</li>
              <li>Auto custom nel catalogo: {pendingSummary.counts.customCatalogCars}</li>
              <li>Patenti starter: {pendingSummary.counts.starterLicenses}</li>
              <li>Progressi eventi: {pendingSummary.counts.eventProgress}</li>
              <li>Gare registrate: {pendingSummary.counts.raceLogs}</li>
            </ul>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button type="button" className="btn danger" disabled={busy} onClick={confirmImport}>
                Sì, importa e sovrascrivi
              </button>
              <button
                type="button"
                className="btn"
                disabled={busy}
                onClick={() => setPendingImport(null)}
              >
                Annulla
              </button>
            </div>
          </div>
        )}

        {confirmingReset && (
          <div className="alert error" role="alertdialog" aria-label="Conferma reset run" style={{ marginTop: 14 }}>
            <p style={{ marginTop: 0 }}>
              <TriangleAlert size={16} /> <strong>Confermi il reset della run?</strong> Garage,
              patenti, progressi eventi e registro gare verranno azzerati e le regole torneranno
              ai valori predefiniti. L’operazione non è annullabile: se non l’hai già fatto,
              esporta prima un backup.
            </p>
            <label className="checkbox-inline" style={{ display: 'block', marginBottom: 12 }}>
              <input
                type="checkbox"
                checked={resetCustomCatalog}
                onChange={(e) => setResetCustomCatalog(e.target.checked)}
              />{' '}
              Elimina anche le auto custom del catalogo ({customCatalogCount} presenti)
            </label>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button type="button" className="btn" disabled={busy} onClick={handleExport}>
                <Download size={16} /> Esporta backup prima
              </button>
              <button type="button" className="btn danger" disabled={busy} onClick={confirmReset}>
                Sì, azzera la run
              </button>
              <button
                type="button"
                className="btn"
                disabled={busy}
                onClick={() => setConfirmingReset(false)}
              >
                Annulla
              </button>
            </div>
          </div>
        )}
      </section>

      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title">
            <Database size={18} color="#f6c75e" /> Metadata &amp; Fonti Dataset
          </h2>
          <span className="tag gold">v{DATASET_META.datasetVersion}</span>
        </div>
        <p className="muted" style={{ marginTop: 0 }}>{DATASET_META.disclaimer}</p>
        <ul style={{ margin: 0, paddingLeft: 18, color: '#cbd5e1', fontSize: '0.84rem' }}>
          {DATASET_META.sources.map((s) => (
            <li key={s.url} style={{ marginBottom: 6 }}>
              <strong>{s.name}</strong> — {s.note}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
