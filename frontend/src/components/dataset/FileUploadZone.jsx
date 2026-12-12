import { useRef, useState } from 'react';
import { FileSpreadsheet, Loader2, UploadCloud } from 'lucide-react';
import { apiClient, extractErrorMessage } from '../../api/client';
import { AlertBanner } from '../common/AlertBanner';

export function FileUploadZone({ onUploadSuccess }) {
  const inputRef = useRef(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [datasetName, setDatasetName] = useState('');

  const handleFile = async (file) => {
    if (!file) return;
    setError('');

    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!['csv', 'xlsx', 'xls'].includes(ext)) {
      setError('Please upload a .csv, .xlsx, or .xls file.');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);
    if (datasetName.trim()) {
      formData.append('name', datasetName.trim());
    }

    setUploading(true);
    try {
      const { data } = await apiClient.post('/datasets/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setDatasetName('');
      if (inputRef.current) inputRef.current.value = '';
      onUploadSuccess(data.dataset);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to upload dataset.'));
    } finally {
      setUploading(false);
    }
  };

  const onDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files?.[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
      <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-white">Upload Dataset</h2>
          <p className="text-xs text-slate-400">
            Supports CSV, XLSX, and XLS (up to 10 MB, 50,000 rows)
          </p>
        </div>
        <input
          type="text"
          value={datasetName}
          onChange={(e) => setDatasetName(e.target.value)}
          placeholder="Optional dataset name..."
          className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none sm:w-56"
        />
      </div>

      {error && (
        <div className="mb-3">
          <AlertBanner type="error" message={error} onDismiss={() => setError('')} />
        </div>
      )}

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={onDrop}
        onClick={() => !uploading && inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition ${
          dragActive
            ? 'border-indigo-400 bg-indigo-500/10'
            : 'border-slate-700 bg-slate-950/50 hover:border-slate-600 hover:bg-slate-950'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".csv,.xlsx,.xls"
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />

        {uploading ? (
          <div className="flex flex-col items-center gap-2 text-indigo-300">
            <Loader2 className="h-8 w-8 animate-spin" />
            <span className="text-sm font-medium">Parsing & profiling dataset...</span>
          </div>
        ) : (
          <>
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-indigo-500/15 text-indigo-400">
              <UploadCloud className="h-6 w-6" />
            </div>
            <p className="text-sm font-medium text-slate-200">
              Drag & drop your file here, or{' '}
              <span className="text-indigo-400 underline">browse</span>
            </p>
            <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
              <FileSpreadsheet className="h-3.5 w-3.5" />
              <span>Automatic column type & anomaly profiling included</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
