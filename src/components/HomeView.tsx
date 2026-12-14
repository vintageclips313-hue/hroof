import { Download, Play } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { DEFAULT_LOGO_URL } from '../types/game';
import { prefersReducedMotion } from '../utils/effects';

interface HomeViewProps {
  customLogo: string;
  isInstalled: boolean;
  isInstallable: boolean;
  onStartEvent: () => void;
  onInstallApp: () => void;
}

const HOME_BG_URL =
  '/assets/aistudio/Gemini_Generated_Image_ov18c4ov18c4ov18__1__7ba16dd2.webp';

const SHOWCASE_DISCS = [
  { letter: 'ح', tone: 'navy' },
  { letter: 'ر', tone: 'coral' },
  { letter: 'و', tone: 'gold' },
  { letter: 'ف', tone: 'navy' },
] as const;

export function HomeView({
  customLogo,
  isInstalled,
  isInstallable,
  onStartEvent,
  onInstallApp,
}: HomeViewProps) {
  const reduced = prefersReducedMotion();
  const [poppedIdx, setPoppedIdx] = useState<number | null>(null);

  return (
    <div
      className="home-stage"
      style={{ backgroundImage: `url("${HOME_BG_URL}")` }}
    >
      <div className="home-stage-veil" aria-hidden="true" />

      <div className="home-shell">

        {/* Unboxed, warm editorial centerpiece letting the 3D discs artwork breathe */}
        <motion.main
          className="home-center"
          initial={reduced ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="home-logo-medallion">
            <img
              src={customLogo || DEFAULT_LOGO_URL}
              width={102}
              height={102}
              alt="شعار حروف"
            />
          </div>

          <div className="home-titles">
            <h1>حروف</h1>
            <p className="home-subtitle">كون كلماتك</p>
          </div>

          {/* Warm tactile mini-disc strip replacing the three boxes */}
          <div className="home-disc-showcase" aria-label="عرض تفاعلي لحروف">
            <div className="home-mini-discs">
              {SHOWCASE_DISCS.map((item, idx) => (
                <button
                  key={item.letter}
                  type="button"
                  className={`home-mini-disc tone-${item.tone}${poppedIdx === idx ? ' popped' : ''}`}
                  aria-label={`حرف ${item.letter}`}
                  onClick={() => {
                    setPoppedIdx(idx);
                    window.setTimeout(() => {
                      setPoppedIdx((cur) => (cur === idx ? null : cur));
                    }, 320);
                  }}
                >
                  <span>{item.letter}</span>
                </button>
              ))}
            </div>
            <p className="home-tagline">
              طاولة الحروف العربية التفاعلية — اجمع الحروف، أطلق التحدي، وعِش أجواء المنافسة المباشرة.
            </p>
          </div>

          {/* Large prominent primary CTA */}
          <div className="home-cta-stack">
            <button
              className="home-cta-primary"
              type="button"
              onClick={onStartEvent}
            >
              <Play size={22} strokeWidth={2.4} fill="currentColor" />
              <span>ابدأ الفعالية</span>
            </button>

            {!isInstalled ? (
              <button
                className="home-cta-compact"
                type="button"
                onClick={onInstallApp}
                aria-haspopup={isInstallable ? undefined : 'dialog'}
              >
                <Download size={14} strokeWidth={2.2} />
                <span>{isInstallable ? 'تثبيت التطبيق' : 'تثبيت على الآيباد والجوال'}</span>
              </button>
            ) : null}
          </div>
        </motion.main>

        <footer className="home-footer">
          <span>مطور بواسطة ربيع العراقي</span>
        </footer>
      </div>
    </div>
  );
}
