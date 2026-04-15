// src/components/HabitsManager.jsx
import { useState } from 'react';
import HabitModal from './HabitModal';

const CAT_ICONS = { Health: '🏃', Study: '📚', Skills: '💡', 'Personal Growth': '🌱' };
const DIFF_XP   = { easy: 10, medium: 20, hard: 35 };
const CATEGORIES = ['Health', 'Study', 'Skills', 'Personal Growth'];

function todayStr() { return new Date().toISOString().slice(0, 10); }

function computeStreak(completions) {
  if (!completions?.length) return { streak: 0, longest: 0 };
  const sorted = [...new Set(completions)].sort().reverse();
  const today = todayStr();
  const yesterday = new Date(); yesterday.setDate(yesterday.getDate()-1);
  const yStr = yesterday.toISOString().slice(0,10);
  let streak = 0;
  if (sorted[0] === today || sorted[0] === yStr) {
    streak = 1;
    let cur = new Date(sorted[0]);
    for (let i = 1; i < sorted.length; i++) {
      cur.setDate(cur.getDate()-1);
      if (sorted[i] === cur.toISOString().slice(0,10)) streak++;
      else break;
    }
  }
  // Longest
  const asc = [...new Set(completions)].sort();
  let longest = 1, cur2 = 1;
  for (let i = 1; i < asc.length; i++) {
    const prev = new Date(asc[i-1]), curr2 = new Date(asc[i]);
    if ((curr2 - prev) / 86400000 === 1) { cur2++; longest = Math.max(longest, cur2); }
    else cur2 = 1;
  }
  return { streak, longest: Math.max(longest, streak) };
}

export default function HabitsManager({ habits, onAdd, onEdit, onDelete }) {
  const [tab,   setTab]   = useState('all');
  const [modal, setModal] = useState(null); // null | {} (new) | habit (edit)

  const today    = todayStr();
  const last7start = (() => { const d=new Date(); d.setDate(d.getDate()-6); return d.toISOString().slice(0,10); })();

  const filtered = tab === 'all' ? habits : habits.filter(h => h.category === tab);

  const handleSave = async (data) => {
    if (modal?._id) await onEdit(modal._id, data);
    else await onAdd(data);
    setModal(null);
  };

  return (
    <div style={{ animation: 'fadeIn 0.3s ease' }}>
      <div className="view-header">
        <div>
          <h1 className="view-title">My Habits</h1>
          <p className="view-subtitle">Manage, prioritize, and configure your habit stack</p>
        </div>
        <button className="btn btn-accent" onClick={() => setModal({})}>+ Add Habit</button>
      </div>

      <div className="tab-bar">
        <button className={`tab${tab==='all'?' active':''}`} onClick={()=>setTab('all')}>All Habits</button>
        {CATEGORIES.map(cat => (
          <button key={cat} className={`tab${tab===cat?' active':''}`} onClick={()=>setTab(cat)}>
            {CAT_ICONS[cat]} {cat === 'Personal Growth' ? 'Growth' : cat}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">✨</span>
          No habits yet in this category.
          <br />
          <button className="btn btn-accent btn-sm" style={{marginTop:12}} onClick={()=>setModal({})}>Add your first habit</button>
        </div>
      ) : (
        <div className="habits-grid">
          {filtered.map(h => {
            const { streak, longest } = computeStreak(h.completions);
            const done7 = h.completions?.filter(d => d >= last7start && d <= today).length || 0;
            const pct7  = Math.round(done7 / 7 * 100);
            return (
              <div key={h._id} className="habit-card">
                <div className="habit-card-top">
                  <div>
                    <span className={`badge-pill badge-${h.difficulty}`} style={{display:'inline-block',marginBottom:8}}>
                      {{ easy:'🟢 Easy', medium:'🟡 Medium', hard:'🔴 Hard' }[h.difficulty]}
                    </span>
                    {h.isPriority && <span className="badge-pill badge-priority" style={{marginLeft:6,display:'inline-block'}}>⭐ Priority</span>}
                    <div className="habit-card-name">{h.name}</div>
                    <div style={{fontSize:12,color:'var(--text-muted)',marginTop:4}}>
                      {CAT_ICONS[h.category]} {h.category} · {h.timeBlock}{h.duration ? ` · ${h.duration}m` : ''}
                    </div>
                    {h.description && <div style={{fontSize:12,color:'var(--text-muted)',marginTop:6,fontStyle:'italic'}}>"{h.description}"</div>}
                  </div>
                  <div className="habit-card-actions">
                    <button onClick={()=>setModal(h)} title="Edit">✏️</button>
                    <button onClick={()=>onDelete(h._id)} title="Delete" style={{color:'var(--danger)'}}>🗑</button>
                  </div>
                </div>

                <div className="habit-card-stats">
                  <div className="habit-card-stat">
                    <div className="habit-card-stat-val text-warning">🔥 {streak}</div>
                    <div className="habit-card-stat-label">Current Streak</div>
                  </div>
                  <div className="habit-card-stat">
                    <div className="habit-card-stat-val">💎 {longest}</div>
                    <div className="habit-card-stat-label">Best Streak</div>
                  </div>
                  <div className="habit-card-stat">
                    <div className="habit-card-stat-val">{h.completions?.length || 0}</div>
                    <div className="habit-card-stat-label">Total Done</div>
                  </div>
                  <div className="habit-card-stat">
                    <div className="habit-card-stat-val text-success">{pct7}%</div>
                    <div className="habit-card-stat-label">7-Day Rate</div>
                  </div>
                </div>

                <div>
                  <div style={{display:'flex',justifyContent:'space-between',fontSize:11,color:'var(--text-muted)',marginBottom:5}}>
                    <span>Last 7 Days</span><span>{done7}/7</span>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{width:`${pct7}%`}} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modal !== null && (
        <HabitModal habit={modal} onSave={handleSave} onClose={() => setModal(null)} />
      )}
    </div>
  );
}
