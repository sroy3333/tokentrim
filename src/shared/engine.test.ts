import { describe, expect, it } from 'vitest';
import { CATALOG } from './catalog';
import {
  COMMITTED_DISCOUNT,
  buildReport,
  evaluateLine,
  getModel,
  monthlyCost,
  segmentsFor,
} from './engine';
import type { WorkloadLine } from './schema';

const base: WorkloadLine = {
  id: 'l1',
  label: 'test line',
  modelId: 'gpt-5.5',
  requestsPerMonth: 1000,
  inputTokens: 1000,
  outputTokens: 500,
  task: 'chat',
  quality: 'frontier',
  cachedPrefixShare: 0,
  batchableShare: 0,
  inferred: [],
};

const NO = { cache: false, batchShare: 0 };

describe('cost engine', () => {
  it('matches a hand calculation at list price', () => {
    // 1,000 requests x 1,000 input tokens = 1M tokens at $5/M = $5.
    // 1,000 requests x 500 output tokens = 0.5M tokens at $30/M = $15. Total $20.
    const cost = monthlyCost(getModel('gpt-5.5'), 1000, { inputTokens: 1000, outputTokens: 500, cachedPrefixShare: 0 }, NO);
    expect(cost).toBeCloseTo(20, 6);
  });

  it('does not double-count: caching is computed on the model that survives downgrade', () => {
    const line: WorkloadLine = {
      ...base,
      modelId: 'claude-opus-5-5',
      task: 'classification_extraction',
      quality: 'cheapest',
      cachedPrefixShare: 0.8,
      requestsPerMonth: 100_000,
      inputTokens: 2000,
      outputTokens: 200,
    };
    const ev = evaluateLine(line);
    const t = { inputTokens: 2000, outputTokens: 200, cachedPrefixShare: 0.8 };

    // Caching lever, computed on the models actually in the plan.
    const expectedOnPlan = ev.segments.reduce((sum, s) => {
      const m = getModel(s.modelId);
      return sum + monthlyCost(m, s.requests, t, NO) - monthlyCost(m, s.requests, t, { cache: true, batchShare: 0 });
    }, 0);
    expect(ev.levers.caching).toBeCloseTo(expectedOnPlan, 6);

    // The original model would show a caching saving, but it was replaced, so it must not count.
    const opus = getModel('claude-opus-5-5');
    const naive = monthlyCost(opus, 100_000, t, NO) - monthlyCost(opus, 100_000, t, { cache: true, batchShare: 0 });
    expect(naive).toBeGreaterThan(0);
    expect(ev.segments.some((s) => s.modelId === 'claude-opus-5-5' && s.requests > 0)).toBe(false);
  });

  it('levers sum exactly to current minus optimized spend', () => {
    const line: WorkloadLine = { ...base, modelId: 'gpt-5.5', quality: 'good_enough', task: 'summarisation', batchableShare: 0.5, cachedPrefixShare: 0.6 };
    const ev = evaluateLine(line);
    const sum = Object.values(ev.levers).reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(ev.currentMonthly - ev.optimizedMonthly, 6);
  });

  it('committed capacity is exactly 20% of the pre-commit spend', () => {
    const line: WorkloadLine = { ...base, quality: 'good_enough', task: 'chat', batchableShare: 0.4, cachedPrefixShare: 0.5 };
    const ev = evaluateLine(line);
    const preCommit = ev.optimizedMonthly / (1 - COMMITTED_DISCOUNT);
    expect(ev.levers.committed).toBeCloseTo(preCommit * COMMITTED_DISCOUNT, 6);
  });

  it('frontier lines get no routing or downgrade', () => {
    const ev = evaluateLine({ ...base, quality: 'frontier', task: 'agentic' });
    expect(ev.levers.routing).toBe(0);
    expect(ev.levers.downgrade).toBe(0);
    expect(ev.segments).toEqual([{ modelId: 'gpt-5.5', requests: 1000 }]);
  });

  it('never upgrades: optimized spend is at most current spend, for every model, task and quality', () => {
    for (const m of CATALOG) {
      for (const task of ['chat', 'classification_extraction', 'summarisation', 'code_generation', 'rag_qa', 'agentic'] as const) {
        for (const quality of ['frontier', 'good_enough', 'cheapest'] as const) {
          const ev = evaluateLine({ ...base, modelId: m.id, task, quality, cachedPrefixShare: 0.5, batchableShare: 0.5 });
          expect(ev.optimizedMonthly).toBeLessThanOrEqual(ev.currentMonthly + 1e-9);
        }
      }
    }
  });

  it('caching never increases cost, even when cache writes are charged', () => {
    for (const m of CATALOG) {
      const t = { inputTokens: 1500, outputTokens: 300, cachedPrefixShare: 0.1 };
      const uncached = monthlyCost(m, 5000, t, NO);
      const cached = monthlyCost(m, 5000, t, { cache: true, batchShare: 0 });
      expect(cached).toBeLessThanOrEqual(uncached + 1e-9);
    }
  });

  it('routing never sends a line to a model below its own quality bar', () => {
    const line: WorkloadLine = { ...base, quality: 'good_enough', task: 'chat' };
    const segs = segmentsFor(line, { routing: true, downgrade: true });
    for (const s of segs) {
      expect(getModel(s.modelId).tier, s.modelId).toBeGreaterThanOrEqual(2);
    }
  });

  it('routing sends only the assumed easy share to a cheaper model', () => {
    const segs = segmentsFor({ ...base, quality: 'good_enough', task: 'chat' }, { routing: true, downgrade: false });
    const easy = segs.find((s) => s.modelId !== 'gpt-5.5');
    expect(easy?.requests ?? 0).toBeCloseTo(300, 6);
  });

  it('report band reflects savings thresholds', () => {
    const big: WorkloadLine = { ...base, requestsPerMonth: 50_000_000, quality: 'good_enough', task: 'classification_extraction' };
    expect(buildReport([big]).band).toBe('meterline');

    const efficient: WorkloadLine = {
      ...base,
      modelId: 'gemini-3.1-flash-lite',
      quality: 'cheapest',
      task: 'classification_extraction',
      requestsPerMonth: 100,
    };
    expect(buildReport([efficient]).band).toBe('efficient');
  });
});

describe('benchmark-backed tiers', () => {
  it('every model with a benchmark score has the tier its score implies', async () => {
    const { CATALOG: models, tierFromIndex } = await import('./catalog');
    const benchmarked = models.filter((m) => m.benchmark);
    expect(benchmarked.length).toBeGreaterThanOrEqual(5);
    for (const m of benchmarked) {
      expect(m.tier, m.id).toBe(tierFromIndex(m.benchmark!.index));
    }
  });
});
