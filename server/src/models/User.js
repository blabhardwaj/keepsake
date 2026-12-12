import mongoose from 'mongoose';

const { Schema } = mongoose;

const schema = new Schema(
  {
    email: { type: String, required: true, lowercase: true, trim: true },
    name: { type: String, required: true, maxlength: 80 },
    passHash: { type: String, required: true },
    workspace: { type: Schema.Types.ObjectId, ref: 'Workspace' },
    role: { type: String, enum: ['owner', 'member'], default: 'member' },
    mustChange: { type: Boolean, default: false },
    version: { type: Number, default: 0 },
  },
  { timestamps: true },
);

schema.index({ email: 1 }, { unique: true });
schema.index({ workspace: 1 });

export const User = mongoose.model('User', schema);
