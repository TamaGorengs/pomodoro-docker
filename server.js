const express = require('express');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, 'data');
const SESSIONS_FILE = path.join(DATA_DIR, 'sessions.json');

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Ensure data directory and file exist
function ensureDataFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(SESSIONS_FILE)) {
    fs.writeFileSync(SESSIONS_FILE, JSON.stringify([], null, 2));
  }
}

// Read sessions from file
function readSessions() {
  ensureDataFile();
  try {
    const data = fs.readFileSync(SESSIONS_FILE, 'utf-8');
    return JSON.parse(data);
  } catch {
    return [];
  }
}

// Write sessions to file (atomic write)
function writeSessions(sessions) {
  ensureDataFile();
  const tmpFile = SESSIONS_FILE + '.tmp';
  fs.writeFileSync(tmpFile, JSON.stringify(sessions, null, 2));
  fs.renameSync(tmpFile, SESSIONS_FILE);
}

// ─── API Routes ────────────────────────────────────────────────

// GET /api/sessions — list sessions with optional date filters
app.get('/api/sessions', (req, res) => {
  let sessions = readSessions();
  const { from, to } = req.query;

  if (from) {
    const fromDate = new Date(from);
    sessions = sessions.filter(s => new Date(s.completedAt) >= fromDate);
  }
  if (to) {
    const toDate = new Date(to);
    sessions = sessions.filter(s => new Date(s.completedAt) <= toDate);
  }

  // Sort newest first
  sessions.sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt));
  res.json(sessions);
});

// POST /api/sessions — save a completed session
app.post('/api/sessions', (req, res) => {
  const { category, project, notes, duration, focusRating, type } = req.body;

  if (!category || !duration || !type) {
    return res.status(400).json({ error: 'category, duration, and type are required' });
  }

  const session = {
    id: uuidv4(),
    category: category || 'Other',
    project: project || '',
    notes: notes || '',
    duration: Number(duration),
    focusRating: Number(focusRating) || 3,
    completedAt: new Date().toISOString(),
    type: type || 'work'
  };

  const sessions = readSessions();
  sessions.push(session);
  writeSessions(sessions);

  res.status(201).json(session);
});

// DELETE /api/sessions/:id — delete a session
app.delete('/api/sessions/:id', (req, res) => {
  const sessions = readSessions();
  const index = sessions.findIndex(s => s.id === req.params.id);

  if (index === -1) {
    return res.status(404).json({ error: 'Session not found' });
  }

  sessions.splice(index, 1);
  writeSessions(sessions);
  res.json({ success: true });
});

// GET /api/stats — computed statistics
app.get('/api/stats', (req, res) => {
  const sessions = readSessions();
  const workSessions = sessions.filter(s => s.type === 'work');

  // Today's count
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayCount = workSessions.filter(s => new Date(s.completedAt) >= today).length;

  // Total hours
  const totalMinutes = workSessions.reduce((sum, s) => sum + s.duration, 0);
  const totalHours = Math.round((totalMinutes / 60) * 10) / 10;

  // Average focus rating
  const avgFocus = workSessions.length > 0
    ? Math.round((workSessions.reduce((sum, s) => sum + s.focusRating, 0) / workSessions.length) * 10) / 10
    : 0;

  // Streak calculation (consecutive days with at least one work session)
  const daySet = new Set();
  workSessions.forEach(s => {
    const d = new Date(s.completedAt);
    daySet.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
  });

  let streak = 0;
  const checkDate = new Date();
  // Check if today has sessions, if not start from yesterday
  const todayStr = `${checkDate.getFullYear()}-${String(checkDate.getMonth() + 1).padStart(2, '0')}-${String(checkDate.getDate()).padStart(2, '0')}`;
  if (!daySet.has(todayStr)) {
    checkDate.setDate(checkDate.getDate() - 1);
  }

  while (true) {
    const dateStr = `${checkDate.getFullYear()}-${String(checkDate.getMonth() + 1).padStart(2, '0')}-${String(checkDate.getDate()).padStart(2, '0')}`;
    if (daySet.has(dateStr)) {
      streak++;
      checkDate.setDate(checkDate.getDate() - 1);
    } else {
      break;
    }
  }

  // Category breakdown
  const categoryBreakdown = {};
  workSessions.forEach(s => {
    categoryBreakdown[s.category] = (categoryBreakdown[s.category] || 0) + 1;
  });

  // Daily counts for last 7 days
  const dailyCounts = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    d.setHours(0, 0, 0, 0);
    const nextD = new Date(d);
    nextD.setDate(nextD.getDate() + 1);
    const count = workSessions.filter(s => {
      const sd = new Date(s.completedAt);
      return sd >= d && sd < nextD;
    }).length;
    dailyCounts.push({
      date: d.toISOString().split('T')[0],
      day: d.toLocaleDateString('en', { weekday: 'short' }),
      count
    });
  }

  // Hourly distribution (0-23)
  const hourlyDist = new Array(24).fill(0);
  workSessions.forEach(s => {
    const h = new Date(s.completedAt).getHours();
    hourlyDist[h]++;
  });

  // Heatmap data (last 84 days / 12 weeks)
  const heatmapData = [];
  for (let i = 83; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const dayStart = new Date(d);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(dayStart);
    dayEnd.setDate(dayEnd.getDate() + 1);
    const count = workSessions.filter(s => {
      const sd = new Date(s.completedAt);
      return sd >= dayStart && sd < dayEnd;
    }).length;
    heatmapData.push({ date: dateStr, count, dayOfWeek: d.getDay() });
  }

  // Unique projects for autocomplete
  const projects = [...new Set(workSessions.map(s => s.project).filter(Boolean))];

  res.json({
    todayCount,
    totalCount: workSessions.length,
    totalHours,
    avgFocus,
    streak,
    categoryBreakdown,
    dailyCounts,
    hourlyDist,
    heatmapData,
    projects
  });
});

// GET /api/projects — unique project names for autocomplete
app.get('/api/projects', (req, res) => {
  const sessions = readSessions();
  const projects = [...new Set(sessions.map(s => s.project).filter(Boolean))];
  res.json(projects);
});

// ─── Start Server ──────────────────────────────────────────────

app.listen(PORT, '0.0.0.0', () => {
  ensureDataFile();
  console.log(`\n  ╔══════════════════════════════════════════╗`);
  console.log(`  ║   🍅 Pomodoro Timer — Hacker Edition     ║`);
  console.log(`  ║   Running on http://localhost:${PORT}        ║`);
  console.log(`  ╚══════════════════════════════════════════╝\n`);
});
