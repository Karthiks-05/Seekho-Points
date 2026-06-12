import { useEffect, useRef } from 'react';
import { api } from '../api';

// Logs each 5-second window of the video only once the user has actually
// watched it through — entering a window gives no credit, and windows jumped
// over by a seek are never logged. Watched time is accumulated per window
// (across revisits and pauses), and the window is sent when its accumulated
// time covers the window minus a small tolerance for timeupdate granularity.
// Driven by content time, so higher playback speeds still log one heartbeat
// per 5s of content.
const WINDOW = 5;
const TOLERANCE = 0.5;

export function useHeartbeat(videoRef, userId, videoId, onUpdate) {
  const state = useRef(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    const s = (state.current = { lastTime: el.currentTime, watched: {}, sent: new Set() });

    // Spread the span [from, to) of just-played content over the 5s windows
    // it covers, and log any window whose accumulated watch time now spans it.
    const credit = (from, to) => {
      const duration = el.duration || Infinity;
      let a = from;
      while (a < to) {
        const w = Math.floor(a / WINDOW);
        const end = Math.min((w + 1) * WINDOW, to);
        s.watched[w] = (s.watched[w] || 0) + (end - a);
        const windowLen = Math.min(WINDOW, duration - w * WINDOW);
        if (!s.sent.has(w) && s.watched[w] >= windowLen - TOLERANCE) {
          s.sent.add(w);
          api.heartbeat(userId, videoId, w).then(onUpdate).catch(() => {});
        }
        a = end;
      }
    };

    const onTimeUpdate = () => {
      const t = el.currentTime;
      const delta = t - s.lastTime;
      // A jump bigger than playback could produce between two timeupdate
      // events is a seek — credit nothing for the jumped span.
      const seekGuard = Math.max(2, el.playbackRate * 0.75);
      if (delta > 0 && delta < seekGuard && !el.paused && !document.hidden) {
        credit(s.lastTime, t);
      }
      s.lastTime = t;
    };

    const sync = () => {
      s.lastTime = el.currentTime;
    };

    el.addEventListener('timeupdate', onTimeUpdate);
    el.addEventListener('seeked', sync);
    return () => {
      el.removeEventListener('timeupdate', onTimeUpdate);
      el.removeEventListener('seeked', sync);
    };
  }, [videoRef, userId, videoId, onUpdate]);
}
