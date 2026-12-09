/**
 * Render Toast Notification
 */
function showToast(message, type = 'success') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast-msg ${type}`;
  
  const iconMap = {
    success: '✓',
    error: '✕',
    warning: '⚠',
  };

  toast.innerHTML = `
    <span style="font-weight: bold; font-size: 1.1rem;">${iconMap[type] || 'i'}</span>
    <span style="font-size: 0.9rem; flex-grow: 1;">${escapeHTML(message)}</span>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

/**
 * Escape HTML special characters
 */
function escapeHTML(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Format Date to Readable String
 */
function formatDate(dateStr) {
  if (!dateStr) return 'N/A';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Render Badge HTML
 */
function renderBadge(status) {
  const s = String(status).toLowerCase();
  let badgeClass = 'badge-draft';
  if (s === 'published' || s === 'active' || s === 'submitted') badgeClass = 'badge-published';
  if (s === 'closed' || s === 'inactive' || s === 'auto-submitted') badgeClass = 'badge-closed';

  return `<span class="badge-status ${badgeClass}">${escapeHTML(status)}</span>`;
}
