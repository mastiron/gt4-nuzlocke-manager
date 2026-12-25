import { useMemo, useState } from 'react';
import { Car, Plus, Skull, Archive, Wrench } from 'lucide-react';
import { getTireLabel } from '../domain/raceEngineer';
import { useI18n, type MessageKey } from '../i18n';
import { QuickAddCatalogCar } from './QuickAddCatalogCar';
import type {
  CarAcquisitionSource,
  CatalogCar,
  GarageCar,
  GarageCarStatus,
  NuzlockeRules,
  TireCompound,
  VerificationStatus,
} from '../domain/types';

const TIRE_OPTIONS: TireCompound[] = [
  'N1_Economy',
  'N2_Comfort',
  'N3_Street',
  'S1_SportsHard',
  'S2_SportsMedium',
  'S3_SportsSoft',
  'R1_RacingSuperHard',
  'R2_RacingHard',
  'R3_RacingMedium',
  'R4_RacingSoft',
  'R5_Qualifying',
  'Dirt',
  'Snow',
];

const SOURCE_KEYS: Record<CarAcquisitionSource, MessageKey> = {
  event_prize: 'garage.sourceEventPrize',
  starter_B: 'garage.sourceStarterB',
  starter_A: 'garage.sourceStarterA',
  starter_IB: 'garage.sourceStarterIB',
  starter_IA: 'garage.sourceStarterIA',
  dealership: 'garage.sourceDealership',
  used: 'garage.sourceUsed',
  other: 'garage.sourceOther',
};

const VERIFICATION_KEYS: Record<VerificationStatus, MessageKey> = {
  verified: 'common.verified',
  partial: 'common.partial',
  unverified: 'common.unverified',
};

const STATUS_KEYS: Record<GarageCarStatus, MessageKey> = {
  alive: 'common.alive',
  dead: 'common.eliminated',
  retired: 'common.retired',
};

/** HP/peso input: vuoto, non numerico o <= 0 => null (mai valori inventati). */
function parsePositiveOrNull(raw: string): number | null {
  if (!raw.trim()) return null;
  const value = Number(raw);
  return Number.isFinite(value) && value > 0 ? value : null;
}

interface GaragePanelProps {
  catalog: CatalogCar[];
  garage: GarageCar[];
  rules: NuzlockeRules;
  onAddCar: (params: {
    catalogCarId: string;
    source: CarAcquisitionSource;
    sourceDetail?: string;
    nickname?: string;
  }) => { ok: boolean; error?: string };
  onUpdateCar: (car: GarageCar) => void;
  onEliminateCar: (carId: string, reason: string) => void;
  onRetireCar: (carId: string, reason: string) => void;
  onAddCustomCatalogCar: (car: CatalogCar) => void;
}

export function GaragePanel({
  catalog,
  garage,
  rules,
  onAddCar,
  onUpdateCar,
  onEliminateCar,
  onRetireCar,
  onAddCustomCatalogCar,
}: GaragePanelProps) {
  const { locale, t } = useI18n();
  const [search, setSearch] = useState('');
  const [selectedCatalogId, setSelectedCatalogId] = useState(catalog[0]?.id ?? '');
  const [source, setSource] = useState<CarAcquisitionSource>('event_prize');
  const [sourceDetail, setSourceDetail] = useState('');
  const [nickname, setNickname] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const filteredCatalog = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return catalog;
    return catalog.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.manufacturer.toLowerCase().includes(q) ||
        c.drivetrain.toLowerCase().includes(q) ||
        c.region.toLowerCase().includes(q),
    );
  }, [catalog, search]);

  // La selezione resta coerente col filtro: se l'auto scelta è filtrata fuori,
  // select e aggiunta usano la prima auto visibile, mai una nascosta.
  const effectiveSelectedId = filteredCatalog.some((c) => c.id === selectedCatalogId)
    ? selectedCatalogId
    : (filteredCatalog[0]?.id ?? '');

  const aliveCars = garage.filter((c) => c.status === 'alive');
  const deadOrRetired = garage.filter((c) => c.status !== 'alive');

  /** Specifiche stock per le option del catalogo: HP/peso e kg/HP se noti. */
  const catalogSpecsLabel = (c: CatalogCar): string => {
    const parts: string[] = [];
    if (c.baseHp !== null) parts.push(`${c.baseHp} HP`);
    if (c.baseWeightKg !== null) parts.push(`${c.baseWeightKg} kg`);
    if (c.baseHp !== null && c.baseWeightKg !== null && c.baseHp > 0) {
      parts.push(`${(c.baseWeightKg / c.baseHp).toFixed(2)} kg/HP`);
    }
    return parts.length > 0 ? parts.join(' · ') : t('common.unknownSpecs');
  };

  return (
    <div>
      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title">
            <Plus size={18} color="#f6c75e" /> {t('garage.addTitle')}
          </h2>
          <span className={`pill ${aliveCars.length >= rules.maxAliveCars ? 'bad' : 'ok'}`}>
            {t('garage.aliveCount', { alive: aliveCars.length, max: rules.maxAliveCars })}
          </span>
        </div>

        {feedback && <div className={`alert ${feedback.type}`}>{feedback.text}</div>}

        <div className="form-row">
          <div className="field">
            <label>{t('garage.searchLabel')}</label>
            <input
              type="text"
              placeholder={t('garage.searchPlaceholder')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="field">
            <label>{t('garage.carLabel')}</label>
            <select
              value={effectiveSelectedId}
              onChange={(e) => setSelectedCatalogId(e.target.value)}
            >
              {filteredCatalog.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} [{c.drivetrain} · {c.region} · {c.carClass}] · {catalogSpecsLabel(c)}
                  {c.isSpecIINewV110 ? ' ★ v1.10' : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-row">
          <div className="field">
            <label>{t('garage.sourceLabel')}</label>
            <select value={source} onChange={(e) => setSource(e.target.value as CarAcquisitionSource)}>
              {(Object.keys(SOURCE_KEYS) as CarAcquisitionSource[]).map((value) => (
                <option key={value} value={value}>
                  {t(SOURCE_KEYS[value])}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>{t('garage.sourceDetailLabel')}</label>
            <input
              type="text"
              placeholder={t('garage.sourceDetailPlaceholder')}
              value={sourceDetail}
              onChange={(e) => setSourceDetail(e.target.value)}
            />
          </div>
          <div className="field">
            <label>{t('garage.nicknameLabel')}</label>
            <input
              type="text"
              placeholder={t('garage.nicknamePlaceholder')}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
            />
          </div>
        </div>

        <button
          type="button"
          className="btn primary"
          onClick={() => {
            const targetId = effectiveSelectedId;
            if (!targetId) {
              setFeedback({ type: 'error', text: t('garage.selectValidCar') });
              return;
            }
            const res = onAddCar({
              catalogCarId: targetId,
              source,
              sourceDetail: sourceDetail.trim() || undefined,
              nickname: nickname.trim() || undefined,
            });
            if (res.ok) {
              setNickname('');
              setSourceDetail('');
              setFeedback({ type: 'success', text: t('garage.added') });
            } else {
              setFeedback({ type: 'error', text: res.error ?? t('garage.addFailed') });
            }
          }}
        >
          <Plus size={16} /> {t('garage.addButton')}
        </button>

        <div style={{ marginTop: 12 }}>
          <QuickAddCatalogCar onAddCustomCar={onAddCustomCatalogCar} />
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title">
            <Car size={18} color="#f6c75e" />{' '}
            {t('garage.activeTitle', { alive: aliveCars.length, max: rules.maxAliveCars })}
          </h2>
        </div>

        {aliveCars.length === 0 ? (
          <p className="muted">{t('garage.empty')}</p>
        ) : (
          <div className="grid-2">
            {aliveCars.map((car) => {
              const cat = catalog.find((c) => c.id === car.catalogCarId);
              if (!cat) return null;
              const isEditing = editingId === car.id;
              // Specifiche effettive: valore confermato dall'utente, altrimenti
              // stock da catalogo (segnalato come stima non verificata).
              const hpFromCatalog = !(car.currentHp !== null && car.currentHp > 0);
              const weightFromCatalog = !(car.currentWeightKg !== null && car.currentWeightKg > 0);
              const effectiveHp = hpFromCatalog ? cat.baseHp : car.currentHp;
              const effectiveWeightKg = weightFromCatalog ? cat.baseWeightKg : car.currentWeightKg;
              const kgPerHp =
                effectiveHp !== null && effectiveWeightKg !== null && effectiveHp > 0
                  ? (effectiveWeightKg / effectiveHp).toFixed(2)
                  : null;
              const usesStockEstimate =
                (hpFromCatalog && cat.baseHp !== null) ||
                (weightFromCatalog && cat.baseWeightKg !== null);

              return (
                <div key={car.id} className="car-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <div>
                      <h3 className="car-title">{car.nickname ? `${car.nickname} — ${cat.name}` : cat.name}</h3>
                      <div className="muted">
                        {t('garage.sourceLine', { source: t(SOURCE_KEYS[car.source]) })}{' '}
                        {car.sourceDetail ? `(${car.sourceDetail})` : ''}
                      </div>
                    </div>
                    <span className="pill ok">{t('common.alive')}</span>
                  </div>

                  <div className="tag-row">
                    <span className={`tag ${cat.verificationStatus}`}>
                      {t(VERIFICATION_KEYS[cat.verificationStatus])}
                    </span>
                    <span className="tag">{cat.region}</span>
                    <span className="tag">{car.upgrades.awdSwapSpecII ? '4WD (Swap)' : cat.drivetrain}</span>
                    <span className="tag">{cat.aspiration}</span>
                    <span className="tag">{cat.carClass}</span>
                    {cat.isSpecIINewV110 && <span className="tag gold">{t('garage.newV110')}</span>}
                  </div>

                  <div className="muted" style={{ fontSize: '0.82rem' }}>
                    <strong>{t('garage.power')}</strong> {effectiveHp ?? t('common.na')} HP ·{' '}
                    <strong>{t('garage.weight')}</strong> {effectiveWeightKg ?? t('common.na')} kg
                    {kgPerHp !== null && <> · {kgPerHp} kg/HP</>} ·{' '}
                    <strong>{t('garage.frontTires')}</strong> {getTireLabel(car.frontTire, locale)}
                    {usesStockEstimate && (
                      <div style={{ fontSize: '0.76rem' }}>({t('garage.stockEstimate')})</div>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => setEditingId(isEditing ? null : car.id)}
                    >
                      <Wrench size={14} /> {isEditing ? t('garage.closeSetup') : t('garage.editSetup')}
                    </button>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => onRetireCar(car.id, t('garage.retiredReason'))}
                    >
                      <Archive size={14} /> {t('garage.retire')}
                    </button>
                    <button
                      type="button"
                      className="btn danger"
                      onClick={() => onEliminateCar(car.id, t('garage.eliminatedReason'))}
                    >
                      <Skull size={14} /> {t('garage.eliminate')}
                    </button>
                  </div>

                  {isEditing && (
                    <div style={{ borderTop: '1px solid rgba(148,163,184,0.18)', paddingTop: 10 }}>
                      <p className="muted" style={{ marginTop: 0, fontSize: '0.8rem' }}>
                        {t('garage.upgradeHint')}
                      </p>
                      <div className="form-row">
                        <div className="field">
                          <label>{t('garage.currentHp')}</label>
                          <input
                            type="number"
                            min={1}
                            value={car.currentHp ?? ''}
                            placeholder="240"
                            onChange={(e) =>
                              onUpdateCar({
                                ...car,
                                currentHp: parsePositiveOrNull(e.target.value),
                              })
                            }
                          />
                        </div>
                        <div className="field">
                          <label>{t('garage.currentWeight')}</label>
                          <input
                            type="number"
                            min={1}
                            value={car.currentWeightKg ?? ''}
                            placeholder="1150"
                            onChange={(e) =>
                              onUpdateCar({
                                ...car,
                                currentWeightKg: parsePositiveOrNull(e.target.value),
                              })
                            }
                          />
                        </div>
                      </div>
                      <div className="form-row">
                        <div className="field">
                          <label>{t('garage.frontTiresLabel')}</label>
                          <select
                            value={car.frontTire}
                            onChange={(e) =>
                              onUpdateCar({ ...car, frontTire: e.target.value as TireCompound })
                            }
                          >
                            {TIRE_OPTIONS.map((tire) => (
                              <option key={tire} value={tire}>{getTireLabel(tire, locale)}</option>
                            ))}
                          </select>
                        </div>
                        <div className="field">
                          <label>{t('garage.rearTiresLabel')}</label>
                          <select
                            value={car.rearTire}
                            onChange={(e) =>
                              onUpdateCar({ ...car, rearTire: e.target.value as TireCompound })
                            }
                          >
                            {TIRE_OPTIONS.map((tire) => (
                              <option key={tire} value={tire}>{getTireLabel(tire, locale)}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <div className="form-row">
                        <div className="field">
                          <label>{t('garage.downforce')}</label>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={car.downforceLevel}
                            onChange={(e) =>
                              onUpdateCar({
                                ...car,
                                downforceLevel: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                              })
                            }
                          />
                        </div>
                        <div className="field">
                          <label>{t('garage.weightReduction')}</label>
                          <select
                            value={car.upgrades.weightReductionStage}
                            onChange={(e) =>
                              onUpdateCar({
                                ...car,
                                upgrades: {
                                  ...car.upgrades,
                                  weightReductionStage: Number(e.target.value) as 0 | 1 | 2 | 3,
                                },
                              })
                            }
                          >
                            <option value={0}>{t('garage.stock')}</option>
                            <option value={1}>{t('garage.stage', { stage: 1 })}</option>
                            <option value={2}>{t('garage.stage', { stage: 2 })}</option>
                            <option value={3}>{t('garage.stage', { stage: 3 })}</option>
                          </select>
                        </div>
                      </div>
                      <div className="tag-row" style={{ gap: 12 }}>
                        <label className="checkbox-inline">
                          <input
                            type="checkbox"
                            checked={car.upgrades.turboOrSupercharger}
                            onChange={(e) =>
                              onUpdateCar({
                                ...car,
                                upgrades: { ...car.upgrades, turboOrSupercharger: e.target.checked },
                              })
                            }
                          />
                          {t('garage.turbo')}
                        </label>
                        <label className="checkbox-inline">
                          <input
                            type="checkbox"
                            checked={car.upgrades.nitrous}
                            onChange={(e) =>
                              onUpdateCar({
                                ...car,
                                upgrades: { ...car.upgrades, nitrous: e.target.checked },
                              })
                            }
                          />
                          {t('garage.nitrous')}
                        </label>
                        <label className="checkbox-inline">
                          <input
                            type="checkbox"
                            checked={car.upgrades.awdSwapSpecII}
                            onChange={(e) =>
                              onUpdateCar({
                                ...car,
                                upgrades: { ...car.upgrades, awdSwapSpecII: e.target.checked },
                              })
                            }
                          />
                          {t('garage.awdSwap')}
                        </label>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {deadOrRetired.length > 0 && (
        <section className="panel">
          <div className="panel-header">
            <h2 className="panel-title">
              <Skull size={18} color="#ef4444" />{' '}
              {t('garage.graveyardTitle', { count: deadOrRetired.length })}
            </h2>
          </div>
          <div className="grid-3">
            {deadOrRetired.map((car) => {
              const cat = catalog.find((c) => c.id === car.catalogCarId);
              return (
                <div key={car.id} className={`car-card ${car.status}`}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <h3 className="car-title">{car.nickname || cat?.name || car.catalogCarId}</h3>
                    <span className={`pill ${car.status === 'dead' ? 'bad' : ''}`}>
                      {t(STATUS_KEYS[car.status])}
                    </span>
                  </div>
                  <div className="muted">{car.eliminationReason ?? t('garage.noDetail')}</div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
