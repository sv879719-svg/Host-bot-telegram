import mongoose, { Schema, Document } from 'mongoose';

export interface IServer extends Document {
  username: string;
  password: string;
  runtime: 'node' | 'python' | 'bash';
  userId: mongoose.Types.ObjectId;
  status: 'active' | 'stopped' | 'expired';
}

const ServerSchema = new Schema({
  username: { type: String, required: true },
  password: { type: String, required: true },
  runtime: { type: String, enum: ['node', 'python', 'bash'], required: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User' },
  status: { type: String, enum: ['active', 'stopped', 'expired'], default: 'stopped' },
});

export const Server = mongoose.model<IServer>('Server', ServerSchema);
