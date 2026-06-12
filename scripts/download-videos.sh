#!/usr/bin/env bash
# Downloads short videos from the Seekho App YouTube channel into server/videos/
# along with thumbnails and metadata, then builds server/videos.json via
# scripts/build-manifest.py. Re-running skips files already downloaded.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT_DIR="$ROOT/server/videos"
CHANNEL_URL="https://www.youtube.com/channel/UCRvGwuCEGc68podaDhA9MXA/videos"
MAX_VIDEOS="${MAX_VIDEOS:-6}"
# Demo pacing: completion needs >70% watch time, so keep videos 1–7 minutes.
DURATION_FILTER="duration > 60 & duration < 400"

mkdir -p "$OUT_DIR"

# --max-downloads makes yt-dlp exit 101 when the cap is hit; that's success here.
yt-dlp \
  -f "bv*[ext=mp4][height<=720]+ba[ext=m4a]/b[ext=mp4]" \
  --merge-output-format mp4 \
  --match-filter "$DURATION_FILTER" \
  --max-downloads "$MAX_VIDEOS" \
  --playlist-items 1-60 \
  --write-thumbnail --convert-thumbnails jpg \
  --write-info-json \
  --no-overwrites \
  -o "$OUT_DIR/%(id)s.%(ext)s" \
  "$CHANNEL_URL" || [ $? -eq 101 ]

python3 "$ROOT/scripts/build-manifest.py"
