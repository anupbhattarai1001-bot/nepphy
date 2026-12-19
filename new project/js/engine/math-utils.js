/* ==========================================================================
   math-utils.js — Numerical integrators, scientific colormaps & 3D helpers
   ========================================================================== */

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const deg2rad = (d) => (d * Math.PI) / 180;
export const rad2deg = (r) => (r * 180) / Math.PI;

export function fmt(val, digits = 2) {
  if (!Number.isFinite(val)) return '—';
  const abs = Math.abs(val);
  if (abs !== 0 && (abs >= 1e5 || abs < 1e-3)) {
    return val.toExponential(Math.max(1, digits - 0));
  }
  if (abs === 0) return (0).toFixed(digits);
  return val.toFixed(digits);
}

/** 4th-order Runge-Kutta integrator for state array y[] */
export function rk4(y, dt, deriv) {
  const n = y.length;
  const k1 = deriv(y);
  const y2 = new Array(n);
  for (let i = 0; i < n; i++) y2[i] = y[i] + 0.5 * dt * k1[i];
  const k2 = deriv(y2);
  const y3 = new Array(n);
  for (let i = 0; i < n; i++) y3[i] = y[i] + 0.5 * dt * k2[i];
  const k3 = deriv(y3);
  const y4 = new Array(n);
  for (let i = 0; i < n; i++) y4[i] = y[i] + dt * k3[i];
  const k4 = deriv(y4);
  const out = new Array(n);
  for (let i = 0; i < n; i++) {
    out[i] = y[i] + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
  }
  return out;
}

/** 3D perspective/ortho projection with yaw (rotY) and pitch (rotX) */
export function project3D(x, y, z, rotX, rotY, cx, cy, scale = 1, fov = 0) {
  const cosY = Math.cos(rotY);
  const sinY = Math.sin(rotY);
  const x1 = x * cosY + z * sinY;
  const z1 = -x * sinY + z * cosY;

  const cosX = Math.cos(rotX);
  const sinX = Math.sin(rotX);
  const y2 = y * cosX - z1 * sinX;
  const z2 = y * sinX + z1 * cosX;

  const p = fov > 0 ? fov / (fov + z2) : 1;
  return {
    x: cx + x1 * scale * p,
    y: cy - y2 * scale * p,
    z: z2,
    p,
  };
}

/** Physically approximate blackbody Kelvin -> RGB (1000K to 15000K) */
export function kelvinToRGB(tempK) {
  const t = clamp(tempK, 1000, 20000) / 100;
  let r, g, b;
  if (t <= 66) {
    r = 255;
    g = 99.4708025861 * Math.log(t) - 161.1195681661;
    b = t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307;
  } else {
    r = 329.698727446 * Math.pow(t - 60, -0.1332047592);
    g = 288.1221695283 * Math.pow(t - 60, -0.0755148492);
    b = 255;
  }
  return [
    Math.round(clamp(r, 0, 255)),
    Math.round(clamp(g, 0, 255)),
    Math.round(clamp(b, 0, 255)),
  ];
}

/** Wavelength in nm (380-750) to RGB */
export function wavelengthToRGB(nm) {
  let r = 0, g = 0, b = 0;
  if (nm >= 380 && nm < 440) { r = -(nm - 440) / 60; b = 1; }
  else if (nm < 490) { g = (nm - 440) / 50; b = 1; }
  else if (nm < 510) { g = 1; b = -(nm - 510) / 20; }
  else if (nm < 580) { r = (nm - 510) / 70; g = 1; }
  else if (nm < 645) { r = 1; g = -(nm - 645) / 65; }
  else if (nm <= 750) { r = 1; }

  let factor = 1;
  if (nm >= 380 && nm < 420) factor = 0.35 + (0.65 * (nm - 380)) / 40;
  else if (nm > 700 && nm <= 750) factor = 0.35 + (0.65 * (750 - nm)) / 50;
  else if (nm < 380 || nm > 750) {
    // UV / IR visual indicator
    return nm < 380 ? [139, 92, 246] : [185, 28, 28];
  }
  return [
    Math.round(255 * Math.pow(r * factor, 0.8)),
    Math.round(255 * Math.pow(g * factor, 0.8)),
    Math.round(255 * Math.pow(b * factor, 0.8)),
  ];
}

/** Scientific colormaps: returns [r,g,b] for t in [0,1] */
function sampleStops(t, stops) {
  const c = clamp(t, 0, 1) * (stops.length - 1);
  const i = Math.floor(c);
  const f = c - i;
  const a = stops[i];
  const b = stops[Math.min(i + 1, stops.length - 1)];
  return [
    Math.round(lerp(a[0], b[0], f)),
    Math.round(lerp(a[1], b[1], f)),
    Math.round(lerp(a[2], b[2], f)),
  ];
}

const CMAPS = {
  viridis: [
    [68, 1, 84], [59, 82, 139], [33, 145, 140], [94, 201, 98], [253, 231, 37],
  ],
  plasma: [
    [13, 8, 135], [126, 3, 168], [204, 71, 120], [248, 149, 64], [240, 249, 33],
  ],
  coolwarm: [
    [37, 99, 235], [96, 165, 250], [241, 245, 249], [248, 113, 113], [220, 38, 38],
  ],
  ocean: [
    [7, 26, 56], [14, 77, 146], [6, 182, 212], [110, 231, 183], [254, 249, 195],
  ],
  thermal: [
    [15, 23, 42], [109, 40, 217], [219, 39, 119], [249, 115, 22], [254, 240, 138],
  ],
  potential: [
    [30, 58, 138], [14, 165, 233], [16, 185, 129], [250, 204, 21], [239, 68, 68],
  ],
};

export function colormapRGB(t, name = 'viridis') {
  return sampleStops(t, CMAPS[name] || CMAPS.viridis);
}

export function colormapCSS(t, name = 'viridis', alpha = 1) {
  const [r, g, b] = colormapRGB(t, name);
  return alpha < 1 ? `rgba(${r},${g},${b},${alpha})` : `rgb(${r},${g},${b})`;
}

/** Deterministic PRNG for starfields & reproducible gas molecules */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

