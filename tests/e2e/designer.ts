import { readFile } from 'node:fs/promises';
import { test as base, expect, type Locator, type Page } from '@playwright/test';
import { unzipSync } from 'fflate';
import type { designFile, Size } from '../../site/model.ts';
import { checkBinaryStl } from '../../site/stl.ts';
import { sure } from '../../site/typed.ts';

export { expect };

interface Manifest {
  units: string;
  connector: { version: string; pole_d: number };
  parts: { file: string; qty: number; size: Size }[];
}

export class Designer {
  readonly page: Page;
  readonly kitStatus: Locator;
  readonly checks: Locator;
  readonly preview: Locator;
  readonly generateButton: Locator;
  zipButton: Locator;
  readonly error: Locator;
  readonly parts: Locator;
  constructor(page: Page) {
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
  field(label: string) {
    return this.page.getByLabel(label);
  }
  async measure(measurements: Readonly<Record<string, string | number>>) {
    for (const [label, value] of Object.entries(measurements)) await this.field(label).fill(String(value));
  }
  async choosePreset(name: string) {
    await this.page.getByLabel('Starting preset').selectOption(name);
  }
  async generate() {
    await this.generateButton.click();
    await expect(this.kitStatus).toHaveText('Ready', { timeout: 60_000 });
  }
  part(name: string) {
    return this.parts.filter({ hasText: new RegExp(`\\b${name}`) });
  }
  async download(button: Locator) {
    const [download] = await Promise.all([this.page.waitForEvent('download'), button.click()]);
    return { name: download.suggestedFilename(), bytes: new Uint8Array(await readFile(await download.path())) };
  }
  async downloadPart(name: string) {
    const { bytes, ...file } = await this.download(this.part(name).getByRole('button', { name: 'Download' }));
    return { ...file, bytes, size: checkBinaryStl(bytes).size };
  }
  async downloadKit() {
    const { name, bytes } = await this.download(this.zipButton);
    const files = unzipSync(bytes);
    const json = (file: string) => JSON.parse(new TextDecoder().decode(files[file]));
    return {
      name,
      files,
      manifest: json('print-manifest.json') as Manifest,
      design: json('design.json') as ReturnType<typeof designFile>,
    };
  }
  async saveDesign() {
    return this.download(this.page.getByRole('button', { name: 'Save design' }));
  }
  async openDesign(contents: unknown) {
    const buffer = Buffer.from(typeof contents === 'string' ? contents : JSON.stringify(contents));
    await this.page.locator('#file').setInputFiles({ name: 'design.json', mimeType: 'application/json', buffer });
  }
}

export const test = base.extend<{ designer: Designer }>({
  designer: async ({ page, baseURL }, use) => {
    const problems: string[] = [];
    page.on('pageerror', (error) => problems.push(`uncaught: ${error}`));
    page.on('request', (request) => {
      const { protocol, origin } = new URL(request.url());
      if (protocol.startsWith('http') && origin !== new URL(sure(baseURL, 'baseURL')).origin)
        problems.push(`left the site: ${request.url()}`);
    });
    await use(new Designer(page));
    expect(problems).toEqual([]);
  },
});
