# Seekho Trial-User Rewards Demo — Plan

A web app demoing a gamified points/rewards feature for new (trial) users:
watch videos → earn daily points → unlock rewards. Built to be shown live, so
it includes a **demo clock** to simulate multiple days in seconds.

## 1. Feature rules (as specified, with clarifications)

1. **Heartbeat tracking** — while a video is playing, the frontend pings the
   backend every 5 seconds of *actual playback*.
2. **Completion rate** — `(number of 5-second logs × 5) ÷ video duration`.
   - Note: the literal spec says "number of logs ÷ duration", but that can
     never reach 70% (a fully watched 60s video gives 12 logs / 60 = 20%).
     The intended metric is *logged watch-seconds ÷ duration*.
   - We count **distinct** 5-second buckets (`floor(currentTime / 5)`), so
     rewatching the same 10 seconds in a loop doesn't inflate the rate, and
     skipping ahead doesn't grant credit for unwatched segments.
3. **Completed** = completion rate > 70%.
4. **Daily goal** — complete **3 videos in a day → +100 points** (awarded the
   moment the 3rd completion lands, for instant feedback). The same video
   completed twice in one day counts once.
5. **Reset rule** — any day the user fails to hit 3 completions (including
   days they never opened the app), **current points reset to 0**.
6. **Rewards** — unlocked by **`max_points` (lifetime peak)**, not current
   points, so a reset never re-locks a reward. Reward catalog is placeholder
   (thresholds 100 / 300 / 500 / 1000) until the real rewards are defined.

## 2. Stack

| Layer    | Choice                          | Why |
|----------|---------------------------------|-----|
| Frontend | React + Vite + Tailwind         | Fast to build, mobile-frame UI to mimic the app |
| Backend  | Node.js + Express               | Trivial heartbeat endpoint, one process |
| DB       | SQLite (better-sqlite3)         | Zero setup, survives restarts, inspectable during demo |

## 3. Data model

```
users           id, name, created_at
videos          id, title, url, thumbnail_url, duration_seconds
watch_logs      user_id, video_id, demo_date, bucket   UNIQUE(user_id, video_id, demo_date, bucket)
video_completions user_id, video_id, demo_date          UNIQUE(user_id, video_id, demo_date)
user_stats      user_id, current_points, max_points, last_evaluated_date
demo_state      virtual_date (single row — the demo clock)
rewards         id, title, description, points_required, icon
```

- `watch_logs` dedupes heartbeats via the unique constraint (`INSERT OR IGNORE`).
- Reward unlocks are *computed* (`max_points >= points_required`) — no claims
  table needed for the demo.

## 4. Core logic

**Heartbeat (frontend)** — on the `<video>` element, a 5s interval runs only
while `playing && !document.hidden`. Each tick POSTs
`{userId, videoId, bucket: floor(currentTime/5)}`. Pause/seek/tab-hide stops it.

**Heartbeat (backend)** — `POST /api/heartbeat`:
1. `INSERT OR IGNORE` into `watch_logs` (keyed to today's *demo date*).
2. Recompute rate = `distinct_buckets × 5 / duration`.
3. If rate > 0.7 and not already completed today → insert completion.
4. If that makes 3 completions today → `current_points += 100`,
   `max_points = max(max_points, current_points)`.
5. Respond with `{rate, completedToday, dailyCount, points, justEarned}` so
   the UI updates live off the heartbeat response — no extra polling.

**Day rollover (lazy, no cron)** — every request first calls `evaluateDays()`:
for each demo day between `last_evaluated_date` and yesterday, if completions
< 3 → `current_points = 0`. Then set `last_evaluated_date = today`. Skipped
days naturally fail and reset — matching the spec.

## 5. API

```
POST /api/users                  start a trial (name only, no auth)
GET  /api/users/:id/summary      points, max points, today 0/3, history
GET  /api/videos                 catalog with per-video progress today
POST /api/heartbeat              the 5-second tracker
GET  /api/rewards?userId=        catalog + unlocked flags (vs max_points)

POST /api/demo/advance-day       move demo clock +1 day (triggers evaluation)
POST /api/demo/skip-days {n}     jump ahead n days (forces the reset case)
POST /api/demo/reset             wipe user data, clock back to day 1
GET  /api/demo/state             current virtual date
```

## 6. Frontend screens

1. **Onboarding** — enter a name → trial user created ("Your free trial has
   started — earn points to unlock rewards!").
2. **Home / video feed** — header with points balance + "Today: 1/3 videos"
   progress ring; video cards with thumbnails and per-video completion %.
3. **Player** — video with live completion bar (70% threshold marked),
   "Completed ✓" toast, confetti + "+100 points!" on the 3rd completion.
4. **Rewards tab** — cards locked/unlocked against `max_points`, with a
   caption like "Unlocked with your all-time best: 300 pts" to showcase the
   never-locked-out rule.
5. **Demo control panel** — floating drawer: virtual-date display,
   *Next day*, *Skip a day (trigger reset)*, *Reset demo*, plus a per-video
   *2× / 8× speed* toggle so 3 videos finish in under a minute on stage.

## 7. Getting actual videos — Seekho YouTube channel

Content source: the official **Seekho App** channel
(`youtube.com/channel/UCRvGwuCEGc68podaDhA9MXA`) — short Hindi edutainment
videos, exactly what the real app serves. Two ways to use it:

**Path A (recommended): download the videos, serve locally as MP4s.**
Keeps the native HTML5 `<video>` player (exact `currentTime`/`duration`,
trivial heartbeats) and the demo works offline.

- Best source: get the original files from the Seekho content team / CMS.
- Otherwise pull them from the channel with `yt-dlp` (fine for an internal
  demo of the company's own content):
  ```sh
  yt-dlp -f "bv*[ext=mp4][height<=720]+ba[ext=m4a]/b[ext=mp4]" \
    --merge-output-format mp4 -o "server/videos/%(title).50s.mp4" \
    --playlist-items 1-8 <channel-or-playlist URL>
  ```
- Grab thumbnails too (`--write-thumbnail`) for the feed cards.
- Seed `duration_seconds` per file via `ffprobe`; prefer videos ≤ ~3 min
  (a 60s video ≈ 9 heartbeats to complete — ideal live-demo pace).
- Serve via `express.static('/videos')` (supports range requests/seeking).

**Path B: embed via YouTube IFrame Player API.** Streams straight from the
channel, no files to manage. Poll `player.getCurrentTime()` every 5s while
`getPlayerState() === PLAYING` and send the identical heartbeat;
`getDuration()` supplies the duration. Trade-offs: needs network on stage,
muted autoplay only, less styling control, and YouTube UI (related videos,
seek bar) sits inside the iframe. Backend is unchanged either way — only the
player component differs, so Path A can fall back to Path B easily.

## 8. Simulating the multi-day streak

The backend never uses the real date; **all date logic reads
`demo_state.virtual_date`**. The demo panel drives it:

- **Happy path:** complete 3 videos (day 1, +100) → *Next day* → complete 3
  more (+100, total 200) → rewards at 100/200 thresholds unlock.
- **Reset path:** *Next day*, complete only 1 video, *Next day* again → lazy
  evaluation sees yesterday had 1/3 → **current points → 0**, but the Rewards
  tab stays unlocked because `max_points` is untouched. This is the money
  shot of the demo.
- **Skip path:** *Skip a day* jumps the clock 2 days; the missed day counts
  as a failure → reset.
- A **seed script** (`npm run seed:history`) can also backfill watch_logs for
  past virtual days to start the demo mid-streak without clicking through.

Playback-speed toggle (`video.playbackRate = 8`) + a heartbeat interval that
scales with rate (still one log per 5s of *content*) keeps the demo honest
while finishing videos in seconds.

## 9. Build order

1. Scaffold (Vite + Express + SQLite), seed videos & rewards.
2. Heartbeat endpoint + completion/points logic + lazy day evaluation.
3. Player page with heartbeat loop.
4. Home feed + points header.
5. Rewards tab (max-points unlocks).
6. Demo control panel + demo-clock endpoints.
7. Polish: confetti, toasts, mobile frame, reset-day banner ("You missed
   yesterday's goal — points reset, but your rewards are safe!").
