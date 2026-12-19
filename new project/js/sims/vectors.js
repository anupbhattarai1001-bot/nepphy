/* ==========================================================================
   vectors.js — Stokes' Theorem (3D) & Divergence of a Vector Field
   ========================================================================== */

import { clamp, fmt, project3D, colormapCSS } from '../engine/math-utils.js';
import {
  COLORS, drawLabBg, drawArrow, drawBadge, drawGlassPanel,
} from '../engine/ui-helpers.js';

export function createVectorSim(id) {
  switch (id) {
    case 'stokes': return stokesTheorem();
    case 'divergence': return divergenceField();
    default: return stokesTheorem();
  }
}

/* ---------------- 25. Stokes' Theorem (3D Surface + Curl + Line Integral) ---------------- */
function stokesTheorem() {
  return {
    hint: 'Drag directly on the canvas to rotate the 3D surface and inspect interior curl vs boundary circulation',
    draggable: true,
    controls: [
      { key: 'curlStrength', label: 'Curl Strength (ω)', min: -3, max: 3, step: 0.2, unit: '', default: 1.8 },
      { key: 'dome', label: 'Surface Curvature', min: 0, max: 1.2, step: 0.1, unit: '', default: 0.65 },
      { key: 'R', label: 'Boundary Radius (R)', min: 0.6, max: 1.5, step: 0.1, unit: 'm', default: 1.1 },
    ],
    theory: {
      equations: [
        '∬_S (∇ × F) · dS = ∮_C F · dr',
        'F = (−ωy, ωx, 0)  ⇒  ∇ × F = (0, 0, 2ω)',
        'Flux = (2ω) · (π R²)',
      ],
      concept: 'Stokes’ Theorem links local microscopic rotation (curl ∇×F) integrated over any curved open surface S to the macroscopic circulation ∮F·dr around its closed boundary rim C. Notice the curvature height does not change the integral at all!',
      tryThis: 'Slide Surface Curvature from 0 (flat disc) to 1.2 (tall dome): the shape changes dramatically yet both Surface Curl Flux and Line Integral remain strictly identical!',
    },
    init(st) {
      st.rotX = 0.58;
      st.rotY = -0.45;
      st.dragging = false;
      st.last = { x: 0, y: 0 };
    },
    onPointerDown(px, py, w, h, st) { st.dragging = true; st.last = { x: px, y: py }; },
    onPointerMove(px, py, w, h, st) {
      if (!st.dragging) return;
      st.rotY += (px - st.last.x) * 0.008;
      st.rotX = clamp(st.rotX + (py - st.last.y) * 0.008, -0.4, 1.35);
      st.last = { x: px, y: py };
    },
    onPointerUp(st) { st.dragging = false; },
    step() {},
    readouts(st) {
      const { curlStrength, R } = st.params;
      const area = Math.PI * R * R;
      const surfInt = 2 * curlStrength * area;
      const lineInt = 2 * Math.PI * R * (curlStrength * R);
      return [
        { label: '∬ (∇×F)·dS', value: `${fmt(surfInt, 2)}`, color: '#38bdf8' },
        { label: '∮ F·dr (Rim)', value: `${fmt(lineInt, 2)}`, color: '#facc15' },
        { label: 'Difference', value: `${fmt(Math.abs(surfInt - lineInt), 4)}`, color: '#34d399' },
        { label: 'Proj. Area πR²', value: `${fmt(area, 2)} m²`, color: '#a78bfa' },
      ];
    },
    render(ctx, w, h, st) {
      drawLabBg(ctx, w, h, 'blueprint', 34);
      const { curlStrength, dome, R } = st.params;
      const cx = w * 0.48, cy = h * 0.58, sc = 165;
      const zSurf = (x, y) => {
        const rr = (x * x + y * y) / (R * R);
        return dome * Math.max(0, 1 - rr) * 0.85;
      };

      // Wireframe surface mesh
      ctx.save();
      const rings = 7, segs = 28;
      for (let r = 1; r <= rings; r++) {
        const rad = (r / rings) * R;
        ctx.strokeStyle = `rgba(56,189,248,${0.25 + (r / rings) * 0.3})`;
        ctx.lineWidth = r === rings ? 3.2 : 1.1;
        ctx.beginPath();
        for (let i = 0; i <= segs; i++) {
          const a = (i / segs) * Math.PI * 2;
          const x = Math.cos(a) * rad, z = Math.sin(a) * rad;
          const y = zSurf(x, z);
          const p = project3D(x, y, z, st.rotX, st.rotY, cx, cy, sc);
          if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
      }
      // Meridians
      ctx.strokeStyle = 'rgba(56,189,248,0.18)';
      ctx.lineWidth = 1;
      for (let s = 0; s < 12; s++) {
        const a = (s / 12) * Math.PI * 2;
        ctx.beginPath();
        for (let r = 0; r <= 12; r++) {
          const rad = (r / 12) * R;
          const x = Math.cos(a) * rad, z = Math.sin(a) * rad;
          const p = project3D(x, zSurf(x, z), z, st.rotX, st.rotY, cx, cy, sc);
          if (r === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
      }

      // Interior curl arrows (∇×F pointing up/down)
      if (Math.abs(curlStrength) > 0.05) {
        const arrowDir = Math.sign(curlStrength);
        for (const [gx, gz] of [[0, 0], [0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45], [0.35, 0.35], [-0.35, -0.35], [-0.35, 0.35], [0.35, -0.35]]) {
          const x = gx * R, z = gz * R;
          const y = zSurf(x, z);
          const p0 = project3D(x, y, z, st.rotX, st.rotY, cx, cy, sc);
          const p1 = project3D(x, y + arrowDir * clamp(Math.abs(curlStrength) * 0.22, 0.14, 0.55), z, st.rotX, st.rotY, cx, cy, sc);
          drawArrow(ctx, p0.x, p0.y, p1.x, p1.y, '#38bdf8', 2.4, '', 8);
        }
      }

      // Boundary circulation arrows (yellow loop C)
      const count = 14;
      const anim = st.t * curlStrength * 0.45;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + anim;
        const x = Math.cos(a) * R, z = Math.sin(a) * R;
        const dir = curlStrength >= 0 ? 1 : -1;
        const tx = -Math.sin(a) * dir * 0.22, tz = Math.cos(a) * dir * 0.22;
        const p0 = project3D(x, 0, z, st.rotX, st.rotY, cx, cy, sc);
        const p1 = project3D(x + tx, 0, z + tz, st.rotX, st.rotY, cx, cy, sc);
        drawArrow(ctx, p0.x, p0.y, p1.x, p1.y, '#facc15', 2.6, '', 8);
      }

      // Legend badge
      drawBadge(ctx, 20, 18, 'Blue: Curl (∇×F) surface flux   |   Yellow: Boundary circulation ∮F·dr', '#bae6fd');
      ctx.restore();
    },
  };
}

/* ---------------- 26. Divergence of a Vector Field (Gaussian Flux Box) ---------------- */
function divergenceField() {
  const evalField = (type, x, y) => {
    if (type === 'source') return [x, y];
    if (type === 'sink') return [-x, -y];
    if (type === 'solenoidal') return [-y, x];
    if (type === 'saddle') return [x, -y];
    return [x * 0.8 - 0.5 * y, y * 0.8 + 0.5 * x]; // spiral source
  };
  const evalDiv = (type) => {
    if (type === 'source') return 2;
    if (type === 'sink') return -2;
    if (type === 'solenoidal') return 0;
    if (type === 'saddle') return 0;
    return 1.6;
  };
  return {
    modes: [
      { id: 'source', label: 'Source (+∇·F)' },
      { id: 'sink', label: 'Sink (−∇·F)' },
      { id: 'solenoidal', label: 'Solenoidal (0)' },
      { id: 'saddle', label: 'Saddle (0)' },
      { id: 'spiral', label: 'Spiral Source' },
    ],
    hint: 'Drag the glowing Gaussian box anywhere in the field to verify net outward flux!',
    draggable: true,
    controls: [
      { key: 'boxSize', label: 'Box Half-Width (s)', min: 0.5, max: 2.0, step: 0.1, unit: 'm', default: 1.1 },
    ],
    theory: {
      equations: [
        '∇ · F = ∂F_x/∂x + ∂F_y/∂y',
        '∬ (∇ · F) dA = ∮ F · n̂ dl   (Gauss)',
        '∇ · F = 0 ⇒ Incompressible / Solenoidal',
      ],
      concept: 'Divergence measures the net "outflow density" at a point. Sources expand outward (+∇·F), sinks converge inward (−∇·F), while purely swirling (solenoidal) or balanced saddle fields have zero net flux across every closed box.',
      tryThis: 'Drag the box around the Solenoidal and Saddle fields and observe how inflow perfectly cancels outflow (Flux = 0.00 everywhere!).',
    },
    init(st) { st.bx = 0; st.by = 0; st.dragging = false; },
    onPointerDown(px, py, w, h, st) { st.dragging = true; this._move(px, py, w, h, st); },
    onPointerMove(px, py, w, h, st) { if (st.dragging) this._move(px, py, w, h, st); },
    onPointerUp(st) { st.dragging = false; },
    _move(px, py, w, h, st) {
      st.bx = clamp((px - w * 0.5) / 85, -3.2, 3.2);
      st.by = clamp((h * 0.5 - py) / 85, -2.1, 2.1);
    },
    step() {},
    readouts(st) {
      const m = st.mode || 'source';
      const s = st.params.boxSize;
      const div = evalDiv(m);
      const area = (2 * s) * (2 * s);
      const flux = div * area;
      return [
        { label: 'Divergence ∇·F', value: `${fmt(div, 2)}`, color: div > 0 ? '#34d399' : div < 0 ? '#fb7185' : '#facc15' },
        { label: 'Net Flux ∮F·n̂dl', value: `${fmt(flux, 2)}`, color: '#38bdf8' },
        { label: 'Box Area A', value: `${fmt(area, 2)} m²`, color: '#cbd5e1' },
        { label: 'Type', value: div > 0 ? 'Source' : div < 0 ? 'Sink' : 'Div-Free', color: '#a78bfa' },
      ];
    },
    render(ctx, w, h, st) {
      drawLabBg(ctx, w, h, 'blueprint', 36);
      const m = st.mode || 'source';
      const cx = w * 0.5, cy = h * 0.5, sc = 85;

      // Vector field grid
      for (let gx = -4.5; gx <= 4.5; gx += 0.65) {
        for (let gy = -2.8; gy <= 2.8; gy += 0.65) {
          const [fx, fy] = evalField(m, gx, gy);
          const mag = Math.hypot(fx, fy);
          if (mag < 0.05) continue;
          const len = clamp(mag * 11, 7, 36);
          const px = cx + gx * sc, py = cy - gy * sc;
          const t = clamp(mag / 4.2, 0, 1);
          drawArrow(ctx, px, py, px + (fx / mag) * len, py - (fy / mag) * len, colormapCSS(t, 'ocean'), 1.8, '', 6);
        }
      }

      // Draggable Gaussian Box
      const s = st.params.boxSize;
      const x1 = cx + (st.bx - s) * sc;
      const y1 = cy - (st.by + s) * sc;
      const bw = 2 * s * sc;
      const div = evalDiv(m);
      ctx.save();
      ctx.fillStyle = div > 0 ? 'rgba(52,211,153,0.16)' : div < 0 ? 'rgba(251,113,133,0.16)' : 'rgba(250,204,21,0.14)';
      ctx.strokeStyle = div > 0 ? '#34d399' : div < 0 ? '#fb7185' : '#facc15';
      ctx.lineWidth = 3;
      ctx.fillRect(x1, y1, bw, bw);
      ctx.strokeRect(x1, y1, bw, bw);

      // Flux sample arrows on all 4 edges
      for (let i = -0.6; i <= 0.61; i += 0.6) {
        const edgePts = [
          [st.bx + s, st.by + i * s, 1, 0],
          [st.bx - s, st.by + i * s, -1, 0],
          [st.bx + i * s, st.by + s, 0, 1],
          [st.bx + i * s, st.by - s, 0, -1],
        ];
        for (const [ex, ey, nx, ny] of edgePts) {
          const [fx, fy] = evalField(m, ex, ey);
          const dot = fx * nx + fy * ny;
          const px = cx + ex * sc, py = cy - ey * sc;
          const col = dot >= 0 ? '#34d399' : '#fb7185';
          const len = clamp(Math.abs(dot) * 14, 8, 36);
          if (Math.abs(dot) > 0.08) {
            drawArrow(ctx, px, py, px + nx * Math.sign(dot) * len, py - ny * Math.sign(dot) * len, col, 2.5, '', 7);
          }
        }
      }
      ctx.restore();

      drawBadge(ctx, 20, 18, 'Green edge arrows: Outflow (+)   |   Red edge arrows: Inflow (−)', '#e2e8f0');
    },
  };
}

