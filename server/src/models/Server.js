import mongoose from 'mongoose';

const serverSchema = new mongoose.Schema({
  name: { type: String, required: true },
  country: { type: String, required: true },
  flag: { type: String, default: '' },
  host: { type: String, required: true },
  port: { type: Number, required: true },
  publicKey: { type: String, required: true },
  isActive: { type: Boolean, default: true },
});

export const Server = mongoose.models.Server || mongoose.model('Server', serverSchema);
