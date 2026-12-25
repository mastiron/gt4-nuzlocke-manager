import { useState } from 'react';
import { PlusCircle } from 'lucide-react';
import { useI18n } from '../i18n';
import type { Aspiration, CarClass, CatalogCar, Drivetrain, Region } from '../domain/types';

interface QuickAddCatalogCarProps {
  onAddCustomCar: (car: CatalogCar) => void;
}

/** Vuoto => null (non verificato); presente ma non positivo/numerico => undefined (invalido). */
function parseOptionalPositive(raw: string): number | null | undefined {
  if (!raw.trim()) return null;
  const value = Number(raw);
  return Number.isFinite(value) && value > 0 ? value : undefined;
}

export function QuickAddCatalogCar({ onAddCustomCar }: QuickAddCatalogCarProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [manufacturer, setManufacturer] = useState('');
  const [year, setYear] = useState(2000);
  const [region, setRegion] = useState<Region>('JP');
  const [drivetrain, setDrivetrain] = useState<Drivetrain>('4WD');
  const [aspiration, setAspiration] = useState<Aspiration>('Turbo');
  const [carClass, setCarClass] = useState<CarClass>('Normal');
  const [baseHp, setBaseHp] = useState('');
  const [baseWeightKg, setBaseWeightKg] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  if (!open) {
    return (
      <button type="button" className="btn" onClick={() => setOpen(true)}>
        <PlusCircle size={15} /> {t('quickAdd.open')}
      </button>
    );
  }

  return (
    <div
      style={{
        background: '#0d1526',
        border: '1px solid rgba(246,199,94,0.35)',
        borderRadius: 10,
        padding: 14,
        marginTop: 12,
      }}
    >
      <div className="panel-header" style={{ marginBottom: 10 }}>
        <strong style={{ fontSize: '0.92rem' }}>{t('quickAdd.title')}</strong>
        <button type="button" className="btn" onClick={() => setOpen(false)}>{t('common.close')}</button>
      </div>

      {feedback && <div className={`alert ${feedback.type}`}>{feedback.text}</div>}

      <div className="form-row">
        <div className="field">
          <label>{t('quickAdd.nameLabel')}</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t('quickAdd.namePlaceholder')}
          />
        </div>
        <div className="field">
          <label>{t('quickAdd.manufacturerLabel')}</label>
          <input
            type="text"
            value={manufacturer}
            onChange={(e) => setManufacturer(e.target.value)}
            placeholder={t('quickAdd.manufacturerPlaceholder')}
          />
        </div>
        <div className="field">
          <label>{t('quickAdd.yearLabel')}</label>
          <input
            type="number"
            min={1886}
            max={2030}
            value={year}
            onChange={(e) => setYear(Number(e.target.value) || 2000)}
          />
        </div>
      </div>

      <div className="form-row">
        <div className="field">
          <label>{t('quickAdd.regionLabel')}</label>
          <select value={region} onChange={(e) => setRegion(e.target.value as Region)}>
            <option value="JP">JP</option>
            <option value="EU">EU</option>
            <option value="US">US</option>
            <option value="KR">KR</option>
            <option value="AU">AU</option>
            <option value="OTHER">OTHER</option>
          </select>
        </div>
        <div className="field">
          <label>{t('quickAdd.drivetrainLabel')}</label>
          <select value={drivetrain} onChange={(e) => setDrivetrain(e.target.value as Drivetrain)}>
            <option value="FF">FF</option>
            <option value="FR">FR</option>
            <option value="MR">MR</option>
            <option value="RR">RR</option>
            <option value="4WD">4WD</option>
          </select>
        </div>
        <div className="field">
          <label>{t('quickAdd.aspirationLabel')}</label>
          <select value={aspiration} onChange={(e) => setAspiration(e.target.value as Aspiration)}>
            <option value="NA">NA</option>
            <option value="Turbo">Turbo</option>
            <option value="Supercharged">Supercharged</option>
            <option value="Electric">Electric</option>
            <option value="Hybrid">Hybrid</option>
          </select>
        </div>
        <div className="field">
          <label>{t('quickAdd.classLabel')}</label>
          <select value={carClass} onChange={(e) => setCarClass(e.target.value as CarClass)}>
            <option value="Normal">Normal</option>
            <option value="Tuner">Tuner</option>
            <option value="Race">Race</option>
            <option value="Concept">Concept</option>
            <option value="Classic">Classic</option>
          </select>
        </div>
      </div>

      <div className="form-row">
        <div className="field">
          <label>{t('quickAdd.stockHpLabel')}</label>
          <input
            type="number"
            min={1}
            placeholder={t('quickAdd.leaveEmpty')}
            value={baseHp}
            onChange={(e) => setBaseHp(e.target.value)}
          />
        </div>
        <div className="field">
          <label>{t('quickAdd.weightLabel')}</label>
          <input
            type="number"
            min={1}
            placeholder={t('quickAdd.leaveEmpty')}
            value={baseWeightKg}
            onChange={(e) => setBaseWeightKg(e.target.value)}
          />
        </div>
      </div>

      <button
        type="button"
        className="btn primary"
        onClick={() => {
          const cleanName = name.trim();
          const cleanMfg = manufacturer.trim() || cleanName.split(' ')[0] || 'Custom';
          if (!cleanName) return;

          const parsedHp = parseOptionalPositive(baseHp);
          const parsedWeightKg = parseOptionalPositive(baseWeightKg);
          if (parsedHp === undefined || parsedWeightKg === undefined) {
            setFeedback({ type: 'error', text: t('quickAdd.invalidSpecs') });
            return;
          }

          const newEntry: CatalogCar = {
            id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: cleanName,
            manufacturer: cleanMfg,
            year,
            region,
            drivetrain,
            aspiration,
            carClass,
            baseHp: parsedHp,
            baseWeightKg: parsedWeightKg,
            verificationStatus: 'unverified',
            sourceNote: t('quickAdd.sourceNote'),
          };

          onAddCustomCar(newEntry);
          setFeedback({ type: 'success', text: t('quickAdd.added', { name: cleanName }) });
          setName('');
          setManufacturer('');
          setBaseHp('');
          setBaseWeightKg('');
        }}
      >
        {t('quickAdd.save')}
      </button>
    </div>
  );
}
