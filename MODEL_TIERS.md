# Model quality tiers

## How tiers work

Each model has one capability tier: 1 (small), 2 (mid), or 3 (frontier). A task type and quality requirement set the
minimum tier a model needs. A model is eligible for a line only if its tier meets that minimum.

Minimum tier by task and requirement (`MIN_TIER` in `src/shared/engine.ts`):

| Task | Must stay frontier | Good enough is fine | Cheapest that works |
|---|---|---|---|
| Chat | 3 | 2 | 1 |
| Classification / extraction | 3 | 1 | 1 |
| Summarisation | 3 | 2 | 1 |
| Code generation | 3 | 2 | 2 |
| RAG / Q&A | 3 | 2 | 2 |
| Agentic / multi-step | 3 | 3 | 2 |

**Simplification.** The brief asks for tiers per task type. This build uses one tier per model, and the task sets the
minimum. A model that is strong at code but weak at chat is not represented. Per-task tiers would need a benchmark per
model and task, which this build does not have.

## Evidence rule for benchmarked models

Where an independent score exists, the tier is derived from it (`tierFromIndex` in `src/shared/catalog.ts`):

- Artificial Analysis Intelligence Index 50 or above: tier 3.
- 30 to 49: tier 2.
- Below 30: tier 1.

The thresholds are my choice, not the benchmark's. A unit test checks that every benchmarked model has the tier its
score implies.

Source: https://artificialanalysis.ai/en/leaderboards/models (page marked "Updated", no date shown; checked 2026-12-20).
The page uses reasoning-effort variants (Max, High). API defaults may score lower, so these are upper bounds.

## Placements

| Model | Tier | Basis | Score (variant) |
|---|---|---|---|
| claude-opus-5-5 | 3 | Benchmark | 55 (Max) |
| claude-sonnet-5-5 | 3 | Benchmark | 52 (Max) |
| deepseek-flash (DeepSeek V4.1 Flash) | 2 | Benchmark | 38 (Max) |
| claude-haiku-5-5 | 2 | Benchmark | 34 (Max) |
| mistral-large-4 | 1 | Benchmark | 24 (High) |
| gpt-5.5 | 3 | **Judgment.** Not listed on the leaderboard at check time. | n/a |
| gemini-3.1-pro-preview | 3 | **Judgment.** Not listed. | n/a |
| deepseek-v4-pro | 3 | **Judgment.** Listed, but no score shown in the checked page. | n/a |
| gpt-5.4-mini | 2 | **Judgment.** Not listed. | n/a |
| gemini-3.5-flash | 2 | **Judgment.** Only Flash-Lite appears, with no score. | n/a |
| gpt-5.4-nano | 1 | **Judgment.** Not listed. | n/a |
| gemini-3.1-flash-lite | 1 | **Judgment.** Not listed. | n/a |
| mistral-small-4 | 1 | **Judgment.** Listed, no score shown. Kept at tier 1 to stay conservative. | n/a |
| ministral-3-3b | 1 | **Judgment.** Listed, no score shown. | n/a |

## What the evidence changed

- **Mistral Large 4** is the flagship on Mistral's pricing page, but it scores 24. It is now tier 1, which is lower than
  I first assumed. Its role label still says "flagship", so the catalog has a mismatch to fix in the UI.
- **Claude Sonnet 5.5** scores 52, close to Opus at 55. It is now tier 3, so it counts as frontier, which I had not
  assumed.
- **Claude Haiku 5.5** scores 34, so it is tier 2, not tier 1 as I first placed it. Haiku can now be recommended for
  "good enough" tasks.

## Remaining weak points

- **Most frontier and small placements are judgment.** Nine of fourteen models have no score on the checked page. A
  reviewer will flag these. The fix is to find each model's score on a source that lists it, then apply the rule.
- **GPT-5.5 is the main gap.** It is the most common model in practice, and I could not find its score.
- **Savings are still large.** A GPT-5.5 line with a good-enough chat requirement now maps to Haiku 5.5 and saves about
  97%. The arithmetic is correct. The high figure reflects the quality bar, which is why the report shows a warning when
  savings pass 90%.
- **Gemini Flash-Lite and Flash scores** are not on the checked page, so those rows remain judgment calls.
