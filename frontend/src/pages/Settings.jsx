import { useState, useEffect } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import {
  DownloadSimple,
  Trash,
  Warning,
  CaretDown,
  SignOut,
} from '@phosphor-icons/react'
import { useDummy } from '../data/DummyContext'
import { useAuth } from '../context/AuthContext'
import { exportAllDataCSV } from '../utils/exportDataCsv'
import ModalSheet from '../components/ui/ModalSheet'

const SETTINGS_STORAGE_KEY = 'finance_monitor_settings_v1'
const EMPTY_LIST = []

function getInitials(name) {
  const cleaned = String(name || '').trim()
  if (!cleaned) return 'PG'
  const parts = cleaned.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase()
  }
  return cleaned.slice(0, 2).toUpperCase()
}

function loadSavedSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

export default function Settings() {
  const dummy = useDummy() || {}
  const loading = Boolean(dummy.loading)
  const transactions = dummy.transactions ?? EMPTY_LIST
  const wallets = dummy.wallets ?? EMPTY_LIST
  const categories = dummy.categories ?? EMPTY_LIST
  const budgets = dummy.budgets ?? EMPTY_LIST
  const debts = dummy.debts ?? EMPTY_LIST
  const goals = dummy.goals ?? EMPTY_LIST
  const recurring = dummy.recurring ?? EMPTY_LIST
  const templates = dummy.templates ?? EMPTY_LIST
  const {
    deleteTransaction,
    deleteWallet,
    deleteCategory,
    deleteBudget,
    deleteDebt,
    deleteGoal,
    deleteRecurring,
    deleteTemplate,
  } = dummy

  let auth = null
  try {
    auth = useAuth()
  } catch {
    auth = null
  }

  const navigate = useNavigate()
  const outletContext = useOutletContext() || {}
  const { openMobileMenu } = outletContext

  const saved = loadSavedSettings()
  const authUsername = auth?.user?.username || ''
  const defaultName = saved.name || authUsername || 'Pengguna'
  const defaultEmail =
    saved.email ||
    (authUsername
      ? `${authUsername.toLowerCase().replace(/\s+/g, '.')}@financemonitor.id`
      : 'pengguna@email.com')

  const [currency, setCurrency] = useState(saved.currency || 'IDR')
  const [language, setLanguage] = useState(saved.language || 'id')
  const [firstDayOfWeek, setFirstDayOfWeek] = useState(saved.firstDayOfWeek || 'monday')
  const [notifications, setNotifications] = useState(
    saved.notifications !== undefined ? Boolean(saved.notifications) : true
  )

  const [name, setName] = useState(defaultName)
  const [email, setEmail] = useState(defaultEmail)
  const [profileMessage, setProfileMessage] = useState('')
  const [exportMessage, setExportMessage] = useState('')
  const [dataMessage, setDataMessage] = useState('')

  // Mobile Edit Profil sheet
  const [editProfileOpen, setEditProfileOpen] = useState(false)
  const [draftName, setDraftName] = useState(defaultName)
  const [draftEmail, setDraftEmail] = useState(defaultEmail)

  // Delete All confirmation sheet (55:1092)
  const [deleteModalOpen, setDeleteModalOpen] = useState(false)
  const [deleteConfirmText, setDeleteConfirmText] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  useEffect(() => {
    try {
      localStorage.setItem(
        SETTINGS_STORAGE_KEY,
        JSON.stringify({
          currency,
          language,
          firstDayOfWeek,
          notifications,
          name,
          email,
        })
      )
    } catch {
      // ignore storage errors
    }
  }, [currency, language, firstDayOfWeek, notifications, name, email])

  const displayName = name.trim() || authUsername || 'Pengguna'
  const displayEmail = email.trim() || 'pengguna@email.com'
  const initials = getInitials(displayName)

  function handleSaveProfile(e) {
    e.preventDefault()
    const nextName = name.trim() || 'Pengguna'
    const nextEmail = email.trim() || 'pengguna@email.com'
    setName(nextName)
    setEmail(nextEmail)
    setProfileMessage('Perubahan profil tersimpan')
  }

  function openMobileProfileEdit() {
    setDraftName(displayName)
    setDraftEmail(displayEmail)
    setEditProfileOpen(true)
  }

  function handleSaveMobileProfile(e) {
    e.preventDefault()
    const nextName = draftName.trim() || 'Pengguna'
    const nextEmail = draftEmail.trim() || 'pengguna@email.com'
    setName(nextName)
    setEmail(nextEmail)
    setProfileMessage('Perubahan profil tersimpan')
    setEditProfileOpen(false)
  }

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

  function openDeleteModal() {
    setDeleteConfirmText('')
    setDeleteError('')
    setDeleteModalOpen(true)
  }

  function closeDeleteModal() {
    if (deleting) return
    setDeleteModalOpen(false)
    setDeleteConfirmText('')
    setDeleteError('')
  }

  async function deleteEntityBatch(items, deleteFn) {
    if (typeof deleteFn !== 'function' || !Array.isArray(items) || items.length === 0) return
    for (const item of items) {
      if (item?.id !== undefined) {
        await deleteFn(item.id)
      }
    }
  }

  async function handleConfirmDeleteAll(e) {
    e.preventDefault()
    if (deleteConfirmText.trim().toUpperCase() !== 'HAPUS' || deleting) return
    setDeleting(true)
    setDeleteError('')
    try {
      await deleteEntityBatch(transactions, deleteTransaction)
      await Promise.all([
        deleteEntityBatch(budgets, deleteBudget),
        deleteEntityBatch(debts, deleteDebt),
        deleteEntityBatch(goals, deleteGoal),
        deleteEntityBatch(recurring, deleteRecurring),
        deleteEntityBatch(templates, deleteTemplate),
      ])
      await Promise.all([
        deleteEntityBatch(wallets, deleteWallet),
        deleteEntityBatch(categories, deleteCategory),
      ])
      setDeleteModalOpen(false)
      setDeleteConfirmText('')
      setDataMessage('Semua data keuangan berhasil dihapus')
    } catch (err) {
      setDeleteError(err?.message || 'Gagal menghapus sebagian data. Silakan coba lagi.')
    } finally {
      setDeleting(false)
    }
  }

  function handleLogout() {
    auth?.logout?.()
    navigate('/login', { replace: true })
  }

  const canConfirmDelete = deleteConfirmText.trim().toUpperCase() === 'HAPUS' && !deleting

  return (
    <div className="px-4 pt-[18px] pb-6 md:px-9 md:pt-7 md:pb-9 font-sans flex flex-col gap-[12px] md:gap-[22px]">
      {/* Desktop Header (55:910) */}
      <header className="hidden md:flex flex-col gap-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.8px] text-[#8F9089]">
          SISTEM &amp; AKUN
        </p>
        <h1 className="text-[28px] font-bold text-[#141513] tracking-[-0.02em] leading-tight">
          Pengaturan
        </h1>
        <p className="text-[13px] text-[#5F605A]">
          Sesuaikan preferensi tampilan, profil akun, notifikasi, dan cadangan data
        </p>
      </header>

      {/* Mobile Header (55:1010) */}
      <header className="flex md:hidden items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-[38px] h-[38px] rounded-full bg-[#141513] flex items-center justify-center shrink-0">
            <span className="text-[12px] font-bold text-[#A7E344] leading-none">
              {initials}
            </span>
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.6px] text-[#8F9089] leading-tight">
              SISTEM &amp; AKUN
            </p>
            <h1 className="text-[20px] font-bold text-[#141513] leading-tight truncate mt-[2px]">
              Pengaturan
            </h1>
          </div>
        </div>
        <button
          type="button"
          onClick={() => openMobileMenu?.()}
          aria-label="Buka menu"
          className="w-9 h-9 rounded-full bg-white border border-[#E6E4DD] flex items-center justify-center text-[#141513] hover:bg-[#F7F6F2] transition-colors shrink-0 cursor-pointer"
        >
          <span className="flex flex-col gap-[3px] items-start w-[14px]" aria-hidden="true">
            <span className="w-[14px] h-[1.5px] rounded-[1px] bg-[#141513]" />
            <span className="w-[10px] h-[1.5px] rounded-[1px] bg-[#141513]" />
            <span className="w-[14px] h-[1.5px] rounded-[1px] bg-[#141513]" />
          </span>
        </button>
      </header>

      {/* Settings 2-Column Grid (55:914) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-[12px] md:gap-[20px] items-start">
        {/* Column 1: Profil + Preferensi */}
        <div className="flex flex-col gap-[12px] md:gap-[18px]">
          {/* Mobile Obsidian Profile Card (55:1022) */}
          <section
            aria-label="Ringkasan profil"
            className="flex md:hidden items-center justify-between gap-3 bg-[#141513] rounded-[20px] p-4"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-[42px] h-[42px] rounded-full bg-[#262823] flex items-center justify-center text-[#A7E344] font-bold text-[14px] shrink-0">
                {initials}
              </div>
              <div className="min-w-0">
                <p className="text-[15px] font-semibold text-white truncate leading-tight">
                  {displayName}
                </p>
                <p className="text-[11px] text-[#9E9C93] truncate mt-0.5 leading-tight">
                  {displayEmail}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={openMobileProfileEdit}
              className="h-[28px] px-3 rounded-full bg-[#A7E344] text-[#141513] text-[11px] font-semibold hover:bg-[#99d636] transition-colors shrink-0 cursor-pointer"
            >
              Edit
            </button>
          </section>

          {/* Desktop Profil Card (55:917) */}
          <section className="hidden md:flex flex-col gap-4 bg-white border border-[#E6E4DD] rounded-[18px] px-[22px] py-[20px] shadow-[0_1px_2px_rgba(20,21,19,0.04),0_8px_24px_rgba(20,21,19,0.04)]">
            <h2 className="text-[15px] font-semibold text-[#141513]">Profil</h2>
            <div className="bg-[#141513] rounded-[14px] px-4 py-3.5 flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-full bg-[#262823] flex items-center justify-center text-[#A7E344] font-bold text-[15px] shrink-0">
                {initials}
              </div>
              <div className="min-w-0">
                <p className="text-[15px] font-semibold text-white truncate leading-tight">
                  {displayName}
                </p>
                <p className="text-[12px] text-[#9E9C93] truncate mt-0.5 leading-tight">
                  {displayEmail} · Penyimpanan Lokal
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveProfile} className="flex flex-col gap-3.5">
              <div>
                <label
                  htmlFor="settings-profile-name"
                  className="text-[12px] font-medium text-[#5F605A] mb-1.5 block"
                >
                  Nama Lengkap
                </label>
                <input
                  id="settings-profile-name"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value)
                    if (profileMessage) setProfileMessage('')
                  }}
                  placeholder="Nama lengkap"
                  className="w-full h-[42px] px-3.5 text-[13px] text-[#141513] bg-[#F4F3EF] border border-[#E6E4DD] rounded-[12px] focus:outline-none focus:ring-2 focus:ring-[#141513]/15 focus:bg-white transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor="settings-profile-email"
                  className="text-[12px] font-medium text-[#5F605A] mb-1.5 block"
                >
                  Email
                </label>
                <input
                  id="settings-profile-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value)
                    if (profileMessage) setProfileMessage('')
                  }}
                  placeholder="nama@email.com"
                  className="w-full h-[42px] px-3.5 text-[13px] text-[#141513] bg-[#F4F3EF] border border-[#E6E4DD] rounded-[12px] focus:outline-none focus:ring-2 focus:ring-[#141513]/15 focus:bg-white transition-colors"
                />
              </div>

              {profileMessage && (
                <p
                  role="status"
                  className="text-[12px] font-medium text-[#356000] bg-[#EEF9D9] px-3 py-2 rounded-[10px]"
                >
                  {profileMessage}
                </p>
              )}

              <div className="flex items-center justify-between gap-3 pt-0.5">
                <button
                  type="submit"
                  className="h-[38px] px-[18px] text-[13px] font-semibold text-[#FAFAF7] bg-[#141513] rounded-full hover:bg-[#232521] transition-colors cursor-pointer"
                >
                  Simpan Perubahan
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="h-[38px] px-4 text-[12.5px] font-semibold text-[#5F605A] bg-white border border-[#E6E4DD] rounded-full hover:text-[#F14E23] hover:border-[#F14E23]/40 hover:bg-[#FFF0EB]/60 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <SignOut size={15} />
                  <span>Keluar</span>
                </button>
              </div>
            </form>
          </section>

          {/* Preferensi Card (55:935 / 55:1031) */}
          <section className="bg-white border border-[#E6E4DD] rounded-[16px] md:rounded-[18px] px-4 py-3.5 md:px-[22px] md:py-[20px] shadow-[0_1px_2px_rgba(20,21,19,0.04),0_8px_24px_rgba(20,21,19,0.04)] flex flex-col gap-3 md:gap-4">
            <h2 className="text-[13px] md:text-[15px] font-semibold text-[#141513]">Preferensi</h2>

            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <label
                  htmlFor="settings-currency"
                  className="text-[12px] md:text-[13px] font-medium text-[#141513] block"
                >
                  Mata Uang
                </label>
                <p className="hidden md:block text-[11px] text-[#8F9089] mt-0.5">
                  Format tampilan jumlah uang
                </p>
              </div>
              <div className="relative shrink-0">
                <select
                  id="settings-currency"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="appearance-none bg-[#F4F3EF] border border-transparent md:border-[#E6E4DD] rounded-[8px] md:rounded-[10px] h-[28px] md:h-[34px] pl-2.5 md:pl-3 pr-6 md:pr-7 text-[11px] md:text-[12px] font-medium text-[#5F605A] md:text-[#141513] focus:outline-none focus:ring-2 focus:ring-[#141513]/15 cursor-pointer"
                >
                  <option value="IDR">IDR (Rp)</option>
                  <option value="USD">USD ($)</option>
                </select>
                <CaretDown
                  size={11}
                  weight="bold"
                  className="absolute right-2 md:right-2.5 top-1/2 -translate-y-1/2 text-[#5F605A] pointer-events-none"
                  aria-hidden="true"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <label
                  htmlFor="settings-language"
                  className="text-[12px] md:text-[13px] font-medium text-[#141513] block"
                >
                  Bahasa
                </label>
                <p className="hidden md:block text-[11px] text-[#8F9089] mt-0.5">
                  Bahasa antarmuka aplikasi
                </p>
              </div>
              <div className="relative shrink-0">
                <select
                  id="settings-language"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="appearance-none bg-[#F4F3EF] border border-transparent md:border-[#E6E4DD] rounded-[8px] md:rounded-[10px] h-[28px] md:h-[34px] pl-2.5 md:pl-3 pr-6 md:pr-7 text-[11px] md:text-[12px] font-medium text-[#5F605A] md:text-[#141513] focus:outline-none focus:ring-2 focus:ring-[#141513]/15 cursor-pointer"
                >
                  <option value="id">Bahasa Indonesia</option>
                  <option value="en">English</option>
                </select>
                <CaretDown
                  size={11}
                  weight="bold"
                  className="absolute right-2 md:right-2.5 top-1/2 -translate-y-1/2 text-[#5F605A] pointer-events-none"
                  aria-hidden="true"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <label
                  htmlFor="settings-first-day"
                  className="text-[12px] md:text-[13px] font-medium text-[#141513] block"
                >
                  Awal Minggu
                </label>
                <p className="hidden md:block text-[11px] text-[#8F9089] mt-0.5">
                  Hari pertama dalam kalender mingguan
                </p>
              </div>
              <div className="relative shrink-0">
                <select
                  id="settings-first-day"
                  value={firstDayOfWeek}
                  onChange={(e) => setFirstDayOfWeek(e.target.value)}
                  className="appearance-none bg-[#F4F3EF] border border-transparent md:border-[#E6E4DD] rounded-[8px] md:rounded-[10px] h-[28px] md:h-[34px] pl-2.5 md:pl-3 pr-6 md:pr-7 text-[11px] md:text-[12px] font-medium text-[#5F605A] md:text-[#141513] focus:outline-none focus:ring-2 focus:ring-[#141513]/15 cursor-pointer"
                >
                  <option value="monday">Senin</option>
                  <option value="sunday">Minggu</option>
                </select>
                <CaretDown
                  size={11}
                  weight="bold"
                  className="absolute right-2 md:right-2.5 top-1/2 -translate-y-1/2 text-[#5F605A] pointer-events-none"
                  aria-hidden="true"
                />
              </div>
            </div>
          </section>
        </div>

        {/* Column 2: Notifikasi + Kelola Data + Tentang */}
        <div className="flex flex-col gap-[12px] md:gap-[18px]">
          {/* Notifikasi Card (55:961 / 55:1051) */}
          <section className="bg-white border border-[#E6E4DD] rounded-[16px] md:rounded-[18px] px-4 py-3.5 md:px-[22px] md:py-[20px] shadow-[0_1px_2px_rgba(20,21,19,0.04),0_8px_24px_rgba(20,21,19,0.04)] flex flex-col gap-3 md:gap-4">
            <h2 className="text-[13px] md:text-[15px] font-semibold text-[#141513]">Notifikasi</h2>

            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[12px] md:text-[13px] font-medium text-[#141513]">
                  Pengingat Transaksi Berulang
                </div>
                <p className="text-[10px] md:text-[11px] text-[#8F9089] mt-0.5">
                  Ingatkan saat jadwal rutin jatuh tempo
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={notifications}
                aria-label="Pengingat Transaksi Berulang"
                onClick={() => setNotifications((prev) => !prev)}
                className={`w-10 h-[22px] rounded-full p-[3px] transition-colors shrink-0 cursor-pointer flex items-center ${
                  notifications ? 'bg-[#141513]' : 'bg-[#D0CEC6]'
                }`}
              >
                <span
                  className={`w-4 h-4 rounded-full transition-transform ${
                    notifications ? 'translate-x-[18px] bg-[#A7E344]' : 'translate-x-0 bg-white'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 opacity-45">
              <div className="min-w-0">
                <div className="text-[12px] md:text-[13px] font-medium text-[#141513]">
                  Pengingat Tagihan
                </div>
                <p className="text-[10px] md:text-[11px] text-[#8F9089] mt-0.5">Segera hadir</p>
              </div>
              <div
                aria-hidden="true"
                className="w-10 h-[22px] rounded-full bg-[#ECEAE4] p-[3px] flex items-center shrink-0"
              >
                <span className="w-4 h-4 rounded-full bg-white" />
              </div>
            </div>

            <div className="hidden md:flex items-center justify-between gap-3 opacity-45">
              <div className="min-w-0">
                <div className="text-[13px] font-medium text-[#141513]">Target Tercapai</div>
                <p className="text-[11px] text-[#8F9089] mt-0.5">Segera hadir</p>
              </div>
              <div
                aria-hidden="true"
                className="w-10 h-[22px] rounded-full bg-[#ECEAE4] p-[3px] flex items-center shrink-0"
              >
                <span className="w-4 h-4 rounded-full bg-white" />
              </div>
            </div>
          </section>

          {/* Kelola Data Card (55:981 / 55:1065) */}
          <section className="bg-white border border-[#E6E4DD] rounded-[16px] md:rounded-[18px] px-4 py-3.5 md:px-[22px] md:py-[20px] shadow-[0_1px_2px_rgba(20,21,19,0.04),0_8px_24px_rgba(20,21,19,0.04)] flex flex-col gap-3 md:gap-4">
            <h2 className="text-[13px] md:text-[15px] font-semibold text-[#141513]">Kelola Data</h2>

            <button
              type="button"
              onClick={handleExportData}
              disabled={loading}
              className="flex items-center gap-2.5 md:gap-3 w-full px-3 py-2.5 md:px-3.5 md:py-3 bg-[#F4F3EF] border border-transparent md:border-[#E6E4DD] rounded-[12px] md:rounded-[14px] hover:bg-[#ECEAE4] transition-colors text-left cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span className="md:w-[34px] md:h-[34px] md:rounded-[10px] md:bg-white flex items-center justify-center shrink-0 text-[#141513]">
                <DownloadSimple size={15} weight="bold" />
              </span>
              <span className="min-w-0">
                <span className="block text-[12px] md:text-[13px] font-medium md:font-semibold text-[#141513]">
                  Ekspor Semua Data (CSV)
                </span>
                <span className="hidden md:block text-[11px] text-[#8F9089] mt-0.5">
                  Unduh arsip transaksi, dompet, &amp; anggaran
                </span>
              </span>
            </button>

            {exportMessage && (
              <p
                role="status"
                className="text-[12px] font-medium text-[#356000] bg-[#EEF9D9] px-3 py-2 rounded-[10px]"
              >
                {exportMessage}
              </p>
            )}

            <button
              type="button"
              onClick={openDeleteModal}
              disabled={loading}
              className="flex items-center gap-2.5 md:gap-3 w-full px-3 py-2.5 md:px-3.5 md:py-3 bg-[#FDECE7]/65 md:bg-[#FDECE7]/55 border border-[#F14E23] rounded-[12px] md:rounded-[14px] hover:bg-[#FDECE7] transition-colors text-left cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span className="md:w-[34px] md:h-[34px] md:rounded-[10px] md:bg-[#FDECE7] flex items-center justify-center shrink-0 text-[#F14E23]">
                <Trash size={15} weight="bold" />
              </span>
              <span className="min-w-0">
                <span className="block text-[12px] md:text-[13px] font-semibold text-[#F14E23]">
                  Hapus Semua Data
                </span>
                <span className="hidden md:block text-[11px] text-[#B93815] mt-0.5">
                  Hapus permanen semua catatan keuangan
                </span>
              </span>
            </button>

            {dataMessage && (
              <p
                role="status"
                className="text-[12px] font-medium text-[#356000] bg-[#EEF9D9] px-3 py-2 rounded-[10px]"
              >
                {dataMessage}
              </p>
            )}
          </section>

          {/* Tentang Card (55:997 / 55:1075) */}
          <section className="bg-white border border-[#E6E4DD] rounded-[16px] md:rounded-[18px] px-4 py-3.5 md:px-[22px] md:py-[20px] shadow-[0_1px_2px_rgba(20,21,19,0.04),0_8px_24px_rgba(20,21,19,0.04)] flex flex-col gap-3 md:gap-4">
            <h2 className="text-[13px] md:text-[15px] font-semibold text-[#141513]">Tentang</h2>

            {/* Desktop rows */}
            <div className="hidden md:flex flex-col gap-4 text-[13px]">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#5F605A]">Aplikasi</span>
                <span className="text-[#141513] font-medium">Finance Monitor</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#5F605A]">Versi</span>
                <span className="font-mono-num text-[#141513] font-medium">1.0.0</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#5F605A]">Teknologi</span>
                <span className="text-[#141513] font-medium">React · Express · SQLite</span>
              </div>
            </div>

            {/* Mobile compact row */}
            <div className="flex md:hidden items-center justify-between gap-3">
              <span className="text-[12px] font-medium text-[#141513]">
                Finance Monitor · v1.0.0
              </span>
              <span className="text-[11px] text-[#8F9089]">React · SQLite</span>
            </div>
          </section>
        </div>
      </div>

      {/* Mobile Edit Profil Sheet */}
      <ModalSheet
        open={editProfileOpen}
        onClose={() => setEditProfileOpen(false)}
        title="Edit Profil"
        subtitle="Perbarui nama tampilan dan email akun"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSaveMobileProfile} className="flex flex-col gap-3.5">
          <div>
            <label
              htmlFor="mobile-profile-name"
              className="text-[12px] font-medium text-[#5F605A] mb-1.5 block"
            >
              Nama Lengkap
            </label>
            <input
              id="mobile-profile-name"
              type="text"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              placeholder="Nama lengkap"
              className="w-full h-[42px] px-3.5 text-[13px] text-[#141513] bg-white border border-[#E6E4DD] rounded-[12px] focus:outline-none focus:ring-2 focus:ring-[#141513]/15"
            />
          </div>

          <div>
            <label
              htmlFor="mobile-profile-email"
              className="text-[12px] font-medium text-[#5F605A] mb-1.5 block"
            >
              Email
            </label>
            <input
              id="mobile-profile-email"
              type="email"
              value={draftEmail}
              onChange={(e) => setDraftEmail(e.target.value)}
              placeholder="nama@email.com"
              className="w-full h-[42px] px-3.5 text-[13px] text-[#141513] bg-white border border-[#E6E4DD] rounded-[12px] focus:outline-none focus:ring-2 focus:ring-[#141513]/15"
            />
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => setEditProfileOpen(false)}
              className="flex-1 h-[42px] px-4 rounded-full bg-white border border-[#E6E4DD] text-[13px] font-medium text-[#141513] hover:bg-[#F7F6F2] transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="flex-1 h-[42px] px-4 rounded-full bg-[#141513] text-[#FAFAF7] text-[13px] font-semibold hover:bg-[#232521] transition-colors cursor-pointer"
            >
              Simpan Perubahan
            </button>
          </div>

          <div className="pt-2 border-t border-[#E6E4DD]">
            <button
              type="button"
              onClick={handleLogout}
              className="w-full h-[40px] px-4 rounded-full bg-[#FDECE7]/70 border border-[#F14E23]/40 text-[#F14E23] text-[12.5px] font-semibold hover:bg-[#FDECE7] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <SignOut size={15} weight="bold" />
              <span>Keluar Akun</span>
            </button>
          </div>
        </form>
      </ModalSheet>

      {/* Sheet Konfirmasi Hapus Data (55:1092) */}
      <ModalSheet
        open={deleteModalOpen}
        onClose={closeDeleteModal}
        title="Hapus Semua Data?"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleConfirmDeleteAll} className="flex flex-col gap-[14px]">
          <div className="bg-[#FDECE7] border border-[#F14E23] rounded-[14px] p-[14px] flex items-start gap-3">
            <div className="w-[34px] h-[34px] rounded-[10px] bg-white flex items-center justify-center text-[#F14E23] shrink-0">
              <Warning size={16} weight="bold" />
            </div>
            <p className="text-[12px] font-medium text-[#8F290E] leading-snug">
              Semua transaksi, dompet, anggaran, target, &amp; hutang akan terhapus permanen dan
              tidak bisa dikembalikan.
            </p>
          </div>

          <div className="bg-white border border-[#E6E4DD] rounded-[12px] px-[14px] py-[10px] text-center">
            <p className="text-[11px] font-medium text-[#5F605A] font-mono-num">
              {transactions.length} transaksi · {wallets.length} dompet · {debts.length} catatan
              hutang · {goals.length} target
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="delete-confirm-input"
              className="text-[12px] font-medium text-[#5F605A]"
            >
              Ketik &quot;HAPUS&quot; untuk konfirmasi
            </label>
            <input
              id="delete-confirm-input"
              type="text"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder="HAPUS"
              autoComplete="off"
              className="w-full h-[42px] px-[14px] bg-white border border-[#E6E4DD] rounded-[12px] font-mono-num text-[13px] font-medium text-[#F14E23] placeholder:text-[#8F9089]/60 focus:outline-none focus:ring-2 focus:ring-[#F14E23]/25"
            />
          </div>

          {deleteError && (
            <p role="alert" className="text-[12px] font-medium text-[#F14E23]">
              {deleteError}
            </p>
          )}

          <div className="flex items-center gap-[10px]">
            <button
              type="button"
              onClick={closeDeleteModal}
              disabled={deleting}
              className="flex-1 h-[42px] px-4 rounded-full bg-white border border-[#E6E4DD] text-[13px] font-medium text-[#141513] hover:bg-[#F7F6F2] transition-colors cursor-pointer disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={!canConfirmDelete}
              className="flex-1 h-[42px] px-4 rounded-full bg-[#F14E23] text-[#FAFAF7] text-[13px] font-semibold shadow-[0_6px_16px_rgba(241,78,35,0.24)] hover:bg-[#DC4118] transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              {deleting ? 'Menghapus...' : 'Hapus Permanen'}
            </button>
          </div>
        </form>
      </ModalSheet>
    </div>
  )
}
