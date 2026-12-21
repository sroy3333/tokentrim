import { LEVER_ORDER, type LeverName, type Report } from '../../shared/engine';
import { money, money2 } from '../format';
import LeverChart from './LeverChart';

const SHORT_LEVER: Record<LeverName, string> = {
  routing: 'Routing',
  downgrade: 'Downgrade',
  caching: 'Caching',
  batch: 'Batch',
  committed: 'Committed',
};

function Headline({ label, value, tone }: { label: string; value: string; tone?: 'good' }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-slate-600">{label}</p>
      <p className={`mt-1 text-3xl font-bold tracking-tight ${tone === 'good' ? 'text-emerald-700' : 'text-slate-900'}`}>
        {value}
      </p>
    </div>
  );
}

function BandNotice({ report }: { report: Report }) {
  if (report.band === 'meterline') {
    return (
      <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-5">
        <h2 className="text-lg font-semibold text-emerald-900">This is a large enough workload to capture more of it</h2>
        <p className="mt-1 text-sm text-emerald-900">
          Meterline sells committed-use capacity at a 20% discount on top of the savings above. Book a short call to see
          whether it fits your stack.
        </p>
        <a
          href="mailto:hello@meterline.example?subject=TokenTrim%20report%20call"
          className="mt-3 inline-block rounded-md bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          Book a call with Meterline
        </a>
        <p className="mt-2 text-xs text-emerald-800">Placeholder contact address. Replace before launch.</p>
      </div>
    );
  }
  if (report.band === 'efficient') {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-semibold">Your setup is already efficient</h2>
        <p className="mt-1 text-sm text-slate-700">
          We found less than $50 a month of savings, so we are not inventing any. Leave your email below to be told when
          prices change for your models.
        </p>
      </div>
    );
  }
  return null;
}

export function Results({ report }: { report: Report }) {
  const { totals } = report;
  const leverChart = LEVER_ORDER.map((k) => ({ name: SHORT_LEVER[k], value: Math.max(0, totals.levers[k]) }));

  return (
    <div className="space-y-10">
      <section aria-labelledby="headline" className="space-y-4">
        <h2 id="headline" className="sr-only">Headline numbers</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Headline label="Current monthly spend" value={money(totals.currentMonthly)} />
          <Headline label="Optimized monthly spend" value={money(totals.optimizedMonthly)} />
          <Headline label="Annual savings" value={money(totals.annualSavings)} tone="good" />
        </div>
        <p className="text-sm text-slate-600">
          Monthly savings of {money(totals.monthlySavings)}. Figures use each provider’s published prices, so they can
          drift as prices change.
        </p>
      </section>

      {totals.currentMonthly > 0 && totals.optimizedMonthly < totals.currentMonthly * 0.1 && (
        <div role="note" className="rounded-xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-900">
          <p className="font-semibold">These savings are unusually large.</p>
          <p className="mt-1">
            A reduction above 90% usually means the quality bar you chose is lower than your product needs. Check the
            recommended model on real traffic before switching. Re-run the report with a stricter quality requirement to
            see a more conservative figure.
          </p>
        </div>
      )}

      <BandNotice report={report} />

      <section aria-labelledby="lines" className="space-y-4">
        <h2 id="lines" className="text-xl font-semibold">Per-line breakdown</h2>
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full text-left text-sm">
            <caption className="sr-only">Current cost, recommended change and savings for each workload line</caption>
            <thead className="bg-slate-50 text-slate-700">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">Line</th>
                <th scope="col" className="px-4 py-3 font-semibold">Current model and cost</th>
                <th scope="col" className="px-4 py-3 font-semibold">Recommended change</th>
                <th scope="col" className="px-4 py-3 font-semibold">Optimized cost</th>
                <th scope="col" className="px-4 py-3 font-semibold">Savings</th>
              </tr>
            </thead>
            <tbody>
              {report.lines.map((line) => (
                <tr key={line.position} className="border-t border-slate-200 align-top">
                  <th scope="row" className="px-4 py-3 font-medium">
                    {line.position}
                  </th>
                  <td className="px-4 py-3">
                    {line.currentModel}
                    <div className="text-slate-600">{money2(line.currentMonthly)}/mo</div>
                  </td>
                  <td className="px-4 py-3">
                    {line.recommendation}
                    <div className="mt-1 text-slate-600">{line.reason}</div>
                  </td>
                  <td className="px-4 py-3">{money2(line.optimizedMonthly)}/mo</td>
                  <td className="px-4 py-3 font-semibold text-emerald-700">{money2(line.savingsMonthly)}/mo</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="options" className="space-y-4">
        <h2 id="options" className="text-xl font-semibold">Top options for each line</h2>
        <p className="text-sm text-slate-600">
          Ranked by list price among models that meet each line’s quality requirement. This ignores the pricing levers.
        </p>
        {report.lines.map((line) => (
          <div key={line.position} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="font-semibold">Line {line.position}</h3>
            <ol className="mt-2 divide-y divide-slate-100">
              {line.options.map((opt) => (
                <li key={opt.modelId} className="flex flex-wrap items-baseline justify-between gap-2 py-2 text-sm">
                  <span>
                    <span className="font-medium">{opt.name}</span>{' '}
                    <span className="text-slate-500">({opt.provider}, tier {opt.tier})</span>
                    {opt.isCurrent && <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-xs">current</span>}
                  </span>
                  <span className="text-right">
                    <span className="font-medium">{money2(opt.monthlyListCost)}/mo</span>
                    <span className="block text-xs text-slate-600">{opt.tradeoff}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </section>

      <section aria-labelledby="levers" className="space-y-4">
        <h2 id="levers" className="text-xl font-semibold">Where the savings come from</h2>
        <p className="text-sm text-slate-600">
          Monthly dollars removed by each lever. Levers are applied in this order: routing, downgrade, caching, batch,
          committed. Each one acts on the spend left after the previous one, so nothing is counted twice.
        </p>
        <div className="h-64 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
          <LeverChart data={leverChart} />
        </div>
      </section>

      <section aria-labelledby="assumptions" className="space-y-2 text-sm text-slate-600">
        <h2 id="assumptions" className="font-semibold text-slate-800">Assumptions</h2>
        <ul className="list-inside list-disc space-y-1">
          <li>{Math.round(report.assumptions.routingEasyShare * 100)}% of requests are treated as easy and can be routed to a smaller model.</li>
          <li>Committed capacity is modeled as a flat {Math.round(report.assumptions.committedDiscount * 100)}% off list.</li>
          <li>Cache writes are charged at one per 5-minute window, the worst case for a hot prefix.</li>
          <li>Prices are standard paid-tier list prices from official pricing pages (see PRICING_SOURCES.md).</li>
          <li>
            Quality tiers come from the Artificial Analysis leaderboard where a score exists. The rest are judgment
            calls (see MODEL_TIERS.md). Test any recommended model on your own traffic before switching.
          </li>
        </ul>
      </section>
    </div>
  );
}
