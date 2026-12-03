function toMinutes(value) {
  if (!value) return null;
  const [hours, minutes] = value.toString().slice(0, 5).split(':').map(Number);
  return hours * 60 + minutes;
}

export function getJakartaTime(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Jakarta',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(date);

  const value = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  const dayMap = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };

  return {
    hari: dayMap[value.weekday],
    menit: Number(value.hour) * 60 + Number(value.minute)
  };
}

export function isOpenNow(bengkel, jadwal, now = new Date()) {
  if (bengkel.buka_24_jam === 1 || bengkel.buka_24_jam === true) return true;

  const current = getJakartaTime(now);
  const today = jadwal.find((item) => item.hari === current.hari);
  if (today && !today.libur) {
    const buka = toMinutes(today.buka);
    const tutup = toMinutes(today.tutup);
    if (buka !== null && tutup !== null) {
      if (tutup < buka) {
        if (current.menit >= buka) return true;
      } else if (current.menit >= buka && current.menit < tutup) {
        return true;
      }
    }
  }

  const previousHari = current.hari === 1 ? 7 : current.hari - 1;
  const previous = jadwal.find((item) => item.hari === previousHari);
  if (previous && !previous.libur) {
    const buka = toMinutes(previous.buka);
    const tutup = toMinutes(previous.tutup);
    if (buka !== null && tutup !== null && tutup < buka) {
      return current.menit < tutup;
    }
  }

  return false;
}
