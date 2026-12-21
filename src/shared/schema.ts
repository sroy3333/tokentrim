import { z } from 'zod';
import { isKnownModel } from './catalog';

export const TASK_TYPES = [
  'chat',
  'classification_extraction',
  'summarisation',
  'code_generation',
  'rag_qa',
  'agentic',
] as const;

export const QUALITY_LEVELS = ['frontier', 'good_enough', 'cheapest'] as const;

export const SPEND_BANDS = ['under_100', '100_1000', '1000_10000', 'over_10000'] as const;

export const TaskType = z.enum(TASK_TYPES);
export const Quality = z.enum(QUALITY_LEVELS);
export type TaskType = z.infer<typeof TaskType>;
export type Quality = z.infer<typeof Quality>;

export const WorkloadLine = z.object({
  id: z.string().min(1).max(40),
  label: z.string().max(80).default(''),
  modelId: z.string().refine(isKnownModel, 'Unknown model'),
  requestsPerMonth: z.number().int().min(0).max(1_000_000_000),
  inputTokens: z.number().int().min(1).max(200_000),
  outputTokens: z.number().int().min(0).max(200_000),
  task: TaskType,
  quality: Quality,
  cachedPrefixShare: z.number().min(0).max(1),
  batchableShare: z.number().min(0).max(1),
  inferred: z.array(z.string()).max(20).default([]),
});
export type WorkloadLine = z.infer<typeof WorkloadLine>;

export const Workload = z.object({
  lines: z.array(WorkloadLine).min(1).max(10),
});
export type Workload = z.infer<typeof Workload>;

export const LeadInput = z.object({
  reportId: z.string().min(4).max(6000),
  email: z.string().email().max(200),
  company: z.string().max(120).optional().default(''),
  role: z.string().max(120).optional().default(''),
  spendBand: z.enum(SPEND_BANDS),
});
export type LeadInput = z.infer<typeof LeadInput>;
