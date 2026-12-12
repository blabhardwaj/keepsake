import mongoose from 'mongoose';

const { Schema } = mongoose;

const schema = new Schema({
  workspace: { type: Schema.Types.ObjectId, ref: 'Workspace' },
  incident: { type: Schema.Types.ObjectId, ref: 'Incident', required: true },
  rawLog: { type: String, required: true, maxlength: 20000 },
  fingerprint: String,
  environment: { type: String, enum: ['production', 'staging', 'development'] },
  source: String,
  reportedBy: { type: String, required: true },
  occurredAt: { type: Date, default: Date.now },
});

schema.index({ incident: 1, occurredAt: -1 });
schema.index({ workspace: 1, occurredAt: -1 });

export const Occurrence = mongoose.model('Occurrence', schema);
