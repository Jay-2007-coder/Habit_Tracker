/* =====================================================
   HabitFlow — Data Layer & Student Sample Data
   All persistence via localStorage
   ===================================================== */

const DB_KEY      = 'habitflow_habits';
const USER_KEY    = 'habitflow_user';
const SETTINGS_KEY= 'habitflow_settings';

/* ---------- Default Student Habit Pack ---------- */
const DEFAULT_HABITS = [
  {
    id: 'h1',
    name: 'Morning Workout / Exercise',
    category: 'Health',
    difficulty: 'medium',
    timeBlock: 'Morning',
    duration: 45,
    description: 'Exercise directly improves focus, energy, and mental clarity.',
    isPriority: true,
    createdAt: todayStr(-30),
    completions: generateCompletions(0.80, 30),
    streak: 0, longestStreak: 0
  },
  {
    id: 'h2',
    name: 'Read Textbooks / Study Material',
    category: 'Study',
    difficulty: 'hard',
    timeBlock: 'Afternoon',
    duration: 90,
    description: 'Deep study sessions for academic excellence.',
    isPriority: true,
    createdAt: todayStr(-30),
    completions: generateCompletions(0.75, 30),
    streak: 0, longestStreak: 0
  },
  {
    id: 'h3',
    name: 'Solve 2 DSA Problems',
    category: 'Skills',
    difficulty: 'hard',
    timeBlock: 'Evening',
    duration: 60,
    description: 'Consistent coding practice for placement & long-term skill.',
    isPriority: true,
    createdAt: todayStr(-30),
    completions: generateCompletions(0.65, 30),
    streak: 0, longestStreak: 0
  },
  {
    id: 'h4',
    name: 'Journaling & Reflection',
    category: 'Personal Growth',
    difficulty: 'easy',
    timeBlock: 'Evening',
    duration: 15,
    description: 'Daily reflection to process thoughts and track growth.',
    isPriority: false,
    createdAt: todayStr(-25),
    completions: generateCompletions(0.70, 25),
    streak: 0, longestStreak: 0
  },
  {
    id: 'h5',
    name: 'Drink 8 Glasses of Water',
    category: 'Health',
    difficulty: 'easy',
    timeBlock: 'Anytime',
    duration: 0,
    description: 'Hydration is directly linked to cognitive performance.',
    isPriority: false,
    createdAt: todayStr(-20),
    completions: generateCompletions(0.85, 20),
    streak: 0, longestStreak: 0
  },
  {
    id: 'h6',
    name: 'Learn 10 New Vocabulary Words',
    category: 'Study',
    difficulty: 'easy',
    timeBlock: 'Morning',
    duration: 20,
    description: 'Expand vocabulary for better communication and exams.',
    isPriority: false,
    createdAt: todayStr(-20),
    completions: generateCompletions(0.60, 20),
    streak: 0, longestStreak: 0
  },
  {
    id: 'h7',
    name: 'Watch 1 Educational Video / Lecture',
    category: 'Skills',
    difficulty: 'easy',
    timeBlock: 'Afternoon',
    duration: 30,
    description: 'Supplemental learning from YouTube, Coursera, etc.',
    isPriority: false,
    createdAt: todayStr(-15),
    completions: generateCompletions(0.73, 15),
    streak: 0, longestStreak: 0
  },
  {
    id: 'h8',
    name: 'Meditate / Deep Breathing',
    category: 'Health',
    difficulty: 'easy',
    timeBlock: 'Morning',
    duration: 10,
    description: 'Mindfulness reduces stress and improves decision-making.',
    isPriority: true,
    createdAt: todayStr(-25),
    completions: generateCompletions(0.68, 25),
    streak: 0, longestStreak: 0
  },
  {
    id: 'h9',
    name: 'Practice a New Skill (Coding / Design / Music)',
    category: 'Skills',
    difficulty: 'medium',
    timeBlock: 'Evening',
    duration: 45,
    description: 'Deliberate practice builds mastery over time.',
    isPriority: true,
    createdAt: todayStr(-20),
    completions: generateCompletions(0.55, 20),
    streak: 0, longestStreak: 0
  },
  {
    id: 'h10',
    name: 'Plan Tomorrow (Daily Review)',
    category: 'Personal Growth',
    difficulty: 'easy',
    timeBlock: 'Evening',
    duration: 10,
    description: 'Planning reduces decision fatigue and improves productivity.',
    isPriority: true,
    createdAt: todayStr(-30),
    completions: generateCompletions(0.80, 30),
    streak: 0, longestStreak: 0
  }
];

const DEFAULT_USER = {
  name: 'Student',
  xp: 0,
  level: 1,
  points: 0,
  badges: []
};

/* ---------- Utility helpers ---------- */
function todayStr(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

function generateCompletions(rate, daysBack) {
  const completions = [];
  for (let i = daysBack; i >= 1; i--) {
    if (Math.random() < rate) {
      completions.push(todayStr(-i));
    }
  }
  return completions;
}

/* ---------- Storage API ---------- */
const Storage = {
  getHabits() {
    try {
      const raw = localStorage.getItem(DB_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  },
  saveHabits(habits) {
    localStorage.setItem(DB_KEY, JSON.stringify(habits));
  },
  getUser() {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  },
  saveUser(user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },
  initIfEmpty() {
    if (!this.getHabits()) {
      // Compute streaks for defaults
      const habits = DEFAULT_HABITS.map(h => ({ ...h, ...computeStreak(h.completions) }));
      this.saveHabits(habits);
    }
    if (!this.getUser()) {
      this.saveUser({ ...DEFAULT_USER });
    }
  }
};

/* ---------- Streak Logic ---------- */
function computeStreak(completions) {
  if (!completions || completions.length === 0) return { streak: 0, longestStreak: 0 };
  const sorted = [...new Set(completions)].sort();
  let streak = 0, longestStreak = 0, current = 0;
  const today = todayStr(0);
  const yesterday = todayStr(-1);

  // Current streak (starting from today or yesterday — missed habit recovery)
  const lastCompletion = sorted[sorted.length - 1];
  if (lastCompletion === today || lastCompletion === yesterday) {
    let d = new Date(lastCompletion);
    for (let i = sorted.length - 1; i >= 0; i--) {
      if (sorted[i] === d.toISOString().slice(0, 10)) {
        streak++;
        d.setDate(d.getDate() - 1);
      } else break;
    }
  }

  // Longest streak
  current = 1;
  for (let i = 1; i < sorted.length; i++) {
    const prev = new Date(sorted[i - 1]);
    const curr = new Date(sorted[i]);
    const diff = (curr - prev) / 86400000;
    if (diff === 1) { current++; }
    else { longestStreak = Math.max(longestStreak, current); current = 1; }
  }
  longestStreak = Math.max(longestStreak, current, streak);
  return { streak, longestStreak };
}

window.HabitDB = { Storage, computeStreak, todayStr, generateCompletions };
