import zlib from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { decodeWorkload, encodeWorkload, MAX_CODE_LENGTH } from './code';
import type { Workload } from '../shared/schema';

const workload: Workload = {
  lines: [
    {
      id: 'a',
      label: 'Private customer bot',
      modelId: 'gpt-5.5',
      requestsPerMonth: 40000,
      inputTokens: 1500,
      outputTokens: 200,
      task: 'chat',
      quality: 'good_enough',
      cachedPrefixShare: 0.6,
      batchableShare: 0,
      inferred: ['task'],
    },
  ],
};

describe('share code', () => {
  it('round-trips the engine fields', () => {
    const decoded = decodeWorkload(encodeWorkload(workload));
    expect(decoded).not.toBeNull();
    const line = decoded!.lines[0];
    expect(line.modelId).toBe('gpt-5.5');
    expect(line.requestsPerMonth).toBe(40000);
    expect(line.cachedPrefixShare).toBe(0.6);
  });

  it('does not put the line label into the code', () => {
    expect(encodeWorkload(workload)).not.toContain('Private');
    expect(decodeWorkload(encodeWorkload(workload))!.lines[0].label).toBe('');
  });

  it('rejects characters outside the URL-safe alphabet', () => {
    expect(decodeWorkload('abc/def')).toBeNull();
    expect(decodeWorkload('')).toBeNull();
  });

  it('rejects codes that are not valid compressed JSON', () => {
    expect(decodeWorkload('aGVsbG8')).toBeNull();
  });

  it('rejects oversized codes before decoding them', () => {
    expect(decodeWorkload('a'.repeat(MAX_CODE_LENGTH + 1))).toBeNull();
  });

  it('rejects a valid payload that fails the workload schema', () => {
    const bad = { lines: [{ ...workload.lines[0], modelId: 'not-a-model' }] };
    const code = zlib.deflateRawSync(JSON.stringify({ l: bad.lines })).toString('base64url');
    expect(decodeWorkload(code)).toBeNull();
  });
});
