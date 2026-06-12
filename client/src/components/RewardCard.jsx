export default function RewardCard({ reward }) {
  return (
    <div className={`reward-card ${reward.unlocked ? 'unlocked' : 'locked'}`}>
      <span className="reward-icon">{reward.unlocked ? reward.icon : '🔒'}</span>
      <div className="reward-meta">
        <h4>{reward.title}</h4>
        <p>{reward.description}</p>
      </div>
      <span className="reward-points">{reward.pointsRequired} pts</span>
    </div>
  );
}
