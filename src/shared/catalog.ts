// Model price catalog. Every price here is copied from the provider's official
// pricing page; see PRICING_SOURCES.md for URLs and the check date.
// Units: USD per 1M tokens, standard paid tier, text only.

export type Provider = 'OpenAI' | 'Anthropic' | 'Google' | 'Mistral' | 'DeepSeek';
export type Tier = 1 | 2 | 3;
export type Role = 'flagship' | 'mid' | 'small';

export interface ModelPrice {
  id: string;
  provider: Provider;
  name: string;
  role: Role;
  /** Capability tier, see MODEL_TIERS.md. 3 = frontier. */
  tier: Tier;
  inPerM: number;
  outPerM: number;
  cacheWritePerM?: number;
  cacheReadPerM?: number;
  batchInPerM?: number;
  batchOutPerM?: number;
  sourceUrl: string;
  checked: string;
  note?: string;
  /** Independent benchmark score, when one exists. Its tier is derived with tierFromIndex. */
  benchmark?: { source: string; index: number; variant: string; checked: string };
}

export const BENCHMARK_SOURCE = 'https://artificialanalysis.ai/en/leaderboards/models';
/** Tier thresholds on the Artificial Analysis Intelligence Index. See MODEL_TIERS.md. */
export function tierFromIndex(index: number): Tier {
  if (index >= 50) return 3;
  if (index >= 30) return 2;
  return 1;
}

export const CHECKED = '2026-12-20';

const OPENAI_URL = 'https://developers.openai.com/api/docs/pricing';
const ANTHROPIC_URL = 'https://platform.claude.com/docs/about-claude/pricing';
const GOOGLE_URL = 'https://ai.google.dev/gemini-api/docs/pricing';
const MISTRAL_URL = 'https://docs.mistral.ai/inference/pricing';
const DEEPSEEK_URL = 'https://api-docs.deepseek.com/quick_start/pricing';

export const CATALOG: ModelPrice[] = [
  // OpenAI
  {
    id: 'gpt-5.5', provider: 'OpenAI', name: 'GPT-5.5', role: 'flagship', tier: 3,
    inPerM: 5, outPerM: 30, cacheReadPerM: 0.5,
    sourceUrl: OPENAI_URL, checked: CHECKED,
    note: 'Short-context (<272K) rate. Batch rate not verified, so no batch saving is modeled.',
  },
  {
    id: 'gpt-5.4-mini', provider: 'OpenAI', name: 'GPT-5.4 mini', role: 'mid', tier: 2,
    inPerM: 0.75, outPerM: 4.5, cacheReadPerM: 0.075,
    sourceUrl: OPENAI_URL, checked: CHECKED,
    note: 'Batch rate not verified.',
  },
  {
    id: 'gpt-5.4-nano', provider: 'OpenAI', name: 'GPT-5.4 nano', role: 'small', tier: 1,
    inPerM: 0.2, outPerM: 1.25, cacheReadPerM: 0.02,
    sourceUrl: OPENAI_URL, checked: CHECKED,
    note: 'Batch rate not verified.',
  },

  // Anthropic
  {
    id: 'claude-opus-5-5', provider: 'Anthropic', name: 'Claude Opus 5.5', role: 'flagship', tier: 3,
    inPerM: 4, outPerM: 20, cacheWritePerM: 5, cacheReadPerM: 0.2, batchInPerM: 2, batchOutPerM: 10,
    sourceUrl: ANTHROPIC_URL, checked: CHECKED,
    note: '5-minute cache write price. Batch is 50% off list.',
    benchmark: { source: BENCHMARK_SOURCE, index: 55, variant: 'Max', checked: CHECKED },
  },
  {
    id: 'claude-sonnet-5-5', provider: 'Anthropic', name: 'Claude Sonnet 5.5', role: 'mid', tier: 3,
    inPerM: 2, outPerM: 10, cacheWritePerM: 2.5, cacheReadPerM: 0.1, batchInPerM: 1, batchOutPerM: 5,
    sourceUrl: ANTHROPIC_URL, checked: CHECKED,
    note: '5-minute cache write price. Batch is 50% off list.',
    benchmark: { source: BENCHMARK_SOURCE, index: 52, variant: 'Max', checked: CHECKED },
  },
  {
    id: 'claude-haiku-5-5', provider: 'Anthropic', name: 'Claude Haiku 5.5', role: 'small', tier: 2,
    inPerM: 0.1, outPerM: 0.5, cacheWritePerM: 0.125, cacheReadPerM: 0.01, batchInPerM: 0.05, batchOutPerM: 0.25,
    sourceUrl: ANTHROPIC_URL, checked: CHECKED,
    note: 'Prompts up to 100K tokens. Higher rate above 100K is not modeled.',
    benchmark: { source: BENCHMARK_SOURCE, index: 34, variant: 'Max', checked: CHECKED },
  },

  // Google
  {
    id: 'gemini-3.1-pro-preview', provider: 'Google', name: 'Gemini 3.1 Pro (preview)', role: 'flagship', tier: 3,
    inPerM: 2, outPerM: 12, cacheReadPerM: 0.2, batchInPerM: 1, batchOutPerM: 6,
    sourceUrl: GOOGLE_URL, checked: CHECKED,
    note: 'Prompts up to 200K. Context-cache storage fee not modeled.',
  },
  {
    id: 'gemini-3.5-flash', provider: 'Google', name: 'Gemini 3.5 Flash', role: 'mid', tier: 2,
    inPerM: 1.5, outPerM: 9, cacheReadPerM: 0.15, batchInPerM: 0.75, batchOutPerM: 4.5,
    sourceUrl: GOOGLE_URL, checked: CHECKED,
    note: 'Context-cache storage fee not modeled.',
  },
  {
    id: 'gemini-3.1-flash-lite', provider: 'Google', name: 'Gemini 3.1 Flash-Lite', role: 'small', tier: 1,
    inPerM: 0.25, outPerM: 1.5, cacheReadPerM: 0.025, batchInPerM: 0.125, batchOutPerM: 0.75,
    sourceUrl: GOOGLE_URL, checked: CHECKED,
    note: 'Context-cache storage fee not modeled.',
  },

  // Mistral (display names from the pricing page; confirm API ids before submission).
  // Mistral Large 4 is listed as the flagship on the pricing page, but its benchmark score is tier 1.
  {
    id: 'mistral-large-4', provider: 'Mistral', name: 'Mistral Large 4', role: 'flagship', tier: 1,
    inPerM: 0.7, outPerM: 2.1,
    sourceUrl: MISTRAL_URL, checked: CHECKED,
    note: 'Regional inference adds 10% per the page; not modeled. No cache or batch rates listed.',
    benchmark: { source: BENCHMARK_SOURCE, index: 24, variant: 'High', checked: CHECKED },
  },
  {
    // Tier 1 until a benchmark supports tier 2. See MODEL_TIERS.md.
    id: 'mistral-small-4', provider: 'Mistral', name: 'Mistral Small 4', role: 'mid', tier: 1,
    inPerM: 0.15, outPerM: 0.6,
    sourceUrl: MISTRAL_URL, checked: CHECKED,
    note: 'Regional inference adds 10% per the page; not modeled.',
  },
  {
    id: 'ministral-3-3b', provider: 'Mistral', name: 'Ministral 3 (3B)', role: 'small', tier: 1,
    inPerM: 0.1, outPerM: 0.1,
    sourceUrl: MISTRAL_URL, checked: CHECKED,
    note: 'Regional inference adds 10% per the page; not modeled.',
  },

  // DeepSeek (off-peak prices; peak hours roughly double the list rate)
  {
    id: 'deepseek-v4-pro', provider: 'DeepSeek', name: 'DeepSeek V4 Pro', role: 'flagship', tier: 3,
    inPerM: 0.66, outPerM: 1.98, cacheReadPerM: 0.022,
    sourceUrl: DEEPSEEK_URL, checked: CHECKED,
    note: 'Off-peak cache-miss input price. Peak hours cost about 2x.',
  },
  {
    id: 'deepseek-flash', provider: 'DeepSeek', name: 'DeepSeek V4.1 Flash', role: 'mid', tier: 2,
    inPerM: 0.15, outPerM: 0.6, cacheReadPerM: 0.003,
    sourceUrl: DEEPSEEK_URL, checked: CHECKED,
    note: 'Off-peak price. Peak hours cost about 2x. The page lists no smaller DeepSeek model.',
    benchmark: { source: BENCHMARK_SOURCE, index: 38, variant: 'Max (DeepSeek V4.1 Flash 1214)', checked: CHECKED },
  },
];

export function getCatalogModel(id: string): ModelPrice | undefined {
  return CATALOG.find((m) => m.id === id);
}

export function isKnownModel(id: string): boolean {
  return getCatalogModel(id) !== undefined;
}
