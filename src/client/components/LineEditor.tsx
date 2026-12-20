import { CATALOG, type Provider } from '../../shared/catalog';
import { QUALITY_LEVELS, TASK_TYPES, type WorkloadLine } from '../../shared/schema';

const TASK_LABEL: Record<(typeof TASK_TYPES)[number], string> = {
  chat: 'Chat assistant',
  classification_extraction: 'Classification / extraction',
  summarisation: 'Summarisation',
  code_generation: 'Code generation',
  rag_qa: 'RAG / Q&A',
  agentic: 'Agentic / multi-step',
};

const QUALITY_LABEL: Record<(typeof QUALITY_LEVELS)[number], string> = {
  frontier: 'Must stay frontier',
  good_enough: 'Good enough is fine',
  cheapest: 'Cheapest that works',
};

const PROVIDERS: Provider[] = ['OpenAI', 'Anthropic', 'Google', 'Mistral', 'DeepSeek'];

interface Props {
  index: number;
  line: WorkloadLine;
  onChange: (next: WorkloadLine) => void;
  onRemove: () => void;
}

const inputClass =
  'mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none';

function InferredBadge({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-800">
      AI-inferred
    </span>
  );
}

export function LineEditor({ index, line, onChange, onRemove }: Props) {
  // Editing a field clears its "AI-inferred" mark, because the user has now confirmed it.
  function set<K extends keyof WorkloadLine>(key: K, value: WorkloadLine[K]) {
    onChange({ ...line, [key]: value, inferred: line.inferred.filter((f) => f !== key) });
  }
  const isInferred = (field: string) => line.inferred.includes(field);
  const num = (raw: string) => (raw === '' ? 0 : Number(raw));
  const pct = (share: number) => Math.round(share * 100);
  const idBase = `line-${line.id}`;

  return (
    <fieldset className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <legend className="px-1 text-sm font-semibold text-slate-700">Workload line {index + 1}</legend>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor={`${idBase}-label`} className="text-sm font-medium text-slate-700">
            Name (optional)
          </label>
          <input
            id={`${idBase}-label`}
            className={inputClass}
            value={line.label}
            maxLength={80}
            placeholder="e.g. Support chatbot"
            onChange={(e) => set('label', e.target.value)}
          />
        </div>

        <div>
          <label htmlFor={`${idBase}-model`} className="text-sm font-medium text-slate-700">
            Current model
            <InferredBadge show={isInferred('modelId')} />
          </label>
          <select id={`${idBase}-model`} className={inputClass} value={line.modelId} onChange={(e) => set('modelId', e.target.value)}>
            {PROVIDERS.map((provider) => (
              <optgroup key={provider} label={provider}>
                {CATALOG.filter((m) => m.provider === provider).map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor={`${idBase}-task`} className="text-sm font-medium text-slate-700">
            Task type
            <InferredBadge show={isInferred('task')} />
          </label>
          <select id={`${idBase}-task`} className={inputClass} value={line.task} onChange={(e) => set('task', e.target.value as WorkloadLine['task'])}>
            {TASK_TYPES.map((t) => (
              <option key={t} value={t}>
                {TASK_LABEL[t]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor={`${idBase}-requests`} className="text-sm font-medium text-slate-700">
            Requests per month
            <InferredBadge show={isInferred('requestsPerMonth')} />
          </label>
          <input
            id={`${idBase}-requests`}
            type="number"
            min={0}
            step={1}
            className={inputClass}
            value={line.requestsPerMonth}
            onChange={(e) => set('requestsPerMonth', Math.round(num(e.target.value)))}
          />
        </div>

        <div>
          <label htmlFor={`${idBase}-quality`} className="text-sm font-medium text-slate-700">
            Quality requirement
            <InferredBadge show={isInferred('quality')} />
          </label>
          <select id={`${idBase}-quality`} className={inputClass} value={line.quality} onChange={(e) => set('quality', e.target.value as WorkloadLine['quality'])}>
            {QUALITY_LEVELS.map((q) => (
              <option key={q} value={q}>
                {QUALITY_LABEL[q]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor={`${idBase}-in`} className="text-sm font-medium text-slate-700">
            Input tokens per request
            <InferredBadge show={isInferred('inputTokens')} />
          </label>
          <input
            id={`${idBase}-in`}
            type="number"
            min={1}
            step={1}
            className={inputClass}
            value={line.inputTokens}
            onChange={(e) => set('inputTokens', Math.max(1, Math.round(num(e.target.value))))}
          />
        </div>

        <div>
          <label htmlFor={`${idBase}-out`} className="text-sm font-medium text-slate-700">
            Output tokens per request
            <InferredBadge show={isInferred('outputTokens')} />
          </label>
          <input
            id={`${idBase}-out`}
            type="number"
            min={0}
            step={1}
            className={inputClass}
            value={line.outputTokens}
            onChange={(e) => set('outputTokens', Math.max(0, Math.round(num(e.target.value))))}
          />
        </div>

        <div>
          <label htmlFor={`${idBase}-prefix`} className="text-sm font-medium text-slate-700">
            Repeated prefix (% of input, e.g. system prompt)
            <InferredBadge show={isInferred('cachedPrefixShare')} />
          </label>
          <input
            id={`${idBase}-prefix`}
            type="number"
            min={0}
            max={100}
            step={1}
            className={inputClass}
            value={pct(line.cachedPrefixShare)}
            onChange={(e) => set('cachedPrefixShare', Math.min(1, Math.max(0, num(e.target.value) / 100)))}
          />
        </div>

        <div>
          <label htmlFor={`${idBase}-batch`} className="text-sm font-medium text-slate-700">
            Requests that can wait up to 24h (%)
            <InferredBadge show={isInferred('batchableShare')} />
          </label>
          <input
            id={`${idBase}-batch`}
            type="number"
            min={0}
            max={100}
            step={1}
            className={inputClass}
            value={pct(line.batchableShare)}
            onChange={(e) => set('batchableShare', Math.min(1, Math.max(0, num(e.target.value) / 100)))}
          />
        </div>
      </div>

      <button
        type="button"
        onClick={onRemove}
        className="mt-4 text-sm font-medium text-red-700 underline underline-offset-2 hover:text-red-900"
      >
        Remove this line
      </button>
    </fieldset>
  );
}
