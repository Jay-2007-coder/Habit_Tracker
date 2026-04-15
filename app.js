/* =====================================================
   HabitFlow — Main Application Logic
   Dashboard, Weekly, Monthly, Rewards, AI Coach
   ===================================================== */

/* =====================================================
   CONSTANTS & CONFIG
   ===================================================== */
const CATEGORIES = ['Health', 'Study', 'Skills', 'Personal Growth'];
const CATEGORY_ICONS = { Health: '🏃', Study: '📚', Skills: '💡', 'Personal Growth': '🌱' };
const DIFF_XP   = { easy: 10, medium: 20, hard: 35 };
const DIFF_PTS  = { easy: 5,  medium: 12, hard: 25 };

const LEVELS = [
  { min: 0,    max: 200,  name: 'Beginner',      avatar: '🎓' },
  { min: 200,  max: 500,  name: 'Consistent',    avatar: '💪' },
  { min: 500,  max: 1000, name: 'Disciplined',   avatar: '🎯' },
  { min: 1000, max: 2000, name: 'Focused',       avatar: '🔥' },
  { min: 2000, max: 4000, name: 'Elite',         avatar: '⚡' },
  { min: 4000, max: 8000, name: 'Master',        avatar: '🏆' },
  { min: 8000, max: Infinity, name: 'Legend',    avatar: '👑' }
];

const ALL_BADGES = [
  { id: 'first',     icon: '🌟', name: 'First Step',     desc: 'Complete your first habit',        req: h => totalCompletions(h) >= 1 },
  { id: 'streak7',   icon: '🔥', name: '7-Day Streak',   desc: 'Maintain a 7-day streak',          req: h => maxSingleStreak(h) >= 7 },
  { id: 'streak30',  icon: '💎', name: '30-Day Streak',  desc: 'Maintain a 30-day streak',         req: h => maxSingleStreak(h) >= 30 },
  { id: 'century',   icon: '💯', name: 'Century',        desc: 'Complete 100 habit check-ins',      req: h => totalCompletions(h) >= 100 },
  { id: 'perfect',   icon: '✨', name: 'Perfect Day',    desc: 'Complete all habits in a day',     req: h => hasPerfectDay(h) },
  { id: 'earlybird', icon: '🌅', name: 'Early Bird',     desc: 'Add a morning habit and keep it',  req: h => h.some(x => x.timeBlock === 'Morning' && x.completions.length >= 5) },
  { id: 'allcats',   icon: '🎨', name: 'Well-Rounded',   desc: 'Have habits in all 4 categories',  req: h => new Set(h.map(x=>x.category)).size >= 4 },
  { id: 'hard5',     icon: '⚔️', name: 'Hard Charger',   desc: 'Complete a hard habit 5x',         req: h => h.filter(x=>x.difficulty==='hard').some(x=>x.completions.length>=5) },
  { id: 'planner',   icon: '🗓️', name: 'Planner',        desc: 'Use the app for 14 days',          req: h => daysSinceFirst(h) >= 14 },
];

const QUOTES = [
  "We are what we repeatedly do. Excellence is not an act but a habit. — Aristotle",
  "Motivation gets you started. Habit keeps you going. — Jim Ryun",
  "The secret of your future is hidden in your daily routine. — Mike Murdock",
  "Small daily improvements over time lead to stunning results.",
  "You don't rise to the level of your goals, you fall to the level of your systems. — James Clear",
  "Every action you take is a vote for the type of person you wish to become.",
  "Success is the product of daily habits — not once-in-a-lifetime transformations.",
  "Discipline is the bridge between goals and accomplishment. — Jim Rohn",
  "The chains of habit are too light to be felt until they are too heavy to be broken.",
  "An investment in knowledge pays the best interest. — Benjamin Franklin",
  "Your future self will thank you for the habits you build today.",
  "Hard work beats talent when talent doesn't work hard.",
  "Focus on progress, not perfection.",
  "One day or day one. You decide.",
  "The best time to start was yesterday. The next best time is now."
];

/* =====================================================
   STATE
   ===================================================== */
let habits = [];
let user   = {};
let currentView = 'dashboard';
let weekOffset  = 0;
let monthOffset = 0;
let activeFilter = 'all';
let activeTab    = 'all';
let editingId    = null;

/* =====================================================
   INIT
   ===================================================== */
document.addEventListener('DOMContentLoaded', () => {
  HabitDB.Storage.initIfEmpty();
  habits = HabitDB.Storage.getHabits() || [];
  user   = HabitDB.Storage.getUser() || { xp: 0, level: 1, points: 0, badges: [] };

  // Recompute streaks + XP on init
  recalcUserStats();

  setupNavigation();
  setupSidebar();
  setupModal();
  setupFilters();
  setupTabs();
  setupWeeklyNav();
  setupMonthlyNav();
  setupAIPanel();

  renderAll();
});

/* =====================================================
   HELPERS
   ===================================================== */
function todayStr(offset = 0) { return HabitDB.todayStr(offset); }

function isCompletedToday(habit) {
  return habit.completions.includes(todayStr(0));
}

function getDateStr(offset = 0) {
  return todayStr(offset);
}

function completionsInRange(habit, startDate, endDate) {
  return habit.completions.filter(d => d >= startDate && d <= endDate);
}

function totalCompletions(habits) {
  return habits.reduce((a, h) => a + h.completions.length, 0);
}

function maxSingleStreak(habits) {
  return Math.max(0, ...habits.map(h => h.longestStreak || 0));
}

function hasPerfectDay(habits) {
  // Check if any date has all habits completed
  const allDates = [...new Set(habits.flatMap(h => h.completions))];
  return allDates.some(d => habits.every(h => h.completions.includes(d)));
}

function daysSinceFirst(habits) {
  if (!habits.length) return 0;
  const earliest = habits.map(h => h.createdAt).sort()[0];
  return Math.floor((Date.now() - new Date(earliest)) / 86400000);
}

function getLevel(xp) {
  return LEVELS.find(l => xp >= l.min && xp < l.max) || LEVELS[LEVELS.length - 1];
}

function categoryClass(cat) {
  if (cat === 'Personal Growth') return 'cat-Personal';
  return 'cat-' + cat;
}

function categoryColor(cat) {
  const map = { Health: '#00e5a0', Study: '#7c6fff', Skills: '#ffb547', 'Personal Growth': '#38bdf8' };
  return map[cat] || '#7c6fff';
}

function difficultyLabel(d) {
  return { easy: '🟢 Easy', medium: '🟡 Medium', hard: '🔴 Hard' }[d] || d;
}

/* =====================================================
   RECALCULATE STATS
   ===================================================== */
function recalcUserStats() {
  // Recompute streaks
  habits = habits.map(h => {
    const { streak, longestStreak } = HabitDB.computeStreak(h.completions);
    return { ...h, streak, longestStreak };
  });

  // Recompute XP from completions
  let xp = 0, points = 0;
  habits.forEach(h => {
    h.completions.forEach(() => {
      xp     += DIFF_XP[h.difficulty] || 10;
      points += DIFF_PTS[h.difficulty] || 5;
    });
  });

  // Level
  const lvl = getLevel(xp);
  const lvlIdx = LEVELS.indexOf(lvl);

  user = { ...user, xp, points, level: lvlIdx + 1, levelData: lvl };

  // Badges
  user.badges = ALL_BADGES.filter(b => b.req(habits)).map(b => b.id);

  HabitDB.Storage.saveHabits(habits);
  HabitDB.Storage.saveUser(user);
}

/* =====================================================
   RENDER ALL
   ===================================================== */
function renderAll() {
  renderDashboard();
  renderHabitsManager();
  renderWeekly();
  renderMonthly();
  renderRewards();
  updateSidebarUser();
}

/* =====================================================
   NAVIGATION
   ===================================================== */
function setupNavigation() {
  document.querySelectorAll('.nav-item[data-view]').forEach(el => {
    el.addEventListener('click', e => {
      e.preventDefault();
      switchView(el.dataset.view);
    });
  });
}

function switchView(viewId) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById('view-' + viewId)?.classList.add('active');
  document.getElementById('nav-'  + viewId)?.classList.add('active');
  currentView = viewId;
  renderAll();
}

/* =====================================================
   SIDEBAR
   ===================================================== */
function setupSidebar() {
  const sidebar = document.getElementById('sidebar');
  const toggle  = document.getElementById('sidebarToggle');
  toggle.addEventListener('click', () => sidebar.classList.toggle('collapsed'));
}

function updateSidebarUser() {
  const lvl = getLevel(user.xp);
  const lvlIdx = LEVELS.indexOf(lvl);
  const nextLvl = LEVELS[lvlIdx + 1] || lvl;
  const pct = ((user.xp - lvl.min) / (nextLvl.max - lvl.min)) * 100;

  document.getElementById('sidebar-avatar').textContent  = lvl.avatar;
  document.getElementById('sidebar-level').textContent   = `Lvl ${lvlIdx + 1} — ${lvl.name}`;
  document.getElementById('sidebar-xp').style.width      = Math.min(100, pct) + '%';
}

/* =====================================================
   DASHBOARD
   ===================================================== */
function renderDashboard() {
  renderGreeting();
  renderQuote();
  renderStatCards();
  renderTodayHabits();
  checkBurnout();
}

function renderGreeting() {
  const h = new Date().getHours();
  const greets = [
    [5, 12,  'Good Morning ⚡'],
    [12, 17, 'Good Afternoon ☀️'],
    [17, 21, 'Good Evening 🌙'],
    [0, 5,   'Burning Midnight Oil 🦉']
  ];
  const greeting = greets.find(([s, e]) => h >= s && h < e)?.[2] || 'Hello ⚡';
  document.getElementById('dashboard-greeting').textContent = greeting;

  const now = new Date();
  const opts = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  document.getElementById('dashboard-date').textContent =
    'Today · ' + now.toLocaleDateString('en-US', opts);
}

function renderQuote() {
  const idx = Math.floor(new Date().getDate() % QUOTES.length);
  document.getElementById('quote-text').textContent = QUOTES[idx];

  document.getElementById('btn-refresh-quote').onclick = () => {
    const r = Math.floor(Math.random() * QUOTES.length);
    document.getElementById('quote-text').textContent = QUOTES[r];
  };
}

function renderStatCards() {
  const today = todayStr(0);
  const completedToday = habits.filter(h => h.completions.includes(today));
  const totalHabits    = habits.length;
  const completionPct  = totalHabits ? Math.round(completedToday.length / totalHabits * 100) : 0;
  const maxStreak      = Math.max(0, ...habits.map(h => h.streak));

  document.getElementById('stat-streak-val').textContent       = maxStreak + (maxStreak === 1 ? ' day' : ' days');
  document.getElementById('stat-completion-val').textContent   = completionPct + '%';
  document.getElementById('stat-xp-val').textContent           = user.xp.toLocaleString() + ' XP';
  document.getElementById('stat-habits-done-val').textContent  = `${completedToday.length}/${totalHabits}`;

  // Color streak card
  const streakCard = document.getElementById('stat-streak');
  if (maxStreak >= 7) streakCard.style.boxShadow = '0 0 20px rgba(255,181,71,0.25)';
}

function renderTodayHabits() {
  const list = document.getElementById('today-habits-list');
  const today = todayStr(0);

  let filtered = habits;
  if (activeFilter !== 'all') filtered = habits.filter(h => h.category === activeFilter);

  if (!filtered.length) {
    list.innerHTML = `<div class="empty-state"><span class="empty-icon">📋</span>No habits here yet. Add some!</div>`;
    return;
  }

  // Sort: priority first, then incomplete, then completed
  filtered = [...filtered].sort((a, b) => {
    const aDone = a.completions.includes(today) ? 1 : 0;
    const bDone = b.completions.includes(today) ? 1 : 0;
    const aPri  = a.isPriority ? -1 : 0;
    const bPri  = b.isPriority ? -1 : 0;
    return aPri - bPri || aDone - bDone;
  });

  list.innerHTML = filtered.map(h => {
    const done = h.completions.includes(today);
    const timeBlocks = h.timeBlock !== 'Anytime' ? `🕐 ${h.timeBlock}` : '';
    const dur = h.duration ? `· ${h.duration}m` : '';
    const streakBadge = h.streak >= 2 ? `<span class="streak-pill">🔥 ${h.streak}</span>` : '';

    return `
    <div class="habit-item ${categoryClass(h.category)} ${done ? 'completed' : ''} ${h.isPriority ? 'priority-habit' : ''}"
         id="habit-item-${h.id}"
         data-id="${h.id}"
         onclick="toggleHabit('${h.id}')">
      <div class="habit-checkbox">${done ? '✓' : ''}</div>
      <div class="habit-content">
        <div class="habit-name">${h.name}</div>
        <div class="habit-meta">
          <span>${CATEGORY_ICONS[h.category]} ${h.category}</span>
          ${timeBlocks ? `<span>${timeBlocks}${dur}</span>` : ''}
        </div>
      </div>
      <div class="habit-badges">
        ${streakBadge}
        ${h.isPriority ? '<span class="badge-pill badge-priority">⭐ Priority</span>' : ''}
        <span class="badge-pill badge-${h.difficulty}">${difficultyLabel(h.difficulty)}</span>
      </div>
    </div>`;
  }).join('');
}

function toggleHabit(id) {
  const today = todayStr(0);
  const habit = habits.find(h => h.id === id);
  if (!habit) return;

  const wasCompleted = habit.completions.includes(today);

  if (wasCompleted) {
    habit.completions = habit.completions.filter(d => d !== today);
  } else {
    habit.completions.push(today);
    // Bounce animation & XP
    const item = document.getElementById('habit-item-' + id);
    if (item) { item.style.transform = 'scale(1.02)'; setTimeout(() => item.style.transform = '', 200); }
    showToast(`✅ "${habit.name}" done! +${DIFF_XP[habit.difficulty]} XP`, 'success');
  }

  recalcUserStats();
  renderAll();
}

/* =====================================================
   BURNOUT DETECTION
   ===================================================== */
function checkBurnout() {
  const alert = document.getElementById('burnout-alert');
  if (!habits.length) { alert.style.display = 'none'; return; }

  // Look at last 7 days completion
  const rates = [];
  for (let i = 6; i >= 0; i--) {
    const d = todayStr(-i);
    const done = habits.filter(h => h.completions.includes(d)).length;
    rates.push(habits.length ? done / habits.length : 0);
  }
  const recent3Avg = (rates[4] + rates[5] + rates[6]) / 3;
  const prev4Avg   = (rates[0] + rates[1] + rates[2] + rates[3]) / 4;
  const drop = prev4Avg - recent3Avg;

  const msg = document.getElementById('burnout-message');

  if (drop > 0.35 && prev4Avg > 0.3) {
    msg.textContent = `Your 3-day completion (${Math.round(recent3Avg*100)}%) dropped sharply from last week (${Math.round(prev4Avg*100)}%). Consider reducing habit load or scheduling a structured rest day.`;
    alert.style.display = 'flex';
  } else if (recent3Avg < 0.2 && habits.length > 3) {
    msg.textContent = `Only ${Math.round(recent3Avg*100)}% completion in the last 3 days. Start smaller — pick 1-3 keystone habits and rebuild momentum.`;
    alert.style.display = 'flex';
  } else {
    alert.style.display = 'none';
  }

  document.getElementById('btn-dismiss-burnout').onclick = () => { alert.style.display = 'none'; };
}

/* =====================================================
   FILTERS (Dashboard)
   ===================================================== */
function setupFilters() {
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeFilter = btn.dataset.cat;
      renderTodayHabits();
    });
  });
}

/* =====================================================
   HABITS MANAGER
   ===================================================== */
function setupTabs() {
  document.querySelectorAll('#habits-tab-bar .tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('#habits-tab-bar .tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      activeTab = tab.dataset.tab;
      renderHabitsManager();
    });
  });
}

function renderHabitsManager() {
  const grid = document.getElementById('habits-manager-grid');
  let filtered = habits;
  if (activeTab !== 'all') filtered = habits.filter(h => h.category === activeTab);

  if (!filtered.length) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><span class="empty-icon">➕</span>No habits in this category yet. Add one!</div>`;
    return;
  }

  const today = todayStr(0);
  const last7Start = todayStr(-6);

  grid.innerHTML = filtered.map(h => {
    const last7 = h.completions.filter(d => d >= last7Start && d <= today).length;
    const pct7  = Math.round(last7 / 7 * 100);
    const { streak, longestStreak } = h;

    return `
    <div class="habit-card ${categoryClass(h.category)}">
      <div class="habit-card-top">
        <div>
          <div class="badge-pill badge-${h.difficulty}" style="margin-bottom:8px;display:inline-block;">${difficultyLabel(h.difficulty)}</div>
          ${h.isPriority ? '<span class="badge-pill badge-priority" style="margin-left:4px;display:inline-block;">⭐ Priority</span>' : ''}
          <div class="habit-card-name">${h.name}</div>
          <div style="font-size:12px;color:var(--text-muted);margin-top:4px;">${CATEGORY_ICONS[h.category]} ${h.category} · ${h.timeBlock}${h.duration ? ' · ' + h.duration + 'min' : ''}</div>
          ${h.description ? `<div style="font-size:12px;color:var(--text-muted);margin-top:6px;font-style:italic;">"${h.description}"</div>` : ''}
        </div>
        <div class="habit-card-actions">
          <button onclick="openEditHabit('${h.id}')" title="Edit">✏️</button>
          <button onclick="deleteHabit('${h.id}')" title="Delete" class="btn-danger">🗑</button>
        </div>
      </div>

      <div class="habit-card-stats">
        <div class="habit-card-stat">
          <div class="habit-card-stat-val text-warning">🔥 ${streak}</div>
          <div class="habit-card-stat-label">Current Streak</div>
        </div>
        <div class="habit-card-stat">
          <div class="habit-card-stat-val">💎 ${longestStreak}</div>
          <div class="habit-card-stat-label">Best Streak</div>
        </div>
        <div class="habit-card-stat">
          <div class="habit-card-stat-val">${h.completions.length}</div>
          <div class="habit-card-stat-label">Total Done</div>
        </div>
        <div class="habit-card-stat">
          <div class="habit-card-stat-val text-success">${pct7}%</div>
          <div class="habit-card-stat-label">7-Day Rate</div>
        </div>
      </div>

      <div>
        <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text-muted);margin-bottom:5px;">
          <span>Last 7 Days</span><span>${last7}/7</span>
        </div>
        <div class="progress-bar">
          <div class="progress-fill" style="width:${pct7}%"></div>
        </div>
      </div>
    </div>`;
  }).join('');

  document.getElementById('btn-add-habit').onclick = openAddHabit;
}

function deleteHabit(id) {
  if (!confirm('Delete this habit? This action cannot be undone.')) return;
  habits = habits.filter(h => h.id !== id);
  recalcUserStats();
  renderAll();
  showToast('Habit deleted.', '');
}

/* =====================================================
   MODAL (Add / Edit Habit)
   ===================================================== */
function setupModal() {
  document.getElementById('btn-add-habit-quick').onclick = openAddHabit;
  document.getElementById('btn-modal-close').onclick     = closeModal;
  document.getElementById('btn-cancel-habit').onclick    = closeModal;
  document.getElementById('habit-modal-overlay').addEventListener('click', e => {
    if (e.target === document.getElementById('habit-modal-overlay')) closeModal();
  });
  document.getElementById('habit-form').addEventListener('submit', saveHabit);
}

function openAddHabit() {
  editingId = null;
  document.getElementById('modal-title').textContent = 'Add New Habit';
  document.getElementById('habit-form').reset();
  document.getElementById('habit-id').value = '';
  document.getElementById('habit-modal-overlay').style.display = 'flex';
}

function openEditHabit(id) {
  const h = habits.find(x => x.id === id);
  if (!h) return;
  editingId = id;
  document.getElementById('modal-title').textContent = 'Edit Habit';
  document.getElementById('habit-id').value        = h.id;
  document.getElementById('habit-name').value      = h.name;
  document.getElementById('habit-category').value  = h.category;
  document.getElementById('habit-difficulty').value = h.difficulty;
  document.getElementById('habit-time').value       = h.timeBlock;
  document.getElementById('habit-duration').value  = h.duration || '';
  document.getElementById('habit-description').value = h.description || '';
  document.getElementById('habit-priority').checked = h.isPriority;
  document.getElementById('habit-modal-overlay').style.display = 'flex';
}

function closeModal() {
  document.getElementById('habit-modal-overlay').style.display = 'none';
  editingId = null;
}

function saveHabit(e) {
  e.preventDefault();
  const name = document.getElementById('habit-name').value.trim();
  if (!name) return;

  const id = editingId || 'h' + Date.now();

  const newHabit = {
    id,
    name,
    category:    document.getElementById('habit-category').value,
    difficulty:  document.getElementById('habit-difficulty').value,
    timeBlock:   document.getElementById('habit-time').value,
    duration:    parseInt(document.getElementById('habit-duration').value) || 0,
    description: document.getElementById('habit-description').value.trim(),
    isPriority:  document.getElementById('habit-priority').checked,
    createdAt:   editingId ? habits.find(h=>h.id===id)?.createdAt : todayStr(0),
    completions: editingId ? habits.find(h=>h.id===id)?.completions || [] : [],
    streak:      0, longestStreak: 0
  };

  if (editingId) {
    habits = habits.map(h => h.id === editingId ? newHabit : h);
    showToast(`✏️ "${name}" updated!`, 'success');
  } else {
    habits.push(newHabit);
    showToast(`✨ "${name}" added!`, 'success');
  }

  recalcUserStats();
  closeModal();
  renderAll();
}

/* =====================================================
   WEEKLY VIEW
   ===================================================== */
function setupWeeklyNav() {
  document.getElementById('btn-prev-week').onclick = () => { weekOffset--; renderWeekly(); };
  document.getElementById('btn-next-week').onclick = () => { weekOffset++; renderWeekly(); };
}

function renderWeekly() {
  const days = [];
  // Find start of week (Monday)
  const now = new Date();
  const dayOfWeek = (now.getDay() + 6) % 7; // 0=Mon
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - dayOfWeek + (weekOffset * 7));

  for (let i = 0; i < 7; i++) {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    days.push(d.toISOString().slice(0, 10));
  }

  const startStr = days[0], endStr = days[6];

  // Label
  const fmt = (s) => new Date(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  document.getElementById('weekly-range').textContent = fmt(startStr) + ' — ' + fmt(endStr);

  // Calculate daily completion rates
  const dailyRates = days.map(d => {
    const done = habits.filter(h => h.completions.includes(d)).length;
    return habits.length ? done / habits.length : 0;
  });

  // Weekly stats
  const weeklyRate = Math.round(dailyRates.reduce((a,b)=>a+b,0) / 7 * 100);
  const bestStreak = maxSingleStreak(habits);
  const weeklyXP   = habits.reduce((acc, h) => {
    return acc + h.completions.filter(d => d >= startStr && d <= endStr).length * DIFF_XP[h.difficulty];
  }, 0);

  // Best category
  const catRates = CATEGORIES.map(cat => {
    const catHabits = habits.filter(h => h.category === cat);
    if (!catHabits.length) return { cat, rate: 0 };
    const done = catHabits.flatMap(h => h.completions).filter(d => d >= startStr && d <= endStr).length;
    return { cat, rate: done / (catHabits.length * 7) };
  });
  const bestCat = catRates.sort((a,b) => b.rate - a.rate)[0];

  document.getElementById('weekly-completion-rate').textContent = weeklyRate + '%';
  document.getElementById('weekly-best-streak').textContent     = bestStreak;
  document.getElementById('weekly-xp-earned').textContent       = weeklyXP + ' XP';
  document.getElementById('weekly-top-cat').textContent         = bestCat.rate > 0 ? `${CATEGORY_ICONS[bestCat.cat]} ${bestCat.cat}` : '—';

  // Heatmap
  const dayLabels = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  const heatmap = document.getElementById('weekly-heatmap');
  heatmap.innerHTML = days.map((d, i) => {
    const rate  = dailyRates[i];
    const done  = habits.filter(h => h.completions.includes(d)).length;
    const total = habits.length;
    const pct   = Math.round(rate * 100);
    const cls   = rate === 0 ? 'heatmap-0' : rate < 0.2 ? 'heatmap-20' : rate < 0.4 ? 'heatmap-40' : rate < 0.6 ? 'heatmap-60' : rate < 0.9 ? 'heatmap-80' : 'heatmap-100';
    const dayNum = new Date(d).getDate();
    const emoji  = rate >= 1 ? '🎯' : rate >= 0.8 ? '🔥' : rate >= 0.5 ? '✅' : rate > 0 ? '📝' : '○';
    const isToday = d === todayStr(0);
    return `
    <div class="heatmap-day">
      <div class="heatmap-day-label">${dayLabels[i]}</div>
      <div class="heatmap-day-date" style="${isToday ? 'color:var(--accent)' : ''}">${dayNum}</div>
      <div class="heatmap-day-cell ${cls}" title="${pct}% — ${done}/${total} habits">${emoji}</div>
      <div class="heatmap-rate">${pct}%</div>
    </div>`;
  }).join('');

  // Per-habit breakdown
  const breakdownEl = document.getElementById('weekly-habit-breakdown');
  if (!habits.length) { breakdownEl.innerHTML = '<p class="text-muted">No habits yet.</p>'; }
  else {
    const sorted = [...habits].map(h => {
      const done = h.completions.filter(d => d >= startStr && d <= endStr).length;
      return { h, done, pct: Math.round(done / 7 * 100) };
    }).sort((a,b) => b.pct - a.pct);

    breakdownEl.innerHTML = sorted.map(({ h, done, pct }) => `
    <div class="breakdown-row">
      <div class="breakdown-name" title="${h.name}">${CATEGORY_ICONS[h.category]} ${h.name}</div>
      <div class="breakdown-bar"><div class="breakdown-fill" style="width:${pct}%;background:${categoryColor(h.category)}"></div></div>
      <div class="breakdown-pct">${pct}%</div>
    </div>`).join('');
  }

  // Category breakdown
  const catBreak = document.getElementById('weekly-category-breakdown');
  catBreak.innerHTML = CATEGORIES.map(cat => {
    const catH = habits.filter(h => h.category === cat);
    if (!catH.length) return '';
    const done = catH.flatMap(h=>h.completions).filter(d=>d>=startStr&&d<=endStr).length;
    const max  = catH.length * 7;
    const pct  = max ? Math.round(done/max*100) : 0;
    const catKey = cat.replace(' ','');
    return `
    <div class="cat-breakdown-row">
      <div class="cat-name">${CATEGORY_ICONS[cat]} ${cat}</div>
      <div class="cat-bar"><div class="cat-fill ${catKey}" style="width:${pct}%"></div></div>
      <div class="cat-pct">${pct}%</div>
    </div>`;
  }).join('');
}

/* =====================================================
   MONTHLY VIEW
   ===================================================== */
function setupMonthlyNav() {
  document.getElementById('btn-prev-month').onclick = () => { monthOffset--; renderMonthly(); };
  document.getElementById('btn-next-month').onclick = () => { monthOffset++; renderMonthly(); };
}

function renderMonthly() {
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
  const year   = target.getFullYear();
  const month  = target.getMonth();

  document.getElementById('monthly-month-label').textContent =
    target.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDay    = (new Date(year, month, 1).getDay() + 6) % 7; // Mon=0

  // Build date strings for the month
  const monthDays = Array.from({ length: daysInMonth }, (_, i) => {
    return `${year}-${String(month+1).padStart(2,'0')}-${String(i+1).padStart(2,'0')}`;
  });

  // KPIs
  const totalCompletionsMonth = habits.reduce((a,h) => a + h.completions.filter(d => d >= monthDays[0] && d <= monthDays[monthDays.length-1]).length, 0);
  const dailyRates = monthDays.map(d => {
    const done = habits.filter(h => h.completions.includes(d)).length;
    return habits.length ? done / habits.length : 0;
  });
  const avgDaily = dailyRates.length ? Math.round(dailyRates.reduce((a,b)=>a+b,0) / dailyRates.length * 100) : 0;
  const longest  = Math.max(0, ...habits.map(h => h.longestStreak));
  const monthXP  = habits.reduce((acc,h) => {
    return acc + h.completions.filter(d => d >= monthDays[0] && d <= monthDays[monthDays.length-1]).length * DIFF_XP[h.difficulty];
  }, 0);

  document.getElementById('monthly-total-completions').textContent = totalCompletionsMonth;
  document.getElementById('monthly-avg-daily').textContent         = avgDaily + '%';
  document.getElementById('monthly-longest-streak').textContent    = longest;
  document.getElementById('monthly-xp-total').textContent          = monthXP + ' XP';

  // Calendar
  const calEl   = document.getElementById('monthly-calendar');
  const headers = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  let calHTML = headers.map(d => `<div class="cal-header">${d}</div>`).join('');

  // Empty cells before first day
  for (let i = 0; i < firstDay; i++) calHTML += `<div class="cal-day empty"></div>`;

  const todayFull = todayStr(0);
  monthDays.forEach((d, i) => {
    const rate = dailyRates[i];
    const isToday = d === todayFull;
    let cls = 'cal-day ';
    if (d > todayFull) cls += 'no-data';
    else if (rate === 0) cls += 'pct-0';
    else if (rate < 0.3) cls += 'pct-25';
    else if (rate < 0.6) cls += 'pct-50';
    else if (rate < 0.95) cls += 'pct-75';
    else cls += 'pct-100';
    if (isToday) cls += ' today';
    calHTML += `<div class="${cls}" title="${d}: ${Math.round(rate*100)}%">${i+1}</div>`;
  });

  calEl.innerHTML = calHTML;

  // Bar chart (30-day sparkline)
  renderBarChart(monthDays, dailyRates);

  // Insights
  renderInsights(dailyRates, monthDays, avgDaily, longest);
}

function renderBarChart(days, rates) {
  const canvas = document.getElementById('monthly-bar-chart');
  const ctx    = canvas.getContext('2d');
  const W = canvas.parentElement.clientWidth || 600;
  const H = 120;
  canvas.width  = W;
  canvas.height = H;

  ctx.clearRect(0, 0, W, H);

  const n = days.length;
  const barW = W / n - 2;

  days.forEach((_, i) => {
    const rate = rates[i];
    const x = i * (W / n) + 1;
    const h = Math.max(2, rate * (H - 20));
    const y = H - h - 10;

    // Color gradient
    const g = ctx.createLinearGradient(x, y, x, y + h);
    if (rate >= 0.9) {
      g.addColorStop(0, '#00e5a0'); g.addColorStop(1, '#00b377');
    } else if (rate >= 0.5) {
      g.addColorStop(0, '#7c6fff'); g.addColorStop(1, '#5a4fd6');
    } else if (rate > 0) {
      g.addColorStop(0, '#ffb547'); g.addColorStop(1, '#cc8c2e');
    } else {
      g.addColorStop(0, 'rgba(255,255,255,0.06)'); g.addColorStop(1, 'rgba(255,255,255,0.02)');
    }

    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(x, y, barW, h, 3);
    ctx.fill();

    // Today marker
    if (days[i] === todayStr(0)) {
      ctx.strokeStyle = '#7c6fff';
      ctx.lineWidth = 1;
      ctx.setLineDash([3,3]);
      ctx.beginPath(); ctx.moveTo(x + barW/2, 0); ctx.lineTo(x + barW/2, H - 8); ctx.stroke();
      ctx.setLineDash([]);
    }
  });

  // Y-axis guide lines
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 1;
  [0.25, 0.5, 0.75, 1.0].forEach(l => {
    const y = H - 10 - l * (H - 20);
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  });
}

function renderInsights(dailyRates, days, avgDaily, longestStreak) {
  const el = document.getElementById('monthly-insights');
  const insights = [];

  // Perfect days
  const perfectDays = dailyRates.filter(r => r >= 1.0).length;
  if (perfectDays > 0) insights.push({ type: 'positive', icon: '🎯', text: `You had <strong>${perfectDays} perfect day${perfectDays > 1 ? 's' : ''}</strong> this month — all habits completed!` });

  // Avg rate
  if (avgDaily >= 80) insights.push({ type: 'positive', icon: '📈', text: `Outstanding consistency at <strong>${avgDaily}%</strong> average daily completion.` });
  else if (avgDaily >= 60) insights.push({ type: 'neutral', icon: '📊', text: `Good progress! Average daily completion is <strong>${avgDaily}%</strong>. Aim for 80%+ next month.` });
  else if (avgDaily >= 30) insights.push({ type: 'warning', icon: '⚠️', text: `Only <strong>${avgDaily}%</strong> average daily completion. Consider dropping 1-2 habits to focus better.` });
  else if (avgDaily > 0) insights.push({ type: 'negative', icon: '🚨', text: `Low activity at <strong>${avgDaily}%</strong>. Start with just 1-2 keystone habits and build momentum.` });

  // Streak
  if (longestStreak >= 21) insights.push({ type: 'positive', icon: '💎', text: `Incredible! Your longest streak of <strong>${longestStreak} days</strong> proves serious commitment.` });
  else if (longestStreak >= 7) insights.push({ type: 'positive', icon: '🔥', text: `Strong streak of <strong>${longestStreak} days</strong>. The magic starts at 21 — keep going!` });

  // Priority habits
  const priorityHabits = habits.filter(h => h.isPriority);
  if (priorityHabits.length > 0) {
    const pStart = days[0], pEnd = days[days.length-1];
    const priRate = priorityHabits.reduce((acc, h) => {
      const done = h.completions.filter(d => d >= pStart && d <= pEnd).length;
      return acc + done / days.length;
    }, 0) / priorityHabits.length;
    if (priRate >= 0.7) insights.push({ type: 'positive', icon: '⭐', text: `Your priority (80/20) habits have a <strong>${Math.round(priRate*100)}%</strong> completion rate — excellent focus on what matters most.` });
    else if (priRate < 0.5) insights.push({ type: 'warning', icon: '⭐', text: `Priority habits only at <strong>${Math.round(priRate*100)}%</strong>. Prioritize these above all else — they have the most impact.` });
  }

  // Best day of week
  const dowSums = [0,0,0,0,0,0,0], dowCounts = [0,0,0,0,0,0,0];
  days.forEach((d, i) => {
    const dow = (new Date(d).getDay() + 6) % 7;
    dowSums[dow]   += dailyRates[i];
    dowCounts[dow] += 1;
  });
  const dowRates  = dowSums.map((s,i) => dowCounts[i] ? s/dowCounts[i] : 0);
  const bestDow   = dowRates.indexOf(Math.max(...dowRates));
  const dowNames  = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
  if (dowRates[bestDow] > 0) insights.push({ type: 'neutral', icon: '📅', text: `Your strongest day is <strong>${dowNames[bestDow]}</strong> at ${Math.round(dowRates[bestDow]*100)}%. Schedule important habits on your best days.` });

  if (!insights.length) insights.push({ type: 'neutral', icon: '🚀', text: 'Keep building your habit streak! Your analytics will appear here as you complete habits.' });

  el.innerHTML = insights.map(ins =>
    `<div class="insight-item ${ins.type}">
      <span class="insight-icon">${ins.icon}</span>
      <span>${ins.text}</span>
    </div>`
  ).join('');
}

/* =====================================================
   REWARDS VIEW
   ===================================================== */
function renderRewards() {
  const lvl = getLevel(user.xp);
  const lvlIdx = LEVELS.indexOf(lvl);
  const nextLvl = LEVELS[lvlIdx + 1] || { ...lvl, max: lvl.min + 1000 };
  const xpInLevel = user.xp - lvl.min;
  const xpNeeded  = nextLvl.max - lvl.min;
  const pct = Math.min(100, Math.round(xpInLevel / xpNeeded * 100));

  document.getElementById('rewards-avatar').textContent      = lvl.avatar;
  document.getElementById('rewards-level-title').textContent = `Level ${lvlIdx + 1} — ${lvl.name}`;
  document.getElementById('rewards-level-subtitle').textContent =
    lvlIdx < LEVELS.length - 1
      ? `${xpNeeded - xpInLevel} XP to reach Level ${lvlIdx + 2} (${LEVELS[lvlIdx+1].name})`
      : '🏆 Maximum level achieved!';
  document.getElementById('rewards-xp-fill').style.width  = pct + '%';
  document.getElementById('rewards-xp-label').textContent = `${user.xp.toLocaleString()} / ${nextLvl.max.toLocaleString()} XP`;
  document.getElementById('rewards-points').textContent   = user.points.toLocaleString();

  // Badges
  const badgesGrid = document.getElementById('badges-grid');
  badgesGrid.innerHTML = ALL_BADGES.map(b => {
    const earned = user.badges.includes(b.id);
    return `
    <div class="badge-card ${earned ? 'earned' : 'locked'}" title="${b.desc}">
      <span class="badge-icon">${b.icon}</span>
      <div class="badge-name">${b.name}</div>
      <div class="badge-desc">${b.desc}</div>
      ${earned ? '<div style="margin-top:6px;font-size:10px;color:var(--success);font-weight:700;">✓ EARNED</div>' : '<div style="margin-top:6px;font-size:10px;color:var(--text-muted);">Locked</div>'}
    </div>`;
  }).join('');

  // Milestones
  const milestones = [
    { icon: '🌟', title: 'First Completion',  sub: 'Complete 1 habit',          done: totalCompletions(habits) >= 1 },
    { icon: '🔥', title: '7-Day Streak',       sub: 'Maintain streak for 7 days',done: maxSingleStreak(habits) >= 7 },
    { icon: '📅', title: '30-Day Consistency', sub: '30 completions in 1 month', done: totalCompletions(habits) >= 30 },
    { icon: '💎', title: '21-Day Streak',      sub: 'Reach the habit-forming zone',done: maxSingleStreak(habits) >= 21 },
    { icon: '💯', title: 'Century Club',        sub: '100 total completions',     done: totalCompletions(habits) >= 100 },
    { icon: '🏆', title: 'Elite Performer',    sub: '500 total completions',     done: totalCompletions(habits) >= 500 },
    { icon: '👑', title: 'Legend Status',       sub: 'Reach Level 7 (Legend)',    done: user.level >= 7 },
  ];

  document.getElementById('milestones-list').innerHTML = milestones.map(m => `
  <div class="milestone-item ${m.done ? 'achieved' : ''}">
    <span class="milestone-icon">${m.icon}</span>
    <div class="milestone-text">
      <div class="milestone-title">${m.title}</div>
      <div class="milestone-sub">${m.sub}</div>
    </div>
    <span class="milestone-check">${m.done ? '✅' : '⬜'}</span>
  </div>`).join('');
}

/* =====================================================
   AI COACH (Rule-Based Smart Suggestions)
   ===================================================== */
function setupAIPanel() {
  document.getElementById('btn-ai-suggest').onclick = generateAISuggestions;
}

function generateAISuggestions() {
  const suggestEl = document.getElementById('ai-suggestions');
  suggestEl.innerHTML = '<p class="ai-placeholder loading-dots">Analyzing your habit data</p>';

  setTimeout(() => {
    const suggestions = [];
    const today = todayStr(0);
    const last7Start = todayStr(-6);

    // --- Analysis ---
    const habitsWithRates = habits.map(h => {
      const last7 = h.completions.filter(d => d >= last7Start && d <= today).length;
      return { h, rate: last7 / 7 };
    });

    // 1. Lowest performing habit
    const worst = [...habitsWithRates].sort((a,b) => a.rate - b.rate)[0];
    if (worst && worst.rate < 0.5) {
      suggestions.push({
        icon: '📉',
        text: `<strong>"${worst.h.name}"</strong> has only <strong>${Math.round(worst.rate*100)}%</strong> completion in the last 7 days. ` +
              (worst.h.difficulty === 'hard'
                ? `Consider breaking it into smaller steps or reducing difficulty to "Medium".`
                : `Try anchoring it to an existing routine — like doing it right after meals or exercise.`)
      });
    }

    // 2. Streak at risk
    const atRisk = habits.filter(h => h.streak >= 5 && !h.completions.includes(today));
    if (atRisk.length) {
      suggestions.push({
        icon: '⚠️',
        text: `<strong>${atRisk.length}</strong> habit${atRisk.length>1?'s':''} with active streaks (${atRisk.map(h=>`🔥${h.streak}`).join(', ')}) are not yet completed today. Don't break your streak!`
      });
    }

    // 3. Adaptive difficulty
    const tooEasy = habitsWithRates.filter(({ h, rate }) => rate >= 0.9 && h.difficulty === 'easy');
    if (tooEasy.length) {
      suggestions.push({
        icon: '⬆️',
        text: `You're consistently completing <strong>${tooEasy.map(x=>`"${x.h.name}"`).join(', ')}</strong> (90%+). Consider upgrading to "Medium" difficulty or increasing duration — you're ready for more!`
      });
    }

    // 4. 80/20 check
    const nonPriority = habitsWithRates.filter(({ h, rate }) => !h.isPriority && rate > 0.8);
    const priorityLow = habitsWithRates.filter(({ h, rate }) => h.isPriority && rate < 0.6);
    if (priorityLow.length && nonPriority.length) {
      suggestions.push({
        icon: '🎯',
        text: `You're completing non-priority habits at 80%+ while your priority habits lag behind. Flip your focus — tackle <strong>${priorityLow.map(x=>`"${x.h.name}"`).join(', ')}</strong> first each day.`
      });
    }

    // 5. Time blocking
    const noTimeBlock = habits.filter(h => h.timeBlock === 'Anytime').length;
    if (noTimeBlock > 2) {
      suggestions.push({
        icon: '🕐',
        text: `<strong>${noTimeBlock} habits</strong> are set to "Anytime." Research shows that habits tied to specific time blocks have 3× higher completion rates. Try assigning Morning/Afternoon/Evening to each.`
      });
    }

    // 6. Category balance
    const activeCats = new Set(habits.map(h => h.category));
    if (!activeCats.has('Health') && habits.length >= 3) {
      suggestions.push({ icon: '🏃', text: `You have no Health habits! Physical exercise directly enhances focus and cognitive performance. Consider adding a short morning workout or walk.` });
    }
    if (!activeCats.has('Personal Growth') && habits.length >= 4) {
      suggestions.push({ icon: '📔', text: `No Personal Growth habits found. Daily journaling or review (even 10 min) can significantly accelerate your progress by 20-30%.` });
    }

    // 7. Streak milestone encouragement
    const nearMilestone = habits.find(h => h.streak === 6 || h.streak === 20 || h.streak === 29);
    if (nearMilestone) {
      const target = nearMilestone.streak === 6 ? 7 : nearMilestone.streak === 20 ? 21 : 30;
      suggestions.push({
        icon: '🏆',
        text: `<strong>"${nearMilestone.h?.name || nearMilestone.name}"</strong> is just <strong>${target - nearMilestone.streak} day${target - nearMilestone.streak > 1 ? 's' : ''}</strong> away from a ${target}-day milestone! Push through — milestone streaks are habit reinforcement anchors.`
      });
    }

    // 8. Generic if nothing found
    if (!suggestions.length) {
      suggestions.push({ icon: '🌟', text: 'Your habit patterns look solid! Keep your consistency above 70% across all habits and look to upgrade difficulty levels as habits become automatic.' });
      suggestions.push({ icon: '📚', text: 'Research shows the average habit takes 66 days to become automatic. Review your habit descriptions — knowing your "why" increases follow-through by 2×.' });
    }

    suggestEl.innerHTML = suggestions.map(s => `
    <div class="ai-suggestion-item">
      <span class="ai-suggestion-icon">${s.icon}</span>
      <span>${s.text}</span>
    </div>`).join('');
  }, 800);
}

/* =====================================================
   TOAST SYSTEM
   ===================================================== */
let toastTimer;
function showToast(message, type = '') {
  const toast = document.getElementById('toast');
  toast.textContent  = message;
  toast.className    = 'toast show ' + type;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.classList.remove('show'); }, 3000);
}

/* =====================================================
   KEYBOARD SHORTCUTS
   ===================================================== */
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeModal();
  if (e.key === 'n' && !e.ctrlKey && !e.metaKey && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
    openAddHabit();
  }
});
