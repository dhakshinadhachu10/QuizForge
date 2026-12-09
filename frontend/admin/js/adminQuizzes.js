document.addEventListener('DOMContentLoaded', () => {
  const tbody = document.getElementById('quizzes-tbody');
  const searchInput = document.getElementById('quiz-search');
  const statusFilter = document.getElementById('quiz-status-filter');
  const btnFilter = document.getElementById('btn-quiz-filter');
  const quizForm = document.getElementById('quiz-form');
  const quizError = document.getElementById('quiz-error');
  const quizModalEl = document.getElementById('quizModal');
  const quizModal = new bootstrap.Modal(quizModalEl);
  const assignModalEl = document.getElementById('assignModal');
  const assignModal = new bootstrap.Modal(assignModalEl);

  // Logout
  document.getElementById('btn-logout').addEventListener('click', async () => {
    await api.post('/auth/logout');
    window.location.href = '/admin/login.html';
  });

  // Load Quizzes
  async function loadQuizzes() {
    tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-4">Loading quizzes...</td></tr>';

    const search = searchInput.value.trim();
    const status = statusFilter.value;
    const query = new URLSearchParams();
    if (search) query.append('search', search);
    if (status) query.append('status', status);

    try {
      const res = await api.get(`/quizzes?${query.toString()}`);
      if (res.success && res.data.quizzes) {
        const quizzes = res.data.quizzes;
        if (quizzes.length === 0) {
          tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-4">No quizzes created yet.</td></tr>';
          return;
        }

        tbody.innerHTML = quizzes
          .map((q) => {
            const assignedCount = q.assignedStudents ? q.assignedStudents.length : 0;
            return `
          <tr>
            <td>
              <div class="fw-bold">${escapeHTML(q.title)}</div>
              <div class="text-muted small">${escapeHTML(q.description || 'No description')}</div>
            </td>
            <td>${q.duration} mins</td>
            <td>${q.totalMarks} pts</td>
            <td>${renderBadge(q.status)}</td>
            <td><span class="badge bg-light text-dark border">${assignedCount} Students</span></td>
            <td class="text-end">
              <a class="btn btn-sm btn-outline-info me-1" href="/admin/questions.html?quizId=${q._id}">
                ❓ Questions
              </a>
              <button class="btn btn-sm btn-outline-secondary me-1" onclick="openAssignModal('${q._id}')">
                👥 Assign
              </button>
              ${
                q.status === 'draft'
                  ? `<button class="btn btn-sm btn-success me-1" onclick="publishQuiz('${q._id}')">Publish</button>`
                  : q.status === 'published'
                  ? `<button class="btn btn-sm btn-outline-warning me-1" onclick="closeQuiz('${q._id}')">Close</button>`
                  : ''
              }
              <button class="btn btn-sm btn-outline-primary me-1" onclick="openEditModal('${q._id}', '${escapeHTML(q.title)}', '${escapeHTML(q.description || '')}', ${q.duration})">
                Edit
              </button>
              <button class="btn btn-sm btn-outline-danger" onclick="deleteQuiz('${q._id}', '${escapeHTML(q.title)}')">
                Delete
              </button>
            </td>
          </tr>
        `;
          })
          .join('');
      }
    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="6" class="text-center text-danger py-4">${escapeHTML(err.message)}</td></tr>`;
    }
  }

  btnFilter.addEventListener('click', loadQuizzes);

  // Modal resets
  window.openCreateModal = () => {
    document.getElementById('quiz-id').value = '';
    document.getElementById('quiz-modal-title').textContent = 'Create Quiz';
    quizForm.reset();
    quizError.classList.add('d-none');
  };

  window.openEditModal = (id, title, desc, duration) => {
    document.getElementById('quiz-id').value = id;
    document.getElementById('quiz-modal-title').textContent = 'Edit Quiz';
    document.getElementById('quiz-title').value = title;
    document.getElementById('quiz-desc').value = desc;
    document.getElementById('quiz-duration').value = duration;
    quizError.classList.add('d-none');
    quizModal.show();
  };

  // Submit Save Quiz
  quizForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    quizError.classList.add('d-none');

    const id = document.getElementById('quiz-id').value;
    const title = document.getElementById('quiz-title').value.trim();
    const description = document.getElementById('quiz-desc').value.trim();
    const duration = document.getElementById('quiz-duration').value;

    try {
      let res;
      if (id) {
        res = await api.put(`/quizzes/${id}`, { title, description, duration });
      } else {
        res = await api.post('/quizzes', { title, description, duration });
      }

      if (res.success) {
        showToast(`Quiz ${id ? 'updated' : 'created'} successfully!`);
        quizModal.hide();
        loadQuizzes();
      }
    } catch (err) {
      quizError.textContent = err.message || 'Failed to save quiz';
      quizError.classList.remove('d-none');
    }
  });

  // Action handlers
  window.publishQuiz = async (id) => {
    try {
      const res = await api.patch(`/quizzes/${id}/publish`);
      if (res.success) {
        showToast('Quiz published successfully!');
        loadQuizzes();
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  window.closeQuiz = async (id) => {
    try {
      const res = await api.patch(`/quizzes/${id}/close`);
      if (res.success) {
        showToast('Quiz closed.');
        loadQuizzes();
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  window.deleteQuiz = async (id, title) => {
    if (confirm(`Are you sure you want to delete quiz "${title}" and all its questions?`)) {
      try {
        const res = await api.delete(`/quizzes/${id}`);
        if (res.success) {
          showToast('Quiz deleted');
          loadQuizzes();
        }
      } catch (err) {
        showToast(err.message, 'error');
      }
    }
  };

  // Assign modal logic
  window.openAssignModal = async (quizId) => {
    document.getElementById('assign-quiz-id').value = quizId;
    const listContainer = document.getElementById('assign-students-list');
    listContainer.innerHTML = '<div class="text-center py-3 text-muted">Loading students list...</div>';
    assignModal.show();

    try {
      const [studentsRes, quizRes] = await Promise.all([
        api.get('/students?status=active'),
        api.get(`/quizzes/${quizId}`),
      ]);

      const students = studentsRes.data.students || [];
      const assignedIds = new Set(
        (quizRes.data.quiz.assignedStudents || []).map((s) => (s._id ? s._id.toString() : s.toString()))
      );

      if (students.length === 0) {
        listContainer.innerHTML = '<div class="text-center py-3 text-muted">No active students registered.</div>';
        return;
      }

      listContainer.innerHTML = students
        .map(
          (s) => `
        <label class="list-group-item d-flex align-items-center gap-3">
          <input class="form-check-input flex-shrink-0 assign-checkbox" type="checkbox" value="${s._id}" ${
            assignedIds.has(s._id.toString()) ? 'checked' : ''
          }>
          <div>
            <div class="fw-semibold">${escapeHTML(s.name)}</div>
            <div class="small text-muted">${escapeHTML(s.email)}</div>
          </div>
        </label>
      `
        )
        .join('');
    } catch (err) {
      listContainer.innerHTML = `<div class="text-center py-3 text-danger">${escapeHTML(err.message)}</div>`;
    }
  };

  document.getElementById('btn-save-assign').addEventListener('click', async () => {
    const quizId = document.getElementById('assign-quiz-id').value;
    const checked = Array.from(document.querySelectorAll('.assign-checkbox:checked')).map((cb) => cb.value);

    try {
      const res = await api.post(`/quizzes/${quizId}/assign`, { studentIds: checked });
      if (res.success) {
        showToast('Quiz student assignments updated!');
        assignModal.hide();
        loadQuizzes();
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  loadQuizzes();
});
