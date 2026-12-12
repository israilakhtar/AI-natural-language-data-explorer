import { CheckCircle2, Clock, ShieldCheck, Sparkles } from 'lucide-react';

export function InsightsPanel({ analysis }) {
  if (!analysis) return null;

  return (
    <div className="rounded-2xl border border-indigo-500/25 bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950/30 p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-indigo-400" />
          <h3 className="text-base font-semibold text-white">AI Insights & Summary</h3>
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            {analysis.plan?.operation}
            {analysis.plan?.aggregation ? ` • ${analysis.plan.aggregation}` : ''}
          </span>
          {analysis.executionTimeMs > 0 && (
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {analysis.executionTimeMs} ms
            </span>
          )}
        </div>
      </div>

      <p className="text-sm leading-relaxed text-slate-200">{analysis.explanation}</p>

      {analysis.insights?.length > 0 && (
        <ul className="mt-4 space-y-2 border-t border-slate-800/80 pt-4">
          {analysis.insights.map((insight, idx) => (
            <li key={idx} className="flex items-start gap-2.5 text-xs text-slate-300">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />
              <span>{insight}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
