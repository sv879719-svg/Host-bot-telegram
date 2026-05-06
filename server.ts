import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import { connectDB } from './src/db.js';
import './src/bot.js'; // Start bot

dotenv.config();

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

async function startServer() {
  await connectDB();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
