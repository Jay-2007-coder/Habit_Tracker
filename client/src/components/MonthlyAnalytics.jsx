// src/components/MonthlyAnalytics.jsx
import { useState, useEffect, useRef } from 'react';

const DIFF_XP = { easy:10, medium:20, hard:35 };

function padDate(y,m,d){ return `${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`; }

export default function MonthlyAnalytics({ habits }) {
  const [offset, setOffset] = useState(0);
  const canvasRef = useRef(null);

  const now    = new Date();
  const target = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const year   = target.getFullYear();
  const month  = target.getMonth();
  const daysInMonth = new Date(year, month+1, 0).getDate();
  const firstDow    = (new Date(year, month, 1).getDay() + 6) % 7;
  const today       = now.toISOString().slice(0,10);

  const monthDays = Array.from({length:daysInMonth},(_,i) => padDate(year,month,i+1));
  const start = monthDays[0], end = monthDays[daysInMonth-1];

  const dailyRates = monthDays.map(d => {
    if (!habits.length) return 0;
    return habits.filter(h=>h.completions?.includes(d)).length / habits.length;
  });

  const totalComp   = habits.reduce((a,h) => a+(h.completions||[]).filter(d=>d>=start&&d<=end).length, 0);
  const avgDaily    = Math.round(dailyRates.reduce((a,b)=>a+b,0)/daysInMonth*100);
  const longestStrk = Math.max(0, ...habits.map(h => {
    const sorted = [...new Set(h.completions||[])].sort();
    let best=1,cur=1;
    for(let i=1;i<sorted.length;i++){
      const diff=(new Date(sorted[i])-new Date(sorted[i-1]))/86400000;
      cur=diff===1?cur+1:1; best=Math.max(best,cur);
    }
    return best;
  }));
  const monthXP = habits.reduce((acc,h)=>acc+(h.completions||[]).filter(d=>d>=start&&d<=end).length*(DIFF_XP[h.difficulty]||10),0);

  // Draw bar chart
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const W = canvas.parentElement.clientWidth || 600;
    const H = 120;
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0,0,W,H);
    const n = dailyRates.length;
    const barW = W/n - 2;
    dailyRates.forEach((rate,i) => {
      const x = i*(W/n)+1;
      const h = Math.max(2, rate*(H-20));
      const y = H - h - 10;
      const g = ctx.createLinearGradient(x,y,x,y+h);
      if (rate>=0.9)      { g.addColorStop(0,'#00e5a0'); g.addColorStop(1,'#00b377'); }
      else if (rate>=0.5) { g.addColorStop(0,'#7c6fff'); g.addColorStop(1,'#5a4fd6'); }
      else if (rate>0)    { g.addColorStop(0,'#ffb547'); g.addColorStop(1,'#cc8c2e'); }
      else                { g.addColorStop(0,'rgba(255,255,255,0.06)'); g.addColorStop(1,'rgba(255,255,255,0.02)'); }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect?.(x,y,barW,h,3) ?? ctx.rect(x,y,barW,h);
      ctx.fill();
      if (monthDays[i]===today) {
        ctx.strokeStyle='#7c6fff'; ctx.lineWidth=1; ctx.setLineDash([3,3]);
        ctx.beginPath(); ctx.moveTo(x+barW/2,0); ctx.lineTo(x+barW/2,H-8); ctx.stroke();
        ctx.setLineDash([]);
      }
    });
    [0.25,0.5,0.75,1].forEach(l => {
      const y = H-10-l*(H-20);
      ctx.strokeStyle='rgba(255,255,255,0.05)'; ctx.lineWidth=1; ctx.setLineDash([]);
      ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(W,y); ctx.stroke();
    });
  }, [dailyRates, today]);

  // Insights
  const insights = (() => {
    const list = [];
    const perfect = dailyRates.filter(r=>r>=1).length;
    if(perfect>0) list.push({type:'positive',icon:'🎯',text:`You had <strong>${perfect} perfect day${perfect>1?'s':''}</strong> this month!`});
    if(avgDaily>=80) list.push({type:'positive',icon:'📈',text:`Outstanding <strong>${avgDaily}%</strong> average daily completion.`});
    else if(avgDaily>=50) list.push({type:'neutral',icon:'📊',text:`Good work at <strong>${avgDaily}%</strong>. Aim for 80%+ next month.`});
    else if(avgDaily>0) list.push({type:'warning',icon:'⚠️',text:`Only <strong>${avgDaily}%</strong> average. Focus on fewer, higher-impact habits.`});
    if(longestStrk>=21) list.push({type:'positive',icon:'💎',text:`Your longest streak of <strong>${longestStrk} days</strong> shows serious commitment!`});
    else if(longestStrk>=7) list.push({type:'positive',icon:'🔥',text:`Solid streak of <strong>${longestStrk} days</strong> — keep going to hit 21!`});
    if(!list.length) list.push({type:'neutral',icon:'🚀',text:`Complete more habits this month to unlock performance insights.`});
    return list;
  })();

  const monthLabel = target.toLocaleDateString('en-US',{month:'long',year:'numeric'});

  return (
    <div style={{animation:'fadeIn 0.3s ease'}}>
      <div className="view-header">
        <div>
          <h1 className="view-title">Monthly Analytics</h1>
          <p className="view-subtitle">{monthLabel}</p>
        </div>
        <div className="header-actions">
          <button className="btn btn-ghost" onClick={()=>setOffset(o=>o-1)}>← Prev</button>
          <button className="btn btn-ghost" onClick={()=>setOffset(o=>o+1)} disabled={offset>=0}>Next →</button>
        </div>
      </div>

      {/* KPIs */}
      <div className="stats-row">
        {[
          {icon:'📅',val:totalComp,label:'Total Completions'},
          {icon:'🎯',val:avgDaily+'%',label:'Avg Daily Rate'},
          {icon:'🔥',val:longestStrk,label:'Longest Streak'},
          {icon:'⚡',val:monthXP+' XP',label:'XP Earned'},
        ].map(s=>(
          <div key={s.label} className="glass-card stat-card">
            <div className="stat-icon">{s.icon}</div>
            <div><div className="stat-value">{s.val}</div><div className="stat-label">{s.label}</div></div>
          </div>
        ))}
      </div>

      {/* Calendar */}
      <div className="glass-card">
        <h3 className="section-title-sm">Month Calendar</h3>
        <div className="calendar-grid">
          {['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=>(
            <div key={d} className="cal-header">{d}</div>
          ))}
          {Array.from({length:firstDow},(_,i)=><div key={'e'+i} className="cal-day empty"/>)}
          {monthDays.map((d,i)=>{
            const rate = dailyRates[i];
            const isToday = d===today;
            const isFuture = d>today;
            let cls = 'cal-day ';
            if(isFuture) cls+='no-data';
            else if(rate===0) cls+='pct-0';
            else if(rate<0.3) cls+='pct-25';
            else if(rate<0.6) cls+='pct-50';
            else if(rate<0.95) cls+='pct-75';
            else cls+='pct-100';
            if(isToday) cls+=' today';
            return <div key={d} className={cls} title={`${d}: ${Math.round(rate*100)}%`}>{i+1}</div>;
          })}
        </div>
      </div>

      {/* Bar Chart */}
      <div className="glass-card">
        <h3 className="section-title-sm">30-Day Completion Trend</h3>
        <div className="bar-chart-container">
          <canvas ref={canvasRef} height="120" />
        </div>
      </div>

      {/* Insights */}
      <div className="glass-card">
        <h3 className="section-title-sm">🤖 Performance Insights</h3>
        <div className="insights-list">
          {insights.map((ins,i)=>(
            <div key={i} className={`insight-item ${ins.type}`}>
              <span className="insight-icon">{ins.icon}</span>
              <span dangerouslySetInnerHTML={{__html: ins.text}} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
