import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useI18n } from '../i18n';
import type { CatalogCar, GarageCar } from '../domain/types';

export interface RecordRaceParams {
  eventId: string;
  garageCarId: string;
  position?: number;
  aspecPoints?: number;
  dnf: boolean;
  markEventCompleted: boolean;
  notes?: string;
}

interface Props {
  eventId: string;
  garage: GarageCar[];
  catalog: CatalogCar[];
  defaultCarId?: string;
  onRecordRace: (params: RecordRaceParams) => { ok: boolean; error?: string; eliminatedCar?: boolean };
  onDone?: () => void;
}

/** Shared "mark race done with the car used" form (Events + Race Engineer). */
export function RecordRaceForm({ eventId, garage, catalog, defaultCarId, onRecordRace, onDone }: Props) {
  const { t } = useI18n();
  const aliveCars = garage.filter((c) => c.status === 'alive');
  const [carId, setCarId] = useState(defaultCarId ?? aliveCars[0]?.id ?? '');
  const [position, setPosition] = useState('');
  const [aspec, setAspec] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error' | 'warning'; text: string } | null>(null);

  if (aliveCars.length === 0) return <div className="alert warning">{t('record.noAliveCars')}</div>;
  const chosenCarId = aliveCars.some((c) => c.id === carId) ? carId : aliveCars[0].id;

  return (
    <div className="record-race-form">
      {feedback && <div className={`alert ${feedback.type}`}>{feedback.text}</div>}
      <div className="form-row">
        <div className="field">
          <label>{t('record.carLabel')}</label>
          <select value={chosenCarId} onChange={(e) => setCarId(e.target.value)}>
            {aliveCars.map((car) => {
              const cat = catalog.find((c) => c.id === car.catalogCarId);
              return (
                <option key={car.id} value={car.id}>
                  {car.nickname ? `${car.nickname} (${cat?.name})` : cat?.name ?? car.catalogCarId}
                </option>
              );
            })}
          </select>
        </div>
        <div className="field">
          <label>{t('record.positionOptional')}</label>
          <input type="number" min={1} max={6} inputMode="numeric" placeholder="1"
            value={position} onChange={(e) => setPosition(e.target.value)} />
        </div>
        <div className="field">
          <label>{t('record.aspecOptional')}</label>
          <input type="number" min={0} max={250} inputMode="numeric" placeholder="100"
            value={aspec} onChange={(e) => setAspec(e.target.value)} />
        </div>
      </div>
      <button
        type="button"
        className="btn success"
        onClick={() => {
          const pos = position.trim() ? Math.max(1, Math.min(6, Number(position) || 1)) : undefined;
          const pts = aspec.trim() ? Math.max(0, Math.min(250, Number(aspec) || 0)) : undefined;
          const res = onRecordRace({
            eventId,
            garageCarId: chosenCarId,
            position: pos,
            aspecPoints: pts,
            dnf: false,
            markEventCompleted: pos === undefined || pos === 1,
          });
          if (!res.ok) setFeedback({ type: 'error', text: res.error ?? t('log.recordError') });
          else if (res.eliminatedCar) setFeedback({ type: 'warning', text: t('log.eliminatedFeedback') });
          else {
            setFeedback({ type: 'success', text: t('record.saved') });
            onDone?.();
          }
        }}
      >
        <CheckCircle2 size={16} /> {t('record.save')}
      </button>
    </div>
  );
}
