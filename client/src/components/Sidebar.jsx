// src/components/Sidebar.jsx
import { useAuth } from '../context/AuthContext';

const LEVELS = [
  { min: 0,    max: 200,  name: 'Beginner',   avatar: '🎓' },
  { min: 200,  max: 500,  name: 'Consistent', avatar: '💪' },
  { min: 500,  max: 1000, name: 'Disciplined',avatar: '🎯' },
  { min: 1000, max: 2000, name: 'Focused',    avatar: '🔥' },
  { min: 2000, max: 4000, name: 'Elite',      avatar: '⚡' },
  { min: 4000, max: 8000, name: 'Master',     avatar: '🏆' },
  { min: 8000, max: Infinity, name: 'Legend', avatar: '👑' }
];

function getLevel(xp) {
  return LEVELS.find(l => xp >= l.min && xp < l.max) || LEVELS[LEVELS.length - 1];
}

const NAV_ITEMS = [
  { id: 'dashboard', icon: '🏠', label: 'Dashboard' },
  { id: 'habits',    icon: '✅', label: 'My Habits' },
  { id: 'weekly',    icon: '📅', label: 'Weekly Review' },
  { id: 'monthly',   icon: '📊', label: 'Analytics' },
  { id: 'rewards',   icon: '🏆', label: 'Rewards' },
];

export default function Sidebar({ activeView, onNavigate, collapsed, onToggle, mobileOpen, onCloseMobile, xp }) {
  const { user, logout } = useAuth();

  const lvl     = getLevel(xp);
  const lvlIdx  = LEVELS.indexOf(lvl);
  const nextLvl = LEVELS[lvlIdx + 1] || { ...lvl, max: lvl.min + 1000 };
  const pct     = Math.min(100, ((xp - lvl.min) / (nextLvl.max - lvl.min)) * 100);

  const sidebarClass = `sidebar${collapsed ? ' collapsed' : ''}${mobileOpen ? ' mobile-open' : ''}`;

  return (
    <aside className={sidebarClass} aria-label="Main navigation">
      <div className="sidebar-header">
        <div className="logo">
          <div className="logo-icon">⚡</div>
          {!collapsed && <span className="logo-text">HabitFlow</span>}
        </div>
        <button className="sidebar-toggle desktop-only" onClick={onToggle} title="Toggle Sidebar">☰</button>
        <button className="sidebar-toggle mobile-only" onClick={onCloseMobile} title="Close Sidebar">✕</button>
      </div>

      <nav className="sidebar-nav">
        {NAV_ITEMS.map(item => (
          <button
            key={item.id}
            className={`nav-item${activeView === item.id ? ' active' : ''}`}
            onClick={() => onNavigate(item.id)}
            title={item.label}
          >
            <span className="nav-icon">{item.icon}</span>
            <span className="nav-label">{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="user-level-card">
          <div className="user-avatar">{lvl.avatar}</div>
          {!collapsed && (
            <div className="user-info">
              <span className="user-name">{user?.name || 'User'}</span>
              <div className="xp-bar-mini">
                <div className="xp-fill-mini" style={{ width: pct + '%' }} />
              </div>
              <span className="user-level-text">Lvl {lvlIdx + 1} — {lvl.name}</span>
            </div>
          )}
        </div>
        <button className="logout-btn" onClick={logout} title="Logout">
          <span>🚪</span>
          <span className="nav-label">Logout</span>
        </button>
      </div>
    </aside>
  );
}
