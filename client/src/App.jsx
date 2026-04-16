// src/App.jsx
import { useState, useEffect, useCallback } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import api from './services/api';

import Sidebar           from './components/Sidebar';
import Dashboard         from './components/Dashboard';
import HabitsManager     from './components/HabitsManager';
import WeeklyReview      from './components/WeeklyReview';
import MonthlyAnalytics  from './components/MonthlyAnalytics';
import Rewards           from './components/Rewards';
import HabitModal        from './components/HabitModal';
import Toast             from './components/Toast';
import Login             from './pages/Login';
import Signup            from './pages/Signup';

/* ─── Protected layout ─── */
function AppLayout() {
  const { user } = useAuth();
  const [habits,      setHabits]      = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [view,        setView]        = useState('dashboard');
  const [collapsed,   setCollapsed]   = useState(false);
  const [mobileOpen,  setMobileOpen]  = useState(false);
  const [showAddModal,setShowAddModal]= useState(false);
  const [toast,       setToast]       = useState({ msg:'', type:'' });

  // Compute xp for sidebar
  const DIFF_XP = { easy:10, medium:20, hard:35 };
  const xp = habits.reduce((a,h)=>a+(h.completions?.length||0)*(DIFF_XP[h.difficulty]||10),0);

  const showToast = (msg, type='') => setToast({ msg, type });
  const clearToast = () => setToast({ msg:'', type:'' });

  const fetchHabits = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/habits');
      setHabits(res.data);
    } catch (err) {
      showToast('Failed to load habits.', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchHabits(); }, [fetchHabits]);

  const handleToggle = async (id) => {
    try {
      const res = await api.put(`/habits/${id}/toggle`);
      setHabits(prev => prev.map(h => h._id===id ? res.data : h));
      const done = res.data.completions.includes(new Date().toISOString().slice(0,10));
      const h = habits.find(x=>x._id===id);
      if (done && h) showToast(`✅ "${h.name}" done! +${DIFF_XP[h.difficulty]||10} XP`, 'success');
    } catch { showToast('Error toggling habit.','error'); }
  };

  const handleAdd = async (data) => {
    try {
      const res = await api.post('/habits', data);
      setHabits(prev => [...prev, res.data]);
      showToast(`✨ "${res.data.name}" added!`, 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to add habit.','error');
    }
  };

  const handleEdit = async (id, data) => {
    try {
      const res = await api.put(`/habits/${id}`, data);
      setHabits(prev => prev.map(h => h._id===id ? res.data : h));
      showToast(`✏️ "${res.data.name}" updated!`, 'success');
    } catch { showToast('Failed to update habit.','error'); }
  };

  const handleDelete = async (id) => {
    const h = habits.find(x=>x._id===id);
    if (!confirm(`Delete "${h?.name}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/habits/${id}`);
      setHabits(prev => prev.filter(x=>x._id!==id));
      showToast('Habit deleted.','');
    } catch { showToast('Failed to delete habit.','error'); }
  };

  const VIEW_COMPONENTS = {
    dashboard: <Dashboard  habits={habits} onToggle={handleToggle} onAddHabit={()=>setShowAddModal(true)} showToast={showToast} />,
    habits:    <HabitsManager habits={habits} onAdd={handleAdd} onEdit={handleEdit} onDelete={handleDelete} />,
    weekly:    <WeeklyReview habits={habits} />,
    monthly:   <MonthlyAnalytics habits={habits} />,
    rewards:   <Rewards habits={habits} />,
  };

  return (
    <div className="app-layout">
      {/* Mobile Top Header */}
      <div className="mobile-header">
        <div className="logo">
          <div className="logo-icon">⚡</div>
          <span className="logo-text">HabitFlow</span>
        </div>
        <button className="mobile-menu-btn" onClick={() => setMobileOpen(true)}>
          ☰
        </button>
      </div>

      <Sidebar
        activeView={view}
        onNavigate={(v) => { setView(v); setMobileOpen(false); }}
        collapsed={collapsed}
        onToggle={() => setCollapsed(c=>!c)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        xp={xp}
      />

      {/* Overlay to dim background when sidebar is open on mobile */}
      {mobileOpen && (
        <div className="mobile-overlay" onClick={() => setMobileOpen(false)} />
      )}

      <main className="main-content">
        {loading ? (
          <div className="loading-spinner">
            <div className="spinner" />
            <p className="loading-text">Loading your habits…</p>
          </div>
        ) : (
          VIEW_COMPONENTS[view] || VIEW_COMPONENTS.dashboard
        )}
      </main>

      {showAddModal && (
        <HabitModal
          habit={{}}
          onSave={async (data) => { await handleAdd(data); setShowAddModal(false); }}
          onClose={() => setShowAddModal(false)}
        />
      )}

      <Toast message={toast.msg} type={toast.type} onDone={clearToast} />
    </div>
  );
}

/* ─── Route guard ─── */
function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return (
    <div className="loading-spinner" style={{height:'100vh'}}>
      <div className="spinner" />
    </div>
  );
  return user ? children : <Navigate to="/login" replace />;
}

function PublicRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  return user ? <Navigate to="/" replace /> : children;
}

/* ─── App Routing ─── */
export default function App() {
  return (
    <Routes>
      <Route path="/login"  element={<PublicRoute><Login  /></PublicRoute>} />
      <Route path="/signup" element={<PublicRoute><Signup /></PublicRoute>} />
      <Route path="/*"      element={<ProtectedRoute><AppLayout /></ProtectedRoute>} />
    </Routes>
  );
}
