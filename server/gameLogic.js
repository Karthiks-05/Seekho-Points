import { db } from './db.js';
import { getToday, addDays, dayNumber } from './demoClock.js';

export const REQUIRED_PER_DAY = 3;
export const DAILY_POINTS = 100;
export const COMPLETION_THRESHOLD = 0.7;

const getStats = db.prepare('SELECT * FROM user_stats WHERE user_id = ?');
const countCompletions = db.prepare(
  'SELECT COUNT(*) AS c FROM video_completions WHERE user_id = ? AND demo_date = ?'
);

// Settles every virtual day between the last evaluation and "today": any day
// with fewer than 3 completions zeroes current points. Runs lazily at the top
// of every user-scoped request, so no scheduler is needed — advancing the demo
// clock is enough.
export function evaluateDays(userId) {
  const stats = getStats.get(userId);
  if (!stats) return null;
  const today = getToday();
  if (stats.last_evaluated_date >= today) return stats;

  let points = stats.current_points;
  let resetOn = null;
  for (let d = stats.last_evaluated_date; d < today; d = addDays(d, 1)) {
    if (countCompletions.get(userId, d).c < REQUIRED_PER_DAY) {
      if (points > 0) resetOn = today;
      points = 0;
    }
  }
  db.prepare(`
    UPDATE user_stats
    SET current_points = ?, last_evaluated_date = ?,
        last_reset_date = COALESCE(?, last_reset_date)
    WHERE user_id = ?
  `).run(points, today, resetOn, userId);
  return getStats.get(userId);
}

function progressFor(userId, video, date) {
  const logs = db.prepare(
    'SELECT COUNT(*) AS c FROM watch_logs WHERE user_id = ? AND video_id = ? AND demo_date = ?'
  ).get(userId, video.id, date).c;
  const rate = Math.min(1, (logs * 5) / video.duration_seconds);
  const completed = !!db.prepare(
    'SELECT 1 FROM video_completions WHERE user_id = ? AND video_id = ? AND demo_date = ?'
  ).get(userId, video.id, date);
  return { rate, completed };
}

export const recordHeartbeat = db.transaction((userId, videoId, rawBucket) => {
  const video = db.prepare('SELECT * FROM videos WHERE id = ?').get(videoId);
  if (!video) return { error: 'unknown video' };
  const today = getToday();

  const maxBucket = Math.floor(video.duration_seconds / 5);
  const bucket = Math.max(0, Math.min(Math.trunc(Number(rawBucket) || 0), maxBucket));
  db.prepare(
    'INSERT OR IGNORE INTO watch_logs (user_id, video_id, demo_date, bucket) VALUES (?, ?, ?, ?)'
  ).run(userId, videoId, today, bucket);

  const { rate, completed: alreadyCompleted } = progressFor(userId, video, today);
  let justCompleted = false;
  let justEarned100 = false;

  if (!alreadyCompleted && rate > COMPLETION_THRESHOLD) {
    db.prepare(
      'INSERT INTO video_completions (user_id, video_id, demo_date) VALUES (?, ?, ?)'
    ).run(userId, videoId, today);
    justCompleted = true;
  }

  const dailyCount = countCompletions.get(userId, today).c;
  if (justCompleted && dailyCount >= REQUIRED_PER_DAY) {
    const awarded = db.prepare(
      'SELECT 1 FROM daily_awards WHERE user_id = ? AND demo_date = ?'
    ).get(userId, today);
    if (!awarded) {
      db.prepare('INSERT INTO daily_awards (user_id, demo_date) VALUES (?, ?)').run(userId, today);
      db.prepare(`
        UPDATE user_stats
        SET current_points = current_points + ?,
            max_points = MAX(max_points, current_points + ?)
        WHERE user_id = ?
      `).run(DAILY_POINTS, DAILY_POINTS, userId);
      justEarned100 = true;
    }
  }

  const stats = getStats.get(userId);
  return {
    videoId,
    rate,
    completed: alreadyCompleted || justCompleted,
    justCompleted,
    justEarned100,
    dailyCount,
    required: REQUIRED_PER_DAY,
    points: stats.current_points,
    maxPoints: stats.max_points,
  };
});

export function getSummary(userId) {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  if (!user) return null;
  const stats = evaluateDays(userId);
  const today = getToday();

  const history = [];
  for (let i = 6; i >= 0; i--) {
    const d = addDays(today, -i);
    if (d < user.start_date) continue;
    const c = countCompletions.get(userId, d).c;
    history.push({ date: d, day: dayNumber(d), count: c, met: c >= REQUIRED_PER_DAY });
  }

  return {
    user: { id: user.id, name: user.name },
    virtualDate: today,
    dayNumber: dayNumber(today),
    points: stats.current_points,
    maxPoints: stats.max_points,
    todayCount: countCompletions.get(userId, today).c,
    required: REQUIRED_PER_DAY,
    dailyPoints: DAILY_POINTS,
    resetToday: stats.last_reset_date === today && stats.current_points === 0,
    history,
  };
}

export function getVideosWithProgress(userId) {
  const today = getToday();
  return db.prepare('SELECT * FROM videos ORDER BY duration_seconds').all().map(v => ({
    id: v.id,
    title: v.title,
    channel: v.channel,
    url: v.url,
    thumbnail: v.thumbnail,
    durationSeconds: v.duration_seconds,
    progress: progressFor(userId, v, today),
  }));
}

export function getRewardsFor(userId) {
  const stats = evaluateDays(userId);
  const maxPoints = stats ? stats.max_points : 0;
  const rewards = db.prepare('SELECT * FROM rewards ORDER BY points_required').all().map(r => ({
    id: r.id,
    title: r.title,
    description: r.description,
    pointsRequired: r.points_required,
    icon: r.icon,
    unlocked: maxPoints >= r.points_required,
  }));
  return { maxPoints, rewards };
}
