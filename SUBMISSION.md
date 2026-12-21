# Submission checklist

Status as of 2026-12-20. Items marked **You** need your own accounts, judgment, or real people. I cannot do them.

## Code and engineering files

| Item | Status | Owner |
|---|---|---|
| Public GitHub repo with all root files | Local git repo exists (1 commit). Repo not created. GitHub token in this environment is invalid. | You |
| Live deployed URL (Render free tier, Docker) | Not deployed. The app is stateless, so no database is needed. Dockerfile is tested. | You (free Render account, no card needed) |
| README.md: summary, 3+ screenshots, demo video, quick start, env vars, 5 Decisions | Written. Screenshots and video missing. | Screenshots: partly done locally. Video: You |
| ARCHITECTURE.md: Mermaid diagram, data flow, stack, bounds, 10k/day | Written | Done |
| BUILD_LOG.md: one entry per day, 6 entries | Day 1 written. Hours field blank. Days 2–6 empty. | You (write each day as it happens) |
| RETRO.md: 5 answers, 150–400 words each, self-rating | Skeleton with prompts only | You |
| TESTS.md: list every test, how to run | Written, 20 tests | Done |
| .github/workflows/ci.yml, green on latest commit | Workflow written. Not run on GitHub. | You (after push) |
| PRICING_SOURCES.md: every price, URL, date | Written. Groq open-weight price missing. Some batch rates unverified. | You (Groq price) |
| MODEL_TIERS.md: tiers per task, source per placement | Five placements sourced. Nine judgment calls, no source. | You (sources for 9 models) |
| PROMPTS.md: prompts, schema, rationale, what didn't work | Prompt and schema written. "What didn't work" section is blank. | You |

## Entrepreneurial files

| Item | Status | Owner |
|---|---|---|
| GTM.md, 300–700 words | Draft, marked as hypotheses | You (validate) |
| UNIT_ECONOMICS.md, 300–700 words | Draft with labelled assumptions | You (validate) |
| CUSTOMER_CONVERSATIONS.md: 3 real conversations | **0 of 3. Not done.** Template only. | **You.** Invented interviews are an instant rejection. |
| LANDING_COPY.md | Written. Social proof is labelled MOCKED. | You (replace mocks only with real quotes) |
| METRICS.md, 200–500 words | Written | Done |

## Product and performance checks

| Item | Status |
|---|---|
| Six MVP features | Built: workload input, plain-English intake with fallback, cost engine, results page, lead capture and storage, shareable URL with OG image |
| Lighthouse on deployed URL: Performance ≥85, A11y ≥90, Best Practices ≥90 | Local production build: home 96/100/100, report 95/100/100. **Deployed URL not yet tested.** |
| Abuse protection and documented spend cap | Built and documented in README |
| No secrets in repo or client | Checked: env vars only; `.env` ignored |

## Form

| Item | Status |
|---|---|
| Google Form response with repo URL, live URL, and any other required items | Not submitted. Needs items above. |
| Submit at least an hour before 11:59 PM IST deadline | Your call |
