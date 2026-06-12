import { useState } from 'react';
import { useUser } from '../context/UserContext';

export default function Onboarding() {
  const { signup, login } = useUser();
  const [mode, setMode] = useState('signup');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const switchMode = (m) => {
    setMode(m);
    setError(null);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!name.trim() || !password || busy) return;
    setBusy(true);
    setError(null);
    try {
      if (mode === 'signup') await signup(name.trim(), password);
      else await login(name.trim(), password);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="onboarding">
      <div className="logo">seekho</div>
      <h1>Learn daily, earn rewards</h1>

      <div className="mode-toggle">
        <button
          type="button"
          className={mode === 'signup' ? 'active' : ''}
          onClick={() => switchMode('signup')}
        >
          Sign up
        </button>
        <button
          type="button"
          className={mode === 'login' ? 'active' : ''}
          onClick={() => switchMode('login')}
        >
          Log in
        </button>
      </div>

      {mode === 'signup' ? (
        <>
          <p className="sub">Your free trial comes with a challenge:</p>
          <ul className="rules">
            <li>
              <span className="rule-icon">🎯</span>
              <span>
                Complete <strong>3 videos a day</strong> to earn <strong>100 points</strong>
              </span>
            </li>
            <li>
              <span className="rule-icon">⏱️</span>
              <span>
                A video counts once you watch <strong>over 70%</strong> of it
              </span>
            </li>
            <li>
              <span className="rule-icon">⚡</span>
              <span>
                Miss a day and your points reset — but <strong>unlocked rewards stay yours</strong>
              </span>
            </li>
          </ul>
        </>
      ) : (
        <p className="sub">Welcome back — pick up your streak where you left off.</p>
      )}

      <form onSubmit={submit}>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Username"
          maxLength={30}
          autoFocus
        />
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={mode === 'signup' ? 'Password (min 4 characters)' : 'Password'}
          maxLength={64}
        />
        <button type="submit" disabled={!name.trim() || !password || busy}>
          {busy ? 'One moment…' : mode === 'signup' ? 'Start free trial' : 'Log in'}
        </button>
      </form>
      {error && <p className="error">{error}</p>}
    </div>
  );
}
