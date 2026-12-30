// SPDX-License-Identifier: MIT
import '@fontsource-variable/fraunces/full.css';
import '@fontsource-variable/fraunces/full-italic.css';
import { $, the } from '../dom.ts';
import { switchTo, takeDesign } from '../experience.ts';
import { download, getAsset, kitDocuments } from '../files.ts';
import { asMeasured, stickLength } from '../how-to.ts';
import { json, type Meshes } from '../kit.ts';
import { makeKit } from '../kit-maker.ts';
import {
  CONNECTOR,
  type Config,
  cadKey,
  DEFAULT,
  designFile,
  type Plan,
  type Planner,
  readDesign,
  type Size,
} from '../model.ts';
import { LAYOUT, ringPlates } from '../print-guide.ts';
import { loadRustPlanner } from '../rust-adapter.ts';
import { shoppingLink } from '../supplies.ts';
import { keysOf, sure } from '../typed.ts';
import { layoutFile, layOut as layPieces, wholeKit } from '../whole-kit.ts';
import { archive } from '../zip-adapter.ts';
import { Builder } from './builder.ts';
import { Confetti } from './confetti.ts';
import { Garden } from './garden.ts';
import { HANDLES, type HandleName, Handles, spots } from './handles.ts';
import { leafPicture, surprisePicture } from './leaves.ts';
import { lattice, MIXED, openShare, WILD_ROOTS, wallPicture } from './openings.ts';
import { FILAMENTS } from './plastic.ts';
import { ASSUMED, listed, measured, OTHER, PRINTERS, type Printer, plateOf, sameSize, sizeOf } from './printers.ts';
import {
  forgetLast,
  keepLast,
  type Last,
  type Look,
  lastDesign,
  type PrintedPole,
  rememberedPlant,
  rememberedPrinter,
  rememberPlant,
  rememberPrinter,
  removePole,
  type SavedPole,
  type Shown,
  savedPoles,
  savePole,
} from './saved.ts';
import { isFestive } from './season.ts';
import {
  additions,
  change,
  extend,
  KNOBS,
  type KnobName,
  onPrinter,
  type Shape,
  shapeOf,
  withPrinter,
} from './shape.ts';
import { Sound } from './sound.ts';
import { isSpecies, PLANTS, SPECIES, type SpeciesId } from './species.ts';
import { MOOD_NAMES, type MoodName, Stage } from './stage.ts';
import { Tape } from './tape.ts';
import { cm, footing, PART_NAMES, plainWarnings, plateWarning, standing } from './words.ts';
import { Workshop } from './workshop.ts';

const PLACES = ['design', 'print', 'build'] as const;
const TOPICS = ['plant', 'pot', 'pole', 'pattern', 'stick', 'printer'] as const;
type Place = (typeof PLACES)[number];
type Topic = (typeof TOPICS)[number];
type View = Place | Topic;
const QUESTIONS: readonly View[] = ['plant', 'pot', 'pole', 'printer'];
const FIXED_IN_THE_GUIDE: readonly HandleName[] = ['pole', 'water'];
const NOT_WHEN_ADDING: readonly Topic[] = ['pot', 'pattern', 'stick'];
const SLIDERS = ['space', 'support', 'closed'] as const;
const PERCENT_DEG = 3.6;
const KEEP_EVERY_S = 1;
const NARROW = 480;
const SURPRISE = 'surprise';
type Card = SpeciesId | typeof SURPRISE;
const EVERYTHING: Readonly<Shown> = Object.freeze({ plant: true, pot: true, soil: true });
const PLATE = ['bedX', 'bedY', 'bedZ'] as const;
const FIXED_ON_A_PRINTED_POLE: readonly HandleName[] = ['pole'];
const FIRST_KNOB: Partial<Record<View, HandleName>> = { pot: 'floor', pole: 'height' };
const MOOD_LABELS: Record<MoodName, string> = {
  morning: 'Morning',
  golden: 'Golden hour',
  night: 'Night',
  snow: 'Snow',
};
const MOOD_ICONS: Record<MoodName, string> = { morning: '☀', golden: '◒', night: '☾', snow: '❄\ufe0e' };
const isHandle = (name: string): name is HandleName => Object.hasOwn(HANDLES, name);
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

function start(stage: Stage, planner: Planner) {
  const garden = new Garden(stage),
    workshop = new Workshop(stage, garden.pole.sketches),
    tape = new Tape(),
    confetti = new Confetti(),
    builder = new Builder(garden, sound);
  stage.scene.add(builder.group, garden.group, workshop.group, tape.group, confetti.mesh);
  let shape = shapeOf(DEFAULT),
    plan = planner(shape.config),
    step: View = 'plant',
    free = false,
    shown: Shown = { plant: true, pot: true, soil: true },
    kept = '',
    keptAt = 0,
    knob: HandleName = 'floor',
    kit: Meshes | null = null,
    printed: Config | null = null,
    owned: PrintedPole | null = null,
    named = '',
    printer: Printer | null = null,
    brand = '',
    job: { abort: AbortController; done: number; printed: Config | null } | null = null,
    scene = 0,
    stale = true,
    refit = false,
    hush: ReturnType<typeof setTimeout> | undefined;

  const say = (text: string) => {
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
  const list = ({ parts }: Plan) => parts.map(({ id, qty }) => `${qty} × ${PART_NAMES[id]}`).join(', ');
  const printing = () => ({ printer, color: garden.pole.color });
  const layOut = () => workshop.prepare(goods(), garden.pole.color, small());
  const accept = (next: Shape) => {
    const taller = next.config.section_count !== shape.config.section_count;
    if (cadKey(next.config) !== cadKey(shape.config) || (owned && taller)) withdraw();
    shape = next;
    plan = planner(shape.config);
    stale = true;
  };
  const read = (name: KnobName) => KNOBS[name].read(shape);
  const pull = (name: KnobName, value: number) => {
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
  function focusOn(name: KnobName) {
    if (name === knob || !isHandle(name)) return;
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
    const { turn: _turn, tilt: _tilt, ...view } = place();
    stage.lookAt(view);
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
  const resized = () => {
    measureMargins();
    reframe();
  };
  stage.onResize = resized;

  const openings = () => {
    const { leaf_shape, wall_pattern } = shape.config;
    if (owned) return 'New sections keep the openings of the ones you have.';
    if (wall_pattern === WILD_ROOTS)
      return 'The pole has wild roots instead of leaves. You can change that under “Pole pattern”.';
    if (leaf_shape === MIXED) return 'Every opening in the pole gets a different leaf.';
    if (!leaf_shape) return 'The openings in this pole have the classic leaf shape.';
    return 'The openings in the pole get the shape of its leaf.';
  };
  const offer = (select: HTMLSelectElement, ask: string, names: string[], last: string) =>
    select.replaceChildren(
      new Option(ask, ''),
      ...names.map((name) => new Option(name, name)),
      new Option(last, OTHER),
    );
  const paintPrinter = () => {
    const mine = brand === (printer?.brand ?? ''),
      models = PRINTERS[brand],
      model = the('model', HTMLSelectElement);
    the('printerFields', HTMLFieldSetElement).disabled = Boolean(job);
    the('brand', HTMLSelectElement).value = brand;
    $('modelField').hidden = !models;
    if (models && model.dataset.brand !== brand) {
      offer(model, 'Choose a model', Object.keys(models), 'Another model');
      model.dataset.brand = brand;
    }
    model.value = mine && printer ? printer.model : '';
    $('ownPrinter').hidden = !mine || !printer || Boolean(listed(printer));
    const plate = plateOf(shape);
    for (const [i, id] of PLATE.entries()) {
      const input = the(id, HTMLInputElement);
      if (document.activeElement !== input) input.value = (sure(plate[i], id) / 10).toFixed(1);
    }
  };
  const news = () => {
    const extra = wanted(),
      { reinforcement, section_count } = shape.config;
    if (!extra.parts.length) return 'Nothing new yet. Pull the pole taller or change the water tank.';
    return `New: ${list(extra)}.${reinforcement && section_count > sure(owned, 'The printed pole').config.section_count ? ' The wooden stick inside has to be longer too.' : ''}`;
  };
  const paintLines = () => {
    const { config } = shape,
      surprise = config.leaf_shape === MIXED && !owned;
    const values = {
      plant: surprise ? 'Surprise me' : SPECIES[garden.plant.id].name,
      pot: `${cm(config.pot_bottom_d)}, ${cm(config.soil_height)} deep`,
      pole: `${cm(config.section_count * config.section_length)} tall, ${cm(config.pole_d)} thick`,
      pattern: `${config.wall_pattern === WILD_ROOTS ? 'Wild roots' : config.leaf_shape === MIXED ? 'Mixed leaves' : 'Leaves'}${config.closed_back_deg ? `, ${Math.round(config.closed_back_deg / PERCENT_DEG)}% closed` : ''}`,
      stick: config.reinforcement ? `${asMeasured(config.rod_d)} cm thick` : 'None',
      printer: !printer ? 'Not chosen yet' : listed(printer) ? `${printer.brand} ${printer.model}` : 'My own size',
    };
    for (const [name, value] of Object.entries(values)) {
      $(`${name}Value`).textContent = value;
      $(`${name}Line`).setAttribute('aria-expanded', String(name === step));
    }
    for (const { button, name } of toggles) button.setAttribute('aria-pressed', String(shown[name]));
  };
  const toggles = [...$('designStep').querySelectorAll<HTMLButtonElement>('.show button')].map((button) => ({
    button,
    name: sure(
      keysOf(EVERYTHING).find((key) => key === button.value),
      `A way to show ${button.value}`,
    ),
  }));
  const PAINT: Record<View, () => void> = {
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
      for (const input of $('potStep').querySelectorAll<HTMLInputElement>('[name="place"]'))
        input.checked = Number(input.value) === anchor_bias;
      $('sum').textContent = `${footing(plan, shape.opening)} ${standing(plan, shape.opening)}`;
    },
    pole() {
      const { section_count, section_length } = shape.config;
      $('sum').textContent = owned
        ? news()
        : `${section_count} climbing ${section_count === 1 ? 'section' : 'sections'} of ${cm(section_length)}. The tank gives about ${Math.round(plan.dimensions.usable_ml)} ml of water.`;
      $('poleLead').hidden = free && !owned;
      $('poleLead').textContent = owned
        ? `Each new section adds ${cm(section_length)}, the same as the ones you have.`
        : 'Pull the pole as tall as you like. Your plant will follow.';
    },
    pattern() {
      const { config } = shape,
        roots = config.wall_pattern === WILD_ROOTS,
        closed = Math.round(config.closed_back_deg / PERCENT_DEG),
        shut = !lattice(config).openColumns;
      for (const input of $('patterns').querySelectorAll('input')) {
        input.checked = Number(input.value) === config.wall_pattern;
        sure(sure(input.parentElement, 'The tile').querySelector('path'), 'Its picture').setAttribute(
          'd',
          wallPicture({ ...config, wall_pattern: Number(input.value) }),
        );
      }
      const now = {
        space: { value: config.gap_width, text: `about ${cm(config.gap_width)} wide` },
        support: { value: config.branch_width, text: `branches of about ${cm(config.branch_width)}` },
        closed: {
          value: closed,
          text: shut ? 'Closed all round' : closed ? `${closed}% closed` : 'Open all round',
        },
      };
      for (const name of SLIDERS) {
        const input = the(name, HTMLInputElement),
          { value, text } = now[name];
        input.value = String(value);
        input.setAttribute('aria-valuetext', text);
        sure($(`${name}Field`).querySelector('span'), name).textContent = text;
      }
      $('spaceField').hidden = !roots;
      $('supportField').hidden = !roots;
      const facts = [
        shut
          ? 'The wall is closed all the way round, so no root can get in.'
          : `About ${Math.round(openShare(config) * 100)}% of each climbing section is open.`,
        roots ? 'Thinner branches use less plastic and carry less. Nobody has tested yet how much.' : openings(),
        closed && !shut ? 'The closed part is at the back, and the moss behind it stays moist longer.' : '',
      ];
      $('sum').textContent = facts.filter(Boolean).join(' ');
    },
    stick() {
      const { reinforcement, rod_d } = shape.config;
      $('stick').setAttribute('aria-pressed', String(reinforcement));
      $('stickSize').hidden = !reinforcement;
      const input = the('stickInput', HTMLInputElement);
      if (document.activeElement !== input) input.value = (rod_d / 10).toFixed(2);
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
      const begin = the('make', HTMLButtonElement),
        bar = the('bar', HTMLProgressElement);
      begin.hidden = Boolean(kit) || making;
      begin.disabled = !total;
      begin.textContent = !$('problem').hidden ? 'Try again' : owned ? 'Print the new pieces' : 'Print my pole';
      $('making').hidden = !making;
      bar.max = total;
      bar.value = job?.done ?? 0;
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
          .toSorted((a, b) => Number(b.id.startsWith('test_')) - Number(a.id.startsWith('test_')))
          .map(({ id, qty }) => {
            const row = document.createElement('li'),
              button = document.createElement('button');
            button.type = 'button';
            button.textContent = 'Download';
            button.setAttribute('aria-label', `Download ${PART_NAMES[id]}`);
            button.addEventListener('click', () =>
              download(
                `rhizome-${CONNECTOR}-${plan.config.pole_d}mm-${id}.stl`,
                sure(sure(kit, 'The kit').get(id), id),
              ),
            );
            row.append(`${qty} × ${PART_NAMES[id]}`, button);
            return row;
          }),
      );
    },
    build() {
      const { steps } = builder,
        { title, text } = sure(steps[scene], 'The build step');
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
            sure($('howSteps').querySelectorAll('button')[i], 'The step button').focus();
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
    for (const id of ['readyShopping', 'buildShopping']) {
      the(id, HTMLAnchorElement).href = shoppingLink(shape.config);
      sure($(id).parentElement, id).hidden = Boolean(owned);
    }
    $('adding').hidden = !owned;
    $('addingTo').textContent = owned?.name ?? '';
    const poles = savedPoles().length;
    $('shelfButton').textContent = poles ? `My poles (${poles})` : 'My poles';
    $('welcome').hidden = !poles || Boolean(owned);
    handles.refresh();
    paintWalk();
    followFocus();
  };
  let focused: Element | null = null;
  $('card').addEventListener('focusin', ({ target }) => {
    if (target instanceof Element) focused = target;
  });
  $('card').addEventListener('focusout', ({ target }) => {
    if (target instanceof Element && target.checkVisibility()) focused = null;
  });
  const focusHeading = () => {
    const heading = sure(
      [...$('card').querySelectorAll('h1')].find((each) => each.checkVisibility()),
      'A heading',
    );
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  };
  const followFocus = () => {
    if (focused && !focused.checkVisibility()) focusHeading();
  };
  const placeOf = (name: View) => PLACES.find((place) => place === name) ?? 'design';
  const walk = (by: number) => {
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
  const playScene = (at: number) => {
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
    the('next', HTMLButtonElement).disabled = free && placeOf(step) === 'design' && !wanted().parts.length;
    if (!free) $('next').textContent = asked === QUESTIONS.length - 1 ? 'See my pole' : 'Next';
    else if (building) $('next').textContent = 'Next';
    else if (step === 'print') $('next').textContent = 'Put it together';
    else $('next').textContent = kit || job ? 'See my prints' : owned ? 'Print the new pieces' : 'Print my pole';
    $('restart').hidden = !free || placeOf(step) !== 'design';
  };
  const go = (next: View) => {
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
    if (step === 'pattern') $('closedField').after($('warnings'));
    if (step === 'print') $('problem').before($('printerFields'));
    if (step === 'printer') $('sum').before($('printerFields'));
    handles.show(step, owned ? FIXED_ON_A_PRINTED_POLE : free ? [] : FIXED_IN_THE_GUIDE);
    const first = FIRST_KNOB[step];
    if (first) {
      knob = first;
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
    if (free && TOPICS.some((topic) => topic === step))
      $(`${step}Topic`).scrollIntoView({ block: small() ? 'start' : 'nearest' });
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
    const showing = free && !building ? shown : EVERYTHING;
    garden.reveal(step === 'pattern' ? { ...showing, plant: false } : showing);
    if (building) return;
    builder.close();
    garden.openPot(step === 'pot' || (free && !shown.soil) ? 1 : 0);
  };
  const reveal = (name: keyof Shown, on: boolean) => {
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
          the('bar', HTMLProgressElement).value = done;
          workshop.add(id, bytes);
        },
      });
      if (job !== mine) return;
      kit = files;
      printed = mine.printed;
      job = null;
      paint();
      resized();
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
      resized();
    }
  };
  workshop.onDone = () => sound.pop(workshop.exact.size);

  const useDesign = (config: Config, { look, add }: { look?: Look | null; add?: PrintedPole | null } = {}) => {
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
  const settlePrinter = (fit: typeof onPrinter) => {
    const mine = rememberedPrinter();
    if (mine && sameSize(plateOf(shape), ASSUMED)) {
      shape = fit(shape, sure(sizeOf(mine), 'The printer size'), planner).shape;
      plan = planner(shape.config);
    }
    const plate = plateOf(shape);
    if (mine && sameSize(sizeOf(mine), plate)) printer = mine;
    else printer = sameSize(plate, ASSUMED) ? null : { brand: OTHER, model: OTHER, size: plate };
    brand = printer?.brand ?? '';
  };
  const usePrinter = (chosen: Printer) => {
    const { shape: next, stopped } = (owned ? onPrinter : withPrinter)(
      shape,
      sure(sizeOf(chosen), 'The printer size'),
      planner,
    );
    if (stopped) {
      say(`Your pole does not fit that printer. ${stopped}`);
      brand = printer?.brand ?? '';
    } else {
      printer = chosen;
      brand = chosen.brand;
      rememberPrinter(chosen);
      const recut = cadKey(next.config) !== cadKey(shape.config),
        shorter = KNOBS.height.read(shape) - KNOBS.height.read(next) > next.config.section_count;
      accept(next);
      if (!kit) layOut();
      if (shorter) say(`The pole is now ${cm(read('height'))} tall, the most this printer can make.`);
      else if (recut) say(`The sections are now ${cm(shape.config.section_length)} tall, so they fit your printer.`);
    }
    showPlace();
    paint();
    frameCamera();
  };

  const centrePlant = () => {
    const row = $('plants').getBoundingClientRect(),
      place = sure(
        sure($('plants').querySelector(':checked'), 'The chosen plant').parentElement,
      ).getBoundingClientRect();
    $('plants').scrollLeft += place.left + place.width / 2 - row.left - row.width / 2;
  };
  const showPlant = (id: SpeciesId, card: Card = id) => {
    garden.plant.become(id);
    garden.plant.rustle(1);
    sure($('plants').querySelector<HTMLInputElement>(`[value="${card}"]`), card).checked = true;
    centrePlant();
    stale = true;
    refit = true;
  };
  const anyPlant = () => sure(PLANTS[Math.floor(Math.random() * PLANTS.length)], 'A plant');
  const matchPlant = (plant?: SpeciesId) => {
    const { leaf_shape } = shape.config,
      grown = PLANTS.find((id) => SPECIES[id].leaf === leaf_shape) ?? plant ?? garden.plant.id;
    showPlant(grown, leaf_shape === MIXED ? SURPRISE : grown);
  };
  const choosePlant = (card: Card) => {
    rememberPlant(card);
    if (!owned) {
      const leaf_shape = card === SURPRISE ? MIXED : SPECIES[card].leaf;
      accept({ ...shape, config: { ...shape.config, leaf_shape } });
    }
    showPlant(card === SURPRISE ? anyPlant() : card, card);
  };
  const remembered = (): Card => {
    const plant = rememberedPlant();
    return isSpecies(plant) ? plant : SURPRISE;
  };
  const cards: Card[] = [...PLANTS, SURPRISE];
  for (const [i, card] of cards.entries()) {
    const label = document.createElement('label'),
      input = document.createElement('input');
    input.type = 'radio';
    input.name = 'plant';
    input.value = card;
    label.append(
      input,
      card === SURPRISE ? surprisePicture() : leafPicture(card),
      card === SURPRISE ? 'Surprise me' : SPECIES[card].name.replace('philodendron', 'philo\u00addendron'),
    );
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
  offer(the('brand', HTMLSelectElement), 'Choose a brand', Object.keys(PRINTERS), 'Another brand');
  for (const name of PLACES) $(`${name}Tab`).addEventListener('click', () => go(name));
  for (const name of TOPICS) $(`${name}Line`).addEventListener('click', () => go(name === step ? 'design' : name));
  for (const { button, name } of toggles) button.addEventListener('click', () => reveal(name, !shown[name]));
  $('skip').addEventListener('click', finishGuide);
  const restart = $('restart');
  restart.addEventListener('click', () => {
    if (restart.dataset.sure) startOver();
    else {
      restart.dataset.sure = 'yes';
      restart.textContent = 'Really start over?';
    }
  });
  $('next').addEventListener('click', () => walk(1));
  $('previous').addEventListener('click', () => walk(-1));
  $('shuffle').addEventListener('click', () => {
    pull('pattern', (shape.config.organic_seed + 137) % 1000);
    garden.nudge('pole', 8);
  });
  for (const input of $('patterns').querySelectorAll('input'))
    input.addEventListener('change', () => {
      pull('wall', Number(input.value));
      paint();
    });
  const slide = { space: 'space', support: 'support', closed: 'back' } as const;
  for (const name of SLIDERS) {
    const input = the(name, HTMLInputElement);
    input.addEventListener('input', () => {
      const quiet = $('warnings').hidden;
      pull(slide[name], input.valueAsNumber * (name === 'closed' ? PERCENT_DEG : 1));
      paint();
      if (quiet) $('warnings').scrollIntoView({ block: 'nearest' });
    });
    input.addEventListener('change', () => {
      refit = true;
    });
  }
  $('stick').addEventListener('click', () => pull('stick', shape.config.reinforcement ? 0 : shape.config.rod_d));
  const stickInput = the('stickInput', HTMLInputElement);
  stickInput.addEventListener('change', () => {
    if (Number.isFinite(stickInput.valueAsNumber)) pull('stick', Math.max(5, stickInput.valueAsNumber * 10));
    stickInput.blur();
    paint();
  });
  for (const input of $('potStep').querySelectorAll<HTMLInputElement>('[name="place"]'))
    input.addEventListener('change', () => pull('place', Number(input.value)));
  $('glaze').addEventListener('click', () => {
    reveal('pot', true);
    garden.pot.nextGlaze();
    garden.nudge('floor', 6);
    sound.pop(garden.pot.glaze);
  });
  const brands = the('brand', HTMLSelectElement),
    models = the('model', HTMLSelectElement);
  brands.addEventListener('change', () => {
    if (brands.value === OTHER) usePrinter({ brand: OTHER, model: OTHER, size: plateOf(shape) });
    else {
      brand = brands.value;
      paint();
      measureMargins();
    }
  });
  models.addEventListener('change', () => {
    if (models.value) usePrinter({ brand, model: models.value, size: plateOf(shape) });
    else paint();
  });
  const typed = (id: (typeof PLATE)[number]) => the(id, HTMLInputElement).valueAsNumber * 10;
  for (const id of PLATE)
    $(id).addEventListener('change', () => {
      const values: Size = [typed('bedX'), typed('bedY'), typed('bedZ')];
      if (values.every(Number.isFinite)) usePrinter({ ...sure(printer, 'A printer'), size: measured(values) });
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
          archive(wholeKit(chosen, sure(files, 'The kit'), documents, printing())),
          'application/zip',
        );
    } catch (error) {
      console.error('No download.', error);
      say('The download did not work. Please try again.');
    }
  });
  $('layout').addEventListener('click', () => {
    download(LAYOUT, sure(layoutFile(goods(), sure(kit, 'The kit'), printing()), 'The layout'), 'model/3mf');
    const rings = ringPlates(layPieces(goods(), printer).plates),
      where = rings > 1 ? 'Plates 1 and 2 have the test rings.' : 'Plate 1 has the test rings.';
    say(`Open it in OrcaSlicer. ${rings ? where : 'Every new piece is in place.'}`);
  });
  $('replay').addEventListener('click', () => playScene(scene));
  const festive = isFestive(),
    moods = MOOD_NAMES.filter((name) => name !== 'snow' || festive);
  const light = (name: MoodName, now?: boolean) => {
    stage.setMood(name, now);
    document.body.dataset.mood = name;
    sure($('mood').querySelector('span')).textContent = MOOD_LABELS[name];
    sure($('mood').querySelector('b')).textContent = MOOD_ICONS[name];
  };
  $('mood').addEventListener('click', () =>
    light(sure(moods[(moods.indexOf(stage.moodName) + 1) % moods.length], 'A mood')),
  );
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
  const wear = ({ plant, filament, glaze }: Look) => {
    const grown = isSpecies(plant) ? plant : undefined;
    if (owned && grown) showPlant(grown);
    else matchPlant(grown);
    const color = Object.entries(FILAMENTS).find(([, each]) => each === filament);
    if (color) {
      garden.pole.paint(filament);
      sure($('filaments').querySelector<HTMLInputElement>(`[value="${color[0]}"]`), color[0]).checked = true;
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
    choosePlant(remembered());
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
  const button = (text: string, name: string, action: (made: HTMLButtonElement) => void) => {
    const made = document.createElement('button');
    made.type = 'button';
    made.textContent = text;
    made.setAttribute('aria-label', `${text}: ${name}`);
    made.addEventListener('click', () => action(made));
    return made;
  };
  const noteName = () => {
    const name = the('poleName', HTMLInputElement).value.trim();
    $('saveNote').textContent = savedPoles().some((pole) => pole.name === name)
      ? `This replaces the ${name} you saved before.`
      : '';
  };
  const row = ({ name, saved, config, look: worn, growable }: SavedPole) => {
    const plant = isSpecies(worn?.plant) ? worn.plant : 'monstera',
      item = document.createElement('li'),
      title = document.createElement('b'),
      about = document.createElement('span'),
      actions = document.createElement('div');
    title.textContent = name;
    about.textContent = config
      ? `${config.section_count} × ${cm(config.section_length)}, tank ${cm(config.reservoir_height)}. Saved ${new Date(saved).toLocaleDateString()}.${growable ? '' : ' Printed with an earlier lock, so new pieces would not fit it. Open it to print a new pole of this size.'}`
      : 'Made with an older version of the parts. New pieces would not fit it.';
    if (config) {
      const pick = (add: boolean) => {
        the('shelf', HTMLDialogElement).close();
        named = name;
        useDesign(config, { look: worn, add: add ? { name, config } : null });
      };
      if (growable) actions.append(button('Add to it', name, () => pick(true)));
      actions.append(button('Open', name, () => pick(false)));
    }
    if (growable) actions.firstElementChild?.classList.add('add');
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
    item.append(config?.leaf_shape === MIXED ? surprisePicture() : leafPicture(plant), title, about, actions);
    return item;
  };
  const fillShelf = () => {
    $('poles').replaceChildren(...savedPoles().map(row));
    noteName();
  };
  const openShelf = () => {
    $('saveForm').hidden = Boolean(owned);
    the('poleName', HTMLInputElement).value = named || SPECIES[garden.plant.id].name;
    fillShelf();
    the('shelf', HTMLDialogElement).showModal();
  };
  for (const id of ['shelfButton', 'welcome']) $(id).addEventListener('click', openShelf);
  $('closeShelf').addEventListener('click', () => the('shelf', HTMLDialogElement).close());
  $('poleName').addEventListener('input', noteName);
  $('saveForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const name = the('poleName', HTMLInputElement).value.trim();
    if (!name) return;
    if (!savePole(name, shape.config, look())) {
      $('saveNote').textContent = REFUSED;
      return;
    }
    named = name;
    the('shelf', HTMLDialogElement).close();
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
  const file = the('file', HTMLInputElement);
  file.addEventListener('change', async () => {
    const [chosen] = sure(file.files, 'The files');
    if (!chosen) return;
    the('shelf', HTMLDialogElement).close();
    try {
      useDesign(readDesign(JSON.parse(await chosen.text())));
    } catch {
      say('That file is not a saved design.');
    }
    file.value = '';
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
      if (step === 'pattern') frameCamera();
      else reframe();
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
      tape.measure(now[knob], towards, tick, stage.still);
      if (handles.held) keepInView(now[handles.held].at);
    }
  });
  let edgeWatch = 0;
  const keepInView = (at: Parameters<Stage['project']>[0]) => {
    const { x, y } = stage.project(at),
      { left, right, top } = stage.margins;
    if (y > top + 30 && x < innerWidth - right - 40 && x > left + 20) return;
    if (++edgeWatch % 6 === 0) reframe();
  };

  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b),
    last = lastDesign(),
    carried = takeDesign(),
    brought: (Pick<Last, 'config'> & Partial<Last>) | null =
      carried && !same(carried, last?.config) ? { config: carried } : last;
  let first: View = 'plant';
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
  if (free && brought?.look) wear(brought.look);
  else if (free) matchPlant();
  else choosePlant(remembered());
  garden.show(shape, plan);
  go(first);
  Object.assign(stage.view, {
    target: stage.goal.target.clone(),
    distance: stage.goal.distance * 1.9,
    turn: 1.3,
    tilt: 0.5,
  });
  stage.onGone = () => say('The 3D view has stopped. Load the page again to get it back. Your design is kept.');
  stage.warmUp(workshop.group);
  document.body.classList.add('awake');
  $('loading').hidden = true;
}

const stage = openStage();
if (stage)
  loadRustPlanner().then(
    (planner) => start(stage, planner),
    (error: unknown) => {
      console.error('No planner.', error);
      switchTo('classic', { note: NO_PLANNER });
    },
  );
else switchTo('classic', { config: takeDesign(), note: NO_3D });
