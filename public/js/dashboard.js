// ═══════════════════════════════════════════════
// Dashboard — Analytics charts & session history
// ═══════════════════════════════════════════════

const Dashboard = (() => {
    let weeklyChart = null;
    let categoryChart = null;

    const CATEGORY_COLORS = {
        'Recon': '#00d4ff',
        'Exploitation': '#ff0040',
        'Post-Exploitation': '#a855f7',
        'Privilege Escalation': '#ff8c00',
        'Reporting': '#facc15',
        'Study/Lab': '#00ff41',
        'Tool Dev': '#06b6d4',
        'CTF': '#f472b6',
        'Blog Writing': '#818cf8',
        'Other': '#6b7280'
    };

    async function refresh() {
        try {
            const stats = await API.getStats();
            updateStatCards(stats);
            updateHeatmap(stats.heatmapData);
            updateWeeklyChart(stats.dailyCounts);
            updateCategoryChart(stats.categoryBreakdown);
            updateHourlyChart(stats.hourlyDist);
            await updateHistoryTable();
        } catch (e) {
            console.error('Dashboard refresh failed:', e);
        }
    }

    function updateStatCards(stats) {
        document.getElementById('stat-today').textContent = stats.todayCount;
        document.getElementById('stat-total').textContent = stats.totalCount;
        document.getElementById('stat-streak').textContent = stats.streak;
        document.getElementById('stat-hours').textContent = stats.totalHours;
        document.getElementById('stat-focus').textContent = stats.avgFocus;
    }

    function updateHeatmap(data) {
        const container = document.getElementById('heatmap-container');
        container.innerHTML = '';

        // Day labels
        const labels = document.createElement('div');
        labels.className = 'heatmap-labels';
        ['', 'Mon', '', 'Wed', '', 'Fri', ''].forEach(d => {
            const label = document.createElement('div');
            label.className = 'heatmap-label';
            label.textContent = d;
            labels.appendChild(label);
        });
        container.appendChild(labels);

        // Group by weeks
        const weeks = [];
        let currentWeek = [];
        data.forEach((d, i) => {
            currentWeek.push(d);
            if (d.dayOfWeek === 6 || i === data.length - 1) {
                weeks.push(currentWeek);
                currentWeek = [];
            }
        });

        weeks.forEach(week => {
            const weekEl = document.createElement('div');
            weekEl.className = 'heatmap-week';

            // Pad first week
            if (week[0] && weeks.indexOf(week) === 0) {
                for (let i = 0; i < week[0].dayOfWeek; i++) {
                    const pad = document.createElement('div');
                    pad.className = 'heatmap-cell';
                    pad.style.visibility = 'hidden';
                    weekEl.appendChild(pad);
                }
            }

            week.forEach(day => {
                const cell = document.createElement('div');
                cell.className = 'heatmap-cell';
                const level = Math.min(day.count, 6);
                if (level > 0) cell.dataset.count = level;

                const tooltip = document.createElement('span');
                tooltip.className = 'tooltip';
                tooltip.textContent = `${day.date}: ${day.count} pomodoro${day.count !== 1 ? 's' : ''}`;
                cell.appendChild(tooltip);

                weekEl.appendChild(cell);
            });

            container.appendChild(weekEl);
        });
    }

    function updateWeeklyChart(dailyCounts) {
        const ctx = document.getElementById('chart-weekly');
        if (!ctx) return;

        const chartData = {
            labels: dailyCounts.map(d => d.day),
            datasets: [{
                data: dailyCounts.map(d => d.count),
                backgroundColor: dailyCounts.map(d =>
                    d.count > 0 ? 'rgba(0, 255, 65, 0.4)' : 'rgba(0, 255, 65, 0.1)'
                ),
                borderColor: 'rgba(0, 255, 65, 0.6)',
                borderWidth: 1,
                borderRadius: 4,
                hoverBackgroundColor: 'rgba(0, 255, 65, 0.6)',
            }]
        };

        if (weeklyChart) {
            weeklyChart.data = chartData;
            weeklyChart.update();
        } else {
            weeklyChart = new Chart(ctx, {
                type: 'bar',
                data: chartData,
                options: getChartOptions('Pomodoros')
            });
        }
    }

    function updateCategoryChart(breakdown) {
        const ctx = document.getElementById('chart-category');
        if (!ctx) return;

        const labels = Object.keys(breakdown);
        const data = Object.values(breakdown);
        const colors = labels.map(l => CATEGORY_COLORS[l] || '#6b7280');

        const chartData = {
            labels,
            datasets: [{
                data,
                backgroundColor: colors.map(c => c + '88'),
                borderColor: colors,
                borderWidth: 1,
                hoverOffset: 6
            }]
        };

        if (categoryChart) {
            categoryChart.data = chartData;
            categoryChart.update();
        } else {
            categoryChart = new Chart(ctx, {
                type: 'doughnut',
                data: chartData,
                options: {
                    responsive: true,
                    plugins: {
                        legend: {
                            position: 'bottom',
                            labels: {
                                color: '#94a3b8',
                                font: { family: "'JetBrains Mono'", size: 10 },
                                padding: 12,
                                usePointStyle: true,
                                pointStyleWidth: 8
                            }
                        }
                    },
                    cutout: '65%'
                }
            });
        }
    }

    function updateHourlyChart(hourlyDist) {
        const container = document.getElementById('hourly-chart');
        if (!container) return;
        container.innerHTML = '';

        const max = Math.max(...hourlyDist, 1);

        for (let h = 0; h < 24; h++) {
            const wrapper = document.createElement('div');
            wrapper.className = 'hourly-bar-wrapper';

            const bar = document.createElement('div');
            bar.className = 'hourly-bar';
            const pct = (hourlyDist[h] / max) * 100;
            bar.style.height = `${Math.max(pct, 3)}%`;
            if (hourlyDist[h] > 0) {
                bar.style.background = `rgba(0, 255, 65, ${0.2 + (pct / 100) * 0.8})`;
            }
            bar.title = `${String(h).padStart(2, '0')}:00 — ${hourlyDist[h]} sessions`;

            const label = document.createElement('div');
            label.className = 'hourly-label';
            label.textContent = h % 3 === 0 ? `${String(h).padStart(2, '0')}` : '';

            wrapper.appendChild(bar);
            wrapper.appendChild(label);
            container.appendChild(wrapper);
        }
    }

    async function updateHistoryTable() {
        const sessions = await API.getSessions();
        const filterCat = document.getElementById('filter-category').value;
        const tbody = document.getElementById('history-body');
        const emptyEl = document.getElementById('history-empty');

        let filtered = sessions;
        if (filterCat) {
            filtered = sessions.filter(s => s.category === filterCat);
        }

        // Only show work sessions
        filtered = filtered.filter(s => s.type === 'work');

        if (filtered.length === 0) {
            tbody.innerHTML = '';
            emptyEl.style.display = 'block';
            return;
        }

        emptyEl.style.display = 'none';

        tbody.innerHTML = filtered.slice(0, 100).map(s => {
            const date = new Date(s.completedAt);
            const dateStr = date.toLocaleDateString('en', {
                month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
            });
            const skulls = '💀'.repeat(s.focusRating);

            return `<tr>
        <td>${dateStr}</td>
        <td>${s.duration}m</td>
        <td>${s.category}</td>
        <td>${escapeHtml(s.project || '—')}</td>
        <td>${skulls}</td>
        <td class="notes-cell" title="${escapeHtml(s.notes || '')}">${escapeHtml(s.notes || '—')}</td>
        <td><button class="btn-danger" onclick="Dashboard.deleteSession('${s.id}')">✕</button></td>
      </tr>`;
        }).join('');
    }

    async function deleteSession(id) {
        if (!confirm('Delete this session?')) return;
        await API.deleteSession(id);
        refresh();
    }

    function getChartOptions(yLabel) {
        return {
            responsive: true,
            plugins: {
                legend: { display: false }
            },
            scales: {
                x: {
                    ticks: {
                        color: '#475569',
                        font: { family: "'JetBrains Mono'", size: 10 }
                    },
                    grid: { color: 'rgba(30, 41, 59, 0.5)' }
                },
                y: {
                    beginAtZero: true,
                    ticks: {
                        color: '#475569',
                        font: { family: "'JetBrains Mono'", size: 10 },
                        stepSize: 1
                    },
                    grid: { color: 'rgba(30, 41, 59, 0.5)' }
                }
            }
        };
    }

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    return {
        refresh,
        deleteSession
    };
})();
