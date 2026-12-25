import { useState } from 'react';
import { Award, CheckCircle2 } from 'lucide-react';
import { STARTER_LICENSES } from '../data/licenses';
import { useI18n, type MessageKey } from '../i18n';
import { localizeLicense } from '../i18n/dataNotes';
import { QuickAddCatalogCar } from './QuickAddCatalogCar';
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

  /** Specifiche stock per le option del catalogo: HP/peso e kg/HP se noti. */
  const catalogSpecsLabel = (car: CatalogCar): string => {
    const parts: string[] = [];
    if (car.baseHp !== null) parts.push(`${car.baseHp} HP`);
    if (car.baseWeightKg !== null) parts.push(`${car.baseWeightKg} kg`);
    if (car.baseHp !== null && car.baseWeightKg !== null && car.baseHp > 0) {
      parts.push(`${(car.baseWeightKg / car.baseHp).toFixed(2)} kg/HP`);
    }
    return parts.length > 0 ? parts.join(' · ') : t('common.unknownSpecs');
  };

  return (
    <section className="panel">
      <div className="panel-header">
        <h2 className="panel-title">
          <Award size={18} color="#f6c75e" /> {t('licenses.title')}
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
                <div className={`license-badge ${progress?.medal && progress.medal !== 'none' ? progress.medal : ''}`}>
                  {lic.shortLabel}
                </div>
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
                <div className="alert success" style={{ marginBottom: 0 }}>
                  <strong>{t('licenses.assignedCar')}</strong> {assignedCar.nickname ? `${assignedCar.nickname} (${assignedCatalog.name})` : assignedCatalog.name}
                  {' · '}
                  {t('licenses.medal')} <strong>{t(MEDAL_KEYS[progress?.medal ?? 'none'])}</strong>
                  {' · '}
                  {t('licenses.status')} <strong>{t(STATUS_KEYS[assignedCar.status])}</strong>
                </div>
              ) : (
                <>
                  <div className="form-row" style={{ marginBottom: 0 }}>
                    <div className="field">
                      <label>{t('licenses.prizeCarLabel')}</label>
                      <select
                        value={selectedCarId}
                        onChange={(e) =>
                          setSelectedCarByLicense((prev) => ({ ...prev, [lic.id]: e.target.value }))
                        }
                      >
                        {catalog.map((car) => (
                          <option key={car.id} value={car.id}>
                            {car.name} [{car.drivetrain} · {car.region}] · {catalogSpecsLabel(car)}
                            {car.isSpecIINewV110 ? ' ★ v1.10' : ''}
                          </option>
                        ))}
                      </select>
                    </div>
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
