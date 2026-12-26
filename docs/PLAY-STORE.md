# Play Store publication notes (future, no manual steps now)

- Versioning: semantic versionName in src/version.ts + CHANGELOG.md;
  monotonic versionCode = 1000 + CI run number. Bump minor/patch and
  changelog on every functional release.
- Signing: publish an Android App Bundle (AAB) signed with a stable
  upload key; enrol in Play App Signing. The current debug-keystore
  secret flow is only for sideloaded debug APKs, not for Play.
- Target SDK: keep compile/target SDK at the level Play requires for new
  submissions at publication time (Capacitor updates usually cover it).
- Privacy / Data safety: offline-first, no account, no analytics, no
  network calls with user data; data stays on device (IndexedDB) and in
  user-exported JSON backups. Declare "no data collected/shared" only
  after re-checking dependencies at submission time; a privacy policy
  URL is still required by Play.
- Permissions: keep the manifest minimal (no location/contacts/etc.);
  file sharing uses the system share sheet.
- IP: unofficial fan app; keep the Polyphony/Sony non-affiliation
  disclaimer, no official GT logo/assets, manufacturer marks nominative
  only. Add a LICENSE file before public distribution.
- Store listing: screenshots from a real device, short/full description
  EN/IT, category Racing/Tools, content rating questionnaire.
