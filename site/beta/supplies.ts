// SPDX-License-Identifier: MIT
import { $, the } from '../dom.ts';
import { liking, mixFor, plantOf } from '../growing.ts';
import { referencePlan } from '../model.ts';
import { amazon, designFrom, disclosure, type Supply, supplies } from '../supplies.ts';
import { isSpecies, PLANTS, SPECIES } from './species.ts';

const ANY = 'any';
let config = designFrom(location.search);
const cm = (mm: number) => `${(mm / 10).toFixed(1)} cm`;
const plant = the('plant', HTMLSelectElement);
plant.append(
  new Option('Another climber', ANY),
  ...PLANTS.map((id) => new Option(SPECIES[id].name, id)).toSorted((a, b) => a.text.localeCompare(b.text)),
);
plant.value = plantOf(config.leaf_shape) ?? ANY;

const card = ({ name, amount, use, search }: Supply) => {
  const article = document.createElement('article'),
    title = document.createElement('h3'),
    why = document.createElement('p'),
    row = document.createElement('p'),
    much = document.createElement('b'),
    link = document.createElement('a');
  title.textContent = name;
  title.id = name.toLowerCase().replace(/\W+/g, '-');
  article.setAttribute('aria-labelledby', title.id);
  why.textContent = use;
  row.className = 'change';
  much.textContent = amount;
  link.href = amazon(search);
  link.target = '_blank';
  link.rel = 'sponsored noopener';
  link.textContent = 'Find it at Amazon';
  link.setAttribute('aria-label', `Find it at Amazon: ${name}`);
  row.append(...(amount ? [much] : []), link);
  article.append(title, why, row);
  return article;
};
const paint = () => {
  const { pot_bottom_d, soil_height, section_count, section_length, pole_d, leaf_shape } = config,
    { source } = mixFor(leaf_shape),
    from = document.createElement('a');
  $('design').textContent =
    `Besides the printed pieces, for a pot ${cm(pot_bottom_d)} wide at the floor and ${cm(soil_height)} deep, with a pole ${cm(section_count * section_length)} tall and ${cm(pole_d)} thick.`;
  $('mix').textContent = `${liking(leaf_shape)}.`;
  from.textContent = source.name;
  from.href = source.url;
  from.target = '_blank';
  from.rel = 'noopener';
  $('source').replaceChildren(from);
  $('things').replaceChildren(...supplies(referencePlan(config)).map(card));
};
plant.addEventListener('change', () => {
  config = { ...config, leaf_shape: isSpecies(plant.value) ? SPECIES[plant.value].leaf : 0 };
  paint();
});
$('shop').textContent = ['Each link opens a search at Amazon.', disclosure()].filter(Boolean).join(' ');
paint();
