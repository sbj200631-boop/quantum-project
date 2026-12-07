const form = document.querySelector('.login-container form, .signup-container form');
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
    location.href = isSignup ? 'login.html' : 'index.html';
});

// booking section
const SLOTS = ['09:00 AM', '10:00 AM', '11:00 AM', '01:00 PM', '02:00 PM', '04:00 PM'];

const barberEl = document.getElementById('barber');
const dateEl = document.getElementById('date');
const slotsEl = document.getElementById('slots');
const formEl = document.getElementById('book-form');
const nameEl = document.getElementById('customer-name');
const msgEl = document.getElementById('status-msg');

if (barberEl && dateEl && slotsEl && formEl) {
    let chosenSlot = '';

    // Pre-fill barber from URL if present (?barber=Michael)
    const params = new URLSearchParams(location.search);
    if (params.get('barber')) barberEl.value = params.get('barber');

    // Default to today
    dateEl.value = new Date().toISOString().split('T')[0];

    async function showSlots() {
        chosenSlot = '';
        msgEl.textContent = '';
        slotsEl.innerHTML = '';

        if (!dateEl.value) {
            msgEl.textContent = 'Select a date first.';
            return;
        }

        const res = await fetch(
            `/api/appointments?date=${encodeURIComponent(dateEl.value)}&barber=${encodeURIComponent(barberEl.value)}`
        );
        const bookedRows = await res.json();
        const bookedSet = new Set(bookedRows.map((r) => r.time_slot));

        SLOTS.forEach((slot) => {
            const isBooked = bookedSet.has(slot);
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = isBooked ? 'slot booked' : 'slot available';
            btn.textContent = `${slot} - ${isBooked ? 'Booked' : 'Available'}`;
            btn.disabled = isBooked;

            btn.addEventListener('click', () => {
                chosenSlot = slot;
                document.querySelectorAll('.slot').forEach((b) => b.classList.remove('picked'));
                btn.classList.add('picked');
            });

            slotsEl.appendChild(btn);
        });
    }

    barberEl.addEventListener('change', showSlots);
    dateEl.addEventListener('change', showSlots);

    formEl.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!chosenSlot) {
            msgEl.textContent = 'Select an available slot first.';
            return;
        }
        if (!dateEl.value) {
            msgEl.textContent = 'Select a date first.';
            return;
        }

        const res = await fetch('/api/appointments', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                barber_name: barberEl.value,
                customer_name: nameEl.value.trim(),
                appointment_date: dateEl.value,
                time_slot: chosenSlot
            })
        });
        const data = await res.json();

        msgEl.textContent = data.message;
        if (res.ok) {
            nameEl.value = '';
            showSlots();
        }
    });

    showSlots();
}