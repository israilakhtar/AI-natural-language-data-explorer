import mongoose from 'mongoose';

const analysisHistorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    datasetId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Dataset',
      required: true,
      index: true,
    },
    datasetName: {
      type: String,
      required: true,
      maxlength: 160,
    },
    question: {
      type: String,
      required: true,
      maxlength: 600,
    },
    plan: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    chartType: {
      type: String,
      enum: ['bar', 'line', 'pie', 'area', 'table'],
      default: 'bar',
    },
    chartConfig: {
      xKey: { type: String, default: 'label' },
      yKey: { type: String, default: 'value' },
      yLabel: { type: String, default: 'Value' },
      title: { type: String, default: 'Analysis Result' },
    },
    results: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
    explanation: {
      type: String,
      required: true,
    },
    insights: {
      type: [String],
      default: [],
    },
    executionTimeMs: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

analysisHistorySchema.index({ userId: 1, createdAt: -1 });

export const AnalysisHistory = mongoose.model('AnalysisHistory', analysisHistorySchema);
