document.addEventListener('DOMContentLoaded', async () => {
  const urlParams = new URLSearchParams(window.location.search);
  const attemptId = urlParams.get('attemptId');

  if (!attemptId) {
    window.location.href = '/student/dashboard.html';
    return;
  }

  // DOM Elements
  const headerTitle = document.getElementById('quiz-header-title');
  const headerMarks = document.getElementById('quiz-header-marks');
  const timerText = document.getElementById('timer-text');
  const timerDisplay = document.getElementById('timer-display');
  const qNumBadge = document.getElementById('question-number-badge');
  const qMarksBadge = document.getElementById('question-marks-badge');
  const qText = document.getElementById('question-text');
  const optionsContainer = document.getElementById('options-container');
  const paletteGrid = document.getElementById('palette-grid');
  const btnPrev = document.getElementById('btn-prev');
  const btnNext = document.getElementById('btn-next');
  const btnSubmitBottom = document.getElementById('btn-submit-bottom');
  const btnSubmitTop = document.getElementById('btn-submit-top');

  let questions = [];
  let currentIndex = 0;
  let remainingSeconds = 0;
  let timerInterval = null;
  let isSubmitting = false;

  // Selected Answers Store Map<questionId, selectedAnswerText>
  const selectedAnswers = new Map();

  // Load Attempt and Sanitized Questions
  try {
    const res = await api.get(`/attempts/${attemptId}`);
    if (!res.success || !res.data.attempt) {
      showToast('Attempt record not found', 'error');
      window.location.href = '/student/dashboard.html';
      return;
    }

    const attempt = res.data.attempt;
    if (attempt.status !== 'in-progress') {
      window.location.href = `/student/result.html?attemptId=${attemptId}`;
      return;
    }

    // Now call startQuiz or re-fetch questions via state
    const quizId = attempt.quizId._id || attempt.quizId;
    const startRes = await api.post(`/attempts/start/${quizId}`);

    if (startRes.success && startRes.data) {
      headerTitle.textContent = startRes.data.quiz.title;
      headerMarks.textContent = `Total Marks: ${startRes.data.quiz.totalMarks}`;
      questions = startRes.data.questions || [];
      remainingSeconds = startRes.data.remainingSeconds;

      // Populate pre-saved answers if any
      if (Array.isArray(startRes.data.savedAnswers)) {
        startRes.data.savedAnswers.forEach((ans) => {
          if (ans.selectedAnswer) {
            selectedAnswers.set(ans.questionId.toString(), ans.selectedAnswer);
          }
        });
      }

      startTimer();
      renderPalette();
      renderQuestion(0);
    }
  } catch (err) {
    showToast(err.message, 'error');
    setTimeout(() => {
      window.location.href = '/student/dashboard.html';
    }, 2000);
  }

  // Timer Handler
  function startTimer() {
    updateTimerUI();
    timerInterval = setInterval(() => {
      remainingSeconds--;
      if (remainingSeconds <= 0) {
        clearInterval(timerInterval);
        showToast('Time expired! Submitting your quiz automatically...', 'warning');
        submitQuiz(true);
      } else {
        updateTimerUI();
      }
    }, 1000);
  }

  function updateTimerUI() {
    const mins = Math.floor(remainingSeconds / 60);
    const secs = remainingSeconds % 60;
    timerText.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

    if (remainingSeconds < 60) {
      timerDisplay.classList.add('warning');
    }
  }

  // Render Question
  function renderQuestion(index) {
    if (index < 0 || index >= questions.length) return;
    currentIndex = index;

    const q = questions[currentIndex];
    qNumBadge.textContent = `Question ${currentIndex + 1} of ${questions.length}`;
    qMarksBadge.textContent = `Marks: ${q.marks}`;
    qText.textContent = q.questionText;

    const currentSelected = selectedAnswers.get(q.id.toString());

    // Render Options
    optionsContainer.innerHTML = q.options
      .map((opt, oIdx) => {
        const optionLetter = String.fromCharCode(65 + oIdx);
        const isChecked = currentSelected === opt;
        return `
        <div class="option-item ${isChecked ? 'selected' : ''}" onclick="selectOption('${q.id}', '${escapeHTML(opt)}')">
          <input type="radio" class="option-radio" name="opt-${q.id}" ${isChecked ? 'checked' : ''}>
          <div>
            <strong>${optionLetter}.</strong> ${escapeHTML(opt)}
          </div>
        </div>
      `;
      })
      .join('');

    // Update Navigation Buttons
    btnPrev.disabled = currentIndex === 0;

    if (currentIndex === questions.length - 1) {
      btnNext.classList.add('d-none');
      btnSubmitBottom.classList.remove('d-none');
    } else {
      btnNext.classList.remove('d-none');
      btnSubmitBottom.classList.add('d-none');
    }

    updatePaletteHighlighting();
  }

  // Option selection logic
  window.selectOption = (questionId, optionValue) => {
    selectedAnswers.set(questionId, optionValue);
    renderQuestion(currentIndex);
    renderPalette();
  };

  // Palette Grid Render
  function renderPalette() {
    paletteGrid.innerHTML = questions
      .map((q, idx) => {
        const isAnswered = selectedAnswers.has(q.id.toString()) && selectedAnswers.get(q.id.toString()) !== '';
        const isCurrent = idx === currentIndex;

        let statusClass = '';
        if (isAnswered) statusClass += ' answered';
        if (isCurrent) statusClass += ' current';

        return `
        <button class="palette-btn ${statusClass}" onclick="jumpToQuestion(${idx})">
          ${idx + 1}
        </button>
      `;
      })
      .join('');
  }

  function updatePaletteHighlighting() {
    document.querySelectorAll('.palette-btn').forEach((btn, idx) => {
      if (idx === currentIndex) {
        btn.classList.add('current');
      } else {
        btn.classList.remove('current');
      }
    });
  }

  window.jumpToQuestion = (idx) => {
    renderQuestion(idx);
  };

  btnPrev.addEventListener('click', () => {
    if (currentIndex > 0) renderQuestion(currentIndex - 1);
  });

  btnNext.addEventListener('click', () => {
    if (currentIndex < questions.length - 1) renderQuestion(currentIndex + 1);
  });

  // Submit Logic
  btnSubmitTop.addEventListener('click', () => confirmAndSubmit());
  btnSubmitBottom.addEventListener('click', () => confirmAndSubmit());

  function confirmAndSubmit() {
    const answeredCount = selectedAnswers.size;
    const totalCount = questions.length;
    const unansweredCount = totalCount - answeredCount;

    let confirmMsg = `Are you sure you want to submit your quiz?`;
    if (unansweredCount > 0) {
      confirmMsg += `\n\nWarning: You have ${unansweredCount} unanswered question(s).`;
    }

    if (confirm(confirmMsg)) {
      submitQuiz(false);
    }
  }

  async function submitQuiz(isAuto = false) {
    if (isSubmitting) return;
    isSubmitting = true;

    if (timerInterval) clearInterval(timerInterval);

    // Format answers array
    const formattedAnswers = questions.map((q) => ({
      questionId: q.id,
      selectedAnswer: selectedAnswers.get(q.id.toString()) || '',
    }));

    try {
      const res = await api.post(`/attempts/${attemptId}/submit`, {
        answers: formattedAnswers,
      });

      if (res.success) {
        showToast('Quiz submitted successfully!');
        window.location.href = `/student/result.html?attemptId=${attemptId}`;
      }
    } catch (err) {
      showToast(err.message, 'error');
      isSubmitting = false;
    }
  }
});
