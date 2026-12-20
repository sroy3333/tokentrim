import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { Report as ReportData } from '../../shared/engine';
import { getJson } from '../api';
import { LeadForm } from '../components/LeadForm';
import { Results } from '../components/Results';

type State =
  | { status: 'loading' }
  | { status: 'missing' }
  | { status: 'error' }
  | { status: 'ready'; report: ReportData };

export function Report() {
  const { id = '' } = useParams();
  const [state, setState] = useState<State>({ status: 'loading' });
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setState({ status: 'loading' });
    getJson<ReportData | { error: string }>(`/api/reports/${encodeURIComponent(id)}`)
      .then(({ status, data }) => {
        if (cancelled) return;
        if (status === 404) setState({ status: 'missing' });
        else if (status === 200) setState({ status: 'ready', report: data as ReportData });
        else setState({ status: 'error' });
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'error' });
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  if (state.status === 'loading') {
    return <p className="text-slate-600" role="status">Loading your report…</p>;
  }
  if (state.status === 'missing') {
    return (
      <div className="space-y-3">
        <h1 className="text-2xl font-semibold">Report not found</h1>
        <Link to="/" className="text-emerald-800 underline">Create a new report</Link>
      </div>
    );
  }
  if (state.status === 'error') {
    return (
      <div className="space-y-3">
        <h1 className="text-2xl font-semibold">Something went wrong</h1>
        <p className="text-slate-600">We could not load this report. Try again in a moment.</p>
      </div>
    );
  }

  const { report } = state;
  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">Your LLM savings report</h1>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={copyLink}
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium hover:bg-slate-100"
          >
            {copied ? 'Link copied' : 'Copy share link'}
          </button>
          <Link to="/" className="text-sm text-emerald-800 underline">New report</Link>
        </div>
      </div>

      <Results report={report} />
      <LeadForm reportId={id} band={report.band} />
    </div>
  );
}
