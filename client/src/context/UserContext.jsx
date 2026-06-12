import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api';

const STORAGE_KEY = 'seekho_demo_user';
const Ctx = createContext(null);

export function UserProvider({ children }) {
  const [userId, setUserId] = useState(() => localStorage.getItem(STORAGE_KEY));
  const [summary, setSummary] = useState(null);

  const resetLocal = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setUserId(null);
    setSummary(null);
  }, []);

  const refresh = useCallback(async () => {
    if (!userId) return;
    try {
      setSummary(await api.summary(userId));
    } catch {
      resetLocal(); // user no longer exists (demo was reset) — back to onboarding
    }
  }, [userId, resetLocal]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const adopt = useCallback((user) => {
    localStorage.setItem(STORAGE_KEY, String(user.id));
    setUserId(String(user.id));
  }, []);

  const signup = useCallback(
    async (name, password) => adopt(await api.signup(name, password)),
    [adopt]
  );

  const login = useCallback(
    async (name, password) => adopt(await api.login(name, password)),
    [adopt]
  );

  // Heartbeat replies carry fresh points/progress — push them straight into
  // the shared summary so the header updates without extra requests.
  const applyHeartbeat = useCallback((d) => {
    setSummary((s) =>
      s ? { ...s, points: d.points, maxPoints: d.maxPoints, todayCount: d.dailyCount } : s
    );
  }, []);

  return (
    <Ctx.Provider value={{ userId, summary, refresh, signup, login, applyHeartbeat, resetLocal }}>
      {children}
    </Ctx.Provider>
  );
}

export const useUser = () => useContext(Ctx);
