import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { arNumber } from '../types/game';
import { prefersReducedMotion } from '../utils/effects';

export interface TourStep {
  id: string;
  title: string;
  desc: string;
}

const TOUR_STEPS: TourStep[] = [
  {
    id: 'logo',
    title: 'شعار الفعالية',
    desc: 'اضغط على الشعار لقصه وتعديله في أي وقت (عند عدم تفعيل القفل الآمن).',
  },
  {
    id: 'remaining',
    title: 'دائرة المتبقي',
    desc: 'تعرض عدد الحروف المتبقية على الطاولة مع حلقة تتقلص تلقائياً مع كل قرص.',
  },
  {
    id: 'last',
    title: 'آخر حرف أُزيل',
    desc: 'نافذة تعرض آخر قرص حُذف من الطاولة للمتابعة الفورية أثناء الفعالية.',
  },
  {
    id: 'audio',
    title: 'نافذة الصوت',
    desc: 'لتشغيل التلاوات القرآنية المختارة والتحكم بدرجة الصوت أثناء الفعالية.',
  },
  {
    id: 'settings',
    title: 'أيقونة الإعدادات',
    desc: 'لفتح لوحة تخصيص الطاولة والحروف والمظهر العام.',
  },
  {
    id: 'undo',
    title: 'تراجع',
    desc: 'يتراجع خطوة واحدة للخلف ويعيد آخر قرص أُزيل أو تم كشفه.',
  },
  {
    id: 'compact',
    title: 'تجميع الأقراص',
    desc: 'يرتب الأقراص المتبقية ويجمعها في بداية الطاولة بحركة انسيابية.',
  },
  {
    id: 'reset',
    title: 'إعادة الأقراص',
    desc: 'يعيد جميع أقراص اللوحة الحالية إلى مكانها (يتطلب ضغطتين للتأكيد).',
  },
  {
    id: 'fresh',
    title: 'لوحة جديدة',
    desc: 'يولّد توزيع حروف جديد بالكامل على الطاولة (يتطلب ضغطتين للتأكيد).',
  },
];

interface InteractiveBoardTourProps {
  open: boolean;
  onClose: () => void;
}

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function InteractiveBoardTour({ open, onClose }: InteractiveBoardTourProps) {
  const [stepIdx, setStepIdx] = useState(0);
  const [rect, setRect] = useState<SpotlightRect | null>(null);
  const [popHeight, setPopHeight] = useState(192);
  const popoverRef = useRef<HTMLDivElement>(null);
  const reduced = prefersReducedMotion();

  const activeSteps = TOUR_STEPS.filter((s) =>
    typeof document !== 'undefined'
      ? Boolean(document.querySelector(`[data-tour-id="${s.id}"]`))
      : true
  );

  const safeIdx = Math.min(stepIdx, Math.max(0, activeSteps.length - 1));
  const current = activeSteps[safeIdx] || TOUR_STEPS[0];

  const measureTarget = useCallback(() => {
    if (!open || !current) return;
    const el = document.querySelector(`[data-tour-id="${current.id}"]`) as HTMLElement | null;
    if (!el) {
      setRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    setRect({
      top: Math.round(r.top - 5),
      left: Math.round(r.left - 5),
      width: Math.round(r.width + 10),
      height: Math.round(r.height + 10),
    });
    if (popoverRef.current) {
      const h = popoverRef.current.offsetHeight;
      if (h > 0) setPopHeight(h);
    }
  }, [open, current]);

  useLayoutEffect(() => {
    if (!open) return;
    measureTarget();
    const raf = window.requestAnimationFrame(measureTarget);
    const settleTid = window.setTimeout(measureTarget, 140);
    window.addEventListener('resize', measureTarget);
    window.addEventListener('scroll', measureTarget, true);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(settleTid);
      window.removeEventListener('resize', measureTarget);
      window.removeEventListener('scroll', measureTarget, true);
    };
  }, [open, measureTarget, safeIdx]);

  useEffect(() => {
    if (!open) {
      setStepIdx(0);
      return;
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft') {
        if (safeIdx < activeSteps.length - 1) setStepIdx((i) => i + 1);
        else onClose();
      } else if (e.key === 'ArrowRight') {
        if (safeIdx > 0) setStepIdx((i) => i - 1);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, safeIdx, activeSteps.length, onClose]);

  if (!open) return null;

  const vw = typeof window !== 'undefined' ? window.innerWidth : 800;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 700;
  const cardWidth = Math.min(324, vw - 24);
  const gap = 14;

  const spaceBelow = rect ? vh - (rect.top + rect.height) : vh * 0.5;
  const spaceAbove = rect ? rect.top : vh * 0.5;
  const placeAbove = rect ? spaceBelow < popHeight + gap + 12 && spaceAbove > spaceBelow : false;

  const rawTop = rect
    ? placeAbove
      ? rect.top - popHeight - gap
      : rect.top + rect.height + gap
    : vh * 0.35;
  const topPos = Math.round(Math.max(12, Math.min(vh - popHeight - 12, rawTop)));

  const centerX = rect ? rect.left + rect.width / 2 : vw / 2;
  const leftPos = Math.round(Math.max(12, Math.min(vw - cardWidth - 12, centerX - cardWidth / 2)));
  const arrowLeft = Math.round(Math.max(22, Math.min(cardWidth - 22, centerX - leftPos)));

  return (
    <AnimatePresence>
      <div className="tour-layer" role="dialog" aria-modal="true" aria-labelledby="tourTitle">
        <div className="tour-scrim" onClick={onClose} />

        {rect ? (
          <motion.div
            className="tour-spotlight"
            animate={{
              top: rect.top,
              left: rect.left,
              width: rect.width,
              height: rect.height,
            }}
            transition={reduced ? { duration: 0 } : { duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          />
        ) : null}

        <motion.div
          ref={popoverRef}
          className={`tour-popover${placeAbove ? ' is-above' : ' is-below'}`}
          style={{ top: topPos, left: leftPos, width: cardWidth }}
          initial={reduced ? false : { opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={reduced ? undefined : { opacity: 0, scale: 0.96 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        >
          {rect ? (
            <span
              className={`tour-arrow${placeAbove ? ' bottom' : ' top'}`}
              style={{ left: `${arrowLeft}px` }}
              aria-hidden="true"
            />
          ) : null}

          <div className="tour-pop-head">
            <span className="tour-step-count">
              {arNumber.format(safeIdx + 1)} / {arNumber.format(activeSteps.length)}
            </span>
            <button
              type="button"
              className="tour-close-btn"
              aria-label="إغلاق الدليل التفاعلي"
              onClick={onClose}
            >
              <X size={15} strokeWidth={2.4} />
            </button>
          </div>

          <h3 id="tourTitle">{current.title}</h3>
          <p>{current.desc}</p>

          <div className="tour-dots" aria-label="خطوات الدليل">
            {activeSteps.map((st, i) => (
              <button
                key={st.id}
                type="button"
                className={`tour-dot${i === safeIdx ? ' on' : ''}`}
                aria-label={st.title}
                onClick={() => setStepIdx(i)}
              />
            ))}
          </div>

          <div className="tour-pop-actions">
            <button
              type="button"
              className="opt-btn compact-btn"
              disabled={safeIdx === 0}
              onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
            >
              <ChevronRight size={15} strokeWidth={2.4} />
              <span>السابق</span>
            </button>

            <button
              type="button"
              className="opt-btn compact-btn on"
              onClick={() => {
                if (safeIdx < activeSteps.length - 1) setStepIdx((i) => i + 1);
                else onClose();
              }}
            >
              <span>{safeIdx < activeSteps.length - 1 ? 'التالي' : 'إنهاء'}</span>
              {safeIdx < activeSteps.length - 1 ? (
                <ChevronLeft size={15} strokeWidth={2.4} />
              ) : null}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
