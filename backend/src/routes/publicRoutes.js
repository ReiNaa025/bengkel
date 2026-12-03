import { Router } from 'express';
import { pool } from '../config/database.js';
import { haversineKm } from '../utils/haversine.js';
import { isOpenNow } from '../utils/openNow.js';

export const publicRoutes = Router();

publicRoutes.get('/kecamatan', async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      'SELECT id, nama FROM kecamatan ORDER BY nama ASC'
    );
    res.json({ data: rows });
  } catch (error) {
    next(error);
  }
});

publicRoutes.get('/bengkel', async (req, res, next) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 12));
    const offset = (page - 1) * limit;
    const where = ['b.aktif = 1'];
    const params = [];

    if (req.query.q) {
      where.push('(b.nama LIKE ? OR b.alamat LIKE ?)');
      const keyword = `%${req.query.q.trim()}%`;
      params.push(keyword, keyword);
    }

    if (req.query.kecamatan) {
      if (/^\d+$/.test(req.query.kecamatan)) {
        where.push('b.kecamatan_id = ?');
        params.push(Number(req.query.kecamatan));
      } else {
        where.push('(k.nama LIKE ?)');
        params.push(`%${req.query.kecamatan}%`);
      }
    }

    if (req.query.jenis) {
      const jenis = String(req.query.jenis).split(',').filter((item) => item === 'motor' || item === 'mobil');
      if (jenis.length) {
        const clauses = jenis.map(() => 'FIND_IN_SET(?, b.jenis_kendaraan) > 0');
        where.push(`(${clauses.join(' OR ')})`);
        params.push(...jenis);
      }
    }

    const sql = `
      SELECT b.id, b.nama, b.alamat, b.kecamatan_id, k.nama AS kecamatan,
             b.latitude, b.longitude, b.jenis_kendaraan, b.telepon, b.whatsapp,
             b.catatan, b.buka_24_jam
      FROM bengkel b
      JOIN kecamatan k ON k.id = b.kecamatan_id
      WHERE ${where.join(' AND ')}
      GROUP BY b.id
    `;

    const [rows] = await pool.execute(sql, params);
    const ids = rows.map((row) => row.id);
    let jadwal = [];

    if (ids.length) {
      const placeholders = ids.map(() => '?').join(',');
      const [jadwalRows] = await pool.execute(
        `SELECT bengkel_id, hari, buka, tutup, libur
         FROM jam_operasional
         WHERE bengkel_id IN (${placeholders})`,
        ids
      );
      jadwal = jadwalRows;
    }

    let data = rows.map((row) => ({
      ...row,
      buka_sekarang: isOpenNow(row, jadwal.filter((item) => item.bengkel_id === row.id))
    }));

    if (req.query.buka_sekarang === '1' || req.query.buka_sekarang === 'true') {
      data = data.filter((row) => row.buka_sekarang);
    }

    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const hasCoordinates = Number.isFinite(lat) && Number.isFinite(lng);
    if (hasCoordinates) {
      data = data.map((row) => ({
        ...row,
        jarak_km: haversineKm(lat, lng, Number(row.latitude), Number(row.longitude))
      }));
      if (req.query.sort === 'terdekat') {
        data.sort((a, b) => a.jarak_km - b.jarak_km);
      }
    } else if (req.query.sort === 'terdekat') {
      data.sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
    }

    const total = data.length;
    const paged = data.slice(offset, offset + limit);
    res.json({
      data: paged,
      pagination: {
        page,
        limit,
        total,
        total_pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    next(error);
  }
});

publicRoutes.get('/bengkel/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: 'ID bengkel tidak valid.' });
    }

    const [bengkelRows] = await pool.execute(
      `SELECT b.*, k.nama AS kecamatan
       FROM bengkel b
       JOIN kecamatan k ON k.id = b.kecamatan_id
       WHERE b.id = ? AND b.aktif = 1`,
      [id]
    );
    if (!bengkelRows.length) {
      return res.status(404).json({ message: 'Bengkel tidak ditemukan.' });
    }

    const bengkel = bengkelRows[0];
    const [jamRows] = await pool.execute(
      `SELECT hari, buka, tutup, libur
       FROM jam_operasional
       WHERE bengkel_id = ?
       ORDER BY hari ASC`,
      [id]
    );

    return res.json({
      data: {
        ...bengkel,
        jam_operasional: jamRows,
        buka_sekarang: isOpenNow(bengkel, jamRows)
      }
    });
  } catch (error) {
    next(error);
  }
});
