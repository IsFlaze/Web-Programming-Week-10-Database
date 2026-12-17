# Latihan Database: MySQL dan MongoDB

Dua aplikasi CRUD pengguna sesuai latihan pada [materi PWeb](https://fajarbaskoro.blogspot.com/2018/04/pweb-mysql.html): aplikasi pertama memakai tabel relasional MySQL (`name`, `email`, `age`), dan aplikasi kedua memakai koleksi MongoDB dengan dokumen yang dapat memiliki properti tambahan.

## Prasyarat

- Node.js 20 atau lebih baru
- MySQL 8+ dan MongoDB 6+ yang berjalan lokal

Kedua aplikasi memiliki API dan antarmuka web sendiri. Jalankan `mysql -u root -p < mysql-app/schema.sql` untuk membuat database MySQL. Tabel `users` akan dibuat otomatis ketika aplikasi dimulai.

## Aplikasi MySQL

```sh
cd mysql-app
npm install
cp .env.example .env
npm start
```

Buka http://localhost:3001. Sesuaikan kredensial MySQL di `mysql-app/.env`.

## Aplikasi MongoDB

```sh
cd mongodb-app
npm install
cp .env.example .env
npm start
```

Buka http://localhost:3002. MongoDB harus tersedia di alamat `MONGODB_URI` dalam `mongodb-app/.env` (default `mongodb://127.0.0.1:27017`). Database dan koleksi dibuat saat aplikasi menyimpan data pertama.

## Fitur dan API

Keduanya menyediakan daftar, tambah, edit, dan hapus pengguna.

| Aksi | Endpoint |
| --- | --- |
| Daftar pengguna | `GET /api/users` |
| Tambah pengguna | `POST /api/users` dengan `{ "name": "Jane Doe", "email": "jane@example.com", "age": 20 }` |
| Edit pengguna | `PUT /api/users/:id` dengan data pengguna |
| Hapus pengguna | `DELETE /api/users/:id` |

Pada MySQL, `name`, `email`, dan `age` disimpan sebagai kolom bertipe tetap, dengan email unik. Pada MongoDB, dokumen menggunakan properti yang sama dan bisa memiliki properti tambahan, contohnya `{"name":"Jane Doe","email":"jane@example.com","age":20,"preferences":{"theme":"dark"}}`.
