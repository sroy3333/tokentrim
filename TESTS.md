# Automated tests

Run all tests:

```bash
npm test
```

Run one file:

```bash
npx vitest run src/shared/engine.test.ts
npx vitest run src/server/intake.test.ts
```

Tests run in CI on every push to `main` (`.github/workflows/ci.yml`).

## Cost engine: `src/shared/engine.test.ts` (11 tests)

| Test | What it covers |
|---|---|
| matches a hand calculation at list price | `monthlyCost` gives $20 for 1,000 requests of 1,000 input and 500 output tokens on GPT-5.5 |
| does not double-count: caching is computed on the model that survives downgrade | Caching lever equals the saving on the final plan's models; the replaced model's caching saving is excluded |
| levers sum exactly to current minus optimized spend | No double-counting across all five levers |
| committed capacity is exactly 20% of the pre-commit spend | Committed discount is applied last, once |
| frontier lines get no routing or downgrade | Must-stay-frontier lines are never moved |
| never upgrades: optimized spend is at most current spend | Every model, task and quality combination |
| caching never increases cost, even when cache writes are charged | Cached and uncached cost are compared per model |
| routing sends only the assumed easy share to a cheaper model | 30% of requests are routed, the rest stay put |
| report band reflects savings thresholds | Over $1,000/mo shows the Meterline CTA; under $50/mo is marked efficient |
| every model with a benchmark score has the tier its score implies | Tiers follow the Artificial Analysis thresholds in MODEL_TIERS.md |
| routing never sends a line to a model below its own quality bar | Easy traffic keeps the line's quality requirement |

## LLM output validation and fallback: `src/server/intake.test.ts` (10 tests)

| Test | What it covers |
|---|---|
| accepts valid JSON that matches the schema | Happy path for intake output |
| rejects text that is not JSON | Falls back to the manual form |
| rejects a model id that is not in the catalog | Hallucinated model ids are caught |
| rejects negative or out-of-range numbers | Range checks on tokens, requests, and shares |
| rejects an unknown task type | Enum checks |
| returns a fallback reason when no API key is configured | Intake off means the manual form works |
| returns the validated lines when the model answers with valid JSON | Live path, with a mocked model response |
| falls back when the service errors | Non-200 responses |
| falls back when the request times out or cannot connect | Network failures |
| rejects a workload line with an unknown model before any cost is calculated | Workload schema check |

## Share code: `src/server/code.test.ts` (6 tests)

| Test | What it covers |
|---|---|
| round-trips the engine fields | The report is rebuilt identically from the link |
| does not put the line label into the code | Names stay out of the URL |
| rejects characters outside the URL-safe alphabet | Malformed links return not found |
| rejects codes that are not valid compressed JSON | Garbage input is rejected |
| rejects oversized codes before decoding them | Oversized input is rejected before decoding |
| rejects a valid payload that fails the workload schema | Unknown model ids are rejected |

## Not yet covered

- Component tests for the React UI.
- End-to-end browser tests.
- A real call to the intake model. The live path is tested with a mocked response only.
- Load and rate-limit behaviour under concurrent requests.
