# Panduan Pengisian Data Bengkel

Gunakan data ini hanya setelah diverifikasi melalui survei langsung atau sumber peta yang dapat diperiksa.

## Mengumpulkan data

1. Pastikan nama bengkel sesuai papan atau identitas usaha.
2. Catat alamat lengkap, kecamatan, jenis kendaraan, dan nomor kontak.
3. Catat jam operasional untuk setiap hari. Tandai libur bila bengkel tutup.
4. Jangan menambahkan data bengkel fiktif atau dugaan sebagai fakta.
5. Pertahankan teks `[Contoh]` pada nama data contoh sampai data tersebut diganti atau diverifikasi dan disetujui.

## Mengambil koordinat

### Google Maps

1. Buka lokasi bengkel di Google Maps.
2. Klik atau tahan titik lokasi yang tepat di gerbang/pintu bengkel.
3. Salin pasangan koordinat dari panel lokasi.
4. Gunakan format desimal, misalnya latitude `-2.1265000` dan longitude `106.1105000`.

### OpenStreetMap

1. Buka lokasi di OpenStreetMap.
2. Klik kanan titik lokasi dan pilih fitur untuk menampilkan koordinat.
3. Gunakan angka latitude dan longitude dalam format desimal.

## Aturan koordinat aplikasi

Koordinat baru harus berada di sekitar Kota Pangkalpinang:

- Latitude sekitar `-2.30` sampai `-1.95`
- Longitude sekitar `106.00` sampai `106.25`

## Data yang perlu disurvei

- Jam operasional 7 hari pada tabel `jam_operasional`
- Apakah bengkel benar-benar `buka_24_jam`
- WhatsApp internasional tanpa tanda `+`, misalnya `6281234567890`
- Status aktif/nonaktif

Jangan menjalankan perubahan struktur database secara langsung dari dump sebelum migrasi SQL terpisah ditinjau.
