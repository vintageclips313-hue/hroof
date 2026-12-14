import { Pencil, Settings, Volume2 } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { arNumber, DEFAULT_LOGO_URL, DiscColorMode, LetterColorMode, N } from '../types/game';
import { shadeHex } from '../utils/colors';
import { canWebAnimate, prefersReducedMotion } from '../utils/effects';

interface HeaderProps {
  safeLock: boolean;
  customLogo: string;
  titleText: string;
  subVisible: boolean;
  subText: string;
  lastIdx: number;
  lastLetter: string;
  leftCount: number;
  discMode: DiscColorMode;
  perDiscColors: string[];
  letterMode: LetterColorMode;
  perLetterColors: string[];
  lastDiscRef?: React.MutableRefObject<HTMLDivElement | null>;
  quranPlaying?: boolean;
  onOpenCrop: () => void;
  onOpenAudio: () => void;
  onOpenSettings: () => void;
}

const RING_RADIUS = 16.5;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function Header({
  safeLock,
  customLogo,
  titleText,
  subVisible,
  subText,
  lastIdx,
  lastLetter,
  leftCount,
  discMode,
  perDiscColors,
  letterMode,
  perLetterColors,
  lastDiscRef,
  quranPlaying = false,
  onOpenCrop,
  onOpenAudio,
  onOpenSettings,
}: HeaderProps) {
  const lastElRef = useRef<HTMLDivElement>(null);
  const prevLastIdxRef = useRef<number>(-1);

  useLayoutEffect(() => {
    const el = lastElRef.current;
    if (!el) return;
    if (lastIdx >= 0 && discMode === 'multi' && perDiscColors[lastIdx]) {
      const dc = perDiscColors[lastIdx];
      el.style.setProperty('--d-rim', shadeHex(dc, 0.32));
      el.style.setProperty('--d-face', dc);
      el.style.setProperty('--d-deep', shadeHex(dc, -0.34));
      el.style.setProperty('--d-edge', shadeHex(dc, -0.58));
    } else {
      el.style.removeProperty('--d-rim');
      el.style.removeProperty('--d-face');
      el.style.removeProperty('--d-deep');
      el.style.removeProperty('--d-edge');
    }

    if (lastIdx >= 0 && letterMode === 'multi' && perLetterColors[lastIdx]) {
      el.style.setProperty('--d-fg', perLetterColors[lastIdx]);
    } else {
      el.style.removeProperty('--d-fg');
    }
  }, [lastIdx, discMode, perDiscColors, letterMode, perLetterColors]);

  useEffect(() => {
    const el = lastElRef.current;
    if (
      el &&
      lastIdx !== prevLastIdxRef.current &&
      lastLetter &&
      canWebAnimate() &&
      !prefersReducedMotion()
    ) {
      el.animate(
        [
          { transform: 'scale(.55) translateY(-10px) rotate(-14deg)', opacity: 0 },
          { transform: 'scale(1.12) translateY(0) rotate(4deg)', opacity: 1, offset: 0.64 },
          { transform: 'scale(1) translateY(0) rotate(0deg)', opacity: 1 },
        ],
        { duration: 360, easing: 'cubic-bezier(.22,.9,.3,1)' }
      );
    }
    prevLastIdxRef.current = lastIdx;
  }, [lastIdx, lastLetter]);

  const ratio = Math.max(0, Math.min(1, leftCount / N));
  const strokeOffset = RING_CIRCUMFERENCE * (1 - ratio);

  return (
    <motion.header
      className="stage-header"
      initial={prefersReducedMotion() ? false : { opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="brand">
        <button
          className={`logo-btn${safeLock ? ' locked' : ''}`}
          type="button"
          data-tour-id="logo"
          title={safeLock ? 'القفل الآمن مفعّل' : 'اضغط لتعديل وقص الشعار'}
          onClick={() => {
            if (!safeLock) onOpenCrop();
          }}
        >
          <div className="logo-inner">
            <img src={customLogo || DEFAULT_LOGO_URL} alt="شعار المسابقة" />
          </div>
          {!safeLock ? (
            <span className="logo-edit-badge" aria-hidden="true">
              <Pencil size={11} strokeWidth={2.5} />
            </span>
          ) : null}
        </button>

        <div className="brand-text">
          <h1>{titleText || 'كون كلماتك'}</h1>
          {subVisible ? <span>{subText || ''}</span> : null}
        </div>
      </div>

      <div className="header-actions">
        {/* النافذة الأولى: دائرة المتبقي */}
        <div
          className="hdr-win rem-win has-tip"
          tabIndex={0}
          data-tour-id="remaining"
          aria-live="polite"
          aria-label={`المتبقي ${arNumber.format(leftCount)} من ${arNumber.format(N)}`}
          data-tip={`المتبقي: ${arNumber.format(leftCount)} / ${arNumber.format(N)}`}
        >
          <div className="rem-ring-wrap">
            <svg className="rem-ring-svg" viewBox="0 0 42 42" aria-hidden="true">
              <circle className="rem-ring-track" cx="21" cy="21" r={RING_RADIUS} />
              <circle
                className="rem-ring-prog"
                cx="21"
                cy="21"
                r={RING_RADIUS}
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={strokeOffset}
              />
            </svg>
            <span className="rem-ring-num">{arNumber.format(leftCount)}</span>
          </div>
        </div>

        {/* النافذة الثانية: آخر حرف أُزيل بدون كلام */}
        <div
          className="hdr-win last-win has-tip"
          tabIndex={0}
          data-tour-id="last"
          aria-live="polite"
          aria-label={lastLetter ? `آخر حرف أُزيل: ${lastLetter}` : 'آخر حرف أُزيل: لا يوجد'}
          data-tip={lastLetter ? `آخر حرف أُزيل: ${lastLetter}` : 'آخر حرف أُزيل'}
        >
          <div
            ref={(el) => {
              lastElRef.current = el;
              if (lastDiscRef) lastDiscRef.current = el;
            }}
            className={`big${!lastLetter ? ' empty' : ''}`}
          >
            <span className="d-ch">{lastLetter || '—'}</span>
          </div>
        </div>

        {/* النافذة الثالثة: الصوت والتلاوات القرآنية */}
        <button
          className={`hdr-win hdr-win-btn has-tip${quranPlaying ? ' is-playing' : ''}`}
          type="button"
          data-tour-id="audio"
          aria-haspopup="dialog"
          aria-label="الصوت والتلاوات القرآنية"
          data-tip={quranPlaying ? 'التلاوات القرآنية (يعمل)' : 'التلاوات القرآنية'}
          onClick={onOpenAudio}
        >
          <Volume2 size={20} strokeWidth={2.2} />
        </button>

        {/* النافذة الرابعة: الإعدادات (الترس بدون كلمة) */}
        <button
          className="hdr-win hdr-win-btn has-tip"
          type="button"
          data-tour-id="settings"
          aria-haspopup="dialog"
          aria-label="الإعدادات"
          data-tip="الإعدادات"
          onClick={onOpenSettings}
        >
          <Settings size={20} strokeWidth={2.2} />
        </button>
      </div>
    </motion.header>
  );
}
