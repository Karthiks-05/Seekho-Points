# Seekho trial rewards demo

Demo of a gamified points feature for new (trial) users: complete **3 videos a
day** (>70% watched, tracked via 5-second heartbeats) to earn **100 points**;
miss a day and points reset to 0, but **rewards unlock on your all-time best**
so a reset never takes them away. See [PLAN.md](PLAN.md) for the full design.

## Run it

```sh
npm install            # root (concurrently)
npm --prefix server install
npm --prefix client install
npm run dev            # server on :3001, app on http://localhost:5173
```

## Videos

Real videos from the Seekho App YouTube channel, stored locally in
`server/videos/` and served by Express. To (re)fetch:

```sh
npm run videos         # needs yt-dlp + ffmpeg (brew install yt-dlp ffmpeg)
```

This also rebuilds `server/videos.json` (titles, thumbnails, ffprobe-measured
durations), which seeds the DB on server start.

## Accounts

The landing page offers **Sign up** (username + password, starts a fresh trial)
and **Log in** (resume an existing account, points/streak intact). Usernames
are unique (case-insensitive) — signing up with a taken name is rejected.
Passwords are scrypt-hashed; sessions are just the user id in localStorage
(fine for a demo, not production auth). Use **Switch user** in the demo panel
to log out and demo multiple users side by side.

## Demo controls

The floating 🛠 button in the app drives a **virtual clock** (the backend never
uses real time):

- **Next day** — advance one day (build a streak: 3 completions/day → +100/day)
- **Skip 2 days (force reset)** — the missed day fails the goal → points reset
  to 0, while the Rewards tab stays unlocked (max-points rule)
- **Reset demo** — wipe all data, back to day 1 and onboarding

In the player, the **demo speed** buttons (up to 8×) finish videos fast while
keeping the heartbeat math honest (one log per 5s of content).

## How completion is computed

The video is divided into 5-second windows. The frontend accumulates watch
time per window and logs a window only once it has been **watched through**
(entering a window gives no credit; windows jumped over by a seek are never
logged; duplicates are deduped by a unique index). Backend:
`rate = watched_windows × 5 / duration`; completed when rate > 70%. The +100
is awarded on the heartbeat that lands the 3rd completion of the day. Day
rollovers are evaluated lazily on each request — no cron.
