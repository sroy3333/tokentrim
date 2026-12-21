// Deterministic cost engine. No LLM calls, no I/O. The LLM is only used for
// intake (see src/server/intake.ts); every number a user sees comes from here.
import { CATALOG, getCatalogModel, type ModelPrice, type Provider } from './catalog';
import type { Quality, TaskType, WorkloadLine } from './schema';

/** Share of requests assumed easy enough to route to the cheapest adequate model. */
export const ROUTING_EASY_SHARE = 0.3;
/** Meterline committed-capacity discount, applied last on the final list spend. */
export const COMMITTED_DISCOUNT = 0.2;
/** Worst case for a hot prefix: one cache write per 5-minute TTL window. */
export const CACHE_WRITES_PER_MONTH = 30 * 24 * 12;

export type LeverName = 'routing' | 'downgrade' | 'caching' | 'batch' | 'committed';

/** Order in which levers are applied. Each lever acts on the spend left after the previous ones. */
export const LEVER_ORDER: LeverName[] = ['routing', 'downgrade', 'caching', 'batch', 'committed'];

export const LEVER_LABELS: Record<LeverName, string> = {
  routing: 'Routing easy requests to a smaller model',
  downgrade: 'Downgrading to the cheapest model that meets quality',
  caching: 'Prompt caching of the repeated prefix',
  batch: 'Batch pricing for requests that can wait',
  committed: 'Meterline committed capacity (20% off list)',
};

type Tier = 1 | 2 | 3;

/** Minimum capability tier a model needs for each task and quality requirement. */
const MIN_TIER: Record<TaskType, Record<Quality, Tier>> = {
  chat: { frontier: 3, good_enough: 2, cheapest: 1 },
  classification_extraction: { frontier: 3, good_enough: 1, cheapest: 1 },
  summarisation: { frontier: 3, good_enough: 2, cheapest: 1 },
  code_generation: { frontier: 3, good_enough: 2, cheapest: 2 },
  rag_qa: { frontier: 3, good_enough: 2, cheapest: 2 },
  agentic: { frontier: 3, good_enough: 3, cheapest: 2 },
};

export interface TokenProfile {
  inputTokens: number;
  outputTokens: number;
  cachedPrefixShare: number;
}

export interface CostOptions {
  /** Allow prompt caching (the engine still uses it only where it lowers cost). */
  cache: boolean;
  /** Share of requests billed at batch rates, if the model has batch prices. */
  batchShare: number;
}

export interface Segment {
  modelId: string;
  requests: number;
}

export interface OptionRow {
  modelId: string;
  name: string;
  provider: Provider;
  tier: Tier;
  monthlyListCost: number;
  isCurrent: boolean;
  tradeoff: string;
}

export interface LineEvaluation {
  lineId: string;
  currentModelId: string;
  currentMonthly: number;
  optimizedMonthly: number;
  segments: Segment[];
  /** Monthly dollars each lever removes, applied in LEVER_ORDER. Sums to current - optimized. */
  levers: Record<LeverName, number>;
  options: OptionRow[];
}

export interface ReportLine {
  position: number;
  currentModel: string;
  currentProvider: Provider;
  currentMonthly: number;
  recommendation: string;
  optimizedMonthly: number;
  savingsMonthly: number;
  reason: string;
  levers: Record<LeverName, number>;
  options: OptionRow[];
}

export type SavingsBand = 'meterline' | 'standard' | 'efficient';

export interface Report {
  createdAt: string;
  lines: ReportLine[];
  totals: {
    currentMonthly: number;
    optimizedMonthly: number;
    monthlySavings: number;
    annualSavings: number;
    levers: Record<LeverName, number>;
  };
  band: SavingsBand;
  assumptions: {
    routingEasyShare: number;
    committedDiscount: number;
    cacheWritesPerMonth: number;
    leverOrder: LeverName[];
  };
}

const NO_LEVERS: CostOptions = { cache: false, batchShare: 0 };

function clamp01(x: number): number {
  return Math.min(1, Math.max(0, x));
}

export function getModel(id: string): ModelPrice {
  const model = getCatalogModel(id);
  if (!model) throw new Error(`Unknown model: ${id}`);
  return model;
}

export function eligibleModels(task: TaskType, quality: Quality): ModelPrice[] {
  const min = MIN_TIER[task][quality];
  return CATALOG.filter((m) => m.tier >= min);
}

export function profileOf(line: Pick<WorkloadLine, 'inputTokens' | 'outputTokens' | 'cachedPrefixShare'>): TokenProfile {
  return {
    inputTokens: line.inputTokens,
    outputTokens: line.outputTokens,
    cachedPrefixShare: line.cachedPrefixShare,
  };
}

function costOnce(
  model: ModelPrice,
  requests: number,
  t: TokenProfile,
  cache: boolean,
  batchShare: number,
): number {
  const prefix = t.inputTokens * t.cachedPrefixShare;
  const useCache = cache && model.cacheReadPerM !== undefined;

  const inputPricePerRequest = useCache
    ? (t.inputTokens - prefix) * model.inPerM + prefix * (model.cacheReadPerM as number)
    : t.inputTokens * model.inPerM;
  const inCost = (requests * inputPricePerRequest) / 1e6;
  const outCost = (requests * t.outputTokens * model.outPerM) / 1e6;

  const hasBatch = model.batchInPerM !== undefined && model.batchOutPerM !== undefined;
  const b = hasBatch ? clamp01(batchShare) : 0;
  const batched =
    inCost * ((model.batchInPerM ?? model.inPerM) / model.inPerM) +
    outCost * ((model.batchOutPerM ?? model.outPerM) / model.outPerM);
  const body = (1 - b) * (inCost + outCost) + b * batched;

  const writes =
    useCache && model.cacheWritePerM !== undefined
      ? (Math.min(requests, CACHE_WRITES_PER_MONTH) * prefix * model.cacheWritePerM) / 1e6
      : 0;

  return body + writes;
}

/**
 * Monthly dollars for `requests` requests with the given token profile on one model.
 * When caching is allowed, the cheaper of cached and uncached is used, so caching never adds cost.
 */
export function monthlyCost(model: ModelPrice, requests: number, t: TokenProfile, opts: CostOptions): number {
  const options = opts.cache && model.cacheReadPerM !== undefined ? [false, true] : [false];
  return Math.min(...options.map((cache) => costOnce(model, requests, t, cache, opts.batchShare)));
}

function cheapestBy(models: ModelPrice[], unit: (m: ModelPrice) => number): ModelPrice {
  let best = models[0];
  for (const m of models) {
    if (unit(m) < unit(best)) best = m;
  }
  return best;
}

function mergeSegments(segs: Segment[]): Segment[] {
  const byModel = new Map<string, number>();
  for (const s of segs) {
    byModel.set(s.modelId, (byModel.get(s.modelId) ?? 0) + s.requests);
  }
  const out = [...byModel]
    .filter(([, requests]) => requests > 0)
    .map(([modelId, requests]) => ({ modelId, requests }));
  return out.length > 0 ? out : [{ modelId: segs[0].modelId, requests: 0 }];
}

/**
 * Splits a line's traffic across models. Routing sends the easy share to the cheapest model
 * that meets the line's own quality bar, so easy traffic never goes below that bar. Downgrade
 * moves the remaining traffic to the cheapest model that meets the same bar. Neither ever
 * upgrades, and a frontier line is never changed.
 */
export function segmentsFor(
  line: WorkloadLine,
  levers: { routing: boolean; downgrade: boolean },
): Segment[] {
  const t = profileOf(line);
  const current = getModel(line.modelId);
  const total = line.requestsPerMonth;

  if (line.quality === 'frontier' || (!levers.routing && !levers.downgrade)) {
    return [{ modelId: current.id, requests: total }];
  }

  const unit = (m: ModelPrice) => monthlyCost(m, 1, t, NO_LEVERS);
  const cheapestEasy = cheapestBy(eligibleModels(line.task, line.quality), unit);
  const target = cheapestBy(eligibleModels(line.task, line.quality), unit);
  const easyModel = unit(cheapestEasy) < unit(current) ? cheapestEasy : current;
  const hardModel = unit(target) < unit(current) ? target : current;

  const easyRequests = levers.routing ? total * ROUTING_EASY_SHARE : 0;
  const hardRequests = total - easyRequests;

  return mergeSegments([
    { modelId: levers.routing ? easyModel.id : current.id, requests: easyRequests },
    { modelId: levers.downgrade ? hardModel.id : current.id, requests: hardRequests },
  ]);
}

export function segmentsCost(line: WorkloadLine, segments: Segment[], opts: CostOptions): number {
  const t = profileOf(line);
  return segments.reduce((sum, s) => sum + monthlyCost(getModel(s.modelId), s.requests, t, opts), 0);
}

function topOptions(line: WorkloadLine): OptionRow[] {
  const t = profileOf(line);
  const rows = eligibleModels(line.task, line.quality)
    .map((m) => ({ m, cost: monthlyCost(m, line.requestsPerMonth, t, NO_LEVERS) }))
    .sort((a, b) => a.cost - b.cost);
  const cheapest = rows[0]?.cost ?? 0;

  return rows.slice(0, 3).map((row, i) => ({
    modelId: row.m.id,
    name: row.m.name,
    provider: row.m.provider,
    tier: row.m.tier,
    monthlyListCost: row.cost,
    isCurrent: row.m.id === line.modelId,
    tradeoff:
      i === 0
        ? 'Lowest list cost among models that meet your requirement'
        : `+$${Math.round(row.cost - cheapest).toLocaleString('en-US')}/mo vs the cheapest option, tier ${row.m.tier}`,
  }));
}

/** Applies the levers in LEVER_ORDER. Each stage is computed on the spend left after the previous stage. */
export function evaluateLine(line: WorkloadLine): LineEvaluation {
  const currentSegs = segmentsFor(line, { routing: false, downgrade: false });
  const routedSegs = segmentsFor(line, { routing: true, downgrade: false });
  const plannedSegs = segmentsFor(line, { routing: true, downgrade: true });

  const s0 = segmentsCost(line, currentSegs, NO_LEVERS);
  const s1 = segmentsCost(line, routedSegs, NO_LEVERS);
  const s2 = segmentsCost(line, plannedSegs, NO_LEVERS);
  const s3 = segmentsCost(line, plannedSegs, { cache: true, batchShare: 0 });
  const s4 = segmentsCost(line, plannedSegs, { cache: true, batchShare: line.batchableShare });
  const s5 = s4 * (1 - COMMITTED_DISCOUNT);

  return {
    lineId: line.id,
    currentModelId: line.modelId,
    currentMonthly: s0,
    optimizedMonthly: s5,
    segments: plannedSegs,
    levers: {
      routing: s0 - s1,
      downgrade: s1 - s2,
      caching: s2 - s3,
      batch: s3 - s4,
      committed: s4 - s5,
    },
    options: topOptions(line),
  };
}

function describePlan(line: WorkloadLine, segments: Segment[]): string {
  const total = segments.reduce((sum, s) => sum + s.requests, 0);
  const active = segments.filter((s) => s.requests > 0);
  if (active.length === 1 && active[0].modelId === line.modelId) return 'Keep current model';
  if (total === 0) return 'No traffic on this line';
  if (active.length === 1) return `Move all requests to ${getModel(active[0].modelId).name}`;
  return active
    .map((s) => `${Math.round((s.requests / total) * 100)}% to ${getModel(s.modelId).name}`)
    .join('; ');
}

const REASON_BY_LEVER: Record<Exclude<LeverName, 'committed'>, string> = {
  routing: "Easy requests can run on a cheaper model that still meets this line's quality requirement",
  downgrade: 'A cheaper model meets the quality requirement for this task',
  caching: 'The repeated prefix is billed at the provider cache-read rate',
  batch: 'Requests that can wait qualify for the provider batch rate',
};

function reasonFor(ev: LineEvaluation): string {
  const savings = ev.currentMonthly - ev.optimizedMonthly;
  if (savings < 0.5) {
    return 'No cheaper model meets this quality requirement, and no pricing lever lowers this line.';
  }
  const leverKeys = LEVER_ORDER.filter((k): k is Exclude<LeverName, 'committed'> => k !== 'committed');
  const top = leverKeys.reduce((best, k) => (ev.levers[k] > ev.levers[best] ? k : best), leverKeys[0]);
  return `${REASON_BY_LEVER[top]}.`;
}

export function buildReport(lines: WorkloadLine[], now: Date = new Date()): Report {
  const zero = (): Record<LeverName, number> => ({ routing: 0, downgrade: 0, caching: 0, batch: 0, committed: 0 });
  const totals = { currentMonthly: 0, optimizedMonthly: 0, levers: zero() };

  const reportLines: ReportLine[] = lines.map((line, i) => {
    const ev = evaluateLine(line);
    const current = getModel(line.modelId);
    totals.currentMonthly += ev.currentMonthly;
    totals.optimizedMonthly += ev.optimizedMonthly;
    for (const k of LEVER_ORDER) totals.levers[k] += ev.levers[k];

    return {
      position: i + 1,
      currentModel: current.name,
      currentProvider: current.provider,
      currentMonthly: ev.currentMonthly,
      recommendation: describePlan(line, ev.segments),
      optimizedMonthly: ev.optimizedMonthly,
      savingsMonthly: ev.currentMonthly - ev.optimizedMonthly,
      reason: reasonFor(ev),
      levers: ev.levers,
      options: ev.options,
    };
  });

  const monthlySavings = totals.currentMonthly - totals.optimizedMonthly;
  const band: SavingsBand = monthlySavings > 1000 ? 'meterline' : monthlySavings < 50 ? 'efficient' : 'standard';

  return {
    createdAt: now.toISOString(),
    lines: reportLines,
    totals: {
      currentMonthly: totals.currentMonthly,
      optimizedMonthly: totals.optimizedMonthly,
      monthlySavings,
      annualSavings: monthlySavings * 12,
      levers: totals.levers,
    },
    band,
    assumptions: {
      routingEasyShare: ROUTING_EASY_SHARE,
      committedDiscount: COMMITTED_DISCOUNT,
      cacheWritesPerMonth: CACHE_WRITES_PER_MONTH,
      leverOrder: LEVER_ORDER,
    },
  };
}
