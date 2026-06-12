import { useEffect, useState } from 'react';
import { api } from '../api';
import { useUser } from '../context/UserContext';
import DailyProgressRing from '../components/DailyProgressRing';
import VideoCard from '../components/VideoCard';

export default function Home({ onPlay }) {
  const { userId, summary } = useUser();
  const [videos, setVideos] = useState(null);

  useEffect(() => {
    api.videos(userId).then(setVideos).catch(() => setVideos([]));
  }, [userId, summary.virtualDate, summary.todayCount]);

  const remaining = Math.max(0, summary.required - summary.todayCount);

  return (
    <>
      {summary.resetToday && (
        <div className="banner">
          <strong>Yesterday's goal was missed — points reset to 0.</strong>
          <span>Your unlocked rewards are safe. Start again today!</span>
        </div>
      )}

      <section className="goal-card">
        <DailyProgressRing count={summary.todayCount} required={summary.required} />
        <div className="goal-text">
          <h2>
            {remaining === 0
              ? 'Daily goal complete! 🎉'
              : `${remaining} video${remaining > 1 ? 's' : ''} to go today`}
          </h2>
          <p>Complete {summary.required} videos → +{summary.dailyPoints} points</p>
          <div className="history">
            {summary.history.map((h) => (
              <span
                key={h.date}
                className={`day-dot ${h.met ? 'met' : h.date === summary.virtualDate ? 'today' : 'missed'}`}
                title={`Day ${h.day}: ${h.count}/${summary.required}`}
              >
                {h.day}
              </span>
            ))}
          </div>
        </div>
      </section>

      <h3 className="section-title">Continue learning</h3>
      {!videos ? (
        <div className="loading">Loading videos…</div>
      ) : (
        videos.map((v) => <VideoCard key={v.id} video={v} onPlay={onPlay} />)
      )}
    </>
  );
}
