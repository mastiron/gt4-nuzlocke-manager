# Changelog

Versioning: semantic `versionName` (src/version.ts, package.json and this
file stay in sync; minor = features, patch = fixes, bumped on every
functional release). Android `versionCode` is monotonic:
`1000 + GitHub Actions run number` (android/app/build.gradle), never
reused or lowered once published, as Play Store requires.

## 1.5.0 - 2026-12-29

- Spec Race mode (Reddit request): level cars by effective kg/HP within a
  declared ±10% BoP band around an event or free target, catalog
  suggestions already equivalent stock, tuning limited to suspension,
  transmission, LSD, brakes and one mandatory tire; forbidden fitted
  parts flagged non-compliant. Honest limit in UI: GT4 has no ballast or
  power limiter. Separate Spec Race log (never eliminates cars, never
  touches Nuzlocke progress), included in JSON backup; older backups
  still import.

## 1.4.2 - 2026-12-26

- Cover categorie pulite: un solo tracciato vero intero, niente collage sovrapposti.
- Nomi gare completi per tutti i 61 eventi del dataset (circuito, variante, giri), inclusi Stars and Stripes e Driving Missions 1-34.

## 1.4.1 - 2026-12-26
- Track outline quality: detailed smooth SVG paths (14+ points each,
  Catmull-Rom curves) for all 44 circuits, whole outline visible with
  margin on covers (no slice cropping), larger race-row outlines,
  readable cover scrim.
- Logo audit re-checked: real emblems from Simple Icons (CC0) where a
  freely licensed vector exists; remaining makes keep the uniform
  typographic badge (no unlicensed logo downloads).

## 1.4.0 - 2026-12-26
- Real GT4 circuit outlines on event covers and race rows (factual
  layout geometry redrawn as vector; no abstract seeded lines).
- Championship/event detail lists its races one by one (circuit,
  laps, license, state, mark-done per race); verified sub-race lists
  for Beginner/Clubman/Tuning/GT World/Pan Euro/DTM/Japan/JGTC and
  more, honest "to verify" slots elsewhere.
- Manufacturer logo audit: McLaren added from Simple Icons; uniform
  round typographic badge for makes with no freely licensed vector.

## 1.3.0 - 2026-12-26
- Radical simplification: 5-destination bottom navigation (Home,
  Garage, Events, Licenses, More with Advice/Log/Backup/Tutorial).
- Garage parts form: one column, collapsible Engine/Transmission/
  Chassis/Tires groups, short eligibility chips, no overflow.
- Setup advice fully localised (EN/IT), readable one-column table.
- Home shows next race and team first; less badge noise everywhere.

## 1.2.0 - 2026-12-26
- Full GT4 upgrade catalog with stages (turbo 1-5, engine/weight 1-3,
  suspension/transmission/LSD levels, clutch/flywheel, carbon driveshaft,
  port polish, engine balancing, displacement up, brake controller, VCD,
  roll cage, rigidity) and per-car eligibility: available / not available
  / already standard / check in tune shop.
- Recommended upgrades always visible on each garage car card, in order,
  with reason and projected HP/weight; event advisor respects eligibility.
- Backup import: safety export is opt-in (default off); old backups are
  normalised on import; service worker no longer serves stale UI.
- App version visible in footer and Rules & Backup.
- Visual coherence pass: garage stats/cars/actions hierarchy, uniform
  manufacturer logo boxes, license badges, no overflow at 360-430px.

## 1.1.0 - 2026-12-26
- Record race done with car used; installed parts drive effective
  HP/torque/weight/tires and A-Spec estimates.
- Upgrade & setup advisor with competitiveness verdict.
- UI fixes from device screenshots: compact slots, visible logos,
  license badges, garage cars first, detailed analysis opens.

## 1.0.0 - 2026-12-25
- Launch: 747-car catalog with stock specs for 734 cars, Material 3 UI,
  EN/IT device language, offline-first PWA + Capacitor Android,
  safe backup import/export, tutorial.
