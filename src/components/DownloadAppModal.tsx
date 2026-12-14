import { Download, MoreVertical, PlusSquare, Share, Smartphone, Tablet, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { prefersReducedMotion } from '../utils/effects';

interface DownloadAppModalProps {
  open: boolean;
  isInstallable: boolean;
  isIOS: boolean;
  isIPad: boolean;
  isAndroid: boolean;
  onInstall: () => Promise<boolean>;
  onClose: () => void;
}

export function DownloadAppModal({
  open,
  isInstallable,
  isIOS,
  isIPad,
  isAndroid,
  onInstall,
  onClose,
}: DownloadAppModalProps) {
  const reduced = prefersReducedMotion();

  async function handleDirectInstall() {
    const accepted = await onInstall();
    if (accepted) onClose();
  }

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="downloadAppTitle"
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduced ? undefined : { opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            className="modal audio-modal"
            initial={reduced ? false : { opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="modal-sticky">
              <div className="modal-head">
                <h2 id="downloadAppTitle">تثبيت التطبيق</h2>
                <button className="close-btn" type="button" aria-label="إغلاق" onClick={onClose}>
                  <X size={18} strokeWidth={2.4} />
                </button>
              </div>
            </div>

            <div className="install-modal-body">
              <div className="install-hero">
                <div className="audio-soon-icon" aria-hidden="true">
                  {isIPad ? (
                    <Tablet size={28} strokeWidth={2} />
                  ) : (
                    <Smartphone size={28} strokeWidth={2} />
                  )}
                </div>
                <h3>تطبيق حروف للآيباد والآيفون والأندرويد</h3>
                <p>
                  ثبّت التطبيق على الشاشة الرئيسية ليعمل بملء الشاشة وبدون اتصال بالإنترنت كأي تطبيق أصلي.
                </p>
              </div>

              {isInstallable ? (
                <button
                  className="opt-btn on install-primary-btn"
                  type="button"
                  onClick={() => void handleDirectInstall()}
                >
                  <Download size={17} strokeWidth={2.4} />
                  <span>تثبيت التطبيق الآن</span>
                </button>
              ) : null}

              {(!isAndroid || isIOS) ? (
                <div className="set-group install-guide-card">
                  <h4 className="set-label">
                    {isIPad ? 'خطوات التثبيت على الآيباد (Safari)' : 'التثبيت على الآيباد والآيفون (Safari)'}
                  </h4>
                  <ol className="install-steps">
                    <li>
                      <span className="install-step-ico" aria-hidden="true">
                        <Share size={15} strokeWidth={2.3} />
                      </span>
                      <span>
                        اضغط زر <strong>المشاركة</strong> في شريط متصفح Safari (أعلى الشاشة في الآيباد أو أسفلها في الآيفون).
                      </span>
                    </li>
                    <li>
                      <span className="install-step-ico" aria-hidden="true">
                        <PlusSquare size={15} strokeWidth={2.3} />
                      </span>
                      <span>
                        اختر <strong>إضافة إلى الشاشة الرئيسية</strong> (Add to Home Screen).
                      </span>
                    </li>
                    <li>
                      <span className="install-step-num" aria-hidden="true">٣</span>
                      <span>
                        اضغط <strong>إضافة</strong> ليظهر تطبيق «حروف» بأيقونته مباشرة على جهازك.
                      </span>
                    </li>
                  </ol>
                </div>
              ) : null}

              {!isIOS && !isInstallable ? (
                <div className="set-group install-guide-card">
                  <h4 className="set-label">التثبيت على الأندرويد (Chrome)</h4>
                  <ol className="install-steps">
                    <li>
                      <span className="install-step-ico" aria-hidden="true">
                        <MoreVertical size={15} strokeWidth={2.3} />
                      </span>
                      <span>
                        افتح قائمة المتصفح <strong>⋮</strong> في أعلى الزاوية.
                      </span>
                    </li>
                    <li>
                      <span className="install-step-ico" aria-hidden="true">
                        <Download size={15} strokeWidth={2.3} />
                      </span>
                      <span>
                        اختر <strong>تثبيت التطبيق</strong> أو <strong>إضافة إلى الشاشة الرئيسية</strong>.
                      </span>
                    </li>
                  </ol>
                </div>
              ) : null}

              <button className="opt-btn" type="button" onClick={onClose}>
                إغلاق
              </button>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
