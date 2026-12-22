// SPDX-License-Identifier: MIT

import { json, KIT_DOCUMENTS, kitFiles } from './kit.js';
import {
  CONNECTOR,
  cadKey,
  DEFAULT,
  designFile,
  LABELS,
  normalize,
  PRESETS,
  presetFile,
  readDesign,
  referencePlan,
  stockMatch,
} from './model.js';
import { checkBinaryStl, matchesPlan } from './stl.js';

const $ = (id) => document.getElementById(id),
  form = $('form');
const bundled = Boolean(import.meta.env?.MODE);
const asset = (name) => new URL(`./assets/${name}`, document.baseURI);
let planner = referencePlan,
  rustReady = false,
  viewer = null,
  zipArchive = null,
  initialized = false;
let config = { ...DEFAULT },
  plan = null,
  inputError = '',
  mode = 'assembled',
  meshKey = '',
  meshes = new Map(),
  active = null,
  jobNumber = 0;
let message = 'Ready to configure.',
  problem = '',
  focus = 'assembly';
const round = (x, d = 0) => (Number.isFinite(x) ? x.toFixed(d) : '—');
const complete = () =>
  Boolean(plan && !plan.errors.length && meshKey === cadKey(plan.config) && plan.parts.every((p) => meshes.has(p.id)));
const defaultFull = () => plan && JSON.stringify(plan.config) === JSON.stringify(DEFAULT);
function download(name, content, type = 'application/octet-stream') {
  const url = URL.createObjectURL(new Blob([content], { type })),
    a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
async function getAsset(name, signal) {
  const r = await fetch(asset(name), { signal });
  if (!r.ok) throw Error(`${name}: HTTP ${r.status}`);
  return r;
}
function writeForm(c) {
  for (const [k, v] of Object.entries(c)) {
    const el = form.elements.namedItem(k);
    if (el) {
      if (typeof v === 'boolean') el.checked = v;
      else el.value = String(v);
    }
  }
}
function formConfig() {
  const raw = {};
  for (const [k, v] of Object.entries(DEFAULT)) {
    const el = form.elements.namedItem(k);
    raw[k] = typeof v === 'boolean' ? el.checked : el.valueAsNumber;
  }
  return normalize(raw);
}
function setConfig(c, preset = 'custom') {
  writeForm(normalize(c));
  $('preset').value = preset;
  refresh(true);
}
function refresh(fromPreset = false) {
  if (!fromPreset) $('preset').value = 'custom';
  let next = null;
  try {
    config = formConfig();
    next = planner(config);
    inputError = '';
  } catch (e) {
    inputError = String(e?.message || e);
  }
  if (active) {
    stopJob('Configuration changed. Generate again.');
  }
  if (next && meshKey && meshKey !== cadKey(next.config)) {
    meshes = new Map();
    meshKey = '';
    message = 'Design changed. Generate new meshes.';
  }
  plan = next;
  problem = '';
  focus = 'assembly';
  render();
}
function line(text, cls = '') {
  const li = document.createElement('li');
  li.textContent = text;
  if (cls) li.className = cls;
  return li;
}
function updateRuntime() {
  $('runtime').textContent = bundled
    ? rustReady
      ? 'Rust / WASM ready'
      : initialized
        ? 'Runtime needs attention'
        : 'Loading Rust / WASM…'
    : 'No-build preview';
  $('runtime').classList.toggle('ready', rustReady);
  $('runtimeNote').textContent = bundled
    ? rustReady
      ? 'Client-side geometry. Your settings and generated files stay in this browser.'
      : 'The Rust planner is not ready. Custom generation is disabled until it loads successfully.'
    : 'Source preview: configure dimensions and download the original default CAD kit. A full dependency build enables arbitrary custom STL generation and the interactive 3D viewport.';
}
function render() {
  updateRuntime();
  const c = plan?.config || config,
    d = plan?.dimensions,
    valid = Boolean(plan && !plan.errors.length),
    ready = complete();
  $('backValue').textContent = `${c.closed_back_deg}°`;
  form.elements.namedItem('rod_d').disabled = !c.reinforcement;
  $('sectionPrint').textContent = d
    ? `Print height ${round(c.section_length + 18)} mm · 18 mm slides into the next part`
    : '';
  $('waterHint').textContent = d
    ? `Minimum height ${round(d.min_reservoir_h, 1)} mm. Three wick passages; plug unused outlets.`
    : 'Three wick passages; plug unused outlets.';
  $('totalHeight').textContent = d ? `${round(d.total_h / 10, 1)} cm` : '—';
  $('capacity').textContent = d ? `${round(d.capacity_ml)} mL` : '—';
  $('usable').textContent = d ? `about ${round(d.usable_ml)} mL usable` : 'approximate volume';
  $('anchorSize').textContent = d ? `${round(d.anchor_d, 1)} mm` : '—';
  $('offset').textContent = d ? `${round(d.anchor_x, 1)} mm axis offset` : '—';
  const checks = $('checks');
  checks.replaceChildren();
  const strong = document.createElement('strong');
  strong.textContent = valid ? 'Basic dimensional checks passed' : 'Design needs attention';
  if (!valid) strong.className = 'error';
  checks.append(strong);
  const issues = [
    ...(inputError ? [{ text: inputError, cls: 'error' }] : []),
    ...(plan?.errors || []).map((text) => ({ text, cls: 'error' })),
    ...(plan?.warnings || []).map((text) => ({ text, cls: 'warning' })),
  ];
  if (issues.length) {
    const ul = document.createElement('ul');
    for (const x of issues) ul.append(line(x.text, x.cls));
    checks.append(ul);
  }
  const rows = $('parts');
  rows.replaceChildren();
  for (const p of plan?.parts || []) {
    const tr = document.createElement('tr'),
      name = document.createElement('td'),
      qty = document.createElement('td'),
      size = document.createElement('td'),
      action = document.createElement('td'),
      b = document.createElement('button');
    name.className = 'component';
    name.textContent = LABELS[p.id];
    if (p.id.startsWith('test_')) {
      const s = document.createElement('small');
      s.textContent = 'Calibration · print first';
      name.append(s);
    }
    qty.textContent = `×${p.qty}`;
    size.textContent = p.size.map((x) => Number(x.toFixed(1))).join(' × ');
    if (!p.fits) size.className = 'badfit';
    b.textContent = 'Download';
    b.type = 'button';
    b.disabled = !ready;
    b.dataset.part = p.id;
    b.addEventListener('click', () => {
      if (complete()) download(`rhizome-${CONNECTOR}-${plan.config.pole_d}mm-${p.id}.stl`, meshes.get(p.id));
    });
    action.append(b);
    tr.append(name, qty, size, action);
    rows.append(tr);
  }
  $('kitStatus').textContent = active ? 'Generating' : ready ? 'Ready' : 'Not generated';
  $('kitStatus').className = `statuschip${active ? ' busy' : ready ? ' ready' : ''}`;
  $('generate').textContent = active
    ? 'Generating…'
    : valid && stockMatch(c)
      ? 'Load matching STL kit'
      : 'Generate print kit';
  $('generate').disabled = !valid || Boolean(active) || (!stockMatch(c) && (!bundled || !rustReady));
  $('cancel').hidden = !active;
  $('zip').disabled = !ready || (!zipArchive && !defaultFull());
  $('save').disabled = !plan;
  $('exportPreset').disabled = !valid;
  $('progress').hidden = !active;
  $('progress').max = active?.parts.length || 1;
  $('progress').value = active?.results.size || 0;
  $('generationError').hidden = !problem;
  $('generationError').textContent = problem;
  $('progressText').textContent =
    !active && !ready && valid && !stockMatch(c) && !bundled
      ? 'Custom design saved as parameters only in source preview; build the full app to generate matching STLs.'
      : message;
  $('assembled').classList.toggle('selected', mode === 'assembled');
  $('exploded').classList.toggle('selected', mode === 'exploded');
  $('assembled').setAttribute('aria-pressed', String(mode === 'assembled'));
  $('exploded').setAttribute('aria-pressed', String(mode === 'exploded'));
  updateView();
}
function updateView() {
  const exact = complete() && Boolean(viewer);
  const f = $('focus');
  f.replaceChildren(new Option('Full assembly', 'assembly'));
  if (exact) for (const p of plan.parts) f.add(new Option(LABELS[p.id], p.id));
  f.disabled = !exact;
  f.value = exact && meshes.has(focus) ? focus : 'assembly';
  $('fit').disabled = !exact;
  $('viewer').hidden = !exact;
  $('schematic').hidden = exact;
  if (exact) {
    $('previewLabel').textContent = 'EXACT STL GEOMETRY';
    $('viewCaption').textContent =
      'Orbit, pan and zoom. Preview positions are nominal; print tolerances still require coupons. The reinforcement shaft is not a printed part.';
    try {
      viewer.show(plan, meshes, mode, focus);
    } catch (e) {
      console.error('3D viewer failed; falling back to the schematic.', e);
      viewer.dispose();
      viewer = null;
      updateView();
    }
  } else {
    $('previewLabel').textContent = 'DIMENSIONAL SCHEMATIC';
    $('viewCaption').textContent = complete()
      ? 'Matching STL files are ready. The exact 3D viewer is unavailable; schematic is illustrative.'
      : 'Illustrative proportions only. Exact organic geometry is generated from OpenSCAD.';
    drawSchematic();
  }
}
function drawSchematic() {
  if (!plan || plan.errors.length) {
    $('schematic').innerHTML =
      '<svg viewBox="0 0 640 470" role="img" aria-label="Invalid configuration"><text x="320" y="235" fill="#b5c4ae" text-anchor="middle" font-size="14">Resolve dimensional checks to preview.</text></svg>';
    return;
  }
  const c = plan.config,
    d = plan.dimensions,
    gap = mode === 'exploded' ? 22 : 0,
    n = c.section_count;
  const scale = Math.min(365 / (d.total_h + (n + 3) * gap), 290 / Math.max(d.anchor_d, c.pole_d)),
    ground = 423,
    x = 326,
    r = (c.pole_d * scale) / 2,
    a = (d.anchor_d * scale) / 2,
    ax = x - d.anchor_x * scale,
    soilY = ground - c.soil_height * scale;
  const y = (z) => ground - z * scale,
    fmt = (v) => Number(v.toFixed(2));
  let body = `<svg viewBox="0 0 640 470" role="img" aria-label="Illustrative moss pole assembly dimensions"><defs><linearGradient id="shaft"><stop stop-color="#445b42"/><stop offset=".40" stop-color="#a2bd89"/><stop offset=".72" stop-color="#7d9b6c"/><stop offset="1" stop-color="#384d39"/></linearGradient><linearGradient id="base"><stop stop-color="#655e4c"/><stop offset=".42" stop-color="#b3a789"/><stop offset="1" stop-color="#6b6953"/></linearGradient><pattern id="grid" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M28 0H0V28" fill="none" stroke="#b1c5aa" stroke-opacity=".045"/></pattern></defs><rect width="640" height="470" fill="url(#grid)"/><ellipse cx="${ax}" cy="${ground + 6}" rx="${a + 12}" ry="11" fill="#000" opacity=".22"/>`;
  const rect = (xx, yy, w, h, fill, extra = '') =>
    `<rect x="${fmt(xx)}" y="${fmt(yy)}" width="${fmt(w)}" height="${fmt(Math.max(0, h))}" rx="2" fill="${fill}" ${extra}/>`;
  body += `<path d="M${ax - a - 8} ${soilY} V${ground}H${ax + a + 8}V${soilY}" fill="#b7a582" fill-opacity=".065" stroke="#a99d80" stroke-opacity=".42" stroke-dasharray="4 5"/><path d="M${ax - a - 12} ${soilY}H${ax + a + 12}" stroke="#a99d80" stroke-dasharray="4 4"/>`;
  body += rect(ax - a, y(6), 2 * a, 6 * scale, 'url(#base)');
  body += `<path d="M${x - r - 8 * scale} ${y(6)} L${x - r} ${y(22)}H${x + r}L${x + r + 8 * scale} ${y(6)}Z" fill="url(#base)"/>`;
  body += rect(x - r, y(c.soil_height + gap), 2 * r, (c.soil_height - 22) * scale, 'url(#base)');
  for (let i = 0; i < n; i++) {
    const z = c.soil_height + i * c.section_length + (i + 2) * gap,
      top = y(z + c.section_length),
      h = c.section_length * scale;
    body += rect(x - r, top, 2 * r, h, 'url(#shaft)');
    const collar = Math.min(h / 4, 10 * scale);
    body += rect(x - r, top, 2 * r, collar, '#647e58');
    body += rect(x - r, top + h - collar, 2 * r, collar, '#566d4c');
    const rows = Math.max(1, Math.floor(c.section_length / 40)),
      pitch = (h - 2 * collar) / rows;
    for (let j = 0; j < rows; j++)
      for (let k = 0; k < 2; k++) {
        const xx = x + (k === 0 ? -0.46 : 0.46) * r,
          yy = top + collar + j * pitch + pitch * 0.16,
          hh = pitch * 0.68,
          ww = r * 0.3;
        body += `<path d="M${xx} ${yy} Q${xx + ww * 1.8} ${yy + hh * 0.49} ${xx} ${yy + hh} Q${xx - ww * 1.55} ${yy + hh * 0.5} ${xx} ${yy}Z" fill="#1b2d22" stroke="#d5e1bf" stroke-opacity=".35" stroke-width=".6"/>`;
      }
    if (gap) body += rect(x - r * 0.72, top - 18 * scale, 1.44 * r, 18 * scale, '#798e6d');
  }
  const capZ = c.soil_height + n * c.section_length + (n + 2) * gap,
    capTop = y(capZ + c.reservoir_height),
    capBottom = y(capZ);
  body += `<path d="M${x - r} ${capBottom}L${x - r} ${capTop + 6 * scale}Q${x - r * 0.94} ${capTop} ${x - r * 0.75} ${capTop}H${x + r * 0.75}Q${x + r * 0.94} ${capTop} ${x + r} ${capTop + 6 * scale}V${capBottom}Z" fill="url(#shaft)" stroke="#76936b" stroke-width=".7"/>`;
  body += rect(x - r - 1, capTop - 2.4 * scale - gap * scale, 2 * r + 2, Math.max(2, 2.4 * scale), '#c3d4ad');
  if (c.reinforcement && mode === 'exploded')
    body += `<path d="M${x} ${y(3)}V${y(capZ - 5)}" stroke="#e6c995" stroke-width="2.5" stroke-dasharray="5 5" opacity=".85"/>`;
  const tx = Math.min(530, Math.max(x + r + 35, 405));
  const call = (yy, label) =>
    `<path d="M${x + r + 4} ${yy}H${tx - 9}" stroke="#b7c5b1" stroke-opacity=".55"/><circle cx="${tx - 9}" cy="${yy}" r="2" fill="#b7c5b1"/><text x="${tx}" y="${yy + 4}" fill="#d5dfcb" font-size="11">${label}</text>`;
  body += call((capTop + capBottom) / 2, 'Wick reservoir');
  body += call(y(c.soil_height + n * c.section_length * 0.5 + (n / 2 + 2) * gap), `${n} × ${c.section_length} mm`);
  body += call(soilY, 'Soil line');
  body += `<path d="M${ax - a} ${ground + 22}H${ax + a}m${-2 * a} -4v8m${2 * a} -8v8" stroke="#9baa96" stroke-width="1"/><text x="${ax}" y="${ground + 38}" text-anchor="middle" fill="#aebdac" font-size="10">Ø ${round(d.anchor_d, 1)} mm</text></svg>`;
  $('schematic').innerHTML = body;
}
function stopJob(text = 'Generation cancelled.') {
  if (active) {
    active.abort.abort();
    active.worker?.terminate();
    active = null;
  }
  message = text;
  problem = '';
}
function fail(job, e) {
  if (active !== job) return;
  job.worker?.terminate();
  active = null;
  problem = String(e?.message || e);
  message = 'No kit exported. Resolve the error and try again.';
  render();
}
function accept(job, id, bytes, metadata) {
  if (active !== job) return;
  const part = job.parts.find((p) => p.id === id);
  if (!part || job.results.has(id)) throw Error('Unexpected or duplicate STL from generator');
  const check = metadata || checkBinaryStl(bytes);
  if (!matchesPlan(check.size, part.size))
    throw Error(`${LABELS[id]} dimensions differ from plan: ${check.size.map((x) => x.toFixed(2)).join(' × ')} mm.`);
  job.results.set(id, bytes);
  message = `${job.results.size} of ${job.parts.length} unique components ready.`;
  render();
}
function finish(job) {
  if (active !== job) return;
  if (job.results.size !== job.parts.length) {
    fail(job, Error('Incomplete part family'));
    return;
  }
  job.worker?.terminate();
  meshes = job.results;
  meshKey = cadKey(job.config);
  active = null;
  message = 'Matched kit ready. Print the two fit coupons first.';
  problem = '';
  render();
}
async function generate() {
  if (!plan || plan.errors.length || active) return;
  const c = normalize(plan.config);
  if (!stockMatch(c) && (!rustReady || !bundled)) return;
  const job = {
    id: ++jobNumber,
    config: c,
    parts: plan.parts.map((p) => ({ ...p })),
    results: new Map(),
    abort: new AbortController(),
    worker: null,
  };
  active = job;
  problem = '';
  message = stockMatch(c) ? 'Loading exact original STL assets…' : 'Loading CAD engine in a worker…';
  render();
  try {
    if (stockMatch(c)) {
      for (const p of job.parts) {
        if (active !== job) return;
        const r = await getAsset(`stl/${p.id}.stl`, job.abort.signal);
        const bytes = new Uint8Array(await r.arrayBuffer());
        accept(job, p.id, bytes);
      }
      finish(job);
      return;
    }
    const source = await (await getAsset('rhizome.scad', job.abort.signal)).text();
    if (active !== job) return;
    const worker = new Worker(new URL('./cad-worker.js', import.meta.url), { type: 'module' });
    job.worker = worker;
    worker.onerror = (e) => fail(job, Error(e.message || 'CAD worker failed to initialize'));
    worker.onmessage = ({ data }) => {
      if (active !== job || data.id !== job.id) return;
      try {
        if (data.type === 'progress') {
          message = `Generating ${LABELS[data.part]}…`;
          render();
        } else if (data.type === 'part') accept(job, data.part, data.bytes, data.metadata);
        else if (data.type === 'done') finish(job);
        else if (data.type === 'error') fail(job, Error(data.message));
      } catch (e) {
        fail(job, e);
      }
    };
    worker.postMessage({ id: job.id, config: job.config, parts: job.parts.map((p) => p.id), source });
  } catch (e) {
    fail(job, e);
  }
}
async function downloadZip() {
  if (!complete()) return;
  const snapshot = plan,
    selected = new Map(meshes),
    key = meshKey;
  $('zip').disabled = true;
  try {
    if (!zipArchive) {
      if (!defaultFull()) throw Error('Full ZIP export requires the dependency build.');
      const bytes = new Uint8Array(await (await getAsset('default-kit.zip')).arrayBuffer());
      if (meshKey !== key || !complete() || plan !== snapshot) return;
      download('rhizome-default-kit.zip', bytes, 'application/zip');
      return;
    }
    const documents = {};
    for (const [name, from] of Object.entries(KIT_DOCUMENTS)) documents[name] = await (await getAsset(from)).text();
    if (meshKey !== key || !complete() || plan !== snapshot) return;
    download('rhizome-print-kit.zip', zipArchive(kitFiles(snapshot, selected, documents)), 'application/zip');
  } catch (e) {
    problem = String(e?.message || e);
  } finally {
    render();
  }
}
form.addEventListener('input', () => refresh());
form.addEventListener('submit', (e) => e.preventDefault());
$('preset').addEventListener('change', (e) => {
  if (PRESETS[e.target.value]) setConfig(PRESETS[e.target.value], e.target.value);
});
$('reset').addEventListener('click', () => setConfig(DEFAULT, 'standard'));
$('assembled').addEventListener('click', () => {
  mode = 'assembled';
  render();
});
$('exploded').addEventListener('click', () => {
  mode = 'exploded';
  render();
});
$('focus').addEventListener('change', (e) => {
  focus = e.target.value;
  updateView();
});
$('fit').addEventListener('click', () => viewer?.fit());
$('generate').addEventListener('click', generate);
$('cancel').addEventListener('click', () => {
  stopJob();
  render();
});
$('zip').addEventListener('click', downloadZip);
$('save').addEventListener('click', () => {
  if (plan) download('rhizome-design.json', json(designFile(plan.config)), 'application/json');
});
$('exportPreset').addEventListener('click', () => {
  if (plan && !plan.errors.length) download('rhizome.json', json(presetFile(plan.config)), 'application/json');
});
$('import').addEventListener('click', () => $('file').click());
$('file').addEventListener('change', async (e) => {
  const f = e.target.files?.[0];
  e.target.value = '';
  if (!f) return;
  try {
    if (f.size > 65536) throw Error('Design JSON exceeds 64 KiB.');
    setConfig(readDesign(JSON.parse(await f.text())));
  } catch (e) {
    problem = String(e?.message || e);
    render();
  }
});
writeForm(DEFAULT);
refresh(true);
if (bundled) {
  Promise.allSettled([
    import('./rust-adapter.js')
      .then((m) => m.loadRustPlanner())
      .then((p) => {
        planner = p;
        rustReady = true;
      }),
    import('./viewer.js').then((m) => {
      viewer = new m.Viewer($('viewer'));
    }),
    import('./zip-adapter.js').then((m) => {
      zipArchive = m.archive;
    }),
  ]).then(() => {
    initialized = true;
    refresh(true);
  });
} else initialized = true;
