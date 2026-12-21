import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Workload, type WorkloadLine } from '../../shared/schema';
import { postJson } from '../api';
import { LineEditor } from '../components/LineEditor';

const DRAFT_KEY = 'tokentrim.draft.v1';
const MAX_LINES = 10;

type IntakeResponse =
  | { ok: true; lines: Omit<WorkloadLine, 'id'>[] }
  | { ok: false; reason: string };

function newLine(seed: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id: `l${Math.random().toString(36).slice(2, 9)}`,
    label: '',
    modelId: 'gpt-5.5',
    requestsPerMonth: 40000,
    inputTokens: 1200,
    outputTokens: 300,
    task: 'chat',
    quality: 'good_enough',
    cachedPrefixShare: 0.5,
    batchableShare: 0,
    inferred: [],
    ...seed,
  };
}

// Form state survives reloads. A corrupt or outdated draft is ignored.
function loadDraft(): WorkloadLine[] {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return [newLine()];
    const parsed = Workload.safeParse({ lines: JSON.parse(raw) });
    return parsed.success ? parsed.data.lines : [newLine()];
  } catch {
    return [newLine()];
  }
}

export function Home() {
  const navigate = useNavigate();
  const [lines, setLines] = useState<WorkloadLine[]>(loadDraft);
  const [text, setText] = useState('');
  const [intakeMsg, setIntakeMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(lines));
    } catch {
      // Storage can be full or blocked. The form still works without it.
    }
  }, [lines]);

  function updateLine(index: number, next: WorkloadLine) {
    setLines((prev) => prev.map((l, i) => (i === index ? next : l)));
  }

  async function runIntake() {
    setBusy(true);
    setIntakeMsg(null);
    try {
      const { data } = await postJson<IntakeResponse>('/api/intake', { text });
      if (data.ok) {
        setLines(data.lines.map((l) => newLine(l)));
        setIntakeMsg({
          kind: 'ok',
          text: `Extracted ${data.lines.length} line${data.lines.length === 1 ? '' : 's'}. Review the values below. AI-inferred fields are marked.`,
        });
      } else {
        setIntakeMsg({ kind: 'error', text: `${data.reason} Use the manual form below instead.` });
      }
    } catch {
      setIntakeMsg({ kind: 'error', text: 'Could not reach the server. Use the manual form below instead.' });
    } finally {
      setBusy(false);
    }
  }

  async function createReport() {
    setFormError(null);
    const parsed = Workload.safeParse({ lines });
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      setFormError(`${issue.path.join(' › ') || 'Form'}: ${issue.message}`);
      return;
    }
    setBusy(true);
    try {
      const { status, data } = await postJson<{ id: string } | { error: string }>('/api/reports', parsed.data);
      if (status === 201 && 'id' in data) {
        navigate(`/r/${data.id}`);
      } else {
        setFormError('error' in data ? data.error : 'Could not create the report.');
      }
    } catch {
      setFormError('Could not reach the server. Your inputs are saved, so try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-10">
      <section className="space-y-3">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">See what your LLM bill could save</h1>
        <p className="max-w-2xl text-slate-600">
          Describe your workload in plain English, or fill in the form. We show your current spend, cheaper models that
          meet your quality bar, and pricing levers you may be missing. Nothing is stored on our servers. Your share link holds the numbers.
        </p>
      </section>

      <section aria-labelledby="intake-heading" className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 id="intake-heading" className="text-lg font-semibold">
          Describe your workload
        </h2>
        <label htmlFor="intake-text" className="sr-only">
          Workload description
        </label>
        <textarea
          id="intake-text"
          rows={4}
          maxLength={2000}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder='e.g. "Support bot on GPT-5.5, about 40k chats a month, long system prompt, plus a nightly job that tags 200k tickets with Haiku."'
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
        />
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={runIntake}
            disabled={busy || text.trim().length < 10}
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Extract fields
          </button>
          <span className="text-xs text-slate-500">Your text is sent to an AI model to extract fields. Costs are calculated by code, not AI.</span>
        </div>
        {intakeMsg && (
          <p role="status" className={intakeMsg.kind === 'ok' ? 'text-sm text-emerald-700' : 'text-sm text-amber-800'}>
            {intakeMsg.text}
          </p>
        )}
      </section>

      <section aria-labelledby="lines-heading" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 id="lines-heading" className="text-lg font-semibold">
            Your workload
          </h2>
          <button
            type="button"
            onClick={() => setLines((prev) => [...prev, newLine({ label: '' })])}
            disabled={lines.length >= MAX_LINES}
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium hover:bg-slate-100 disabled:opacity-50"
          >
            Add a line
          </button>
        </div>

        {lines.map((line, i) => (
          <LineEditor
            key={line.id}
            index={i}
            line={line}
            onChange={(next) => updateLine(i, next)}
            onRemove={() => setLines((prev) => prev.filter((l) => l.id !== line.id))}
          />
        ))}

        {formError && (
          <p role="alert" className="text-sm font-medium text-red-700">
            {formError}
          </p>
        )}

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={createReport}
            disabled={busy}
            className="rounded-md bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-600 disabled:opacity-50"
          >
            See my savings
          </button>
          <button
            type="button"
            onClick={() => setLines([newLine()])}
            className="rounded-md px-3 py-2.5 text-sm text-slate-600 underline underline-offset-2 hover:text-slate-900"
          >
            Start over
          </button>
        </div>
      </section>
    </div>
  );
}
