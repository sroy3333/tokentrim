# Build log

One entry per day of the 6-day window. Each entry is written on the day it covers. Do not backfill.

## Day 1 — 2026-12-20
**Hours worked:** [fill in your actual hours]
**Shipped today:** Project scaffold (Express API, Vite React client, shared TypeScript engine). Cost engine with lever
ordering, tested for no double-counting and for never upgrading. Price catalog for five providers, from official pricing
pages, checked today. Intake path (Groq, Zod-validated, fallback to the manual form). Report page, shareable OG card,
lead capture, rate limits, daily intake cap, and a production build. 20 tests passing, lint and typecheck clean.
**Learned:** The brief's "don't double-count" requirement is easy to state and easy to break. Computing each lever on the
spend left after the previous one, and computing caching on the final models, made the invariant true by construction.
Tests check it. WebFetch needs a web search result before a URL can be fetched, so pricing pages had to be found first.
**Stuck on:** Groq's open-weight prices could not be loaded from the official page. The Groq model is not in the catalog
yet. Quality tiers are judgment calls without benchmark links, and the first run gave a 98% saving that I moved back to
tier 1 for one model. Not yet deployed. Added benchmark-backed tiers, a CSS chart replacing Recharts (mobile performance was failing), a Dockerfile and fly.toml, and local Lighthouse runs.
**Tomorrow:** Add a sourced Groq model price. Add benchmark links to MODEL_TIERS.md. Run a real intake call. Deploy to
Fly.io with a volume. Run Lighthouse on the deployed URL. Write the customer-conversation notes from real calls.

## Day 2
**Hours worked:**
**Shipped today:**
**Learned:**
**Stuck on:**
**Tomorrow:**

## Day 3
**Hours worked:**
**Shipped today:**
**Learned:**
**Stuck on:**
**Tomorrow:**

## Day 4
**Hours worked:**
**Shipped today:**
**Learned:**
**Stuck on:**
**Tomorrow:**

## Day 5
**Hours worked:**
**Shipped today:**
**Learned:**
**Stuck on:**
**Tomorrow:**

## Day 6
**Hours worked:**
**Shipped today:**
**Learned:**
**Stuck on:**
**Tomorrow:**
