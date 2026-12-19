/* ==========================================================================
   oscillations.js — SHM, Simple Pendulum, Compound Pendulum, Mass-Spring
   ========================================================================== */

import { clamp, deg2rad, rad2deg, fmt, rk4 } from '../engine/math-utils.js';
import {
  COLORS, drawLabBg, drawSphere3D, drawArrow, drawSpring,
  drawPlot, drawBarChart, drawBadge, roundRectPath,
} from '../engine/ui-helpers.js';

export function createOscillationSim(id) {
  switch (id) {
    case 'shm': return shmPhasor();
    case 'simple-pendulum': return simplePendulum();
    case 'compound-pendulum': return compoundPendulum();
    case 'mass-spring': return massSpringSystem();
    default: return shmPhasor();
  }
}

/* ---------------- 11. Simple Harmonic Motion (Phasor + Curves) ---------------- */
function shmPhasor() {
  return {
    hint: 'Watch the rotating phasor project x(t), v(t), and a(t) in real time',
    controls: [
      { key: 'A', label: 'Amplitude (A)', min: 0.4, max: 2.0, step: 0.1, unit: 'm', default: 1.4 },
      { key: 'omega', label: 'Angular Freq. (ω)', min: 0.5, max: 5.0, step: 0.1, unit: 'rad/s', default: 2.1 },
      { key: 'phi', label: 'Initial Phase (φ)', min: 0, max: 360, step: 15, unit: '°', default: 0 },
    ],
    toggles: [
      { key: 'showX', label: 'Displacement x(t)', color: '#38bdf8', default: true },
      { key: 'showV', label: 'Velocity v(t)', color: COLORS.velocity, default: true },
      { key: 'showA', label: 'Acceleration a(t)', color: COLORS.force, default: true },
    ],
    theory: {
      equations: [
        'x(t) = A cos(ωt + φ)',
        'v(t) = −Aω sin(ωt + φ)',
        'a(t) = −ω² x(t)',
      ],
      concept: 'Simple harmonic motion is the exact projection of uniform circular motion (a rotating phasor) onto a straight axis. Velocity leads displacement by 90°, while acceleration is always 180° opposite to displacement.',
      tryThis: 'Pause at x = 0 (equilibrium) and verify that |v| hits its maximum while acceleration a drops to zero.',
    },
    init(st) { st.hist = []; },
    step(dt, st) {
      const { A, omega, phi } = st.params;
      const th = omega * st.t + deg2rad(phi);
      const x = A * Math.cos(th);
      const v = -A * omega * Math.sin(th);
      const a = -omega * omega * x;
      st.hist.push({ t: st.t, x, v, a });
      if (st.hist.length > 260) st.hist.shift();
    },
    readouts(st) {
      const { A, omega, phi } = st.params;
      const th = omega * st.t + deg2rad(phi);
      const x = A * Math.cos(th);
      const v = -A * omega * Math.sin(th);
      const a = -omega * omega * x;
      return [
        { label: 'x(t)', value: `${fmt(x, 2)} m`, color: '#38bdf8' },
        { label: 'v(t)', value: `${fmt(v, 2)} m/s`, color: COLORS.velocity },
        { label: 'a(t)', value: `${fmt(a, 2)} m/s²`, color: COLORS.force },
        { label: 'Period T', value: `${fmt((2 * Math.PI) / omega, 2)} s`, color: COLORS.gold },
      ];
    },
    render(ctx, w, h, st) {
      drawLabBg(ctx, w, h, 'navy', 38);
      const { A, omega, phi } = st.params;
      const th = omega * st.t + deg2rad(phi);
      const cx = 195;
      const cy = h * 0.48;
      const sc = 72;
      const px = cx + Math.cos(th) * A * sc;
      const py = cy - Math.sin(th) * A * sc;

      // Phasor circle
      ctx.save();
      ctx.strokeStyle = 'rgba(56,189,248,0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, A * sc, 0, Math.PI * 2);
      ctx.stroke();

      // Axes
      ctx.strokeStyle = 'rgba(148,163,184,0.28)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx - A * sc - 26, cy); ctx.lineTo(cx + A * sc + 26, cy);
      ctx.moveTo(cx, cy - A * sc - 26); ctx.lineTo(cx, cy + A * sc + 26);
      ctx.stroke();

      // Projection dashed line to graph
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(56,189,248,0.65)';
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(395, py);
      ctx.stroke();
      ctx.setLineDash([]);

      // Phasor arrow & bob
      drawArrow(ctx, cx, cy, px, py, COLORS.gold, 2.8, 'A');
      drawSphere3D(ctx, px, py, 10, '#38bdf8', '#e0f2fe', '#075985', 0.35);

      // Vertical SHM shadow mass
      const sx = 395;
      ctx.strokeStyle = 'rgba(203,213,225,0.35)';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(sx, cy - 165); ctx.lineTo(sx, cy + 165); ctx.stroke();
      drawSphere3D(ctx, sx, py, 12, '#34d399', '#d1fae5', '#064e3b', 0.3);

      // Time-series plot
      const series = [];
      const tEnd = st.t;
      const tStart = Math.max(0, tEnd - 7);
      if (st.toggles.showX) series.push({ data: st.hist.map((p) => [p.t, Math.sin(omega * p.t + deg2rad(phi)) * A]), color: '#38bdf8', width: 2.5 });
      if (st.toggles.showV) series.push({ data: st.hist.map((p) => [p.t, (p.v / Math.max(omega, 0.5)) * 0.7]), color: COLORS.velocity, width: 2.2 });
      if (st.toggles.showA) series.push({ data: st.hist.map((p) => [p.t, (p.a / Math.max(omega * omega, 0.5)) * 0.55]), color: COLORS.force, width: 2.0, dash: [5, 4] });

      drawPlot(ctx, 415, 42, w - 438, h - 88, {
        title: 'Linked Waveforms — x(t), v(t), a(t)',
        xLabel: 'Time (s)', yLabel: 'Scaled',
        xMin: tStart, xMax: Math.max(7, tEnd),
        yMin: -2.2, yMax: 2.2,
        series,
      });

      drawBadge(ctx, 30, h - 42, `Phase (ωt+φ) = ${fmt(rad2deg(th) % 360, 0)}°`, '#fde047');
      ctx.restore();
    },
  };
}

/* ---------------- 12. Simple Pendulum (Nonlinear + Phase Space) ---------------- */
function simplePendulum() {
  return {
    hint: 'Drag the pendulum bob to any angle (even 160°!) and release',
    draggable: true,
    controls: [
      { key: 'L', label: 'String Length (L)', min: 0.5, max: 3.0, step: 0.1, unit: 'm', default: 1.6 },
      { key: 'g', label: 'Gravity (g)', min: 1.6, max: 20, step: 0.2, unit: 'm/s²', default: 9.8 },
      { key: 'damping', label: 'Air Damping (b)', min: 0, max: 0.4, step: 0.01, unit: '', default: 0 },
      { key: 'theta0', label: 'Release Angle (θ₀)', min: 5, max: 165, step: 5, unit: '°', default: 45 },
    ],
    toggles: [
      { key: 'showPhase', label: 'Phase Portrait (θ vs ω)', color: '#a78bfa', default: true },
      { key: 'showVecs', label: 'Velocity & Gravity', color: COLORS.velocity, default: true },
    ],
    theory: {
      equations: [
        'd²θ/dt² + (b/m)dθ/dt + (g/L) sinθ = 0',
        'T₀ = 2π√(L/g)  (small angle)',
        'T ≈ T₀(1 + θ₀²/16)',
      ],
      concept: 'For small angles (sinθ ≈ θ), the period is independent of amplitude (isochronism). At large release angles the restoring torque is weaker than linear, stretching the true period noticeably longer than T₀.',
      tryThis: 'Drag the bob to 130° and compare the actual nonlinear motion with the small-angle T₀ formula readout.',
    },
    init(st) {
      st.theta = deg2rad(st.params.theta0);
      st.omega = 0;
      st.dragging = false;
      st.phase = [];
    },
    onPointerDown(px, py, w, h, st) {
      if (px < w * 0.56) {
        st.dragging = true;
        st.omega = 0;
        st.phase = [];
        st.theta = Math.atan2(px - w * 0.28, py - 72);
      }
    },
    onPointerMove(px, py, w, h, st) {
      if (!st.dragging) return;
      st.theta = clamp(Math.atan2(px - w * 0.28, py - 72), -2.9, 2.9);
      st.omega = 0;
    },
    onPointerUp(st) { st.dragging = false; },
    step(dt, st) {
      if (st.dragging) return;
      const { L, g, damping } = st.params;
      const sub = 6;
      const hdt = dt / sub;
      for (let i = 0; i < sub; i++) {
        const y = rk4([st.theta, st.omega], hdt, (s) => [
          s[1],
          -(g / L) * Math.sin(s[0]) - damping * s[1],
        ]);
        st.theta = y[0];
        st.omega = y[1];
      }
      st.phase.push([rad2deg(st.theta), st.omega]);
      if (st.phase.length > 350) st.phase.shift();
    },
    readouts(st) {
      const { L, g, theta0 } = st.params;
      const T0 = 2 * Math.PI * Math.sqrt(L / g);
      const t0r = deg2rad(theta0);
      const Texact = T0 * (1 + (t0r * t0r) / 16 + (11 * Math.pow(t0r, 4)) / 3072);
      return [
        { label: 'Angle θ', value: `${fmt(rad2deg(st.theta), 1)}°`, color: '#38bdf8' },
        { label: 'ω = dθ/dt', value: `${fmt(st.omega, 2)} rad/s`, color: COLORS.velocity },
        { label: 'Small-angle T₀', value: `${fmt(T0, 2)} s`, color: '#cbd5e1' },
        { label: 'True Period T', value: `${fmt(Texact, 2)} s`, color: COLORS.gold },
      ];
    },
    render(ctx, w, h, st) {
      drawLabBg(ctx, w, h, 'slate', 36);
      const px0 = w * 0.28;
      const py0 = 72;
      const Lpx = clamp(st.params.L * 118, 90, 345);
      const bx = px0 + Math.sin(st.theta) * Lpx;
      const by = py0 + Math.cos(st.theta) * Lpx;

      // Support beam
      ctx.fillStyle = '#475569';
      roundRectPath(ctx, px0 - 110, py0 - 18, 220, 18, 4);
      ctx.fill();

      // Equilibrium line
      ctx.setLineDash([4, 5]);
      ctx.strokeStyle = 'rgba(148,163,184,0.35)';
      ctx.beginPath(); ctx.moveTo(px0, py0); ctx.lineTo(px0, py0 + Lpx + 25); ctx.stroke();
      ctx.setLineDash([]);

      // Angle arc
      ctx.strokeStyle = 'rgba(250,204,21,0.6)';
      ctx.beginPath();
      ctx.arc(px0, py0, 46, Math.PI / 2 - Math.max(0, st.theta), Math.PI / 2 - Math.min(0, st.theta));
      ctx.stroke();

      // Rod & Bob
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(px0, py0); ctx.lineTo(bx, by); ctx.stroke();
      drawSphere3D(ctx, px0, py0, 7, '#94a3b8', '#fff', '#1e293b');
      drawSphere3D(ctx, bx, by, 22, '#38bdf8', '#e0f2fe', '#075985', 0.3);

      if (st.toggles.showVecs) {
        const vx = Math.cos(st.theta) * st.omega * 28;
        const vy = -Math.sin(st.theta) * st.omega * 28;
        drawArrow(ctx, bx, by, bx + vx, by + vy, COLORS.velocity, 2.5, 'v');
        drawArrow(ctx, bx, by, bx, by + 56, COLORS.force, 2.2, 'mg');
      }

      if (st.toggles.showPhase) {
        drawPlot(ctx, w * 0.54, 34, w * 0.43, 270, {
          title: 'Phase Space Portrait (θ vs ω)',
          xLabel: 'θ (degrees)', yLabel: 'ω',
          xMin: -180, xMax: 180, yMin: -6, yMax: 6,
          series: [{ data: st.phase, color: '#a78bfa', width: 2.2 }],
          markers: [{ x: rad2deg(st.theta), y: st.omega, color: '#facc15', r: 5 }],
        });
      }

      // Live energy bars
      const { L, g } = st.params;
      const pe = g * L * (1 - Math.cos(st.theta));
      const ke = 0.5 * L * L * st.omega * st.omega;
      drawBarChart(ctx, w * 0.54, 326, w * 0.43, 198, 'Energy Split (KE / PE)', [
        { label: 'KE', value: ke, color: COLORS.energyKE },
        { label: 'PE', value: pe, color: COLORS.energyPE },
        { label: 'Total', value: ke + pe, color: '#e2e8f0' },
      ], Math.max(2 * g * L * 0.9, ke + pe, 5));
    },
  };
}

/* ---------------- 13. Compound (Physical) Pendulum ---------------- */
function compoundPendulum() {
  return {
    hint: 'Slide pivot distance l toward K to minimize the oscillation period T',
    controls: [
      { key: 'l', label: 'Pivot to COM (l)', min: 0.08, max: 0.95, step: 0.02, unit: 'm', default: 0.55 },
      { key: 'barLen', label: 'Bar Length (L_bar)', min: 0.8, max: 2.0, step: 0.1, unit: 'm', default: 1.2 },
      { key: 'g', label: 'Gravity (g)', min: 1.6, max: 20, step: 0.2, unit: 'm/s²', default: 9.8 },
    ],
    theory: {
      equations: [
        'K = L_bar / √12  (uniform rod)',
        'L_eq = l + K² / l',
        'T = 2π √((K² + l²) / (g·l))',
      ],
      concept: 'A rigid body pivoted at distance l from its center of mass behaves like a simple pendulum of equivalent length L_eq = l + K²/l. The period hits its absolute minimum when l = K (radius of gyration), and diverges as l → 0.',
      tryThis: 'Move the pivot slider until the glowing yellow dot sits right at the bottom of the T vs l curve (l = K).',
    },
    init(st) { st.theta = deg2rad(28); st.omega = 0; },
    step(dt, st) {
      const { l, barLen, g } = st.params;
      const K2 = (barLen * barLen) / 12;
      const Leq = l + K2 / l;
      const y = rk4([st.theta, st.omega], dt, (s) => [s[1], -(g / Leq) * Math.sin(s[0])]);
      st.theta = y[0]; st.omega = y[1];
    },
    readouts(st) {
      const { l, barLen, g } = st.params;
      const K = barLen / Math.sqrt(12);
      const Leq = l + (K * K) / l;
      const T = 2 * Math.PI * Math.sqrt(Leq / g);
      return [
        { label: 'Radius K', value: `${fmt(K, 3)} m`, color: COLORS.gold },
        { label: 'Equiv. L_eq', value: `${fmt(Leq, 3)} m`, color: '#38bdf8' },
        { label: 'Period T', value: `${fmt(T, 3)} s`, color: COLORS.velocity },
        { label: 'Min T (l=K)', value: `${fmt(2 * Math.PI * Math.sqrt((2 * K) / g), 3)} s`, color: '#a78bfa' },
      ];
    },
    render(ctx, w, h, st) {
      drawLabBg(ctx, w, h, 'slate', 36);
      const { l, barLen, g } = st.params;
      const K = barLen / Math.sqrt(12);
      const Leq = l + (K * K) / l;
      const px = w * 0.27;
      const py = 185;
      const sc = 220;

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(-st.theta);
      const topOff = -barLen * 0.5 + l;
      const bg = ctx.createLinearGradient(-16, 0, 16, 0);
      bg.addColorStop(0, '#64748b');
      bg.addColorStop(0.45, '#e2e8f0');
      bg.addColorStop(1, '#475569');
      roundRectPath(ctx, -16, topOff * sc, 32, barLen * sc, 6);
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.stroke();

      // COM marker
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.arc(0, l * sc, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.fillText('CM', 14, l * sc + 3);

      // Center of oscillation marker (L_eq)
      if (Leq * sc < 330) {
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, Leq * sc, 6, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();

      // Pivot pin
      drawSphere3D(ctx, px, py, 9, '#ef4444', '#fecaca', '#7f1d1d', 0.3);

      // T vs l curve
      const curve = [];
      for (let ll = 0.08; ll <= 1.05; ll += 0.02) {
        const T = 2 * Math.PI * Math.sqrt((K * K + ll * ll) / (g * ll));
        curve.push([ll, clamp(T, 0, 6)]);
      }
      const curT = 2 * Math.PI * Math.sqrt((K * K + l * l) / (g * l));
      drawPlot(ctx, w * 0.5, 42, w * 0.46, h - 92, {
        title: 'Period T vs Pivot Distance l  (Minimum at l = K)',
        xLabel: 'Pivot Distance l (m)', yLabel: 'Period T (s)',
        xMin: 0, xMax: 1.05, yMin: 0.5, yMax: 5.0,
        series: [{ data: curve, color: '#38bdf8', width: 2.6 }],
        markers: [
          { x: l, y: curT, color: '#facc15', r: 6, label: 'Now' },
          { x: K, y: 2 * Math.PI * Math.sqrt((2 * K) / g), color: '#34d399', r: 5, label: 'Min (K)' },
        ],
      });
    },
  };
}

/* ---------------- 14. Mass-Spring (Damped & Driven) ---------------- */
function massSpringSystem() {
  return {
    hint: 'Sweep driving frequency ω_d near natural frequency ω₀ to trigger resonance!',
    controls: [
      { key: 'm', label: 'Mass (m)', min: 0.5, max: 6, step: 0.25, unit: 'kg', default: 2 },
      { key: 'k', label: 'Spring Const (k)', min: 4, max: 40, step: 1, unit: 'N/m', default: 18 },
      { key: 'b', label: 'Damping (b)', min: 0, max: 14, step: 0.2, unit: 'N·s/m', default: 0.8 },
      { key: 'F0', label: 'Drive Amp (F₀)', min: 0, max: 15, step: 1, unit: 'N', default: 0 },
      { key: 'wd', label: 'Drive Freq (ω_d)', min: 0.5, max: 7, step: 0.1, unit: 'rad/s', default: 3.0 },
    ],
    presets: [
      { label: 'Underdamped', values: { b: 0.6, F0: 0 } },
      { label: 'Critical Damping', values: { m: 2, k: 18, b: 12, F0: 0 } },
      { label: 'Resonance Drive!', values: { m: 2, k: 18, b: 1.0, F0: 8, wd: 3.0 } },
    ],
    theory: {
      equations: [
        'mẍ + bẋ + kx = F₀ cos(ω_d t)',
        'ω₀ = √(k / m)  |  b_c = 2√(km)',
        'A(ω_d) = F₀ / √((k−mω_d²)² + b²ω_d²)',
      ],
      concept: 'Damping b dictates how rapidly oscillations decay: underdamped (b < b_c), critically damped (b = b_c, fastest return without overshoot), or overdamped. When driven near ω₀, amplitude spikes sharply—resonance.',
      tryThis: 'Click "Resonance Drive!" and slowly shift ω_d away from ω₀ = 3.0 rad/s to watch the amplitude on the response curve plummet.',
    },
    init(st) {
      st.x = 1.2; st.v = 0; st.hist = [];
    },
    step(dt, st) {
      const { m, k, b, F0, wd } = st.params;
      const sub = 6; const hdt = dt / sub;
      for (let i = 0; i < sub; i++) {
        const y = rk4([st.x, st.v], hdt, (s) => [
          s[1],
          (F0 * Math.cos(wd * st.t) - b * s[1] - k * s[0]) / m,
        ]);
        st.x = y[0]; st.v = y[1];
      }
      st.hist.push([st.t, st.x]);
      if (st.hist.length > 260) st.hist.shift();
    },
    readouts(st) {
      const { m, k, b } = st.params;
      const w0 = Math.sqrt(k / m);
      const bc = 2 * Math.sqrt(k * m);
      const regime = b < bc * 0.96 ? 'Underdamped' : b <= bc * 1.05 ? 'Critical' : 'Overdamped';
      return [
        { label: 'ω₀ = √(k/m)', value: `${fmt(w0, 2)} rad/s`, color: '#38bdf8' },
        { label: 'b_crit', value: `${fmt(bc, 1)}`, color: '#cbd5e1' },
        { label: 'Regime', value: regime, color: regime === 'Critical' ? '#facc15' : '#34d399' },
        { label: 'x(t)', value: `${fmt(st.x, 2)} m`, color: COLORS.energyKE },
      ];
    },
    render(ctx, w, h, st) {
      drawLabBg(ctx, w, h, 'navy', 38);
      const { m, k, b, F0, wd } = st.params;
      const sx = 180;
      const topY = 58;
      const eqY = 278;
      const massY = clamp(eqY + st.x * 78, 125, h - 70);

      // Ceiling support
      ctx.fillStyle = '#475569';
      roundRectPath(ctx, sx - 80, topY - 16, 160, 16, 4);
      ctx.fill();

      // Equilibrium line
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(56,189,248,0.4)';
      ctx.beginPath(); ctx.moveTo(sx - 95, eqY); ctx.lineTo(sx + 95, eqY); ctx.stroke();
      ctx.setLineDash([]);

      drawSpring(ctx, sx, topY, sx, massY - 26, 12, 18);

      // Mass block
      const sz = 46 + m * 4.5;
      const mg = ctx.createLinearGradient(sx - sz / 2, massY - 26, sx + sz / 2, massY + 26);
      mg.addColorStop(0, '#38bdf8');
      mg.addColorStop(1, '#1d4ed8');
      roundRectPath(ctx, sx - sz / 2, massY - 26, sz, 52, 8);
      ctx.fillStyle = mg;
      ctx.fill();
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${fmt(m, 1)} kg`, sx, massY + 4);

      // Displacement waveform
      drawPlot(ctx, 320, 26, w - 344, 236, {
        title: 'Displacement x(t) vs Time',
        xLabel: 'Time (s)', yLabel: 'x (m)',
        xMin: Math.max(0, st.t - 8), xMax: Math.max(8, st.t),
        yMin: -2.2, yMax: 2.2,
        series: [{ data: st.hist, color: COLORS.energyKE, width: 2.4, fillAlpha: 0.12 }],
      });

      // Resonance curve
      const resCurve = [];
      const Fref = Math.max(F0, 6);
      let maxA = 0.5;
      for (let ww = 0.3; ww <= 7; ww += 0.08) {
        const amp = Fref / Math.hypot(k - m * ww * ww, b * ww);
        if (amp > maxA) maxA = amp;
        resCurve.push([ww, amp]);
      }
      const capY = Math.min(maxA * 1.1, 4.5);
      const curAmp = Fref / Math.hypot(k - m * wd * wd, b * wd);
      drawPlot(ctx, 320, 286, w - 344, 238, {
        title: 'Driven Resonance Amplitude A(ω_d)',
        xLabel: 'Driving Frequency ω_d (rad/s)', yLabel: 'Amp (m)',
        xMin: 0.3, xMax: 7, yMin: 0, yMax: capY,
        series: [{ data: resCurve.map(([x, y]) => [x, Math.min(y, capY)]), color: '#a78bfa', width: 2.5, fillAlpha: 0.16 }],
        markers: [{ x: wd, y: Math.min(curAmp, capY), color: '#facc15', r: 5.5, label: 'ω_d' }],
      });
    },
  };
}

