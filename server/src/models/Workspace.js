import mongoose from 'mongoose';

const { Schema } = mongoose;

const schema = new Schema(
  {
    name: { type: String, required: true, maxlength: 80 },
    inviteCode: { type: String, required: true },
    hookHash: String,
    sentrySecret: String,
  },
  { timestamps: true },
);

schema.index({ inviteCode: 1 }, { unique: true });
schema.index({ hookHash: 1 }, { unique: true, sparse: true });

export const Workspace = mongoose.model('Workspace', schema);
