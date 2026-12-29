import { Award, Car, Flag, Scale } from 'lucide-react';
import type { RunStats } from '../domain/stats';
import { useI18n } from '../i18n';
import type { CatalogCar, GameEvent, GarageCar } from '../domain/types';
import { CarVisual } from './ManufacturerLogo';

export type AppTab = 'map' | 'licenses' | 'garage' | 'events' | 'engineer' | 'spec' | 'log' | 'settings' | 'more';

interface GtModeMapProps {
  stats: RunStats;
  maxAliveCars: number;
  garage?: GarageCar[];
  catalog?: CatalogCar[];
  nextEvent?: GameEvent | null;
  onNavigate: (tab: AppTab) => void;
}

/**
 * Home: one clear next step (next race), the team, then run numbers.
 * Everything else lives in its own tab; no map, no shortcut wall.
 */
export function GtModeMap({ stats, maxAliveCars, garage = [], catalog = [], nextEvent = null, onNavigate }: GtModeMapProps) {
  const { t } = useI18n();
  const aliveCars = garage.filter((c) => c.status === 'alive');
  const licensesLeft = stats.starterLicensesTotal - stats.starterLicensesDone;

  return (
    <div>
      <section className="panel next-race-panel">
        <div className="panel-header" style={{ marginBottom: 8 }}>
          <h2 className="panel-title"><Flag size={18} /> {t('home.nextRace')}</h2>
        </div>
        {nextEvent ? (
          <>
            <p className="next-race-name">
              {nextEvent.name} <span className="muted">· {nextEvent.category}</span>
            </p>
            <button type="button" className="btn primary btn-block" onClick={() => onNavigate('events')}>
              {t('home.openEvents')}
            </button>
          </>
        ) : (
          <p className="muted">{t('home.nextRaceDone')}</p>
        )}
        {licensesLeft > 0 && (
          <button type="button" className="btn btn-block" style={{ marginTop: 10 }} onClick={() => onNavigate('licenses')}>
            <Award size={16} /> {t('home.quickLicenses')}
          </button>
        )}
      </section>

      <section className="panel next-race-panel">
        <div className="panel-header" style={{ marginBottom: 8 }}>
          <h2 className="panel-title"><Scale size={18} /> {t('home.specTitle')}</h2>
        </div>
        <p className="muted">{t('home.specDesc')}</p>
        <button type="button" className="btn primary btn-block" onClick={() => onNavigate('spec')}>
          {t('home.openSpec')}
        </button>
      </section>

      <section className="panel">
        <div className="panel-header" style={{ marginBottom: 12 }}>
          <h2 className="panel-title"><Car size={18} /> {t('home.garageSlots')}</h2>
          <button type="button" className="btn" onClick={() => onNavigate('garage')}>
            {t('nav.garage')}
          </button>
        </div>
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
          <div className="stat-value gold">{stats.aliveCars} / {maxAliveCars}</div>
          <div className="muted">{t('home.eliminatedRetired', { dead: stats.deadCars, retired: stats.retiredCars })}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">{t('home.completion')}</div>
          <div className="stat-value gold">{stats.completionPercent}%</div>
          <div className="muted">{t('home.eventsCount', { done: stats.completedEvents100, total: stats.totalEvents100 })}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">{t('home.starterLicenses')}</div>
          <div className="stat-value">{stats.starterLicensesDone} / {stats.starterLicensesTotal}</div>
          <div className="muted">{t('home.starterLicensesSub')}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">{t('home.raceRecord')}</div>
          <div className="stat-value">{t('home.winsLosses', { wins: stats.wins, losses: stats.losses + stats.dnfs })}</div>
          <div className="muted">{t('home.averageASpec', { points: stats.averageASpecPoints })}</div>
        </div>
      </div>

      <details className="panel details-panel">
        <summary className="details-summary">{t('home.byCategory')}</summary>
        <div className="progress-bar" style={{ margin: '14px 0' }}>
          <div className="progress-fill" style={{ width: `${stats.completionPercent}%` }} />
        </div>
        <div className="category-progress">
          {stats.byCategory.map((cat) => (
            <div key={cat.category} className="category-progress-row">
              <span>{cat.category}</span>
              <span className="muted">{cat.completed} / {cat.total}</span>
            </div>
          ))}
        </div>
      </details>
    </div>
  );
}
