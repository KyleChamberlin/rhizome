// SPDX-License-Identifier: MIT
import { sure } from '../typed.ts';

export const LEVELS = [
  { share: 1, glow: true },
  { share: 0.85, glow: true },
  { share: 0.72, glow: true },
  { share: 0.6, glow: true },
  { share: 0.6, glow: false },
];
const WINDOW = 40;
const STALL_MS = 180;
const SLOW_MS = 24;
const SMOOTH_MS = 19;
const FIRST_WAIT = 4;
const LONGEST_WAIT = 128;

export class Pace {
  level = 0;
  frames: number[] = [];
  busy = 0;
  calm = 0;
  wait = FIRST_WAIT;
  climbed = false;
  restart() {
    this.frames = [];
    this.busy = 0;
  }
  note(ms: number, cardBusy: boolean) {
    if (ms > STALL_MS) {
      this.restart();
      return false;
    }
    this.frames.push(ms);
    if (cardBusy) this.busy++;
    if (this.frames.length < WINDOW) return false;
    const usual = sure(this.frames.toSorted((a, b) => a - b)[WINDOW / 2]),
      atItsLimit = this.busy > WINDOW / 2;
    this.restart();
    return this.judge(usual, atItsLimit);
  }
  judge(usual: number, atItsLimit: boolean) {
    const justClimbed = this.climbed;
    this.climbed = false;
    if (atItsLimit && usual > SLOW_MS) {
      this.calm = 0;
      if (justClimbed) this.wait = Math.min(LONGEST_WAIT, this.wait * 2);
      if (this.level === LEVELS.length - 1) return false;
      this.level++;
      return true;
    }
    if (!this.level) return false;
    this.calm = atItsLimit && usual > SMOOTH_MS ? 0 : this.calm + 1;
    if (this.calm < this.wait) return false;
    this.calm = 0;
    this.climbed = true;
    this.level--;
    return true;
  }
}
