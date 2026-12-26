import { useState } from 'react';
import { Award, CheckCircle2 } from 'lucide-react';
import { STARTER_LICENSES } from '../data/licenses';
import { useI18n, type MessageKey } from '../i18n';
import { localizeLicense } from '../i18n/dataNotes';
import { QuickAddCatalogCar } from './QuickAddCatalogCar';
import { CarPicker } from './CarPicker';
import { CarVisual } from './ManufacturerLogo';
import type {
  CatalogCar,
  GarageCar,
  GarageCarStatus,
  MedalTier,
  StarterLicenseId,
  StarterLicenseProgress,
} from '../domain/types';

const MEDAL_KEYS: Record<MedalTier, MessageKey> = {
  none: 'common.none',
  bronze: 'common.bronze',
  silver: 'common.silver',
  gold: 'common.gold',
};

const LICENSE_LEVEL_CLASS: Record<string, string> = {
  B: 'level-b',
  A: 'level-a',
  IB: 'level-ib',
  IA: 'level-ia',
};

/**
 * Original license badge: Material shield/plate with the license letter,
 * level color and a medal bar (bronze/silver/gold) when earned.
 * No official GT/Polyphony assets.
 */
export function LicenseBadge({
  shortLabel,
  medal,
}: {
  shortLabel: string;
  medal?: MedalTier;
}) {
  const level = LICENSE_LEVEL_CLASS[shortLabel] ?? 'level-b';
  const earned = medal && medal !== 'none' ? medal : 'none';
  return (
    <span className={`license-badge ${level} medal-${earned}`} aria-hidden="true">
      <svg viewBox="0 0 48 56" width="48" height="56" focusable="false">
        <path
          d="M24 2 42 8v20c0 12-7.5 20.5-18 26C13.5 48.5 6 40 6 28V8Z"
          className="license-shield"
        />
        <path
          d="M24 6.5 38 11v17c0 9.8-5.8 16.8-14 21.5C15.8 44.8 10 37.8 10 28V11Z"
          className="license-shield-inner"
        />
        <text x="24" y="31" textAnchor="middle" className="license-letter">
          {shortLabel}
        </text>
        <rect x="15" y="38" width="18" height="4" rx="2" className="license-medal-bar" />
      </svg>
    </span>
  );
}

const STATUS_KEYS: Record<GarageCarStatus, MessageKey> = {
  alive: 'common.alive',
  dead: 'common.eliminated',
  retired: 'common.retired',
};

interface StarterLicensesPanelProps {
  catalog: CatalogCar[];
  garage: GarageCar[];
  starterLicenses: StarterLicenseProgress[];
  onAssignStarter: (params: {
    licenseId: StarterLicenseId;
    medal: MedalTier;
    catalogCarId: string;
    nickname?: string;
  }) => { ok: boolean; error?: string };
  onAddCustomCatalogCar: (car: CatalogCar) => void;
}

export function StarterLicensesPanel({
  catalog,
  garage,
  starterLicenses,
  onAssignStarter,
  onAddCustomCatalogCar,
}: StarterLicensesPanelProps) {
  const { locale, t } = useI18n();
  const [selectedCarByLicense, setSelectedCarByLicense] = useState<Record<string, string>>({});
  const [medalByLicense, setMedalByLicense] = useState<Record<string, MedalTier>>({});
  const [nicknameByLicense, setNicknameByLicense] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);


  return (
    <section className="panel">
      <div className="panel-header">
        <h2 className="panel-title">
          <Award size={18} color="var(--md-primary)" /> {t('licenses.title')}
        </h2>
        <span className="tag gold">{t('licenses.tag')}</span>
      </div>

      <p className="muted" style={{ marginTop: 0 }}>
        {t('licenses.intro')}
      </p>

      {feedback && (
        <div className={`alert ${feedback.type}`}>{feedback.text}</div>
      )}

      <div className="grid-2">
        {STARTER_LICENSES.map((rawLic) => {
          const lic = localizeLicense(rawLic, locale);
          const progress = starterLicenses.find((p) => p.licenseId === lic.id);
          const assignedCar = progress?.assignedGarageCarId
            ? garage.find((g) => g.id === progress.assignedGarageCarId)
            : undefined;
          const assignedCatalog = assignedCar
            ? catalog.find((c) => c.id === assignedCar.catalogCarId)
            : undefined;

          const selectedCarId = selectedCarByLicense[lic.id] ?? catalog[0]?.id ?? '';
          const selectedMedal = medalByLicense[lic.id] ?? 'bronze';
          const nickname = nicknameByLicense[lic.id] ?? '';

          return (
            <div key={lic.id} className="car-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <LicenseBadge shortLabel={lic.shortLabel} medal={progress?.medal} />
                <div style={{ flex: 1 }}>
                  <h3 className="car-title">{lic.name}</h3>
                  <div className="muted">{lic.description}</div>
                </div>
                {progress?.medal && progress.medal !== 'none' && (
                  <CheckCircle2 size={20} color="#22c55e" />
                )}
              </div>

              <div className="tag-row">
                <span className="tag verified">{t('licenses.verifiedTag')}</span>
                <span className="tag gold">{t('licenses.targetBronze')}</span>
              </div>

              <div className="muted" style={{ fontSize: '0.78rem' }}>
                {lic.vanillaBronzePrizeNote}
              </div>

              {assignedCar && assignedCatalog ? (
                <div>
                  <CarVisual car={assignedCatalog} className="car-visual card-visual" />
                  <div className="alert success" style={{ marginBottom: 0 }}>
                  <strong>{t('licenses.assignedCar')}</strong> {assignedCar.nickname ? `${assignedCar.nickname} (${assignedCatalog.name})` : assignedCatalog.name}
                  {' · '}
                  {t('licenses.medal')} <strong>{t(MEDAL_KEYS[progress?.medal ?? 'none'])}</strong>
                  {' · '}
                  {t('licenses.status')} <strong>{t(STATUS_KEYS[assignedCar.status])}</strong>
                  </div>
                </div>
              ) : (
                <>
                  <div className="field">
                    <label>{t('licenses.prizeCarLabel')}</label>
                    <CarPicker
                      catalog={catalog}
                      selectedId={selectedCarId}
                      onSelect={(carId) =>
                        setSelectedCarByLicense((prev) => ({ ...prev, [lic.id]: carId }))
                      }
                    />
                  </div>
                  <div className="form-row" style={{ marginBottom: 0 }}>
                    <div className="field">
                      <label>{t('licenses.medalLabel')}</label>
                      <select
                        value={selectedMedal}
                        onChange={(e) =>
                          setMedalByLicense((prev) => ({
                            ...prev,
                            [lic.id]: e.target.value as MedalTier,
                          }))
                        }
                      >
                        <option value="bronze">{t('licenses.medalBronze')}</option>
                        <option value="silver">{t('licenses.medalSilver')}</option>
                        <option value="gold">{t('licenses.medalGold')}</option>
                      </select>
                    </div>
                    <div className="field">
                      <label>{t('garage.nicknameLabel')}</label>
                      <input
                        type="text"
                        placeholder={t('licenses.nicknamePlaceholder')}
                        value={nickname}
                        onChange={(e) =>
                          setNicknameByLicense((prev) => ({ ...prev, [lic.id]: e.target.value }))
                        }
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn primary"
                    onClick={() => {
                      const res = onAssignStarter({
                        licenseId: lic.id,
                        medal: selectedMedal,
                        catalogCarId: selectedCarId,
                        nickname,
                      });
                      if (res.ok) {
                        setFeedback({
                          type: 'success',
                          text: t('licenses.registered', { license: lic.id }),
                        });
                      } else {
                        setFeedback({
                          type: 'error',
                          text: res.error ?? t('licenses.registerFailed'),
                        });
                      }
                    }}
                  >
                    {t('licenses.registerButton', { license: lic.id })}
                  </button>
                </>
              )}
            </div>
          );
        })}
      </div>

      <div style={{ marginTop: 14 }}>
        <QuickAddCatalogCar onAddCustomCar={onAddCustomCatalogCar} />
      </div>
    </section>
  );
}
