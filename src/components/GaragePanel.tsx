import { useState } from 'react';
import { Car, Plus, Skull, Archive, Wrench } from 'lucide-react';
import { getTireLabel } from '../domain/raceEngineer';
import { computeEffectiveSpecs } from '../domain/parts';
import { PART_CATALOG, recommendNextUpgrades } from '../domain/upgradeCatalog';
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

/** Parts grouped the way a player thinks: engine, transmission, chassis, tires. */
const PART_GROUPS: Array<{ key: MessageKey; ids: string[] }> = [
  { key: 'parts.groupEngine', ids: ['engine', 'turbo', 'supercharger', 'ecu', 'intake', 'exhaust', 'intercooler', 'portPolish', 'engineBalancing', 'displacementUp', 'nitrous'] },
  { key: 'parts.groupTransmission', ids: ['transmission', 'lsd', 'clutch', 'flywheel', 'carbonDriveshaft', 'vcd', 'awdSwap'] },
  { key: 'parts.groupChassis', ids: ['weight', 'suspension', 'brakes', 'brakeController', 'wing', 'rollCage', 'rigidity'] },
  { key: 'parts.groupTires', ids: [] },
];

function partOptionLabel(
  opt: string,
  kind: 'stage' | 'level' | 'toggle',
  t: (key: MessageKey, params?: Record<string, string | number>) => string,
): string {
  if (kind === 'stage') return opt === '0' ? t('garage.stock') : t('garage.stage', { stage: opt });
  switch (opt) {
    case 'stock': return t('garage.stock');
    case 'sports': return t('parts.levelSports');
    case 'semi': return t('parts.levelSemi');
    case 'full': return t('parts.levelFull');
    case 'close': return t('parts.levelClose');
    case 'superClose': return t('parts.levelSuperClose');
    case 'racing': return t('parts.exhaustRacing');
    case '1way': return t('parts.lsd1way');
    case '1.5way': return t('parts.lsd15way');
    case '2way': return t('parts.lsd2way');
    default: return opt;
  }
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
                    {(car.upgrades.awdSwapSpecII || cat.drivetrain !== 'Unknown') && (
                      <span className="tag">{car.upgrades.awdSwapSpecII ? '4WD (Swap)' : cat.drivetrain}</span>
                    )}
                    {cat.aspiration !== 'Unknown' && <span className="tag">{cat.aspiration}</span>}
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

                  <div className="upgrade-recommended" aria-label={t('upgrade.recommendedTitle')}>
                    <strong>{t('upgrade.recommendedTitle')}</strong>
                    {(() => {
                      const recs = recommendNextUpgrades(car, cat, 3);
                      return recs.length === 0 ? (
                        <div className="muted">{t('upgrade.recommendedEmpty')}</div>
                      ) : (
                        <ol className="upgrade-plan">
                          {recs.map((r) => {
                            const def = PART_CATALOG.find((d) => d.id === r.partId);
                            return (
                              <li key={r.partId}>
                                <span className="upgrade-step-name">
                                  {def ? t(`parts.${def.labelKey}` as MessageKey) : r.partId}
                                  {def?.kind === 'stage' ? ` ${t('garage.stage', { stage: r.nextValue })}` : ''}
                                  {' · '}{t(`upgrade.reason.${r.reasonCode}` as MessageKey)}
                                  {r.status === 'verify' ? ` · ${t('parts.statusVerify')}` : ''}
                                </span>
                                {r.projectedHp !== null && r.projectedWeightKg !== null && (
                                  <span className="upgrade-step-projection">
                                    {t('upgrade.nextProjected', { hp: r.projectedHp, kg: r.projectedWeightKg })}
                                  </span>
                                )}
                              </li>
                            );
                          })}
                        </ol>
                      );
                    })()}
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
                    <div className="setup-editor">
                      <p className="muted setup-hint">{t('garage.upgradeHint')}</p>
                      {(() => {
                        const fitted = PART_CATALOG.filter((def) => {
                          const v = def.get(car);
                          return v !== '0' && v !== 'stock' && v !== 'false';
                        }).length;
                        return (
                          <p className="parts-summary">
                            {fitted > 0
                              ? t('parts.installedSummary', { count: fitted })
                              : t('parts.noneFitted')}
                          </p>
                        );
                      })()}

                      {PART_GROUPS.map((group, groupIdx) => (
                        <details key={group.key} className="parts-group" open={groupIdx === 0}>
                          <summary className="parts-group-summary">
                            {t(group.key)}
                            <span className="muted">
                              {' · '}
                              {group.ids.filter((id) => {
                                const def = PART_CATALOG.find((d) => d.id === id);
                                if (!def) return false;
                                const v = def.get(car);
                                return v !== '0' && v !== 'stock' && v !== 'false';
                              }).length}
                            </span>
                          </summary>
                          <div className="parts-list">
                            {group.ids.map((id) => {
                              const def = PART_CATALOG.find((d) => d.id === id);
                              if (!def) return null;
                              const status = def.status(cat, car);
                              const disabled = status === 'unavailable' || status === 'factory';
                              const value = def.get(car);
                              const label = t(`parts.${def.labelKey}` as MessageKey);
                              const statusLabel = t(
                                `parts.status${status[0].toUpperCase()}${status.slice(1)}` as MessageKey,
                              );
                              return (
                                <div key={def.id} className={`part-row${disabled ? ' part-row-disabled' : ''}`}>
                                  <div className="part-row-head">
                                    <span className="part-name">{label}</span>
                                    <span className={`status-chip status-${status}`}>{statusLabel}</span>
                                  </div>
                                  {def.kind === 'toggle' ? (
                                    <label className="part-toggle">
                                      <input
                                        type="checkbox"
                                        disabled={disabled}
                                        checked={status === 'factory' ? true : value === 'true'}
                                        onChange={(e) => onUpdateCar(def.set(car, String(e.target.checked)))}
                                      />
                                      <span>{status === 'factory' || value === 'true' ? t('common.fitted') : t('common.notFitted')}</span>
                                    </label>
                                  ) : (
                                    <select
                                      className="part-select"
                                      aria-label={label}
                                      disabled={disabled}
                                      value={status === 'factory' ? def.options![def.options!.length - 1] : value}
                                      onChange={(e) => onUpdateCar(def.set(car, e.target.value))}
                                    >
                                      {def.options!.map((opt) => (
                                        <option key={opt} value={opt}>
                                          {partOptionLabel(opt, def.kind, t)}
                                        </option>
                                      ))}
                                    </select>
                                  )}
                                </div>
                              );
                            })}
                            {group.key === 'parts.groupTires' && (
                              <>
                                <div className="part-row">
                                  <div className="part-row-head">
                                    <span className="part-name">{t('garage.frontTiresLabel')}</span>
                                  </div>
                                  <select
                                    className="part-select"
                                    aria-label={t('garage.frontTiresLabel')}
                                    value={car.frontTire}
                                    onChange={(e) => onUpdateCar({ ...car, frontTire: e.target.value as TireCompound })}
                                  >
                                    {TIRE_OPTIONS.map((tire) => (
                                      <option key={tire} value={tire}>{getTireLabel(tire, locale)}</option>
                                    ))}
                                  </select>
                                </div>
                                <div className="part-row">
                                  <div className="part-row-head">
                                    <span className="part-name">{t('garage.rearTiresLabel')}</span>
                                  </div>
                                  <select
                                    className="part-select"
                                    aria-label={t('garage.rearTiresLabel')}
                                    value={car.rearTire}
                                    onChange={(e) => onUpdateCar({ ...car, rearTire: e.target.value as TireCompound })}
                                  >
                                    {TIRE_OPTIONS.map((tire) => (
                                      <option key={tire} value={tire}>{getTireLabel(tire, locale)}</option>
                                    ))}
                                  </select>
                                </div>
                              </>
                            )}
                            {group.key === 'parts.groupChassis' && (
                              <div className="part-row">
                                <div className="part-row-head">
                                  <span className="part-name">{t('garage.downforce')}</span>
                                </div>
                                <input
                                  className="part-select"
                                  aria-label={t('garage.downforce')}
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
                            )}
                          </div>
                        </details>
                      ))}

                      <details className="parts-group">
                        <summary className="parts-group-summary">{t('garage.valuesTitle')}</summary>
                        <div className="parts-list">
                          <div className="part-row">
                            <div className="part-row-head"><span className="part-name">{t('garage.currentHp')}</span></div>
                            <input className="part-select" type="number" min={1} value={car.currentHp ?? ''} placeholder="240"
                              onChange={(e) => onUpdateCar({ ...car, currentHp: parsePositiveOrNull(e.target.value), specsManualOverride: true })} />
                          </div>
                          <div className="part-row">
                            <div className="part-row-head"><span className="part-name">{t('garage.currentWeight')}</span></div>
                            <input className="part-select" type="number" min={1} value={car.currentWeightKg ?? ''} placeholder="1150"
                              onChange={(e) => onUpdateCar({ ...car, currentWeightKg: parsePositiveOrNull(e.target.value), specsManualOverride: true })} />
                          </div>
                          <div className="part-row">
                            <div className="part-row-head"><span className="part-name">{t('garage.torqueLabel')}</span></div>
                            <input className="part-select" type="number" min={1} value={car.currentTorqueNm ?? ''} placeholder="250"
                              onChange={(e) => onUpdateCar({ ...car, currentTorqueNm: parsePositiveOrNull(e.target.value) })} />
                          </div>
                          <label className="part-toggle">
                            <input type="checkbox" checked={specs.manualOverride}
                              onChange={(e) => onUpdateCar({ ...car, specsManualOverride: e.target.checked })} />
                            <span>{t('garage.manualOverride')}</span>
                          </label>
                          {specs.partsHpRange && specs.partsWeightRange && (
                            <p className="muted setup-hint">
                              {t('garage.partsEstimate', {
                                hpRange: `${specs.partsHpRange[0]}–${specs.partsHpRange[1]}`,
                                kgRange: `${specs.partsWeightRange[0]}–${specs.partsWeightRange[1]}`,
                              })}
                            </p>
                          )}
                        </div>
                      </details>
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
