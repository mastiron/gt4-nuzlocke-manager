/**
 * Progressive versioning (Play Store ready).
 * - APP_VERSION is the semantic versionName: bump minor for features,
 *   patch for fixes, on every functional push; keep CHANGELOG.md in sync
 *   and package.json "version" equal to this value.
 * - Android versionCode is monotonic: 1000 + GitHub Actions run number
 *   (see android/app/build.gradle), so every CI build updates over the
 *   previous one and Play Store ordering is guaranteed. Never reuse or
 *   lower a versionCode once published.
 */
export const APP_VERSION = '1.4.0';
export const APP_BUILD_LABEL = `v${APP_VERSION}`;
