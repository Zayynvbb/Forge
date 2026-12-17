/*
   FORGE — STATE, NAVIGATION, TRACKERS & INTERACTIONS
    */
const STORAGE_KEY = 'forge_learning_os_v1';
const ALL_ROADMAPS = { dsa: DSA_ROADMAP, backend: BACKEND_ROADMAP, ai: AI_ROADMAP };
const SECTIONS = ['Morning', 'Afternoon', 'Evening', 'Night'];

function todayISO(d) {
  d = d || new Date();
  return d.toISOString().slice(0, 10);
}
function fmtDate(iso) {
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}
function uuid() {
  return 'id' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

const DEFAULT_STATE = {
  theme: 'ink',
  sidebarCollapsed: false,
  xp: 0,
  level: 1,
  streak: 0,
  longestStreak: 0,
  lastActiveDate: null,
  coins: 0,
  topicState: {},
  tasksByDate: {},
  habits: {
    'Wake up early': {},
    'Workout': {},
    'Meditation': {},
    'Reading': {},
    'DSA': {},
    'Backend': {},
    'AI': {},
    'Projects': {},
    'LeetCode': {},
    'Sleep 7+ hrs': {},
    'Water 8 glasses': {},
    'GitHub Commit': {}
  },
  leetcode: {},
  customLeetcode: [],
  projects: {},
  contestReminders: {
    lcWeekly: true,
    lcBiweekly: true,
    cfDiv2: true,
    ccStarters: true,
    atcoder: true
  },
  calendarNotes: {},
  waterToday: 0,
  sleepGoalHrs: 8,
  studyHoursLog: {},
  achievementsUnlocked: [],
  pomodoroSettings: { length: 25, breakLength: 5 },
  bookmarks: [],
  quoteIndexDate: null,
  quoteIndex: 0
};

let state = loadState();

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return JSON.parse(JSON.stringify(DEFAULT_STATE));
    const parsed = JSON.parse(raw);
    const merged = Object.assign(JSON.parse(JSON.stringify(DEFAULT_STATE)), parsed);
    merged.habits = Object.assign({}, DEFAULT_STATE.habits, parsed.habits || {});
    merged.contestReminders = Object.assign({}, DEFAULT_STATE.contestReminders, parsed.contestReminders || {});
    merged.pomodoroSettings = Object.assign({}, DEFAULT_STATE.pomodoroSettings, parsed.pomodoroSettings || {});
    return merged;
  } catch (e) {
    console.error('Could not load saved progress:', e);
    return JSON.parse(JSON.stringify(DEFAULT_STATE));
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Could not save progress:', e);
  }
}

/* ---------------- Hydration & Persistence ---------------- */
function hydrateRoadmaps() {
  Object.values(ALL_ROADMAPS).forEach(function (phases) {
    phases.forEach(function (phase) {
      phase.topics.forEach(function (topic) {
        const s = state.topicState[topic.name];
        if (s) {
          topic.done = !!s.done;
          topic.notesText = s.notes || '';
          topic.completedDate = s.completedDate || null;
        }
      });
    });
  });
}

function persistTopic(topic) {
  state.topicState[topic.name] = {
    done: !!topic.done,
    notes: topic.notesText || '',
    completedDate: topic.completedDate || null
  };
  saveState();
}

let LEETCODE_LIVE = [];
function hydrateLeetcode() {
  LEETCODE_LIVE = LEETCODE_SEED.map(function (p) {
    const o = state.leetcode[p.id];
    return o ? Object.assign({}, p, o) : Object.assign({}, p);
  }).concat(state.customLeetcode || []);
}

function persistLeetcode(p) {
  if (!p.custom) {
    state.leetcode[p.id] = { solved: !!p.solved, favorite: !!p.favorite };
  }
  saveState();
}

let PROJECTS_LIVE = { dsa: [], backend: [], ai: [] };
function hydrateProjects() {
  Object.keys(PROJECTS_SEED).forEach(function (cat) {
    PROJECTS_LIVE[cat] = PROJECTS_SEED[cat].map(function (p) {
      const o = state.projects[p.id];
      const base = o ? Object.assign({}, p, o) : Object.assign({}, p);
      if (!Array.isArray(base.checklist)) {
        base.checklist = (base.requirements || []).map(function () { return false; });
      }
      return base;
    });
  });
}

function persistProject(p) {
  state.projects[p.id] = {
    status: p.status,
    completion: p.completion,
    checklist: p.checklist,
    github: p.github,
    notes: p.notes
  };
  saveState();
}

/* ---------------- Streak, XP & Celebrations ---------------- */
function checkDailyStreak() {
  const today = todayISO();
  if (state.lastActiveDate === today) return;
  if (!state.lastActiveDate) {
    state.streak = 1;
  } else {
    const last = new Date(state.lastActiveDate + 'T00:00:00');
    const diffDays = Math.round((new Date(today + 'T00:00:00') - last) / 86400000);
    if (diffDays === 1) state.streak += 1;
    else if (diffDays > 1) state.streak = 1;
  }
  state.longestStreak = Math.max(state.longestStreak || 0, state.streak);
  state.lastActiveDate = today;
  saveState();
}

function xpForLevel(level) {
  return level * 150;
}

function addXP(amount, reason) {
  state.xp += amount;
  state.coins += Math.round(amount / 5);
  let leveledUp = false;
  while (state.xp >= xpForLevel(state.level)) {
    state.xp -= xpForLevel(state.level);
    state.level += 1;
    leveledUp = true;
  }
  saveState();
  showToast('+' + amount + ' XP' + (reason ? ' · ' + reason : ''), 'xp');
  if (leveledUp) {
    showToast('Level ' + state.level + ' reached — nice momentum!', 'success');
    burstConfetti();
  }
  checkAchievements();
  updateTopbarStats();
}

function showToast(msg, type) {
  const wrap = document.getElementById('toastWrap');
  if (!wrap) return;
  const el = document.createElement('div');
  el.className = 'toast ' + (type || '');
  el.textContent = msg;
  wrap.appendChild(el);
  setTimeout(function () {
    el.style.transition = 'opacity .3s,transform .3s';
    el.style.opacity = '0';
    el.style.transform = 'translateX(30px)';
    setTimeout(function () { el.remove(); }, 300);
  }, 2800);
}

function burstConfetti() {
  const colors = ['#6E56CF', '#8B74FF', '#3DD68C', '#F5A623', '#4FA3F7', '#F2545B'];
  for (let i = 0; i < 60; i++) {
    const p = document.createElement('div');
    p.className = 'confetti-piece';
    const size = 6 + Math.random() * 6;
    p.style.width = size + 'px';
    p.style.height = (size * 0.4) + 'px';
    p.style.background = colors[Math.floor(Math.random() * colors.length)];
    p.style.left = Math.random() * 100 + 'vw';
    p.style.transform = 'rotate(' + (Math.random() * 360) + 'deg)';
    document.body.appendChild(p);
    const duration = 1800 + Math.random() * 1200;
    const drift = (Math.random() - 0.5) * 200;
    if (typeof p.animate === 'function') {
      p.animate([
        { transform: p.style.transform, top: '-10px', opacity: 1 },
        { transform: 'translateX(' + drift + 'px) rotate(' + (Math.random() * 720) + 'deg)', top: '100vh', opacity: 0 }
      ], { duration: duration, easing: 'cubic-bezier(.3,.6,.4,1)' });
    } else {
      p.style.transition = 'top ' + duration + 'ms cubic-bezier(.3,.6,.4,1), transform ' + duration + 'ms, opacity ' + duration + 'ms';
      requestAnimationFrame(function () {
        p.style.top = '100vh';
        p.style.opacity = '0';
        p.style.transform = 'translateX(' + drift + 'px) rotate(' + (Math.random() * 720) + 'deg)';
      });
    }
    setTimeout(function () { p.remove(); }, duration + 50);
  }
}

/* ---------------- Achievements & Habits ---------------- */
function habitStreak(habit) {
  let streak = 0;
  const d = new Date();
  while (true) {
    const iso = todayISO(d);
    if (habit && habit[iso]) {
      streak += 1;
      d.setDate(d.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

const ACHIEVEMENTS = [
  { id: 'first-topic', icon: '🌱', name: 'First Step', desc: 'Complete your first roadmap topic', check: function () { return Object.values(state.topicState).some(function (t) { return t.done; }); } },
  { id: 'streak-7', icon: '🔥', name: 'Week Warrior', desc: 'Keep a 7-day study streak', check: function () { return state.streak >= 7; } },
  { id: 'streak-30', icon: '🚀', name: 'Unstoppable', desc: 'Keep a 30-day study streak', check: function () { return state.streak >= 30; } },
  { id: 'level-5', icon: '⭐', name: 'Rising Star', desc: 'Reach level 5', check: function () { return state.level >= 5; } },
  { id: 'level-10', icon: '👑', name: 'Veteran', desc: 'Reach level 10', check: function () { return state.level >= 10; } },
  { id: 'dsa-10', icon: '🧠', name: 'Pattern Hunter', desc: 'Complete 10 DSA topics', check: function () { return DSA_ROADMAP.flatMap(function (p) { return p.topics; }).filter(function (t) { return t.done; }).length >= 10; } },
  { id: 'leet-5', icon: '💻', name: 'Problem Solver', desc: 'Solve 5 LeetCode problems', check: function () { return LEETCODE_LIVE.filter(function (p) { return p.solved; }).length >= 5; } },
  { id: 'project-1', icon: '🛠️', name: 'Builder', desc: 'Complete your first project', check: function () { return Object.values(PROJECTS_LIVE).flat().some(function (p) { return p.status === 'completed'; }); } },
  { id: 'habit-streak', icon: '✅', name: 'Habit Machine', desc: 'Hit a 7-day streak on any habit', check: function () { return Object.values(state.habits).some(function (h) { return habitStreak(h) >= 7; }); } },
  { id: 'all-rounder', icon: '🎯', name: 'All-Rounder', desc: 'Finish a topic in DSA, Backend & AI', check: function () {
    return DSA_ROADMAP.flatMap(function (p) { return p.topics; }).some(function (t) { return t.done; }) &&
      BACKEND_ROADMAP.flatMap(function (p) { return p.topics; }).some(function (t) { return t.done; }) &&
      AI_ROADMAP.flatMap(function (p) { return p.topics; }).some(function (t) { return t.done; });
  } }
];

function checkAchievements() {
  ACHIEVEMENTS.forEach(function (a) {
    if (!state.achievementsUnlocked.includes(a.id) && a.check()) {
      state.achievementsUnlocked.push(a.id);
      saveState();
      showToast('Unlocked: ' + a.name, 'success');
      burstConfetti();
    }
  });
}

function roadmapProgress(phases) {
  const all = phases.flatMap(function (p) { return p.topics; });
  const done = all.filter(function (t) { return t.done; }).length;
  return { done: done, total: all.length, pct: all.length ? Math.round((done / all.length) * 100) : 0 };
}

function updateTopbarStats() {
  document.getElementById('topStreak').textContent = state.streak;
  document.getElementById('topXp').textContent = state.xp;
  document.getElementById('topLevel').textContent = state.level;
  document.getElementById('navDsaBadge').textContent = roadmapProgress(DSA_ROADMAP).pct + '%';
  document.getElementById('navBeBadge').textContent = roadmapProgress(BACKEND_ROADMAP).pct + '%';
  document.getElementById('navAiBadge').textContent = roadmapProgress(AI_ROADMAP).pct + '%';
  document.getElementById('navRevBadge').textContent = getRevisionQueue().today.length;
}

/* ---------------- Spaced Repetition Queue ---------------- */
function getRevisionQueue() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const intervals = [1, 3, 7, 21];
  const queues = { today: [], tomorrow: [], thisWeek: [], thisMonth: [] };
  Object.entries(state.topicState).forEach(function (entry) {
    const name = entry[0];
    const s = entry[1];
    if (!s || !s.done || !s.completedDate) return;
    const completed = new Date(s.completedDate + 'T00:00:00');
    intervals.forEach(function (days) {
      const due = new Date(completed);
      due.setDate(due.getDate() + days);
      const diff = Math.round((due - today) / 86400000);
      const item = { name: name, due: todayISO(due), interval: days };
      if (diff === 0) queues.today.push(item);
      else if (diff === 1) queues.tomorrow.push(item);
      else if (diff > 1 && diff <= 7) queues.thisWeek.push(item);
      else if (diff > 7 && diff <= 30) queues.thisMonth.push(item);
    });
  });
  return queues;
}

/* ---------------- Formatting Helpers ---------------- */
function escapeHtml(str) {
  return String(str || '').replace(/[&<>"']/g, function (m) {
    return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m];
  });
}

function highlightCode(code) {
  const escaped = escapeHtml(code);
  const kwPattern = new RegExp('\\b(function|const|let|var|if|else|for|while|return|class|new|import|from|require|await|async|true|false|null|def|as)\\b', 'g');
  const fnPattern = new RegExp('\\b([a-zA-Z_][a-zA-Z0-9_]*)(?=\\()', 'g');
  const strPattern = new RegExp("('[^']*'|\"[^\"]*\")", 'g');
  const lineCommentPattern = new RegExp('(\\/\\/[^\\n]*|#[^\\n]*)', 'g');
  const numPattern = new RegExp('\\b(\\d+\\.?\\d*)\\b', 'g');
  return escaped
    .replace(lineCommentPattern, '<span class="cm">$1</span>')
    .replace(strPattern, '<span class="str">$1</span>')
    .replace(kwPattern, '<span class="kw">$1</span>')
    .replace(fnPattern, '<span class="fn">$1</span>')
    .replace(numPattern, '<span class="num">$1</span>');
}

function markdownLite(text) {
  if (!text) return '';
  const normalized = String(text).replace(/\r\n?/g, '\n');
  let html = escapeHtml(normalized);
  const fenceRegex = new RegExp('```([\\s\\S]*?)```', 'g');
  const codeSpanRegex = new RegExp('`([^`]+)`', 'g');
  const h3Regex = new RegExp('^### (.*)$', 'gm');
  const liRegex = new RegExp('^- (.*)$', 'gm');
  const ulBlockRegex = new RegExp('(?:<li>.*?<\\/li>(?:\\n)?)+', 'g');
  html = html.replace(fenceRegex, function (_m, code) {
    return '<pre class="code-block">' + highlightCode(code.trim()) + '</pre>';
  });
  html = html.replace(codeSpanRegex, '<code style="background:var(--bg-elev-2); padding:2px 5px; border-radius:5px;">$1</code>');
  html = html.replace(h3Regex, '<h4 style="margin:10px 0 4px;font-size:13px;">$1</h4>');
  html = html.replace(liRegex, '<li>$1</li>');
  html = html.replace(ulBlockRegex, function (block) {
    return '<ul>' + block.replace(/\n/g, '') + '</ul>';
  });
  html = html.replace(/\n/g, '<br>');
  return html;
}

/* ---------------- Navigation & Render Dispatch ---------------- */
let currentView = 'dashboard';
const mainContent = document.getElementById('mainContent');
const RENDERERS = {};

function navigateTo(view) {
  currentView = view;
  document.querySelectorAll('.nav-item').forEach(function (n) {
    n.classList.toggle('active', n.dataset.view === view);
  });
  document.getElementById('sidebar').classList.remove('mobile-open');
  render();
}

function render() {
  const fn = RENDERERS[currentView] || RENDERERS.dashboard;
  mainContent.innerHTML = fn();
  wireViewEvents();
  updateTopbarStats();
}

document.querySelectorAll('.nav-item').forEach(function (item) {
  item.addEventListener('click', function () { navigateTo(item.dataset.view); });
});

/* ---------------- Dashboard ---------------- */
function todaysQuote() {
  const today = todayISO();
  if (state.quoteIndexDate !== today) {
    state.quoteIndexDate = today;
    state.quoteIndex = Math.floor(Math.random() * QUOTES.length);
    saveState();
  }
  return QUOTES[state.quoteIndex % QUOTES.length];
}

function todaysTip() {
  const cats = Object.keys(TIPS);
  const dayNum = new Date().getDate();
  const cat = cats[dayNum % cats.length];
  const list = TIPS[cat];
  return { cat: cat, text: list[dayNum % list.length] };
}

function ringSVG(pct, color, size) {
  size = size || 90;
  const r = (size - 14) / 2;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - pct / 100);
  return '<div class="ring-wrap"><svg width="' + size + '" height="' + size + '">' +
    '<circle cx="' + (size / 2) + '" cy="' + (size / 2) + '" r="' + r + '" stroke="var(--bg-elev-2)" stroke-width="9" fill="none"/>' +
    '<circle cx="' + (size / 2) + '" cy="' + (size / 2) + '" r="' + r + '" stroke="' + color + '" stroke-width="9" fill="none"' +
    ' stroke-dasharray="' + c + '" stroke-dashoffset="' + offset + '" stroke-linecap="round"' +
    ' transform="rotate(-90 ' + (size / 2) + ' ' + (size / 2) + ')" style="transition:stroke-dashoffset 1s cubic-bezier(.2,.8,.2,1);"/>' +
    '</svg><div class="ring-val">' + pct + '%</div></div>';
}

function todaysTasksAll() {
  return state.tasksByDate[todayISO()] || [];
}

RENDERERS.dashboard = function () {
  const dsa = roadmapProgress(DSA_ROADMAP);
  const be = roadmapProgress(BACKEND_ROADMAP);
  const ai = roadmapProgress(AI_ROADMAP);
  const overallDone = dsa.done + be.done + ai.done;
  const overallTotal = dsa.total + be.total + ai.total;
  const overallPct = overallTotal ? Math.round((overallDone / overallTotal) * 100) : 0;
  const tasks = todaysTasksAll();
  const doneCount = tasks.filter(function (t) { return t.completed; }).length;
  const rev = getRevisionQueue();
  const tip = todaysTip();
  const weekHours = Object.entries(state.studyHoursLog).filter(function (entry) {
    const dt = new Date(entry[0] + 'T00:00:00');
    const now = new Date();
    const diff = (now - dt) / 86400000;
    return diff >= 0 && diff < 7;
  }).reduce(function (acc, entry) { return acc + entry[1]; }, 0);

  return '<div class="view">' +
    '<div class="view-header">' +
      '<div>' +
        '<div class="eyebrow">Welcome back, Engineer</div>' +
        '<div class="view-title">Today, ' + new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }) + '</div>' +
        '<div class="view-desc">"' + escapeHtml(todaysQuote()) + '"</div>' +
      '</div>' +
      '<div style="display:flex; gap:8px;">' +
        '<button class="btn primary" data-open="quick-add-task">+ New Task</button>' +
        '<button class="btn" data-nav="pomodoro">⏳ Start Focus</button>' +
      '</div>' +
    '</div>' +
    '<div class="grid grid-4" style="margin-bottom:16px;">' +
      '<div class="card hoverable"><div class="card-title">🔥 Daily Streak</div><div class="stat-num">' + state.streak + ' days</div><div class="stat-label">Longest: ' + state.longestStreak + ' days</div></div>' +
      '<div class="card hoverable"><div class="card-title">📖 Today\'s Tasks</div><div class="stat-num">' + doneCount + '/' + tasks.length + '</div><div class="pbar" style="margin-top:10px;"><div style="width:' + (tasks.length ? (doneCount / tasks.length) * 100 : 0) + '%"></div></div></div>' +
      '<div class="card hoverable"><div class="card-title">⚡ Weekly Study Hours</div><div class="stat-num">' + weekHours.toFixed(1) + 'h</div><div class="stat-label">Goal: 25h / week</div></div>' +
      '<div class="card hoverable"><div class="card-title">🧩 Revision Due Today</div><div class="stat-num">' + rev.today.length + '</div><div class="stat-label"><a data-nav="revision" style="color:var(--accent-2); cursor:pointer;">Review now →</a></div></div>' +
    '</div>' +
    '<div class="grid grid-3" style="margin-bottom:16px;">' +
      '<div class="card hoverable" style="display:flex; align-items:center; gap:16px;">' + ringSVG(dsa.pct, 'var(--accent-2)') + '<div><div class="card-title" style="margin:0;">🧠 DSA Progress</div><div class="stat-label">' + dsa.done + '/' + dsa.total + ' topics</div></div></div>' +
      '<div class="card hoverable" style="display:flex; align-items:center; gap:16px;">' + ringSVG(be.pct, 'var(--mint)') + '<div><div class="card-title" style="margin:0;">⚙ Backend Progress</div><div class="stat-label">' + be.done + '/' + be.total + ' topics</div></div></div>' +
      '<div class="card hoverable" style="display:flex; align-items:center; gap:16px;">' + ringSVG(ai.pct, 'var(--blue)') + '<div><div class="card-title" style="margin:0;">🤖 AI Progress</div><div class="stat-label">' + ai.done + '/' + ai.total + ' topics</div></div></div>' +
    '</div>' +
    '<div class="grid grid-2" style="align-items:start;">' +
      '<div class="card">' +
        '<div class="card-title">📅 Today\'s Plan</div>' +
        renderTaskList(tasks.slice(0, 6)) +
        (tasks.length === 0 ? '<div class="empty-state" style="padding:20px 0;">Nothing on the board yet — pick one focused step for today.</div>' : '') +
        '<button class="btn ghost sm" data-nav="planner" style="margin-top:8px;">Open full planner →</button>' +
      '</div>' +
      '<div class="card">' +
        '<div class="card-title">🏆 Weekly & Monthly Goals</div>' +
        '<div style="margin-bottom:14px;"><div style="display:flex; justify-content:space-between; font-size:12.5px; margin-bottom:6px;"><span>Weekly: 5 DSA topics + 10 LeetCode</span><span>' + Math.min(100, Math.round(((dsa.done % 20) / 5) * 20)) + '%</span></div><div class="pbar mint"><div style="width:' + Math.min(100, dsa.done * 4) + '%"></div></div></div>' +
        '<div><div style="display:flex; justify-content:space-between; font-size:12.5px; margin-bottom:6px;"><span>Monthly: Overall roadmap completion</span><span>' + overallPct + '%</span></div><div class="pbar blue"><div style="width:' + overallPct + '%"></div></div></div>' +
        '<div style="margin-top:16px; padding-top:14px; border-top:1px solid var(--border);">' +
          '<div class="card-title" style="margin-bottom:8px;">💡 ' + tip.cat.charAt(0).toUpperCase() + tip.cat.slice(1) + ' Tip of the Day</div>' +
          '<div class="content-text">' + escapeHtml(tip.text) + '</div>' +
        '</div>' +
      '</div>' +
    '</div>' +
    '<div class="grid grid-4" style="margin-top:16px;">' +
      '<div class="card"><div class="card-title">💧 Water</div><div class="stat-num">' + state.waterToday + '/8</div><div style="display:flex; gap:5px; margin-top:8px;">' +
        Array.from({ length: 8 }).map(function (_v, i) {
          return '<div style="flex:1;height:20px;border-radius:5px;background:' + (i < state.waterToday ? 'var(--blue)' : 'var(--bg-elev-2)') + ';cursor:pointer;" data-water="' + (i + 1) + '"></div>';
        }).join('') +
      '</div></div>' +
      '<div class="card"><div class="card-title">💤 Sleep Goal</div><div class="stat-num">' + state.sleepGoalHrs + 'h</div><div class="stat-label">Tracked nightly in Habits</div></div>' +
      '<div class="card"><div class="card-title">📚 Overall Progress</div><div class="stat-num">' + overallPct + '%</div><div class="pbar" style="margin-top:8px;"><div style="width:' + overallPct + '%"></div></div></div>' +
      '<div class="card"><div class="card-title">⚡ Level ' + state.level + '</div><div class="xp-bar-wrap"><div class="level-badge">' + state.level + '</div><div style="flex:1;"><div class="pbar"><div style="width:' + Math.round((state.xp / xpForLevel(state.level)) * 100) + '%"></div></div><div class="stat-label" style="margin-top:4px;">' + state.xp + '/' + xpForLevel(state.level) + ' XP</div></div></div></div>' +
    '</div>' +
  '</div>';
};

function renderTaskList(tasks) {
  if (!tasks || !tasks.length) return '';
  return tasks.map(function (t) {
    return '<div class="task-row ' + (t.completed ? 'completed' : '') + '" data-task-row="' + t.id + '">' +
      '<div class="checkbox ' + (t.completed ? 'checked' : '') + '" data-toggle-task="' + t.id + '">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M20 6L9 17l-5-5"/></svg>' +
      '</div>' +
      '<div class="task-main">' +
        '<div class="task-title">' + escapeHtml(t.title) + '</div>' +
        '<div class="task-meta">' +
          '<span class="priority-dot ' + t.priority + '"></span><span>' + t.priority + '</span>' +
          '<span>· ' + t.section + '</span>' +
          (t.estMin ? '<span>· ' + t.estMin + 'm est</span>' : '') +
          (t.tag ? '<span class="badge tag">' + escapeHtml(t.tag) + '</span>' : '') +
        '</div>' +
      '</div>' +
      '<button class="icon-btn" data-edit-task="' + t.id + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4L16.5 3.5z"/></svg></button>' +
      '<button class="icon-btn" data-del-task="' + t.id + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2m3 0v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6h14z"/></svg></button>' +
    '</div>';
  }).join('');
}

/* ---------------- Daily & Weekly Planners ---------------- */
let plannerDate = todayISO();
function tasksFor(date) {
  if (!state.tasksByDate[date]) state.tasksByDate[date] = [];
  return state.tasksByDate[date];
}

RENDERERS.planner = function () {
  const tasks = tasksFor(plannerDate);
  const bySection = SECTIONS.map(function (s) {
    return { section: s, list: tasks.filter(function (t) { return t.section === s; }) };
  });
  const y = new Date(plannerDate + 'T00:00:00');
  y.setDate(y.getDate() - 1);
  const unfinishedYesterday = (state.tasksByDate[todayISO(y)] || []).filter(function (t) { return !t.completed; });

  return '<div class="view">' +
    '<div class="view-header">' +
      '<div><div class="eyebrow">Daily Planner</div><div class="view-title">' + fmtDate(plannerDate) + '</div></div>' +
      '<div style="display:flex; gap:8px; align-items:center;">' +
        '<button class="icon-btn" id="plannerPrev"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 18l-6-6 6-6"/></svg></button>' +
        '<input type="date" id="plannerDateInput" value="' + plannerDate + '" class="theme-select" style="padding:7px 10px;">' +
        '<button class="icon-btn" id="plannerNext"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18l6-6-6-6"/></svg></button>' +
        '<button class="btn primary" data-open="quick-add-task">+ Add Task</button>' +
      '</div>' +
    '</div>' +
    (unfinishedYesterday.length ? (
      '<div class="card" style="margin-bottom:16px; border-color:var(--amber);">' +
        '<div class="card-title" style="color:var(--amber);">⚠ ' + unfinishedYesterday.length + ' unfinished task(s) from yesterday</div>' +
        '<div style="display:flex; flex-wrap:wrap; gap:8px; margin-top:8px;">' +
          unfinishedYesterday.map(function (t) { return '<span class="chip">' + escapeHtml(t.title) + '</span>'; }).join('') +
        '</div>' +
        '<button class="btn sm" style="margin-top:10px;" data-carry-tasks="1">Bring into this day</button>' +
      '</div>'
    ) : '') +
    '<div class="grid grid-4">' +
      bySection.map(function (sec) {
        return '<div class="day-col">' +
          '<h4>' + sec.section + ' <span style="float:right; color:var(--text-faint);">' + sec.list.filter(function (t) { return t.completed; }).length + '/' + sec.list.length + '</span></h4>' +
          (sec.list.length ? renderTaskList(sec.list) : '<div class="empty-state" style="padding:16px 0;font-size:12px;">Nothing planned</div>') +
          '<button class="btn ghost sm" style="width:100%; margin-top:8px;" data-open="quick-add-task" data-section="' + sec.section + '">+ Add to ' + sec.section + '</button>' +
        '</div>';
      }).join('') +
    '</div>' +
  '</div>';
};

function startOfWeek(date) {
  const d = new Date(date + 'T00:00:00');
  const day = d.getDay();
  const diff = (day === 0 ? -6 : 1) - day;
  d.setDate(d.getDate() + diff);
  return d;
}
let weekAnchor = todayISO();

function suggestTaskFor(_date) {
  const nextDsa = DSA_ROADMAP.flatMap(function (p) { return p.topics; }).find(function (t) { return !t.done; });
  return nextDsa ? nextDsa.name : null;
}

RENDERERS.weekly = function () {
  const start = startOfWeek(weekAnchor);
  const days = Array.from({ length: 7 }).map(function (_v, i) {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    return todayISO(d);
  });
  const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  return '<div class="view">' +
    '<div class="view-header">' +
      '<div><div class="eyebrow">Weekly Planner</div><div class="view-title">Week of ' + fmtDate(days[0]) + '</div></div>' +
      '<div style="display:flex; gap:8px;">' +
        '<button class="btn" id="weekPrev">← Prev week</button>' +
        '<button class="btn" id="weekNext">Next week →</button>' +
      '</div>' +
    '</div>' +
    '<div class="grid" style="grid-template-columns:repeat(7,1fr); gap:10px;">' +
      days.map(function (d, i) {
        const tasks = state.tasksByDate[d] || [];
        const suggestion = suggestTaskFor(d);
        return '<div class="day-col" style="' + (d === todayISO() ? 'border-color:var(--accent);' : '') + '">' +
          '<h4>' + dayNames[i] + '<br><span style="color:var(--text-faint); font-weight:400;">' + d.slice(5) + '</span></h4>' +
          (tasks.length ? tasks.slice(0, 4).map(function (t) {
            return '<div class="task-row" style="padding:6px 4px;"><div class="checkbox ' + (t.completed ? 'checked' : '') + '" data-toggle-task="' + t.id + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M20 6L9 17l-5-5"/></svg></div><div class="task-title" style="font-size:12px; ' + (t.completed ? 'text-decoration:line-through;color:var(--text-faint);' : '') + '">' + escapeHtml(t.title) + '</div></div>';
          }).join('') : '<div style="font-size:11.5px; color:var(--text-faint); padding:8px 0;">' + (suggestion ? 'Next up: ' + escapeHtml(suggestion) : 'No tasks') + '</div>') +
          '<button class="btn ghost sm" style="width:100%; margin-top:6px;" data-open="quick-add-task" data-date="' + d + '">+ Add</button>' +
        '</div>';
      }).join('') +
    '</div>' +
  '</div>';
};

/* ---------------- Roadmap Views & Topic Modal ---------------- */
const openPhases = { dsa: new Set([1]), backend: new Set([1]), ai: new Set([1]) };

function makeRoadmapRenderer(key, phases, icon, titleText, descText) {
  return function () {
    const prog = roadmapProgress(phases);
    return '<div class="view">' +
      '<div class="view-header">' +
        '<div><div class="eyebrow">' + icon + ' Curriculum</div><div class="view-title">' + titleText + '</div><div class="view-desc">' + descText + '</div></div>' +
        '<div class="card" style="padding:12px 18px; display:flex; align-items:center; gap:12px;">' + ringSVG(prog.pct, 'var(--accent-2)', 56) + '<div><div style="font-weight:800; font-size:15px;">' + prog.done + '/' + prog.total + '</div><div class="stat-label">topics done</div></div></div>' +
      '</div>' +
      phases.map(function (phase) {
        const pp = roadmapProgress([phase]);
        const isOpen = openPhases[key].has(phase.phase);
        return '<div class="phase-block ' + (isOpen ? 'open' : '') + '" data-phase-key="' + key + '" data-phase-num="' + phase.phase + '">' +
          '<div class="phase-head" data-toggle-phase="' + phase.phase + '">' +
            '<div class="phase-num">' + phase.phase + '</div>' +
            '<div class="phase-title">' + escapeHtml(phase.title) + '</div>' +
            '<div class="phase-count">' + pp.done + '/' + pp.total + ' · ' + pp.pct + '%</div>' +
            '<svg class="chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18l6-6-6-6"/></svg>' +
          '</div>' +
          '<div class="phase-topics">' +
            phase.topics.map(function (t) {
              return '<div class="topic-row" data-open-topic="' + key + '::' + t.id + '">' +
                '<div class="checkbox ' + (t.done ? 'checked' : '') + '" data-toggle-topic="' + key + '::' + t.id + '">' +
                  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M20 6L9 17l-5-5"/></svg>' +
                '</div>' +
                '<div class="topic-name ' + (t.done ? 'done' : '') + '">' + escapeHtml(t.name) + '</div>' +
                (t.isDeep ? '<span class="badge tag">Core guide</span>' : '') +
                '<span class="badge ' + t.difficulty.toLowerCase() + '">' + t.difficulty + '</span>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</div>';
      }).join('') +
    '</div>';
  };
}

RENDERERS.dsa = makeRoadmapRenderer('dsa', DSA_ROADMAP, '🧠', 'DSA Roadmap', 'Structured progression from complexity basics through graphs and dynamic programming.');
RENDERERS.backend = makeRoadmapRenderer('backend', BACKEND_ROADMAP, '⚙', 'Backend Engineering Roadmap', 'HTTP fundamentals, relational & document stores, auth, caching, and queues.');
RENDERERS.ai = makeRoadmapRenderer('ai', AI_ROADMAP, '🤖', 'AI & ML Roadmap', 'Data pipelines, classical models, neural networks, and grounded retrieval.');

function findTopic(key, topicId) {
  const phases = ALL_ROADMAPS[key] || [];
  for (let i = 0; i < phases.length; i++) {
    const t = phases[i].topics.find(function (item) { return item.id === topicId; });
    if (t) return t;
  }
  return null;
}

function toggleTopicDone(key, topicId) {
  const t = findTopic(key, topicId);
  if (!t) return;
  t.done = !t.done;
  t.completedDate = t.done ? todayISO() : null;
  persistTopic(t);
  if (t.done) {
    addXP(20, t.name);
    logStudyHours(0.25);
  }
  render();
}

function logStudyHours(h) {
  const d = todayISO();
  state.studyHoursLog[d] = (state.studyHoursLog[d] || 0) + h;
  saveState();
}

function openTopicModal(key, topicId) {
  const t = findTopic(key, topicId);
  if (!t) return;
  const c = t.content || { theory: '', links: [] };
  const modalRoot = document.getElementById('modalRoot');
  modalRoot.innerHTML = '<div class="modal-overlay" id="topicModalOverlay">' +
    '<div class="modal" style="max-width:840px;">' +
      '<div class="modal-head">' +
        '<div>' +
          '<h2>' + escapeHtml(t.name) + '</h2>' +
          '<div style="margin-top:6px; display:flex; gap:8px; align-items:center;">' +
            '<span class="badge ' + t.difficulty.toLowerCase() + '">' + t.difficulty + '</span>' +
            (t.done ? '<span class="badge done">✔ Completed' + (t.completedDate ? ' on ' + t.completedDate : '') + '</span>' : '') +
          '</div>' +
        '</div>' +
        '<button class="icon-btn" id="closeTopicModal">✕</button>' +
      '</div>' +
      '<div class="modal-body">' +
        '<div class="section-block"><h3>Key Concepts</h3><div class="content-text">' + markdownLite(c.theory) + '</div></div>' +
        '<div class="section-block"><h3>Reference Links</h3><div class="chip-row">' +
          (c.links || []).map(function (l) {
            return '<a href="' + escapeHtml(l.url) + '" target="_blank" rel="noopener noreferrer" class="chip">' + escapeHtml(l.name) + ' ↗</a>';
          }).join('') +
        '</div></div>' +
        '<div class="section-block">' +
          '<h3>Personal Notes <span style="color:var(--text-faint); font-weight:500; text-transform:none;">(autosaves &amp; saves on close)</span></h3>' +
          '<textarea class="notes-editor" id="personalNotesArea" placeholder="Jot down edge cases, tricky invariants, or your own summary...">' + escapeHtml(t.notesText || '') + '</textarea>' +
        '</div>' +
      '</div>' +
      '<div class="modal-foot">' +
        '<button class="btn" id="cancelTopicModal">Close</button>' +
        '<button class="btn ' + (t.done ? 'danger' : 'primary') + '" id="toggleDoneInModal">' + (t.done ? 'Mark Incomplete' : '✔ Mark Complete') + '</button>' +
      '</div>' +
    '</div>' +
  '</div>';

  const notesArea = document.getElementById('personalNotesArea');
  let saveTimer;
  const flushNotes = function () {
    clearTimeout(saveTimer);
    t.notesText = notesArea.value;
    persistTopic(t);
  };
  notesArea.addEventListener('input', function () {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      t.notesText = notesArea.value;
      persistTopic(t);
    }, 400);
  });
  notesArea.addEventListener('blur', flushNotes);

  const closeAndRefresh = function () {
    flushNotes();
    closeTopicModal();
  };
  document.getElementById('closeTopicModal').onclick = closeAndRefresh;
  document.getElementById('cancelTopicModal').onclick = closeAndRefresh;
  document.getElementById('toggleDoneInModal').onclick = function () {
    flushNotes();
    toggleTopicDone(key, topicId);
    closeTopicModal();
  };
  document.getElementById('topicModalOverlay').addEventListener('click', function (e) {
    if (e.target.id === 'topicModalOverlay') closeAndRefresh();
  });
}

function closeTopicModal() {
  document.getElementById('modalRoot').innerHTML = '';
  render();
}

/* ---------------- LeetCode Tracker ---------------- */
let leetFilter = 'all';
RENDERERS.leetcode = function () {
  hydrateLeetcode();
  const solved = LEETCODE_LIVE.filter(function (p) { return p.solved; });
  const easy = solved.filter(function (p) { return p.difficulty === 'Easy'; }).length;
  const medium = solved.filter(function (p) { return p.difficulty === 'Medium'; }).length;
  const hard = solved.filter(function (p) { return p.difficulty === 'Hard'; }).length;
  const favorites = LEETCODE_LIVE.filter(function (p) { return p.favorite; });
  const patterns = {};
  LEETCODE_LIVE.forEach(function (p) {
    if (!patterns[p.pattern]) patterns[p.pattern] = { done: 0, total: 0 };
    patterns[p.pattern].total += 1;
    if (p.solved) patterns[p.pattern].done += 1;
  });

  let list = LEETCODE_LIVE;
  if (leetFilter === 'solved') list = list.filter(function (p) { return p.solved; });
  if (leetFilter === 'unsolved') list = list.filter(function (p) { return !p.solved; });
  if (leetFilter === 'favorite') list = list.filter(function (p) { return p.favorite; });

  return '<div class="view">' +
    '<div class="view-header">' +
      '<div><div class="eyebrow">Practice</div><div class="view-title">LeetCode Tracker</div></div>' +
      '<button class="btn primary" id="addLeetBtn">+ Add Problem</button>' +
    '</div>' +
    '<div class="grid grid-4" style="margin-bottom:16px;">' +
      '<div class="card"><div class="card-title">Total Solved</div><div class="stat-num">' + solved.length + '</div></div>' +
      '<div class="card"><div class="card-title">Easy</div><div class="stat-num" style="color:var(--mint);">' + easy + '</div></div>' +
      '<div class="card"><div class="card-title">Medium</div><div class="stat-num" style="color:var(--amber);">' + medium + '</div></div>' +
      '<div class="card"><div class="card-title">Hard</div><div class="stat-num" style="color:var(--coral);">' + hard + '</div></div>' +
    '</div>' +
    '<div class="grid grid-2" style="margin-bottom:16px;">' +
      '<div class="card"><div class="card-title">Pattern-wise Progress</div>' +
        Object.entries(patterns).map(function (entry) {
          const pat = entry[0];
          const v = entry[1];
          return '<div style="margin-bottom:10px;"><div style="display:flex; justify-content:space-between; font-size:12.5px; margin-bottom:4px;"><span>' + escapeHtml(pat) + '</span><span>' + v.done + '/' + v.total + '</span></div><div class="pbar"><div style="width:' + (v.total ? (v.done / v.total) * 100 : 0) + '%"></div></div></div>';
        }).join('') +
      '</div>' +
      '<div class="card">' +
        '<div class="card-title">⭐ Favorites &amp; Revisit List</div>' +
        (favorites.length ? favorites.map(function (p) {
          return '<div class="task-row"><div class="task-main"><div class="task-title">' + escapeHtml(p.name) + '</div><div class="task-meta"><span class="badge ' + p.difficulty.toLowerCase() + '">' + p.difficulty + '</span><span>' + escapeHtml(p.pattern) + '</span></div></div></div>';
        }).join('') : '<div class="empty-state" style="padding:16px 0;">Star problems worth revisiting before interviews</div>') +
        '<div class="card-title" style="margin-top:16px;">📆 Daily Habit</div>' +
        '<div class="content-text">Solving a problem marks today\'s LeetCode habit automatically and awards +15 XP.</div>' +
      '</div>' +
    '</div>' +
    '<div class="card">' +
      '<div class="tabs">' +
        '<div class="tab ' + (leetFilter === 'all' ? 'active' : '') + '" data-leet-filter="all">All (' + LEETCODE_LIVE.length + ')</div>' +
        '<div class="tab ' + (leetFilter === 'solved' ? 'active' : '') + '" data-leet-filter="solved">Solved (' + solved.length + ')</div>' +
        '<div class="tab ' + (leetFilter === 'unsolved' ? 'active' : '') + '" data-leet-filter="unsolved">Unsolved (' + (LEETCODE_LIVE.length - solved.length) + ')</div>' +
        '<div class="tab ' + (leetFilter === 'favorite' ? 'active' : '') + '" data-leet-filter="favorite">Favorites (' + favorites.length + ')</div>' +
      '</div>' +
      list.map(function (p) {
        return '<div class="task-row">' +
          '<div class="checkbox ' + (p.solved ? 'checked' : '') + '" data-toggle-leet="' + p.id + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M20 6L9 17l-5-5"/></svg></div>' +
          '<div class="task-main">' +
            '<div class="task-title">' + (p.solved ? '<span style="text-decoration:line-through;color:var(--text-faint);">' + escapeHtml(p.name) + '</span>' : escapeHtml(p.name)) + '</div>' +
            '<div class="task-meta"><span class="badge ' + p.difficulty.toLowerCase() + '">' + p.difficulty + '</span><span class="badge tag">' + escapeHtml(p.pattern) + '</span></div>' +
          '</div>' +
          '<button class="icon-btn" data-fav-leet="' + p.id + '" title="Toggle favorite" style="' + (p.favorite ? 'color:var(--amber);border-color:var(--amber);' : '') + '">★</button>' +
          '<a href="' + escapeHtml(p.url) + '" target="_blank" rel="noopener noreferrer" class="icon-btn" title="Open on LeetCode">↗</a>' +
        '</div>';
      }).join('') +
    '</div>' +
  '</div>';
};

/* ---------------- Contests & Revision ---------------- */
function nextDayOfWeek(dayIndex, hour) {
  const now = new Date();
  const d = new Date(now);
  d.setHours(hour, 30, 0, 0);
  let diff = (dayIndex - now.getDay() + 7) % 7;
  if (diff === 0 && now > d) diff = 7;
  d.setDate(now.getDate() + diff);
  return d;
}

function countdown(target) {
  const diff = target - new Date();
  if (diff <= 0) return 'starting soon';
  const h = Math.floor(diff / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  const days = Math.floor(h / 24);
  return days > 0 ? (days + 'd ' + (h % 24) + 'h ' + m + 'm') : (h + 'h ' + m + 'm');
}

const CONTEST_LIST = [
  { name: 'LeetCode Weekly Contest', day: 0, hour: 8, key: 'lcWeekly', site: 'leetcode.com' },
  { name: 'LeetCode Biweekly Contest', day: 6, hour: 20, key: 'lcBiweekly', site: 'leetcode.com' },
  { name: 'Codeforces Div 2', day: 2, hour: 20, key: 'cfDiv2', site: 'codeforces.com' },
  { name: 'CodeChef Starters', day: 3, hour: 20, key: 'ccStarters', site: 'codechef.com' },
  { name: 'AtCoder Beginner Contest', day: 6, hour: 17, key: 'atcoder', site: 'atcoder.jp' }
];

RENDERERS.contests = function () {
  return '<div class="view">' +
    '<div class="view-header"><div><div class="eyebrow">Practice</div><div class="view-title">Contest Reminders</div><div class="view-desc">Upcoming weekly contest windows in your local time.</div></div></div>' +
    '<div class="grid grid-3">' +
      CONTEST_LIST.map(function (c) {
        const target = nextDayOfWeek(c.day, c.hour);
        return '<div class="card hoverable">' +
          '<div class="card-title">' + escapeHtml(c.name) + '</div>' +
          '<div class="stat-num" style="font-size:22px;">' + countdown(target) + '</div>' +
          '<div class="stat-label">' + target.toLocaleString(undefined, { weekday: 'long', hour: '2-digit', minute: '2-digit' }) + '</div>' +
          '<div style="display:flex; justify-content:space-between; align-items:center; margin-top:12px;">' +
            '<a href="https://' + c.site + '" target="_blank" rel="noopener noreferrer" class="btn sm ghost">Open site ↗</a>' +
            '<label style="display:flex; align-items:center; gap:6px; font-size:12px; color:var(--text-dim);">' +
              '<input type="checkbox" data-contest-remind="' + c.key + '" ' + (state.contestReminders[c.key] ? 'checked' : '') + '> Remind me' +
            '</label>' +
          '</div>' +
        '</div>';
      }).join('') +
    '</div>' +
  '</div>';
};

RENDERERS.revision = function () {
  const q = getRevisionQueue();
  function block(title, items, color) {
    return '<div class="card" style="margin-bottom:14px;">' +
      '<div class="card-title" style="color:' + color + ';">' + title + ' (' + items.length + ')</div>' +
      (items.length ? items.map(function (i) {
        return '<div class="task-row"><div class="task-main"><div class="task-title">' + escapeHtml(i.name) + '</div><div class="task-meta"><span>Interval: ' + i.interval + ' day' + (i.interval > 1 ? 's' : '') + '</span></div></div><button class="btn sm" data-revise-open="' + escapeHtml(i.name) + '">Review</button></div>';
      }).join('') : '<div class="empty-state" style="padding:14px 0;">Nothing scheduled in this bucket.</div>') +
    '</div>';
  }

  return '<div class="view">' +
    '<div class="view-header"><div><div class="eyebrow">Practice</div><div class="view-title">Revision Queue</div><div class="view-desc">Scheduled at 1, 3, 7, and 21 days after completing a topic so concepts stick.</div></div></div>' +
    block('Revise Today', q.today, 'var(--coral)') +
    block('Revise Tomorrow', q.tomorrow, 'var(--amber)') +
    block('This Week', q.thisWeek, 'var(--blue)') +
    block('This Month', q.thisMonth, 'var(--text-dim)') +
  '</div>';
};

function openTopicByName(name) {
  for (const entry of Object.entries(ALL_ROADMAPS)) {
    const key = entry[0];
    const phases = entry[1];
    for (let i = 0; i < phases.length; i++) {
      const t = phases[i].topics.find(function (item) { return item.name === name; });
      if (t) {
        openTopicModal(key, t.id);
        return;
      }
    }
  }
}

/* ---------------- Projects ---------------- */
let projectTab = 'dsa';
RENDERERS.projects = function () {
  hydrateProjects();
  const cats = { dsa: '🧠 DSA Projects', backend: '⚙ Backend Projects', ai: '🤖 AI Projects' };
  return '<div class="view">' +
    '<div class="view-header"><div><div class="eyebrow">Build</div><div class="view-title">Projects</div></div></div>' +
    '<div class="tabs">' +
      Object.entries(cats).map(function (entry) {
        return '<div class="tab ' + (projectTab === entry[0] ? 'active' : '') + '" data-project-tab="' + entry[0] + '">' + entry[1] + '</div>';
      }).join('') +
    '</div>' +
    '<div class="grid grid-3">' +
      PROJECTS_LIVE[projectTab].map(function (p) {
        return '<div class="card hoverable">' +
          '<div style="display:flex; justify-content:space-between; align-items:start;">' +
            '<div class="card-title" style="margin:0;">' + escapeHtml(p.name) + '</div>' +
            '<span class="badge ' + p.difficulty.toLowerCase() + '">' + p.difficulty + '</span>' +
          '</div>' +
          '<div class="pbar" style="margin:12px 0 6px;"><div style="width:' + p.completion + '%"></div></div>' +
          '<div class="stat-label">' + p.completion + '% complete · ' + p.status.replace('-', ' ') + '</div>' +
          '<div class="content-text" style="margin-top:10px;"><strong style="color:var(--text);">Milestones</strong><ul>' +
            p.requirements.map(function (r, i) {
              return '<li><label style="cursor:pointer;"><input type="checkbox" data-project-check="' + p.id + '::' + i + '" ' + (p.checklist[i] ? 'checked' : '') + '> ' + escapeHtml(r) + '</label></li>';
            }).join('') +
          '</ul></div>' +
          '<div class="field" style="margin-top:10px;"><label>Repository URL</label><input type="text" data-project-github="' + p.id + '" value="' + escapeHtml(p.github || '') + '" placeholder="https://github.com/you/project"></div>' +
          '<div class="field"><label>Engineering Notes</label><textarea data-project-notes="' + p.id + '" placeholder="Architecture notes, trade-offs, next steps...">' + escapeHtml(p.notes || '') + '</textarea></div>' +
          '<select class="theme-select" style="width:100%;" data-project-status="' + p.id + '">' +
            '<option value="not-started" ' + (p.status === 'not-started' ? 'selected' : '') + '>Not started</option>' +
            '<option value="in-progress" ' + (p.status === 'in-progress' ? 'selected' : '') + '>In progress</option>' +
            '<option value="completed" ' + (p.status === 'completed' ? 'selected' : '') + '>Completed</option>' +
          '</select>' +
        '</div>';
      }).join('') +
    '</div>' +
  '</div>';
};

/* ---------------- Pomodoro Timer ---------------- */
let pomodoro = {
  running: false,
  remaining: (state.pomodoroSettings.length || 25) * 60,
  total: (state.pomodoroSettings.length || 25) * 60,
  mode: 'focus',
  intervalId: null
};

function clearPomodoroInterval() {
  if (pomodoro.intervalId !== null) {
    clearInterval(pomodoro.intervalId);
    pomodoro.intervalId = null;
  }
}

function pomodoroSetLength(mins) {
  const safeMins = Math.max(1, Math.min(240, Math.round(Number(mins) || 25)));
  clearPomodoroInterval();
  pomodoro.running = false;
  pomodoro.mode = 'focus';
  pomodoro.total = safeMins * 60;
  pomodoro.remaining = safeMins * 60;
  state.pomodoroSettings.length = safeMins;
  saveState();
  renderPomodoroTick();
}

function pomodoroSetBreak(mins) {
  const safeBreak = Math.max(1, Math.min(60, Math.round(Number(mins) || 5)));
  state.pomodoroSettings.breakLength = safeBreak;
  if (pomodoro.mode === 'break' && !pomodoro.running) {
    pomodoro.total = safeBreak * 60;
    pomodoro.remaining = safeBreak * 60;
  }
  saveState();
  renderPomodoroTick();
}

function pomodoroToggle() {
  if (pomodoro.running) {
    pomodoro.running = false;
    clearPomodoroInterval();
    renderPomodoroTick();
    return;
  }
  if (pomodoro.remaining <= 0) {
    pomodoro.remaining = pomodoro.total;
  }
  pomodoro.running = true;
  clearPomodoroInterval();
  pomodoro.intervalId = setInterval(function () {
    pomodoro.remaining = Math.max(0, pomodoro.remaining - 1);
    if (pomodoro.remaining <= 0) {
      clearPomodoroInterval();
      pomodoro.running = false;
      if (pomodoro.mode === 'focus') {
        showToast('Focus block complete — take a breather!', 'success');
        burstConfetti();
        addXP(15, 'Pomodoro session');
        logStudyHours(pomodoro.total / 3600);
        pomodoro.mode = 'break';
        pomodoro.total = (state.pomodoroSettings.breakLength || 5) * 60;
        pomodoro.remaining = pomodoro.total;
      } else {
        showToast('Break finished — ready for another block!', 'xp');
        pomodoro.mode = 'focus';
        pomodoro.total = (state.pomodoroSettings.length || 25) * 60;
        pomodoro.remaining = pomodoro.total;
      }
    }
    renderPomodoroTick();
  }, 1000);
  renderPomodoroTick();
}

function pomodoroReset() {
  clearPomodoroInterval();
  pomodoro.running = false;
  pomodoro.mode = 'focus';
  pomodoro.total = (state.pomodoroSettings.length || 25) * 60;
  pomodoro.remaining = pomodoro.total;
  renderPomodoroTick();
}

function renderPomodoroTick() {
  const el = document.getElementById('timerDisplay');
  if (!el) return;
  const safeRemaining = Math.max(0, pomodoro.remaining);
  const m = Math.floor(safeRemaining / 60);
  const s = safeRemaining % 60;
  el.textContent = String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  const ring = document.getElementById('timerRingProgress');
  if (ring) {
    const ratio = pomodoro.total > 0 ? Math.min(1, Math.max(0, (pomodoro.total - safeRemaining) / pomodoro.total)) : 0;
    const r = 130;
    const c = 2 * Math.PI * r;
    ring.setAttribute('stroke-dashoffset', String(c * (1 - ratio)));
  }
  const modeLabel = document.getElementById('timerMode');
  if (modeLabel) modeLabel.textContent = pomodoro.mode === 'focus' ? 'Focus session' : 'Break';
  const btn = document.getElementById('timerToggleBtn');
  if (btn) btn.textContent = pomodoro.running ? '⏸ Pause' : '▶ Start';
}

RENDERERS.pomodoro = function () {
  const r = 130;
  const c = 2 * Math.PI * r;
  const presetLengths = [25, 45, 60];
  const isCustomLen = !presetLengths.includes(state.pomodoroSettings.length);
  return '<div class="view">' +
    '<div class="view-header"><div><div class="eyebrow">Focus</div><div class="view-title">Pomodoro Timer</div></div></div>' +
    '<div class="grid grid-2">' +
      '<div class="card" style="text-align:center; padding:36px;">' +
        '<div class="eyebrow" id="timerMode">' + (pomodoro.mode === 'focus' ? 'Focus session' : 'Break') + '</div>' +
        '<div class="timer-ring-wrap"><svg width="280" height="280">' +
          '<circle cx="140" cy="140" r="' + r + '" stroke="var(--bg-elev-2)" stroke-width="10" fill="none"/>' +
          '<circle id="timerRingProgress" cx="140" cy="140" r="' + r + '" stroke="var(--accent-2)" stroke-width="10" fill="none" stroke-dasharray="' + c + '" stroke-dashoffset="' + c + '" stroke-linecap="round" transform="rotate(-90 140 140)" style="transition:stroke-dashoffset 1s linear;"/>' +
        '</svg></div>' +
        '<div class="timer-display" id="timerDisplay" style="margin-top:-190px;">25:00</div>' +
        '<div style="margin-top:110px; display:flex; gap:10px; justify-content:center; flex-wrap:wrap;">' +
          '<button class="btn primary" id="timerToggleBtn">' + (pomodoro.running ? '⏸ Pause' : '▶ Start') + '</button>' +
          '<button class="btn" id="timerResetBtn">↺ Reset</button>' +
          '<button class="btn" id="timerFullscreenBtn">⛶ Focus Mode</button>' +
        '</div>' +
      '</div>' +
      '<div class="card">' +
        '<div class="card-title">Session Length</div>' +
        '<div class="chip-row" style="margin-bottom:18px;">' +
          '<span class="chip ' + (state.pomodoroSettings.length === 25 ? 'active' : '') + '" data-pomo-len="25">25 min</span>' +
          '<span class="chip ' + (state.pomodoroSettings.length === 45 ? 'active' : '') + '" data-pomo-len="45">45 min</span>' +
          '<span class="chip ' + (state.pomodoroSettings.length === 60 ? 'active' : '') + '" data-pomo-len="60">60 min</span>' +
          '<span class="chip ' + (isCustomLen ? 'active' : '') + '" id="pomoCustomTrigger">' + (isCustomLen ? state.pomodoroSettings.length + ' min (Custom)' : 'Custom…') + '</span>' +
        '</div>' +
        '<div class="card-title">Break Length</div>' +
        '<div class="chip-row" style="margin-bottom:18px;">' +
          '<span class="chip ' + (state.pomodoroSettings.breakLength === 5 ? 'active' : '') + '" data-pomo-break="5">5 min</span>' +
          '<span class="chip ' + (state.pomodoroSettings.breakLength === 10 ? 'active' : '') + '" data-pomo-break="10">10 min</span>' +
          '<span class="chip ' + (state.pomodoroSettings.breakLength === 15 ? 'active' : '') + '" data-pomo-break="15">15 min</span>' +
        '</div>' +
        '<div class="card-title">Focus Workflow</div>' +
        '<div class="content-text">Press <strong>Space</strong> here to start or pause, <strong>Reset</strong> to return to your focus block, or <strong>Focus Mode</strong> to toggle fullscreen while working.</div>' +
      '</div>' +
    '</div>' +
  '</div>';
};

/* ---------------- Habits & Calendar ---------------- */
RENDERERS.habits = function () {
  const days = Array.from({ length: 14 }).map(function (_v, i) {
    const d = new Date();
    d.setDate(d.getDate() - (13 - i));
    return todayISO(d);
  });

  return '<div class="view">' +
    '<div class="view-header"><div><div class="eyebrow">Focus</div><div class="view-title">Habit Tracker</div><div class="view-desc">Last 14 days · click any dot to log or clear that day.</div></div></div>' +
    '<div class="card">' +
      Object.keys(state.habits).map(function (name) {
        const habit = state.habits[name] || {};
        const streak = habitStreak(habit);
        return '<div class="habit-row">' +
          '<div style="width:170px; font-weight:600; font-size:13px;">' + escapeHtml(name) + '</div>' +
          '<div style="font-size:11.5px; color:var(--amber); width:70px;">🔥 ' + streak + 'd</div>' +
          '<div class="habit-dots" style="margin-left:0;">' +
            days.map(function (d) {
              return '<div class="habit-dot ' + (habit[d] ? 'on' : '') + '" data-habit-toggle="' + escapeHtml(name) + '::' + d + '" title="' + d + '"></div>';
            }).join('') +
          '</div>' +
        '</div>';
      }).join('') +
    '</div>' +
  '</div>';
};

let calMonth = new Date().getMonth();
let calYear = new Date().getFullYear();

RENDERERS.calendar = function () {
  const first = new Date(calYear, calMonth, 1);
  const startDay = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const monthName = first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  let cells = '';
  for (let i = 0; i < startDay; i++) cells += '<div class="cal-day empty"></div>';
  for (let day = 1; day <= daysInMonth; day++) {
    const iso = calYear + '-' + String(calMonth + 1).padStart(2, '0') + '-' + String(day).padStart(2, '0');
    const hasTasks = (state.tasksByDate[iso] || []).length > 0;
    const hasNote = !!(state.calendarNotes[iso] && state.calendarNotes[iso].notes);
    const isToday = iso === todayISO();
    cells += '<div class="cal-day ' + (isToday ? 'today' : '') + '" data-cal-day="' + iso + '"><span class="dnum">' + day + '</span>' + ((hasTasks || hasNote) ? '<div class="dot"></div>' : '') + '</div>';
  }

  return '<div class="view">' +
    '<div class="view-header">' +
      '<div><div class="eyebrow">Focus</div><div class="view-title">' + monthName + '</div></div>' +
      '<div style="display:flex; gap:8px;">' +
        '<button class="icon-btn" id="calPrev"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 18l-6-6 6-6"/></svg></button>' +
        '<button class="icon-btn" id="calNext"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18l6-6-6-6"/></svg></button>' +
      '</div>' +
    '</div>' +
    '<div class="cal-grid" style="margin-bottom:8px; font-size:11px; color:var(--text-faint); text-align:center;">' +
      ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(function (d) { return '<div>' + d + '</div>'; }).join('') +
    '</div>' +
    '<div class="cal-grid">' + cells + '</div>' +
  '</div>';
};

function openDayModal(iso) {
  const note = state.calendarNotes[iso] || { notes: '', mood: '😊', hoursStudied: 0 };
  const tasks = state.tasksByDate[iso] || [];
  const topicsFinishedThatDay = Object.entries(state.topicState)
    .filter(function (entry) { return entry[1] && entry[1].completedDate === iso; })
    .map(function (entry) { return entry[0]; });

  document.getElementById('modalRoot').innerHTML = '<div class="modal-overlay" id="dayModalOverlay">' +
    '<div class="modal">' +
      '<div class="modal-head"><h2>' + fmtDate(iso) + '</h2><button class="icon-btn" id="closeDayModal">✕</button></div>' +
      '<div class="modal-body">' +
        '<div class="section-block"><h3>Tasks (' + tasks.filter(function (t) { return t.completed; }).length + '/' + tasks.length + ')</h3>' +
          (tasks.length ? renderTaskList(tasks) : '<div class="content-text">No tasks logged for this date.</div>') +
        '</div>' +
        '<div class="section-block"><h3>Topics Completed</h3><div class="content-text">' + (topicsFinishedThatDay.length ? escapeHtml(topicsFinishedThatDay.join(', ')) : 'None') + '</div></div>' +
        '<div class="field-row">' +
          '<div class="field"><label>Hours Studied</label><input type="number" id="dayHours" step="0.5" min="0" value="' + (note.hoursStudied || state.studyHoursLog[iso] || 0) + '"></div>' +
          '<div class="field"><label>Mood</label><select id="dayMood">' +
            ['😊', '😐', '😞', '🔥', '😴'].map(function (m) {
              return '<option ' + (note.mood === m ? 'selected' : '') + '>' + m + '</option>';
            }).join('') +
          '</select></div>' +
        '</div>' +
        '<div class="field"><label>Reflection Notes</label><textarea id="dayNotes" placeholder="What went well, what felt tricky, or what to do next?">' + escapeHtml(note.notes || '') + '</textarea></div>' +
      '</div>' +
      '<div class="modal-foot"><button class="btn primary" id="saveDayModal">Save Day</button></div>' +
    '</div>' +
  '</div>';

  const closeDay = function () { document.getElementById('modalRoot').innerHTML = ''; };
  document.getElementById('closeDayModal').onclick = closeDay;
  document.getElementById('dayModalOverlay').addEventListener('click', function (e) { if (e.target.id === 'dayModalOverlay') closeDay(); });
  document.getElementById('saveDayModal').onclick = function () {
    const hrs = Math.max(0, parseFloat(document.getElementById('dayHours').value) || 0);
    state.calendarNotes[iso] = {
      notes: document.getElementById('dayNotes').value,
      mood: document.getElementById('dayMood').value,
      hoursStudied: hrs
    };
    state.studyHoursLog[iso] = hrs;
    saveState();
    showToast('Day saved', 'success');
    closeDay();
    if (currentView === 'calendar' || currentView === 'stats' || currentView === 'dashboard') render();
  };
}

/* ---------------- Statistics & Achievements ---------------- */
RENDERERS.stats = function () {
  return '<div class="view">' +
    '<div class="view-header"><div><div class="eyebrow">Insights</div><div class="view-title">Statistics</div></div></div>' +
    '<div class="grid grid-2">' +
      '<div class="card"><div class="card-title">Study Hours — Last 14 Days</div><canvas id="chartHours" width="560" height="220"></canvas></div>' +
      '<div class="card"><div class="card-title">Roadmap Completion</div><canvas id="chartDonut" width="560" height="220"></canvas></div>' +
    '</div>' +
    '<div class="grid grid-2" style="margin-top:16px;">' +
      '<div class="card"><div class="card-title">Weekly Topics Completed — Last 8 Weeks</div><canvas id="chartWeekly" width="560" height="220"></canvas></div>' +
      '<div class="card"><div class="card-title">LeetCode Difficulty Breakdown</div><canvas id="chartLeet" width="560" height="220"></canvas></div>' +
    '</div>' +
    '<div class="grid grid-4" style="margin-top:16px;">' +
      '<div class="card"><div class="card-title">Current Streak</div><div class="stat-num">' + state.streak + '</div></div>' +
      '<div class="card"><div class="card-title">Longest Streak</div><div class="stat-num">' + state.longestStreak + '</div></div>' +
      '<div class="card"><div class="card-title">Projects Completed</div><div class="stat-num">' + Object.values(PROJECTS_LIVE).flat().filter(function (p) { return p.status === 'completed'; }).length + '</div></div>' +
      '<div class="card"><div class="card-title">Total XP Earned</div><div class="stat-num">' + (state.xp + (state.level - 1) * 150) + '</div></div>' +
    '</div>' +
  '</div>';
};

function drawBarChart(canvas, labels, values, color) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const pad = 30;
  ctx.clearRect(0, 0, w, h);
  const max = Math.max(1, ...values);
  const barW = ((w - pad * 2) / values.length) * 0.6;
  const gap = (w - pad * 2) / values.length;
  ctx.strokeStyle = getComputedStyle(document.body).getPropertyValue('--border');
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad, h - pad);
  ctx.lineTo(w - 10, h - pad);
  ctx.stroke();

  values.forEach(function (v, i) {
    const barH = (h - pad * 2) * (v / max);
    const x = pad + i * gap + (gap - barW) / 2;
    const y = h - pad - barH;
    const grad = ctx.createLinearGradient(0, y, 0, h - pad);
    grad.addColorStop(0, color);
    grad.addColorStop(1, color + '55');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(x, y, barW, barH, 4);
    ctx.fill();
    ctx.fillStyle = getComputedStyle(document.body).getPropertyValue('--text-faint');
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(labels[i], x + barW / 2, h - pad + 14);
  });
}

function drawDonut(canvas, segments) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  const cx = w / 2 - 70;
  const cy = h / 2;
  const r = Math.min(w, h) / 2 - 30;
  const total = segments.reduce(function (a, s) { return a + s.value; }, 0) || 1;
  let start = -Math.PI / 2;

  segments.forEach(function (seg) {
    const angle = (seg.value / total) * 2 * Math.PI;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, start, start + angle);
    ctx.closePath();
    ctx.fillStyle = seg.color;
    ctx.fill();
    start += angle;
  });

  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.6, 0, 2 * Math.PI);
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = getComputedStyle(document.body).getPropertyValue('--text');
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(Math.round(((segments[0] && segments[0].value) || 0) / total * 100) + '%', cx, cy);

  let ly = cy - (segments.length * 20) / 2;
  segments.forEach(function (seg) {
    ctx.fillStyle = seg.color;
    ctx.fillRect(cx + r + 30, ly, 10, 10);
    ctx.fillStyle = getComputedStyle(document.body).getPropertyValue('--text-dim');
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(seg.label + ' (' + seg.value + ')', cx + r + 46, ly + 5);
    ly += 20;
  });
}

function drawStatsCharts() {
  const hoursCanvas = document.getElementById('chartHours');
  if (hoursCanvas) {
    const days = Array.from({ length: 14 }).map(function (_v, i) {
      const d = new Date();
      d.setDate(d.getDate() - (13 - i));
      return todayISO(d);
    });
    drawBarChart(hoursCanvas, days.map(function (d) { return d.slice(5); }), days.map(function (d) { return state.studyHoursLog[d] || 0; }), '#6E56CF');
  }

  const donutCanvas = document.getElementById('chartDonut');
  if (donutCanvas) {
    const dsa = roadmapProgress(DSA_ROADMAP);
    const be = roadmapProgress(BACKEND_ROADMAP);
    const ai = roadmapProgress(AI_ROADMAP);
    drawDonut(donutCanvas, [
      { label: 'DSA', value: dsa.done, color: '#6E56CF' },
      { label: 'Backend', value: be.done, color: '#3DD68C' },
      { label: 'AI/ML', value: ai.done, color: '#4FA3F7' },
      { label: 'Remaining', value: (dsa.total - dsa.done) + (be.total - be.done) + (ai.total - ai.done), color: '#262B33' }
    ]);
  }

  const weeklyCanvas = document.getElementById('chartWeekly');
  if (weeklyCanvas) {
    const weeks = Array.from({ length: 8 }).map(function (_v, i) { return 'W' + (i + 1); });
    const allDone = Object.values(state.topicState).filter(function (s) { return s.done && s.completedDate; });
    const values = weeks.map(function (_w, i) {
      const wStart = new Date();
      wStart.setDate(wStart.getDate() - (7 - i) * 7);
      const wEnd = new Date(wStart);
      wEnd.setDate(wEnd.getDate() + 7);
      return allDone.filter(function (s) {
        const d = new Date(s.completedDate + 'T00:00:00');
        return d >= wStart && d < wEnd;
      }).length;
    });
    drawBarChart(weeklyCanvas, weeks, values, '#4FA3F7');
  }

  const leetCanvas = document.getElementById('chartLeet');
  if (leetCanvas) {
    hydrateLeetcode();
    const solved = LEETCODE_LIVE.filter(function (p) { return p.solved; });
    drawDonut(leetCanvas, [
      { label: 'Easy', value: solved.filter(function (p) { return p.difficulty === 'Easy'; }).length, color: '#3DD68C' },
      { label: 'Medium', value: solved.filter(function (p) { return p.difficulty === 'Medium'; }).length, color: '#F5A623' },
      { label: 'Hard', value: solved.filter(function (p) { return p.difficulty === 'Hard'; }).length, color: '#F2545B' },
      { label: 'Unsolved', value: LEETCODE_LIVE.length - solved.length, color: '#262B33' }
    ]);
  }
}

RENDERERS.achievements = function () {
  return '<div class="view">' +
    '<div class="view-header"><div><div class="eyebrow">Milestones</div><div class="view-title">Achievements</div><div class="view-desc">Level ' + state.level + ' · ' + state.xp + '/' + xpForLevel(state.level) + ' XP to next level · ' + state.coins + ' 🪙 coins</div></div></div>' +
    '<div class="achv-grid">' +
      ACHIEVEMENTS.map(function (a) {
        const unlocked = state.achievementsUnlocked.includes(a.id);
        return '<div class="achv ' + (unlocked ? '' : 'locked') + '">' +
          '<div class="ac-icon">' + a.icon + '</div>' +
          '<div class="ac-name">' + escapeHtml(a.name) + '</div>' +
          '<div class="ac-desc">' + escapeHtml(a.desc) + '</div>' +
        '</div>';
      }).join('') +
    '</div>' +
  '</div>';
};

/* ---------------- Modals & Command Palette ---------------- */
function openQuickAddTask(defaults) {
  defaults = defaults || {};
  const editId = defaults.editId || null;
  const dateVal = defaults.date || plannerDate || todayISO();
  const existing = editId ? (state.tasksByDate[dateVal] || []).find(function (t) { return t.id === editId; }) : null;
  const d = existing || { title: '', section: defaults.section || 'Morning', priority: 'medium', estMin: 30, actualMin: 0, notes: '', tag: '', recurring: 'none' };

  document.getElementById('modalRoot').innerHTML = '<div class="modal-overlay" id="taskModalOverlay">' +
    '<div class="modal" style="max-width:520px;">' +
      '<div class="modal-head"><h2>' + (editId ? 'Edit Task' : 'New Task') + '</h2><button class="icon-btn" id="closeTaskModal">✕</button></div>' +
      '<div class="modal-body">' +
        '<div class="field"><label>Title</label><input type="text" id="taskTitle" value="' + escapeHtml(d.title) + '" placeholder="e.g. Solve 2 sliding window problems" autofocus></div>' +
        '<div class="field-row">' +
          '<div class="field"><label>Date</label><input type="date" id="taskDate" value="' + dateVal + '"></div>' +
          '<div class="field"><label>Section</label><select id="taskSection">' + SECTIONS.map(function (s) { return '<option ' + (d.section === s ? 'selected' : '') + '>' + s + '</option>'; }).join('') + '</select></div>' +
        '</div>' +
        '<div class="field-row">' +
          '<div class="field"><label>Priority</label><select id="taskPriority">' +
            '<option value="high" ' + (d.priority === 'high' ? 'selected' : '') + '>High</option>' +
            '<option value="medium" ' + (d.priority === 'medium' ? 'selected' : '') + '>Medium</option>' +
            '<option value="low" ' + (d.priority === 'low' ? 'selected' : '') + '>Low</option>' +
          '</select></div>' +
          '<div class="field"><label>Tag</label><input type="text" id="taskTag" value="' + escapeHtml(d.tag || '') + '" placeholder="DSA / Backend / AI"></div>' +
        '</div>' +
        '<div class="field-row">' +
          '<div class="field"><label>Estimated Time (min)</label><input type="number" id="taskEst" min="0" value="' + (d.estMin || 0) + '"></div>' +
          '<div class="field"><label>Actual Time (min)</label><input type="number" id="taskActual" min="0" value="' + (d.actualMin || 0) + '"></div>' +
        '</div>' +
        '<div class="field"><label>Recurring</label><select id="taskRecurring">' +
          '<option value="none" ' + (d.recurring === 'none' ? 'selected' : '') + '>None</option>' +
          '<option value="daily" ' + (d.recurring === 'daily' ? 'selected' : '') + '>Daily</option>' +
          '<option value="weekly" ' + (d.recurring === 'weekly' ? 'selected' : '') + '>Weekly</option>' +
        '</select></div>' +
        '<div class="field"><label>Notes</label><textarea id="taskNotes" placeholder="Context or links...">' + escapeHtml(d.notes || '') + '</textarea></div>' +
      '</div>' +
      '<div class="modal-foot">' +
        (editId ? '<button class="btn danger" id="deleteTaskBtn" style="margin-right:auto;">Delete</button>' : '') +
        '<button class="btn" id="cancelTaskModal">Cancel</button>' +
        '<button class="btn primary" id="saveTaskModal">' + (editId ? 'Save Changes' : 'Add Task') + '</button>' +
      '</div>' +
    '</div>' +
  '</div>';

  const close = function () { document.getElementById('modalRoot').innerHTML = ''; };
  document.getElementById('closeTaskModal').onclick = close;
  document.getElementById('cancelTaskModal').onclick = close;
  document.getElementById('taskModalOverlay').addEventListener('click', function (e) { if (e.target.id === 'taskModalOverlay') close(); });

  if (editId) {
    document.getElementById('deleteTaskBtn').onclick = function () {
      const list = state.tasksByDate[dateVal] || [];
      state.tasksByDate[dateVal] = list.filter(function (t) { return t.id !== editId; });
      saveState();
      close();
      render();
    };
  }

  document.getElementById('saveTaskModal').onclick = function () {
    const title = document.getElementById('taskTitle').value.trim();
    if (!title) {
      showToast('Give the task a short title first');
      return;
    }
    const newDate = document.getElementById('taskDate').value || todayISO();
    const task = {
      id: editId || uuid(),
      title: title,
      section: document.getElementById('taskSection').value,
      priority: document.getElementById('taskPriority').value,
      estMin: Math.max(0, parseInt(document.getElementById('taskEst').value, 10) || 0),
      actualMin: Math.max(0, parseInt(document.getElementById('taskActual').value, 10) || 0),
      tag: document.getElementById('taskTag').value.trim(),
      recurring: document.getElementById('taskRecurring').value,
      notes: document.getElementById('taskNotes').value,
      completed: existing ? existing.completed : false
    };
    if (editId && dateVal !== newDate) {
      state.tasksByDate[dateVal] = (state.tasksByDate[dateVal] || []).filter(function (t) { return t.id !== editId; });
    }
    const arr = tasksFor(newDate);
    const idx = arr.findIndex(function (t) { return t.id === task.id; });
    if (idx >= 0) arr[idx] = task;
    else arr.push(task);
    saveState();
    showToast(editId ? 'Task updated' : 'Task added', 'success');
    close();
    render();
  };
}

function openAddLeetModal() {
  document.getElementById('modalRoot').innerHTML = '<div class="modal-overlay" id="leetModalOverlay">' +
    '<div class="modal" style="max-width:480px;">' +
      '<div class="modal-head"><h2>Add Problem</h2><button class="icon-btn" id="closeLeetModal">✕</button></div>' +
      '<div class="modal-body">' +
        '<div class="field"><label>Problem Name</label><input type="text" id="leetName" placeholder="e.g. Rotting Oranges"></div>' +
        '<div class="field-row">' +
          '<div class="field"><label>Difficulty</label><select id="leetDiff"><option>Easy</option><option>Medium</option><option>Hard</option></select></div>' +
          '<div class="field"><label>Pattern</label><input type="text" id="leetPattern" placeholder="e.g. BFS"></div>' +
        '</div>' +
        '<div class="field"><label>Problem URL</label><input type="text" id="leetUrl" placeholder="https://leetcode.com/problems/..."></div>' +
      '</div>' +
      '<div class="modal-foot"><button class="btn" id="cancelLeetModal">Cancel</button><button class="btn primary" id="saveLeetModal">Add</button></div>' +
    '</div>' +
  '</div>';

  const close = function () { document.getElementById('modalRoot').innerHTML = ''; };
  document.getElementById('closeLeetModal').onclick = close;
  document.getElementById('cancelLeetModal').onclick = close;
  document.getElementById('leetModalOverlay').addEventListener('click', function (e) { if (e.target.id === 'leetModalOverlay') close(); });
  document.getElementById('saveLeetModal').onclick = function () {
    const name = document.getElementById('leetName').value.trim();
    if (!name) {
      showToast('Problem name is required');
      return;
    }
    state.customLeetcode.push({
      id: uuid(),
      name: name,
      difficulty: document.getElementById('leetDiff').value,
      pattern: document.getElementById('leetPattern').value.trim() || 'Custom',
      solved: false,
      favorite: false,
      url: document.getElementById('leetUrl').value.trim() || 'https://leetcode.com/problemset/',
      custom: true
    });
    saveState();
    close();
    render();
  };
}

function buildSearchIndex() {
  const items = [];
  Object.entries(ALL_ROADMAPS).forEach(function (entry) {
    const key = entry[0];
    const phases = entry[1];
    phases.forEach(function (phase) {
      phase.topics.forEach(function (t) {
        items.push({ type: 'Topic', label: t.name, sub: key.toUpperCase() + ' · ' + phase.title, action: function () { openTopicModal(key, t.id); } });
      });
    });
  });
  Object.entries(PROJECTS_LIVE).forEach(function (entry) {
    const cat = entry[0];
    entry[1].forEach(function (p) {
      items.push({ type: 'Project', label: p.name, sub: cat.toUpperCase() + ' project', action: function () { projectTab = cat; navigateTo('projects'); } });
    });
  });
  hydrateLeetcode();
  LEETCODE_LIVE.forEach(function (p) {
    items.push({ type: 'LeetCode', label: p.name, sub: p.pattern, action: function () { navigateTo('leetcode'); } });
  });
  const navViews = [
    ['dashboard', 'Dashboard'], ['planner', 'Daily Planner'], ['weekly', 'Weekly Planner'],
    ['dsa', 'DSA Roadmap'], ['backend', 'Backend Roadmap'], ['ai', 'AI Roadmap'],
    ['leetcode', 'LeetCode Tracker'], ['contests', 'Contests'], ['revision', 'Revision Queue'],
    ['projects', 'Projects'], ['pomodoro', 'Pomodoro'], ['habits', 'Habit Tracker'],
    ['calendar', 'Calendar'], ['stats', 'Statistics'], ['achievements', 'Achievements']
  ];
  navViews.forEach(function (pair) {
    items.push({ type: 'Go to', label: pair[1], sub: 'Navigate', action: function () { navigateTo(pair[0]); } });
  });
  return items;
}

let cmdkSelIndex = 0;
function openCommandPalette() {
  const items = buildSearchIndex();
  cmdkSelIndex = 0;
  const root = document.getElementById('cmdkRoot');
  let filtered = items.slice(0, 12);

  function drawItems() {
    if (!filtered.length) return '<div style="padding:24px; text-align:center; color:var(--text-faint); font-size:13px;">No matching topics or views</div>';
    return filtered.map(function (it, i) {
      return '<div class="cmdk-item ' + (i === cmdkSelIndex ? 'sel' : '') + '" data-cmdk-idx="' + i + '"><span>' + escapeHtml(it.label) + '</span><small>' + escapeHtml(it.sub) + ' · ' + escapeHtml(it.type) + '</small></div>';
    }).join('');
  }

  root.innerHTML = '<div class="modal-overlay" id="cmdkOverlay" style="align-items:flex-start;">' +
    '<div class="cmdk">' +
      '<input type="text" id="cmdkInput" placeholder="Search topics, projects, problems, or views...">' +
      '<div class="cmdk-results" id="cmdkResults">' + drawItems() + '</div>' +
    '</div>' +
  '</div>';

  const input = document.getElementById('cmdkInput');
  const results = document.getElementById('cmdkResults');
  input.focus();

  function refresh(q) {
    filtered = q ? items.filter(function (i) { return i.label.toLowerCase().includes(q.toLowerCase()); }).slice(0, 40) : items.slice(0, 12);
    if (cmdkSelIndex >= filtered.length) cmdkSelIndex = Math.max(0, filtered.length - 1);
    results.innerHTML = drawItems();
    results.querySelectorAll('[data-cmdk-idx]').forEach(function (el) {
      el.addEventListener('click', function () {
        const chosen = filtered[+el.dataset.cmdkIdx];
        closeCommandPalette();
        if (chosen) chosen.action();
      });
    });
  }

  input.addEventListener('input', function () { cmdkSelIndex = 0; refresh(input.value); });
  input.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); cmdkSelIndex = Math.min(cmdkSelIndex + 1, filtered.length - 1); refresh(input.value); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); cmdkSelIndex = Math.max(cmdkSelIndex - 1, 0); refresh(input.value); }
    else if (e.key === 'Enter') {
      const chosen = filtered[cmdkSelIndex];
      if (chosen) { closeCommandPalette(); chosen.action(); }
    } else if (e.key === 'Escape') {
      closeCommandPalette();
    }
  });
  refresh('');
  document.getElementById('cmdkOverlay').addEventListener('click', function (e) {
    if (e.target.id === 'cmdkOverlay') closeCommandPalette();
  });
}

function closeCommandPalette() {
  document.getElementById('cmdkRoot').innerHTML = '';
}

/* ---------------- View Event Wiring ---------------- */
function wireViewEvents() {
  mainContent.querySelectorAll('[data-nav]').forEach(function (el) {
    el.addEventListener('click', function () { navigateTo(el.dataset.nav); });
  });

  mainContent.querySelectorAll('[data-open="quick-add-task"]').forEach(function (el) {
    el.addEventListener('click', function () {
      openQuickAddTask({ section: el.dataset.section, date: el.dataset.date });
    });
  });

  mainContent.querySelectorAll('[data-toggle-task]').forEach(function (el) {
    el.addEventListener('click', function () {
      const id = el.dataset.toggleTask;
      for (const date in state.tasksByDate) {
        const t = state.tasksByDate[date].find(function (item) { return item.id === id; });
        if (t) {
          t.completed = !t.completed;
          if (t.completed) addXP(10, 'Task complete');
          saveState();
          render();
          return;
        }
      }
    });
  });

  mainContent.querySelectorAll('[data-edit-task]').forEach(function (el) {
    el.addEventListener('click', function () {
      const id = el.dataset.editTask;
      for (const date in state.tasksByDate) {
        if (state.tasksByDate[date].find(function (item) { return item.id === id; })) {
          openQuickAddTask({ editId: id, date: date });
          return;
        }
      }
    });
  });

  mainContent.querySelectorAll('[data-del-task]').forEach(function (el) {
    el.addEventListener('click', function () {
      const id = el.dataset.delTask;
      for (const date in state.tasksByDate) {
        const before = state.tasksByDate[date].length;
        state.tasksByDate[date] = state.tasksByDate[date].filter(function (item) { return item.id !== id; });
        if (state.tasksByDate[date].length !== before) {
          saveState();
          render();
          return;
        }
      }
    });
  });

  mainContent.querySelectorAll('[data-carry-tasks]').forEach(function (el) {
    el.addEventListener('click', function () {
      const y = new Date(plannerDate + 'T00:00:00');
      y.setDate(y.getDate() - 1);
      const unfinished = (state.tasksByDate[todayISO(y)] || []).filter(function (t) { return !t.completed; });
      tasksFor(plannerDate).push.apply(tasksFor(plannerDate), unfinished.map(function (t) {
        return Object.assign({}, t, { id: uuid(), completed: false });
      }));
      saveState();
      render();
    });
  });

  const pdi = document.getElementById('plannerDateInput');
  if (pdi) pdi.addEventListener('change', function () { plannerDate = pdi.value; render(); });
  const pPrev = document.getElementById('plannerPrev');
  if (pPrev) pPrev.onclick = function () { const d = new Date(plannerDate + 'T00:00:00'); d.setDate(d.getDate() - 1); plannerDate = todayISO(d); render(); };
  const pNext = document.getElementById('plannerNext');
  if (pNext) pNext.onclick = function () { const d = new Date(plannerDate + 'T00:00:00'); d.setDate(d.getDate() + 1); plannerDate = todayISO(d); render(); };

  const wPrev = document.getElementById('weekPrev');
  if (wPrev) wPrev.onclick = function () { const d = new Date(weekAnchor + 'T00:00:00'); d.setDate(d.getDate() - 7); weekAnchor = todayISO(d); render(); };
  const wNext = document.getElementById('weekNext');
  if (wNext) wNext.onclick = function () { const d = new Date(weekAnchor + 'T00:00:00'); d.setDate(d.getDate() + 7); weekAnchor = todayISO(d); render(); };

  mainContent.querySelectorAll('[data-water]').forEach(function (el) {
    el.addEventListener('click', function () {
      const picked = +el.dataset.water;
      state.waterToday = picked === state.waterToday ? picked - 1 : picked;
      if (state.waterToday < 0) state.waterToday = 0;
      saveState();
      render();
    });
  });

  mainContent.querySelectorAll('[data-toggle-phase]').forEach(function (el) {
    el.addEventListener('click', function () {
      const block = el.closest('.phase-block');
      const key = block.dataset.phaseKey;
      const num = +block.dataset.phaseNum;
      if (openPhases[key].has(num)) openPhases[key].delete(num);
      else openPhases[key].add(num);
      render();
    });
  });

  mainContent.querySelectorAll('[data-toggle-topic]').forEach(function (el) {
    el.addEventListener('click', function (e) {
      e.stopPropagation();
      const parts = el.dataset.toggleTopic.split('::');
      toggleTopicDone(parts[0], parts[1]);
    });
  });

  mainContent.querySelectorAll('[data-open-topic]').forEach(function (el) {
    el.addEventListener('click', function () {
      const parts = el.dataset.openTopic.split('::');
      openTopicModal(parts[0], parts[1]);
    });
  });

  mainContent.querySelectorAll('[data-leet-filter]').forEach(function (el) {
    el.addEventListener('click', function () { leetFilter = el.dataset.leetFilter; render(); });
  });

  mainContent.querySelectorAll('[data-toggle-leet]').forEach(function (el) {
    el.addEventListener('click', function () {
      hydrateLeetcode();
      const p = LEETCODE_LIVE.find(function (item) { return item.id === el.dataset.toggleLeet; });
      if (!p) return;
      p.solved = !p.solved;
      if (!p.custom) persistLeetcode(p);
      if (p.solved) {
        addXP(15, 'LeetCode solved');
        if (!state.habits['LeetCode']) state.habits['LeetCode'] = {};
        state.habits['LeetCode'][todayISO()] = true;
      }
      saveState();
      render();
    });
  });

  mainContent.querySelectorAll('[data-fav-leet]').forEach(function (el) {
    el.addEventListener('click', function () {
      hydrateLeetcode();
      const p = LEETCODE_LIVE.find(function (item) { return item.id === el.dataset.favLeet; });
      if (!p) return;
      p.favorite = !p.favorite;
      if (!p.custom) persistLeetcode(p);
      saveState();
      render();
    });
  });

  const addLeetBtn = document.getElementById('addLeetBtn');
  if (addLeetBtn) addLeetBtn.onclick = openAddLeetModal;

  mainContent.querySelectorAll('[data-contest-remind]').forEach(function (el) {
    el.addEventListener('change', function () {
      state.contestReminders[el.dataset.contestRemind] = el.checked;
      saveState();
    });
  });

  mainContent.querySelectorAll('[data-revise-open]').forEach(function (el) {
    el.addEventListener('click', function () { openTopicByName(el.dataset.reviseOpen); });
  });

  mainContent.querySelectorAll('[data-project-tab]').forEach(function (el) {
    el.addEventListener('click', function () { projectTab = el.dataset.projectTab; render(); });
  });

  mainContent.querySelectorAll('[data-project-check]').forEach(function (el) {
    el.addEventListener('change', function () {
      hydrateProjects();
      const parts = el.dataset.projectCheck.split('::');
      const p = Object.values(PROJECTS_LIVE).flat().find(function (item) { return item.id === parts[0]; });
      if (!p) return;
      if (!Array.isArray(p.checklist)) p.checklist = [];
      p.checklist[+parts[1]] = el.checked;
      const totalReqs = Math.max(1, (p.requirements && p.requirements.length) || p.checklist.length);
      const doneReqs = p.checklist.slice(0, totalReqs).filter(Boolean).length;
      p.completion = Math.round((doneReqs / totalReqs) * 100);
      if (p.completion === 100 && p.status !== 'completed') {
        p.status = 'completed';
        addXP(50, 'Project completed');
        burstConfetti();
      }
      persistProject(p);
      render();
    });
  });

  mainContent.querySelectorAll('[data-project-github]').forEach(function (el) {
    el.addEventListener('change', function () {
      hydrateProjects();
      const p = Object.values(PROJECTS_LIVE).flat().find(function (item) { return item.id === el.dataset.projectGithub; });
      if (!p) return;
      p.github = el.value.trim();
      persistProject(p);
    });
  });

  mainContent.querySelectorAll('[data-project-notes]').forEach(function (el) {
    el.addEventListener('change', function () {
      hydrateProjects();
      const p = Object.values(PROJECTS_LIVE).flat().find(function (item) { return item.id === el.dataset.projectNotes; });
      if (!p) return;
      p.notes = el.value;
      persistProject(p);
    });
  });

  mainContent.querySelectorAll('[data-project-status]').forEach(function (el) {
    el.addEventListener('change', function () {
      hydrateProjects();
      const p = Object.values(PROJECTS_LIVE).flat().find(function (item) { return item.id === el.dataset.projectStatus; });
      if (!p) return;
      p.status = el.value;
      persistProject(p);
      render();
    });
  });

  const toggleBtn = document.getElementById('timerToggleBtn');
  if (toggleBtn) toggleBtn.onclick = pomodoroToggle;
  const resetBtn = document.getElementById('timerResetBtn');
  if (resetBtn) resetBtn.onclick = pomodoroReset;
  const fsBtn = document.getElementById('timerFullscreenBtn');
  if (fsBtn) {
    fsBtn.onclick = function () {
      if (document.fullscreenElement) document.exitFullscreen().catch(function () {});
      else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(function () {});
    };
  }

  mainContent.querySelectorAll('[data-pomo-len]').forEach(function (el) {
    el.addEventListener('click', function () { pomodoroSetLength(+el.dataset.pomoLen); });
  });
  mainContent.querySelectorAll('[data-pomo-break]').forEach(function (el) {
    el.addEventListener('click', function () { pomodoroSetBreak(+el.dataset.pomoBreak); render(); });
  });

  const customTrigger = document.getElementById('pomoCustomTrigger');
  if (customTrigger) {
    customTrigger.onclick = function () {
      const v = prompt('Custom session length in minutes (1–240):', String(state.pomodoroSettings.length || 30));
      if (v !== null && v.trim() !== '' && !Number.isNaN(+v) && +v > 0) pomodoroSetLength(+v);
    };
  }
  if (document.getElementById('timerDisplay')) renderPomodoroTick();

  mainContent.querySelectorAll('[data-habit-toggle]').forEach(function (el) {
    el.addEventListener('click', function () {
      const parts = el.dataset.habitToggle.split('::');
      const name = parts[0];
      const date = parts[1];
      if (!state.habits[name]) state.habits[name] = {};
      state.habits[name][date] = !state.habits[name][date];
      if (state.habits[name][date]) addXP(5, name + ' logged');
      saveState();
      render();
    });
  });

  const calPrev = document.getElementById('calPrev');
  if (calPrev) calPrev.onclick = function () { calMonth -= 1; if (calMonth < 0) { calMonth = 11; calYear -= 1; } render(); };
  const calNext = document.getElementById('calNext');
  if (calNext) calNext.onclick = function () { calMonth += 1; if (calMonth > 11) { calMonth = 0; calYear += 1; } render(); };
  mainContent.querySelectorAll('[data-cal-day]').forEach(function (el) {
    el.addEventListener('click', function () { openDayModal(el.dataset.calDay); });
  });

  if (document.getElementById('chartHours')) drawStatsCharts();
}

/* ---------------- Global Chrome & Boot ---------------- */
const appShell = document.getElementById('appShell');
document.getElementById('collapseBtn').addEventListener('click', function () {
  state.sidebarCollapsed = !state.sidebarCollapsed;
  appShell.classList.toggle('collapsed', state.sidebarCollapsed);
  saveState();
});
document.getElementById('mobileMenuBtn').addEventListener('click', function () {
  document.getElementById('sidebar').classList.toggle('mobile-open');
});
document.getElementById('themeSelect').addEventListener('change', function (e) {
  state.theme = e.target.value;
  document.documentElement.setAttribute('data-theme', state.theme);
  saveState();
});
document.getElementById('searchTrigger').addEventListener('click', openCommandPalette);

document.addEventListener('keydown', function (e) {
  const tag = (e.target.tagName || '').toLowerCase();
  const typing = tag === 'input' || tag === 'textarea' || e.target.isContentEditable;
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    openCommandPalette();
    return;
  }
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
    e.preventDefault();
    const notesArea = document.getElementById('personalNotesArea');
    if (notesArea) {
      notesArea.dispatchEvent(new Event('blur'));
      showToast('Notes saved', 'success');
    } else {
      saveState();
      showToast('Progress saved', 'success');
    }
    return;
  }
  if (typing) return;
  if (e.key === 'n' || e.key === 'N') { e.preventDefault(); openQuickAddTask({}); }
  else if (e.key === '/') { e.preventDefault(); openCommandPalette(); }
  else if (e.key === ' ') {
    if (currentView === 'pomodoro') { e.preventDefault(); pomodoroToggle(); }
  } else if (e.key === 'Escape') {
    closeCommandPalette();
    if (document.getElementById('modalRoot').innerHTML) document.getElementById('modalRoot').innerHTML = '';
  }
});

function boot() {
  hydrateRoadmaps();
  hydrateProjects();
  hydrateLeetcode();
  const initLen = (state.pomodoroSettings && state.pomodoroSettings.length) || 25;
  pomodoro.total = initLen * 60;
  pomodoro.remaining = initLen * 60;
  checkDailyStreak();
  document.documentElement.setAttribute('data-theme', state.theme);
  document.getElementById('themeSelect').value = state.theme;
  if (state.sidebarCollapsed) appShell.classList.add('collapsed');
  checkAchievements();
  navigateTo('dashboard');
  if (state.streak > 1) {
    setTimeout(function () { showToast('🔥 ' + state.streak + '-day streak — keep it going!', ''); }, 600);
  }
}

boot();