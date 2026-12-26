import { useRef, useState } from 'react';
import { Settings, Download, Upload, RotateCcw, Database, TriangleAlert, Languages } from 'lucide-react';
import { DATASET_META } from '../data/meta';
import { parseAndValidateBackup, summarizeBackup } from '../db/backup';
import { intlLocale, useI18n, type LanguagePreference } from '../i18n';
import {
  DATASET_DISCLAIMER,
  DATASET_SOURCE_NAMES_EN,
  DATASET_SOURCE_NOTES_EN,
} from '../i18n/dataNotes';
import type { BackupPayload, NuzlockeRules } from '../domain/types';
import { APP_BUILD_LABEL } from '../version';

interface SettingsBackupPanelProps {
  rules: NuzlockeRules;
  customCatalogCount: number;
  storagePersisted: boolean | null;
  onUpdateRules: (next: NuzlockeRules) => void;
  onExportBackup: () => Promise<{ ok: boolean; error?: string; message?: string }>;
  onImportBackup: (payload: BackupPayload, options?: { exportSafetyBackup?: boolean }) => Promise<{ ok: boolean; error?: string }>;
  onResetRun: (options: { includeCustomCatalog: boolean }) => Promise<{
    ok: boolean;
    error?: string;
  }>;
  onOpenTutorial?: () => void;
}

type Status = { type: 'success' | 'error'; text: string } | null;

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

export function SettingsBackupPanel({
  rules,
  customCatalogCount,
  storagePersisted,
  onUpdateRules,
  onExportBackup,
  onImportBackup,
  onResetRun,
  onOpenTutorial,
}: SettingsBackupPanelProps) {
  const { locale, preference, setPreference, t } = useI18n();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [status, setStatus] = useState<Status>(null);
  const [busy, setBusy] = useState(false);
  // Backup letto e validato, in attesa di conferma esplicita prima di sovrascrivere.
  const [pendingImport, setPendingImport] = useState<BackupPayload | null>(null);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [resetCustomCatalog, setResetCustomCatalog] = useState(true);
  // Safety export before import is opt-in only (default off).
  const [exportSafetyBackup, setExportSafetyBackup] = useState(false);

  async function handleExport() {
    setBusy(true);
    try {
      const res = await onExportBackup();
      setStatus(
        res.ok
          ? { type: 'success', text: res.message ?? t('settings.exported') }
          : { type: 'error', text: res.error ?? t('settings.exportFailed') },
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleFileSelected(file: File) {
    const text = await file.text();
    const parsed = parseAndValidateBackup(text, locale);
    if (!parsed.ok) {
      setPendingImport(null);
      setStatus({ type: 'error', text: t('settings.importRejected', { error: parsed.error }) });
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
      const res = await onImportBackup(pendingImport, { exportSafetyBackup });
      if (res.ok) {
        setPendingImport(null);
        setStatus({
          type: 'success',
          text: t('settings.importDone'),
        });
      } else {
        setStatus({ type: 'error', text: res.error ?? t('settings.importError') });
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
            ? t('settings.resetDoneWithCatalog')
            : t('settings.resetDoneKeepCatalog'),
        });
      } else {
        setStatus({ type: 'error', text: res.error ?? t('settings.resetFailed') });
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
            <Languages size={18} color="var(--md-primary)" /> {t('settings.languageTitle')}
          </h2>
        </div>

        <div className="form-row">
          <div className="field">
            <label>{t('settings.languageLabel')}</label>
            <select
              value={preference}
              onChange={(e) => setPreference(e.target.value as LanguagePreference)}
            >
              <option value="auto">{t('settings.languageAuto')}</option>
              <option value="en">{t('settings.languageEn')}</option>
              <option value="it">{t('settings.languageIt')}</option>
            </select>
          </div>
        </div>
        <p className="muted" style={{ marginBottom: 0 }}>
          {t('settings.languageHelp')}
        </p>
      </section>

      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title">
            <Settings size={18} color="var(--md-primary)" /> {t('settings.rulesTitle')}
          </h2>
        </div>

        <div className="form-row">
          <div className="field">
            <label>{t('settings.maxAliveCars')}</label>
            <input
              type="number"
              min={1}
              max={20}
              value={rules.maxAliveCars}
              onChange={(e) =>
                onUpdateRules({
                  ...rules,
                  maxAliveCars: clamp(Number(e.target.value) || 6, 1, 20),
                })
              }
            />
          </div>
          <div className="field">
            <label>{t('settings.aspecTarget')}</label>
            <input
              type="number"
              min={1}
              max={200}
              value={rules.minASpecPoints}
              onChange={(e) =>
                onUpdateRules({
                  ...rules,
                  minASpecPoints: clamp(Number(e.target.value) || 100, 1, 200),
                })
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
            {t('settings.eliminateOnLoss')}
          </label>
          <label className="checkbox-inline">
            <input
              type="checkbox"
              checked={rules.eliminateOnBelowMinASpec}
              onChange={(e) =>
                onUpdateRules({ ...rules, eliminateOnBelowMinASpec: e.target.checked })
              }
            />
            {t('settings.eliminateBelowTarget')}
          </label>
          <label className="checkbox-inline">
            <input
              type="checkbox"
              checked={rules.allowFreeDealership}
              onChange={(e) => onUpdateRules({ ...rules, allowFreeDealership: e.target.checked })}
            />
            {t('settings.allowDealership')}
          </label>
          <label className="checkbox-inline">
            <input
              type="checkbox"
              checked={rules.onePrizePerEvent}
              onChange={(e) => onUpdateRules({ ...rules, onePrizePerEvent: e.target.checked })}
            />
            {t('settings.onePrize')}
          </label>
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title">
            <Download size={18} color="var(--md-primary)" /> {t('settings.backupTitle')}
          </h2>
        </div>

        {onOpenTutorial && (
          <div style={{ marginBottom: 12 }}>
            <button type="button" className="btn" onClick={onOpenTutorial}>
              {t('settings.tutorial')}
            </button>
          </div>
        )}
        {status && <div className={`alert ${status.type}`}>{status.text}</div>}

        <p className="muted" style={{ marginTop: 0 }}>
          {t('settings.storageLabel')}{' '}
          {storagePersisted === null
            ? t('settings.storageUnknown')
            : storagePersisted
              ? t('settings.storageActive')
              : t('settings.storageDenied')}
          .
        </p>

        <p className="muted"><strong>{t('settings.appVersion', { version: APP_BUILD_LABEL })}</strong></p>
        <label className="checkbox-inline" style={{ display: 'flex', marginBottom: 10 }}>
          <input type="checkbox" checked={exportSafetyBackup}
            onChange={(e) => setExportSafetyBackup(e.target.checked)} />
          {t('settings.safetyExportToggle')}
        </label>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn primary" disabled={busy} onClick={handleExport}>
            <Download size={16} /> {t('settings.exportButton')}
          </button>
          <button
            type="button"
            className="btn"
            disabled={busy}
            onClick={() => fileRef.current?.click()}
          >
            <Upload size={16} /> {t('settings.importButton')}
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
            <RotateCcw size={16} /> {t('settings.resetButton')}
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
          <div
            className="alert error"
            role="alertdialog"
            aria-label={t('settings.importConfirmLabel')}
            style={{ marginTop: 14 }}
          >
            <p style={{ marginTop: 0 }}>
              <TriangleAlert size={16} /> <strong>{t('settings.importConfirmTitle')}</strong>{' '}
              {t('settings.importConfirmBody')}
            </p>
            <ul style={{ margin: '0 0 12px', paddingLeft: 18 }}>
              <li>
                {t('settings.importExportedAt', {
                  date: new Date(pendingSummary.exportedAt).toLocaleString(intlLocale(locale)),
                  schema: pendingSummary.schemaVersion,
                  dataset: pendingSummary.datasetVersion,
                })}
              </li>
              <li>{t('settings.countGarageCars', { count: pendingSummary.counts.garageCars })}</li>
              <li>
                {t('settings.countCustomCars', { count: pendingSummary.counts.customCatalogCars })}
              </li>
              <li>{t('settings.countLicenses', { count: pendingSummary.counts.starterLicenses })}</li>
              <li>
                {t('settings.countEventProgress', { count: pendingSummary.counts.eventProgress })}
              </li>
              <li>{t('settings.countRaceLogs', { count: pendingSummary.counts.raceLogs })}</li>
            </ul>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button type="button" className="btn danger" disabled={busy} onClick={confirmImport}>
                {t('settings.importConfirmButton')}
              </button>
              <button
                type="button"
                className="btn"
                disabled={busy}
                onClick={() => setPendingImport(null)}
              >
                {t('common.cancel')}
              </button>
            </div>
          </div>
        )}

        {confirmingReset && (
          <div
            className="alert error"
            role="alertdialog"
            aria-label={t('settings.resetConfirmLabel')}
            style={{ marginTop: 14 }}
          >
            <p style={{ marginTop: 0 }}>
              <TriangleAlert size={16} /> <strong>{t('settings.resetConfirmTitle')}</strong>{' '}
              {t('settings.resetConfirmBody')}
            </p>
            <label className="checkbox-inline" style={{ display: 'block', marginBottom: 12 }}>
              <input
                type="checkbox"
                checked={resetCustomCatalog}
                onChange={(e) => setResetCustomCatalog(e.target.checked)}
              />{' '}
              {t('settings.resetCustomCatalog', { count: customCatalogCount })}
            </label>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button type="button" className="btn" disabled={busy} onClick={handleExport}>
                <Download size={16} /> {t('settings.exportFirst')}
              </button>
              <button type="button" className="btn danger" disabled={busy} onClick={confirmReset}>
                {t('settings.resetConfirmButton')}
              </button>
              <button
                type="button"
                className="btn"
                disabled={busy}
                onClick={() => setConfirmingReset(false)}
              >
                {t('common.cancel')}
              </button>
            </div>
          </div>
        )}
      </section>

      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title">
            <Database size={18} color="var(--md-primary)" /> {t('settings.metaTitle')}
          </h2>
          <span className="tag gold">v{DATASET_META.datasetVersion}</span>
        </div>
        <p className="muted" style={{ marginTop: 0 }}>{DATASET_DISCLAIMER[locale]}</p>
        <ul style={{ margin: 0, paddingLeft: 18, color: '#cbd5e1', fontSize: '0.84rem' }}>
          {DATASET_META.sources.map((s) => (
            <li key={s.url} style={{ marginBottom: 6 }}>
              <strong>
                {locale === 'en' ? (DATASET_SOURCE_NAMES_EN[s.url] ?? s.name) : s.name}
              </strong>{' '}
              — {locale === 'en' ? (DATASET_SOURCE_NOTES_EN[s.url] ?? s.note) : s.note}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
