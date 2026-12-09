document.addEventListener('DOMContentLoaded', async () => {
  // Check auth user profile
  try {
    const userRes = await api.get('/auth/me');
    if (userRes.success && userRes.data.user) {
      if (userRes.data.user.role !== 'admin') {
        window.location.href = '/student/dashboard.html';
        return;
      }
      document.getElementById('admin-user-name').textContent = userRes.data.user.name;
    }
  } catch (err) {
    window.location.href = '/admin/login.html';
    return;
  }

  // Logout listener
  document.getElementById('btn-logout').addEventListener('click', async () => {
    try {
      await api.post('/auth/logout');
      window.location.href = '/admin/login.html';
    } catch (err) {
      showToast('Logout failed', 'error');
    }
  });

  // Load Dashboard Statistics
  try {
    const statsRes = await api.get('/dashboard/stats');
    if (statsRes.success && statsRes.data) {
      const d = statsRes.data;
      document.getElementById('stat-total-students').textContent = d.totalStudents;
      document.getElementById('stat-active-students').textContent = d.activeStudents;
      document.getElementById('stat-total-quizzes').textContent = d.totalQuizzes;
      document.getElementById('stat-published-quizzes').textContent = d.publishedQuizzes;
      document.getElementById('stat-total-questions').textContent = d.totalQuestions;
      document.getElementById('stat-total-attempts').textContent = d.totalAttempts;
      document.getElementById('stat-avg-score').textContent = `${d.averageScore}%`;
    }
  } catch (err) {
    showToast('Failed to load dashboard metrics', 'error');
  }

  // Load Recent Quizzes
  try {
    const quizRes = await api.get('/quizzes');
    if (quizRes.success && quizRes.data.quizzes) {
      const recent = quizRes.data.quizzes.slice(0, 5);
      const tbody = document.getElementById('recent-quizzes-table');
      if (recent.length === 0) {
        tbody.innerHTML = '<tr><td colspan="3" class="text-center text-muted py-3">No quizzes created yet.</td></tr>';
      } else {
        tbody.innerHTML = recent
          .map(
            (q) => `
          <tr>
            <td class="fw-semibold">${escapeHTML(q.title)}</td>
            <td>${q.duration} mins</td>
            <td>${renderBadge(q.status)}</td>
          </tr>
        `
          )
          .join('');
      }
    }
  } catch (err) {
    console.error(err);
  }

  // Load Recent Attempts
  try {
    const resultRes = await api.get('/results');
    if (resultRes.success && resultRes.data.attempts) {
      const recent = resultRes.data.attempts.slice(0, 5);
      const tbody = document.getElementById('recent-attempts-table');
      if (recent.length === 0) {
        tbody.innerHTML = '<tr><td colspan="3" class="text-center text-muted py-3">No submissions recorded yet.</td></tr>';
      } else {
        tbody.innerHTML = recent
          .map(
            (att) => `
          <tr>
            <td>${escapeHTML(att.studentId ? att.studentId.name : 'Unknown')}</td>
            <td>${escapeHTML(att.quizId ? att.quizId.title : 'Deleted Quiz')}</td>
            <td class="fw-bold ${att.percentage >= 50 ? 'text-success' : 'text-danger'}">${att.obtainedMarks} / ${att.totalMarks} (${att.percentage}%)</td>
          </tr>
        `
          )
          .join('');
      }
    }
  } catch (err) {
    console.error(err);
  }
});
