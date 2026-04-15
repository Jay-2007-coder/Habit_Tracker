// src/components/WeeklyReview.jsx
import { useState } from 'react';

const DAY_LABELS = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const CAT_ICONS  = { Health:'🏃', Study:'📚', Skills:'💡', 'Personal Growth':'🌱' };
const CATS = ['Health','Study','Skills','Personal Growth'];

function dateStr(d) { return d.toISOString().slice(0,10); }

export default function WeeklyReview({ habits }) {
  const [offset, setOffset] = useState(0);

  // Compute week days (Mon-Sun)
  const days = (() => {
    const now = new Date();
    const dow = (now.getDay() + 6) % 7;
    const start = new Date(now); start.setDate(now.getDate() - dow + offset * 7);
    return Array.from({ length: 7 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate()+i); return dateStr(d); });
  })();

  const startStr = days[0], endStr = days[6];

  const dailyRates = days.map(d => {
    if (!habits.length) return 0;
    return habits.filter(h => h.completions?.includes(d)).length / habits.length;
  });

  const weeklyRate = Math.round(dailyRates.reduce((a,b)=>a+b,0)/7*100);
  const bestStreak = Math.max(0, ...habits.map(h => {
    let streak = 0, cur = 0;
    const sorted = [...new Set(h.completions||[])].sort();
    for (let i=1; i<sorted.length; i++) {
      const diff = (new Date(sorted[i]) - new Date(sorted[i-1])) / 86400000;
      cur = diff===1 ? cur+1 : 0; streak = Math.max(streak,cur);
    }
    return streak + 1;
  }));
  const weekXP = habits.reduce((acc,h) => {
    const DIFF_XP = { easy:10, medium:20, hard:35 };
    return acc + (h.completions||[]).filter(d=>d>=startStr&&d<=endStr).length*(DIFF_XP[h.difficulty]||10);
  }, 0);

  const catRates = CATS.map(cat => {
    const ch = habits.filter(h=>h.category===cat);
    if (!ch.length) return {cat,rate:0};
    const done = ch.flatMap(h=>h.completions||[]).filter(d=>d>=startStr&&d<=endStr).length;
    return {cat, rate: done/(ch.length*7)};
  });
  const best = catRates.sort((a,b)=>b.rate-a.rate)[0];

  const fmt = s => new Date(s+'T00:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'});

  return (
    <div style={{ animation: 'fadeIn 0.3s ease' }}>
      <div className="view-header">
        <div>
          <h1 className="view-title">Weekly Review</h1>
          <p className="view-subtitle">{fmt(startStr)} — {fmt(endStr)}</p>
        </div>
        <div className="header-actions">
          <button className="btn btn-ghost" onClick={()=>setOffset(o=>o-1)}>← Prev</button>
          <button className="btn btn-ghost" onClick={()=>setOffset(o=>o+1)} disabled={offset>=0}>Next →</button>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="stats-row">
        {[
          {icon:'📈', val:weeklyRate+'%', label:'Week Completion'},
          {icon:'🔥', val:bestStreak, label:'Best Streak'},
          {icon:'⚡', val:weekXP+' XP', label:'XP Earned'},
          {icon:'🏅', val:best?.rate>0?`${CAT_ICONS[best.cat]} ${best.cat}`:'—', label:'Best Category'},
        ].map(s=>(
          <div key={s.label} className="glass-card stat-card">
            <div className="stat-icon">{s.icon}</div>
            <div><div className="stat-value">{s.val}</div><div className="stat-label">{s.label}</div></div>
          </div>
        ))}
      </div>

      {/* Heatmap */}
      <div className="glass-card">
        <h3 className="section-title-sm">7-Day Habit Heatmap</h3>
        <div className="heatmap-grid">
          {days.map((d,i) => {
            const rate = dailyRates[i];
            const done = habits.filter(h=>h.completions?.includes(d)).length;
            const pct  = Math.round(rate*100);
            const cls  = rate===0?'heatmap-0':rate<0.2?'heatmap-20':rate<0.4?'heatmap-40':rate<0.6?'heatmap-60':rate<0.9?'heatmap-80':'heatmap-100';
            const emoji= rate>=1?'🎯':rate>=0.8?'🔥':rate>=0.5?'✅':rate>0?'📝':'○';
            const isToday = d === new Date().toISOString().slice(0,10);
            return (
              <div key={d} className="heatmap-day">
                <div className="heatmap-day-label">{DAY_LABELS[i]}</div>
                <div className="heatmap-day-date" style={isToday?{color:'var(--accent)'}:{}}>{new Date(d+'T00:00:00').getDate()}</div>
                <div className={`heatmap-day-cell ${cls}`} title={`${pct}% — ${done}/${habits.length}`}>{emoji}</div>
                <div className="heatmap-rate">{pct}%</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Per-habit breakdown */}
      <div className="glass-card">
        <h3 className="section-title-sm">Habit Performance</h3>
        {!habits.length ? <p className="text-muted">No habits yet.</p> : (
          [...habits].map(h => {
            const done = (h.completions||[]).filter(d=>d>=startStr&&d<=endStr).length;
            const pct  = Math.round(done/7*100);
            const catColors = { Health:'#00e5a0', Study:'#7c6fff', Skills:'#ffb547', 'Personal Growth':'#38bdf8' };
            return (
              <div key={h._id} className="breakdown-row">
                <div className="breakdown-name">{CAT_ICONS[h.category]} {h.name}</div>
                <div className="breakdown-bar">
                  <div className="breakdown-fill" style={{width:`${pct}%`,background:catColors[h.category]}} />
                </div>
                <div className="breakdown-pct">{pct}%</div>
              </div>
            );
          })
        )}
      </div>

      {/* Category Breakdown */}
      <div className="glass-card">
        <h3 className="section-title-sm">Category Breakdown</h3>
        {CATS.map(cat => {
          const ch = habits.filter(h=>h.category===cat);
          if (!ch.length) return null;
          const done = ch.flatMap(h=>h.completions||[]).filter(d=>d>=startStr&&d<=endStr).length;
          const pct  = Math.round(done/(ch.length*7)*100);
          const catKey = cat.replace(' ','');
          return (
            <div key={cat} className="cat-breakdown-row">
              <div className="cat-name">{CAT_ICONS[cat]} {cat}</div>
              <div className="cat-bar"><div className={`cat-fill cat-fill-${catKey}`} style={{width:`${pct}%`}} /></div>
              <div className="cat-pct">{pct}%</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
