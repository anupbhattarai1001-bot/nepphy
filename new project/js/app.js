/* ==========================================================================
   app.js — nepphy Application Controller, Live Catalog & PhET Workspace Loop
   ========================================================================== */

import { CATEGORIES, SIMULATIONS, SIM_BY_ID, CAT_BY_ID } from './catalog.js';
import { createMechanicsSim } from './sims/mechanics.js';
import { createOscillationSim } from './sims/oscillations.js';
import { createWaveSim } from './sims/waves.js';
import { createFluidsElasticitySim } from './sims/fluids-elasticity.js';
import { createThermoSim } from './sims/thermo.js';
import { createVectorSim } from './sims/vectors.js';
import { createEMSim } from './sims/em.js';
import { createQuantumStatSim } from './sims/quantum-stat.js';
import { drawLabBg, drawStarfield, drawSphere3D, drawArrow, roundRectPath } from './engine/ui-helpers.js';
import { fmt, kelvinToRGB, wavelengthToRGB, project3D } from './engine/math-utils.js';

const FACTORIES = {
  mechanics: createMechanicsSim,
  oscillations: createOscillationSim,
  waves: createWaveSim,
  fluids: createFluidsElasticitySim,
  thermo: createThermoSim,
  vectors: createVectorSim,
  em: createEMSim,
  quantum: createQuantumStatSim,
};

function instantiateSim(meta) {
  const fn = FACTORIES[meta.module];
  return fn ? fn(meta.id) : createMechanicsSim('kepler');
}

/* ---------------- DOM Elements ---------------- */
const els = {
  catalogView: document.getElementById('catalogView'),
  simView: document.getElementById('simView'),
  categoryChips: document.getElementById('categoryChips'),
  simGrid: document.getElementById('simGrid'),
  filterMeta: document.getElementById('filterMeta'),
  emptyState: document.getElementById('emptyState'),
  globalSearch: document.getElementById('globalSearch'),
  btnClearSearch: document.getElementById('btnClearSearch'),
  btnExplore: document.getElementById('btnExplore'),
  btnRandomSim: document.getElementById('btnRandomSim'),
  btnAllSims: document.getElementById('btnAllSims'),
  btnBackCatalog: document.getElementById('btnBackCatalog'),
  brandHome: document.getElementById('brandHome'),
  heroCanvas: document.getElementById('heroCanvas'),

  simCatLabel: document.getElementById('simCatLabel'),
  simTitleLabel: document.getElementById('simTitleLabel'),
  simModes: document.getElementById('simModes'),
  canvasFrame: document.getElementById('canvasFrame'),
  simCanvas: document.getElementById('simCanvas'),
  interactionHint: document.getElementById('interactionHint'),
  btnPlayPause: document.getElementById('btnPlayPause'),
  iconPause: document.getElementById('iconPause'),
  iconPlay: document.getElementById('iconPlay'),
  playPauseLabel: document.getElementById('playPauseLabel'),
  btnStep: document.getElementById('btnStep'),
  btnReset: document.getElementById('btnReset'),
  simTimeReadout: document.getElementById('simTimeReadout'),
  btnPrevSim: document.getElementById('btnPrevSim'),
  btnNextSim: document.getElementById('btnNextSim'),
  btnSnapshot: document.getElementById('btnSnapshot'),
  btnFullscreen: document.getElementById('btnFullscreen'),
  readoutGrid: document.getElementById('readoutGrid'),
  presetsSection: document.getElementById('presetsSection'),
  presetChips: document.getElementById('presetChips'),
  controlsList: document.getElementById('controlsList'),
  togglesSection: document.getElementById('togglesSection'),
  togglesList: document.getElementById('togglesList'),
  simEquations: document.getElementById('simEquations'),
  simConceptText: document.getElementById('simConceptText'),
  simTryThis: document.getElementById('simTryThis'),
};

/* ---------------- App State ---------------- */
let activeCategory = 'all';
let searchQuery = '';
let currentMeta = null;
let currentSim = null;
let simState = null;
let running = true;
let speedMult = 1;
let rafId = null;
let heroRafId = null;
let lastFrameTime = 0;

/* ---------------- Hero Live Animated Preview ---------------- */
function startHeroAnimation() {
  if (heroRafId) cancelAnimationFrame(heroRafId);
  const canvas = els.heroCanvas;
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  let t = 0;

  function draw() {
    if (els.catalogView.classList.contains('hidden')) {
      heroRafId = null;
      return;
    }
    t += 0.018;
    drawLabBg(ctx, w, h, 'space', 0);
    drawStarfield(ctx, w, h, 85, 7);

    // Subtle 3D EM wave across background
    const cx = w * 0.52, cy = h * 0.52;
    ctx.save();
    for (let i = 0; i <= 38; i++) {
      const x = -2.2 + (i / 38) * 4.4;
      const val = 0.72 * Math.sin(2.5 * x - t * 2.4);
      const p0 = project3D(x, 0, 0, 0.32, -0.35, cx, cy, 88);
      const pE = project3D(x, val, 0, 0.32, -0.35, cx, cy, 88);
      const pB = project3D(x, 0, val, 0.32, -0.35, cx, cy, 88);
      if (i % 2 === 0) {
        ctx.strokeStyle = 'rgba(251,113,133,0.45)';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(pE.x, pE.y); ctx.stroke();
        ctx.strokeStyle = 'rgba(34,211,238,0.45)';
        ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(pB.x, pB.y); ctx.stroke();
      }
    }
    // E curve
    ctx.strokeStyle = '#fb7185'; ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i <= 60; i++) {
      const x = -2.2 + (i / 60) * 4.4;
      const p = project3D(x, 0.72 * Math.sin(2.5 * x - t * 2.4), 0, 0.32, -0.35, cx, cy, 88);
      if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
    // B curve
    ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let i = 0; i <= 60; i++) {
      const x = -2.2 + (i / 60) * 4.4;
      const p = project3D(x, 0, 0.72 * Math.sin(2.5 * x - t * 2.4), 0.32, -0.35, cx, cy, 88);
      if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();

    // Glowing elliptical Kepler orbit overlay
    ctx.strokeStyle = 'rgba(250,204,21,0.38)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(150, 145, 92, 54, -0.25, 0, Math.PI * 2); ctx.stroke();
    const ox = 150 + Math.cos(t * 1.1) * 92 * Math.cos(-0.25) - Math.sin(t * 1.1) * 54 * Math.sin(-0.25);
    const oy = 145 + Math.cos(t * 1.1) * 92 * Math.sin(-0.25) + Math.sin(t * 1.1) * 54 * Math.cos(-0.25);
    drawSphere3D(ctx, 182, 136, 13, '#f59e0b', '#fef9c3', '#9a3412', 0.5);
    drawSphere3D(ctx, ox, oy, 7, '#38bdf8', '#e0f2fe', '#075985', 0.5);

    // Floating equation watermark
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(226,232,240,0.75)';
    ctx.fillText('∇ × E = −∂B/∂t   |   L = r × p   |   iℏ ∂ψ/∂t = Ĥψ', 18, h - 18);
    ctx.restore();

    heroRafId = requestAnimationFrame(draw);
  }
  draw();
}

/* ---------------- Catalog Category Chips & Grid ---------------- */
function renderCategoryChips() {
  els.categoryChips.innerHTML = '';
  for (const cat of CATEGORIES) {
    const count = cat.id === 'all'
      ? SIMULATIONS.length
      : SIMULATIONS.filter((s) => s.category === cat.id).length;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `chip${activeCategory === cat.id ? ' active' : ''}`;
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', String(activeCategory === cat.id));
    btn.innerHTML = `${cat.name} <span class="chip-count">${count}</span>`;
    btn.addEventListener('click', () => {
      activeCategory = cat.id;
      renderCategoryChips();
      renderCatalogGrid();
    });
    els.categoryChips.appendChild(btn);
  }
}

function getFilteredSims() {
  const q = searchQuery.trim().toLowerCase();
  return SIMULATIONS.filter((s) => {
    const matchCat = activeCategory === 'all' || s.category === activeCategory;
    if (!matchCat) return false;
    if (!q) return true;
    return (
      s.title.toLowerCase().includes(q) ||
      s.desc.toLowerCase().includes(q) ||
      s.shortEq.toLowerCase().includes(q) ||
      s.tags.some((t) => t.toLowerCase().includes(q)) ||
      (CAT_BY_ID[s.category]?.name.toLowerCase().includes(q))
    );
  });
}

/** Fast, realistic custom mini-thumbnail snapshot rendered from the ACTUAL simulation! */
function renderSimThumbnail(canvas, meta) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  try {
    const sim = instantiateSim(meta);
    const params = {};
    for (const c of sim.controls || []) params[c.key] = c.default;
    const toggles = {};
    for (const tg of sim.toggles || []) toggles[tg.key] = tg.default;
    const st = {
      params, toggles,
      mode: sim.modes?.[0]?.id || null,
      t: 1.6,
    };
    sim.init?.(st);
    // Advance briefly so waveforms/trails/orbits look alive!
    for (let i = 0; i < 18; i++) {
      st.t = 0.05 * (i + 1);
      sim.step?.(0.05, st);
    }
    ctx.save();
    // Render at logical 900x560 scaled down crisply to thumbnail
    ctx.scale(w / 900, h / 560);
    sim.render(ctx, 900, 560, st);
    ctx.restore();
  } catch (err) {
    drawLabBg(ctx, w, h, meta.theme || 'navy', 20);
    ctx.fillStyle = '#38bdf8';
    ctx.font = '600 12px "JetBrains Mono", monospace';
    ctx.fillText(meta.shortEq, 16, h / 2);
  }
}

function renderCatalogGrid() {
  const list = getFilteredSims();
  els.filterMeta.textContent = `Showing ${list.length} of ${SIMULATIONS.length} simulations`;
  els.simGrid.innerHTML = '';
  els.emptyState.classList.toggle('hidden', list.length > 0);

  for (const meta of list) {
    const cat = CAT_BY_ID[meta.category];
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'sim-card';
    card.setAttribute('role', 'listitem');
    card.innerHTML = `
      <div class="sim-card-thumb">
        <canvas width="360" height="214"></canvas>
        <span class="thumb-cat-pill" style="background:${cat?.color || '#0f172a'}d9">${cat?.name || meta.category}</span>
        <span class="thumb-num">#${String(meta.num).padStart(2, '0')}</span>
      </div>
      <div class="sim-card-body">
        <h3 class="sim-card-title">${meta.title}</h3>
        <p class="sim-card-desc">${meta.desc}</p>
        <div class="sim-card-footer">
          <span class="sim-card-eq">${meta.shortEq}</span>
          <span class="sim-card-launch">Launch →</span>
        </div>
      </div>
    `;
    card.addEventListener('click', () => openSimulation(meta.id));
    els.simGrid.appendChild(card);

    // Defer thumbnail rendering slightly per frame so first paint stays snappy
    const thumbCanvas = card.querySelector('canvas');
    requestAnimationFrame(() => renderSimThumbnail(thumbCanvas, meta));
  }
}

/* ---------------- Open Simulation Workspace ---------------- */
function openSimulation(id) {
  const meta = SIM_BY_ID[id];
  if (!meta) return showCatalog();

  if (location.hash !== `#sim/${id}`) {
    history.pushState(null, '', `#sim/${id}`);
  }

  currentMeta = meta;
  currentSim = instantiateSim(meta);

  // Build fresh state from defaults
  const params = {};
  for (const c of currentSim.controls || []) params[c.key] = c.default;
  const toggles = {};
  for (const tg of currentSim.toggles || []) toggles[tg.key] = tg.default;
  simState = {
    params, toggles,
    mode: currentSim.modes?.[0]?.id || null,
    t: 0,
  };
  currentSim.init?.(simState);

  // Update header & views
  els.catalogView.classList.add('hidden');
  els.simView.classList.remove('hidden');
  els.simCatLabel.textContent = CAT_BY_ID[meta.category]?.name || meta.category;
  els.simTitleLabel.textContent = meta.title;
  els.interactionHint.textContent = currentSim.hint || '';
  els.canvasFrame.classList.toggle('draggable', Boolean(currentSim.draggable));

  // Mode tabs
  if (currentSim.modes?.length) {
    els.simModes.classList.remove('hidden');
    els.simModes.innerHTML = '';
    for (const m of currentSim.modes) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `mode-tab${simState.mode === m.id ? ' active' : ''}`;
      b.setAttribute('role', 'tab');
      b.textContent = m.label;
      b.addEventListener('click', () => {
        simState.mode = m.id;
        simState.t = 0;
        currentSim.init?.(simState);
        for (const el of els.simModes.children) el.classList.remove('active');
        b.classList.add('active');
        updateReadouts();
      });
      els.simModes.appendChild(b);
    }
  } else {
    els.simModes.classList.add('hidden');
  }

  // Presets
  if (currentSim.presets?.length) {
    els.presetsSection.classList.remove('hidden');
    els.presetChips.innerHTML = '';
    for (const pr of currentSim.presets) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'preset-btn';
      b.textContent = pr.label;
      b.addEventListener('click', () => {
        Object.assign(simState.params, pr.values);
        syncSliderUI();
        resetSimulation();
      });
      els.presetChips.appendChild(b);
    }
  } else {
    els.presetsSection.classList.add('hidden');
  }

  // Controls (sliders + optional action buttons)
  els.controlsList.innerHTML = '';
  for (const c of currentSim.controls || []) {
    const row = document.createElement('div');
    row.className = 'slider-row';
    const idAttr = `ctrl-${c.key}`;
    row.innerHTML = `
      <div class="slider-header">
        <label class="slider-label" for="${idAttr}">${c.label}</label>
        <span class="slider-value" id="val-${c.key}">${formatCtrlVal(c, simState.params[c.key])}</span>
      </div>
      <input type="range" id="${idAttr}" class="phy-slider"
        min="${c.min}" max="${c.max}" step="${c.step}" value="${simState.params[c.key]}" />
    `;
    const input = row.querySelector('input');
    input.addEventListener('input', () => {
      const v = parseFloat(input.value);
      simState.params[c.key] = v;
      row.querySelector('.slider-value').textContent = formatCtrlVal(c, v);
      currentSim.onParamChange?.(c.key, v, simState);
      updateReadouts();
    });
    els.controlsList.appendChild(row);
  }
  if (currentSim.actions?.length) {
    const actRow = document.createElement('div');
    actRow.className = 'action-row';
    for (const act of currentSim.actions) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'panel-action-btn';
      b.textContent = act.label;
      b.addEventListener('click', () => {
        act.action(simState);
        updateReadouts();
      });
      actRow.appendChild(b);
    }
    els.controlsList.appendChild(actRow);
  }

  // Toggles
  if (currentSim.toggles?.length) {
    els.togglesSection.classList.remove('hidden');
    els.togglesList.innerHTML = '';
    for (const tg of currentSim.toggles) {
      const lbl = document.createElement('label');
      lbl.className = 'toggle-row';
      lbl.innerHTML = `
        <span class="toggle-left">
          <span class="toggle-swatch" style="background:${tg.color || '#38bdf8'}"></span>
          ${tg.label}
        </span>
        <input type="checkbox" ${simState.toggles[tg.key] ? 'checked' : ''} />
      `;
      const cb = lbl.querySelector('input');
      cb.addEventListener('change', () => {
        simState.toggles[tg.key] = cb.checked;
      });
      els.togglesList.appendChild(lbl);
    }
  } else {
    els.togglesSection.classList.add('hidden');
  }

  // Theory card
  els.simEquations.innerHTML = '';
  for (const eq of currentSim.theory?.equations || [meta.shortEq]) {
    const div = document.createElement('div');
    div.className = 'eq-item';
    div.textContent = eq;
    els.simEquations.appendChild(div);
  }
  els.simConceptText.textContent = currentSim.theory?.concept || meta.desc;
  els.simTryThis.textContent = currentSim.theory?.tryThis || 'Adjust the sliders and watch how the vectors and graphs respond instantaneously.';

  // Start playing
  setRunning(true);
  updateReadouts();
  window.scrollTo({ top: 0, behavior: 'instant' });
  startSimLoop();
}

function formatCtrlVal(ctrl, val) {
  const digits = ctrl.step < 0.01 ? 3 : ctrl.step < 0.1 ? 2 : ctrl.step < 1 ? 1 : 0;
  return `${Number(val).toFixed(digits)}${ctrl.unit ? ' ' + ctrl.unit : ''}`;
}

function syncSliderUI() {
  for (const c of currentSim?.controls || []) {
    const inp = document.getElementById(`ctrl-${c.key}`);
    const valEl = document.getElementById(`val-${c.key}`);
    if (inp) inp.value = simState.params[c.key];
    if (valEl) valEl.textContent = formatCtrlVal(c, simState.params[c.key]);
  }
}

function showCatalog() {
  if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
  currentMeta = null;
  currentSim = null;
  if (location.hash.startsWith('#sim/')) {
    history.pushState(null, '', '#catalog');
  }
  els.simView.classList.add('hidden');
  els.catalogView.classList.remove('hidden');
  startHeroAnimation();
}

function setRunning(flag) {
  running = flag;
  els.iconPause.classList.toggle('hidden', !running);
  els.iconPlay.classList.toggle('hidden', running);
  els.playPauseLabel.textContent = running ? 'Pause' : 'Play';
  els.btnPlayPause.setAttribute('aria-label', running ? 'Pause simulation' : 'Play simulation');
}

function resetSimulation() {
  if (!currentSim || !simState) return;
  simState.t = 0;
  currentSim.init?.(simState);
  updateReadouts();
}

function updateReadouts() {
  if (!currentSim || !simState) return;
  const items = currentSim.readouts?.(simState) || [];
  els.readoutGrid.innerHTML = '';
  for (const r of items) {
    const box = document.createElement('div');
    box.className = `readout-box${r.wide ? ' wide' : ''}`;
    box.innerHTML = `
      <span class="readout-label">
        <span class="readout-dot" style="background:${r.color || '#38bdf8'}"></span>
        ${r.label}
      </span>
      <span class="readout-value">${r.value}</span>
    `;
    els.readoutGrid.appendChild(box);
  }
  els.simTimeReadout.textContent = `t = ${fmt(simState.t, 2)} s`;
}

function startSimLoop() {
  if (rafId) cancelAnimationFrame(rafId);
  lastFrameTime = performance.now();
  const canvas = els.simCanvas;
  const ctx = canvas.getContext('2d');
  let readoutTimer = 0;

  function tick(now) {
    if (!currentSim || !simState) { rafId = null; return; }
    const rawDt = Math.min((now - lastFrameTime) / 1000, 0.05);
    lastFrameTime = now;

    if (running) {
      const dt = rawDt * speedMult;
      simState.t += dt;
      currentSim.step?.(dt, simState);
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    currentSim.render(ctx, canvas.width, canvas.height, simState);

    readoutTimer += rawDt;
    if (readoutTimer >= 0.08) {
      readoutTimer = 0;
      updateReadouts();
    }
    rafId = requestAnimationFrame(tick);
  }
  rafId = requestAnimationFrame(tick);
}

/* ---------------- Pointer Interaction on Canvas ---------------- */
function canvasCoords(e) {
  const rect = els.simCanvas.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) / rect.width) * els.simCanvas.width,
    y: ((e.clientY - rect.top) / rect.height) * els.simCanvas.height,
  };
}

els.simCanvas.addEventListener('pointerdown', (e) => {
  if (!currentSim?.onPointerDown) return;
  els.simCanvas.setPointerCapture(e.pointerId);
  const { x, y } = canvasCoords(e);
  currentSim.onPointerDown(x, y, els.simCanvas.width, els.simCanvas.height, simState);
  updateReadouts();
});
els.simCanvas.addEventListener('pointermove', (e) => {
  if (!currentSim?.onPointerMove) return;
  const { x, y } = canvasCoords(e);
  currentSim.onPointerMove(x, y, els.simCanvas.width, els.simCanvas.height, simState);
});
els.simCanvas.addEventListener('pointerup', () => {
  currentSim?.onPointerUp?.(simState);
});
els.simCanvas.addEventListener('pointercancel', () => {
  currentSim?.onPointerUp?.(simState);
});

/* ---------------- Event Listeners ---------------- */
els.btnPlayPause.addEventListener('click', () => setRunning(!running));
els.btnStep.addEventListener('click', () => {
  if (!currentSim || !simState) return;
  setRunning(false);
  const dt = 0.04 * speedMult;
  simState.t += dt;
  currentSim.step?.(dt, simState);
  updateReadouts();
});
els.btnReset.addEventListener('click', resetSimulation);

document.querySelectorAll('.speed-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    speedMult = parseFloat(btn.dataset.speed);
    document.querySelectorAll('.speed-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
  });
});

els.btnBackCatalog.addEventListener('click', showCatalog);
els.btnAllSims.addEventListener('click', showCatalog);
els.brandHome.addEventListener('click', (e) => { e.preventDefault(); showCatalog(); });
els.btnExplore.addEventListener('click', () => {
  document.getElementById('catalogSection').scrollIntoView({ behavior: 'smooth' });
});
els.btnRandomSim.addEventListener('click', () => {
  const pick = SIMULATIONS[Math.floor(Math.random() * SIMULATIONS.length)];
  openSimulation(pick.id);
});

els.btnPrevSim.addEventListener('click', () => {
  if (!currentMeta) return;
  const idx = SIMULATIONS.findIndex((s) => s.id === currentMeta.id);
  const prev = SIMULATIONS[(idx - 1 + SIMULATIONS.length) % SIMULATIONS.length];
  openSimulation(prev.id);
});
els.btnNextSim.addEventListener('click', () => {
  if (!currentMeta) return;
  const idx = SIMULATIONS.findIndex((s) => s.id === currentMeta.id);
  const next = SIMULATIONS[(idx + 1) % SIMULATIONS.length];
  openSimulation(next.id);
});

els.btnSnapshot.addEventListener('click', () => {
  if (!currentMeta) return;
  const a = document.createElement('a');
  a.download = `nepphy-${currentMeta.id}.png`;
  a.href = els.simCanvas.toDataURL('image/png');
  a.click();
});

els.btnFullscreen.addEventListener('click', () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else els.canvasFrame.requestFullscreen?.();
});

els.globalSearch.addEventListener('input', () => {
  searchQuery = els.globalSearch.value;
  if (currentMeta) showCatalog();
  renderCatalogGrid();
});
els.btnClearSearch.addEventListener('click', () => {
  searchQuery = '';
  activeCategory = 'all';
  els.globalSearch.value = '';
  renderCategoryChips();
  renderCatalogGrid();
});

/* Keyboard shortcuts */
document.addEventListener('keydown', (e) => {
  const tag = e.target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') {
    if (e.key === 'Escape') e.target.blur();
    return;
  }
  if (e.key === '/') {
    e.preventDefault();
    els.globalSearch.focus();
  } else if (currentMeta) {
    if (e.code === 'Space') { e.preventDefault(); setRunning(!running); }
    else if (e.key === 'r' || e.key === 'R') resetSimulation();
    else if (e.key === '.') els.btnStep.click();
    else if (e.key === 'Escape') showCatalog();
  }
});

/* Hash routing */
function handleRoute() {
  const h = location.hash;
  if (h.startsWith('#sim/')) {
    const id = h.slice(5);
    if (SIM_BY_ID[id]) { openSimulation(id); return; }
  }
  showCatalog();
}
window.addEventListener('hashchange', handleRoute);

/* ---------------- Boot ---------------- */
renderCategoryChips();
renderCatalogGrid();
handleRoute();

