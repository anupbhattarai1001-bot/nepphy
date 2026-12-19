/* ==========================================================================
   quantum-stat.js — Quantum Physics Lab (3 modes) & Statistical Physics Lab
   ========================================================================== */

import { clamp, fmt, wavelengthToRGB, mulberry32 } from '../engine/math-utils.js';
import {
  COLORS, drawLabBg, drawStarfield, drawSphere3D, drawArrow,
  drawPlot, drawBadge, roundRectPath,
} from '../engine/ui-helpers.js';

export function createQuantumStatSim(id) {
  if (id === 'quantum-lab') return quantumLab();
  return statisticalPhysicsLab();
}

/* ---------------- 36. Quantum Physics Lab (Photoelectric / 1D Box / Double Slit) ---------------- */
function quantumLab() {
  return {
    modes: [
      { id: 'photoelectric', label: 'Photoelectric Effect' },
      { id: 'box', label: '1D Particle in a Box' },
      { id: 'doubleslit', label: 'Double-Slit Interference' },
    ],
    hint: 'Switch between Photoelectric Effect, 1D Infinite Well ψₙ, and Double-Slit Interference!',
    controls: [
      { key: 'lambda', label: 'Wavelength (λ)', min: 220, max: 700, step: 10, unit: 'nm', default: 420 },
      { key: 'workFn', label: 'Work Function (φ)', min: 1.8, max: 4.8, step: 0.1, unit: 'eV', default: 2.3 },
      { key: 'n', label: 'Quantum Level (n)', min: 1, max: 6, step: 1, unit: '', default: 2 },
      { key: 'slitSep', label: 'Slit Separation (d)', min: 1, max: 5, step: 0.2, unit: 'μm', default: 2.4 },
    ],
    theory: {
      equations: [
        'K_max = hf − φ   (Einstein Photoelectric)',
        'ψ_n(x) = √(2/L) sin(nπx/L),   E_n ∝ n²',
        'I(θ) ∝ cos²(π d sinθ / λ)',
      ],
      concept: 'Quantum mechanics reveals wave–particle duality: light ejects electrons in discrete photons (E = hf), confined particles exhibit standing wave probability densities |ψₙ|² with quantized energy Eₙ ∝ n², and coherent waves interfere cleanly through a double slit.',
      tryThis: 'In Photoelectric mode, raise λ past hc/φ (~539 nm for Na) and watch electron emission halt instantly regardless of intensity!',
    },
    init(st) {
      st.photons = [];
      st.electrons = [];
      st.spawnT = 0;
    },
    step(dt, st) {
      if ((st.mode || 'photoelectric') === 'photoelectric') {
        const { lambda, workFn } = st.params;
        const E = 1240 / lambda;
        const Kmax = E - workFn;
        st.spawnT += dt;
        if (st.spawnT > 0.16) {
          st.spawnT = 0;
          st.photons.push({ x: 95, y: 120 + Math.random() * 240, vx: 260, vy: 28 });
        }
        for (const p of st.photons) { p.x += p.vx * dt; p.y += p.vy * dt; }
        st.photons = st.photons.filter((p) => {
          if (p.x >= 260) {
            if (Kmax > 0) {
              const spd = 80 + Math.sqrt(Kmax) * 110;
              st.electrons.push({ x: 266, y: p.y, vx: spd, vy: (Math.random() - 0.5) * 40 });
            }
            return false;
          }
          return true;
        });
        for (const e of st.electrons) { e.x += e.vx * dt; e.y += e.vy * dt; }
        st.electrons = st.electrons.filter((e) => e.x < 710);
      }
    },
    readouts(st) {
      const m = st.mode || 'photoelectric';
      const { lambda, workFn, n } = st.params;
      if (m === 'photoelectric') {
        const E = 1240 / lambda;
        const K = Math.max(0, E - workFn);
        return [
          { label: 'Photon E = hc/λ', value: `${fmt(E, 2)} eV`, color: '#facc15' },
          { label: 'Work Fn φ', value: `${fmt(workFn, 1)} eV`, color: '#94a3b8' },
          { label: 'Max KE', value: `${fmt(K, 2)} eV`, color: K > 0 ? '#34d399' : '#fb7185' },
          { label: 'Threshold λ₀', value: `${fmt(1240 / workFn, 0)} nm`, color: '#38bdf8' },
        ];
      }
      if (m === 'box') {
        return [
          { label: 'State n', value: `n = ${n}`, color: '#38bdf8' },
          { label: 'Energy E_n/E₁', value: `${n * n} E₁`, color: '#facc15' },
          { label: 'Interior Nodes', value: `${n - 1}`, color: '#a78bfa' },
          { label: '∫|ψ|²dx', value: '1.00 (Normalized)', color: '#34d399' },
        ];
      }
      return [
        { label: 'Wavelength λ', value: `${lambda} nm`, color: '#38bdf8' },
        { label: 'Slit Sep. d', value: `${fmt(st.params.slitSep, 1)} μm`, color: '#facc15' },
        { label: 'Fringe Spacing', value: `${fmt((lambda / 1000) / st.params.slitSep * 10, 2)} cm`, color: '#34d399' },
      ];
    },
    render(ctx, w, h, st) {
      drawLabBg(ctx, w, h, 'space', 0);
      const m = st.mode || 'photoelectric';
      const { lambda, workFn, n, slitSep } = st.params;
      const rgb = wavelengthToRGB(lambda);
      const lCol = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;

      if (m === 'photoelectric') {
        drawStarfield(ctx, w, h, 40, 12);
        // Metal emitter & collector plates
        const em = ctx.createLinearGradient(240, 0, 268, 0);
        em.addColorStop(0, '#475569'); em.addColorStop(1, '#cbd5e1');
        ctx.fillStyle = em; ctx.fillRect(240, 90, 26, 330);
        ctx.fillStyle = '#334155'; ctx.fillRect(700, 90, 22, 330);

        // Photons
        for (const p of st.photons) {
          ctx.strokeStyle = lCol; ctx.lineWidth = 2.6;
          ctx.beginPath();
          for (let i = 0; i < 16; i++) {
            const xx = p.x - i * 2.2;
            const yy = p.y + Math.sin(i * 1.1) * 5;
            if (i === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
          }
          ctx.stroke();
        }
        // Emitted photoelectrons
        for (const e of st.electrons) {
          drawSphere3D(ctx, e.x, e.y, 6, '#38bdf8', '#e0f2fe', '#075985', 0.45);
        }
        const K = 1240 / lambda - workFn;
        drawBadge(ctx, 28, 22, `Photons: E = ${fmt(1240 / lambda, 2)} eV  (λ = ${lambda} nm)`, lCol);
        drawBadge(ctx, 28, 54, K > 0 ? `● ELECTRONS EMITTED  (K_max = ${fmt(K, 2)} eV)` : '● BELOW THRESHOLD — NO EMISSION', K > 0 ? '#34d399' : '#fb7185');
      } else if (m === 'box') {
        const psi = [], prob = [];
        const osc = Math.cos(n * n * st.t * 0.45);
        for (let x = 0; x <= 1; x += 0.01) {
          const v = Math.sqrt(2) * Math.sin(n * Math.PI * x);
          psi.push([x, v * osc]);
          prob.push([x, v * v]);
        }
        drawPlot(ctx, 34, 30, w - 68, 232, {
          title: `Wavefunction ψ_${n}(x) = √(2/L) sin(${n}πx/L)  ·  cos(ω_${n}t)`,
          xLabel: 'Position x / L', yLabel: 'ψ(x)',
          xMin: 0, xMax: 1, yMin: -1.7, yMax: 1.7,
          series: [{ data: psi, color: '#38bdf8', width: 3.0 }],
        });
        drawPlot(ctx, 34, 288, w - 68, 232, {
          title: `Probability Density |ψ_${n}(x)|²  (Stationary State — ${n - 1} Interior Nodes)`,
          xLabel: 'Position x / L', yLabel: '|ψ|²',
          xMin: 0, xMax: 1, yMin: 0, yMax: 2.3,
          series: [{ data: prob, color: '#a78bfa', width: 3.0, fillAlpha: 0.25 }],
        });
      } else {
        // Double slit interference
        const bx = 220, sx = 720, cy = h * 0.5;
        const dPx = slitSep * 20;
        // Barrier with 2 slits
        ctx.fillStyle = '#334155';
        ctx.fillRect(bx - 10, 40, 20, cy - dPx / 2 - 50);
        ctx.fillRect(bx - 10, cy - dPx / 2 + 10, 20, dPx - 20);
        ctx.fillRect(bx - 10, cy + dPx / 2 + 10, 20, h - (cy + dPx / 2 + 50));

        // Expanding ripples from both slits
        const k = (2 * Math.PI) / (lambda / 18);
        for (let r = 10; r < 520; r += 26) {
          const rad = (r + st.t * 48) % 520;
          const a = clamp(1 - rad / 520, 0, 1) * 0.45;
          ctx.strokeStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a})`;
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(bx, cy - dPx / 2, rad, -Math.PI / 2, Math.PI / 2); ctx.stroke();
          ctx.beginPath(); ctx.arc(bx, cy + dPx / 2, rad, -Math.PI / 2, Math.PI / 2); ctx.stroke();
        }

        // Interference screen intensity pattern
        for (let y = 50; y < h - 50; y += 3) {
          const dy = y - cy;
          const theta = Math.atan2(dy, sx - bx);
          const phase = (Math.PI * slitSep * 1000 * Math.sin(theta)) / lambda;
          const I = Math.pow(Math.cos(phase), 2) * Math.exp(-Math.pow(dy / 230, 2));
          ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${I})`;
          ctx.fillRect(sx, y, 28, 3);
          ctx.fillStyle = 'rgba(255,255,255,0.6)';
          ctx.fillRect(sx + 34, y, I * 95, 2.5);
        }
        drawBadge(ctx, 24, 20, `Interference Pattern  d = ${fmt(slitSep, 1)} μm  |  λ = ${lambda} nm`, lCol);
      }
    },
  };
}

/* ---------------- 37. Statistical Physics Lab (Maxwell-Boltzmann & FD/BE/MB) ---------------- */
function statisticalPhysicsLab() {
  return {
    modes: [
      { id: 'mb', label: 'Maxwell–Boltzmann Gas' },
      { id: 'quantum-stats', label: 'MB vs FD vs BE Curves' },
    ],
    hint: 'Compare classical gas speed distribution against Fermi–Dirac (fermions) & Bose–Einstein (bosons)!',
    controls: [
      { key: 'T', label: 'Temperature (T)', min: 150, max: 1200, step: 25, unit: 'K', default: 420 },
      { key: 'mu', label: 'Chemical Pot. (μ)', min: -2.0, max: 4.0, step: 0.2, unit: 'eV', default: 2.0 },
    ],
    theory: {
      equations: [
        'f_MB(v) ∝ v² exp(−mv² / 2kT)',
        'f_FD(E) = 1 / (e^{(E−μ)/kT} + 1)',
        'f_BE(E) = 1 / (e^{(E−μ)/kT} − 1)',
      ],
      concept: 'Maxwell–Boltzmann describes classical distinguishable gas atoms. At quantum scales, identical fermions obey Pauli exclusion (Fermi–Dirac, f ≤ 1), while bosons bunch into the lowest energy states (Bose–Einstein condensation).',
      tryThis: 'Switch to "MB vs FD vs BE Curves" and lower Temperature T to watch Fermi–Dirac sharpen into a crisp step right at the Fermi energy μ!',
    },
    init(st) {
      const rng = mulberry32(999);
      st.atoms = [];
      for (let i = 0; i < 65; i++) {
        const ang = rng() * Math.PI * 2;
        const spd = 0.4 + rng() * 1.6;
        st.atoms.push({ x: rng(), y: rng(), vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd });
      }
    },
    step(dt, st) {
      const s = Math.sqrt(st.params.T / 350);
      for (const a of st.atoms) {
        a.x += a.vx * dt * 0.48 * s;
        a.y += a.vy * dt * 0.48 * s;
        if (a.x < 0.03) { a.x = 0.03; a.vx = Math.abs(a.vx); }
        if (a.x > 0.97) { a.x = 0.97; a.vx = -Math.abs(a.vx); }
        if (a.y < 0.03) { a.y = 0.03; a.vy = Math.abs(a.vy); }
        if (a.y > 0.97) { a.y = 0.97; a.vy = -Math.abs(a.vy); }
      }
    },
    readouts(st) {
      const T = st.params.T;
      const vmp = Math.sqrt(2 * 8.314 * T / 0.028); // N2 gas approx
      const vrms = Math.sqrt(3 * 8.314 * T / 0.028);
      return [
        { label: 'v_mp (Peak)', value: `${fmt(vmp, 0)} m/s`, color: '#38bdf8' },
        { label: 'v_rms', value: `${fmt(vrms, 0)} m/s`, color: '#facc15' },
        { label: 'Avg KE = 3kT/2', value: `${fmt(1.5 * 8.617e-5 * T * 1000, 1)} meV`, color: '#34d399' },
        { label: 'Temp T', value: `${T} K`, color: '#f97316' },
      ];
    },
    render(ctx, w, h, st) {
      drawLabBg(ctx, w, h, 'optics', 36);
      const { T, mu } = st.params;
      if ((st.mode || 'mb') === 'mb') {
        // Colliding gas chamber
        const bx = 30, by = 42, bw = 300, bh = h - 84;
        ctx.fillStyle = 'rgba(15,23,42,0.8)';
        roundRectPath(ctx, bx, by, bw, bh, 12); ctx.fill();
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2; ctx.stroke();

        for (const a of st.atoms) {
          const spd = Math.hypot(a.vx, a.vy);
          const col = spd > 1.45 ? '#fb7185' : spd > 0.95 ? '#facc15' : '#38bdf8';
          ctx.fillStyle = col;
          ctx.beginPath(); ctx.arc(bx + 10 + a.x * (bw - 20), by + 10 + a.y * (bh - 20), 4.5, 0, Math.PI * 2); ctx.fill();
        }

        // Speed distribution curve
        const mbPts = [];
        const scaleT = T / 300;
        let maxY = 0;
        for (let v = 0; v <= 1600; v += 24) {
          const vn = v / (480 * Math.sqrt(scaleT));
          const f = vn * vn * Math.exp(-vn * vn);
          if (f > maxY) maxY = f;
          mbPts.push([v, f]);
        }
        const vmp = 480 * Math.sqrt(scaleT);
        drawPlot(ctx, 356, 42, w - 382, h - 84, {
          title: `Maxwell–Boltzmann Speed Distribution (N₂, T = ${T} K)`,
          xLabel: 'Molecular Speed v (m/s)', yLabel: 'Probability f(v)',
          xMin: 0, xMax: 1600, yMin: 0, yMax: maxY * 1.25,
          series: [{ data: mbPts, color: '#38bdf8', width: 3.0, fillAlpha: 0.2 }],
          markers: [{ x: vmp, y: Math.exp(-1), color: '#facc15', r: 6, label: 'v_mp' }],
        });
      } else {
        // MB vs FD vs BE occupation curves
        const kT = Math.max(0.06, T / 1160); // scaled eV
        const mbPts = [], fdPts = [], bePts = [];
        for (let E = 0; E <= 6.0; E += 0.08) {
          const x = (E - mu) / kT;
          mbPts.push([E, x < -4 ? 2.5 : Math.min(2.5, Math.exp(-x))]);
          fdPts.push([E, 1 / (Math.exp(clamp(x, -40, 40)) + 1)]);
          if (E > mu + 0.05) {
            bePts.push([E, Math.min(2.5, 1 / (Math.exp(clamp(x, 0.05, 40)) - 1))]);
          }
        }
        drawPlot(ctx, 36, 36, w - 72, h - 76, {
          title: `Occupation Number f(E) at T = ${T} K, μ = ${fmt(mu, 1)} eV — Fermi–Dirac (Green), Bose–Einstein (Cyan), Maxwell–Boltzmann (Orange)`,
          xLabel: 'Energy E (eV)', yLabel: 'f(E)',
          xMin: 0, xMax: 6.0, yMin: 0, yMax: 2.3,
          series: [
            { data: mbPts, color: '#f97316', width: 2.3, dash: [6, 4] },
            { data: fdPts, color: '#34d399', width: 3.0 },
            { data: bePts, color: '#38bdf8', width: 2.8 },
          ],
          markers: [{ x: mu, y: 0.5, color: '#facc15', r: 6, label: 'μ (E_F)' }],
        });
      }
    },
  };
}

