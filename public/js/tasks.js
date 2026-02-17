// ═══════════════════════════════════════════════
// Tasks — Session task input management
// ═══════════════════════════════════════════════

const Tasks = (() => {
    let focusRating = 3;

    function init() {
        // Focus rating skulls
        const skulls = document.querySelectorAll('.skull-btn');
        skulls.forEach(btn => {
            btn.addEventListener('click', () => {
                Sound.playClick();
                focusRating = parseInt(btn.dataset.rating);
                updateSkullDisplay();
            });
        });

        // Load project autocomplete
        loadProjectSuggestions();
    }

    function updateSkullDisplay() {
        const skulls = document.querySelectorAll('.skull-btn');
        skulls.forEach(btn => {
            const rating = parseInt(btn.dataset.rating);
            btn.classList.toggle('active', rating <= focusRating);
        });
    }

    async function loadProjectSuggestions() {
        try {
            const projects = await API.getProjects();
            const datalist = document.getElementById('project-suggestions');
            datalist.innerHTML = '';
            projects.forEach(p => {
                const opt = document.createElement('option');
                opt.value = p;
                datalist.appendChild(opt);
            });
        } catch (e) {
            // Non-critical, silently fail
        }
    }

    function getSessionData() {
        return {
            category: document.getElementById('task-category').value,
            project: document.getElementById('task-project').value.trim(),
            notes: document.getElementById('task-notes').value.trim(),
            focusRating: focusRating,
        };
    }

    function clearNotes() {
        document.getElementById('task-notes').value = '';
    }

    return {
        init,
        getSessionData,
        clearNotes,
        loadProjectSuggestions
    };
})();
