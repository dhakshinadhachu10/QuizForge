document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('student-login-form');
  const errorAlert = document.getElementById('error-alert');
  const btnLogin = document.getElementById('btn-login');

  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      errorAlert.classList.add('d-none');

      const email = document.getElementById('email').value.trim();
      const password = document.getElementById('password').value;

      try {
        btnLogin.disabled = true;
        btnLogin.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Logging in...';

        const response = await api.post('/auth/student/login', { email, password });
        if (response.success && response.data.user) {
          showToast('Student login successful!');
          if (response.data.user.isFirstLogin) {
            window.location.href = '/student/change-password.html';
          } else {
            window.location.href = '/student/dashboard.html';
          }
        }
      } catch (err) {
        errorAlert.textContent = err.message || 'Invalid email or password.';
        errorAlert.classList.remove('d-none');
      } finally {
        btnLogin.disabled = false;
        btnLogin.textContent = 'Log In to Student Portal';
      }
    });
  }
});
