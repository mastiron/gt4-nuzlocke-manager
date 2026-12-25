import { useState } from 'react';
import { Award, CheckCircle2 } from 'lucide-react';
import { STARTER_LICENSES } from '../data/licenses';
import { QuickAddCatalogCar } from './QuickAddCatalogCar';
import type {
  CatalogCar,
  GarageCar,
  MedalTier,
  StarterLicenseId,
  StarterLicenseProgress,
} from '../domain/types';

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
  const [selectedCarByLicense, setSelectedCarByLicense] = useState<Record<string, string>>({});
  const [medalByLicense, setMedalByLicense] = useState<Record<string, MedalTier>>({});
  const [nicknameByLicense, setNicknameByLicense] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  return (
    <section className="panel">
      <div className="panel-header">
        <h2 className="panel-title">
          <Award size={18} color="#f6c75e" /> Patenti Starter (B, A, IB, IA — Premio Bronzo)
        </h2>
        <span className="tag gold">Selezione obbligatoria da catalogo</span>
      </div>

      <p className="muted" style={{ marginTop: 0 }}>
        Ogni patente starter sblocca una vettura del pool Randomizer. Seleziona l&apos;auto direttamente dal catalogo GT4 Spec II v1.10 (nessun inserimento manuale obbligatorio).
      </p>

      {feedback && (
        <div className={`alert ${feedback.type}`}>{feedback.text}</div>
      )}

      <div className="grid-2">
        {STARTER_LICENSES.map((lic) => {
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
                <span className="tag verified">Verificata</span>
                <span className="tag gold">Target: Bronzo</span>
              </div>

              <div className="muted" style={{ fontSize: '0.78rem' }}>
                {lic.vanillaBronzePrizeNote}
              </div>

              {assignedCar && assignedCatalog ? (
                <div className="alert success" style={{ marginBottom: 0 }}>
                  <strong>Auto assegnata:</strong> {assignedCar.nickname ? `${assignedCar.nickname} (${assignedCatalog.name})` : assignedCatalog.name}
                  {' · '}
                  Medaglia: <strong>{progress?.medal}</strong>
                  {' · '}
                  Stato: <strong>{assignedCar.status === 'alive' ? 'Viva' : assignedCar.status}</strong>
                </div>
              ) : (
                <>
                  <div className="form-row" style={{ marginBottom: 0 }}>
                    <div className="field">
                      <label>Auto Premio Randomizer (da catalogo)</label>
                      <select
                        value={selectedCarId}
                        onChange={(e) =>
                          setSelectedCarByLicense((prev) => ({ ...prev, [lic.id]: e.target.value }))
                        }
                      >
                        {catalog.map((car) => (
                          <option key={car.id} value={car.id}>
                            {car.name} [{car.drivetrain} · {car.region}]
                            {car.isSpecIINewV110 ? ' ★ v1.10' : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="form-row" style={{ marginBottom: 0 }}>
                    <div className="field">
                      <label>Medaglia ottenuta</label>
                      <select
                        value={selectedMedal}
                        onChange={(e) =>
                          setMedalByLicense((prev) => ({
                            ...prev,
                            [lic.id]: e.target.value as MedalTier,
                          }))
                        }
                      >
                        <option value="bronze">Bronzo (starter)</option>
                        <option value="silver">Argento</option>
                        <option value="gold">Oro</option>
                      </select>
                    </div>
                    <div className="field">
                      <label>Soprannome (opzionale)</label>
                      <input
                        type="text"
                        placeholder="es. Prima Stella"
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
                          text: `Patente ${lic.id} registrata e auto aggiunta al garage!`,
                        });
                      } else {
                        setFeedback({
                          type: 'error',
                          text: res.error ?? 'Impossibile assegnare la patente.',
                        });
                      }
                    }}
                  >
                    Registra Patente {lic.id} &amp; Aggiungi Auto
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
