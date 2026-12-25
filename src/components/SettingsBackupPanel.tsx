import { useRef, useState } from 'react';
import { Settings, Download, Upload, RotateCcw, Database } from 'lucide-react';
import { DATASET_META } from '../data/meta';
import type { NuzlockeRules } from '../domain/types';

interface SettingsBackupPanelProps {
  rules: NuzlockeRules;
  onUpdateRules: (next: NuzlockeRules) => void;
  onExportBackup: () => void;
  onImportBackup: (jsonText: string) => Promise<{ ok: boolean; error?: string }>;
  onResetRun: () => Promise<void>;
}

export function SettingsBackupPanel({
  rules,
  onUpdateRules,
  onExportBackup,
  onImportBackup,
  onResetRun,
}: SettingsBackupPanelProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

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

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn primary" onClick={onExportBackup}>
            <Download size={16} /> Esporta Backup JSON
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => fileRef.current?.click()}
          >
            <Upload size={16} /> Importa Backup JSON
          </button>
          <button
            type="button"
            className="btn danger"
            onClick={async () => {
              await onResetRun();
              setStatus({ type: 'success', text: 'Salvataggio azzerato.' });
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
              if (!file) return;
              const text = await file.text();
              const res = await onImportBackup(text);
              if (res.ok) {
                setStatus({ type: 'success', text: 'Backup importato e salvato in IndexedDB.' });
              } else {
                setStatus({ type: 'error', text: res.error ?? 'Errore durante l’importazione.' });
              }
              e.target.value = '';
            }}
          />
        </div>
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
