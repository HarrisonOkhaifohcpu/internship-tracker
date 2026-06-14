const STORAGE_KEY = 'internshipTrackerApplications';

const STATUS_OPTIONS = [
  'Watchlist',
  'Applied',
  'Online Assessment',
  'Interview',
  'Assessment Centre',
  'Offer',
  'Rejected',
  'Withdrawn',
];

const ACTIVE_STATUSES = ['Watchlist', 'Applied', 'Online Assessment', 'Interview', 'Assessment Centre'];

// Stages shown in the progress pipeline (Rejected/Withdrawn are off-pipeline)
const PIPELINE_STAGES = ['Watchlist', 'Applied', 'Online Assessment', 'Interview', 'Assessment Centre', 'Offer'];

// ── DOM References ─────────────────────────────────────────────────────────
const form              = document.getElementById('applicationForm');
const companyInput      = document.getElementById('company');
const roleInput         = document.getElementById('role');
const dateInput         = document.getElementById('dateApplied');
const statusInput       = document.getElementById('status');
const deadlineInput     = document.getElementById('deadline');
const notesInput        = document.getElementById('notes');
const applicationsList  = document.getElementById('applicationsList');
const emptyState        = document.getElementById('emptyState');
const listMeta          = document.getElementById('listMeta');
const applicationsCount = document.getElementById('applicationsCount');
const activeCount       = document.getElementById('activeCount');
const interviewsCount   = document.getElementById('interviewsCount');
const offersCount       = document.getElementById('offersCount');
const rejectedCount     = document.getElementById('rejectedCount');
const recentApplication = document.getElementById('recentApplication');
const topStatus         = document.getElementById('topStatus');
const offerRate         = document.getElementById('offerRate');
const searchInput       = document.getElementById('searchInput');
const statusFilter      = document.getElementById('statusFilter');
const sortBySelect      = document.getElementById('sortBy');
const exportCsvBtn      = document.getElementById('exportCsvBtn');
const clearAllBtn       = document.getElementById('clearAllBtn');
const toast             = document.getElementById('toast');
const cardTemplate      = document.getElementById('applicationCardTemplate');
const emptyIcon         = document.getElementById('emptyIcon');
const emptyTitle        = document.getElementById('emptyTitle');
const emptyMessage      = document.getElementById('emptyMessage');

// ── State ──────────────────────────────────────────────────────────────────
let applications = loadApplications();
let editingId    = null;
let toastTimeout;

// ── Init ───────────────────────────────────────────────────────────────────
setDefaultDate();
renderApplications();
updateDashboard();

// ── Form Submit ────────────────────────────────────────────────────────────
form.addEventListener('submit', (event) => {
  event.preventDefault();

  const company    = companyInput.value.trim();
  const role       = roleInput.value.trim();
  const dateApplied = dateInput.value;
  const status     = statusInput.value;
  const deadline   = deadlineInput.value;
  const notes      = notesInput.value.trim();

  if (!company || !role || !dateApplied) {
    showToast('Please complete all required fields.');
    return;
  }

  // Editing an existing application
  if (editingId !== null) {
    const index = applications.findIndex(a => a.id === editingId);
    if (index !== -1) {
      applications[index] = {
        ...applications[index],
        company,
        role,
        dateApplied,
        status,
        deadline,
        notes,
      };
      saveApplications();
      renderApplications();
      updateDashboard();
      resetForm();
      showToast('Application updated.');
    }
    return;
  }

  // Duplicate check
  if (isDuplicateApplication(company, role, dateApplied)) {
    showToast('That application already exists.');
    return;
  }

  const application = {
    id: createId(),
    company,
    role,
    dateApplied,
    status,
    deadline,
    notes,
    createdAt: Date.now(),
  };

  applications.unshift(application);
  saveApplications();
  renderApplications();
  updateDashboard();
  resetForm();
  showToast('Application added.');
});

// ── Ctrl/Cmd + Enter to submit ─────────────────────────────────────────────
document.addEventListener('keydown', (event) => {
  const isMac  = navigator.platform.toUpperCase().includes('MAC');
  const modKey = isMac ? event.metaKey : event.ctrlKey;
  if (modKey && event.key === 'Enter') {
    form.requestSubmit();
  }
});

// ── Toolbar listeners ──────────────────────────────────────────────────────
searchInput.addEventListener('input', renderApplications);
statusFilter.addEventListener('change', renderApplications);
sortBySelect.addEventListener('change', renderApplications);

// ── Export CSV ─────────────────────────────────────────────────────────────
exportCsvBtn.addEventListener('click', () => {
  if (applications.length === 0) {
    showToast('Add applications before exporting.');
    return;
  }
  exportApplicationsToCsv();
  showToast('CSV exported.');
});

// ── Clear All ──────────────────────────────────────────────────────────────
clearAllBtn.addEventListener('click', () => {
  if (applications.length === 0) {
    showToast('Nothing to clear.');
    return;
  }
  if (!window.confirm('Delete all saved applications? This cannot be undone.')) return;
  applications = [];
  saveApplications();
  renderApplications();
  updateDashboard();
  showToast('All applications cleared.');
});

// ── Storage ────────────────────────────────────────────────────────────────
function loadApplications() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return [];
  try {
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidApplicationRecord);
  } catch (error) {
    console.error('Unable to parse saved applications.', error);
    return [];
  }
}

function saveApplications() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(applications));
}

// ── Render Cards ───────────────────────────────────────────────────────────
function renderApplications() {
  const filtered = getProcessedApplications();
  applicationsList.innerHTML = '';

  if (filtered.length === 0) {
    emptyState.classList.add('visible');
    listMeta.textContent = applications.length === 0 ? '0 entries' : '0 matches';
    updateEmptyState();
    return;
  }

  updateEmptyState();
  emptyState.classList.remove('visible');
  listMeta.textContent =
    filtered.length === applications.length
      ? `${applications.length} ${applications.length === 1 ? 'entry' : 'entries'}`
      : `${filtered.length} of ${applications.length} shown`;

  filtered.forEach((application) => {
    const fragment    = cardTemplate.content.cloneNode(true);
    const card        = fragment.querySelector('.application-card');
    const companyName = fragment.querySelector('.company-name');
    const roleName    = fragment.querySelector('.role-name');
    const dateText    = fragment.querySelector('.date-text');
    const daysText    = fragment.querySelector('.days-text');
    const deadlineText = fragment.querySelector('.deadline-text');
    const notesText   = fragment.querySelector('.notes-text');
    const statusBadge = fragment.querySelector('.status-badge');
    const statusSelect = fragment.querySelector('.status-select');
    const editButton  = fragment.querySelector('.edit-btn');
    const deleteButton = fragment.querySelector('.delete-btn');

    companyName.textContent = application.company;
    roleName.textContent    = application.role;
    dateText.textContent    = `Applied: ${formatDate(application.dateApplied)}`;
    daysText.textContent    = getDaysSinceApplied(application.dateApplied);
    statusBadge.textContent = application.status;
    statusBadge.classList.add(getStatusClass(application.status));
    statusSelect.value      = application.status;

    // Progress pipeline
    const pipelineSteps = fragment.querySelectorAll('.pipeline-step');
    const currentStageIndex = PIPELINE_STAGES.indexOf(application.status);
    pipelineSteps.forEach((step, index) => {
      if (currentStageIndex === -1) {
        // Rejected or Withdrawn — grey everything out
        step.classList.remove('active', 'completed');
      } else if (index < currentStageIndex) {
        step.classList.add('completed');
      } else if (index === currentStageIndex) {
        step.classList.add('active');
      }
    });

    // Deadline
    if (application.deadline) {
      const deadlineInfo = getDeadlineText(application.deadline);
      deadlineText.hidden      = false;
      deadlineText.textContent = deadlineInfo.text;
      if (deadlineInfo.soon) card.classList.add('deadline-soon');
    }

    // Notes
    if (application.notes) {
      notesText.hidden      = false;
      notesText.textContent = application.notes;
    }

    // Inline status update
    statusSelect.addEventListener('change', (event) => {
      application.status = event.target.value;
      saveApplications();
      renderApplications();
      updateDashboard();
      showToast('Status updated.');
    });

    // Edit button — populates the form
    editButton.addEventListener('click', () => {
      populateFormForEdit(application);
    });

    // Delete button — confirm first
    deleteButton.addEventListener('click', () => {
      if (!window.confirm(`Remove ${application.company} — ${application.role}?\nThis cannot be undone.`)) return;
      applications = applications.filter(a => a.id !== application.id);
      saveApplications();
      renderApplications();
      updateDashboard();
      showToast('Application deleted.');
    });

    card.dataset.id = application.id;
    applicationsList.appendChild(fragment);
  });
}

// ── Edit Mode ──────────────────────────────────────────────────────────────
function populateFormForEdit(application) {
  editingId = application.id;

  companyInput.value  = application.company;
  roleInput.value     = application.role;
  dateInput.value     = application.dateApplied;
  statusInput.value   = application.status;
  deadlineInput.value = application.deadline || '';
  notesInput.value    = application.notes || '';

  // Update form button and heading to signal edit mode
  const submitBtn = form.querySelector('.primary-btn');
  submitBtn.textContent = 'Save Changes';
  submitBtn.style.background = 'linear-gradient(135deg, #a371f7, #7c3aed)';

  // Scroll to form
  form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  companyInput.focus();

  showToast(`Editing ${application.company} — ${application.role}`);
}

function resetForm() {
  editingId = null;
  form.reset();
  statusInput.value = 'Applied';
  setDefaultDate();

  const submitBtn = form.querySelector('.primary-btn');
  submitBtn.textContent = 'Add Application';
  submitBtn.style.background = '';

  companyInput.focus();
}

// ── Dashboard ──────────────────────────────────────────────────────────────
function updateDashboard() {
  const interviews = applications.filter(a =>
    ['Interview', 'Assessment Centre'].includes(a.status)
  ).length;
  const offers   = applications.filter(a => a.status === 'Offer').length;
  const active   = applications.filter(a => ACTIVE_STATUSES.includes(a.status)).length;
  const rejected = applications.filter(a => a.status === 'Rejected').length;

  applicationsCount.textContent = applications.length;
  activeCount.textContent       = active;
  interviewsCount.textContent   = interviews;
  offersCount.textContent       = offers;
  rejectedCount.textContent     = rejected;

  recentApplication.textContent = applications.length
    ? `${applications[0].company} · ${applications[0].role}`
    : 'No applications yet';

  topStatus.textContent = getTopStatusLabel();
  offerRate.textContent = applications.length
    ? `${Math.round((offers / applications.length) * 100)}%`
    : '0%';
}

// ── Filter / Sort ──────────────────────────────────────────────────────────
function getProcessedApplications() {
  const searchValue    = searchInput.value.trim().toLowerCase();
  const selectedStatus = statusFilter.value;
  const sortBy         = sortBySelect.value;

  return [...applications]
    .filter((application) => {
      const matchesSearch =
        !searchValue ||
        application.company.toLowerCase().includes(searchValue) ||
        application.role.toLowerCase().includes(searchValue) ||
        (application.notes || '').toLowerCase().includes(searchValue);
      const matchesStatus = selectedStatus === 'All' || application.status === selectedStatus;
      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      if (sortBy === 'oldest')   return new Date(a.dateApplied) - new Date(b.dateApplied);
      if (sortBy === 'company')  return a.company.localeCompare(b.company);
      if (sortBy === 'status')   return STATUS_OPTIONS.indexOf(a.status) - STATUS_OPTIONS.indexOf(b.status);
      if (sortBy === 'deadline') {
        // Applications with no deadline go to the bottom
        if (!a.deadline && !b.deadline) return 0;
        if (!a.deadline) return 1;
        if (!b.deadline) return -1;
        return new Date(a.deadline) - new Date(b.deadline);
      }
      // Default: newest first
      return new Date(b.dateApplied) - new Date(a.dateApplied);
    });
}

// ── Smart Empty State ──────────────────────────────────────────────────────
function updateEmptyState() {
  const selectedStatus = statusFilter.value;
  const searchValue    = searchInput.value.trim();

  // Filtered — no matches
  if (applications.length > 0 && (selectedStatus !== 'All' || searchValue)) {
    emptyIcon.textContent    = '🔍';
    emptyTitle.textContent   = 'No matches found';
    emptyMessage.textContent = 'Try adjusting your search or filter.';
    return;
  }

  // Truly empty — contextual encouragement
  const offers    = applications.filter(a => a.status === 'Offer').length;
  const rejected  = applications.filter(a => a.status === 'Rejected').length;
  const interviews = applications.filter(a => ['Interview', 'Assessment Centre'].includes(a.status)).length;

  if (offers === 0 && applications.length > 10) {
    emptyIcon.textContent    = '💪';
    emptyTitle.textContent   = 'No offers yet.';
    emptyMessage.textContent = 'Keep applying. Offers come to those who stay consistent.';
    return;
  }

  if (interviews === 0 && applications.length > 5) {
    emptyIcon.textContent    = '📨';
    emptyTitle.textContent   = 'No interviews yet.';
    emptyMessage.textContent = 'Keep pushing — applications take time to progress.';
    return;
  }

  if (rejected > 5 && offers === 0) {
    emptyIcon.textContent    = '🔄';
    emptyTitle.textContent   = 'Rejections are part of the process.';
    emptyMessage.textContent = 'Every no gets you closer to the right yes.';
    return;
  }

  // Default first-time empty state
  emptyIcon.textContent    = '📋';
  emptyTitle.textContent   = 'No applications yet';
  emptyMessage.textContent = 'Add your first internship application to start building momentum.';
}

// ── Helpers ────────────────────────────────────────────────────────────────
function formatDate(dateString) {
  if (!dateString) return '—';
  const date = new Date(dateString + 'T00:00:00');
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

function getDaysSinceApplied(dateString) {
  if (!dateString) return '';
  const applied = new Date(dateString + 'T00:00:00');
  const today   = new Date();
  today.setHours(0, 0, 0, 0);
  const days = Math.max(0, Math.floor((today - applied) / 86400000));
  if (days === 0) return 'Applied today';
  if (days === 1) return 'Applied 1 day ago';
  return `Applied ${days} days ago`;
}

function getDeadlineText(dateString) {
  if (!dateString) return { text: '', soon: false };
  const deadline = new Date(dateString + 'T00:00:00');
  const today    = new Date();
  today.setHours(0, 0, 0, 0);
  const days = Math.floor((deadline - today) / 86400000);

  if (days < 0)  return { text: `⚠ Deadline passed (${formatDate(dateString)})`, soon: true };
  if (days === 0) return { text: '⚠ Deadline: today', soon: true };
  if (days === 1) return { text: '⚠ Deadline: tomorrow', soon: true };
  if (days <= 7)  return { text: `⚠ Deadline in ${days} days (${formatDate(dateString)})`, soon: true };
  return { text: `Deadline: ${formatDate(dateString)}`, soon: false };
}

function getStatusClass(status) {
  return `status-${status.toLowerCase().replace(/\s+/g, '-')}`;
}

function getTopStatusLabel() {
  if (applications.length === 0) return 'No data';
  const counts = applications.reduce((acc, a) => {
    acc[a.status] = (acc[a.status] || 0) + 1;
    return acc;
  }, {});
  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
}

function isDuplicateApplication(company, role, dateApplied) {
  return applications.some(a =>
    a.company.toLowerCase() === company.toLowerCase() &&
    a.role.toLowerCase() === role.toLowerCase() &&
    a.dateApplied === dateApplied
  );
}

function exportApplicationsToCsv() {
  const headers = ['Company', 'Role', 'Date Applied', 'Status', 'Deadline', 'Notes'];
  const rows = applications.map(a => [
    a.company,
    a.role,
    a.dateApplied,
    a.status,
    a.deadline || '',
    a.notes || '',
  ]);
  const csv = [headers, ...rows]
    .map(row => row.map(escapeCsvValue).join(','))
    .join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url  = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'internship-applications.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function escapeCsvValue(value) {
  return `"${String(value).replace(/"/g, '""')}"`;
}

function setDefaultDate() {
  dateInput.value = new Date().toISOString().split('T')[0];
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('visible');
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => {
    toast.classList.remove('visible');
  }, 2400);
}

function createId() {
  if (window.crypto && typeof window.crypto.randomUUID === 'function') {
    return window.crypto.randomUUID();
  }
  return `app-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function isValidApplicationRecord(application) {
  return (
    application &&
    typeof application.company === 'string' &&
    typeof application.role === 'string' &&
    typeof application.dateApplied === 'string' &&
    typeof application.status === 'string' &&
    STATUS_OPTIONS.includes(application.status)
  );
}
