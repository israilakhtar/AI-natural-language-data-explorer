import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { aiPlanSchema, validatePlanAgainstSchema } from '../src/validators/aiPlanSchema.js';

const sampleColumns = [
  { name: 'Category', type: 'categorical' },
  { name: 'Sales', type: 'numeric' },
  { name: 'OrderDate', type: 'date' },
];

describe('aiPlanSchema', () => {
  it('accepts a valid aggregation plan', () => {
    const raw = {
      operation: 'AGGREGATE',
      aggregation: 'SUM',
      metricColumn: 'Sales',
      groupByColumn: 'Category',
      sortOrder: 'desc',
      limit: 5,
      recommendedChart: 'bar',
      title: 'Top 5 Categories by Sales',
      yLabel: 'Total Sales',
    };
    const parsed = aiPlanSchema.parse(raw);
    assert.equal(validatePlanAgainstSchema(parsed, sampleColumns), true);
  });

  it('rejects unknown columns', () => {
    const parsed = aiPlanSchema.parse({
      operation: 'AGGREGATE',
      aggregation: 'SUM',
      metricColumn: 'NonExistent',
      groupByColumn: 'Category',
      recommendedChart: 'bar',
      title: 'Bad Plan',
    });

    assert.throws(
      () => validatePlanAgainstSchema(parsed, sampleColumns),
      /unknown metric column/i
    );
  });

  it('rejects SUM on categorical column', () => {
    const parsed = aiPlanSchema.parse({
      operation: 'AGGREGATE',
      aggregation: 'SUM',
      metricColumn: 'Category',
      groupByColumn: 'Category',
      recommendedChart: 'bar',
      title: 'Invalid Metric',
    });

    assert.throws(
      () => validatePlanAgainstSchema(parsed, sampleColumns),
      /requires a numeric column/i
    );
  });

  it('rejects TREND on non-date column', () => {
    const parsed = aiPlanSchema.parse({
      operation: 'TREND',
      aggregation: 'SUM',
      metricColumn: 'Sales',
      dateColumn: 'Category',
      dateGranularity: 'month',
      recommendedChart: 'line',
      title: 'Invalid Trend',
    });

    assert.throws(
      () => validatePlanAgainstSchema(parsed, sampleColumns),
      /requires a date column/i
    );
  });
});
