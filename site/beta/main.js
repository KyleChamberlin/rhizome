// SPDX-License-Identifier: MIT
import '@fontsource-variable/fraunces/full.css';
import { switchTo, takeDesign } from '../experience.js';
import { download, getAsset, kitDocuments } from '../files.js';
import { json, kitFiles } from '../kit.js';
import { makeKit } from '../kit-maker.js';
import { CONNECTOR, cadKey, DEFAULT, designFile, readDesign } from '../model.js';
import { loadRustPlanner } from '../rust-adapter.js';
import { archive } from '../zip-adapter.js';
import { Confetti } from './confetti.js';
import { Garden } from './garden.js';
import { HANDLES, Handles, spots } from './handles.js';
import { leafPicture } from './leaves.js';
import { FILAMENTS } from './plastic.js';
import { rememberedPlant, rememberPlant } from './saved.js';
import { change, KNOBS, shapeOf, withPrinter } from './shape.js';
import { Sound } from './sound.js';
import { SPECIES } from './species.js';
import { MOOD_NAMES, Stage } from './stage.js';
import { Tape } from './tape.js';
import { cm, PART_NAMES, PRINTERS, plainWarnings } from './words.js';
import { Workshop } from './workshop.js';

const $ = (id) => document.getElementById(id);
const STEPS = ['plant', 'pot', 'pole', 'print'];
const FIRST_KNOB = { pot: 'floor', pole: 'height' };
const MOOD_LABELS = { morning: 'Morning', golden: 'Golden hour', night: 'Night' };
const MOOD_ICONS = { morning: '☀', golden: '◒', night: '☾' };
const NO_3D = 'Your browser could not start the 3D view, so here is the classic designer.';
const NO_PLANNER = 'The new UX could not load completely, so here is the classic designer.';
const sound = new Sound();

function openStage() {
  try {
    return new Stage($('scene'), { still: matchMedia('(prefers-reduced-motion: reduce)').matches });
  } catch (error) {
    console.error('No 3D view.', error);
    return null;
  }
}

function start(stage, planner) {
  const garden = new Garden(stage),
    workshop = new Workshop(stage, garden.pole.sketches),
    tape = new Tape(),
    confetti = new Confetti();
  stage.scene.add(garden.group, workshop.group, tape.group, confetti.mesh);
  let shape = shapeOf(DEFAULT),
    plan = planner(shape.config),
    step = 'plant',
    knob = 'floor',
    kit = null,
    job = null,
    built = false,
    stale = true,
    refit = false,
    hush = 0;

  const say = (text) => {
    $('say').textContent = text;
    $('say').classList.toggle('shown', Boolean(text));
    clearTimeout(hush);
    if (text) hush = setTimeout(() => $('say').classList.remove('shown'), 5200);
  };
  const withdraw = () => {
    job?.abort.abort();
    job = null;
    kit = null;
    built = false;
    garden.stopAssembly();
    garden.pole.use(null);
    $('problem').hidden = true;
  };
  const accept = (next) => {
    if (cadKey(next.config) !== cadKey(shape.config)) withdraw();
    shape = next;
    plan = planner(shape.config);
    stale = true;
  };
  const read = (name) => KNOBS[name].read(shape);
  const pull = (name, value) => {
    const before = read(name),
      { shape: next, stopped } = change(shape, name, value, planner),
      after = KNOBS[name].read(next);
    focusOn(name);
    if (after !== before) {
      accept(next);
      garden.nudge(name, (after - before) / 10);
      sound.tick();
      if (!stopped) say('');
    }
    if (stopped) {
      if ($('say').textContent !== stopped || !$('say').classList.contains('shown')) sound.stop();
      say(stopped);
    }
  };
  function focusOn(name) {
    if (name === knob) return;
    knob = name;
    tape.restart();
  }
  const small = () => innerWidth < 700;
  const place = () =>
    step === 'print' && !built ? workshop.frame() : garden.frame(step === 'print' ? 'pole' : step, small());
  const frameCamera = () => stage.lookAt(place());
  const handles = new Handles($('handles'), {
    stage,
    read,
    pull,
    focus: focusOn,
    release: () => {
      refit = true;
    },
  });
  const reframe = () => {
    const { target, width, height } = place();
    stage.lookAt({ target, width, height });
  };

  const measureMargins = () => {
    const card = $('card').getBoundingClientRect(),
      wide = innerWidth > 820;
    stage.setMargins(
      wide
        ? { left: card.right + 10, right: 24, top: 84, bottom: 40 }
        : { left: 0, right: 0, top: 112, bottom: innerHeight - card.top + 6 },
    );
  };
  stage.onResize = () => {
    measureMargins();
    reframe();
  };

  const PAINT = {
    plant() {
      const { latin, story } = SPECIES[garden.plant.id],
        name = document.createElement('i');
      name.textContent = latin;
      $('sum').replaceChildren(name, `${story} This changes the picture, not the files.`);
    },
    pot() {
      $('sum').textContent =
        `The foot will be ${cm(plan.dimensions.anchor_d)} across and fits through the opening of your pot.`;
    },
    pole() {
      const { section_count, section_length, closed_back_deg, reinforcement } = shape.config;
      $('sum').textContent =
        `${section_count} climbing ${section_count === 1 ? 'section' : 'sections'} of ${cm(section_length)}. The tank gives about ${Math.round(plan.dimensions.usable_ml)} ml of water.`;
      $('back').setAttribute('aria-pressed', String(closed_back_deg > 0));
      $('stick').setAttribute('aria-pressed', String(reinforcement));
      $('stickSize').hidden = !reinforcement;
      if (document.activeElement !== $('stickInput')) $('stickInput').value = (shape.config.rod_d / 10).toFixed(2);
    },
    print() {
      const making = Boolean(job),
        total = plan.parts.length;
      $('make').hidden = Boolean(kit) || making;
      $('make').textContent = $('problem').hidden ? 'Print my pole' : 'Try again';
      $('making').hidden = !making;
      $('bar').max = total;
      $('bar').value = job?.done ?? 0;
      $('ready').hidden = !kit;
      $('printerFields').disabled = making;
      const { bed_x, bed_y, bed_z } = shape.config,
        known = Object.entries(PRINTERS).find(([, size]) => size.join() === [bed_x, bed_y, bed_z].join())?.[0];
      if (!$('ownPrinter').dataset.chosen) $('printer').value = known ?? 'other';
      $('ownPrinter').hidden = $('printer').value !== 'other';
      for (const [id, value] of [
        ['bedX', bed_x],
        ['bedY', bed_y],
        ['bedZ', bed_z],
      ])
        if (document.activeElement !== $(id)) $(id).value = (value / 10).toFixed(1);
      $('sum').textContent = kit
        ? 'These are the real files for your pot.'
        : `${plan.parts.reduce((sum, { qty }) => sum + qty, 0)} pieces, ${total} different files. All made on this device.`;
      $('files').replaceChildren(
        ...(kit ? plan.parts : [])
          .toSorted((a, b) => b.id.startsWith('test_') - a.id.startsWith('test_'))
          .map(({ id, qty }) => {
            const row = document.createElement('li'),
              button = document.createElement('button');
            button.type = 'button';
            button.textContent = 'Download';
            button.setAttribute('aria-label', `Download ${PART_NAMES[id]}`);
            button.addEventListener('click', () =>
              download(`rhizome-${CONNECTOR}-${plan.config.pole_d}mm-${id}.stl`, kit.get(id)),
            );
            row.append(`${qty} × ${PART_NAMES[id]}`, button);
            return row;
          }),
      );
    },
  };
  const paint = () => {
    PAINT[step]();
    const warnings = plainWarnings(plan);
    $('warnings').textContent = warnings.join(' ');
    $('warnings').hidden = !warnings.length;
    $('badge').textContent = kit ? 'Exact shape, from your files' : 'Sketch. The exact shape comes when you print';
    handles.refresh();
  };
  const go = (next) => {
    step = next;
    say('');
    document.body.dataset.step = step;
    for (const name of STEPS) {
      $(`${name}Step`).hidden = name !== step;
      $(`${name}Tab`).setAttribute('aria-current', name === step ? 'step' : 'false');
    }
    const at = STEPS.indexOf(step);
    $('previous').hidden = at === 0;
    $('next').hidden = at === STEPS.length - 1;
    handles.show(step);
    if (FIRST_KNOB[step]) {
      knob = FIRST_KNOB[step];
      tape.restart();
    }
    if (step === 'print' && !kit && !job) workshop.prepare(plan, garden.pole.color, small());
    showPlace();
    stale = true;
    paint();
    measureMargins();
    frameCamera();
  };
  const showPlace = () => {
    const atWork = step === 'print' && !built,
      measuring = Boolean(FIRST_KNOB[step]);
    garden.group.visible = !atWork;
    workshop.group.visible = atWork;
    tape.group.visible = measuring;
    stage.steady = measuring;
    if (step !== 'print') garden.stopAssembly();
    garden.openPot(step === 'pot' ? 1 : 0);
  };

  const make = async () => {
    if (job) return;
    const mine = { abort: new AbortController(), done: 0 },
      chosen = plan;
    job = mine;
    built = false;
    $('problem').hidden = true;
    workshop.prepare(plan, garden.pole.color, small());
    showPlace();
    frameCamera();
    $('doing').textContent = 'Warming up';
    paint();
    measureMargins();
    try {
      const made = await makeKit(chosen, {
        getAsset,
        signal: mine.abort.signal,
        onStart: (id) => {
          $('doing').textContent = `Shaping: ${PART_NAMES[id]}`;
        },
        onPart: (id, bytes, done) => {
          if (job !== mine) return;
          mine.done = done;
          $('bar').value = done;
          workshop.add(id, bytes);
        },
      });
      if (job !== mine) return;
      kit = made;
      job = null;
      paint();
      stage.onResize();
      const { run } = workshop;
      await workshop.printing;
      if (run !== workshop.run || step !== 'print' || built) return;
      confetti.throw(stage, stage.goal.target);
      sound.cheer();
    } catch (error) {
      if (job !== mine) return;
      console.error('No kit.', error);
      job = null;
      workshop.prepare(plan, garden.pole.color, small());
      $('problem').hidden = false;
      paint();
      stage.onResize();
    }
  };
  workshop.onDone = () => sound.pop(workshop.exact.size);

  const useDesign = (config) => {
    const next = shapeOf(config);
    if (planner(next.config).errors.length) {
      say('That design cannot be printed as it is, so your last one is still here.');
      return;
    }
    withdraw();
    shape = next;
    plan = planner(shape.config);
    delete $('ownPrinter').dataset.chosen;
    go(step);
  };
  const usePrinter = (size) => {
    const { shape: next, stopped } = withPrinter(shape, size, planner);
    if (stopped) say(`Your pole does not fit that printer. ${stopped}`);
    else {
      const resized = cadKey(next.config) !== cadKey(shape.config);
      accept(next);
      if (!kit) workshop.prepare(plan, garden.pole.color, small());
      if (resized) say(`The sections are now ${cm(shape.config.section_length)} tall, so they fit your printer.`);
    }
    showPlace();
    paint();
    frameCamera();
  };

  const choosePlant = (id) => {
    garden.plant.become(id);
    garden.plant.rustle(1);
    $('plants').querySelector(`[value="${id}"]`).checked = true;
    rememberPlant(id);
    stale = true;
    refit = true;
  };
  for (const [id, { name }] of Object.entries(SPECIES)) {
    const label = document.createElement('label'),
      input = document.createElement('input');
    input.type = 'radio';
    input.name = 'plant';
    input.value = id;
    label.append(input, leafPicture(id), name.replace('philodendron', 'philo\u00addendron'));
    input.addEventListener('change', () => {
      choosePlant(id);
      sound.pop(Object.keys(SPECIES).indexOf(id));
    });
    $('plants').append(label);
  }
  for (const [name, color] of Object.entries(FILAMENTS)) {
    const label = document.createElement('label'),
      input = document.createElement('input');
    input.type = 'radio';
    input.name = 'filament';
    input.value = name;
    input.checked = color === garden.pole.color;
    input.setAttribute('aria-label', name);
    label.title = name;
    label.style.setProperty('--filament', color);
    label.append(input);
    input.addEventListener('change', () => {
      garden.pole.paint(color);
      garden.nudge('pole', 4);
      sound.pop(Object.keys(FILAMENTS).indexOf(name));
    });
    $('filaments').append(label);
  }
  for (const name of Object.keys(PRINTERS)) $('printer').add(new Option(name, name), $('printer').options.length - 1);
  for (const name of STEPS) $(`${name}Tab`).addEventListener('click', () => go(name));
  $('next').addEventListener('click', () => go(STEPS[STEPS.indexOf(step) + 1]));
  $('previous').addEventListener('click', () => go(STEPS[STEPS.indexOf(step) - 1]));
  $('shuffle').addEventListener('click', () => {
    pull('pattern', (shape.config.organic_seed + 137) % 1000);
    garden.nudge('pole', 8);
  });
  $('back').addEventListener('click', () => pull('back', shape.config.closed_back_deg ? 0 : 120));
  $('stick').addEventListener('click', () => pull('stick', shape.config.reinforcement ? 0 : shape.config.rod_d));
  $('stickInput').addEventListener('change', (event) => {
    if (Number.isFinite(event.target.valueAsNumber)) pull('stick', Math.max(5, event.target.valueAsNumber * 10));
    event.target.blur();
    paint();
  });
  $('glaze').addEventListener('click', () => {
    garden.pot.nextGlaze();
    garden.nudge('floor', 6);
    sound.pop(garden.pot.glaze);
  });
  $('printer').addEventListener('change', ({ target }) => {
    if (target.value === 'other') {
      $('ownPrinter').dataset.chosen = 'yes';
      $('ownPrinter').hidden = false;
      measureMargins();
      return;
    }
    delete $('ownPrinter').dataset.chosen;
    usePrinter(PRINTERS[target.value]);
  });
  for (const id of ['bedX', 'bedY', 'bedZ'])
    $(id).addEventListener('change', () => {
      const size = ['bedX', 'bedY', 'bedZ'].map((each) =>
        Math.min(500, Math.max(60, Math.round($(each).valueAsNumber * 10))),
      );
      if (size.every(Number.isFinite)) usePrinter(size);
    });
  $('make').addEventListener('click', make);
  $('stop').addEventListener('click', () => {
    withdraw();
    workshop.prepare(plan, garden.pole.color, small());
    paint();
  });
  $('kit').addEventListener('click', async () => {
    const [chosen, files] = [plan, kit];
    try {
      const documents = await kitDocuments();
      if (kit === files)
        download('rhizome-print-kit.zip', archive(kitFiles(chosen, files, documents)), 'application/zip');
    } catch (error) {
      console.error('No download.', error);
      say('The download did not work. Please try again.');
    }
  });
  $('assemble').addEventListener('click', async () => {
    built = true;
    workshop.waiting = [];
    showPlace();
    frameCamera();
    await garden.assemble(new Map(workshop.exact), sound);
  });
  $('mood').addEventListener('click', () => {
    const next = MOOD_NAMES[(MOOD_NAMES.indexOf(stage.moodName) + 1) % MOOD_NAMES.length];
    stage.setMood(next);
    document.body.dataset.mood = next;
    $('mood').querySelector('span').textContent = MOOD_LABELS[next];
    $('mood').querySelector('b').textContent = MOOD_ICONS[next];
  });
  $('sound').addEventListener('click', () => {
    $('sound').setAttribute('aria-pressed', String(sound.toggle()));
    sound.pop(2);
  });
  $('save').addEventListener('click', () =>
    download('rhizome-design.json', json(designFile(shape.config)), 'application/json'),
  );
  $('open').addEventListener('click', () => $('file').click());
  $('file').addEventListener('change', async ({ target }) => {
    const [file] = target.files;
    if (!file) return;
    try {
      useDesign(readDesign(JSON.parse(await file.text())));
    } catch {
      say('That file is not a saved design.');
    }
    target.value = '';
  });
  $('betaSwitch').addEventListener('click', () => switchTo('classic', { config: shape.config }));

  stage.onFrame((time, tick) => {
    if (stale) {
      stale = false;
      garden.show(shape, plan);
      paint();
    }
    if (refit) {
      refit = false;
      reframe();
    }
    if (!handles.held) edgeWatch = 0;
    garden.update(time, tick);
    const { turn } = stage.view,
      right = stage.camera.position.clone().set(Math.cos(turn), 0, -Math.sin(turn)),
      towards = stage.camera.position.clone().set(Math.sin(turn), 0, Math.cos(turn)),
      now = spots(shape, garden.pot, garden.axis, right);
    if (FIRST_KNOB[step]) {
      handles.place(now);
      if (HANDLES[knob]) tape.measure(now[knob], towards, tick, stage.still);
      if (handles.held) keepInView(now[handles.held].at);
    }
  });
  let edgeWatch = 0;
  const keepInView = (at) => {
    const { x, y } = stage.project(at),
      { left, right, top } = stage.margins;
    if (y > top + 30 && x < innerWidth - right - 40 && x > left + 20) return;
    if (++edgeWatch % 6 === 0) reframe();
  };

  const carried = takeDesign();
  if (carried) {
    const next = shapeOf(carried);
    if (planner(next.config).errors.length)
      setTimeout(() => say('Your last design cannot be printed as it is, so this starts with the standard one.'), 600);
    else {
      shape = next;
      plan = planner(shape.config);
    }
  }
  choosePlant(Object.keys(SPECIES).find((id) => id === rememberedPlant()) ?? 'monstera');
  garden.show(shape, plan);
  go(carried ? 'pot' : 'plant');
  Object.assign(stage.view, {
    target: stage.goal.target.clone(),
    distance: stage.goal.distance * 1.9,
    turn: 1.3,
    tilt: 0.5,
  });
  document.body.classList.add('awake');
  $('loading').hidden = true;
}

const stage = openStage();
if (stage)
  loadRustPlanner().then(
    (planner) => start(stage, planner),
    (error) => {
      console.error('No planner.', error);
      switchTo('classic', { note: NO_PLANNER });
    },
  );
else switchTo('classic', { config: takeDesign(), note: NO_3D });
