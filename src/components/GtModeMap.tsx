import { useState } from 'react';
import { MapPin, Car, Award, Flag, Wrench, ScrollText, Image as ImageIcon } from 'lucide-react';
import type { RunStats } from '../domain/stats';
import { useI18n } from '../i18n';
import type { CatalogCar, GameEvent, GarageCar } from '../domain/types';
import { CarVisual } from './ManufacturerLogo';

export type AppTab = 'map' | 'licenses' | 'garage' | 'events' | 'engineer' | 'log' | 'settings';

interface GtModeMapProps {
  stats: RunStats;
  maxAliveCars: number;
  garage?: GarageCar[];
  catalog?: CatalogCar[];
  nextEvent?: GameEvent | null;
  onNavigate: (tab: AppTab) => void;
}

export function GtModeMap({ stats, maxAliveCars, garage = [], catalog = [], nextEvent = null, onNavigate }: GtModeMapProps) {
  const { t } = useI18n();
  const [imageMissing, setImageMissing] = useState(false);

  const aliveCars = garage.filter((c) => c.status === 'alive');

  return (
    <div>
      <section className="panel next-race-panel">
        <div className="panel-header" style={{ marginBottom: 8 }}>
          <h2 className="panel-title"><Flag size={18} color="var(--md-primary)" /> {t('home.nextRace')}</h2>
          <button type="button" className="btn primary" onClick={() => onNavigate('events')}>
            {t('home.openEvents')}
          </button>
        </div>
        {nextEvent ? (
          <p className="next-race-name">
            {nextEvent.name} <span className="muted">· {nextEvent.category} · {nextEvent.surface}</span>
          </p>
        ) : (
          <p className="muted">{t('home.nextRaceDone')}</p>
        )}
        <div className="garage-slots" aria-label={t('home.garageSlots')}>
          {Array.from({ length: maxAliveCars }, (_, i) => {
            const slotCar = aliveCars[i];
            const slotCat = slotCar ? catalog.find((c) => c.id === slotCar.catalogCarId) : undefined;
            return (
              <button
                key={i}
                type="button"
                className={`garage-slot ${slotCar ? 'filled' : 'empty'}`}
                onClick={() => onNavigate('garage')}
              >
                {slotCat ? <CarVisual car={slotCat} compact /> : <span className="slot-empty-label">{t('home.slotEmpty')}</span>}
                <span className="slot-name">{slotCar ? (slotCar.nickname || slotCat?.name || '') : `${i + 1}`}</span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid-stats">
        <div className="stat-card">
          <div className="stat-label">{t('home.aliveCars')}</div>
          <div className="stat-value gold">
            {stats.aliveCars} / {maxAliveCars}
          </div>
          <div className="muted">{t('home.eliminatedRetired', { dead: stats.deadCars, retired: stats.retiredCars })}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">{t('home.starterLicenses')}</div>
          <div className="stat-value">
            {stats.starterLicensesDone} / {stats.starterLicensesTotal}
          </div>
          <div className="muted">{t('home.starterLicensesSub')}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">{t('home.completion')}</div>
          <div className="stat-value gold">{stats.completionPercent}%</div>
          <div className="muted">
            {t('home.eventsCount', { done: stats.completedEvents100, total: stats.totalEvents100 })}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">{t('home.raceRecord')}</div>
          <div className="stat-value">
            {t('home.winsLosses', { wins: stats.wins, losses: stats.losses + stats.dnfs })}
          </div>
          <div className="muted">{t('home.averageASpec', { points: stats.averageASpecPoints })}</div>
        </div>
      </div>

      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title">
            <MapPin size={18} color="var(--md-primary)" /> {t('home.mapTitle')}
          </h2>
          <span className="tag gold">{t('home.mapTag')}</span>
        </div>

        <div className="map-frame">
          {!imageMissing ? (
            <>
              <img
                src="/assets/gt4-mode-map.png"
                alt={t('home.mapAlt')}
                className="map-image"
                onError={() => setImageMissing(true)}
              />
              <button
                type="button"
                className="map-hotspot"
                style={{ left: '50%', top: '48%' }}
                onClick={() => onNavigate('garage')}
              >
                {t('home.hotspotGarage')}
              </button>
              <button
                type="button"
                className="map-hotspot"
                style={{ left: '26%', top: '28%' }}
                onClick={() => onNavigate('licenses')}
              >
                {t('home.hotspotLicenses')}
              </button>
              <button
                type="button"
                className="map-hotspot"
                style={{ left: '72%', top: '30%' }}
                onClick={() => onNavigate('events')}
              >
                {t('home.hotspotEvents')}
              </button>
              <button
                type="button"
                className="map-hotspot"
                style={{ left: '28%', top: '72%' }}
                onClick={() => onNavigate('engineer')}
              >
                {t('home.hotspotEngineer')}
              </button>
              <button
                type="button"
                className="map-hotspot"
                style={{ left: '74%', top: '72%' }}
                onClick={() => onNavigate('log')}
              >
                {t('home.hotspotLog')}
              </button>
            </>
          ) : (
            <div className="map-placeholder">
              <ImageIcon size={40} color="var(--md-primary)" />
              <div style={{ fontWeight: 700, fontSize: '1.02rem' }}>
                {t('home.mapMissingTitle')}
              </div>
              <p className="muted" style={{ maxWidth: 560, margin: 0 }}>
                {t('home.mapMissingHelp')}
              </p>
              <code
                style={{
                  background: '#090e18',
                  border: '1px solid rgba(246,199,94,0.4)',
                  borderRadius: 8,
                  padding: '8px 12px',
                  color: 'var(--md-primary)',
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
                {t('home.mapRetry')}
              </button>
            </div>
          )}
        </div>

        <div className="grid-3" style={{ marginTop: 14 }}>
          <button type="button" className="btn" onClick={() => onNavigate('licenses')}>
            <Award size={16} /> {t('home.quickLicenses')}
          </button>
          <button type="button" className="btn" onClick={() => onNavigate('garage')}>
            <Car size={16} /> {t('home.quickGarage', { alive: stats.aliveCars, max: maxAliveCars })}
          </button>
          <button type="button" className="btn" onClick={() => onNavigate('events')}>
            <Flag size={16} /> {t('home.quickEvents')}
          </button>
          <button type="button" className="btn" onClick={() => onNavigate('engineer')}>
            <Wrench size={16} /> {t('home.quickEngineer')}
          </button>
          <button type="button" className="btn" onClick={() => onNavigate('log')}>
            <ScrollText size={16} /> {t('home.quickLog')}
          </button>
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <h3 className="panel-title">{t('home.byCategory')}</h3>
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
