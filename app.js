/**
 * TaskFlow Pro — Interactive Task Management & Productivity Engine
 * ES6 Module implementation with Express REST API Backend Sync & Offline Fallback.
 */

const API_BASE_URL = 'http://localhost:3000/api';

// Initial Seed Tasks for First-Time Fallback
const DEMO_TASKS = [
  {
    id: 'demo-1',
    title: '🚀 Complete TaskFlow Pro UI System',
    description: 'Finalize glassmorphism styling, responsive grid, dynamic HSL dark/light tokens, and sound effects.',
    category: 'Work',
    priority: 'urgent',
    dueDate: new Date().toISOString().split('T')[0],
    dueTime: '17:00',
    tags: ['design', 'ui', 'frontend'],
    completed: false,
    createdAt: Date.now() - 3600000 * 24,
    subtasks: [
      { id: 'st-1', title: 'Design color variables & tokens', completed: true },
      { id: 'st-2', title: 'Implement HTML5 Dialog top-layer animations', completed: true },
      { id: 'st-3', title: 'Add HTML5 Drag and Drop reordering', completed: false }
    ]
  },
  {
    id: 'demo-2',
    title: '🏃 30-Minute High Intensity Workout',
    description: 'Maintain health streak with afternoon cardio and stretching session.',
    category: 'Health',
    priority: 'high',
    dueDate: new Date().toISOString().split('T')[0],
    dueTime: '18:30',
    tags: ['fitness', 'routine'],
    completed: true,
    createdAt: Date.now() - 3600000 * 48,
    subtasks: [
      { id: 'st-4', title: 'Warm-up 5 mins', completed: true },
      { id: 'st-5', title: 'Cardio intervals', completed: true }
    ]
  },
  {
    id: 'demo-3',
    title: '🛒 Weekly Organic Grocery Shopping',
    description: 'Pick up fresh produce, oat milk, and high-protein snacks.',
    category: 'Shopping',
    priority: 'medium',
    dueDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    dueTime: '',
    tags: ['supplies', 'home'],
    completed: false,
    createdAt: Date.now() - 3600000 * 12,
    subtasks: [
      { id: 'st-6', title: 'Oat milk & Greek yogurt', completed: true },
      { id: 'st-7', title: 'Fresh berries & bananas', completed: false },
      { id: 'st-8', title: 'Avocados & spinach', completed: false }
    ]
  },
  {
    id: 'demo-4',
    title: '💡 Brainstorm Q3 App Feature Ideas',
    description: 'Explore AI assistant integration, multi-device sync, and custom themes.',
    category: 'Ideas',
    priority: 'low',
    dueDate: '',
    dueTime: '',
    tags: ['roadmap', 'planning'],
    completed: false,
    createdAt: Date.now() - 3600000 * 2,
    subtasks: []
  }
];

// Motivation Quotes
const QUOTES = [
  '"The secret of getting ahead is getting started."',
  '"Focus on being productive instead of busy."',
  '"Small daily improvements over time lead to stunning results."',
  '"Done is better than perfect."',
  '"Action is the foundational key to all success."'
];

// App State Store
let state = {
  tasks: [],
  theme: 'dark',
  soundEnabled: true,
  viewMode: 'grid',
  filter: {
    category: 'all',
    status: 'all',
    priority: 'all',
    search: '',
    sort: 'createdAt'
  },
  draggedTaskId: null,
  formSubtasks: [],
  streak: 3,
  isOnlineBackend: true
};

// Pomodoro Timer State
let pomoState = {
  duration: 25 * 60,
  timeLeft: 25 * 60,
  isRunning: false,
  timerInterval: null,
  mode: 'work'
};

// ==========================================================================
// Web Audio API Synthesizer
// ==========================================================================
class SoundFX {
  constructor() {
    this.ctx = null;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
  }

  play(type) {
    if (!state.soundEnabled) return;
    this.init();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    if (type === 'click') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(450, now);
      osc.frequency.exponentialRampToValueAtTime(150, now + 0.05);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.start(now);
      osc.stop(now + 0.05);
    } else if (type === 'complete') {
      const freqs = [523.25, 659.25, 783.99, 1046.50];
      freqs.forEach((f, i) => {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(f, now + i * 0.06);
        g.gain.setValueAtTime(0.2, now + i * 0.06);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.2);
        o.connect(g);
        g.connect(this.ctx.destination);
        o.start(now + i * 0.06);
        o.stop(now + i * 0.06 + 0.2);
      });
    } else if (type === 'delete') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(80, now + 0.12);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (type === 'add') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.08);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.start(now);
      osc.stop(now + 0.08);
    } else if (type === 'alarm') {
      const freqs = [880, 880, 880];
      freqs.forEach((f, i) => {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(f, now + i * 0.15);
        g.gain.setValueAtTime(0.3, now + i * 0.15);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.15 + 0.12);
        o.connect(g);
        g.connect(this.ctx.destination);
        o.start(now + i * 0.15);
        o.stop(now + i * 0.15 + 0.12);
      });
    }
  }
}

const sfx = new SoundFX();

// ==========================================================================
// Canvas Confetti Particles Engine
// ==========================================================================
function triggerConfetti() {
  const canvas = document.getElementById('confettiCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const particles = [];
  const colors = ['#8b5cf6', '#3b82f6', '#10b981', '#f59e0b', '#ec4899'];

  for (let i = 0; i < 60; i++) {
    particles.push({
      x: canvas.width / 2,
      y: canvas.height / 2,
      vx: (Math.random() - 0.5) * 12,
      vy: (Math.random() - 0.7) * 14,
      size: Math.random() * 8 + 4,
      color: colors[Math.floor(Math.random() * colors.length)],
      rotation: Math.random() * 360,
      rotationSpeed: (Math.random() - 0.5) * 10,
      opacity: 1
    });
  }

  let animationFrame;
  function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let active = false;

    particles.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.35;
      p.rotation += p.rotationSpeed;
      p.opacity -= 0.015;

      if (p.opacity > 0) {
        active = true;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.globalAlpha = Math.max(0, p.opacity);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        ctx.restore();
      }
    });

    if (active) {
      animationFrame = requestAnimationFrame(render);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      cancelAnimationFrame(animationFrame);
    }
  }

  render();
}

// ==========================================================================
// REST API Backend & LocalStorage Sync Layer
// ==========================================================================
async function loadState() {
  // Load client preferences from LocalStorage
  const savedPref = localStorage.getItem('taskflow_app_pref');
  if (savedPref) {
    try {
      const pref = JSON.parse(savedPref);
      state.theme = pref.theme || 'dark';
      state.soundEnabled = pref.soundEnabled !== undefined ? pref.soundEnabled : true;
      state.viewMode = pref.viewMode || 'grid';
    } catch (e) {}
  }

  try {
    const res = await fetch(`${API_BASE_URL}/tasks`);
    if (res.ok) {
      const data = await res.json();
      state.tasks = data;
      state.isOnlineBackend = true;
      console.log('✅ Tasks loaded from Express Backend');
      return;
    }
  } catch (err) {
    console.warn('⚠️ REST API backend offline, falling back to LocalStorage', err);
    state.isOnlineBackend = false;
  }

  // Fallback to LocalStorage
  const savedTasks = localStorage.getItem('taskflow_app_state');
  if (savedTasks) {
    try {
      const parsed = JSON.parse(savedTasks);
      state.tasks = parsed.tasks || DEMO_TASKS;
    } catch (e) {
      state.tasks = DEMO_TASKS;
    }
  } else {
    state.tasks = DEMO_TASKS;
  }
}

function saveState() {
  // Save local preferences
  localStorage.setItem(
    'taskflow_app_pref',
    JSON.stringify({
      theme: state.theme,
      soundEnabled: state.soundEnabled,
      viewMode: state.viewMode
    })
  );

  // Local Storage fallback backup
  localStorage.setItem(
    'taskflow_app_state',
    JSON.stringify({ tasks: state.tasks })
  );
}

// API Helper Operations
async function apiCreateTask(task) {
  saveState();
  try {
    const res = await fetch(`${API_BASE_URL}/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(task)
    });
    if (res.ok) {
      const created = await res.json();
      return created;
    }
  } catch (err) {
    console.warn('Backend sync failed, saved locally');
  }
  return task;
}

async function apiUpdateTask(task) {
  saveState();
  try {
    await fetch(`${API_BASE_URL}/tasks/${task.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(task)
    });
  } catch (err) {
    console.warn('Backend update failed, saved locally');
  }
}

async function apiDeleteTask(taskId) {
  saveState();
  try {
    await fetch(`${API_BASE_URL}/tasks/${taskId}`, { method: 'DELETE' });
  } catch (err) {
    console.warn('Backend delete failed');
  }
}

async function apiClearCompleted() {
  saveState();
  try {
    await fetch(`${API_BASE_URL}/tasks/completed`, { method: 'DELETE' });
  } catch (err) {
    console.warn('Backend clear completed failed');
  }
}

async function apiReorderTasks(tasks) {
  saveState();
  try {
    await fetch(`${API_BASE_URL}/tasks/reorder/all`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tasks })
    });
  } catch (err) {
    console.warn('Backend reorder failed');
  }
}

// ==========================================================================
// Toast Notification Engine
// ==========================================================================
function showToast(msg, type = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `<span>${msg}</span>`;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    setTimeout(() => toast.remove(), 300);
  }, 2500);
}

// ==========================================================================
// UI Rendering Engine
// ==========================================================================
function renderApp() {
  // 1. Update Theme
  document.documentElement.setAttribute('data-theme', state.theme);
  const sunIcon = document.querySelector('.sun-icon');
  const moonIcon = document.querySelector('.moon-icon');
  if (sunIcon && moonIcon) {
    if (state.theme === 'dark') {
      sunIcon.classList.remove('hidden');
      moonIcon.classList.add('hidden');
    } else {
      sunIcon.classList.add('hidden');
      moonIcon.classList.remove('hidden');
    }
  }

  // 2. Sound Toggle UI
  const soundOnIcon = document.querySelector('.sound-on-icon');
  const soundOffIcon = document.querySelector('.sound-off-icon');
  if (soundOnIcon && soundOffIcon) {
    if (state.soundEnabled) {
      soundOnIcon.classList.remove('hidden');
      soundOffIcon.classList.add('hidden');
    } else {
      soundOnIcon.classList.add('hidden');
      soundOffIcon.classList.remove('hidden');
    }
  }

  // 3. View Mode Class
  const tasksGrid = document.getElementById('tasksGrid');
  const viewGridBtn = document.getElementById('viewGridBtn');
  const viewListBtn = document.getElementById('viewListBtn');

  if (state.viewMode === 'list') {
    tasksGrid.classList.add('list-view');
    viewListBtn.classList.add('active');
    viewGridBtn.classList.remove('active');
  } else {
    tasksGrid.classList.remove('list-view');
    viewGridBtn.classList.add('active');
    viewListBtn.classList.remove('active');
  }

  // 4. Calculate Analytics Stats
  const total = state.tasks.length;
  const completed = state.tasks.filter(t => t.completed).length;
  const pending = total - completed;
  const todayStr = new Date().toISOString().split('T')[0];
  const overdue = state.tasks.filter(
    t => !t.completed && t.dueDate && t.dueDate < todayStr
  ).length;

  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

  document.getElementById('totalTasksCount').textContent = total;
  document.getElementById('pendingTasksCount').textContent = pending;
  document.getElementById('completedTasksCount').textContent = completed;
  document.getElementById('overdueTasksCount').textContent = overdue;
  document.getElementById('completionPercentage').textContent = `${percentage}%`;
  document.getElementById('streakCount').textContent = state.streak;

  // Update SVG Progress Ring
  const ringFill = document.getElementById('progressRingFill');
  if (ringFill) {
    const radius = 40;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (percentage / 100) * circumference;
    ringFill.style.strokeDashoffset = offset;
  }

  // 5. Filter & Sort Tasks
  let filtered = state.tasks.filter(task => {
    // Search filter
    if (state.filter.search) {
      const q = state.filter.search.toLowerCase();
      const matchTitle = task.title.toLowerCase().includes(q);
      const matchDesc = task.description.toLowerCase().includes(q);
      const matchTags = task.tags.some(tag => tag.toLowerCase().includes(q));
      if (!matchTitle && !matchDesc && !matchTags) return false;
    }

    // Category filter
    if (state.filter.category !== 'all') {
      if (task.category !== state.filter.category) return false;
    }

    // Status filter
    if (state.filter.status === 'active' && task.completed) return false;
    if (state.filter.status === 'completed' && !task.completed) return false;
    if (state.filter.status === 'today') {
      if (task.completed || task.dueDate !== todayStr) return false;
    }

    // Priority filter
    if (state.filter.priority !== 'all' && task.priority !== state.filter.priority) {
      return false;
    }

    return true;
  });

  // Sorting
  const priorityWeight = { urgent: 4, high: 3, medium: 2, low: 1 };
  filtered.sort((a, b) => {
    if (state.filter.sort === 'dueDate') {
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return a.dueDate.localeCompare(b.dueDate);
    } else if (state.filter.sort === 'priority') {
      return priorityWeight[b.priority] - priorityWeight[a.priority];
    } else if (state.filter.sort === 'title') {
      return a.title.localeCompare(b.title);
    } else {
      return b.createdAt - a.createdAt;
    }
  });

  // 6. Render Task Cards
  const emptyState = document.getElementById('emptyState');
  tasksGrid.innerHTML = '';

  if (filtered.length === 0) {
    emptyState.classList.remove('hidden');
  } else {
    emptyState.classList.add('hidden');
    filtered.forEach(task => {
      tasksGrid.appendChild(createTaskCardElement(task));
    });
  }
}

// Create Task Card Element DOM
function createTaskCardElement(task) {
  const card = document.createElement('div');
  card.className = `task-card ${task.completed ? 'completed' : ''}`;
  card.setAttribute('draggable', 'true');
  card.setAttribute('data-id', task.id);

  const isOverdue = !task.completed && task.dueDate && task.dueDate < new Date().toISOString().split('T')[0];

  // Subtask Stats
  const totalSubtasks = task.subtasks ? task.subtasks.length : 0;
  const completedSubtasks = task.subtasks ? task.subtasks.filter(s => s.completed).length : 0;
  const subtasksPercent = totalSubtasks > 0 ? Math.round((completedSubtasks / totalSubtasks) * 100) : 0;

  card.innerHTML = `
    <div class="card-header-row">
      <label class="custom-checkbox" title="${task.completed ? 'Mark incomplete' : 'Mark complete'}">
        <input type="checkbox" class="toggle-complete-btn" ${task.completed ? 'checked' : ''}>
        <span class="checkmark">
          <svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>
        </span>
      </label>
      <div class="title-area">
        <h3 class="task-title">${escapeHTML(task.title)}</h3>
        ${task.description ? `<p class="task-desc">${escapeHTML(task.description)}</p>` : ''}
      </div>
    </div>

    <div class="badges-row">
      <span class="badge badge-priority-${task.priority}">
        ${task.priority === 'urgent' ? '🔴' : task.priority === 'high' ? '🟠' : task.priority === 'medium' ? '🟡' : '🔵'} ${task.priority}
      </span>
      <span class="badge badge-category">
        ${escapeHTML(task.category)}
      </span>
      ${task.tags.map(tag => `<span class="tag-pill">#${escapeHTML(tag)}</span>`).join('')}
    </div>

    ${totalSubtasks > 0 ? `
      <div class="card-subtasks-progress">
        <div class="subtasks-progress-header">
          <span>Subtasks (${completedSubtasks}/${totalSubtasks})</span>
          <span>${subtasksPercent}%</span>
        </div>
        <div class="subtasks-bar-bg">
          <div class="subtasks-bar-fill" style="width: ${subtasksPercent}%"></div>
        </div>
        <ul class="card-subtasks-list">
          ${task.subtasks.map(st => `
            <li class="subtask-item ${st.completed ? 'completed' : ''}" data-st-id="${st.id}">
              <label class="custom-checkbox" style="width:16px;height:16px;">
                <input type="checkbox" class="toggle-subtask-btn" ${st.completed ? 'checked' : ''}>
                <span class="checkmark" style="width:16px;height:16px;border-radius:4px;">
                  <svg viewBox="0 0 24 24" style="width:10px;height:10px;"><polyline points="20 6 9 17 4 12"/></svg>
                </span>
              </label>
              <span>${escapeHTML(st.title)}</span>
            </li>
          `).join('')}
        </ul>
      </div>
    ` : ''}

    <div class="card-footer">
      <span class="due-date-text ${isOverdue ? 'overdue' : ''}">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
        ${task.dueDate ? (isOverdue ? `Overdue: ${task.dueDate}` : `Due: ${task.dueDate} ${task.dueTime || ''}`) : 'No due date'}
      </span>

      <div class="card-actions">
        <button class="action-icon-btn edit-btn" title="Edit Task">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
        </button>
        <button class="action-icon-btn delete-btn" title="Delete Task">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
        </button>
      </div>
    </div>
  `;

  // Attach Card Event Listeners
  const completeCheckbox = card.querySelector('.toggle-complete-btn');
  completeCheckbox.addEventListener('change', async () => {
    task.completed = completeCheckbox.checked;
    if (task.completed) {
      sfx.play('complete');
      triggerConfetti();
      showToast('Task marked complete! 🎉', 'success');
    } else {
      sfx.play('click');
    }
    await apiUpdateTask(task);
    renderApp();
  });

  // Inline Subtask Checkboxes
  card.querySelectorAll('.toggle-subtask-btn').forEach(stBox => {
    stBox.addEventListener('change', async (e) => {
      const stItem = e.target.closest('.subtask-item');
      const stId = stItem.getAttribute('data-st-id');
      const targetSt = task.subtasks.find(s => s.id === stId);
      if (targetSt) {
        targetSt.completed = stBox.checked;
        sfx.play('click');
        await apiUpdateTask(task);
        renderApp();
      }
    });
  });

  // Edit Task Button
  card.querySelector('.edit-btn').addEventListener('click', (e) => {
    e.stopPropagation();
    openTaskModal(task);
  });

  // Delete Task Button
  card.querySelector('.delete-btn').addEventListener('click', async (e) => {
    e.stopPropagation();
    if (confirm(`Delete task "${task.title}"?`)) {
      state.tasks = state.tasks.filter(t => t.id !== task.id);
      sfx.play('delete');
      showToast('Task deleted', 'warning');
      await apiDeleteTask(task.id);
      renderApp();
    }
  });

  // Drag and Drop Event Handlers
  card.addEventListener('dragstart', (e) => {
    state.draggedTaskId = task.id;
    card.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
  });

  card.addEventListener('dragend', () => {
    card.classList.remove('dragging');
    document.querySelectorAll('.task-card').forEach(c => c.classList.remove('drag-over'));
  });

  card.addEventListener('dragover', (e) => {
    e.preventDefault();
    if (state.draggedTaskId !== task.id) {
      card.classList.add('drag-over');
    }
  });

  card.addEventListener('dragleave', () => {
    card.classList.remove('drag-over');
  });

  card.addEventListener('drop', async (e) => {
    e.preventDefault();
    card.classList.remove('drag-over');
    if (!state.draggedTaskId || state.draggedTaskId === task.id) return;

    const fromIdx = state.tasks.findIndex(t => t.id === state.draggedTaskId);
    const toIdx = state.tasks.findIndex(t => t.id === task.id);

    if (fromIdx !== -1 && toIdx !== -1) {
      const [moved] = state.tasks.splice(fromIdx, 1);
      state.tasks.splice(toIdx, 0, moved);
      sfx.play('click');
      await apiReorderTasks(state.tasks);
      renderApp();
    }
  });

  return card;
}

// Utility: HTML Escape
function escapeHTML(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// ==========================================================================
// Task Modal Logic (HTML5 <dialog>)
// ==========================================================================
const taskModal = document.getElementById('taskModal');
const taskForm = document.getElementById('taskForm');
const modalTitle = document.getElementById('modalTitle');
const subtasksBuilderList = document.getElementById('subtasksBuilderList');

function openTaskModal(task = null) {
  sfx.play('click');
  state.formSubtasks = [];

  if (task) {
    modalTitle.textContent = 'Edit Task';
    document.getElementById('taskIdInput').value = task.id;
    document.getElementById('taskTitleInput').value = task.title;
    document.getElementById('taskDescInput').value = task.description || '';
    document.getElementById('taskCategorySelect').value = task.category || 'Personal';
    document.getElementById('taskPrioritySelect').value = task.priority || 'medium';
    document.getElementById('taskDueDateInput').value = task.dueDate || '';
    document.getElementById('taskDueTimeInput').value = task.dueTime || '';
    document.getElementById('taskTagsInput').value = task.tags ? task.tags.join(', ') : '';
    state.formSubtasks = task.subtasks ? JSON.parse(JSON.stringify(task.subtasks)) : [];
  } else {
    modalTitle.textContent = 'Create New Task';
    taskForm.reset();
    document.getElementById('taskIdInput').value = '';
    document.getElementById('taskPrioritySelect').value = 'medium';
  }

  renderFormSubtasks();
  taskModal.showModal();
}

function closeTaskModal() {
  taskModal.close();
}

function renderFormSubtasks() {
  subtasksBuilderList.innerHTML = '';
  state.formSubtasks.forEach((st, idx) => {
    const li = document.createElement('li');
    li.className = 'subtasks-builder-item';
    li.innerHTML = `
      <span>${escapeHTML(st.title)}</span>
      <button type="button" class="action-icon-btn remove-st-btn" title="Remove subtask">&times;</button>
    `;
    li.querySelector('.remove-st-btn').addEventListener('click', () => {
      state.formSubtasks.splice(idx, 1);
      renderFormSubtasks();
    });
    subtasksBuilderList.appendChild(li);
  });
}

// Add Subtask button handler in modal
document.getElementById('addSubtaskBtn').addEventListener('click', () => {
  const input = document.getElementById('newSubtaskInput');
  const val = input.value.trim();
  if (val) {
    state.formSubtasks.push({
      id: 'st-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
      title: val,
      completed: false
    });
    input.value = '';
    renderFormSubtasks();
    sfx.play('click');
  }
});

// Form Submit Handler
taskForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('taskIdInput').value;
  const title = document.getElementById('taskTitleInput').value.trim();
  const description = document.getElementById('taskDescInput').value.trim();
  const category = document.getElementById('taskCategorySelect').value;
  const priority = document.getElementById('taskPrioritySelect').value;
  const dueDate = document.getElementById('taskDueDateInput').value;
  const dueTime = document.getElementById('taskDueTimeInput').value;
  const tagsRaw = document.getElementById('taskTagsInput').value;
  const tags = tagsRaw ? tagsRaw.split(',').map(t => t.trim()).filter(Boolean) : [];

  if (!title) return;

  if (id) {
    // Update existing task
    const task = state.tasks.find(t => t.id === id);
    if (task) {
      task.title = title;
      task.description = description;
      task.category = category;
      task.priority = priority;
      task.dueDate = dueDate;
      task.dueTime = dueTime;
      task.tags = tags;
      task.subtasks = state.formSubtasks;
      await apiUpdateTask(task);
      showToast('Task updated successfully! ✨', 'success');
    }
  } else {
    // Create new task
    const newTask = {
      id: 'task-' + Date.now(),
      title,
      description,
      category,
      priority,
      dueDate,
      dueTime,
      tags,
      completed: false,
      createdAt: Date.now(),
      subtasks: state.formSubtasks
    };
    state.tasks.unshift(newTask);
    await apiCreateTask(newTask);
    sfx.play('add');
    showToast('New task added! 🚀', 'success');
  }

  closeTaskModal();
  renderApp();
});

// Modal close button handlers
document.getElementById('closeModalBtn').addEventListener('click', closeTaskModal);
document.getElementById('cancelModalBtn').addEventListener('click', closeTaskModal);

// ==========================================================================
// Pomodoro Focus Timer Logic
// ==========================================================================
const pomodoroModal = document.getElementById('pomodoroModal');
const pomoWorkBtn = document.getElementById('pomoWorkModeBtn');
const pomoShortBtn = document.getElementById('pomoShortBreakBtn');
const pomoLongBtn = document.getElementById('pomoLongBreakBtn');
const pomoMinutesEl = document.getElementById('pomoTimeMinutes');
const pomoSecondsEl = document.getElementById('pomoTimeSeconds');
const pomoHeaderDisplay = document.getElementById('pomoHeaderDisplay');
const pomoStartBtn = document.getElementById('pomoStartBtn');
const pomoResetBtn = document.getElementById('pomoResetBtn');
const pomoStatusLabel = document.getElementById('pomoStatusLabel');

function updatePomoDisplay() {
  const m = Math.floor(pomoState.timeLeft / 60);
  const s = pomoState.timeLeft % 60;
  const mStr = String(m).padStart(2, '0');
  const sStr = String(s).padStart(2, '0');
  pomoMinutesEl.textContent = mStr;
  pomoSecondsEl.textContent = sStr;
  pomoHeaderDisplay.textContent = `${mStr}:${sStr}`;
}

function setPomoMode(mode, durationSec, label) {
  pomoState.mode = mode;
  pomoState.duration = durationSec;
  pomoState.timeLeft = durationSec;
  pomoStatusLabel.textContent = label;
  stopPomoTimer();
  updatePomoDisplay();

  pomoWorkBtn.classList.toggle('active', mode === 'work');
  pomoShortBtn.classList.toggle('active', mode === 'shortBreak');
  pomoLongBtn.classList.toggle('active', mode === 'longBreak');
}

function startPomoTimer() {
  if (pomoState.isRunning) return;
  pomoState.isRunning = true;
  pomoStartBtn.textContent = 'Pause';
  pomoStartBtn.classList.replace('btn-primary', 'btn-secondary');

  pomoState.timerInterval = setInterval(() => {
    if (pomoState.timeLeft > 0) {
      pomoState.timeLeft--;
      updatePomoDisplay();
    } else {
      stopPomoTimer();
      sfx.play('alarm');
      triggerConfetti();
      showToast('Pomodoro session completed! 🏆', 'success');
      pomoStatusLabel.textContent = 'Session Complete!';
    }
  }, 1000);
}

function stopPomoTimer() {
  pomoState.isRunning = false;
  clearInterval(pomoState.timerInterval);
  pomoStartBtn.textContent = 'Start Session';
  pomoStartBtn.classList.replace('btn-secondary', 'btn-primary');
}

pomoWorkBtn.addEventListener('click', () => setPomoMode('work', 25 * 60, 'Deep Focus State'));
pomoShortBtn.addEventListener('click', () => setPomoMode('shortBreak', 5 * 60, 'Short Recharge Break'));
pomoLongBtn.addEventListener('click', () => setPomoMode('longBreak', 15 * 60, 'Long Recovery Break'));

pomoStartBtn.addEventListener('click', () => {
  sfx.play('click');
  if (pomoState.isRunning) {
    stopPomoTimer();
  } else {
    startPomoTimer();
  }
});

pomoResetBtn.addEventListener('click', () => {
  sfx.play('click');
  stopPomoTimer();
  pomoState.timeLeft = pomoState.duration;
  updatePomoDisplay();
});

document.getElementById('openPomodoroBtn').addEventListener('click', () => {
  sfx.play('click');
  pomodoroModal.showModal();
});
document.getElementById('closePomodoroBtn').addEventListener('click', () => pomodoroModal.close());

// ==========================================================================
// Setup Global Controls & Event Listeners
// ==========================================================================
function setupEventListeners() {
  // Open New Task Modal
  document.getElementById('openNewTaskBtn').addEventListener('click', () => openTaskModal());
  document.getElementById('emptyStateAddBtn').addEventListener('click', () => openTaskModal());

  // Search Bar
  const searchInput = document.getElementById('searchInput');
  const clearSearchBtn = document.getElementById('clearSearchBtn');

  searchInput.addEventListener('input', (e) => {
    state.filter.search = e.target.value;
    if (e.target.value) {
      clearSearchBtn.classList.remove('hidden');
    } else {
      clearSearchBtn.classList.add('hidden');
    }
    renderApp();
  });

  clearSearchBtn.addEventListener('click', () => {
    searchInput.value = '';
    state.filter.search = '';
    clearSearchBtn.classList.add('hidden');
    renderApp();
  });

  // Category Filter Pills
  document.querySelectorAll('#categoriesFilter .chip').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('#categoriesFilter .chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      state.filter.category = chip.getAttribute('data-category');
      sfx.play('click');
      renderApp();
    });
  });

  // Status Segmented Control
  document.querySelectorAll('#statusSegmented .segment').forEach(seg => {
    seg.addEventListener('click', () => {
      document.querySelectorAll('#statusSegmented .segment').forEach(s => s.classList.remove('active'));
      seg.classList.add('active');
      state.filter.status = seg.getAttribute('data-status');
      sfx.play('click');
      renderApp();
    });
  });

  // Dashboard Stat Card Clicks
  document.getElementById('filterAllStat').addEventListener('click', () => setStatusFilter('all'));
  document.getElementById('filterPendingStat').addEventListener('click', () => setStatusFilter('active'));
  document.getElementById('filterCompletedStat').addEventListener('click', () => setStatusFilter('completed'));

  function setStatusFilter(status) {
    state.filter.status = status;
    document.querySelectorAll('#statusSegmented .segment').forEach(s => {
      s.classList.toggle('active', s.getAttribute('data-status') === status);
    });
    sfx.play('click');
    renderApp();
  }

  // Priority Filter & Sort Dropdowns
  document.getElementById('priorityFilter').addEventListener('change', (e) => {
    state.filter.priority = e.target.value;
    renderApp();
  });

  document.getElementById('sortSelect').addEventListener('change', (e) => {
    state.filter.sort = e.target.value;
    renderApp();
  });

  // View Mode Toggle (Grid / List)
  document.getElementById('viewGridBtn').addEventListener('click', () => {
    state.viewMode = 'grid';
    sfx.play('click');
    saveState();
    renderApp();
  });

  document.getElementById('viewListBtn').addEventListener('click', () => {
    state.viewMode = 'list';
    sfx.play('click');
    saveState();
    renderApp();
  });

  // Theme Toggle (Dark / Light)
  document.getElementById('themeToggleBtn').addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    sfx.play('click');
    saveState();
    renderApp();
  });

  // Sound FX Toggle
  document.getElementById('soundToggleBtn').addEventListener('click', () => {
    state.soundEnabled = !state.soundEnabled;
    showToast(state.soundEnabled ? 'Sound FX Enabled 🔊' : 'Sound FX Muted 🔇');
    saveState();
    renderApp();
  });

  // Clear Completed
  document.getElementById('clearCompletedBtn').addEventListener('click', async () => {
    const initialCount = state.tasks.length;
    state.tasks = state.tasks.filter(t => !t.completed);
    const removed = initialCount - state.tasks.length;
    if (removed > 0) {
      sfx.play('delete');
      showToast(`Cleared ${removed} completed task(s)`, 'info');
      await apiClearCompleted();
      renderApp();
    } else {
      showToast('No completed tasks to clear', 'info');
    }
  });

  // Export JSON
  document.getElementById('exportJsonBtn').addEventListener('click', () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state.tasks, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `taskflow_backup_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showToast('Exported tasks to JSON file 📁', 'success');
  });

  // Export CSV
  document.getElementById('exportCsvBtn').addEventListener('click', () => {
    if (state.tasks.length === 0) {
      showToast('No tasks available to export', 'warning');
      return;
    }
    let csv = 'ID,Title,Description,Category,Priority,Completed,DueDate,Time,Tags\n';
    state.tasks.forEach(t => {
      const row = [
        `"${t.id}"`,
        `"${t.title.replace(/"/g, '""')}"`,
        `"${(t.description || '').replace(/"/g, '""')}"`,
        `"${t.category}"`,
        `"${t.priority}"`,
        `"${t.completed ? 'Yes' : 'No'}"`,
        `"${t.dueDate || ''}"`,
        `"${t.dueTime || ''}"`,
        `"${(t.tags || []).join('; ')}"`
      ];
      csv += row.join(',') + '\n';
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', `taskflow_tasks_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    showToast('Exported tasks to CSV spreadsheet 📊', 'success');
  });

  // Print Task List
  document.getElementById('printTasksBtn').addEventListener('click', () => {
    window.print();
  });

  // Import JSON
  document.getElementById('importJsonInput').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const importedTasks = JSON.parse(event.target.result);
        if (Array.isArray(importedTasks)) {
          state.tasks = importedTasks;
          saveState();
          try {
            await fetch(`${API_BASE_URL}/tasks/import`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ tasks: importedTasks })
            });
          } catch (e) {}
          renderApp();
          showToast(`Successfully imported ${importedTasks.length} tasks! 🚀`, 'success');
        } else {
          showToast('Invalid JSON format', 'danger');
        }
      } catch (err) {
        showToast('Error reading JSON file', 'danger');
      }
    };
    reader.readAsText(file);
  });

  // Random Motivation Quote
  const quoteEl = document.getElementById('motivationQuote');
  if (quoteEl) {
    quoteEl.textContent = QUOTES[Math.floor(Math.random() * QUOTES.length)];
  }

  // Keyboard Shortcuts Handler
  window.addEventListener('keydown', (e) => {
    const isInput = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName);

    if (e.key === 'Escape') {
      if (taskModal.open) closeTaskModal();
      if (pomodoroModal.open) pomodoroModal.close();
    }

    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      if (taskModal.open) {
        taskForm.requestSubmit();
      }
    }

    if (isInput) return;

    if (e.key === 'n' || e.key === 'N') {
      e.preventDefault();
      openTaskModal();
    } else if (e.key === 'p' || e.key === 'P') {
      e.preventDefault();
      pomodoroModal.showModal();
    } else if (e.key === '/') {
      e.preventDefault();
      searchInput.focus();
    }
  });

  // Register PWA Service Worker
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(err => console.log('SW Registration failed', err));
  }
}

// ==========================================================================
// Initialization
// ==========================================================================
document.addEventListener('DOMContentLoaded', async () => {
  await loadState();
  setupEventListeners();
  renderApp();
});
