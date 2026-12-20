import { useState, type FormEvent } from 'react';
import { SPEND_BANDS } from '../../shared/schema';
import type { SavingsBand } from '../../shared/engine';
import { postJson } from '../api';

const BAND_LABEL: Record<(typeof SPEND_BANDS)[number], string> = {
  under_100: 'Under $100 / month',
  '100_1000': '$100 to $1,000 / month',
  '1000_10000': '$1,000 to $10,000 / month',
  over_10000: 'Over $10,000 / month',
};

interface Props {
  reportId: string;
  band: SavingsBand;
}

export function LeadForm({ reportId, band }: Props) {
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [spendBand, setSpendBand] = useState<(typeof SPEND_BANDS)[number]>('100_1000');
  const [status, setStatus] = useState<{ kind: 'idle' } | { kind: 'saving' } | { kind: 'done'; emailSent: boolean } | { kind: 'error'; text: string }>({ kind: 'idle' });

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus({ kind: 'saving' });
    try {
      const { status: code, data } = await postJson<{ ok: boolean; emailSent?: boolean; error?: string }>('/api/leads', {
        reportId,
        email,
        company,
        role,
        spendBand,
      });
      if (code === 200 && data.ok) {
        setStatus({ kind: 'done', emailSent: Boolean(data.emailSent) });
      } else {
        setStatus({ kind: 'error', text: data.error ?? 'Could not save. Try again.' });
      }
    } catch {
      setStatus({ kind: 'error', text: 'Could not reach the server. Try again.' });
    }
  }

  const heading =
    band === 'efficient' ? 'Tell me when prices drop for my stack' : 'Save this report by email';
  const buttonText = band === 'efficient' ? 'Notify me' : 'Save my report';

  if (status.kind === 'done') {
    return (
      <section aria-labelledby="lead-heading" className="rounded-xl border border-emerald-300 bg-emerald-50 p-5">
        <h2 id="lead-heading" className="text-lg font-semibold text-emerald-900">Saved</h2>
        <p role="status" className="mt-1 text-sm text-emerald-900">
          {status.emailSent
            ? 'Check your inbox for the report link.'
            : 'Saved. Email delivery is not set up on this server, so you will not receive a message yet.'}
        </p>
      </section>
    );
  }

  const inputClass =
    'mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none';

  return (
    <section aria-labelledby="lead-heading" className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 id="lead-heading" className="text-lg font-semibold">{heading}</h2>
      <p className="mt-1 text-sm text-slate-600">
        Optional details help us tailor follow-ups. We store your email with this report and send you a link. We do not
        publish your email or company name.
      </p>
      <form onSubmit={onSubmit} className="mt-4 grid gap-4 sm:grid-cols-2" noValidate={false}>
        <div className="sm:col-span-2">
          <label htmlFor="lead-email" className="text-sm font-medium text-slate-700">Email (required)</label>
          <input id="lead-email" type="email" required autoComplete="email" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label htmlFor="lead-company" className="text-sm font-medium text-slate-700">Company (optional)</label>
          <input id="lead-company" className={inputClass} maxLength={120} value={company} onChange={(e) => setCompany(e.target.value)} />
        </div>
        <div>
          <label htmlFor="lead-role" className="text-sm font-medium text-slate-700">Role (optional)</label>
          <input id="lead-role" className={inputClass} maxLength={120} value={role} onChange={(e) => setRole(e.target.value)} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="lead-band" className="text-sm font-medium text-slate-700">Monthly LLM spend</label>
          <select id="lead-band" className={inputClass} value={spendBand} onChange={(e) => setSpendBand(e.target.value as (typeof SPEND_BANDS)[number])}>
            {SPEND_BANDS.map((b) => (
              <option key={b} value={b}>{BAND_LABEL[b]}</option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={status.kind === 'saving'}
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
          >
            {buttonText}
          </button>
          {status.kind === 'error' && (
            <p role="alert" className="text-sm font-medium text-red-700">{status.text}</p>
          )}
        </div>
      </form>
    </section>
  );
}
