import mongoose from 'mongoose';
import { Dataset } from '../models/Dataset.js';
import { DatasetRow } from '../models/DatasetRow.js';
import { AnalysisHistory } from '../models/AnalysisHistory.js';
import { askQuestionSchema } from '../validators/analyticsValidator.js';
import {
  generateAnalysisPlan,
  generateResultExplanation,
} from '../services/geminiService.js';
import { executeAnalysisPlan } from '../services/analyticsEngine.js';

export async function askQuestion(req, res, next) {
  const startTime = Date.now();
  try {
    const parsed = askQuestionSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid analytics request.',
      });
    }

    const { datasetId, question } = parsed.data;
    const dataset = await Dataset.findOne({
      _id: datasetId,
      userId: req.user._id,
    }).lean();

    if (!dataset) {
      return res.status(404).json({ error: 'Dataset not found.' });
    }

    // 1. Ask Gemini for a structured JSON analysis plan & validate strictly
    const plan = await generateAnalysisPlan(question, dataset);

    // 2. Load rows for this dataset & execute allowlisted analysis in backend
    const rowDocs = await DatasetRow.find({ datasetId: dataset._id })
      .sort({ rowIndex: 1 })
      .select('data -_id')
      .lean();
    const rows = rowDocs.map((d) => d.data);

    const { results, xKey, yKey } = executeAnalysisPlan(rows, dataset.columns, plan);

    // 3. Send computed results back to Gemini for plain-English explanation
    const { explanation, insights } = await generateResultExplanation(
      question,
      plan,
      results
    );

    const executionTimeMs = Date.now() - startTime;

    // 4. Persist analysis history
    const historyEntry = await AnalysisHistory.create({
      userId: req.user._id,
      datasetId: dataset._id,
      datasetName: dataset.name,
      question,
      plan,
      chartType: plan.recommendedChart,
      chartConfig: {
        xKey,
        yKey,
        yLabel: plan.yLabel || 'Value',
        title: plan.title || question,
      },
      results,
      explanation,
      insights,
      executionTimeMs,
    });

    return res.json({
      analysis: historyEntry,
    });
  } catch (err) {
    next(err);
  }
}

export async function listHistory(req, res, next) {
  try {
    const filter = { userId: req.user._id };
    if (req.query.datasetId && mongoose.isValidObjectId(req.query.datasetId)) {
      filter.datasetId = req.query.datasetId;
    }

    const history = await AnalysisHistory.find(filter)
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    return res.json({ history });
  } catch (err) {
    next(err);
  }
}

export async function deleteHistoryItem(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid history ID.' });
    }

    const deleted = await AnalysisHistory.findOneAndDelete({
      _id: id,
      userId: req.user._id,
    });

    if (!deleted) {
      return res.status(404).json({ error: 'Analysis history entry not found.' });
    }

    return res.json({ message: 'Analysis history entry deleted.' });
  } catch (err) {
    next(err);
  }
}
