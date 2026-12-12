import { useState } from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';

export function DatasetPreviewTable({ dataset, rows, pagination, onPageChange }) {
  const [searchTerm, setSearchTerm] = useState('');

  if (!dataset || !rows) return null;

  const columns = dataset.columns.map((c) => c.name);
  const filteredRows = searchTerm.trim()
    ? rows.filter((row) =>
        columns.some((col) =>
          String(row[col] ?? '')
            .toLowerCase()
            .includes(searchTerm.toLowerCase())
        )
      )
    : rows;

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-base font-semibold text-white">Dataset Preview</h3>
          <p className="text-xs text-slate-400">
            Showing page {pagination.page} of {Math.max(1, pagination.totalPages)} (
            {pagination.totalRows.toLocaleString()} total rows)
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filter visible rows..."
            className="w-full rounded-xl border border-slate-700 bg-slate-950 py-1.5 pr-3 pl-9 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-800">
        <table className="w-full border-collapse text-left text-xs">
          <thead className="bg-slate-950 text-slate-300">
            <tr>
              <th className="border-b border-slate-800 px-3 py-2.5 font-semibold text-slate-500">
                #
              </th>
              {columns.map((col) => (
                <th
                  key={col}
                  className="whitespace-nowrap border-b border-slate-800 px-3 py-2.5 font-semibold"
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70 bg-slate-900/40">
            {filteredRows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length + 1}
                  className="px-4 py-6 text-center text-slate-400"
                >
                  No matching rows on this page.
                </td>
              </tr>
            ) : (
              filteredRows.map((row, idx) => (
                <tr key={row._rowIndex || idx} className="hover:bg-slate-800/40">
                  <td className="px-3 py-2 text-slate-500">{row._rowIndex}</td>
                  {columns.map((col) => (
                    <td
                      key={col}
                      className="max-w-[220px] truncate whitespace-nowrap px-3 py-2 text-slate-200"
                    >
                      {row[col] === null || row[col] === undefined ? (
                        <span className="italic text-slate-500">null</span>
                      ) : (
                        String(row[col])
                      )}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {pagination.totalPages > 1 && (
        <div className="mt-3 flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={pagination.page <= 1}
            onClick={() => onPageChange(pagination.page - 1)}
            className="flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Prev
          </button>
          <span className="text-xs text-slate-400">
            Page {pagination.page} / {pagination.totalPages}
          </span>
          <button
            type="button"
            disabled={pagination.page >= pagination.totalPages}
            onClick={() => onPageChange(pagination.page + 1)}
            className="flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-40"
          >
            Next <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
