import { useState } from 'react'
import { Download, Trash } from '@phosphor-icons/react'
import { useDummy } from '../data/DummyContext'
import { exportAllDataCSV } from '../utils/exportDataCsv'

export default function Settings() {
  const {
    loading = false,
    transactions = [],
    wallets = [],
    categories = [],
    budgets = [],
    debts = [],
    goals = [],
    recurring = [],
    templates = [],
  } = useDummy() || {}

  const [currency, setCurrency] = useState('IDR')
  const [language, setLanguage] = useState('id')
  const [firstDayOfWeek, setFirstDayOfWeek] = useState('monday')
  const [notifications, setNotifications] = useState(true)
  const [name, setName] = useState('Pengguna')
  const [email, setEmail] = useState('pengguna@email.com')
  const [exportMessage, setExportMessage] = useState('')

  function handleExportData() {
    const filename = exportAllDataCSV({
      transactions,
      wallets,
      categories,
      budgets,
      debts,
      goals,
      recurring,
      templates,
    })
    setExportMessage(`File ${filename} berhasil diunduh`)
  }

  return (
    <div className="p-4 sm:p-6 md:p-8 font-sans space-y-5">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9E9C93]">Sistem & Akun</p>
        <h1 className="text-2xl md:text-[28px] font-bold text-[#141513] tracking-tight mt-0.5">Pengaturan</h1>
        <p className="text-xs sm:text-sm text-[#6B6961] mt-0.5">Sesuaikan aplikasi sesuai kebutuhanmu</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        <div className="space-y-5">
          {/* Profil */}
          <div className="fm-card p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#141513]">Profil</h3>
            <div className="fm-hero p-4 flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-full bg-white/10 flex items-center justify-center text-[#A7E344] font-bold text-sm shrink-0">
                {(name || 'P').slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white truncate">{name || 'Pengguna'}</div>
                <div className="text-xs text-[#9E9C93] truncate">{email}</div>
              </div>
            </div>
            <div className="space-y-3.5">
              <div>
                <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Nama</label>
                <input
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F4F3EF] border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/15 focus:bg-white"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F4F3EF] border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/15 focus:bg-white"
                />
              </div>
              <button className="px-5 py-2.5 text-xs font-semibold text-white bg-[#141513] rounded-full hover:bg-[#232521] transition-colors">
                Simpan
              </button>
            </div>
          </div>

          {/* Preferensi */}
          <div className="fm-card p-5">
            <h3 className="text-sm font-semibold text-[#141513] mb-4">Preferensi</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-medium text-[#141513]">Mata Uang</div>
                  <div className="text-xs text-[#9E9C93]">Format tampilan jumlah uang</div>
                </div>
                <select
                  value={currency}
                  onChange={e => setCurrency(e.target.value)}
                  className="px-3 py-1.5 text-xs font-medium bg-[#F4F3EF] border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/15"
                >
                  <option value="IDR">IDR (Rp)</option>
                  <option value="USD">USD ($)</option>
                </select>
              </div>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-medium text-[#141513]">Bahasa</div>
                  <div className="text-xs text-[#9E9C93]">Bahasa antarmuka</div>
                </div>
                <select
                  value={language}
                  onChange={e => setLanguage(e.target.value)}
                  className="px-3 py-1.5 text-xs font-medium bg-[#F4F3EF] border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/15"
                >
                  <option value="id">Bahasa Indonesia</option>
                  <option value="en">English</option>
                </select>
              </div>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-medium text-[#141513]">Awal Minggu</div>
                  <div className="text-xs text-[#9E9C93]">Hari pertama dalam seminggu</div>
                </div>
                <select
                  value={firstDayOfWeek}
                  onChange={e => setFirstDayOfWeek(e.target.value)}
                  className="px-3 py-1.5 text-xs font-medium bg-[#F4F3EF] border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/15"
                >
                  <option value="monday">Senin</option>
                  <option value="sunday">Minggu</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-5">
          {/* Notifikasi */}
          <div className="fm-card p-5">
            <h3 className="text-sm font-semibold text-[#141513] mb-4">Notifikasi</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-medium text-[#141513]">Pengingat Transaksi Berulang</div>
                  <div className="text-xs text-[#9E9C93]">Ingatkan saat transaksi berulang jatuh tempo</div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <div
                    onClick={() => setNotifications(!notifications)}
                    className={`w-10 h-5 rounded-full transition-colors relative ${notifications ? 'bg-[#141513]' : 'bg-[#D0CEC6]'}`}
                  >
                    <div className={`w-3.5 h-3.5 rounded-full absolute top-0.5 transition-transform ${notifications ? 'translate-x-5 bg-[#A7E344]' : 'translate-x-1 bg-white'}`} />
                  </div>
                </label>
              </div>
              <div className="flex items-center justify-between gap-3 opacity-45">
                <div>
                  <div className="text-sm font-medium text-[#141513]">Pengingat Tagihan</div>
                  <div className="text-xs text-[#9E9C93]">Segera hadir</div>
                </div>
                <div className="w-10 h-5 rounded-full bg-[#ECEAE4] shrink-0" />
              </div>
              <div className="flex items-center justify-between gap-3 opacity-45">
                <div>
                  <div className="text-sm font-medium text-[#141513]">Target Tercapai</div>
                  <div className="text-xs text-[#9E9C93]">Segera hadir</div>
                </div>
                <div className="w-10 h-5 rounded-full bg-[#ECEAE4] shrink-0" />
              </div>
            </div>
          </div>

          {/* Data */}
          <div className="fm-card p-5">
            <h3 className="text-sm font-semibold text-[#141513] mb-4">Kelola Data</h3>
            <div className="space-y-3">
              <button
                type="button"
                onClick={handleExportData}
                disabled={loading}
                className="flex items-center gap-3 w-full px-4 py-3 text-sm text-[#141513] bg-[#F4F3EF] border border-[#E6E4DD] rounded-xl hover:bg-[#ECEAE4] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Download size={18} className="text-[#6B6961]" />
                <div className="text-left">
                  <div className="font-semibold text-xs sm:text-sm">Ekspor Data</div>
                  <div className="text-xs text-[#9E9C93]">Download semua data ke CSV</div>
                </div>
              </button>
              {exportMessage && (
                <p role="status" className="text-xs font-medium text-[#356000] bg-[#EEF8D8] px-3 py-2 rounded-xl">
                  {exportMessage}
                </p>
              )}
              <button className="flex items-center gap-3 w-full px-4 py-3 text-sm text-[#F14E23] bg-[#FDECE7]/60 border border-[#F14E23]/40 rounded-xl hover:bg-[#FDECE7] transition-colors">
                <Trash size={18} />
                <div className="text-left">
                  <div className="font-semibold text-xs sm:text-sm">Hapus Semua Data</div>
                  <div className="text-xs text-[#F14E23]/80">Hapus permanen semua data transaksi</div>
                </div>
              </button>
            </div>
          </div>

          {/* Tentang */}
          <div className="fm-card p-5">
            <h3 className="text-sm font-semibold text-[#141513] mb-4">Tentang</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-[#6B6961]">Aplikasi</span>
                <span className="text-[#141513] font-semibold">Finance Monitor</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B6961]">Versi</span>
                <span className="font-mono-num text-[#141513]">1.0.0</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B6961]">Teknologi</span>
                <span className="text-[#141513]">React · Express · SQLite</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
