import Database from 'better-sqlite3';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const DEMO_START_DATE = '2026-01-01';
export const VIDEOS_DIR = path.join(__dirname, 'videos');

export const db = new Database(path.join(__dirname, 'seekho-demo.db'));
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    start_date TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS videos (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    channel TEXT,
    url TEXT NOT NULL,
    thumbnail TEXT,
    duration_seconds REAL NOT NULL
  );

  CREATE TABLE IF NOT EXISTS watch_logs (
    user_id INTEGER NOT NULL,
    video_id TEXT NOT NULL,
    demo_date TEXT NOT NULL,
    bucket INTEGER NOT NULL,
    PRIMARY KEY (user_id, video_id, demo_date, bucket)
  ) WITHOUT ROWID;

  CREATE TABLE IF NOT EXISTS video_completions (
    user_id INTEGER NOT NULL,
    video_id TEXT NOT NULL,
    demo_date TEXT NOT NULL,
    PRIMARY KEY (user_id, video_id, demo_date)
  ) WITHOUT ROWID;

  CREATE TABLE IF NOT EXISTS daily_awards (
    user_id INTEGER NOT NULL,
    demo_date TEXT NOT NULL,
    PRIMARY KEY (user_id, demo_date)
  ) WITHOUT ROWID;

  CREATE TABLE IF NOT EXISTS user_stats (
    user_id INTEGER PRIMARY KEY,
    current_points INTEGER NOT NULL DEFAULT 0,
    max_points INTEGER NOT NULL DEFAULT 0,
    last_evaluated_date TEXT NOT NULL,
    last_reset_date TEXT
  );

  CREATE TABLE IF NOT EXISTS demo_state (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    virtual_date TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS rewards (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    points_required INTEGER NOT NULL,
    icon TEXT NOT NULL
  );
`);

// Migration for DBs created before auth existed, then enforce unique usernames.
const userCols = db.prepare('PRAGMA table_info(users)').all().map((c) => c.name);
if (!userCols.includes('password_hash')) {
  db.exec('ALTER TABLE users ADD COLUMN password_hash TEXT');
}
db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_users_name ON users (name COLLATE NOCASE)');

db.prepare('INSERT OR IGNORE INTO demo_state (id, virtual_date) VALUES (1, ?)').run(DEMO_START_DATE);

// Videos: upsert from the manifest so re-running the download script refreshes the catalog.
const manifestPath = path.join(__dirname, 'videos.json');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const upsertVideo = db.prepare(`
  INSERT INTO videos (id, title, channel, url, thumbnail, duration_seconds)
  VALUES (@id, @title, @channel, @url, @thumbnail, @duration_seconds)
  ON CONFLICT(id) DO UPDATE SET
    title = excluded.title,
    channel = excluded.channel,
    url = excluded.url,
    thumbnail = excluded.thumbnail,
    duration_seconds = excluded.duration_seconds
`);
db.transaction(() => manifest.forEach(v => upsertVideo.run(v)))();

// Placeholder reward catalog — swap titles/thresholds when the real rewards are defined.
if (db.prepare('SELECT COUNT(*) AS c FROM rewards').get().c === 0) {
  const insert = db.prepare(
    'INSERT INTO rewards (title, description, points_required, icon) VALUES (?, ?, ?, ?)'
  );
  db.transaction(() => {
    insert.run('Learner badge', 'Your first century — a badge on your profile', 100, '🥉');
    insert.run('+1 day Seekho Plus', 'One extra day of free trial access', 200, '🎁');
    insert.run('Guru masterclass', 'Unlock an exclusive Seekho Guru masterclass', 300, '🎓');
    insert.run('1 month Seekho Plus', 'A full month of Seekho Plus on us', 500, '🚀');
    insert.run('Super Learner', 'Seekho merch + Super Learner badge', 1000, '🏆');
  })();
}
