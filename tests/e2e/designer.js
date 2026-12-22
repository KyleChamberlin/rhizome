import { readFile } from 'node:fs/promises';
import { test as base, expect } from '@playwright/test';
import { unzipSync } from 'fflate';
import { checkBinaryStl } from '../../site/stl.js';

export { expect };

/** What a person can see and do in the designer, in their words. */
class Designer {
  constructor(page) {
    this.page = page;
    this.kitStatus = page.locator('#kitStatus');
    this.checks = page.locator('#checks');
    this.preview = page.locator('#previewLabel');
    this.generateButton = page.locator('#generate');
    this.zipButton = page.getByRole('button', { name: 'Download ZIP' });
    this.error = page.locator('#generationError');
    this.parts = page.locator('#parts tr');
  }
  async open() {
    await this.page.goto('./');
    await expect(this.page.locator('#runtime')).toHaveText('Rust / WASM ready');
  }
  field(label) {
    return this.page.getByLabel(label);
  }
  async measure(measurements) {
    for (const [label, value] of Object.entries(measurements)) await this.field(label).fill(String(value));
  }
  async choosePreset(name) {
    await this.page.getByLabel('Starting preset').selectOption(name);
  }
  async generate() {
    await this.generateButton.click();
    await expect(this.kitStatus).toHaveText('Ready', { timeout: 60_000 });
  }
  part(name) {
    return this.parts.filter({ hasText: new RegExp(`\\b${name}`) }); // \b: "Male" is not "Female"
  }
  async download(button) {
    const [download] = await Promise.all([this.page.waitForEvent('download'), button.click()]);
    return { name: download.suggestedFilename(), bytes: new Uint8Array(await readFile(await download.path())) };
  }
  async downloadPart(name) {
    const { bytes, ...file } = await this.download(this.part(name).getByRole('button', { name: 'Download' }));
    return { ...file, bytes, size: checkBinaryStl(bytes).size };
  }
  async downloadKit() {
    const { name, bytes } = await this.download(this.zipButton);
    const files = unzipSync(bytes);
    const json = (file) => JSON.parse(new TextDecoder().decode(files[file]));
    return { name, files, manifest: json('print-manifest.json'), design: json('design.json') };
  }
  async saveDesign() {
    return this.download(this.page.getByRole('button', { name: 'Save design' }));
  }
  async openDesign(contents) {
    const buffer = Buffer.from(typeof contents === 'string' ? contents : JSON.stringify(contents));
    await this.page.locator('#file').setInputFiles({ name: 'design.json', mimeType: 'application/json', buffer });
  }
}

export const test = base.extend({
  // Every scenario also fails on an uncaught exception or a request to another host.
  designer: async ({ page, baseURL }, use) => {
    const problems = [];
    page.on('pageerror', (error) => problems.push(`uncaught: ${error}`));
    page.on('request', (request) => {
      const { protocol, origin } = new URL(request.url());
      if (protocol.startsWith('http') && origin !== new URL(baseURL).origin)
        problems.push(`left the site: ${request.url()}`);
    });
    await use(new Designer(page));
    expect(problems).toEqual([]);
  },
});
