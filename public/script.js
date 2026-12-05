const form = document.querySelector('form');
const isSignup = location.pathname.includes('signup');

form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));

    if (data.confirm && data.confirm !== data.password) return alert('Passwords do not match.');

    const res = await fetch(isSignup ? '/api/signup' : '/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    });
    const result = await res.json();

    if (!res.ok) return alert(result.message);

    alert(isSignup ? 'Account created! Please log in.' : '👑 Welcome, ' + result.name + '!');
    location.href = isSignup ? 'login.html' : 'main.html';
});