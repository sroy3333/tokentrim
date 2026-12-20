import { money2 } from '../format';

export interface LeverChartDatum {
  name: string;
  value: number;
}

/**
 * Plain CSS bar chart. Replaces Recharts to keep the report page light.
 * Each bar's value is also written as text, so screen readers get the same numbers.
 */
export default function LeverChart({ data }: { data: LeverChartDatum[] }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <ul className="flex h-full items-end gap-4" aria-label="Monthly savings by lever">
      {data.map((d) => {
        const pct = Math.max(2, Math.round((d.value / max) * 100));
        return (
          <li key={d.name} className="flex h-full flex-1 flex-col justify-end text-center">
            <span className="mb-1 text-xs font-medium text-slate-700">{money2(d.value)}</span>
            <div
              className="mx-auto w-full max-w-16 rounded-t bg-emerald-600"
              style={{ height: `${pct}%` }}
              aria-hidden="true"
            />
            <span className="mt-2 text-xs text-slate-600">{d.name}</span>
          </li>
        );
      })}
    </ul>
  );
}
