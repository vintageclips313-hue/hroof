import { useLayoutEffect } from 'react';
import {
  CellColorMode,
  COLS,
  DEFAULT_LOGO_URL,
  DiscColorMode,
  LetterColorMode,
  N,
  ROWS,
} from '../types/game';
import { shadeHex } from '../utils/colors';
import { regionIndexOf } from '../utils/letters';

interface GameBoardProps {
  letters: string[];
  off: boolean[];
  hidden: boolean[];
  customLogo: string;
  discMode: DiscColorMode;
  perDiscColors: string[];
  letterMode: LetterColorMode;
  perLetterColors: string[];
  cellMode: CellColorMode;
  perCellColors: string[];
  cellRefs: React.MutableRefObject<(HTMLDivElement | null)[]>;
  discRefs: React.MutableRefObject<(HTMLButtonElement | null)[]>;
  woodRef?: React.MutableRefObject<HTMLDivElement | null>;
  onToggleDisc: (index: number) => void;
}

export function GameBoard({
  letters,
  off,
  hidden,
  customLogo,
  discMode,
  perDiscColors,
  letterMode,
  perLetterColors,
  cellMode,
  perCellColors,
  cellRefs,
  discRefs,
  woodRef,
  onToggleDisc,
}: GameBoardProps) {
  useLayoutEffect(() => {
    for (let i = 0; i < N; i++) {
      const discEl = discRefs.current[i];
      if (discEl) {
        if (discMode === 'multi' && perDiscColors[i]) {
          const c = perDiscColors[i];
          discEl.style.setProperty('--d-rim', shadeHex(c, 0.32));
          discEl.style.setProperty('--d-face', c);
          discEl.style.setProperty('--d-deep', shadeHex(c, -0.34));
          discEl.style.setProperty('--d-edge', shadeHex(c, -0.58));
        } else {
          discEl.style.removeProperty('--d-rim');
          discEl.style.removeProperty('--d-face');
          discEl.style.removeProperty('--d-deep');
          discEl.style.removeProperty('--d-edge');
        }

        if (letterMode === 'multi' && perLetterColors[i]) {
          discEl.style.setProperty('--d-fg', perLetterColors[i]);
        } else {
          discEl.style.removeProperty('--d-fg');
        }
      }

      const cellEl = cellRefs.current[i];
      if (cellEl) {
        if (cellMode === 'multi' && perCellColors[i]) {
          const cc = perCellColors[i];
          cellEl.style.setProperty('--c-a', cc);
          cellEl.style.setProperty('--c-b', shadeHex(cc, 0.22));
        } else {
          cellEl.style.removeProperty('--c-a');
          cellEl.style.removeProperty('--c-b');
        }
      }
    }
  }, [
    discMode,
    perDiscColors,
    letterMode,
    perLetterColors,
    cellMode,
    perCellColors,
    discRefs,
    cellRefs,
  ]);

  return (
    <>
      <section className="frame">
        <div className="wood" ref={woodRef}>
          <span className="pin tl" />
          <span className="pin tr" />
          <span className="pin bl" />
          <span className="pin br" />
          <div className="board" role="group" aria-label="لوحة الحروف">
            {Array.from({ length: N }, (_, i) => {
              const r = Math.floor(i / COLS);
              const c = i % COLS;
              const region = regionIndexOf(i);
              const isRb = r % 3 === 2 && r < ROWS - 1;
              const isRe = c % 2 === 1 && c < COLS - 1;
              const isOff = !!off[i];
              const isHidden = !isOff && !!hidden[i];
              const ch = letters[i] || '';

              return (
                <div
                  key={i}
                  ref={(el) => {
                    cellRefs.current[i] = el;
                  }}
                  className={`cell r${region}${isRb ? ' rb' : ''}${isRe ? ' re' : ''}`}
                >
                  <button
                    ref={(el) => {
                      discRefs.current[i] = el;
                    }}
                    type="button"
                    className={`disc${isOff ? ' off' : ''}${isHidden ? ' is-hidden' : ''}`}
                    aria-label={
                      isOff
                        ? 'مكان فارغ، يعيد الحرف'
                        : isHidden
                          ? 'قرص مخفي بالشعار، اضغط للكشف'
                          : `حرف ${ch}`
                    }
                    onPointerMove={(e) => {
                      if (isOff || e.pointerType === 'touch') return;
                      const rect = e.currentTarget.getBoundingClientRect();
                      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
                      const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
                      e.currentTarget.style.setProperty('--tilt-y', `${(nx * 9).toFixed(2)}deg`);
                      e.currentTarget.style.setProperty('--tilt-x', `${(-ny * 9).toFixed(2)}deg`);
                      e.currentTarget.style.setProperty(
                        '--glare-x',
                        `${(30 + nx * 16).toFixed(1)}%`
                      );
                      e.currentTarget.style.setProperty(
                        '--glare-y',
                        `${(20 + ny * 14).toFixed(1)}%`
                      );
                    }}
                    onPointerLeave={(e) => {
                      e.currentTarget.style.removeProperty('--tilt-y');
                      e.currentTarget.style.removeProperty('--tilt-x');
                      e.currentTarget.style.removeProperty('--glare-x');
                      e.currentTarget.style.removeProperty('--glare-y');
                    }}
                    onClick={() => onToggleDisc(i)}
                  >
                    {isHidden ? (
                      <span className="disc-logo-face">
                        <img src={customLogo || DEFAULT_LOGO_URL} alt="" />
                      </span>
                    ) : (
                      <span className="d-ch">{ch}</span>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>
      <div className="live-note">منطقة آمنة بالأسفل لتعليقات البث المباشر</div>
    </>
  );
}
