import { useCallback, useRef, useState } from 'react';
import { useUser } from '../context/UserContext';
import { useHeartbeat } from '../hooks/useHeartbeat';
import CompletionBar from '../components/CompletionBar';
import ConfettiToast from '../components/ConfettiToast';

const SPEEDS = [1, 2, 4, 8];

export default function Player({ video, onBack }) {
  const { userId, applyHeartbeat } = useUser();
  const videoRef = useRef(null);
  const [progress, setProgress] = useState(video.progress);
  const [toast, setToast] = useState(null);
  const [speed, setSpeed] = useState(1);

  const onUpdate = useCallback(
    (d) => {
      if (!d || d.videoId !== video.id) return;
      setProgress({ rate: d.rate, completed: d.completed });
      applyHeartbeat(d);
      if (d.justEarned100) {
        setToast({ kind: 'earned', key: Date.now() });
      } else if (d.justCompleted) {
        setToast({ kind: 'completed', count: d.dailyCount, required: d.required, key: Date.now() });
      }
    },
    [video.id, applyHeartbeat]
  );

  useHeartbeat(videoRef, userId, video.id, onUpdate);

  const setRate = (r) => {
    setSpeed(r);
    if (videoRef.current) videoRef.current.playbackRate = r;
  };

  return (
    <div className="player">
      <header className="player-header">
        <button className="back" onClick={onBack} aria-label="Back">
          ←
        </button>
        <h2>{video.title}</h2>
      </header>

      <video
        ref={videoRef}
        src={video.url}
        poster={video.thumbnail || undefined}
        controls
        autoPlay
        playsInline
      />

      <div className="player-body">
        <CompletionBar rate={progress.rate} completed={progress.completed} />
        <div className="speeds">
          <span className="speeds-label">Demo speed</span>
          {SPEEDS.map((r) => (
            <button
              key={r}
              className={speed === r ? 'active' : ''}
              onClick={() => setRate(r)}
            >
              {r}×
            </button>
          ))}
        </div>
        <p className="hint">
          Only 5-second windows you fully watch are counted — skipped windows don't log.
        </p>
      </div>

      {toast && <ConfettiToast key={toast.key} {...toast} onDone={() => setToast(null)} />}
    </div>
  );
}
