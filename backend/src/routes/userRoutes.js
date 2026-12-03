import crypto from 'crypto';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../config/database.js';

export const userRoutes = Router();

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function expiresAt(hours = 8) {
  const date = new Date(Date.now() + hours * 60 * 60 * 1000);
  return date.toISOString().slice(0, 19).replace('T', ' ');
}

async function logAttempt(connection, identitas, berhasil, req) {
  await connection.execute(
    `INSERT INTO log_login (identitas, tipe, berhasil, ip_address)
     VALUES (?, 'pengguna', ?, ?)`,
    [identitas, berhasil ? 1 : 0, req.ip || null]
  );
}

userRoutes.post('/register', async (req, res, next) => {
  const connection = await pool.getConnection();
  try {
    const namaLengkap = String(req.body.nama_lengkap || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const username = String(req.body.username || '').trim();
    const password = String(req.body.password || '');
    const noHp = req.body.no_hp ? String(req.body.no_hp).trim() : null;

    if (!namaLengkap || !email || !username || !password) {
      return res.status(400).json({ message: 'Nama lengkap, email, username, dan password wajib diisi.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ message: 'Format email tidak valid.' });
    }
    if (password.length < 8) {
      return res.status(400).json({ message: 'Password minimal 8 karakter.' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    await connection.beginTransaction();
    const [result] = await connection.execute(
      `INSERT INTO pengguna
       (nama_lengkap, email, username, password_hash, no_hp, aktif)
       VALUES (?, ?, ?, ?, ?, 1)`,
      [namaLengkap, email, username, passwordHash, noHp]
    );
    await connection.commit();

    return res.status(201).json({
      message: 'Akun berhasil dibuat.',
      pengguna: { id: result.insertId, nama_lengkap: namaLengkap, email, username }
    });
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Email atau username sudah digunakan.' });
    }
    return next(error);
  } finally {
    connection.release();
  }
});

userRoutes.post('/login', async (req, res, next) => {
  const connection = await pool.getConnection();
  try {
    const identitas = String(req.body.identitas || '').trim();
    const password = String(req.body.password || '');
    if (!identitas || !password) {
      return res.status(400).json({ message: 'Identitas dan password wajib diisi.' });
    }

    const [recentFailed] = await connection.execute(
      `SELECT COUNT(*) AS gagal
       FROM log_login
       WHERE identitas = ? AND tipe = 'pengguna' AND berhasil = 0
         AND created_at >= DATE_SUB(NOW(), INTERVAL 15 MINUTE)`,
      [identitas]
    );
    if (recentFailed[0].gagal >= 5) {
      await logAttempt(connection, identitas, false, req);
      return res.status(429).json({ message: 'Terlalu banyak percobaan. Coba lagi setelah 15 menit.' });
    }

    const [rows] = await connection.execute(
      `SELECT id, nama_lengkap, email, username, password_hash
       FROM pengguna
       WHERE aktif = 1 AND (username = ? OR email = ?)`,
      [identitas, identitas.toLowerCase()]
    );

    if (!rows.length || !(await bcrypt.compare(password, rows[0].password_hash))) {
      await logAttempt(connection, identitas, false, req);
      return res.status(401).json({ message: 'Identitas atau password salah.' });
    }

    const token = jwt.sign(
      { sub: rows[0].id, role: 'pengguna', username: rows[0].username },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
    );

    await connection.beginTransaction();
    await connection.execute(
      'UPDATE pengguna SET last_login = NOW() WHERE id = ?',
      [rows[0].id]
    );
    await connection.execute(
      `INSERT INTO sesi_login
       (pengguna_id, admin_id, token_hash, ip_address, user_agent, expires_at)
       VALUES (?, NULL, ?, ?, ?, ?)`,
      [
        rows[0].id,
        hashToken(token),
        req.ip || null,
        String(req.headers['user-agent'] || '').slice(0, 255),
        expiresAt()
      ]
    );
    await logAttempt(connection, identitas, true, req);
    await connection.commit();

    return res.json({
      token,
      pengguna: {
        id: rows[0].id,
        nama_lengkap: rows[0].nama_lengkap,
        email: rows[0].email,
        username: rows[0].username
      }
    });
  } catch (error) {
    await connection.rollback();
    return next(error);
  } finally {
    connection.release();
  }
});

async function requireUserSession(req, res, next) {
  const authorization = req.headers.authorization || '';
  const [type, token] = authorization.split(' ');
  if (type !== 'Bearer' || !token) {
    return res.status(401).json({ message: 'Silakan login terlebih dahulu.' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const [rows] = await pool.execute(
      `SELECT p.id, p.nama_lengkap, p.email, p.username
       FROM sesi_login s
       JOIN pengguna p ON p.id = s.pengguna_id
       WHERE s.token_hash = ? AND s.pengguna_id = ? AND s.revoked_at IS NULL
         AND s.expires_at > NOW() AND p.aktif = 1`,
      [hashToken(token), payload.sub]
    );
    if (!rows.length) {
      return res.status(401).json({ message: 'Sesi login telah berakhir.' });
    }
    req.pengguna = rows[0];
    req.token = token;
    return next();
  } catch {
    return res.status(401).json({ message: 'Sesi login tidak valid atau sudah kedaluwarsa.' });
  }
}

userRoutes.get('/me', requireUserSession, (req, res) => {
  res.json({ pengguna: req.pengguna });
});

userRoutes.post('/logout', requireUserSession, async (req, res, next) => {
  try {
    await pool.execute(
      'UPDATE sesi_login SET revoked_at = NOW() WHERE token_hash = ?',
      [hashToken(req.token)]
    );
    res.json({ message: 'Berhasil keluar.' });
  } catch (error) {
    next(error);
  }
});
