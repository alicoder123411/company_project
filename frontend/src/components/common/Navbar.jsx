import { Menu, RefreshCw } from 'lucide-react';
import { useAppContext } from '../../context/AppContext.jsx';
import StatusBadge from './StatusBadge.jsx';

const Navbar = ({ title = 'Market Sentiment & Price Analytics' }) => {
  const { systemHealth, healthError, refreshHealth, sidebarOpen, setSidebarOpen } =
    useAppContext();

  const dbConnected = systemHealth?.database?.connected;
  const aiReachable = systemHealth?.aiService?.reachable;

  return (
    <header className="navbar">
      <div className="navbar-left">
        <button
          type="button"
          className="navbar-menu-btn"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          aria-label="Toggle navigation"
        >
          <Menu size={18} />
        </button>
        <span style={{ fontWeight: 600, fontSize: '0.95rem' }}>{title}</span>
      </div>

      <div className="navbar-status-group">
        {healthError ? (
          <StatusBadge label="Backend Offline" variant="negative" />
        ) : (
          <>
            <StatusBadge
              label={dbConnected ? 'PostgreSQL Connected' : 'DB Unconfigured'}
              variant={dbConnected ? 'positive' : 'warning'}
            />
            <StatusBadge
              label={aiReachable ? 'AI Service Online' : 'AI Service Pending'}
              variant={aiReachable ? 'positive' : 'neutral'}
            />
          </>
        )}
        <button
          type="button"
          className="btn btn-secondary"
          onClick={refreshHealth}
          title="Refresh system status"
        >
          <RefreshCw size={14} />
          Refresh
        </button>
      </div>
    </header>
  );
};

export default Navbar;
