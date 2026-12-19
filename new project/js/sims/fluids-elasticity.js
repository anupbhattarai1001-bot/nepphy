/* ==========================================================================
   fluids-elasticity.js — Angle of Twist & Shear, Bernoulli, Poiseuille
   ========================================================================== */

import { clamp, fmt, rad2deg, colormapCSS, project3D } from '../engine/math-utils.js';
import {
  COLORS, drawLabBg, drawArrow, drawPlot, drawBadge, drawGlassPanel, roundRectPath,
} from '../engine/ui-helpers.js';

export function createFluidsElasticitySim(id) {
  switch (id) {
    case 'elasticity-twist': return elasticityTwistShear();
    case 'bernoulli': return bernoulliVenturi();
    case 'poiseuille': return poiseuilleFlow();
    default: return bernoulliVenturi();
  }
}

/* ---------------- 19. Elasticity: Angle of Twist & Angle of Shear ---------------- */
function elasticityTwistShear() {
  return {
    hint: 'Increase applied Torque T to see longitudinal lines bend by shear angle φ while the end face rotates by θ',
    controls: [
      { key: 'torque', label: 'Applied Torque (T)', min: 0, max: 1200, step: 25, unit: 'N·m', default: 550 },
      { key: 'G', label: 'Rigidity Modulus (G)', min: 25, max: 120, step: 5, unit: 'GPa', default: 75 },
      { key: 'L', label: 'Shaft Length (L)', min: 0.6, max: 2.5, step: 0.1, unit: 'm', default: 1.4 },
      { key: 'R', label: 'Radius (R)', min: 0.03, max: 0.08, step: 0.005, unit: 'm', default: 0.05 },
    ],
    presets: [
      { label: 'Steel Shaft (80 GPa)', values: { G: 80, torque: 600 } },
      { label: 'Aluminum (26 GPa)', values: { G: 26, torque: 500 } },
      { label: 'Copper (45 GPa)', values: { G: 45, torque: 650 } },
    ],
    theory: {
      equations: [
        'T / J = G·θ / L = τ_max / R',
        'J = π R⁴ / 2  (polar moment)',
        'r · θ = L · φ   (twist θ vs shear φ)',
      ],
      concept: 'When a cylinder clamped at one end is twisted by torque T, every circular cross-section rotates by the angle of twist θ while originally straight axial lines tilt by the shear angle φ. Shear stress τ rises linearly from 0 at the center to τ_max at the outer surface.',
      tryThis: 'Halve the shaft radius R (or switch to Aluminum G = 25 GPa) and notice how dramatically θ grows because J ∝ R⁴!',
    },
    init() {},
    step() {},
    readouts(st) {
      const { torque, G, L, R } = st.params;
      const J = (Math.PI * Math.pow(R, 4)) / 2;
      const thetaRad = (torque * L) / (G * 1e9 * J);
      const phiRad = (R * thetaRad) / L;
      const tauMax = (torque * R) / J / 1e6;
      return [
        { label: 'Angle of Twist θ', value: `${fmt(rad2deg(thetaRad), 2)}°`, color: '#38bdf8' },
        { label: 'Angle of Shear φ', value: `${fmt(rad2deg(phiRad), 3)}°`, color: '#facc15' },
        { label: 'Max Stress τ_max', value: `${fmt(tauMax, 1)} MPa`, color: COLORS.force },
        { label: 'Polar Moment J', value: `${fmt(J * 1e6, 2)}×10⁻⁶ m⁴`, color: '#a78bfa' },
      ];
    },
    render(ctx, w, h, st) {
      drawLabBg(ctx, w, h, 'slate', 36);
      const { torque, G, L, R } = st.params;
      const J = (Math.PI * Math.pow(R, 4)) / 2;
      const thetaReal = (torque * L) / (G * 1e9 * J);
      // Exaggerate visual angle cleanly so students immediately see twist & shear
      const thetaVis = clamp(thetaReal * 12, -1.6, 1.6);
      const phiVis = Math.atan((R * 18 * thetaVis) / Math.max(L, 0.4));

      const cx = w * 0.42;
      const cy = h * 0.48;
      const cylLen = 180 + L * 90;
      const cylR = 45 + R * 950;
      const rotX = 0.24, rotY = -0.35;

      // Clamped wall on left
      const pLeft = project3D(-cylLen / 2, 0, 0, rotX, rotY, cx, cy, 1);
      ctx.save();
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      roundRectPath(ctx, pLeft.x - 36, pLeft.y - cylR - 42, 34, (cylR + 42) * 2, 6);
      ctx.fill(); ctx.stroke();

      // Draw cylinder slices with color-coded shear stress
      const segs = 26;
      const rings = 16;
      for (let i = 0; i < segs; i++) {
        const t0 = i / segs;
        const t1 = (i + 1) / segs;
        const x0 = -cylLen / 2 + t0 * cylLen;
        const x1 = -cylLen / 2 + t1 * cylLen;
        const ang0 = t0 * thetaVis;
        const ang1 = t1 * thetaVis;

        for (let j = 0; j < rings; j++) {
          const a0 = (j / rings) * Math.PI * 2;
          const a1 = ((j + 1) / rings) * Math.PI * 2;
          const aMid = (a0 + a1) / 2;
          if (Math.sin(aMid + ang0) < -0.15) continue;

          const p00 = project3D(x0, Math.cos(a0 + ang0) * cylR, Math.sin(a0 + ang0) * cylR, rotX, rotY, cx, cy);
          const p01 = project3D(x0, Math.cos(a1 + ang0) * cylR, Math.sin(a1 + ang0) * cylR, rotX, rotY, cx, cy);
          const p11 = project3D(x1, Math.cos(a1 + ang1) * cylR, Math.sin(a1 + ang1) * cylR, rotX, rotY, cx, cy);
          const p10 = project3D(x1, Math.cos(a0 + ang1) * cylR, Math.sin(a0 + ang1) * cylR, rotX, rotY, cx, cy);

          const shade = 0.35 + 0.65 * clamp((Math.cos(aMid + ang0) + 1) / 2, 0, 1);
          const stress = clamp(Math.abs(thetaVis) / 1.4, 0, 1);
          ctx.fillStyle = `rgba(${Math.round(90 + stress * 155)},${Math.round(160 - stress * 70)},${Math.round(215 - stress * 140)},${shade})`;
          ctx.beginPath();
          ctx.moveTo(p00.x, p00.y); ctx.lineTo(p01.x, p01.y);
          ctx.lineTo(p11.x, p11.y); ctx.lineTo(p10.x, p10.y);
          ctx.closePath(); ctx.fill();
        }
      }

      // Highlighted original line (dashed) vs twisted line (bright yellow) -> shear angle φ
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 2;
      const oA = project3D(-cylLen / 2, cylR, 0, rotX, rotY, cx, cy);
      const oB = project3D(cylLen / 2, cylR, 0, rotX, rotY, cx, cy);
      ctx.beginPath(); ctx.moveTo(oA.x, oA.y); ctx.lineTo(oB.x, oB.y); ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) {
        const t = i / 24;
        const p = project3D(-cylLen / 2 + t * cylLen, Math.cos(t * thetaVis) * cylR, Math.sin(t * thetaVis) * cylR, rotX, rotY, cx, cy);
        if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();

      // Right end face showing angle of twist θ
      const faceCenter = project3D(cylLen / 2, 0, 0, rotX, rotY, cx, cy);
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const a = (i / 40) * Math.PI * 2;
        const p = project3D(cylLen / 2, Math.cos(a) * cylR, Math.sin(a) * cylR, rotX, rotY, cx, cy);
        if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();

      // Wedge showing θ on end face
      const pRef = project3D(cylLen / 2, cylR, 0, rotX, rotY, cx, cy);
      const pTw = project3D(cylLen / 2, Math.cos(thetaVis) * cylR, Math.sin(thetaVis) * cylR, rotX, rotY, cx, cy);
      ctx.fillStyle = 'rgba(56,189,248,0.35)';
      ctx.beginPath();
      ctx.moveTo(faceCenter.x, faceCenter.y);
      for (let i = 0; i <= 20; i++) {
        const a = (i / 20) * thetaVis;
        const p = project3D(cylLen / 2, Math.cos(a) * cylR, Math.sin(a) * cylR, rotX, rotY, cx, cy);
        ctx.lineTo(p.x, p.y);
      }
      ctx.closePath(); ctx.fill();

      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(faceCenter.x, faceCenter.y); ctx.lineTo(pRef.x, pRef.y); ctx.stroke();
      ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(faceCenter.x, faceCenter.y); ctx.lineTo(pTw.x, pTw.y); ctx.stroke();

      // Torque curved arrow around end face
      if (torque > 0) {
        drawArrow(ctx, faceCenter.x + cylR * 0.65, faceCenter.y - cylR * 0.95, faceCenter.x + cylR * 1.15, faceCenter.y - cylR * 0.25, '#fb7185', 3, `T = ${torque} N·m`);
      }

      // Cross-section Shear Stress profile panel on right
      drawGlassPanel(ctx, w * 0.72, 34, w * 0.25, h - 68, 'Shear Stress τ(r)');
      const gx = w * 0.845, gy = h * 0.48, gr = 82;
      const sg = ctx.createRadialGradient(gx, gy, 2, gx, gy, gr);
      sg.addColorStop(0, '#0f172a');
      sg.addColorStop(0.5, '#0ea5e9');
      sg.addColorStop(1, '#ef4444');
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.arc(gx, gy, gr, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#e2e8f0'; ctx.font = '600 10.5px "JetBrains Mono", monospace'; ctx.textAlign = 'center';
      ctx.fillText('τ = 0 at center', gx, gy + gr + 22);
      ctx.fillText('τ = τ_max at rim', gx, gy + gr + 38);
      ctx.fillText(`Visual scale ~12×`, gx, gy - gr - 18);

      drawBadge(ctx, 24, h - 46, `r·θ = L·φ   |   Shear angle φ ≈ ${fmt(rad2deg(phiVis) / 12, 3)}°`, '#fde047');
      ctx.restore();
    },
  };
}

/* ---------------- 20. Bernoulli's Principle (Venturi Tube) ---------------- */
function bernoulliVenturi() {
  const halfH = (u) => {
    // u in [0,1], narrow throat at u = 0.5
    const constriction = Math.exp(-Math.pow((u - 0.5) / 0.16, 2));
    return 1 - constriction;
  };
  return {
    hint: 'Narrow the Venturi throat to see speed surge while fluid pressure drops sharply',
    controls: [
      { key: 'v1', label: 'Inlet Velocity (v₁)', min: 1.0, max: 5.0, step: 0.2, unit: 'm/s', default: 2.2 },
      { key: 'ratio', label: 'Throat Narrowing', min: 0.35, max: 0.85, step: 0.05, unit: 'r₂/r₁', default: 0.5 },
      { key: 'rho', label: 'Fluid Density (ρ)', min: 700, max: 1400, step: 50, unit: 'kg/m³', default: 1000 },
      { key: 'P1', label: 'Inlet Pressure (P₁)', min: 100, max: 200, step: 5, unit: 'kPa', default: 140 },
    ],
    theory: {
      equations: [
        'A₁ v₁ = A₂ v₂   (Continuity)',
        'P₁ + ½ρv₁² = P₂ + ½ρv₂²',
        'ΔP = ½ρ(v₂² − v₁²)',
      ],
      concept: 'As an incompressible fluid enters a narrow constriction, continuity forces it to accelerate. By Bernoulli’s energy conservation, rising kinetic energy density (½ρv²) causes static pressure P to drop visibly in the middle manometer tube!',
      tryThis: 'Lower Throat Narrowing to 0.35 and watch the center manometer column drop dramatically while particles blaze cyan/yellow through the throat.',
    },
    init(st) {
      st.parts = [];
      for (let i = 0; i < 65; i++) {
        st.parts.push({ u: Math.random(), lane: (Math.random() - 0.5) * 1.7 });
      }
    },
    step(dt, st) {
      const { v1, ratio } = st.params;
      for (const p of st.parts) {
        const rr = 1 - (1 - ratio) * (1 - halfH(p.u));
        const vLocal = v1 / (rr * rr);
        p.u += vLocal * dt * 0.085;
        if (p.u > 1) p.u -= 1;
      }
    },
    readouts(st) {
      const { v1, ratio, rho, P1 } = st.params;
      const v2 = v1 / (ratio * ratio);
      const P2 = P1 - 0.5 * rho * (v2 * v2 - v1 * v1) / 1000;
      const H = P1 + (0.5 * rho * v1 * v1) / 1000;
      return [
        { label: 'Throat Speed v₂', value: `${fmt(v2, 2)} m/s`, color: '#38bdf8' },
        { label: 'Throat Press. P₂', value: `${fmt(P2, 1)} kPa`, color: P2 < 0 ? '#ef4444' : '#34d399' },
        { label: 'Pressure Drop ΔP', value: `${fmt(P1 - P2, 1)} kPa`, color: COLORS.force },
        { label: 'Total Head P+½ρv²', value: `${fmt(H, 1)} kPa`, color: COLORS.gold },
      ];
    },
    render(ctx, w, h, st) {
      drawLabBg(ctx, w, h, 'blueprint', 36);
      const { v1, ratio, rho, P1 } = st.params;
      const xL = 56, xR = w - 56, span = xR - xL;
      const cy = h * 0.63;
      const baseR = 98;

      const radAt = (u) => baseR * (1 - (1 - ratio) * (1 - halfH(u)));
      const pAt = (u) => {
        const rr = radAt(u) / baseR;
        const v = v1 / (rr * rr);
        return P1 - 0.5 * rho * (v * v - v1 * v1) / 1000;
      };

      // Three manometer standpipes (u = 0.14, 0.5, 0.86)
      [0.14, 0.5, 0.86].forEach((u, idx) => {
        const mx = xL + u * span;
        const topRim = cy - radAt(u);
        const tubeH = 220;
        const Pval = pAt(u);
        const fillH = clamp(((Pval - 40) / 160) * (tubeH - 20), 12, tubeH - 12);

        ctx.fillStyle = 'rgba(15,23,42,0.55)';
        ctx.fillRect(mx - 14, topRim - tubeH, 28, tubeH + 6);
        const fg = ctx.createLinearGradient(0, topRim - fillH, 0, topRim);
        fg.addColorStop(0, '#38bdf8');
        fg.addColorStop(1, '#0284c7');
        ctx.fillStyle = fg;
        ctx.fillRect(mx - 12, topRim - fillH, 24, fillH + 4);
        ctx.strokeStyle = 'rgba(226,232,240,0.65)';
        ctx.lineWidth = 2;
        ctx.strokeRect(mx - 14, topRim - tubeH, 28, tubeH);

        ctx.fillStyle = '#e0f2fe';
        ctx.font = '700 10.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`P${idx + 1}: ${fmt(Pval, 0)} kPa`, mx, topRim - tubeH - 12);
      });

      // Pipe interior colored by velocity
      for (let i = 0; i < 80; i++) {
        const u0 = i / 80;
        const u1 = (i + 1.1) / 80;
        const r0 = radAt(u0), r1 = radAt(u1);
        const rr = r0 / baseR;
        const v = v1 / (rr * rr);
        const t = clamp((v - 1) / 14, 0, 1);
        ctx.fillStyle = colormapCSS(t, 'plasma', 0.58);
        ctx.beginPath();
        ctx.moveTo(xL + u0 * span, cy - r0);
        ctx.lineTo(xL + u1 * span, cy - r1);
        ctx.lineTo(xL + u1 * span, cy + r1);
        ctx.lineTo(xL + u0 * span, cy + r0);
        ctx.closePath();
        ctx.fill();
      }

      // Streamlines
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1.1;
      for (const lane of [-0.65, -0.32, 0, 0.32, 0.65]) {
        ctx.beginPath();
        for (let i = 0; i <= 70; i++) {
          const u = i / 70;
          const x = xL + u * span;
          const y = cy + lane * radAt(u);
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // Flow tracer particles
      for (const p of st.parts) {
        const px = xL + p.u * span;
        const r = radAt(p.u);
        const py = cy + p.lane * r * 0.5;
        const v = v1 / Math.pow(r / baseR, 2);
        ctx.fillStyle = v > v1 * 1.8 ? '#fef08a' : '#e0f2fe';
        ctx.beginPath();
        ctx.arc(px, py, 3.3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Pipe glass walls
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let i = 0; i <= 80; i++) {
        const u = i / 80;
        const x = xL + u * span, y = cy - radAt(u);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.beginPath();
      for (let i = 0; i <= 80; i++) {
        const u = i / 80;
        const x = xL + u * span, y = cy + radAt(u);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();

      drawBadge(ctx, 22, 16, 'Fast Flow → Low Pressure (Bernoulli)   |   Slow Flow → High Pressure', '#bae6fd');
    },
  };
}

/* ---------------- 21. Poiseuille's Equation (Laminar Flow) ---------------- */
function poiseuilleFlow() {
  return {
    hint: 'Double pipe radius R and watch flow rate Q explode by 2⁴ = 16×!',
    controls: [
      { key: 'R', label: 'Pipe Radius (R)', min: 1.0, max: 3.0, step: 0.1, unit: 'mm', default: 2.0 },
      { key: 'dP', label: 'Pressure Diff (ΔP)', min: 1, max: 20, step: 1, unit: 'kPa', default: 8 },
      { key: 'eta', label: 'Viscosity (η)', min: 0.5, max: 8.0, step: 0.5, unit: 'mPa·s', default: 1.5 },
      { key: 'L', label: 'Pipe Length (L)', min: 0.2, max: 1.5, step: 0.1, unit: 'm', default: 0.6 },
    ],
    presets: [
      { label: 'Water (η = 1 mPa·s)', values: { eta: 1.0, R: 2.0 } },
      { label: 'Blood (η = 4 mPa·s)', values: { eta: 4.0, R: 2.0 } },
      { label: 'Narrow Artery (R=1)', values: { eta: 4.0, R: 1.0 } },
    ],
    theory: {
      equations: [
        'v(r) = (ΔP / 4ηL) · (R² − r²)',
        'Q = π · ΔP · R⁴ / (8 η L)',
        'v_max = 2 · v_avg',
      ],
      concept: 'Because viscous fluid sticks to the pipe wall (no-slip boundary v = 0), laminar layers slide past each other in an exact parabolic velocity profile. Flow rate Q scales with the fourth power of radius (R⁴)!',
      tryThis: 'Compare R = 1.0 mm vs R = 2.0 mm (keeping ΔP, η, L fixed): Q jumps 16-fold, illustrating why narrowed arteries drastically raise blood pressure.',
    },
    init(st) {
      st.tracers = [];
      for (let i = 0; i < 42; i++) {
        st.tracers.push({ x: Math.random(), rn: (Math.random() - 0.5) * 1.92 });
      }
    },
    step(dt, st) {
      const { R, dP, eta, L } = st.params;
      const vMaxScale = (dP * R * R) / (4 * eta * L);
      for (const tr of st.tracers) {
        const vr = vMaxScale * (1 - (tr.rn / 1) ** 2);
        tr.x += clamp(vr * 0.025, 0.005, 1.5) * dt;
        if (tr.x > 1) tr.x -= 1;
      }
    },
    readouts(st) {
      const { R, dP, eta, L } = st.params;
      const Rm = R * 1e-3, dPa = dP * 1000, etaS = eta * 1e-3;
      const Q = (Math.PI * dPa * Math.pow(Rm, 4)) / (8 * etaS * L); // m³/s
      const vMax = (dPa * Rm * Rm) / (4 * etaS * L);
      return [
        { label: 'Flow Rate Q', value: `${fmt(Q * 1e6, 2)} mL/s`, color: '#38bdf8' },
        { label: 'Center v_max', value: `${fmt(vMax, 2)} m/s`, color: COLORS.velocity },
        { label: 'Avg Speed v_avg', value: `${fmt(vMax / 2, 2)} m/s`, color: COLORS.gold },
        { label: 'Resistance 8ηL/πR⁴', value: `${fmt(dP / Math.max(Q * 1e6, 1e-4), 2)}`, color: '#fb7185' },
      ];
    },
    render(ctx, w, h, st) {
      drawLabBg(ctx, w, h, 'blueprint', 36);
      const { R, dP, eta, L } = st.params;
      const Rm = R * 1e-3, dPa = dP * 1000, etaS = eta * 1e-3;
      const xL = 62, xR = w * 0.66, cy = h * 0.52;
      const halfH = R * 42;

      // Pipe fluid gradient
      const fg = ctx.createLinearGradient(0, cy - halfH, 0, cy + halfH);
      fg.addColorStop(0, 'rgba(15,23,42,0.75)');
      fg.addColorStop(0.5, 'rgba(14,165,233,0.45)');
      fg.addColorStop(1, 'rgba(15,23,42,0.75)');
      ctx.fillStyle = fg;
      ctx.fillRect(xL, cy - halfH, xR - xL, halfH * 2);

      // Parabolic velocity vector profile arrows inside pipe
      const profX = xL + (xR - xL) * 0.25;
      const vMax = (dPa * Rm * Rm) / (4 * etaS * L);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let i = -14; i <= 14; i++) {
        const rn = i / 14;
        const len = clamp(vMax * 12, 25, 165) * (1 - rn * rn);
        const y = cy + rn * halfH;
        if (i === -14) ctx.moveTo(profX + len, y); else ctx.lineTo(profX + len, y);
        if (i % 4 === 0 && Math.abs(rn) < 0.99) {
          drawArrow(ctx, profX, y, profX + len, y, '#38bdf8', 1.9, '', 7);
        }
      }
      ctx.stroke();

      // Animated tracers moving faster along center
      for (const tr of st.tracers) {
        const px = xL + tr.x * (xR - xL);
        const py = cy + tr.rn * halfH * 0.49;
        const spd = 1 - Math.pow(tr.rn * 0.98, 2);
        ctx.fillStyle = spd > 0.7 ? '#fef08a' : '#7dd3fc';
        ctx.beginPath(); ctx.arc(px, py, 3.6, 0, Math.PI * 2); ctx.fill();
      }

      // Walls
      ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(xL, cy - halfH); ctx.lineTo(xR, cy - halfH); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(xL, cy + halfH); ctx.lineTo(xR, cy + halfH); ctx.stroke();

      // Right: Q vs R⁴ curve
      const curve = [];
      for (let rr = 0.8; rr <= 3.1; rr += 0.1) {
        const q = (Math.PI * dPa * Math.pow(rr * 1e-3, 4)) / (8 * etaS * L) * 1e6;
        curve.push([rr, Math.min(q, 500)]);
      }
      const curQ = (Math.PI * dPa * Math.pow(Rm, 4)) / (8 * etaS * L) * 1e6;
      drawPlot(ctx, w * 0.69, 44, w * 0.28, h - 88, {
        title: 'Flow Rate Q ∝ R⁴ Scaling',
        xLabel: 'Radius R (mm)', yLabel: 'Q (mL/s)',
        xMin: 0.8, xMax: 3.1, yMin: 0, yMax: Math.max(120, Math.min(curQ * 1.6, 500)),
        series: [{ data: curve, color: '#38bdf8', width: 2.5, fillAlpha: 0.16 }],
        markers: [{ x: R, y: Math.min(curQ, 500), color: '#facc15', r: 6, label: 'Now' }],
      });

      drawBadge(ctx, xL, 28, 'No-slip wall: v(R) = 0   |   Parabolic peak: v(0) = v_max', '#fde68a');
    },
  };
}

