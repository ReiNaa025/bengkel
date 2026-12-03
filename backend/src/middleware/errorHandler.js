export function notFound(req, res) {
  res.status(404).json({ message: 'Endpoint tidak ditemukan.' });
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  console.error(error);

  if (error.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ message: 'Data sudah digunakan.' });
  }

  return res.status(error.status || 500).json({
    message: error.publicMessage || 'Terjadi kesalahan pada server.'
  });
}
