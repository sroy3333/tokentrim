// Encodes a workload into the share code, and decodes it back. Reports are rebuilt from this code
// on every request, so nothing needs to be stored. Labels and inferred flags are left out, so the
// link reveals no names. The code is compressed and base64url-encoded, so it is URL-safe.
import zlib from 'node:zlib';
import { Workload } from '../shared/schema';

export const MAX_CODE_LENGTH = 6000;
const MAX_DECODED_BYTES = 64 * 1024;

export function encodeWorkload(workload: Workload): string {
  const compact = workload.lines.map((l) => ({
    modelId: l.modelId,
    requestsPerMonth: l.requestsPerMonth,
    inputTokens: l.inputTokens,
    outputTokens: l.outputTokens,
    task: l.task,
    quality: l.quality,
    cachedPrefixShare: l.cachedPrefixShare,
    batchableShare: l.batchableShare,
  }));
  return zlib.deflateRawSync(JSON.stringify({ l: compact })).toString('base64url');
}

/** Returns the workload, or null if the code is malformed, oversized, or fails validation. */
export function decodeWorkload(code: string): Workload | null {
  if (!code || code.length > MAX_CODE_LENGTH || !/^[A-Za-z0-9_-]+$/.test(code)) return null;
  let json: unknown;
  try {
    const raw = zlib.inflateRawSync(Buffer.from(code, 'base64url'), { maxOutputLength: MAX_DECODED_BYTES });
    json = JSON.parse(raw.toString('utf8'));
  } catch {
    return null;
  }
  if (typeof json !== 'object' || json === null || !Array.isArray((json as { l?: unknown }).l)) return null;
  const items = (json as { l: unknown[] }).l.map((item, i) => ({
    id: `l${i + 1}`,
    label: '',
    inferred: [],
    ...(typeof item === 'object' && item !== null ? item : {}),
  }));
  const parsed = Workload.safeParse({ lines: items });
  return parsed.success ? parsed.data : null;
}
