// ═══════════════════════════════════════════════
// API Client — JSON REST communication
// ═══════════════════════════════════════════════

const API = {
    async getSessions(from, to) {
        const params = new URLSearchParams();
        if (from) params.set('from', from);
        if (to) params.set('to', to);
        const url = '/api/sessions' + (params.toString() ? '?' + params : '');
        const res = await fetch(url);
        return res.json();
    },

    async saveSession(session) {
        const res = await fetch('/api/sessions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(session)
        });
        return res.json();
    },

    async deleteSession(id) {
        const res = await fetch(`/api/sessions/${id}`, { method: 'DELETE' });
        return res.json();
    },

    async getStats() {
        const res = await fetch('/api/stats');
        return res.json();
    },

    async getProjects() {
        const res = await fetch('/api/projects');
        return res.json();
    }
};
