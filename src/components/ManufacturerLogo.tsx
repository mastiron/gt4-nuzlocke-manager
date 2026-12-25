import {
  siAcura, siAstonmartin, siAudi, siBentley, siBmw, siCadillac,
  siChevrolet, siChrysler, siCitroen, siFiat, siFord, siHonda, siHyundai,
  siInfiniti, siMg, siMini, siMitsubishi, siNike, siNissan, siOpel,
  siPeugeot, siRenault, siSeat, siSubaru, siSuzuki, siToyota, siVolkswagen,
  siVolvo, siMazda,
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
          background: `linear-gradient(135deg, hsl(${hue} 55% 32%), hsl(${hue} 65% 18%))`,
        }}
        aria-hidden="true"
      >
        {manufacturerInitials(manufacturer)}
      </span>
    );
  }
  return (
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
}

/**
 * Card banner replacing the old silhouettes: big make emblem on a subtle
 * brand-tinted backdrop with the model year. No photos (licensing) and no
 * drawings — typographic, dealership style.
 */
export function CarVisual({ car, className }: { car: CatalogCar; className?: string }) {
  const hue = manufacturerHue(car.manufacturer);
  return (
    <span
      className={className ?? 'car-visual'}
      style={{
        background: `linear-gradient(120deg, hsl(${hue} 45% 16%), hsl(${hue} 55% 26%) 60%, hsl(${hue} 40% 12%))`,
      }}
      aria-hidden="true"
    >
      <ManufacturerLogo manufacturer={car.manufacturer} size={44} className="car-visual-logo" />
      <span className="car-visual-make">{car.manufacturer}</span>
      <span className="car-visual-year">{car.year}</span>
    </span>
  );
}
