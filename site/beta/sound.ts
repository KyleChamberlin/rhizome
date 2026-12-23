// SPDX-License-Identifier: MIT
const NOTES = [392, 440, 523.25, 587.33, 659.25, 783.99];

export class Sound {
  constructor() {
    this.on = false;
  }
  toggle() {
    this.on = !this.on;
    this.context ??= new AudioContext();
    this.context[this.on ? 'resume' : 'suspend']();
    return this.on;
  }
  tone(pitch, length, { shape = 'sine', loud = 0.12, delay = 0, fall = 1 } = {}) {
    if (!this.on) return;
    const { context } = this,
      start = context.currentTime + delay,
      voice = context.createOscillator(),
      level = context.createGain();
    voice.type = shape;
    voice.frequency.setValueAtTime(pitch, start);
    voice.frequency.exponentialRampToValueAtTime(pitch * fall, start + length);
    level.gain.setValueAtTime(0.0001, start);
    level.gain.exponentialRampToValueAtTime(loud, start + 0.008);
    level.gain.exponentialRampToValueAtTime(0.0001, start + length);
    voice.connect(level).connect(context.destination);
    voice.start(start);
    voice.stop(start + length);
  }
  tick() {
    this.tone(1900, 0.03, { shape: 'triangle', loud: 0.05 });
  }
  stop() {
    this.tone(150, 0.14, { shape: 'triangle', loud: 0.2, fall: 0.6 });
  }
  pop(i) {
    this.tone(NOTES[i % NOTES.length], 0.35, { shape: 'triangle' });
  }
  snap() {
    this.tone(1300, 0.04, { shape: 'square', loud: 0.06 });
    this.tone(210, 0.12, { loud: 0.3, fall: 0.5, delay: 0.02 });
  }
  cheer() {
    NOTES.forEach((note, i) => {
      this.tone(note, 0.6, { shape: 'triangle', delay: i * 0.09 });
    });
  }
}
