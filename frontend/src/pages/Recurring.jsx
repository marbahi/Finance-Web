import { useState, useMemo } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  Plus,
  PencilSimple,
  Trash,
  Repeat,
  Pause,
  Play,
  CaretDown,
} from '@phosphor-icons/react'
import { useDummy } from '../data/DummyContext'
import { useAuth } from '../context/AuthContext'
import ModalSheet from '../components/ui/ModalSheet'
import SegmentedControl from '../components/ui/SegmentedControl'

const EMPTY_LIST = []

const FREQUENCIES = [
  { key: 'daily', label: 'Harian' },
  { key: 'weekly', label: 'Mingguan' },
  { key: 'monthly', label: 'Bulanan' },
  { key: 'yearly', label: 'Tahunan' },
]

const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
]

function formatRp(n) {
  const num = Math.abs(Math.round(Number(n) || 0))
  return 'Rp ' + num.toLocaleString('id-ID')
}

function formatCompactRp(n) {
  const abs = Math.abs(Number(n) || 0)
  if (abs >= 1_000_000_000) {
    const val = (abs / 1_000_000_000).toFixed(2).replace('.', ',')
    return `Rp ${val}M`
  }
  if (abs >= 1_000_000) {
    const val = (abs / 1_000_000).toFixed(2).replace('.', ',')
    return `Rp ${val}jt`
  }
  if (abs >= 1_000) {
    return `Rp ${Math.round(abs / 1_000)}rb`
  }
  return `Rp ${Math.round(abs).toLocaleString('id-ID')}`
}

function formatShortDate(dateStr) {
  if (!dateStr) return '—'
  const parts = String(dateStr).slice(0, 10).split('-')
  if (parts.length === 3) {
    const year = Number(parts[0])
    const monthIdx = Number(parts[1]) - 1
    const day = Number(parts[2])
    if (!Number.isNaN(year) && monthIdx >= 0 && monthIdx < 12 && !Number.isNaN(day)) {
      return `${day} ${SHORT_MONTHS[monthIdx]} ${year}`
    }
  }
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return String(dateStr)
  return `${d.getDate()} ${SHORT_MONTHS[d.getMonth()]} ${d.getFullYear()}`
}

function getInitials(name) {
  const cleaned = String(name || '').trim()
  if (!cleaned) return 'PG'
  const parts = cleaned.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase()
  }
  return cleaned.slice(0, 2).toUpperCase()
}

function getMonthlyMultiplier(frequency) {
  if (frequency === 'yearly') return 1 / 12
  if (frequency === 'weekly') return 4.33
  if (frequency === 'daily') return 30
  return 1
}

function freqLabel(f) {
  return FREQUENCIES.find((fr) => fr.key === f)?.label || f
}

export default function Recurring() {
  const dummy = useDummy() || {}
  const loading = Boolean(dummy.loading)
  const recurring = dummy.recurring ?? EMPTY_LIST
  const categories = dummy.categories ?? EMPTY_LIST
  const wallets = dummy.wallets ?? EMPTY_LIST
  const { createRecurring, updateRecurring, deleteRecurring, toggleRecurring } = dummy

  let auth = null
  try {
    auth = useAuth()
  } catch {
    auth = null
  }

  const outletContext = useOutletContext() || {}
  const { openMobileMenu } = outletContext

  const [showModal, setShowModal] = useState(false)
  const [editId, setEditId] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [filterType, setFilterType] = useState('all')
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [formError, setFormError] = useState('')
  const [deleteError, setDeleteError] = useState('')
  const [actionError, setActionError] = useState('')

  const categoryList = useMemo(() => categories.map((c) => c.name), [categories])
  const walletList = useMemo(() => wallets.map((w) => w.name), [wallets])

  const [form, setForm] = useState({
    name: '',
    type: 'expense',
    amount: '',
    category: categoryList[0] || '',
    wallet: walletList[0] || '',
    frequency: 'monthly',
    nextDate: '',
    note: '',
  })

  const displayName = auth?.user?.username || 'Pengguna'
  const initials = getInitials(displayName)

  const summary = useMemo(() => {
    const activeItems = recurring.filter((i) => i.status === 'active')
    const pausedItems = recurring.filter((i) => i.status === 'paused')
    const activeIncomeItems = activeItems.filter((i) => i.type === 'income')
    const activeExpenseItems = activeItems.filter((i) => i.type !== 'income')

    const monthlyIncome = activeIncomeItems.reduce(
      (sum, i) => sum + (Number(i.amount) || 0) * getMonthlyMultiplier(i.frequency),
      0
    )
    const monthlyExpense = activeExpenseItems.reduce(
      (sum, i) => sum + (Number(i.amount) || 0) * getMonthlyMultiplier(i.frequency),
      0
    )
    const netMonthly = monthlyIncome - monthlyExpense

    let incomeSubtitle = 'Belum ada pemasukan aktif'
    if (activeIncomeItems.length === 1) {
      const first = activeIncomeItems[0]
      incomeSubtitle = first.note
        ? `${first.name} · ${first.note}`
        : `${first.name} · ${first.wallet || first.category || 'Rutin'}`
    } else if (activeIncomeItems.length > 1) {
      incomeSubtitle = `${activeIncomeItems.length} sumber pemasukan aktif`
    }

    const expenseSubtitle =
      activeExpenseItems.length > 0
        ? `${activeExpenseItems.length} tagihan & langganan aktif`
        : 'Belum ada tagihan aktif'

    return {
      activeCount: activeItems.length,
      pausedCount: pausedItems.length,
      monthlyIncome,
      monthlyExpense,
      netMonthly,
      incomeSubtitle,
      expenseSubtitle,
    }
  }, [recurring])

  const filtered = useMemo(
    () =>
      recurring.filter((i) => {
        if (filterType === 'active') return i.status === 'active'
        if (filterType === 'paused') return i.status === 'paused'
        return true
      }),
    [recurring, filterType]
  )

  const categoryOptions = useMemo(() => {
    if (form.category && !categoryList.includes(form.category)) {
      return [form.category, ...categoryList]
    }
    return categoryList
  }, [categoryList, form.category])

  const walletOptions = useMemo(() => {
    if (form.wallet && !walletList.includes(form.wallet)) {
      return [form.wallet, ...walletList]
    }
    return walletList
  }, [walletList, form.wallet])

  function openAdd() {
    setEditId(null)
    setFormError('')
    setForm({
      name: '',
      type: 'expense',
      amount: '',
      category: categoryList[0] || '',
      wallet: walletList[0] || '',
      frequency: 'monthly',
      nextDate: new Date().toISOString().slice(0, 10),
      note: '',
    })
    setShowModal(true)
  }

  function openEdit(item) {
    setEditId(item.id)
    setFormError('')
    setForm({
      name: item.name || '',
      type: item.type || 'expense',
      amount: String(item.amount ?? ''),
      category: item.category || categoryList[0] || '',
      wallet: item.wallet || walletList[0] || '',
      frequency: item.frequency || 'monthly',
      nextDate: item.nextDate || '',
      note: item.note || '',
    })
    setShowModal(true)
  }

  async function save(e) {
    if (e) e.preventDefault()
    const trimmedName = form.name.trim()
    const parsedAmount = parseInt(form.amount, 10) || 0

    if (!trimmedName) {
      setFormError('Nama transaksi berulang wajib diisi.')
      return
    }
    if (parsedAmount <= 0) {
      setFormError('Jumlah harus lebih dari Rp 0.')
      return
    }

    const existing = editId ? recurring.find((i) => i.id === editId) : null
    const data = {
      name: trimmedName,
      type: form.type,
      amount: parsedAmount,
      category: form.category,
      wallet: form.wallet,
      frequency: form.frequency,
      nextDate: form.nextDate,
      note: form.note.trim(),
      status: existing?.status || 'active',
    }

    setSaving(true)
    setFormError('')
    try {
      if (editId) {
        await updateRecurring?.(editId, data)
      } else {
        await createRecurring?.(data)
      }
      setShowModal(false)
    } catch (err) {
      setFormError(err?.message || 'Gagal menyimpan transaksi berulang.')
    } finally {
      setSaving(false)
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    setDeleteError('')
    try {
      await deleteRecurring?.(deleteTarget.id)
      setDeleteTarget(null)
    } catch (err) {
      setDeleteError(err?.message || 'Gagal menghapus transaksi berulang.')
    } finally {
      setDeleting(false)
    }
  }

  async function toggleStatus(id) {
    setActionError('')
    try {
      await toggleRecurring?.(id)
    } catch (err) {
      setActionError(err?.message || 'Gagal mengubah status transaksi berulang.')
    }
  }

  if (loading) {
    return (
      <div className="px-4 py-6 md:px-9 md:py-7 font-sans flex items-center justify-center min-h-[60vh]">
        <div className="text-sm text-[#8F9089]">Memuat data...</div>
      </div>
    )
  }

  const netRounded = Math.round(summary.netMonthly)
  const netFormatted =
    netRounded > 0
      ? `+${formatRp(netRounded)}`
      : netRounded < 0
      ? `-${formatRp(Math.abs(netRounded))}`
      : formatRp(0)

  const filterOptions = [
    { key: 'all', label: 'Semua', count: recurring.length },
    { key: 'active', label: 'Aktif', count: summary.activeCount },
    { key: 'paused', label: 'Dijeda', count: summary.pausedCount },
  ]

  return (
    <div className="px-4 pt-[18px] pb-6 md:px-9 md:pt-7 md:pb-9 font-sans space-y-3 md:space-y-5">
      {/* Desktop Header (42:766) */}
      <div className="hidden md:flex items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.8px] text-[#8F9089]">
            OTOMATISASI JADWAL
          </p>
          <h1 className="text-[28px] font-bold text-[#141513] tracking-[-0.02em] leading-tight mt-1">
            Transaksi Berulang
          </h1>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="h-[40px] px-[18px] text-[13px] font-semibold fm-cta-vermilion inline-flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <Plus size={15} weight="bold" />
          <span>Tambah Berulang</span>
        </button>
      </div>

      {/* Mobile Header (42:946) */}
      <div className="flex md:hidden items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="w-[38px] h-[38px] rounded-full bg-[#141513] flex items-center justify-center shrink-0"
            aria-hidden="true"
          >
            <span className="text-[12px] font-bold text-[#A7E344] leading-none">
              {initials}
            </span>
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.6px] text-[#8F9089] truncate">
              {summary.activeCount} AKTIF · {summary.pausedCount} DIJEDA
            </p>
            <h1 className="text-[18px] font-bold text-[#141513] leading-tight truncate mt-0.5">
              Transaksi Berulang
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => openMobileMenu?.()}
            aria-label="Buka menu"
            className="w-9 h-9 rounded-full bg-white border border-[#E6E4DD] flex items-center justify-center text-[#141513] hover:bg-[#F7F6F2] transition-colors cursor-pointer"
          >
            <span className="flex flex-col gap-[3px] items-start w-[14px]" aria-hidden="true">
              <span className="w-[14px] h-[1.5px] rounded-[1px] bg-[#141513]" />
              <span className="w-[10px] h-[1.5px] rounded-[1px] bg-[#141513]" />
              <span className="w-[14px] h-[1.5px] rounded-[1px] bg-[#141513]" />
            </span>
          </button>
          <button
            type="button"
            onClick={openAdd}
            aria-label="Tambah Berulang"
            className="w-9 h-9 rounded-full fm-cta-vermilion flex items-center justify-center cursor-pointer"
          >
            <Plus size={16} weight="bold" />
          </button>
        </div>
      </div>

      {/* Desktop 3-Column KPI Row (42:772) */}
      <div className="hidden md:grid md:grid-cols-3 gap-4">
        <div className="bg-[#141513] rounded-[18px] px-5 py-[18px] flex flex-col gap-1.5 border border-white/8 shadow-[0_12px_28px_-8px_rgba(20,21,19,0.22)]">
          <span className="text-[12px] font-medium text-[#9E9C93]">
            Arus Bersih Rutin / Bln
          </span>
          <div className="font-mono-num text-[24px] font-medium text-[#FAFAF7] leading-tight">
            {netFormatted}
          </div>
          <span className="text-[12px] font-medium text-[#A7E344]">
            {summary.activeCount} transaksi aktif · {summary.pausedCount} dijeda
          </span>
        </div>

        <div className="fm-card rounded-[18px] px-5 py-[18px] flex flex-col gap-1.5">
          <span className="text-[12px] font-medium text-[#6B6961]">
            Pemasukan Rutin
          </span>
          <div className="font-mono-num text-[24px] font-medium text-[#356000] leading-tight">
            {summary.monthlyIncome > 0 ? `+${formatRp(summary.monthlyIncome)}` : formatRp(0)}
          </div>
          <span className="text-[12px] font-medium text-[#6B6961] truncate">
            {summary.incomeSubtitle}
          </span>
        </div>

        <div className="fm-card rounded-[18px] px-5 py-[18px] flex flex-col gap-1.5">
          <span className="text-[12px] font-medium text-[#6B6961]">
            Pengeluaran Rutin
          </span>
          <div className="font-mono-num text-[24px] font-medium text-[#F14E23] leading-tight">
            {summary.monthlyExpense > 0 ? `-${formatRp(summary.monthlyExpense)}` : formatRp(0)}
          </div>
          <span className="text-[12px] font-medium text-[#6B6961] truncate">
            {summary.expenseSubtitle}
          </span>
        </div>
      </div>

      {/* Mobile Obsidian Hero Card (42:962) */}
      <div className="md:hidden bg-[#141513] rounded-[20px] p-[18px] flex flex-col gap-3 border border-white/8 shadow-[0_12px_28px_-8px_rgba(20,21,19,0.22)]">
        <div className="flex flex-col gap-1">
          <span className="text-[12px] font-medium text-[#9E9C93]">
            Arus bersih rutin / bln · {summary.activeCount} aktif
          </span>
          <div className="font-mono-num text-[26px] font-medium text-white leading-tight">
            {netFormatted}
          </div>
        </div>
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-0.5 min-w-0">
            <span className="text-[11px] text-[#9E9C93]">Pemasukan Rutin</span>
            <span className="font-mono-num text-[14px] font-medium text-[#A7E344]">
              {summary.monthlyIncome > 0
                ? `+${formatCompactRp(summary.monthlyIncome)}`
                : formatCompactRp(0)}
            </span>
          </div>
          <div className="flex flex-col gap-0.5 min-w-0 text-right">
            <span className="text-[11px] text-[#9E9C93]">Pengeluaran Rutin</span>
            <span className="font-mono-num text-[14px] font-medium text-[#F14E23]">
              {summary.monthlyExpense > 0
                ? `-${formatCompactRp(summary.monthlyExpense)}`
                : formatCompactRp(0)}
            </span>
          </div>
        </div>
      </div>

      {/* Filter Pills + Helper Text (42:785 / 42:973) */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap" role="tablist" aria-label="Filter status transaksi berulang">
          {filterOptions.map((f) => {
            const active = filterType === f.key
            return (
              <button
                key={f.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilterType(f.key)}
                className={`h-[30px] md:h-[32px] px-3 md:px-3.5 rounded-full text-[11px] md:text-[12px] inline-flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#141513] text-white font-semibold'
                    : 'bg-white border border-[#E6E4DD] text-[#5F605A] hover:text-[#141513] font-medium'
                }`}
              >
                <span>{f.label}</span>
                <span>({f.count})</span>
              </button>
            )
          })}
        </div>
        <p className="hidden md:block text-[12px] text-[#8F9089]">
          Klik jeda / putar untuk mengatur eksekusi otomatis
        </p>
      </div>

      {actionError && (
        <div className="px-4 py-2.5 rounded-[12px] bg-[#FFF0EB] border border-[#F14E23]/25 text-xs font-medium text-[#F14E23]">
          {actionError}
        </div>
      )}

      {/* Recurring Items List (42:794 / 42:980) */}
      <div className="space-y-2.5 md:space-y-3">
        {filtered.map((item) => {
          const isPaused = item.status === 'paused'
          const isIncome = item.type === 'income'
          const badgeStyle = isPaused
            ? 'bg-[#ECEAE4] text-[#6B6961]'
            : isIncome
            ? 'bg-[#EEF8D8] text-[#356000]'
            : 'bg-[#FDECE7] text-[#F14E23]'

          return (
            <div
              key={item.id}
              className={`bg-white border border-[#E6E4DD] rounded-[16px] shadow-[0_1px_2px_rgba(20,21,19,0.04),0_8px_24px_rgba(20,21,19,0.04)] px-[14px] py-[12px] md:px-5 md:py-4 transition-opacity ${
                isPaused ? 'opacity-65' : ''
              }`}
            >
              <div className="grid grid-cols-[1fr_auto] md:grid-cols-[1fr_auto_auto] items-center gap-x-3 gap-y-2 md:gap-x-[18px]">
                {/* Left Info */}
                <div className="col-start-1 row-start-1 flex items-center gap-2.5 md:gap-3.5 min-w-0">
                  <div
                    className={`w-[34px] h-[34px] md:w-10 md:h-10 rounded-[10px] md:rounded-[12px] flex items-center justify-center shrink-0 ${badgeStyle}`}
                  >
                    <Repeat size={16} weight="bold" />
                  </div>
                  <div className="min-w-0 flex flex-col gap-[2px] md:gap-[3px]">
                    <div className="flex items-center gap-1.5 md:gap-2 min-w-0">
                      <span className="text-[13px] md:text-[14px] font-semibold text-[#141513] truncate">
                        {item.name}
                      </span>
                      {isPaused && (
                        <span className="text-[10px] font-semibold text-[#5F605A] bg-[#F7F6F2] px-[7px] py-[2px] rounded-full shrink-0 leading-none">
                          Dijeda
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] md:text-[12px] text-[#8F9089] truncate">
                      {freqLabel(item.frequency)} · {item.category || 'Umum'} · {item.wallet || '-'}
                      {item.note && <span className="hidden md:inline"> · {item.note}</span>}
                    </p>
                  </div>
                </div>

                {/* Amount & Next Date */}
                <div className="col-span-2 md:col-span-1 md:col-start-2 md:row-start-1 flex md:flex-col items-center md:items-end justify-between md:justify-center gap-2 md:gap-[2px]">
                  <div
                    className={`font-mono-num text-[15px] font-medium ${
                      isIncome ? 'text-[#356000]' : 'text-[#F14E23]'
                    }`}
                  >
                    {isIncome ? '+' : '-'}
                    {formatRp(item.amount)}
                  </div>
                  <div className="text-[11px] text-[#8F9089] whitespace-nowrap">
                    Berikutnya: {formatShortDate(item.nextDate)}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="col-start-2 row-start-1 md:col-start-3 md:row-start-1 flex items-center gap-1.5 md:gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleStatus(item.id)}
                    aria-label={isPaused ? `Aktifkan ${item.name}` : `Jeda ${item.name}`}
                    title={isPaused ? 'Aktifkan' : 'Jeda'}
                    className="w-[26px] h-[26px] md:w-[30px] md:h-[30px] rounded-[7px] md:rounded-[8px] bg-[#F4F3EF] hover:bg-[#ECEAE4] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    {isPaused ? (
                      <Play size={12} weight="fill" className="text-[#356000]" />
                    ) : (
                      <Pause size={12} weight="fill" className="text-[#5F605A]" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    aria-label={`Edit ${item.name}`}
                    title="Edit"
                    className="p-1.5 rounded-[8px] text-[#8F9089] hover:text-[#141513] hover:bg-[#F7F6F2] transition-colors cursor-pointer"
                  >
                    <PencilSimple size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDeleteError('')
                      setDeleteTarget(item)
                    }}
                    aria-label={`Hapus ${item.name}`}
                    title="Hapus"
                    className="p-1.5 rounded-[8px] text-[#8F9089] hover:text-[#F14E23] hover:bg-[#FFF0EB] transition-colors cursor-pointer"
                  >
                    <Trash size={15} />
                  </button>
                </div>
              </div>
            </div>
          )
        })}

        {filtered.length === 0 && (
          <div className="fm-card px-5 py-12 text-center flex flex-col items-center gap-2.5">
            <div className="w-11 h-11 rounded-[14px] bg-[#F7F6F2] border border-[#E6E4DD] flex items-center justify-center text-[#8F9089]">
              <Repeat size={20} weight="bold" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#141513]">
                {filterType === 'all'
                  ? 'Belum ada transaksi berulang'
                  : filterType === 'active'
                  ? 'Tidak ada transaksi aktif'
                  : 'Tidak ada transaksi yang dijeda'}
              </p>
              <p className="text-xs text-[#8F9089] mt-0.5">
                {filterType === 'all'
                  ? 'Jadwalkan pemasukan atau tagihan rutin agar tercatat otomatis.'
                  : 'Ubah filter untuk melihat jadwal lainnya.'}
              </p>
            </div>
            {filterType === 'all' && (
              <button
                type="button"
                onClick={openAdd}
                className="mt-1 px-4 py-2 text-xs font-semibold fm-cta-vermilion inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus size={14} weight="bold" />
                <span>Tambah Berulang</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Add / Edit ModalSheet (42:1099) */}
      <ModalSheet
        open={showModal}
        onClose={() => !saving && setShowModal(false)}
        title={editId ? 'Edit Transaksi Berulang' : 'Tambah Transaksi Berulang'}
        maxWidth="max-w-[460px]"
      >
        <form onSubmit={save} className="space-y-3">
          {formError && (
            <div className="px-3.5 py-2.5 rounded-[12px] bg-[#FFF0EB] border border-[#F14E23]/25 text-xs font-medium text-[#F14E23]">
              {formError}
            </div>
          )}

          <div>
            <label
              htmlFor="recurring-name"
              className="text-[12px] font-medium text-[#5F605A] mb-[5px] block"
            >
              Nama
            </label>
            <input
              id="recurring-name"
              type="text"
              placeholder="Contoh: Netflix, Gaji"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="w-full h-[42px] px-3.5 text-[13px] text-[#141513] bg-white border border-[#E6E4DD] rounded-[14px] focus:outline-none focus:ring-2 focus:ring-[#141513]/15"
            />
          </div>

          <div>
            <span className="text-[12px] font-medium text-[#5F605A] mb-[5px] block">
              Tipe
            </span>
            <SegmentedControl
              options={[
                { value: 'expense', label: 'Pengeluaran' },
                { value: 'income', label: 'Pemasukan' },
              ]}
              value={form.type}
              onChange={(val) => setForm((f) => ({ ...f, type: val }))}
              variant="vermilion"
              fullWidth
              ariaLabel="Tipe transaksi berulang"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="recurring-amount"
                className="text-[12px] font-medium text-[#5F605A] mb-[5px] block"
              >
                Jumlah (Rp)
              </label>
              <div className="h-[42px] px-3.5 bg-white border border-[#E6E4DD] rounded-[14px] flex items-center gap-1.5 focus-within:ring-2 focus-within:ring-[#141513]/15">
                <span className="text-[13px] font-mono-num font-medium text-[#8F9089] select-none">
                  Rp
                </span>
                <input
                  id="recurring-amount"
                  type="number"
                  min="0"
                  placeholder="0"
                  value={form.amount}
                  onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                  className="w-full bg-transparent text-[13px] font-mono-num font-medium text-[#141513] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="recurring-frequency"
                className="text-[12px] font-medium text-[#5F605A] mb-[5px] block"
              >
                Frekuensi
              </label>
              <div className="relative">
                <select
                  id="recurring-frequency"
                  value={form.frequency}
                  onChange={(e) => setForm((f) => ({ ...f, frequency: e.target.value }))}
                  className="w-full h-[42px] pl-3.5 pr-8 text-[13px] text-[#141513] bg-white border border-[#E6E4DD] rounded-[14px] appearance-none focus:outline-none focus:ring-2 focus:ring-[#141513]/15 cursor-pointer"
                >
                  {FREQUENCIES.map((f) => (
                    <option key={f.key} value={f.key}>
                      {f.label}
                    </option>
                  ))}
                </select>
                <CaretDown
                  size={14}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#5F605A]"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="recurring-category"
                className="text-[12px] font-medium text-[#5F605A] mb-[5px] block"
              >
                Kategori
              </label>
              <div className="relative">
                <select
                  id="recurring-category"
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                  className="w-full h-[42px] pl-3.5 pr-8 text-[13px] text-[#141513] bg-white border border-[#E6E4DD] rounded-[14px] appearance-none focus:outline-none focus:ring-2 focus:ring-[#141513]/15 cursor-pointer"
                >
                  {categoryOptions.length === 0 ? (
                    <option value="">Tidak ada kategori</option>
                  ) : (
                    categoryOptions.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))
                  )}
                </select>
                <CaretDown
                  size={14}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#5F605A]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="recurring-wallet"
                className="text-[12px] font-medium text-[#5F605A] mb-[5px] block"
              >
                Dompet
              </label>
              <div className="relative">
                <select
                  id="recurring-wallet"
                  value={form.wallet}
                  onChange={(e) => setForm((f) => ({ ...f, wallet: e.target.value }))}
                  className="w-full h-[42px] pl-3.5 pr-8 text-[13px] text-[#141513] bg-white border border-[#E6E4DD] rounded-[14px] appearance-none focus:outline-none focus:ring-2 focus:ring-[#141513]/15 cursor-pointer"
                >
                  {walletOptions.length === 0 ? (
                    <option value="">Tidak ada dompet</option>
                  ) : (
                    walletOptions.map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))
                  )}
                </select>
                <CaretDown
                  size={14}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#5F605A]"
                />
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="recurring-nextdate"
              className="text-[12px] font-medium text-[#5F605A] mb-[5px] block"
            >
              Tanggal Berikutnya
            </label>
            <input
              id="recurring-nextdate"
              type="date"
              value={form.nextDate}
              onChange={(e) => setForm((f) => ({ ...f, nextDate: e.target.value }))}
              className="w-full h-[42px] px-3.5 text-[13px] text-[#141513] bg-white border border-[#E6E4DD] rounded-[14px] focus:outline-none focus:ring-2 focus:ring-[#141513]/15"
            />
          </div>

          <div>
            <label
              htmlFor="recurring-note"
              className="text-[12px] font-medium text-[#5F605A] mb-[5px] block"
            >
              Catatan <span className="text-[#8F9089] font-normal">(opsional)</span>
            </label>
            <input
              id="recurring-note"
              type="text"
              placeholder="Catatan tambahan"
              value={form.note}
              onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
              className="w-full h-[42px] px-3.5 text-[13px] text-[#141513] bg-white border border-[#E6E4DD] rounded-[14px] focus:outline-none focus:ring-2 focus:ring-[#141513]/15"
            />
          </div>

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              disabled={saving}
              className="flex-1 h-[42px] px-4 rounded-full bg-white border border-[#E6E4DD] text-[13px] font-medium text-[#141513] hover:bg-[#F7F6F2] transition-colors cursor-pointer disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 h-[42px] px-4 rounded-full fm-cta-vermilion text-[13px] font-semibold cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Menyimpan...' : editId ? 'Simpan Perubahan' : 'Simpan Berulang'}
            </button>
          </div>
        </form>
      </ModalSheet>

      {/* Delete Confirmation ModalSheet */}
      <ModalSheet
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Hapus Transaksi Berulang?"
        maxWidth="max-w-sm"
      >
        <div className="space-y-4">
          <p className="text-[13px] text-[#5F605A] leading-relaxed">
            Jadwal <span className="font-semibold text-[#141513]">{deleteTarget?.name}</span> akan
            dihapus permanen dan tidak dapat dikembalikan.
          </p>
          {deleteError && (
            <div className="px-3.5 py-2.5 rounded-[12px] bg-[#FFF0EB] border border-[#F14E23]/25 text-xs font-medium text-[#F14E23]">
              {deleteError}
            </div>
          )}
          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
              className="flex-1 h-[40px] px-4 rounded-full bg-white border border-[#E6E4DD] text-[13px] font-medium text-[#141513] hover:bg-[#F7F6F2] transition-colors cursor-pointer disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={confirmDelete}
              disabled={deleting}
              className="flex-1 h-[40px] px-4 rounded-full fm-cta-vermilion text-[13px] font-semibold cursor-pointer disabled:opacity-50"
            >
              {deleting ? 'Menghapus...' : 'Hapus'}
            </button>
          </div>
        </div>
      </ModalSheet>
    </div>
  )
}
