import mongoose from 'mongoose';

const { Schema } = mongoose;

const analysis = new Schema(
  {
    summary: String,
    likelyCauses: [String],
    suggestedChecks: [String],
    keywords: [String],
    aiStatus: { type: String, enum: ['ok', 'fallback'] },
    model: String,
  },
  { _id: false },
);

const resolution = new Schema(
  {
    rootCause: { type: String, required: true },
    fixSteps: [String],
    resolvedBy: { type: String, required: true },
    resolvedAt: { type: Date, required: true },
  },
  { _id: false },
);

const event = new Schema(
  {
    type: {
      type: String,
      enum: [
        'created',
        'resolved',
        'reopened',
        'linked',
        'split',
        'postmortem_saved',
      ],
      required: true,
    },
    at: { type: Date, required: true },
    by: String,
    note: String,
  },
  { _id: false },
);

const postmortem = new Schema(
  { content: String, generatedAt: Date, editedAt: Date },
  { _id: false },
);

const schema = new Schema(
  {
    workspace: { type: Schema.Types.ObjectId, ref: 'Workspace' },
    title: { type: String, required: true, maxlength: 120 },
    service: { type: String, required: true, lowercase: true },
    errorType: String,
    severity: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'medium',
    },
    status: { type: String, enum: ['open', 'resolved'], default: 'open' },
    fingerprints: [String],
    deepPrints: { type: [String], default: undefined },
    embedding: { type: [Number], default: undefined, select: false },
    signature: String,
    sampleLog: { type: String, maxlength: 20000 },
    analysis,
    resolutions: [resolution],
    events: [event],
    postmortem,
    occurrenceCount: { type: Number, default: 1 },
    firstSeenAt: { type: Date, required: true },
    lastSeenAt: { type: Date, required: true },
  },
  { timestamps: true },
);

schema.index({ workspace: 1, fingerprints: 1 }, { unique: true });
schema.index({ workspace: 1, deepPrints: 1 });
schema.index({ workspace: 1, status: 1, service: 1, lastSeenAt: -1 });
schema.index(
  {
    workspace: 1,
    title: 'text',
    signature: 'text',
    'analysis.keywords': 'text',
  },
  {
    weights: { title: 3, 'analysis.keywords': 2, signature: 1 },
    name: 'search',
  },
);

export const Incident = mongoose.model('Incident', schema);
