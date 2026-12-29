export type VerificationStatus = 'verified' | 'partial' | 'unverified';

export type Region = 'JP' | 'EU' | 'US' | 'KR' | 'AU' | 'OTHER';

export type Drivetrain = 'FF' | 'FR' | 'MR' | 'RR' | '4WD' | 'Unknown';

export type Aspiration = 'NA' | 'Turbo' | 'Supercharged' | 'Electric' | 'Hybrid' | 'Unknown';

export type CarClass = 'Normal' | 'Tuner' | 'Race' | 'Concept' | 'Classic';

export type TireCompound =
  | 'N1_Economy'
  | 'N2_Comfort'
  | 'N3_Street'
  | 'S1_SportsHard'
  | 'S2_SportsMedium'
  | 'S3_SportsSoft'
  | 'R1_RacingSuperHard'
  | 'R2_RacingHard'
  | 'R3_RacingMedium'
  | 'R4_RacingSoft'
  | 'R5_Qualifying'
  | 'Dirt'
  | 'Snow';

export type LicenseTier = 'B' | 'A' | 'IB' | 'IA' | 'S';
export type StarterLicenseId = 'B' | 'A' | 'IB' | 'IA';
export type MedalTier = 'none' | 'bronze' | 'silver' | 'gold';

export type EventCategory =
  | 'Beginner'
  | 'Professional'
  | 'Extreme'
  | 'European'
  | 'American'
  | 'Japanese'
  | 'Special Condition'
  | 'Endurance'
  | 'Driving Mission';

export interface CatalogCar {
  id: string;
  name: string;
  manufacturer: string;
  year: number;
  region: Region;
  drivetrain: Drivetrain;
  aspiration: Aspiration;
  carClass: CarClass;
  baseHp: number | null;
  baseWeightKg: number | null;
  lengthMm?: number;
  isConvertible?: boolean;
  isTruck?: boolean;
  isKei?: boolean;
  isRallyCapable?: boolean;
  isSpecIINewV110?: boolean;
  canAwdSwap?: boolean;
  verificationStatus: VerificationStatus;
  sourceNote: string;
}

export interface EventOpponent {
  name: string;
  catalogCarId?: string;
  estimatedHp: number | null;
  estimatedWeightKg: number | null;
  drivetrain?: Drivetrain;
  verificationStatus: VerificationStatus;
}

export interface EventRegulation {
  allowedRegions?: Region[];
  allowedDrivetrains?: Drivetrain[];
  allowedAspirations?: Aspiration[];
  allowedCarClasses?: CarClass[];
  disallowedCarClasses?: CarClass[];
  minYear?: number;
  maxYear?: number;
  maxHp?: number;
  maxLengthMm?: number;
  requireConvertible?: boolean;
  requireTruck?: boolean;
  requireKei?: boolean;
  requireDirtSnowTires?: boolean;
  allowedManufacturers?: string[];
  notes?: string;
}

export interface GameEvent {
  id: string;
  name: string;
  category: EventCategory;
  isChampionship: boolean;
  racesCount: number;
  licenseRequired: LicenseTier | 'None';
  surface: 'Tarmac' | 'Dirt' | 'Snow' | 'Mixed' | 'Wet';
  requiredFor100Percent: boolean;
  regulations: EventRegulation;
  typicalOpponentHp: number | null;
  typicalOpponentWeightKg: number | null;
  typicalOpponentTire?: TireCompound;
  opponents: EventOpponent[];
  prizeNote: string;
  verificationStatus: VerificationStatus;
  sourceNote: string;
}

export interface LicenseInfo {
  id: StarterLicenseId;
  name: string;
  shortLabel: string;
  description: string;
  starterMedal: 'bronze';
  vanillaBronzePrizeNote: string;
  randomizerNote: string;
  verificationStatus: VerificationStatus;
}

export interface CarUpgrades {
  engineStage: 0 | 1 | 2 | 3;
  turboOrSupercharger: boolean;
  ecuChip: boolean;
  exhaust: 'stock' | 'sports' | 'semi' | 'racing';
  weightReductionStage: 0 | 1 | 2 | 3;
  wingDownforce: boolean;
  nitrous: boolean; // Does not affect A-Spec points in GT4!
  awdSwapSpecII: boolean; // New in Spec II v1.10
  customTransmission: boolean; // Does not affect A-Spec points
  suspension: boolean; // Does not affect A-Spec points
  // Installed parts (optional for backward-compatible backups).
  intake?: boolean;
  turboStage?: 0 | 1 | 2 | 3 | 4 | 5;
  supercharger?: boolean;
  intercooler?: 'stock' | 'sports' | 'racing';
  brakes?: boolean;
  lsd?: 'stock' | '1way' | '1.5way' | '2way' | 'full';
  clutchStage?: 0 | 1 | 2 | 3;
  flywheelStage?: 0 | 1 | 2 | 3;
  suspensionLevel?: 'stock' | 'sports' | 'semi' | 'full';
  transmissionLevel?: 'stock' | 'close' | 'superClose' | 'full';
  brakeController?: boolean;
  carbonDriveshaft?: boolean;
  portPolish?: boolean;
  engineBalancing?: boolean;
  displacementUp?: boolean;
  rollCage?: boolean;
  rigidity?: boolean;
  vcdController?: boolean;
}

export type GarageCarStatus = 'alive' | 'dead' | 'retired';

export type CarAcquisitionSource =
  | 'starter_B'
  | 'starter_A'
  | 'starter_IB'
  | 'starter_IA'
  | 'event_prize'
  | 'dealership'
  | 'used'
  | 'other';

export interface GarageCar {
  id: string;
  catalogCarId: string;
  nickname?: string;
  source: CarAcquisitionSource;
  sourceDetail?: string;
  status: GarageCarStatus;
  acquiredAt: string;
  eliminatedAt?: string;
  eliminationReason?: string;
  currentHp: number | null;
  currentWeightKg: number | null;
  /** User-entered in-game stock torque (Nm); null = unknown, never invented. */
  currentTorqueNm?: number | null;
  /** True when HP/weight were typed from the game and win over part estimates. */
  specsManualOverride?: boolean;
  frontTire: TireCompound;
  rearTire: TireCompound;
  downforceLevel: number; // 0..100
  upgrades: CarUpgrades;
  notes?: string;
}

export interface StarterLicenseProgress {
  licenseId: StarterLicenseId;
  medal: MedalTier;
  assignedGarageCarId?: string;
  completedAt?: string;
}

export interface EventProgress {
  eventId: string;
  completed: boolean;
  bestPosition?: number;
  bestASpecPoints?: number;
  attempts: number;
  prizeClaimedCarId?: string;
  completedAt?: string;
  /** Completed by hand (toggle), independent of race-log entries. */
  manualCompleted?: boolean;
  /** Garage car used for the recorded completion, when known. */
  completedWithCarId?: string;
}

export type RaceOutcome = 'win' | 'loss' | 'dnf';

export interface RaceLogEntry {
  id: string;
  timestamp: string;
  eventId: string;
  eventName: string;
  championshipName?: string;
  garageCarId: string;
  carLabel: string;
  /** Optional: real finishing position / A-Spec points, when entered. */
  position?: number;
  aspecPoints?: number;
  isChampionship: boolean;
  outcome: RaceOutcome;
  causedElimination: boolean;
  notes?: string;
}

export interface NuzlockeRules {
  maxAliveCars: number;
  requireStarterLicenses: StarterLicenseId[];
  eliminateOnLoss: boolean;
  eliminateOnBelowMinASpec: boolean;
  minASpecPoints: number;
  allowFreeDealership: boolean;
  onePrizePerEvent: boolean;
}

export interface SpecRaceLogEntry {
  id: string;
  timestamp: string;
  /** Event id when the spec race used a dataset event; absent for free target. */
  eventId?: string;
  eventName: string;
  garageCarId: string;
  carLabel: string;
  position?: number;
  targetKgPerHp: number;
  requiredTire: TireCompound;
  compliant: boolean;
  notes?: string;
}

export interface BackupPayload {
  schemaVersion: number;
  datasetVersion: string;
  exportedAt: string;
  rules: NuzlockeRules;
  garageCars: GarageCar[];
  customCatalogCars?: CatalogCar[];
  starterLicenses: StarterLicenseProgress[];
  eventProgress: EventProgress[];
  raceLogs: RaceLogEntry[];
  /** Spec Race log (v1.5.0+); absent in older backups. */
  specRaceLogs?: SpecRaceLogEntry[];
}

export interface RaceEngineerIssue {
  code: string;
  severity: 'error' | 'warning' | 'info';
  message: string;
}

export interface RaceEngineerAnalysis {
  eligible: boolean;
  estimatedASpecPoints: number | null;
  /** Intervallo probabile attorno alla stima (ampiezza da confidence); null senza stima. */
  estimatedASpecRange: { min: number; max: number } | null;
  canReachTargetASpec: boolean | null;
  confidence: 'high' | 'medium' | 'low';
  powerToWeightRatio: number | null;
  opponentPowerToWeightRatio: number | null;
  issues: RaceEngineerIssue[];
  recommendations: string[];
}
