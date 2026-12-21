# Architecture

## System diagram

```mermaid
flowchart LR
  U[Visitor] -->|plain-English text| W[React web app]
  U -->|manual form| W
  W -->|POST /api/intake| API[Express API]
  API -->|rate limit, length cap, daily cap| G{Intake allowed?}
  G -->|yes| LLM[Groq intake model<br/>JSON output]
  LLM -->|raw JSON| Z[Zod schema validation]
  Z -->|valid| W
  Z -->|invalid or error| W2[Show message, use manual form]
  G -->|no| W2
  W -->|POST /api/reports| API
  API --> E[Cost engine<br/>pure TypeScript, no LLM]
  E --> CAT[(Price catalog<br/>from official pages)]
  E --> CODE[Share code in the URL<br/>no database]
  W -->|GET /api/reports/:id| API
  W -->|POST /api/leads| API
  API --> R[Resend email]
  Crawler[Link preview crawler] -->|GET /r/:id| API
  API -->|HTML with OG tags| Crawler
  Crawler -->|GET /og/:id.png| API
```

## Data flow: plain English to final report

1. **Input.** The visitor types a description, or fills in the form directly. Form state is kept in `localStorage`, so
   reloads do not lose it.
2. **Intake.** `POST /api/intake` checks the IP rate limit, the length (10 to 2,000 characters), and the daily cap. It
   then calls the intake model with a fixed system prompt (PROMPTS.md). The model returns JSON, which is validated
   against the Zod schema. Each model id must exist in the catalog.
3. **Review.** The client replaces the lines with the extracted values and marks guessed fields as AI-inferred. The user
   edits and confirms. Only confirmed values go further.
4. **Validation.** `POST /api/reports` validates the workload again with the same schema, so the client cannot skip
   checks.
5. **Engine.** `buildReport` runs the deterministic engine. For each line it computes the segments (routing and
   downgrade), then applies caching, batch, and committed capacity, recording the spend after each stage.
6. **Share code.** The workload is compressed and base64url-encoded into the share link. Labels and the inferred flags
   are left out, so the link reveals no names. Nothing is stored. The report is rebuilt from the code on each request.
7. **Share.** `/r/:id` serves the app. For crawlers, the server injects OG and Twitter tags pointing to `/og/:id.png`,
   which renders the savings figure as a PNG (resvg).
8. **Lead.** After the report is shown, the visitor may save an email with optional company, role, and spend band.
   The lead is not stored. A Resend message with the link is sent if configured, and the spend band is logged.

## Why this stack

- **Express plus React (built with Vite).** React is on the brief's allowed list. Vite is the build tool, not a framework
  choice in the brief. Express gives an explicit API and serves the built app, so one process runs in production with no
  separate hosting for the API. Trade-off: no built-in server rendering, so OG tags are injected by the server.
- **TypeScript throughout, with one shared module.** `src/shared` holds the catalog, schema, and engine. The client and
  server import the same types and the same engine, so the number shown is always the number computed.
- **Zod.** One schema for form state, the API boundary, and LLM output. The intake path cannot write invalid data.
- **No database.** The share code keeps the service stateless, so it runs on a free host with no disk. There is no
  database to set up, back up, or migrate.
- **Plain CSS bar chart for levers.** No charting library. Recharts was replaced because it made the report page slow on mobile (Lighthouse performance 75 to 82). The bar values are also shown as text for screen readers.
- **resvg for OG images.** Renders SVG to PNG on the server. The image contains no user text, so it cannot be used to
  inject content.

## Keeping LLM cost and latency bounded

| Control | Setting | Effect |
|---|---|---|
| Input length | 2,000 characters | About 500 input tokens per intake call |
| Output limit | `max_tokens: 700` | Caps output tokens per call |
| Timeout | 8 seconds | Slow calls fall back to the manual form |
| Daily call cap | `INTAKE_DAILY_CAP`, default 300 | Hard limit on calls per UTC day |
| Per-IP limit | 10 per minute | Stops a single client from burning the cap |
| Temperature | 0 | Repeatable extraction |

**Dollar bound.** Worst case per day is 300 calls times about 1,200 tokens (input plus output), which is 360,000 tokens.
To keep spend under $5 a day, the intake model's combined price must stay under $5 / 360,000 tokens, or about $13.89
per million tokens. This must be checked against the verified Groq price before launch, because the Groq price is not
in the catalog yet. A lower cap or a cheaper model widens the margin.

## Engine decisions

- **Lever order:** routing, downgrade, caching, batch, committed. Routing acts first because it decides which requests
  reach a cheaper model. Downgrade acts on the remaining traffic. Caching and batch are then computed on the final models,
  so caching is never credited to a model that was replaced. Committed capacity comes last because it is a flat
  discount on the final list spend.
- **Never upgrade.** A model is only replaced by a cheaper one, so savings cannot be negative. This is checked across
  every model, task, and quality combination in the tests.
- **Caching uses the cheaper of cached and uncached.** Cache writes are charged at one per 5-minute window, the worst case
  for a hot prefix, so a small prefix cannot make caching a net cost.
- **Routing easy share is fixed at 30%.** It is a stated assumption, not a measurement. The report shows it.

## What I would change for 10,000 reports a day

- **Storage:** Add Postgres (Neon or Supabase) only when you need lead records or analytics. Keep leads in their own table, and index
  `reports.created_at` for analytics.
- **Rate limits:** Replace the in-memory map with Redis (Upstash `@upstash/ratelimit`), so limits hold across instances.
- **Compute:** Keep the engine pure and cache the catalog-driven results by workload hash. Two identical workloads should
  return the same report, so caching by code is cheap.
- **Intake:** Add a response cache keyed on normalised text, and move the cap from a call count to a token budget
  tracked in Redis with alerts at 50%, 80%, and 100%.
- **Reports and OG images:** Pre-render OG images to object storage (S3 or R2) on first view, so crawlers do not wait on
  rendering.
- **Email:** Move sends to a queue with retries. Keep the send path idempotent per report and address.
- **Catalog:** Move prices from `catalog.ts` to a versioned table with the source URL and checked date, updated by a
  scheduled job that flags changes for review rather than applying them silently.
