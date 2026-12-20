# Pricing sources

All prices are USD per 1M tokens, standard paid tier, text only, as shown on each official page. The
catalog is `src/shared/catalog.ts`. Each entry there carries the same URL and check date.

Checked: **2026-12-20**, using the pages below, read through WebFetch from this build environment.

| Provider | Official page | Models in catalog |
|---|---|---|
| OpenAI | https://developers.openai.com/api/docs/pricing | gpt-5.5, gpt-5.4-mini, gpt-5.4-nano |
| Anthropic | https://platform.claude.com/docs/about-claude/pricing | claude-opus-5-5, claude-sonnet-5-5, claude-haiku-5-5 |
| Google | https://ai.google.dev/gemini-api/docs/pricing | gemini-3.1-pro-preview, gemini-3.5-flash, gemini-3.1-flash-lite |
| Mistral | https://docs.mistral.ai/inference/pricing | mistral-large-4, mistral-small-4, ministral-3-3b |
| DeepSeek | https://api-docs.deepseek.com/quick_start/pricing | deepseek-v4-pro, deepseek-flash |

## Per-model prices (input / output, cache read, batch)

| Model id | Input | Output | Cache read | Cache write (5 min) | Batch in / out |
|---|---|---|---|---|---|
| gpt-5.5 | 5.00 | 30.00 | 0.50 | n/a | not verified |
| gpt-5.4-mini | 0.75 | 4.50 | 0.075 | n/a | not verified |
| gpt-5.4-nano | 0.20 | 1.25 | 0.02 | n/a | not verified |
| claude-opus-5-5 | 4.00 | 20.00 | 0.20 | 5.00 | 2.00 / 10.00 |
| claude-sonnet-5-5 | 2.00 | 10.00 | 0.10 | 2.50 | 1.00 / 5.00 |
| claude-haiku-5-5 | 0.10 | 0.50 | 0.01 | 0.125 | 0.05 / 0.25 |
| gemini-3.1-pro-preview | 2.00 | 12.00 | 0.20 | n/a | 1.00 / 6.00 |
| gemini-3.5-flash | 1.50 | 9.00 | 0.15 | n/a | 0.75 / 4.50 |
| gemini-3.1-flash-lite | 0.25 | 1.50 | 0.025 | n/a | 0.125 / 0.75 |
| mistral-large-4 | 0.70 | 2.10 | not listed | n/a | not listed |
| mistral-small-4 | 0.15 | 0.60 | not listed | n/a | not listed |
| ministral-3-3b | 0.10 | 0.10 | not listed | n/a | not listed |
| deepseek-v4-pro | 0.66 | 1.98 | 0.022 | n/a | not listed |
| deepseek-flash | 0.15 | 0.60 | 0.003 | n/a | not listed |

## Caveats and open items

- **Open-weight provider (Groq, Llama) is missing.** The brief requires one open-weight model served by a hosted provider.
  Groq's pricing pages did not load from this environment, and the homepage has no price table. **Action:** add the
  Llama model prices from Groq's official pricing page, then add a row here with the URL and date.
- **Model ids for Mistral** are the display names from the pricing page. **Action:** confirm each API model id in
  Mistral's model list before submission.
- **OpenAI and Mistral batch rates** are not verified. Batch savings are not modeled for those models.
- **Gemini context-cache storage fee** is not modeled. It is charged per hour, separately from tokens.
- **Anthropic Haiku above 100K-token prompts** is priced higher. This is not modeled, so long-prompt Haiku lines are
  slightly understated.
- **DeepSeek** prices are off-peak. Peak hours (01:00–04:00 and 06:00–10:00 UTC on weekdays) cost about double. Reports
  using these models may overstate savings for traffic at peak.
- **Regional surcharges** (Mistral adds 10% for regional inference) are not modeled.
- **Price changes:** every price here is a snapshot. Re-check the official pages before submission and update the
  dates.
