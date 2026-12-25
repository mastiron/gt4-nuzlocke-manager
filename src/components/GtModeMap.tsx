import { useState } from 'react';
import { MapPin, Car, Award, Flag, Wrench, ScrollText, Image as ImageIcon } from 'lucide-react';
import type { RunStats } from '../domain/stats';

export type AppTab = 'map' | 'licenses' | 'garage' | 'events' | 'engineer' | 'log' | 'settings';

interface GtModeMapProps {
  stats: RunStats;
  maxAliveCars: number;
  onNavigate: (tab: AppTab) => void;
}

export function GtModeMap({ stats, maxAliveCars, onNavigate }: GtModeMapProps) {
  const [imageMissing, setImageMissing] = useState(false);

  return (
    <div>
      <div className="grid-stats">
        <div className="stat-card">
          <div className="stat-label">Auto Vive in Garage</div>
          <div className="stat-value gold">
            {stats.aliveCars} / {maxAliveCars}
          </div>
          <div className="muted">{stats.deadCars} eliminate · {stats.retiredCars} ritirate</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Patenti Starter</div>
          <div className="stat-value">
            {stats.starterLicensesDone} / {stats.starterLicensesTotal}
          </div>
          <div className="muted">B · A · IB · IA (Bronzo+)</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completamento 100%</div>
          <div className="stat-value gold">{stats.completionPercent}%</div>
          <div className="muted">
            {stats.completedEvents100} / {stats.totalEvents100} eventi
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Bilancio Gare</div>
          <div className="stat-value">
            {stats.wins}V · {stats.losses + stats.dnfs}S
          </div>
          <div className="muted">Media A-Spec: {stats.averageASpecPoints} pt</div>
        </div>
      </div>

      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title">
            <MapPin size={18} color="#f6c75e" /> Mappa Gran Turismo 4 — GT Mode
          </h2>
          <span className="tag gold">Immagine originale integrabile</span>
        </div>

        <div className="map-frame">
          {!imageMissing ? (
            <>
              <img
                src="/assets/gt4-mode-map.png"
                alt="Mappa originale Gran Turismo 4 GT Mode"
                className="map-image"
                onError={() => setImageMissing(true)}
              />
              <button
                type="button"
                className="map-hotspot"
                style={{ left: '50%', top: '48%' }}
                onClick={() => onNavigate('garage')}
              >
                Home / Garage
              </button>
              <button
                type="button"
                className="map-hotspot"
                style={{ left: '26%', top: '28%' }}
                onClick={() => onNavigate('licenses')}
              >
                License Center
              </button>
              <button
                type="button"
                className="map-hotspot"
                style={{ left: '72%', top: '30%' }}
                onClick={() => onNavigate('events')}
              >
                Race Events
              </button>
              <button
                type="button"
                className="map-hotspot"
                style={{ left: '28%', top: '72%' }}
                onClick={() => onNavigate('engineer')}
              >
                Race Engineer
              </button>
              <button
                type="button"
                className="map-hotspot"
                style={{ left: '74%', top: '72%' }}
                onClick={() => onNavigate('log')}
              >
                Registro Gare
              </button>
            </>
          ) : (
            <div className="map-placeholder">
              <ImageIcon size={40} color="#f6c75e" />
              <div style={{ fontWeight: 700, fontSize: '1.02rem' }}>
                Slot pronto per l&apos;immagine originale della mappa GT4 Mode
              </div>
              <p className="muted" style={{ maxWidth: 560, margin: 0 }}>
                Per rispettare la regola di non sostituire la mappa con grafiche generiche, copia il tuo file immagine originale in:
              </p>
              <code
                style={{
                  background: '#090e18',
                  border: '1px solid rgba(246,199,94,0.4)',
                  borderRadius: 8,
                  padding: '8px 12px',
                  color: '#f6c75e',
                  fontSize: '0.84rem',
                }}
              >
                gt4-nuzlocke-manager/public/assets/gt4-mode-map.png
              </code>
              <button
                type="button"
                className="btn"
                onClick={() => setImageMissing(false)}
              >
                Riprova a caricare la mappa
              </button>
            </div>
          )}
        </div>

        <div className="grid-3" style={{ marginTop: 14 }}>
          <button type="button" className="btn" onClick={() => onNavigate('licenses')}>
            <Award size={16} /> Patenti Starter (B, A, IB, IA)
          </button>
          <button type="button" className="btn" onClick={() => onNavigate('garage')}>
            <Car size={16} /> Garage ({stats.aliveCars}/{maxAliveCars} vive)
          </button>
          <button type="button" className="btn" onClick={() => onNavigate('events')}>
            <Flag size={16} /> Eventi 100%
          </button>
          <button type="button" className="btn" onClick={() => onNavigate('engineer')}>
            <Wrench size={16} /> Race Engineer
          </button>
          <button type="button" className="btn" onClick={() => onNavigate('log')}>
            <ScrollText size={16} /> Registro &amp; Eliminazioni
          </button>
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <h3 className="panel-title">Avanzamento per categoria (100% GT4 Spec II)</h3>
        </div>
        <div className="progress-bar" style={{ marginBottom: 14 }}>
          <div className="progress-fill" style={{ width: `${stats.completionPercent}%` }} />
        </div>
        <div className="grid-3">
          {stats.byCategory.map((cat) => (
            <div key={cat.category} className="stat-card">
              <div className="stat-label">{cat.category}</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6 }}>
                <strong>
                  {cat.completed} / {cat.total}
                </strong>
                <span className="muted">
                  {Math.round((cat.completed / cat.total) * 100)}%
                </span>
              </div>
              <div className="progress-bar" style={{ marginTop: 6, height: 6 }}>
                <div
                  className="progress-fill"
                  style={{ width: `${(cat.completed / cat.total) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
