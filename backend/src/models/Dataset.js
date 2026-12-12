import mongoose from 'mongoose';

const columnSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    originalName: { type: String, required: true },
    type: {
      type: String,
      enum: ['numeric', 'categorical', 'date', 'boolean'],
      required: true,
    },
    missingCount: { type: Number, default: 0 },
    uniqueCount: { type: Number, default: 0 },
    sampleValues: [{ type: mongoose.Schema.Types.Mixed }],
    min: { type: Number, default: null },
    max: { type: Number, default: null },
    mean: { type: Number, default: null },
  },
  { _id: false }
);

const datasetSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    originalFilename: {
      type: String,
      required: true,
      maxlength: 255,
    },
    fileType: {
      type: String,
      enum: ['csv', 'xlsx', 'xls'],
      required: true,
    },
    fileSize: {
      type: Number,
      required: true,
    },
    rowCount: {
      type: Number,
      required: true,
    },
    columnCount: {
      type: Number,
      required: true,
    },
    duplicateCount: {
      type: Number,
      default: 0,
    },
    missingCellCount: {
      type: Number,
      default: 0,
    },
    columns: {
      type: [columnSchema],
      required: true,
    },
    suggestedQuestions: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true }
);

datasetSchema.index({ userId: 1, createdAt: -1 });

export const Dataset = mongoose.model('Dataset', datasetSchema);
