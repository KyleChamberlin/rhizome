// SPDX-License-Identifier: MIT
import { renderPart } from './cad-job.js';

self.onmessage = async ({ data }) => {
  const { config, parts, source } = data;
  try {
    const { default: create } = await import('./cad-adapter.js');
    for (const part of parts) {
      self.postMessage({ type: 'progress', part });
      const { bytes, metadata } = await renderPart(create, source, config, part);
      self.postMessage({ type: 'part', part, bytes, metadata }, [bytes.buffer]);
    }
    self.postMessage({ type: 'done' });
  } catch (e) {
    self.postMessage({ type: 'error', message: String(e?.message || e) });
  }
};
