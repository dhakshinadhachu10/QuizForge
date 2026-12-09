document.addEventListener('DOMContentLoaded', async () => {
  const welcomeName = document.getElementById('student-welcome-name');
  const userName = document.getElementById('student-user-name');
  const gridAvailable = document.getElementById('available-quizzes-grid');
  const gridCompleted = document.getElementById('completed-quizzes-grid');
  const countAvailable = document.getElementById('count-available');
  const countCompleted = document.getElementById('count-completed');

  // Verify auth user profile
  try {
    const userRes = await api.get('/auth/me');
    if (userRes.success && userRes.data.user) {
      const u = userRes.data.user;
      if (u.role !== 'student') {
        window.location.href = '/admin/dashboard.html';
        return;
      }
      if (u.isFirstLogin) {
        window.location.href = '/student/change-password.html';
        return;
      }
      welcomeName.textContent = u.name;
      userName.textContent = u.name;
    }
  } catch (err) {
    window.location.href = '/student/login.html';
    return;
  }

  // Logout listener
  document.getElementById('btn-logout').addEventListener('click', async () => {
    await api.post('/auth/logout');
    window.location.href = '/student/login.html';
  });

  // Load Assigned Quizzes
  try {
    const res = await api.get('/attempts/assigned');
    if (res.success && res.data) {
      const available = res.data.availableQuizzes || [];
      const completed = res.data.completedQuizzes || [];

      countAvailable.textContent = available.length;
      countCompleted.textContent = completed.length;

      // Render Available Quizzes Grid
      if (available.length === 0) {
        gridAvailable.innerHTML = `
          <div class="col-12">
            <div class="p-4 rounded-4 bg-white border text-center text-muted">
              No new quizzes assigned at this time. Check back later!
            </div>
          </div>
        `;
      } else {
        gridAvailable.innerHTML = available
          .map((q) => {
            const isResume = q.attemptStatus === 'in-progress';
            return `
            <div class="col-md-6 col-lg-4">
              <div class="stat-card h-100 d-flex flex-column justify-content-between">
                <div>
                  <div class="d-flex justify-content-between align-items-start mb-2">
                    <h5 class="fw-bold text-dark m-0">${escapeHTML(q.title)}</h5>
                    <span class="badge bg-indigo-100 text-indigo-700 border">${q.questionCount} Questions</span>
                  </div>
                  <p class="small text-muted mb-3">${escapeHTML(q.description || 'No description provided.')}</p>
                  
                  <div class="d-flex gap-3 small fw-semibold text-secondary mb-3">
                    <span>⏱️ ${q.duration} Mins</span>
                    <span>⭐ ${q.totalMarks} Total Marks</span>
                  </div>
                </div>

                <button class="btn ${isResume ? 'btn-warning' : 'btn-primary-custom'} w-100 mt-2" onclick="startQuiz('${q.id}')">
                  ${isResume ? '▶ Resume Quiz' : '🚀 Start Quiz'}
                </button>
              </div>
            </div>
          `;
          })
          .join('');
      }

      // Render Completed Quizzes Grid
      if (completed.length === 0) {
        gridCompleted.innerHTML = `
          <div class="col-12">
            <div class="p-4 rounded-4 bg-white border text-center text-muted">
              You have not completed any quizzes yet.
            </div>
          </div>
        `;
      } else {
        gridCompleted.innerHTML = completed
          .map((q) => {
            const isPass = q.percentage >= 50;
            return `
            <div class="col-md-6 col-lg-4">
              <div class="stat-card h-100 d-flex flex-column justify-content-between border-top border-4 ${
                isPass ? 'border-top-success' : 'border-top-danger'
              }">
                <div>
                  <h5 class="fw-bold text-dark mb-1">${escapeHTML(q.title)}</h5>
                  <p class="small text-muted mb-2">Submitted: ${formatDate(q.submittedAt)}</p>

                  <div class="p-3 bg-light rounded-3 my-3">
                    <div class="d-flex justify-content-between align-items-center">
                      <span class="small text-muted">Obtained Marks:</span>
                      <span class="fw-bold fs-6">${q.obtainedMarks} / ${q.totalMarks}</span>
                    </div>
                    <div class="d-flex justify-content-between align-items-center mt-1">
                      <span class="small text-muted">Percentage:</span>
                      <span class="fw-bold ${isPass ? 'text-success' : 'text-danger'}">${q.percentage}%</span>
                    </div>
                  </div>
                </div>

                <a href="/student/result.html?attemptId=${q.attemptId}" class="btn btn-outline-primary w-100">
                  📊 View Score Result
                </a>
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

  // Global Start Quiz trigger
  window.startQuiz = async (quizId) => {
    try {
      const res = await api.post(`/attempts/start/${quizId}`);
      if (res.success && res.data.attemptId) {
        window.location.href = `/student/quiz.html?attemptId=${res.data.attemptId}`;
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  };
});
