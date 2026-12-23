// SPDX-License-Identifier: MIT
import '@fontsource-variable/fraunces/full.css';
import '@fontsource-variable/fraunces/full-italic.css';
import { switchTo, takeDesign } from '../experience.js';
import { download, getAsset, kitDocuments } from '../files.js';
import { asMeasured, stickLength } from '../how-to.js';
import { json } from '../kit.js';
import { makeKit } from '../kit-maker.js';
import { CONNECTOR, cadKey, DEFAULT, designFile, readDesign } from '../model.js';
import { LAYOUT, ringPlates } from '../print-guide.js';
import { loadRustPlanner } from '../rust-adapter.js';
import { layoutFile, layOut as layPieces, wholeKit } from '../whole-kit.js';
import { archive } from '../zip-adapter.js';
import { Builder } from './builder.js';
import { Confetti } from './confetti.js';
import { Garden } from './garden.js';
import { HANDLES, Handles, spots } from './handles.js';
import { leafPicture, surprisePicture } from './leaves.js';
import { MIXED } from './openings.js';
import { FILAMENTS } from './plastic.js';
import { ASSUMED, listed, measured, OTHER, PRINTERS, plateOf, sameSize, sizeOf } from './printers.js';
import {
  forgetLast,
  keepLast,
  lastDesign,
  rememberedPlant,
  rememberedPrinter,
  rememberPlant,
  rememberPrinter,
  removePole,
  savedPoles,
  savePole,
} from './saved.js';
import { isFestive } from './season.js';
import { additions, change, extend, KNOBS, onPrinter, shapeOf, withPrinter } from './shape.js';
import { Sound } from './sound.js';
import { SPECIES } from './species.js';
import { MOOD_NAMES, Stage } from './stage.js';
import { Tape } from './tape.js';
import { cm, footing, PART_NAMES, plainWarnings, plateWarning, standing } from './words.js';
import { Workshop } from './workshop.js';

const $ = (id) => document.getElementById(id);
const PLACES = ['design', 'print', 'build'];
const TOPICS = ['plant', 'pot', 'pole', 'stick', 'printer'];
const QUESTIONS = ['plant', 'pot', 'pole', 'printer'];
const FIXED_IN_THE_GUIDE = ['pole', 'water'];
const NOT_WHEN_ADDING = ['pot', 'stick'];
const KEEP_EVERY_S = 1;
const NARROW = 480;
const PLANTS = Object.keys(SPECIES);
const SURPRISE = 'surprise';
const EVERYTHING = Object.freeze({ plant: true, pot: true, soil: true });
const PLATE = ['bedX', 'bedY', 'bedZ'];
const FIXED_ON_A_PRINTED_POLE = ['pole'];
const FIRST_KNOB = { pot: 'floor', pole: 'height' };
const MOOD_LABELS = { morning: 'Morning', golden: 'Golden hour', night: 'Night', snow: 'Snow' };
const MOOD_ICONS = { morning: '☀', golden: '◒', night: '☾', snow: '❄\ufe0e' };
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
    confetti = new Confetti(),
    builder = new Builder(garden, sound);
  stage.scene.add(builder.group, garden.group, workshop.group, tape.group, confetti.mesh);
  let shape = shapeOf(DEFAULT),
    plan = planner(shape.config),
    step = 'plant',
    free = false,
    shown = { plant: true, pot: true, soil: true },
    kept = '',
    keptAt = 0,
    knob = 'floor',
    kit = null,
    printed = null,
    owned = null,
    named = '',
    printer = null,
    brand = '',
    job = null,
    scene = 0,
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
    scene = 0;
    garden.pole.use(null);
    $('problem').hidden = true;
  };
  const wanted = () => (owned ? additions(plan, owned.config) : plan);
  const goods = () => {
    if (!kit) return wanted();
    return printed ? additions(plan, printed) : plan;
  };
  const list = ({ parts }) => parts.map(({ id, qty }) => `${qty} × ${PART_NAMES[id]}`).join(', ');
  const printing = () => ({ printer, color: garden.pole.color });
  const layOut = () => workshop.prepare(goods(), garden.pole.color, small());
  const accept = (next) => {
    const taller = next.config.section_count !== shape.config.section_count;
    if (cadKey(next.config) !== cadKey(shape.config) || (owned && taller)) withdraw();
    shape = next;
    plan = planner(shape.config);
    stale = true;
  };
  const read = (name) => KNOBS[name].read(shape);
  const pull = (name, value) => {
    const before = read(name),
      { shape: next, stopped } = owned
        ? extend(shape, owned.config, name, value, planner)
        : change(shape, name, value, planner),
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
    if (name === knob || !HANDLES[name]) return;
    knob = name;
    tape.restart();
  }
  const small = () => innerWidth - stage.margins.left - stage.margins.right < NARROW;
  const atWork = () => ['print', 'printer'].includes(step);
  const place = () => {
    if (step === 'build') return builder.frame(small());
    return atWork() ? workshop.frame() : garden.frame(step, small());
  };
  const frameCamera = () => stage.lookAt(place());
  const handles = new Handles($('handles'), {
    stage,
    read,
    pull,
    focus: focusOn,
    stride: (name) => (owned && name === 'height' ? owned.config.section_length : 1),
    release: () => {
      refit = true;
    },
  });
  const reframe = () => {
    const { target, width, height, corners } = place();
    stage.lookAt({ target, width, height, corners });
  };

  const measureMargins = () => {
    const card = $('card').getBoundingClientRect(),
      beside = card.right < innerWidth * 0.75;
    stage.setMargins(
      beside
        ? { left: card.right + 10, right: 24, top: 84, bottom: 40 }
        : {
            left: 0,
            right: 0,
            top: $('badge').getBoundingClientRect().bottom + 20,
            bottom: innerHeight - card.top + 6,
          },
    );
  };
  stage.onResize = () => {
    measureMargins();
    reframe();
  };

  const openings = () => {
    const { leaf_shape } = shape.config;
    if (owned) return 'New sections keep the openings of the ones you have.';
    if (leaf_shape === MIXED) return 'Every opening in the pole gets a different leaf.';
    if (!leaf_shape) return 'The openings in this pole have the classic leaf shape.';
    return 'The openings in the pole get the shape of its leaf.';
  };
  const offer = (select, ask, names, last) =>
    select.replaceChildren(
      new Option(ask, ''),
      ...names.map((name) => new Option(name, name)),
      new Option(last, OTHER),
    );
  const paintPrinter = () => {
    const mine = brand === (printer?.brand ?? ''),
      models = PRINTERS[brand];
    $('printerFields').disabled = Boolean(job);
    $('brand').value = brand;
    $('modelField').hidden = !models;
    if (models && $('model').dataset.brand !== brand) {
      offer($('model'), 'Choose a model', Object.keys(models), 'Another model');
      $('model').dataset.brand = brand;
    }
    $('model').value = mine && printer ? printer.model : '';
    $('ownPrinter').hidden = !mine || !printer || Boolean(listed(printer));
    for (const [i, id] of PLATE.entries())
      if (document.activeElement !== $(id)) $(id).value = (plateOf(shape)[i] / 10).toFixed(1);
  };
  const news = () => {
    const extra = wanted(),
      { reinforcement, section_count } = shape.config;
    if (!extra.parts.length) return 'Nothing new yet. Pull the pole taller or change the water tank.';
    return `New: ${list(extra)}.${reinforcement && section_count > owned.config.section_count ? ' The wooden stick inside has to be longer too.' : ''}`;
  };
  const paintLines = () => {
    const { config } = shape,
      surprise = config.leaf_shape === MIXED && !owned;
    const values = {
      plant: surprise ? 'Surprise me' : SPECIES[garden.plant.id].name,
      pot: `${cm(config.pot_bottom_d)}, ${cm(config.soil_height)} deep`,
      pole: `${cm(config.section_count * config.section_length)} tall, ${cm(config.pole_d)} thick`,
      stick: config.reinforcement ? `${asMeasured(config.rod_d)} cm thick` : 'None',
      printer: !printer ? 'Not chosen yet' : listed(printer) ? `${printer.brand} ${printer.model}` : 'My own size',
    };
    for (const [name, value] of Object.entries(values)) {
      $(`${name}Value`).textContent = value;
      $(`${name}Line`).setAttribute('aria-expanded', String(name === step));
    }
    for (const button of toggles) button.setAttribute('aria-pressed', String(shown[button.value]));
  };
  const toggles = $('designStep').querySelectorAll('.show button');
  const PAINT = {
    design() {
      const { section_count, section_length } = shape.config;
      $('sum').textContent = owned
        ? news()
        : `${section_count} climbing ${section_count === 1 ? 'section' : 'sections'} of ${cm(section_length)} and a tank for about ${Math.round(plan.dimensions.usable_ml)} ml. Tap a line to change it.`;
    },
    plant() {
      const { latin, story } = SPECIES[garden.plant.id],
        name = document.createElement('i');
      name.textContent = latin;
      $('sum').replaceChildren(name, `${story} ${openings()}`);
    },
    pot() {
      const { anchor_bias } = shape.config;
      for (const input of $('potStep').querySelectorAll('[name="place"]'))
        input.checked = Number(input.value) === anchor_bias;
      $('sum').textContent = `${footing(plan, shape.opening)} ${standing(plan, shape.opening)}`;
    },
    pole() {
      const { section_count, section_length, closed_back_deg } = shape.config;
      $('sum').textContent = owned
        ? news()
        : `${section_count} climbing ${section_count === 1 ? 'section' : 'sections'} of ${cm(section_length)}. The tank gives about ${Math.round(plan.dimensions.usable_ml)} ml of water.`;
      $('poleLead').hidden = free && !owned;
      $('poleLead').textContent = owned
        ? `Each new section adds ${cm(section_length)}, the same as the ones you have.`
        : 'Pull the pole as tall as you like. Your plant will follow.';
      $('poleChoices').hidden = Boolean(owned);
      $('back').setAttribute('aria-pressed', String(closed_back_deg > 0));
    },
    stick() {
      const { reinforcement, rod_d } = shape.config;
      $('stick').setAttribute('aria-pressed', String(reinforcement));
      $('stickSize').hidden = !reinforcement;
      if (document.activeElement !== $('stickInput')) $('stickInput').value = (rod_d / 10).toFixed(2);
      $('sum').textContent = reinforcement
        ? `It stands inside the pole and is not printed. You need a straight one, ${cm(stickLength(shape.config))} long.`
        : 'The pole has to stand on its own. Nobody has tested yet how tall that can be.';
    },
    printer() {
      paintPrinter();
      $('sum').textContent = printer
        ? `Every piece will fit on it, up to ${plateOf(shape)
            .map((mm) => mm / 10)
            .join(' × ')} cm.`
        : '';
    },
    print() {
      const making = Boolean(job),
        { parts } = goods(),
        total = parts.length;
      $('make').hidden = Boolean(kit) || making;
      $('make').disabled = !total;
      $('make').textContent = !$('problem').hidden ? 'Try again' : owned ? 'Print the new pieces' : 'Print my pole';
      $('making').hidden = !making;
      $('bar').max = total;
      $('bar').value = job?.done ?? 0;
      $('ready').hidden = !kit;
      paintPrinter();
      const laid = kit && layPieces(goods(), printer);
      $('layout').hidden = !(laid?.profile && laid.plates);
      $('addNote').hidden = !owned;
      $('ringsNote').hidden = Boolean(owned);
      $('keepPole').textContent = owned ? `Update ${owned.name}` : 'Save this pole for later';
      if (owned)
        $('sum').textContent = kit
          ? 'These are the real files, only for the new pieces.'
          : total
            ? `Only what is new: ${list(goods())}.`
            : 'Nothing new to print yet. First make the pole taller or change the water tank.';
      else
        $('sum').textContent = kit
          ? 'These are the real files for your pot.'
          : `${parts.reduce((sum, { qty }) => sum + qty, 0)} pieces, ${total} different files. All made on this device.`;
      $('files').replaceChildren(
        ...(kit ? parts : [])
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
    build() {
      const { steps } = builder,
        { title, text } = steps[scene];
      $('howCount').textContent = `Step ${scene + 1} of ${steps.length}`;
      $('howTitle').textContent = title;
      $('howText').textContent = text;
      $('sum').textContent = '';
      $('howSteps').replaceChildren(
        ...steps.map((each, i) => {
          const row = document.createElement('li'),
            pick = document.createElement('button');
          pick.type = 'button';
          pick.textContent = each.title;
          if (i === scene) pick.setAttribute('aria-current', 'step');
          pick.addEventListener('click', () => {
            playScene(i);
            $('howSteps').children[i].firstChild.focus();
          });
          row.append(pick);
          return row;
        }),
      );
    },
  };
  const paint = () => {
    PAINT[step]();
    paintLines();
    const warnings = plainWarnings(plan);
    if (atWork() && (!printer || brand !== printer.brand)) warnings.push(plateWarning(plateOf(shape)));
    $('warnings').textContent = warnings.join(' ');
    $('warnings').hidden = !warnings.length;
    const exact = kit && (step === 'print' || garden.pole.exact);
    $('badge').textContent = !exact
      ? 'Sketch. The exact shape comes when you print'
      : owned && step !== 'print'
        ? 'New pieces are exact, the rest is a sketch'
        : 'Exact shape, from your files';
    $('adding').hidden = !owned;
    $('addingTo').textContent = owned?.name ?? '';
    const poles = savedPoles().length;
    $('shelfButton').textContent = poles ? `My poles (${poles})` : 'My poles';
    $('welcome').hidden = !poles || Boolean(owned);
    handles.refresh();
    paintWalk();
    followFocus();
  };
  let focused = null;
  $('card').addEventListener('focusin', ({ target }) => {
    focused = target;
  });
  $('card').addEventListener('focusout', ({ target }) => {
    if (target.checkVisibility()) focused = null;
  });
  const focusHeading = () => {
    const heading = [...$('card').querySelectorAll('h1')].find((each) => each.checkVisibility());
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  };
  const followFocus = () => {
    if (focused && !focused.checkVisibility()) focusHeading();
  };
  const placeOf = (name) => (PLACES.includes(name) ? name : 'design');
  const walk = (by) => {
    if (!free) {
      const next = QUESTIONS[QUESTIONS.indexOf(step) + by];
      if (next) go(next);
      else finishGuide();
      focusHeading();
    } else if (step === 'build') {
      if (builder.steps[scene + by]) playScene(scene + by);
      else go('print');
    } else if (step === 'print') go('build');
    else {
      go('print');
      if (!kit) make();
    }
  };
  const finishGuide = () => {
    free = true;
    go('design');
  };
  const playScene = (at) => {
    scene = at;
    builder.play(at);
    paint();
    measureMargins();
    frameCamera();
  };
  const paintWalk = () => {
    const asked = QUESTIONS.indexOf(step),
      building = step === 'build';
    $('asked').textContent = free ? '' : `${asked + 1} of ${QUESTIONS.length}`;
    $('previous').hidden = free ? !building : asked === 0;
    $('next').hidden = building && scene === builder.steps.length - 1;
    $('next').classList.toggle('big', step !== 'print');
    $('next').disabled = free && placeOf(step) === 'design' && !wanted().parts.length;
    if (!free) $('next').textContent = asked === QUESTIONS.length - 1 ? 'See my pole' : 'Next';
    else if (building) $('next').textContent = 'Next';
    else if (step === 'print') $('next').textContent = 'Put it together';
    else $('next').textContent = kit || job ? 'See my prints' : owned ? 'Print the new pieces' : 'Print my pole';
    $('restart').hidden = !free || placeOf(step) !== 'design';
  };
  const go = (next) => {
    step = next;
    say('');
    delete $('restart').dataset.sure;
    $('restart').textContent = 'Start over';
    document.body.dataset.way = free ? 'free' : 'guide';
    for (const name of PLACES) {
      $(`${name}Step`).hidden = name !== placeOf(step);
      $(`${name}Tab`).setAttribute('aria-current', name === placeOf(step) ? 'step' : 'false');
    }
    for (const name of TOPICS) {
      $(`${name}Topic`).hidden = free ? Boolean(owned) && NOT_WHEN_ADDING.includes(name) : name !== step;
      $(`${name}Step`).hidden = name !== step;
    }
    $(`${step}Step`).append($('sum'), $('warnings'));
    if (step === 'print') $('problem').before($('printerFields'));
    if (step === 'printer') $('sum').before($('printerFields'));
    handles.show(step, owned ? FIXED_ON_A_PRINTED_POLE : free ? [] : FIXED_IN_THE_GUIDE);
    if (FIRST_KNOB[step]) {
      knob = FIRST_KNOB[step];
      tape.restart();
    }
    if (atWork() && !kit && !job) layOut();
    showPlace();
    if (step === 'build') {
      garden.pole.use(kit && new Map(workshop.exact));
      garden.show(shape, plan);
      stale = false;
      const pieces = goods();
      builder.open(pieces.parts.length ? pieces : plan);
      playScene(Math.min(scene, builder.steps.length - 1));
      return;
    }
    stale = true;
    paint();
    if (step === 'plant') centrePlant();
    if (free && TOPICS.includes(step)) $(`${step}Topic`).scrollIntoView({ block: small() ? 'start' : 'nearest' });
    measureMargins();
    frameCamera();
  };
  const showPlace = () => {
    const measuring = Boolean(FIRST_KNOB[step]),
      building = step === 'build';
    garden.group.visible = !atWork();
    workshop.group.visible = atWork();
    tape.group.visible = measuring;
    stage.steady = measuring;
    garden.pole.seeThrough(step === 'stick');
    garden.reveal(free && !building ? shown : EVERYTHING);
    if (building) return;
    builder.close();
    garden.openPot(step === 'pot' || (free && !shown.soil) ? 1 : 0);
  };
  const reveal = (name, on) => {
    if (shown[name] === on) return;
    shown = { ...shown, [name]: on };
    showPlace();
    paint();
    if (!atWork()) reframe();
  };

  const make = async () => {
    if (job) return;
    const mine = { abort: new AbortController(), done: 0, printed: owned?.config ?? null },
      chosen = wanted();
    if (!chosen.parts.length) return;
    job = mine;
    $('problem').hidden = true;
    layOut();
    showPlace();
    frameCamera();
    $('doing').textContent = 'Warming up';
    paint();
    measureMargins();
    try {
      const files = await makeKit(chosen, {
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
      kit = files;
      printed = mine.printed;
      job = null;
      paint();
      stage.onResize();
      const { run } = workshop;
      await workshop.printing;
      if (run !== workshop.run || step !== 'print') return;
      confetti.throw(stage, stage.goal.target);
      sound.cheer();
    } catch (error) {
      if (job !== mine) return;
      console.error('No kit.', error);
      job = null;
      layOut();
      $('problem').hidden = false;
      paint();
      stage.onResize();
    }
  };
  workshop.onDone = () => sound.pop(workshop.exact.size);

  const useDesign = (config, { look, add } = {}) => {
    const next = shapeOf(config);
    if (planner(next.config).errors.length) {
      say('That design cannot be printed as it is, so your last one is still here.');
      return;
    }
    withdraw();
    owned = add ?? null;
    shape = look ? { ...next, opening: look.opening } : next;
    plan = planner(shape.config);
    settlePrinter(onPrinter);
    if (look) wear(look);
    else matchPlant();
    free = true;
    go(add ? 'pole' : step);
  };
  const settlePrinter = (fit) => {
    const mine = rememberedPrinter();
    if (mine && sameSize(plateOf(shape), ASSUMED)) {
      shape = fit(shape, sizeOf(mine), planner).shape;
      plan = planner(shape.config);
    }
    const plate = plateOf(shape);
    if (mine && sameSize(sizeOf(mine), plate)) printer = mine;
    else printer = sameSize(plate, ASSUMED) ? null : { brand: OTHER, model: OTHER, size: plate };
    brand = printer?.brand ?? '';
  };
  const usePrinter = (chosen) => {
    const { shape: next, stopped } = (owned ? onPrinter : withPrinter)(shape, sizeOf(chosen), planner);
    if (stopped) {
      say(`Your pole does not fit that printer. ${stopped}`);
      brand = printer?.brand ?? '';
    } else {
      printer = chosen;
      brand = chosen.brand;
      rememberPrinter(chosen);
      const resized = cadKey(next.config) !== cadKey(shape.config),
        shorter = KNOBS.height.read(shape) - KNOBS.height.read(next) > next.config.section_count;
      accept(next);
      if (!kit) layOut();
      if (shorter) say(`The pole is now ${cm(read('height'))} tall, the most this printer can make.`);
      else if (resized) say(`The sections are now ${cm(shape.config.section_length)} tall, so they fit your printer.`);
    }
    showPlace();
    paint();
    frameCamera();
  };

  const centrePlant = () => {
    const row = $('plants').getBoundingClientRect(),
      place = $('plants').querySelector(':checked').parentElement.getBoundingClientRect();
    $('plants').scrollLeft += place.left + place.width / 2 - row.left - row.width / 2;
  };
  const showPlant = (id, card = id) => {
    garden.plant.become(id);
    garden.plant.rustle(1);
    $('plants').querySelector(`[value="${card}"]`).checked = true;
    centrePlant();
    stale = true;
    refit = true;
  };
  const anyPlant = () => PLANTS[Math.floor(Math.random() * PLANTS.length)];
  const matchPlant = (plant) => {
    const { leaf_shape } = shape.config,
      grown = PLANTS.find((id) => SPECIES[id].leaf === leaf_shape) ?? plant ?? garden.plant.id;
    showPlant(grown, leaf_shape === MIXED ? SURPRISE : grown);
  };
  const choosePlant = (card) => {
    rememberPlant(card);
    if (!owned) {
      const leaf_shape = card === SURPRISE ? MIXED : SPECIES[card].leaf;
      accept({ ...shape, config: { ...shape.config, leaf_shape } });
    }
    showPlant(card === SURPRISE ? anyPlant() : card, card);
  };
  for (const [i, card] of [...PLANTS, SURPRISE].entries()) {
    const label = document.createElement('label'),
      input = document.createElement('input'),
      name = SPECIES[card]?.name.replace('philodendron', 'philo\u00addendron') ?? 'Surprise me';
    input.type = 'radio';
    input.name = 'plant';
    input.value = card;
    label.append(input, SPECIES[card] ? leafPicture(card) : surprisePicture(), name);
    input.addEventListener('click', () => {
      reveal('plant', true);
      choosePlant(card);
      sound.pop(i);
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
  offer($('brand'), 'Choose a brand', Object.keys(PRINTERS), 'Another brand');
  for (const name of PLACES) $(`${name}Tab`).addEventListener('click', () => go(name));
  for (const name of TOPICS) $(`${name}Line`).addEventListener('click', () => go(name === step ? 'design' : name));
  for (const button of toggles) button.addEventListener('click', () => reveal(button.value, !shown[button.value]));
  $('skip').addEventListener('click', finishGuide);
  $('restart').addEventListener('click', ({ currentTarget }) => {
    if (currentTarget.dataset.sure) startOver();
    else {
      currentTarget.dataset.sure = 'yes';
      currentTarget.textContent = 'Really start over?';
    }
  });
  $('next').addEventListener('click', () => walk(1));
  $('previous').addEventListener('click', () => walk(-1));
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
  for (const input of $('potStep').querySelectorAll('[name="place"]'))
    input.addEventListener('change', () => pull('place', Number(input.value)));
  $('glaze').addEventListener('click', () => {
    reveal('pot', true);
    garden.pot.nextGlaze();
    garden.nudge('floor', 6);
    sound.pop(garden.pot.glaze);
  });
  $('brand').addEventListener('change', ({ target }) => {
    if (target.value === OTHER) usePrinter({ brand: OTHER, model: OTHER, size: plateOf(shape) });
    else {
      brand = target.value;
      paint();
      measureMargins();
    }
  });
  $('model').addEventListener('change', ({ target }) => {
    if (target.value) usePrinter({ brand, model: target.value, size: plateOf(shape) });
    else paint();
  });
  for (const id of PLATE)
    $(id).addEventListener('change', () => {
      const values = PLATE.map((each) => $(each).valueAsNumber * 10);
      if (values.every(Number.isFinite)) usePrinter({ ...printer, size: measured(values) });
    });
  $('make').addEventListener('click', make);
  $('stop').addEventListener('click', () => {
    withdraw();
    layOut();
    paint();
  });
  $('kit').addEventListener('click', async () => {
    const [chosen, files] = [goods(), kit];
    try {
      const documents = await kitDocuments();
      if (kit === files)
        download(
          owned ? 'rhizome-add-on.zip' : 'rhizome-print-kit.zip',
          archive(wholeKit(chosen, files, documents, printing())),
          'application/zip',
        );
    } catch (error) {
      console.error('No download.', error);
      say('The download did not work. Please try again.');
    }
  });
  $('layout').addEventListener('click', () => {
    download(LAYOUT, layoutFile(goods(), kit, printing()), 'model/3mf');
    const rings = ringPlates(layPieces(goods(), printer).plates),
      where = rings > 1 ? 'Plates 1 and 2 have the test rings.' : 'Plate 1 has the test rings.';
    say(`Open it in OrcaSlicer. ${rings ? where : 'Every new piece is in place.'}`);
  });
  $('replay').addEventListener('click', () => playScene(scene));
  const festive = isFestive(),
    moods = MOOD_NAMES.filter((name) => name !== 'snow' || festive);
  const light = (name, now) => {
    stage.setMood(name, now);
    document.body.dataset.mood = name;
    $('mood').querySelector('span').textContent = MOOD_LABELS[name];
    $('mood').querySelector('b').textContent = MOOD_ICONS[name];
  };
  $('mood').addEventListener('click', () => light(moods[(moods.indexOf(stage.moodName) + 1) % moods.length]));
  $('hat').toggleAttribute('hidden', !festive);
  if (festive) light('snow', true);
  $('sound').addEventListener('click', () => {
    $('sound').setAttribute('aria-pressed', String(sound.toggle()));
    sound.pop(2);
  });
  const look = () => ({
    plant: garden.plant.id,
    opening: shape.opening,
    filament: garden.pole.color,
    glaze: garden.pot.glaze,
  });
  const wear = ({ plant, filament, glaze }) => {
    const grown = PLANTS.find((id) => id === plant);
    if (owned && grown) showPlant(grown);
    else matchPlant(grown);
    const color = Object.entries(FILAMENTS).find(([, each]) => each === filament);
    if (color) {
      garden.pole.paint(filament);
      $('filaments').querySelector(`[value="${color[0]}"]`).checked = true;
    }
    garden.pot.useGlaze(glaze);
  };
  const stopAdding = () => {
    withdraw();
    owned = null;
    go(step);
  };
  const startOver = () => {
    withdraw();
    forgetLast();
    kept = '';
    owned = null;
    named = '';
    shown = { ...EVERYTHING };
    free = false;
    shape = shapeOf(DEFAULT);
    plan = planner(shape.config);
    settlePrinter(withPrinter);
    choosePlant(PLANTS.find((id) => id === rememberedPlant()) ?? SURPRISE);
    go('plant');
  };
  const keep = () => {
    if (!free) return;
    const now = { config: shape.config, look: look(), shown, adding: owned },
      text = JSON.stringify(now);
    if (text === kept) return;
    kept = text;
    keepLast(now);
  };
  addEventListener('pagehide', keep);
  const REFUSED = 'This browser does not let the page keep anything. Save to a file instead.';
  const button = (text, name, action) => {
    const made = document.createElement('button');
    made.type = 'button';
    made.textContent = text;
    made.setAttribute('aria-label', `${text}: ${name}`);
    made.addEventListener('click', () => action(made));
    return made;
  };
  const noteName = () => {
    const name = $('poleName').value.trim();
    $('saveNote').textContent = savedPoles().some((pole) => pole.name === name)
      ? `This replaces the ${name} you saved before.`
      : '';
  };
  const row = ({ name, saved, config, look: worn }) => {
    const item = document.createElement('li'),
      title = document.createElement('b'),
      about = document.createElement('span'),
      actions = document.createElement('div');
    title.textContent = name;
    about.textContent = config
      ? `${config.section_count} × ${cm(config.section_length)}, tank ${cm(config.reservoir_height)}. Saved ${new Date(saved).toLocaleDateString()}`
      : 'Made with an older version of the parts. New pieces would not fit it.';
    const pick = (add) => {
      $('shelf').close();
      named = name;
      useDesign(config, { look: worn, add: add && { name, config } });
    };
    if (config)
      actions.append(
        button('Add to it', name, () => pick(true)),
        button('Open', name, () => pick(false)),
      );
    actions.firstChild?.classList.add('add');
    actions.append(
      button('Remove', name, (made) => {
        if (made.dataset.sure) {
          removePole(name);
          if (owned?.name === name) stopAdding();
          fillShelf();
          paint();
        } else {
          made.dataset.sure = 'yes';
          made.textContent = 'Really remove?';
          made.setAttribute('aria-label', `Really remove: ${name}`);
        }
      }),
    );
    item.append(
      config?.leaf_shape === MIXED ? surprisePicture() : leafPicture(SPECIES[worn.plant] ? worn.plant : 'monstera'),
      title,
      about,
      actions,
    );
    return item;
  };
  const fillShelf = () => {
    $('poles').replaceChildren(...savedPoles().map(row));
    noteName();
  };
  const openShelf = () => {
    $('saveForm').hidden = Boolean(owned);
    $('poleName').value = named || SPECIES[garden.plant.id].name;
    fillShelf();
    $('shelf').showModal();
  };
  for (const id of ['shelfButton', 'welcome']) $(id).addEventListener('click', openShelf);
  $('closeShelf').addEventListener('click', () => $('shelf').close());
  $('poleName').addEventListener('input', noteName);
  $('saveForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const name = $('poleName').value.trim();
    if (!name) return;
    if (!savePole(name, shape.config, look())) {
      $('saveNote').textContent = REFUSED;
      return;
    }
    named = name;
    $('shelf').close();
    paint();
    say(`${name} is saved. Come back any time for a taller pole or a bigger tank.`);
  });
  $('keepPole').addEventListener('click', () => {
    if (!owned) {
      openShelf();
      return;
    }
    if (!savePole(owned.name, shape.config, look())) {
      say(REFUSED);
      return;
    }
    owned = { ...owned, config: { ...shape.config } };
    say(`${owned.name} now has the new pieces.`);
  });
  $('stopAdding').addEventListener('click', stopAdding);
  $('save').addEventListener('click', () =>
    download('rhizome-design.json', json(designFile(shape.config)), 'application/json'),
  );
  $('open').addEventListener('click', () => $('file').click());
  $('file').addEventListener('change', async ({ target }) => {
    const [file] = target.files;
    if (!file) return;
    $('shelf').close();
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
    if (time - keptAt > KEEP_EVERY_S) {
      keptAt = time;
      keep();
    }
    if (refit) {
      refit = false;
      reframe();
    }
    if (!handles.held) edgeWatch = 0;
    garden.update(time, tick);
    builder.settle();
    workshop.settle();
    const { turn } = stage.view,
      right = stage.camera.position.clone().set(Math.cos(turn), 0, -Math.sin(turn)),
      towards = stage.camera.position.clone().set(Math.sin(turn), 0, Math.cos(turn)),
      now = spots(shape, garden.pot, garden.axis, right, garden.group.position.y);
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

  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b),
    last = lastDesign(),
    carried = takeDesign(),
    brought = carried && !same(carried, last?.config) ? { config: carried } : last;
  let first = 'plant';
  if (brought) {
    const { config, look: worn, adding } = brought,
      next = shapeOf(config);
    if (planner(next.config).errors.length)
      setTimeout(() => say('Your last design cannot be printed as it is, so this starts with the standard one.'), 600);
    else {
      free = true;
      first = worn ? 'design' : 'pot';
      shape = worn ? { ...next, opening: worn.opening } : next;
      plan = planner(shape.config);
      owned = adding ?? null;
      shown = { ...EVERYTHING, ...brought.shown };
    }
  }
  settlePrinter(free ? onPrinter : withPrinter);
  if (free && brought.look) wear(brought.look);
  else if (free) matchPlant();
  else choosePlant(PLANTS.find((id) => id === rememberedPlant()) ?? SURPRISE);
  garden.show(shape, plan);
  go(first);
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
