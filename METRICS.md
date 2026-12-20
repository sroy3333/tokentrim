# Metrics

## North Star

**Qualified reports:** reports where the visitor saves an email and reports monthly spend of $1,000 or more.

This fits a lead-generation tool that most people use a few times a year. Page views and raw report counts can grow
while the business gets nothing from them. A qualified report shows that someone who can afford Meterline's product saw
a result they valued enough to leave a contact. Daily active users is the wrong measure for a tool that a team uses
when a bill changes, not every day.

## Three input metrics

1. **Report completion rate:** of visitors who start the form, the share who see a report. A low rate points to a
   confusing form or a failing intake path.
2. **Save rate:** of reports shown, the share where the visitor saves an email. This measures whether the result is
   worth a contact.
3. **Share rate:** of reports created, the share that are copied or opened from a shared link. This measures the growth
   loop. The shared card has to carry the value.

## What I would instrument first

The funnel, as events with no personal data in them:
- `intake_started`, `intake_succeeded`, `intake_failed` (with the reason category, not the text)
- `manual_form_used`
- `report_created` (with band: meterline, standard, or efficient)
- `report_viewed`
- `lead_saved` (with spend band)
- `report_link_copied`
- `og_image_fetched` (from the crawler user agent)

Start with the funnel. Without it, the three input metrics are guesses.

## What number would make me change direction

- If fewer than 3% of report viewers save an email after the first 300 reports, the report is not valuable enough to
  trade a contact for. I would change the report, not the pitch.
- If the share rate is under 2% after 300 reports, the growth loop is not working. I would stop investing in the loop
  and focus on direct outreach.
- If fewer than one in ten saved emails has a spend band of $1,000 or more, the audience is wrong. I would change the
  target user, not the product.

These thresholds are my guesses for a first test. Revise them after the first real data.
