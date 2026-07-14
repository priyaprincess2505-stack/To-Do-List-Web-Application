// State Management
const STATE_KEY = 'todo_app_state_2026';

let state = {
  tasks: [],
  filter: 'all', // 'all', 'active', 'completed'
  priorityFilter: 'all', // 'all', 'low', 'medium', 'high'
  categoryFilter: 'all', // 'all', 'personal', 'work', 'health', 'finance', 'other'
  searchQuery: '',
  sortBy: 'createdAtDesc', // 'createdAtDesc', 'createdAtAsc', 'dueDateAsc', 'priorityHigh'
  theme: 'dark',
  editingTaskId: null,
  deletingTaskId: null,
  confirmActionType: null, // 'delete-single' | 'clear-all' | 'clear-completed'
};

// Initial Sample Tasks to show on first load
const sampleTasks = [
  {
    id: 'sample-1',
    title: '✨ Welcome to your To-Do Dashboard!',
    description: 'Explore the dashboard! Create your first task, filter them, set priorities, and see statistics update instantly.',
    completed: false,
    priority: 'medium',
    category: 'personal',
    dueDate: new Date(Date.now() + 86400000).toISOString().split('T')[0], // Tomorrow
    createdAt: new Date().toISOString()
  },
  {
    id: 'sample-2',
    title: '💡 Try Light and Dark mode toggling',
    description: 'Click the sun/moon button in the top right to switch between beautifully optimized light and dark modes.',
    completed: true,
    priority: 'low',
    category: 'other',
    dueDate: '',
    createdAt: new Date(Date.now() - 3600000).toISOString() // 1 hour ago
  },
  {
    id: 'sample-3',
    title: '🚀 Complete project roadmap',
    description: 'High-priority work task. Make sure to review with the core team before deployment.',
    completed: false,
    priority: 'high',
    category: 'work',
    dueDate: new Date().toISOString().split('T')[0], // Today
    createdAt: new Date(Date.now() - 7200000).toISOString() // 2 hours ago
  }
];

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
  loadState();
  setupEventListeners();
  updateGreetingDate();
  renderApp();
  
  // Set initial theme
  document.documentElement.className = state.theme;
  
  // Update time greeting every minute
  setInterval(updateGreetingDate, 60000);

  // Focus search when pressing "/"
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement !== document.getElementById('search-input') && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
      e.preventDefault();
      document.getElementById('search-input')?.focus();
    }
    // Add task quick escape
    if (e.key === 'Escape') {
      closeAllModals();
    }
  });
});

// Load state from local storage
function loadState() {
  const savedState = localStorage.getItem(STATE_KEY);
  if (savedState) {
    try {
      const parsed = JSON.parse(savedState);
      state = { ...state, ...parsed };
      // Make sure confirm and editing states are reset on fresh load
      state.editingTaskId = null;
      state.deletingTaskId = null;
      state.confirmActionType = null;
    } catch (e) {
      console.error("Error parsing saved state, resetting...", e);
      state.tasks = [...sampleTasks];
    }
  } else {
    state.tasks = [...sampleTasks];
    saveState();
  }
}

// Save state to local storage
function saveState() {
  const stateToSave = {
    tasks: state.tasks,
    theme: state.theme,
    sortBy: state.sortBy,
    filter: state.filter,
    priorityFilter: state.priorityFilter,
    categoryFilter: state.categoryFilter
  };
  localStorage.setItem(STATE_KEY, JSON.stringify(stateToSave));
}

// Setup Event Listeners
function setupEventListeners() {
  // Theme Toggle
  const themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', toggleTheme);
  }

  // Quick Task Add Input (Enter key)
  const quickInput = document.getElementById('quick-task-title');
  const quickBtn = document.getElementById('quick-add-btn');
  if (quickInput && quickBtn) {
    quickInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        handleAddQuickTask();
      }
    });
    quickBtn.addEventListener('click', handleAddQuickTask);
  }

  // Detailed Modal Add Form Submission
  const detailedForm = document.getElementById('detailed-task-form');
  if (detailedForm) {
    detailedForm.addEventListener('submit', handleAddDetailedTask);
  }

  // Edit Form Submission
  const editForm = document.getElementById('edit-task-form');
  if (editForm) {
    editForm.addEventListener('submit', handleSaveEditTask);
  }

  // Instantly search
  const searchInput = document.getElementById('search-input');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      renderTaskList();
    });
  }

  // Sort dropdown
  const sortSelect = document.getElementById('sort-select');
  if (sortSelect) {
    sortSelect.value = state.sortBy;
    sortSelect.addEventListener('change', (e) => {
      state.sortBy = e.target.value;
      saveState();
      renderTaskList();
    });
  }

  // Filter pills
  const statusFilters = document.querySelectorAll('[data-filter-status]');
  statusFilters.forEach(btn => {
    btn.addEventListener('click', () => {
      statusFilters.forEach(b => b.classList.remove('bg-indigo-600', 'text-white', 'dark:bg-indigo-500'));
      statusFilters.forEach(b => b.classList.add('bg-slate-100', 'text-slate-600', 'dark:bg-slate-800', 'dark:text-slate-300'));
      
      btn.classList.remove('bg-slate-100', 'text-slate-600', 'dark:bg-slate-800', 'dark:text-slate-300');
      btn.classList.add('bg-indigo-600', 'text-white', 'dark:bg-indigo-500');
      
      state.filter = btn.getAttribute('data-filter-status');
      saveState();
      renderTaskList();
    });
  });

  // Priority Filters dropdown
  const priorityFilter = document.getElementById('filter-priority');
  if (priorityFilter) {
    priorityFilter.value = state.priorityFilter;
    priorityFilter.addEventListener('change', (e) => {
      state.priorityFilter = e.target.value;
      saveState();
      renderTaskList();
    });
  }

  // Category Filters dropdown
  const categoryFilter = document.getElementById('filter-category');
  if (categoryFilter) {
    categoryFilter.value = state.categoryFilter;
    categoryFilter.addEventListener('change', (e) => {
      state.categoryFilter = e.target.value;
      saveState();
      renderTaskList();
    });
  }

  // Modals closing triggers
  const modalCloseButtons = document.querySelectorAll('[data-modal-close]');
  modalCloseButtons.forEach(btn => {
    btn.addEventListener('click', closeAllModals);
  });

  // Overlay closing trigger
  const modals = document.querySelectorAll('.modal-overlay');
  modals.forEach(modal => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        closeAllModals();
      }
    });
  });

  // Modal Open Buttons
  const openCreateModalBtn = document.getElementById('open-create-modal-btn');
  if (openCreateModalBtn) {
    openCreateModalBtn.addEventListener('click', () => {
      const modal = document.getElementById('create-task-modal');
      if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
        document.getElementById('task-title').focus();
      }
    });
  }

  // Clear Completed Tasks
  const clearCompletedBtn = document.getElementById('clear-completed-btn');
  if (clearCompletedBtn) {
    clearCompletedBtn.addEventListener('click', () => {
      const completedCount = state.tasks.filter(t => t.completed).length;
      if (completedCount === 0) {
        showToast('No completed tasks to clear!', 'info');
        return;
      }
      openConfirmationModal('clear-completed');
    });
  }

  // Clear All Tasks
  const clearAllBtn = document.getElementById('clear-all-btn');
  if (clearAllBtn) {
    clearAllBtn.addEventListener('click', () => {
      if (state.tasks.length === 0) {
        showToast('Your to-do list is already empty!', 'info');
        return;
      }
      openConfirmationModal('clear-all');
    });
  }

  // Custom Modal Deletion / Confirmation buttons
  const confirmActionBtn = document.getElementById('confirm-action-btn');
  if (confirmActionBtn) {
    confirmActionBtn.addEventListener('click', executeConfirmedAction);
  }
}

// Toggle Application Theme
function toggleTheme() {
  state.theme = state.theme === 'light' ? 'dark' : 'light';
  document.documentElement.className = state.theme;
  saveState();
  
  // Re-run icon mapping just in case
  if (window.lucide) {
    window.lucide.createIcons();
  }
}

// Update Dynamic Header Greeting and Date
function updateGreetingDate() {
  const dateText = document.getElementById('current-date-text');
  const greetingText = document.getElementById('greeting-text');
  if (!dateText || !greetingText) return;

  const now = new Date();
  
  // Custom Date Formatting: e.g., "Tuesday, July 14, 2026"
  const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  dateText.textContent = now.toLocaleDateString('en-US', options);

  // Time-based Friendly Greeting
  const hour = now.getHours();
  let greetingMessage = "Hello!";
  if (hour < 12) {
    greetingMessage = "Good morning,";
  } else if (hour < 17) {
    greetingMessage = "Good afternoon,";
  } else {
    greetingMessage = "Good evening,";
  }
  greetingText.textContent = greetingMessage;
}

// Main Render Loop
function renderApp() {
  renderStatistics();
  renderTaskList();
  
  // Apply initial filters in DOM visual state
  const filterPill = document.querySelector(`[data-filter-status="${state.filter}"]`);
  if (filterPill) {
    filterPill.click();
  }
}

// Render Bento Dashboard Statistics
function renderStatistics() {
  const totalTasksCount = state.tasks.length;
  const completedTasksCount = state.tasks.filter(t => t.completed).length;
  const pendingTasksCount = totalTasksCount - completedTasksCount;

  // Set numeric values in stats elements
  const totalEl = document.getElementById('stat-total');
  const completedEl = document.getElementById('stat-completed');
  const pendingEl = document.getElementById('stat-pending');
  const progressPercentEl = document.getElementById('stat-progress-percent');
  const progressBarEl = document.getElementById('stat-progress-bar');

  if (totalEl) totalEl.textContent = totalTasksCount.toString();
  if (completedEl) completedEl.textContent = completedTasksCount.toString();
  if (pendingEl) pendingEl.textContent = pendingTasksCount.toString();

  // Progress Bar percentage
  const percentage = totalTasksCount > 0 ? Math.round((completedTasksCount / totalTasksCount) * 100) : 0;
  if (progressPercentEl) {
    progressPercentEl.textContent = `${percentage}% Completion`;
  }
  if (progressBarEl) {
    progressBarEl.style.width = `${percentage}%`;
  }
}

// Render Task List with sorting, filtering, and searching
function renderTaskList() {
  const container = document.getElementById('task-container');
  const emptyState = document.getElementById('empty-state');
  if (!container || !emptyState) return;

  // Filter Tasks
  let filtered = state.tasks.filter(task => {
    // 1. Completion status filter
    if (state.filter === 'active' && task.completed) return false;
    if (state.filter === 'completed' && !task.completed) return false;

    // 2. Priority Filter
    if (state.priorityFilter !== 'all' && task.priority !== state.priorityFilter) return false;

    // 3. Category Filter
    if (state.categoryFilter !== 'all' && task.category !== state.categoryFilter) return false;

    // 4. Search queries
    if (state.searchQuery.trim() !== '') {
      const q = state.searchQuery.toLowerCase();
      const matchTitle = task.title.toLowerCase().includes(q);
      const matchDesc = task.description ? task.description.toLowerCase().includes(q) : false;
      return matchTitle || matchDesc;
    }

    return true;
  });

  // Sort Tasks
  filtered.sort((a, b) => {
    if (state.sortBy === 'createdAtDesc') {
      return new Date(b.createdAt) - new Date(a.createdAt);
    }
    if (state.sortBy === 'createdAtAsc') {
      return new Date(a.createdAt) - new Date(b.createdAt);
    }
    if (state.sortBy === 'dueDateAsc') {
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return new Date(a.dueDate) - new Date(b.dueDate);
    }
    if (state.sortBy === 'priorityHigh') {
      const priorityWeights = { high: 3, medium: 2, low: 1 };
      return priorityWeights[b.priority] - priorityWeights[a.priority];
    }
    return 0;
  });

  // Check empty state
  if (filtered.length === 0) {
    container.innerHTML = '';
    emptyState.classList.remove('hidden');
    emptyState.classList.add('flex');
    return;
  }

  emptyState.classList.remove('flex');
  emptyState.classList.add('hidden');

  // Map and generate HTML elements
  container.innerHTML = filtered.map(task => {
    const isCompleted = task.completed;
    const priorityColor = getPriorityBadgeStyles(task.priority);
    const categoryLabel = getCategoryLabel(task.category);
    const categoryIcon = getCategoryIconName(task.category);
    
    // Check if task is overdue
    const isOverdue = !isCompleted && task.dueDate && new Date(task.dueDate) < new Date(new Date().setHours(0,0,0,0));
    const formattedDate = formatDueDateDisplay(task.dueDate);

    return `
      <div id="task-${task.id}" class="task-item glow-card group relative p-5 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm hover:shadow-md ${isCompleted ? 'completed-task opacity-75' : ''}">
        <div class="flex items-start gap-4 flex-1">
          <!-- Checkbox element -->
          <div class="pt-1 select-none">
            <label class="custom-checkbox">
              <input type="checkbox" ${isCompleted ? 'checked' : ''} onchange="toggleTaskCompletion('${task.id}')" />
              <span class="checkmark"></span>
            </label>
          </div>

          <!-- Content Info -->
          <div class="flex-1 space-y-1.5">
            <div class="flex flex-wrap items-center gap-2">
              <h3 class="text-base font-semibold text-slate-800 dark:text-slate-100 leading-tight break-words strikethrough transition-all ${isCompleted ? 'text-slate-400 dark:text-slate-500' : ''}">
                ${escapeHTML(task.title)}
              </h3>
              <!-- Badges -->
              <span class="px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase rounded-full ${priorityColor}">
                ${task.priority}
              </span>
              <span class="px-2 py-0.5 text-[10px] font-medium rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 flex items-center gap-1">
                <i data-lucide="${categoryIcon}" class="w-2.5 h-2.5"></i>
                ${categoryLabel}
              </span>
            </div>
            
            ${task.description ? `
              <p class="text-sm text-slate-500 dark:text-slate-400 line-clamp-2 group-hover:line-clamp-none transition-all leading-relaxed break-words">
                ${escapeHTML(task.description)}
              </p>
            ` : ''}

            <!-- Due Date indicator -->
            ${task.dueDate ? `
              <div class="flex items-center gap-1.5 text-xs font-medium ${isOverdue ? 'text-rose-500 dark:text-rose-400' : 'text-slate-400 dark:text-slate-500'} pt-0.5">
                <i data-lucide="calendar" class="w-3.5 h-3.5"></i>
                <span>Due ${formattedDate} ${isOverdue ? '(Overdue)' : ''}</span>
              </div>
            ` : ''}
          </div>
        </div>

        <!-- Action triggers -->
        <div class="flex items-center gap-2 self-end sm:self-center bg-slate-50/50 dark:bg-slate-800/20 px-2 py-1.5 rounded-xl border border-slate-100/50 dark:border-slate-800/10 opacity-100 sm:opacity-0 group-hover:opacity-100 transition-opacity">
          <button onclick="openEditTaskModal('${task.id}')" class="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer" title="Edit Task">
            <i data-lucide="edit-3" class="w-4 h-4"></i>
          </button>
          <button onclick="triggerDeleteTask('${task.id}')" class="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-all cursor-pointer" title="Delete Task">
            <i data-lucide="trash-2" class="w-4 h-4"></i>
          </button>
        </div>
      </div>
    `;
  }).join('');

  // Re-run lucide renderer for new icons
  if (window.lucide) {
    window.lucide.createIcons();
  }
}

// Toggle Task Completion State with Animations
window.toggleTaskCompletion = function(id) {
  const taskIndex = state.tasks.findIndex(t => t.id === id);
  if (taskIndex === -1) return;

  const task = state.tasks[taskIndex];
  task.completed = !task.completed;
  saveState();

  // Highlight action
  const element = document.getElementById(`task-${id}`);
  if (element) {
    if (task.completed) {
      element.classList.add('completed-task', 'opacity-75');
      showToast('Task marked as completed! 🎉', 'success');
    } else {
      element.classList.remove('completed-task', 'opacity-75');
      showToast('Task marked as pending.', 'info');
    }
  }

  // Update Stats & List with slight delay for animation
  setTimeout(() => {
    renderStatistics();
    renderTaskList();
  }, 300);
};

// Handle Add Task via Quick Title Input
function handleAddQuickTask() {
  const input = document.getElementById('quick-task-title');
  if (!input) return;

  const title = input.value.trim();
  if (title === '') {
    showToast('Task title cannot be empty!', 'warning');
    return;
  }

  const newTask = {
    id: Date.now().toString(),
    title: title,
    description: '',
    completed: false,
    priority: 'medium',
    category: 'personal',
    dueDate: '',
    createdAt: new Date().toISOString()
  };

  state.tasks.unshift(newTask);
  saveState();

  // Clear Input
  input.value = '';

  // Refresh
  renderApp();
  showToast('Task added successfully! ⚡', 'success');
}

// Handle Add Task via Detailed Modal Form
function handleAddDetailedTask(e) {
  e.preventDefault();

  const titleInput = document.getElementById('task-title');
  const descInput = document.getElementById('task-desc');
  const priorityInput = document.getElementById('task-priority');
  const categoryInput = document.getElementById('task-category');
  const dateInput = document.getElementById('task-date');

  const title = titleInput.value.trim();
  if (title === '') {
    showToast('Task title cannot be empty!', 'warning');
    return;
  }

  const newTask = {
    id: Date.now().toString(),
    title: title,
    description: descInput.value.trim(),
    completed: false,
    priority: priorityInput.value,
    category: categoryInput.value,
    dueDate: dateInput.value,
    createdAt: new Date().toISOString()
  };

  state.tasks.unshift(newTask);
  saveState();

  // Clear fields & Hide Modal
  titleInput.value = '';
  descInput.value = '';
  priorityInput.value = 'medium';
  categoryInput.value = 'personal';
  dateInput.value = '';

  closeAllModals();
  renderApp();
  showToast('New task created successfully!', 'success');
}

// Open Edit Task Modal and populate data
window.openEditTaskModal = function(id) {
  const task = state.tasks.find(t => t.id === id);
  if (!task) return;

  state.editingTaskId = id;

  const titleInput = document.getElementById('edit-task-title');
  const descInput = document.getElementById('edit-task-desc');
  const priorityInput = document.getElementById('edit-task-priority');
  const categoryInput = document.getElementById('edit-task-category');
  const dateInput = document.getElementById('edit-task-date');

  titleInput.value = task.title;
  descInput.value = task.description || '';
  priorityInput.value = task.priority;
  categoryInput.value = task.category;
  dateInput.value = task.dueDate || '';

  const modal = document.getElementById('edit-task-modal');
  if (modal) {
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    titleInput.focus();
  }
};

// Handle Saving Edited Task details
function handleSaveEditTask(e) {
  e.preventDefault();
  if (!state.editingTaskId) return;

  const taskIndex = state.tasks.findIndex(t => t.id === state.editingTaskId);
  if (taskIndex === -1) return;

  const title = document.getElementById('edit-task-title').value.trim();
  if (title === '') {
    showToast('Task title cannot be empty!', 'warning');
    return;
  }

  // Update state array
  state.tasks[taskIndex] = {
    ...state.tasks[taskIndex],
    title: title,
    description: document.getElementById('edit-task-desc').value.trim(),
    priority: document.getElementById('edit-task-priority').value,
    category: document.getElementById('edit-task-category').value,
    dueDate: document.getElementById('edit-task-date').value
  };

  saveState();
  closeAllModals();
  renderApp();
  showToast('Task updated successfully!', 'success');
}

// Custom Modal Trigger for Single Delete Deletion Confirmation
window.triggerDeleteTask = function(id) {
  state.deletingTaskId = id;
  openConfirmationModal('delete-single');
};

// Handle opening the dynamic confirmation modal
function openConfirmationModal(actionType) {
  state.confirmActionType = actionType;

  const modal = document.getElementById('confirmation-modal');
  const titleEl = document.getElementById('confirm-title');
  const descEl = document.getElementById('confirm-desc');
  const btnEl = document.getElementById('confirm-action-btn');

  if (!modal || !titleEl || !descEl || !btnEl) return;

  if (actionType === 'delete-single') {
    const task = state.tasks.find(t => t.id === state.deletingTaskId);
    titleEl.textContent = 'Delete Task?';
    descEl.textContent = `Are you sure you want to permanently delete "${task ? task.title : 'this task'}"? This action cannot be undone.`;
    btnEl.textContent = 'Delete Task';
    btnEl.className = 'w-full px-4 py-2.5 rounded-xl text-white bg-rose-500 hover:bg-rose-600 font-medium transition-colors cursor-pointer';
  } else if (actionType === 'clear-all') {
    titleEl.textContent = 'Reset Dashboard?';
    descEl.textContent = 'Are you sure you want to clear ALL tasks? This resets your entire task logs permanently.';
    btnEl.textContent = 'Clear All';
    btnEl.className = 'w-full px-4 py-2.5 rounded-xl text-white bg-rose-500 hover:bg-rose-600 font-medium transition-colors cursor-pointer';
  } else if (actionType === 'clear-completed') {
    titleEl.textContent = 'Clear Completed?';
    descEl.textContent = 'Are you sure you want to remove all completed tasks from your lists?';
    btnEl.textContent = 'Clear Completed';
    btnEl.className = 'w-full px-4 py-2.5 rounded-xl text-white bg-indigo-600 hover:bg-indigo-700 font-medium transition-colors cursor-pointer';
  }

  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

// Execute the confirmation modal action upon approval
function executeConfirmedAction() {
  if (state.confirmActionType === 'delete-single') {
    const id = state.deletingTaskId;
    const taskIndex = state.tasks.findIndex(t => t.id === id);
    if (taskIndex !== -1) {
      const element = document.getElementById(`task-${id}`);
      if (element) {
        element.classList.add('deleting');
      }

      // Complete removal with animation delay
      setTimeout(() => {
        state.tasks.splice(taskIndex, 1);
        saveState();
        renderApp();
        showToast('Task deleted successfully.', 'success');
      }, 300);
    }
  } else if (state.confirmActionType === 'clear-all') {
    state.tasks = [];
    saveState();
    renderApp();
    showToast('Cleared all tasks successfully.', 'success');
  } else if (state.confirmActionType === 'clear-completed') {
    state.tasks = state.tasks.filter(t => !t.completed);
    saveState();
    renderApp();
    showToast('Completed tasks removed.', 'success');
  }

  closeAllModals();
}

// Close All Overlay Modals
function closeAllModals() {
  const modals = document.querySelectorAll('.modal-overlay');
  modals.forEach(modal => {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  });
  
  state.editingTaskId = null;
  state.deletingTaskId = null;
  state.confirmActionType = null;
}

// Toast Notifications System (Smooth Sliding + Dynamic Badges)
function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = 'animate-slide-in-right flex items-center gap-3 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 px-4 py-3 rounded-xl shadow-lg border border-slate-100 dark:border-slate-800 pointer-events-auto min-w-[280px] max-w-sm';

  let iconName = 'check-circle2';
  let iconColorClass = 'text-emerald-500';

  if (type === 'info') {
    iconName = 'info';
    iconColorClass = 'text-indigo-500';
  } else if (type === 'warning') {
    iconName = 'alert-triangle';
    iconColorClass = 'text-amber-500';
  }

  toast.innerHTML = `
    <span class="${iconColorClass} flex-shrink-0">
      <i data-lucide="${iconName}" class="w-5 h-5"></i>
    </span>
    <p class="text-sm font-medium flex-1 leading-normal break-words">${escapeHTML(message)}</p>
    <button class="toast-close text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer">
      <i data-lucide="x" class="w-4 h-4"></i>
    </button>
  `;

  container.appendChild(toast);

  // Parse icons
  if (window.lucide) {
    window.lucide.createIcons();
  }

  // Dismiss listeners
  const closeBtn = toast.querySelector('.toast-close');
  closeBtn.addEventListener('click', () => {
    dismissToast(toast);
  });

  // Self dismiss
  setTimeout(() => {
    dismissToast(toast);
  }, 4000);
}

function dismissToast(toast) {
  if (!toast.parentNode) return;
  toast.className = toast.className.replace('animate-slide-in-right', 'animate-slide-out-right');
  
  // Wait for slide-out animation, then destroy element
  setTimeout(() => {
    if (toast.parentNode) {
      toast.parentNode.removeChild(toast);
    }
  }, 300);
}

// Format Date Display relative to current date (e.g. Today, Tomorrow, Yesterday, or Jul 15)
function formatDueDateDisplay(dateStr) {
  if (!dateStr) return '';
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dueDate = new Date(dateStr);
  const targetDate = new Date(dueDate.getFullYear(), dueDate.getMonth(), dueDate.getDate());

  const diffTime = targetDate - today;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';
  if (diffDays === -1) return 'Yesterday';

  // Format normally (e.g. Jul 15, 2026)
  const options = { month: 'short', day: 'numeric' };
  if (dueDate.getFullYear() !== now.getFullYear()) {
    options.year = 'numeric';
  }
  return dueDate.toLocaleDateString('en-US', options);
}

// HTML Escaper to prevent XSS vulnerability
function escapeHTML(str) {
  if (!str) return '';
  return str.replace(/[&<>'"]/g, 
    tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag] || tag)
  );
}

// Utility styling loaders based on Priority level
function getPriorityBadgeStyles(priority) {
  switch (priority) {
    case 'high':
      return 'bg-rose-50 text-rose-600 border border-rose-100 dark:bg-rose-950/30 dark:text-rose-400 dark:border-rose-900/30';
    case 'medium':
      return 'bg-amber-50 text-amber-600 border border-amber-100 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-900/30';
    case 'low':
    default:
      return 'bg-emerald-50 text-emerald-600 border border-emerald-100 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-900/30';
  }
}

// Utility text loader for Category labels
function getCategoryLabel(category) {
  const map = {
    personal: 'Personal',
    work: 'Work',
    health: 'Health',
    finance: 'Finance',
    other: 'Other'
  };
  return map[category] || 'Other';
}

// Utility icon identifiers for categories
function getCategoryIconName(category) {
  const map = {
    personal: 'user',
    work: 'briefcase',
    health: 'heart',
    finance: 'dollar-sign',
    other: 'hash'
  };
  return map[category] || 'tag';
}
