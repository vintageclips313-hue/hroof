import { RefreshCw, WifiOff } from 'lucide-react';
import { motion } from 'motion/react';
import { N } from '../types/game';
import { prefersReducedMotion } from '../utils/effects';

interface SkeletonPageProps {
  mode: 'slow' | 'offline';
  onRetryConnection: () => void;
  onContinueOffline?: () => void;
}

export function SkeletonPage({
  mode,
  onRetryConnection,
  onContinueOffline,
}: SkeletonPageProps) {
  const reduced = prefersReducedMotion();
  const isOffline = mode === 'offline';

  return (
    <main className="wrap skel-page" aria-busy={!isOffline} aria-live="polite">
      {/* Header Skeleton */}
      <div className="stage-header skel-header" aria-hidden="true">
        <div className="brand">
          <div className="skel-block skel-circle skel-logo" />
          <div className="brand-text">
            <div className="skel-block skel-title" />
            <div className="skel-block skel-sub" />
          </div>
        </div>

        <div className="header-actions">
          <div className="skel-block skel-win" />
          <div className="skel-block skel-win" />
          <div className="skel-block skel-win" />
          <div className="skel-block skel-win" />
        </div>
      </div>

      {/* Board Skeleton with Optional Offline Card */}
      <section className="frame skel-frame">
        <div className="wood skel-wood">
          <div className="board skel-board" aria-hidden="true">
            {Array.from({ length: N }, (_, idx) => (
              <div key={idx} className="cell skel-cell">
                <div className="skel-block skel-disc" />
              </div>
            ))}
          </div>

          {isOffline ? (
            <motion.div
              className="skel-offline-overlay"
              initial={reduced ? false : { opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="skel-offline-card" role="alert">
                <div className="skel-offline-icon" aria-hidden="true">
                  <WifiOff size={26} strokeWidth={2.1} />
                </div>
                <h2>لا يوجد اتصال بالإنترنت</h2>
                <p>
                  تعذّر الاتصال بالشبكة حالياً أو أن الاتصال بطيء جداً. يمكنك إعادة المحاولة أو المتابعة بالنسخة المحفوظة على جهازك.
                </p>
                <div className="skel-offline-actions">
                  <button
                    className="opt-btn on"
                    type="button"
                    onClick={onRetryConnection}
                  >
                    <RefreshCw size={16} strokeWidth={2.3} />
                    <span>إعادة المحاولة</span>
                  </button>
                  {onContinueOffline ? (
                    <button
                      className="opt-btn"
                      type="button"
                      onClick={onContinueOffline}
                    >
                      <span>المتابعة محلياً</span>
                    </button>
                  ) : null}
                </div>
              </div>
            </motion.div>
          ) : (
            <div className="skel-slow-banner" role="status">
              <span>جاري تحميل الطاولة والخطوط...</span>
            </div>
          )}
        </div>
      </section>

      {/* Bottom Controls Skeleton */}
      <div className="controls skel-controls" aria-hidden="true">
        <div className="skel-block skel-ctl" />
        <div className="skel-block skel-ctl" />
        <div className="skel-block skel-ctl" />
        <div className="skel-block skel-ctl" />
        <div className="skel-block skel-ctl" />
      </div>
    </main>
  );
}
