import TelegramBot from 'node-telegram-bot-api';
import dotenv from 'dotenv';
import { db } from './db.js';
import { runContainer, stopContainer } from './docker.js';

dotenv.config();

const token = process.env.TELEGRAM_BOT_TOKEN;

if (!token) {
  console.error('TELEGRAM_BOT_TOKEN is missing!');
  process.exit(1);
}

const bot = new TelegramBot(token, { polling: true });

bot.onText(/\/start/, async (msg) => {
  const telegramId = msg.from?.id.toString();
  if (!telegramId) return;

  let user = db.data.users.find(u => u.telegramId === telegramId);
  if (!user) {
    user = {
      _id: Date.now().toString(),
      telegramId,
      username: msg.from?.username || 'unknown',
      role: 'user',
      plan: 'free',
      credits: 100,
    };
    db.data.users.push(user);
    await db.write();
    bot.sendMessage(msg.chat.id, 'Welcome! You have been registered with the CloudBot Hosting Platform.');
  } else {
    bot.sendMessage(msg.chat.id, 'Welcome back to the CloudBot Hosting Platform!');
  }
});

bot.onText(/\/addserver (.+) (.+) (.+)/, async (msg, match) => {
  const telegramId = msg.from?.id.toString();
  if (!telegramId) return;

  const admin = db.data.users.find(u => u.telegramId === telegramId && u.role === 'admin');
  if (!admin) {
    bot.sendMessage(msg.chat.id, 'Unauthorized.');
    return;
  }

  const [_, username, password, runtime] = match!;
  
  if (!['node', 'python', 'bash'].includes(runtime)) {
    bot.sendMessage(msg.chat.id, 'Invalid runtime. Use node, python, or bash.');
    return;
  }

  db.data.servers.push({
    _id: Date.now().toString(),
    username,
    password,
    runtime: runtime as 'node' | 'python' | 'bash',
    status: 'stopped',
    userId: null,
  });
  await db.write();

  bot.sendMessage(msg.chat.id, `Server template ${username} created.`);
});

bot.onText(/\/claim (.+) (.+)/, async (msg, match) => {
  const [_, username, password] = match!;
  const telegramId = msg.from?.id.toString();
  if (!telegramId) return;

  const user = db.data.users.find(u => u.telegramId === telegramId);
  if (!user) {
    bot.sendMessage(msg.chat.id, 'Register first with /start.');
    return;
  }

  const server = db.data.servers.find(s => s.username === username && s.password === password && s.userId === null);
  if (!server) {
    bot.sendMessage(msg.chat.id, 'Invalid credentials or server already claimed.');
    return;
  }

  server.userId = user._id;
  await db.write();
  bot.sendMessage(msg.chat.id, `Server ${username} claimed successfully.`);
});

bot.onText(/\/host/, async (msg) => {
  const telegramId = msg.from?.id.toString();
  if (!telegramId) return;

  const user = db.data.users.find(u => u.telegramId === telegramId);
  const server = db.data.servers.find(s => s.userId === user?._id);

  if (!server) {
    bot.sendMessage(msg.chat.id, 'You do not have a server. Claim one first.');
    return;
  }

  if (server.status === 'active') {
    bot.sendMessage(msg.chat.id, 'Server is already active.');
    return;
  }

  bot.sendMessage(msg.chat.id, `Starting server ${server.username}...`);
  
  const image = server.runtime === 'python' ? 'python:3.9-slim' : 'node:16-slim';
  const cmd = server.runtime === 'python' ? ['python', '-u', 'bot.py'] : ['node', 'bot.js'];

  try {
    const containerId = await runContainer(server.username, image, cmd);
    server.containerId = containerId;
    server.status = 'active';
    await db.write();
    bot.sendMessage(msg.chat.id, `Server ${server.username} started successfully.`);
  } catch (error) {
    bot.sendMessage(msg.chat.id, `Failed to start server: ${error}`);
  }
});

bot.onText(/\/stop/, async (msg) => {
  const telegramId = msg.from?.id.toString();
  if (!telegramId) return;

  const user = db.data.users.find(u => u.telegramId === telegramId);
  const server = db.data.servers.find(s => s.userId === user?._id && s.status === 'active');

  if (!server || !server.containerId) {
    bot.sendMessage(msg.chat.id, 'No active server to stop.');
    return;
  }

  bot.sendMessage(msg.chat.id, `Stopping server ${server.username}...`);
  
  const stopped = await stopContainer(server.containerId);
  
  if (stopped) {
    server.status = 'stopped';
    server.containerId = undefined;
    await db.write();
    bot.sendMessage(msg.chat.id, `Server ${server.username} stopped.`);
  } else {
    bot.sendMessage(msg.chat.id, 'Failed to stop server.');
  }
});

bot.on('message', (msg) => {
  if (msg.text && !msg.text.startsWith('/')) {
    console.log('Received:', msg.text);
  }
});

console.log('Telegram Bot started');
