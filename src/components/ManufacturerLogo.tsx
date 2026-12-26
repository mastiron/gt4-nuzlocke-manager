import {
  siAcura, siAstonmartin, siAudi, siBentley, siBmw, siCadillac,
  siChevrolet, siChrysler, siCitroen, siFiat, siFord, siHonda, siHyundai,
  siInfiniti, siMg, siMini, siMitsubishi, siNike, siNissan, siOpel,
  siPeugeot, siRenault, siSeat, siSubaru, siSuzuki, siToyota, siVolkswagen,
  siVolvo, siMazda, siMclaren,
} from 'simple-icons';
import { manufacturerHue, manufacturerInitials } from '../domain/carVisual';
import type { CatalogCar } from '../domain/types';

/**
 * Real manufacturer emblems where a freely licensed vector exists.
 *
 * Icon paths come from Simple Icons (the icon files are CC0; the brand
 * marks themselves remain trademarks of their respective owners and are
 * shown here only nominatively, to identify each make in this unofficial
 * fan app — see README disclaimer). Makes without a Simple Icons entry
 * get a clean typographic badge instead of a fake logo.
 */
interface SimpleIcon { title: string; hex: string; path: string }

const LOGOS: Record<string, SimpleIcon> = {
  Acura: siAcura,
  'Aston Martin': siAstonmartin,
  Audi: siAudi,
  Bentley: siBentley,
  BMW: siBmw,
  Cadillac: siCadillac,
  Chevrolet: siChevrolet,
  Chrysler: siChrysler,
  'Citroën': siCitroen,
  Fiat: siFiat,
  Ford: siFord,
  'Ford Australia': siFord,
  Honda: siHonda,
  Hyundai: siHyundai,
  Infiniti: siInfiniti,
  Mazda: siMazda,
  McLaren: siMclaren,
  MG: siMg,
  MINI: siMini,
  Mitsubishi: siMitsubishi,
  Nike: siNike,
  Nissan: siNissan,
  Nismo: siNissan,
  Opel: siOpel,
  Peugeot: siPeugeot,
  Renault: siRenault,
  Seat: siSeat,
  Subaru: siSubaru,
  Suzuki: siSuzuki,
  Toyota: siToyota,
  Volkswagen: siVolkswagen,
  Volvo: siVolvo,
};

export function hasManufacturerLogo(manufacturer: string): boolean {
  return manufacturer in LOGOS;
}

/** Relative luminance (WCAG) of a #rrggbb brand color, 0..1. */
export function brandLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const channel = (i: number) => {
    const v = parseInt(clean.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(0) + 0.7152 * channel(2) + 0.0722 * channel(4);
}

/**
 * Dark brand marks (Ford blue, VW blue, Peugeot/Acura black...) vanish on
 * dark tonal surfaces, so they sit on a light plate in both themes.
 */
export function logoNeedsLightPlate(manufacturer: string): boolean {
  const icon = LOGOS[manufacturer];
  return icon ? brandLuminance(icon.hex) < 0.12 : false;
}

export function ManufacturerLogo({
  manufacturer,
  size = 40,
  className,
}: {
  manufacturer: string;
  size?: number;
  className?: string;
}) {
  const icon = LOGOS[manufacturer];
  if (!icon) {
    const hue = manufacturerHue(manufacturer);
    return (
      <span
        className={className ?? 'make-logo-fallback'}
        style={{
          width: size,
          height: size,
          // Uniform tonal badge; hue only as a subtle ring, no saturated blocks.
          background: 'var(--md-surface-container-highest)',
          color: 'var(--md-on-surface)',
          boxShadow: `inset 0 0 0 2px hsl(${hue} 30% 55%)`,
        }}
        aria-hidden="true"
      >
        {manufacturerInitials(manufacturer)}
      </span>
    );
  }
  const svg = (
    <svg
      className={className ?? 'make-logo'}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      role="img"
      aria-label={`${manufacturer} logo`}
    >
      <path d={icon.path} fill={`#${icon.hex}`} />
    </svg>
  );
  if (!logoNeedsLightPlate(manufacturer)) return svg;
  return (
    <span
      className="make-logo-plate"
      style={{ width: size + 12, height: size + 12 }}
      aria-hidden="true"
    >
      {svg}
    </span>
  );
}

/**
 * Card banner replacing the old silhouettes: big make emblem on a subtle
 * brand-tinted backdrop with the model year. No photos (licensing) and no
 * drawings — typographic, dealership style.
 */
export function CarVisual({
  car,
  className,
  compact = false,
}: {
  car: CatalogCar;
  className?: string;
  /** Narrow-column variant (garage slots): logo on top, make/year stacked. */
  compact?: boolean;
}) {
  if (compact) {
    return (
      <span className="car-visual-compact" aria-hidden="true">
        <ManufacturerLogo manufacturer={car.manufacturer} size={36} className="car-visual-logo" />
        <span className="car-visual-make">{car.manufacturer}</span>
        <span className="car-visual-year">{car.year}</span>
      </span>
    );
  }
  return (
    <span
      className={className ?? 'car-visual'}
      style={{
        background: 'var(--md-surface-container-highest)',
      }}
      aria-hidden="true"
    >
      <ManufacturerLogo manufacturer={car.manufacturer} size={44} className="car-visual-logo" />
      <span className="car-visual-make">{car.manufacturer}</span>
      <span className="car-visual-year">{car.year}</span>
    </span>
  );
}
