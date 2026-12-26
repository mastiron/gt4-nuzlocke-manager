import type {
  EventCategory,
  EventProgress,
  GameEvent,
  GarageCar,
  RaceLogEntry,
  StarterLicenseProgress,
} from './types';

export interface RunStats {
  aliveCars: number;
  deadCars: number;
  retiredCars: number;
  starterLicensesDone: number;
  starterLicensesTotal: number;
  totalEvents100: number;
  completedEvents100: number;
  completionPercent: number;
  totalRaces: number;
  wins: number;
  losses: number;
  dnfs: number;
  eliminations: number;
  averageASpecPoints: number;
  bestASpecPoints: number;
  byCategory: Array<{
    category: EventCategory;
    total: number;
    completed: number;
  }>;
}

export function computeRunStats(params: {
  garage: GarageCar[];
  starterLicenses: StarterLicenseProgress[];
  events: GameEvent[];
  eventProgress: EventProgress[];
  raceLogs: RaceLogEntry[];
}): RunStats {
  const { garage, starterLicenses, events, eventProgress, raceLogs } = params;

  const events100 = events.filter((e) => e.requiredFor100Percent);
  const completedIds = new Set(eventProgress.filter((p) => p.completed).map((p) => p.eventId));
  const completedEvents100 = events100.filter((e) => completedIds.has(e.id)).length;

  const categoriesOrder: EventCategory[] = [
    'Beginner',
    'Professional',
    'Extreme',
    'European',
    'American',
    'Japanese',
    'Special Condition',
    'Endurance',
    'Driving Mission',
  ];

  const byCategory = categoriesOrder.map((category) => {
    const list = events100.filter((e) => e.category === category);
    return {
      category,
      total: list.length,
      completed: list.filter((e) => completedIds.has(e.id)).length,
    };
  }).filter((c) => c.total > 0);

  const wins = raceLogs.filter((l) => l.outcome === 'win').length;
  const losses = raceLogs.filter((l) => l.outcome === 'loss').length;
  const dnfs = raceLogs.filter((l) => l.outcome === 'dnf').length;
  const eliminations = raceLogs.filter((l) => l.causedElimination).length;

  const scoredLogs = raceLogs.filter((l) => l.aspecPoints !== undefined);
  const averageASpecPoints =
    scoredLogs.length > 0
      ? Math.round(scoredLogs.reduce((acc, l) => acc + (l.aspecPoints ?? 0), 0) / scoredLogs.length)
      : 0;

  const bestASpecPoints =
    scoredLogs.length > 0 ? Math.max(...scoredLogs.map((l) => l.aspecPoints ?? 0)) : 0;

  return {
    aliveCars: garage.filter((c) => c.status === 'alive').length,
    deadCars: garage.filter((c) => c.status === 'dead').length,
    retiredCars: garage.filter((c) => c.status === 'retired').length,
    starterLicensesDone: starterLicenses.filter((l) => l.medal !== 'none').length,
    starterLicensesTotal: starterLicenses.length,
    totalEvents100: events100.length,
    completedEvents100,
    completionPercent:
      events100.length > 0 ? Math.round((completedEvents100 / events100.length) * 1000) / 10 : 0,
    totalRaces: raceLogs.length,
    wins,
    losses,
    dnfs,
    eliminations,
    averageASpecPoints,
    bestASpecPoints,
    byCategory,
  };
}
