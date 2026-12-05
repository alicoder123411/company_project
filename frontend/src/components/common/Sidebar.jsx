import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  TrendingUp,
  MessageSquareHeart,
  LineChart,
  Newspaper,
  CheckCircle2,
} from 'lucide-react';
import { APP_NAME } from '../../utils/constants.js';
import { useAppContext } from '../../context/AppContext.jsx';

const LINKS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/assets', label: 'Assets', icon: TrendingUp },
  { to: '/sentiment', label: 'Sentiment Analysis', icon: MessageSquareHeart },
  { to: '/predictions', label: 'Predictions', icon: LineChart },
  { to: '/news', label: 'News', icon: Newspaper },
  { to: '/evaluation', label: 'Evaluation', icon: CheckCircle2 },
];

const Sidebar = () => {
  const { sidebarOpen, setSidebarOpen } = useAppContext();

  return (
    <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
      <div className="sidebar-brand">
        <div className="sidebar-brand-title">{APP_NAME}</div>
        <div className="sidebar-brand-sub">HKEX Sentiment &amp; Price Agent</div>
      </div>

      <nav className="sidebar-nav">
        {LINKS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            onClick={() => setSidebarOpen(false)}
          >
            <Icon size={18} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div>Exchange Focus: HKEX</div>
        <div>AI Engine: FastAPI (External)</div>
      </div>
    </aside>
  );
};

export default Sidebar;
