import { useState } from 'react';
import { MapPin, Car, Award, Flag, Wrench, ScrollText, Image as ImageIcon } from 'lucide-react';
import type { RunStats } from '../domain/stats';
import { useI18n } from '../i18n';

export type AppTab = 'map' | 'licenses' | 'garage' | 'events' | 'engineer' | 'log' | 'settings';

interface GtModeMapProps {
  stats: RunStats;
  maxAliveCars: number;
  onNavigate: (tab: AppTab) => void;
}

export function GtModeMap({ stats, maxAliveCars, onNavigate }: GtModeMapProps) {
  const { t } = useI18n();
  const [imageMissing, setImageMissing] = useState(false);

  return (
    <div>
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
            <MapPin size={18} color="#f6c75e" /> {t('home.mapTitle')}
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
              <ImageIcon size={40} color="#f6c75e" />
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
