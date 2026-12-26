import type {
  CatalogCar,
  Drivetrain,
  GameEvent,
  GarageCar,
  RaceEngineerAnalysis,
  RaceEngineerIssue,
  TireCompound,
} from './types';
import { translate, type Locale } from '../i18n/messages';

/**
 * Scala empirica aderenza pneumatici per la stima dei punti A-Spec in GT4.
 * Ricerca community GTPlanet: il gioco pesa soprattutto le gomme ANTERIORI nel calcolo A-Spec.
 */
const TIRE_GRIP_INDEX: Record<TireCompound, number> = {
  Dirt: 0.78,
  Snow: 0.78,
  N1_Economy: 0.85,
  N2_Comfort: 0.90,
  N3_Street: 0.95,
  S1_SportsHard: 1.02,
  S2_SportsMedium: 1.08,
  S3_SportsSoft: 1.15,
  R1_RacingSuperHard: 1.24,
  R2_RacingHard: 1.30,
  R3_RacingMedium: 1.36,
  R4_RacingSoft: 1.43,
  R5_Qualifying: 1.50,
};

export function getTireLabel(tire: TireCompound, locale: Locale = 'en'): string {
  if (tire === 'Dirt') return translate(locale, 'tire.Dirt');
  if (tire === 'Snow') return translate(locale, 'tire.Snow');
  const labels: Record<Exclude<TireCompound, 'Dirt' | 'Snow'>, string> = {
    N1_Economy: 'N1 Economy',
    N2_Comfort: 'N2 Comfort',
    N3_Street: 'N3 Street',
    S1_SportsHard: 'S1 Sports Hard',
    S2_SportsMedium: 'S2 Sports Medium',
    S3_SportsSoft: 'S3 Sports Soft',
    R1_RacingSuperHard: 'R1 Racing Super Hard',
    R2_RacingHard: 'R2 Racing Hard',
    R3_RacingMedium: 'R3 Racing Medium',
    R4_RacingSoft: 'R4 Racing Soft',
    R5_Qualifying: 'R5 Qualifying',
  };
  return labels[tire];
}

export function getEffectiveDrivetrain(garageCar: GarageCar, catalogCar: CatalogCar): Drivetrain {
  if (garageCar.upgrades.awdSwapSpecII) return '4WD';
  return catalogCar.drivetrain;
}

export function getEffectiveHp(garageCar: GarageCar, catalogCar: CatalogCar): number | null {
  if (garageCar.currentHp !== null && garageCar.currentHp > 0) return garageCar.currentHp;
  return catalogCar.baseHp;
}

export function getEffectiveWeightKg(garageCar: GarageCar, catalogCar: CatalogCar): number | null {
  if (garageCar.currentWeightKg !== null && garageCar.currentWeightKg > 0) return garageCar.currentWeightKg;
  return catalogCar.baseWeightKg;
}

/**
 * Stima empirica punti A-Spec (range 1..200).
 * Non sostituisce la lettura in-game prima di entrare in pista.
 *
 * GT4 non ha "PP": assegna punti A-Spec 1..200 in base allo svantaggio
 * rispetto allo schieramento avversario (~60 pt a parità di auto, ~100 pt
 * con un'auto leggermente svantaggiata). La formula precedente comprimeva
 * tutto nel rapporto peso/potenza (ln * 145) e sottostimava fortemente
 * potenza e downforce; qui potenza e peso sono termini separati, calibrati
 * sulle osservazioni community GTPlanet (Japan Championship, 300ZX):
 *  - potenza 337 -> 372 HP (+10,4%, coppia inclusa): 142 -> 108 pt (-34)
 *    => termine potenza logaritmico, coefficiente ~340
 *       (-340 * ln(1,104) ~= -34);
 *  - +100 kg di zavorra su ~1520 kg: ~+13 pt (il peso è un fattore
 *    indipendente, ~8 kg = 1 pt) => termine peso relativo ~195
 *    (195 * 100/1520 ~= +13);
 *  - gomme anteriori S2 -> S1: ~+11 pt per gradino => ~180 sul grip index
 *    (180 * (1,08 - 1,02) ~= +11); GT4 pesa soprattutto l'asse anteriore;
 *  - somma wing 30 -> 60: ~-25 pt => ~0,5 pt per livello sulla nostra
 *    scala downforce 0..100 (0 -> 60 livelli = -30 pt).
 *
 * Limiti noti: la coppia non è modellata (l'osservazione potenza la include,
 * quindi il coefficiente 340 la assorbe in media); lo schieramento tipico
 * avversario del dataset non è verificato; drivetrain, aspirazione e
 * pneumatici posteriori non entrano nel calcolo. Per questo l'analisi
 * espone anche un intervallo (estimatedASpecRange), non solo il punto.
 */
export function estimateASpecScore(params: {
  playerHp: number;
  playerWeightKg: number;
  playerFrontTire: TireCompound;
  playerDownforce: number;
  opponentHp: number;
  opponentWeightKg: number;
  opponentTire: TireCompound;
}): number {
  // Potenza: più HP degli avversari => meno punti (logaritmico, ~340).
  const powerTerm = -340 * Math.log(Math.max(1, params.playerHp) / Math.max(1, params.opponentHp));

  // Peso: fattore indipendente dalla potenza, relativo agli avversari (~195).
  const weightTerm = 195 * (params.playerWeightKg / Math.max(1, params.opponentWeightKg) - 1);

  // Gomme anteriori più dure degli avversari => più punti (~180 sul grip).
  const playerGrip = TIRE_GRIP_INDEX[params.playerFrontTire];
  const oppGrip = TIRE_GRIP_INDEX[params.opponentTire];
  const tireTerm = (oppGrip - playerGrip) * 180;

  // Downforce elevato riduce i punti A-Spec (~0,5 pt per livello 0..100).
  const aeroPenalty = params.playerDownforce * 0.5;

  const raw = Math.round(60 + powerTerm + weightTerm + tireTerm - aeroPenalty);
  return Math.max(1, Math.min(200, raw));
}

export function analyzeCarForEvent(params: {
  garageCar: GarageCar;
  catalogCar: CatalogCar;
  event: GameEvent;
  targetASpecPoints?: number;
  locale?: Locale;
}): RaceEngineerAnalysis {
  const { garageCar, catalogCar, event } = params;
  const locale = params.locale ?? 'en';
  const targetASpec = params.targetASpecPoints ?? 100;
  const issues: RaceEngineerIssue[] = [];
  const recommendations: string[] = [];

  const reg = event.regulations;
  const effectiveDrivetrain = getEffectiveDrivetrain(garageCar, catalogCar);
  const effectiveHp = getEffectiveHp(garageCar, catalogCar);
  const effectiveWeightKg = getEffectiveWeightKg(garageCar, catalogCar);

  // 1. Verifica stato auto nel garage
  if (garageCar.status !== 'alive') {
    issues.push({
      code: 'CAR_NOT_ALIVE',
      severity: 'error',
      message: translate(locale, 'engineer.issue.carNotAlive', { status: garageCar.status }),
    });
  }

  // 2. Verifica regolamenti evento
  if (reg.allowedRegions && !reg.allowedRegions.includes(catalogCar.region)) {
    issues.push({
      code: 'REGION_MISMATCH',
      severity: 'error',
      message: translate(locale, 'engineer.issue.regionMismatch', {
        required: reg.allowedRegions.join('/'),
        actual: catalogCar.region,
      }),
    });
  }

  if (reg.allowedDrivetrains && effectiveDrivetrain !== 'Unknown' && !reg.allowedDrivetrains.includes(effectiveDrivetrain)) {
    issues.push({
      code: 'DRIVETRAIN_MISMATCH',
      severity: 'error',
      message: translate(locale, 'engineer.issue.drivetrainMismatch', {
        required: reg.allowedDrivetrains.join('/'),
        actual: effectiveDrivetrain,
      }),
    });
  }

  if (reg.allowedAspirations && catalogCar.aspiration !== 'Unknown' && !reg.allowedAspirations.includes(catalogCar.aspiration)) {
    issues.push({
      code: 'ASPIRATION_MISMATCH',
      severity: 'error',
      message: translate(locale, 'engineer.issue.aspirationMismatch', {
        required: reg.allowedAspirations.join('/'),
        actual: catalogCar.aspiration,
      }),
    });
  }

  if (reg.allowedCarClasses && !reg.allowedCarClasses.includes(catalogCar.carClass)) {
    issues.push({
      code: 'CLASS_MISMATCH',
      severity: 'error',
      message: translate(locale, 'engineer.issue.classMismatch', {
        required: reg.allowedCarClasses.join('/'),
        actual: catalogCar.carClass,
      }),
    });
  }

  if (reg.disallowedCarClasses && reg.disallowedCarClasses.includes(catalogCar.carClass)) {
    issues.push({
      code: 'CLASS_DISALLOWED',
      severity: 'error',
      message: translate(locale, 'engineer.issue.classDisallowed', { actual: catalogCar.carClass }),
    });
  }

  if (reg.allowedManufacturers && !reg.allowedManufacturers.includes(catalogCar.manufacturer)) {
    issues.push({
      code: 'MANUFACTURER_MISMATCH',
      severity: 'error',
      message: translate(locale, 'engineer.issue.manufacturerMismatch', {
        required: reg.allowedManufacturers.join(', '),
      }),
    });
  }

  if (reg.minYear !== undefined && catalogCar.year < reg.minYear) {
    issues.push({
      code: 'YEAR_TOO_OLD',
      severity: 'error',
      message: translate(locale, 'engineer.issue.yearTooOld', {
        required: reg.minYear,
        actual: catalogCar.year,
      }),
    });
  }

  if (reg.maxYear !== undefined && catalogCar.year > reg.maxYear) {
    issues.push({
      code: 'YEAR_TOO_NEW',
      severity: 'error',
      message: translate(locale, 'engineer.issue.yearTooNew', {
        required: reg.maxYear,
        actual: catalogCar.year,
      }),
    });
  }

  if (reg.maxHp !== undefined && effectiveHp !== null && effectiveHp > reg.maxHp) {
    issues.push({
      code: 'OVER_HP_LIMIT',
      severity: 'error',
      message: translate(locale, 'engineer.issue.overHp', { limit: reg.maxHp, actual: effectiveHp }),
    });
  }

  if (reg.maxLengthMm !== undefined && catalogCar.lengthMm !== undefined && catalogCar.lengthMm > reg.maxLengthMm) {
    issues.push({
      code: 'OVER_LENGTH_LIMIT',
      severity: 'error',
      message: translate(locale, 'engineer.issue.overLength', {
        limit: reg.maxLengthMm,
        actual: catalogCar.lengthMm,
      }),
    });
  }

  if (reg.requireConvertible && !catalogCar.isConvertible) {
    issues.push({
      code: 'NOT_CONVERTIBLE',
      severity: 'error',
      message: translate(locale, 'engineer.issue.convertibleOnly'),
    });
  }

  if (reg.requireTruck && !catalogCar.isTruck) {
    issues.push({
      code: 'NOT_TRUCK',
      severity: 'error',
      message: translate(locale, 'engineer.issue.truckOnly'),
    });
  }

  if (reg.requireKei && !catalogCar.isKei) {
    issues.push({
      code: 'NOT_KEI',
      severity: 'error',
      message: translate(locale, 'engineer.issue.keiOnly'),
    });
  }

  if (reg.requireDirtSnowTires) {
    const requiredTire = event.surface === 'Snow' ? 'Snow' : 'Dirt';
    if (garageCar.frontTire !== requiredTire || garageCar.rearTire !== requiredTire) {
      issues.push({
        code: 'WRONG_SURFACE_TIRE',
        severity: 'error',
        message: translate(locale, 'engineer.issue.wrongSurfaceTire', {
          tire: requiredTire,
          surface: event.surface,
        }),
      });
    }
  }

  // Avviso specifico Spec II v1.10
  if (catalogCar.id === 'jp-suzuki-gsxr4-01' && reg.allowedCarClasses?.includes('Race')) {
    issues.push({
      code: 'SPEC2_GSXR4_FIX',
      severity: 'info',
      message: translate(locale, 'engineer.issue.gsxr4Fix'),
    });
  }

  // 3. Avvisi qualità dati
  if (catalogCar.verificationStatus !== 'verified' || event.verificationStatus !== 'verified') {
    issues.push({
      code: 'DATA_PARTIAL',
      severity: 'warning',
      message: translate(locale, 'engineer.issue.dataPartial'),
    });
  }

  const eligible = !issues.some((i) => i.severity === 'error');

  // 4. Calcolo rapporto peso/potenza e stima A-Spec
  const playerPwr =
    effectiveHp !== null && effectiveWeightKg !== null
      ? Number((effectiveWeightKg / effectiveHp).toFixed(2))
      : null;

  const oppHp = event.typicalOpponentHp;
  const oppWeight = event.typicalOpponentWeightKg;
  const oppPwr =
    oppHp !== null && oppWeight !== null
      ? Number((oppWeight / oppHp).toFixed(2))
      : null;

  let estimatedASpecPoints: number | null = null;
  let estimatedASpecRange: { min: number; max: number } | null = null;
  let canReachTargetASpec: boolean | null = null;
  let confidence: 'high' | 'medium' | 'low' = 'low';

  if (playerPwr !== null && oppPwr !== null && effectiveHp !== null && effectiveWeightKg !== null && oppHp !== null && oppWeight !== null) {
    estimatedASpecPoints = estimateASpecScore({
      playerHp: effectiveHp,
      playerWeightKg: effectiveWeightKg,
      playerFrontTire: garageCar.frontTire,
      playerDownforce: garageCar.downforceLevel,
      opponentHp: oppHp,
      opponentWeightKg: oppWeight,
      opponentTire: event.typicalOpponentTire ?? 'S1_SportsHard',
    });

    canReachTargetASpec = estimatedASpecPoints >= targetASpec;
    // 'high' solo con catalogo ed evento entrambi verified: con il dataset
    // attuale nessun evento è verified, quindi 'high' non si raggiunge mai
    // (corretto dichiararlo, invece di spacciare la stima per certa).
    confidence =
      catalogCar.verificationStatus === 'verified' && event.verificationStatus === 'verified'
        ? 'high'
        : catalogCar.verificationStatus === 'unverified' || event.verificationStatus === 'unverified'
          ? 'low'
          : 'medium';
    const halfWidth = confidence === 'high' ? 10 : confidence === 'medium' ? 20 : 30;
    estimatedASpecRange = {
      min: Math.max(1, estimatedASpecPoints - halfWidth),
      max: Math.min(200, estimatedASpecPoints + halfWidth),
    };
  } else {
    issues.push({
      code: 'MISSING_SPECS_FOR_ASPEC',
      severity: 'warning',
      message: translate(locale, 'engineer.issue.missingSpecs'),
    });
  }

  // 5. Raccomandazioni pratiche da Race Engineer
  if (estimatedASpecPoints !== null && estimatedASpecPoints < targetASpec) {
    recommendations.push(
      translate(locale, 'engineer.rec.belowTarget', {
        points: estimatedASpecPoints,
        target: targetASpec,
      }),
    );
    if (garageCar.downforceLevel > 0) {
      recommendations.push(translate(locale, 'engineer.rec.reduceDownforce'));
    }
    if (garageCar.upgrades.engineStage > 0 || garageCar.upgrades.turboOrSupercharger) {
      recommendations.push(translate(locale, 'engineer.rec.removeTuning'));
    }
    if (!garageCar.upgrades.nitrous) {
      recommendations.push(translate(locale, 'engineer.rec.useNitrous'));
    }
  } else if (estimatedASpecPoints !== null && estimatedASpecPoints >= targetASpec) {
    recommendations.push(
      translate(locale, 'engineer.rec.onTarget', {
        target: targetASpec,
        points: estimatedASpecPoints,
      }),
    );
  }

  if (catalogCar.drivetrain === 'FF' && garageCar.upgrades.awdSwapSpecII) {
    recommendations.push(translate(locale, 'engineer.rec.awdSwap'));
  }

  if (eligible && event.category === 'Endurance') {
    recommendations.push(translate(locale, 'engineer.rec.endurance'));
  }

  return {
    eligible,
    estimatedASpecPoints,
    estimatedASpecRange,
    canReachTargetASpec,
    confidence,
    powerToWeightRatio: playerPwr,
    opponentPowerToWeightRatio: oppPwr,
    issues,
    recommendations,
  };
}

export interface EventRecommendation {
  event: GameEvent;
  garageCar: GarageCar;
  catalogCar: CatalogCar;
  analysis: RaceEngineerAnalysis;
  bucket: 'ideal_100' | 'tunable_close' | 'overpowered';
}

/**
 * Consigliere Gare: dato il garage attivo e la lista eventi, trova automaticamente
 * le gare completabili (non ancora vinte) in cui le auto vive sono idonee e stima
 * quali permettono di raggiungere almeno la soglia target (es. 100 punti A-Spec).
 */
export function recommendEventsForGarage(params: {
  garage: GarageCar[];
  catalog: CatalogCar[];
  events: GameEvent[];
  completedEventIds: Set<string>;
  targetASpecPoints?: number;
  filterCarId?: string;
  locale?: Locale;
}): EventRecommendation[] {
  const target = params.targetASpecPoints ?? 100;
  const aliveCars = params.garage.filter((c) => {
    if (c.status !== 'alive') return false;
    if (params.filterCarId && c.id !== params.filterCarId) return false;
    return true;
  });

  const pendingEvents = params.events.filter(
    (ev) => !params.completedEventIds.has(ev.id) && ev.category !== 'Driving Mission',
  );

  const results: EventRecommendation[] = [];

  for (const garageCar of aliveCars) {
    const catalogCar = params.catalog.find((c) => c.id === garageCar.catalogCarId);
    if (!catalogCar) continue;

    for (const event of pendingEvents) {
      const analysis = analyzeCarForEvent({
        garageCar,
        catalogCar,
        event,
        targetASpecPoints: target,
        locale: params.locale,
      });

      if (!analysis.eligible) continue;

      const pts = analysis.estimatedASpecPoints;
      if (pts === null) continue;

      let bucket: EventRecommendation['bucket'];
      if (pts >= target) {
        bucket = 'ideal_100';
      } else if (pts >= Math.max(40, target - 45)) {
        bucket = 'tunable_close';
      } else {
        bucket = 'overpowered';
      }

      results.push({
        event,
        garageCar,
        catalogCar,
        analysis,
        bucket,
      });
    }
  }

  // Ordina: prima ideal_100 (più vicini a 100-140 pt = fattibili e sopra soglia),
  // poi tunable_close (dal punteggio più alto), poi overpowered.
  const bucketOrder: Record<EventRecommendation['bucket'], number> = {
    ideal_100: 0,
    tunable_close: 1,
    overpowered: 2,
  };

  results.sort((a, b) => {
    if (bucketOrder[a.bucket] !== bucketOrder[b.bucket]) {
      return bucketOrder[a.bucket] - bucketOrder[b.bucket];
    }
    const ptsA = a.analysis.estimatedASpecPoints ?? 0;
    const ptsB = b.analysis.estimatedASpecPoints ?? 0;
    if (a.bucket === 'ideal_100') {
      // Favorisce gare realistiche vicine a target+15 invece di 200 impossibili
      return Math.abs(ptsA - (target + 15)) - Math.abs(ptsB - (target + 15));
    }
    return ptsB - ptsA;
  });

  return results;
}
