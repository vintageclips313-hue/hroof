import { Eye, EyeOff, Shuffle, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { arNumber, DIFFICULTIES, Difficulty, LETTERS, N } from '../types/game';
import { prefersReducedMotion } from '../utils/effects';
import { generateHiddenMask, generateLetters } from '../utils/letters';

export type BuilderMode = 'pick' | 'swap' | 'hide';

interface BoardBuilderModalProps {
  open: boolean;
  initialMode?: BuilderMode;
  initialLetters: string[];
  initialHidden: boolean[];
  difficulty: Difficulty;
  onSelectDifficulty: (diff: Difficulty) => void;
  onClose: () => void;
  onApplyNew: (letters: string[], hiddenMask: boolean[]) => void;
  onApplyKeep: (letters: string[], hiddenMask: boolean[]) => void;
}

export function BoardBuilderModal({
  open,
  initialMode = 'pick',
  initialLetters,
  initialHidden,
  difficulty,
  onSelectDifficulty,
  onClose,
  onApplyNew,
  onApplyKeep,
}: BoardBuilderModalProps) {
  const [bLetters, setBLetters] = useState<string[]>(initialLetters);
  const [bHidden, setBHidden] = useState<boolean[]>(initialHidden);
  const [bSel, setBSel] = useState(0);
  const [bMode, setBMode] = useState<BuilderMode>(initialMode);
  const [bSwapA, setBSwapA] = useState(-1);

  useEffect(() => {
    if (open) {
      setBLetters(initialLetters.slice());
      setBHidden(
        initialHidden.length === N ? initialHidden.slice() : new Array(N).fill(false)
      );
      setBSel(0);
      setBSwapA(-1);
      setBMode(initialMode);
    }
  }, [open, initialLetters, initialHidden, initialMode]);

  function handleCellClick(i: number) {
    if (bMode === 'pick') {
      setBSel(i);
    } else if (bMode === 'hide') {
      setBHidden((prev) => {
        const next = prev.slice();
        next[i] = !next[i];
        return next;
      });
    } else if (bSwapA < 0) {
      setBSwapA(i);
    } else {
      const next = bLetters.slice();
      const tmp = next[bSwapA];
      next[bSwapA] = next[i];
      next[i] = tmp;
      setBLetters(next);

      setBHidden((prev) => {
        const nextH = prev.slice();
        const th = nextH[bSwapA];
        nextH[bSwapA] = nextH[i];
        nextH[i] = th;
        return nextH;
      });

      setBSwapA(-1);
    }
  }

  function handleKeyboardPick(ch: string) {
    if (bMode !== 'pick') {
      setBMode('pick');
      setBSwapA(-1);
    }
    setBLetters((prev) => {
      const next = prev.slice();
      next[bSel] = ch;
      return next;
    });
    setBSel((prev) => (prev + 1) % N);
  }

  const hiddenTotal = bHidden.filter(Boolean).length;

  const hintText =
    bMode === 'pick'
      ? 'اضغط على أي مربع ثم اختر الحرف البديل من لوحة الحروف بالأسفل.'
      : bMode === 'hide'
        ? `اضغط على المربعات لتغطيتها بالشعار أو كشفها (المخفي حالياً: ${arNumber.format(hiddenTotal)} من ${arNumber.format(N)}).`
        : bSwapA < 0
          ? 'اضغط على القرص الأول لتبديل مكانه.'
          : 'الآن اضغط على القرص الثاني للتبديل.';

  const reduced = prefersReducedMotion();

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="builderTitle"
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduced ? undefined : { opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            className="modal"
            initial={reduced ? false : { opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="modal-sticky">
              <div className="modal-head">
                <h2 id="builderTitle">منشئ الطاولة وتخصيص الحروف</h2>
                <button className="close-btn" type="button" aria-label="إغلاق" onClick={onClose}>
                  <X size={18} strokeWidth={2.4} />
                </button>
              </div>
            </div>

            <div className="set-group">
              <h3 className="set-label">توليد وتعديل الحروف والأقراص المخفية</h3>
              <div className="opt-row">
                {DIFFICULTIES.map((d) => (
                  <button
                    key={d.id}
                    className={`opt-btn${difficulty === d.id ? ' on' : ''}`}
                    type="button"
                    onClick={() => onSelectDifficulty(d.id)}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
              <div className="opt-row">
                <button
                  className="opt-btn"
                  type="button"
                  onClick={() => setBLetters(generateLetters(difficulty))}
                >
                  توليد توزيع جديد
                </button>
                <button
                  className={`opt-btn${bMode === 'pick' ? ' on' : ''}`}
                  type="button"
                  onClick={() => {
                    setBMode('pick');
                    setBSwapA(-1);
                  }}
                >
                  تغيير الحرف
                </button>
                <button
                  className={`opt-btn${bMode === 'swap' ? ' on' : ''}`}
                  type="button"
                  onClick={() => {
                    setBMode('swap');
                    setBSwapA(-1);
                  }}
                >
                  تبديل أماكن
                </button>
                <button
                  className={`opt-btn${bMode === 'hide' ? ' on' : ''}`}
                  type="button"
                  onClick={() => {
                    setBMode('hide');
                    setBSwapA(-1);
                  }}
                >
                  <EyeOff size={15} />
                  <span>تحديد المخفي</span>
                </button>
              </div>
              {bMode === 'hide' ? (
                <div className="opt-row">
                  <button
                    className="opt-btn compact-btn"
                    type="button"
                    onClick={() => setBHidden(new Array(N).fill(true))}
                  >
                    <EyeOff size={14} />
                    <span>إخفاء الكل</span>
                  </button>
                  <button
                    className="opt-btn compact-btn"
                    type="button"
                    onClick={() => setBHidden(new Array(N).fill(false))}
                  >
                    <Eye size={14} />
                    <span>كشف الكل</span>
                  </button>
                  <button
                    className="opt-btn compact-btn"
                    type="button"
                    onClick={() =>
                      setBHidden(generateHiddenMask(Math.max(1, hiddenTotal || 12), 'random'))
                    }
                  >
                    <Shuffle size={14} />
                    <span>عشوائي ({arNumber.format(Math.max(1, hiddenTotal || 12))})</span>
                  </button>
                </div>
              ) : null}
              <p className="font-note">{hintText}</p>
            </div>

            <div className="mini-grid">
              {bLetters.map((ch, idx) => (
                <button
                  key={idx}
                  type="button"
                  className={`mcell${bMode === 'pick' && idx === bSel ? ' sel' : ''}${bMode === 'swap' && idx === bSwapA ? ' swap-a' : ''}${bHidden[idx] ? ' is-hidden-mark' : ''}`}
                  onClick={() => handleCellClick(idx)}
                >
                  {ch}
                </button>
              ))}
            </div>

            {bMode !== 'hide' ? (
              <div className="kb-letters">
                {LETTERS.map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    className="kblet"
                    onClick={() => handleKeyboardPick(ch)}
                  >
                    {ch}
                  </button>
                ))}
              </div>
            ) : null}

            <div className="opt-row">
              <button
                className="ctl main flex-1"
                type="button"
                onClick={() => onApplyNew(bLetters.slice(), bHidden.slice())}
              >
                اعتماد كطاولة جديدة
              </button>
              <button
                className="ctl flex-1"
                type="button"
                onClick={() => onApplyKeep(bLetters.slice(), bHidden.slice())}
              >
                تعديل اللوحة الحالية
              </button>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
