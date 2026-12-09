document.addEventListener('DOMContentLoaded', async () => {
  const tbody = document.getElementById('results-tbody');
  const quizFilter = document.getElementById('res-filter-quiz');
  const studentFilter = document.getElementById('res-filter-student');
  const btnFilter = document.getElementById('btn-res-filter');
  const resultModalEl = document.getElementById('resultModal');
  const resultModal = new bootstrap.Modal(resultModalEl);

  // Logout
  document.getElementById('btn-logout').addEventListener('click', async () => {
    await api.post('/auth/logout');
    window.location.href = '/admin/login.html';
  });

  // Load Filter Dropdowns
  try {
    const [quizzesRes, studentsRes] = await Promise.all([
      api.get('/quizzes'),
      api.get('/students'),
    ]);

    if (quizzesRes.success && quizzesRes.data.quizzes) {
      quizFilter.innerHTML =
        '<option value="">All Quizzes</option>' +
        quizzesRes.data.quizzes
          .map((q) => `<option value="${q._id}">${escapeHTML(q.title)}</option>`)
          .join('');
    }

    if (studentsRes.success && studentsRes.data.students) {
      studentFilter.innerHTML =
        '<option value="">All Students</option>' +
        studentsRes.data.students
          .map((s) => `<option value="${s._id}">${escapeHTML(s.name)} (${escapeHTML(s.email)})</option>`)
          .join('');
    }
  } catch (err) {
    console.error(err);
  }

  // Load Results
  async function loadResults() {
    tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-4">Loading evaluation results...</td></tr>';

    const quizId = quizFilter.value;
    const studentId = studentFilter.value;
    const query = new URLSearchParams();
    if (quizId) query.append('quizId', quizId);
    if (studentId) query.append('studentId', studentId);

    try {
      const res = await api.get(`/results?${query.toString()}`);
      if (res.success && res.data.attempts) {
        const attempts = res.data.attempts;
        if (attempts.length === 0) {
          tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-4">No completed quiz submissions found.</td></tr>';
          return;
        }

        tbody.innerHTML = attempts
          .map((att) => {
            const studentName = att.studentId ? att.studentId.name : 'Unknown Student';
            const studentEmail = att.studentId ? att.studentId.email : '';
            const quizTitle = att.quizId ? att.quizId.title : 'Deleted Quiz';

            return `
          <tr>
            <td>
              <div class="fw-semibold">${escapeHTML(studentName)}</div>
              <div class="small text-muted">${escapeHTML(studentEmail)}</div>
            </td>
            <td>${escapeHTML(quizTitle)}</td>
            <td class="fw-bold">${att.obtainedMarks} / ${att.totalMarks}</td>
            <td class="fw-bold ${att.percentage >= 50 ? 'text-success' : 'text-danger'}">${att.percentage}%</td>
            <td>${renderBadge(att.status)}</td>
            <td>${formatDate(att.submittedAt)}</td>
            <td class="text-end">
              <button class="btn btn-sm btn-outline-primary" onclick="viewResultDetail('${att._id}')">
                📊 View Answers
              </button>
            </td>
          </tr>
        `;
          })
          .join('');
      }
    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="7" class="text-center text-danger py-4">${escapeHTML(err.message)}</td></tr>`;
    }
  }

  btnFilter.addEventListener('click', loadResults);

  // View Result Detail Modal
  window.viewResultDetail = async (attemptId) => {
    try {
      const res = await api.get(`/results/${attemptId}`);
      if (res.success && res.data.result) {
        const r = res.data.result;

        document.getElementById('modal-student-name').textContent = r.student ? r.student.name : 'Unknown';
        document.getElementById('modal-quiz-title').textContent = r.quiz ? r.quiz.title : 'Quiz';
        document.getElementById('modal-score').textContent = `${r.obtainedMarks} / ${r.totalMarks}`;
        
        const pctEl = document.getElementById('modal-percentage');
        pctEl.textContent = `${r.percentage}%`;
        pctEl.className = `fw-bold fs-5 ${r.percentage >= 50 ? 'text-success' : 'text-danger'}`;

        const answersList = document.getElementById('modal-answers-list');
        answersList.innerHTML = r.answers
          .map((ans, idx) => {
            const isCorrect = ans.isCorrect;
            return `
            <div class="card border ${isCorrect ? 'border-success-subtle bg-success-subtle' : 'border-danger-subtle bg-danger-subtle'} rounded-3 p-3 mb-3">
              <div class="d-flex justify-content-between mb-2">
                <span class="fw-bold text-dark">Q${idx + 1}. ${escapeHTML(ans.questionText)}</span>
                <span class="badge ${isCorrect ? 'bg-success' : 'bg-danger'}">${ans.marksObtained} / ${ans.maxMarks} Marks</span>
              </div>
              <div class="small">
                <div><strong>Selected Answer:</strong> ${escapeHTML(ans.selectedAnswer || '(No answer provided)')}</div>
                <div><strong>Correct Answer:</strong> ${escapeHTML(ans.correctAnswer)}</div>
              </div>
            </div>
          `;
          })
          .join('');

        resultModal.show();
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  loadResults();
});
