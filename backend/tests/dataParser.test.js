import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import { parseDatasetBuffer } from '../src/services/dataParserService.js';
import { validateFileSignature } from '../src/middleware/uploadMiddleware.js';

describe('dataParserService', () => {
  it('parses CSV, detects column types, missing values, and duplicates', () => {
    const csv = [
      'OrderDate,Category,City,Sales,Active',
      '2025-01-15,Electronics,New York,1200.50,true',
      '2025-01-15,Electronics,New York,1200.50,true',
      '2025-02-20,Furniture,Chicago,850,false',
      '2025-03-10,Clothing,,400,true',
    ].join('\n');

    const result = parseDatasetBuffer(Buffer.from(csv, 'utf8'), '.csv');

    assert.equal(result.rowCount, 4);
    assert.equal(result.columnCount, 5);
    assert.equal(result.duplicateCount, 1);
    assert.equal(result.missingCellCount, 1);

    const byName = Object.fromEntries(result.columns.map((c) => [c.name, c]));
    assert.equal(byName.OrderDate.type, 'date');
    assert.equal(byName.Category.type, 'categorical');
    assert.equal(byName.Sales.type, 'numeric');
    assert.equal(byName.Active.type, 'boolean');
    assert.equal(byName.City.missingCount, 1);
    assert.ok(result.suggestedQuestions.length > 0);
  });

  it('parses XLSX buffers and sanitizes dangerous column names', () => {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet([
      { __proto__: 'bad', Region: 'North', Revenue: 500 },
      { __proto__: 'bad2', Region: 'South', Revenue: 900 },
    ]);
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

    const sig = validateFileSignature(buffer, '.xlsx');
    assert.equal(sig.valid, true);

    const result = parseDatasetBuffer(buffer, '.xlsx');
    assert.equal(result.rowCount, 2);
    assert.ok(result.columns.some((c) => c.name === 'Region'));
    assert.ok(!result.columns.some((c) => c.name === '__proto__'));
  });

  it('rejects binary content disguised as CSV', () => {
    const fakeCsv = Buffer.from([0x50, 0x4b, 0x00, 0x04, 0x14, 0x00]);
    const sig = validateFileSignature(fakeCsv, '.csv');
    assert.equal(sig.valid, false);
  });
});
