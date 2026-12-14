import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Grid2X2,
  HelpCircle,
  MessageCircle,
  RotateCcw,
  Shuffle,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import {
  arNumber,
  CELL_SWATCHES,
  DEFAULT_LOGO_URL,
  DIFFICULTIES,
  Difficulty,
  DISC_SWATCHES,
  FONT_LIST,
  GameState,
  HIDDEN_MODES,
  HiddenPlacementMode,
  LETTER_SWATCHES,
  N,
  SKINS,
  SkinId,
  ThemePreset,
} from '../types/game';
import { prefersReducedMotion } from '../utils/effects';
import { preloadAllOptionalFonts } from '../utils/fontLoader';
import type { BuilderMode } from './BoardBuilderModal';

type SettingsTab = 'board' | 'letters' | 'style' | 'brand' | 'live';

const PROFILE_PHOTO_URL = '/assets/aistudio/27285_611ebbb9.webp';
const TIKTOK_HANDLE = 'Rabieealiraqi';
const TIKTOK_URL = `https://www.tiktok.com/@${TIKTOK_HANDLE}`;

interface SettingsModalProps {
  open: boolean;
  state: GameState;
  fontStatusMsg: string;
  stageMode: boolean;
  portraitMode: boolean;
  presets: ThemePreset[];
  onClose: () => void;
  onUpdateState: (updater: (prev: GameState) => GameState) => void;
  onSelectDifficulty: (diff: Difficulty) => void;
  onOpenBuilder: (mode?: BuilderMode) => void;
  onToggleHiddenEnabled: () => void;
  onChangeHiddenCount: (count: number) => void;
  onSelectHiddenMode: (mode: HiddenPlacementMode) => void;
  onRegenerateHidden: () => void;
  onRevealAllHidden: () => void;
  onOpenCrop: () => void;
  onUploadFont: (file: File) => void;
  onSelectPresetFont: (fontCss: string) => void;
  onSelectSkin: (skin: SkinId) => void;
  onRandomizeAll: () => void;
  onResetAllColors: () => void;
  onSetDiscMode: (mode: 'skin' | 'multi') => void;
  onRandomDiscSingle: () => void;
  onPickDiscColor: (color: string) => void;
  onSetLetterMode: (mode: 'skin' | 'multi') => void;
  onRandomLetterSingle: () => void;
  onPickLetterColor: (color: string) => void;
  onSetCellMode: (mode: 'skin' | 'single' | 'regions' | 'multi') => void;
  onRandomCells: () => void;
  onPickSingleCell: (color: string) => void;
  onPickRegionCell: (regionIdx: number, color: string) => void;
  onUploadBgImage: (file: File) => void;
  onRandomPageBg: () => void;
  onClearPageBg: () => void;
  onToggleStage: () => void;
  onTogglePortrait: () => void;
  onTestSound: () => void;
  onBuzzSample: () => void;
  onSavePreset: (name: string) => void;
  onApplyPreset: (preset: ThemePreset) => void;
  onDeletePreset: (index: number) => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  onReplayTour: () => void;
  onResetAllDefaults: () => void;
  isInstalled: boolean;
  onOpenInstall: () => void;
}

function SwatchButton({
  color,
  title,
  active,
  onClick,
}: {
  color: string;
  title: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      ref={(el) => {
        if (el) el.style.backgroundColor = color;
      }}
      className={`swatch${active ? ' on' : ''}`}
      type="button"
      title={title}
      onClick={onClick}
    />
  );
}

export function SettingsModal({
  open,
  state,
  fontStatusMsg,
  stageMode,
  portraitMode,
  presets,
  onClose,
  onUpdateState,
  onSelectDifficulty,
  onOpenBuilder,
  onToggleHiddenEnabled,
  onChangeHiddenCount,
  onSelectHiddenMode,
  onRegenerateHidden,
  onRevealAllHidden,
  onOpenCrop,
  onUploadFont,
  onSelectPresetFont,
  onSelectSkin,
  onRandomizeAll,
  onResetAllColors,
  onSetDiscMode,
  onRandomDiscSingle,
  onPickDiscColor,
  onSetLetterMode,
  onRandomLetterSingle,
  onPickLetterColor,
  onSetCellMode,
  onRandomCells,
  onPickSingleCell,
  onPickRegionCell,
  onUploadBgImage,
  onRandomPageBg,
  onClearPageBg,
  onToggleStage,
  onTogglePortrait,
  onTestSound,
  onBuzzSample,
  onSavePreset,
  onApplyPreset,
  onDeletePreset,
  onExportBackup,
  onImportBackup,
  onReplayTour,
  onResetAllDefaults,
  isInstalled,
  onOpenInstall,
}: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>('board');
  const [presetName, setPresetName] = useState('');
  const [copiedHandle, setCopiedHandle] = useState(false);
  const [armedResetDefaults, setArmedResetDefaults] = useState(false);
  const resetTimerRef = useRef<number | null>(null);
  const modalBoxRef = useRef<HTMLDivElement>(null);
  const fontFileRef = useRef<HTMLInputElement>(null);
  const bgImgFileRef = useRef<HTMLInputElement>(null);
  const importFileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open && (activeTab === 'letters' || activeTab === 'brand')) {
      preloadAllOptionalFonts();
    }
  }, [open, activeTab]);

  useEffect(() => {
    if (!open) {
      setArmedResetDefaults(false);
      if (resetTimerRef.current) {
        window.clearTimeout(resetTimerRef.current);
        resetTimerRef.current = null;
      }
    }
  }, [open]);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) window.clearTimeout(resetTimerRef.current);
    };
  }, []);

  function handleConfirmResetDefaults() {
    if (armedResetDefaults) {
      if (resetTimerRef.current) {
        window.clearTimeout(resetTimerRef.current);
        resetTimerRef.current = null;
      }
      setArmedResetDefaults(false);
      onResetAllDefaults();
      return;
    }
    if (resetTimerRef.current) window.clearTimeout(resetTimerRef.current);
    setArmedResetDefaults(true);
    resetTimerRef.current = window.setTimeout(() => {
      resetTimerRef.current = null;
      setArmedResetDefaults(false);
    }, 3200);
  }

  function switchTab(tab: SettingsTab) {
    setActiveTab(tab);
    if (modalBoxRef.current) modalBoxRef.current.scrollTop = 0;
  }

  async function handleCopyHandle() {
    try {
      await navigator.clipboard.writeText(`@${TIKTOK_HANDLE}`);
      setCopiedHandle(true);
      window.setTimeout(() => setCopiedHandle(false), 1800);
    } catch {
      // Fallback ignored if clipboard permission unavailable
    }
  }

  const tabs: { id: SettingsTab; label: string }[] = [
    { id: 'board', label: 'الطاولة والتخصيص' },
    { id: 'letters', label: 'الحروف' },
    { id: 'style', label: 'الألوان والخلفيات' },
    { id: 'brand', label: 'العنوان والشعار' },
    { id: 'live', label: 'البث والحفظ' },
  ];

  const reduced = prefersReducedMotion();

  const renderPageBackgroundGroup = () => (
    <div className="set-group">
      <h3 className="set-label">خلفية الصفحة (صورة أو لون)</h3>
      <div className="opt-row">
        <button
          className="opt-btn on"
          type="button"
          onClick={() => bgImgFileRef.current?.click()}
        >
          اختيار صورة خلفية
        </button>
        <input
          ref={bgImgFileRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onUploadBgImage(file);
            e.target.value = '';
          }}
        />
        <button className="opt-btn" type="button" onClick={onRandomPageBg}>
          لون عشوائي
        </button>
        <button
          className="opt-btn"
          type="button"
          disabled={!state.pageBg && !state.pageBgImg}
          onClick={onClearPageBg}
        >
          إزالة الخلفية
        </button>
      </div>
      {state.pageBgImg ? (
        <div className="slider-row">
          <label htmlFor="bgDimRange">تعتيم الصورة</label>
          <input
            id="bgDimRange"
            type="range"
            min="0"
            max="75"
            step="5"
            value={state.pageBgDim}
            onChange={(e) =>
              onUpdateState((prev) => ({
                ...prev,
                pageBgDim: parseInt(e.target.value, 10),
              }))
            }
          />
          <span className="slider-val">{arNumber.format(state.pageBgDim)}٪</span>
        </div>
      ) : null}
    </div>
  );

  const renderLogoGroup = () => (
    <div className="set-group">
      <h3 className="set-label">صورة الشعار (القص والتعديل)</h3>
      <div className="logo-preview-row">
        <img
          className="logo-preview-thumb"
          src={state.customLogo || DEFAULT_LOGO_URL}
          alt="الشعار الحالي"
        />
        <div className="opt-row flex-1">
          <button className="opt-btn on" type="button" onClick={onOpenCrop}>
            تعديل وقص صورة الشعار
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="setTitle"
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
            ref={modalBoxRef}
            initial={reduced ? false : { opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="modal-sticky">
              <div className="modal-head">
                <h2 id="setTitle">الإعدادات</h2>
                <button className="close-btn" type="button" aria-label="إغلاق" onClick={onClose}>
                  <X size={18} strokeWidth={2.4} />
                </button>
              </div>
              <nav className="tab-bar" role="tablist" aria-label="أقسام الإعدادات">
                {tabs.map((t) => {
                  const on = activeTab === t.id;
                  return (
                    <button
                      key={t.id}
                      className={`tab-btn${on ? ' on' : ''}`}
                      type="button"
                      role="tab"
                      aria-selected={on}
                      onClick={() => switchTab(t.id)}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </nav>
            </div>

            <motion.div
              key={activeTab}
              initial={reduced ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
            >
              {/* التبويب 1: الطاولة والتخصيص */}
              {activeTab === 'board' && (
                <div className="tab-pane">
                  <div className="set-group">
                    <h3 className="set-label">مستوى توزيع الحروف والطاولة</h3>
                    <div className="opt-row">
                      {DIFFICULTIES.map((d) => (
                        <button
                          key={d.id}
                          className={`opt-btn${state.difficulty === d.id ? ' on' : ''}`}
                          type="button"
                          onClick={() => onSelectDifficulty(d.id)}
                        >
                          {d.label}
                        </button>
                      ))}
                    </div>
                    <div className="opt-row">
                      <button
                        className="opt-btn on"
                        type="button"
                        onClick={() => onOpenBuilder('pick')}
                      >
                        تخصيص واختيار الحروف يدوياً
                      </button>
                    </div>
                  </div>

                  <div className="set-group">
                    <div className="set-head-row">
                      <h3 className="set-label">الأقراص المخفية (تُخفى بالشعار)</h3>
                      <button
                        className={`opt-btn compact-btn${state.hiddenEnabled ? ' on' : ''}`}
                        type="button"
                        onClick={onToggleHiddenEnabled}
                      >
                        {state.hiddenEnabled ? <EyeOff size={15} /> : <Eye size={15} />}
                        <span>{state.hiddenEnabled ? 'مفعّلة' : 'معطّلة'}</span>
                      </button>
                    </div>
                    <p className="font-note">
                      عند تفعيلها تظهر صورة الشعار على الأقراص المخفية، وينكشف الحرف عند الضغط الأول ثم يُزال بالضغط الثاني.
                    </p>

                    {state.hiddenEnabled ? (
                      <>
                        <div className="slider-row">
                          <label htmlFor="hiddenCountRange">عدد المخفي</label>
                          <input
                            id="hiddenCountRange"
                            type="range"
                            min="1"
                            max={N}
                            step="1"
                            value={state.hiddenCount}
                            onChange={(e) => onChangeHiddenCount(parseInt(e.target.value, 10))}
                          />
                          <span className="slider-val">{arNumber.format(state.hiddenCount)}</span>
                        </div>

                        <div className="opt-row">
                          {[6, 12, 24, 36, N].map((cnt) => (
                            <button
                              key={cnt}
                              className={`opt-btn compact-btn${state.hiddenCount === cnt ? ' on' : ''}`}
                              type="button"
                              onClick={() => onChangeHiddenCount(cnt)}
                            >
                              {cnt === N ? `الكل (${arNumber.format(N)})` : arNumber.format(cnt)}
                            </button>
                          ))}
                        </div>

                        <span className="sub-label">أماكن التوزيع</span>
                        <div className="opt-row">
                          {HIDDEN_MODES.map((m) => (
                            <button
                              key={m.id}
                              className={`opt-btn compact-btn${state.hiddenMode === m.id ? ' on' : ''}`}
                              type="button"
                              onClick={() => {
                                if (m.id === 'manual') {
                                  onSelectHiddenMode('manual');
                                  onOpenBuilder('hide');
                                } else {
                                  onSelectHiddenMode(m.id);
                                }
                              }}
                            >
                              {m.label}
                            </button>
                          ))}
                        </div>

                        <div className="opt-row">
                          <button className="opt-btn" type="button" onClick={onRegenerateHidden}>
                            <Shuffle size={15} />
                            <span>إعادة توزيع المخفي</span>
                          </button>
                          <button
                            className="opt-btn"
                            type="button"
                            onClick={() => onOpenBuilder('hide')}
                          >
                            <Grid2X2 size={15} />
                            <span>تحديد الأماكن يدوياً</span>
                          </button>
                          <button className="opt-btn" type="button" onClick={onRevealAllHidden}>
                            <Eye size={15} />
                            <span>كشف المتبقي الآن</span>
                          </button>
                        </div>
                      </>
                    ) : null}
                  </div>

                  <div className="set-group">
                    <h3 className="set-label">التحكم الإضافي والقفل الآمن (Safe Lock)</h3>
                    <div className="opt-row">
                      <button
                        className={`opt-btn${state.showShuffleBtn ? ' on' : ''}`}
                        type="button"
                        onClick={() =>
                          onUpdateState((prev) => ({
                            ...prev,
                            showShuffleBtn: !prev.showShuffleBtn,
                          }))
                        }
                      >
                        {state.showShuffleBtn ? 'زر خلط المتبقي: مفعّل' : 'زر خلط المتبقي: معطّل'}
                      </button>
                      <button
                        className={`opt-btn${state.safeLock ? ' on' : ''}`}
                        type="button"
                        onClick={() =>
                          onUpdateState((prev) => ({
                            ...prev,
                            safeLock: !prev.safeLock,
                          }))
                        }
                      >
                        {state.safeLock ? 'القفل الآمن: مفعّل' : 'القفل الآمن: معطّل'}
                      </button>
                    </div>
                    <p className="font-note">
                      القفل الآمن يمنع الضغط بالخطأ على «إعادة الأقراص» و«لوحة جديدة» وتعديل الشعار أثناء البث.
                    </p>
                  </div>

                  {renderPageBackgroundGroup()}
                  {renderLogoGroup()}
                </div>
              )}

              {/* التبويب 2: الحروف */}
              {activeTab === 'letters' && (
                <div className="tab-pane">
                  <div className="set-group">
                    <h3 className="set-label">خط حروف الطاولة</h3>
                    <div className="opt-row">
                      <button
                        className="opt-btn"
                        type="button"
                        onClick={() => fontFileRef.current?.click()}
                      >
                        رفع ملف خط (.ttf / .otf / .woff2)
                      </button>
                      <input
                        ref={fontFileRef}
                        type="file"
                        accept=".ttf,.otf,.woff,.woff2"
                        hidden
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) onUploadFont(file);
                          e.target.value = '';
                        }}
                      />
                    </div>
                    {fontStatusMsg ? <p className="font-status">{fontStatusMsg}</p> : null}
                    <div className="opt-grid">
                      {FONT_LIST.map((f) => (
                        <button
                          key={f.css}
                          className={`opt-btn${!state.customFontName && state.font === f.css ? ' on' : ''}`}
                          type="button"
                          onClick={() => onSelectPresetFont(f.css)}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="set-group">
                    <h3 className="set-label">حجم الحرف وموضعه داخل القرص</h3>
                    <div className="slider-row">
                      <label htmlFor="discSizeRange">حجم الحرف</label>
                      <input
                        id="discSizeRange"
                        type="range"
                        min="3.8"
                        max="8.2"
                        step="0.1"
                        value={state.discSize}
                        onChange={(e) =>
                          onUpdateState((prev) => ({
                            ...prev,
                            discSize: parseFloat(e.target.value),
                          }))
                        }
                      />
                      <span className="slider-val">{arNumber.format(state.discSize)}</span>
                    </div>
                    <div className="slider-row">
                      <label htmlFor="discYRange">موضع الحرف</label>
                      <input
                        id="discYRange"
                        type="range"
                        min="-8"
                        max="8"
                        step="0.5"
                        value={state.discOffsetY}
                        onChange={(e) =>
                          onUpdateState((prev) => ({
                            ...prev,
                            discOffsetY: parseFloat(e.target.value),
                          }))
                        }
                      />
                      <span className="slider-val">{arNumber.format(state.discOffsetY)}</span>
                    </div>
                  </div>

                  <div className="set-group">
                    <h3 className="set-label">خطوط وأحجام العناوين</h3>
                    <span className="sub-label">خط العنوان الرئيسي</span>
                    <div className="field-row">
                      <select
                        className="sel-inp"
                        aria-label="خط العنوان الرئيسي"
                        value={state.titleFont}
                        onChange={(e) =>
                          onUpdateState((prev) => ({ ...prev, titleFont: e.target.value }))
                        }
                      >
                        {state.customFontName ? (
                          <option value="'UserCustomFont', 'Cairo', sans-serif">
                            الخط المرفوع: {state.customFontName}
                          </option>
                        ) : null}
                        {FONT_LIST.map((f) => (
                          <option key={f.css} value={f.css}>
                            {f.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="slider-row">
                      <label htmlFor="lettersTitleSizeRange">حجم الرئيسي</label>
                      <input
                        id="lettersTitleSizeRange"
                        type="range"
                        min="1.15"
                        max="2.8"
                        step="0.05"
                        value={state.titleSize}
                        onChange={(e) =>
                          onUpdateState((prev) => ({
                            ...prev,
                            titleSize: parseFloat(e.target.value),
                          }))
                        }
                      />
                      <span className="slider-val">{arNumber.format(state.titleSize)}</span>
                    </div>

                    <span className="sub-label">خط العنوان الفرعي</span>
                    <div className="field-row">
                      <select
                        className="sel-inp"
                        aria-label="خط العنوان الفرعي"
                        value={state.subFont}
                        onChange={(e) =>
                          onUpdateState((prev) => ({ ...prev, subFont: e.target.value }))
                        }
                      >
                        {state.customFontName ? (
                          <option value="'UserCustomFont', 'Cairo', sans-serif">
                            الخط المرفوع: {state.customFontName}
                          </option>
                        ) : null}
                        {FONT_LIST.map((f) => (
                          <option key={f.css} value={f.css}>
                            {f.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="slider-row">
                      <label htmlFor="lettersSubSizeRange">حجم الفرعي</label>
                      <input
                        id="lettersSubSizeRange"
                        type="range"
                        min="0.65"
                        max="1.5"
                        step="0.03"
                        value={state.subSize}
                        onChange={(e) =>
                          onUpdateState((prev) => ({
                            ...prev,
                            subSize: parseFloat(e.target.value),
                          }))
                        }
                      />
                      <span className="slider-val">{arNumber.format(state.subSize)}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* التبويب 3: الألوان والخلفيات */}
              {activeTab === 'style' && (
                <div className="tab-pane">
                  <div className="set-group">
                    <h3 className="set-label">لغة التصميم (النمط)</h3>
                    <div className="opt-grid">
                      {SKINS.map((s) => (
                        <button
                          key={s.id}
                          className={`opt-btn${state.skin === s.id ? ' on' : ''}`}
                          type="button"
                          onClick={() => onSelectSkin(s.id)}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="set-group">
                    <h3 className="set-label">الألوان والتلوين العشوائي</h3>
                    <div className="opt-row">
                      <button className="opt-btn" type="button" onClick={onRandomizeAll}>
                        عشوائي شامل للجميع
                      </button>
                      <button className="opt-btn" type="button" onClick={onResetAllColors}>
                        استعادة ألوان النمط
                      </button>
                    </div>

                    <span className="sub-label">ألوان الأقراص</span>
                    <div className="opt-row">
                      <button
                        className={`opt-btn${state.discMode === 'skin' ? ' on' : ''}`}
                        type="button"
                        onClick={() => onSetDiscMode('skin')}
                      >
                        تلقائي
                      </button>
                      <button className="opt-btn" type="button" onClick={onRandomDiscSingle}>
                        عشوائي (واحد)
                      </button>
                      <button
                        className={`opt-btn${state.discMode === 'multi' ? ' on' : ''}`}
                        type="button"
                        onClick={() => onSetDiscMode('multi')}
                      >
                        متنوع (كل قرص)
                      </button>
                    </div>
                    <div className="color-bar">
                      {DISC_SWATCHES.map((sw) => (
                        <SwatchButton
                          key={sw.color}
                          color={sw.color}
                          title={sw.title}
                          active={
                            state.discMode === 'single' &&
                            state.discColor.toLowerCase() === sw.color.toLowerCase()
                          }
                          onClick={() => onPickDiscColor(sw.color)}
                        />
                      ))}
                      <label className="color-pick-wrap">
                        <input
                          type="color"
                          value={state.discColor || '#5a255c'}
                          onChange={(e) => onPickDiscColor(e.target.value)}
                        />
                        <span>لون حر</span>
                      </label>
                    </div>

                    <span className="sub-label">ألوان الحروف</span>
                    <div className="opt-row">
                      <button
                        className={`opt-btn${state.letterMode === 'skin' ? ' on' : ''}`}
                        type="button"
                        onClick={() => onSetLetterMode('skin')}
                      >
                        تلقائي
                      </button>
                      <button className="opt-btn" type="button" onClick={onRandomLetterSingle}>
                        عشوائي (واحد)
                      </button>
                      <button
                        className={`opt-btn${state.letterMode === 'multi' ? ' on' : ''}`}
                        type="button"
                        onClick={() => onSetLetterMode('multi')}
                      >
                        متنوع (كل حرف)
                      </button>
                    </div>
                    <div className="color-bar">
                      {LETTER_SWATCHES.map((sw) => (
                        <SwatchButton
                          key={sw.color}
                          color={sw.color}
                          title={sw.title}
                          active={
                            state.letterMode === 'single' &&
                            state.letterColor.toLowerCase() === sw.color.toLowerCase()
                          }
                          onClick={() => onPickLetterColor(sw.color)}
                        />
                      ))}
                      <label className="color-pick-wrap">
                        <input
                          type="color"
                          value={state.letterColor || '#ffffff'}
                          onChange={(e) => onPickLetterColor(e.target.value)}
                        />
                        <span>لون حر</span>
                      </label>
                    </div>

                    <span className="sub-label">ألوان المربعات تحت الأقراص</span>
                    <div className="opt-row">
                      <button
                        className={`opt-btn${state.cellMode === 'skin' ? ' on' : ''}`}
                        type="button"
                        onClick={() => onSetCellMode('skin')}
                      >
                        ألوان النمط
                      </button>
                      <button
                        className={`opt-btn${state.cellMode === 'single' ? ' on' : ''}`}
                        type="button"
                        onClick={() => onSetCellMode('single')}
                      >
                        لون موحّد
                      </button>
                      <button
                        className={`opt-btn${state.cellMode === 'regions' ? ' on' : ''}`}
                        type="button"
                        onClick={() => onSetCellMode('regions')}
                      >
                        ٥ مناطق
                      </button>
                      <button
                        className={`opt-btn${state.cellMode === 'multi' ? ' on' : ''}`}
                        type="button"
                        onClick={() => onSetCellMode('multi')}
                      >
                        متنوع (كل مربع)
                      </button>
                    </div>
                    <div className="opt-row">
                      <button className="opt-btn" type="button" onClick={onRandomCells}>
                        تلوين عشوائي تحت الأقراص
                      </button>
                    </div>

                    {state.cellMode === 'single' ? (
                      <div className="color-bar">
                        {CELL_SWATCHES.map((sw) => (
                          <SwatchButton
                            key={sw.color}
                            color={sw.color}
                            title={sw.title}
                            active={state.cellSingle.toLowerCase() === sw.color.toLowerCase()}
                            onClick={() => onPickSingleCell(sw.color)}
                          />
                        ))}
                        <label className="color-pick-wrap">
                          <input
                            type="color"
                            value={state.cellSingle || '#e9dcc7'}
                            onChange={(e) => onPickSingleCell(e.target.value)}
                          />
                          <span>اختر لوناً</span>
                        </label>
                      </div>
                    ) : null}

                    {state.cellMode === 'regions' ? (
                      <div className="region-pickers">
                        {['١', '٢', '٣', '٤', '٥'].map((lbl, idx) => (
                          <label key={lbl} className="region-dot">
                            <input
                              type="color"
                              value={state.cellRegions[idx] || '#e9dcc7'}
                              onChange={(e) => onPickRegionCell(idx, e.target.value)}
                            />
                            <span>{lbl}</span>
                          </label>
                        ))}
                      </div>
                    ) : null}
                  </div>

                  {renderPageBackgroundGroup()}
                </div>
              )}

              {/* التبويب 4: العنوان والشعار */}
              {activeTab === 'brand' && (
                <div className="tab-pane">
                  <div className="set-group">
                    <h3 className="set-label">العنوان الرئيسي</h3>
                    <div className="field-row">
                      <input
                        className="txt-inp"
                        type="text"
                        maxLength={36}
                        placeholder="العنوان الرئيسي"
                        value={state.titleText}
                        onChange={(e) =>
                          onUpdateState((prev) => ({ ...prev, titleText: e.target.value }))
                        }
                      />
                      <label className="color-pick-wrap">
                        <input
                          type="color"
                          value={state.titleColor || '#2b182c'}
                          onChange={(e) =>
                            onUpdateState((prev) => ({ ...prev, titleColor: e.target.value }))
                          }
                        />
                        <span>اللون</span>
                      </label>
                      <button
                        className="opt-btn compact-btn"
                        type="button"
                        onClick={() => onUpdateState((prev) => ({ ...prev, titleColor: '' }))}
                      >
                        تلقائي
                      </button>
                    </div>
                    <div className="field-row">
                      <select
                        className="sel-inp"
                        aria-label="خط العنوان الرئيسي"
                        value={state.titleFont}
                        onChange={(e) =>
                          onUpdateState((prev) => ({ ...prev, titleFont: e.target.value }))
                        }
                      >
                        {state.customFontName ? (
                          <option value="'UserCustomFont', 'Cairo', sans-serif">
                            الخط المرفوع: {state.customFontName}
                          </option>
                        ) : null}
                        {FONT_LIST.map((f) => (
                          <option key={f.css} value={f.css}>
                            {f.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="slider-row">
                      <label htmlFor="titleSizeRange">حجم العنوان</label>
                      <input
                        id="titleSizeRange"
                        type="range"
                        min="1.15"
                        max="2.8"
                        step="0.05"
                        value={state.titleSize}
                        onChange={(e) =>
                          onUpdateState((prev) => ({
                            ...prev,
                            titleSize: parseFloat(e.target.value),
                          }))
                        }
                      />
                      <span className="slider-val">{arNumber.format(state.titleSize)}</span>
                    </div>
                  </div>

                  <div className="set-group">
                    <div className="set-head-row">
                      <h3 className="set-label">العنوان الفرعي</h3>
                      <button
                        className={`opt-btn compact-btn${state.subVisible ? ' on' : ''}`}
                        type="button"
                        onClick={() =>
                          onUpdateState((prev) => ({ ...prev, subVisible: !prev.subVisible }))
                        }
                      >
                        {state.subVisible ? 'ظاهر' : 'مخفي'}
                      </button>
                    </div>
                    <div className="field-row">
                      <input
                        className="txt-inp"
                        type="text"
                        maxLength={44}
                        placeholder="العنوان الفرعي"
                        value={state.subText}
                        onChange={(e) =>
                          onUpdateState((prev) => ({ ...prev, subText: e.target.value }))
                        }
                      />
                      <label className="color-pick-wrap">
                        <input
                          type="color"
                          value={state.subColor || '#785f79'}
                          onChange={(e) =>
                            onUpdateState((prev) => ({ ...prev, subColor: e.target.value }))
                          }
                        />
                        <span>اللون</span>
                      </label>
                      <button
                        className="opt-btn compact-btn"
                        type="button"
                        onClick={() => onUpdateState((prev) => ({ ...prev, subColor: '' }))}
                      >
                        تلقائي
                      </button>
                    </div>
                    <div className="field-row">
                      <select
                        className="sel-inp"
                        aria-label="خط العنوان الفرعي"
                        value={state.subFont}
                        onChange={(e) =>
                          onUpdateState((prev) => ({ ...prev, subFont: e.target.value }))
                        }
                      >
                        {state.customFontName ? (
                          <option value="'UserCustomFont', 'Cairo', sans-serif">
                            الخط المرفوع: {state.customFontName}
                          </option>
                        ) : null}
                        {FONT_LIST.map((f) => (
                          <option key={f.css} value={f.css}>
                            {f.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="slider-row">
                      <label htmlFor="subSizeRange">حجم الفرعي</label>
                      <input
                        id="subSizeRange"
                        type="range"
                        min="0.65"
                        max="1.5"
                        step="0.03"
                        value={state.subSize}
                        onChange={(e) =>
                          onUpdateState((prev) => ({
                            ...prev,
                            subSize: parseFloat(e.target.value),
                          }))
                        }
                      />
                      <span className="slider-val">{arNumber.format(state.subSize)}</span>
                    </div>
                  </div>

                  {renderLogoGroup()}
                </div>
              )}

              {/* التبويب 5: البث والحفظ */}
              {activeTab === 'live' && (
                <div className="tab-pane">
                  <div className="set-group">
                    <h3 className="set-label">أوضاع العرض والبث</h3>
                    <div className="opt-row">
                      <button
                        className={`opt-btn${stageMode ? ' on' : ''}`}
                        type="button"
                        onClick={onToggleStage}
                      >
                        {stageMode ? 'خروج من العرض الكامل' : 'وضع العرض الكامل'}
                      </button>
                      <button
                        className={`opt-btn${portraitMode ? ' on' : ''}`}
                        type="button"
                        onClick={onTogglePortrait}
                      >
                        {portraitMode ? 'خروج من البث الطولي' : 'بث طولي ٩:١٦'}
                      </button>
                    </div>
                  </div>

                  <div className="set-group">
                    <h3 className="set-label">الصوت والاهتزاز اللمسي</h3>
                    <div className="opt-row">
                      <button
                        className={`opt-btn${state.soundOn ? ' on' : ''}`}
                        type="button"
                        onClick={() =>
                          onUpdateState((prev) => ({ ...prev, soundOn: !prev.soundOn }))
                        }
                      >
                        {state.soundOn ? 'الصوت: يعمل' : 'الصوت: متوقف'}
                      </button>
                      <button
                        className={`opt-btn${state.hapticOn ? ' on' : ''}`}
                        type="button"
                        onClick={() => {
                          onUpdateState((prev) => ({ ...prev, hapticOn: !prev.hapticOn }));
                          onBuzzSample();
                        }}
                      >
                        {state.hapticOn ? 'الاهتزاز: يعمل' : 'الاهتزاز: متوقف'}
                      </button>
                    </div>
                    <div className="slider-row">
                      <label htmlFor="volRange">مستوى الصوت</label>
                      <input
                        id="volRange"
                        type="range"
                        min="0"
                        max="100"
                        step="1"
                        value={state.volume}
                        onChange={(e) =>
                          onUpdateState((prev) => ({
                            ...prev,
                            volume: parseInt(e.target.value, 10),
                          }))
                        }
                        onPointerUp={onTestSound}
                        onKeyUp={onTestSound}
                      />
                      <span className="slider-val">{arNumber.format(state.volume)}٪</span>
                    </div>
                  </div>

                  <div className="set-group">
                    <h3 className="set-label">حفظ التنسيقات والمظهر</h3>
                    <div className="field-row">
                      <input
                        className="txt-inp"
                        type="text"
                        maxLength={24}
                        placeholder="اسم التنسيق (مثلاً: حلقة ١)"
                        value={presetName}
                        onChange={(e) => setPresetName(e.target.value)}
                      />
                      <button
                        className="opt-btn compact-btn on"
                        type="button"
                        onClick={() => {
                          onSavePreset(presetName);
                          setPresetName('');
                        }}
                      >
                        حفظ
                      </button>
                    </div>
                    <div className="preset-list">
                      {presets.map((p, idx) => (
                        <div key={`${p.name}-${idx}`} className="preset-item">
                          <span>{p.name}</span>
                          <button
                            type="button"
                            className="apply"
                            onClick={() => onApplyPreset(p)}
                          >
                            تطبيق
                          </button>
                          <button
                            type="button"
                            className="del"
                            onClick={() => onDeletePreset(idx)}
                          >
                            حذف
                          </button>
                        </div>
                      ))}
                    </div>
                    <div className="opt-row">
                      <button className="opt-btn" type="button" onClick={onExportBackup}>
                        تصدير نسخة احتياطية
                      </button>
                      <button
                        className="opt-btn"
                        type="button"
                        onClick={() => importFileRef.current?.click()}
                      >
                        استيراد نسخة
                      </button>
                      <input
                        ref={importFileRef}
                        type="file"
                        accept=".json,application/json"
                        hidden
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) onImportBackup(file);
                          e.target.value = '';
                        }}
                      />
                    </div>
                  </div>

                  <div className="set-group">
                    <h3 className="set-label">المساعدة وإعادة الضبط</h3>
                    <div className="opt-row">
                      {!isInstalled ? (
                        <button className="opt-btn on" type="button" onClick={onOpenInstall}>
                          <Download size={15} strokeWidth={2.2} />
                          <span>تثبيت التطبيق على الجهاز</span>
                        </button>
                      ) : null}
                      <button className="opt-btn" type="button" onClick={onReplayTour}>
                        <HelpCircle size={15} strokeWidth={2.2} />
                        <span>إعادة تشغيل الدليل التفاعلي</span>
                      </button>
                      <button
                        className={`opt-btn${armedResetDefaults ? ' on' : ''}`}
                        type="button"
                        onClick={handleConfirmResetDefaults}
                      >
                        <RotateCcw size={15} strokeWidth={2.2} />
                        <span>
                          {armedResetDefaults
                            ? 'اضغط للتأكيد: استعادة الافتراضي'
                            : 'إعادة ضبط الإعدادات الافتراضية'}
                        </span>
                      </button>
                    </div>
                    <p className="font-note">
                      يعيد استعادة الافتراضي العنوان والخط والشعار والنمط الأساسي مع لوحة حروف جديدة.
                    </p>
                  </div>

                  <div className="set-group">
                    <h3 className="set-label">تواصل معي</h3>
                    <div className="contact-card">
                      <div className="contact-avatar-ring">
                        <img
                          src={PROFILE_PHOTO_URL}
                          width={88}
                          height={88}
                          alt="ربيع العراقي"
                        />
                      </div>

                      <div className="contact-identity">
                        <h4>ربيع العراقي</h4>
                        <p>مطوّر فعالية حروف التفاعلية</p>
                      </div>

                      <div className="contact-tiktok-box">
                        <div className="contact-tiktok-meta">
                          <span className="contact-tiktok-label">
                            <MessageCircle size={15} strokeWidth={2.2} />
                            <span>تيك توك</span>
                          </span>
                          <strong dir="ltr">@{TIKTOK_HANDLE}</strong>
                        </div>

                        <div className="contact-tiktok-actions">
                          <a
                            className="opt-btn on contact-link-btn"
                            href={TIKTOK_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <ExternalLink size={15} strokeWidth={2.3} />
                            <span>فتح الحساب</span>
                          </a>

                          <button
                            className="opt-btn compact-btn"
                            type="button"
                            onClick={handleCopyHandle}
                            aria-label="نسخ حساب تيك توك"
                          >
                            {copiedHandle ? (
                              <Check size={15} strokeWidth={2.4} />
                            ) : (
                              <Copy size={15} strokeWidth={2.2} />
                            )}
                            <span>{copiedHandle ? 'تم النسخ' : 'نسخ'}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
