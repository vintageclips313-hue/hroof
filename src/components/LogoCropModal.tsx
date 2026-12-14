import { Crop, ImagePlus, RotateCcw, Sparkles, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { arNumber, DEFAULT_LOGO_URL } from '../types/game';
import { prefersReducedMotion } from '../utils/effects';

interface LogoCropModalProps {
  open: boolean;
  customLogo: string;
  onClose: () => void;
  onResetDefault: () => void;
  onSaveLogo: (dataUrl: string) => void;
}

interface CropState {
  img: HTMLImageElement | null;
  baseScale: number;
  zoom: number;
  rot: number;
  panX: number;
  panY: number;
  frame: boolean;
}

function computeAutoCrop(
  img: HTMLImageElement,
  withFrame: boolean
): { zoom: number; panX: number; panY: number; rot: number; cropped: boolean } {
  const baseScale = 240 / Math.min(img.width, img.height);
  const maxDim = 256;
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));

  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d');
  if (!ctx) {
    return { zoom: 1, panX: 0, panY: 0, rot: 0, cropped: false };
  }
  ctx.drawImage(img, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;

  const sampleAt = (x: number, y: number) => {
    const idx = (y * w + x) * 4;
    return [data[idx], data[idx + 1], data[idx + 2], data[idx + 3]] as const;
  };

  const corners = [
    sampleAt(0, 0),
    sampleAt(w - 1, 0),
    sampleAt(0, h - 1),
    sampleAt(w - 1, h - 1),
  ];

  const transparentBg = corners.every((c) => c[3] < 24);
  const avgCorner = [
    (corners[0][0] + corners[1][0] + corners[2][0] + corners[3][0]) / 4,
    (corners[0][1] + corners[1][1] + corners[2][1] + corners[3][1]) / 4,
    (corners[0][2] + corners[1][2] + corners[2][2] + corners[3][2]) / 4,
  ];
  const cornerSpread = corners.reduce((maxDist, c) => {
    const d = Math.hypot(c[0] - avgCorner[0], c[1] - avgCorner[1], c[2] - avgCorner[2]);
    return Math.max(maxDist, d);
  }, 0);
  const hasUniformSolidBg = !transparentBg && cornerSpread < 34;

  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;

  if (transparentBg || hasUniformSolidBg) {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const a = data[idx + 3];

        let isForeground = false;
        if (transparentBg) {
          isForeground = a >= 24;
        } else if (a >= 24) {
          const dist = Math.hypot(r - avgCorner[0], g - avgCorner[1], b - avgCorner[2]);
          isForeground = dist > 30;
        }

        if (isForeground) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
  }

  // Fallback if full-bleed photo or degenerate box
  if (maxX <= minX || maxY <= minY) {
    return { zoom: 1, panX: 0, panY: 0, rot: 0, cropped: false };
  }

  const boxW = (maxX - minX + 1) / scale;
  const boxH = (maxY - minY + 1) / scale;
  const boxCx = (minX + maxX + 1) / 2 / scale;
  const boxCy = (minY + maxY + 1) / 2 / scale;

  // Target circle diameter inside 240px preview (leave extra room for pearl frame)
  const targetDiameter = withFrame ? 204 : 226;
  const diagOrMax = Math.max(boxW, boxH);
  const idealZoom = Math.min(3.5, Math.max(0.5, targetDiameter / (diagOrMax * baseScale)));

  const dxImg = img.width / 2 - boxCx;
  const dyImg = img.height / 2 - boxCy;
  const panX = dxImg * baseScale * idealZoom;
  const panY = dyImg * baseScale * idealZoom;

  return {
    zoom: Number(idealZoom.toFixed(2)),
    panX,
    panY,
    rot: 0,
    cropped: true,
  };
}

function drawCropCanvas(
  targetCtx: CanvasRenderingContext2D,
  size: number,
  withFrame: boolean,
  crop: CropState
) {
  targetCtx.clearRect(0, 0, size, size);
  const ratio = size / 240;
  targetCtx.save();
  targetCtx.beginPath();
  targetCtx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
  targetCtx.clip();
  targetCtx.fillStyle = '#ffffff';
  targetCtx.fillRect(0, 0, size, size);

  if (crop.img) {
    targetCtx.save();
    targetCtx.translate(size / 2 + crop.panX * ratio, size / 2 + crop.panY * ratio);
    targetCtx.rotate((crop.rot * Math.PI) / 180);
    const s = crop.baseScale * crop.zoom * ratio;
    targetCtx.scale(s, s);
    targetCtx.drawImage(crop.img, -crop.img.width / 2, -crop.img.height / 2);
    targetCtx.restore();
  }

  if (withFrame) {
    const rOuter = size / 2;
    targetCtx.strokeStyle = '#6b3766';
    targetCtx.lineWidth = 4 * ratio;
    targetCtx.beginPath();
    targetCtx.arc(rOuter, rOuter, rOuter - 2 * ratio, 0, Math.PI * 2);
    targetCtx.stroke();
    for (let k = 0; k < 36; k++) {
      const a = (Math.PI * 2 * k) / 36;
      targetCtx.fillStyle = '#ffffff';
      targetCtx.beginPath();
      targetCtx.arc(
        rOuter + Math.cos(a) * (rOuter - 8 * ratio),
        rOuter + Math.sin(a) * (rOuter - 8 * ratio),
        2.8 * ratio,
        0,
        Math.PI * 2
      );
      targetCtx.fill();
    }
  }
  targetCtx.restore();
}

export function LogoCropModal({
  open,
  customLogo,
  onClose,
  onResetDefault,
  onSaveLogo,
}: LogoCropModalProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragRef = useRef({ active: false, x: 0, y: 0 });
  const [autoCropNote, setAutoCropNote] = useState('');
  const [crop, setCrop] = useState<CropState>({
    img: null,
    baseScale: 1,
    zoom: 1,
    rot: 0,
    panX: 0,
    panY: 0,
    frame: true,
  });

  const loadImage = useCallback((src: string, runAutoCrop: boolean) => {
    const img = new Image();
    img.onload = () => {
      setCrop((prev) => {
        const baseScale = 240 / Math.min(img.width, img.height);
        if (runAutoCrop) {
          const fit = computeAutoCrop(img, prev.frame);
          setAutoCropNote(
            fit.cropped ? 'تم ضبط حدود الشعار وتوسيطه تلقائياً' : 'تم توسيط الصورة تلقائياً'
          );
          return {
            ...prev,
            img,
            baseScale,
            zoom: fit.zoom,
            rot: fit.rot,
            panX: fit.panX,
            panY: fit.panY,
          };
        }
        setAutoCropNote('');
        return {
          ...prev,
          img,
          baseScale,
          zoom: 1,
          rot: 0,
          panX: 0,
          panY: 0,
        };
      });
    };
    img.src = src;
  }, []);

  useEffect(() => {
    if (!open) {
      setCrop((prev) => (prev.img ? { ...prev, img: null } : prev));
      return;
    }
    loadImage(customLogo || DEFAULT_LOGO_URL, false);
  }, [open, customLogo, loadImage]);

  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (ctx) {
      drawCropCanvas(ctx, 240, false, crop);
    }
  }, [open, crop]);

  function handleAutoCrop() {
    if (!crop.img) return;
    const fit = computeAutoCrop(crop.img, crop.frame);
    setCrop((prev) => ({
      ...prev,
      zoom: fit.zoom,
      rot: fit.rot,
      panX: fit.panX,
      panY: fit.panY,
    }));
    setAutoCropNote(
      fit.cropped ? 'تم قص الفراغات وتوسيط الشعار تلقائياً' : 'تم توسيط الصورة وملاءمتها تلقائياً'
    );
  }

  function handleSave() {
    const out = document.createElement('canvas');
    out.width = 360;
    out.height = 360;
    const ctx = out.getContext('2d');
    if (!ctx) return;
    drawCropCanvas(ctx, 360, crop.frame, crop);
    onSaveLogo(out.toDataURL('image/png'));
  }

  function handleReset() {
    setCrop((prev) => ({ ...prev, img: null }));
    setAutoCropNote('');
    onResetDefault();
  }

  const reduced = prefersReducedMotion();

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cropTitle"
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
                <h2 id="cropTitle">تعديل وقص الشعار</h2>
                <button className="close-btn" type="button" aria-label="إغلاق" onClick={onClose}>
                  <X size={18} strokeWidth={2.4} />
                </button>
              </div>
            </div>

            <div className="set-group">
              <div className="opt-row">
                <button
                  className="opt-btn on"
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <ImagePlus size={16} />
                  <span>اختيار صورة من الجهاز</span>
                </button>
                <button
                  className="opt-btn"
                  type="button"
                  disabled={!crop.img}
                  onClick={handleAutoCrop}
                >
                  <Crop size={16} />
                  <span>قص تلقائي (Auto-Crop)</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = (ev) => {
                      if (typeof ev.target?.result === 'string') loadImage(ev.target.result, true);
                    };
                    reader.readAsDataURL(file);
                    e.target.value = '';
                  }}
                />
              </div>

              <div
                className="crop-stage"
                onPointerDown={(e) => {
                  dragRef.current = { active: true, x: e.clientX, y: e.clientY };
                  e.currentTarget.setPointerCapture(e.pointerId);
                }}
                onPointerMove={(e) => {
                  if (!dragRef.current.active) return;
                  const dx = e.clientX - dragRef.current.x;
                  const dy = e.clientY - dragRef.current.y;
                  dragRef.current.x = e.clientX;
                  dragRef.current.y = e.clientY;
                  setAutoCropNote('');
                  setCrop((prev) => ({
                    ...prev,
                    panX: prev.panX + dx,
                    panY: prev.panY + dy,
                  }));
                }}
                onPointerUp={() => {
                  dragRef.current.active = false;
                }}
                onPointerCancel={() => {
                  dragRef.current.active = false;
                }}
              >
                <canvas ref={canvasRef} width={240} height={240} />
                <div className={`crop-ring-preview${crop.frame ? '' : ' off'}`} />
              </div>

              <p className="font-note text-center">
                {autoCropNote || 'اسحب الصورة بالماوس أو الإصبع لتحريكها داخل الدائرة'}
              </p>

              <div className="slider-row">
                <label htmlFor="zoomRange">التكبير</label>
                <input
                  id="zoomRange"
                  type="range"
                  min="0.5"
                  max="3.5"
                  step="0.02"
                  value={crop.zoom}
                  onChange={(e) =>
                    setCrop((prev) => ({ ...prev, zoom: parseFloat(e.target.value) }))
                  }
                />
                <span className="slider-val">{arNumber.format(crop.zoom)}×</span>
              </div>
              <div className="slider-row">
                <label htmlFor="rotRange">التدوير</label>
                <input
                  id="rotRange"
                  type="range"
                  min="-180"
                  max="180"
                  step="1"
                  value={crop.rot}
                  onChange={(e) =>
                    setCrop((prev) => ({ ...prev, rot: parseFloat(e.target.value) }))
                  }
                />
                <span className="slider-val">{arNumber.format(crop.rot)}°</span>
              </div>

              <div className="opt-row">
                <button
                  className={`opt-btn${crop.frame ? ' on' : ''}`}
                  type="button"
                  onClick={() => setCrop((prev) => ({ ...prev, frame: !prev.frame }))}
                >
                  <Sparkles size={15} />
                  <span>{crop.frame ? 'الإطار اللؤلؤي: مفعّل' : 'الإطار اللؤلؤي: بدون إطار'}</span>
                </button>
                <button className="opt-btn" type="button" onClick={handleReset}>
                  <RotateCcw size={15} />
                  <span>استعادة الشعار الافتراضي</span>
                </button>
              </div>
            </div>

            <button className="ctl main w-full" type="button" onClick={handleSave}>
              حفظ وتطبيق الشعار
            </button>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
