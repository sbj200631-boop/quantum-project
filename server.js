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
    const { email, password } = req.body;
    const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [email.toLowerCase()]);

    if (rows[0] && await bcrypt.compare(password, rows[0].password_hash)) {
        res.json({ name: rows[0].full_name });
    } else {
        res.status(401).json({ message: 'Incorrect email or password.' });
    }
});

app.listen(3000, () => console.log('Running at http://localhost:3000'));