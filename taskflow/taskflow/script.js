/* ============================================
   TaskFlow — App logic
   Vanilla JS, no dependencies.
   NOTE: state lives in memory for this demo. To persist across
   reloads when you host this yourself, swap `saveState()` /
   `loadState()` for localStorage calls (see comments below).
   ============================================ */

(function () {
  'use strict';

  /* ---------- Seed data ---------- */
  let tasks = [
    {
      id: cryptoId(),
      title: 'Design onboarding flow',
      desc: 'Wireframe the first-run experience for new enterprise accounts.',
      priority: 'high',
      status: 'progress',
      assignee: 'A. Rao',
      due: isoOffset(2)
    },
    {
      id: cryptoId(),
      title: 'Fix pagination bug on reports table',
      desc: 'Page size selector resets to default on filter change.',
      priority: 'high',
      status: 'todo',
      assignee: 'S. Iyer',
      due: isoOffset(-1)
    },
    {
      id: cryptoId(),
      title: 'Write API docs for billing service',
      desc: '',
      priority: 'medium',
      status: 'todo',
      assignee: 'M. Chen',
      due: isoOffset(5)
    },
    {
      id: cryptoId(),
      title: 'Set up CI pipeline for staging',
      desc: 'GitHub Actions build + deploy on merge to develop.',
      priority: 'medium',
      status: 'done',
      assignee: 'A. Rao',
      due: isoOffset(-4)
    },
    {
      id: cryptoId(),
      title: 'Review Q3 accessibility audit',
      desc: 'Focus on colour contrast and keyboard nav.',
      priority: 'low',
      status: 'done',
      assignee: 'S. Iyer',
      due: isoOffset(-8)
    }
  ];

  let filters = { query: '', priority: 'all' };
  let draggedId = null;

  /* ---------- Helpers ---------- */
  function cryptoId() {
    return 'id-' + Math.random().toString(36).slice(2, 10);
  }
  function isoOffset(days) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  }
  function isOverdue(task) {
    if (!task.due || task.status === 'done') return false;
    return new Date(task.due) < new Date(new Date().toDateString());
  }
  function initials(name) {
    if (!name) return '—';
    return name.split(' ').map(p => p[0]).join('').slice(0, 2).toUpperCase();
  }
  function formatDue(dateStr) {
    if (!dateStr) return 'No due date';
    const d = new Date(dateStr);
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }
  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str || '';
    return div.innerHTML;
  }

  /* ---------- DOM refs ---------- */
  const columns = {
    todo: document.getElementById('col-todo'),
    progress: document.getElementById('col-progress'),
    done: document.getElementById('col-done')
  };
  const counts = {
    todo: document.getElementById('countTodo'),
    progress: document.getElementById('countProgress'),
    done: document.getElementById('countDone')
  };
  const rings = {
    todo: document.querySelector('[data-ring="todo"] .ring-fill'),
    progress: document.querySelector('[data-ring="progress"] .ring-fill'),
    done: document.querySelector('[data-ring="done"] .ring-fill')
  };

  const searchInput = document.getElementById('searchInput');
  const priorityFilter = document.getElementById('priorityFilter');
  const addTaskBtn = document.getElementById('addTaskBtn');

  const modalOverlay = document.getElementById('modalOverlay');
  const modalTitle = document.getElementById('modalTitle');
  const taskForm = document.getElementById('taskForm');
  const taskIdField = document.getElementById('taskId');
  const taskTitleField = document.getElementById('taskTitle');
  const taskDescField = document.getElementById('taskDesc');
  const taskPriorityField = document.getElementById('taskPriority');
  const taskStatusField = document.getElementById('taskStatus');
  const taskAssigneeField = document.getElementById('taskAssignee');
  const taskDueField = document.getElementById('taskDue');
  const deleteTaskBtn = document.getElementById('deleteTaskBtn');
  const closeModal = document.getElementById('closeModal');
  const cancelModal = document.getElementById('cancelModal');

  const themeToggle = document.getElementById('themeToggle');
  const themeLabel = document.getElementById('themeLabel');
  const exportBtn = document.getElementById('exportBtn');
  const importFile = document.getElementById('importFile');
  const toast = document.getElementById('toast');

  const RING_CIRC = 97.4;

  /* ---------- Rendering ---------- */
  function render() {
    const query = filters.query.trim().toLowerCase();

    const grouped = { todo: [], progress: [], done: [] };
    tasks.forEach(t => {
      const matchesQuery = !query ||
        t.title.toLowerCase().includes(query) ||
        (t.assignee || '').toLowerCase().includes(query);
      const matchesPriority = filters.priority === 'all' || t.priority === filters.priority;
      if (matchesQuery && matchesPriority) grouped[t.status].push(t);
    });

    Object.keys(columns).forEach(status => {
      const list = grouped[status];
      columns[status].innerHTML = list.length
        ? list.map(cardHtml).join('')
        : `<div class="empty-hint">No tasks here${filters.query || filters.priority !== 'all' ? ' match your filters' : ' yet'}</div>`;
      counts[status].textContent = list.length;
    });

    // Stats always reflect full task set, not filtered view
    const total = tasks.length;
    const inProgress = tasks.filter(t => t.status === 'progress').length;
    const done = tasks.filter(t => t.status === 'done').length;
    const overdue = tasks.filter(isOverdue).length;

    document.getElementById('statTotal').textContent = total;
    document.getElementById('statProgress').textContent = inProgress;
    document.getElementById('statDone').textContent = done;
    document.getElementById('statOverdue').textContent = overdue;

    // Progress rings: how much of that column's tasks are "resolved" isn't meaningful
    // for todo/progress, so rings show each column's share of total tasks instead —
    // a quick visual of where the work is concentrated.
    ['todo', 'progress', 'done'].forEach(status => {
      const share = total ? tasks.filter(t => t.status === status).length / total : 0;
      const offset = RING_CIRC - share * RING_CIRC;
      rings[status].style.strokeDashoffset = offset;
    });

    attachCardEvents();
  }

  function cardHtml(t) {
    const overdue = isOverdue(t);
    return `
      <div class="card ${t.status === 'done' ? 'done-card' : ''}" draggable="true" data-id="${t.id}">
        <div class="card-top">
          <p class="card-title">${escapeHtml(t.title)}</p>
          <span class="priority-tag priority-tag--${t.priority}">${t.priority}</span>
        </div>
        ${t.desc ? `<p class="card-desc">${escapeHtml(t.desc)}</p>` : ''}
        <div class="card-meta">
          <span class="due ${overdue ? 'is-overdue' : ''}">${overdue ? '⚠ ' : ''}${formatDue(t.due)}</span>
          <span class="avatar" title="${escapeHtml(t.assignee || 'Unassigned')}">${initials(t.assignee)}</span>
        </div>
      </div>`;
  }

  /* ---------- Drag & drop ---------- */
  function attachCardEvents() {
    document.querySelectorAll('.card').forEach(card => {
      card.addEventListener('dragstart', () => {
        draggedId = card.dataset.id;
        requestAnimationFrame(() => card.classList.add('is-dragging'));
      });
      card.addEventListener('dragend', () => {
        card.classList.remove('is-dragging');
        draggedId = null;
      });
      card.addEventListener('click', () => openModal(card.dataset.id));
    });
  }

  Object.entries(columns).forEach(([status, el]) => {
    el.addEventListener('dragover', e => {
      e.preventDefault();
      el.closest('.column').classList.add('is-dragover');
    });
    el.addEventListener('dragleave', () => {
      el.closest('.column').classList.remove('is-dragover');
    });
    el.addEventListener('drop', e => {
      e.preventDefault();
      el.closest('.column').classList.remove('is-dragover');
      if (!draggedId) return;
      const task = tasks.find(t => t.id === draggedId);
      if (task && task.status !== status) {
        task.status = status;
        render();
        showToast(`Moved "${task.title}" to ${statusLabel(status)}`);
      }
    });
  });

  function statusLabel(status) {
    return { todo: 'To Do', progress: 'In Progress', done: 'Done' }[status];
  }

  /* ---------- Modal / CRUD ---------- */
  function openModal(id) {
    if (id) {
      const t = tasks.find(x => x.id === id);
      if (!t) return;
      modalTitle.textContent = 'Edit task';
      taskIdField.value = t.id;
      taskTitleField.value = t.title;
      taskDescField.value = t.desc || '';
      taskPriorityField.value = t.priority;
      taskStatusField.value = t.status;
      taskAssigneeField.value = t.assignee || '';
      taskDueField.value = t.due || '';
      deleteTaskBtn.hidden = false;
    } else {
      modalTitle.textContent = 'New task';
      taskForm.reset();
      taskIdField.value = '';
      taskPriorityField.value = 'medium';
      taskStatusField.value = 'todo';
      deleteTaskBtn.hidden = true;
    }
    modalOverlay.classList.add('is-open');
    setTimeout(() => taskTitleField.focus(), 50);
  }

  function closeModalFn() {
    modalOverlay.classList.remove('is-open');
  }

  taskForm.addEventListener('submit', e => {
    e.preventDefault();
    const id = taskIdField.value;
    const data = {
      title: taskTitleField.value.trim(),
      desc: taskDescField.value.trim(),
      priority: taskPriorityField.value,
      status: taskStatusField.value,
      assignee: taskAssigneeField.value.trim(),
      due: taskDueField.value
    };
    if (!data.title) return;

    if (id) {
      const t = tasks.find(x => x.id === id);
      Object.assign(t, data);
      showToast('Task updated');
    } else {
      tasks.push({ id: cryptoId(), ...data });
      showToast('Task created');
    }
    closeModalFn();
    render();
  });

  deleteTaskBtn.addEventListener('click', () => {
    const id = taskIdField.value;
    tasks = tasks.filter(t => t.id !== id);
    closeModalFn();
    render();
    showToast('Task deleted');
  });

  addTaskBtn.addEventListener('click', () => openModal(null));
  closeModal.addEventListener('click', closeModalFn);
  cancelModal.addEventListener('click', closeModalFn);
  modalOverlay.addEventListener('click', e => {
    if (e.target === modalOverlay) closeModalFn();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && modalOverlay.classList.contains('is-open')) closeModalFn();
  });

  /* ---------- Filters ---------- */
  searchInput.addEventListener('input', e => {
    filters.query = e.target.value;
    render();
  });
  priorityFilter.addEventListener('change', e => {
    filters.priority = e.target.value;
    render();
  });

  /* ---------- Theme ---------- */
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    themeLabel.textContent = theme === 'dark' ? 'Light mode' : 'Dark mode';
  }
  let currentTheme = 'light';
  themeToggle.addEventListener('click', () => {
    currentTheme = currentTheme === 'light' ? 'dark' : 'light';
    applyTheme(currentTheme);
  });

  /* ---------- Export / Import ---------- */
  exportBtn.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(tasks, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'taskflow-tasks.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Tasks exported');
  });

  importFile.addEventListener('change', e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (!Array.isArray(parsed)) throw new Error('Invalid format');
        tasks = parsed.map(t => ({ id: t.id || cryptoId(), ...t }));
        render();
        showToast('Tasks imported');
      } catch (err) {
        showToast('Import failed: invalid JSON file');
      }
    };
    reader.readAsText(file);
    importFile.value = '';
  });

  /* ---------- Toast ---------- */
  let toastTimer;
  function showToast(message) {
    clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.add('is-visible');
    toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2400);
  }

  /* ---------- Init ---------- */
  render();
})();
