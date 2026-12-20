import { Resvg } from '@resvg/resvg-js';
import type { Report } from '../shared/engine';

const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;

/** SVG source for the 1200x630 share card. Contains no user-entered text. */
export function buildOgSvg(report: Report): string {
  const monthly = usd(report.totals.monthlySavings);
  const annual = usd(report.totals.annualSavings);
  const current = usd(report.totals.currentMonthly);
  const lines = report.lines.length;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#0f172a"/>
  <text x="80" y="120" font-family="sans-serif" font-size="36" fill="#94a3b8">TokenTrim · LLM cost report</text>
  <text x="80" y="300" font-family="sans-serif" font-size="150" font-weight="700" fill="#34d399">${monthly}/mo</text>
  <text x="80" y="380" font-family="sans-serif" font-size="48" fill="#e2e8f0">Estimated savings: ${annual} per year</text>
  <text x="80" y="520" font-family="sans-serif" font-size="32" fill="#94a3b8">${lines} workload line${lines === 1 ? '' : 's'} · current spend ${current}/mo</text>
</svg>`;
}

export function renderOgPng(report: Report): Buffer {
  const png = new Resvg(buildOgSvg(report), { fitTo: { mode: 'width', value: 1200 } }).render().asPng();
  return Buffer.from(png);
}
