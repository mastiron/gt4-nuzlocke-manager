import type {
  CatalogCar,
  Drivetrain,
  GameEvent,
  GarageCar,
  RaceEngineerAnalysis,
  RaceEngineerIssue,
  TireCompound,
} from './types';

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

export function getTireLabel(tire: TireCompound): string {
  const labels: Record<TireCompound, string> = {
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
    Dirt: 'Dirt (Sterrato)',
    Snow: 'Snow (Neve)',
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
 * Non sostituisce la lettura in-game prima di entrare in pista, ma fornisce un'indicazione
 * basata su rapporto peso/potenza, gomme anteriori e carico aerodinamico.
 */
function estimateASpecScore(params: {
  playerHp: number;
  playerWeightKg: number;
  playerFrontTire: TireCompound;
  playerDownforce: number;
  opponentHp: number;
  opponentWeightKg: number;
  opponentTire: TireCompound;
}): number {
  const playerPwr = params.playerWeightKg / Math.max(1, params.playerHp);
  const opponentPwr = params.opponentWeightKg / Math.max(1, params.opponentHp);

  // Rapporto prestazioni: > 1 significa che l'auto del giocatore è svantaggiata (più punti A-Spec)
  const pwrLogDiff = Math.log(playerPwr / opponentPwr) * 145;

  const playerGrip = TIRE_GRIP_INDEX[params.playerFrontTire];
  const oppGrip = TIRE_GRIP_INDEX[params.opponentTire];
  const tireDiff = (oppGrip - playerGrip) * 160;

  // Downforce elevato riduce i punti A-Spec
  const aeroPenalty = (params.playerDownforce / 100) * 18;

  const raw = Math.round(60 + pwrLogDiff + tireDiff - aeroPenalty);
  return Math.max(1, Math.min(200, raw));
}

export function analyzeCarForEvent(params: {
  garageCar: GarageCar;
  catalogCar: CatalogCar;
  event: GameEvent;
  targetASpecPoints?: number;
}): RaceEngineerAnalysis {
  const { garageCar, catalogCar, event } = params;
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
      message: `L'auto è in stato "${garageCar.status}" e non può partecipare a nuove gare.`,
    });
  }

  // 2. Verifica regolamenti evento
  if (reg.allowedRegions && !reg.allowedRegions.includes(catalogCar.region)) {
    issues.push({
      code: 'REGION_MISMATCH',
      severity: 'error',
      message: `Regione non valida: richiesta ${reg.allowedRegions.join('/')}, auto ${catalogCar.region}.`,
    });
  }

  if (reg.allowedDrivetrains && !reg.allowedDrivetrains.includes(effectiveDrivetrain)) {
    issues.push({
      code: 'DRIVETRAIN_MISMATCH',
      severity: 'error',
      message: `Trazione non ammessa: richiesta ${reg.allowedDrivetrains.join('/')}, auto ${effectiveDrivetrain}.`,
    });
  }

  if (reg.allowedAspirations && !reg.allowedAspirations.includes(catalogCar.aspiration)) {
    issues.push({
      code: 'ASPIRATION_MISMATCH',
      severity: 'error',
      message: `Aspirazione non ammessa: richiesta ${reg.allowedAspirations.join('/')}, auto ${catalogCar.aspiration}.`,
    });
  }

  if (reg.allowedCarClasses && !reg.allowedCarClasses.includes(catalogCar.carClass)) {
    issues.push({
      code: 'CLASS_MISMATCH',
      severity: 'error',
      message: `Classe non ammessa: richiesta ${reg.allowedCarClasses.join('/')}, auto ${catalogCar.carClass}.`,
    });
  }

  if (reg.disallowedCarClasses && reg.disallowedCarClasses.includes(catalogCar.carClass)) {
    issues.push({
      code: 'CLASS_DISALLOWED',
      severity: 'error',
      message: `Classe vietata: ${catalogCar.carClass} non può entrare in questo evento.`,
    });
  }

  if (reg.allowedManufacturers && !reg.allowedManufacturers.includes(catalogCar.manufacturer)) {
    issues.push({
      code: 'MANUFACTURER_MISMATCH',
      severity: 'error',
      message: `Costruttore non ammesso: ammessi ${reg.allowedManufacturers.join(', ')}.`,
    });
  }

  if (reg.minYear !== undefined && catalogCar.year < reg.minYear) {
    issues.push({
      code: 'YEAR_TOO_OLD',
      severity: 'error',
      message: `Anno non valido: richiesto >= ${reg.minYear}, auto del ${catalogCar.year}.`,
    });
  }

  if (reg.maxYear !== undefined && catalogCar.year > reg.maxYear) {
    issues.push({
      code: 'YEAR_TOO_NEW',
      severity: 'error',
      message: `Anno non valido: richiesto <= ${reg.maxYear}, auto del ${catalogCar.year}.`,
    });
  }

  if (reg.maxHp !== undefined && effectiveHp !== null && effectiveHp > reg.maxHp) {
    issues.push({
      code: 'OVER_HP_LIMIT',
      severity: 'error',
      message: `Potenza eccessiva: limite ${reg.maxHp} HP, auto attuale ${effectiveHp} HP.`,
    });
  }

  if (reg.maxLengthMm !== undefined && catalogCar.lengthMm !== undefined && catalogCar.lengthMm > reg.maxLengthMm) {
    issues.push({
      code: 'OVER_LENGTH_LIMIT',
      severity: 'error',
      message: `Lunghezza oltre limite: max ${reg.maxLengthMm} mm, auto ${catalogCar.lengthMm} mm.`,
    });
  }

  if (reg.requireConvertible && !catalogCar.isConvertible) {
    issues.push({
      code: 'NOT_CONVERTIBLE',
      severity: 'error',
      message: 'Evento riservato ad auto aperte / Roadster / Convertible.',
    });
  }

  if (reg.requireTruck && !catalogCar.isTruck) {
    issues.push({
      code: 'NOT_TRUCK',
      severity: 'error',
      message: 'Evento riservato a pickup / sport truck.',
    });
  }

  if (reg.requireKei && !catalogCar.isKei) {
    issues.push({
      code: 'NOT_KEI',
      severity: 'error',
      message: 'Evento riservato a Kei Car.',
    });
  }

  if (reg.requireDirtSnowTires) {
    const requiredTire = event.surface === 'Snow' ? 'Snow' : 'Dirt';
    if (garageCar.frontTire !== requiredTire || garageCar.rearTire !== requiredTire) {
      issues.push({
        code: 'WRONG_SURFACE_TIRE',
        severity: 'error',
        message: `Servono gomme ${requiredTire} su entrambi gli assi per questo tracciato ${event.surface}.`,
      });
    }
  }

  // Avviso specifico Spec II v1.10
  if (catalogCar.id === 'jp-suzuki-gsxr4-01' && reg.allowedCarClasses?.includes('Race')) {
    issues.push({
      code: 'SPEC2_GSXR4_FIX',
      severity: 'info',
      message: 'GT4 Spec II v1.10 ha corretto il bug: la Suzuki GSX-R/4 non è più ammessa negli eventi solo Race Car.',
    });
  }

  // 3. Avvisi qualità dati
  if (catalogCar.verificationStatus !== 'verified' || event.verificationStatus !== 'verified') {
    issues.push({
      code: 'DATA_PARTIAL',
      severity: 'warning',
      message: 'Alcuni dati di catalogo/roster non sono ancora estratti da GTSpecDB: verifica sempre i punti A-Spec mostrati dal gioco prima della partenza.',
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
    confidence =
      catalogCar.verificationStatus === 'verified' && event.verificationStatus === 'verified'
        ? 'high'
        : 'medium';
  } else {
    issues.push({
      code: 'MISSING_SPECS_FOR_ASPEC',
      severity: 'warning',
      message: 'CV o peso mancanti (non inventati): inseriscili nelle specifiche del garage per abilitare la stima A-Spec.',
    });
  }

  // 5. Raccomandazioni pratiche da Race Engineer
  if (estimatedASpecPoints !== null && estimatedASpecPoints < targetASpec) {
    recommendations.push(
      `Stima attuale (${estimatedASpecPoints} pt) sotto l'obiettivo ${targetASpec} pt: monta gomme anteriori più dure (es. N2/N3 o S1) perché GT4 pesa soprattutto l'asse anteriore nel calcolo A-Spec.`,
    );
    if (garageCar.downforceLevel > 0) {
      recommendations.push('Riduci il carico aerodinamico (ala) per aumentare i punti A-Spec disponibili.');
    }
    if (garageCar.upgrades.engineStage > 0 || garageCar.upgrades.turboOrSupercharger) {
      recommendations.push('Rimuovi temporaneamente elaborazioni motore/turbo per alzare il rapporto peso/potenza e raggiungere i 100 punti.');
    }
    if (!garageCar.upgrades.nitrous) {
      recommendations.push('Usa il Nitro (N2O) se serve un margine in pista: in GT4 il nitro non abbassa i punti A-Spec.');
    }
  } else if (estimatedASpecPoints !== null && estimatedASpecPoints >= targetASpec) {
    recommendations.push(
      `Configurazione stimata compatibile con >= ${targetASpec} punti A-Spec (${estimatedASpecPoints} pt stimati). Sospensioni, cambio personalizzato e N2O restano liberi senza penalità A-Spec.`,
    );
  }

  if (effectiveDrivetrain === 'FF' && garageCar.upgrades.awdSwapSpecII) {
    recommendations.push('AWD Swap (novità Spec II v1.10) attivo: ottima trazione ma controlla la compatibilità con eventuali gare solo FF.');
  }

  if (eligible && event.category === 'Endurance') {
    recommendations.push('Evento Endurance: verifica consumo gomme/carburante e strategia pit stop prima di rischiare un’auto viva.');
  }

  return {
    eligible,
    estimatedASpecPoints,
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
