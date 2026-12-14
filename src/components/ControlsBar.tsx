import { Check, Home, Layers, Lock, RotateCcw, Shuffle, Sparkles, Undo2 } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../utils/effects';

interface ControlsBarProps {
  canUndo: boolean;
  canCompact: boolean;
  showShuffleBtn: boolean;
  canShuffle: boolean;
  safeLock: boolean;
  onUndo: () => void;
  onCompact: () => void;
  onShuffle: () => void;
  onReset: () => void;
  onFresh: () => void;
  onGoHome: () => void;
}

export function ControlsBar({
  canUndo,
  canCompact,
  showShuffleBtn,
  canShuffle,
  safeLock,
  onUndo,
  onCompact,
  onShuffle,
  onReset,
  onFresh,
  onGoHome,
}: ControlsBarProps) {
  const [armedAction, setArmedAction] = useState<'reset' | 'fresh' | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (safeLock && armedAction) {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = null;
      setArmedAction(null);
    }
  }, [safeLock, armedAction]);

  function handleConfirmable(kind: 'reset' | 'fresh', action: () => void) {
    if (safeLock) return;
    if (armedAction === kind) {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = null;
      setArmedAction(null);
      action();
      return;
    }
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setArmedAction(kind);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      setArmedAction(null);
    }, 3000);
  }

  return (
    <motion.div
      className="controls"
      initial={prefersReducedMotion() ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.36, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
    >
      <button
        className="ctl ctl-icon main has-tip"
        type="button"
        disabled={!canUndo}
        data-tour-id="undo"
        aria-label="تراجع"
        data-tip="تراجع"
        onClick={onUndo}
      >
        <Undo2 size={20} strokeWidth={2.35} />
      </button>

      <button
        className="ctl ctl-icon has-tip"
        type="button"
        disabled={!canCompact}
        data-tour-id="compact"
        aria-label="تجميع الأقراص"
        data-tip="تجميع الأقراص"
        onClick={onCompact}
      >
        <Layers size={20} strokeWidth={2.15} />
      </button>

      {showShuffleBtn ? (
        <button
          className="ctl ctl-icon has-tip"
          type="button"
          disabled={!canShuffle}
          aria-label="خلط المتبقي"
          data-tip="خلط المتبقي"
          onClick={onShuffle}
        >
          <Shuffle size={20} strokeWidth={2.15} />
        </button>
      ) : null}

      <button
        className={`ctl ctl-icon extra-btn has-tip${armedAction === 'reset' ? ' armed' : ''}`}
        type="button"
        disabled={safeLock}
        data-tour-id="reset"
        aria-label={armedAction === 'reset' && !safeLock ? 'تأكيد إعادة الأقراص' : 'إعادة الأقراص'}
        data-tip={
          safeLock
            ? 'القفل الآمن مفعّل'
            : armedAction === 'reset'
              ? 'اضغط للتأكيد'
              : 'إعادة الأقراص'
        }
        onClick={() => handleConfirmable('reset', onReset)}
      >
        {safeLock ? (
          <Lock size={19} strokeWidth={2.2} />
        ) : armedAction === 'reset' ? (
          <Check size={20} strokeWidth={2.5} />
        ) : (
          <RotateCcw size={20} strokeWidth={2.15} />
        )}
      </button>

      <button
        className={`ctl ctl-icon extra-btn has-tip${armedAction === 'fresh' ? ' armed' : ''}`}
        type="button"
        disabled={safeLock}
        data-tour-id="fresh"
        aria-label={armedAction === 'fresh' && !safeLock ? 'تأكيد لوحة جديدة' : 'لوحة جديدة'}
        data-tip={
          safeLock
            ? 'القفل الآمن مفعّل'
            : armedAction === 'fresh'
              ? 'اضغط للتأكيد'
              : 'لوحة جديدة'
        }
        onClick={() => handleConfirmable('fresh', onFresh)}
      >
        {safeLock ? (
          <Lock size={19} strokeWidth={2.2} />
        ) : armedAction === 'fresh' ? (
          <Check size={20} strokeWidth={2.5} />
        ) : (
          <Sparkles size={20} strokeWidth={2.15} />
        )}
      </button>

      <button
        className="ctl ctl-icon extra-btn has-tip"
        type="button"
        aria-label="الصفحة الرئيسية"
        data-tip="الصفحة الرئيسية"
        onClick={onGoHome}
      >
        <Home size={20} strokeWidth={2.15} />
      </button>
    </motion.div>
  );
}
