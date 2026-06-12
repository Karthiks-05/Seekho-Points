function fmtDuration(s) {
  const m = Math.floor(s / 60);
  const sec = Math.round(s % 60);
  return `${m}:${String(sec).padStart(2, '0')}`;
}

export default function VideoCard({ video, onPlay }) {
  const pct = Math.round(video.progress.rate * 100);
  return (
    <button className="video-card" onClick={() => onPlay(video)}>
      <div className="thumb">
        {video.thumbnail && <img src={video.thumbnail} alt="" loading="lazy" />}
        <span className="duration">{fmtDuration(video.durationSeconds)}</span>
        {video.progress.completed && <span className="done-chip">✓ Completed</span>}
      </div>
      <div className="video-meta">
        <h4>{video.title}</h4>
        <span className="channel">{video.channel}</span>
        {pct > 0 && !video.progress.completed && (
          <div className="mini-progress">
            <div className="mini-fill" style={{ width: `${pct}%` }} />
          </div>
        )}
      </div>
    </button>
  );
}
