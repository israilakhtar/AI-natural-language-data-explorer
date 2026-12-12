import { useEffect, useState } from 'react';
import { Calendar, ChevronDown, ChevronUp, Trash2 } from 'lucide-react';
import { apiClient, extractErrorMessage } from '../api/client';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { AlertBanner } from '../components/common/AlertBanner';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ChartSection } from '../components/analytics/ChartSection';
import { InsightsPanel } from '../components/analytics/InsightsPanel';

export function HistoryPage() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    const loadHistory = async () => {
      setLoading(true);
      try {
        const { data } = await apiClient.get('/analytics/history');
        setHistory(data.history);
        if (data.history.length > 0) {
          setExpandedId(data.history[0]._id);
        }
      } catch (err) {
        setError(extractErrorMessage(err, 'Failed to load analysis history.'));
      } finally {
        setLoading(false);
      }
    };
    loadHistory();
  }, []);

  const handleDelete = async (id) => {
    try {
      await apiClient.delete(`/analytics/history/${id}`);
      setHistory((prev) => prev.filter((item) => item._id !== id));
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to delete history entry.'));
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Analysis History</h1>
          <p className="text-sm text-slate-400">
            Review your past natural-language queries, charts, and AI insights.
          </p>
        </div>

        {error && (
          <AlertBanner type="error" message={error} onDismiss={() => setError('')} />
        )}

        {loading ? (
          <LoadingSpinner label="Loading analysis history..." />
        ) : history.length === 0 ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-10 text-center text-sm text-slate-400">
            No analyses recorded yet. Ask a question in the Analytics Workspace!
          </div>
        ) : (
          <div className="space-y-4">
            {history.map((item) => {
              const isOpen = expandedId === item._id;
              return (
                <div
                  key={item._id}
                  className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? null : item._id)}
                      className="flex flex-1 items-start gap-3 text-left"
                    >
                      <div className="mt-1 text-slate-400">
                        {isOpen ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-white">
                          {item.question}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                          <span className="rounded-md bg-slate-800 px-2 py-0.5 text-slate-300">
                            {item.datasetName}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5" />
                            {new Date(item.createdAt).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(item._id)}
                      className="self-end rounded-lg p-2 text-slate-400 hover:bg-rose-500/10 hover:text-rose-400 sm:self-center"
                      aria-label="Delete history entry"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {isOpen && (
                    <div className="mt-4 space-y-4 border-t border-slate-800 pt-4">
                      <InsightsPanel analysis={item} />
                      <ChartSection analysis={item} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
