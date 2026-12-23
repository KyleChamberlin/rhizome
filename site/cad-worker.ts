// SPDX-License-Identifier: MIT
import { type Job, type JobNews, renderPart } from './cad-job.ts';
import { messageOf } from './typed.ts';

const tell = (news: JobNews, transfer: Transferable[] = []) => self.postMessage(news, { transfer });

self.onmessage = async ({ data }: MessageEvent<Job>) => {
  const { config, parts, source } = data;
  try {
    const { default: create } = await import('./cad-adapter.ts');
    for (const part of parts) {
      tell({ type: 'progress', part });
      const { bytes, metadata } = await renderPart(create, source, config, part);
      tell({ type: 'part', part, bytes, metadata }, [bytes.buffer]);
    }
    tell({ type: 'done' });
  } catch (error) {
    tell({ type: 'error', message: messageOf(error) });
  }
};
