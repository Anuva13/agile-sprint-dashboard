// ════════════════════════════════════════════════
//  AGILE SPRINT DASHBOARD — app.js
//  Handles: navigation, charts, tasks, retro items
//  Talks to our Python Flask backend via API calls
// ════════════════════════════════════════════════


// ── ON PAGE LOAD ─────────────────────────────────
// Runs automatically when the page opens
window.onload = function () {
    loadDashboard();
  };
  
  
  // ── LOAD EVERYTHING ──────────────────────────────
  // Fetches all data from Python backend and renders it
  async function loadDashboard() {
    const data = await fetchData('/api/data');
    const stats = await fetchData('/api/stats');
  
    renderSprintHeader(data.sprint);
    renderStats(stats);
    renderKanban(data.tasks);
    renderRetro(data.retro);
    renderBurndownChart(data.tasks);
    renderVelocityChart(data.velocity);
    renderSidebarHealth(data.sprint.health);
  }
  
  
  // ── HELPER: FETCH DATA FROM PYTHON ───────────────
  async function fetchData(url, method = 'GET', body = null) {
    const options = {
      method,
      headers: { 'Content-Type': 'application/json' }
    };
    if (body) options.body = JSON.stringify(body);
    const res = await fetch(url, options);
    return res.json();
  }
  
  
  // ── NAVIGATION ───────────────────────────────────
  // Shows/hides sections when nav items are clicked
  function showSection(name) {
    // Hide all sections
    document.querySelectorAll('.section').forEach(s => s.classList.add('hidden'));
    // Show the selected one
    document.getElementById('section-' + name).classList.remove('hidden');
  
    // Update active nav item
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    event.currentTarget.classList.add('active');
  
    // Update the page title
    const titles = {
      overview: 'Sprint Overview',
      kanban:   'Kanban Board',
      retro:    'Retrospective Board',
      velocity: 'Team Velocity'
    };
    document.getElementById('page-title').textContent = titles[name];
  }
  
  
  // ── SPRINT HEADER ────────────────────────────────
  function renderSprintHeader(sprint) {
    document.getElementById('sprint-name-badge').textContent = sprint.name;
    document.getElementById('sprint-goal-display').textContent = '🎯 Goal: ' + sprint.goal;
  
    // Pre-fill the edit modal with current values
    document.getElementById('m-sprint-name').value   = sprint.name;
    document.getElementById('m-sprint-goal').value   = sprint.goal;
    document.getElementById('m-sprint-start').value  = sprint.start_date;
    document.getElementById('m-sprint-end').value    = sprint.end_date;
    document.getElementById('m-sprint-health').value = sprint.health;
  }
  
  // Update sprint health dot in sidebar
  function renderSidebarHealth(health) {
    const dot  = document.getElementById('sidebar-health-dot');
    const text = document.getElementById('sidebar-health-text');
    dot.className = 'health-dot ' + (health !== 'green' ? health : '');
    const labels = { green: 'On Track 🟢', yellow: 'Some Risks 🟡', red: 'Needs Attention 🔴' };
    text.textContent = labels[health] || 'On Track';
  }
  
  
  // ── STATS ────────────────────────────────────────
  function renderStats(stats) {
    document.getElementById('stat-done').textContent   = stats.done;
    document.getElementById('stat-inprog').textContent = stats.in_progress;
    document.getElementById('stat-todo').textContent   = stats.todo;
    document.getElementById('stat-points').textContent = stats.done_points + ' / ' + stats.total_points;
  
    // Progress bar
    const pct = stats.percent_done;
    document.getElementById('progress-pct').textContent  = pct + '%';
    document.getElementById('progress-fill').style.width = pct + '%';
    document.getElementById('progress-sub').textContent  =
      stats.done + ' of ' + stats.total + ' tasks complete · ' +
      stats.done_points + ' of ' + stats.total_points + ' story points delivered';
  }
  
  
  // ── KANBAN BOARD ─────────────────────────────────
  function renderKanban(tasks) {
    // Clear all columns
    ['todo', 'inprogress', 'done'].forEach(col => {
      document.getElementById('tasks-' + col).innerHTML = '';
    });
  
    // Sort tasks into their columns
    tasks.forEach(task => {
      const colId = task.status === 'in-progress' ? 'inprogress' : task.status;
      const col   = document.getElementById('tasks-' + colId);
      if (!col) return;
      col.appendChild(createTaskCard(task));
    });
  
    // Update column counts
    document.getElementById('count-todo').textContent   = tasks.filter(t => t.status === 'todo').length;
    document.getElementById('count-inprog').textContent = tasks.filter(t => t.status === 'in-progress').length;
    document.getElementById('count-done').textContent   = tasks.filter(t => t.status === 'done').length;
  }
  
  // Builds a single task card HTML element
  function createTaskCard(task) {
    const card = document.createElement('div');
    card.className = 'task-card';
  
    // Move buttons depending on current status
    let moveButtons = '';
    if (task.status !== 'todo')
      moveButtons += `<button class="task-btn" onclick="moveTask(${task.id}, 'todo')">← To Do</button>`;
    if (task.status !== 'in-progress')
      moveButtons += `<button class="task-btn" onclick="moveTask(${task.id}, 'in-progress')">▷ In Progress</button>`;
    if (task.status !== 'done')
      moveButtons += `<button class="task-btn" onclick="moveTask(${task.id}, 'done')">✓ Done</button>`;
  
    card.innerHTML = `
      <div class="task-title">${task.title}</div>
      <div class="task-meta">
        <span class="task-assignee">👤 ${task.assignee || 'Unassigned'}</span>
        <span class="task-points">${task.points || 0} pts</span>
      </div>
      <div class="task-actions">
        ${moveButtons}
        <button class="task-btn delete" onclick="deleteTask(${task.id})">🗑</button>
      </div>
    `;
    return card;
  }
  
  // Move a task to a new status column
  async function moveTask(taskId, newStatus) {
    await fetchData(`/api/task/${taskId}`, 'PUT', { status: newStatus });
    loadDashboard();
  }
  
  // Delete a task
  async function deleteTask(taskId) {
    if (!confirm('Delete this task?')) return;
    await fetchData(`/api/task/${taskId}`, 'DELETE');
    loadDashboard();
  }
  
  
  // ── RETROSPECTIVE BOARD ──────────────────────────
  function renderRetro(items) {
    ['good', 'improve', 'action'].forEach(type => {
      document.getElementById('retro-' + type).innerHTML = '';
    });
  
    items.forEach(item => {
      const col = document.getElementById('retro-' + item.type);
      if (!col) return;
  
      const card = document.createElement('div');
      card.className = 'retro-card';
      card.innerHTML = `
        <span>${item.text}</span>
        <button class="retro-delete" onclick="deleteRetro(${item.id})">✕</button>
      `;
      col.appendChild(card);
    });
  }
  
  async function deleteRetro(itemId) {
    await fetchData(`/api/retro/${itemId}`, 'DELETE');
    loadDashboard();
  }
  
  
  // ── BURNDOWN CHART ───────────────────────────────
  function renderBurndownChart(tasks) {
    const ctx = document.getElementById('burndownChart').getContext('2d');
  
    const totalPoints = tasks.reduce((sum, t) => sum + (t.points || 0), 0);
    const donePoints  = tasks.filter(t => t.status === 'done').reduce((sum, t) => sum + (t.points || 0), 0);
    const remaining   = totalPoints - donePoints;
  
    // Simulate a 10-day sprint burndown (ideal vs actual)
    const days    = ['Day 1','Day 2','Day 3','Day 4','Day 5','Day 6','Day 7','Day 8','Day 9','Day 10'];
    const ideal   = days.map((_, i) => Math.round(totalPoints - (totalPoints / 9) * i));
    const actual  = [totalPoints, totalPoints - 2, totalPoints - 3, totalPoints - 6,
                     totalPoints - 8, totalPoints - 10, totalPoints - 12,
                     remaining + 2, remaining + 1, remaining];
  
    if (window.burndownChartInstance) window.burndownChartInstance.destroy();
  
    window.burndownChartInstance = new Chart(ctx, {
      type: 'line',
      data: {
        labels: days,
        datasets: [
          {
            label: 'Ideal Burndown',
            data: ideal,
            borderColor: '#64748b',
            borderDash: [6, 4],
            tension: 0.1,
            pointRadius: 0,
            fill: false
          },
          {
            label: 'Actual Remaining',
            data: actual,
            borderColor: '#38bdf8',
            backgroundColor: 'rgba(56,189,248,.08)',
            tension: 0.4,
            pointRadius: 4,
            pointBackgroundColor: '#38bdf8',
            fill: true
          }
        ]
      },
      options: {
        responsive: true,
        plugins: {
          legend: { labels: { color: '#94a3b8', font: { family: 'Manrope' } } }
        },
        scales: {
          x: { ticks: { color: '#64748b' }, grid: { color: '#1f2d3d' } },
          y: { ticks: { color: '#64748b' }, grid: { color: '#1f2d3d' }, beginAtZero: true }
        }
      }
    });
  }
  
  
  // ── VELOCITY CHART ───────────────────────────────
  function renderVelocityChart(velocity) {
    const ctx = document.getElementById('velocityChart').getContext('2d');
  
    if (window.velocityChartInstance) window.velocityChartInstance.destroy();
  
    window.velocityChartInstance = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: velocity.map(v => v.sprint),
        datasets: [
          {
            label: 'Planned',
            data: velocity.map(v => v.planned),
            backgroundColor: 'rgba(129,140,248,.3)',
            borderColor: '#818cf8',
            borderWidth: 1,
            borderRadius: 6
          },
          {
            label: 'Completed',
            data: velocity.map(v => v.completed),
            backgroundColor: 'rgba(56,189,248,.3)',
            borderColor: '#38bdf8',
            borderWidth: 1,
            borderRadius: 6
          }
        ]
      },
      options: {
        responsive: true,
        plugins: {
          legend: { labels: { color: '#94a3b8', font: { family: 'Manrope' } } }
        },
        scales: {
          x: { ticks: { color: '#64748b' }, grid: { color: '#1f2d3d' } },
          y: { ticks: { color: '#64748b' }, grid: { color: '#1f2d3d' }, beginAtZero: true }
        }
      }
    });
  }
  
  
  // ── MODALS ───────────────────────────────────────
  function openModal(id)  { document.getElementById(id).classList.remove('hidden'); }
  function closeModal(id) { document.getElementById(id).classList.add('hidden'); }
  
  // Close modal if user clicks outside it
  document.addEventListener('click', function (e) {
    if (e.target.classList.contains('modal-overlay')) {
      e.target.classList.add('hidden');
    }
  });
  
  // Save sprint edits
  async function saveSprint() {
    const updates = {
      name:       document.getElementById('m-sprint-name').value,
      goal:       document.getElementById('m-sprint-goal').value,
      start_date: document.getElementById('m-sprint-start').value,
      end_date:   document.getElementById('m-sprint-end').value,
      health:     document.getElementById('m-sprint-health').value
    };
    await fetchData('/api/sprint', 'PUT', updates);
    closeModal('sprint-modal');
    loadDashboard();
  }
  
  // Save new task
  async function saveTask() {
    const title = document.getElementById('m-task-title').value.trim();
    if (!title) { alert('Please enter a task title!'); return; }
  
    await fetchData('/api/task', 'POST', {
      title,
      assignee: document.getElementById('m-task-assignee').value.trim() || 'Unassigned',
      points:   parseInt(document.getElementById('m-task-points').value) || 1,
      status:   document.getElementById('m-task-status').value
    });
  
    // Clear the form
    document.getElementById('m-task-title').value    = '';
    document.getElementById('m-task-assignee').value = '';
    document.getElementById('m-task-points').value   = '3';
  
    closeModal('task-modal');
    loadDashboard();
  }
  
  // Open retro modal with correct type pre-selected
  function openRetroModal(type) {
    const titles = { good: '😊 What Went Well', improve: '🤔 To Improve', action: '🎯 Action Item' };
    document.getElementById('retro-modal-title').textContent = '+ ' + titles[type];
    document.getElementById('m-retro-type').value = type;
    document.getElementById('m-retro-text').value = '';
    openModal('retro-modal');
  }
  
  // Save retro item
  async function saveRetro() {
    const text = document.getElementById('m-retro-text').value.trim();
    if (!text) { alert('Please write something first!'); return; }
  
    await fetchData('/api/retro', 'POST', {
      type: document.getElementById('m-retro-type').value,
      text
    });
  
    closeModal('retro-modal');
    loadDashboard();
  }
  
  // Save velocity entry
  async function saveVelocity() {
    const sprint    = document.getElementById('m-vel-sprint').value.trim();
    const planned   = parseInt(document.getElementById('m-vel-planned').value);
    const completed = parseInt(document.getElementById('m-vel-completed').value);
  
    if (!sprint || !planned || !completed) { alert('Please fill in all fields!'); return; }
  
    await fetchData('/api/velocity', 'POST', { sprint, planned, completed });
    closeModal('velocity-modal');
    loadDashboard();
  }