// ============================================
// LOGIN - Production Ready
// ============================================

async function login(event) {
    event.preventDefault();
    
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value.trim();

    if (!email || !password) {
        showToast('Please enter both email and password', 'warning');
        return;
    }

    const submitBtn = event.target.querySelector('.btn');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = '⏳ Logging in...';
    submitBtn.disabled = true;

    try {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (!response.ok) {
            showToast(data.message || 'Login failed', 'error');
            submitBtn.textContent = originalText;
            submitBtn.disabled = false;
            return;
        }

        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user || { email }));

        showToast('✅ Login successful!', 'success');

        setTimeout(() => {
            window.location.href = 'dashboard.html';
        }, 600);

    } catch (error) {
        console.error('Login error:', error);
        showToast('Network error. Please check your connection.', 'error');
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
    }
}