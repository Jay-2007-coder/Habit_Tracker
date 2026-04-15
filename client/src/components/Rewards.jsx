// src/components/Rewards.jsx
const LEVELS = [
  { min:0,    max:200,  name:'Beginner',   avatar:'🎓' },
  { min:200,  max:500,  name:'Consistent', avatar:'💪' },
  { min:500,  max:1000, name:'Disciplined',avatar:'🎯' },
  { min:1000, max:2000, name:'Focused',    avatar:'🔥' },
  { min:2000, max:4000, name:'Elite',      avatar:'⚡' },
  { min:4000, max:8000, name:'Master',     avatar:'🏆' },
  { min:8000, max:Infinity, name:'Legend', avatar:'👑' }
];

const DIFF_XP  = { easy:10, medium:20, hard:35 };
const DIFF_PTS = { easy:5,  medium:12, hard:25 };

const ALL_BADGES = [
  { id:'first',    icon:'🌟', name:'First Step',     desc:'Complete your first habit' },
  { id:'streak7',  icon:'🔥', name:'7-Day Streak',   desc:'Maintain a 7-day streak' },
  { id:'streak30', icon:'💎', name:'30-Day Streak',  desc:'Maintain a 30-day streak' },
  { id:'century',  icon:'💯', name:'Century',        desc:'Complete 100 habit check-ins' },
  { id:'perfect',  icon:'✨', name:'Perfect Day',    desc:'Complete all habits in a day' },
  { id:'earlybird',icon:'🌅', name:'Early Bird',     desc:'5 completions of a morning habit' },
  { id:'allcats',  icon:'🎨', name:'Well-Rounded',   desc:'Habits in all 4 categories' },
  { id:'hard5',    icon:'⚔️', name:'Hard Charger',   desc:'Complete a hard habit 5 times' },
  { id:'planner',  icon:'🗓️', name:'Planner',        desc:'Use the app for 14 days' },
];

function totalComp(habits) { return habits.reduce((a,h)=>a+(h.completions?.length||0),0); }

function maxStreak(habits) {
  return Math.max(0, ...habits.map(h => {
    const sorted = [...new Set(h.completions||[])].sort();
    let best=1,cur=1;
    for(let i=1;i<sorted.length;i++){
      const diff=(new Date(sorted[i])-new Date(sorted[i-1]))/86400000;
      cur=diff===1?cur+1:1; best=Math.max(best,cur);
    }
    return best;
  }));
}

function hasPerfectDay(habits) {
  const allDates=[...new Set(habits.flatMap(h=>h.completions||[]))];
  return allDates.some(d=>habits.every(h=>(h.completions||[]).includes(d)));
}

function daysSince(habits) {
  if(!habits.length) return 0;
  const earliest=habits.map(h=>h.createdAt).sort()[0];
  return Math.floor((Date.now()-new Date(earliest))/86400000);
}

function getLevel(xp) { return LEVELS.find(l=>xp>=l.min&&xp<l.max)||LEVELS[LEVELS.length-1]; }

function earnedBadges(habits) {
  const tc = totalComp(habits);
  const ms = maxStreak(habits);
  const earned = [];
  if(tc>=1) earned.push('first');
  if(ms>=7) earned.push('streak7');
  if(ms>=30) earned.push('streak30');
  if(tc>=100) earned.push('century');
  if(hasPerfectDay(habits)) earned.push('perfect');
  if(habits.some(h=>h.timeBlock==='Morning'&&(h.completions||[]).length>=5)) earned.push('earlybird');
  if(new Set(habits.map(h=>h.category)).size>=4) earned.push('allcats');
  if(habits.filter(h=>h.difficulty==='hard').some(h=>(h.completions||[]).length>=5)) earned.push('hard5');
  if(daysSince(habits)>=14) earned.push('planner');
  return earned;
}

export default function Rewards({ habits }) {
  const xp     = habits.reduce((a,h)=>a+(h.completions?.length||0)*(DIFF_XP[h.difficulty]||10),0);
  const points = habits.reduce((a,h)=>a+(h.completions?.length||0)*(DIFF_PTS[h.difficulty]||5),0);

  const lvl    = getLevel(xp);
  const lvlIdx = LEVELS.indexOf(lvl);
  const next   = LEVELS[lvlIdx+1] || {...lvl, max: lvl.min+1000};
  const pct    = Math.min(100,((xp-lvl.min)/(next.max-lvl.min))*100);
  const badges = earnedBadges(habits);
  const tc     = totalComp(habits);
  const ms     = maxStreak(habits);

  const MILESTONES = [
    { icon:'🌟', title:'First Completion',    sub:'Complete 1 habit',            done:tc>=1 },
    { icon:'🔥', title:'7-Day Streak',         sub:'Maintain a 7-day streak',      done:ms>=7 },
    { icon:'📅', title:'30 Completions',       sub:'30 total habit check-ins',     done:tc>=30 },
    { icon:'💎', title:'21-Day Streak',         sub:'Reach the habit-forming zone', done:ms>=21 },
    { icon:'💯', title:'Century Club',          sub:'100 total completions',        done:tc>=100 },
    { icon:'🏆', title:'Elite Performer',      sub:'500 total completions',        done:tc>=500 },
    { icon:'👑', title:'Legend Status',         sub:'Reach Level 7 (Legend)',       done:lvlIdx>=6 },
  ];

  return (
    <div style={{animation:'fadeIn 0.3s ease'}}>
      <div className="view-header">
        <div>
          <h1 className="view-title">Rewards & Achievements</h1>
          <p className="view-subtitle">Your habit discipline, quantified</p>
        </div>
      </div>

      {/* Level Card */}
      <div className="glass-card level-card">
        <div className="level-avatar">{lvl.avatar}</div>
        <div className="level-details">
          <h2>Level {lvlIdx+1} — {lvl.name}</h2>
          <p>
            {lvlIdx < LEVELS.length-1
              ? `${(next.max-xp).toLocaleString()} XP to Level ${lvlIdx+2} (${next.name})`
              : '🏆 Maximum level achieved!'}
          </p>
          <div className="xp-bar-large"><div className="xp-fill-large" style={{width:pct+'%'}} /></div>
          <span className="xp-label">{xp.toLocaleString()} / {next.max.toLocaleString()} XP</span>
        </div>
        <div className="points-badge">
          <div className="points-value">{points.toLocaleString()}</div>
          <div className="points-label">Points</div>
        </div>
      </div>

      {/* Badges */}
      <div className="glass-card">
        <h3 className="section-title-sm">🏅 Badges</h3>
        <div className="badges-grid">
          {ALL_BADGES.map(b => {
            const earned = badges.includes(b.id);
            return (
              <div key={b.id} className={`badge-card ${earned?'earned':'locked'}`} title={b.desc}>
                <span className="badge-icon">{b.icon}</span>
                <div className="badge-name">{b.name}</div>
                <div className="badge-desc">{b.desc}</div>
                <div style={{marginTop:6,fontSize:10,fontWeight:700,color:earned?'var(--success)':'var(--text-muted)'}}>
                  {earned ? '✓ EARNED' : 'Locked'}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Milestones */}
      <div className="glass-card">
        <h3 className="section-title-sm">🎯 Milestones</h3>
        <div className="milestones-list">
          {MILESTONES.map((m,i) => (
            <div key={i} className={`milestone-item ${m.done?'achieved':''}`}>
              <span className="milestone-icon">{m.icon}</span>
              <div className="milestone-text">
                <div className="milestone-title">{m.title}</div>
                <div className="milestone-sub">{m.sub}</div>
              </div>
              <span style={{fontSize:18}}>{m.done?'✅':'⬜'}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
