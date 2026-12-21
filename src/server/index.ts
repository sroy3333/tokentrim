import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { buildReport, type Report } from '../shared/engine';
import { LeadInput, Workload } from '../shared/schema';
import { decodeWorkload, encodeWorkload } from './code';
import { sendReportEmail } from './email';
import { consumeDailyCount, rateLimit } from './guard';
import { runIntake } from './intake';
import { renderOgPng } from './og';

const PORT = Number(process.env.PORT ?? 3001);
const APP_URL = (process.env.APP_URL ?? `http://localhost:${PORT}`).replace(/\/$/, '');
const INTAKE_DAILY_CAP = Number(process.env.INTAKE_DAILY_CAP ?? 300);
const MAX_INTAKE_CHARS = 2000;

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '16kb' }));

/** Rebuilds a report from the code in its link. Nothing is stored on the server. */
function reportFor(code: string): Report | null {
  const workload = decodeWorkload(code);
  return workload ? buildReport(workload.lines) : null;
}

function escapeAttr(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** Adds Open Graph and Twitter card tags so link previews show the savings figure. */
function injectMeta(shell: string, code: string, report: Report): string {
  const saved = Math.round(report.totals.monthlySavings).toLocaleString('en-US');
  const title = `Save $${saved}/mo on LLM API spend | TokenTrim`;
  const description = `Current spend $${Math.round(report.totals.currentMonthly).toLocaleString('en-US')}/mo, optimized to $${Math.round(report.totals.optimizedMonthly).toLocaleString('en-US')}/mo.`;
  const url = `${APP_URL}/r/${code}`;
  const image = `${APP_URL}/og/${code}.png`;
  const tags = [
    `<meta property="og:title" content="${escapeAttr(title)}" />`,
    `<meta property="og:description" content="${escapeAttr(description)}" />`,
    `<meta property="og:url" content="${escapeAttr(url)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:image" content="${escapeAttr(image)}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeAttr(title)}" />`,
    `<meta name="twitter:description" content="${escapeAttr(description)}" />`,
    `<meta name="twitter:image" content="${escapeAttr(image)}" />`,
  ].join('\n    ');
  return shell
    .replace(/<title>.*?<\/title>/, `<title>${escapeAttr(title)}</title>`)
    .replace('</head>', `    ${tags}\n  </head>`);
}

// AI intake. A failure returns 200 with ok:false so the client can show the manual form.
app.post('/api/intake', async (req, res) => {
  if (!rateLimit(`intake:${req.ip}`, 10, 60_000)) {
    res.status(429).json({ ok: false, reason: 'Too many requests. Try again in a minute.' });
    return;
  }
  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  if (text.length < 10 || text.length > MAX_INTAKE_CHARS) {
    res.status(400).json({ ok: false, reason: `Describe your workload in 10 to ${MAX_INTAKE_CHARS} characters.` });
    return;
  }
  if (!consumeDailyCount('intake', INTAKE_DAILY_CAP)) {
    res.json({ ok: false, reason: 'AI intake is paused for today. Use the manual form below.' });
    return;
  }
  const result = await runIntake(text);
  res.json(result.ok ? { ok: true, lines: result.lines } : { ok: false, reason: result.reason });
});

// The share code holds the engine inputs, so the report is rebuilt from it. Nothing is stored.
app.post('/api/reports', (req, res) => {
  if (!rateLimit(`report:${req.ip}`, 30, 3_600_000)) {
    res.status(429).json({ error: 'Too many reports created. Try again later.' });
    return;
  }
  const parsed = Workload.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Some values are invalid.',
      issues: parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    });
    return;
  }
  const id = encodeWorkload(parsed.data);
  res.status(201).json({ id, report: buildReport(parsed.data.lines) });
});

app.get('/api/reports/:id', (req, res) => {
  const report = reportFor(req.params.id);
  if (!report) {
    res.status(404).json({ error: 'Report not found' });
    return;
  }
  res.set('cache-control', 'public, max-age=300').json(report);
});

// The lead is not stored. Only a confirmation email with the report link is sent, if email is configured.
app.post('/api/leads', async (req, res) => {
  if (!rateLimit(`lead:${req.ip}`, 5, 3_600_000)) {
    res.status(429).json({ ok: false, error: 'Too many sign-ups from this network. Try again later.' });
    return;
  }
  const parsed = LeadInput.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: 'Enter a valid email and choose a spend band.' });
    return;
  }
  if (!reportFor(parsed.data.reportId)) {
    res.status(404).json({ ok: false, error: 'Report not found' });
    return;
  }
  console.info(`[lead] spendBand=${parsed.data.spendBand}`);
  const emailSent = await sendReportEmail(parsed.data.email, `${APP_URL}/r/${parsed.data.reportId}`).catch(() => false);
  res.json({ ok: true, emailSent });
});

app.get('/og/:file', (req, res) => {
  const code = req.params.file.replace(/\.png$/, '');
  const report = reportFor(code);
  if (!report) {
    res.status(404).end();
    return;
  }
  res.type('png').set('cache-control', 'public, max-age=86400').send(renderOgPng(report));
});

// Production: serve the built client, and inject OG tags into /r/:code so link previews show the savings.
const dist = path.resolve('dist');
if (fs.existsSync(path.join(dist, 'index.html'))) {
  const shell = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
  app.use(express.static(dist, { index: false }));
  app.get(/^\/r\/([A-Za-z0-9_-]+)$/, (req, res) => {
    const code = req.params[0];
    const report = reportFor(code);
    res.type('html').send(report ? injectMeta(shell, code, report) : shell);
  });
  app.get(/^\/(?!api\/|og\/).*/, (_req, res) => {
    res.type('html').send(shell);
  });
}

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ error: 'Something went wrong. Please try again.' });
});

// Bind to 0.0.0.0 explicitly, so hosting proxies can reach the server.
app.listen(PORT, '0.0.0.0', () => {
  console.log(`TokenTrim API listening on http://localhost:${PORT}`);
});
