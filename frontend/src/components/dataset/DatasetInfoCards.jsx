import { AlertTriangle, Columns3, Copy, Rows3 } from 'lucide-react';

const TYPE_BADGES = {
  numeric: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  categorical: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  date: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  boolean: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
};

export function DatasetInfoCards({ dataset }) {
  if (!dataset) return null;

  const cards = [
    {
      label: 'Total Rows',
      value: dataset.rowCount.toLocaleString(),
      icon: Rows3,
      color: 'text-indigo-400 bg-indigo-500/10',
    },
    {
      label: 'Columns',
      value: dataset.columnCount.toLocaleString(),
      icon: Columns3,
      color: 'text-emerald-400 bg-emerald-500/10',
    },
    {
      label: 'Missing Cells',
      value: dataset.missingCellCount.toLocaleString(),
      icon: AlertTriangle,
      color: 'text-amber-400 bg-amber-500/10',
    },
    {
      label: 'Duplicate Rows',
      value: dataset.duplicateCount.toLocaleString(),
      icon: Copy,
      color: 'text-rose-400 bg-rose-500/10',
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map(({ label, value, icon: Icon, color }) => (
          <div
            key={label}
            className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">{label}</span>
              <div className={`rounded-lg p-2 ${color}`}>
                <Icon className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-2 text-2xl font-bold text-white">{value}</p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
        <h3 className="mb-3 text-sm font-semibold text-white">Detected Column Schema</h3>
        <div className="flex flex-wrap gap-2">
          {dataset.columns.map((col) => (
            <div
              key={col.name}
              className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-1.5 text-xs"
            >
              <span className="font-medium text-slate-200">{col.name}</span>
              <span
                className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                  TYPE_BADGES[col.type] || TYPE_BADGES.categorical
                }`}
              >
                {col.type}
              </span>
              {col.missingCount > 0 && (
                <span className="text-amber-400">({col.missingCount} missing)</span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
