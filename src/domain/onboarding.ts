/** First-run tutorial state: shown once, reopenable from settings. */

export const ONBOARDING_STORAGE_KEY = 'gt4-nuzlocke-onboarding-done-v1';
export const ONBOARDING_STEPS = 5;

export function shouldShowOnboarding(storedValue: string | null): boolean {
  return storedValue !== 'done';
}

export function readOnboardingDone(storage: Pick<Storage, 'getItem'>): boolean {
  try {
    return !shouldShowOnboarding(storage.getItem(ONBOARDING_STORAGE_KEY));
  } catch {
    return true; // storage unavailable: never trap the user in a tutorial loop
  }
}

export function markOnboardingDone(storage: Pick<Storage, 'setItem'>): void {
  try {
    storage.setItem(ONBOARDING_STORAGE_KEY, 'done');
  } catch {
    // best effort only
  }
}

export function clampOnboardingStep(step: number): number {
  return Math.max(0, Math.min(ONBOARDING_STEPS - 1, Math.trunc(step) || 0));
}
