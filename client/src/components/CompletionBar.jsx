const THRESHOLD = 0.7;

export default function CompletionBar({ rate, completed }) {
  const pct = Math.round(rate * 100);
  return (
    <div className="completion">
      <div className="completion-label">
        {completed ? (
          <span className="completed-text">Completed ✓ — counts toward today's goal</span>
        ) : (
          <span>
            {pct}% watched · {Math.round(THRESHOLD * 100)}% needed
          </span>
        )}
      </div>
      <div className="completion-bar">
        <div
          className={`completion-fill ${completed ? 'done' : ''}`}
          style={{ width: `${pct}%` }}
        />
        <div className="threshold-marker" style={{ left: `${THRESHOLD * 100}%` }} />
      </div>
    </div>
  );
}
