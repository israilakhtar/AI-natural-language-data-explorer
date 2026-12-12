import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AreaChart as AreaIcon,
  ArrowUpDown,
  BarChart3,
  Filter,
  LineChart as LineIcon,
  PieChart as PieIcon,
} from 'lucide-react';

const CHART_COLORS = [
  '#6366f1',
  '#10b981',
  '#f59e0b',
  '#ec4899',
  '#06b6d4',
  '#8b5cf6',
  '#f97316',
  '#14b8a6',
];

const CHART_TYPES = [
  { id: 'bar', label: 'Bar', icon: BarChart3 },
  { id: 'line', label: 'Line', icon: LineIcon },
  { id: 'area', label: 'Area', icon: AreaIcon },
  { id: 'pie', label: 'Pie', icon: PieIcon },
];

export function ChartSection({ analysis }) {
  const [chartType, setChartType] = useState(
    analysis?.chartType && analysis.chartType !== 'table'
      ? analysis.chartType
      : 'bar'
  );
  const [topN, setTopN] = useState('all');
  const [sortDir, setSortDir] = useState('default');
  const [labelFilter, setLabelFilter] = useState('');

  const xKey = analysis?.chartConfig?.xKey || 'label';
  const yKey = analysis?.chartConfig?.yKey || 'value';
  const yLabel = analysis?.chartConfig?.yLabel || 'Value';
  const title = analysis?.chartConfig?.title || analysis?.question || 'Analysis Chart';

  const filteredData = useMemo(() => {
    let rows = Array.isArray(analysis?.results) ? [...analysis.results] : [];

    if (labelFilter.trim()) {
      const q = labelFilter.toLowerCase();
      rows = rows.filter((r) => String(r[xKey] ?? '').toLowerCase().includes(q));
    }

    if (sortDir === 'desc') {
      rows.sort((a, b) => Number(b[yKey] ?? 0) - Number(a[yKey] ?? 0));
    } else if (sortDir === 'asc') {
      rows.sort((a, b) => Number(a[yKey] ?? 0) - Number(b[yKey] ?? 0));
    }

    if (topN !== 'all') {
      rows = rows.slice(0, Number(topN));
    }

    return rows;
  }, [analysis?.results, labelFilter, sortDir, topN, xKey, yKey]);

  if (!analysis) return null;

  const hasNumericY = filteredData.some((d) => typeof d[yKey] === 'number');

  const tooltipStyle = {
    backgroundColor: '#0f172a',
    borderColor: '#334155',
    borderRadius: '0.75rem',
    color: '#f8fafc',
    fontSize: '12px',
  };

  return (
    <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
      <div className="flex flex-col gap-3 border-b border-slate-800 pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h3 className="text-base font-semibold text-white">{title}</h3>
          <p className="text-xs text-slate-400">
            Showing {filteredData.length} of {analysis.results?.length || 0} result rows
          </p>
        </div>

        {/* Interactive Chart Controls & Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-slate-700 bg-slate-950 p-1">
            {CHART_TYPES.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setChartType(id)}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                  chartType === id
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>

          <div className="relative">
            <Filter className="pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-slate-500" />
            <input
              type="text"
              value={labelFilter}
              onChange={(e) => setLabelFilter(e.target.value)}
              placeholder="Filter labels..."
              className="w-32 rounded-xl border border-slate-700 bg-slate-950 py-1.5 pr-2.5 pl-8 text-xs text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <select
            value={topN}
            onChange={(e) => setTopN(e.target.value)}
            aria-label="Limit results"
            className="rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
          >
            <option value="all">All rows</option>
            <option value="5">Top 5</option>
            <option value="10">Top 10</option>
            <option value="20">Top 20</option>
          </select>

          <button
            type="button"
            onClick={() =>
              setSortDir((prev) =>
                prev === 'default' ? 'desc' : prev === 'desc' ? 'asc' : 'default'
              )
            }
            className="flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-slate-800"
          >
            <ArrowUpDown className="h-3.5 w-3.5 text-indigo-400" />
            Sort: {sortDir}
          </button>
        </div>
      </div>

      {/* Chart Canvas */}
      {filteredData.length === 0 ? (
        <div className="py-12 text-center text-sm text-slate-400">
          No data points match the current filters.
        </div>
      ) : hasNumericY ? (
        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            {chartType === 'bar' ? (
              <BarChart data={filteredData} margin={{ top: 10, right: 16, left: 0, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey={xKey} stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend />
                <Bar dataKey={yKey} name={yLabel} fill="#6366f1" radius={[6, 6, 0, 0]} />
              </BarChart>
            ) : chartType === 'line' ? (
              <LineChart data={filteredData} margin={{ top: 10, right: 16, left: 0, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey={xKey} stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend />
                <Line
                  type="monotone"
                  dataKey={yKey}
                  name={yLabel}
                  stroke="#6366f1"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#818cf8' }}
                />
              </LineChart>
            ) : chartType === 'area' ? (
              <AreaChart data={filteredData} margin={{ top: 10, right: 16, left: 0, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey={xKey} stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend />
                <Area
                  type="monotone"
                  dataKey={yKey}
                  name={yLabel}
                  stroke="#6366f1"
                  fill="#6366f1"
                  fillOpacity={0.25}
                />
              </AreaChart>
            ) : (
              <PieChart>
                <Tooltip contentStyle={tooltipStyle} />
                <Legend />
                <Pie
                  data={filteredData.slice(0, 12)}
                  dataKey={yKey}
                  nameKey={xKey}
                  cx="50%"
                  cy="50%"
                  outerRadius={110}
                  label
                >
                  {filteredData.slice(0, 12).map((_, idx) => (
                    <Cell
                      key={idx}
                      fill={CHART_COLORS[idx % CHART_COLORS.length]}
                    />
                  ))}
                </Pie>
              </PieChart>
            )}
          </ResponsiveContainer>
        </div>
      ) : null}

      {/* Tabular Results */}
      {filteredData.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="bg-slate-950 text-slate-300">
              <tr>
                {Object.keys(filteredData[0]).map((key) => (
                  <th
                    key={key}
                    className="whitespace-nowrap border-b border-slate-800 px-3 py-2.5 font-semibold"
                  >
                    {key}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {filteredData.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-800/40">
                  {Object.keys(filteredData[0]).map((key) => (
                    <td
                      key={key}
                      className="whitespace-nowrap px-3 py-2 text-slate-200"
                    >
                      {row[key] === null || row[key] === undefined
                        ? 'null'
                        : typeof row[key] === 'number'
                        ? row[key].toLocaleString()
                        : String(row[key])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
