/* ==========================================================================
   mechanics.js — 10 Classical Mechanics Simulations (BSc 1st Year)
   ========================================================================== */

import { clamp, deg2rad, rad2deg, fmt, rk4, colormapCSS } from '../engine/math-utils.js';
import {
  COLORS, drawLabBg, drawStarfield, drawSphere3D, drawArrow,
  drawPlot, drawBarChart, drawGlassPanel, drawBadge, roundRectPath,
} from '../engine/ui-helpers.js';

export function createMechanicsSim(id) {
  switch (id) {
    case 'momentum': return linearAngularMomentum();
    case 'kepler': return keplerLaws();
    case 'energy': return kePeEnergy();
    case 'collision': return twoParticleCollision();
    case 'rocket': return rocketPropulsion();
    case 'cons-angular': return conservationAngularMomentum();
    case 'grav-field': return gravitationalField();
    case 'escape-vel': return escapeVelocity();
    case 'moment-inertia': return momentOfInertia();
    case 'inclined-plane': return inclinedPlane();
    default: return keplerLaws();
  }
}

/* ---------------- 1. Linear & Angular Momentum ---------------- */
function linearAngularMomentum() {
  return {
    hint: 'Observe how L = r × p stays perpendicular to the orbital plane',
    controls: [
      { key: 'mass', label: 'Mass (m)', min: 1, max: 10, step: 0.5, unit: 'kg', default: 3 },
      { key: 'speed', label: 'Speed (v)', min: 1, max: 12, step: 0.5, unit: 'm/s', default: 6 },
      { key: 'radius', label: 'Radius (r)', min: 1, max: 5, step: 0.2, unit: 'm', default: 3.2 },
      { key: 'angleDeg', label: 'Angle (r, v)', min: 15, max: 165, step: 5, unit: '°', default: 90 },
    ],
    toggles: [
      { key: 'showP', label: 'Linear Momentum p = mv', color: COLORS.momentum, default: true },
      { key: 'showR', label: 'Position Vector r', color: COLORS.field, default: true },
      { key: 'showTrail', label: 'Motion Trail', color: '#94a3b8', default: true },
    ],
    presets: [
      { label: 'Circular (90°)', values: { angleDeg: 90, speed: 6, radius: 3.2 } },
      { label: 'Oblique (45°)', values: { angleDeg: 45, speed: 7, radius: 3.4 } },
      { label: 'Heavy & Slow', values: { mass: 8, speed: 2.5, radius: 4, angleDeg: 90 } },
    ],
    theory: {
      equations: ['p = m · v', 'L = r × p = r · p · sin(θ)', 'τ = dL / dt = r × F'],
      concept: 'Linear momentum measures translational inertia (p = mv). Angular momentum measures rotational momentum about the origin O and depends on the perpendicular lever arm r⊥ = r sinθ between position r and velocity v.',
      tryThis: 'Change the angle (r, v) from 90° toward 15° and notice how L drops to r·p·sinθ even though both |r| and |p| remain unchanged.',
    },
    init(st) {
      st.theta = 0;
      st.trail = [];
    },
    step(dt, st) {
      const { radius, speed, angleDeg } = st.params;
      const sinA = Math.sin(deg2rad(angleDeg));
      const omega = (speed * sinA) / Math.max(radius, 0.5);
      st.theta += omega * dt * 0.45;
      const px = Math.cos(st.theta) * radius;
      const py = Math.sin(st.theta) * radius;
      if (st.t > 0) st.trail.push([px, py]);
      if (st.trail.length > 90) st.trail.shift();
    },
    readouts(st) {
      const { mass, speed, radius, angleDeg } = st.params;
      const p = mass * speed;
      const sinA = Math.sin(deg2rad(angleDeg));
      const rPerp = radius * sinA;
      const L = radius * p * sinA;
      return [
        { label: '|p| = mv', value: `${fmt(p)} kg·m/s`, color: COLORS.momentum },
        { label: '|L| = r×p', value: `${fmt(L)} kg·m²/s`, color: COLORS.gold },
        { label: 'r⊥ = r sinθ', value: `${fmt(rPerp)} m`, color: COLORS.field },
        { label: 'KE = ½mv²', value: `${fmt(0.5 * mass * speed * speed)} J`, color: COLORS.energyKE },
      ];
    },
    render(ctx, w, h, st) {
      drawLabBg(ctx, w, h, 'navy', 40);
      const { mass, speed, radius, angleDeg } = st.params;
      const cx = w * 0.36;
      const cy = h * 0.54;
      const scale = 38;
      const px = cx + Math.cos(st.theta) * radius * scale;
      const py = cy - Math.sin(st.theta) * radius * scale;

      // Subtle reference circle
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = 'rgba(148,163,184,0.28)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * scale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Trail
      if (st.toggles.showTrail && st.trail.length > 1) {
        ctx.save();
        for (let i = 1; i < st.trail.length; i++) {
          const a = i / st.trail.length;
          ctx.strokeStyle = `rgba(56, 189, 248, ${a * 0.6})`;
          ctx.lineWidth = 2.4 * a + 0.5;
          ctx.beginPath();
          ctx.moveTo(cx + st.trail[i - 1][0] * scale, cy - st.trail[i - 1][1] * scale);
          ctx.lineTo(cx + st.trail[i][0] * scale, cy - st.trail[i][1] * scale);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Origin O and L out-of-page indicator
      drawSphere3D(ctx, cx, cy, 10, '#f59e0b', '#fef08a', '#78350f', 0.35);
      ctx.fillStyle = '#fde68a';
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillText('O  (⊙ L out)', cx - 32, cy + 28);

      // Lever arm visual (r_perp)
      const rad = deg2rad(angleDeg);
      const vxDir = Math.cos(st.theta + rad);
      const vyDir = Math.sin(st.theta + rad);
      const rPerp = radius * Math.sin(rad);

      if (st.toggles.showR) {
        drawArrow(ctx, cx, cy, px, py, COLORS.field, 2.8, `r = ${fmt(radius, 1)} m`, 10, 16);
      }

      // Extended line of momentum for r_perp visualization
      ctx.save();
      ctx.setLineDash([3, 4]);
      ctx.strokeStyle = 'rgba(234,179,8,0.45)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(px - vxDir * 220, py + vyDir * 220);
      ctx.lineTo(px + vxDir * 140, py - vyDir * 140);
      ctx.stroke();
      // Drop perpendicular from O to line of action
      const proj = (cx - px) * vxDir + (cy - py) * (-vyDir);
      const footX = px + vxDir * proj;
      const footY = py - vyDir * proj;
      ctx.strokeStyle = '#eab308';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(footX, footY);
      ctx.stroke();
      ctx.restore();

      // Particle sphere
      const pr = 11 + mass * 1.1;
      drawSphere3D(ctx, px, py, pr, '#38bdf8', '#e0f2fe', '#0c4a6e', 0.28);

      // Momentum vector p
      const pVal = mass * speed;
      const pLen = clamp(pVal * 2.1, 24, 130);
      if (st.toggles.showP) {
        drawArrow(ctx, px, py, px + vxDir * pLen, py - vyDir * pLen, COLORS.momentum, 3.2, `p = ${fmt(pVal, 1)}`, 11, 20);
      }

      // Right-hand side bar chart & vector diagram panel
      const panelX = w * 0.68;
      drawBarChart(ctx, panelX, 26, w - panelX - 24, 210, 'Momentum Magnitudes', [
        { label: '|p|', value: pVal, color: COLORS.momentum },
        { label: '|L|', value: radius * pVal * Math.sin(rad), color: COLORS.gold },
        { label: 'r⊥×10', value: rPerp * 10, color: COLORS.field },
      ], Math.max(150, radius * pVal * 1.15));

      // Out-of-plane L visual gauge
      drawGlassPanel(ctx, panelX, 254, w - panelX - 24, 268, 'Direction of L = r × p');
      const gx = panelX + (w - panelX - 24) / 2;
      const gy = 398;
      const L = radius * pVal * Math.sin(rad);
      const gr = clamp(18 + L * 0.22, 20, 74);
      const g = ctx.createRadialGradient(gx, gy, 4, gx, gy, gr * 1.3);
      g.addColorStop(0, 'rgba(250,204,21,0.55)');
      g.addColorStop(1, 'rgba(250,204,21,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(gx, gy, gr * 1.3, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = COLORS.gold;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(gx, gy, gr, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = COLORS.gold;
      ctx.beginPath();
      ctx.arc(gx, gy, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fde68a';
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`L = ${fmt(L, 1)} kg·m²/s (+k̂)`, gx, gy + 98);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '500 10.5px "Inter", sans-serif';
      ctx.fillText('⊙ Out of screen (right-hand rule)', gx, 300);
    },
  };
}

/* ---------------- 2. Kepler's Laws ---------------- */
function keplerLaws() {
  return {
    hint: 'Enable Equal-Area Sweep to verify Kepler’s 2nd Law in real time',
    controls: [
      { key: 'a', label: 'Semi-major axis (a)', min: 0.7, max: 2.2, step: 0.05, unit: 'AU', default: 1.45 },
      { key: 'e', label: 'Eccentricity (e)', min: 0.0, max: 0.78, step: 0.02, unit: '', default: 0.52 },
      { key: 'sweepDt', label: 'Sweep Window', min: 0.2, max: 1.2, step: 0.05, unit: 's', default: 0.55 },
    ],
    toggles: [
      { key: 'showSweep', label: 'Equal-Area Wedges (2nd Law)', color: '#38bdf8', default: true },
      { key: 'showVecs', label: 'Velocity & Gravity Vectors', color: COLORS.velocity, default: true },
      { key: 'showAxes', label: 'Ellipse Axes & Foci', color: '#94a3b8', default: true },
    ],
    presets: [
      { label: 'Earth-like', values: { a: 1.0, e: 0.02 } },
      { label: 'Mars-like', values: { a: 1.52, e: 0.1 } },
      { label: 'Comet Orbit', values: { a: 1.8, e: 0.72 } },
    ],
    theory: {
      equations: [
        'r(θ) = a(1 − e²) / (1 + e cosθ)',
        'dA / dt = L / (2m) = constant',
        'T² / a³ = 4π² / (GM) = const',
      ],
      concept: 'Planets move along elliptical orbits with the Sun at one focus (1st Law). The radius vector sweeps equal areas in equal time intervals—moving faster at perihelion and slower at aphelion (2nd Law). The square of the period scales as the cube of the semi-major axis (3rd Law).',
      tryThis: 'Choose "Comet Orbit" (e = 0.72) and compare the thin long wedge at aphelion with the wide short wedge at perihelion—their areas match!',
    },
    init(st) {
      st.theta = 0.2;
      st.sectors = [];
      st.curSector = [];
      st.sectorTimer = 0;
      st.sectorHueIdx = 0;
    },
    step(dt, st) {
      const { a, e, sweepDt } = st.params;
      const GM = 4 * Math.PI * Math.PI * 0.25;
      const p = a * (1 - e * e);
      const r = p / (1 + e * Math.cos(st.theta));
      const hAng = Math.sqrt(GM * p);
      const dTheta = (hAng / (r * r)) * dt;
      st.theta += dTheta;

      if (st.toggles.showSweep) {
        st.curSector.push([r * Math.cos(st.theta), r * Math.sin(st.theta)]);
        st.sectorTimer += dt;
        if (st.sectorTimer >= sweepDt) {
          st.sectors.push({ pts: st.curSector, hue: (st.sectorHueIdx * 62 + 195) % 360 });
          st.sectorHueIdx++;
          if (st.sectors.length > 5) st.sectors.shift();
          st.curSector = [[r * Math.cos(st.theta), r * Math.sin(st.theta)]];
          st.sectorTimer = 0;
        }
      }
    },
    readouts(st) {
      const { a, e } = st.params;
      const GM = 4 * Math.PI * Math.PI * 0.25;
      const p = a * (1 - e * e);
      const r = p / (1 + e * Math.cos(st.theta));
      const v = Math.sqrt(GM * (2 / r - 1 / a));
      const T = Math.sqrt((4 * Math.PI * Math.PI * Math.pow(a, 3)) / GM);
      const dAdt = 0.5 * Math.sqrt(GM * p);
      return [
        { label: 'Distance r', value: `${fmt(r)} AU`, color: COLORS.field },
        { label: 'Speed v', value: `${fmt(v)} AU/yr`, color: COLORS.velocity },
        { label: 'Period T', value: `${fmt(T)} yr`, color: COLORS.gold },
        { label: 'dA/dt', value: `${fmt(dAdt)} AU²/yr`, color: '#a78bfa' },
        { label: 'T² / a³', value: `${fmt((T * T) / Math.pow(a, 3), 3)}`, color: '#e2e8f0', wide: true },
      ];
    },
    render(ctx, w, h, st) {
      drawLabBg(ctx, w, h, 'space', 0);
      drawStarfield(ctx, w, h, 130, 101);
      const { a, e } = st.params;
      const b = a * Math.sqrt(1 - e * e);
      const c = a * e;
      const scale = Math.min(w * 0.6, h * 0.72) / (2 * 2.25);
      const cx = w * 0.42;
      const cy = h * 0.51;
      // Sun at right focus (cx + c*scale, cy)
      const sunX = cx + c * scale;
      const sunY = cy;

      // Full ellipse
      ctx.save();
      ctx.strokeStyle = 'rgba(148,163,184,0.45)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(cx, cy, a * scale, b * scale, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Equal area sectors
      if (st.toggles.showSweep) {
        for (const sec of st.sectors) {
          if (sec.pts.length < 2) continue;
          ctx.fillStyle = `hsla(${sec.hue}, 82%, 58%, 0.28)`;
          ctx.strokeStyle = `hsla(${sec.hue}, 82%, 68%, 0.65)`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(sunX, sunY);
          for (const [px, py] of sec.pts) ctx.lineTo(sunX + px * scale, sunY - py * scale);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        if (st.curSector.length > 1) {
          ctx.fillStyle = 'rgba(56,189,248,0.22)';
          ctx.beginPath();
          ctx.moveTo(sunX, sunY);
          for (const [px, py] of st.curSector) ctx.lineTo(sunX + px * scale, sunY - py * scale);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Axes & foci
      if (st.toggles.showAxes) {
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(148,163,184,0.26)';
        ctx.beginPath();
        ctx.moveTo(cx - a * scale - 14, cy);
        ctx.lineTo(cx + a * scale + 14, cy);
        ctx.moveTo(cx, cy - b * scale - 10);
        ctx.lineTo(cx, cy + b * scale + 10);
        ctx.stroke();
        ctx.setLineDash([]);
        // Empty focus
        ctx.fillStyle = 'rgba(148,163,184,0.55)';
        ctx.beginPath();
        ctx.arc(cx - c * scale, cy, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '500 10px "JetBrains Mono", monospace';
        ctx.fillText('F₂', cx - c * scale - 14, cy - 8);
        ctx.fillText('Perihelion', cx + a * scale - 24, cy + 16);
        ctx.fillText('Aphelion', cx - a * scale - 22, cy + 16);
      }

      // Sun
      drawSphere3D(ctx, sunX, sunY, 20, '#f59e0b', '#fef9c3', '#9a3412', 0.45);

      // Planet position
      const pSemi = a * (1 - e * e);
      const r = pSemi / (1 + e * Math.cos(st.theta));
      const plX = sunX + r * Math.cos(st.theta) * scale;
      const plY = sunY - r * Math.sin(st.theta) * scale;

      // Radius vector
      ctx.strokeStyle = 'rgba(226,232,240,0.45)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(sunX, sunY);
      ctx.lineTo(plX, plY);
      ctx.stroke();

      if (st.toggles.showVecs) {
        const GM = 4 * Math.PI * Math.PI * 0.25;
        const vr = Math.sqrt(GM / pSemi) * e * Math.sin(st.theta);
        const vt = Math.sqrt(GM / pSemi) * (1 + e * Math.cos(st.theta));
        const vx = vr * Math.cos(st.theta) - vt * Math.sin(st.theta);
        const vy = vr * Math.sin(st.theta) + vt * Math.cos(st.theta);
        drawArrow(ctx, plX, plY, plX + vx * 12, plY - vy * 12, COLORS.velocity, 2.5, 'v', 9, 14);
        const gLen = clamp(42 / (r * r), 16, 75);
        drawArrow(ctx, plX, plY, plX - Math.cos(st.theta) * gLen, plY + Math.sin(st.theta) * gLen, COLORS.force, 2.2, 'F_g', 9, 14);
      }

      drawSphere3D(ctx, plX, plY, 11, '#38bdf8', '#e0f2fe', '#075985', 0.35);

      // Right panel: T² vs a³ law plot
      const pw = 218;
      const px = w - pw - 18;
      const curve = [];
      for (let aa = 0.4; aa <= 2.3; aa += 0.05) {
        curve.push([Math.pow(aa, 3), Math.pow(aa, 3)]);
      }
      drawPlot(ctx, px, 22, pw, 200, {
        title: 'Kepler’s 3rd Law (T² vs a³)',
        xLabel: 'a³ (AU³)', yLabel: 'T²',
        xMin: 0, xMax: 12, yMin: 0, yMax: 12,
        series: [{ data: curve, color: COLORS.gold, width: 2.2 }],
        markers: [{ x: Math.pow(a, 3), y: Math.pow(a, 3), color: '#38bdf8', r: 5, label: 'Now' }],
      });

      ctx.restore();
    },
  };
}

/* ---------------- 3. KE & PE Energy (Roller Track) ---------------- */
function kePeEnergy() {
  const trackY = (x) => 0.38 + 0.32 * Math.cos(x * 1.15) - 0.14 * Math.sin(x * 2.1) + 0.06 * x * x;
  const trackDY = (x) => -0.32 * 1.15 * Math.sin(x * 1.15) - 0.14 * 2.1 * Math.cos(x * 2.1) + 0.12 * x;

  return {
    hint: 'Click or drag the glowing ball along the track to release it anywhere',
    draggable: true,
    controls: [
      { key: 'mass', label: 'Mass (m)', min: 1, max: 10, step: 0.5, unit: 'kg', default: 4 },
      { key: 'g', label: 'Gravity (g)', min: 1.6, max: 20, step: 0.2, unit: 'm/s²', default: 9.8 },
      { key: 'friction', label: 'Friction (μ)', min: 0, max: 0.25, step: 0.01, unit: '', default: 0 },
    ],
    toggles: [
      { key: 'showPie', label: 'Energy Pie Above Ball', color: COLORS.energyKE, default: true },
      { key: 'showVel', label: 'Velocity Vector', color: COLORS.velocity, default: true },
    ],
    presets: [
      { label: 'Ideal (Zero Friction)', values: { friction: 0, g: 9.8 } },
      { label: 'Damped Track', values: { friction: 0.12, g: 9.8 } },
      { label: 'Moon Gravity', values: { g: 1.6, friction: 0 } },
    ],
    theory: {
      equations: ['KE = ½ m v²', 'PE = m g h', 'E_total = KE + PE + E_th = const'],
      concept: 'In a conservative field with zero friction, mechanical energy (KE + PE) remains strictly constant—kinetic energy rises wherever potential energy drops. With friction present, mechanical energy converts irreversibly into thermal energy E_th.',
      tryThis: 'Drag the ball high onto the left peak with friction = 0.08 and watch the orange Thermal bar climb until the ball settles at the minimum.',
    },
    init(st) {
      st.x = -2.35;
      st.vx = 0;
      st.eth = 0;
      st.dragging = false;
      st.maxE = st.params.mass * st.params.g * (trackY(-2.35) * 8);
    },
    onPointerDown(px, py, w, h, st) {
      const worldX = ((px - w * 0.36) / 96);
      if (worldX > -2.8 && worldX < 2.8) {
        st.dragging = true;
        st.x = clamp(worldX, -2.55, 2.55);
        st.vx = 0;
        st.eth = 0;
        st.maxE = Math.max(st.params.mass * st.params.g * (trackY(st.x) * 8), 1);
      }
    },
    onPointerMove(px, py, w, h, st) {
      if (!st.dragging) return;
      st.x = clamp((px - w * 0.36) / 96, -2.55, 2.55);
      st.vx = 0;
      st.eth = 0;
      st.maxE = Math.max(st.params.mass * st.params.g * (trackY(st.x) * 8), 1);
    },
    onPointerUp(st) { st.dragging = false; },
    step(dt, st) {
      if (st.dragging) return;
      const { g, friction, mass } = st.params;
      const sub = 8;
      const hdt = dt / sub;
      for (let i = 0; i < sub; i++) {
        const slope = trackDY(st.x);
        const norm = Math.sqrt(1 + slope * slope);
        const sinA = slope / norm;
        const cosA = 1 / norm;
        const at = -g * sinA * 0.25;
        let ds = st.vx * norm;
        const fricA = ds !== 0 ? -Math.sign(ds) * friction * g * cosA * 0.3 : 0;
        ds += (at + fricA) * hdt;
        st.x += (ds / norm) * hdt;
        st.vx = ds / norm;
        if (Math.abs(fricA) > 0 && Math.abs(ds) > 0.001) {
          st.eth += Math.abs(mass * friction * g * cosA * 0.3 * ds * hdt) * 8;
        }
        if (st.x < -2.65) { st.x = -2.65; st.vx = Math.abs(st.vx) * 0.85; }
        if (st.x > 2.65) { st.x = 2.65; st.vx = -Math.abs(st.vx) * 0.85; }
      }
    },
    readouts(st) {
      const { mass, g } = st.params;
      const hVal = Math.max(0, trackY(st.x) * 8);
      const slope = trackDY(st.x);
      const v = Math.abs(st.vx) * Math.sqrt(1 + slope * slope) * 2.8;
      const pe = mass * g * hVal;
      const ke = 0.5 * mass * v * v;
      return [
        { label: 'KE = ½mv²', value: `${fmt(ke, 1)} J`, color: COLORS.energyKE },
        { label: 'PE = mgh', value: `${fmt(pe, 1)} J`, color: COLORS.energyPE },
        { label: 'Thermal E_th', value: `${fmt(st.eth, 1)} J`, color: COLORS.energyTh },
        { label: 'Total E', value: `${fmt(ke + pe + st.eth, 1)} J`, color: '#e2e8f0' },
      ];
    },
    render(ctx, w, h, st) {
      drawLabBg(ctx, w, h, 'slate', 36);
      const ox = w * 0.36;
      const oy = h * 0.86;
      const sx = 96;
      const sy = 380;

      // Ground line (h = 0)
      ctx.strokeStyle = 'rgba(148,163,184,0.35)';
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(24, oy);
      ctx.lineTo(w * 0.67, oy);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.fillText('Reference h = 0 m', 30, oy + 16);

      // Filled track support
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(ox - 2.75 * sx, oy);
      for (let x = -2.75; x <= 2.75; x += 0.04) {
        ctx.lineTo(ox + x * sx, oy - trackY(x) * sy);
      }
      ctx.lineTo(ox + 2.75 * sx, oy);
      ctx.closePath();
      const fillG = ctx.createLinearGradient(0, oy - 360, 0, oy);
      fillG.addColorStop(0, 'rgba(30, 58, 138, 0.35)');
      fillG.addColorStop(1, 'rgba(15, 23, 42, 0.65)');
      ctx.fillStyle = fillG;
      ctx.fill();

      // Track rail
      ctx.beginPath();
      for (let x = -2.75; x <= 2.75; x += 0.03) {
        const px = ox + x * sx;
        const py = oy - trackY(x) * sy;
        if (x === -2.75) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4.5;
      ctx.stroke();
      ctx.restore();

      const bx = ox + st.x * sx;
      const by = oy - trackY(st.x) * sy - 14;
      const slope = trackDY(st.x);
      const { mass, g } = st.params;
      const hVal = Math.max(0, trackY(st.x) * 8);
      const v = Math.abs(st.vx) * Math.sqrt(1 + slope * slope) * 2.8;
      const pe = mass * g * hVal;
      const ke = 0.5 * mass * v * v;
      const tot = Math.max(ke + pe + st.eth, 1);

      // Height dashed marker
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = 'rgba(59,130,246,0.55)';
      ctx.beginPath();
      ctx.moveTo(bx, by + 14);
      ctx.lineTo(bx, oy);
      ctx.stroke();
      ctx.restore();

      drawSphere3D(ctx, bx, by, 14 + mass * 0.4, '#f97316', '#ffedd5', '#7c2d12', 0.3);

      if (st.toggles.showVel && Math.abs(st.vx) > 0.05) {
        const dir = Math.sign(st.vx);
        const norm = Math.sqrt(1 + slope * slope);
        const len = clamp(v * 6, 12, 85);
        drawArrow(ctx, bx, by, bx + (dir * len) / norm, by - (dir * slope * len) / norm, COLORS.velocity, 2.5, 'v');
      }

      // Mini Pie Chart
      if (st.toggles.showPie) {
        const pr = 19;
        const pcx = bx;
        const pcy = by - 38;
        let a0 = -Math.PI / 2;
        const slices = [
          { v: ke, c: COLORS.energyKE },
          { v: pe, c: COLORS.energyPE },
          { v: st.eth, c: COLORS.energyTh },
        ];
        for (const s of slices) {
          if (s.v <= 0) continue;
          const da = (s.v / tot) * Math.PI * 2;
          ctx.fillStyle = s.c;
          ctx.beginPath();
          ctx.moveTo(pcx, pcy);
          ctx.arc(pcx, pcy, pr, a0, a0 + da);
          ctx.closePath();
          ctx.fill();
          a0 += da;
        }
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(pcx, pcy, pr, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Energy Bar Chart
      drawBarChart(ctx, w * 0.69, 28, w * 0.285, h - 56, 'Energy Conservation', [
        { label: 'KE', value: ke, color: COLORS.energyKE },
        { label: 'PE', value: pe, color: COLORS.energyPE },
        { label: 'Th', value: st.eth, color: COLORS.energyTh },
        { label: 'Tot', value: tot, color: '#cbd5e1' },
      ], Math.max(st.maxE * 1.15, tot * 1.05));
    },
  };
}

/* ---------------- 4. Collision of Two Particles ---------------- */
function twoParticleCollision() {
  return {
    hint: 'Compare elastic (e = 1) vs perfectly inelastic (e = 0) collisions',
    controls: [
      { key: 'm1', label: 'Mass m₁', min: 1, max: 10, step: 0.5, unit: 'kg', default: 3 },
      { key: 'u1', label: 'Initial v₁', min: -8, max: 10, step: 0.5, unit: 'm/s', default: 5 },
      { key: 'm2', label: 'Mass m₂', min: 1, max: 10, step: 0.5, unit: 'kg', default: 4 },
      { key: 'u2', label: 'Initial v₂', min: -10, max: 8, step: 0.5, unit: 'm/s', default: -2 },
      { key: 'e', label: 'Restitution (e)', min: 0, max: 1, step: 0.05, unit: '', default: 1.0 },
    ],
    toggles: [
      { key: 'showP', label: 'Momentum Vectors', color: COLORS.momentum, default: true },
      { key: 'showCOM', label: 'Center of Mass Marker', color: COLORS.gold, default: true },
    ],
    presets: [
      { label: 'Elastic Equal', values: { m1: 4, m2: 4, u1: 5, u2: 0, e: 1 } },
      { label: 'Perfect Inelastic', values: { m1: 4, m2: 4, u1: 6, u2: -2, e: 0 } },
      { label: 'Heavy Hits Light', values: { m1: 9, m2: 2, u1: 4, u2: -1, e: 0.95 } },
    ],
    theory: {
      equations: [
        'm₁u₁ + m₂u₂ = m₁v₁ + m₂v₂',
        'e = (v₂ − v₁) / (u₁ − u₂)',
        'ΔKE = −½ μ (1 − e²)(u₁ − u₂)²',
      ],
      concept: 'Total linear momentum is ALWAYS conserved in an isolated two-particle collision regardless of elasticity. Kinetic energy is strictly conserved only when the coefficient of restitution e = 1 (elastic collision).',
      tryThis: 'Set m₁ = m₂ = 4 kg, u₁ = 5 m/s, u₂ = 0, e = 1. Watch Particle 1 come to a dead stop while transferring 100% of its momentum to Particle 2!',
    },
    init(st) {
      st.x1 = -240; st.v1 = st.params.u1;
      st.x2 = 180; st.v2 = st.params.u2;
      st.collided = false;
      st.flash = 0;
      st.ke0 = 0.5 * st.params.m1 * st.v1 ** 2 + 0.5 * st.params.m2 * st.v2 ** 2;
    },
    step(dt, st) {
      const { m1, m2, e } = st.params;
      const r1 = 16 + m1 * 2.1;
      const r2 = 16 + m2 * 2.1;
      const sc = 36;
      st.x1 += st.v1 * sc * dt;
      st.x2 += st.v2 * sc * dt;
      st.flash = Math.max(0, st.flash - dt * 3);

      // Collision check
      if (st.x2 - st.x1 <= r1 + r2 && st.v1 > st.v2) {
        const v1New = (m1 * st.v1 + m2 * st.v2 - m2 * e * (st.v1 - st.v2)) / (m1 + m2);
        const v2New = (m1 * st.v1 + m2 * st.v2 + m1 * e * (st.v1 - st.v2)) / (m1 + m2);
        st.v1 = v1New;
        st.v2 = v2New;
        const overlap = r1 + r2 - (st.x2 - st.x1);
        st.x1 -= overlap * 0.5;
        st.x2 += overlap * 0.5;
        st.collided = true;
        st.flash = 1;
      }
      // Bounce gently off frame walls
      if (st.x1 < -390) { st.x1 = -390; st.v1 = Math.abs(st.v1); }
      if (st.x2 > 390) { st.x2 = 390; st.v2 = -Math.abs(st.v2); }
    },
    readouts(st) {
      const { m1, m2 } = st.params;
      const pTot = m1 * st.v1 + m2 * st.v2;
      const ke = 0.5 * m1 * st.v1 ** 2 + 0.5 * m2 * st.v2 ** 2;
      return [
        { label: 'v₁ (blue)', value: `${fmt(st.v1)} m/s`, color: '#38bdf8' },
        { label: 'v₂ (coral)', value: `${fmt(st.v2)} m/s`, color: '#fb7185' },
        { label: 'Total P', value: `${fmt(pTot)} kg·m/s`, color: COLORS.momentum },
        { label: 'Total KE', value: `${fmt(ke)} J`, color: COLORS.energyKE },
      ];
    },
    render(ctx, w, h, st) {
      drawLabBg(ctx, w, h, 'navy', 40);
      const { m1, m2 } = st.params;
      const cy = h * 0.42;
      const cx = w * 0.5;
      const r1 = 16 + m1 * 2.1;
      const r2 = 16 + m2 * 2.1;

      // Track rail
      const railY = cy + 56;
      const g = ctx.createLinearGradient(0, railY, 0, railY + 20);
      g.addColorStop(0, '#334155');
      g.addColorStop(1, '#0f172a');
      ctx.fillStyle = g;
      roundRectPath(ctx, 36, railY, w - 72, 16, 6);
      ctx.fill();

      // Impact glow
      if (st.flash > 0) {
        const ix = (cx + st.x1 + r1 + cx + st.x2 - r2) / 2;
        const ig = ctx.createRadialGradient(ix, cy, 4, ix, cy, 85);
        ig.addColorStop(0, `rgba(254,240,138,${st.flash * 0.9})`);
        ig.addColorStop(1, 'rgba(254,240,138,0)');
        ctx.fillStyle = ig;
        ctx.beginPath();
        ctx.arc(ix, cy, 85, 0, Math.PI * 2);
        ctx.fill();
      }

      const x1 = cx + st.x1;
      const x2 = cx + st.x2;
      drawSphere3D(ctx, x1, cy, r1, '#38bdf8', '#e0f2fe', '#0c4a6e', 0.25);
      drawSphere3D(ctx, x2, cy, r2, '#fb7185', '#ffe4e6', '#881337', 0.25);

      ctx.fillStyle = '#fff';
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`m₁`, x1, cy);
      ctx.fillText(`m₂`, x2, cy);

      if (st.toggles.showP) {
        const p1 = m1 * st.v1;
        const p2 = m2 * st.v2;
        drawArrow(ctx, x1, cy - r1 - 14, x1 + clamp(p1 * 3.5, -130, 130), cy - r1 - 14, COLORS.field, 2.8, `p₁=${fmt(p1, 1)}`, 9, 18);
        drawArrow(ctx, x2, cy - r2 - 14, x2 + clamp(p2 * 3.5, -130, 130), cy - r2 - 14, '#fb7185', 2.8, `p₂=${fmt(p2, 1)}`, 9, 18);
      }

      if (st.toggles.showCOM) {
        const comX = cx + (m1 * st.x1 + m2 * st.x2) / (m1 + m2);
        ctx.strokeStyle = COLORS.gold;
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(comX, cy - 60);
        ctx.lineTo(comX, railY + 26);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = COLORS.gold;
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.fillText('COM', comX, railY + 38);
      }

      // Bottom Energy & Momentum comparison bars
      const ke1 = 0.5 * m1 * st.v1 ** 2;
      const ke2 = 0.5 * m2 * st.v2 ** 2;
      const maxKE = Math.max(st.ke0 * 1.15, ke1 + ke2, 10);
      drawBarChart(ctx, 40, h - 196, w * 0.44, 170, 'Kinetic Energy Comparison', [
        { label: 'KE₁', value: ke1, color: '#38bdf8' },
        { label: 'KE₂', value: ke2, color: '#fb7185' },
        { label: 'KE_tot', value: ke1 + ke2, color: COLORS.energyKE },
        { label: 'KE₀', value: st.ke0, color: '#94a3b8' },
      ], maxKE);

      const p1 = m1 * st.v1;
      const p2 = m2 * st.v2;
      drawBarChart(ctx, w * 0.52, h - 196, w * 0.44, 170, 'Momentum Magnitudes', [
        { label: '|p₁|', value: Math.abs(p1), color: '#38bdf8' },
        { label: '|p₂|', value: Math.abs(p2), color: '#fb7185' },
        { label: '|P_tot|', value: Math.abs(p1 + p2), color: COLORS.momentum },
      ], Math.max(Math.abs(p1) + Math.abs(p2), 20));
    },
  };
}

/* ---------------- 5. Rocket Propulsion ---------------- */
function rocketPropulsion() {
  return {
    hint: 'Watch thrust accelerate the rocket faster as fuel mass depletes',
    controls: [
      { key: 've', label: 'Exhaust Velocity (v_e)', min: 600, max: 3500, step: 100, unit: 'm/s', default: 2000 },
      { key: 'burnRate', label: 'Burn Rate (dm/dt)', min: 2, max: 25, step: 1, unit: 'kg/s', default: 10 },
      { key: 'fuelMass', label: 'Fuel Mass', min: 100, max: 600, step: 20, unit: 'kg', default: 360 },
      { key: 'dryMass', label: 'Dry Mass', min: 60, max: 300, step: 20, unit: 'kg', default: 120 },
    ],
    toggles: [
      { key: 'gravity', label: 'Include Earth Gravity (g)', color: COLORS.force, default: true },
    ],
    presets: [
      { label: 'High-ISP Thruster', values: { ve: 3200, burnRate: 6, fuelMass: 300 } },
      { label: 'Heavy Booster', values: { ve: 2100, burnRate: 20, fuelMass: 520, dryMass: 140 } },
    ],
    theory: {
      equations: [
        'F_thrust = v_e · |dm/dt|',
        'v(t) = v_e · ln(m₀ / m(t)) − g·t',
        'a(t) = F_thrust / m(t) − g',
      ],
      concept: 'A rocket accelerates by ejecting propellant mass backward at speed v_e. Because total mass m(t) continuously shrinks while thrust stays constant, acceleration climbs sharply right before burnout.',
      tryThis: 'Toggle Earth Gravity off to see pure Tsiolkovsky delta-v, then notice why higher mass ratio m₀/m_f yields exponentially greater speed.',
    },
    init(st) {
      st.mass = st.params.dryMass + st.params.fuelMass;
      st.vel = 0;
      st.alt = 0;
      st.histV = [];
      st.histA = [];
      st.particles = [];
    },
    step(dt, st) {
      const { ve, burnRate, dryMass } = st.params;
      const g = st.toggles.gravity ? 9.81 : 0;
      const burning = st.mass > dryMass + 0.1;
      const dm = burning ? Math.min(burnRate * dt, st.mass - dryMass) : 0;
      const thrust = burning ? ve * burnRate : 0;
      const acc = thrust / st.mass - g;
      if (st.alt <= 0 && acc < 0 && st.vel <= 0) {
        st.vel = 0;
      } else {
        st.mass -= dm;
        st.vel += acc * dt;
        st.alt = Math.max(0, st.alt + st.vel * dt);
      }

      if (st.histV.length === 0 || st.t - st.histV[st.histV.length - 1][0] > 0.15) {
        st.histV.push([st.t, st.vel]);
        st.histA.push([st.t, acc]);
        if (st.histV.length > 180) { st.histV.shift(); st.histA.shift(); }
      }

      if (burning) {
        for (let i = 0; i < 4; i++) {
          st.particles.push({
            x: (Math.random() - 0.5) * 14,
            y: 0,
            vx: (Math.random() - 0.5) * 45,
            vy: 120 + Math.random() * 140,
            life: 1,
          });
        }
      }
      for (const p of st.particles) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt * 2.2;
      }
      st.particles = st.particles.filter((p) => p.life > 0);
    },
    readouts(st) {
      const { ve, burnRate, dryMass } = st.params;
      const burning = st.mass > dryMass + 0.1;
      const g = st.toggles.gravity ? 9.81 : 0;
      const thrust = burning ? ve * burnRate : 0;
      const acc = thrust / st.mass - g;
      return [
        { label: 'Velocity v', value: `${fmt(st.vel, 1)} m/s`, color: COLORS.velocity },
        { label: 'Altitude h', value: `${fmt(st.alt / 1000, 2)} km`, color: COLORS.field },
        { label: 'Mass m(t)', value: `${fmt(st.mass, 0)} kg`, color: COLORS.gold },
        { label: 'Accel a(t)', value: `${fmt(acc, 1)} m/s²`, color: COLORS.accel },
        { label: 'Thrust F', value: `${fmt(thrust / 1000, 1)} kN`, color: COLORS.force, wide: true },
      ];
    },
    render(ctx, w, h, st) {
      drawLabBg(ctx, w, h, 'space', 0);
      drawStarfield(ctx, w, h, 100, 202);
      const { dryMass, fuelMass } = st.params;
      const fuelFrac = clamp((st.mass - dryMass) / Math.max(fuelMass, 1), 0, 1);
      const altNorm = clamp(st.alt / 18000, 0, 1);

      // Atmosphere glow fading with altitude
      const sky = ctx.createLinearGradient(0, h, 0, 0);
      sky.addColorStop(0, `rgba(14, 165, 233, ${0.38 * (1 - altNorm)})`);
      sky.addColorStop(1, 'rgba(14, 165, 233, 0)');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w * 0.45, h);

      // Launch pad receding
      const rx = w * 0.24;
      const ry = h * 0.56 - altNorm * 130;
      const groundY = h * 0.72 + altNorm * 180;
      if (groundY < h + 40) {
        ctx.fillStyle = '#334155';
        ctx.fillRect(20, groundY, w * 0.4, h - groundY + 40);
      }

      // Exhaust plume particles
      for (const p of st.particles) {
        const a = clamp(p.life, 0, 1);
        ctx.fillStyle = a > 0.6 ? `rgba(254,240,138,${a})` : `rgba(249,115,22,${a * 0.9})`;
        ctx.beginPath();
        ctx.arc(rx + p.x, ry + 56 + p.y, 4 + (1 - a) * 14, 0, Math.PI * 2);
        ctx.fill();
      }

      // Rocket body (metallic shaded)
      ctx.save();
      ctx.translate(rx, ry);
      const bodyG = ctx.createLinearGradient(-22, 0, 22, 0);
      bodyG.addColorStop(0, '#94a3b8');
      bodyG.addColorStop(0.35, '#f8fafc');
      bodyG.addColorStop(1, '#475569');
      // Fins
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(-18, 30); ctx.lineTo(-34, 54); ctx.lineTo(-18, 52); ctx.closePath();
      ctx.moveTo(18, 30); ctx.lineTo(34, 54); ctx.lineTo(18, 52); ctx.closePath();
      ctx.fill();
      // Main cylinder
      roundRectPath(ctx, -18, -32, 36, 84, 5);
      ctx.fillStyle = bodyG;
      ctx.fill();
      // Fuel tank window
      roundRectPath(ctx, -10, -8, 20, 46, 3);
      ctx.fillStyle = '#0f172a';
      ctx.fill();
      const fh = 42 * fuelFrac;
      ctx.fillStyle = '#f97316';
      roundRectPath(ctx, -8, 36 - fh, 16, fh, 2);
      ctx.fill();
      // Nose cone
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(-18, -30);
      ctx.quadraticCurveTo(0, -86, 18, -30);
      ctx.closePath();
      ctx.fill();
      // Nozzle
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.moveTo(-12, 52); ctx.lineTo(12, 52); ctx.lineTo(16, 62); ctx.lineTo(-16, 62); ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Right side telemetry plots
      const px = w * 0.46;
      const pw = w * 0.51;
      const maxT = Math.max(15, st.t + 2);
      const maxV = Math.max(1200, ...st.histV.map((p) => p[1]), 100) * 1.1;
      drawPlot(ctx, px, 26, pw, 232, {
        title: 'Velocity v(t) [m/s]',
        xLabel: 'Time (s)', yLabel: 'v',
        xMin: 0, xMax: maxT, yMin: 0, yMax: maxV,
        series: [{ data: st.histV, color: COLORS.velocity, width: 2.6, fillAlpha: 0.14 }],
      });
      const maxA = Math.max(60, ...st.histA.map((p) => p[1]), 10) * 1.15;
      drawPlot(ctx, px, 282, pw, 232, {
        title: 'Acceleration a(t) [m/s²] — Rises as Fuel Burns',
        xLabel: 'Time (s)', yLabel: 'a',
        xMin: 0, xMax: maxT, yMin: -15, yMax: maxA,
        series: [{ data: st.histA, color: COLORS.accel, width: 2.6, fillAlpha: 0.14 }],
      });
    },
  };
}

/* ---------------- 6. Conservation of Angular Momentum ---------------- */
function conservationAngularMomentum() {
  return {
    hint: 'Decrease radius r to watch angular speed ω surge while L remains constant',
    controls: [
      { key: 'r', label: 'Arm Radius (r)', min: 0.35, max: 2.0, step: 0.05, unit: 'm', default: 1.5 },
      { key: 'm', label: 'Each Mass (m)', min: 1, max: 10, step: 0.5, unit: 'kg', default: 4 },
      { key: 'I0', label: 'Platform I₀', min: 1, max: 10, step: 0.5, unit: 'kg·m²', default: 2.5 },
      { key: 'L', label: 'Conserved L', min: 5, max: 80, step: 1, unit: 'kg·m²/s', default: 30 },
    ],
    toggles: [
      { key: 'showVel', label: 'Tangential Velocity Vectors', color: COLORS.velocity, default: true },
    ],
    presets: [
      { label: 'Arms Wide', values: { r: 1.9, L: 30 } },
      { label: 'Arms Tucked (Fast!)', values: { r: 0.45, L: 30 } },
    ],
    theory: {
      equations: ['I = I₀ + 2 m r²', 'L = I · ω = constant', 'KE_rot = ½ I ω² = L² / (2I)'],
      concept: 'With zero external torque, angular momentum L = Iω stays strictly conserved. Pulling the masses inward cuts moment of inertia I sharply, causing ω to rise dramatically and rotational kinetic energy to increase (from internal muscular work!).',
      tryThis: 'Slide Arm Radius from 1.9 m down to 0.4 m and watch both ω and the green Rotational KE bar climb sharply while L stays flat.',
    },
    init(st) { st.angle = 0; },
    step(dt, st) {
      const I = st.params.I0 + 2 * st.params.m * st.params.r ** 2;
      const omega = st.params.L / I;
      st.angle += omega * dt * 0.9;
    },
    readouts(st) {
      const { r, m, I0, L } = st.params;
      const I = I0 + 2 * m * r * r;
      const omega = L / I;
      const ke = 0.5 * I * omega * omega;
      return [
        { label: 'Inertia I', value: `${fmt(I)} kg·m²`, color: COLORS.field },
        { label: 'Speed ω', value: `${fmt(omega)} rad/s`, color: COLORS.velocity },
        { label: 'L = Iω', value: `${fmt(L)} kg·m²/s`, color: COLORS.gold },
        { label: 'KE_rot', value: `${fmt(ke)} J`, color: COLORS.energyKE },
      ];
    },
    render(ctx, w, h, st) {
      drawLabBg(ctx, w, h, 'navy', 40);
      const { r, m, I0, L } = st.params;
      const I = I0 + 2 * m * r * r;
      const omega = L / I;
      const cx = w * 0.35;
      const cy = h * 0.52;
      const sc = 105;

      // Rotating platform disc
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(st.angle);
      const dg = ctx.createRadialGradient(0, 0, 12, 0, 0, 215);
      dg.addColorStop(0, '#334155');
      dg.addColorStop(0.85, '#1e293b');
      dg.addColorStop(1, '#0f172a');
      ctx.fillStyle = dg;
      ctx.beginPath();
      ctx.arc(0, 0, 215, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(56,189,248,0.4)';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Radial grooves
      ctx.strokeStyle = 'rgba(148,163,184,0.22)';
      ctx.lineWidth = 2;
      for (let a = 0; a < 4; a++) {
        ctx.beginPath();
        ctx.moveTo(Math.cos(a * Math.PI / 2) * 20, Math.sin(a * Math.PI / 2) * 20);
        ctx.lineTo(Math.cos(a * Math.PI / 2) * 205, Math.sin(a * Math.PI / 2) * 205);
        ctx.stroke();
      }
      // Connecting steel rod
      ctx.fillStyle = '#94a3b8';
      roundRectPath(ctx, -r * sc, -6, 2 * r * sc, 12, 5);
      ctx.fill();

      const mr = 14 + m * 1.4;
      drawSphere3D(ctx, -r * sc, 0, mr, '#38bdf8', '#e0f2fe', '#075985', 0.3);
      drawSphere3D(ctx, r * sc, 0, mr, '#a78bfa', '#ede9fe', '#4c1d95', 0.3);
      drawSphere3D(ctx, 0, 0, 14, '#f59e0b', '#fef08a', '#78350f', 0.25);
      ctx.restore();

      if (st.toggles.showVel) {
        const vx = -Math.sin(st.angle) * clamp(omega * r * 14, 18, 95);
        const vy = Math.cos(st.angle) * clamp(omega * r * 14, 18, 95);
        const px1 = cx + Math.cos(st.angle) * r * sc;
        const py1 = cy + Math.sin(st.angle) * r * sc;
        const px2 = cx - Math.cos(st.angle) * r * sc;
        const py2 = cy - Math.sin(st.angle) * r * sc;
        drawArrow(ctx, px1, py1, px1 + vx, py1 + vy, COLORS.velocity, 2.8, 'v');
        drawArrow(ctx, px2, py2, px2 - vx, py2 - vy, COLORS.velocity, 2.8, 'v');
      }

      // Live bars
      const ke = 0.5 * I * omega * omega;
      drawBarChart(ctx, w * 0.68, 36, w * 0.29, h - 72, 'Conserved vs Changing', [
        { label: 'L', value: L, color: COLORS.gold },
        { label: 'I', value: I * 2, color: COLORS.field },
        { label: 'ω×5', value: omega * 5, color: COLORS.velocity },
        { label: 'KE', value: ke * 0.5, color: '#a78bfa' },
      ], Math.max(85, L * 1.2, ke * 0.6));
    },
  };
}

/* ---------------- 7. Gravitational Potential & Field ---------------- */
function gravitationalField() {
  return {
    hint: 'Drag either planet directly on the heatmap to reshape equipotential contours',
    draggable: true,
    controls: [
      { key: 'm1', label: 'Mass M₁', min: 1, max: 10, step: 0.5, unit: 'M⊕', default: 5 },
      { key: 'm2', label: 'Mass M₂', min: 0, max: 10, step: 0.5, unit: 'M⊕', default: 3 },
    ],
    toggles: [
      { key: 'showVecs', label: 'Field Vectors g = −∇V', color: '#e2e8f0', default: true },
      { key: 'showGraph', label: 'Potential V(x) Cut Graph', color: COLORS.field, default: true },
    ],
    presets: [
      { label: 'Single Planet', values: { m1: 6, m2: 0 } },
      { label: 'Equal Binary', values: { m1: 5, m2: 5 } },
      { label: 'Earth–Moon', values: { m1: 8, m2: 1.5 } },
    ],
    theory: {
      equations: ['V(r) = −GM / r', 'g(r) = −∇V = −(GM / r²) r̂', 'g ⊥ equipotential surfaces'],
      concept: 'Gravitational potential V is always negative (zero at infinity) creating a "potential well" around mass. The field vector g points straight downhill along the steepest potential gradient, perpendicular to every equipotential ring.',
      tryThis: 'Enable "Equal Binary" and locate the Lagrange saddle point between both masses where field arrows shrink to zero!',
    },
    init(st) {
      st.b1 = { x: 0.36, y: 0.44 };
      st.b2 = { x: 0.66, y: 0.44 };
      st.dragIdx = -1;
      st.off = null;
    },
    onPointerDown(px, py, w, h, st) {
      const d1 = Math.hypot(px - st.b1.x * w, py - st.b1.y * h);
      const d2 = st.params.m2 > 0 ? Math.hypot(px - st.b2.x * w, py - st.b2.y * h) : 999;
      if (d1 < 36) st.dragIdx = 0;
      else if (d2 < 36) st.dragIdx = 1;
    },
    onPointerMove(px, py, w, h, st) {
      if (st.dragIdx === 0) { st.b1.x = clamp(px / w, 0.08, 0.92); st.b1.y = clamp(py / h, 0.1, 0.72); }
      if (st.dragIdx === 1) { st.b2.x = clamp(px / w, 0.08, 0.92); st.b2.y = clamp(py / h, 0.1, 0.72); }
    },
    onPointerUp(st) { st.dragIdx = -1; },
    step() {},
    readouts(st) {
      const { m1, m2 } = st.params;
      const d = Math.hypot((st.b1.x - st.b2.x) * 10, (st.b1.y - st.b2.y) * 6.2);
      return [
        { label: 'M₁', value: `${fmt(m1, 1)} M⊕`, color: '#38bdf8' },
        { label: 'M₂', value: `${fmt(m2, 1)} M⊕`, color: '#f59e0b' },
        { label: 'Separation', value: `${fmt(d)} R`, color: '#e2e8f0' },
        { label: 'U_pair', value: `${fmt(-(m1 * m2) / Math.max(d, 0.5), 2)}`, color: '#fb7185' },
      ];
    },
    render(ctx, w, h, st) {
      const { m1, m2 } = st.params;
      const x1 = st.b1.x * w, y1 = st.b1.y * h;
      const x2 = st.b2.x * w, y2 = st.b2.y * h;

      // Coarse pixel heatmap + equipotential contour bands
      const cell = 6;
      for (let py = 0; py < h; py += cell) {
        for (let px = 0; px < w; px += cell) {
          const r1 = Math.hypot(px - x1, py - y1) + 18;
          const r2 = Math.hypot(px - x2, py - y2) + 18;
          const V = -(m1 * 180) / r1 - (m2 * 180) / r2;
          const t = clamp(1 + V / 28, 0, 1);
          const contour = Math.abs((V * 0.45) - Math.round(V * 0.45)) < 0.045;
          ctx.fillStyle = contour ? 'rgba(255,255,255,0.22)' : colormapCSS(t, 'viridis');
          ctx.fillRect(px, py, cell, cell);
        }
      }

      if (st.toggles.showVecs) {
        const step = 46;
        for (let py = 26; py < h - (st.toggles.showGraph ? 140 : 10); py += step) {
          for (let px = 26; px < w - 10; px += step) {
            const dx1 = x1 - px, dy1 = y1 - py;
            const d1 = Math.hypot(dx1, dy1);
            const dx2 = x2 - px, dy2 = y2 - py;
            const d2 = Math.hypot(dx2, dy2);
            if (d1 < 28 || (m2 > 0 && d2 < 28)) continue;
            const gx = (m1 * dx1) / Math.pow(d1 + 10, 3) + (m2 * dx2) / Math.pow(d2 + 10, 3);
            const gy = (m1 * dy1) / Math.pow(d1 + 10, 3) + (m2 * dy2) / Math.pow(d2 + 10, 3);
            const gm = Math.hypot(gx, gy);
            if (gm < 1e-6) continue;
            const len = clamp(Math.sqrt(gm) * 1900, 6, 26);
            drawArrow(ctx, px, py, px + (gx / gm) * len, py + (gy / gm) * len, 'rgba(255,255,255,0.72)', 1.5, '', 6);
          }
        }
      }

      drawSphere3D(ctx, x1, y1, 16 + m1 * 1.4, '#38bdf8', '#e0f2fe', '#075985', 0.35);
      if (m2 > 0) drawSphere3D(ctx, x2, y2, 16 + m2 * 1.4, '#f59e0b', '#fef08a', '#78350f', 0.35);

      if (st.toggles.showGraph) {
        const yCut = st.b1.y * h;
        const pts = [];
        for (let px = 10; px < w - 10; px += 8) {
          const r1 = Math.hypot(px - x1, yCut - y1) + 22;
          const r2 = Math.hypot(px - x2, yCut - y2) + 22;
          const V = -(m1 * 180) / r1 - (m2 * 180) / r2;
          pts.push([px / w, clamp(V, -40, 0)]);
        }
        drawPlot(ctx, 20, h - 142, w - 40, 126, {
          title: 'Potential Well V(x) Along Horizontal Slice',
          xMin: 0, xMax: 1, yMin: -40, yMax: 0,
          series: [{ data: pts, color: '#38bdf8', width: 2.5, fillAlpha: 0.18 }],
          zeroLine: false,
        });
      }
    },
  };
}

/* ---------------- 8. Escape Velocity ---------------- */
function escapeVelocity() {
  return {
    hint: 'Click "Fire Projectile" or pick a preset to compare orbital trajectories',
    controls: [
      { key: 'ratio', label: 'Launch v / v_esc', min: 0.4, max: 1.45, step: 0.02, unit: '', default: 0.72 },
      { key: 'launchDeg', label: 'Launch Angle', min: -25, max: 25, step: 1, unit: '°', default: 0 },
    ],
    actions: [
      { label: 'Fire Projectile', action: (st) => st.launch() },
      { label: 'Clear Trails', action: (st) => { st.trails = []; st.launch(); } },
    ],
    presets: [
      { label: 'Sub-Orbital (0.55)', values: { ratio: 0.55, launchDeg: 0 } },
      { label: 'Circular (0.71)', values: { ratio: 0.707, launchDeg: 0 } },
      { label: 'Elliptical (0.86)', values: { ratio: 0.86, launchDeg: 0 } },
      { label: 'Parabolic Escape (1.0)', values: { ratio: 1.0, launchDeg: 0 } },
      { label: 'Hyperbolic (1.25)', values: { ratio: 1.25, launchDeg: 0 } },
    ],
    theory: {
      equations: [
        'v_orb = √(GM / R)',
        'v_esc = √(2GM / R) = √2 · v_orb',
        'E = ½mv² − GMm/r  (E ≥ 0 → Escape)',
      ],
      concept: 'The total orbital energy E determines trajectory geometry: negative E produces bound circles or ellipses, E = 0 produces a parabolic escape path right at v = v_esc, and positive E yields an unbound hyperbola.',
      tryThis: 'Fire projectiles at 0.71 (circular), 0.86 (elliptical), 1.00 (parabolic), and 1.25 (hyperbolic) in succession to compare all conic sections together!',
    },
    init(st) {
      st.GM = 110000;
      st.R = 62;
      st.trails = [];
      st.launch = () => {
        if (st.cur && st.cur.pts.length > 2) {
          st.trails.push(st.cur);
          if (st.trails.length > 6) st.trails.shift();
        }
        const r0 = st.R + 24;
        const vEsc = Math.sqrt((2 * st.GM) / r0);
        const v0 = st.params.ratio * vEsc;
        const ang = deg2rad(st.params.launchDeg);
        st.pos = { x: 0, y: r0 };
        st.vel = { x: v0 * Math.cos(ang), y: v0 * Math.sin(ang) };
        const color = st.params.ratio < 0.69 ? '#fb7185' : st.params.ratio < 0.99 ? '#38bdf8' : st.params.ratio < 1.03 ? '#facc15' : '#34d399';
        st.cur = { pts: [[st.pos.x, st.pos.y]], color, crashed: false };
      };
      st.launch();
    },
    step(dt, st) {
      if (!st.cur || st.cur.crashed) return;
      const sub = 10;
      const hdt = (dt * 2.1) / sub;
      for (let i = 0; i < sub; i++) {
        const y = [st.pos.x, st.pos.y, st.vel.x, st.vel.y];
        const yn = rk4(y, hdt, (s) => {
          const r2 = s[0] * s[0] + s[1] * s[1];
          const r3 = Math.pow(r2, 1.5);
          return [s[2], s[3], (-st.GM * s[0]) / r3, (-st.GM * s[1]) / r3];
        });
        st.pos.x = yn[0]; st.pos.y = yn[1];
        st.vel.x = yn[2]; st.vel.y = yn[3];
        const r = Math.hypot(st.pos.x, st.pos.y);
        if (r < st.R) { st.cur.crashed = true; break; }
        if (r > 950) break;
      }
      if (st.cur.pts.length < 750) st.cur.pts.push([st.pos.x, st.pos.y]);
    },
    readouts(st) {
      const r = Math.hypot(st.pos.x, st.pos.y);
      const v = Math.hypot(st.vel.x, st.vel.y);
      const E = 0.5 * v * v - st.GM / r;
      const type = st.params.ratio < 0.68 ? 'Sub-Orbital' : st.params.ratio < 0.725 ? 'Circular' : st.params.ratio < 0.99 ? 'Elliptical' : st.params.ratio < 1.03 ? 'Parabolic' : 'Hyperbolic';
      return [
        { label: 'Orbit Type', value: type, color: st.cur?.color || '#38bdf8', wide: true },
        { label: 'v / v_esc', value: `${fmt(st.params.ratio, 2)}`, color: COLORS.velocity },
        { label: 'Spec. Energy', value: `${fmt(E / 100, 1)}`, color: E >= 0 ? '#34d399' : '#38bdf8' },
      ];
    },
    render(ctx, w, h, st) {
      drawLabBg(ctx, w, h, 'space', 0);
      drawStarfield(ctx, w, h, 140, 303);
      const cx = w * 0.5;
      const cy = h * 0.54;

      // Saved trails
      const all = [...st.trails, st.cur].filter(Boolean);
      for (const tr of all) {
        if (tr.pts.length < 2) continue;
        ctx.save();
        ctx.strokeStyle = tr.color;
        ctx.lineWidth = tr === st.cur ? 2.6 : 1.6;
        ctx.globalAlpha = tr === st.cur ? 1 : 0.45;
        ctx.beginPath();
        tr.pts.forEach(([x, y], i) => {
          if (i === 0) ctx.moveTo(cx + x, cy - y);
          else ctx.lineTo(cx + x, cy - y);
        });
        ctx.stroke();
        ctx.restore();
      }

      // Earth atmosphere halo
      const atm = ctx.createRadialGradient(cx, cy, st.R * 0.9, cx, cy, st.R * 1.48);
      atm.addColorStop(0, 'rgba(56,189,248,0.42)');
      atm.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.fillStyle = atm;
      ctx.beginPath();
      ctx.arc(cx, cy, st.R * 1.48, 0, Math.PI * 2);
      ctx.fill();

      drawSphere3D(ctx, cx, cy, st.R, '#2563eb', '#93c5fd', '#0f172a', 0.25);

      // Projectile
      const px = cx + st.pos.x;
      const py = cy - st.pos.y;
      drawSphere3D(ctx, px, py, 7, st.cur?.color || '#fff', '#fff', '#0f172a', 0.5);
      if (!st.cur?.crashed) {
        drawArrow(ctx, px, py, px + st.vel.x * 0.65, py - st.vel.y * 0.65, COLORS.velocity, 2.2, 'v');
      }

      drawBadge(ctx, 18, 16, 'Earth Escape v_esc = 11.2 km/s (v_orb = 7.9 km/s)', '#bae6fd');
    },
  };
}

/* ---------------- 9. Moment of Inertia (Rolling Race) ---------------- */
function momentOfInertia() {
  const bodies = [
    { name: 'Solid Sphere', beta: 0.4, eq: '⅖ MR²', color: '#38bdf8' },
    { name: 'Solid Cylinder', beta: 0.5, eq: '½ MR²', color: '#34d399' },
    { name: 'Hollow Sphere', beta: 0.667, eq: '⅔ MR²', color: '#f59e0b' },
    { name: 'Hollow Hoop', beta: 1.0, eq: 'MR²', color: '#fb7185' },
  ];
  return {
    hint: 'Mass and radius cancel out—only mass distribution β determines the winner!',
    controls: [
      { key: 'angle', label: 'Incline Angle (θ)', min: 10, max: 35, step: 1, unit: '°', default: 20 },
      { key: 'g', label: 'Gravity (g)', min: 2, max: 16, step: 0.5, unit: 'm/s²', default: 9.8 },
    ],
    actions: [{ label: 'Restart Race', action: (st) => st.resetRace() }],
    theory: {
      equations: ['I = β · M · R²', 'a = g sinθ / (1 + β)', 'mgh = ½mv² + ½Iω²'],
      concept: 'When rigid bodies roll without slipping down an incline, gravitational potential energy splits between translational KE and rotational KE. Objects with smaller β (mass closer to the axis) always win regardless of their mass or radius.',
      tryThis: 'Keep angle constant and hit Restart Race: notice the Solid Sphere (β = 0.4) always beats the Hoop (β = 1.0) because less energy is locked into spin.',
    },
    init(st) {
      st.resetRace = () => {
        st.s = [0, 0, 0, 0];
        st.v = [0, 0, 0, 0];
        st.rot = [0, 0, 0, 0];
        st.finish = [null, null, null, null];
      };
      st.resetRace();
    },
    step(dt, st) {
      const len = 12;
      const sinT = Math.sin(deg2rad(st.params.angle));
      for (let i = 0; i < bodies.length; i++) {
        if (st.s[i] >= len) continue;
        const a = (st.params.g * sinT) / (1 + bodies[i].beta);
        st.v[i] += a * dt;
        st.s[i] += st.v[i] * dt;
        st.rot[i] += (st.v[i] / 0.45) * dt;
        if (st.s[i] >= len) {
          st.s[i] = len;
          st.finish[i] = st.t;
        }
      }
    },
    readouts(st) {
      const sinT = Math.sin(deg2rad(st.params.angle));
      return bodies.map((b, i) => ({
        label: b.name,
        value: st.finish[i] ? `🏁 ${fmt(st.finish[i], 2)}s` : `a=${fmt((st.params.g * sinT) / (1 + b.beta), 2)}`,
        color: b.color,
      }));
    },
    render(ctx, w, h, st) {
      drawLabBg(ctx, w, h, 'slate', 36);
      const laneH = (h - 54) / 4;
      const ang = deg2rad(st.params.angle);
      const lenPx = w * 0.72;
      const startX = 115;

      bodies.forEach((b, i) => {
        const baseY = 66 + i * laneH + laneH * 0.45;
        const x1 = startX, y1 = baseY - Math.sin(ang) * 46;
        const x2 = startX + lenPx, y2 = baseY + Math.sin(ang) * 46;

        // Ramp lane
        ctx.save();
        ctx.strokeStyle = 'rgba(148,163,184,0.35)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        // Label
        ctx.fillStyle = b.color;
        ctx.font = '700 11.5px "Inter", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(b.name, 16, baseY - 8);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '500 10.5px "JetBrains Mono", monospace';
        ctx.fillText(`I = ${b.eq}`, 16, baseY + 10);

        const frac = clamp(st.s[i] / 12, 0, 1);
        const rx = x1 + (x2 - x1) * frac;
        const ry = y1 + (y2 - y1) * frac - 20;

        // Rolling body with hollow/solid shading
        ctx.translate(rx, ry);
        ctx.rotate(st.rot[i]);
        if (i === 0 || i === 1) {
          drawSphere3D(ctx, 0, 0, 18, b.color, '#ffffff', '#0f172a', 0.15);
          ctx.strokeStyle = 'rgba(15,23,42,0.7)';
          ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(16, 0); ctx.stroke();
        } else {
          ctx.strokeStyle = b.color;
          ctx.lineWidth = i === 2 ? 7 : 4;
          ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(13, 0); ctx.stroke();
        }
        ctx.restore();

        // Finish line indicator
        ctx.strokeStyle = 'rgba(255,255,255,0.2)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(x2, y2 - 36);
        ctx.lineTo(x2, y2 + 6);
        ctx.stroke();
        ctx.setLineDash([]);
      });
    },
  };
}

/* ---------------- 10. Motion on an Inclined Plane ---------------- */
function inclinedPlane() {
  return {
    hint: 'Increase angle θ past atan(μ_s) to break static friction and start sliding',
    controls: [
      { key: 'angle', label: 'Ramp Angle (θ)', min: 5, max: 55, step: 1, unit: '°', default: 28 },
      { key: 'mass', label: 'Block Mass (m)', min: 1, max: 15, step: 0.5, unit: 'kg', default: 5 },
      { key: 'muS', label: 'Static Friction (μ_s)', min: 0, max: 1.0, step: 0.02, unit: '', default: 0.35 },
      { key: 'muK', label: 'Kinetic Friction (μ_k)', min: 0, max: 0.8, step: 0.02, unit: '', default: 0.25 },
      { key: 'g', label: 'Gravity (g)', min: 1.6, max: 20, step: 0.2, unit: 'm/s²', default: 9.8 },
    ],
    toggles: [
      { key: 'showComponents', label: 'Show mg sinθ & mg cosθ', color: '#f59e0b', default: true },
      { key: 'showFBD', label: 'Show mg, N & Friction f', color: '#ef4444', default: true },
    ],
    presets: [
      { label: 'Just Below Slip', values: { angle: 19, muS: 0.38, muK: 0.28 } },
      { label: 'Ice Ramp (Smooth)', values: { angle: 24, muS: 0.04, muK: 0.02 } },
      { label: 'Steep Rough', values: { angle: 44, muS: 0.55, muK: 0.42 } },
    ],
    theory: {
      equations: [
        'N = mg cosθ',
        'f_s,max = μ_s N  |  f_k = μ_k N',
        'a = g(sinθ − μ_k cosθ)  if tanθ > μ_s',
      ],
      concept: 'A block remains stationary until the downhill weight component mg sinθ exceeds maximum static friction μ_s mg cosθ (i.e., θ > tan⁻¹(μ_s)). Once sliding begins, lower kinetic friction μ_k governs its constant acceleration.',
      tryThis: 'Set μ_s = 0.5 and slowly raise θ. Watch the block stay locked until θ reaches 27° (tan⁻¹0.5 = 26.6°), then suddenly accelerate!',
    },
    init(st) { st.s = 0; st.v = 0; st.sliding = false; },
    step(dt, st) {
      const { angle, muS, muK, g } = st.params;
      const th = deg2rad(angle);
      const downA = g * Math.sin(th);
      const maxS = muS * g * Math.cos(th);
      if (!st.sliding && downA > maxS) st.sliding = true;
      if (st.sliding) {
        const a = Math.max(0, downA - muK * g * Math.cos(th));
        st.v += a * dt;
        st.s += st.v * dt * 0.8;
        if (st.s > 9.5) { st.s = 0; st.v = 0; }
      }
    },
    readouts(st) {
      const { angle, mass, muS, muK, g } = st.params;
      const th = deg2rad(angle);
      const mgSin = mass * g * Math.sin(th);
      const N = mass * g * Math.cos(th);
      const f = st.sliding ? muK * N : Math.min(mgSin, muS * N);
      const a = st.sliding ? Math.max(0, (mgSin - f) / mass) : 0;
      return [
        { label: 'State', value: st.sliding ? 'SLIDING' : 'STATIC', color: st.sliding ? '#34d399' : '#f59e0b' },
        { label: 'Accel a', value: `${fmt(a, 2)} m/s²`, color: COLORS.accel },
        { label: 'Normal N', value: `${fmt(N, 1)} N`, color: COLORS.field },
        { label: 'Friction f', value: `${fmt(f, 1)} N`, color: COLORS.force },
        { label: 'Crit. Angle tan⁻¹μ_s', value: `${fmt(rad2deg(Math.atan(muS)), 1)}°`, color: '#cbd5e1', wide: true },
      ];
    },
    render(ctx, w, h, st) {
      drawLabBg(ctx, w, h, 'slate', 36);
      const { angle, mass, muS, muK, g } = st.params;
      const th = deg2rad(angle);
      const baseLen = 540;
      const xLeft = 110;
      const yBottom = h - 78;
      const rampH = Math.min(Math.tan(th) * baseLen, h - 180);
      const actualBase = rampH / Math.tan(th);
      const xRight = xLeft + actualBase;
      const yTop = yBottom - rampH;

      // Ground
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(40, yBottom); ctx.lineTo(w - 40, yBottom); ctx.stroke();

      // Wedge
      const wg = ctx.createLinearGradient(xLeft, yTop, xRight, yBottom);
      wg.addColorStop(0, '#334155');
      wg.addColorStop(1, '#1e293b');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.moveTo(xLeft, yTop);
      ctx.lineTo(xRight, yBottom);
      ctx.lineTo(xLeft, yBottom);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Angle arc
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(xRight, yBottom, 54, Math.PI, Math.PI + th, false);
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.fillText(`θ = ${angle}°`, xRight - 102, yBottom - 16);

      // Block position along hypotenuse
      const hyp = Math.hypot(actualBase, rampH);
      const d = 75 + (st.s / 10) * Math.max(hyp - 140, 10);
      const bx = xLeft + (actualBase / hyp) * d;
      const by = yTop + (rampH / hyp) * d;
      const ux = actualBase / hyp, uy = rampH / hyp; // downhill unit
      const nx = uy, ny = -ux; // outward normal

      const bw = 54 + mass * 1.1;
      const bh = 38 + mass * 0.6;
      const cx = bx + nx * (bh / 2);
      const cy = by + ny * (bh / 2);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(th);
      const bg = ctx.createLinearGradient(-bw / 2, -bh / 2, bw / 2, bh / 2);
      bg.addColorStop(0, '#f59e0b');
      bg.addColorStop(1, '#b45309');
      roundRectPath(ctx, -bw / 2, -bh / 2, bw, bh, 6);
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${fmt(mass, 1)} kg`, 0, 0);
      ctx.restore();

      const scale = 1.9;
      const mg = mass * g;
      const N = mg * Math.cos(th);
      const mgSin = mg * Math.sin(th);
      const f = st.sliding ? muK * N : Math.min(mgSin, muS * N);

      if (st.toggles.showFBD) {
        drawArrow(ctx, cx, cy, cx, cy + clamp(mg * scale, 28, 130), '#fb7185', 2.8, 'mg');
        drawArrow(ctx, cx, cy, cx + nx * clamp(N * scale, 24, 120), cy + ny * clamp(N * scale, 24, 120), COLORS.field, 2.8, 'N');
        drawArrow(ctx, cx, cy, cx - ux * clamp(f * scale, 10, 110), cy - uy * clamp(f * scale, 10, 110), COLORS.force, 2.8, st.sliding ? 'f_k' : 'f_s');
      }
      if (st.toggles.showComponents) {
        drawArrow(ctx, cx, cy, cx + ux * clamp(mgSin * scale, 12, 110), cy + uy * clamp(mgSin * scale, 12, 110), COLORS.velocity, 2.4, 'mg sinθ');
        drawArrow(ctx, cx, cy, cx - nx * clamp(N * scale, 20, 110), cy - ny * clamp(N * scale, 20, 110), '#fde047', 2.0, 'mg cosθ');
      }

      drawBadge(ctx, w - 210, 18, st.sliding ? '● BLOCK SLIDING' : '● STATIC EQUILIBRIUM', st.sliding ? '#34d399' : '#facc15');
    },
  };
}

