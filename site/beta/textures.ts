// SPDX-License-Identifier: MIT
import * as THREE from 'three';
import { sure } from '../typed.ts';
import { color } from './identity.ts';
import { randomFrom } from './random.ts';

export type Draw = (ctx: CanvasRenderingContext2D) => void;

export const canvas = (
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, width: number, height: number) => void,
) => {
  const element = document.createElement('canvas');
  element.width = width;
  element.height = height;
  const ctx = sure(element.getContext('2d'), 'A 2d canvas'),
    fill = () => draw(ctx, width, height);
  fill();
  element.addEventListener('contextrestored', fill);
  return element;
};
export const texture = (
  element: HTMLCanvasElement,
  { color = true, repeat }: { color?: boolean; repeat?: [number, number] } = {},
) => {
  const made = new THREE.CanvasTexture(element);
  element.addEventListener('contextrestored', () => {
    made.needsUpdate = true;
  });
  if (color) made.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    made.wrapS = THREE.RepeatWrapping;
    made.wrapT = THREE.RepeatWrapping;
    made.repeat.set(...repeat);
  }
  return made;
};
const speckles = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  count: number,
  seed: number,
  paint: (ctx: CanvasRenderingContext2D, x: number, y: number, random: () => number) => void,
) => {
  const random = randomFrom(seed);
  for (let i = 0; i < count; i++) paint(ctx, random() * width, random() * height, random);
};
const dot = (ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
};

export const clay = () =>
  texture(
    canvas(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, w, h);
      speckles(ctx, w, h, 5200, 11, (c, x, y, r) => dot(c, x, y, r() * 2.4, r() > 0.5 ? '#94949455' : '#62626255'));
      for (let y = 0; y < h; y += 7) {
        ctx.fillStyle = y % 21 ? '#7a7a7a30' : '#5f5f5f40';
        ctx.fillRect(0, y, w, 2);
      }
    }),
    { color: false, repeat: [4, 1] },
  );

export const earth = () =>
  texture(
    canvas(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#3a271c';
      ctx.fillRect(0, 0, w, h);
      const shades = ['#2a1a12', '#4d3526', '#5d432f', '#1f130d', '#6b4c33'];
      speckles(ctx, w, h, 5200, 5, (c, x, y, r) => dot(c, x, y, 1 + r() * 5, sure(shades[Math.floor(r() * 5)])));
      speckles(ctx, w, h, 70, 9, (c, x, y, r) => dot(c, x, y, 2 + r() * 4, '#e9e2d2'));
    }),
    { repeat: [1, 1] },
  );

export const moss = () =>
  texture(
    canvas(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#5b6a2c';
      ctx.fillRect(0, 0, w, h);
      const shades = ['#7d8f3c', '#46561f', '#94a34d', '#38461a', '#a8a35c'];
      speckles(ctx, w, h, 5200, 3, (c, x, y, r) => {
        c.strokeStyle = sure(shades[Math.floor(r() * 5)]);
        c.lineWidth = 1 + r() * 2;
        const turn = r() * 6.3,
          reach = 6 + r() * 16;
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(x + reach * r(), y + reach * r(), x + Math.cos(turn) * reach, y + Math.sin(turn) * reach);
        c.stroke();
      });
    }),
    { repeat: [2, 2] },
  );

export const pebbles = () =>
  texture(
    canvas(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#3d2419';
      ctx.fillRect(0, 0, w, h);
      const shades = ['#a8674a', '#96573c', '#b77a5b', '#8a4e36', '#c08a6b'];
      speckles(ctx, w, h, 190, 17, (c, x, y, r) => {
        const radius = 46 + r() * 24;
        dot(c, x, y + 3, radius + 3, '#3d2419');
        dot(c, x, y, radius, sure(shades[Math.floor(r() * 5)]));
        dot(c, x - radius * 0.3, y - radius * 0.3, radius * 0.35, '#ffffff1c');
      });
    }),
  );

export const fadeOut = () =>
  texture(
    canvas(256, 256, (ctx) => {
      const ring = ctx.createRadialGradient(128, 128, 48, 128, 128, 127);
      ring.addColorStop(0, '#ffffff');
      ring.addColorStop(1, '#000000');
      ctx.fillStyle = ring;
      ctx.fillRect(0, 0, 256, 256);
    }),
    { color: false },
  );

export const snowCrust = () =>
  texture(
    canvas(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, w, h);
      speckles(ctx, w, h, 9000, 12, (c, x, y, r) =>
        dot(c, x, y, 0.6 + r() * 2.2, r() > 0.5 ? '#a4a4a455' : '#5c5c5c55'),
      );
    }),
    { color: false, repeat: [9, 9] },
  );

export const wood = () =>
  texture(
    canvas(1024, 1024, (ctx, w, h) => {
      const random = randomFrom(21);
      const planks = 6;
      for (let i = 0; i < planks; i++) {
        const top = (i * h) / planks,
          tone = 30 + random() * 7,
          light = 57 + random() * 9;
        ctx.fillStyle = `hsl(${tone} 45% ${light}%)`;
        ctx.fillRect(0, top, w, h / planks);
        for (let g = 0; g < 46; g++) {
          const y = top + random() * (h / planks),
            bend = random() * 12 - 6;
          ctx.strokeStyle = `hsl(${tone - 5} 48% ${light - 8 - random() * 16}% / ${0.12 + random() * 0.3})`;
          ctx.lineWidth = 0.8 + random() * 2.6;
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.bezierCurveTo(w * 0.3, y + bend, w * 0.6, y - bend, w, y);
          ctx.stroke();
        }
        ctx.fillStyle = '#4b2c1799';
        ctx.fillRect(0, top, w, 3);
      }
    }),
  );

export const windowLight = () =>
  texture(
    canvas(1024, 1024, (ctx, w, h) => {
      ctx.fillStyle = '#1b1b1b';
      ctx.fillRect(0, 0, w, h);
      ctx.filter = 'blur(7px)';
      ctx.fillStyle = '#ffffff';
      for (let row = 0; row < 3; row++)
        for (let column = 0; column < 3; column++) ctx.fillRect(120 + column * 268, 110 + row * 274, 246, 252);
      const random = randomFrom(33);
      ctx.fillStyle = '#23281e';
      for (let branch = 0; branch < 9; branch++) {
        const x = random() * w,
          y = random() < 0.5 ? random() * 260 : h - random() * 260,
          lean = random() * 6.3;
        for (let i = 0; i < 9; i++) {
          ctx.beginPath();
          ctx.ellipse(
            x + Math.cos(lean) * i * 26,
            y + Math.sin(lean) * i * 26,
            34 - i * 2,
            12,
            lean + (i % 2 ? 0.9 : -0.9),
            0,
            7,
          );
          ctx.fill();
        }
      }
    }),
  );

export const glow = () =>
  texture(
    canvas(128, 128, (ctx) => {
      const light = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      light.addColorStop(0, '#ffffff');
      light.addColorStop(0.25, '#ffffff88');
      light.addColorStop(1, '#ffffff00');
      ctx.fillStyle = light;
      ctx.fillRect(0, 0, 128, 128);
    }),
  );

export const measuringTape = (long: number, every: number) =>
  texture(
    canvas(4096, 72, (ctx, w, h) => {
      ctx.fillStyle = color('tape');
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#1b1b1b';
      ctx.font = '700 25px system-ui, sans-serif';
      ctx.textAlign = 'center';
      const each = w / long;
      for (let mark = 0; mark <= long; mark += every) {
        ctx.fillRect(mark * each - 1.5, 0, 3, mark % (5 * every) ? 24 : 34);
        ctx.fillRect((mark + every / 2) * each - 1, 0, 2, 14);
        if (mark) ctx.fillText(String(mark), mark * each - (mark === long ? 24 : 0), 62);
      }
    }),
    { repeat: [1, 1] },
  );

export const plateGrid = () =>
  texture(
    canvas(1024, 1024, (ctx, w, h) => {
      ctx.fillStyle = '#1f2a33';
      ctx.fillRect(0, 0, w, h);
      speckles(ctx, w, h, 9000, 17, (c, x, y, r) => dot(c, x, y, r() * 1.5, r() > 0.6 ? '#c9a24a66' : '#3a4a5688'));
      ctx.strokeStyle = '#7fb6c933';
      ctx.lineWidth = 2;
      for (let i = 0; i <= 16; i++) {
        ctx.beginPath();
        ctx.moveTo((i * w) / 16, 0);
        ctx.lineTo((i * w) / 16, h);
        ctx.moveTo(0, (i * h) / 16);
        ctx.lineTo(w, (i * h) / 16);
        ctx.stroke();
      }
    }),
  );
