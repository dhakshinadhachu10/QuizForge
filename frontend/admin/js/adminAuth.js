document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('admin-login-form');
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

        const response = await api.post('/auth/admin/login', { email, password });
        if (response.success) {
          showToast('Admin login successful!');
          window.location.href = '/admin/dashboard.html';
        }
      } catch (err) {
        errorAlert.textContent = err.message || 'Invalid admin credentials.';
        errorAlert.classList.remove('d-none');
      } finally {
        btnLogin.disabled = false;
        btnLogin.textContent = 'Log In to Admin Portal';
      }
    });
  }
});
