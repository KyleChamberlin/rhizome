import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { sure } from '../site/typed.ts';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const identity = read('site/beta/identity.css');
const styles = read('site/beta/beta.css') + read('site/beta/help.css');
const guide = read('docs/IDENTITY.md');
const pages = ['site/beta.html', 'site/fit.html', 'site/supplies.html'].map(read);
const scene = readdirSync(new URL('../site/beta/', import.meta.url)).filter((name) => name.endsWith('.ts'));
const tokens = new Map(
  [...identity.matchAll(/^ {2}--([\w-]+): ([^;]+);/gm)].map(([, name, value]): [string, string] => [
    sure(name),
    sure(value),
  ]),
);
const colors = [...tokens].filter(([, value]) => /^#[0-9a-f]{6}$/.test(value));

const rgb = (hex: string) => [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16));
const seen = (name: string, on?: string): number[] => {
  const value = tokens.get(name);
  assert(value, `--${name} is not defined`);
  const mix = value.match(/^color-mix\(in srgb, var\(--([\w-]+)\) (\d+)%, transparent\)$/);
  if (!mix) return rgb(value);
  const under = seen(sure(on));
  const [, token, percent] = mix,
    share = Number(percent);
  return rgb(sure(tokens.get(sure(token)))).map((part, i) => (part * share + sure(under[i]) * (100 - share)) / 100);
};
const light = (color: number[]) =>
  color
    .map((part) => part / 255)
    .map((part) => (part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4))
    .reduce((sum, part, i) => sum + part * sure([0.2126, 0.7152, 0.0722][i]), 0);
const contrast = (name: string, on: string, under = 'paper') => {
  const [dark, bright] = [light(seen(name, on)), light(seen(on, under))].toSorted((a, b) => a - b);
  return (sure(bright) + 0.05) / (sure(dark) + 0.05);
};

test('text can be read on every surface it is used on', () => {
  for (const [text, surface] of [
    ['ink', 'paper'],
    ['ink', 'field'],
    ['ink', 'wash'],
    ['ink', 'wash-strong'],
    ['ink', 'sprout'],
    ['ink', 'tape'],
    ['ink', 'mind'],
    ['ink', 'trouble'],
    ['soft', 'paper'],
    ['soft', 'wash'],
    ['soft', 'sprout'],
    ['clay', 'paper'],
    ['paper', 'ink'],
    ['paper', 'clay'],
    ['paper', 'clay-deep'],
    ['paper', 'leaf'],
    ['paper', 'leaf-deep'],
  ] as const)
    assert(contrast(text, surface) >= 4.5, `${text} on ${surface}: ${contrast(text, surface).toFixed(2)}`);
  for (const surface of ['glass', 'glass-thin'])
    assert(contrast('ink', surface, 'ink') >= 4.5, `ink on ${surface} at night`);
});
test('the edge of a field and the ring around a focused control stand out', () => {
  for (const [line, surface] of [
    ['edge', 'field'],
    ['edge', 'paper'],
    ['clay', 'paper'],
    ['leaf', 'sprout'],
  ] as const)
    assert(contrast(line, surface) >= 3, `${line} on ${surface}: ${contrast(line, surface).toFixed(2)}`);
});
test('the styles take colour, type, corners, shadows and speed from the identity', () => {
  const loose: string[] = [];
  for (const [, property, found] of styles.matchAll(/^\s+([\w-]+):\s*([^;{}]+);/gm)) {
    const value = sure(found);
    const own = value.replace(/var\(--[\w-]+\)/g, '');
    const colored = /#[0-9a-f]{3,8}\b|\b(rgb|hsl|oklch|color-mix)a?\(/i.test(own);
    const sized =
      /^(font|font-size|border-radius|box-shadow|filter|transition)$/.test(sure(property)) && /\d(px|s|em)\b/.test(own);
    const named = property === 'font-family' && own.trim();
    if (colored || sized || named) loose.push(`${property}: ${value.replace(/\s+/g, ' ')}`);
  }
  assert.deepEqual(loose, []);
});
test('every token is used, and only tokens that exist', () => {
  const code = [identity, styles, ...scene.map((name) => read(`site/beta/${name}`))].join('\n');
  const used = new Set([...code.matchAll(/var\(--([\w-]+)|\bcolor\('([\w-]+)'\)/g)].map(([, a, b]) => sure(a ?? b)));
  used.delete('filament');
  assert.deepEqual(
    [...tokens.keys()].filter((name) => !used.has(name)),
    [],
  );
  assert.deepEqual(
    [...used].filter((name) => !tokens.has(name)),
    [],
  );
});
test('the scene asks for identity colours by name', () => {
  for (const name of scene)
    for (const [token, value] of colors.filter(([token]) => token !== 'field'))
      assert(!read(`site/beta/${name}`).includes(value), `${name} repeats --${token} (${value})`);
});
test('the browser bar and the tab icon wear the identity', () => {
  for (const page of pages) {
    assert(page.includes(`name="theme-color" content="${tokens.get('sky')}"`));
    assert(page.includes(`stroke='%23${sure(tokens.get('leaf')).slice(1)}'`));
  }
});
test('the guide names every token and shows the right colours, sizes and times', () => {
  for (const name of tokens.keys()) assert(guide.includes(`\`--${name}\``), `--${name} is missing in docs/IDENTITY.md`);
  for (const [name, value] of colors)
    assert(
      new RegExp(`\`--${name}\`\\s*\\|\\s*\`${value}\``).test(guide),
      `--${name} is not ${value} in docs/IDENTITY.md`,
    );
  for (const [name, value] of tokens)
    if (name.startsWith('size-'))
      assert(new RegExp(`\`--${name}\`\\s*\\|\\s*${value} `).test(guide), `--${name} is not ${value}`);
  const times = sure(guide.split('\n').find((line) => line.includes('`--quick`')));
  for (const name of ['quick', 'settle'])
    assert(times.includes(sure(tokens.get(name)).replace('s', ' s')), `--${name}`);
});
test('the printed guide wears the identity', () => {
  const values = new Set(tokens.values());
  for (const [color] of read('site/print-guide.ts').matchAll(/#[0-9a-f]{6}\b/g)) assert(values.has(color), color);
});
