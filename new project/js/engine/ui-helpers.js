/* ==========================================================================
   ui-helpers.js — Realistic Canvas rendering primitives for nepphy labs
   ========================================================================== */

import { clamp, mulberry32 } from './math-utils.js';

export const COLORS = {
  velocity: '#10b981',
  accel: '#f59e0b',
  force: '#ef4444',
  momentum: '#8b5cf6',
  field: '#38bdf8',
  magnetic: '#22d3ee',
  electric: '#fb7185',
  energyKE: '#10b981',
  energyPE: '#3b82f6',
  energyTh: '#f97316',
  energyTot: '#e2e8f0',
  copper: '#f59e0b',
  gold: '#eab308',
};

export function roundRectPath(ctx, x, y, w, h, r = 8) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

/** Realistic dark scientific lab backdrop with subtle grid */
export function drawLabBg(ctx, w, h, theme = 'navy', gridStep = 40) {
  const grad = ctx.createRadialGradient(w * 0.45, h * 0.35, 30, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
  if (theme === 'space') {
    grad.addColorStop(0, '#121d38');
    grad.addColorStop(0.6, '#091022');
    grad.addColorStop(1, '#040812');
  } else if (theme === 'slate') {
    grad.addColorStop(0, '#1f2b3f');
    grad.addColorStop(1, '#0f172a');
  } else if (theme === 'studio') {
    grad.addColorStop(0, '#f8fbff');
    grad.addColorStop(1, '#e6eef7');
  } else if (theme === 'blueprint') {
    grad.addColorStop(0, '#112a4d');
    grad.addColorStop(1, '#08172c');
  } else if (theme === 'optics') {
    grad.addColorStop(0, '#151929');
    grad.addColorStop(1, '#070a12');
  } else {
    grad.addColorStop(0, '#132038');
    grad.addColorStop(1, '#080e1c');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  if (gridStep > 0) {
    ctx.save();
    ctx.strokeStyle = theme === 'studio' ? 'rgba(15,23,42,0.065)' : 'rgba(148,163,184,0.09)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = gridStep; x < w; x += gridStep) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, h);
    }
    for (let y = gridStep; y < h; y += gridStep) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(w, y + 0.5);
    }
    ctx.stroke();
    ctx.restore();
  }
}

/** Deterministic crisp starfield for space/orbital simulations */
const starCache = new Map();
export function drawStarfield(ctx, w, h, count = 110, seed = 42) {
  const key = `${w}x${h}x${count}x${seed}`;
  let stars = starCache.get(key);
  if (!stars) {
    const rng = mulberry32(seed);
    stars = [];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: rng() * w,
        y: rng() * h,
        r: 0.5 + rng() * 1.35,
        a: 0.25 + rng() * 0.65,
        hue: rng() > 0.8 ? 210 : rng() > 0.6 ? 45 : 0,
      });
    }
    starCache.set(key, stars);
  }
  ctx.save();
  for (const s of stars) {
    ctx.fillStyle = s.hue === 0 ? `rgba(255,255,255,${s.a})` : `hsla(${s.hue},85%,88%,${s.a})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Crisp 3D-shaded sphere with specular highlight & optional glow */
export function drawSphere3D(ctx, x, y, r, baseColor, highlight = '#ffffff', darkColor = '#0b1020', glowAlpha = 0) {
  ctx.save();
  if (glowAlpha > 0) {
    const g = ctx.createRadialGradient(x, y, r * 0.6, x, y, r * 2.4);
    g.addColorStop(0, baseColor);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = glowAlpha;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  const grad = ctx.createRadialGradient(x - r * 0.34, y - r * 0.34, r * 0.08, x, y, r);
  grad.addColorStop(0, highlight);
  grad.addColorStop(0.28, baseColor);
  grad.addColorStop(1, darkColor);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Crisp vector arrow with label */
export function drawArrow(ctx, x1, y1, x2, y2, color = '#10b981', width = 2.6, label = '', headSize = 10, labelOffset = 14) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 3) return;
  const ux = dx / len;
  const uy = dy / len;
  const hs = Math.min(headSize, len * 0.45);
  const bx = x2 - ux * hs;
  const by = y2 - uy * hs;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(bx, by);
  ctx.stroke();

  const px = -uy;
  const py = ux;
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(bx + px * hs * 0.48, by + py * hs * 0.48);
  ctx.lineTo(bx - px * hs * 0.48, by - py * hs * 0.48);
  ctx.closePath();
  ctx.fill();

  if (label) {
    ctx.font = '600 12px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const lx = x2 + ux * labelOffset;
    const ly = y2 + uy * labelOffset;
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = 'rgba(8, 14, 28, 0.85)';
    ctx.strokeText(label, lx, ly);
    ctx.fillStyle = color;
    ctx.fillText(label, lx, ly);
  }
  ctx.restore();
}

/** Realistic helical metallic spring between (x1,y1) and (x2,y2) */
export function drawSpring(ctx, x1, y1, x2, y2, coils = 12, radius = 13, color = '#94a3b8') {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 6) return;
  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;
  const lead = Math.min(18, len * 0.12);
  const bodyLen = Math.max(4, len - 2 * lead);

  ctx.save();
  // Soft drop shadow
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (let pass = 0; pass < 2; pass++) {
    ctx.beginPath();
    ctx.moveTo(x1, y1 + pass * 1.5);
    ctx.lineTo(x1 + ux * lead, y1 + uy * lead + pass * 1.5);
    const steps = coils * 10;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const d = lead + t * bodyLen;
      const wave = Math.sin(t * coils * Math.PI * 2) * radius;
      ctx.lineTo(x1 + ux * d + px * wave, y1 + uy * d + py * wave + pass * 1.5);
    }
    ctx.lineTo(x2, y2 + pass * 1.5);
    if (pass === 0) {
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 4.6;
    } else {
      const g = ctx.createLinearGradient(x1, y1, x2, y2);
      g.addColorStop(0, '#cbd5e1');
      g.addColorStop(0.5, color === '#94a3b8' ? '#f1f5f9' : color);
      g.addColorStop(1, '#64748b');
      ctx.strokeStyle = g;
      ctx.lineWidth = 2.6;
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** Framed dark-glass telemetry / oscilloscope panel inside canvas */
export function drawGlassPanel(ctx, x, y, w, h, title = '', dark = true) {
  ctx.save();
  roundRectPath(ctx, x, y, w, h, 10);
  ctx.fillStyle = dark ? 'rgba(9, 15, 29, 0.84)' : 'rgba(255, 255, 255, 0.9)';
  ctx.fill();
  ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.24)' : 'rgba(15, 23, 42, 0.14)';
  ctx.lineWidth = 1;
  ctx.stroke();
  if (title) {
    ctx.font = '700 10.5px "Inter", sans-serif';
    ctx.fillStyle = dark ? 'rgba(203, 213, 225, 0.9)' : '#334155';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(title.toUpperCase(), x + 10, y + 8);
  }
  ctx.restore();
}

/** Clean multi-series scientific graph inside canvas */
export function drawPlot(ctx, x, y, w, h, opts = {}) {
  const {
    title = '',
    xLabel = '',
    yLabel = '',
    xMin = 0,
    xMax = 10,
    yMin = -1,
    yMax = 1,
    series = [], // [{ data: [[x,y],...], color, width, dash, fillAlpha }]
    zeroLine = true,
    markers = [], // [{ x, y, color, r, label }]
    dark = true,
    pad = { l: 38, r: 12, t: title ? 26 : 12, b: xLabel ? 26 : 18 },
  } = opts;

  drawGlassPanel(ctx, x, y, w, h, title, dark);

  const px = x + pad.l;
  const py = y + pad.t;
  const pw = w - pad.l - pad.r;
  const ph = h - pad.t - pad.b;
  if (pw < 20 || ph < 20) return;

  const mapX = (vx) => px + ((vx - xMin) / (xMax - xMin || 1)) * pw;
  const mapY = (vy) => py + ph - ((vy - yMin) / (yMax - yMin || 1)) * ph;

  ctx.save();
  // Inner grid
  ctx.strokeStyle = dark ? 'rgba(148,163,184,0.12)' : 'rgba(15,23,42,0.08)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i <= 4; i++) {
    const gx = px + (i / 4) * pw;
    ctx.moveTo(gx, py);
    ctx.lineTo(gx, py + ph);
    const gy = py + (i / 4) * ph;
    ctx.moveTo(px, gy);
    ctx.lineTo(px + pw, gy);
  }
  ctx.stroke();

  // Zero axis
  if (zeroLine && yMin <= 0 && yMax >= 0) {
    const zy = mapY(0);
    ctx.strokeStyle = dark ? 'rgba(203,213,225,0.34)' : 'rgba(15,23,42,0.3)';
    ctx.beginPath();
    ctx.moveTo(px, zy);
    ctx.lineTo(px + pw, zy);
    ctx.stroke();
  }
  if (zeroLine && xMin <= 0 && xMax >= 0) {
    const zx = mapX(0);
    ctx.strokeStyle = dark ? 'rgba(203,213,225,0.34)' : 'rgba(15,23,42,0.3)';
    ctx.beginPath();
    ctx.moveTo(zx, py);
    ctx.lineTo(zx, py + ph);
    ctx.stroke();
  }

  // Axis numeric ticks
  ctx.font = '500 9.5px "JetBrains Mono", monospace';
  ctx.fillStyle = dark ? 'rgba(148,163,184,0.9)' : '#64748b';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(Number(yMax).toFixed(Math.abs(yMax) >= 10 ? 0 : 1), px - 5, py + 4);
  ctx.fillText(Number(yMin).toFixed(Math.abs(yMin) >= 10 ? 0 : 1), px - 5, py + ph - 3);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(Number(xMin).toFixed(Math.abs(xMin) >= 10 ? 0 : 1), px + 2, py + ph + 3);
  ctx.fillText(Number(xMax).toFixed(Math.abs(xMax) >= 10 ? 0 : 1), px + pw - 2, py + ph + 3);

  if (xLabel) {
    ctx.fillStyle = dark ? 'rgba(203,213,225,0.85)' : '#334155';
    ctx.font = '600 10px "Inter", sans-serif';
    ctx.fillText(xLabel, px + pw / 2, py + ph + 13);
  }
  if (yLabel) {
    ctx.save();
    ctx.translate(x + 11, py + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = dark ? 'rgba(203,213,225,0.85)' : '#334155';
    ctx.font = '600 10px "Inter", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(yLabel, 0, 0);
    ctx.restore();
  }

  // Clip plot curves
  ctx.beginPath();
  ctx.rect(px, py, pw, ph);
  ctx.clip();

  for (const s of series) {
    if (!s.data || s.data.length < 2) continue;
    ctx.save();
    ctx.strokeStyle = s.color || '#38bdf8';
    ctx.lineWidth = s.width || 2;
    if (s.dash) ctx.setLineDash(s.dash);
    ctx.beginPath();
    let started = false;
    for (let i = 0; i < s.data.length; i++) {
      const [dx, dy] = s.data[i];
      if (!Number.isFinite(dy)) { started = false; continue; }
      const sx = mapX(dx);
      const sy = mapY(dy);
      if (!started) { ctx.moveTo(sx, sy); started = true; }
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();

    if (s.fillAlpha) {
      const base = mapY(clamp(0, yMin, yMax));
      ctx.lineTo(mapX(s.data[s.data.length - 1][0]), base);
      ctx.lineTo(mapX(s.data[0][0]), base);
      ctx.closePath();
      ctx.fillStyle = s.color || '#38bdf8';
      ctx.globalAlpha = s.fillAlpha;
      ctx.fill();
    }
    ctx.restore();
  }

  for (const m of markers) {
    const mx = mapX(m.x);
    const my = mapY(m.y);
    ctx.fillStyle = m.color || '#fff';
    ctx.beginPath();
    ctx.arc(mx, my, m.r || 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = dark ? '#0b1220' : '#fff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    if (m.label) {
      ctx.font = '600 9.5px "JetBrains Mono", monospace';
      ctx.fillStyle = m.color || '#fff';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText(m.label, mx + 6, my - 3);
    }
  }

  ctx.restore();
}

/** PhET-style live Energy / Quantity Bar Chart */
export function drawBarChart(ctx, x, y, w, h, title, bars, maxVal, dark = true) {
  drawGlassPanel(ctx, x, y, w, h, title, dark);
  const padT = 26;
  const padB = 24;
  const padX = 12;
  const innerW = w - padX * 2;
  const innerH = h - padT - padB;
  const n = bars.length;
  if (n === 0 || innerH < 10) return;

  const gap = 8;
  const bw = (innerW - gap * (n - 1)) / n;
  const baseY = y + padT + innerH;

  ctx.save();
  ctx.strokeStyle = dark ? 'rgba(148,163,184,0.28)' : 'rgba(15,23,42,0.2)';
  ctx.beginPath();
  ctx.moveTo(x + padX - 2, baseY);
  ctx.lineTo(x + w - padX + 2, baseY);
  ctx.stroke();

  const scale = Math.max(maxVal, 1e-6);
  bars.forEach((b, i) => {
    const bx = x + padX + i * (bw + gap);
    const frac = clamp(b.value / scale, 0, 1);
    const bh = frac * (innerH - 4);
    const g = ctx.createLinearGradient(0, baseY - bh, 0, baseY);
    g.addColorStop(0, b.color);
    g.addColorStop(1, 'rgba(15,23,42,0.45)');
    roundRectPath(ctx, bx, baseY - bh, bw, Math.max(bh, 2), 4);
    ctx.fillStyle = bh > 1 ? g : b.color;
    ctx.fill();

    ctx.strokeStyle = b.color;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.font = '600 9.5px "Inter", sans-serif';
    ctx.fillStyle = dark ? '#cbd5e1' : '#334155';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(b.label, bx + bw / 2, baseY + 5);
  });
  ctx.restore();
}

/** Analog laboratory dial gauge (e.g. Galvanometer / Pressure / Flow) */
export function drawGauge(ctx, cx, cy, r, value, minV, maxV, label = '', unit = '', accent = '#38bdf8') {
  ctx.save();
  // Bezel
  const bg = ctx.createRadialGradient(cx, cy - r * 0.25, r * 0.1, cx, cy, r);
  bg.addColorStop(0, '#f8fafc');
  bg.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#334155';
  ctx.stroke();

  // Scale arc
  const startA = Math.PI * 0.78;
  const endA = Math.PI * 2.22;
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.74, startA, endA);
  ctx.stroke();

  // Ticks
  const ticks = 10;
  for (let i = 0; i <= ticks; i++) {
    const a = startA + (i / ticks) * (endA - startA);
    const inR = i % 2 === 0 ? r * 0.62 : r * 0.68;
    ctx.strokeStyle = i === 5 && minV < 0 ? '#10b981' : '#334155';
    ctx.lineWidth = i % 2 === 0 ? 1.8 : 1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * inR, cy + Math.sin(a) * inR);
    ctx.lineTo(cx + Math.cos(a) * r * 0.76, cy + Math.sin(a) * r * 0.76);
    ctx.stroke();
  }

  // Labels
  ctx.fillStyle = '#0f172a';
  ctx.font = '700 10px "Inter", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, cx, cy + r * 0.42);
  if (unit) {
    ctx.fillStyle = '#475569';
    ctx.font = '600 9px "JetBrains Mono", monospace';
    ctx.fillText(unit, cx, cy + r * 0.61);
  }

  // Needle
  const t = clamp((value - minV) / (maxV - minV || 1), 0, 1);
  const na = startA + t * (endA - startA);
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - Math.cos(na) * r * 0.14, cy - Math.sin(na) * r * 0.14);
  ctx.lineTo(cx + Math.cos(na) * r * 0.68, cy + Math.sin(na) * r * 0.68);
  ctx.stroke();

  // Cap
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Small badge text inside simulation canvas */
export function drawBadge(ctx, x, y, text, color = '#e2e8f0', bg = 'rgba(15,23,42,0.75)') {
  ctx.save();
  ctx.font = '600 11px "JetBrains Mono", monospace';
  const tw = ctx.measureText(text).width;
  roundRectPath(ctx, x, y, tw + 14, 22, 6);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = 'rgba(148,163,184,0.22)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + 7, y + 11);
  ctx.restore();
}

