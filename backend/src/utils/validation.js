export function parseJenisKendaraan(value) {
  if (Array.isArray(value)) value = value.join(',');
  if (typeof value !== 'string') return [];

  return [...new Set(value.split(',').map((item) => item.trim()).filter((item) =>
    item === 'motor' || item === 'mobil'
  ))];
}

export function serializeJenisKendaraan(values) {
  const allowed = parseJenisKendaraan(values);
  return allowed.join(',');
}

export function isValidPangkalpinangCoordinate(latitude, longitude) {
  return Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -2.30 && latitude <= -1.95 &&
    longitude >= 106.00 && longitude <= 106.25;
}
