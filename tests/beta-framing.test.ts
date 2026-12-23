import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera, Vector3 } from 'three';
import { distanceFor, FIELD_OF_VIEW, openView, printerCorners } from '../site/beta/framing.ts';
import { PRINTERS } from '../site/beta/printers.ts';

const SCREENS = {
  phone: { width: 390, height: 844, margins: { left: 0, right: 0, top: 112, bottom: 394 } },
  desktop: { width: 1280, height: 860, margins: { left: 368, right: 24, top: 84, bottom: 40 } },
};
const VIEW = { turn: -0.22, tilt: 0.36 };

test('every printer in the list fits on the screen, on a phone and on a desktop', () => {
  for (const [screen, { width, height, margins }] of Object.entries(SCREENS))
    for (const [name, [x, y, z]] of Object.values(PRINTERS).flatMap((models) => Object.entries(models))) {
      const bed = { x: x / 10, y: y / 10, z: Math.min(26, z / 10) },
        target = new Vector3(0, bed.z * 0.3, -bed.y / 2),
        corners = printerCorners(bed),
        far = distanceFor(corners, target, VIEW, openView({ width, height, margins })),
        camera = new PerspectiveCamera(FIELD_OF_VIEW, width / height, 1, 2000);
      camera.position.set(
        target.x + Math.sin(VIEW.turn) * Math.cos(VIEW.tilt) * far,
        target.y + Math.sin(VIEW.tilt) * far,
        target.z + Math.cos(VIEW.turn) * Math.cos(VIEW.tilt) * far,
      );
      camera.lookAt(target);
      camera.setViewOffset(
        width,
        height,
        (margins.right - margins.left) / 2,
        (margins.bottom - margins.top) / 2,
        width,
        height,
      );
      camera.updateMatrixWorld();
      for (const corner of corners) {
        const seen = new Vector3(corner.x, corner.y, corner.z).project(camera),
          at: [number, number] = [(seen.x / 2 + 0.5) * width, (0.5 - seen.y / 2) * height];
        assert(at[0] >= margins.left && at[0] <= width - margins.right, `${name} on a ${screen}: ${at}`);
        assert(at[1] >= margins.top && at[1] <= height - margins.bottom, `${name} on a ${screen}: ${at}`);
      }
    }
});
