// SPDX-License-Identifier: MIT
import type * as THREE from 'three';
import { sure } from '../typed.ts';
import { randomFrom } from './random.ts';
import {
  type Age,
  type Fingers,
  type Heart,
  type Lance,
  type LeafLook,
  SPECIES,
  type Species,
  type SpeciesId,
} from './species.ts';
import { canvas, texture } from './textures.ts';

const WIDTH = 512;
const HEIGHT = 640;
const MIDDLE = 256;
const NECK = 84;
const TIP = 634;
const SIDES = [-1, 1];

const BLADES = {
  heart(ctx: CanvasRenderingContext2D, { wide, lobe }: Heart) {
    for (const side of SIDES) {
      ctx.moveTo(MIDDLE, NECK);
      ctx.bezierCurveTo(
        MIDDLE + side * wide * 0.17,
        NECK - lobe,
        MIDDLE + side * wide * 0.9,
        NECK - lobe * 0.9,
        MIDDLE + side * wide,
        NECK + 112,
      );
      ctx.bezierCurveTo(MIDDLE + side * wide * 1.05, 366, MIDDLE + side * wide * 0.58, 520, MIDDLE, TIP);
      ctx.closePath();
    }
  },
  lance(ctx: CanvasRenderingContext2D, { wide }: Lance) {
    for (const side of SIDES) {
      ctx.moveTo(MIDDLE, NECK);
      ctx.bezierCurveTo(MIDDLE + side * wide * 1.15, NECK + 20, MIDDLE + side * wide * 1.3, 380, MIDDLE, TIP);
      ctx.closePath();
    }
  },
  fingers(ctx: CanvasRenderingContext2D, { pairs, thick, reach, sweep }: Fingers) {
    const gap = (TIP - NECK - 130) / pairs;
    for (const side of SIDES) {
      for (let i = 0; i < pairs; i++) {
        const y = NECK + 50 + i * gap,
          far = reach * (0.72 + 0.28 * Math.sin(((i + 0.8) / pairs) * Math.PI));
        ctx.moveTo(MIDDLE, y - thick * 0.62);
        ctx.bezierCurveTo(
          MIDDLE + side * far * 0.5,
          y - thick * 0.5,
          MIDDLE + side * far * 0.9,
          y + sweep * 0.35,
          MIDDLE + side * far,
          y + sweep,
        );
        ctx.bezierCurveTo(
          MIDDLE + side * far * 0.75,
          y + sweep * 0.95 + thick * 0.16,
          MIDDLE + side * far * 0.4,
          y + thick * 0.5,
          MIDDLE,
          y + thick * 0.72,
        );
        ctx.closePath();
      }
      const last = NECK + 50 + (pairs - 1) * gap;
      ctx.moveTo(MIDDLE, NECK);
      ctx.lineTo(MIDDLE + side * 20, NECK + 40);
      ctx.lineTo(MIDDLE + side * 20, last);
      ctx.bezierCurveTo(
        MIDDLE + side * (40 + thick * 0.5),
        last + 40,
        MIDDLE + side * thick * 0.7,
        TIP - 60,
        MIDDLE,
        TIP,
      );
      ctx.closePath();
    }
  },
};

const blade = (ctx: CanvasRenderingContext2D, look: LeafLook) =>
  look.blade === 'heart'
    ? BLADES.heart(ctx, look)
    : look.blade === 'lance'
      ? BLADES.lance(ctx, look)
      : BLADES.fingers(ctx, look);

const PATTERNS: Record<NonNullable<Species['pattern']>, (ctx: CanvasRenderingContext2D, species: Species) => void> = {
  gold(ctx) {
    const random = randomFrom(41);
    for (let i = 0; i < 46; i++) {
      const side = i % 2 ? 1 : -1,
        y = 60 + random() * 470,
        from = random() * 110,
        long = 50 + random() * 150;
      ctx.strokeStyle = sure(['#f1e58a', '#e6d65c', '#fbf4c0'][i % 3]);
      ctx.globalAlpha = 0.45 + random() * 0.45;
      ctx.lineWidth = 3 + random() * 17;
      ctx.beginPath();
      ctx.moveTo(MIDDLE + side * from, y + from * 0.25);
      ctx.quadraticCurveTo(
        MIDDLE + side * (from + long * 0.6),
        y + from * 0.25 + long * 0.1,
        MIDDLE + side * (from + long),
        y + from * 0.3 + long * 0.5,
      );
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  },
  halo(ctx, { vein }) {
    ctx.strokeStyle = vein;
    for (const side of SIDES)
      for (let i = 0; i < 6; i++) {
        const y = NECK + 20 + i * 74;
        for (const [width, alpha] of [
          [26, 0.16],
          [12, 0.4],
        ] satisfies [number, number][]) {
          ctx.lineWidth = width;
          ctx.globalAlpha = alpha;
          ctx.beginPath();
          ctx.moveTo(MIDDLE, y);
          ctx.quadraticCurveTo(MIDDLE + side * 120, y - 2, MIDDLE + side * 250, y + 84);
          ctx.stroke();
        }
      }
    ctx.globalAlpha = 1;
  },
};

const veins = (
  ctx: CanvasRenderingContext2D,
  { blade, pairs = 6, sweep = 84 }: { blade: LeafLook['blade']; pairs?: number; sweep?: number },
  color: string,
) => {
  const gap = blade === 'fingers' ? (TIP - NECK - 130) / pairs : 74;
  ctx.lineCap = 'round';
  ctx.strokeStyle = color;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(MIDDLE, NECK);
  ctx.quadraticCurveTo(MIDDLE + 6, 360, MIDDLE, TIP - 4);
  ctx.stroke();
  for (const side of SIDES)
    for (let i = 0; i < pairs; i++) {
      const y = NECK + (blade === 'fingers' ? 50 : 20) + i * gap;
      ctx.beginPath();
      ctx.moveTo(MIDDLE, y);
      ctx.quadraticCurveTo(MIDDLE + side * 120, y - 2, MIDDLE + side * 250, y + sweep);
      ctx.lineWidth = 4.5;
      ctx.globalAlpha = 0.75;
      ctx.stroke();
      ctx.globalAlpha = 0.06;
      ctx.lineWidth = 22;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
};

const cutOut = (ctx: CanvasRenderingContext2D, { cuts = 0, holes = 0, blade }: LeafLook) => {
  ctx.globalCompositeOperation = 'destination-out';
  for (const side of SIDES) {
    for (let i = 5 - cuts; i < 5; i++) {
      const y = 142 + i * 76 - (5 - cuts) * 22,
        inner = MIDDLE + side * (cuts === 5 ? 92 - i * 6 : 116),
        edge = MIDDLE + side * 266;
      ctx.beginPath();
      ctx.moveTo(inner, y + 20);
      ctx.quadraticCurveTo(MIDDLE + side * 180, y + 14, edge, y + 62);
      ctx.lineTo(edge, y + 104);
      ctx.quadraticCurveTo(MIDDLE + side * 170, y + 58, inner, y + 20);
      ctx.fill();
    }
    for (let i = 0; i < holes; i++) {
      ctx.beginPath();
      ctx.ellipse(
        MIDDLE + side * (blade === 'lance' ? 72 : 48),
        148 + i * 76,
        blade === 'lance' ? 30 - i * 4 : 17 - i * 2,
        blade === 'lance' ? 10 : 8,
        side * 0.3,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  }
};

export const drawLeaf = (id: SpeciesId, age: Age) => {
  const species = SPECIES[id],
    look = species.ages[age],
    [light, middle, dark] = look.colors ?? species.colors;
  return canvas(WIDTH, HEIGHT, (ctx) => {
    const fill = ctx.createRadialGradient(MIDDLE, 250, 20, MIDDLE, 300, 360);
    fill.addColorStop(0, light);
    fill.addColorStop(0.55, middle);
    fill.addColorStop(1, dark);
    ctx.fillStyle = fill;
    ctx.beginPath();
    blade(ctx, look);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.lineCap = 'round';
    if (species.pattern) PATTERNS[species.pattern](ctx, species);
    veins(ctx, look, species.vein);
    cutOut(ctx, look);
  });
};

type Maps = [young: THREE.CanvasTexture, grown: THREE.CanvasTexture, old: THREE.CanvasTexture];
const known = new Map<SpeciesId, Maps>();
export const leafTextures = (id: SpeciesId) => {
  let maps = known.get(id);
  if (!maps) {
    const map = (age: Age) => texture(drawLeaf(id, age));
    maps = [map(0), map(1), map(2)];
    known.set(id, maps);
  }
  return maps;
};

const silhouette = (wide: number, tall: number, edge: number, blur: number) =>
  texture(
    canvas(wide, tall, (ctx) => {
      ctx.filter = blur ? `blur(${blur}px)` : 'none';
      ctx.drawImage(drawLeaf('monstera', 2), edge, edge, wide - 2 * edge, tall - 2 * edge);
      ctx.filter = 'none';
      ctx.globalCompositeOperation = 'source-in';
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, wide, tall);
    }),
  );
export const paperLeaf = () => silhouette(128, 160, 0, 0);
export const blurredLeaf = () => silhouette(256, 320, 44, 9);

export const leafPicture = (id: SpeciesId) =>
  canvas(120, 120, (ctx) => {
    const tall = 112,
      wide = tall * (WIDTH / HEIGHT) * SPECIES[id].wide;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(drawLeaf(id, 2), 60 - wide / 2, 4, wide, tall);
  });

export const surprisePicture = () =>
  canvas(120, 120, (ctx) => {
    ctx.imageSmoothingQuality = 'high';
    for (const [id, x, y, turn] of [
      ['phlebodium', 38, 50, 0.5],
      ['pothos', 82, 50, -0.5],
      ['verrucosum', 60, 66, 0],
    ] satisfies [SpeciesId, number, number, number][]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(turn);
      ctx.drawImage(drawLeaf(id, 2), -30, -42, 60, 76);
      ctx.restore();
    }
  });
