import type { CatalogCar } from '../domain/types';
import { inferCarBodyType, manufacturerHue, type CarBodyType } from '../domain/carVisual';

/**
 * Generic, hand-drawn body silhouettes (no photos, no logos, no 3D models:
 * those would be copyrighted assets). One simple side-profile path per body
 * type, tinted with the manufacturer's deterministic colour.
 */

const BODY_PATHS: Record<CarBodyType, string> = {
  // viewBox 0 0 240 90; wheels drawn separately at cx 52 / 188, cy 72, r 13
  hatch:
    'M14 68 L26 50 Q30 44 44 42 L74 38 Q92 20 122 18 L158 18 Q176 19 188 34 L214 44 Q228 48 228 60 L228 68 L204 68 A16 16 0 0 0 172 68 L68 68 A16 16 0 0 0 36 68 Z',
  sedan:
    'M10 68 L18 54 Q20 48 34 46 L66 42 Q84 24 112 22 L146 22 Q168 24 182 40 L214 46 Q230 49 230 60 L230 68 L204 68 A16 16 0 0 0 172 68 L68 68 A16 16 0 0 0 36 68 Z',
  coupe:
    'M10 68 L22 52 Q28 45 48 43 L84 40 Q104 22 134 21 Q164 21 184 40 L216 47 Q230 50 230 61 L230 68 L204 68 A16 16 0 0 0 172 68 L68 68 A16 16 0 0 0 36 68 Z',
  wagon:
    'M12 68 L20 52 Q23 45 38 43 L66 40 Q82 22 110 20 L176 20 Q192 21 200 36 L218 45 Q230 49 230 60 L230 68 L204 68 A16 16 0 0 0 172 68 L68 68 A16 16 0 0 0 36 68 Z',
  suv:
    'M14 68 L18 40 Q19 32 30 31 L62 29 Q76 14 104 13 L168 13 Q186 14 196 29 L218 35 Q230 38 230 50 L230 68 L204 68 A16 16 0 0 0 172 68 L68 68 A16 16 0 0 0 36 68 Z',
  kei:
    'M34 68 L40 38 Q42 30 54 29 L82 27 Q94 15 116 14 L150 14 Q166 15 174 29 L198 36 Q208 39 208 52 L208 68 L192 68 A14 14 0 0 0 164 68 L76 68 A14 14 0 0 0 48 68 Z',
  convertible:
    'M10 68 L24 54 Q30 47 52 45 L86 42 L96 30 L128 30 L136 42 L196 46 Q224 49 230 58 L230 68 L204 68 A16 16 0 0 0 172 68 L68 68 A16 16 0 0 0 36 68 Z',
  race:
    'M8 68 L16 56 Q20 49 40 47 L76 44 Q94 26 122 24 L150 24 Q170 26 182 42 L206 30 L222 30 L218 46 Q230 50 230 60 L230 68 L204 68 A16 16 0 0 0 172 68 L68 68 A16 16 0 0 0 36 68 Z',
  truck:
    'M12 68 L14 44 Q15 37 26 36 L58 35 Q70 20 94 19 L122 19 L124 38 L216 38 Q228 39 228 50 L228 68 L204 68 A16 16 0 0 0 172 68 L68 68 A16 16 0 0 0 36 68 Z',
  classic:
    'M10 68 L16 52 Q18 45 36 43 L70 40 Q86 22 114 20 L142 20 Q164 22 178 39 L212 45 Q230 48 230 60 L230 68 L204 68 A16 16 0 0 0 172 68 L68 68 A16 16 0 0 0 36 68 Z',
};

const GLASS_PATH =
  'M84 40 Q100 26 122 25 L144 25 Q160 27 172 40 Z';

export function CarSilhouette({
  car,
  bodyType,
  className,
}: {
  car: CatalogCar;
  bodyType?: CarBodyType;
  className?: string;
}) {
  const body = bodyType ?? inferCarBodyType(car);
  const hue = manufacturerHue(car.manufacturer);
  const fill = `hsl(${hue} 62% 52%)`;
  const dark = `hsl(${hue} 55% 30%)`;
  return (
    <svg
      className={className ?? 'car-silhouette'}
      viewBox="0 0 240 90"
      role="img"
      aria-label={car.name}
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <linearGradient id={`car-grad-${car.id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={fill} />
          <stop offset="100%" stopColor={dark} />
        </linearGradient>
      </defs>
      <ellipse cx="120" cy="80" rx="104" ry="6" fill="rgba(0,0,0,0.35)" />
      <path d={BODY_PATHS[body]} fill={`url(#car-grad-${car.id})`} />
      {body !== 'truck' && body !== 'convertible' && (
        <path d={GLASS_PATH} fill="rgba(190,225,255,0.55)" />
      )}
      {body === 'race' && (
        <rect x="196" y="24" width="34" height="6" rx="3" fill={dark} />
      )}
      <circle cx="52" cy="72" r="13" fill="#0b101b" stroke="#94a3b8" strokeWidth="3" />
      <circle cx="188" cy="72" r="13" fill="#0b101b" stroke="#94a3b8" strokeWidth="3" />
      <circle cx="52" cy="72" r="4" fill="#cbd5e1" />
      <circle cx="188" cy="72" r="4" fill="#cbd5e1" />
    </svg>
  );
}
