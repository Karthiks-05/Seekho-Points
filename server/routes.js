import { Router } from 'express';
import { db } from './db.js';
import { hashPassword, verifyPassword } from './auth.js';
import { getToday, dayNumber, advanceDays, resetClock } from './demoClock.js';
import {
  evaluateDays,
  recordHeartbeat,
  getSummary,
  getVideosWithProgress,
  getRewardsFor,
} from './gameLogic.js';

export const api = Router();

// Settle any pending day rollovers before the request-specific logic runs.
api.use((req, res, next) => {
  const userId = req.body?.userId ?? req.query?.userId ?? req.params?.id;
  if (userId) evaluateDays(Number(userId));
  next();
});

api.post('/users', (req, res) => {
  const name = (req.body?.name || '').trim();
  const password = req.body?.password || '';
  if (!name) return res.status(400).json({ error: 'Username is required' });
  if (password.length < 4) {
    return res.status(400).json({ error: 'Password must be at least 4 characters' });
  }
  const existing = db
    .prepare('SELECT id FROM users WHERE name = ? COLLATE NOCASE')
    .get(name);
  if (existing) {
    return res.status(409).json({ error: 'That username is already taken — log in instead?' });
  }
  const today = getToday();
  const { lastInsertRowid: id } = db
    .prepare('INSERT INTO users (name, start_date, password_hash) VALUES (?, ?, ?)')
    .run(name, today, hashPassword(password));
  db.prepare(
    'INSERT INTO user_stats (user_id, last_evaluated_date) VALUES (?, ?)'
  ).run(id, today);
  res.status(201).json({ id: Number(id), name });
});

api.post('/login', (req, res) => {
  const name = (req.body?.name || '').trim();
  const password = req.body?.password || '';
  const user = db
    .prepare('SELECT id, name, password_hash FROM users WHERE name = ? COLLATE NOCASE')
    .get(name);
  if (!user || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: 'Wrong username or password' });
  }
  res.json({ id: user.id, name: user.name });
});

api.get('/users/:id/summary', (req, res) => {
  const summary = getSummary(Number(req.params.id));
  if (!summary) return res.status(404).json({ error: 'unknown user' });
  res.json(summary);
});

api.get('/videos', (req, res) => {
  res.json(getVideosWithProgress(Number(req.query.userId) || 0));
});

api.post('/heartbeat', (req, res) => {
  const { userId, videoId, bucket } = req.body || {};
  if (!db.prepare('SELECT 1 FROM users WHERE id = ?').get(Number(userId))) {
    return res.status(404).json({ error: 'unknown user' });
  }
  const result = recordHeartbeat(Number(userId), String(videoId), bucket);
  if (result.error) return res.status(404).json(result);
  res.json(result);
});

api.get('/rewards', (req, res) => {
  res.json(getRewardsFor(Number(req.query.userId) || 0));
});

api.get('/demo/state', (req, res) => {
  const today = getToday();
  res.json({ virtualDate: today, dayNumber: dayNumber(today) });
});

api.post('/demo/advance', (req, res) => {
  const days = Math.max(1, Math.min(30, Math.trunc(Number(req.body?.days) || 1)));
  const today = advanceDays(days);
  res.json({ virtualDate: today, dayNumber: dayNumber(today) });
});

api.post('/demo/reset', (req, res) => {
  db.transaction(() => {
    for (const table of ['watch_logs', 'video_completions', 'daily_awards', 'user_stats', 'users']) {
      db.prepare(`DELETE FROM ${table}`).run();
    }
    resetClock();
  })();
  res.json({ virtualDate: getToday(), dayNumber: 1 });
});
