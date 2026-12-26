import { useState } from 'react';
import { Car, Plus, Skull, Archive, Wrench } from 'lucide-react';
import { getTireLabel } from '../domain/raceEngineer';
import { computeEffectiveSpecs } from '../domain/parts';
import { useI18n, type MessageKey } from '../i18n';
import { QuickAddCatalogCar } from './QuickAddCatalogCar';
import { CarPicker } from './CarPicker';
import { CarVisual } from './ManufacturerLogo';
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
  const [selectedCatalogId, setSelectedCatalogId] = useState(catalog[0]?.id ?? '');
  const [source, setSource] = useState<CarAcquisitionSource>('event_prize');
  const [sourceDetail, setSourceDetail] = useState('');
  const [nickname, setNickname] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  // Owned cars first: the catalog add flow is a secondary action, opened
  // on demand (auto-open only when the garage is still empty).
  const [showAdd, setShowAdd] = useState(false);


  const effectiveSelectedId = catalog.some((c) => c.id === selectedCatalogId)
    ? selectedCatalogId
    : (catalog[0]?.id ?? '');

  const aliveCars = garage.filter((c) => c.status === 'alive');
  const deadOrRetired = garage.filter((c) => c.status !== 'alive');

  const aliveSpecs = aliveCars
    .map((car) => {
      const cat = catalog.find((c) => c.id === car.catalogCarId);
      const specs = cat ? computeEffectiveSpecs(car, cat) : null;
      const hp = specs?.effectiveHp ?? null;
      const kg = specs?.effectiveWeightKg ?? null;
      return { hp, kg };
    })
    .filter((x) => x.hp !== null || x.kg !== null);
  const avgHp = aliveSpecs.filter((x) => x.hp !== null);
  const avgPwr = aliveSpecs.filter((x) => x.hp !== null && x.kg !== null);
  const garageStats = {
    avgHp: avgHp.length
      ? Math.round(avgHp.reduce((n, x) => n + (x.hp ?? 0), 0) / avgHp.length)
      : null,
    avgKgPerHp: avgPwr.length
      ? (avgPwr.reduce((n, x) => n + (x.kg ?? 0) / (x.hp ?? 1), 0) / avgPwr.length).toFixed(2)
      : null,
  };
  const addOpen = showAdd || garage.length === 0;


  return (
    <div>
      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title">
            <Car size={18} color="var(--md-primary)" />{' '}
            {t('garage.activeTitle', { alive: aliveCars.length, max: rules.maxAliveCars })}
          </h2>
          {!addOpen && (
            <button type="button" className="btn primary" onClick={() => setShowAdd(true)}>
              <Plus size={16} /> {t('garage.addTitle')}
            </button>
          )}
        </div>

        <div className="grid-stats garage-stats">
          <div className="stat-card">
            <div className="stat-label">{t('garage.aliveCount', { alive: aliveCars.length, max: rules.maxAliveCars })}</div>
            <div className="stat-value gold">{aliveCars.length} / {rules.maxAliveCars}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">{t('garage.avgPower')}</div>
            <div className="stat-value">{garageStats.avgHp !== null ? `${garageStats.avgHp} HP` : t('common.na')}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">{t('garage.avgPwr')}</div>
            <div className="stat-value">{garageStats.avgKgPerHp !== null ? `${garageStats.avgKgPerHp} kg/HP` : t('common.na')}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">{t('garage.graveyardTitle', { count: deadOrRetired.length })}</div>
            <div className="stat-value">{deadOrRetired.length}</div>
          </div>
        </div>

        {!addOpen && feedback && <div className={`alert ${feedback.type}`}>{feedback.text}</div>}

        <div className="garage-slots" aria-label={t('garage.slotsTitle')}>
          {Array.from({ length: rules.maxAliveCars }, (_, i) => {
            const slotCar = aliveCars[i];
            const slotCat = slotCar ? catalog.find((c) => c.id === slotCar.catalogCarId) : undefined;
            return (
              <div key={i} className={`garage-slot ${slotCar ? 'filled' : 'empty'}`}>
                {slotCat ? <CarVisual car={slotCat} compact /> : <span className="slot-empty-label">{t('home.slotEmpty')}</span>}
                <span className="slot-name">{slotCar ? (slotCar.nickname || slotCat?.name || '') : `${i + 1}`}</span>
              </div>
            );
          })}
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
              const specs = computeEffectiveSpecs(car, cat);
              const effectiveHp = specs.effectiveHp;
              const effectiveWeightKg = specs.effectiveWeightKg;
              const kgPerHp = specs.kgPerHp !== null ? specs.kgPerHp.toFixed(2) : null;
              const usesStockEstimate = !specs.manualOverride && specs.installedPartCodes.length === 0;

              return (
                <div key={car.id} className="car-card">
                  <CarVisual car={cat} className="car-visual card-visual" />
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
                    {(car.upgrades.awdSwapSpecII || cat.drivetrain !== 'Unknown') && (
                      <span className="tag">{car.upgrades.awdSwapSpecII ? '4WD (Swap)' : cat.drivetrain}</span>
                    )}
                    {cat.aspiration !== 'Unknown' && <span className="tag">{cat.aspiration}</span>}
                    <span className="tag">{cat.carClass}</span>
                    {cat.isSpecIINewV110 && <span className="tag gold">{t('garage.newV110')}</span>}
                  </div>

                  <div className="muted" style={{ fontSize: '0.82rem' }}>
                    <strong>{t('garage.power')}</strong> {effectiveHp ?? t('common.na')} HP ·{' '}
                    <strong>{t('garage.weight')}</strong> {effectiveWeightKg ?? t('common.na')} kg
                    {kgPerHp !== null && <> · {kgPerHp} kg/HP</>} ·{' '}
                    <div>{t('garage.tiresLine', { front: getTireLabel(car.frontTire, locale), rear: getTireLabel(car.rearTire, locale) })}</div>
                    <div>{specs.torqueNm !== null ? t('garage.torqueLine', { torque: specs.torqueNm }) : t('garage.torqueUnknown')}</div>
                    {specs.stockHp !== null && specs.stockWeightKg !== null && effectiveHp !== null && effectiveWeightKg !== null && kgPerHp !== null && (
                      <div>{t('garage.stockVsEffective', { stockHp: specs.stockHp, stockKg: specs.stockWeightKg, hp: effectiveHp, kg: effectiveWeightKg, kgPerHp })}</div>
                    )}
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
                                specsManualOverride: true,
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
                                specsManualOverride: true,
                              })
                            }
                          />
                        </div>
                      </div>
                      <div className="form-row">
                        <div className="field">
                          <label>{t('garage.torqueLabel')}</label>
                          <input type="number" min={1} value={car.currentTorqueNm ?? ''} placeholder="250"
                            onChange={(e) => onUpdateCar({ ...car, currentTorqueNm: parsePositiveOrNull(e.target.value) })} />
                        </div>
                        <div className="field" style={{ justifyContent: 'flex-end' }}>
                          <label className="checkbox-inline">
                            <input type="checkbox" checked={specs.manualOverride}
                              onChange={(e) => onUpdateCar({ ...car, specsManualOverride: e.target.checked })} />
                            {t('garage.manualOverride')}
                          </label>
                        </div>
                      </div>
                      {specs.partsHpRange && specs.partsWeightRange && (
                        <p className="muted" style={{ fontSize: '0.78rem' }}>
                          {t('garage.partsEstimate', {
                            hpRange: `${specs.partsHpRange[0]}–${specs.partsHpRange[1]}`,
                            kgRange: `${specs.partsWeightRange[0]}–${specs.partsWeightRange[1]}`,
                          })}
                        </p>
                      )}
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
                      <h4 style={{ margin: '10px 0 6px' }}>{t('garage.partsTitle')}</h4>
                      <div className="form-row">
                        <div className="field">
                          <label>{t('parts.engineStage')}</label>
                          <select value={car.upgrades.engineStage} onChange={(e) => onUpdateCar({ ...car, upgrades: { ...car.upgrades, engineStage: Number(e.target.value) as 0|1|2|3 } })}>
                            {[0,1,2,3].map((v) => <option key={v} value={v}>{v === 0 ? t('garage.stock') : t('garage.stage', { stage: v })}</option>)}
                          </select>
                        </div>
                        <div className="field">
                          <label>{t('parts.exhaust')}</label>
                          <select value={car.upgrades.exhaust} onChange={(e) => onUpdateCar({ ...car, upgrades: { ...car.upgrades, exhaust: e.target.value as typeof car.upgrades.exhaust } })}>
                            <option value="stock">{t('garage.stock')}</option>
                            <option value="sports">{t('parts.exhaustSports')}</option>
                            <option value="semi">{t('parts.exhaustSemi')}</option>
                            <option value="racing">{t('parts.exhaustRacing')}</option>
                          </select>
                        </div>
                        <div className="field">
                          <label>{t('parts.turboStage')}</label>
                          <select value={car.upgrades.turboStage ?? (car.upgrades.turboOrSupercharger ? 2 : 0)}
                            onChange={(e) => { const v = Number(e.target.value) as 0|1|2|3|4; onUpdateCar({ ...car, upgrades: { ...car.upgrades, turboStage: v, turboOrSupercharger: v > 0 } }); }}>
                            {[0,1,2,3,4].map((v) => <option key={v} value={v}>{v === 0 ? t('garage.stock') : t('garage.stage', { stage: v })}</option>)}
                          </select>
                        </div>
                        <div className="field">
                          <label>{t('parts.intercooler')}</label>
                          <select value={car.upgrades.intercooler ?? 'stock'} onChange={(e) => onUpdateCar({ ...car, upgrades: { ...car.upgrades, intercooler: e.target.value as 'stock'|'sports'|'racing' } })}>
                            <option value="stock">{t('garage.stock')}</option>
                            <option value="sports">{t('parts.intercoolerSports')}</option>
                            <option value="racing">{t('parts.intercoolerRacing')}</option>
                          </select>
                        </div>
                      </div>
                      <div className="form-row">
                        <div className="field">
                          <label>{t('parts.lsd')}</label>
                          <select value={car.upgrades.lsd ?? 'stock'} onChange={(e) => onUpdateCar({ ...car, upgrades: { ...car.upgrades, lsd: e.target.value as NonNullable<typeof car.upgrades.lsd> } })}>
                            <option value="stock">{t('garage.stock')}</option>
                            <option value="1way">{t('parts.lsd1way')}</option>
                            <option value="1.5way">{t('parts.lsd15way')}</option>
                            <option value="2way">{t('parts.lsd2way')}</option>
                            <option value="full">{t('parts.lsdFull')}</option>
                          </select>
                        </div>
                        <div className="field">
                          <label>{t('parts.clutch')}</label>
                          <select value={car.upgrades.clutchStage ?? 0} onChange={(e) => onUpdateCar({ ...car, upgrades: { ...car.upgrades, clutchStage: Number(e.target.value) as 0|1|2|3 } })}>
                            {[0,1,2,3].map((v) => <option key={v} value={v}>{v === 0 ? t('garage.stock') : t('garage.stage', { stage: v })}</option>)}
                          </select>
                        </div>
                        <div className="field">
                          <label>{t('parts.flywheel')}</label>
                          <select value={car.upgrades.flywheelStage ?? 0} onChange={(e) => onUpdateCar({ ...car, upgrades: { ...car.upgrades, flywheelStage: Number(e.target.value) as 0|1|2|3 } })}>
                            {[0,1,2,3].map((v) => <option key={v} value={v}>{v === 0 ? t('garage.stock') : t('garage.stage', { stage: v })}</option>)}
                          </select>
                        </div>
                      </div>
                      <div className="tag-row" style={{ gap: 12 }}>
                        {([
                          ['ecuChip', t('parts.ecu')],
                          ['intake', t('parts.intake')],
                          ['supercharger', t('parts.supercharger')],
                          ['brakes', t('parts.brakes')],
                          ['suspension', t('parts.suspension')],
                          ['customTransmission', t('parts.transmission')],
                          ['wingDownforce', t('parts.wing')],
                          ['nitrous', t('garage.nitrous')],
                          ['awdSwapSpecII', t('garage.awdSwap')],
                        ] as const).map(([field, label]) => (
                          <label key={field} className="checkbox-inline">
                            <input type="checkbox" checked={Boolean(car.upgrades[field])}
                              onChange={(e) => onUpdateCar({ ...car, upgrades: { ...car.upgrades, [field]: e.target.checked } })} />
                            {label}
                          </label>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {addOpen && (
      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title">
            <Plus size={18} color="var(--md-primary)" /> {t('garage.addTitle')}
          </h2>
          <button type="button" className="btn" onClick={() => setShowAdd(false)}>
            {t('garage.closeAdd')}
          </button>
        </div>

        {feedback && <div className={`alert ${feedback.type}`}>{feedback.text}</div>}

        <CarPicker catalog={catalog} selectedId={effectiveSelectedId} onSelect={setSelectedCatalogId} />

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
      )}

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
                  {cat && <CarVisual car={cat} className="car-visual card-visual" />}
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
