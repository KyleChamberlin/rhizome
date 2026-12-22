// SPDX-License-Identifier: MIT
import * as THREE from 'three';

export const randomFrom = (seed) => {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
};
const canvas = (width, height, draw) => {
  const element = document.createElement('canvas');
  element.width = width;
  element.height = height;
  draw(element.getContext('2d'), width, height);
  return element;
};
const texture = (element, { color = true, repeat } = {}) => {
  const made = new THREE.CanvasTexture(element);
  if (color) made.colorSpace = THREE.SRGBColorSpace;
  made.anisotropy = 8;
  if (repeat) {
    made.wrapS = THREE.RepeatWrapping;
    made.wrapT = THREE.RepeatWrapping;
    made.repeat.set(...repeat);
  }
  return made;
};
const speckles = (ctx, width, height, count, seed, paint) => {
  const random = randomFrom(seed);
  for (let i = 0; i < count; i++) paint(ctx, random() * width, random() * height, random);
};
const dot = (ctx, x, y, radius, color) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
};

const leafCanvas = () =>
  canvas(512, 640, (ctx) => {
    const outline = (side) => {
      ctx.moveTo(256, 84);
      ctx.bezierCurveTo(256 + side * 40, -8, 256 + side * 214, 0, 256 + side * 238, 196);
      ctx.bezierCurveTo(256 + side * 252, 366, 256 + side * 140, 520, 256, 634);
    };
    const fill = ctx.createRadialGradient(256, 250, 20, 256, 300, 360);
    fill.addColorStop(0, '#4a9a41');
    fill.addColorStop(0.55, '#23692f');
    fill.addColorStop(1, '#0f4423');
    ctx.fillStyle = fill;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      outline(side);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-atop';
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#9fd078';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(256, 84);
    ctx.quadraticCurveTo(262, 360, 256, 630);
    ctx.stroke();
    for (const side of [-1, 1])
      for (let i = 0; i < 6; i++) {
        const y = 104 + i * 74;
        ctx.lineWidth = 4.5;
        ctx.strokeStyle = '#8cc46bcc';
        ctx.beginPath();
        ctx.moveTo(256, y);
        ctx.quadraticCurveTo(256 + side * 120, y - 2, 256 + side * 250, y + 84 - i * 6);
        ctx.stroke();
        ctx.lineWidth = 22;
        ctx.strokeStyle = '#ffffff0d';
        ctx.stroke();
      }
    ctx.globalCompositeOperation = 'destination-out';
    for (const side of [-1, 1])
      for (let i = 0; i < 5; i++) {
        const y = 142 + i * 76,
          inner = 256 + side * (92 - i * 6),
          edge = 256 + side * 266;
        ctx.beginPath();
        ctx.moveTo(inner, y + 20);
        ctx.quadraticCurveTo(256 + side * 180, y + 14, edge, y + 62);
        ctx.lineTo(edge, y + 104);
        ctx.quadraticCurveTo(256 + side * 170, y + 58, inner, y + 20);
        ctx.fill();
        if (i < 4) {
          ctx.beginPath();
          ctx.ellipse(256 + side * 48, y + 6, 17 - i * 2, 8, side * 0.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
  });

export const monsteraLeaf = () => texture(leafCanvas());
export const paperLeaf = () =>
  texture(
    canvas(128, 160, (ctx) => {
      ctx.drawImage(leafCanvas(), 0, 0, 128, 160);
      ctx.globalCompositeOperation = 'source-in';
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 128, 160);
    }),
  );
export const blurredLeaf = () => {
  const leaf = leafCanvas();
  return texture(
    canvas(256, 320, (ctx) => {
      ctx.filter = 'blur(9px)';
      ctx.drawImage(leaf, 44, 44, 168, 232);
      ctx.filter = 'none';
      ctx.globalCompositeOperation = 'source-in';
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 256, 320);
    }),
  );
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
      speckles(ctx, w, h, 5200, 5, (c, x, y, r) => dot(c, x, y, 1 + r() * 5, shades[Math.floor(r() * 5)]));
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
        c.strokeStyle = shades[Math.floor(r() * 5)];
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

export const TAPE_CM = 100;
export const measuringTape = () =>
  texture(
    canvas(4096, 72, (ctx, w, h) => {
      ctx.fillStyle = '#ffd23f';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#1b1b1b';
      ctx.font = '700 25px system-ui, sans-serif';
      ctx.textAlign = 'center';
      const each = w / TAPE_CM;
      for (let mark = 0; mark <= TAPE_CM; mark++) {
        ctx.fillRect(mark * each - 1.5, 0, 3, mark % 5 ? 24 : 34);
        ctx.fillRect((mark + 0.5) * each - 1, 0, 2, 14);
        if (mark) ctx.fillText(String(mark), mark * each - (mark === TAPE_CM ? 24 : 0), 62);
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
