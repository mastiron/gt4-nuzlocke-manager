import { useState } from 'react';
import { PlusCircle } from 'lucide-react';
import type { Aspiration, CarClass, CatalogCar, Drivetrain, Region } from '../domain/types';

interface QuickAddCatalogCarProps {
  onAddCustomCar: (car: CatalogCar) => void;
}

export function QuickAddCatalogCar({ onAddCustomCar }: QuickAddCatalogCarProps) {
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
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!open) {
    return (
      <button type="button" className="btn" onClick={() => setOpen(true)}>
        <PlusCircle size={15} /> Non trovi un&apos;auto? Aggiungila al catalogo locale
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
        <strong style={{ fontSize: '0.92rem' }}>Aggiungi nuova vettura al catalogo locale (stato: unverified)</strong>
        <button type="button" className="btn" onClick={() => setOpen(false)}>Chiudi</button>
      </div>

      {feedback && <div className="alert success">{feedback}</div>}

      <div className="form-row">
        <div className="field">
          <label>Nome completo auto (es. Suzuki ESCUDO Dirt Trial Car &apos;98)</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Marca Modello 'AA"
          />
        </div>
        <div className="field">
          <label>Costruttore</label>
          <input
            type="text"
            value={manufacturer}
            onChange={(e) => setManufacturer(e.target.value)}
            placeholder="es. Suzuki"
          />
        </div>
        <div className="field">
          <label>Anno</label>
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
          <label>Regione</label>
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
          <label>Trazione</label>
          <select value={drivetrain} onChange={(e) => setDrivetrain(e.target.value as Drivetrain)}>
            <option value="FF">FF</option>
            <option value="FR">FR</option>
            <option value="MR">MR</option>
            <option value="RR">RR</option>
            <option value="4WD">4WD</option>
          </select>
        </div>
        <div className="field">
          <label>Aspirazione</label>
          <select value={aspiration} onChange={(e) => setAspiration(e.target.value as Aspiration)}>
            <option value="NA">NA</option>
            <option value="Turbo">Turbo</option>
            <option value="Supercharged">Supercharged</option>
            <option value="Electric">Electric</option>
            <option value="Hybrid">Hybrid</option>
          </select>
        </div>
        <div className="field">
          <label>Classe</label>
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
          <label>CV stock (opzionale)</label>
          <input
            type="number"
            placeholder="lascia vuoto se non verificato"
            value={baseHp}
            onChange={(e) => setBaseHp(e.target.value)}
          />
        </div>
        <div className="field">
          <label>Peso kg (opzionale)</label>
          <input
            type="number"
            placeholder="lascia vuoto se non verificato"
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

          const newEntry: CatalogCar = {
            id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: cleanName,
            manufacturer: cleanMfg,
            year,
            region,
            drivetrain,
            aspiration,
            carClass,
            baseHp: baseHp.trim() ? Number(baseHp) : null,
            baseWeightKg: baseWeightKg.trim() ? Number(baseWeightKg) : null,
            verificationStatus: 'unverified',
            sourceNote: 'Aggiunta manualmente dall’utente nel catalogo locale (non verificata da GTSpecDB).',
          };

          onAddCustomCar(newEntry);
          setFeedback(`"${cleanName}" aggiunta al catalogo locale! Ora puoi selezionarla nel menu a tendina.`);
          setName('');
          setManufacturer('');
          setBaseHp('');
          setBaseWeightKg('');
        }}
      >
        Salva nel Catalogo Locale
      </button>
    </div>
  );
}
