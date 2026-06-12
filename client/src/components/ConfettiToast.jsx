import { useEffect } from 'react';

const COLORS = ['#ff6a2b', '#8b5cf6', '#34d399', '#fbbf24', '#60a5fa', '#f472b6'];

export default function ConfettiToast({ kind, count, required, onDone }) {
  useEffect(() => {
    const t = setTimeout(onDone, 3200);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <div className="toast-layer">
      {kind === 'earned' &&
        Array.from({ length: 36 }).map((_, i) => (
          <span
            key={i}
            className="confetti"
            style={{
              left: `${(i * 47) % 100}%`,
              background: COLORS[i % COLORS.length],
              animationDelay: `${(i % 12) * 0.07}s`,
            }}
          />
        ))}
      <div className={`toast ${kind}`}>
        {kind === 'earned' ? (
          <>
            <strong>+100 points!</strong>
            <span>Daily goal complete 🎉</span>
          </>
        ) : (
          <>
            <strong>Video completed ✓</strong>
            <span>
              {count}/{required} today
            </span>
          </>
        )}
      </div>
    </div>
  );
}
