import type { LicenseInfo } from '../domain/types';

export const STARTER_LICENSES: LicenseInfo[] = [
  {
    id: 'B',
    name: 'Domestic B License',
    shortLabel: 'B',
    description: 'Patente starter B (Bronzo): sblocca gli eventi Beginner base e il primo slot auto Randomizer.',
    starterMedal: 'bronze',
    vanillaBronzePrizeNote: 'In GT4 vanilla: Volkswagen Lupo 1.4 \'02 (in Randomizer: auto casuale).',
    randomizerNote: 'Seleziona dal catalogo l\'auto effettivamente estratta dal Randomizer.',
    verificationStatus: 'verified',
  },
  {
    id: 'A',
    name: 'Domestic A License',
    shortLabel: 'A',
    description: 'Patente starter A (Bronzo): seconda auto starter del pool Randomizer.',
    starterMedal: 'bronze',
    vanillaBronzePrizeNote: 'In GT4 vanilla: Pontiac Sunfire GXP Concept \'02 (in Randomizer: auto casuale).',
    randomizerNote: 'Seleziona dal catalogo l\'auto effettivamente estratta dal Randomizer.',
    verificationStatus: 'verified',
  },
  {
    id: 'IB',
    name: 'International B License',
    shortLabel: 'IB',
    description: 'Patente starter IB (Bronzo): in Spec II contribuisce allo sblocco anticipato della hall Extreme.',
    starterMedal: 'bronze',
    vanillaBronzePrizeNote: 'In GT4 vanilla: Nike One 2022 (in Randomizer: auto casuale).',
    randomizerNote: 'Seleziona dal catalogo l\'auto effettivamente estratta dal Randomizer.',
    verificationStatus: 'verified',
  },
  {
    id: 'IA',
    name: 'International A License',
    shortLabel: 'IA',
    description: 'Patente starter IA (Bronzo): quarta auto starter prevista dal regolamento Nuzlocke.',
    starterMedal: 'bronze',
    vanillaBronzePrizeNote: 'In GT4 vanilla: Nismo 270R \'94 (in Randomizer: auto casuale).',
    randomizerNote: 'Seleziona dal catalogo l\'auto effettivamente estratta dal Randomizer.',
    verificationStatus: 'verified',
  },
];
