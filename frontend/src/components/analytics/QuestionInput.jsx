import { useState } from 'react';
import { Loader2, Send, Sparkles } from 'lucide-react';

const DEFAULT_EXAMPLES = [
  'What are the top 5 categories by sales?',
  'Calculate total revenue by city.',
  'Show monthly sales trends.',
  'Find missing values in the dataset.',
  'Identify unusual values and anomalies.',
];

export function QuestionInput({ dataset, onAsk, loading }) {
  const [question, setQuestion] = useState('');

  const suggestions =
    dataset?.suggestedQuestions?.length > 0
      ? dataset.suggestedQuestions
      : DEFAULT_EXAMPLES;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!question.trim() || loading) return;
    onAsk(question.trim());
  };

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
      <div className="mb-3 flex items-center gap-2">
        <Sparkles className="h-5 w-5 text-indigo-400" />
        <h2 className="text-base font-semibold text-white">
          Ask a Question in Plain English
        </h2>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="e.g., What are the top 5 categories by sales?"
          maxLength={600}
          className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading || !question.trim()}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Analyzing...
            </>
          ) : (
            <>
              <Send className="h-4 w-4" />
              Analyze
            </>
          )}
        </button>
      </form>

      <div className="mt-4">
        <p className="mb-2 text-xs font-medium text-slate-400">
          Suggested questions for this dataset:
        </p>
        <div className="flex flex-wrap gap-2">
          {suggestions.map((item) => (
            <button
              key={item}
              type="button"
              disabled={loading}
              onClick={() => {
                setQuestion(item);
                onAsk(item);
              }}
              className="rounded-full border border-slate-700 bg-slate-950/80 px-3 py-1.5 text-xs text-slate-300 transition hover:border-indigo-500/60 hover:bg-indigo-500/10 hover:text-indigo-200 disabled:opacity-50"
            >
              {item}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
