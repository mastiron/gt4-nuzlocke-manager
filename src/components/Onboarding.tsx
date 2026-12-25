import { useState } from 'react';
import { Award, Car, Flag, Skull, X, DatabaseBackup, ChevronLeft, ChevronRight } from 'lucide-react';
import { useI18n, type MessageKey } from '../i18n';
import { clampOnboardingStep, ONBOARDING_STEPS } from '../domain/onboarding';

const STEP_KEYS: Array<{ title: MessageKey; body: MessageKey; icon: React.ReactNode }> = [
  { title: 'onboarding.step1Title', body: 'onboarding.step1Body', icon: <Flag size={34} /> },
  { title: 'onboarding.step2Title', body: 'onboarding.step2Body', icon: <Award size={34} /> },
  { title: 'onboarding.step3Title', body: 'onboarding.step3Body', icon: <Car size={34} /> },
  { title: 'onboarding.step4Title', body: 'onboarding.step4Body', icon: <Skull size={34} /> },
  { title: 'onboarding.step5Title', body: 'onboarding.step5Body', icon: <DatabaseBackup size={34} /> },
];

export function Onboarding({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const [step, setStep] = useState(0);
  const current = STEP_KEYS[clampOnboardingStep(step)];
  const isLast = step >= ONBOARDING_STEPS - 1;

  return (
    <div className="onboarding-backdrop" role="dialog" aria-modal="true" aria-label={t('onboarding.title')}>
      <div className="onboarding-card">
        <button
          type="button"
          className="onboarding-close"
          onClick={onClose}
          aria-label={t('onboarding.skip')}
        >
          <X size={20} />
        </button>
        <div className="onboarding-icon" aria-hidden="true">{current.icon}</div>
        <h2>{t(current.title)}</h2>
        <p>{t(current.body)}</p>
        <div className="onboarding-dots" aria-hidden="true">
          {STEP_KEYS.map((_, i) => (
            <span key={i} className={i === step ? 'dot active' : 'dot'} />
          ))}
        </div>
        <div className="onboarding-actions">
          <button type="button" className="btn" onClick={onClose}>
            {t('onboarding.skip')}
          </button>
          <div className="onboarding-nav">
            <button
              type="button"
              className="btn"
              disabled={step === 0}
              onClick={() => setStep((s) => clampOnboardingStep(s - 1))}
            >
              <ChevronLeft size={16} /> {t('onboarding.back')}
            </button>
            <button
              type="button"
              className="btn primary"
              onClick={() => (isLast ? onClose() : setStep((s) => clampOnboardingStep(s + 1)))}
            >
              {isLast ? t('onboarding.start') : t('onboarding.next')}
              {!isLast && <ChevronRight size={16} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
