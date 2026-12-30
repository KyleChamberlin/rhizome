// SPDX-License-Identifier: MIT

import { openShare, WILD_ROOTS } from './beta/openings.ts';
import { $, the } from './dom.ts';
import { closeInvitation, invitationClosed, prefersBeta, switchTo, takeDesign, takeNote } from './experience.ts';
import { download, getAsset, kitDocuments } from './files.ts';
import { json, type Meshes } from './kit.ts';
import { makeKit } from './kit-maker.ts';
import {
  CONNECTOR,
  type Config,
  cadKey,
  DEFAULT,
  designFile,
  isPart,
  LABELS,
  normalize,
  type PartId,
  type Plan,
  type Planner,
  PRESETS,
  type PresetName,
  presetFile,
  readDesign,
  referencePlan,
  stockMatch,
} from './model.ts';
import { shoppingLink } from './supplies.ts';
import { messageOf, sure } from './typed.ts';
import type { Mode, Viewer } from './viewer.ts';
import type { WholeKit } from './whole-kit.ts';
import type { archive } from './zip-adapter.ts';

const form = the('form', HTMLFormElement),
  presetSelect = the('preset', HTMLSelectElement),
  focusSelect = the('focus', HTMLSelectElement),
  picker = the('file', HTMLInputElement),
  generateButton = the('generate', HTMLButtonElement),
  zipButton = the('zip', HTMLButtonElement),
  progress = the('progress', HTMLProgressElement);
let planner: Planner = referencePlan,
  rustReady = false,
  viewer: Viewer | null = null,
  zipArchive: typeof archive | null = null,
  wholeKit: WholeKit | null = null,
  initialized = false,
  touched = false;
let config: Config = { ...DEFAULT },
  plan: Plan | null = null,
  inputError = '',
  mode: Mode = 'assembled',
  meshKey = '',
  meshes: Meshes = new Map(),
  active: { abort: AbortController; total: number; done: number } | null = null;
let message = 'Ready to configure.',
  problem = '',
  focus: PartId | 'assembly' = 'assembly';
const round = (x: number, d = 0) => (Number.isFinite(x) ? x.toFixed(d) : '—');
const isPreset = (name: string): name is PresetName => Object.hasOwn(PRESETS, name);
function control(name: string) {
  const found = form.elements.namedItem(name);
  if (found === null || found instanceof HTMLInputElement || found instanceof HTMLSelectElement) return found;
  throw Error(`${name} is not a form control.`);
}
const complete = () =>
  Boolean(plan && !plan.errors.length && meshKey === cadKey(plan.config) && plan.parts.every((p) => meshes.has(p.id)));
const defaultFull = () => plan && JSON.stringify(plan.config) === JSON.stringify(DEFAULT);
function writeForm(c: Readonly<Config>) {
  for (const [k, v] of Object.entries(c)) {
    const el = control(k);
    if (el) {
      if (typeof v !== 'boolean') el.value = String(v);
      else if (el instanceof HTMLInputElement) el.checked = v;
    }
  }
}
function formConfig() {
  const raw: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(DEFAULT)) {
    const el = sure(control(k), k),
      input = el instanceof HTMLInputElement ? el : null;
    raw[k] = typeof v === 'boolean' ? input?.checked : input ? input.valueAsNumber : Number(el.value);
  }
  return normalize(raw);
}
function setConfig(c: Readonly<Config>, preset = 'custom') {
  writeForm(normalize(c));
  presetSelect.value = preset;
  touched = true;
  refresh(true);
}
function refresh(fromPreset = false) {
  if (!fromPreset) {
    presetSelect.value = 'custom';
    touched = true;
  }
  let next: Plan | null = null;
  try {
    config = formConfig();
    next = planner(config);
    inputError = '';
  } catch (e) {
    inputError = messageOf(e);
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
function line(text: string, cls = '') {
  const li = document.createElement('li');
  li.textContent = text;
  if (cls) li.className = cls;
  return li;
}
function updateRuntime() {
  $('runtime').textContent = rustReady
    ? 'Rust / WASM ready'
    : initialized
      ? 'Runtime needs attention'
      : 'Loading Rust / WASM…';
  $('runtime').classList.toggle('ready', rustReady);
  $('runtimeNote').textContent = rustReady
    ? 'Client-side geometry. Your settings and generated files stay in this browser.'
    : 'The Rust planner is not ready. Custom generation is disabled until it loads successfully.';
}
function render() {
  updateRuntime();
  const c = plan?.config || config,
    d = plan?.dimensions,
    valid = Boolean(plan && !plan.errors.length),
    ready = complete();
  the('shopping', HTMLAnchorElement).href = shoppingLink(c);
  const roots = c.wall_pattern === WILD_ROOTS;
  $('backValue').textContent = `${round((c.closed_back_deg / 360) * 100)}% · ${c.closed_back_deg}°`;
  $('spaceValue').textContent = `about ${c.gap_width} mm`;
  $('supportValue').textContent = `about ${c.branch_width} mm`;
  for (const name of ['gap_width', 'branch_width']) sure(control(name), name).disabled = !roots;
  $('openValue').textContent = valid ? `About ${round(openShare(c) * 100)}% of each section is open.` : '';
  sure(control('rod_d'), 'rod_d').disabled = !c.reinforcement;
  $('sectionPrint').textContent = d
    ? `Print height ${round(c.section_length + 18)} mm · 18 mm slides into the next part`
    : '';
  $('waterHint').textContent = d
    ? `Minimum height ${round(d.min_reservoir_h, 1)} mm. A wick over the chimney waters the moss.`
    : 'A wick over the chimney waters the moss.';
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
      if (plan && complete())
        download(`rhizome-${CONNECTOR}-${plan.config.pole_d}mm-${p.id}.stl`, sure(meshes.get(p.id), p.id));
    });
    action.append(b);
    tr.append(name, qty, size, action);
    rows.append(tr);
  }
  $('kitStatus').textContent = active ? 'Generating' : ready ? 'Ready' : 'Not generated';
  $('kitStatus').className = `statuschip${active ? ' busy' : ready ? ' ready' : ''}`;
  generateButton.textContent = active
    ? 'Generating…'
    : valid && stockMatch(c)
      ? 'Load matching STL kit'
      : 'Generate print kit';
  generateButton.disabled = !valid || Boolean(active) || (!stockMatch(c) && !rustReady);
  $('cancel').hidden = !active;
  zipButton.disabled = !ready || (!zipArchive && !defaultFull());
  the('save', HTMLButtonElement).disabled = !plan;
  the('exportPreset', HTMLButtonElement).disabled = !valid;
  progress.hidden = !active;
  progress.max = active?.total || 1;
  progress.value = active?.done || 0;
  $('generationError').hidden = !problem;
  $('generationError').textContent = problem;
  $('progressText').textContent = message;
  $('assembled').classList.toggle('selected', mode === 'assembled');
  $('exploded').classList.toggle('selected', mode === 'exploded');
  $('assembled').setAttribute('aria-pressed', String(mode === 'assembled'));
  $('exploded').setAttribute('aria-pressed', String(mode === 'exploded'));
  updateView();
}
function updateView() {
  const exact = complete() && viewer;
  focusSelect.replaceChildren(new Option('Full assembly', 'assembly'));
  if (exact) for (const p of sure(plan, 'plan').parts) focusSelect.add(new Option(LABELS[p.id], p.id));
  focusSelect.disabled = !exact;
  focusSelect.value = exact && focus !== 'assembly' && meshes.has(focus) ? focus : 'assembly';
  the('fit', HTMLButtonElement).disabled = !exact;
  $('viewer').hidden = !exact;
  $('schematic').hidden = Boolean(exact);
  if (exact) {
    $('previewLabel').textContent = 'EXACT STL GEOMETRY';
    $('viewCaption').textContent =
      'Orbit, pan and zoom. Preview positions are nominal; print tolerances still require coupons. The reinforcement shaft is not a printed part.';
    try {
      exact.show(sure(plan, 'plan'), meshes, mode, focus);
    } catch (e) {
      console.error('3D viewer failed; falling back to the schematic.', e);
      exact.dispose();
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
  const y = (z: number) => ground - z * scale,
    fmt = (v: number) => Number(v.toFixed(2));
  let body = `<svg viewBox="0 0 640 470" role="img" aria-label="Illustrative moss pole assembly dimensions"><defs><linearGradient id="shaft"><stop stop-color="#445b42"/><stop offset=".40" stop-color="#a2bd89"/><stop offset=".72" stop-color="#7d9b6c"/><stop offset="1" stop-color="#384d39"/></linearGradient><linearGradient id="base"><stop stop-color="#655e4c"/><stop offset=".42" stop-color="#b3a789"/><stop offset="1" stop-color="#6b6953"/></linearGradient><pattern id="grid" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M28 0H0V28" fill="none" stroke="#b1c5aa" stroke-opacity=".045"/></pattern></defs><rect width="640" height="470" fill="url(#grid)"/><ellipse cx="${ax}" cy="${ground + 6}" rx="${a + 12}" ry="11" fill="#000" opacity=".22"/>`;
  const rect = (xx: number, yy: number, w: number, h: number, fill: string, extra = '') =>
    `<rect x="${fmt(xx)}" y="${fmt(yy)}" width="${fmt(w)}" height="${fmt(Math.max(0, h))}" rx="2" fill="${fill}" ${extra}/>`;
  body += `<path d="M${ax - a - 8} ${soilY} V${ground}H${ax + a + 8}V${soilY}" fill="#b7a582" fill-opacity=".065" stroke="#a99d80" stroke-opacity=".42" stroke-dasharray="4 5"/><path d="M${ax - a - 12} ${soilY}H${ax + a + 12}" stroke="#a99d80" stroke-dasharray="4 4"/>`;
  body += rect(ax - a, y(6), 2 * a, 6 * scale, 'url(#base)');
  body += `<path d="M${x - r - 8 * scale} ${y(6)} L${x - r} ${y(17)}V${y(24)}H${x + r}V${y(17)}L${x + r + 8 * scale} ${y(6)}Z" fill="url(#base)"/>`;
  body += rect(x - r, y(c.soil_height + gap), 2 * r, (c.soil_height - 24) * scale, 'url(#base)');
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
    if (gap) body += rect(x - r * 0.72, top + h, 1.44 * r, 18 * scale, '#798e6d');
  }
  const capZ = c.soil_height + n * c.section_length + (n + 2) * gap,
    capTop = y(capZ + c.reservoir_height),
    capBottom = y(capZ);
  body += `<path d="M${x - r} ${capBottom}L${x - r} ${capTop + 6 * scale}Q${x - r * 0.94} ${capTop} ${x - r * 0.75} ${capTop}H${x + r * 0.75}Q${x + r * 0.94} ${capTop} ${x + r} ${capTop + 6 * scale}V${capBottom}Z" fill="url(#shaft)" stroke="#76936b" stroke-width=".7"/>`;
  body += rect(x - r - 1, capTop - 2.4 * scale - gap * scale, 2 * r + 2, Math.max(2, 2.4 * scale), '#c3d4ad');
  if (c.reinforcement && mode === 'exploded')
    body += `<path d="M${x} ${y(3)}V${y(capZ - 5)}" stroke="#e6c995" stroke-width="2.5" stroke-dasharray="5 5" opacity=".85"/>`;
  const tx = Math.min(530, Math.max(x + r + 35, 405));
  const call = (yy: number, label: string) =>
    `<path d="M${x + r + 4} ${yy}H${tx - 9}" stroke="#b7c5b1" stroke-opacity=".55"/><circle cx="${tx - 9}" cy="${yy}" r="2" fill="#b7c5b1"/><text x="${tx}" y="${yy + 4}" fill="#d5dfcb" font-size="11">${label}</text>`;
  body += call((capTop + capBottom) / 2, 'Wick reservoir');
  body += call(y(c.soil_height + n * c.section_length * 0.5 + (n / 2 + 2) * gap), `${n} × ${c.section_length} mm`);
  body += call(soilY, 'Soil line');
  body += `<path d="M${ax - a} ${ground + 22}H${ax + a}m${-2 * a} -4v8m${2 * a} -8v8" stroke="#9baa96" stroke-width="1"/><text x="${ax}" y="${ground + 38}" text-anchor="middle" fill="#aebdac" font-size="10">Ø ${round(d.anchor_d, 1)} mm</text></svg>`;
  $('schematic').innerHTML = body;
}
function stopJob(text = 'Generation cancelled.') {
  active?.abort.abort();
  active = null;
  message = text;
  problem = '';
}
async function generate() {
  if (!plan || plan.errors.length || active) return;
  const chosen = plan,
    stock = stockMatch(chosen.config);
  if (!stock && !rustReady) return;
  const job = { abort: new AbortController(), total: chosen.parts.length, done: 0 };
  active = job;
  problem = '';
  message = stock ? 'Loading exact original STL assets…' : 'Loading CAD engine in a worker…';
  render();
  const report = (text: string) => {
    message = text;
    render();
  };
  try {
    const made = await makeKit(chosen, {
      getAsset,
      signal: job.abort.signal,
      onStart: (id) => report(`Generating ${LABELS[id]}…`),
      onPart: (_id, _bytes, done) => {
        job.done = done;
        report(`${done} of ${job.total} unique components ready.`);
      },
    });
    if (active !== job) return;
    meshes = made;
    meshKey = cadKey(chosen.config);
    message = 'Matched kit ready. Print the two fit coupons first.';
  } catch (e) {
    if (active !== job) return;
    problem = messageOf(e);
    message = 'No kit exported. Resolve the error and try again.';
  }
  active = null;
  render();
}
async function downloadZip() {
  if (!complete()) return;
  const snapshot = sure(plan, 'plan'),
    selected = new Map(meshes),
    key = meshKey;
  zipButton.disabled = true;
  try {
    if (!zipArchive) {
      if (!defaultFull()) throw Error('The ZIP maker did not load. Reload the page.');
      const bytes = new Uint8Array(await (await getAsset('default-kit.zip')).arrayBuffer());
      if (meshKey !== key || !complete() || plan !== snapshot) return;
      download('rhizome-default-kit.zip', bytes, 'application/zip');
      return;
    }
    const documents = await kitDocuments();
    if (meshKey !== key || !complete() || plan !== snapshot) return;
    download(
      'rhizome-print-kit.zip',
      zipArchive(sure(wholeKit, 'wholeKit')(snapshot, selected, documents)),
      'application/zip',
    );
  } catch (e) {
    problem = messageOf(e);
  } finally {
    render();
  }
}
form.addEventListener('input', () => refresh());
form.addEventListener('submit', (e) => e.preventDefault());
presetSelect.addEventListener('change', () => {
  const { value } = presetSelect;
  if (isPreset(value)) setConfig(PRESETS[value], value);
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
focusSelect.addEventListener('change', () => {
  const { value } = focusSelect;
  focus = isPart(value) ? value : 'assembly';
  updateView();
});
$('fit').addEventListener('click', () => viewer?.fit());
generateButton.addEventListener('click', generate);
$('cancel').addEventListener('click', () => {
  stopJob();
  render();
});
zipButton.addEventListener('click', downloadZip);
$('save').addEventListener('click', () => {
  if (plan) download('rhizome-design.json', json(designFile(plan.config)), 'application/json');
});
$('exportPreset').addEventListener('click', () => {
  if (plan && !plan.errors.length) download('rhizome.json', json(presetFile(plan.config)), 'application/json');
});
$('import').addEventListener('click', () => picker.click());
picker.addEventListener('change', async () => {
  const f = picker.files?.[0];
  picker.value = '';
  if (!f) return;
  try {
    if (f.size > 65536) throw Error('Design JSON exceeds 64 KiB.');
    setConfig(readDesign(JSON.parse(await f.text())));
  } catch (e) {
    problem = messageOf(e);
    render();
  }
});
const carried = takeDesign();
if (carried) setConfig(carried);
else {
  writeForm(DEFAULT);
  refresh(true);
}
if (prefersBeta()) location.replace('./beta.html');
const note = takeNote();
$('experienceNote').textContent = note;
$('experienceNote').hidden = !note;
$('betaSwitch').hidden = false;
$('invitation').hidden = Boolean(note) || invitationClosed();
for (const id of ['betaSwitch', 'tryBeta'])
  $(id).addEventListener('click', () => switchTo('beta', { config: touched ? plan?.config : null }));
$('closeInvitation').addEventListener('click', () => {
  closeInvitation();
  $('invitation').hidden = true;
});
Promise.allSettled([
  import('./rust-adapter.ts')
    .then((m) => m.loadRustPlanner())
    .then((p) => {
      planner = p;
      rustReady = true;
    }),
  import('./viewer.ts').then((m) => {
    viewer = new m.Viewer($('viewer'));
  }),
  Promise.all([import('./zip-adapter.ts'), import('./whole-kit.ts')]).then(([zip, kit]) => {
    zipArchive = zip.archive;
    wholeKit = kit.wholeKit;
  }),
]).then(() => {
  initialized = true;
  if (active) render();
  else refresh(true);
});
