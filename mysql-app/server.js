require('dotenv').config();
const express = require('express');
const mysql = require('mysql2/promise');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const pool = mysql.createPool({
  host: process.env.MYSQL_HOST || '127.0.0.1',
  port: Number(process.env.MYSQL_PORT || 3306),
  user: process.env.MYSQL_USER || 'root',
  password: process.env.MYSQL_PASSWORD || '',
  database: process.env.MYSQL_DATABASE || 'users_db',
  waitForConnections: true,
  connectionLimit: 10,
});

function validateUser(body) {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const age = Number(body.age);
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !Number.isInteger(age) || age < 0 || age > 150) {
    return { error: 'Nama, email yang valid, dan umur bilangan bulat 0–150 wajib diisi.' };
  }
  return { user: { name, email, age } };
}

app.get('/api/users', async (_req, res, next) => {
  try {
    const [rows] = await pool.execute('SELECT id, name, email, age FROM users ORDER BY id DESC');
    res.json(rows);
  } catch (error) { next(error); }
});

app.post('/api/users', async (req, res, next) => {
  const result = validateUser(req.body);
  if (result.error) return res.status(400).json({ error: result.error });
  try {
    const [created] = await pool.execute('INSERT INTO users (name, email, age) VALUES (?, ?, ?)', [result.user.name, result.user.email, result.user.age]);
    res.status(201).json({ id: created.insertId, ...result.user });
  } catch (error) { next(error); }
});

app.put('/api/users/:id', async (req, res, next) => {
  const id = Number(req.params.id);
  const result = validateUser(req.body);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'ID pengguna tidak valid.' });
  if (result.error) return res.status(400).json({ error: result.error });
  try {
    const [updated] = await pool.execute('UPDATE users SET name = ?, email = ?, age = ? WHERE id = ?', [result.user.name, result.user.email, result.user.age, id]);
    if (!updated.affectedRows) return res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
    res.json({ id, ...result.user });
  } catch (error) { next(error); }
});

app.delete('/api/users/:id', async (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'ID pengguna tidak valid.' });
  try {
    const [deleted] = await pool.execute('DELETE FROM users WHERE id = ?', [id]);
    if (!deleted.affectedRows) return res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
    res.status(204).end();
  } catch (error) { next(error); }
});

app.use((error, _req, res, _next) => {
  if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Email sudah digunakan.' });
  console.error(error);
  res.status(500).json({ error: 'Terjadi kesalahan pada server atau koneksi database.' });
});

async function start() {
  await pool.execute(`CREATE TABLE IF NOT EXISTS users (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(254) NOT NULL UNIQUE,
    age TINYINT UNSIGNED NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`);
  const port = Number(process.env.PORT || 3001);
  app.listen(port, () => console.log(`Aplikasi MySQL berjalan di http://localhost:${port}`));
}

start().catch((error) => { console.error('Gagal menghubungkan ke MySQL:', error.message); process.exit(1); });
