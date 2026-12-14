import {
  Loader2,
  Pause,
  Play,
  Repeat,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { formatAudioTime, QuranTrack } from '../hooks/useQuranPlayer';
import { arNumber } from '../types/game';
import { prefersReducedMotion } from '../utils/effects';

interface AudioModalProps {
  open: boolean;
  tracks: QuranTrack[];
  activeTrackId: string | null;
  isPlaying: boolean;
  isLoading: boolean;
  errorMsg: string;
  volume: number;
  currentTime: number;
  duration: number;
  loop: boolean;
  onClose: () => void;
  onSelectTrack: (trackId: string) => void;
  onTogglePlayPause: () => void;
  onStopTrack: () => void;
  onSeek: (time: number) => void;
  onChangeVolume: (vol: number) => void;
  onToggleLoop: () => void;
}

export function AudioModal({
  open,
  tracks,
  activeTrackId,
  isPlaying,
  isLoading,
  errorMsg,
  volume,
  currentTime,
  duration,
  loop,
  onClose,
  onSelectTrack,
  onTogglePlayPause,
  onStopTrack,
  onSeek,
  onChangeVolume,
  onToggleLoop,
}: AudioModalProps) {
  const reduced = prefersReducedMotion();
  const activeTrack = tracks.find((t) => t.id === activeTrackId) || null;
  const maxDuration = duration > 0 ? duration : 0;

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="audioTitle"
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
                <h2 id="audioTitle">التلاوات القرآنية</h2>
                <button className="close-btn" type="button" aria-label="إغلاق" onClick={onClose}>
                  <X size={18} strokeWidth={2.4} />
                </button>
              </div>
            </div>

            <div className="quran-player">
              <div className="quran-track-list" role="list" aria-label="قائمة القراء">
                {tracks.map((track) => {
                  const selected = track.id === activeTrackId;
                  const trackPlaying = selected && isPlaying;
                  const trackLoading = selected && isLoading;
                  return (
                    <button
                      key={track.id}
                      type="button"
                      className={`quran-track-btn${selected ? ' on' : ''}`}
                      onClick={() => onSelectTrack(track.id)}
                    >
                      <span className="quran-track-ico" aria-hidden="true">
                        {trackLoading ? (
                          <Loader2 size={18} strokeWidth={2.3} className="spin-ico" />
                        ) : trackPlaying ? (
                          <Pause size={18} strokeWidth={2.4} />
                        ) : (
                          <Play size={18} strokeWidth={2.4} />
                        )}
                      </span>
                      <span className="quran-track-copy">
                        <strong>{track.reciter}</strong>
                        <span>{track.title}</span>
                      </span>
                      {selected ? (
                        <span className="quran-track-state">
                          {trackLoading ? 'تحميل...' : trackPlaying ? 'يعمل الآن' : 'متوقف مؤقتاً'}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>

              {errorMsg ? (
                <p className="quran-error" role="alert">
                  {errorMsg}
                </p>
              ) : null}

              <div className="set-group quran-controls-box">
                <div className="quran-transport">
                  <button
                    type="button"
                    className="opt-btn on quran-play-main"
                    onClick={onTogglePlayPause}
                  >
                    {isLoading ? (
                      <Loader2 size={16} strokeWidth={2.3} className="spin-ico" />
                    ) : isPlaying ? (
                      <Pause size={16} strokeWidth={2.4} />
                    ) : (
                      <Play size={16} strokeWidth={2.4} />
                    )}
                    <span>
                      {isPlaying
                        ? 'إيقاف مؤقت'
                        : activeTrack
                          ? 'متابعة التلاوة'
                          : 'تشغيل التلاوة'}
                    </span>
                  </button>

                  <button
                    type="button"
                    className={`opt-btn compact-btn${loop ? ' on' : ''}`}
                    onClick={onToggleLoop}
                    aria-pressed={loop}
                    title="تكرار التلاوة"
                    aria-label="تكرار التلاوة"
                  >
                    <Repeat size={15} strokeWidth={2.3} />
                  </button>

                  <button
                    type="button"
                    className="opt-btn compact-btn"
                    disabled={!activeTrack}
                    onClick={onStopTrack}
                    title="إيقاف وتفريغ الذاكرة"
                    aria-label="إيقاف نهائي"
                  >
                    <Square size={14} strokeWidth={2.3} />
                  </button>
                </div>

                {activeTrack ? (
                  <div className="quran-progress">
                    <input
                      type="range"
                      aria-label="موضع التلاوة"
                      min="0"
                      max={maxDuration || 100}
                      step="1"
                      disabled={!maxDuration}
                      value={maxDuration ? Math.min(currentTime, maxDuration) : 0}
                      onChange={(e) => onSeek(parseFloat(e.target.value))}
                    />
                    <div className="quran-times" dir="ltr">
                      <span>{formatAudioTime(currentTime)}</span>
                      <span>{maxDuration ? formatAudioTime(maxDuration) : '--:--'}</span>
                    </div>
                  </div>
                ) : null}

                <div className="slider-row quran-vol-row">
                  <button
                    type="button"
                    className="quran-mute-btn"
                    onClick={() => onChangeVolume(volume > 0 ? 0 : 70)}
                    aria-label={volume === 0 ? 'إلغاء كتم التلاوة' : 'كتم التلاوة'}
                  >
                    {volume === 0 ? (
                      <VolumeX size={17} strokeWidth={2.2} />
                    ) : (
                      <Volume2 size={17} strokeWidth={2.2} />
                    )}
                  </button>
                  <label htmlFor="quranVolRange">درجة الصوت</label>
                  <input
                    id="quranVolRange"
                    type="range"
                    min="0"
                    max="100"
                    step="1"
                    value={volume}
                    onChange={(e) => onChangeVolume(parseInt(e.target.value, 10))}
                  />
                  <span className="slider-val">{arNumber.format(volume)}٪</span>
                </div>
              </div>

              <p className="font-note quran-note">
                يتم بث التلاوة عند التشغيل فقط للحفاظ على سرعة الموقع وذاكرة الجهاز، وتستمر التلاوة بالعمل حتى عند إغلاق هذه النافذة.
              </p>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
