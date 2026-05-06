import mongoose, { Schema, Document } from 'mongoose';

export interface IUser extends Document {
  telegramId: string;
  username: string;
  role: 'admin' | 'user';
  plan: 'free' | 'pro' | 'vip';
  credits: number;
}

const UserSchema = new Schema({
  telegramId: { type: String, required: true, unique: true },
  username: String,
  role: { type: String, enum: ['admin', 'user'], default: 'user' },
  plan: { type: String, enum: ['free', 'pro', 'vip'], default: 'free' },
  credits: { type: Number, default: 100 },
});

export const User = mongoose.model<IUser>('User', UserSchema);
