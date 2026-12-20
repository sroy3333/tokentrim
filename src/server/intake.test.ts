import { afterEach, describe, expect, it } from 'vitest';
import { parseIntakeOutput, runIntake } from './intake';
import { Workload, WorkloadLine } from '../shared/schema';

const validLine = {
  label: 'support bot',
  modelId: 'gpt-5.5',
  requestsPerMonth: 40000,
  inputTokens: 1500,
  outputTokens: 200,
  task: 'chat',
  quality: 'good_enough',
  cachedPrefixShare: 0.6,
  batchableShare: 0,
  inferred: ['batchableShare'],
};

describe('intake output validation', () => {
  it('accepts valid JSON that matches the schema', () => {
    const result = parseIntakeOutput(JSON.stringify({ lines: [validLine] }));
    expect(result.ok).toBe(true);
  });

  it('rejects text that is not JSON, so the client falls back to the manual form', () => {
    const result = parseIntakeOutput('Sure! Here is your workload: ...');
    expect(result).toEqual({ ok: false, reason: 'The AI response was not valid JSON.' });
  });

  it('rejects a model id that is not in the catalog (hallucinated model)', () => {
    const result = parseIntakeOutput(JSON.stringify({ lines: [{ ...validLine, modelId: 'gpt-99-ultra' }] }));
    expect(result.ok).toBe(false);
  });

  it('rejects negative or out-of-range numbers', () => {
    const negative = parseIntakeOutput(JSON.stringify({ lines: [{ ...validLine, requestsPerMonth: -5 }] }));
    const outOfRange = parseIntakeOutput(JSON.stringify({ lines: [{ ...validLine, cachedPrefixShare: 1.4 }] }));
    expect(negative.ok).toBe(false);
    expect(outOfRange.ok).toBe(false);
  });

  it('rejects an unknown task type', () => {
    const result = parseIntakeOutput(JSON.stringify({ lines: [{ ...validLine, task: 'vibes' }] }));
    expect(result.ok).toBe(false);
  });
});

describe('runIntake fallback paths', () => {
  const originalKey = process.env.GROQ_API_KEY;
  afterEach(() => {
    if (originalKey === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = originalKey;
  });

  const fakeFetch = (impl: () => Promise<Response>): typeof fetch => (() => impl()) as unknown as typeof fetch;

  it('returns a fallback reason when no API key is configured', async () => {
    delete process.env.GROQ_API_KEY;
    const result = await runIntake('some workload text here', fakeFetch(async () => new Response('{}')));
    expect(result.ok).toBe(false);
  });

  it('returns the validated lines when the model answers with valid JSON', async () => {
    process.env.GROQ_API_KEY = 'test-key';
    const body = { choices: [{ message: { content: JSON.stringify({ lines: [validLine] }) } }] };
    const result = await runIntake('support bot, 40k chats a month', fakeFetch(async () => Response.json(body)));
    expect(result.ok).toBe(true);
  });

  it('falls back when the service errors', async () => {
    process.env.GROQ_API_KEY = 'test-key';
    const result = await runIntake('support bot, 40k chats a month', fakeFetch(async () => new Response('x', { status: 503 })));
    expect(result).toEqual({ ok: false, reason: 'The AI service returned status 503.' });
  });

  it('falls back when the request times out or cannot connect', async () => {
    process.env.GROQ_API_KEY = 'test-key';
    const result = await runIntake('support bot, 40k chats a month', fakeFetch(async () => { throw new Error('timeout'); }));
    expect(result.ok).toBe(false);
  });
});

describe('workload schema', () => {
  it('rejects a workload line with an unknown model before any cost is calculated', () => {
    const line = { id: 'x', ...validLine, modelId: 'not-a-model' };
    expect(WorkloadLine.safeParse(line).success).toBe(false);
    expect(Workload.safeParse({ lines: [line] }).success).toBe(false);
  });
});
