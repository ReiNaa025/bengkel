# Cari Bengkel Pangkalpinang

Aplikasi pencari bengkel motor dan mobil untuk Kota Pangkalpinang menggunakan React, Tailwind, Leaflet, Express.js, dan MySQL.

## Struktur

```text
frontend/  # React/Vite pada terminal 5173
backend/   # Express API pada terminal 4000
```

Database sumber: `cari_bengkel_pangkalpinang.sql`.

## Import database

1. Jalankan MySQL/MariaDB Laragon.
2. Buat database `cari_bengkel_pangkalpinang` bila belum ada.
3. Import SQL melalui phpMyAdmin atau terminal Laragon.

Contoh import melalui `mysql` bila executable tersedia:

```powershell
mysql -u root -p cari_bengkel_pangkalpinang < cari_bengkel_pangkalpinang.sql
```

## Konfigurasi backend

```powershell
cd backend
Copy-Item .env.example .env
npm install
npm run seed:admin
npm start
```

Isi `.env` tanpa menyimpan password atau rahasia ke repository.

## Konfigurasi frontend

```powershell
cd frontend
Copy-Item .env.example .env
npm install
npm run dev
```

Buka `http://localhost:5173`.

## Jalankan terpisah

Terminal 1:

```powershell
cd D:\laragon\www\bengkel\backend
npm start
```

Terminal 2:

```powershell
cd D:\laragon\www\bengkel\frontend
npm run dev
```

API tersedia di `http://localhost:4000/api`.

## Akun admin

Admin di-seed dari `ADMIN_USERNAME` dan `ADMIN_PASSWORD` pada `.env` backend:

```powershell
npm run seed:admin
```

Password di-hash bcrypt dan tidak disimpan sebagai teks polos.

## Login pengguna

Pengguna wajib mendaftar atau login sebelum membuka halaman pencarian. Registrasi membuat akun pada tabel `pengguna`. Token login disimpan sebagai SHA-256 pada tabel `sesi_login`, sedangkan percobaan login dicatat pada `log_login`.

## Catatan data

Data bengkel tersedia hanya sebagai contoh. Jangan mengarang atau menambah data bengkel fiktif. Lihat [DATA_GUIDE.md](DATA_GUIDE.md) untuk pengisian data asli.
