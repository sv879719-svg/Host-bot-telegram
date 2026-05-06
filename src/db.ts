import { JSONFilePreset } from 'lowdb/node';

type Data = {
  users: { telegramId: string; username: string; role: 'admin' | 'user'; plan: 'free' | 'pro' | 'vip'; credits: number; _id: string }[];
  servers: { username: string; password: string; runtime: 'node' | 'python' | 'bash'; userId: string | null; status: 'active' | 'stopped' | 'expired'; _id: string; containerId?: string }[];
};

const defaultData: Data = { users: [], servers: [] };
export const db = await JSONFilePreset<Data>('db.json', defaultData);

export const connectDB = async () => {
    console.log('JSON Database initialized');
};
