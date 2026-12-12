import { parseNumericValue } from './dataParserService.js';

function matchesFilter(row, filter) {
  const cell = row[filter.column];
  if (cell === null || cell === undefined) {
    return filter.operator === 'neq';
  }

  const target = filter.value;
  switch (filter.operator) {
    case 'eq':
      return String(cell).toLowerCase() === String(target).toLowerCase();
    case 'neq':
      return String(cell).toLowerCase() !== String(target).toLowerCase();
    case 'contains':
      return String(cell).toLowerCase().includes(String(target).toLowerCase());
    case 'gt': {
      const a = parseNumericValue(cell);
      const b = parseNumericValue(target);
      return a !== null && b !== null ? a > b : String(cell) > String(target);
    }
    case 'gte': {
      const a = parseNumericValue(cell);
      const b = parseNumericValue(target);
      return a !== null && b !== null ? a >= b : String(cell) >= String(target);
    }
    case 'lt': {
      const a = parseNumericValue(cell);
      const b = parseNumericValue(target);
      return a !== null && b !== null ? a < b : String(cell) < String(target);
    }
    case 'lte': {
      const a = parseNumericValue(cell);
      const b = parseNumericValue(target);
      return a !== null && b !== null ? a <= b : String(cell) <= String(target);
    }
    default:
      return true;
  }
}

function applyFilters(rows, filters = []) {
  if (!filters || filters.length === 0) return rows;
  return rows.filter((row) => filters.every((f) => matchesFilter(row, f)));
}

function computeAggregation(values, aggregation) {
  if (aggregation === 'COUNT') {
    return values.length;
  }

  const nums = values
    .map((v) => (typeof v === 'number' ? v : parseNumericValue(v)))
    .filter((n) => n !== null);

  if (nums.length === 0) return 0;

  switch (aggregation) {
    case 'SUM':
      return Number(nums.reduce((acc, n) => acc + n, 0).toFixed(2));
    case 'AVERAGE':
      return Number((nums.reduce((acc, n) => acc + n, 0) / nums.length).toFixed(2));
    case 'MIN':
      return Math.min(...nums);
    case 'MAX':
      return Math.max(...nums);
    default:
      return nums.length;
  }
}

function formatDateBucket(dateValue, granularity = 'month') {
  if (!dateValue) return null;
  const str = String(dateValue).trim();
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return null;

  const year = parsed.getUTCFullYear();
  const month = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  const day = String(parsed.getUTCDate()).padStart(2, '0');

  if (granularity === 'year') return `${year}`;
  if (granularity === 'day') return `${year}-${month}-${day}`;
  return `${year}-${month}`;
}

function runAggregate(rows, plan) {
  const agg = plan.aggregation || 'COUNT';
  const groupCol = plan.groupByColumn;
  const metricCol = plan.metricColumn;

  if (!groupCol) {
    const vals = metricCol ? rows.map((r) => r[metricCol]) : rows;
    const total = computeAggregation(vals, agg);
    return {
      results: [{ label: metricCol || 'All Rows', value: total }],
      xKey: 'label',
      yKey: 'value',
    };
  }

  const groups = new Map();
  for (const row of rows) {
    const rawKey = row[groupCol];
    const key = rawKey === null || rawKey === undefined || rawKey === '' ? 'Missing' : String(rawKey);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(metricCol ? row[metricCol] : 1);
  }

  const results = [];
  for (const [label, vals] of groups.entries()) {
    results.push({
      label,
      value: computeAggregation(vals, agg),
      count: vals.length,
    });
  }

  results.sort((a, b) => (plan.sortOrder === 'asc' ? a.value - b.value : b.value - a.value));
  return {
    results: results.slice(0, plan.limit || 20),
    xKey: 'label',
    yKey: 'value',
  };
}

function runTrend(rows, plan) {
  const agg = plan.aggregation || 'SUM';
  const dateCol = plan.dateColumn;
  const metricCol = plan.metricColumn;
  const granularity = plan.dateGranularity || 'month';

  const buckets = new Map();
  for (const row of rows) {
    const bucket = formatDateBucket(row[dateCol], granularity);
    if (!bucket) continue;
    if (!buckets.has(bucket)) buckets.set(bucket, []);
    buckets.get(bucket).push(metricCol ? row[metricCol] : 1);
  }

  const results = Array.from(buckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([label, vals]) => ({
      label,
      value: computeAggregation(vals, agg),
      count: vals.length,
    }));

  return {
    results: results.slice(0, plan.limit || 60),
    xKey: 'label',
    yKey: 'value',
  };
}

function runMissingValues(rows, columns) {
  const results = columns
    .map((col) => {
      const missingCount = rows.reduce(
        (acc, r) => (r[col.name] === null || r[col.name] === undefined || r[col.name] === '' ? acc + 1 : acc),
        0
      );
      return {
        label: col.name,
        value: missingCount,
        percentage: rows.length > 0 ? Number(((missingCount / rows.length) * 100).toFixed(2)) : 0,
      };
    })
    .sort((a, b) => b.value - a.value);

  return {
    results,
    xKey: 'label',
    yKey: 'value',
  };
}

function runAnomalies(rows, plan, columns) {
  const targetCol =
    plan.metricColumn ||
    columns.find((c) => c.type === 'numeric')?.name;

  if (!targetCol) {
    return { results: [], xKey: 'label', yKey: 'value' };
  }

  const indexedNums = rows
    .map((r, idx) => ({
      rowNumber: idx + 1,
      val: typeof r[targetCol] === 'number' ? r[targetCol] : parseNumericValue(r[targetCol]),
      row: r,
    }))
    .filter((item) => item.val !== null);

  if (indexedNums.length < 4) {
    return { results: [], xKey: 'label', yKey: 'value' };
  }

  const sorted = [...indexedNums].sort((a, b) => a.val - b.val);
  const q1 = sorted[Math.floor(sorted.length * 0.25)].val;
  const q3 = sorted[Math.floor(sorted.length * 0.75)].val;
  const iqr = q3 - q1;
  const lowerBound = q1 - 1.5 * iqr;
  const upperBound = q3 + 1.5 * iqr;

  const mean = indexedNums.reduce((s, i) => s + i.val, 0) / indexedNums.length;

  const outliers = indexedNums
    .filter((item) => item.val < lowerBound || item.val > upperBound)
    .map((item) => ({
      label: `Row ${item.rowNumber}`,
      value: item.val,
      deviationFromMean: Number((item.val - mean).toFixed(2)),
      lowerBound: Number(lowerBound.toFixed(2)),
      upperBound: Number(upperBound.toFixed(2)),
    }))
    .sort((a, b) => Math.abs(b.deviationFromMean) - Math.abs(a.deviationFromMean))
    .slice(0, plan.limit || 20);

  return {
    results: outliers,
    xKey: 'label',
    yKey: 'value',
  };
}

function runDuplicates(rows) {
  const counts = new Map();
  for (const row of rows) {
    const key = JSON.stringify(row);
    counts.set(key, (counts.get(key) || 0) + 1);
  }

  let duplicateGroups = 0;
  let extraDuplicateRows = 0;
  const samples = [];

  for (const [key, count] of counts.entries()) {
    if (count > 1) {
      duplicateGroups += 1;
      extraDuplicateRows += count - 1;
      if (samples.length < 20) {
        samples.push({
          label: `Duplicate Group #${duplicateGroups}`,
          value: count,
          recordPreview: key.slice(0, 140),
        });
      }
    }
  }

  if (samples.length === 0) {
    samples.push({ label: 'Unique Rows', value: rows.length, recordPreview: 'No duplicates found' });
  } else {
    samples.unshift({
      label: 'Total Extra Duplicate Rows',
      value: extraDuplicateRows,
      recordPreview: `${duplicateGroups} distinct repeated records`,
    });
  }

  return {
    results: samples,
    xKey: 'label',
    yKey: 'value',
  };
}

function runRaw(rows, plan) {
  const limit = Math.min(plan.limit || 20, 100);
  const sliced = rows.slice(0, limit).map((r, i) => ({
    label: `Row ${i + 1}`,
    ...r,
  }));
  return {
    results: sliced,
    xKey: 'label',
    yKey: plan.metricColumn || 'label',
  };
}

/**
 * Executes a validated AI analysis plan securely in backend code.
 */
export function executeAnalysisPlan(rows, columns, plan) {
  const filteredRows = applyFilters(rows, plan.filters);

  switch (plan.operation) {
    case 'TREND':
      return runTrend(filteredRows, plan);
    case 'MISSING_VALUES':
      return runMissingValues(filteredRows, columns);
    case 'ANOMALIES':
      return runAnomalies(filteredRows, plan, columns);
    case 'DUPLICATES':
      return runDuplicates(filteredRows);
    case 'RAW':
      return runRaw(filteredRows, plan);
    case 'AGGREGATE':
    default:
      return runAggregate(filteredRows, plan);
  }
}
