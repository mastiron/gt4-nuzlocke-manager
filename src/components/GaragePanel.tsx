import { useMemo, useState } from 'react';
import { Car, Plus, Skull, Archive, Wrench } from 'lucide-react';
import { getTireLabel } from '../domain/raceEngineer';
import { QuickAddCatalogCar } from './QuickAddCatalogCar';
import type {
  CarAcquisitionSource,
  CatalogCar,
  GarageCar,
  NuzlockeRules,
  TireCompound,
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

  const aliveCars = garage.filter((c) => c.status === 'alive');
  const deadOrRetired = garage.filter((c) => c.status !== 'alive');

  return (
    <div>
      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title">
            <Plus size={18} color="#f6c75e" /> Aggiungi Auto dal Catalogo
          </h2>
          <span className={`pill ${aliveCars.length >= rules.maxAliveCars ? 'bad' : 'ok'}`}>
            Auto vive: {aliveCars.length} / {rules.maxAliveCars}
          </span>
        </div>

        {feedback && <div className={`alert ${feedback.type}`}>{feedback.text}</div>}

        <div className="form-row">
          <div className="field">
            <label>Cerca nel catalogo GT4 Spec II v1.10</label>
            <input
              type="text"
              placeholder="es. Civic, M3, 4WD, EU, Eclipse..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="field">
            <label>Vettura (selezione da catalogo)</label>
            <select
              value={selectedCatalogId}
              onChange={(e) => setSelectedCatalogId(e.target.value)}
            >
              {filteredCatalog.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} [{c.drivetrain} · {c.region} · {c.carClass}]
                  {c.isSpecIINewV110 ? ' ★ v1.10' : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-row">
          <div className="field">
            <label>Provenienza</label>
            <select value={source} onChange={(e) => setSource(e.target.value as CarAcquisitionSource)}>
              <option value="event_prize">Premio Evento (Randomizer)</option>
              <option value="starter_B">Patente Starter B</option>
              <option value="starter_A">Patente Starter A</option>
              <option value="starter_IB">Patente Starter IB</option>
              <option value="starter_IA">Patente Starter IA</option>
              <option value="dealership">Concessionario (Nuova)</option>
              <option value="used">Auto Usate</option>
              <option value="other">Altro</option>
            </select>
          </div>
          <div className="field">
            <label>Dettaglio fonte (opzionale)</label>
            <input
              type="text"
              placeholder="es. Sunday Cup"
              value={sourceDetail}
              onChange={(e) => setSourceDetail(e.target.value)}
            />
          </div>
          <div className="field">
            <label>Soprannome (opzionale)</label>
            <input
              type="text"
              placeholder="es. La Freccia"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
            />
          </div>
        </div>

        <button
          type="button"
          className="btn primary"
          onClick={() => {
            const targetId = selectedCatalogId || filteredCatalog[0]?.id;
            if (!targetId) {
              setFeedback({ type: 'error', text: 'Seleziona una vettura valida dal catalogo.' });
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
              setFeedback({ type: 'success', text: 'Auto aggiunta al garage attivo.' });
            } else {
              setFeedback({ type: 'error', text: res.error ?? 'Impossibile aggiungere l’auto.' });
            }
          }}
        >
          <Plus size={16} /> Aggiungi al Garage
        </button>

        <div style={{ marginTop: 12 }}>
          <QuickAddCatalogCar onAddCustomCar={onAddCustomCatalogCar} />
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title">
            <Car size={18} color="#f6c75e" /> Garage Attivo ({aliveCars.length}/{rules.maxAliveCars})
          </h2>
        </div>

        {aliveCars.length === 0 ? (
          <p className="muted">Nessuna auto viva nel garage. Assegna le 4 patenti starter o aggiungi un&apos;auto dal catalogo qui sopra.</p>
        ) : (
          <div className="grid-2">
            {aliveCars.map((car) => {
              const cat = catalog.find((c) => c.id === car.catalogCarId);
              if (!cat) return null;
              const isEditing = editingId === car.id;

              return (
                <div key={car.id} className="car-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <div>
                      <h3 className="car-title">{car.nickname ? `${car.nickname} — ${cat.name}` : cat.name}</h3>
                      <div className="muted">
                        Fonte: {car.source} {car.sourceDetail ? `(${car.sourceDetail})` : ''}
                      </div>
                    </div>
                    <span className="pill ok">Viva</span>
                  </div>

                  <div className="tag-row">
                    <span className={`tag ${cat.verificationStatus}`}>{cat.verificationStatus}</span>
                    <span className="tag">{cat.region}</span>
                    <span className="tag">{car.upgrades.awdSwapSpecII ? '4WD (Swap)' : cat.drivetrain}</span>
                    <span className="tag">{cat.aspiration}</span>
                    <span className="tag">{cat.carClass}</span>
                    {cat.isSpecIINewV110 && <span className="tag gold">Nuova v1.10</span>}
                  </div>

                  <div className="muted" style={{ fontSize: '0.82rem' }}>
                    <strong>Potenza:</strong> {car.currentHp ?? 'N/D'} HP · <strong>Peso:</strong> {car.currentWeightKg ?? 'N/D'} kg ·{' '}
                    <strong>Gomme Ant:</strong> {getTireLabel(car.frontTire)}
                  </div>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => setEditingId(isEditing ? null : car.id)}
                    >
                      <Wrench size={14} /> {isEditing ? 'Chiudi setup' : 'Modifica setup'}
                    </button>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => onRetireCar(car.id, 'Ritirata manualmente dal giocatore')}
                    >
                      <Archive size={14} /> Ritira
                    </button>
                    <button
                      type="button"
                      className="btn danger"
                      onClick={() => onEliminateCar(car.id, 'Eliminazione manuale / regola Nuzlocke')}
                    >
                      <Skull size={14} /> Elimina
                    </button>
                  </div>

                  {isEditing && (
                    <div style={{ borderTop: '1px solid rgba(148,163,184,0.18)', paddingTop: 10 }}>
                      <div className="form-row">
                        <div className="field">
                          <label>CV attuali</label>
                          <input
                            type="number"
                            value={car.currentHp ?? ''}
                            placeholder="es. 240"
                            onChange={(e) =>
                              onUpdateCar({
                                ...car,
                                currentHp: e.target.value ? Number(e.target.value) : null,
                              })
                            }
                          />
                        </div>
                        <div className="field">
                          <label>Peso attuale (kg)</label>
                          <input
                            type="number"
                            value={car.currentWeightKg ?? ''}
                            placeholder="es. 1150"
                            onChange={(e) =>
                              onUpdateCar({
                                ...car,
                                currentWeightKg: e.target.value ? Number(e.target.value) : null,
                              })
                            }
                          />
                        </div>
                      </div>
                      <div className="form-row">
                        <div className="field">
                          <label>Gomme Anteriori (chiave per A-Spec)</label>
                          <select
                            value={car.frontTire}
                            onChange={(e) =>
                              onUpdateCar({ ...car, frontTire: e.target.value as TireCompound })
                            }
                          >
                            {TIRE_OPTIONS.map((t) => (
                              <option key={t} value={t}>{getTireLabel(t)}</option>
                            ))}
                          </select>
                        </div>
                        <div className="field">
                          <label>Gomme Posteriori</label>
                          <select
                            value={car.rearTire}
                            onChange={(e) =>
                              onUpdateCar({ ...car, rearTire: e.target.value as TireCompound })
                            }
                          >
                            {TIRE_OPTIONS.map((t) => (
                              <option key={t} value={t}>{getTireLabel(t)}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <div className="form-row">
                        <div className="field">
                          <label>Downforce (0–100)</label>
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
                          <label>Alleggerimento (Stage 0–3)</label>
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
                            <option value={0}>Stock</option>
                            <option value={1}>Stage 1</option>
                            <option value={2}>Stage 2</option>
                            <option value={3}>Stage 3</option>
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
                          Turbo / Compressore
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
                          Nitro (N2O)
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
                          AWD Swap (Spec II v1.10)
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
              <Skull size={18} color="#ef4444" /> Cimitero &amp; Auto Ritirate ({deadOrRetired.length})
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
                      {car.status === 'dead' ? 'Eliminata' : 'Ritirata'}
                    </span>
                  </div>
                  <div className="muted">{car.eliminationReason ?? 'Nessun dettaglio.'}</div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
