# TokenTrim

TokenTrim is a free tool that shows engineers and founders what their LLM API bill could save. Describe your workload in
plain English or fill in a short form. You get your current monthly spend, the cheapest models that meet your quality
bar, the caching and batch discounts you're missing, and a shareable report page. It is built for engineers and founders
who pay for LLM APIs and have not had time to compare models.

**Status:** MVP complete and checked locally. Deployment, the Groq price, and customer conversations are still open. See "Honest status" below.

## Screenshots and demo

- [ ] Screenshot 1: intake and workload form (TODO: capture from running app)
- [ ] Screenshot 2: results page with headline numbers (TODO)
- [ ] Screenshot 3: shared report with OG card preview (TODO)
- [ ] Demo video link: TODO

## Quick start

Requires Node.js 22.13 or later (the app uses the built-in `node:sqlite` module).

```bash
npm install
cp .env.example .env        # leave the keys empty to run with AI intake and email turned off
npm run dev                 # API on :3001, web on http://localhost:5173
```

Run the checks:

```bash
npm run lint
npm run typecheck
npm test
```

Production build and start (one process serves the API, the built web app, and OG tags):

```bash
npm run build
npm start                   # http://localhost:3001
```

### Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `PORT` | No (3001) | API port |
| `APP_URL` | Yes in production | Public base URL, used in emails and OG tags |
| `DATABASE_PATH` | No (`./data/tokentrim.db`) | SQLite file. Needs a persistent disk in production. |
| `GROQ_API_KEY` | No | Enables AI intake. Without it, the manual form is used. |
| `GROQ_INTAKE_MODEL` | No | Intake model id. Confirm it on Groq's model list before use. |
| `INTAKE_DAILY_CAP` | No (300) | Maximum intake calls per UTC day, across all visitors |
| `RESEND_API_KEY` | No | Enables report emails. Without it, links are logged. |
| `EMAIL_FROM` | No | Sender address for Resend |

## Deploy

The repo includes a `Dockerfile` and `fly.toml`. Docker has not been run against it yet (the daemon was not available
when it was written), so test `docker build .` first.


The API is an Express server with a SQLite file, so it needs a host that keeps a process running and has a persistent
disk. Vercel's serverless model does not fit this design, so the recommended host is Fly.io with a volume mounted at
`/app/data`. Set `DATABASE_PATH=/app/data/tokentrim.db` and `APP_URL` to your public URL, then `fly deploy`.
Render also works, but its free tier has no persistent disk, so reports would be lost on restart.

## Decisions

1. **Express plus Vite React, not Next.js.** The API is small and the shared-report page only needs server-injected
   meta tags. Express keeps the server explicit and easy to read in an interview. Trade-off: no built-in image
   optimisation or edge rendering.
2. **SQLite via `node:sqlite`, not Postgres.** It needs no hosted service to run, and the storage layer is six
   functions in `src/server/db.ts`. Trade-off: a single writer and a single host. The swap to Postgres is covered in
   ARCHITECTURE.md.
3. **AI only for intake. Cost math is deterministic.** The LLM turns text into fields, and Zod validates the result.
   Every dollar figure comes from `src/shared/engine.ts`, which has no I/O and is fully tested. Trade-off: intake can
   miss things the user did not write down, which is why extracted fields are shown for review and marked as inferred.
4. **Levers applied in a fixed order, with a per-lever breakdown that sums exactly.** Routing, downgrade, caching,
   batch, then committed. Each lever acts on the spend left after the previous one, so savings are not double-counted.
   Trade-off: the order is a choice, and a different order gives different per-lever numbers (the total stays the same).
5. **Spend bounds enforced by call count, not by dollars.** Intake is capped at 300 calls per UTC day, each input is
   limited to 2,000 characters, and each output to 700 tokens. We cannot verify the intake model's price (see
   PRICING_SOURCES.md), so the dollar bound is a calculation that needs that price. Trade-off: a count cap is a blunt
   instrument, but it holds regardless of price changes.

## Abuse protection

- **Rate limits per IP (in memory):** intake 10 per minute; report creation 30 per hour; lead capture 5 per hour.
  Limits reset when the server restarts. Multiple instances need a shared store (see ARCHITECTURE.md).
- **Maximum input length:** 2,000 characters on intake, and a 16 KB request body limit overall.
- **Daily spend cap:** when the intake counter for the UTC day reaches `INTAKE_DAILY_CAP`, intake returns a message and
  the manual form is used. Nothing else is affected.

## Honest status

Built and checked locally: the cost engine and its tests, benchmark-backed quality tiers, intake validation and fallback,
the report page with a large-savings warning, lead capture, the OG share card, abuse limits, the production build, and
Lighthouse on the production build (home: performance 96, accessibility 100, best practices 100; report: performance 95,
accessibility 100, best practices 100). Those Lighthouse numbers come from a local server, not the deployed URL.

Still open before submission:
- **Groq (open-weight) price is not in the catalog.** Official Groq pricing did not load from the build environment, and
  third-party sites are not accepted sources. The brief requires an open-weight provider, so this must be added.
- **Tier evidence is partial.** Five models have Artificial Analysis scores. Nine of fourteen are judgment calls.
  GPT-5.5 has no score on the checked page.
- **Batch rates** for OpenAI and Mistral are not verified, so no batch saving is modeled for them.
- **Deployment** to Fly.io, the Docker build test, and the Lighthouse run on the deployed URL.
- **Screenshots** of the deployed app, the demo video, and the Google Form.
- **Customer conversations** have not happened. CUSTOMER_CONVERSATIONS.md is a template with no invented interviews.
- **Live intake** has been tested with mocked responses only, not a real Groq call.
- **GitHub repo** has not been created or pushed.
