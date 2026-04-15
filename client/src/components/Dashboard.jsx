// src/components/Dashboard.jsx
import { useState, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';

const DIFF_XP = { easy: 10, medium: 20, hard: 35 };
const DIFF_PTS= { easy: 5,  medium: 12, hard: 25  };
const CAT_ICONS = { Health: '🏃', Study: '📚', Skills: '💡', 'Personal Growth': '🌱' };

const QUOTES = [
  "We are what we repeatedly do. Excellence is not an act but a habit. — Aristotle",
  "Motivation gets you started. Habit keeps you going. — Jim Ryun",
  "The secret of your future is hidden in your daily routine. — Mike Murdock",
  "Small daily improvements over time lead to stunning results.",
  "You don't rise to the level of your goals, you fall to the level of your systems. — James Clear",
  "Every action you take is a vote for the type of person you wish to become.",
  "Success is the product of daily habits — not once-in-a-lifetime transformations.",
  "Discipline is the bridge between goals and accomplishment. — Jim Rohn",
  "Hard work beats talent when talent doesn't work hard.",
  "One day or day one. You decide.",
  "Focus on progress, not perfection.",
  "Your future self will thank you for the habits you build today.",
];

function todayStr() { return new Date().toISOString().slice(0, 10); }

function computeStreak(completions) {
  if (!completions?.length) return 0;
  const sorted = [...new Set(completions)].sort().reverse();
  const today = todayStr();
  const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
  const yStr = yesterday.toISOString().slice(0, 10);
  if (sorted[0] !== today && sorted[0] !== yStr) return 0;
  let streak = 1, cur = new Date(sorted[0]);
  for (let i = 1; i < sorted.length; i++) {
    cur.setDate(cur.getDate() - 1);
    if (sorted[i] === cur.toISOString().slice(0, 10)) streak++;
    else break;
  }
  return streak;
}

function getGreeting() {
  const h = new Date().getHours();
  if (h >= 5  && h < 12) return 'Good Morning ⚡';
  if (h >= 12 && h < 17) return 'Good Afternoon ☀️';
  if (h >= 17 && h < 21) return 'Good Evening 🌙';
  return 'Burning Midnight Oil 🦉';
}

function diffLabel(d) {
  return { easy: '🟢 Easy', medium: '🟡 Medium', hard: '🔴 Hard' }[d] || d;
}

function catClass(cat) {
  if (cat === 'Personal Growth') return 'cat-Personal';
  return 'cat-' + cat;
}

function totalXP(habits) {
  return habits.reduce((acc, h) => acc + h.completions.length * (DIFF_XP[h.difficulty] || 10), 0);
}

export default function Dashboard({ habits, onToggle, onAddHabit, showToast }) {
  const { user } = useAuth();
  const today     = todayStr();
  const [filter,     setFilter]    = useState('all');
  const [quoteIdx,   setQuoteIdx]  = useState(new Date().getDate() % QUOTES.length);
  const [aiOpen,     setAiOpen]    = useState(false);
  const [aiLoading,  setAiLoading] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState([]);

  const completedToday = habits.filter(h => h.completions?.includes(today));
  const pct            = habits.length ? Math.round(completedToday.length / habits.length * 100) : 0;
  const maxStreak      = Math.max(0, ...habits.map(h => computeStreak(h.completions)));
  const xp             = totalXP(habits);

  // Burnout detection
  const burnout = useMemo(() => {
    if (!habits.length) return null;
    const rates = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const ds = d.toISOString().slice(0,10);
      rates.push(habits.filter(h => h.completions?.includes(ds)).length / habits.length);
    }
    const recent = (rates[4]+rates[5]+rates[6])/3;
    const prev   = (rates[0]+rates[1]+rates[2]+rates[3])/4;
    if (prev - recent > 0.35 && prev > 0.3)
      return `Completion dropped from ${Math.round(prev*100)}% to ${Math.round(recent*100)}% in the last 3 days. Consider a lighter day.`;
    if (recent < 0.2 && habits.length > 3)
      return `Only ${Math.round(recent*100)}% completion recently. Start with 1-2 key habits to rebuild momentum.`;
    return null;
  }, [habits]);

  const filtered = useMemo(() => {
    let list = filter === 'all' ? habits : habits.filter(h => h.category === filter);
    return [...list].sort((a, b) => {
      const aDone = a.completions?.includes(today) ? 1 : 0;
      const bDone = b.completions?.includes(today) ? 1 : 0;
      return (b.isPriority ? -1 : 0) - (a.isPriority ? -1 : 0) || aDone - bDone;
    });
  }, [habits, filter, today]);

  const analyzeAI = () => {
    setAiLoading(true); setAiOpen(true); setAiSuggestions([]);
    setTimeout(() => {
      const today7Start = new Date(); today7Start.setDate(today7Start.getDate() - 6);
      const s7 = today7Start.toISOString().slice(0,10);
      const habitsWithRates = habits.map(h => {
        const done = h.completions?.filter(d => d >= s7 && d <= today).length || 0;
        return { h, rate: done / 7 };
      });
      const suggs = [];
      const worst = [...habitsWithRates].sort((a,b)=>a.rate-b.rate)[0];
      if (worst && worst.rate < 0.5)
        suggs.push({ icon:'📉', text:`"${worst.h.name}" is only at ${Math.round(worst.rate*100)}% last 7 days. ${worst.h.difficulty==='hard' ? 'Try reducing it to Medium.' : 'Anchor it to an existing routine.'}` });
      const atRisk = habits.filter(h => computeStreak(h.completions) >= 5 && !h.completions?.includes(today));
      if (atRisk.length)
        suggs.push({ icon:'⚠️', text:`${atRisk.length} habit(s) with active streaks are not yet done today — don't break them!` });
      const tooEasy = habitsWithRates.filter(({h,rate}) => rate >= 0.9 && h.difficulty==='easy');
      if (tooEasy.length)
        suggs.push({ icon:'⬆️', text:`"${tooEasy[0].h.name}" is 90%+ consistently. Level it up to Medium difficulty!` });
      const priLow = habitsWithRates.filter(({h,rate}) => h.isPriority && rate < 0.6);
      const nonPriHigh = habitsWithRates.filter(({h,rate}) => !h.isPriority && rate > 0.8);
      if (priLow.length && nonPriHigh.length)
        suggs.push({ icon:'🎯', text:`You're doing non-priority habits more than priority ones. Focus on "${priLow[0].h.name}" first each day.` });
      if (!suggs.length)
        suggs.push({ icon:'🌟', text:'Great consistency! Keep it above 70% across all habits and look to increase difficulty as habits become automatic.' });
      setAiSuggestions(suggs); setAiLoading(false);
    }, 900);
  };

  return (
    <div style={{ animation: 'fadeIn 0.3s ease' }}>
      <div className="view-header">
        <div>
          <h1 className="view-title">{getGreeting()}, {user?.name?.split(' ')[0]}!</h1>
          <p className="view-subtitle">
            {new Date().toLocaleDateString('en-US', { weekday:'long', year:'numeric', month:'long', day:'numeric' })}
          </p>
        </div>
        <div className="header-actions">
          <button className="btn btn-accent" onClick={onAddHabit}>+ New Habit</button>
        </div>
      </div>

      {/* Quote */}
      <div className="glass-card quote-card">
        <span className="quote-icon">💬</span>
        <p className="quote-text">{QUOTES[quoteIdx]}</p>
        <button className="quote-refresh" onClick={() => setQuoteIdx(i => (i+1)%QUOTES.length)} title="Next quote">↻</button>
      </div>

      {/* Stats */}
      <div className="stats-row">
        {[
          { icon:'🔥', value: maxStreak + (maxStreak===1?' day':' days'), label:'Day Streak' },
          { icon:'✅', value: pct+'%', label:"Today's Progress" },
          { icon:'⚡', value: xp.toLocaleString()+' XP', label:'Total XP' },
          { icon:'🎯', value: `${completedToday.length}/${habits.length}`, label:'Habits Done' },
        ].map(s => (
          <div key={s.label} className="glass-card stat-card">
            <div className="stat-icon">{s.icon}</div>
            <div>
              <div className="stat-value">{s.value}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Burnout */}
      {burnout && (
        <div className="glass-card burnout-alert">
          <span className="burnout-icon">⚠️</span>
          <div><strong>Burnout Detected</strong><p>{burnout}</p></div>
        </div>
      )}

      {/* Filters + Habits */}
      <div className="section-header">
        <h2 className="section-title">Today's Habits</h2>
        <div className="category-filters">
          {['all','Health','Study','Skills','Personal Growth'].map(cat => (
            <button key={cat} className={`filter-btn${filter===cat?' active':''}`}
              onClick={() => setFilter(cat)}>
              {cat === 'all' ? 'All' : `${CAT_ICONS[cat]} ${cat}`}
            </button>
          ))}
        </div>
      </div>

      <div className="habits-list">
        {filtered.length === 0 ? (
          <div className="empty-state">
            <span className="empty-icon">📋</span>
            No habits here. <button className="btn btn-accent btn-sm" style={{marginLeft:8}} onClick={onAddHabit}>Add one!</button>
          </div>
        ) : filtered.map(h => {
          const done   = h.completions?.includes(today);
          const streak = computeStreak(h.completions);
          return (
            <div key={h._id} className={`habit-item ${catClass(h.category)} ${done?'completed':''} ${h.isPriority?'priority-habit':''}`}
              onClick={() => onToggle(h._id)}>
              <div className="habit-checkbox">{done ? '✓' : ''}</div>
              <div className="habit-content">
                <div className="habit-name">{h.name}</div>
                <div className="habit-meta">
                  <span>{CAT_ICONS[h.category]} {h.category}</span>
                  {h.timeBlock !== 'Anytime' && <span>🕐 {h.timeBlock}{h.duration ? ` · ${h.duration}m` : ''}</span>}
                </div>
              </div>
              <div className="habit-badges">
                {streak >= 2 && <span className="streak-pill">🔥 {streak}</span>}
                {h.isPriority && <span className="badge-pill badge-priority">⭐ Priority</span>}
                <span className={`badge-pill badge-${h.difficulty}`}>{diffLabel(h.difficulty)}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* AI Coach */}
      <div className="glass-card ai-panel">
        <div className="ai-panel-header">
          <span className="ai-icon">🤖</span>
          <h3>AI Habit Coach</h3>
          <button className="btn btn-sm btn-accent" onClick={analyzeAI}>
            {aiLoading ? 'Analyzing…' : 'Analyze & Suggest'}
          </button>
        </div>
        {!aiOpen && <p className="ai-placeholder">Click "Analyze & Suggest" to get personalized recommendations.</p>}
        {aiLoading && <p className="ai-placeholder" style={{marginTop:0}}>Analyzing your habit data<span style={{display:'inline-block',animation:'dots 1.2s infinite'}}>...</span></p>}
        {aiOpen && !aiLoading && (
          <div className="ai-suggestions">
            {aiSuggestions.map((s, i) => (
              <div key={i} className="ai-suggestion-item">
                <span className="ai-suggestion-icon">{s.icon}</span>
                <span>{s.text}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
