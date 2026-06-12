import { useUser } from '../context/UserContext';

export default function PointsHeader() {
  const { summary } = useUser();
  return (
    <header className="points-header">
      <div className="brand">seekho</div>
      <div className="header-right">
        <span className="day-chip">Day {summary.dayNumber}</span>
        <span className="points-chip" title={`All-time best: ${summary.maxPoints}`}>
          ⚡ {summary.points} pts
        </span>
      </div>
    </header>
  );
}
