import { Droplets, Mountain, Route, Snowflake, Trophy } from 'lucide-react';
import type { EventCategory, GameEvent } from '../domain/types';
import { firstTrackForEvent, TRACKS, trackPath } from '../data/tracks';

/**
 * Event covers with the REAL circuit outline of the event's first race
 * (factual layout geometry redrawn as vector, see data/tracks.ts),
 * category colour, surface icon, chequered strip. No Polyphony/Sony
 * artwork — the track shape itself makes each cover recognisable.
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


const CATEGORY_TRACKS: Record<string, string[]> = {
  Beginner: ['autumn-ring-mini', 'midfield', 'tsukuba'],
  Professional: ['apricot-hill', 'tokyo-r246', 'suzuka'],
  Extreme: ['sarthe', 'nurburgring', 'test-course'],
  Endurance: ['grand-valley', 'laguna-seca', 'sarthe'],
  'Special Condition': ['citta-di-aria', 'grand-canyon', 'chamonix'],
  Japanese: ['fuji-90s', 'suzuka', 'motegi-road'],
  European: ['opera-paris', 'cote-dazur', 'nurburgring'],
  American: ['seattle', 'laguna-seca', 'new-york'],
  'Driving Mission': ['trial-mountain', 'deep-forest', 'high-speed-ring'],
};

export function TrackOutline({ trackId, size = 64, stroke = 'currentColor' }: { trackId: string; size?: number; stroke?: string }) {
  const track = TRACKS[trackId];
  if (!track) return null;
  return (
    <svg width={size} height={Math.round(size * 0.7)} viewBox="-8 -8 136 100" role="img" aria-label={track.name}>
      <path d={trackPath(track.points)} fill="rgba(127,127,127,0.14)" stroke={stroke} strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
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
  const track = firstTrackForEvent(event.id);
  return (
    <span
      className={`event-cover${large ? ' event-cover-large' : ''}${completed ? ' event-cover-done' : ''}`}
      style={{ background: bg }}
      aria-hidden="true"
    >
      <svg className="event-cover-art" viewBox="-6 -16 132 96" preserveAspectRatio="xMidYMid meet">
        <defs>
          <pattern id={`stripes-${event.id}`} width="14" height="14" patternTransform="rotate(35)" patternUnits="userSpaceOnUse">
            <rect width="14" height="14" fill="transparent" />
            <rect width="5" height="14" fill="rgba(255,255,255,0.06)" />
          </pattern>
        </defs>
        <rect x="-6" y="-16" width="132" height="96" fill={`url(#stripes-${event.id})`} />
        {track ? (
          <path d={trackPath(track.points)} fill="rgba(0,0,0,0.28)" stroke={accent} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
        ) : null}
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
      {track && <span className="event-cover-track">{track.name}</span>}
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
      <svg className="event-cover-art" viewBox="0 0 120 84" preserveAspectRatio="xMidYMid meet">
        {CATEGORY_TRACKS[category]?.map((id, i) => (
          <g key={id} transform={`translate(${-28 + i * 28} ${i % 2 ? 6 : -4}) scale(0.62)`} opacity={0.55 + i * 0.2}>
            <path d={trackPath(TRACKS[id].points)} fill="none" stroke={accent} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
          </g>
        ))}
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
