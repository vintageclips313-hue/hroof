import { COLS, SkinId } from '../types/game';

interface FlyerItem {
  el: HTMLDivElement;
  shadow: HTMLDivElement;
  startX: number;
  startY: number;
  startWidth: number;
  targetX: number;
  targetY: number;
  targetScale: number;
  hasTarget: boolean;
  arcHeight: number;
  curveX: number;
  // Parabolic fallback state when no target element exists
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rotZ: number;
  vrZ: number;
  pitch: number;
  vpitch: number;
  bank: number;
  vbank: number;
  age: number;
  duration: number;
  onArrive?: () => void;
}

const activeFlyers: FlyerItem[] = [];
let physicsRaf: number | null = null;
let lastTime = 0;

export function prefersReducedMotion(): boolean {
  return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

export function canWebAnimate(): boolean {
  return typeof Element !== 'undefined' && !!Element.prototype.animate;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutQuad(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function stepPhysics(now: number) {
  const dt = Math.min(0.025, Math.max(0.001, (now - lastTime) / 1000));
  lastTime = now;

  const F = 480;
  const vh = window.innerHeight;

  for (let i = activeFlyers.length - 1; i >= 0; i--) {
    const f = activeFlyers[i];
    f.age += dt;

    if (f.hasTarget) {
      const p = Math.min(1, f.age / f.duration);
      const easePos = easeInOutQuad(p);
      const lift = Math.sin(p * Math.PI);

      const curX = f.startX + (f.targetX - f.startX) * easePos + f.curveX * lift;
      const curY = f.startY + (f.targetY - f.startY) * easePos - f.arcHeight * lift;
      const dx = curX - f.startX;
      const dy = curY - f.startY;
      const scale = 1 + (f.targetScale - 1) * easeOutCubic(p) + lift * 0.18;
      const rotZ = f.vrZ * lift;
      const pitch = -14 * Math.sin(p * Math.PI * 1.1);
      const opacity = p > 0.86 ? Math.max(0, 1 - (p - 0.86) / 0.14) : 1;

      f.el.style.opacity = opacity.toFixed(3);
      f.el.style.transform =
        `perspective(860px) translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,0) ` +
        `scale(${scale.toFixed(3)}) rotateX(${pitch.toFixed(1)}deg) rotateZ(${rotZ.toFixed(1)}deg)`;

      const shOp = Math.max(0, 0.34 * (1 - p) * (1 - lift * 0.45));
      f.shadow.style.opacity = shOp.toFixed(3);
      f.shadow.style.transform =
        `translate3d(${(dx * 0.72).toFixed(1)}px,${(dy * 0.72 + lift * 22).toFixed(1)}px,0) ` +
        `scale(${(scale * (1 + lift * 0.12)).toFixed(3)})`;

      if (p >= 1) {
        f.onArrive?.();
        f.el.remove();
        f.shadow.remove();
        activeFlyers.splice(i, 1);
      }
      continue;
    }

    // Parabolic drop fallback
    f.vy += 2400 * dt;
    f.vz -= (f.vz > 0 ? 3350 : 780) * dt;
    if (f.vz < -220) f.vz = -220;

    f.vx *= 1 - 1.05 * dt;
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    f.z = Math.max(-170, f.z + f.vz * dt);

    if (f.vy > 0) f.vpitch += 135 * dt;
    f.pitch = Math.max(-22, Math.min(48, f.pitch + f.vpitch * dt));
    f.bank += f.vbank * dt;
    f.rotZ += f.vrZ * dt;

    const perspScale = F / Math.max(210, F - f.z);
    const screenY = f.startY + f.y;
    let opacity = 1;
    if (f.age > 0.48) opacity = Math.max(0, 1 - (f.age - 0.48) / 0.32);
    if (screenY > vh * 0.84) {
      opacity = Math.min(opacity, Math.max(0, 1 - (screenY - vh * 0.84) / (vh * 0.2)));
    }

    const elev = Math.max(0, f.z);
    f.el.style.opacity = opacity.toFixed(3);
    f.el.style.transform =
      `perspective(860px) translate3d(${f.x.toFixed(1)}px,${f.y.toFixed(1)}px,0) ` +
      `scale(${perspScale.toFixed(3)}) rotateX(${f.pitch.toFixed(1)}deg) rotateY(${f.bank.toFixed(1)}deg) rotateZ(${f.rotZ.toFixed(1)}deg)`;

    const shOp = Math.max(0, (0.52 - elev / 300) * opacity);
    f.shadow.style.opacity = shOp.toFixed(3);
    f.shadow.style.transform =
      `translate3d(${(f.x * 0.56 + elev * 0.16).toFixed(1)}px,${(f.y * 0.32 + elev * 0.25).toFixed(1)}px,0) ` +
      `scale(${(1 + elev * 0.0022).toFixed(3)})`;

    if (opacity <= 0.01 || screenY > vh + 140) {
      f.el.remove();
      f.shadow.remove();
      activeFlyers.splice(i, 1);
    }
  }

  if (activeFlyers.length > 0) {
    physicsRaf = requestAnimationFrame(stepPhysics);
  } else {
    physicsRaf = null;
  }
}

export function spawnFlyingDisc(
  discEl: HTMLButtonElement | null,
  letter: string,
  targetEl?: HTMLElement | null,
  onArrive?: () => void
) {
  if (!discEl || prefersReducedMotion()) {
    onArrive?.();
    return;
  }

  const rect = discEl.getBoundingClientRect();
  const cs = getComputedStyle(discEl);
  const startCenterX = rect.left + rect.width / 2;
  const startCenterY = rect.top + rect.height / 2;

  const shadow = document.createElement('div');
  shadow.className = 'fly-shadow';
  shadow.style.left = `${rect.left}px`;
  shadow.style.top = `${rect.top}px`;
  shadow.style.width = `${rect.width}px`;
  shadow.style.height = `${rect.height}px`;
  document.body.appendChild(shadow);

  const el = document.createElement('div');
  el.className = 'fly-disc';
  const sp = document.createElement('span');
  sp.className = 'd-ch';
  sp.textContent = letter;
  el.appendChild(sp);
  el.style.left = `${rect.left}px`;
  el.style.top = `${rect.top}px`;
  el.style.width = `${rect.width}px`;
  el.style.height = `${rect.height}px`;
  el.style.fontSize = cs.fontSize;

  ['--d-rim', '--d-face', '--d-deep', '--d-edge', '--d-fg'].forEach((prop) => {
    const val = discEl.style.getPropertyValue(prop);
    if (val) el.style.setProperty(prop, val);
  });
  document.body.appendChild(el);

  const targetRect = targetEl?.getBoundingClientRect();
  const hasTarget = Boolean(targetRect && targetRect.width > 0 && targetRect.height > 0);
  const targetCenterX = targetRect ? targetRect.left + targetRect.width / 2 : startCenterX;
  const targetCenterY = targetRect ? targetRect.top + targetRect.height / 2 : startCenterY;
  const targetScale = targetRect ? Math.max(0.45, targetRect.width / Math.max(1, rect.width)) : 0.65;
  const dist = Math.hypot(targetCenterX - startCenterX, targetCenterY - startCenterY);
  const duration = Math.min(0.56, Math.max(0.36, 0.34 + dist / 1800));
  const toCenter = (window.innerWidth / 2 - startCenterX) * 0.24;

  activeFlyers.push({
    el,
    shadow,
    startX: startCenterX,
    startY: startCenterY,
    startWidth: rect.width,
    targetX: targetCenterX,
    targetY: targetCenterY,
    targetScale,
    hasTarget,
    arcHeight: Math.min(96, Math.max(38, dist * 0.18)),
    curveX: (startCenterX > targetCenterX ? -1 : 1) * Math.min(34, dist * 0.06),
    x: 0,
    y: 0,
    z: 0,
    vx: toCenter + (Math.random() - 0.5) * 46,
    vy: -390,
    vz: 1240,
    rotZ: 0,
    vrZ: hasTarget ? (Math.random() > 0.5 ? 18 : -18) : (Math.random() - 0.5) * 95,
    pitch: -10,
    vpitch: 20,
    bank: (Math.random() - 0.5) * 14,
    vbank: (Math.random() - 0.5) * 45,
    age: 0,
    duration,
    onArrive,
  });

  if (!physicsRaf) {
    lastTime = performance.now();
    physicsRaf = requestAnimationFrame(stepPhysics);
  }
}

export function spawnMicroDust(
  cell: HTMLDivElement | null,
  skin: SkinId,
  neighborCells: (HTMLDivElement | null)[] = []
) {
  if (!cell || !canWebAnimate() || prefersReducedMotion()) return;

  // Carved-socket recoil pulse when a disc lifts off
  cell.animate(
    [
      { transform: 'scale(1)' },
      { transform: 'scale(0.955)', offset: 0.35 },
      { transform: 'scale(1)' },
    ],
    { duration: 220, easing: 'cubic-bezier(.22,.85,.35,1)' }
  );

  // Subtle orthogonal shockwave ripple on neighboring cells
  neighborCells.forEach((nCell, idx) => {
    if (!nCell) return;
    nCell.animate(
      [
        { transform: 'scale(1)' },
        { transform: 'scale(0.98)', offset: 0.42 },
        { transform: 'scale(1)' },
      ],
      { duration: 240, delay: 25 + idx * 14, easing: 'cubic-bezier(.22,.85,.35,1)' }
    );
  });

  const tint =
    skin === 'neon'
      ? 'rgba(125,211,252,.9)'
      : skin === 'royal'
        ? 'rgba(243,228,195,.9)'
        : 'rgba(255,255,255,.82)';

  for (let k = 0; k < 7; k++) {
    const p = document.createElement('i');
    p.className = 'dust';
    p.style.background = tint;
    cell.appendChild(p);
    const a = (Math.PI * 2 * k) / 7 + (Math.random() - 0.5) * 0.4;
    const dist = 15 + Math.random() * 19;
    const dx = Math.cos(a) * dist;
    const dy = Math.sin(a) * dist + 4;
    p.animate(
      [
        { transform: 'translate(-50%,-50%) scale(.95)', opacity: 0.85 },
        {
          transform: `translate(calc(-50% + ${dx.toFixed(1)}px), calc(-50% + ${dy.toFixed(1)}px)) scale(.12)`,
          opacity: 0,
        },
      ],
      { duration: 340 + Math.random() * 130, easing: 'cubic-bezier(.16,.85,.3,1)' }
    ).onfinish = () => p.remove();
  }
}

export function animateBoardCompleteShimmer(woodEl: HTMLDivElement | null) {
  if (!woodEl || prefersReducedMotion()) return;
  woodEl.classList.remove('board-shimmer');
  void woodEl.offsetWidth;
  woodEl.classList.add('board-shimmer');
  window.setTimeout(() => {
    woodEl.classList.remove('board-shimmer');
  }, 1150);
}

export function animateRestoreDisc(discEl: HTMLButtonElement | null) {
  if (!discEl || !canWebAnimate() || prefersReducedMotion()) return;
  discEl.animate(
    [
      { transform: 'translateY(-18px) scale(1.22)', opacity: 0 },
      { transform: 'translateY(1px) scale(.95)', opacity: 1, offset: 0.65 },
      { transform: 'translateY(-3.5px) scale(1.03)', opacity: 1, offset: 0.84 },
      { transform: 'translateY(-2px) scale(1)', opacity: 1 },
    ],
    { duration: 310, easing: 'cubic-bezier(.22,.85,.35,1)' }
  );
}

export function animateRevealDisc(discEl: HTMLButtonElement | null) {
  if (!discEl || !canWebAnimate() || prefersReducedMotion()) return;
  discEl.animate(
    [
      { transform: 'perspective(500px) translateY(-2px) rotateY(90deg) scale(1.06)', filter: 'brightness(1.25)' },
      { transform: 'perspective(500px) translateY(-5px) rotateY(-12deg) scale(1.08)', filter: 'brightness(1.12)', offset: 0.62 },
      { transform: 'perspective(500px) translateY(-2px) rotateY(0deg) scale(1)', filter: 'brightness(1)' },
    ],
    { duration: 390, easing: 'cubic-bezier(.22,.9,.32,1)' }
  );
}

export function animateWaveDiscs(
  discEls: (HTMLButtonElement | null)[],
  filter?: (i: number) => boolean
) {
  if (!canWebAnimate() || prefersReducedMotion()) return;
  for (let i = 0; i < discEls.length; i++) {
    const el = discEls[i];
    if (!el || (filter && !filter(i))) continue;
    const row = Math.floor(i / COLS);
    const col = i % COLS;
    const diagDelay = (row + col) * 18;
    el.animate(
      [
        { transform: 'translateY(-16px) scale(.62)', opacity: 0 },
        { transform: 'translateY(-3px) scale(1.05)', opacity: 1, offset: 0.72 },
        { transform: 'translateY(-2px) scale(1)', opacity: 1 },
      ],
      { duration: 380, delay: diagDelay, easing: 'cubic-bezier(.2,.88,.32,1)', fill: 'backwards' }
    );
  }
}

export function animateFlashRegion(cellEls: (HTMLDivElement | null)[], idxs: number[]) {
  if (!canWebAnimate() || prefersReducedMotion()) return;
  idxs.forEach((i, k) => {
    const cell = cellEls[i];
    if (!cell) return;
    cell.animate(
      [
        { filter: 'brightness(1)', transform: 'scale(1)' },
        {
          filter: 'brightness(1.36)',
          boxShadow: 'inset 0 0 0 2.5px rgba(255,255,255,.92)',
          transform: 'scale(1.035)',
          offset: 0.35,
        },
        { filter: 'brightness(1)', transform: 'scale(1)' },
      ],
      { duration: 720, delay: k * 52, easing: 'cubic-bezier(.22,.85,.35,1)' }
    );
  });
}

export function launchConfetti(skin: SkinId = 'afkar') {
  if (!canWebAnimate() || prefersReducedMotion()) return;
  const cv = document.createElement('canvas');
  cv.className = 'confetti';
  document.body.appendChild(cv);
  const dpr = window.devicePixelRatio || 1;
  const W = window.innerWidth;
  const H = window.innerHeight;
  cv.width = W * dpr;
  cv.height = H * dpr;
  const g = cv.getContext('2d');
  if (!g) {
    cv.remove();
    return;
  }
  g.scale(dpr, dpr);

  const palette =
    skin === 'neon'
      ? ['#38bdf8', '#a855f7', '#22d3ee', '#f472b6', '#ffffff']
      : skin === 'royal'
        ? ['#e6c580', '#d8c195', '#f3e4c3', '#c99d53', '#ffffff']
        : skin === 'wood'
          ? ['#3563b8', '#d5aa60', '#e39273', '#1b5e43', '#ffffff']
          : ['#8f4f91', '#e39273', '#d8c195', '#a45ca6', '#ffffff'];

  const parts = Array.from({ length: 150 }, (_, k) => {
    const fromLeft = k % 2 === 0;
    return {
      x: fromLeft ? 0 : W,
      y: H * 0.76,
      vx: (fromLeft ? 1 : -1) * (4.5 + Math.random() * 9.5),
      vy: -(11 + Math.random() * 13),
      s: 6 + Math.random() * 5.5,
      r: Math.random() * 6,
      vr: (Math.random() - 0.5) * 0.34,
      tilt: Math.random() * 6,
      vt: 0.1 + Math.random() * 0.18,
      round: k % 4 === 0,
      c: palette[k % palette.length],
    };
  });

  const start = performance.now();
  function frame(now: number) {
    if (!g) return;
    const t = now - start;
    g.clearRect(0, 0, W, H);
    parts.forEach((p) => {
      p.vy += 0.35;
      p.vx *= 0.992;
      p.x += p.vx;
      p.y += p.vy;
      p.r += p.vr;
      p.tilt += p.vt;
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.r);
      g.scale(1, Math.cos(p.tilt));
      g.globalAlpha = Math.max(0, 1 - t / 2700);
      g.fillStyle = p.c;
      if (p.round) {
        g.beginPath();
        g.arc(0, 0, p.s * 0.42, 0, Math.PI * 2);
        g.fill();
      } else {
        g.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.66);
      }
      g.restore();
    });
    if (t < 2700) {
      requestAnimationFrame(frame);
    } else {
      cv.remove();
    }
  }
  requestAnimationFrame(frame);
}
