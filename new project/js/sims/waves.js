/* ==========================================================================
   waves.js — Wave Motion, Plane Progressive, Particle vs Wave Vel, Spherical
   ========================================================================== */

import { clamp, deg2rad, fmt } from '../engine/math-utils.js';
import {
  COLORS, drawLabBg, drawSphere3D, drawArrow, drawPlot, drawBadge,
} from '../engine/ui-helpers.js';

export function createWaveSim(id) {
  switch (id) {
    case 'wave-motion': return waveMotion();
    case 'progressive-wave': return progressiveWave();
    case 'particle-wave-vel': return particleVsWaveVel();
    case 'spherical-wave': return sphericalWave();
    default: return waveMotion();
  }
}

/* ---------------- 15. Wave Motion (Transverse & Longitudinal) ---------------- */
function waveMotion() {
  return {
    modes: [
      { id: 'transverse', label: 'Transverse Wave' },
      { id: 'longitudinal', label: 'Longitudinal Wave' },
    ],
    hint: 'Switch between Transverse and Longitudinal modes to compare particle motion',
    controls: [
      { key: 'A', label: 'Amplitude (A)', min: 15, max: 85, step: 2, unit: 'px', default: 54 },
      { key: 'f', label: 'Frequency (f)', min: 0.3, max: 2.8, step: 0.1, unit: 'Hz', default: 1.0 },
      { key: 'lambda', label: 'Wavelength (λ)', min: 1.5, max: 6.0, step: 0.25, unit: 'm', default: 3.2 },
    ],
    toggles: [
      { key: 'showMarkers', label: 'Highlight Tracer Particles', color: '#facc15', default: true },
    ],
    theory: {
      equations: ['v = f · λ', 'k = 2π / λ', 'ω = 2π f'],
      concept: 'In a transverse wave, particles oscillate perpendicular to wave propagation. In a longitudinal wave (like sound), particles oscillate parallel to propagation, creating traveling compressions (high density) and rarefactions (low density).',
      tryThis: 'Double the frequency f and verify wavelength λ stays fixed only if wave speed v doubles — otherwise keep v constant.',
    },
    init() {},
    step() {},
    readouts(st) {
      const { f, lambda } = st.params;
      const v = f * lambda;
      return [
        { label: 'Wave Speed v', value: `${fmt(v, 2)} m/s`, color: COLORS.velocity },
        { label: 'Period T = 1/f', value: `${fmt(1 / f, 2)} s`, color: COLORS.gold },
        { label: 'k = 2π/λ', value: `${fmt((2 * Math.PI) / lambda, 2)} rad/m`, color: COLORS.field },
        { label: 'ω = 2πf', value: `${fmt(2 * Math.PI * f, 2)} rad/s`, color: '#a78bfa' },
      ];
    },
    render(ctx, w, h, st) {
      drawLabBg(ctx, w, h, 'navy', 40);
      const { A, f, lambda } = st.params;
      const k = (2 * Math.PI) / (lambda * 100);
      const omega = 2 * Math.PI * f;
      const cy = h * 0.5;

      if (st.mode === 'longitudinal') {
        const cols = 38;
        const rows = 9;
        const left = 56, right = w - 56;
        const dx = (right - left) / (cols - 1);
        const amp = A * 0.42;

        // Pressure heatmap bands
        for (let x = left; x < right; x += 6) {
          const density = Math.cos(k * (x - left) - omega * st.t);
          ctx.fillStyle = density > 0
            ? `rgba(56,189,248,${density * 0.24})`
            : `rgba(244,63,94,${-density * 0.14})`;
          ctx.fillRect(x, cy - 135, 6, 270);
        }

        for (let r = 0; r < rows; r++) {
          const by = cy - 104 + r * 26;
          for (let c = 0; c < cols; c++) {
            const bx0 = left + c * dx;
            const shift = amp * Math.sin(k * (bx0 - left) - omega * st.t);
            const isTracer = st.toggles.showMarkers && r === 4 && (c === 12 || c === 25);
            drawSphere3D(ctx, bx0 + shift, by, isTracer ? 7 : 4.2,
              isTracer ? '#facc15' : '#38bdf8', '#fff', '#0c4a6e', isTracer ? 0.5 : 0);
          }
        }
        drawBadge(ctx, 46, 36, 'Compression (High Pressure)', '#7dd3fc');
        drawBadge(ctx, 270, 36, 'Rarefaction (Low Pressure)', '#fda4af');
      } else {
        // Transverse wave
        ctx.strokeStyle = 'rgba(148,163,184,0.28)';
        ctx.setLineDash([5, 5]);
        ctx.beginPath(); ctx.moveTo(42, cy); ctx.lineTo(w - 42, cy); ctx.stroke();
        ctx.setLineDash([]);

        // Shaded area fill under wave
        ctx.beginPath();
        ctx.moveTo(46, cy);
        for (let x = 46; x <= w - 46; x += 4) {
          ctx.lineTo(x, cy - A * Math.sin(k * (x - 46) - omega * st.t));
        }
        ctx.lineTo(w - 46, cy);
        ctx.closePath();
        const wg = ctx.createLinearGradient(0, cy - A, 0, cy + A);
        wg.addColorStop(0, 'rgba(56,189,248,0.28)');
        wg.addColorStop(0.5, 'rgba(56,189,248,0.03)');
        wg.addColorStop(1, 'rgba(139,92,246,0.25)');
        ctx.fillStyle = wg;
        ctx.fill();

        // Main rope curve
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let x = 46; x <= w - 46; x += 3) {
          const y = cy - A * Math.sin(k * (x - 46) - omega * st.t);
          if (x === 46) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Beads
        for (let i = 0; i <= 34; i++) {
          const x = 46 + (i / 34) * (w - 92);
          const y = cy - A * Math.sin(k * (x - 46) - omega * st.t);
          const isT = st.toggles.showMarkers && (i === 10 || i === 22);
          drawSphere3D(ctx, x, y, isT ? 9 : 4.8, isT ? '#facc15' : '#e0f2fe', '#fff', '#075985', isT ? 0.45 : 0);
        }

        // Wavelength bracket
        const lamPx = lambda * 100;
        if (lamPx < w - 120) {
          const bx1 = 110;
          const by = cy - A - 38;
          drawArrow(ctx, bx1, by, bx1 + lamPx, by, '#a78bfa', 2, `λ = ${fmt(lambda, 2)} m`);
          drawArrow(ctx, bx1 + lamPx, by, bx1, by, '#a78bfa', 2, '');
        }
      }

      drawArrow(ctx, w * 0.35, h - 54, w * 0.65, h - 54, COLORS.velocity, 3, `Wave Propagation  v = ${fmt(f * lambda, 2)} m/s`);
    },
  };
}

/* ---------------- 16. Plane Progressive Wave ---------------- */
function progressiveWave() {
  return {
    hint: 'Compare spatial snapshot y(x) against single-point history y(t)',
    controls: [
      { key: 'A', label: 'Amplitude (A)', min: 0.3, max: 2.0, step: 0.1, unit: 'm', default: 1.2 },
      { key: 'k', label: 'Wavenumber (k)', min: 0.4, max: 3.0, step: 0.1, unit: 'rad/m', default: 1.2 },
      { key: 'omega', label: 'Ang. Freq (ω)', min: 0.5, max: 6.0, step: 0.1, unit: 'rad/s', default: 2.4 },
      { key: 'phi', label: 'Initial Phase (φ)', min: 0, max: 360, step: 15, unit: '°', default: 0 },
      { key: 'dir', label: 'Direction (+1 / −1)', min: -1, max: 1, step: 2, unit: '', default: 1 },
    ],
    theory: {
      equations: [
        'y(x,t) = A sin(kx ∓ ωt + φ)',
        'v_phase = ω / k',
        'λ = 2π / k  |  T = 2π / ω',
      ],
      concept: 'A plane progressive wave transports energy uniformly along the +x axis (kx − ωt) or −x axis (kx + ωt). The top graph freezes time to show y vs x; the bottom graph fixes x = 2 m to plot its history y vs t.',
      tryThis: 'Flip Direction from +1 to −1 to watch the crest reverse direction immediately from right-moving to left-moving.',
    },
    init(st) { st.hist = []; },
    step(dt, st) {
      const { A, k, omega, phi, dir } = st.params;
      const yProbe = A * Math.sin(k * 2.0 - dir * omega * st.t + deg2rad(phi));
      st.hist.push([st.t, yProbe]);
      if (st.hist.length > 260) st.hist.shift();
    },
    readouts(st) {
      const { k, omega, dir } = st.params;
      return [
        { label: 'v_phase = ω/k', value: `${fmt(omega / k, 2)} m/s`, color: COLORS.velocity },
        { label: 'λ = 2π/k', value: `${fmt((2 * Math.PI) / k, 2)} m`, color: '#38bdf8' },
        { label: 'Period T', value: `${fmt((2 * Math.PI) / omega, 2)} s`, color: COLORS.gold },
        { label: 'Propagation', value: dir > 0 ? '+x (Right)' : '−x (Left)', color: '#a78bfa' },
      ];
    },
    render(ctx, w, h, st) {
      drawLabBg(ctx, w, h, 'optics', 36);
      const { A, k, omega, phi, dir } = st.params;
      const snap = [];
      for (let x = 0; x <= 14; x += 0.08) {
        snap.push([x, A * Math.sin(k * x - dir * omega * st.t + deg2rad(phi))]);
      }
      const yp = A * Math.sin(k * 2 - dir * omega * st.t + deg2rad(phi));
      drawPlot(ctx, 26, 26, w - 52, 240, {
        title: `Snapshot Graph y(x, t=${fmt(st.t, 1)}s) — Wave Equation: y = ${fmt(A, 1)} sin(${fmt(k, 1)}x ${dir > 0 ? '−' : '+'} ${fmt(omega, 1)}t)`,
        xLabel: 'Position x (m)', yLabel: 'y (m)',
        xMin: 0, xMax: 14, yMin: -2.2, yMax: 2.2,
        series: [{ data: snap, color: '#38bdf8', width: 2.8, fillAlpha: 0.14 }],
        markers: [{ x: 2, y: yp, color: '#facc15', r: 6, label: 'Probe (x=2m)' }],
      });

      drawPlot(ctx, 26, 290, w - 52, 240, {
        title: 'History Graph y(x = 2 m, t) — Local Particle Oscillation',
        xLabel: 'Time t (s)', yLabel: 'y (m)',
        xMin: Math.max(0, st.t - 8), xMax: Math.max(8, st.t),
        yMin: -2.2, yMax: 2.2,
        series: [{ data: st.hist, color: '#facc15', width: 2.5, fillAlpha: 0.14 }],
      });
    },
  };
}

/* ---------------- 17. Particle Velocity vs Wave Velocity ---------------- */
function particleVsWaveVel() {
  return {
    hint: 'Particle speed v_p peaks right at the zero crossing—zero at every crest & trough!',
    controls: [
      { key: 'A', label: 'Amplitude (A)', min: 25, max: 110, step: 5, unit: 'px', default: 76 },
      { key: 'lambda', label: 'Wavelength (λ)', min: 180, max: 440, step: 10, unit: 'px', default: 300 },
      { key: 'f', label: 'Frequency (f)', min: 0.25, max: 2.0, step: 0.05, unit: 'Hz', default: 0.75 },
    ],
    theory: {
      equations: [
        'v_w = f λ = ω / k  (constant)',
        'v_p = ∂y/∂t = Aω cos(kx − ωt)',
        'v_p = −v_w · (∂y / ∂x)',
      ],
      concept: 'The wave profile moves steadily horizontally at v_w = ω/k. Meanwhile, every medium particle only bobs vertically with v_p proportional to the negative local slope of the wave.',
      tryThis: 'Pause when the yellow tracer particle passes y = 0 with negative slope — notice the green v_p arrow shoots upward at maximum speed!',
    },
    init() {},
    step() {},
    readouts(st) {
      const { A, lambda, f } = st.params;
      const k = (2 * Math.PI) / lambda;
      const w0 = 2 * Math.PI * f;
      const ph = k * 340 - w0 * st.t;
      const vp = -A * w0 * Math.cos(ph) / 100;
      const vw = (lambda * f) / 100;
      const slope = A * k * Math.cos(ph);
      return [
        { label: 'Wave vel v_w', value: `${fmt(vw, 2)} m/s`, color: '#38bdf8' },
        { label: 'Particle vel v_p', value: `${fmt(vp, 2)} m/s`, color: COLORS.velocity },
        { label: 'Slope ∂y/∂x', value: `${fmt(slope, 2)}`, color: COLORS.gold },
        { label: 'Ratio v_p/v_w', value: `${fmt(vp / vw, 2)}`, color: '#a78bfa' },
      ];
    },
    render(ctx, w, h, st) {
      drawLabBg(ctx, w, h, 'navy', 40);
      const { A, lambda, f } = st.params;
      const k = (2 * Math.PI) / lambda;
      const omega = 2 * Math.PI * f;
      const cy = h * 0.48;

      ctx.strokeStyle = 'rgba(148,163,184,0.28)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(40, cy); ctx.lineTo(w - 40, cy); ctx.stroke();
      ctx.setLineDash([]);

      // Wave curve
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      for (let x = 40; x <= w - 40; x += 3) {
        const y = cy - A * Math.sin(k * x - omega * st.t);
        if (x === 40) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Highlighted crest moving right (wave velocity)
      const vw = lambda * f;
      const crestX = 80 + (((omega * st.t + Math.PI / 2) / k) % (w - 160));
      drawSphere3D(ctx, crestX, cy - A, 8, '#38bdf8', '#e0f2fe', '#075985', 0.45);
      drawArrow(ctx, crestX, cy - A - 18, crestX + 75, cy - A - 18, '#38bdf8', 2.8, `v_w = ${fmt(vw / 100, 2)}`);

      // Tracer particle at fixed x = 380
      const tx = 380;
      const ph = k * tx - omega * st.t;
      const ty = cy - A * Math.sin(ph);
      const vp = -A * omega * Math.cos(ph); // screen dy/dt inverted -> upward negative
      const slope = A * k * Math.cos(ph);

      // Vertical guide track
      ctx.strokeStyle = 'rgba(250,204,21,0.32)';
      ctx.setLineDash([3, 4]);
      ctx.beginPath(); ctx.moveTo(tx, cy - A - 32); ctx.lineTo(tx, cy + A + 32); ctx.stroke();
      ctx.setLineDash([]);

      // Tangent slope line
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tx - 65, ty + slope * 65);
      ctx.lineTo(tx + 65, ty - slope * 65);
      ctx.stroke();

      drawSphere3D(ctx, tx, ty, 13, '#facc15', '#fef9c3', '#713f12', 0.45);
      drawArrow(ctx, tx, ty, tx, ty + clamp(-vp * 0.25, -110, 110), COLORS.velocity, 3.2, `v_p = ${fmt(vp / 100, 2)}`);

      drawBadge(ctx, 28, h - 46, 'Note: Yellow line is tangent slope ∂y/∂x  |  v_p = −v_w · (∂y/∂x)', '#fde68a');
    },
  };
}

/* ---------------- 18. Spherical Wave ---------------- */
function sphericalWave() {
  return {
    hint: 'Drag the glowing Intensity Probe closer or farther to verify I ∝ 1/r²',
    draggable: true,
    controls: [
      { key: 'power', label: 'Source Power (P)', min: 10, max: 200, step: 5, unit: 'W', default: 100 },
      { key: 'freq', label: 'Frequency (f)', min: 0.4, max: 2.4, step: 0.1, unit: 'Hz', default: 1.0 },
    ],
    theory: {
      equations: [
        'y(r,t) = (A / r) · sin(kr − ωt)',
        'I = P / (4π r²)',
        'Amplitude ∝ 1 / r  |  Intensity ∝ 1 / r²',
      ],
      concept: 'A point source radiates energy equally across expanding spherical shells of surface area 4πr². Consequently, wave intensity falls off as the inverse square of distance r, while displacement amplitude drops as 1/r.',
      tryThis: 'Double the probe distance r and verify that measured Intensity drops to one-fourth (25%) of its previous value.',
    },
    init(st) { st.probe = { x: 0.62, y: 0.42 }; st.dragging = false; },
    onPointerDown(px, py, w, h, st) {
      if (Math.hypot(px - st.probe.x * w, py - st.probe.y * h) < 28) st.dragging = true;
    },
    onPointerMove(px, py, w, h, st) {
      if (!st.dragging) return;
      st.probe.x = clamp(px / w, 0.2, 0.68);
      st.probe.y = clamp(py / h, 0.12, 0.88);
    },
    onPointerUp(st) { st.dragging = false; },
    step() {},
    readouts(st) {
      const rPx = Math.hypot((st.probe.x - 0.34) * 900, (st.probe.y - 0.5) * 560);
      const r = Math.max(0.5, rPx / 50);
      const I = st.params.power / (4 * Math.PI * r * r);
      return [
        { label: 'Distance r', value: `${fmt(r, 2)} m`, color: '#38bdf8' },
        { label: 'Intensity I', value: `${fmt(I, 2)} W/m²`, color: COLORS.energyKE },
        { label: 'Rel. Amp 1/r', value: `${fmt(1 / r, 2)}`, color: '#facc15' },
        { label: 'Shell Area 4πr²', value: `${fmt(4 * Math.PI * r * r, 1)} m²`, color: '#a78bfa' },
      ];
    },
    render(ctx, w, h, st) {
      drawLabBg(ctx, w, h, 'space', 0);
      const cx = w * 0.34;
      const cy = h * 0.5;
      const { power, freq } = st.params;
      const speed = 105;
      const period = 1 / freq;

      // Concentric expanding spherical shells
      const maxR = 390;
      const count = 11;
      for (let i = 0; i < count; i++) {
        const phase = ((st.t * speed + i * (speed * period * 0.65)) % maxR);
        const a = clamp(1 - phase / maxR, 0, 1);
        const g = ctx.createRadialGradient(cx, cy, Math.max(1, phase - 16), cx, cy, phase + 6);
        g.addColorStop(0, 'rgba(56,189,248,0)');
        g.addColorStop(0.6, `rgba(56,189,248,${a * 0.42})`);
        g.addColorStop(1, 'rgba(167,139,250,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, phase + 6, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = `rgba(125,211,252,${a * 0.72})`;
        ctx.lineWidth = 1.6 + a * 1.4;
        ctx.beginPath();
        ctx.arc(cx, cy, phase, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Point source glow
      drawSphere3D(ctx, cx, cy, 14, '#facc15', '#fff', '#b45309', 0.65);

      // Movable Intensity Probe
      const px = st.probe.x * w;
      const py = st.probe.y * h;
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(px, py); ctx.stroke();
      ctx.setLineDash([]);
      drawSphere3D(ctx, px, py, 10, '#34d399', '#d1fae5', '#064e3b', 0.45);
      ctx.fillStyle = '#a7f3d0';
      ctx.font = '700 10.5px "JetBrains Mono", monospace';
      ctx.fillText('PROBE', px - 18, py - 16);

      // Inverse-square curve
      const rProbe = Math.max(0.5, Math.hypot(px - cx, py - cy) / 50);
      const curve = [];
      for (let rr = 0.6; rr <= 6.5; rr += 0.1) {
        curve.push([rr, Math.min(power / (4 * Math.PI * rr * rr), 30)]);
      }
      drawPlot(ctx, w * 0.67, 42, w * 0.30, h - 86, {
        title: 'Inverse-Square Law I(r)',
        xLabel: 'Distance r (m)', yLabel: 'I (W/m²)',
        xMin: 0.5, xMax: 6.5, yMin: 0, yMax: 25,
        series: [{ data: curve, color: '#38bdf8', width: 2.6, fillAlpha: 0.16 }],
        markers: [{ x: rProbe, y: Math.min(power / (4 * Math.PI * rProbe * rProbe), 25), color: '#34d399', r: 6, label: 'Probe' }],
      });
    },
  };
}

