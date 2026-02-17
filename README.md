# 🍅 Pomodoro::Hacker

A hacker-themed Pomodoro timer with task tracking and analytics dashboard. Built for cybersecurity professionals who want to stay focused and keep track of what they're working on.

![Timer View](https://img.shields.io/badge/theme-terminal_dark-0a0e17?style=flat-square&labelColor=111827&color=00ff41)
![Docker](https://img.shields.io/badge/docker-ready-00d4ff?style=flat-square&labelColor=111827)
![License](https://img.shields.io/badge/license-MIT-facc15?style=flat-square&labelColor=111827)

## Features

### ⏱ Timer
- Configurable Pomodoro cycles (work / short break / long break)
- Auto-advance after 4 Pomodoros → long break
- SVG progress ring with glow animation
- Keyboard shortcuts: `Space` (start/pause), `S` (skip), `R` (reset)
- Browser tab shows countdown and phase icon
- Desktop notifications on phase end
- Sound notifications via Web Audio API

### 📋 Task Tracking
- **Categories**: Recon, Exploitation, Post-Exploitation, Privilege Escalation, Reporting, Study/Lab, Tool Dev, CTF, Blog Writing
- **Project/Target**: Free text with autocomplete from history
- **Notes**: Per-session notes for documenting progress
- **Focus Rating**: 1–5 skulls 💀

### 📊 Dashboard & Analytics
- **Stat cards**: Today's count, total count, streak, total hours, avg focus
- **Activity heatmap**: GitHub-style 12-week contribution grid
- **Weekly activity**: Bar chart (last 7 days)
- **Category distribution**: Doughnut chart
- **Hourly distribution**: When you grind most
- **Session history**: Searchable table with category filter and delete

### ⚙ Settings
- Configurable timer durations
- Volume control
- Auto-start toggle
- Sound on/off
- JSON / CSV export

## Quick Start

### Docker (recommended)

```bash
docker-compose up --build -d
```

Open [http://localhost:3000](http://localhost:3000)

Session data persists in `./data/sessions.json` via Docker volume.

### Local

```bash
npm install
npm start
```

For development with auto-reload (Node 18+):

```bash
npm run dev
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Vanilla HTML / CSS / JS |
| Charts | Chart.js (CDN) |
| Backend | Node.js + Express |
| Persistence | JSON file (`data/sessions.json`) |
| Deployment | Docker + docker-compose |
| Sound | Web Audio API |
| Font | JetBrains Mono |

## Project Structure

```
pomodoro/
├── server.js              # Express server + REST API
├── Dockerfile
├── docker-compose.yml
├── package.json
├── data/                  # Persistent storage (Docker volume)
│   └── sessions.json
└── public/                # Static frontend
    ├── index.html
    ├── css/style.css      # Hacker terminal theme
    └── js/
        ├── app.js         # Main controller
        ├── timer.js       # Timer engine
        ├── dashboard.js   # Analytics & charts
        ├── tasks.js       # Task form management
        ├── sound.js       # Audio notifications
        └── api.js         # API client
```

## API

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/sessions` | List sessions (`?from=&to=` date filters) |
| `POST` | `/api/sessions` | Save a completed session |
| `DELETE` | `/api/sessions/:id` | Delete a session |
| `GET` | `/api/stats` | Computed stats (streaks, category breakdown, heatmap) |
| `GET` | `/api/projects` | Unique project names for autocomplete |

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `Space` | Start / Pause |
| `S` | Skip phase |
| `R` | Reset timer |

## License

MIT
