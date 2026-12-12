import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { executeAnalysisPlan } from '../src/services/analyticsEngine.js';

const columns = [
  { name: 'Category', type: 'categorical' },
  { name: 'City', type: 'categorical' },
  { name: 'Sales', type: 'numeric' },
  { name: 'OrderDate', type: 'date' },
];

const rows = [
  { Category: 'Electronics', City: 'NYC', Sales: 100, OrderDate: '2025-01-05' },
  { Category: 'Electronics', City: 'LA', Sales: 200, OrderDate: '2025-01-20' },
  { Category: 'Furniture', City: 'NYC', Sales: 150, OrderDate: '2025-02-10' },
  { Category: 'Clothing', City: null, Sales: 50, OrderDate: '2025-02-18' },
  { Category: 'Electronics', City: 'NYC', Sales: 100, OrderDate: '2025-01-05' },
  { Category: 'Furniture', City: 'LA', Sales: 9000, OrderDate: '2025-03-01' },
];

describe('analyticsEngine', () => {
  it('computes grouped SUM and Top N sorting', () => {
    const { results } = executeAnalysisPlan(rows, columns, {
      operation: 'AGGREGATE',
      aggregation: 'SUM',
      metricColumn: 'Sales',
      groupByColumn: 'Category',
      filters: [],
      sortOrder: 'desc',
      limit: 2,
    });

    assert.equal(results.length, 2);
    assert.equal(results[0].label, 'Furniture');
    assert.equal(results[0].value, 9150);
    assert.equal(results[1].label, 'Electronics');
    assert.equal(results[1].value, 400);
  });

  it('computes monthly trends', () => {
    const { results } = executeAnalysisPlan(rows, columns, {
      operation: 'TREND',
      aggregation: 'SUM',
      metricColumn: 'Sales',
      dateColumn: 'OrderDate',
      dateGranularity: 'month',
      filters: [],
      limit: 12,
    });

    assert.deepEqual(
      results.map((r) => [r.label, r.value]),
      [
        ['2025-01', 400],
        ['2025-02', 200],
        ['2025-03', 9000],
      ]
    );
  });

  it('detects missing values and anomalies', () => {
    const missing = executeAnalysisPlan(rows, columns, {
      operation: 'MISSING_VALUES',
      filters: [],
    });
    assert.equal(missing.results[0].label, 'City');
    assert.equal(missing.results[0].value, 1);

    const anomalies = executeAnalysisPlan(rows, columns, {
      operation: 'ANOMALIES',
      metricColumn: 'Sales',
      filters: [],
      limit: 10,
    });
    assert.equal(anomalies.results.length, 1);
    assert.equal(anomalies.results[0].value, 9000);
  });
});
