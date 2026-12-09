document.addEventListener('DOMContentLoaded', async () => {
  const quizSelect = document.getElementById('inv-select-quiz');
  const infoBox = document.getElementById('quiz-info-box');
  const infoTitle = document.getElementById('info-quiz-title');
  const infoDesc = document.getElementById('info-quiz-desc');
  const infoDuration = document.getElementById('info-quiz-duration');
  const infoMarks = document.getElementById('info-quiz-marks');
  const checklist = document.getElementById('students-checklist');
  const btnSend = document.getElementById('btn-send-invitations');
  const btnSelectAll = document.getElementById('btn-select-all');
  const btnDeselectAll = document.getElementById('btn-deselect-all');
  const manualName = document.getElementById('manual-student-name');
  const manualEmail = document.getElementById('manual-student-email');
  const btnAddManual = document.getElementById('btn-add-manual');
  const manualList = document.getElementById('manual-recipients-list');
  const manualEmpty = document.getElementById('manual-empty');
  const manualCount = document.getElementById('manual-count');
  const manualError = document.getElementById('manual-error');
  const feedback = document.getElementById('invite-feedback');

  let publishedQuizzes = [];
  let manualRecipients = [];

  const validEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || '').trim());

  function showFeedback(message, type = 'danger') {
    feedback.className = `alert alert-${type} py-2 small`;
    feedback.textContent = message;
    feedback.classList.remove('d-none');
  }
  function clearFeedback() {
    feedback.classList.add('d-none');
    feedback.textContent = '';
  }
  function showManualError(message) {
    manualError.textContent = message;
    manualError.classList.remove('d-none');
  }
  function clearManualError() {
    manualError.classList.add('d-none');
    manualError.textContent = '';
  }

  function renderManualRecipients() {
    manualCount.textContent = String(manualRecipients.length);
    if (manualRecipients.length === 0) {
      manualList.innerHTML = '<div class="list-group-item text-muted small py-3 text-center" id="manual-empty">No manual recipients added.</div>';
      return;
    }
    manualList.innerHTML = manualRecipients
      .map((r, idx) => `
        <div class="list-group-item d-flex justify-content-between align-items-center gap-2">
          <div>
            <div class="fw-semibold small">${escapeHTML(r.name)}</div>
            <div class="small text-muted">${escapeHTML(r.email)}</div>
          </div>
          <button type="button" class="btn btn-sm btn-outline-danger" data-remove-manual="${idx}">Remove</button>
        </div>
      `)
      .join('');

    manualList.querySelectorAll('[data-remove-manual]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = Number(btn.getAttribute('data-remove-manual'));
        manualRecipients.splice(i, 1);
        renderManualRecipients();
      });
    });
  }

  // Logout
  document.getElementById('btn-logout').addEventListener('click', async () => {
    await api.post('/auth/logout');
    window.location.href = '/admin/login.html';
  });

  // Load published quizzes
  try {
    const res = await api.get('/quizzes?status=published');
    if (res.success && res.data.quizzes) {
      publishedQuizzes = res.data.quizzes;
      quizSelect.innerHTML =
        '<option value="">-- Select Published Quiz --</option>' +
        publishedQuizzes
          .map((q) => `<option value="${q._id}">${escapeHTML(q.title)}</option>`)
          .join('');
    }
  } catch (err) {
    showToast('Failed to load published quizzes', 'error');
  }

  // Quiz change handler
  quizSelect.addEventListener('change', async (e) => {
    clearFeedback();
    const quizId = e.target.value;
    if (!quizId) {
      infoBox.classList.add('d-none');
      checklist.innerHTML = '<div class="text-center py-4 text-muted">Please select a published quiz.</div>';
      btnSend.disabled = true;
      return;
    }

    const quiz = publishedQuizzes.find((q) => q._id === quizId);
    if (quiz) {
      infoTitle.textContent = quiz.title;
      infoDesc.textContent = quiz.description || 'No instructions provided.';
      infoDuration.textContent = quiz.duration;
      infoMarks.textContent = quiz.totalMarks;
      infoBox.classList.remove('d-none');
    }

    // Load active students
    checklist.innerHTML = '<div class="text-center py-4 text-muted">Loading student list...</div>';
    try {
      const res = await api.get('/students?status=active');
      if (res.success && res.data.students) {
        const students = res.data.students;
        if (students.length === 0) {
          checklist.innerHTML = '<div class="text-center py-4 text-muted">No active registered students found. You can still add a student name and email manually on the left.</div>';
          btnSend.disabled = false; // allow manual send
          return;
        }

        const assignedSet = new Set(
          (quiz.assignedStudents || []).map((s) => (s._id ? s._id.toString() : s.toString()))
        );

        checklist.innerHTML = students
          .map(
            (s) => `
          <label class="list-group-item d-flex align-items-center gap-3">
            <input class="form-check-input flex-shrink-0 student-inv-cb" type="checkbox" value="${s._id}" ${
              assignedSet.has(s._id.toString()) ? 'checked' : ''
            }>
            <div>
              <div class="fw-semibold">${escapeHTML(s.name)}</div>
              <div class="small text-muted">${escapeHTML(s.email)}</div>
            </div>
          </label>
        `
          )
          .join('');

        btnSend.disabled = false;
      }
    } catch (err) {
      checklist.innerHTML = `<div class="text-center py-4 text-danger">${escapeHTML(err.message)}</div>`;
      btnSend.disabled = false; // manual still possible
    }
  });

  btnSelectAll.addEventListener('click', () => {
    document.querySelectorAll('.student-inv-cb').forEach((cb) => (cb.checked = true));
  });

  btnDeselectAll.addEventListener('click', () => {
    document.querySelectorAll('.student-inv-cb').forEach((cb) => (cb.checked = false));
  });

  // Manual recipient add
  btnAddManual.addEventListener('click', () => {
    clearManualError();
    clearFeedback();
    const name = String(manualName.value || '').trim();
    const email = String(manualEmail.value || '').trim().toLowerCase();

    if (!name) {
      showManualError('Student name is required.');
      manualName.focus();
      return;
    }
    if (!validEmail(email)) {
      showManualError('A valid student email is required (example: student@gmail.com).');
      manualEmail.focus();
      return;
    }

    const existsInManual = manualRecipients.some((r) => r.email === email);
    if (existsInManual) {
      showManualError('This email is already added to the manual recipient list.');
      return;
    }

    // prevent duplicate with selected/visible registered student email
    const regEmails = Array.from(document.querySelectorAll('.student-inv-cb'))
      .map((cb) => {
        const row = cb.closest('label');
        const emailEl = row ? row.querySelector('.small.text-muted') : null;
        return emailEl ? emailEl.textContent.trim().toLowerCase() : '';
      });
    if (regEmails.includes(email)) {
      showManualError('This student is already in the registered list above. Select them from the list instead.');
      return;
    }

    manualRecipients.push({ name, email });
    manualName.value = '';
    manualEmail.value = '';
    renderManualRecipients();
  });

  // Submit invitations
  btnSend.addEventListener('click', async () => {
    clearFeedback();
    const quizId = quizSelect.value;
    const selectedStudents = Array.from(document.querySelectorAll('.student-inv-cb:checked')).map((cb) => cb.value);

    if (!quizId) {
      showFeedback('Please select a published quiz.', 'warning');
      return;
    }

    if (selectedStudents.length === 0 && manualRecipients.length === 0) {
      showFeedback('Please select at least one student or add a student name and email manually.', 'warning');
      return;
    }

    try {
      btnSend.disabled = true;
      btnSend.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Sending Emails...';

      const res = await api.post('/invitations/send', {
        quizId,
        studentIds: selectedStudents,
        recipients: manualRecipients,
      });

      if (res.success) {
        const failed = (res.data && res.data.failed) || [];
        if (failed.length > 0) {
          const details = failed.map((f) => `${f.email}: ${f.reason}`).join(' | ');
          showFeedback(`${res.message} Details: ${details}`, 'warning');
        } else {
          showFeedback(res.message, 'success');
        }
        showToast(res.message);
        // keep manual recipients but clear inputs; they may want to resend
      }
    } catch (err) {
      // api.js throws Error(message) for non-2xx; show the message clearly
      const msg = err && err.message ? err.message : 'Failed to send invitation email.';
      showFeedback(msg, 'danger');
      showToast(msg, 'error');
    } finally {
      btnSend.disabled = false;
      btnSend.textContent = 'Send Email Invitations';
    }
  });

  renderManualRecipients();
});
