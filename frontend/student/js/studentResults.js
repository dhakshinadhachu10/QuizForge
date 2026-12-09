document.addEventListener('DOMContentLoaded', async () => {
  const isHistoryPage = window.location.pathname.includes('results.html');
  const isSinglePage = window.location.pathname.includes('result.html');

  if (isSinglePage) {
    const urlParams = new URLSearchParams(window.location.search);
    const attemptId = urlParams.get('attemptId');

    if (!attemptId) {
      window.location.href = '/student/dashboard.html';
      return;
    }

    try {
      const res = await api.get(`/results/${attemptId}`);
      if (res.success && res.data.result) {
        const r = res.data.result;

        document.getElementById('res-quiz-title').textContent = r.quiz ? r.quiz.title : 'Quiz Result';
        document.getElementById('res-student-name').textContent = `Submitted by: ${r.student ? r.student.name : 'Student'}`;
        document.getElementById('res-total-q').textContent = r.answers ? r.answers.length : 0;
        document.getElementById('res-score').textContent = `${r.obtainedMarks} / ${r.totalMarks}`;

        const isPass = r.percentage >= 50;
        const pctEl = document.getElementById('res-percentage');
        pctEl.textContent = `${r.percentage}%`;
        pctEl.className = `fw-bold fs-4 ${isPass ? 'text-success' : 'text-danger'}`;

        const statusEl = document.getElementById('res-status');
        statusEl.textContent = isPass ? 'PASSED' : 'NEEDS IMPROVEMENT';
        statusEl.className = `fw-bold fs-5 ${isPass ? 'text-success' : 'text-danger'}`;

        document.getElementById('result-badge-icon').textContent = isPass ? '🎉' : '📝';

        // Render Answer Breakdown Cards
        const answersList = document.getElementById('student-answers-list');
        if (!r.answers || r.answers.length === 0) {
          answersList.innerHTML = '<div class="text-center py-3 text-muted">No answers recorded.</div>';
        } else {
          answersList.innerHTML = r.answers
            .map((ans, idx) => {
              const isCorrect = ans.isCorrect;
              return `
              <div class="card border ${isCorrect ? 'border-success bg-success-subtle' : 'border-danger bg-danger-subtle'} rounded-3 p-3 mb-3">
                <div class="d-flex justify-content-between mb-2">
                  <span class="fw-bold text-dark">Q${idx + 1}. ${escapeHTML(ans.questionText)}</span>
                  <span class="badge ${isCorrect ? 'bg-success' : 'bg-danger'}">${ans.marksObtained} / ${ans.maxMarks} Marks</span>
                </div>
                <div class="small">
                  <div><strong>Your Selected Answer:</strong> ${escapeHTML(ans.selectedAnswer || '(No answer provided)')}</div>
                  <div><strong>Correct Answer:</strong> ${escapeHTML(ans.correctAnswer)}</div>
                </div>
              </div>
            `;
            })
            .join('');
        }
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  if (isHistoryPage) {
    const tbody = document.getElementById('student-history-tbody');
    try {
      const res = await api.get('/results/my-results');
      if (res.success && res.data.attempts) {
        const attempts = res.data.attempts;
        if (attempts.length === 0) {
          tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-4">You have not completed any quizzes yet.</td></tr>';
          return;
        }

        tbody.innerHTML = attempts
          .map((att) => {
            const isPass = att.percentage >= 50;
            return `
            <tr>
              <td class="fw-bold">${escapeHTML(att.quizId ? att.quizId.title : 'Deleted Quiz')}</td>
              <td>${att.obtainedMarks} / ${att.totalMarks}</td>
              <td class="fw-bold ${isPass ? 'text-success' : 'text-danger'}">${att.percentage}%</td>
              <td>${renderBadge(att.status)}</td>
              <td>${formatDate(att.submittedAt)}</td>
              <td class="text-end">
                <a href="/student/result.html?attemptId=${att._id}" class="btn btn-sm btn-outline-primary">
                  📊 View Score Breakdown
                </a>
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
});
