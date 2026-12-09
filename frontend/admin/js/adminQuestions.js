document.addEventListener('DOMContentLoaded', async () => {
  const selectQuiz = document.getElementById('select-quiz');
  const btnAdd = document.getElementById('btn-add-question');
  const container = document.getElementById('questions-container');
  const qForm = document.getElementById('question-form');
  const qError = document.getElementById('question-error');
  const qModalEl = document.getElementById('questionModal');
  const qModal = new bootstrap.Modal(qModalEl);

  let currentQuestions = [];

  // Logout
  document.getElementById('btn-logout').addEventListener('click', async () => {
    await api.post('/auth/logout');
    window.location.href = '/admin/login.html';
  });

  // Check URL search params for default quizId
  const urlParams = new URLSearchParams(window.location.search);
  const preselectedQuizId = urlParams.get('quizId');

  // Load all quizzes into select dropdown
  try {
    const res = await api.get('/quizzes');
    if (res.success && res.data.quizzes) {
      const quizzes = res.data.quizzes;
      selectQuiz.innerHTML =
        '<option value="">-- Choose a Quiz --</option>' +
        quizzes
          .map(
            (q) => `
          <option value="${q._id}" ${preselectedQuizId === q._id ? 'selected' : ''}>
            ${escapeHTML(q.title)} (${q.status.toUpperCase()})
          </option>
        `
          )
          .join('');

      if (preselectedQuizId) {
        selectQuiz.value = preselectedQuizId;
        loadQuestions(preselectedQuizId);
      }
    }
  } catch (err) {
    showToast('Failed to load quizzes', 'error');
  }

  selectQuiz.addEventListener('change', (e) => {
    const quizId = e.target.value;
    if (quizId) {
      loadQuestions(quizId);
    } else {
      btnAdd.disabled = true;
      container.innerHTML = '<div class="text-center py-5 text-muted"><h5>Please select a quiz above to view questions.</h5></div>';
    }
  });

  // Load Questions for selected Quiz
  async function loadQuestions(quizId) {
    btnAdd.disabled = false;
    container.innerHTML = '<div class="text-center py-5 text-muted">Loading question bank...</div>';

    try {
      const res = await api.get(`/questions/quiz/${quizId}`);
      if (res.success && res.data.questions) {
        currentQuestions = res.data.questions;
        if (currentQuestions.length === 0) {
          container.innerHTML = `
            <div class="card border-0 shadow-sm rounded-4 p-5 text-center">
              <h5 class="text-muted">No questions added to this quiz yet.</h5>
              <p class="small text-muted mb-3">Click "+ Add Question" to create your first multiple-choice question.</p>
            </div>
          `;
          return;
        }

        container.innerHTML = currentQuestions
          .map((q, idx) => {
            return `
            <div class="card border-0 shadow-sm rounded-4 p-4 mb-3">
              <div class="d-flex justify-content-between align-items-start mb-2">
                <h5 class="fw-bold m-0 text-dark">Q${idx + 1}. ${escapeHTML(q.questionText)}</h5>
                <div>
                  <span class="badge bg-primary me-2">${q.marks} Marks</span>
                  <button class="btn btn-sm btn-outline-primary me-1" onclick="openEditQuestionModal('${q._id}')">Edit</button>
                  <button class="btn btn-sm btn-outline-danger" onclick="deleteQuestion('${q._id}')">Delete</button>
                </div>
              </div>

              <div class="row g-2 mt-2">
                ${q.options
                  .map((opt, oIdx) => {
                    const isCorrect = opt.trim() === q.correctAnswer.trim();
                    const label = String.fromCharCode(65 + oIdx);
                    return `
                    <div class="col-md-6">
                      <div class="p-2 rounded border ${isCorrect ? 'border-success bg-success-subtle fw-bold' : 'bg-light'}">
                        ${label}. ${escapeHTML(opt)} ${isCorrect ? '✅ (Correct Answer)' : ''}
                      </div>
                    </div>
                  `;
                  })
                  .join('')}
              </div>
            </div>
          `;
          })
          .join('');
      }
    } catch (err) {
      container.innerHTML = `<div class="alert alert-danger">${escapeHTML(err.message)}</div>`;
    }
  }

  // Modal Handlers
  window.openCreateQuestionModal = () => {
    document.getElementById('question-id').value = '';
    document.getElementById('question-modal-title').textContent = 'Add Question';
    qForm.reset();
    qError.classList.add('d-none');
  };

  window.openEditQuestionModal = (id) => {
    const q = currentQuestions.find((item) => item._id === id);
    if (!q) return;

    document.getElementById('question-id').value = q._id;
    document.getElementById('question-modal-title').textContent = 'Edit Question';
    document.getElementById('q-text').value = q.questionText;
    document.getElementById('opt-a').value = q.options[0] || '';
    document.getElementById('opt-b').value = q.options[1] || '';
    document.getElementById('opt-c').value = q.options[2] || '';
    document.getElementById('opt-d').value = q.options[3] || '';
    document.getElementById('q-marks').value = q.marks || 1;

    // Set correct select dropdown based on index match
    const correctIdx = q.options.findIndex((opt) => opt.trim() === q.correctAnswer.trim());
    const choices = ['A', 'B', 'C', 'D'];
    document.getElementById('correct-select').value = correctIdx >= 0 ? choices[correctIdx] : '';

    qError.classList.add('d-none');
    qModal.show();
  };

  // Submit Question
  qForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    qError.classList.add('d-none');

    const quizId = selectQuiz.value;
    const id = document.getElementById('question-id').value;
    const questionText = document.getElementById('q-text').value.trim();
    const optA = document.getElementById('opt-a').value.trim();
    const optB = document.getElementById('opt-b').value.trim();
    const optC = document.getElementById('opt-c').value.trim();
    const optD = document.getElementById('opt-d').value.trim();
    const correctChoice = document.getElementById('correct-select').value;
    const marks = document.getElementById('q-marks').value;

    const options = [optA, optB, optC, optD];
    const mapChoiceToOpt = { A: optA, B: optB, C: optC, D: optD };
    const correctAnswer = mapChoiceToOpt[correctChoice];

    try {
      let res;
      if (id) {
        res = await api.put(`/questions/${id}`, {
          questionText,
          options,
          correctAnswer,
          marks,
        });
      } else {
        res = await api.post('/questions', {
          quizId,
          questionText,
          options,
          correctAnswer,
          marks,
        });
      }

      if (res.success) {
        showToast(`Question ${id ? 'updated' : 'added'} successfully!`);
        qModal.hide();
        loadQuestions(quizId);
      }
    } catch (err) {
      qError.textContent = err.message || 'Failed to save question';
      qError.classList.remove('d-none');
    }
  });

  window.deleteQuestion = async (id) => {
    if (confirm('Are you sure you want to delete this question?')) {
      try {
        const res = await api.delete(`/questions/${id}`);
        if (res.success) {
          showToast('Question deleted');
          loadQuestions(selectQuiz.value);
        }
      } catch (err) {
        showToast(err.message, 'error');
      }
    }
  };
});
