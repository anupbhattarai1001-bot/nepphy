/* ==========================================================================
   em.js — 9 Electromagnetism Simulations (Electrostatics → Maxwell EM Waves)
   ========================================================================== */

import { clamp, deg2rad, rad2deg, fmt, project3D, colormapCSS, wavelengthToRGB } from '../engine/math-utils.js';
import {
  COLORS, drawLabBg, drawSphere3D, drawArrow, drawPlot,
  drawGauge, drawBadge, drawGlassPanel, roundRectPath,
} from '../engine/ui-helpers.js';

export function createEMSim(id) {
  switch (id) {
    case 'electrostatics': return electrostatics();
    case 'dielectrics': return dielectricsAndMedia();
    case 'magnetic-properties': return magneticProperties();
    case 'parallel-wires': return parallelWires();
    case 'ampere-law': return ampereLaw();
    case 'faraday-law': return faradayLaw();
    case 'transformer': return transformerSim();
    case 'ac-circuits': return acCircuitsLCR();
    case 'maxwell-em': return maxwellEMWave();
    default: return electrostatics();
  }
}

/* ---------------- 27. Electrostatic Potential & Field ---------------- */
function electrostatics() {
  return {
    hint: 'Drag + (red) and − (blue) charges freely to reshape equipotential contours & E-field lines',
    draggable: true,
    controls: [
      { key: 'q1', label: 'Charge q₁ (Red)', min: -8, max: 8, step: 1, unit: 'nC', default: 5 },
      { key: 'q2', label: 'Charge q₂ (Blue)', min: -8, max: 8, step: 1, unit: 'nC', default: -5 },
    ],
    toggles: [
      { key: 'showVecs', label: 'E-Field Vectors', color: '#fde047', default: true },
      { key: 'showContours', label: 'Equipotential Map', color: '#38bdf8', default: true },
    ],
    presets: [
      { label: 'Electric Dipole', values: { q1: 6, q2: -6 } },
      { label: 'Like Charges (+/+)', values: { q1: 6, q2: 6 } },
      { label: 'Asymmetric', values: { q1: 8, q2: -3 } },
    ],
    theory: {
      equations: ['E = kq / r² r̂', 'V = kq / r  (scalar sum)', 'E = −∇V'],
      concept: 'Electric potential V is a scalar field with positive hills around +q and negative wells around −q. Electric field arrows point away from +q and into −q, always perpendicular to equipotential contour bands.',
      tryThis: 'Set "Like Charges (+/+)" and find the exact equilibrium point between them where E cancels to zero while potential V stays strongly positive!',
    },
    init(st) {
      st.c1 = { x: 0.34, y: 0.5 };
      st.c2 = { x: 0.66, y: 0.5 };
      st.drag = -1;
    },
    onPointerDown(px, py, w, h, st) {
      if (Math.hypot(px - st.c1.x * w, py - st.c1.y * h) < 30) st.drag = 0;
      else if (Math.hypot(px - st.c2.x * w, py - st.c2.y * h) < 30) st.drag = 1;
    },
    onPointerMove(px, py, w, h, st) {
      if (st.drag === 0) { st.c1.x = clamp(px / w, 0.08, 0.92); st.c1.y = clamp(py / h, 0.1, 0.9); }
      if (st.drag === 1) { st.c2.x = clamp(px / w, 0.08, 0.92); st.c2.y = clamp(py / h, 0.1, 0.9); }
    },
    onPointerUp(st) { st.drag = -1; },
    step() {},
    readouts(st) {
      const { q1, q2 } = st.params;
      const d = Math.max(0.2, Math.hypot((st.c1.x - st.c2.x) * 9, (st.c1.y - st.c2.y) * 5.6));
      const F = (9 * q1 * q2) / (d * d); // nN scale (k * nC² / m²)
      return [
        { label: 'Distance d', value: `${fmt(d, 2)} m`, color: '#cbd5e1' },
        { label: 'Coulomb Force', value: `${fmt(Math.abs(F), 2)} nN`, color: COLORS.force },
        { label: 'Interaction', value: F < 0 ? 'Attract' : F > 0 ? 'Repel' : 'None', color: F < 0 ? '#34d399' : '#fb7185' },
        { label: 'Net Charge', value: `${q1 + q2} nC`, color: '#38bdf8' },
      ];
    },
    render(ctx, w, h, st) {
      const { q1, q2 } = st.params;
      const x1 = st.c1.x * w, y1 = st.c1.y * h;
      const x2 = st.c2.x * w, y2 = st.c2.y * h;

      if (st.toggles.showContours) {
        const cell = 6;
        for (let py = 0; py < h; py += cell) {
          for (let px = 0; px < w; px += cell) {
            const V = (q1 * 180) / (Math.hypot(px - x1, py - y1) + 18)
              + (q2 * 180) / (Math.hypot(px - x2, py - y2) + 18);
            const t = clamp(0.5 + V / 38, 0, 1);
            const iso = Math.abs(V * 0.35 - Math.round(V * 0.35)) < 0.04;
            ctx.fillStyle = iso ? 'rgba(255,255,255,0.28)' : colormapCSS(t, 'coolwarm');
            ctx.fillRect(px, py, cell, cell);
          }
        }
      } else {
        drawLabBg(ctx, w, h, 'space', 36);
      }

      if (st.toggles.showVecs) {
        for (let py = 28; py < h - 20; py += 42) {
          for (let px = 28; px < w - 20; px += 42) {
            const dx1 = px - x1, dy1 = py - y1, r1 = Math.hypot(dx1, dy1);
            const dx2 = px - x2, dy2 = py - y2, r2 = Math.hypot(dx2, dy2);
            if (r1 < 24 || r2 < 24) continue;
            const ex = (q1 * dx1) / Math.pow(r1 + 8, 3) + (q2 * dx2) / Math.pow(r2 + 8, 3);
            const ey = (q1 * dy1) / Math.pow(r1 + 8, 3) + (q2 * dy2) / Math.pow(r2 + 8, 3);
            const em = Math.hypot(ex, ey);
            if (em < 1e-6) continue;
            const len = clamp(Math.sqrt(em) * 1950, 7, 26);
            const arrowCol = st.toggles.showContours ? 'rgba(15,23,42,0.78)' : 'rgba(253,224,71,0.85)';
            drawArrow(ctx, px, py, px + (ex / em) * len, py + (ey / em) * len, arrowCol, 1.7, '', 6);
          }
        }
      }

      // Charge spheres
      const drawQ = (x, y, q, lbl) => {
        const col = q > 0 ? '#ef4444' : q < 0 ? '#2563eb' : '#64748b';
        const hi = q > 0 ? '#fecaca' : q < 0 ? '#bfdbfe' : '#e2e8f0';
        drawSphere3D(ctx, x, y, 22, col, hi, '#0f172a', 0.35);
        ctx.fillStyle = '#fff'; ctx.font = '700 13px "JetBrains Mono", monospace';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(q > 0 ? `+${q}` : `${q}`, x, y);
        ctx.font = '600 10px "Inter", sans-serif';
        ctx.fillText(lbl, x, y + 32);
      };
      drawQ(x1, y1, q1, 'q₁ (nC)');
      drawQ(x2, y2, q2, 'q₂ (nC)');
    },
  };
}

/* ---------------- 28. Electric / Magnetic Field in Dielectrics & Media ---------------- */
function dielectricsAndMedia() {
  return {
    modes: [
      { id: 'magnetic', label: 'Magnetic Medium (μ_r)' },
      { id: 'dielectric', label: 'Dielectric Slab (κ)' },
    ],
    hint: 'Switch between Magnetic Medium and Dielectric Slab to watch microscopic dipoles align and modify internal fields',
    controls: [
      { key: 'extField', label: 'Applied Field (H₀ / E₀)', min: 10, max: 100, step: 5, unit: '%', default: 75 },
      { key: 'chi', label: 'Susceptibility (χ / κ−1)', min: -0.5, max: 6, step: 0.25, unit: '', default: 2.5 },
    ],
    theory: {
      equations: [
        'B = μ₀ (H + M) = μ₀ μ_r H',
        'E_net = E₀ / κ   (D = ε₀E + P)',
        'μ_r = 1 + χ_m   |   κ = 1 + χ_e',
      ],
      concept: 'Inside a dielectric slab, polarized electric dipoles produce an opposing field that reduces net internal electric field E = E₀/κ. Inside a paramagnetic/ferromagnetic core, aligned atomic magnetic dipoles reinforce B = μ₀(H + M).',
      tryThis: 'Set susceptibility χ negative (−0.5) in Magnetic mode to observe diamagnetic opposition weakening the field lines inside the slab.',
    },
    init() {},
    step() {},
    readouts(st) {
      const { extField, chi } = st.params;
      const isMag = (st.mode || 'magnetic') === 'magnetic';
      if (isMag) {
        const mur = Math.max(0.1, 1 + chi);
        const Bint = (extField / 10) * mur;
        return [
          { label: 'Applied H₀', value: `${fmt(extField / 10, 1)} kA/m`, color: '#38bdf8' },
          { label: 'Relative μ_r', value: `${fmt(mur, 2)}`, color: '#facc15' },
          { label: 'Internal B', value: `${fmt(Bint, 1)} mT`, color: '#22d3ee' },
          { label: 'Class', value: chi < 0 ? 'Diamagnetic' : chi < 1 ? 'Paramagnetic' : 'Strong Mag.', color: '#34d399' },
        ];
      }
      const k = Math.max(1, 1 + Math.max(0, chi));
      const Enet = extField / k;
      return [
        { label: 'Applied E₀', value: `${fmt(extField, 0)} V/m`, color: '#fb7185' },
        { label: 'Dielectric κ', value: `${fmt(k, 2)}`, color: '#facc15' },
        { label: 'Net E = E₀/κ', value: `${fmt(Enet, 1)} V/m`, color: '#34d399' },
        { label: 'Polarization P', value: `${fmt(extField - Enet, 1)}`, color: '#a78bfa' },
      ];
    },
    render(ctx, w, h, st) {
      drawLabBg(ctx, w, h, 'navy', 36);
      const { extField, chi } = st.params;
      const isMag = (st.mode || 'magnetic') === 'magnetic';
      const sx = w * 0.28, sy = 110, sw = w * 0.44, sh = h - 220;

      // External plates or solenoid poles
      ctx.fillStyle = isMag ? '#dc2626' : '#ef4444';
      roundRectPath(ctx, 64, sy + 18, 48, sh - 36, 8); ctx.fill();
      ctx.fillStyle = isMag ? '#2563eb' : '#3b82f6';
      roundRectPath(ctx, w - 112, sy + 18, 48, sh - 36, 8); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '700 18px "JetBrains Mono", monospace'; ctx.textAlign = 'center';
      ctx.fillText(isMag ? 'N' : '+', 88, h / 2);
      ctx.fillText(isMag ? 'S' : '−', w - 88, h / 2);

      // Material slab
      const sg = ctx.createLinearGradient(sx, sy, sx + sw, sy + sh);
      sg.addColorStop(0, isMag ? 'rgba(34,211,238,0.22)' : 'rgba(167,139,250,0.24)');
      sg.addColorStop(1, 'rgba(15,23,42,0.55)');
      roundRectPath(ctx, sx, sy, sw, sh, 12);
      ctx.fillStyle = sg; ctx.fill();
      ctx.strokeStyle = isMag ? '#22d3ee' : '#a78bfa'; ctx.lineWidth = 2.5; ctx.stroke();

      // External field lines bending slightly into/out of slab
      const lines = 7;
      for (let i = 0; i < lines; i++) {
        const y0 = sy + 32 + (i / (lines - 1)) * (sh - 64);
        const yMid = h / 2;
        const bend = isMag ? clamp(chi * 0.08, -0.35, 0.32) : 0;
        ctx.strokeStyle = isMag ? 'rgba(34,211,238,0.5)' : 'rgba(251,113,133,0.45)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(116, y0);
        ctx.bezierCurveTo(sx - 20, y0, sx + 10, y0 + (yMid - y0) * bend, w / 2, y0 + (yMid - y0) * bend);
        ctx.bezierCurveTo(sx + sw - 10, y0 + (yMid - y0) * bend, sx + sw + 20, y0, w - 116, y0);
        ctx.stroke();
      }

      // Microscopic dipoles inside slab
      const cols = 7, rows = 5;
      const align = clamp((extField / 100) * (isMag ? Math.sign(chi || 0.01) * Math.min(1, Math.abs(chi) / 2 + 0.15) : Math.min(1, Math.max(0, chi) / 2.2)), -1, 1);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const dx = sx + 38 + (c / (cols - 1)) * (sw - 76);
          const dy = sy + 42 + (r / (rows - 1)) * (sh - 84);
          const jitter = (1 - Math.abs(align)) * Math.sin(st.t * 2 + r * 3 + c * 5) * 1.4;
          const ang = (align < 0 ? Math.PI : 0) + jitter;
          ctx.save();
          ctx.translate(dx, dy);
          ctx.rotate(ang);
          ctx.fillStyle = isMag ? '#22d3ee' : '#a78bfa';
          ctx.beginPath(); ctx.ellipse(0, 0, 14, 5.5, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ef4444';
          ctx.beginPath(); ctx.arc(isMag ? 8 : -8, 0, 4.2, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#3b82f6';
          ctx.beginPath(); ctx.arc(isMag ? -8 : 8, 0, 4.2, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      }

      drawBadge(ctx, sx, sy - 34, isMag ? 'Bound Surface Currents → Field Reinforcement / Opposition' : 'Bound Surface Charges (− / +) Oppose E₀ → E_net = E₀ / κ', '#fde68a');
    },
  };
}

/* ---------------- 29. Magnetic Properties & B–H Hysteresis Loop ---------------- */
function magneticProperties() {
  return {
    modes: [
      { id: 'ferro', label: 'Ferromagnetic (Hysteresis)' },
      { id: 'para', label: 'Paramagnetic' },
      { id: 'dia', label: 'Diamagnetic' },
    ],
    hint: 'Watch domains align & lag behind the alternating applied field H to trace the B–H hysteresis loop!',
    controls: [
      { key: 'H', label: 'Applied Field (H)', min: -10, max: 10, step: 0.4, unit: 'kA/m', default: 5 },
      { key: 'sweep', label: 'Auto AC Sweep', min: 0, max: 1, step: 1, unit: '', default: 1 },
    ],
    theory: {
      equations: ['B = μ₀ (H + M)', 'M = χ_m H', 'Loop Area = Energy Loss / cycle'],
      concept: 'Diamagnetic materials weakly oppose H (χ < 0). Paramagnetic materials weakly align (χ > 0). Ferromagnetic materials form giant domains that lock in alignment, producing retentivity (B_r), coercivity (H_c), and hysteresis energy loss per cycle.',
      tryThis: 'Compare the linear Diamagnetic/Paramagnetic B–H lines against the wide glowing Hysteresis loop of a Ferromagnetic core.',
    },
    init(st) { st.phase = 0; st.trail = []; st.lastM = 0; },
    step(dt, st) {
      if (st.params.sweep > 0.5) {
        st.phase += dt * 1.1;
        st.curH = Math.sin(st.phase) * 10;
      } else {
        st.curH = st.params.H;
      }
      const m = st.mode || 'ferro';
      const H = st.curH;
      let B = 0;
      if (m === 'ferro') {
        const dir = Math.cos(st.phase) >= 0 ? 1 : -1;
        const Hc = 3.2;
        B = 1.4 * Math.tanh((H - dir * Hc) / 2.6) + 0.04 * H;
      } else if (m === 'para') {
        B = 0.095 * H;
      } else {
        B = 0.025 * H;
      }
      st.curB = B;
      st.trail.push([H, B]);
      if (st.trail.length > 220) st.trail.shift();
    },
    readouts(st) {
      const m = st.mode || 'ferro';
      return [
        { label: 'Applied H', value: `${fmt(st.curH || 0, 2)} kA/m`, color: '#38bdf8' },
        { label: 'Flux Density B', value: `${fmt(st.curB || 0, 2)} T`, color: '#facc15' },
        { label: 'Material', value: m === 'ferro' ? 'Ferromagnetic' : m === 'para' ? 'Paramagnetic' : 'Diamagnetic', color: '#34d399' },
        { label: 'Susceptibility χ', value: m === 'ferro' ? '≫ 1 (Domain)' : m === 'para' ? '+10⁻⁴' : '−10⁻⁵', color: '#a78bfa' },
      ];
    },
    render(ctx, w, h, st) {
      drawLabBg(ctx, w, h, 'optics', 36);
      const m = st.mode || 'ferro';
      const H = st.curH || 0;
      const B = st.curB || 0;

      // Left: Magnetic Domains Grid
      drawGlassPanel(ctx, 28, 34, 315, h - 68, `Microscopic Domains (${m.toUpperCase()})`);
      const align = m === 'ferro' ? clamp(B / 1.35, -1, 1) : m === 'para' ? clamp(H / 12, -0.8, 0.8) : clamp(-H / 18, -0.5, 0.5);
      for (let r = 0; r < 6; r++) {
        for (let c = 0; c < 4; c++) {
          const dx = 68 + c * 66, dy = 104 + r * 68;
          ctx.fillStyle = `rgba(${align >= 0 ? '56,189,248' : '251,113,133'},${0.12 + Math.abs(align) * 0.25})`;
          ctx.strokeStyle = 'rgba(148,163,184,0.35)';
          ctx.fillRect(dx - 28, dy - 26, 56, 52);
          ctx.strokeRect(dx - 28, dy - 26, 56, 52);

          const baseA = ((r * 7 + c * 11) % 6) * 0.9 - 2.5;
          const target = align >= 0 ? 0 : Math.PI;
          const ang = baseA * (1 - Math.abs(align)) + target * Math.abs(align);
          drawArrow(ctx, dx - Math.cos(ang) * 16, dy - Math.sin(ang) * 16,
            dx + Math.cos(ang) * 16, dy + Math.sin(ang) * 16,
            align >= 0 ? '#38bdf8' : '#fb7185', 2.4, '', 7);
        }
      }

      // Right: Live B–H Hysteresis Loop
      const refUp = [], refDn = [];
      if (m === 'ferro') {
        for (let hVal = -10; hVal <= 10; hVal += 0.4) {
          refUp.push([hVal, 1.4 * Math.tanh((hVal - 3.2) / 2.6) + 0.04 * hVal]);
          refDn.push([hVal, 1.4 * Math.tanh((hVal + 3.2) / 2.6) + 0.04 * hVal]);
        }
      }
      const series = m === 'ferro'
        ? [
            { data: refUp, color: 'rgba(250,204,21,0.5)', width: 2 },
            { data: refDn, color: 'rgba(250,204,21,0.5)', width: 2 },
            { data: st.trail, color: '#38bdf8', width: 2.8 },
          ]
        : [{ data: st.trail, color: m === 'para' ? '#34d399' : '#fb7185', width: 2.8 }];

      drawPlot(ctx, 368, 34, w - 394, h - 68, {
        title: m === 'ferro' ? 'B–H Hysteresis Loop (Retentivity & Coercivity)' : 'Linear B–H Magnetization Curve',
        xLabel: 'Applied Field H (kA/m)', yLabel: 'Flux Density B (T)',
        xMin: -11, xMax: 11, yMin: -2.0, yMax: 2.0,
        series,
        markers: [{ x: H, y: B, color: '#facc15', r: 6.5, label: '(H,B)' }],
      });
    },
  };
}

/* ---------------- 30. Force Between Two Parallel Wires ---------------- */
function parallelWires() {
  return {
    hint: 'Same current direction → ATTRACT  |  Opposite directions → REPEL',
    controls: [
      { key: 'I1', label: 'Current I₁ (Left)', min: -20, max: 20, step: 1, unit: 'A', default: 12 },
      { key: 'I2', label: 'Current I₂ (Right)', min: -20, max: 20, step: 1, unit: 'A', default: 10 },
      { key: 'd', label: 'Separation (d)', min: 2, max: 16, step: 0.5, unit: 'cm', default: 6 },
    ],
    presets: [
      { label: 'Attract (Same Dir)', values: { I1: 12, I2: 12, d: 5 } },
      { label: 'Repel (Opposite)', values: { I1: 12, I2: -12, d: 5 } },
    ],
    theory: {
      equations: [
        'B₁ = μ₀ I₁ / (2π d)',
        'F / L = μ₀ I₁ I₂ / (2π d)',
        'Defines the SI Ampere!',
      ],
      concept: 'Current I₁ creates a circular magnetic field B₁ wrapping around wire 1. Wire 2 experiences a Lorentz force F = I₂L × B₁: parallel currents pull together, anti-parallel currents push apart.',
      tryThis: 'Flip I₂ from +12 A to −12 A and watch both crimson force vectors immediately reverse from inward attraction to outward repulsion.',
    },
    init() {},
    step() {},
    readouts(st) {
      const { I1, I2, d } = st.params;
      const dm = d / 100;
      const fPerM = (2e-7 * Math.abs(I1 * I2)) / dm;
      const attr = I1 * I2 > 0;
      return [
        { label: 'Force / Length', value: `${fmt(fPerM * 1e3, 3)} mN/m`, color: COLORS.force },
        { label: 'B₁ at Wire 2', value: `${fmt((2e-7 * Math.abs(I1) / dm) * 1e6, 1)} μT`, color: '#22d3ee' },
        { label: 'Behavior', value: I1 * I2 === 0 ? 'Zero Force' : attr ? 'ATTRACT' : 'REPEL', color: attr ? '#34d399' : '#fb7185', wide: true },
      ];
    },
    render(ctx, w, h, st) {
      drawLabBg(ctx, w, h, 'navy', 38);
      const { I1, I2, d } = st.params;
      const cx = w * 0.5, cy = h * 0.5;
      const sep = d * 24;
      const x1 = cx - sep / 2, x2 = cx + sep / 2;

      // Concentric B-field rings around both wires
      for (const [wx, I] of [[x1, I1], [x2, I2]]) {
        if (I === 0) continue;
        for (let r = 34; r <= 128; r += 30) {
          ctx.save();
          ctx.strokeStyle = I > 0 ? 'rgba(34,211,238,0.28)' : 'rgba(251,113,133,0.28)';
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.ellipse(wx, cy, r, r * 0.28, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        }
      }

      // Metallic copper wires
      const drawWire = (x, I, lbl) => {
        const wg = ctx.createLinearGradient(x - 14, 0, x + 14, 0);
        wg.addColorStop(0, '#92400e'); wg.addColorStop(0.45, '#fbbf24'); wg.addColorStop(1, '#78350f');
        ctx.fillStyle = wg;
        ctx.fillRect(x - 13, 60, 26, h - 120);
        // Animated electron/current chevrons
        if (I !== 0) {
          const dir = Math.sign(I);
          const off = (st.t * dir * Math.abs(I) * 6) % 44;
          ctx.strokeStyle = '#fef9c3'; ctx.lineWidth = 2.4;
          for (let yy = 80; yy < h - 80; yy += 44) {
            const y = yy + off;
            if (y < 72 || y > h - 72) continue;
            ctx.beginPath();
            ctx.moveTo(x - 7, y + dir * 6);
            ctx.lineTo(x, y - dir * 5);
            ctx.lineTo(x + 7, y + dir * 6);
            ctx.stroke();
          }
        }
        drawBadge(ctx, x - 44, 24, `${lbl} = ${I} A`, '#fde68a');
      };
      drawWire(x1, I1, 'I₁');
      drawWire(x2, I2, 'I₂');

      // Force arrows
      const fPerM = (2e-7 * Math.abs(I1 * I2)) / (d / 100);
      if (I1 * I2 !== 0) {
        const dir = I1 * I2 > 0 ? 1 : -1;
        const flen = clamp(fPerM * 9e4, 28, 125);
        drawArrow(ctx, x1, cy, x1 + dir * flen, cy, COLORS.force, 3.6, 'F₁₂');
        drawArrow(ctx, x2, cy, x2 - dir * flen, cy, COLORS.force, 3.6, 'F₂₁');
      }
      drawBadge(ctx, cx - 108, h - 42, I1 * I2 > 0 ? '● PARALLEL → ATTRACT' : I1 * I2 < 0 ? '● ANTI-PARALLEL → REPEL' : '● NO FORCE', I1 * I2 > 0 ? '#34d399' : '#fb7185');
    },
  };
}

/* ---------------- 31. Ampère's Law ---------------- */
function ampereLaw() {
  const wires = [
    { x: -1.1, y: 0.2, I: 5 },
    { x: 0.3, y: -0.35, I: -4 },
    { x: 1.4, y: 0.5, I: 6 },
    { x: -0.2, y: 1.15, I: 3 },
  ];
  return {
    hint: 'Drag the center of the glowing Amperian loop or resize R to capture different wires!',
    draggable: true,
    controls: [
      { key: 'R', label: 'Loop Radius (R)', min: 0.5, max: 2.5, step: 0.1, unit: 'm', default: 1.3 },
    ],
    theory: {
      equations: ['∮ B · dl = μ₀ I_enc', 'I_enc = Σ I_inside (signed)', 'B = μ₀ I / (2πr)  (symmetric)'],
      concept: 'Ampère’s Law states the line integral of magnetic field around ANY closed path equals μ₀ times the net signed current passing through that loop. Wires outside contribute zero net circulation!',
      tryThis: 'Move the loop to enclose both the +5 A and −4 A wires—watch I_enc drop to +1 A while the integral ∮B·dl updates identically!',
    },
    init(st) { st.lx = 0; st.ly = 0; st.drag = false; },
    onPointerDown(px, py, w, h, st) { st.drag = true; this._mv(px, py, w, h, st); },
    onPointerMove(px, py, w, h, st) { if (st.drag) this._mv(px, py, w, h, st); },
    onPointerUp(st) { st.drag = false; },
    _mv(px, py, w, h, st) {
      st.lx = clamp((px - w * 0.5) / 110, -2.5, 2.5);
      st.ly = clamp((h * 0.5 - py) / 110, -1.8, 1.8);
    },
    step() {},
    readouts(st) {
      const R = st.params.R;
      let iEnc = 0;
      for (const wr of wires) {
        if (Math.hypot(wr.x - st.lx, wr.y - st.ly) < R) iEnc += wr.I;
      }
      const circ = 4 * Math.PI * 1e-7 * iEnc * 1e6; // μT·m
      return [
        { label: 'Enclosed I_enc', value: `${iEnc >= 0 ? '+' : ''}${iEnc} A`, color: '#facc15' },
        { label: '∮ B·dl = μ₀I_enc', value: `${fmt(circ, 2)} μT·m`, color: '#22d3ee' },
        { label: 'Loop Radius R', value: `${fmt(R, 1)} m`, color: '#cbd5e1' },
        { label: 'Wires Outside', value: `${wires.length - wires.filter((wr) => Math.hypot(wr.x - st.lx, wr.y - st.ly) < R).length}`, color: '#94a3b8' },
      ];
    },
    render(ctx, w, h, st) {
      drawLabBg(ctx, w, h, 'blueprint', 36);
      const cx = w * 0.5, cy = h * 0.5, sc = 110;
      const R = st.params.R;

      // B-field grid vectors
      for (let gx = -3.8; gx <= 3.8; gx += 0.55) {
        for (let gy = -2.4; gy <= 2.4; gy += 0.55) {
          let bx = 0, by = 0;
          for (const wr of wires) {
            const dx = gx - wr.x, dy = gy - wr.y, r2 = dx * dx + dy * dy + 0.04;
            bx += (-wr.I * dy) / r2;
            by += (wr.I * dx) / r2;
          }
          const bm = Math.hypot(bx, by);
          if (bm < 0.05) continue;
          const len = clamp(bm * 4, 6, 22);
          const px = cx + gx * sc, py = cy - gy * sc;
          drawArrow(ctx, px, py, px + (bx / bm) * len, py - (by / bm) * len, 'rgba(34,211,238,0.45)', 1.5, '', 5);
        }
      }

      // Amperian loop
      const lx = cx + st.lx * sc, ly = cy - st.ly * sc;
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.arc(lx, ly, R * sc, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(250,204,21,0.08)';
      ctx.fill();

      // Current wires (⊙ out / ⊗ in)
      for (const wr of wires) {
        const wx = cx + wr.x * sc, wy = cy - wr.y * sc;
        const inside = Math.hypot(wr.x - st.lx, wr.y - st.ly) < R;
        drawSphere3D(ctx, wx, wy, 19, wr.I > 0 ? '#10b981' : '#ef4444', '#fff', '#0f172a', inside ? 0.55 : 0.1);
        ctx.fillStyle = '#fff'; ctx.font = '700 15px "JetBrains Mono", monospace';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(wr.I > 0 ? '⊙' : '⊗', wx, wy);
        ctx.font = '600 10.5px "JetBrains Mono", monospace';
        ctx.fillText(`${wr.I > 0 ? '+' : ''}${wr.I}A`, wx, wy + 29);
      }
      drawBadge(ctx, 20, 18, '⊙ Out of page (+)   |   ⊗ Into page (−)   |   Drag loop center!', '#fde68a');
    },
  };
}

/* ---------------- 32. Faraday's Law of Induction ---------------- */
function faradayLaw() {
  return {
    hint: 'Drag the Bar Magnet quickly into and out of the copper coil to spike induced EMF!',
    draggable: true,
    controls: [
      { key: 'N', label: 'Coil Turns (N)', min: 10, max: 80, step: 5, unit: '', default: 40 },
      { key: 'strength', label: 'Magnet Strength', min: 0.5, max: 2.0, step: 0.1, unit: '×', default: 1.2 },
    ],
    actions: [{ label: 'Auto Oscillate', action: (st) => { st.auto = !st.auto; } }],
    theory: {
      equations: ['Φ_B = ∫ B · dA', 'ε = −N (dΦ_B / dt)', 'Lenz’s Law: opposes change'],
      concept: 'Moving a magnet changes the magnetic flux Φ_B linked with the coil. The induced EMF ε is proportional to the number of turns N AND how fast flux changes (dΦ/dt)—a stationary magnet produces zero current!',
      tryThis: 'Stop moving the magnet inside the coil and watch the galvanometer needle return straight to 0 V. Then whip it out rapidly to reverse polarity!',
    },
    init(st) {
      st.mx = 0.28; st.prevMx = 0.28; st.dragging = false; st.auto = true;
      st.emf = 0; st.fluxHist = []; st.emfHist = [];
    },
    onPointerDown(px, py, w, h, st) {
      if (py > 80 && py < 360) { st.dragging = true; st.auto = false; st.mx = clamp(px / w, 0.1, 0.85); }
    },
    onPointerMove(px, py, w, h, st) {
      if (st.dragging) st.mx = clamp(px / w, 0.1, 0.85);
    },
    onPointerUp(st) { st.dragging = false; },
    step(dt, st) {
      const coilX = 0.56;
      const fluxOf = (mx) => st.params.strength * Math.exp(-Math.pow((mx - coilX) / 0.14, 2));
      const oldFlux = fluxOf(st.mx);
      if (st.auto && !st.dragging) {
        st.mx = 0.42 + Math.sin(st.t * 1.9) * 0.25;
      }
      const newFlux = fluxOf(st.mx);
      const rawEmf = -st.params.N * ((newFlux - oldFlux) / Math.max(dt, 0.008)) * 0.08;
      st.emf = st.emf * 0.72 + rawEmf * 0.28;
      st.flux = newFlux;
      st.fluxHist.push([st.t, newFlux]);
      st.emfHist.push([st.t, st.emf]);
      if (st.fluxHist.length > 220) { st.fluxHist.shift(); st.emfHist.shift(); }
    },
    readouts(st) {
      return [
        { label: 'Flux Φ_B', value: `${fmt(st.flux || 0, 2)} mWb`, color: '#22d3ee' },
        { label: 'Induced EMF ε', value: `${fmt(st.emf || 0, 2)} V`, color: '#facc15' },
        { label: 'Turns N', value: `${st.params.N}`, color: '#f59e0b' },
        { label: 'Mode', value: st.auto ? 'Auto Motion' : 'Manual Drag', color: '#34d399' },
      ];
    },
    render(ctx, w, h, st) {
      drawLabBg(ctx, w, h, 'optics', 36);
      const coilX = w * 0.56, coilY = 200;
      const mx = st.mx * w, my = coilY;
      const intensity = clamp(Math.abs(st.emf) / 8, 0, 1);

      // Flux lines around magnet
      ctx.save();
      for (let k = 1; k <= 3; k++) {
        ctx.strokeStyle = 'rgba(34,211,238,0.3)';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.ellipse(mx, my, 70 + k * 42, 34 + k * 32, 0, 0, Math.PI * 2); ctx.stroke();
      }

      // Back half of copper solenoid coil
      const turns = Math.round(st.params.N / 4);
      const cLen = 155;
      for (let i = 0; i < turns; i++) {
        const tx = coilX - cLen / 2 + (i / Math.max(1, turns - 1)) * cLen;
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 7;
        ctx.beginPath(); ctx.ellipse(tx, coilY, 12, 68, 0, Math.PI / 2, Math.PI * 1.5); ctx.stroke();
      }

      // Glowing Bar Magnet
      const mgW = 116, mgH = 38;
      ctx.fillStyle = '#dc2626';
      roundRectPath(ctx, mx - mgW / 2, my - mgH / 2, mgW / 2, mgH, 5); ctx.fill();
      ctx.fillStyle = '#2563eb';
      roundRectPath(ctx, mx, my - mgH / 2, mgW / 2, mgH, 5); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '700 15px "JetBrains Mono", monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('S', mx - mgW / 4, my);
      ctx.fillText('N', mx + mgW / 4, my);

      // Front half of copper coil + induced glow
      for (let i = 0; i < turns; i++) {
        const tx = coilX - cLen / 2 + (i / Math.max(1, turns - 1)) * cLen;
        ctx.strokeStyle = intensity > 0.1 ? `rgba(251,191,36,${0.7 + intensity * 0.3})` : '#f59e0b';
        ctx.lineWidth = 7;
        ctx.beginPath(); ctx.ellipse(tx, coilY, 12, 68, 0, -Math.PI / 2, Math.PI / 2); ctx.stroke();
      }

      // Connected light bulb glowing with |EMF|
      const bx = coilX + 195, by = 110;
      if (intensity > 0.05) {
        const bg = ctx.createRadialGradient(bx, by, 4, bx, by, 28 + intensity * 56);
        bg.addColorStop(0, `rgba(254,240,138,${intensity})`);
        bg.addColorStop(1, 'rgba(254,240,138,0)');
        ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(bx, by, 28 + intensity * 56, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = intensity > 0.1 ? `rgba(254,240,138,${0.3 + intensity * 0.7})` : 'rgba(148,163,184,0.22)';
      ctx.beginPath(); ctx.arc(bx, by, 22, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2; ctx.stroke();

      // Galvanometer gauge
      drawGauge(ctx, bx, 250, 56, st.emf, -15, 15, 'EMF', 'Volts');

      // Bottom EMF oscilloscope plot
      drawPlot(ctx, 28, 344, w - 56, 192, {
        title: 'Induced EMF ε(t) = −N dΦ/dt  (Yellow)  vs  Flux Φ_B(t)  (Cyan)',
        xLabel: 'Time (s)', yLabel: 'V / mWb',
        xMin: Math.max(0, st.t - 8), xMax: Math.max(8, st.t),
        yMin: -14, yMax: 14,
        series: [
          { data: st.fluxHist.map(([t, f]) => [t, f * 5]), color: '#22d3ee', width: 2.0, dash: [4, 4] },
          { data: st.emfHist, color: '#facc15', width: 2.8 },
        ],
      });
      ctx.restore();
    },
  };
}

/* ---------------- 33. Transformer (Step-Up / Step-Down) ---------------- */
function transformerSim() {
  return {
    hint: 'Compare Primary vs Secondary AC voltages and currents as you adjust coil turns ratio N_s / N_p',
    controls: [
      { key: 'Vp', label: 'Primary V_p (RMS)', min: 20, max: 240, step: 10, unit: 'V', default: 120 },
      { key: 'Np', label: 'Primary Turns (N_p)', min: 10, max: 100, step: 5, unit: '', default: 40 },
      { key: 'Ns', label: 'Secondary Turns (N_s)', min: 10, max: 160, step: 5, unit: '', default: 80 },
      { key: 'loadR', label: 'Load Resistance (R)', min: 10, max: 200, step: 10, unit: 'Ω', default: 60 },
    ],
    presets: [
      { label: 'Step-Up (2×)', values: { Vp: 120, Np: 40, Ns: 80 } },
      { label: 'Step-Down (0.5×)', values: { Vp: 220, Np: 80, Ns: 40 } },
      { label: 'Isolation (1:1)', values: { Vp: 120, Np: 50, Ns: 50 } },
    ],
    theory: {
      equations: [
        'V_s / V_p = N_s / N_p',
        'I_p · V_p = I_s · V_s  (ideal)',
        'Power P = V_s² / R',
      ],
      concept: 'An AC primary current creates an alternating magnetic flux channeled through the laminated iron core into the secondary coil. Increasing N_s/N_p steps voltage UP while stepping current DOWN so power remains conserved.',
      tryThis: 'Switch between Step-Up (2×) and Step-Down (0.5×) and observe how the oscilloscope amplitude flips alongside I_p / I_s.',
    },
    init() {},
    step() {},
    readouts(st) {
      const { Vp, Np, Ns, loadR } = st.params;
      const ratio = Ns / Np;
      const Vs = Vp * ratio;
      const Is = Vs / loadR;
      const Ip = Is * ratio;
      const P = Vs * Is;
      return [
        { label: 'Secondary V_s', value: `${fmt(Vs, 1)} V`, color: '#34d399' },
        { label: 'Turns Ratio N_s/N_p', value: `${fmt(ratio, 2)}`, color: '#facc15' },
        { label: 'Primary I_p / I_s', value: `${fmt(Ip, 2)} / ${fmt(Is, 2)} A`, color: '#38bdf8' },
        { label: 'Power P', value: `${fmt(P, 0)} W`, color: '#fb7185' },
      ];
    },
    render(ctx, w, h, st) {
      drawLabBg(ctx, w, h, 'slate', 36);
      const { Vp, Np, Ns } = st.params;
      const Vs = Vp * (Ns / Np);
      const flux = Math.sin(st.t * 4);

      // Laminated iron core (hollow rectangle)
      const cx = w * 0.5, cy = 175, cw = 300, ch = 190;
      ctx.save();
      ctx.fillStyle = '#475569';
      roundRectPath(ctx, cx - cw / 2, cy - ch / 2, cw, ch, 14); ctx.fill();
      ctx.fillStyle = '#151e30';
      roundRectPath(ctx, cx - cw / 2 + 44, cy - ch / 2 + 40, cw - 88, ch - 80, 6); ctx.fill();

      // Animated magnetic flux pulse inside core
      ctx.strokeStyle = flux > 0 ? `rgba(34,211,238,${0.35 + Math.abs(flux) * 0.6})` : `rgba(251,113,133,${0.35 + Math.abs(flux) * 0.6})`;
      ctx.lineWidth = 5;
      ctx.setLineDash([12, 10]);
      ctx.lineDashOffset = -st.t * 60;
      roundRectPath(ctx, cx - cw / 2 + 22, cy - ch / 2 + 20, cw - 44, ch - 40, 10);
      ctx.stroke();
      ctx.setLineDash([]);

      // Coils helper
      const drawCoil = (x, turns, color) => {
        const n = clamp(Math.round(turns / 8), 3, 16);
        for (let i = 0; i < n; i++) {
          const yy = cy - 58 + (i / (n - 1)) * 116;
          ctx.strokeStyle = color; ctx.lineWidth = 5;
          ctx.beginPath(); ctx.moveTo(x - 28, yy); ctx.lineTo(x + 28, yy + 4); ctx.stroke();
        }
      };
      drawCoil(cx - cw / 2 + 22, Np, '#38bdf8');
      drawCoil(cx + cw / 2 - 22, Ns, '#34d399');

      drawBadge(ctx, cx - cw / 2 - 120, cy - 12, `V_p = ${Vp} V`, '#7dd3fc');
      drawBadge(ctx, cx + cw / 2 + 16, cy - 12, `V_s = ${fmt(Vs, 0)} V`, '#6ee7b7');
      drawBadge(ctx, cx - 80, 44, Ns > Np ? '▲ STEP-UP TRANSFORMER' : Ns < Np ? '▼ STEP-DOWN TRANSFORMER' : '● 1:1 ISOLATION', '#fde047');

      // Oscilloscope comparing V_p & V_s
      const pPts = [], sPts = [];
      const maxV = Math.max(Vp, Vs, 120) * 1.15;
      for (let t = 0; t <= 10; t += 0.1) {
        pPts.push([t, Vp * Math.sin(t * 2 - st.t * 4)]);
        sPts.push([t, Vs * Math.sin(t * 2 - st.t * 4)]);
      }
      drawPlot(ctx, 32, 300, w - 64, 232, {
        title: 'Primary V_p(t) [Blue] vs Secondary V_s(t) [Green] AC Waveforms',
        xLabel: 'Phase / Time', yLabel: 'Voltage (V)',
        xMin: 0, xMax: 10, yMin: -maxV, yMax: maxV,
        series: [
          { data: pPts, color: '#38bdf8', width: 2.3, dash: [5, 4] },
          { data: sPts, color: '#34d399', width: 2.8 },
        ],
      });
      ctx.restore();
    },
  };
}

/* ---------------- 34. AC Circuits (Series LCR + Phasor Diagram) ---------------- */
function acCircuitsLCR() {
  return {
    hint: 'Sweep source frequency f across f₀ to hit resonance (X_L = X_C, φ = 0°, Z = R)!',
    controls: [
      { key: 'f', label: 'Source Freq (f)', min: 20, max: 300, step: 2, unit: 'Hz', default: 100 },
      { key: 'R', label: 'Resistance (R)', min: 10, max: 150, step: 5, unit: 'Ω', default: 40 },
      { key: 'L', label: 'Inductance (L)', min: 20, max: 250, step: 10, unit: 'mH', default: 120 },
      { key: 'C', label: 'Capacitance (C)', min: 5, max: 80, step: 5, unit: 'μF', default: 20 },
    ],
    theory: {
      equations: [
        'X_L = ωL   |   X_C = 1 / (ωC)',
        'Z = √(R² + (X_L − X_C)²)',
        'f₀ = 1 / (2π√(LC))   (Resonance)',
      ],
      concept: 'In a series LCR circuit, inductive reactance X_L rises with frequency while capacitive reactance X_C falls. At the resonant frequency f₀, they cancel perfectly: impedance drops to minimum Z = R, phase angle φ = 0°, and current peaks.',
      tryThis: 'Slide source frequency f until it matches the readout f₀ and watch the blue I(f) dot climb right to the resonance peak!',
    },
    init() {},
    step() {},
    readouts(st) {
      const { f, R, L, C } = st.params;
      const w0 = 2 * Math.PI * f;
      const XL = w0 * (L * 1e-3);
      const XC = 1 / (w0 * (C * 1e-6));
      const Z = Math.hypot(R, XL - XC);
      const phi = rad2deg(Math.atan2(XL - XC, R));
      const f0 = 1 / (2 * Math.PI * Math.sqrt(L * 1e-3 * C * 1e-6));
      return [
        { label: 'Impedance Z', value: `${fmt(Z, 1)} Ω`, color: '#facc15' },
        { label: 'Phase φ', value: `${fmt(phi, 1)}°`, color: '#a78bfa' },
        { label: 'X_L / X_C', value: `${fmt(XL, 0)} / ${fmt(XC, 0)} Ω`, color: '#38bdf8' },
        { label: 'Resonance f₀', value: `${fmt(f0, 1)} Hz`, color: '#34d399' },
      ];
    },
    render(ctx, w, h, st) {
      drawLabBg(ctx, w, h, 'navy', 36);
      const { f, R, L, C } = st.params;
      const w0 = 2 * Math.PI * f;
      const XL = w0 * (L * 1e-3);
      const XC = 1 / (w0 * (C * 1e-6));
      const Z = Math.hypot(R, XL - XC);
      const phi = Math.atan2(XL - XC, R);
      const Ipeak = 120 / Z;

      // Rotating Phasor Diagram
      drawGlassPanel(ctx, 26, 26, 300, 300, 'Rotating Phasor Diagram');
      const cx = 176, cy = 184, sc = 0.72;
      ctx.strokeStyle = 'rgba(148,163,184,0.22)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(cx - 115, cy); ctx.lineTo(cx + 115, cy); ctx.moveTo(cx, cy - 115); ctx.lineTo(cx, cy + 115); ctx.stroke();

      const base = st.t * 2.2;
      const vR = clamp(R * sc, 20, 95);
      const vL = clamp(XL * sc * 0.65, 16, 100);
      const vC = clamp(XC * sc * 0.65, 16, 100);
      drawArrow(ctx, cx, cy, cx + Math.cos(base) * vR, cy - Math.sin(base) * vR, '#34d399', 2.8, 'V_R');
      drawArrow(ctx, cx, cy, cx + Math.cos(base + Math.PI / 2) * vL, cy - Math.sin(base + Math.PI / 2) * vL, '#38bdf8', 2.4, 'V_L');
      drawArrow(ctx, cx, cy, cx + Math.cos(base - Math.PI / 2) * vC, cy - Math.sin(base - Math.PI / 2) * vC, '#fb7185', 2.4, 'V_C');
      const netLen = clamp(Math.hypot(vR, vL - vC), 22, 110);
      drawArrow(ctx, cx, cy, cx + Math.cos(base + phi) * netLen, cy - Math.sin(base + phi) * netLen, '#facc15', 3.2, 'V_net');

      // Resonance curve I(f)
      const resPts = [];
      let maxI = 0.1;
      for (let ff = 20; ff <= 300; ff += 3) {
        const ww = 2 * Math.PI * ff;
        const ii = 120 / Math.hypot(R, ww * L * 1e-3 - 1 / (ww * C * 1e-6));
        if (ii > maxI) maxI = ii;
        resPts.push([ff, ii]);
      }
      drawPlot(ctx, 350, 26, w - 376, 300, {
        title: 'Current Resonance Curve I(f)',
        xLabel: 'Frequency f (Hz)', yLabel: 'I (A)',
        xMin: 20, xMax: 300, yMin: 0, yMax: maxI * 1.15,
        series: [{ data: resPts, color: '#38bdf8', width: 2.8, fillAlpha: 0.16 }],
        markers: [{ x: f, y: Ipeak, color: '#facc15', r: 6, label: 'Now' }],
      });

      // V(t) & I(t) wave comparison
      const vPts = [], iPts = [];
      for (let t = 0; t <= 10; t += 0.1) {
        vPts.push([t, Math.sin(t * 2.2 - st.t * 2.8 + phi)]);
        iPts.push([t, (Ipeak / maxI) * Math.sin(t * 2.2 - st.t * 2.8)]);
      }
      drawPlot(ctx, 26, 348, w - 52, 186, {
        title: `Phase Lag / Lead (φ = ${fmt(rad2deg(phi), 1)}°) — V(t) [Yellow] vs I(t) [Green]`,
        xLabel: 'Phase', yLabel: 'Norm.',
        xMin: 0, xMax: 10, yMin: -1.2, yMax: 1.2,
        series: [
          { data: vPts, color: '#facc15', width: 2.5 },
          { data: iPts, color: '#34d399', width: 2.5 },
        ],
      });
    },
  };
}

/* ---------------- 35. Maxwell's Electromagnetic Waves (3D) ---------------- */
function maxwellEMWave() {
  return {
    hint: 'Drag to orbit the 3D EM wave — E (red-orange), B (cyan), and propagation k are mutually perpendicular!',
    draggable: true,
    controls: [
      { key: 'lambda', label: 'Wavelength (λ)', min: 380, max: 740, step: 10, unit: 'nm', default: 530 },
      { key: 'amp', label: 'Field Amplitude', min: 0.5, max: 1.6, step: 0.1, unit: '', default: 1.15 },
    ],
    theory: {
      equations: [
        '∇ × E = −∂B/∂t   |   ∇ × B = μ₀ε₀ ∂E/∂t',
        'c = 1 / √(μ₀ε₀) = 3 × 10⁸ m/s',
        'S = (1/μ₀) (E × B)   (Poynting Vector)',
      ],
      concept: 'Maxwell unified electricity and magnetism by showing a changing E-field induces a perpendicular changing B-field and vice versa—launching a self-sustaining transverse electromagnetic wave moving at the speed of light c.',
      tryThis: 'Slide Wavelength across 380 nm (violet) to 740 nm (red) to watch the wave color match its physical visible spectrum wavelength!',
    },
    init(st) { st.rotX = 0.36; st.rotY = -0.42; st.drag = false; st.last = { x: 0, y: 0 }; },
    onPointerDown(px, py, w, h, st) { st.drag = true; st.last = { x: px, y: py }; },
    onPointerMove(px, py, w, h, st) {
      if (!st.drag) return;
      st.rotY += (px - st.last.x) * 0.008;
      st.rotX = clamp(st.rotX + (py - st.last.y) * 0.008, -0.5, 1.1);
      st.last = { x: px, y: py };
    },
    onPointerUp(st) { st.drag = false; },
    step() {},
    readouts(st) {
      const lam = st.params.lambda;
      const freqTHz = (3e8 / (lam * 1e-9)) / 1e12;
      const eEV = 1240 / lam;
      return [
        { label: 'Wavelength λ', value: `${lam} nm`, color: `rgb(${wavelengthToRGB(lam).join(',')})` },
        { label: 'Frequency f', value: `${fmt(freqTHz, 0)} THz`, color: '#38bdf8' },
        { label: 'Photon E=hf', value: `${fmt(eEV, 2)} eV`, color: '#facc15' },
        { label: 'Speed c', value: '3.00×10⁸ m/s', color: '#34d399' },
      ];
    },
    render(ctx, w, h, st) {
      drawLabBg(ctx, w, h, 'space', 0);
      const { lambda, amp } = st.params;
      const rgb = wavelengthToRGB(lambda);
      const eCol = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
      const bCol = '#22d3ee';
      const cx = w * 0.5, cy = h * 0.52, sc = 125;
      const k = 2.6 * (530 / lambda);
      const om = 3.2 * (530 / lambda);

      // Propagation axis
      const ax0 = project3D(-2.8, 0, 0, st.rotX, st.rotY, cx, cy, sc);
      const ax1 = project3D(2.9, 0, 0, st.rotX, st.rotY, cx, cy, sc);
      drawArrow(ctx, ax0.x, ax0.y, ax1.x, ax1.y, '#94a3b8', 2, 'k (c)');

      // Orthogonal E & B vectors
      const steps = 42;
      const ePts = [], bPts = [];
      for (let i = 0; i <= steps; i++) {
        const x = -2.6 + (i / steps) * 5.2;
        const val = amp * Math.sin(k * x - om * st.t);
        const p0 = project3D(x, 0, 0, st.rotX, st.rotY, cx, cy, sc);
        const pE = project3D(x, val, 0, st.rotX, st.rotY, cx, cy, sc);
        const pB = project3D(x, 0, val, st.rotX, st.rotY, cx, cy, sc);
        ePts.push(pE); bPts.push(pB);
        if (i % 2 === 0) {
          ctx.strokeStyle = eCol; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(pE.x, pE.y); ctx.stroke();
          ctx.strokeStyle = bCol; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(pB.x, pB.y); ctx.stroke();
        }
      }

      // Envelopes
      ctx.strokeStyle = eCol; ctx.lineWidth = 3.2;
      ctx.beginPath(); ePts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke();
      ctx.strokeStyle = bCol; ctx.lineWidth = 2.8;
      ctx.beginPath(); bPts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke();

      drawBadge(ctx, 24, 20, `E-field (λ=${lambda} nm)`, eCol);
      drawBadge(ctx, 210, 20, 'B-field (⊥ E, ⊥ k)', bCol);
      drawBadge(ctx, 24, h - 46, 'S = E × B / μ₀  (Direction of Energy Flow = +k̂)', '#fde68a');
    },
  };
}
