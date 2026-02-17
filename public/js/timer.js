// ═══════════════════════════════════════════════
// Timer Engine — Pomodoro countdown logic
// ═══════════════════════════════════════════════

const Timer = (() => {
    let state = 'idle'; // idle | running | paused
    let phase = 'work'; // work | short-break | long-break
    let totalSeconds = 0;
    let remainingSeconds = 0;
    let intervalId = null;
    let pomodoroCount = 0; // completed in current cycle (0–4)
    let onTick = null;
    let onPhaseEnd = null;
    let onStateChange = null;

    function getSettings() {
        const saved = JSON.parse(localStorage.getItem('pomodoro-settings') || '{}');
        return {
            workMinutes: saved.workMinutes || 25,
            shortBreakMinutes: saved.shortBreakMinutes || 5,
            longBreakMinutes: saved.longBreakMinutes || 15,
            autoStart: saved.autoStart !== false
        };
    }

    function getDurationForPhase(p) {
        const s = getSettings();
        switch (p) {
            case 'work': return s.workMinutes * 60;
            case 'short-break': return s.shortBreakMinutes * 60;
            case 'long-break': return s.longBreakMinutes * 60;
            default: return s.workMinutes * 60;
        }
    }

    function setPhase(newPhase) {
        phase = newPhase;
        totalSeconds = getDurationForPhase(phase);
        remainingSeconds = totalSeconds;
    }

    function tick() {
        if (remainingSeconds <= 0) {
            clearInterval(intervalId);
            intervalId = null;
            state = 'idle';

            if (onPhaseEnd) onPhaseEnd(phase);

            // Advance to next phase
            if (phase === 'work') {
                pomodoroCount++;
                if (pomodoroCount >= 4) {
                    setPhase('long-break');
                    pomodoroCount = 0;
                } else {
                    setPhase('short-break');
                }
            } else {
                setPhase('work');
            }

            if (onStateChange) onStateChange(state, phase);
            if (onTick) onTick(remainingSeconds, totalSeconds, phase);

            // Auto-start if enabled
            const s = getSettings();
            if (s.autoStart) {
                setTimeout(() => Timer.start(), 1000);
            }

            return;
        }

        remainingSeconds--;
        if (onTick) onTick(remainingSeconds, totalSeconds, phase);

        // Update document title
        const m = String(Math.floor(remainingSeconds / 60)).padStart(2, '0');
        const sec = String(remainingSeconds % 60).padStart(2, '0');
        const icon = phase === 'work' ? '🍅' : '☕';
        document.title = `${icon} ${m}:${sec} — Pomodoro`;
    }

    return {
        init(callbacks) {
            onTick = callbacks.onTick;
            onPhaseEnd = callbacks.onPhaseEnd;
            onStateChange = callbacks.onStateChange;
            setPhase('work');
            if (onTick) onTick(remainingSeconds, totalSeconds, phase);
            if (onStateChange) onStateChange(state, phase);
        },

        start() {
            if (state === 'running') return;
            state = 'running';
            intervalId = setInterval(tick, 1000);
            if (onStateChange) onStateChange(state, phase);
        },

        pause() {
            if (state !== 'running') return;
            state = 'paused';
            clearInterval(intervalId);
            intervalId = null;
            if (onStateChange) onStateChange(state, phase);
        },

        toggle() {
            if (state === 'running') {
                this.pause();
            } else {
                this.start();
            }
        },

        reset() {
            clearInterval(intervalId);
            intervalId = null;
            state = 'idle';
            setPhase('work');
            pomodoroCount = 0;
            if (onTick) onTick(remainingSeconds, totalSeconds, phase);
            if (onStateChange) onStateChange(state, phase);
            document.title = '🍅 Pomodoro — Hacker Edition';
        },

        skip() {
            clearInterval(intervalId);
            intervalId = null;
            remainingSeconds = 0;
            tick(); // triggers phase transition
        },

        getState() { return state; },
        getPhase() { return phase; },
        getPomodoroCount() { return pomodoroCount; },

        reloadSettings() {
            if (state === 'idle') {
                setPhase(phase);
                if (onTick) onTick(remainingSeconds, totalSeconds, phase);
            }
        }
    };
})();
