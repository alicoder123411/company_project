import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { fetchHealth } from '../services/api.js';

const AppContext = createContext(null);

export const AppProvider = ({ children }) => {
  const [systemHealth, setSystemHealth] = useState(null);
  const [healthError, setHealthError] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const refreshHealth = useCallback(async () => {
    try {
      const res = await fetchHealth();
      setSystemHealth(res.data || null);
      setHealthError(null);
    } catch {
      setSystemHealth(null);
      setHealthError('Backend unreachable');
    }
  }, []);

  useEffect(() => {
    refreshHealth();
  }, [refreshHealth]);

  return (
    <AppContext.Provider
      value={{
        systemHealth,
        healthError,
        refreshHealth,
        sidebarOpen,
        setSidebarOpen,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useAppContext must be used inside AppProvider');
  }
  return ctx;
};

export default AppContext;
