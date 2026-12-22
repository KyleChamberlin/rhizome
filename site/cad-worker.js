// SPDX-License-Identifier: MIT
import { renderPart } from './cad-job.js';

self.onmessage = async ({ data }) => {
  const { id, config, parts, source } = data;
  try {
    const { default: create } = await import('./cad-adapter.js');
    for (const part of parts) {
      self.postMessage({ id, type: 'progress', part });
      const { bytes, metadata } = await renderPart(create, source, config, part);
      self.postMessage({ id, type: 'part', part, bytes, metadata }, [bytes.buffer]);
    }
    self.postMessage({ id, type: 'done' });
  } catch (e) {
    self.postMessage({ id, type: 'error', message: String(e?.message || e) });
  }
};
