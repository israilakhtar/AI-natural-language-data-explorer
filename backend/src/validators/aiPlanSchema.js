import { z } from 'zod';

export const ALLOWED_AGGREGATIONS = ['SUM', 'COUNT', 'AVERAGE', 'MIN', 'MAX'];
export const ALLOWED_OPERATIONS = [
  'AGGREGATE',
  'TREND',
  'MISSING_VALUES',
  'ANOMALIES',
  'DUPLICATES',
  'RAW',
];

export const filterOperatorSchema = z.enum([
  'eq',
  'neq',
  'gt',
  'gte',
  'lt',
  'lte',
  'contains',
]);

export const filterRuleSchema = z.object({
  column: z.string().min(1).max(120),
  operator: filterOperatorSchema,
  value: z.union([z.string(), z.number(), z.boolean()]),
});

export const aiPlanSchema = z.object({
  operation: z.enum(ALLOWED_OPERATIONS).default('AGGREGATE'),
  aggregation: z.enum(ALLOWED_AGGREGATIONS).nullable().optional(),
  metricColumn: z.string().min(1).max(120).nullable().optional(),
  groupByColumn: z.string().min(1).max(120).nullable().optional(),
  dateColumn: z.string().min(1).max(120).nullable().optional(),
  dateGranularity: z.enum(['day', 'month', 'year']).nullable().optional(),
  filters: z.array(filterRuleSchema).max(10).optional().default([]),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
  limit: z.number().int().min(1).max(200).optional().default(20),
  recommendedChart: z.enum(['bar', 'line', 'pie', 'area', 'table']).default('bar'),
  title: z.string().min(1).max(160).default('Data Analysis'),
  yLabel: z.string().min(1).max(80).optional().default('Value'),
});

/**
 * Validates that every column referenced in the AI plan exists in the dataset schema
 * and that the requested operation/aggregation is compatible with column types.
 */
export function validatePlanAgainstSchema(plan, columns) {
  const columnMap = new Map(columns.map((c) => [c.name, c]));

  const assertColumnExists = (colName, role) => {
    if (!colName) return null;
    const col = columnMap.get(colName);
    if (!col) {
      throw new Error(`AI plan referenced unknown ${role} column: "${colName}"`);
    }
    return col;
  };

  for (const filter of plan.filters || []) {
    assertColumnExists(filter.column, 'filter');
  }

  const metricCol = assertColumnExists(plan.metricColumn, 'metric');
  assertColumnExists(plan.groupByColumn, 'groupBy');
  const dateCol = assertColumnExists(plan.dateColumn, 'date');

  if (plan.operation === 'AGGREGATE' || plan.operation === 'TREND') {
    const agg = plan.aggregation || 'COUNT';
    if (!ALLOWED_AGGREGATIONS.includes(agg)) {
      throw new Error(`Disallowed aggregation operation: ${agg}`);
    }
    if (agg !== 'COUNT') {
      if (!metricCol) {
        throw new Error(`Aggregation ${agg} requires a numeric metricColumn`);
      }
      if (metricCol.type !== 'numeric') {
        throw new Error(
          `Aggregation ${agg} requires a numeric column, but "${metricCol.name}" is ${metricCol.type}`
        );
      }
    }
  }

  if (plan.operation === 'TREND') {
    if (!dateCol) {
      throw new Error('TREND operation requires a valid dateColumn');
    }
    if (dateCol.type !== 'date') {
      throw new Error(`TREND requires a date column, but "${dateCol.name}" is ${dateCol.type}`);
    }
  }

  if (plan.operation === 'ANOMALIES' && metricCol && metricCol.type !== 'numeric') {
    throw new Error(`Anomaly detection requires a numeric column, got "${metricCol.name}" (${metricCol.type})`);
  }

  return true;
}
