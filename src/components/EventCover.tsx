import { Droplets, Mountain, Route, Snowflake, Trophy } from 'lucide-react';
import type { EventCategory, GameEvent } from '../domain/types';

/**
 * Original event covers, generated in code: category colour, abstract
 * circuit line seeded by the event id, surface icon, chequered strip.
 * No Polyphony/Sony artwork or screenshots — just a recognisable cover
 * per category, like a game shelf.
 */
const CATEGORY_COLORS: Record<string, { bg: string; accent: string }> = {
  Beginner: { bg: '#1d4d33', accent: '#7fd6a4' },
  Professional: { bg: '#1d3a5f', accent: '#8fc3f0' },
  Extreme: { bg: '#5f1d1d', accent: '#f09a8f' },
  Endurance: { bg: '#3d2a5f', accent: '#c3a6f0' },
  'Special Condition': { bg: '#5f4a1d', accent: '#f0d48f' },
  Japanese: { bg: '#5f1d3d', accent: '#f08fc3' },
  European: { bg: '#1d4d4d', accent: '#8ff0e4' },
  American: { bg: '#4d331d', accent: '#f0b98f' },
  'Driving Mission': { bg: '#2e4d1d', accent: '#b8f08f' },
};

export function categoryColor(category: EventCategory | string) {
  return CATEGORY_COLORS[category] ?? { bg: '#33302a', accent: '#d8c2a5' };
}

function hashCode(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Abstract closed circuit outline, deterministic per event. */
function circuitPath(seedText: string): string {
  let seed = hashCode(seedText) || 1;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const points: Array<[number, number]> = [];
  const n = 7;
  for (let i = 0; i < n; i++) {
    const angle = (i / n) * Math.PI * 2;
    const radius = 26 + rand() * 16;
    points.push([60 + Math.cos(angle) * radius * 1.25, 42 + Math.sin(angle) * radius * 0.72]);
  }
  return points.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ') + ' Z';
}

export function SurfaceIcon({ surface, size = 16 }: { surface: GameEvent['surface']; size?: number }) {
  if (surface === 'Dirt') return <Mountain size={size} aria-hidden="true" />;
  if (surface === 'Snow') return <Snowflake size={size} aria-hidden="true" />;
  if (surface === 'Wet') return <Droplets size={size} aria-hidden="true" />;
  return <Route size={size} aria-hidden="true" />;
}

export function EventCover({
  event,
  completed,
  large = false,
}: {
  event: GameEvent;
  completed?: boolean;
  large?: boolean;
}) {
  const { bg, accent } = categoryColor(event.category);
  return (
    <span
      className={`event-cover${large ? ' event-cover-large' : ''}${completed ? ' event-cover-done' : ''}`}
      style={{ background: bg }}
      aria-hidden="true"
    >
      <svg className="event-cover-art" viewBox="0 0 120 84" preserveAspectRatio="xMidYMid slice">
        <defs>
          <pattern id={`stripes-${event.id}`} width="14" height="14" patternTransform="rotate(35)" patternUnits="userSpaceOnUse">
            <rect width="14" height="14" fill="transparent" />
            <rect width="5" height="14" fill="rgba(255,255,255,0.06)" />
          </pattern>
        </defs>
        <rect width="120" height="84" fill={`url(#stripes-${event.id})`} />
        <path d={circuitPath(event.id)} fill="none" stroke={accent} strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round" opacity="0.95" />
        <circle cx="60" cy="42" r="3" fill={accent} />
      </svg>
      <span className="event-cover-top">
        <span className="event-cover-category">{event.category}</span>
        <span className="event-cover-surface">
          <SurfaceIcon surface={event.surface} size={large ? 18 : 14} />
        </span>
      </span>
      <span className="event-cover-name">
        {event.isChampionship && <Trophy size={large ? 18 : 14} aria-hidden="true" />}
        {event.name}
      </span>
      <span className="event-cover-chequer" />
    </span>
  );
}

export function CategoryCover({
  category,
  done,
  total,
}: {
  category: string;
  done: number;
  total: number;
}) {
  const { bg, accent } = categoryColor(category);
  return (
    <span className="event-cover category-cover" style={{ background: bg }} aria-hidden="true">
      <svg className="event-cover-art" viewBox="0 0 120 84" preserveAspectRatio="xMidYMid slice">
        <path d={circuitPath(category)} fill="none" stroke={accent} strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round" opacity="0.95" />
        <circle cx="60" cy="42" r="3" fill={accent} />
      </svg>
      <span className="event-cover-name">{category}</span>
      <span className="event-cover-progress">
        <span
          className="event-cover-progress-fill"
          style={{ width: `${total ? (done / total) * 100 : 0}%`, background: accent }}
        />
      </span>
      <span className="event-cover-chequer" />
    </span>
  );
}
