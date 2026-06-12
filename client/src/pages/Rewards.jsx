import { useEffect, useState } from 'react';
import { api } from '../api';
import { useUser } from '../context/UserContext';
import RewardCard from '../components/RewardCard';

export default function Rewards() {
  const { userId, summary } = useUser();
  const [data, setData] = useState(null);

  useEffect(() => {
    api.rewards(userId).then(setData).catch(() => setData({ maxPoints: 0, rewards: [] }));
  }, [userId, summary.maxPoints, summary.virtualDate]);

  if (!data) return <div className="loading">Loading rewards…</div>;

  const next = data.rewards.find((r) => !r.unlocked);
  const nextProgress = next ? Math.min(1, data.maxPoints / next.pointsRequired) : 1;

  return (
    <>
      <section className="rewards-head">
        <div className="best">
          <span className="best-value">{data.maxPoints}</span>
          <span className="best-label">all-time best points</span>
        </div>
        <p className="rewards-note">
          Rewards unlock on your <strong>best ever</strong> score — a points reset never locks
          them again.
        </p>
        {next && (
          <div className="next-reward">
            <div className="next-bar">
              <div className="next-fill" style={{ width: `${nextProgress * 100}%` }} />
            </div>
            <span>
              {next.pointsRequired - data.maxPoints} pts to «{next.title}»
            </span>
          </div>
        )}
      </section>

      {data.rewards.map((r) => (
        <RewardCard key={r.id} reward={r} />
      ))}
    </>
  );
}
