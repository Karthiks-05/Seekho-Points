export default function DailyProgressRing({ count, required }) {
  const r = 30;
  const c = 2 * Math.PI * r;
  const frac = Math.min(1, count / required);
  return (
    <svg className="ring" viewBox="0 0 76 76" width="76" height="76">
      <circle cx="38" cy="38" r={r} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="7" />
      <circle
        cx="38"
        cy="38"
        r={r}
        fill="none"
        stroke={frac >= 1 ? '#34d399' : '#ff6a2b'}
        strokeWidth="7"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - frac)}
        transform="rotate(-90 38 38)"
        style={{ transition: 'stroke-dashoffset .5s ease' }}
      />
      <text x="38" y="43" textAnchor="middle" className="ring-text">
        {count}/{required}
      </text>
    </svg>
  );
}
