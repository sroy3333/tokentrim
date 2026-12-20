# Unit economics (draft, assumptions to validate)

Numbers marked **assumption** are not measured. Replace them with real data once you have it.

## What a converted customer is worth

Assumptions:
- **Assumption:** a converted customer commits $8,000 a month of LLM spend to Meterline's capacity. This is the
  midpoint of the $1,000 to $10,000 band that gets the Meterline CTA.
- **Assumption:** Meterline's gross margin on committed capacity is 15%. The customer pays list minus 20%, and
  Meterline's own cost of capacity is not known yet.
- **Assumption:** the average customer stays 12 months.

Math:
- Annual revenue per customer = $8,000 × 12 = $96,000.
- Annual gross profit per customer = $96,000 × 15% = $14,400.

## Customer acquisition cost by channel

Time is counted as cost, at a notional $100 an hour for founder time. These are **assumptions**.

| Channel | Assumed cost per paying customer | Basis |
|---|---|---|
| Show HN, X thread, community answers | About $1,500 | Assumed 15 hours of founder time per paying customer |
| Shared report link (organic) | About $800 | Assumed lower effort once the report loop works |
| Price-change alerts to efficient users | About $300 | Mostly email tooling; low marginal cost |

## Conversion rates needed for profit

Funnel: visit → report created → email saved → call booked → paying customer.

Break-even check: CAC of $1,500 against first-year gross profit of $14,400 per customer. CAC is about 10% of that gross
profit, so the funnel is worth running if it reaches the conversion rates below.

Funnel needed per paying customer (all rates are targets, none measured):
- Calls booked to close one customer, at a 10% close rate: 10 calls.
- Saved emails to book one call, at a 5% call rate for savers with a $1,000+ band: 20 emails, so 200 saved emails per customer.
- Reports to get one saved email, at a 20% save rate: 5 reports, so 1,000 reports per customer.
- Implied spend per call if the full $1,500 CAC goes to calls: $1,500 ÷ 10 = $150.

## What would have to be true for $1M ARR in 18 months

- $1,000,000 ÷ $96,000 per customer is about 10.4, so plan for 11 paying customers.
- Funnel for 11 customers: 110 calls, which needs 2,200 saved emails, which needs 11,000 report views with a saved email rate of 20%.
- Over 18 months, that is about 610 reports a month on average, growing over time.
- This is possible but depends on Meterline's committed-capacity product being real and sellable. The free tool alone
  does not produce $1M ARR.

## What I have not checked

- Whether $8,000 a month is a realistic commitment for the target user. It is a guess, based on the CTA threshold.
- Whether Meterline's gross margin of 15% holds. It depends on how Meterline buys capacity, which is outside this brief.
- Whether 20% of report creators would save an email. Test it.
