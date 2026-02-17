// ═══════════════════════════════════════════════
// Sound — Web Audio API notification beeps
// ═══════════════════════════════════════════════

const Sound = (() => {
    let audioCtx = null;

    function getContext() {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        return audioCtx;
    }

    function playTone(frequency, duration, startTime, volume = 0.3) {
        const ctx = getContext();
        const oscillator = ctx.createOscillator();
        const gainNode = ctx.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(ctx.destination);

        oscillator.type = 'square';
        oscillator.frequency.value = frequency;

        gainNode.gain.setValueAtTime(volume, startTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

        oscillator.start(startTime);
        oscillator.stop(startTime + duration);
    }

    return {
        playNotification() {
            const settings = JSON.parse(localStorage.getItem('pomodoro-settings') || '{}');
            if (settings.soundEnabled === false) return;

            const volume = ((settings.volume ?? 50) / 100) * 0.5;
            const ctx = getContext();

            // Rising tone sequence — sounds like a hacking complete notification
            const now = ctx.currentTime;
            playTone(440, 0.15, now, volume);
            playTone(554, 0.15, now + 0.15, volume);
            playTone(659, 0.15, now + 0.3, volume);
            playTone(880, 0.3, now + 0.45, volume);
        },

        playClick() {
            const settings = JSON.parse(localStorage.getItem('pomodoro-settings') || '{}');
            if (settings.soundEnabled === false) return;

            const volume = ((settings.volume ?? 50) / 100) * 0.15;
            const ctx = getContext();
            playTone(800, 0.05, ctx.currentTime, volume);
        },

        // Ensure AudioContext is resumed (browsers require user gesture)
        unlock() {
            const ctx = getContext();
            if (ctx.state === 'suspended') {
                ctx.resume();
            }
        }
    };
})();
