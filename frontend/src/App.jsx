import { useEffect, useMemo, useState } from 'react'
import { BrowserRouter, Link, Route, Routes, useLocation, useParams } from 'react-router-dom'
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet'
import L from 'leaflet'
import {
  AlertCircle,
  Car,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Filter,
  LoaderCircle,
  LocateFixed,
  LockKeyhole,
  LogOut,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Search,
  Sparkles,
  ShieldCheck,
  MapPinned,
  Star,
  UserPlus,
  Wrench,
  X
} from 'lucide-react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api'

async function apiGet(path) {
  const response = await fetch(`${API_URL}${path}`)
  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    throw new Error(body.message || 'Gagal memuat data.')
  }
  return response.json()
}

async function apiMutation(path, method, body, token) {
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: body ? JSON.stringify(body) : undefined
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(result.message || 'Operasi gagal dijalankan.')
  return result
}

function Header({ pengguna, onLogout }) {
  return (
    <header className="app-header sticky top-0 z-40">
      <div className="mx-auto flex min-h-[72px] max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="group flex items-center gap-3" aria-label="Beranda Cari Bengkel">
          <span className="brand-mark"><Wrench size={21} aria-hidden="true" /></span>
          <div className="leading-none">
            <p className="text-[15px] font-black tracking-tight text-slate-950">Bengkel<span className="text-orange-500">Hub</span></p>
            <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.22em] text-slate-400">Pangkalpinang</p>
          </div>
        </Link>
        <div className="flex items-center gap-2">
          {pengguna && (
            <div className="profile-badge">
              <span className="grid size-7 place-items-center rounded-full bg-blue-900 text-xs font-black text-white">
                {pengguna.nama_lengkap.charAt(0).toUpperCase()}
              </span>
              <span className="max-w-28 truncate text-sm font-bold text-slate-700">{pengguna.nama_lengkap}</span>
            </div>
          )}
          {pengguna ? (
            <button type="button" onClick={onLogout} className="flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-blue-900 hover:bg-blue-50">
              <LogOut size={17} /> Keluar
            </button>
          ) : (
            <Link to="/admin" className="min-h-11 rounded-xl px-3 py-2 text-sm font-semibold text-blue-900 hover:bg-blue-50">Admin</Link>
          )}
        </div>
      </div>
    </header>
  )
}

function RecenterMap({ position }) {
  const map = useMap()
  useEffect(() => {
    if (position) map.setView(position, 14)
  }, [map, position])
  return null
}

function WorkshopMap({ bengkel, center, onLocationMessage }) {
  const markerIcon = L.divIcon({
    className: '',
    html: '<div style="width:38px;height:38px;border:4px solid white;border-radius:50% 50% 50% 0;background:#1e3a8a;transform:rotate(-45deg)"><div style="width:12px;height:12px;border-radius:50%;background:#fb923c;margin:9px"></div></div>',
    iconSize: [38, 38],
    iconAnchor: [19, 38]
  })
  return (
    <div className="map-shell h-[580px] overflow-hidden">
      <MapContainer
        center={center || [-2.1316, 106.1169]}
        zoom={13}
        scrollWheelZoom
        className="h-full w-full"
        aria-label="Peta bengkel Pangkalpinang"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {center && <RecenterMap position={center} />}
        {bengkel.map((item) => (
          <Marker
            key={item.id}
            position={[Number(item.latitude), Number(item.longitude)]}
            icon={markerIcon}
          >
            <Popup>
              <div className="min-w-48">
                <p className="font-bold text-slate-900">{item.nama}</p>
                <p className="mt-1 text-xs text-slate-600">{item.alamat}</p>
                <Link to={`/bengkel/${item.id}`} className="mt-2 inline-block text-xs font-bold text-blue-800">
                  Lihat detail
                </Link>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
      {onLocationMessage && bengkel.length === 0 && (
        <p className="sr-only">{onLocationMessage}</p>
      )}
    </div>
  )
}

function SelectField({ label, value, onChange, children, id }) {
  return (
    <label htmlFor={id} className="block">
      <span className="mb-1.5 block text-sm font-semibold text-slate-700">{label}</span>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
      >
        {children}
      </select>
    </label>
  )
}

function FilterPanel({ filters, setFilters, kecamatan, onReset, mobileClose }) {
  const activeCount = Object.values(filters).filter((value) => value !== '').length
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-bold text-slate-900">
          <Filter size={18} /> Filter
          {activeCount > 0 && <span className="grid size-5 place-items-center rounded-full bg-orange-500 text-[10px] text-white">{activeCount}</span>}
        </h2>
        {mobileClose && (
          <button type="button" onClick={mobileClose} className="grid size-11 place-items-center rounded-lg hover:bg-slate-100" aria-label="Tutup filter">
            <X size={20} />
          </button>
        )}
      </div>

      <SelectField id="kecamatan" label="Kecamatan" value={filters.kecamatan} onChange={(value) => setFilters((old) => ({ ...old, kecamatan: value }))}>
        <option value="">Semua kecamatan</option>
        {kecamatan.map((item) => <option key={item.id} value={item.id}>{item.nama}</option>)}
      </SelectField>

      <SelectField id="jenis" label="Jenis kendaraan" value={filters.jenis} onChange={(value) => setFilters((old) => ({ ...old, jenis: value }))}>
        <option value="">Mobil & motor</option>
        <option value="mobil">Mobil</option>
        <option value="motor">Motor</option>
      </SelectField>

      <label className="flex min-h-11 items-center gap-3 rounded-xl border border-slate-200 px-3">
        <input
          type="checkbox"
          checked={filters.buka_sekarang === '1'}
          onChange={(event) => setFilters((old) => ({ ...old, buka_sekarang: event.target.checked ? '1' : '' }))}
          className="size-5 accent-blue-800"
        />
        <span className="text-sm font-semibold text-slate-700">Sedang buka</span>
      </label>

      <button type="button" onClick={onReset} className="min-h-11 w-full rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50">
        Reset filter
      </button>
    </div>
  )
}

function WorkshopCard({ bengkel }) {
  const vehicleLabel = bengkel.jenis_kendaraan
    ? bengkel.jenis_kendaraan.split(',').map((item) => item === 'motor' ? 'Motor' : 'Mobil').join(' & ')
    : ''

  return (
    <article className="workshop-card group">
      <div className="workshop-card-accent" />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0 pr-11">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            {bengkel.buka_sekarang ? (
              <span className="status-pill status-open"><span className="status-dot" />Buka sekarang</span>
            ) : (
              <span className="status-pill status-check">Cek jam buka</span>
            )}
            {bengkel.buka_24_jam === 1 && (
              <span className="status-pill status-hours"><Clock3 size={12} />24 jam</span>
            )}
          </div>
          <h2 className="line-clamp-2 text-[17px] font-black leading-[1.35] text-slate-900">{bengkel.nama}</h2>
        </div>
        <span className="workshop-icon"><Wrench size={18} /></span>
      </div>

      <div className="mt-4 space-y-2.5 text-sm text-slate-600">
        <p className="card-meta"><MapPin size={16} /><span className="line-clamp-2">{bengkel.alamat}</span></p>
        <p className="card-meta"><Car size={16} /><span>{vehicleLabel}</span></p>
      </div>

      <Link
        to={`/bengkel/${bengkel.id}`}
        className="card-action"
      >
        <span>Lihat detail</span>
        <ChevronRight size={17} className="transition group-hover:translate-x-1" />
      </Link>
    </article>
  )
}

function ListPage() {
  const initialFilters = { kecamatan: '', jenis: '', buka_sekarang: '' }
  const [filters, setFilters] = useState(initialFilters)
  const [searchDraft, setSearchDraft] = useState('')
  const [search, setSearch] = useState('')
  const [kecamatan, setKecamatan] = useState([])
  const [bengkel, setBengkel] = useState([])
  const [pagination, setPagination] = useState({ page: 1, limit: 12, total: 0, total_pages: 0 })
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [mobileFilter, setMobileFilter] = useState(false)
  const [mobileView, setMobileView] = useState('daftar')
  const [location, setLocation] = useState(null)
  const [nearest, setNearest] = useState(false)
  const [locationMessage, setLocationMessage] = useState('')

  useEffect(() => {
    apiGet('/kecamatan')
      .then((districtBody) => {
        setKecamatan(districtBody.data)
      })
      .catch((caught) => setError(caught.message))
  }, [])

  useEffect(() => {
    const timeout = window.setTimeout(() => setSearch(searchDraft.trim()), 400)
    return () => window.clearTimeout(timeout)
  }, [searchDraft])

  useEffect(() => {
    setLoading(true)
    setError('')
    const params = new URLSearchParams({ page: String(page), limit: '12' })
    if (search) params.set('q', search)
    if (filters.kecamatan) params.set('kecamatan', filters.kecamatan)
    if (filters.jenis) params.set('jenis', filters.jenis)
    if (filters.buka_sekarang) params.set('buka_sekarang', filters.buka_sekarang)
    if (nearest && location) {
      params.set('lat', String(location[0]))
      params.set('lng', String(location[1]))
      params.set('sort', 'terdekat')
    }

    apiGet(`/bengkel?${params}`)
      .then((body) => {
        setBengkel(body.data)
        setPagination(body.pagination)
      })
      .catch((caught) => setError(caught.message))
      .finally(() => setLoading(false))
  }, [search, filters, page, nearest, location])

  useEffect(() => setPage(1), [search, filters])

  const resetFilters = () => {
    setFilters(initialFilters)
  }

  const requestNearestLocation = () => {
    if (!navigator.geolocation) {
      setLocationMessage('Lokasi browser tidak tersedia pada perangkat ini.')
      return
    }

    setLocationMessage('Mencari lokasi Anda...')
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation([position.coords.latitude, position.coords.longitude])
        setNearest(true)
        setLocationMessage('Urutan hasil kini dimulai dari bengkel terdekat.')
      },
      (caught) => {
        setNearest(false)
        setLocationMessage(
          caught.code === 1
            ? 'Izin lokasi ditolak. Anda tetap dapat mencari bengkel berdasarkan daftar atau memilih marker.'
            : 'Lokasi tidak dapat ditentukan. Anda masih dapat menggunakan pencarian dan peta.'
        )
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 }
    )
  }

  const filterProps = useMemo(() => ({
    filters,
    setFilters,
    kecamatan,
    onReset: resetFilters
  }), [filters, kecamatan])

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
      <section className="hero-search mb-6">
        <div className="hero-orb hero-orb-one" />
        <div className="hero-orb hero-orb-two" />
        <div className="relative z-10 max-w-3xl">
          <p className="hero-kicker"><Sparkles size={14} /> Temukan bantuan terdekat</p>
          <h1 className="mt-3 max-w-2xl text-[28px] font-black leading-[1.12] tracking-tight text-white sm:text-[42px]">
            Bengkel terpercaya,<br className="hidden sm:block" /> lebih dekat dari yang Anda kira
          </h1>
        </div>
        <div className="hero-search-box relative z-10 mt-6">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-orange-50 text-orange-500">
            <Search size={19} />
          </span>
          <label htmlFor="search" className="sr-only">Cari nama atau alamat bengkel</label>
          <input
            id="search"
            type="search"
            value={searchDraft}
            onChange={(event) => setSearchDraft(event.target.value)}
            placeholder="Cari nama atau alamat bengkel..."
            className="min-h-12 min-w-0 flex-1 bg-transparent px-1 text-sm font-semibold text-slate-900 outline-none placeholder:text-slate-400"
          />
        </div>
        <div className="relative z-10 mt-4 flex flex-col items-start gap-2 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={requestNearestLocation}
            className="flex min-h-11 items-center gap-2 rounded-xl bg-orange-500 px-4 text-sm font-bold text-blue-950 hover:bg-orange-400"
          >
            <LocateFixed size={18} />
            Urutkan terdekat
          </button>
          {locationMessage && <p role="status" className="text-xs text-blue-100">{locationMessage}</p>}
        </div>
      </section>

      <div className="mobile-toolbar mb-4 lg:hidden">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-slate-700">{pagination.total} bengkel ditemukan</p>
          <button type="button" onClick={() => setMobileFilter(true)} className="flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 px-4 text-sm font-bold text-slate-700">
            <Filter size={17} /> Filter
          </button>
        </div>
        <div className="grid grid-cols-2 rounded-xl bg-slate-200 p-1">
          {['daftar', 'peta'].map((view) => (
            <button
              key={view}
              type="button"
              onClick={() => setMobileView(view)}
              className={`min-h-11 rounded-lg text-sm font-bold capitalize ${mobileView === view ? 'border border-slate-200 bg-white text-blue-900' : 'text-slate-600'}`}
            >
              {view}
            </button>
          ))}
        </div>
      </div>

      <div className="home-layout">
        <aside className="filter-panel hidden lg:block">
          <FilterPanel {...filterProps} />
        </aside>

        <section className="results-column">
          {loading ? (
            <div className="grid min-h-72 place-items-center rounded-2xl border border-slate-200 bg-white">
              <div className="text-center text-slate-500">
                <LoaderCircle className="mx-auto animate-spin" size={30} />
                <p className="mt-3 font-semibold">Memuat bengkel...</p>
              </div>
            </div>
          ) : error ? (
            <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-red-800">
              <AlertCircle className="mx-auto" />
              <p className="mt-2 font-bold">Data tidak dapat dimuat</p>
              <p className="mt-1 text-sm">{error}</p>
            </div>
          ) : bengkel.length === 0 ? (
            <div className="min-h-72 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <Wrench className="mx-auto text-slate-400" size={36} />
              <h2 className="mt-3 font-bold text-slate-900">Bengkel tidak ditemukan</h2>
              <p className="mt-1 text-sm text-slate-500">Coba kata kunci atau filter yang berbeda.</p>
              <button type="button" onClick={() => { setSearchDraft(''); resetFilters() }} className="mt-4 min-h-11 rounded-xl bg-blue-900 px-5 text-sm font-bold text-white">
                Bersihkan pencarian
              </button>
            </div>
          ) : (
            <>
              <div className="results-heading">
                <div>
                  <p className="results-eyebrow">Direktori lokal</p>
                  <p className="text-sm font-black text-slate-800">{pagination.total} bengkel ditemukan</p>
                </div>
                <div className="result-count-dot"><MapPinned size={15} /> Pangkalpinang</div>
              </div>
              <div className={`${mobileView === 'daftar' ? 'grid' : 'hidden'} card-grid lg:grid`}>
                {bengkel.map((item) => (
                  <WorkshopCard
                    key={item.id}
                    bengkel={item}
                  />
                ))}
              </div>
            </>
          )}

          {!loading && !error && pagination.total_pages > 1 && (
            <nav className="mt-6 flex items-center justify-center gap-2" aria-label="Navigasi halaman">
              <button type="button" disabled={page <= 1} onClick={() => setPage((old) => old - 1)} className="grid size-11 place-items-center rounded-xl border border-slate-300 disabled:opacity-40" aria-label="Halaman sebelumnya">
                <ChevronLeft size={20} />
              </button>
              <span className="min-w-24 text-center text-sm font-semibold text-slate-700">{page} / {pagination.total_pages}</span>
              <button type="button" disabled={page >= pagination.total_pages} onClick={() => setPage((old) => old + 1)} className="grid size-11 place-items-center rounded-xl border border-slate-300 disabled:opacity-40" aria-label="Halaman berikutnya">
                <ChevronRight size={20} />
              </button>
            </nav>
          )}
        </section>
        <aside className={`${mobileView === 'peta' ? 'map-column' : 'map-column hidden'} lg:block`}>
          <div className="map-column-heading">
            <div>
              <p className="results-eyebrow">Lokasi bengkel</p>
              <p className="text-sm font-black text-slate-800">Peta interaktif</p>
            </div>
            <span className="map-live-dot"><span />LIVE</span>
          </div>
          <WorkshopMap
            bengkel={bengkel}
            center={location}
            onLocationMessage={locationMessage}
          />
        </aside>
      </div>

      {mobileFilter && (
        <div className="fixed inset-0 z-50 bg-slate-950/30 lg:hidden" role="dialog" aria-modal="true" aria-label="Filter bengkel">
          <div className="absolute bottom-0 right-0 left-0 max-h-[85vh] overflow-y-auto rounded-t-3xl border-t border-slate-200 bg-white p-5">
            <FilterPanel {...filterProps} mobileClose={() => setMobileFilter(false)} />
          </div>
        </div>
      )}
    </main>
  )
}

function AuthPage({ onLogin }) {
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({
    nama_lengkap: '',
    email: '',
    username: '',
    no_hp: '',
    password: '',
    identitas: ''
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const submit = async (event) => {
    event.preventDefault()
    setLoading(true)
    setError('')
    setSuccess('')
    try {
      if (mode === 'login') {
        const response = await fetch(`${API_URL}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ identitas: form.identitas, password: form.password })
        })
        const body = await response.json()
        if (!response.ok) throw new Error(body.message || 'Login gagal.')
        onLogin(body.token, body.pengguna)
      } else {
        const response = await fetch(`${API_URL}/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form)
        })
        const body = await response.json()
        if (!response.ok) throw new Error(body.message || 'Pendaftaran gagal.')
        setSuccess('Akun berhasil dibuat. Silakan login.')
        setMode('login')
        setForm((old) => ({ ...old, identitas: old.username, password: '' }))
      }
    } catch (caught) {
      setError(caught.message)
    } finally {
      setLoading(false)
    }
  }

  const update = (field, value) => setForm((old) => ({ ...old, [field]: value }))

  return (
    <main className="auth-shell">
      <section className="auth-card">
        <aside className="auth-story">
          <div className="auth-story-grid" />
          <span className="auth-badge"><ShieldCheck size={15} /> Jaringan bengkel terpercaya</span>
          <div className="mt-auto relative z-10">
            <div className="auth-map-pin"><MapPinned size={28} /></div>
            <h2 className="mt-5 text-3xl font-black leading-tight text-white">Temukan bengkel,<br />tanpa bingung arah.</h2>
            <p className="mt-3 max-w-sm text-sm leading-6 text-blue-100/80">Cari lokasi terdekat, cek status buka, dan hubungi bengkel langsung dari satu tempat.</p>
            <div className="mt-6 flex items-center gap-3">
              <div className="flex -space-x-2">
                {[1,2,3].map((item) => <span key={item} className="grid size-9 place-items-center rounded-full border-2 border-blue-950 bg-white/15 text-xs font-black text-white">{item}</span>)}
              </div>
              <div>
                <div className="flex text-orange-300">{[1,2,3,4,5].map((item) => <Star key={item} size={12} fill="currentColor" />)}</div>
                <p className="mt-1 text-xs font-semibold text-blue-100">Navigasi mudah & cepat</p>
              </div>
            </div>
          </div>
        </aside>
        <div className="auth-form-panel">
        <div className="mx-auto grid size-14 place-items-center rounded-2xl border border-blue-700 bg-blue-800 text-white">
          {mode === 'login' ? <LockKeyhole size={25} /> : <UserPlus size={25} />}
        </div>
        <h1 className="mt-5 text-center text-2xl font-bold text-slate-900">
          {mode === 'login' ? 'Selamat datang kembali' : 'Buat akun baru'}
        </h1>
        <p className="mt-2 text-center text-sm leading-6 text-slate-500">
          {mode === 'login' ? 'Masuk untuk menjelajahi bengkel di Pangkalpinang.' : 'Daftar untuk menyimpan perjalanan pencarian Anda.'}
        </p>

        <div className="mt-6 grid grid-cols-2 rounded-xl bg-slate-100 p-1">
          <button type="button" onClick={() => { setMode('login'); setError(''); setSuccess('') }} className={`min-h-11 rounded-lg text-sm font-bold ${mode === 'login' ? 'border border-slate-200 bg-white text-blue-900' : 'text-slate-500'}`}>Masuk</button>
          <button type="button" onClick={() => { setMode('register'); setError(''); setSuccess('') }} className={`min-h-11 rounded-lg text-sm font-bold ${mode === 'register' ? 'border border-slate-200 bg-white text-blue-900' : 'text-slate-500'}`}>Daftar</button>
        </div>

        {error && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        {success && <p role="status" className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{success}</p>}

        <form onSubmit={submit} className="mt-5 space-y-4">
          {mode === 'register' && (
            <>
              <label className="block text-sm font-semibold text-slate-700">Nama lengkap<input required value={form.nama_lengkap} onChange={(event) => update('nama_lengkap', event.target.value)} className="cozy-input mt-1.5" /></label>
              <label className="block text-sm font-semibold text-slate-700">Email<input required type="email" value={form.email} onChange={(event) => update('email', event.target.value)} className="cozy-input mt-1.5" /></label>
              <label className="block text-sm font-semibold text-slate-700">Username<input required value={form.username} onChange={(event) => update('username', event.target.value)} className="cozy-input mt-1.5" /></label>
              <label className="block text-sm font-semibold text-slate-700">Nomor HP <span className="font-normal text-slate-400">(opsional)</span><input value={form.no_hp} onChange={(event) => update('no_hp', event.target.value)} className="cozy-input mt-1.5" /></label>
            </>
          )}
          {mode === 'login' && (
            <label className="block text-sm font-semibold text-slate-700">Username atau email<input required value={form.identitas} onChange={(event) => update('identitas', event.target.value)} autoComplete="username" className="cozy-input mt-1.5" /></label>
          )}
          <label className="block text-sm font-semibold text-slate-700">Password<input required type="password" value={form.password} onChange={(event) => update('password', event.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} className="cozy-input mt-1.5" /></label>
          <button type="submit" disabled={loading} className="flex min-h-12 w-full items-center justify-center rounded-xl bg-blue-900 text-sm font-bold text-white transition hover:-translate-y-0.5 hover:bg-blue-800 disabled:opacity-60">
            {loading ? 'Memproses...' : mode === 'login' ? 'Masuk ke aplikasi' : 'Daftar sekarang'}
          </button>
        </form>
        </div>
      </section>
    </main>
  )
}

function AdminPlaceholder() {
  const emptyJam = Array.from({ length: 7 }, (_, index) => ({
    hari: index + 1,
    buka: '08:00',
    tutup: '17:00',
    libur: false
  }))
  const emptyForm = {
    nama: '',
    alamat: '',
    kecamatan_id: '',
    latitude: '',
    longitude: '',
    jenis_kendaraan: 'motor',
    telepon: '',
    whatsapp: '',
    catatan: '',
    buka_24_jam: false,
    aktif: true,
    jam_operasional: emptyJam
  }
  const [token, setToken] = useState(() => localStorage.getItem('admin_token') || '')
  const [admin, setAdmin] = useState(null)
  const [credentials, setCredentials] = useState({ username: '', password: '' })
  const [loginError, setLoginError] = useState('')
  const [loginLoading, setLoginLoading] = useState(false)
  const [kecamatan, setKecamatan] = useState([])
  const [rows, setRows] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const loadAdminData = async (authToken = token) => {
    const [districtBody, workshopBody] = await Promise.all([
      apiGet('/kecamatan'),
      apiMutation('/admin/bengkel', 'GET', null, authToken)
    ])
    setKecamatan(districtBody.data)
    setRows(workshopBody.data)
  }

  useEffect(() => {
    if (!token) return
    loadAdminData(token).catch((caught) => {
      localStorage.removeItem('admin_token')
      setToken('')
      setError(caught.message)
    })
  }, [])

  const login = async (event) => {
    event.preventDefault()
    setLoginLoading(true)
    setLoginError('')
    try {
      const response = await fetch(`${API_URL}/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials)
      })
      const body = await response.json()
      if (!response.ok) throw new Error(body.message || 'Login gagal.')
      localStorage.setItem('admin_token', body.token)
      setToken(body.token)
      setAdmin(body.admin)
      await loadAdminData(body.token)
    } catch (caught) {
      setLoginError(caught.message)
    } finally {
      setLoginLoading(false)
    }
  }

  const logout = () => {
    localStorage.removeItem('admin_token')
    setToken('')
    setAdmin(null)
  }

  const openCreate = () => {
    setEditingId(null)
    setForm(emptyForm)
    setFormOpen(true)
    setMessage('')
    setError('')
  }

  const openEdit = async (row) => {
    try {
      setError('')
      const body = await apiGet(`/bengkel/${row.id}`)
      const detail = body.data
      const dayMap = new Map(detail.jam_operasional.map((jam) => [jam.hari, jam]))
      setEditingId(row.id)
      setForm({
        nama: detail.nama,
        alamat: detail.alamat,
        kecamatan_id: String(detail.kecamatan_id),
        latitude: String(detail.latitude),
        longitude: String(detail.longitude),
        jenis_kendaraan: detail.jenis_kendaraan,
        telepon: detail.telepon || '',
        whatsapp: detail.whatsapp || '',
        catatan: detail.catatan || '',
        buka_24_jam: detail.buka_24_jam === 1,
        aktif: detail.aktif === 1,
        jam_operasional: Array.from({ length: 7 }, (_, index) => {
          const hari = index + 1
          const jam = dayMap.get(hari)
          return jam
            ? { hari, buka: String(jam.buka || '').slice(0, 5), tutup: String(jam.tutup || '').slice(0, 5), libur: jam.libur === 1 }
            : { hari, buka: '08:00', tutup: '17:00', libur: false }
        })
      })
      setFormOpen(true)
    } catch (caught) {
      setError(caught.message)
    }
  }

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setMessage('')
    try {
      const payload = {
        ...form,
        kecamatan_id: Number(form.kecamatan_id),
        latitude: Number(form.latitude),
        longitude: Number(form.longitude)
      }
      if (editingId) {
        await apiMutation(`/admin/bengkel/${editingId}`, 'PUT', payload, token)
        setMessage('Data bengkel berhasil diperbarui.')
      } else {
        await apiMutation('/admin/bengkel', 'POST', payload, token)
        setMessage('Bengkel baru berhasil ditambahkan.')
      }
      setFormOpen(false)
      await loadAdminData(token)
    } catch (caught) {
      setError(caught.message)
    }
  }

  const removeWorkshop = async (row) => {
    if (!window.confirm(`Nonaktifkan bengkel "${row.nama}"?`)) return
    try {
      await apiMutation(`/admin/bengkel/${row.id}`, 'DELETE', null, token)
      setMessage('Bengkel berhasil dinonaktifkan.')
      await loadAdminData(token)
    } catch (caught) {
      setError(caught.message)
    }
  }

  const updateJam = (index, field, value) => {
    setForm((old) => ({
      ...old,
      jam_operasional: old.jam_operasional.map((jam, jamIndex) =>
        jamIndex === index ? { ...jam, [field]: value } : jam
      )
    }))
  }

  if (!token) {
    return (
      <main className="mx-auto grid min-h-[calc(100vh-64px)] max-w-lg place-items-center px-4 py-10">
        <form onSubmit={login} className="w-full rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
          <p className="text-sm font-bold text-orange-600">Area terbatas</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Login Admin</h1>
          {loginError && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{loginError}</p>}
          <label htmlFor="username" className="mt-5 block text-sm font-semibold text-slate-700">Username</label>
          <input id="username" value={credentials.username} onChange={(event) => setCredentials((old) => ({ ...old, username: event.target.value }))} autoComplete="username" className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 px-3 outline-none focus:border-blue-700" />
          <label htmlFor="password" className="mt-4 block text-sm font-semibold text-slate-700">Password</label>
          <input id="password" type="password" value={credentials.password} onChange={(event) => setCredentials((old) => ({ ...old, password: event.target.value }))} autoComplete="current-password" className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 px-3 outline-none focus:border-blue-700" />
          <button type="submit" disabled={loginLoading} className="mt-6 flex min-h-11 w-full items-center justify-center rounded-xl bg-blue-900 text-sm font-bold text-white disabled:opacity-60">
            {loginLoading ? 'Memproses...' : 'Masuk'}
          </button>
        </form>
      </main>
    )
  }

  const namaHari = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu']

  return (
    <main className="admin-page mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
      <div className="admin-heading mb-6">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.22em] text-orange-500">Administrator</p>
          <h1 className="mt-1 text-3xl font-black text-slate-950">Kelola Bengkel</h1>
        </div>
        <button type="button" onClick={logout} className="admin-logout">Keluar</button>
      </div>

      {message && <p role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-700">{message}</p>}
      {error && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}

      <button type="button" onClick={openCreate} className="mb-4 min-h-11 rounded-xl bg-blue-900 px-5 text-sm font-bold text-white">+ Tambah bengkel</button>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
            <tr><th className="px-4 py-3">Nama</th><th className="px-4 py-3">Kecamatan</th><th className="px-4 py-3">Jenis</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Aksi</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row) => (
              <tr key={row.id}>
                <td className="px-4 py-3 font-semibold text-slate-900">{row.nama}</td>
                <td className="px-4 py-3 text-slate-600">{row.kecamatan}</td>
                <td className="px-4 py-3 text-slate-600">{row.jenis_kendaraan}</td>
                <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${row.aktif ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{row.aktif ? 'Aktif' : 'Nonaktif'}</span></td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    <button type="button" onClick={() => openEdit(row)} className="min-h-11 rounded-lg border border-slate-300 px-3 font-bold text-blue-900">Ubah</button>
                    {row.aktif === 1 && <button type="button" onClick={() => removeWorkshop(row)} className="min-h-11 rounded-lg border border-red-200 px-3 font-bold text-red-700">Nonaktifkan</button>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {formOpen && (
        <div className="fixed inset-0 z-[60] overflow-y-auto bg-slate-950/40 p-4" role="dialog" aria-modal="true" aria-label="Form bengkel">
          <form onSubmit={submit} className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900">{editingId ? 'Ubah bengkel' : 'Tambah bengkel'}</h2>
              <button type="button" onClick={() => setFormOpen(false)} className="grid size-11 place-items-center rounded-lg hover:bg-slate-100" aria-label="Tutup"><X size={20} /></button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="sm:col-span-2 text-sm font-semibold text-slate-700">Nama<input required value={form.nama} onChange={(event) => setForm((old) => ({ ...old, nama: event.target.value }))} className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 px-3" /></label>
              <label className="sm:col-span-2 text-sm font-semibold text-slate-700">Alamat<input required value={form.alamat} onChange={(event) => setForm((old) => ({ ...old, alamat: event.target.value }))} className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 px-3" /></label>
              <label className="text-sm font-semibold text-slate-700">Kecamatan<select required value={form.kecamatan_id} onChange={(event) => setForm((old) => ({ ...old, kecamatan_id: event.target.value }))} className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 px-3"><option value="">Pilih kecamatan</option>{kecamatan.map((item) => <option key={item.id} value={item.id}>{item.nama}</option>)}</select></label>
              <label className="text-sm font-semibold text-slate-700">Jenis kendaraan<select value={form.jenis_kendaraan} onChange={(event) => setForm((old) => ({ ...old, jenis_kendaraan: event.target.value }))} className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 px-3"><option value="motor">Motor</option><option value="mobil">Mobil</option><option value="motor,mobil">Motor dan mobil</option></select></label>
              <label className="text-sm font-semibold text-slate-700">Latitude<input required type="number" step="0.0000001" value={form.latitude} onChange={(event) => setForm((old) => ({ ...old, latitude: event.target.value }))} className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 px-3" /></label>
              <label className="text-sm font-semibold text-slate-700">Longitude<input required type="number" step="0.0000001" value={form.longitude} onChange={(event) => setForm((old) => ({ ...old, longitude: event.target.value }))} className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 px-3" /></label>
              <label className="text-sm font-semibold text-slate-700">Telepon<input value={form.telepon} onChange={(event) => setForm((old) => ({ ...old, telepon: event.target.value }))} className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 px-3" /></label>
              <label className="text-sm font-semibold text-slate-700">WhatsApp (internasional)<input value={form.whatsapp} onChange={(event) => setForm((old) => ({ ...old, whatsapp: event.target.value }))} placeholder="628..." className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 px-3" /></label>
              <label className="sm:col-span-2 text-sm font-semibold text-slate-700">Catatan<textarea value={form.catatan} onChange={(event) => setForm((old) => ({ ...old, catatan: event.target.value }))} rows="3" className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2" /></label>
            </div>

            <div className="mt-5 flex flex-wrap gap-5">
              <label className="flex min-h-11 items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={form.buka_24_jam} onChange={(event) => setForm((old) => ({ ...old, buka_24_jam: event.target.checked }))} className="size-5 accent-blue-800" />Buka 24 jam</label>
              <label className="flex min-h-11 items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={form.aktif} onChange={(event) => setForm((old) => ({ ...old, aktif: event.target.checked }))} className="size-5 accent-blue-800" />Aktif</label>
            </div>

            <fieldset className="mt-5">
              <legend className="text-sm font-bold text-slate-800">Jam operasional</legend>
              <div className="mt-2 divide-y divide-slate-100">
                {form.jam_operasional.map((jam, index) => (
                  <div key={jam.hari} className="grid items-center gap-2 py-2 sm:grid-cols-[90px_1fr_1fr_90px]">
                    <span className="font-semibold text-slate-700">{namaHari[index]}</span>
                    <input type="time" disabled={jam.libur} value={jam.buka} onChange={(event) => updateJam(index, 'buka', event.target.value)} className="min-h-11 rounded-lg border border-slate-300 px-2" />
                    <input type="time" disabled={jam.libur} value={jam.tutup} onChange={(event) => updateJam(index, 'tutup', event.target.value)} className="min-h-11 rounded-lg border border-slate-300 px-2" />
                    <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={jam.libur} onChange={(event) => updateJam(index, 'libur', event.target.checked)} />Tutup</label>
                  </div>
                ))}
              </div>
            </fieldset>

            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={() => setFormOpen(false)} className="min-h-11 rounded-xl border border-slate-300 px-5 text-sm font-bold text-slate-700">Batal</button>
              <button type="submit" className="min-h-11 rounded-xl bg-blue-900 px-5 text-sm font-bold text-white">Simpan</button>
            </div>
          </form>
        </div>
      )}
    </main>
  )
}

function DetailPage() {
  const { id } = useParams()
  const [bengkel, setBengkel] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    setLoading(true)
    setError('')
    apiGet(`/bengkel/${id}`)
      .then((body) => setBengkel(body.data))
      .catch((caught) => setError(caught.message))
      .finally(() => setLoading(false))
  }, [id])

  if (loading) {
    return (
      <main className="grid min-h-[70vh] place-items-center px-4">
        <div className="text-center text-slate-500">
          <LoaderCircle className="mx-auto animate-spin" size={32} />
          <p className="mt-3 font-semibold">Memuat detail bengkel...</p>
        </div>
      </main>
    )
  }

  if (error || !bengkel) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12 text-center">
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-800">
          <AlertCircle className="mx-auto" />
          <h1 className="mt-2 text-xl font-bold">Bengkel tidak dapat dimuat</h1>
          <p className="mt-1 text-sm">{error || 'Data bengkel tidak ditemukan.'}</p>
        </div>
        <Link to="/" className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-blue-900 px-5 text-sm font-bold text-white">Kembali ke daftar</Link>
      </main>
    )
  }

  const namaHari = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu']
  const jamByHari = new Map(bengkel.jam_operasional.map((jam) => [jam.hari, jam]))
  const position = [Number(bengkel.latitude), Number(bengkel.longitude)]
  const vehicleLabel = bengkel.jenis_kendaraan
    .split(',')
    .map((jenis) => jenis === 'motor' ? 'Sepeda motor' : 'Mobil')
    .join(' dan ')

  const teleponHref = bengkel.telepon ? `tel:${bengkel.telepon.replace(/[^\d+]/g, '')}` : null
  const whatsappHref = bengkel.whatsapp ? `https://wa.me/${bengkel.whatsapp.replace(/^\+/, '')}` : null
  const ruteHref = `https://www.google.com/maps/dir/?api=1&destination=${bengkel.latitude},${bengkel.longitude}`

  const detailMarkerIcon = L.divIcon({
    className: '',
    html: '<div style="width:38px;height:38px;border:4px solid white;border-radius:50% 50% 50% 0;background:#1e3a8a;transform:rotate(-45deg)"></div>',
    iconSize: [38, 38],
    iconAnchor: [19, 38]
  })

  return (
    <main className="detail-page mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
      <Link to="/" className="mb-4 inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-bold text-blue-900 hover:bg-blue-50">
        ← Kembali ke daftar
      </Link>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
        <div className="space-y-6">
          <section className="detail-hero">
            <div className="detail-hero-grid" />
            <div className="flex flex-wrap items-center gap-2">
              {bengkel.buka_sekarang ? (
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">Buka sekarang</span>
              ) : (
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">Sedang tutup</span>
              )}
              {bengkel.buka_24_jam === 1 && (
                <span className="flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-800"><Clock3 size={13} /> Buka 24 jam</span>
              )}
            </div>
            <h1 className="relative mt-4 text-2xl font-black text-white sm:text-4xl">{bengkel.nama}</h1>
            <p className="relative mt-3 flex gap-2 text-sm text-blue-100"><MapPin size={19} className="mt-0.5 shrink-0 text-orange-300" />{bengkel.alamat}</p>
            <p className="relative mt-2 text-sm font-bold text-blue-200">Kecamatan {bengkel.kecamatan}</p>

            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              {teleponHref && (
                <a href={teleponHref} className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-blue-900 px-4 text-sm font-bold text-white hover:bg-blue-800">
                  <Phone size={18} /> Telepon
                </a>
              )}
              {whatsappHref && (
                <a href={whatsappHref} target="_blank" rel="noreferrer" className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white hover:bg-emerald-700">
                  <MessageCircle size={18} /> WhatsApp
                </a>
              )}
              <a href={ruteHref} target="_blank" rel="noreferrer" className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 text-sm font-bold text-blue-950 hover:bg-orange-400">
                <Navigation size={18} /> Petunjuk rute
              </a>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
            <h2 className="text-lg font-bold text-slate-900">Informasi bengkel</h2>
            <dl className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-sm text-slate-500">Jenis kendaraan</dt>
                <dd className="mt-1 flex items-center gap-2 font-semibold text-slate-800"><Car size={18} className="text-blue-700" />{vehicleLabel}</dd>
              </div>
              {bengkel.catatan && (
                <div className="sm:col-span-2">
                  <dt className="text-sm text-slate-500">Catatan</dt>
                  <dd className="mt-1 leading-6 text-slate-700">{bengkel.catatan}</dd>
                </div>
              )}
            </dl>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
            <h2 className="text-lg font-bold text-slate-900">Jam operasional</h2>
            {bengkel.buka_24_jam === 1 ? (
              <p className="mt-4 flex items-center gap-2 rounded-xl bg-blue-50 p-4 font-semibold text-blue-900"><Clock3 size={18} /> Bengkel buka 24 jam setiap hari.</p>
            ) : (
              <div className="mt-4 divide-y divide-slate-100">
                {namaHari.map((nama, index) => {
                  const hari = index + 1
                  const jam = jamByHari.get(hari)
                  return (
                    <div key={hari} className="flex min-h-12 items-center justify-between gap-3 py-2 text-sm">
                      <span className="font-semibold text-slate-700">{nama}</span>
                      <span className={jam && !jam.libur ? 'text-slate-700' : 'font-semibold text-red-600'}>
                        {jam && !jam.libur ? `${String(jam.buka).slice(0, 5)} - ${String(jam.tutup).slice(0, 5)} WIB` : 'Tutup'}
                      </span>
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        </div>

        <aside className="h-[360px] overflow-hidden rounded-2xl border border-slate-200 bg-white lg:sticky lg:top-6 lg:h-[480px]">
          <MapContainer center={position} zoom={15} scrollWheelZoom={false} className="h-full w-full" aria-label={`Peta lokasi ${bengkel.nama}`}>
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <Marker position={position} icon={detailMarkerIcon}>
              <Popup>{bengkel.nama}</Popup>
            </Marker>
          </MapContainer>
        </aside>
      </div>
    </main>
  )
}

function AuthenticatedApp() {
  const location = useLocation()
  const [token, setToken] = useState(() => localStorage.getItem('pengguna_token') || '')
  const [pengguna, setPengguna] = useState(null)
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    if (location.pathname.startsWith('/admin')) {
      setChecking(false)
      return
    }
    if (!token) {
      setPengguna(null)
      setChecking(false)
      return
    }

    fetch(`${API_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(async (response) => {
        const body = await response.json()
        if (!response.ok) throw new Error(body.message || 'Sesi telah berakhir.')
        setPengguna(body.pengguna)
      })
      .catch(() => {
        localStorage.removeItem('pengguna_token')
        setToken('')
        setPengguna(null)
      })
      .finally(() => setChecking(false))
  }, [token, location.pathname])

  const onLogin = (newToken, newPengguna) => {
    localStorage.setItem('pengguna_token', newToken)
    setPengguna(newPengguna)
    setToken(newToken)
  }

  const onLogout = async () => {
    if (token) {
      await fetch(`${API_URL}/auth/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      }).catch(() => {})
    }
    localStorage.removeItem('pengguna_token')
    setPengguna(null)
    setToken('')
  }

  if (checking) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#f7f5ef]">
        <LoaderCircle className="animate-spin text-blue-900" size={32} />
      </main>
    )
  }

  if (!location.pathname.startsWith('/admin') && (!token || !pengguna)) {
    return (
      <div className="min-h-screen bg-[#f7f5ef]">
        <Header pengguna={null} onLogout={onLogout} />
        <AuthPage onLogin={onLogin} />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f7f5ef]">
      <Header pengguna={pengguna} onLogout={onLogout} />
      <Routes>
        <Route path="/" element={<ListPage />} />
        <Route path="/bengkel/:id" element={<DetailPage />} />
        <Route path="/admin" element={<AdminPlaceholder />} />
      </Routes>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthenticatedApp />
    </BrowserRouter>
  )
}
