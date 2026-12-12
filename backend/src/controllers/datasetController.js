import path from 'path';
import mongoose from 'mongoose';
import { Dataset } from '../models/Dataset.js';
import { DatasetRow } from '../models/DatasetRow.js';
import { AnalysisHistory } from '../models/AnalysisHistory.js';
import { validateFileSignature } from '../middleware/uploadMiddleware.js';
import { parseDatasetBuffer } from '../services/dataParserService.js';

const BATCH_INSERT_SIZE = 1000;

export async function uploadDataset(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Please upload a CSV or Excel file.' });
    }

    const ext = path.extname(req.file.originalname || '').toLowerCase();
    const sigCheck = validateFileSignature(req.file.buffer, ext);
    if (!sigCheck.valid) {
      return res.status(400).json({ error: sigCheck.reason });
    }

    const parsed = parseDatasetBuffer(req.file.buffer, ext);
    const customName =
      typeof req.body?.name === 'string' && req.body.name.trim()
        ? req.body.name.trim().slice(0, 160)
        : path.basename(req.file.originalname, ext);

    const dataset = await Dataset.create({
      userId: req.user._id,
      name: customName,
      originalFilename: req.file.originalname,
      fileType: ext.slice(1),
      fileSize: req.file.size,
      rowCount: parsed.rowCount,
      columnCount: parsed.columnCount,
      duplicateCount: parsed.duplicateCount,
      missingCellCount: parsed.missingCellCount,
      columns: parsed.columns,
      suggestedQuestions: parsed.suggestedQuestions,
    });

    try {
      for (let i = 0; i < parsed.rows.length; i += BATCH_INSERT_SIZE) {
        const chunk = parsed.rows.slice(i, i + BATCH_INSERT_SIZE).map((data, offset) => ({
          datasetId: dataset._id,
          userId: req.user._id,
          rowIndex: i + offset,
          data,
        }));
        await DatasetRow.insertMany(chunk, { ordered: false });
      }
    } catch (insertErr) {
      await Dataset.deleteOne({ _id: dataset._id });
      await DatasetRow.deleteMany({ datasetId: dataset._id });
      throw insertErr;
    }

    return res.status(201).json({ dataset });
  } catch (err) {
    next(err);
  }
}

export async function listDatasets(req, res, next) {
  try {
    const datasets = await Dataset.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .lean();
    return res.json({ datasets });
  } catch (err) {
    next(err);
  }
}

export async function getDataset(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid dataset ID.' });
    }

    const dataset = await Dataset.findOne({ _id: id, userId: req.user._id }).lean();
    if (!dataset) {
      return res.status(404).json({ error: 'Dataset not found.' });
    }

    return res.json({ dataset });
  } catch (err) {
    next(err);
  }
}

export async function previewDataset(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid dataset ID.' });
    }

    const dataset = await Dataset.findOne({ _id: id, userId: req.user._id }).lean();
    if (!dataset) {
      return res.status(404).json({ error: 'Dataset not found.' });
    }

    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 25));
    const skip = (page - 1) * limit;

    const rowDocs = await DatasetRow.find({ datasetId: dataset._id })
      .sort({ rowIndex: 1 })
      .skip(skip)
      .limit(limit)
      .lean();

    return res.json({
      dataset,
      rows: rowDocs.map((r) => ({ _rowIndex: r.rowIndex + 1, ...r.data })),
      pagination: {
        page,
        limit,
        totalRows: dataset.rowCount,
        totalPages: Math.ceil(dataset.rowCount / limit),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteDataset(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid dataset ID.' });
    }

    const dataset = await Dataset.findOneAndDelete({ _id: id, userId: req.user._id });
    if (!dataset) {
      return res.status(404).json({ error: 'Dataset not found.' });
    }

    await Promise.all([
      DatasetRow.deleteMany({ datasetId: dataset._id }),
      AnalysisHistory.deleteMany({ datasetId: dataset._id, userId: req.user._id }),
    ]);

    return res.json({ message: 'Dataset deleted successfully.' });
  } catch (err) {
    next(err);
  }
}
