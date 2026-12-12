import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { env } from '../config/env.js';

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function sanitizeColumnName(rawName, index, usedNames) {
  let base = String(rawName ?? '')
    .trim()
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/^\$+/, '')
    .replace(/\./g, '_');

  if (!base || FORBIDDEN_KEYS.has(base.toLowerCase())) {
    base = `column_${index + 1}`;
  }

  let candidate = base;
  let suffix = 2;
  while (usedNames.has(candidate)) {
    candidate = `${base}_${suffix}`;
    suffix += 1;
  }
  usedNames.add(candidate);
  return candidate;
}

export function isMissingValue(val) {
  if (val === null || val === undefined) return true;
  if (typeof val === 'string' && val.trim() === '') return true;
  return false;
}

export function parseNumericValue(val) {
  if (typeof val === 'number') {
    return Number.isFinite(val) ? val : null;
  }
  if (typeof val !== 'string') return null;
  const cleaned = val.trim().replace(/[$,%\s]/g, '').replace(/,/g, '');
  if (!cleaned || !/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

export function parseDateValue(val) {
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    return val;
  }
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  if (trimmed.length < 6 || /^\d+$/.test(trimmed)) return null;
  // Require date-like separators or month names to avoid false positives
  if (!/[-/\s,]/.test(trimmed)) return null;
  const parsed = Date.parse(trimmed);
  if (Number.isNaN(parsed)) return null;
  const d = new Date(parsed);
  const year = d.getUTCFullYear();
  if (year < 1900 || year > 2100) return null;
  return d;
}

function isBooleanLike(val) {
  if (typeof val === 'boolean') return true;
  if (typeof val !== 'string') return false;
  return ['true', 'false', 'yes', 'no'].includes(val.trim().toLowerCase());
}

function detectColumnType(values) {
  const nonMissing = values.filter((v) => !isMissingValue(v));
  if (nonMissing.length === 0) return 'categorical';

  const sample = nonMissing.slice(0, 500);
  let numCount = 0;
  let dateCount = 0;
  let boolCount = 0;

  for (const v of sample) {
    if (parseNumericValue(v) !== null) numCount += 1;
    if (parseDateValue(v) !== null) dateCount += 1;
    if (isBooleanLike(v)) boolCount += 1;
  }

  const total = sample.length;
  if (boolCount / total >= 0.9) return 'boolean';
  if (numCount / total >= 0.8) return 'numeric';
  if (dateCount / total >= 0.8) return 'date';
  return 'categorical';
}

function normalizeCellValue(val, type) {
  if (isMissingValue(val)) return null;
  if (type === 'numeric') {
    const num = parseNumericValue(val);
    return num !== null ? num : null;
  }
  if (type === 'date') {
    const d = parseDateValue(val);
    return d ? d.toISOString().slice(0, 10) : String(val).trim();
  }
  if (type === 'boolean') {
    if (typeof val === 'boolean') return val;
    const s = String(val).trim().toLowerCase();
    return s === 'true' || s === 'yes';
  }
  return String(val).trim();
}

function generateSuggestedQuestions(columns) {
  const numericCols = columns.filter((c) => c.type === 'numeric');
  const catCols = columns.filter((c) => c.type === 'categorical');
  const dateCols = columns.filter((c) => c.type === 'date');

  const suggestions = [];

  if (catCols.length > 0 && numericCols.length > 0) {
    suggestions.push(
      `What are the top 5 ${catCols[0].name} by total ${numericCols[0].name}?`
    );
    suggestions.push(
      `Calculate average ${numericCols[0].name} by ${catCols[0].name}.`
    );
  }
  if (dateCols.length > 0 && numericCols.length > 0) {
    suggestions.push(
      `Show monthly ${numericCols[0].name} trends over ${dateCols[0].name}.`
    );
  }
  if (catCols.length > 1 && numericCols.length > 0) {
    suggestions.push(
      `Compare ${numericCols[0].name} across different ${catCols[1].name}.`
    );
  }
  if (numericCols.length > 0) {
    suggestions.push(
      `Identify unusual values and anomalies in ${numericCols[0].name}.`
    );
  }
  suggestions.push('Find missing values in the dataset.');

  return suggestions.slice(0, 6);
}

/**
 * Parses a CSV or Excel buffer, enforces limits, detects column types,
 * and returns normalized rows + dataset profile metadata.
 */
export function parseDatasetBuffer(buffer, ext) {
  let rawRows = [];
  let rawHeaders = [];

  if (ext === '.csv') {
    const text = buffer.toString('utf8');
    const parsed = Papa.parse(text, {
      header: true,
      skipEmptyLines: 'greedy',
      dynamicTyping: false,
    });

    if (parsed.errors?.length > 0 && (!parsed.data || parsed.data.length === 0)) {
      const err = new Error(`Failed to parse CSV: ${parsed.errors[0].message}`);
      err.statusCode = 400;
      throw err;
    }

    rawRows = parsed.data || [];
    rawHeaders = parsed.meta?.fields || (rawRows[0] ? Object.keys(rawRows[0]) : []);
  } else if (ext === '.xlsx' || ext === '.xls') {
    const workbook = XLSX.read(buffer, { type: 'buffer', cellDates: true });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      const err = new Error('The Excel workbook contains no sheets.');
      err.statusCode = 400;
      throw err;
    }
    const sheet = workbook.Sheets[firstSheetName];
    rawRows = XLSX.utils.sheet_to_json(sheet, { defval: null, raw: false });
    rawHeaders = rawRows.length > 0 ? Object.keys(rawRows[0]) : [];
  } else {
    const err = new Error('Unsupported file type.');
    err.statusCode = 400;
    throw err;
  }

  if (rawRows.length === 0 || rawHeaders.length === 0) {
    const err = new Error('The uploaded dataset is empty or has no headers.');
    err.statusCode = 400;
    throw err;
  }

  if (rawRows.length > env.MAX_ROWS) {
    const err = new Error(
      `Dataset has ${rawRows.length.toLocaleString()} rows, exceeding the maximum limit of ${env.MAX_ROWS.toLocaleString()} rows.`
    );
    err.statusCode = 400;
    throw err;
  }

  if (rawHeaders.length > env.MAX_COLUMNS) {
    const err = new Error(
      `Dataset has ${rawHeaders.length} columns, exceeding the maximum limit of ${env.MAX_COLUMNS} columns.`
    );
    err.statusCode = 400;
    throw err;
  }

  const usedNames = new Set();
  const headerMapping = rawHeaders.map((orig, idx) => ({
    originalName: String(orig ?? `column_${idx + 1}`),
    name: sanitizeColumnName(orig, idx, usedNames),
  }));

  // Extract column values for type detection
  const columnProfiles = headerMapping.map(({ originalName, name }) => {
    const rawValues = rawRows.map((row) =>
      Object.prototype.hasOwnProperty.call(row, originalName) ? row[originalName] : null
    );
    const type = detectColumnType(rawValues);
    return { originalName, name, type, rawValues };
  });

  // Normalize rows and compute dataset-level stats
  let missingCellCount = 0;
  const seenRowHashes = new Set();
  let duplicateCount = 0;

  const normalizedRows = rawRows.map((_rawRow, rowIdx) => {
    const rowObj = Object.create(null);
    for (const col of columnProfiles) {
      const normalized = normalizeCellValue(col.rawValues[rowIdx], col.type);
      if (normalized === null) {
        missingCellCount += 1;
      }
      rowObj[col.name] = normalized;
    }

    const rowSignature = JSON.stringify(rowObj);
    if (seenRowHashes.has(rowSignature)) {
      duplicateCount += 1;
    } else {
      seenRowHashes.add(rowSignature);
    }

    return { ...rowObj };
  });

  const columns = columnProfiles.map((col) => {
    const values = normalizedRows.map((r) => r[col.name]);
    const nonNull = values.filter((v) => v !== null);
    const missingCount = values.length - nonNull.length;
    const uniqueSet = new Set(nonNull.map((v) => String(v)));
    const sampleValues = Array.from(uniqueSet).slice(0, 5);

    let min = null;
    let max = null;
    let mean = null;

    if (col.type === 'numeric' && nonNull.length > 0) {
      let sum = 0;
      min = nonNull[0];
      max = nonNull[0];
      for (const n of nonNull) {
        if (n < min) min = n;
        if (n > max) max = n;
        sum += n;
      }
      mean = Number((sum / nonNull.length).toFixed(2));
    }

    return {
      name: col.name,
      originalName: col.originalName,
      type: col.type,
      missingCount,
      uniqueCount: uniqueSet.size,
      sampleValues,
      min,
      max,
      mean,
    };
  });

  return {
    rowCount: normalizedRows.length,
    columnCount: columns.length,
    duplicateCount,
    missingCellCount,
    columns,
    rows: normalizedRows,
    suggestedQuestions: generateSuggestedQuestions(columns),
  };
}
