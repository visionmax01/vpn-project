import mongoose from 'mongoose';

const sessionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    serverId: { type: mongoose.Schema.Types.ObjectId, ref: 'Server', required: true },
    clientPublicKey: { type: String, required: true },
    clientPrivateKey: { type: String, required: true },
    assignedIP: { type: String, required: true },
    connectedAt: { type: Date, default: Date.now },
    disconnectedAt: { type: Date, default: null },
    bytesUsed: { type: Number, default: 0 },
    lastRx: { type: Number, default: 0 },
    lastTx: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['active', 'disconnected'],
      default: 'active',
      index: true,
    },
  },
  { timestamps: true }
);

sessionSchema.index({ userId: 1, status: 1 });
sessionSchema.index({ clientPublicKey: 1, status: 1 });

export const Session = mongoose.models.Session || mongoose.model('Session', sessionSchema);
