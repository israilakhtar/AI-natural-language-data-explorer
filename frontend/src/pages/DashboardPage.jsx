import { useCallback, useEffect, useState } from 'react';
import { Database, Trash2 } from 'lucide-react';
import { apiClient, extractErrorMessage } from '../api/client';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { FileUploadZone } from '../components/dataset/FileUploadZone';
import { DatasetInfoCards } from '../components/dataset/DatasetInfoCards';
import { DatasetPreviewTable } from '../components/dataset/DatasetPreviewTable';
import { QuestionInput } from '../components/analytics/QuestionInput';
import { ChartSection } from '../components/analytics/ChartSection';
import { InsightsPanel } from '../components/analytics/InsightsPanel';
import { AlertBanner } from '../components/common/AlertBanner';
import { LoadingSpinner } from '../components/common/LoadingSpinner';

export function DashboardPage() {
  const [datasets, setDatasets] = useState([]);
  const [selectedDataset, setSelectedDataset] = useState(null);
  const [previewRows, setPreviewRows] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 25, totalRows: 0, totalPages: 1 });
  const [loadingDatasets, setLoadingDatasets] = useState(true);
  const [loadingPreview, setLoadingPreview] = useState(false);

  const [analyzing, setAnalyzing] = useState(false);
  const [currentAnalysis, setCurrentAnalysis] = useState(null);
  const [error, setError] = useState('');

  const loadPreview = useCallback(async (datasetId, page = 1) => {
    setLoadingPreview(true);
    try {
      const { data } = await apiClient.get(`/datasets/${datasetId}/preview`, {
        params: { page, limit: 25 },
      });
      setSelectedDataset(data.dataset);
      setPreviewRows(data.rows);
      setPagination(data.pagination);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load dataset preview.'));
    } finally {
      setLoadingPreview(false);
    }
  }, []);

  const fetchDatasets = useCallback(async () => {
    setLoadingDatasets(true);
    try {
      const { data } = await apiClient.get('/datasets');
      setDatasets(data.datasets);
      if (data.datasets.length > 0) {
        await loadPreview(data.datasets[0]._id, 1);
      } else {
        setSelectedDataset(null);
        setPreviewRows([]);
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load datasets.'));
    } finally {
      setLoadingDatasets(false);
    }
  }, [loadPreview]);

  useEffect(() => {
    fetchDatasets();
  }, [fetchDatasets]);

  const handleUploadSuccess = async (newDataset) => {
    setError('');
    setCurrentAnalysis(null);
    setDatasets((prev) => [newDataset, ...prev]);
    await loadPreview(newDataset._id, 1);
  };

  const handleDeleteDataset = async (id) => {
    setError('');
    try {
      await apiClient.delete(`/datasets/${id}`);
      const remaining = datasets.filter((d) => d._id !== id);
      setDatasets(remaining);
      if (selectedDataset?._id === id) {
        setCurrentAnalysis(null);
        if (remaining.length > 0) {
          await loadPreview(remaining[0]._id, 1);
        } else {
          setSelectedDataset(null);
          setPreviewRows([]);
        }
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to delete dataset.'));
    }
  };

  const handleAskQuestion = async (question) => {
    if (!selectedDataset) return;
    setError('');
    setAnalyzing(true);
    try {
      const { data } = await apiClient.post('/analytics/ask', {
        datasetId: selectedDataset._id,
        question,
      });
      setCurrentAnalysis(data.analysis);
    } catch (err) {
      setError(extractErrorMessage(err, 'AI analysis failed.'));
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Analytics Workspace</h1>
            <p className="text-sm text-slate-400">
              Upload a dataset, inspect its schema, and ask questions in plain English.
            </p>
          </div>

          {datasets.length > 0 && (
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-indigo-400" />
              <select
                value={selectedDataset?._id || ''}
                onChange={(e) => {
                  setCurrentAnalysis(null);
                  loadPreview(e.target.value, 1);
                }}
                aria-label="Select dataset"
                className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
              >
                {datasets.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.name} ({d.rowCount.toLocaleString()} rows)
                  </option>
                ))}
              </select>
              {selectedDataset && (
                <button
                  type="button"
                  onClick={() => handleDeleteDataset(selectedDataset._id)}
                  title="Delete selected dataset"
                  className="rounded-xl border border-slate-700 bg-slate-900 p-2 text-slate-400 hover:border-rose-500/40 hover:text-rose-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          )}
        </div>

        {error && (
          <AlertBanner type="error" message={error} onDismiss={() => setError('')} />
        )}

        <FileUploadZone onUploadSuccess={handleUploadSuccess} />

        {loadingDatasets ? (
          <LoadingSpinner label="Loading your datasets..." />
        ) : selectedDataset ? (
          <>
            <QuestionInput
              dataset={selectedDataset}
              onAsk={handleAskQuestion}
              loading={analyzing}
            />

            {analyzing && (
              <LoadingSpinner label="Generating structured AI plan and computing results..." />
            )}

            {currentAnalysis && !analyzing && (
              <div className="space-y-4">
                <InsightsPanel analysis={currentAnalysis} />
                <ChartSection key={currentAnalysis._id} analysis={currentAnalysis} />
              </div>
            )}

            <DatasetInfoCards dataset={selectedDataset} />

            {loadingPreview ? (
              <LoadingSpinner label="Loading dataset preview..." />
            ) : (
              <DatasetPreviewTable
                dataset={selectedDataset}
                rows={previewRows}
                pagination={pagination}
                onPageChange={(p) => loadPreview(selectedDataset._id, p)}
              />
            )}
          </>
        ) : (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-10 text-center">
            <p className="text-sm text-slate-400">
              No datasets uploaded yet. Drop a CSV or Excel file above to get started.
            </p>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
