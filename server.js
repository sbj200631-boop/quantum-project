require('dotenv').config({ path: 'development.env' });
const express = require('express');
const bcrypt = require('bcryptjs');
const { Pool } = require('pg');

const app = express();
const pool = new Pool(); // reads PGUSER, PGHOST, PGDATABASE, PGPASSWORD, PGPORT from development.env

app.use(express.json(), express.static('public'));

app.post('/api/signup', async (req, res) => {
    const { name, email, phone, password } = req.body;
    try {
        await pool.query(
            'INSERT INTO users (full_name, email, phone, password_hash) VALUES ($1, $2, $3, $4)',
            [name, email.toLowerCase(), phone, await bcrypt.hash(password, 10)]
        );
        res.json({ message: 'Account created.' });
    } catch (err) {
        res.status(400).json({ message: err.code === '23505' ? 'Email already exists.' : 'Signup failed.' });
    }
});

app.post('/api/login', async (req, res) => {
    const { email, password } = req.body ?? {};

    if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
        return res.status(400).json({ message: 'Email and password are required.' });
    }

    const { rows } = await pool.query(
        'SELECT * FROM users WHERE email = $1',
        [email.trim().toLowerCase()]
    );

    if (rows[0] && await bcrypt.compare(password, rows[0].password_hash)) {
        res.json({ name: rows[0].full_name });
    } else {
        res.status(401).json({ message: 'Incorrect email or password.' });
    }
});

// booking section
// Get booked slots for a date (optional ?barber=Samuel)
app.get('/api/appointments', async (req, res) => {
    const { date, barber } = req.query;

    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return res.status(400).json({ message: 'A valid appointment date is required.' });
    }

    const parsedDate = new Date(`${date}T00:00:00.000Z`);
    if (Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date) {
        return res.status(400).json({ message: 'A valid appointment date is required.' });
    }

    const params = [date];
    let sql = 'SELECT barber_name, time_slot FROM appointments WHERE appointment_date = $1';

    if (barber) {
        params.push(barber);
        sql += ' AND barber_name = $2';
    }

    const { rows } = await pool.query(sql, params);
    res.json(rows);
});

// Book a slot
app.post('/api/appointments', async (req, res) => {
    const { barber_name, customer_name, appointment_date, time_slot } = req.body;

    try {
        await pool.query(
            `INSERT INTO appointments (barber_name, customer_name, appointment_date, time_slot)
             VALUES ($1, $2, $3, $4)`,
            [barber_name, customer_name, appointment_date, time_slot]
        );
        res.status(201).json({ message: 'Booked!' });
    } catch (err) {
        if (err.code === '23505') {
            return res.status(409).json({ message: 'That slot is already booked.' });
        }
        res.status(500).json({ message: 'Error saving booking.' });
    }
});



app.listen(3000, () => console.log('Running at http://localhost:3000'));