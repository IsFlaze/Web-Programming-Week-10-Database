require('dotenv').config();
const express = require('express');
const { MongoClient, ObjectId } = require('mongodb');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const client = new MongoClient(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017');
let users;

function validateUser(body) {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const age = Number(body.age);
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !Number.isInteger(age) || age < 0 || age > 150) {
    return { error: 'Nama, email yang valid, dan umur bilangan bulat 0–150 wajib diisi.' };
  }
  const { name: _name, email: _email, age: _age, _id: _id, ...extra } = body;
  return { user: { ...extra, name, email, age } };
}

function parseId(value) {
  return ObjectId.isValid(value) && String(new ObjectId(value)) === value ? new ObjectId(value) : null;
}

app.get('/api/users', async (_req, res, next) => {
  try {
    const rows = await users.find().sort({ _id: -1 }).toArray();
    res.json(rows.map(({ _id, ...user }) => ({ id: _id.toString(), ...user })));
  } catch (error) { next(error); }
});

app.post('/api/users', async (req, res, next) => {
  const result = validateUser(req.body);
  if (result.error) return res.status(400).json({ error: result.error });
  try {
    const created = await users.insertOne(result.user);
    res.status(201).json({ id: created.insertedId.toString(), ...result.user });
  } catch (error) { next(error); }
});

app.put('/api/users/:id', async (req, res, next) => {
  const id = parseId(req.params.id);
  const result = validateUser(req.body);
  if (!id) return res.status(400).json({ error: 'ID pengguna tidak valid.' });
  if (result.error) return res.status(400).json({ error: result.error });
  try {
    const updated = await users.updateOne({ _id: id }, { $set: result.user });
    if (!updated.matchedCount) return res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
    res.json({ id: id.toString(), ...result.user });
  } catch (error) { next(error); }
});

app.delete('/api/users/:id', async (req, res, next) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'ID pengguna tidak valid.' });
  try {
    const deleted = await users.deleteOne({ _id: id });
    if (!deleted.deletedCount) return res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
    res.status(204).end();
  } catch (error) { next(error); }
});

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ error: 'Terjadi kesalahan pada server atau koneksi database.' });
});

async function start() {
  await client.connect();
  const database = client.db(process.env.MONGODB_DATABASE || 'users_db');
  users = database.collection('users');
  await users.createIndex({ email: 1 }, { unique: true });
  const port = Number(process.env.PORT || 3002);
  app.listen(port, () => console.log(`Aplikasi MongoDB berjalan di http://localhost:${port}`));
}

start().catch(async (error) => { console.error('Gagal menghubungkan ke MongoDB:', error.message); await client.close(); process.exit(1); });
