// ═══════════════════════════════════════════════
// App — Main controller, wiring everything together
// ═══════════════════════════════════════════════

(function () {
    'use strict';

    // ─── Tab Navigation ───────────────────────────

    const tabs = document.querySelectorAll('.nav-tab');
    const views = document.querySelectorAll('.view');

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const target = tab.dataset.tab;
            tabs.forEach(t => t.classList.remove('active'));
            views.forEach(v => v.classList.remove('active'));
            tab.classList.add('active');
            document.getElementById(`view-${target}`).classList.add('active');

            if (target === 'dashboard') {
                Dashboard.refresh();
            }
        });
    });

    // ─── Timer UI Binding ────────────────────────

    const timeDisplay = document.getElementById('timer-time');
    const phaseDisplay = document.getElementById('timer-phase');
    const progressRing = document.getElementById('timer-progress');
    const btnStart = document.getElementById('btn-start');
    const btnReset = document.getElementById('btn-reset');
    const btnSkip = document.getElementById('btn-skip');
    const dots = document.querySelectorAll('.pomodoro-dot');

    const CIRCUMFERENCE = 2 * Math.PI * 90; // r=90
    progressRing.style.strokeDasharray = CIRCUMFERENCE;

    function formatTime(seconds) {
        const m = String(Math.floor(seconds / 60)).padStart(2, '0');
        const s = String(seconds % 60).padStart(2, '0');
        return `${m}:${s}`;
    }

    Timer.init({
        onTick(remaining, total, phase) {
            timeDisplay.textContent = formatTime(remaining);
            const progress = total > 0 ? (total - remaining) / total : 0;
            progressRing.style.strokeDashoffset = CIRCUMFERENCE * (1 - progress);
        },

        onPhaseEnd(completedPhase) {
            Sound.playNotification();

            // Save session if work phase completed
            if (completedPhase === 'work') {
                const taskData = Tasks.getSessionData();
                const settings = JSON.parse(localStorage.getItem('pomodoro-settings') || '{}');
                API.saveSession({
                    ...taskData,
                    duration: settings.workMinutes || 25,
                    type: 'work'
                }).then(() => {
                    showToast('Session saved ✓');
                    Tasks.clearNotes();
                    Tasks.loadProjectSuggestions();
                }).catch(err => {
                    console.error('Failed to save session:', err);
                    showToast('Failed to save session ✕');
                });
            }

            // Browser notification
            if (Notification.permission === 'granted') {
                const msg = completedPhase === 'work'
                    ? 'Time for a break! ☕'
                    : 'Break over — back to hacking! 💀';
                new Notification('🍅 Pomodoro', { body: msg });
            }
        },

        onStateChange(state, phase) {
            // Update button
            if (state === 'running') {
                btnStart.innerHTML = '⏸ PAUSE';
                btnStart.classList.add('btn-pause');
            } else {
                btnStart.innerHTML = '▶ START';
                btnStart.classList.remove('btn-pause');
            }

            // Update phase label
            const phaseLabels = {
                'work': 'FOCUS',
                'short-break': 'SHORT BREAK',
                'long-break': 'LONG BREAK'
            };
            phaseDisplay.textContent = state === 'idle' && phase === 'work' ? 'READY' : phaseLabels[phase];

            // Phase colors
            const isBreak = phase !== 'work';
            progressRing.classList.toggle('break', isBreak);
            phaseDisplay.classList.toggle('break', isBreak);

            // Pomodoro dots
            const count = Timer.getPomodoroCount();
            dots.forEach((dot, i) => {
                dot.classList.toggle('completed', i < count);
            });
        }
    });

    // Button handlers
    btnStart.addEventListener('click', () => {
        Sound.unlock();
        Timer.toggle();
    });

    btnReset.addEventListener('click', () => {
        Timer.reset();
    });

    btnSkip.addEventListener('click', () => {
        Sound.unlock();
        Timer.skip();
    });

    // ─── Keyboard Shortcuts ───────────────────────

    document.addEventListener('keydown', (e) => {
        // Ignore if typing in an input
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') {
            return;
        }

        switch (e.code) {
            case 'Space':
                e.preventDefault();
                Sound.unlock();
                Timer.toggle();
                break;
            case 'KeyS':
                Sound.unlock();
                Timer.skip();
                break;
            case 'KeyR':
                Timer.reset();
                break;
        }
    });

    // ─── Settings ─────────────────────────────────

    function loadSettings() {
        const saved = JSON.parse(localStorage.getItem('pomodoro-settings') || '{}');
        document.getElementById('setting-work').value = saved.workMinutes || 25;
        document.getElementById('setting-short-break').value = saved.shortBreakMinutes || 5;
        document.getElementById('setting-long-break').value = saved.longBreakMinutes || 15;
        document.getElementById('setting-volume').value = saved.volume ?? 50;
        document.getElementById('setting-auto-start').checked = saved.autoStart !== false;
        document.getElementById('setting-sound').checked = saved.soundEnabled !== false;
    }

    document.getElementById('btn-save-settings').addEventListener('click', () => {
        const settings = {
            workMinutes: parseInt(document.getElementById('setting-work').value) || 25,
            shortBreakMinutes: parseInt(document.getElementById('setting-short-break').value) || 5,
            longBreakMinutes: parseInt(document.getElementById('setting-long-break').value) || 15,
            volume: parseInt(document.getElementById('setting-volume').value) || 50,
            autoStart: document.getElementById('setting-auto-start').checked,
            soundEnabled: document.getElementById('setting-sound').checked
        };
        localStorage.setItem('pomodoro-settings', JSON.stringify(settings));
        Timer.reloadSettings();
        showToast('Config saved ✓');
    });

    // ─── Export ───────────────────────────────────

    document.getElementById('btn-export-json').addEventListener('click', async () => {
        const sessions = await API.getSessions();
        downloadFile('pomodoro-sessions.json', JSON.stringify(sessions, null, 2), 'application/json');
        showToast('JSON exported ✓');
    });

    document.getElementById('btn-export-csv').addEventListener('click', async () => {
        const sessions = await API.getSessions();
        const header = 'Date,Duration,Category,Project,Focus,Notes,Type\n';
        const rows = sessions.map(s =>
            `"${s.completedAt}",${s.duration},"${s.category}","${(s.project || '').replace(/"/g, '""')}",${s.focusRating},"${(s.notes || '').replace(/"/g, '""')}","${s.type}"`
        ).join('\n');
        downloadFile('pomodoro-sessions.csv', header + rows, 'text/csv');
        showToast('CSV exported ✓');
    });

    function downloadFile(filename, content, type) {
        const blob = new Blob([content], { type });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
    }

    // ─── Dashboard Filter ────────────────────────

    document.getElementById('filter-category').addEventListener('change', () => {
        Dashboard.refresh();
    });

    // ─── Toast Notification ──────────────────────

    function showToast(message) {
        const existing = document.querySelector('.toast');
        if (existing) existing.remove();

        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.textContent = message;
        document.body.appendChild(toast);
        setTimeout(() => toast.remove(), 3000);
    }

    // ─── Request Notification Permission ─────────

    if ('Notification' in window && Notification.permission === 'default') {
        // Defer until first user interaction
        document.addEventListener('click', function requestPerm() {
            Notification.requestPermission();
            document.removeEventListener('click', requestPerm);
        }, { once: true });
    }

    // ─── Init ─────────────────────────────────────

    loadSettings();
    Tasks.init();

    // Expose showToast globally
    window.showToast = showToast;

})();
