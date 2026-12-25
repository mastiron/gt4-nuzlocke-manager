import { useMemo, useState } from 'react';
import { ArrowLeft, Check, Search } from 'lucide-react';
import { useI18n, type MessageKey } from '../i18n';
import { groupCarsByManufacturer } from '../domain/carVisual';
import type { CatalogCar, VerificationStatus } from '../domain/types';
import { CarVisual, ManufacturerLogo } from './ManufacturerLogo';

const VERIFICATION_KEYS: Record<VerificationStatus, MessageKey> = {
  verified: 'common.verified',
  partial: 'common.partial',
  unverified: 'common.unverified',
};

interface CarPickerProps {
  catalog: CatalogCar[];
  selectedId: string;
  onSelect: (carId: string) => void;
}

/**
 * Two-level car picker, dealership style: manufacturer tiles first
 * (real make emblems via Simple Icons where available, typographic
 * badge otherwise), then that make's models as typographic cards.
 * Typing in search jumps straight to matching models across all makes.
 */
export function CarPicker({ catalog, selectedId, onSelect }: CarPickerProps) {
  const { t } = useI18n();
  const [make, setMake] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const groups = useMemo(() => groupCarsByManufacturer(catalog), [catalog]);
  const query = search.trim().toLowerCase();

  const visibleCars = useMemo(() => {
    if (query) {
      return catalog.filter(
        (c) =>
          c.name.toLowerCase().includes(query) ||
          c.manufacturer.toLowerCase().includes(query) ||
          c.drivetrain.toLowerCase().includes(query) ||
          c.region.toLowerCase().includes(query),
      );
    }
    if (make) return groups.find((g) => g.manufacturer === make)?.cars ?? [];
    return [];
  }, [catalog, groups, make, query]);

  const selected = catalog.find((c) => c.id === selectedId) ?? null;
  const showModels = Boolean(query) || make !== null;

  const specsLabel = (c: CatalogCar): string => {
    const parts: string[] = [];
    if (c.baseHp !== null) parts.push(`${c.baseHp} HP`);
    if (c.baseWeightKg !== null) parts.push(`${c.baseWeightKg} kg`);
    if (c.baseHp !== null && c.baseWeightKg !== null && c.baseHp > 0) {
      parts.push(`${(c.baseWeightKg / c.baseHp).toFixed(2)} kg/HP`);
    }
    return parts.length > 0 ? parts.join(' · ') : t('common.unknownSpecs');
  };

  return (
    <div className="car-picker">
      <div className="field">
        <label htmlFor="car-picker-search">
          <Search size={14} /> {t('picker.searchLabel')}
        </label>
        <input
          id="car-picker-search"
          type="search"
          inputMode="search"
          placeholder={t('picker.searchPlaceholder')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {selected && (
        <div className="picker-selected" aria-live="polite">
          <Check size={16} />
          <span>
            <strong>{selected.name}</strong> · {specsLabel(selected)}
          </span>
        </div>
      )}

      {!showModels ? (
        <>
          <p className="muted picker-hint">{t('picker.chooseMake')}</p>
          <div className="make-grid" role="list">
            {groups.map((g) => (
              <button
                key={g.manufacturer}
                type="button"
                role="listitem"
                className="make-tile"
                style={{ '--make-hue': g.hue } as React.CSSProperties}
                onClick={() => setMake(g.manufacturer)}
                aria-label={t('picker.makeAria', { make: g.manufacturer, count: g.cars.length })}
              >
                <ManufacturerLogo manufacturer={g.manufacturer} size={48} />
                <span className="make-name">{g.manufacturer}</span>
                <span className="make-count">
                  {t('picker.modelsCount', { count: g.cars.length })}
                </span>
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="picker-breadcrumb">
            <button
              type="button"
              className="btn"
              onClick={() => {
                setMake(null);
                setSearch('');
              }}
            >
              <ArrowLeft size={16} /> {t('picker.allMakes')}
            </button>
            <strong>
              {query
                ? t('picker.searchResults', { count: visibleCars.length })
                : make}
            </strong>
          </div>
          {visibleCars.length === 0 ? (
            <p className="muted empty-state">{t('picker.noResults')}</p>
          ) : (
            <div className="model-grid">
              {visibleCars.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={`model-card ${c.id === selectedId ? 'selected' : ''}`}
                  onClick={() => onSelect(c.id)}
                  aria-pressed={c.id === selectedId}
                >
                  <CarVisual car={c} />
                  <span className="model-name">{c.name}</span>
                  <span className="model-specs">{specsLabel(c)}</span>
                  <span className="tag-row">
                    {c.drivetrain !== 'Unknown' && <span className="tag">{c.drivetrain}</span>}
                    <span className="tag">{c.region}</span>
                    <span className="tag">{c.carClass}</span>
                    <span className={`tag ${c.verificationStatus}`}>
                      {t(VERIFICATION_KEYS[c.verificationStatus])}
                    </span>
                    {c.isSpecIINewV110 && <span className="tag gold">★ v1.10</span>}
                  </span>
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
