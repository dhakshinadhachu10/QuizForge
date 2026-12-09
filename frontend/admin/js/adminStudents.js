document.addEventListener('DOMContentLoaded', () => {
  const tbody = document.getElementById('students-tbody');
  const searchInput = document.getElementById('search-input');
  const statusFilter = document.getElementById('status-filter');
  const btnFilter = document.getElementById('btn-filter');
  const createForm = document.getElementById('create-student-form');
  const createError = document.getElementById('create-error');
  const btnSave = document.getElementById('btn-save-student');
  const modalEl = document.getElementById('createStudentModal');
  const modal = new bootstrap.Modal(modalEl);

  // Logout listener
  document.getElementById('btn-logout').addEventListener('click', async () => {
    await api.post('/auth/logout');
    window.location.href = '/admin/login.html';
  });

  // Load Students
  async function loadStudents() {
    tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-4">Loading students directory...</td></tr>';
    
    const search = searchInput.value.trim();
    const status = statusFilter.value;
    const query = new URLSearchParams();
    if (search) query.append('search', search);
    if (status) query.append('status', status);

    try {
      const res = await api.get(`/students?${query.toString()}`);
      if (res.success && res.data.students) {
        const students = res.data.students;
        if (students.length === 0) {
          tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-4">No students found.</td></tr>';
          return;
        }

        tbody.innerHTML = students
          .map(
            (s) => `
          <tr>
            <td class="fw-semibold">${escapeHTML(s.name)}</td>
            <td>${escapeHTML(s.email)}</td>
            <td>${renderBadge(s.isActive ? 'Active' : 'Inactive')}</td>
            <td>${s.isFirstLogin ? '<span class="badge bg-warning text-dark">Pending Change</span>' : '<span class="badge bg-secondary">Completed</span>'}</td>
            <td>${formatDate(s.createdAt)}</td>
            <td class="text-end">
              <button class="btn btn-sm ${s.isActive ? 'btn-outline-warning' : 'btn-outline-success'} me-1" onclick="toggleStatus('${s._id}')">
                ${s.isActive ? 'Deactivate' : 'Activate'}
              </button>
              <button class="btn btn-sm btn-outline-danger" onclick="deleteStudent('${s._id}', '${escapeHTML(s.name)}')">
                Delete
              </button>
            </td>
          </tr>
        `
          )
          .join('');
      }
    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="6" class="text-center text-danger py-4">${escapeHTML(err.message)}</td></tr>`;
    }
  }

  btnFilter.addEventListener('click', loadStudents);

  // Create Student Submit
  createForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    createError.classList.add('d-none');

    const name = document.getElementById('student-name').value.trim();
    const email = document.getElementById('student-email').value.trim();

    try {
      btnSave.disabled = true;
      btnSave.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Creating...';

      const res = await api.post('/students', { name, email });
      if (res.success) {
        const emailSent = res.data && res.data.emailSent;
        const emailError = res.data && res.data.emailError;
        if (emailSent) {
          showToast(res.message || 'Student registered and welcome credentials sent!');
        } else {
          // Student was created but mail not delivered - show clear warning
          showToast(res.message || 'Student created, but email was not delivered.', 'warning');
          if (emailError) {
            createError.textContent = `Student created, but email not sent: ${emailError}`;
            createError.classList.remove('d-none');
          }
        }
        modal.hide();
        createForm.reset();
        loadStudents();
      }
    } catch (err) {
      createError.textContent = err.message || 'Failed to create student';
      createError.classList.remove('d-none');
    } finally {
      btnSave.disabled = false;
      btnSave.textContent = 'Create Account & Send Email';
    }
  });

  // Global functions for inline table button clicks
  window.toggleStatus = async (id) => {
    try {
      const res = await api.patch(`/students/${id}/status`);
      if (res.success) {
        showToast(res.message);
        loadStudents();
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  window.deleteStudent = async (id, name) => {
    if (confirm(`Are you sure you want to permanently delete student "${name}"?`)) {
      try {
        const res = await api.delete(`/students/${id}`);
        if (res.success) {
          showToast('Student account deleted');
          loadStudents();
        }
      } catch (err) {
        showToast(err.message, 'error');
      }
    }
  };

  loadStudents();
});
