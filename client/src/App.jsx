import { useState } from 'react';
import { useUser } from './context/UserContext';
import Onboarding from './pages/Onboarding';
import Home from './pages/Home';
import Player from './pages/Player';
import Rewards from './pages/Rewards';
import PointsHeader from './components/PointsHeader';
import DemoPanel from './components/DemoPanel';

export default function App() {
  const { userId, summary } = useUser();
  const [tab, setTab] = useState('home');
  const [playing, setPlaying] = useState(null);

  if (!userId) {
    return (
      <div className="phone">
        <Onboarding />
      </div>
    );
  }

  return (
    <div className="phone">
      {!summary ? (
        <div className="loading">Loading…</div>
      ) : playing ? (
        <Player video={playing} onBack={() => setPlaying(null)} />
      ) : (
        <>
          <PointsHeader />
          <main className="screen">
            {tab === 'home' ? <Home onPlay={setPlaying} /> : <Rewards />}
          </main>
          <nav className="tabbar">
            <button className={tab === 'home' ? 'active' : ''} onClick={() => setTab('home')}>
              <span className="tab-icon">▶</span> Learn
            </button>
            <button
              className={tab === 'rewards' ? 'active' : ''}
              onClick={() => setTab('rewards')}
            >
              <span className="tab-icon">🏆</span> Rewards
            </button>
          </nav>
        </>
      )}
      <DemoPanel onAfterChange={() => setPlaying(null)} />
    </div>
  );
}
