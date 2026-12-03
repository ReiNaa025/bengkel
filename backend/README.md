# Backend — Pencari Bengkel Pangkalpinang

## Persyaratan

- Node.js
- MySQL 8.4 atau kompatibel
- Database `cari_bengkel_pangkalpinang` telah diimpor

## Konfigurasi

Salin `.env.example` menjadi `.env`, lalu isi koneksi database dan rahasia JWT:

```powershell
Copy-Item .env.example .env
```

Jangan gunakan atau commit password atau rahasia produksi dari `.env`.

## Instalasi dan menjalankan

```powershell
npm install
npm run seed:admin
npm start
```

API berjalan secara terpisah dari front-end pada `http://localhost:4000`.

## Endpoint utama

- `GET /api/health`
- `GET /api/kecamatan`
- `GET /api/bengkel?q=&kecamatan=&jenis=&buka_sekarang=&lat=&lng=&sort=&page=&limit=`
- `GET /api/bengkel/:id`
- `POST /api/admin/login`
- `POST /api/admin/bengkel`
- `PUT /api/admin/bengkel/:id`
- `DELETE /api/admin/bengkel/:id`
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/auth/logout`

Endpoint admin membutuhkan header `Authorization: Bearer <token>`.

## Catatan data

- Data bengkel publik dibatasi `aktif = 1`.
- `buka_24_jam = 1` selalu dianggap buka.
- Status jam normal dihitung menggunakan WIB Asia/Jakarta dan mendukung jam tutup melewati tengah malam.
- Operasi hapus pada API admin memakai nonaktifkan (`aktif = 0`) agar data tidak hilang.
