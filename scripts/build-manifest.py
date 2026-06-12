#!/usr/bin/env python3
"""Builds server/videos.json from the downloaded MP4s.

For each server/videos/<id>.mp4, reads the title from yt-dlp's <id>.info.json
and measures the real duration with ffprobe (the source of truth for the
completion-rate math). The app's seed step imports this manifest.
"""
import json
import re
import subprocess
from pathlib import Path

VIDEOS_DIR = Path(__file__).resolve().parent.parent / "server" / "videos"
MANIFEST = VIDEOS_DIR.parent / "videos.json"


def ffprobe_duration(path: Path) -> float:
    out = subprocess.check_output([
        "ffprobe", "-v", "error",
        "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1",
        str(path),
    ])
    return float(out.strip())


def clean_title(title: str) -> str:
    title = re.sub(r"#\w+", "", title)          # drop hashtags
    title = re.sub(r"\|\s*ft\..*$", "", title)  # drop "| ft. <guru>" credit
    title = re.sub(r"\s{2,}", " ", title)
    return title.strip(" |")


def main() -> None:
    entries = []
    for mp4 in sorted(VIDEOS_DIR.glob("*.mp4")):
        vid = mp4.stem
        info_path = VIDEOS_DIR / f"{vid}.info.json"
        info = json.loads(info_path.read_text()) if info_path.exists() else {}
        thumb = VIDEOS_DIR / f"{vid}.jpg"
        entries.append({
            "id": vid,
            "title": clean_title(info.get("title", vid)),
            "channel": info.get("channel", "Seekho App"),
            "url": f"/videos/{vid}.mp4",
            "thumbnail": f"/videos/{vid}.jpg" if thumb.exists() else None,
            "duration_seconds": round(ffprobe_duration(mp4), 1),
        })

    MANIFEST.write_text(json.dumps(entries, indent=2, ensure_ascii=False) + "\n")
    print(f"Wrote {MANIFEST} with {len(entries)} videos:")
    for e in entries:
        mins, secs = divmod(int(e["duration_seconds"]), 60)
        print(f"  {mins}:{secs:02d}  {e['title']}")


if __name__ == "__main__":
    main()
