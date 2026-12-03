import { Router } from 'express';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../config/database.js';
import { requireAuth } from '../middleware/auth.js';
import {
  isValidPangkalpinangCoordinate,
  serializeJenisKendaraan,
  parseJenisKendaraan
} from '../utils/validation.js';

export const adminRoutes = Router();

adminRoutes.post('/login', async (req, res, next) => {
  try {
    const username = String(req.body.username || '').trim();
    const password = String(req.body.password || '');
    if (!username || !password) {
      return res.status(400).json({ message: 'Username dan password wajib diisi.' });
    }

    const [rows] = await pool.execute(
      'SELECT id, username, password_hash, nama_lengkap FROM admin WHERE username = ?',
      [username]
    );
    if (!rows.length || !(await bcrypt.compare(password, rows[0].password_hash))) {
      return res.status(401).json({ message: 'Username atau password salah.' });
    }

    const token = jwt.sign(
      { sub: rows[0].id, username: rows[0].username },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
    );
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const expires = new Date(Date.now() + 8 * 60 * 60 * 1000)
      .toISOString().slice(0, 19).replace('T', ' ');
    await pool.execute(
      `INSERT INTO sesi_login
       (pengguna_id, admin_id, token_hash, ip_address, user_agent, expires_at)
       VALUES (NULL, ?, ?, ?, ?, ?)`,
      [
        rows[0].id,
        tokenHash,
        req.ip || null,
        String(req.headers['user-agent'] || '').slice(0, 255),
        expires
      ]
    );
    return res.json({
      token,
      admin: {
        id: rows[0].id,
        username: rows[0].username,
        nama_lengkap: rows[0].nama_lengkap
      }
    });

  } catch (error) {
    next(error);
  }
});

adminRoutes.get('/bengkel', requireAuth, async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `SELECT b.id, b.nama, b.alamat, b.kecamatan_id, k.nama AS kecamatan,
              b.latitude, b.longitude, b.jenis_kendaraan, b.telepon, b.whatsapp,
              b.catatan, b.buka_24_jam, b.aktif
       FROM bengkel b
       JOIN kecamatan k ON k.id = b.kecamatan_id
       ORDER BY b.nama ASC`
    );
    return res.json({ data: rows });
  } catch (error) {
    return next(error);
  }
});

function validateBengkel(body) {
  const nama = String(body.nama || '').trim();
  const alamat = String(body.alamat || '').trim();
  const kecamatanId = Number(body.kecamatan_id);
  const latitude = Number(body.latitude);
  const longitude = Number(body.longitude);
  const jenisKendaraan = parseJenisKendaraan(body.jenis_kendaraan);

  if (!nama || !alamat || !Number.isInteger(kecamatanId) || kecamatanId <= 0) {
    return { error: 'Nama, alamat, dan kecamatan wajib diisi.' };
  }
  if (!isValidPangkalpinangCoordinate(latitude, longitude)) {
    return { error: 'Koordinat harus berada di sekitar Kota Pangkalpinang.' };
  }
  if (!jenisKendaraan.length) {
    return { error: 'Jenis kendaraan harus motor, mobil, atau motor dan mobil.' };
  }

  const jamOperasional = Array.isArray(body.jam_operasional) ? body.jam_operasional : [];

  return {
    value: {
      nama,
      alamat,
      kecamatan_id: kecamatanId,
      latitude,
      longitude,
      jenis_kendaraan: serializeJenisKendaraan(jenisKendaraan),
      telepon: body.telepon ? String(body.telepon).trim() : null,
      whatsapp: body.whatsapp ? String(body.whatsapp).replace(/^\+/, '').trim() : null,
      catatan: body.catatan ? String(body.catatan).trim() : null,
      buka_24_jam: body.buka_24_jam ? 1 : 0,
      aktif: body.aktif === false ? 0 : 1
    },
    jamOperasional
  };
}

async function replaceOperatingHours(connection, bengkelId, jamOperasional) {
  await connection.execute('DELETE FROM jam_operasional WHERE bengkel_id = ?', [bengkelId]);
  for (const jam of jamOperasional) {
    const hari = Number(jam.hari);
    if (!Number.isInteger(hari) || hari < 1 || hari > 7) continue;
    await connection.execute(
      `INSERT INTO jam_operasional (bengkel_id, hari, buka, tutup, libur)
       VALUES (?, ?, ?, ?, ?)`,
      [
        bengkelId,
        hari,
        jam.libur ? null : (jam.buka || null),
        jam.libur ? null : (jam.tutup || null),
        jam.libur ? 1 : 0
      ]
    );
  }
}

adminRoutes.post('/bengkel', requireAuth, async (req, res, next) => {
  const connection = await pool.getConnection();
  try {
    const checked = validateBengkel(req.body);
    if (checked.error) return res.status(400).json({ message: checked.error });

    await connection.beginTransaction();
    const value = checked.value;
    const [result] = await connection.execute(
      `INSERT INTO bengkel
       (nama, alamat, kecamatan_id, latitude, longitude, jenis_kendaraan,
        telepon, whatsapp, catatan, buka_24_jam, aktif)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        value.nama, value.alamat, value.kecamatan_id, value.latitude, value.longitude,
        value.jenis_kendaraan, value.telepon, value.whatsapp, value.catatan,
        value.buka_24_jam, value.aktif
      ]
    );
    await replaceOperatingHours(connection, result.insertId, checked.jamOperasional);
    await connection.commit();
    return res.status(201).json({ message: 'Bengkel berhasil ditambahkan.', id: result.insertId });
  } catch (error) {
    await connection.rollback();
    return next(error);
  } finally {
    connection.release();
  }
});

adminRoutes.put('/bengkel/:id', requireAuth, async (req, res, next) => {
  const connection = await pool.getConnection();
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: 'ID bengkel tidak valid.' });
    }
    const checked = validateBengkel(req.body);
    if (checked.error) return res.status(400).json({ message: checked.error });

    await connection.beginTransaction();
    const value = checked.value;
    const [result] = await connection.execute(
      `UPDATE bengkel SET nama = ?, alamat = ?, kecamatan_id = ?, latitude = ?,
       longitude = ?, jenis_kendaraan = ?, telepon = ?, whatsapp = ?, catatan = ?,
       buka_24_jam = ?, aktif = ? WHERE id = ?`,
      [
        value.nama, value.alamat, value.kecamatan_id, value.latitude, value.longitude,
        value.jenis_kendaraan, value.telepon, value.whatsapp, value.catatan,
        value.buka_24_jam, value.aktif, id
      ]
    );
    if (!result.affectedRows) {
      await connection.rollback();
      return res.status(404).json({ message: 'Bengkel tidak ditemukan.' });
    }
    await replaceOperatingHours(connection, id, checked.jamOperasional);
    await connection.commit();
    return res.json({ message: 'Bengkel berhasil diperbarui.' });
  } catch (error) {
    await connection.rollback();
    return next(error);
  } finally {
    connection.release();
  }
});

adminRoutes.delete('/bengkel/:id', requireAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: 'ID bengkel tidak valid.' });
    }
    const [result] = await pool.execute(
      'UPDATE bengkel SET aktif = 0 WHERE id = ?',
      [id]
    );
    if (!result.affectedRows) {
      return res.status(404).json({ message: 'Bengkel tidak ditemukan.' });
    }
    return res.json({ message: 'Bengkel berhasil dinonaktifkan.' });
  } catch (error) {
    next(error);
  }
});
