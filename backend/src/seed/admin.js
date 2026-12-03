import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { pool } from '../config/database.js';

async function seedAdmin() {
  const username = String(process.env.ADMIN_USERNAME || '').trim();
  const password = String(process.env.ADMIN_PASSWORD || '');
  const fullName = String(process.env.ADMIN_FULL_NAME || 'Administrator').trim();

  if (!username || !password) {
    throw new Error('ADMIN_USERNAME dan ADMIN_PASSWORD wajib diisi di .env.');
  }
  if (password.length < 8) {
    throw new Error('ADMIN_PASSWORD minimal 8 karakter.');
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await pool.execute(
    `INSERT INTO admin (username, password_hash, nama_lengkap)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash), nama_lengkap = VALUES(nama_lengkap)`,
    [username, passwordHash, fullName]
  );
  console.log(`Akun admin "${username}" berhasil disiapkan.`);
  await pool.end();
}

seedAdmin().catch((error) => {
  console.error(error.message);
  pool.end().finally(() => process.exit(1));
});
