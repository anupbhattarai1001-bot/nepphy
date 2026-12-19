/* ==========================================================================
   thermo.js — Laws of Thermodynamics, Blackbody Radiation, Ideal & Real Gases
   ========================================================================== */

import { clamp, fmt, kelvinToRGB, mulberry32 } from '../engine/math-utils.js';
import {
  COLORS, drawLabBg, drawPlot, drawBadge, drawGlassPanel, roundRectPath,
} from '../engine/ui-helpers.js';

export function createThermoSim(id) {
  switch (id) {
    case 'thermo-laws': return thermoLawsPV();
    case 'blackbody': return blackbodyRadiation();
    case 'ideal-real-gas': return idealRealGases();
    default: return blackbodyRadiation();
  }
}

/* ---------------- 22. Laws of Thermodynamics (Piston + P-V Diagram) ---------------- */
function thermoLawsPV() {
  return {
    modes: [
      { id: 'carnot', label: 'Carnot Cycle' },
      { id: 'isothermal', label: 'Isothermal' },
      { id: 'adiabatic', label: 'Adiabatic' },
      { id: 'isobaric', label: 'Isobaric' },
      { id: 'isochoric', label: 'Isochoric' },
    ],
    hint: 'Switch thermodynamic process modes to watch the piston & P–V loop sync live',
    controls: [
      { key: 'Th', label: 'Hot Temp (T_h)', min: 450, max: 1000, step: 25, unit: 'K', default: 750 },
      { key: 'Tc', label: 'Cold Temp (T_c)', min: 200, max: 500, step: 25, unit: 'K', default: 320 },
      { key: 'gamma', label: 'Adiabatic γ (Cp/Cv)', min: 1.2, max: 1.67, step: 0.05, unit: '', default: 1.4 },
    ],
    theory: {
      equations: [
        'ΔU = Q − W   (1st Law)',
        'P V^γ = const  (Adiabatic)',
        'η_Carnot = 1 − T_c / T_h   (2nd Law)',
      ],
      concept: 'The First Law tracks energy balance between heat absorbed Q, work W = ∫PdV, and internal energy ΔU. The Second Law caps any heat engine’s efficiency at the reversible Carnot limit η = 1 − T_c/T_h.',
      tryThis: 'Compare Isothermal vs Adiabatic expansion on the P–V diagram: the adiabatic curve drops more steeply because gas cools while doing work!',
    },
    init(st) {
      st.phase = 0;
      const rng = mulberry32(77);
      st.atoms = [];
      for (let i = 0; i < 48; i++) {
        st.atoms.push({ x: rng(), y: rng(), vx: (rng() - 0.5) * 1.4, vy: (rng() - 0.5) * 1.4 });
      }
    },
    step(dt, st) {
      st.phase = (st.phase + dt * 0.28) % 1;
      const Tscale = Math.sqrt((st.curT || 450) / 350);
      for (const a of st.atoms) {
        a.x += a.vx * dt * 0.65 * Tscale;
        a.y += a.vy * dt * 0.65 * Tscale;
        if (a.x < 0.04) { a.x = 0.04; a.vx = Math.abs(a.vx); }
        if (a.x > 0.96) { a.x = 0.96; a.vx = -Math.abs(a.vx); }
        if (a.y < 0.05) { a.y = 0.05; a.vy = Math.abs(a.vy); }
        if (a.y > 0.95) { a.y = 0.95; a.vy = -Math.abs(a.vy); }
      }
    },
    getState(st) {
      const { Th, Tc, gamma } = st.params;
      const nR = 8.314;
      const V1 = 1.0, V2 = 2.6;
      const p = st.phase;
      const m = st.mode || 'carnot';
      let V = 1.5, P = 200, T = Th, stage = '';
      if (m === 'carnot') {
        const gm1 = gamma - 1;
        const ratio = Math.pow(Th / Math.min(Tc, Th - 50), 1 / gm1);
        const V3 = V2 * Math.min(ratio, 2.1);
        const V4 = V1 * Math.min(ratio, 2.1);
        if (p < 0.25) {
          const u = p / 0.25; V = V1 + (V2 - V1) * u; T = Th; stage = '1→2 Isothermal Exp.';
        } else if (p < 0.5) {
          const u = (p - 0.25) / 0.25; V = V2 + (V3 - V2) * u; T = Th * Math.pow(V2 / V, gm1); stage = '2→3 Adiabatic Exp.';
        } else if (p < 0.75) {
          const u = (p - 0.5) / 0.25; V = V3 + (V4 - V3) * u; T = Math.min(Tc, Th - 50); stage = '3→4 Isothermal Comp.';
        } else {
          const u = (p - 0.75) / 0.25; V = V4 + (V1 - V4) * u; T = Math.min(Tc, Th - 50) * Math.pow(V4 / V, gm1); stage = '4→1 Adiabatic Comp.';
        }
        P = (nR * T) / V;
      } else if (m === 'isothermal') {
        const u = 0.5 - 0.5 * Math.cos(p * Math.PI * 2);
        V = 1.0 + 3.0 * u; T = Th; P = (nR * T) / V; stage = 'T = const (ΔU = 0)';
      } else if (m === 'adiabatic') {
        const u = 0.5 - 0.5 * Math.cos(p * Math.PI * 2);
        V = 1.0 + 3.0 * u; T = Th * Math.pow(1.0 / V, gamma - 1); P = (nR * T) / V; stage = 'Q = 0 (PV^γ = const)';
      } else if (m === 'isobaric') {
        const u = 0.5 - 0.5 * Math.cos(p * Math.PI * 2);
        V = 1.0 + 3.0 * u; P = 2200; T = (P * V) / nR; stage = 'P = const (W = PΔV)';
      } else {
        const u = 0.5 - 0.5 * Math.cos(p * Math.PI * 2);
        V = 2.0; T = Tc + (Th - Tc) * u; P = (nR * T) / V; stage = 'V = const (W = 0)';
      }
      st.curT = T;
      return { V, P: P / 1000, T, stage };
    },
    readouts(st) {
      const { Th, Tc } = st.params;
      const cur = this.getState(st);
      const eta = Math.max(0, 1 - Math.min(Tc, Th - 20) / Th) * 100;
      return [
        { label: 'Process Stage', value: cur.stage, color: '#facc15', wide: true },
        { label: 'Pressure P', value: `${fmt(cur.P, 2)} kPa`, color: COLORS.force },
        { label: 'Volume V', value: `${fmt(cur.V, 2)} m³`, color: '#38bdf8' },
        { label: 'Temp T', value: `${fmt(cur.T, 0)} K`, color: '#f97316' },
        { label: 'Carnot η_max', value: `${fmt(eta, 1)}%`, color: '#34d399' },
      ];
    },
    render(ctx, w, h, st) {
      drawLabBg(ctx, w, h, 'optics', 36);
      const { Th, Tc, gamma } = st.params;
      const cur = this.getState(st);

      // Left: Realistic Piston Cylinder
      const cx = 175, cylW = 190, botY = h - 76, maxH = 310;
      const volFrac = clamp(cur.V / 5.4, 0.2, 0.96);
      const gasH = maxH * volFrac;
      const pistonY = botY - gasH;

      const rgb = kelvinToRGB(1400 + ((cur.T - 200) / 900) * 5200);
      // Gas glow
      const gg = ctx.createLinearGradient(0, pistonY, 0, botY);
      gg.addColorStop(0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.22)`);
      gg.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.42)`);
      ctx.fillStyle = gg;
      ctx.fillRect(cx - cylW / 2, pistonY, cylW, gasH);

      // Atoms bouncing inside cylinder
      for (const a of st.atoms) {
        const ax = cx - cylW / 2 + 8 + a.x * (cylW - 16);
        const ay = pistonY + 8 + a.y * (gasH - 16);
        ctx.fillStyle = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
        ctx.beginPath(); ctx.arc(ax, ay, 3.6, 0, Math.PI * 2); ctx.fill();
      }

      // Piston head & shaft
      const pg = ctx.createLinearGradient(cx - cylW / 2, 0, cx + cylW / 2, 0);
      pg.addColorStop(0, '#475569'); pg.addColorStop(0.5, '#cbd5e1'); pg.addColorStop(1, '#334155');
      ctx.fillStyle = pg;
      ctx.fillRect(cx - cylW / 2 + 2, pistonY - 22, cylW - 4, 22);
      ctx.fillRect(cx - 12, pistonY - 120, 24, 98);

      // Glass cylinder walls
      ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx - cylW / 2, botY - maxH - 20);
      ctx.lineTo(cx - cylW / 2, botY);
      ctx.lineTo(cx + cylW / 2, botY);
      ctx.lineTo(cx + cylW / 2, botY - maxH - 20);
      ctx.stroke();

      drawBadge(ctx, cx - 78, botY + 14, `T = ${fmt(cur.T, 0)} K  |  V = ${fmt(cur.V, 2)}`, '#fde68a');

      // Right: P-V Diagram
      const nR = 8.314 / 1000;
      const series = [];
      const isoH = [], isoC = [];
      for (let v = 0.7; v <= 5.5; v += 0.1) {
        isoH.push([v, (nR * Th) / v]);
        isoC.push([v, (nR * Tc) / v]);
      }
      series.push({ data: isoH, color: 'rgba(249,115,22,0.45)', width: 1.8, dash: [4, 4] });
      series.push({ data: isoC, color: 'rgba(56,189,248,0.45)', width: 1.8, dash: [4, 4] });

      // Active curve / Carnot loop
      const loop = [];
      if ((st.mode || 'carnot') === 'carnot') {
        const gm1 = gamma - 1;
        const TcSafe = Math.min(Tc, Th - 50);
        const V1 = 1.0, V2 = 2.6;
        const ratio = Math.min(Math.pow(Th / TcSafe, 1 / gm1), 2.1);
        const V3 = V2 * ratio, V4 = V1 * ratio;
        for (let i = 0; i <= 20; i++) { const v = V1 + ((V2 - V1) * i) / 20; loop.push([v, (nR * Th) / v]); }
        for (let i = 0; i <= 20; i++) { const v = V2 + ((V3 - V2) * i) / 20; loop.push([v, (nR * Th * Math.pow(V2 / v, gm1)) / v]); }
        for (let i = 0; i <= 20; i++) { const v = V3 + ((V4 - V3) * i) / 20; loop.push([v, (nR * TcSafe) / v]); }
        for (let i = 0; i <= 20; i++) { const v = V4 + ((V1 - V4) * i) / 20; loop.push([v, (nR * TcSafe * Math.pow(V4 / v, gm1)) / v]); }
      } else if (st.mode === 'isothermal') {
        for (let v = 1.0; v <= 4.0; v += 0.1) loop.push([v, (nR * Th) / v]);
      } else if (st.mode === 'adiabatic') {
        for (let v = 1.0; v <= 4.0; v += 0.1) loop.push([v, (nR * Th * Math.pow(1.0 / v, gamma - 1)) / v]);
      } else if (st.mode === 'isobaric') {
        for (let v = 1.0; v <= 4.0; v += 0.1) loop.push([v, 2.2]);
      } else {
        for (let t = Tc; t <= Th; t += 20) loop.push([2.0, (nR * t) / 2.0]);
      }
      series.push({ data: loop, color: '#facc15', width: 3.0, fillAlpha: 0.12 });

      drawPlot(ctx, 322, 34, w - 348, h - 76, {
        title: `P–V Indicator Diagram (${(st.mode || 'carnot').toUpperCase()})`,
        xLabel: 'Volume V (m³)', yLabel: 'Pressure P (kPa)',
        xMin: 0.5, xMax: 5.5, yMin: 0, yMax: 9.5,
        series,
        markers: [{ x: cur.V, y: cur.P, color: '#34d399', r: 6.5, label: 'State' }],
      });
    },
  };
}

/* ---------------- 23. Blackbody Radiation (Planck vs Rayleigh-Jeans) ---------------- */
function blackbodyRadiation() {
  return {
    hint: 'Raise Temperature T from 3000 K to 6500 K and watch Wien’s peak shift blue',
    controls: [
      { key: 'T', label: 'Temperature (T)', min: 1500, max: 11000, step: 100, unit: 'K', default: 5500 },
    ],
    toggles: [
      { key: 'showRJ', label: 'Rayleigh–Jeans (UV Catastrophe)', color: '#fb7185', default: true },
      { key: 'showWien', label: 'Wien Peak Marker (λ_max)', color: '#facc15', default: true },
    ],
    presets: [
      { label: 'Incandescent (2900 K)', values: { T: 2900 } },
      { label: 'Sun Surface (5800 K)', values: { T: 5800 } },
      { label: 'Blue Giant (10500 K)', values: { T: 10500 } },
    ],
    theory: {
      equations: [
        'B(λ,T) = (2hc²/λ⁵) / (e^{hc/λkT} − 1)',
        'λ_max · T = 2.898 × 10⁻³ m·K   (Wien)',
        'j* = σ T⁴   (Stefan–Boltzmann)',
      ],
      concept: 'Classical Rayleigh–Jeans theory predicts infinite UV radiation ("Ultraviolet Catastrophe"). Max Planck resolved this by quantizing energy exchange in discrete packets E = hf, matching observed glowing blackbody spectra perfectly.',
      tryThis: 'Enable Rayleigh–Jeans and slide T to 5800 K (our Sun): see how the red dashed classical curve explodes toward infinity in the UV band!',
    },
    init() {},
    step() {},
    readouts(st) {
      const T = st.params.T;
      const lamMax = (2.89777e6) / T; // nm
      const sigma = 5.67037e-8;
      const power = sigma * Math.pow(T, 4);
      const rgb = kelvinToRGB(T);
      return [
        { label: 'Wien Peak λ_max', value: `${fmt(lamMax, 0)} nm`, color: '#facc15' },
        { label: 'Power σT⁴', value: `${fmt(power / 1e6, 2)} MW/m²`, color: '#f97316' },
        { label: 'Emitter Color', value: `RGB(${rgb.join(',')})`, color: `rgb(${rgb.join(',')})`, wide: true },
      ];
    },
    render(ctx, w, h, st) {
      drawLabBg(ctx, w, h, 'optics', 32);
      const T = st.params.T;
      const hP = 6.626e-34, c = 3e8, kB = 1.38e-23;
      const planck = (nm) => {
        const lam = nm * 1e-9;
        const x = (hP * c) / (lam * kB * T);
        if (x > 100) return 0;
        return (2 * hP * c * c) / Math.pow(lam, 5) / (Math.exp(x) - 1);
      };
      const rj = (nm) => {
        const lam = nm * 1e-9;
        return (2 * c * kB * T) / Math.pow(lam, 4);
      };

      const peakNm = 2.89777e6 / T;
      const yPeak = Math.max(planck(peakNm), 1e10);
      const pPts = [], rjPts = [];
      for (let nm = 150; nm <= 2400; nm += 18) {
        pPts.push([nm, planck(nm) / yPeak]);
        if (st.toggles.showRJ) rjPts.push([nm, Math.min(rj(nm) / yPeak, 1.8)]);
      }

      // Visible rainbow band inside plot region
      const gx = 32, gy = 30, gw = w - 280, gh = h - 72;
      const px = gx + 38, pw = gw - 50, py = gy + 26, ph = gh - 52;
      const mapX = (nm) => px + ((nm - 150) / (2400 - 150)) * pw;
      const visGrad = ctx.createLinearGradient(mapX(380), 0, mapX(750), 0);
      visGrad.addColorStop(0, 'rgba(139,92,246,0.28)');
      visGrad.addColorStop(0.25, 'rgba(59,130,246,0.28)');
      visGrad.addColorStop(0.5, 'rgba(16,185,129,0.28)');
      visGrad.addColorStop(0.75, 'rgba(250,204,21,0.28)');
      visGrad.addColorStop(1, 'rgba(239,68,68,0.28)');
      ctx.fillStyle = visGrad;
      ctx.fillRect(mapX(380), py, mapX(750) - mapX(380), ph);

      const series = [{ data: pPts, color: '#38bdf8', width: 3.0, fillAlpha: 0.22 }];
      if (st.toggles.showRJ) series.push({ data: rjPts, color: '#fb7185', width: 2.0, dash: [6, 4] });
      const markers = st.toggles.showWien && peakNm <= 2400
        ? [{ x: peakNm, y: 1.0, color: '#facc15', r: 6, label: `λ_max=${fmt(peakNm, 0)}nm` }]
        : [];

      drawPlot(ctx, gx, gy, gw, gh, {
        title: `Planck Spectral Radiance (T = ${T} K)  — Normalized`,
        xLabel: 'Wavelength λ (nm)  [UV | Visible | IR]', yLabel: 'Intensity',
        xMin: 150, xMax: 2400, yMin: 0, yMax: 1.25,
        series, markers,
      });

      // Right: Glowing Cavity Furnace Emitter
      const fx = w - 224, fw = 200;
      drawGlassPanel(ctx, fx, 30, fw, h - 72, 'Blackbody Cavity');
      const ox = fx + fw / 2, oy = h * 0.42;
      const rgb = kelvinToRGB(T);
      const glow = ctx.createRadialGradient(ox, oy, 8, ox, oy, 86);
      glow.addColorStop(0, `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`);
      glow.addColorStop(0.45, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.55)`);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(ox, oy, 86, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
      ctx.beginPath(); ctx.arc(ox, oy, 42, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 3; ctx.stroke();

      ctx.fillStyle = '#e2e8f0'; ctx.font = '700 13px "JetBrains Mono", monospace'; ctx.textAlign = 'center';
      ctx.fillText(`${T} K`, ox, oy + 92);
      ctx.fillStyle = '#94a3b8'; ctx.font = '500 10.5px "Inter", sans-serif';
      const classLabel = T < 3300 ? 'Red-hot Glow' : T < 4600 ? 'Amber / Orange' : T < 6600 ? 'Solar White' : 'Blue-white Hot';
      ctx.fillText(classLabel, ox, oy + 114);
      ctx.fillText(`Peak: ${fmt(peakNm, 0)} nm`, ox, oy + 134);
    },
  };
}

/* ---------------- 24. Ideal & Real Gases (Van der Waals) ---------------- */
function idealRealGases() {
  return {
    hint: 'Lower T or raise attraction parameter a to see real gas pressure deviate sharply from Ideal PV = nRT',
    controls: [
      { key: 'T', label: 'Temperature (T)', min: 180, max: 600, step: 10, unit: 'K', default: 260 },
      { key: 'a', label: 'Attraction (a)', min: 0, max: 6, step: 0.2, unit: 'L²·atm/mol²', default: 3.6 },
      { key: 'b', label: 'Mol. Volume (b)', min: 0, max: 0.12, step: 0.005, unit: 'L/mol', default: 0.043 },
      { key: 'V', label: 'Current Volume', min: 0.2, max: 1.5, step: 0.05, unit: 'L', default: 0.5 },
    ],
    presets: [
      { label: 'CO₂ (Real Gas)', values: { a: 3.6, b: 0.043, T: 290 } },
      { label: 'Ideal Gas (a=0, b=0)', values: { a: 0, b: 0, T: 300 } },
      { label: 'Near Liquefaction', values: { a: 4.5, b: 0.05, T: 210 } },
    ],
    theory: {
      equations: [
        'PV = nRT   (Ideal Gas)',
        '(P + a n²/V²)(V − nb) = nRT',
        'Z = PV / (RT)  (Compressibility)',
      ],
      concept: 'Real molecules occupy finite volume (excluded volume b) and attract each other weakly (internal pressure term a/V²). At low T and high density, Van der Waals isotherms dip below Ideal curves—and can even show an S-curve where liquefaction occurs.',
      tryThis: 'Click "Near Liquefaction" and observe the dip in the cyan Van der Waals curve relative to the dashed Ideal curve.',
    },
    init(st) {
      const rng = mulberry32(314);
      st.mols = [];
      for (let i = 0; i < 42; i++) {
        st.mols.push({ x: rng(), y: rng(), vx: (rng() - 0.5) * 1.4, vy: (rng() - 0.5) * 1.4 });
      }
    },
    step(dt, st) {
      const s = Math.sqrt(st.params.T / 280);
      for (const m of st.mols) {
        m.x += m.vx * dt * 0.55 * s;
        m.y += m.vy * dt * 0.55 * s;
        if (m.x < 0.04) { m.x = 0.04; m.vx = Math.abs(m.vx); }
        if (m.x > 0.96) { m.x = 0.96; m.vx = -Math.abs(m.vx); }
        if (m.y < 0.04) { m.y = 0.04; m.vy = Math.abs(m.vy); }
        if (m.y > 0.96) { m.y = 0.96; m.vy = -Math.abs(m.vy); }
      }
    },
    readouts(st) {
      const { T, a, b, V } = st.params;
      const R = 0.0821;
      const Pid = (R * T) / V;
      const Pr = V > b + 0.01 ? (R * T) / (V - b) - a / (V * V) : NaN;
      const Z = Number.isFinite(Pr) ? (Pr * V) / (R * T) : NaN;
      return [
        { label: 'P_ideal', value: `${fmt(Pid, 1)} atm`, color: '#fb7185' },
        { label: 'P_real (VdW)', value: `${fmt(Pr, 1)} atm`, color: '#38bdf8' },
        { label: 'Factor Z = PV/RT', value: `${fmt(Z, 2)}`, color: '#facc15' },
        { label: 'Behavior', value: Z < 0.96 ? 'Attraction Dom.' : Z > 1.04 ? 'Repulsion Dom.' : 'Near Ideal', color: '#34d399' },
      ];
    },
    render(ctx, w, h, st) {
      drawLabBg(ctx, w, h, 'navy', 38);
      const { T, a, b, V } = st.params;
      const R = 0.0821;

      // Left molecular chamber scaled by V
      const boxW = 240;
      const boxH = clamp(90 + V * 220, 120, 410);
      const bx = 34, by = h - 66 - boxH;
      ctx.fillStyle = 'rgba(15,23,42,0.75)';
      roundRectPath(ctx, bx, by, boxW, boxH, 10);
      ctx.fill();
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.5; ctx.stroke();

      const molR = 4 + b * 75;
      for (const m of st.mols) {
        const mx = bx + molR + 4 + m.x * (boxW - 2 * molR - 8);
        const my = by + molR + 4 + m.y * (boxH - 2 * molR - 8);
        ctx.fillStyle = a > 1 ? '#38bdf8' : '#34d399';
        ctx.beginPath(); ctx.arc(mx, my, molR, 0, Math.PI * 2); ctx.fill();
      }
      drawBadge(ctx, bx, h - 50, `V = ${fmt(V, 2)} L  |  T = ${T} K`, '#bae6fd');

      // Right P-V isotherms
      const idPts = [], vdwPts = [];
      for (let vv = 0.08; vv <= 1.5; vv += 0.02) {
        idPts.push([vv, clamp((R * T) / vv, 0, 160)]);
        if (vv > b + 0.02) {
          vdwPts.push([vv, clamp((R * T) / (vv - b) - a / (vv * vv), 0, 160)]);
        }
      }
      const Pr = V > b + 0.01 ? clamp((R * T) / (V - b) - a / (V * V), 0, 160) : 0;
      drawPlot(ctx, 306, 32, w - 332, h - 72, {
        title: 'P–V Isotherms: Ideal Gas vs Van der Waals Real Gas',
        xLabel: 'Molar Volume V (L/mol)', yLabel: 'Pressure (atm)',
        xMin: 0.05, xMax: 1.5, yMin: 0, yMax: 160,
        series: [
          { data: idPts, color: '#fb7185', width: 2.2, dash: [6, 4] },
          { data: vdwPts, color: '#38bdf8', width: 3.0, fillAlpha: 0.14 },
        ],
        markers: [{ x: V, y: Pr, color: '#facc15', r: 6, label: 'VdW' }],
      });
    },
  };
}

