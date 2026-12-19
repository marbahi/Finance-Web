import { useState, useMemo, useEffect } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  Plus,
  Funnel,
  PencilSimple,
  Trash,
  X,
  CaretUp,
  CaretDown,
  MagnifyingGlass,
  ArrowUp,
  ArrowDown,
  ArrowsLeftRight,
  List,
} from '@phosphor-icons/react'
import { useDummy } from '../data/DummyContext'
import { useAuth } from '../context/AuthContext'
import ModalSheet from '../components/ui/ModalSheet'
import SegmentedControl from '../components/ui/SegmentedControl'
import { Button } from '../components/ui/StatusPill'
import { Pagination } from '../components/ui/pagination'
import { csvCell, downloadCSV } from '../utils/reportCsv'

const EMPTY_LIST = []

const PERIOD_OPTIONS = [
  { value: 'all', label: 'Semua' },
  { value: 'today', label: 'Hari Ini' },
  { value: 'month', label: 'Bulan Ini' },
  { value: 'year', label: 'Tahun Ini' },
  { value: 'custom', label: 'Kustom' },
]

const DESKTOP_TYPE_OPTIONS = [
  { value: 'all', label: 'Semua' },
  { value: 'expense', label: 'Pengeluaran' },
  { value: 'income', label: 'Pemasukan' },
  { value: 'transfer', label: 'Transfer' },
]

const MOBILE_TYPE_OPTIONS = [
  { value: 'all', label: 'Semua' },
  { value: 'expense', label: 'Keluar' },
  { value: 'income', label: 'Masuk' },
  { value: 'transfer', label: 'Transfer' },
]

function getTodayStr() {
  return new Date().toISOString().slice(0, 10)
}

function getMonthRange(date) {
  const y = date.getFullYear()
  const m = date.getMonth()
  const start = `${y}-${String(m + 1).padStart(2, '0')}-01`
  const end = new Date(y, m + 1, 0).toISOString().slice(0, 10)
  return { start, end }
}

function getYearRange(date) {
  const y = date.getFullYear()
  return { start: `${y}-01-01`, end: `${y}-12-31` }
}

function formatRp(n) {
  const num = Math.abs(Math.round(Number(n) || 0))
  return 'Rp ' + num.toLocaleString('id-ID')
}

function formatCompactRp(n) {
  const abs = Math.abs(Number(n) || 0)
  if (abs >= 1_000_000_000) {
    const val = (abs / 1_000_000_000).toFixed(2).replace(/\.?0+$/, '').replace('.', ',')
    return `Rp ${val}M`
  }
  if (abs >= 1_000_000) {
    const val = (abs / 1_000_000).toFixed(2).replace(/\.?0+$/, '').replace('.', ',')
    return `Rp ${val}jt`
  }
  if (abs >= 1_000) {
    return `Rp ${Math.round(abs / 1_000)}rb`
  }
  return `Rp ${Math.round(abs).toLocaleString('id-ID')}`
}

function formatDate(d) {
  if (!d) return '-'
  const date = new Date(d)
  if (Number.isNaN(date.getTime())) return String(d)
  return date.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
}

function formatGroupDate(d) {
  if (!d) return '-'
  const date = new Date(d)
  if (Number.isNaN(date.getTime())) return String(d)
  return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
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

export function buildTransactionsCSV(rows = []) {
  const header = ['Tanggal', 'Catatan', 'Memo', 'Tipe', 'Kategori', 'Subkategori', 'Dompet', 'Dompet Tujuan', 'Jumlah']
    .map(csvCell)
    .join(';')
  const lines = rows.map((t) =>
    [
      t.date,
      t.note,
      t.memo || '',
      t.type,
      t.type === 'transfer' ? 'Transfer' : t.category,
      t.subcategory || '',
      t.wallet,
      t.transferWallet || '',
      t.amount,
    ]
      .map(csvCell)
      .join(';')
  )
  return [header, ...lines].join('\n')
}

export default function Transactions() {
  const dummy = useDummy() || {}
  const loading = Boolean(dummy.loading)
  const transactions = dummy.transactions ?? EMPTY_LIST
  const categories = dummy.categories ?? EMPTY_LIST
  const wallets = dummy.wallets ?? EMPTY_LIST
  const { createTransaction, updateTransaction, deleteTransaction } = dummy

  const auth = useAuth()
  const outletContext = useOutletContext() || {}
  const { openMobileMenu } = outletContext

  const [search, setSearch] = useState('')
  const [filterType, setFilterType] = useState('all')
  const [filterCategory, setFilterCategory] = useState('all')
  const [filterWallet, setFilterWallet] = useState('all')
  const [period, setPeriod] = useState('all')
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')
  const [sortField, setSortField] = useState('date')
  const [sortDir, setSortDir] = useState('desc')
  const [page, setPage] = useState(1)
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(max-width: 767px)').matches
      : false
  )
  const [showModal, setShowModal] = useState(false)
  const [editId, setEditId] = useState(null)
  const [deleteId, setDeleteId] = useState(null)
  const [showFilters, setShowFilters] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  const allCategories = useMemo(() => categories.map((c) => c.name), [categories])
  const walletNames = useMemo(() => wallets.map((w) => w.name), [wallets])
  const firstExpenseCat = useMemo(
    () => categories.find((c) => c.type === 'expense')?.name || allCategories[0] || '',
    [categories, allCategories]
  )
  const firstWallet = walletNames[0] || ''
  const secondWallet = walletNames[1] || walletNames[0] || ''

  const [form, setForm] = useState({
    date: getTodayStr(),
    type: 'expense',
    note: '',
    memo: '',
    category: firstExpenseCat,
    subcategory: '',
    amount: '',
    wallet: firstWallet,
    transferWallet: secondWallet,
  })

  const subcategoryList = useMemo(() => {
    if (!form.category) return EMPTY_LIST
    const cat = categories.find((c) => c.name === form.category && c.type === form.type)
    return cat?.subcategories || EMPTY_LIST
  }, [categories, form.category, form.type])

  const categoryOptions = useMemo(
    () => categories.filter((c) => c.type === form.type).map((c) => c.name),
    [categories, form.type]
  )

  useEffect(() => {
    if (firstExpenseCat && firstWallet) {
      setForm((f) => ({
        ...f,
        category: f.category === '' ? firstExpenseCat : f.category,
        wallet: f.wallet === '' ? firstWallet : f.wallet,
        transferWallet: f.transferWallet === '' ? secondWallet : f.transferWallet,
      }))
    }
  }, [firstExpenseCat, firstWallet, secondWallet])

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined
    const mq = window.matchMedia('(max-width: 767px)')
    setIsMobile(mq.matches)
    const handler = (e) => setIsMobile(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  useEffect(() => {
    if (showModal || deleteId) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [showModal, deleteId])

  const perPage = 15

  const filtered = useMemo(() => {
    const today = new Date()
    const todayStr = getTodayStr()
    let result = [...transactions]

    if (search) {
      const q = search.toLowerCase()
      result = result.filter(
        (t) =>
          String(t.note || '').toLowerCase().includes(q) ||
          String(t.memo || '').toLowerCase().includes(q) ||
          String(t.category || '').toLowerCase().includes(q) ||
          String(t.wallet || '').toLowerCase().includes(q)
      )
    }
    if (filterType !== 'all') result = result.filter((t) => t.type === filterType)
    if (filterCategory !== 'all') result = result.filter((t) => t.category === filterCategory)
    if (filterWallet !== 'all') {
      result = result.filter((t) => t.wallet === filterWallet || t.transferWallet === filterWallet)
    }

    if (period === 'today') {
      result = result.filter((t) => t.date === todayStr)
    } else if (period === 'month') {
      const { start, end } = getMonthRange(today)
      result = result.filter((t) => t.date >= start && t.date <= end)
    } else if (period === 'year') {
      const { start, end } = getYearRange(today)
      result = result.filter((t) => t.date >= start && t.date <= end)
    } else if (period === 'custom' && customStart && customEnd) {
      result = result.filter((t) => t.date >= customStart && t.date <= customEnd)
    }

    result.sort((a, b) => {
      let cmp
      if (sortField === 'date') cmp = String(a.date || '').localeCompare(String(b.date || ''))
      else if (sortField === 'amount') cmp = (Number(a.amount) || 0) - (Number(b.amount) || 0)
      else if (sortField === 'note') cmp = String(a.note || '').localeCompare(String(b.note || ''))
      else if (sortField === 'category') cmp = String(a.category || '').localeCompare(String(b.category || ''))
      else cmp = 0
      return sortDir === 'asc' ? cmp : -cmp
    })

    return result
  }, [transactions, search, filterType, filterCategory, filterWallet, period, customStart, customEnd, sortField, sortDir])

  const summary = useMemo(() => {
    let income = 0
    let expense = 0
    let transfer = 0
    for (const t of filtered) {
      const amt = Number(t.amount) || 0
      if (t.type === 'income') income += amt
      else if (t.type === 'expense') expense += amt
      else if (t.type === 'transfer') transfer += amt
    }
    return {
      income,
      expense,
      transfer,
      net: income - expense,
    }
  }, [filtered])

  const totalPages = Math.ceil(filtered.length / perPage)
  const safePage = totalPages > 0 ? Math.min(page, totalPages) : 1
  const paged = filtered.slice((safePage - 1) * perPage, safePage * perPage)

  const mobileGroups = useMemo(() => {
    const groups = []
    let current = null
    for (const tx of paged) {
      const key = tx.date || 'unknown'
      if (!current || current.date !== key) {
        current = {
          date: key,
          label: formatGroupDate(tx.date),
          items: [tx],
        }
        groups.push(current)
      } else {
        current.items.push(tx)
      }
    }
    return groups
  }, [paged])

  const hasExtraFilters = filterCategory !== 'all' || filterWallet !== 'all' || period !== 'all'

  const initials = getInitials(auth?.user?.username)
  const currentPeriodLabel = PERIOD_OPTIONS.find((p) => p.value === period)?.label || 'Semua'
  const currentMonthBadge = useMemo(
    () => new Date().toLocaleDateString('id-ID', { month: 'short', year: 'numeric' }),
    []
  )

  function toggleSort(field) {
    if (sortField === field) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    else {
      setSortField(field)
      setSortDir('asc')
    }
  }

  function onTypeChange(newType) {
    setFormError('')
    if (newType === 'transfer') {
      setForm((f) => ({
        ...f,
        type: newType,
        category: '',
        subcategory: '',
        transferWallet: f.transferWallet && f.transferWallet !== f.wallet
          ? f.transferWallet
          : walletNames.find((w) => w !== f.wallet) || '',
      }))
      return
    }
    const validCats = categories.filter((c) => c.type === newType)
    const validNames = validCats.map((c) => c.name)
    const nextCat = validNames.includes(form.category) ? form.category : validNames[0] || ''
    const catObj = validCats.find((c) => c.name === nextCat)
    const validSubs = catObj?.subcategories || []
    setForm((f) => ({
      ...f,
      type: newType,
      category: nextCat,
      subcategory: validSubs.includes(f.subcategory) ? f.subcategory : '',
    }))
  }

  function openAdd() {
    setEditId(null)
    setFormError('')
    const validCats = categories.filter((c) => c.type === 'expense')
    const firstCat = validCats[0]?.name || firstExpenseCat || ''
    setForm({
      date: getTodayStr(),
      type: 'expense',
      note: '',
      memo: '',
      category: firstCat,
      subcategory: '',
      amount: '',
      wallet: firstWallet || '',
      transferWallet: secondWallet || '',
    })
    setShowModal(true)
  }

  function openEdit(t) {
    setEditId(t.id)
    setFormError('')
    setForm({
      date: t.date,
      type: t.type,
      note: t.note,
      memo: t.memo || '',
      category: t.category || '',
      subcategory: t.subcategory || '',
      amount: String(t.amount),
      wallet: t.wallet,
      transferWallet: t.transferWallet || '',
    })
    setShowModal(true)
  }

  async function save(e) {
    if (e?.preventDefault) e.preventDefault()
    if (saving) return
    setFormError('')
    const amountNum = parseInt(form.amount, 10) || 0
    if (!form.wallet || !walletNames.includes(form.wallet)) {
      setFormError('Pilih dompet yang valid terlebih dahulu.')
      return
    }
    if (form.type !== 'transfer' && !form.category) {
      setFormError('Pilih kategori terlebih dahulu.')
      return
    }
    if (!amountNum || amountNum <= 0) {
      setFormError('Jumlah harus lebih dari 0.')
      return
    }
    const data = {
      date: form.date,
      type: form.type,
      note: form.note,
      memo: form.memo,
      category: form.type === 'transfer' ? '' : form.category,
      subcategory: form.type === 'transfer' ? '' : form.subcategory,
      amount: amountNum,
      wallet: form.wallet,
      transferWallet: form.type === 'transfer' ? form.transferWallet : '',
    }
    if (form.type === 'transfer') {
      if (!data.transferWallet) {
        setFormError('Pilih dompet tujuan transfer terlebih dahulu.')
        return
      }
      if (data.transferWallet === data.wallet) {
        setFormError('Dompet tujuan harus berbeda dari dompet asal.')
        return
      }
    }
    setSaving(true)
    try {
      if (editId) {
        await updateTransaction(editId, data)
      } else {
        await createTransaction(data)
      }
      setPage(1)
      setShowModal(false)
    } catch (err) {
      setFormError('Gagal menyimpan: ' + (err?.message || 'Terjadi kesalahan'))
    } finally {
      setSaving(false)
    }
  }

  async function confirmDelete() {
    try {
      await deleteTransaction(deleteId)
      setDeleteId(null)
    } catch (err) {
      alert('Gagal menghapus: ' + (err?.message || 'Terjadi kesalahan'))
    }
  }

  function handleExportCSV() {
    const csv = buildTransactionsCSV(filtered)
    downloadCSV(`transaksi-${getTodayStr()}.csv`, csv)
  }

  function resetFilters() {
    setSearch('')
    setFilterType('all')
    setFilterCategory('all')
    setFilterWallet('all')
    setPeriod('all')
    setCustomStart('')
    setCustomEnd('')
    setPage(1)
  }

  const SortIcon = ({ field }) => {
    if (sortField !== field) return null
    return sortDir === 'asc' ? (
      <CaretUp size={11} weight="bold" className="inline ml-1" />
    ) : (
      <CaretDown size={11} weight="bold" className="inline ml-1" />
    )
  }

  if (loading) {
    return (
      <div className="p-5 md:p-8 font-sans flex items-center justify-center min-h-[60vh]">
        <div className="text-sm text-[#8F9089]">Memuat data...</div>
      </div>
    )
  }

  const rangeStart = filtered.length === 0 ? 0 : (safePage - 1) * perPage + 1
  const rangeEnd = Math.min(safePage * perPage, filtered.length)

  return (
    <div className="px-4 pt-[18px] pb-4 md:px-[30px] md:pt-[24px] md:pb-[28px] font-sans space-y-[12px] md:space-y-[16px]">
      {/* Mobile Header (24:494) */}
      <header className="flex md:hidden items-center justify-between gap-3">
        <div className="flex items-center gap-[10px] min-w-0">
          <div className="w-[36px] h-[36px] rounded-[11px] bg-[#141513] flex items-center justify-center shrink-0">
            <span className="text-[12px] font-bold text-[#A7E344] leading-none">{initials}</span>
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#8F9089] leading-tight truncate">
              {transactions.length} total transaksi
            </p>
            <h1 className="text-[18px] font-bold text-[#141513] tracking-[-0.015em] leading-tight mt-0.5">
              Transaksi
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-[8px] shrink-0">
          <button
            type="button"
            onClick={() => openMobileMenu?.()}
            aria-label="Buka menu navigasi"
            className="w-9 h-9 rounded-full bg-white border border-[#E6E4DD] flex items-center justify-center text-[#141513] hover:bg-[#F7F6F2] transition-colors cursor-pointer"
          >
            <List size={16} weight="bold" />
          </button>
          <button
            type="button"
            onClick={openAdd}
            aria-label="Catat transaksi"
            className="w-9 h-9 rounded-full bg-[#F14E23] text-white shadow-[0_6px_16px_rgba(241,78,35,0.24)] flex items-center justify-center hover:bg-[#DC4118] transition-colors cursor-pointer"
          >
            <Plus size={16} weight="bold" />
          </button>
        </div>
      </header>

      {/* Desktop Topbar (24:198) */}
      <header className="hidden md:flex items-end justify-between gap-4 w-full">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8F9089]">
            CATATAN KEUANGAN
          </p>
          <h1 className="text-[27px] font-bold text-[#141513] tracking-[-0.02em] leading-tight mt-[3px]">
            Transaksi
          </h1>
        </div>

        <div className="flex items-center gap-[8px] shrink-0">
          {!isMobile && (
            <div className="bg-white border border-[#E6E4DD] rounded-full px-[13px] py-[8px] w-[220px] lg:w-[260px] flex items-center gap-2 focus-within:border-[#141513]/30 transition-colors">
              <MagnifyingGlass size={14} className="text-[#8F9089] shrink-0" />
              <input
                type="text"
                placeholder="Cari catatan, kategori..."
                aria-label="Cari catatan, kategori"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
                className="flex-1 min-w-0 bg-transparent text-[12.5px] text-[#141513] placeholder:text-[#8F9089] focus:outline-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('')
                    setPage(1)
                  }}
                  aria-label="Hapus pencarian"
                  className="text-[#8F9089] hover:text-[#141513] cursor-pointer"
                >
                  <X size={12} weight="bold" />
                </button>
              )}
            </div>
          )}

          <Button variant="secondary" onClick={handleExportCSV}>
            <ArrowDown size={13} weight="bold" />
            <span>Ekspor CSV</span>
          </Button>

          <Button variant="primary" onClick={openAdd}>
            <Plus size={14} weight="bold" />
            <span>Tambah transaksi</span>
          </Button>
        </div>
      </header>

      {/* Mobile Obsidian Summary Card (24:510) */}
      <section
        aria-label="Ringkasan arus kas"
        className="md:hidden bg-[#141513] border border-white/[0.08] rounded-[22px] px-[16px] py-[14px] flex flex-col gap-[10px] shadow-[0_12px_28px_-8px_rgba(20,21,19,0.22)]"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11.5px] text-[#9B9D96] truncate">
            Arus bersih · {currentPeriodLabel}
          </span>
          <span className="bg-white/[0.08] px-[8px] py-[3px] rounded-full text-[10.5px] font-medium text-[#C7CABF] shrink-0">
            {currentMonthBadge}
          </span>
        </div>

        <p
          className={`font-mono-num text-[24px] font-bold tracking-[-0.02em] leading-none ${
            summary.net >= 0 ? 'text-[#A7E344]' : 'text-[#FF7E5C]'
          }`}
        >
          {summary.net >= 0 ? '+' : '-'}
          {formatRp(summary.net)}
        </p>

        <div className="grid grid-cols-3 gap-[8px]">
          <div className="min-w-0">
            <p className="text-[10.5px] text-[#9B9D96] truncate">Pemasukan</p>
            <p className="font-mono-num text-[12.5px] font-bold text-[#FAFAF7] mt-0.5 truncate">
              +{formatCompactRp(summary.income)}
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-[10.5px] text-[#9B9D96] truncate">Pengeluaran</p>
            <p className="font-mono-num text-[12.5px] font-bold text-[#FF7E5C] mt-0.5 truncate">
              -{formatCompactRp(summary.expense)}
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-[10.5px] text-[#9B9D96] truncate">Transfer</p>
            <p className="font-mono-num text-[12.5px] font-bold text-[#9B9D96] mt-0.5 truncate">
              {formatCompactRp(summary.transfer)}
            </p>
          </div>
        </div>
      </section>

      {/* Desktop 4-Card KPI Row (24:294) */}
      <section
        aria-label="Ringkasan transaksi"
        className="hidden md:grid md:grid-cols-2 lg:grid-cols-4 gap-[14px]"
      >
        <div className="bg-[#141513] border border-white/[0.08] rounded-[18px] px-[18px] py-[14px] flex flex-col gap-[4px]">
          <p className="text-[11.5px] text-[#9B9D96] truncate">
            Arus bersih · {filtered.length} transaksi
          </p>
          <p
            className={`font-mono-num text-[20px] font-bold tracking-[-0.01em] truncate ${
              summary.net >= 0 ? 'text-[#A7E344]' : 'text-[#FF7E5C]'
            }`}
          >
            {summary.net >= 0 ? '+' : '-'}
            {formatRp(summary.net)}
          </p>
        </div>

        <div className="bg-white border border-[#E6E4DD] rounded-[18px] px-[18px] py-[14px] flex flex-col gap-[4px] shadow-[0_1px_2px_rgba(20,21,19,0.04),0_8px_24px_rgba(20,21,19,0.04)]">
          <div className="flex items-center gap-[6px]">
            <span className="w-[7px] h-[7px] rounded-full bg-[#A7E344] shrink-0" aria-hidden="true" />
            <span className="text-[11.5px] text-[#8F9089] truncate">Total Pemasukan</span>
          </div>
          <p className="font-mono-num text-[20px] font-bold text-[#356000] tracking-[-0.01em] truncate">
            +{formatRp(summary.income)}
          </p>
        </div>

        <div className="bg-white border border-[#E6E4DD] rounded-[18px] px-[18px] py-[14px] flex flex-col gap-[4px] shadow-[0_1px_2px_rgba(20,21,19,0.04),0_8px_24px_rgba(20,21,19,0.04)]">
          <div className="flex items-center gap-[6px]">
            <span className="w-[7px] h-[7px] rounded-full bg-[#F14E23] shrink-0" aria-hidden="true" />
            <span className="text-[11.5px] text-[#8F9089] truncate">Total Pengeluaran</span>
          </div>
          <p className="font-mono-num text-[20px] font-bold text-[#F14E23] tracking-[-0.01em] truncate">
            -{formatRp(summary.expense)}
          </p>
        </div>

        <div className="bg-white border border-[#E6E4DD] rounded-[18px] px-[18px] py-[14px] flex flex-col gap-[4px] shadow-[0_1px_2px_rgba(20,21,19,0.04),0_8px_24px_rgba(20,21,19,0.04)]">
          <div className="flex items-center gap-[6px]">
            <span className="w-[7px] h-[7px] rounded-full bg-[#3568E8] shrink-0" aria-hidden="true" />
            <span className="text-[11.5px] text-[#8F9089] truncate">Total Transfer</span>
          </div>
          <p className="font-mono-num text-[20px] font-bold text-[#141513] tracking-[-0.01em] truncate">
            {formatRp(summary.transfer)}
          </p>
        </div>
      </section>

      {/* Desktop Filter Bar Card (24:313) */}
      <section
        aria-label="Filter transaksi"
        className="hidden md:flex flex-col gap-2.5 bg-white border border-[#E6E4DD] rounded-[18px] px-[14px] py-[10px] shadow-[0_1px_2px_rgba(20,21,19,0.04),0_8px_24px_rgba(20,21,19,0.04)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-[8px]">
            <SegmentedControl
              options={DESKTOP_TYPE_OPTIONS}
              value={filterType}
              onChange={(val) => {
                setFilterType(val)
                setPage(1)
              }}
              size="sm"
              ariaLabel="Filter tipe transaksi"
              className="!bg-[#F7F6F2] !border-0 !p-[3px] !gap-[2px]"
            />

            <div className="relative">
              <select
                value={filterCategory}
                onChange={(e) => {
                  setFilterCategory(e.target.value)
                  setPage(1)
                }}
                aria-label="Filter kategori"
                className="appearance-none bg-[#F7F6F2] border border-[#E6E4DD] rounded-full pl-[12px] pr-[26px] py-[6px] text-[11.5px] font-medium text-[#141513] focus:outline-none focus:ring-2 focus:ring-[#141513]/15 cursor-pointer"
              >
                <option value="all">Semua Kategori</option>
                {allCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <CaretDown
                size={11}
                weight="bold"
                className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5F605A]"
              />
            </div>

            <div className="relative">
              <select
                value={filterWallet}
                onChange={(e) => {
                  setFilterWallet(e.target.value)
                  setPage(1)
                }}
                aria-label="Filter dompet"
                className="appearance-none bg-[#F7F6F2] border border-[#E6E4DD] rounded-full pl-[12px] pr-[26px] py-[6px] text-[11.5px] font-medium text-[#141513] focus:outline-none focus:ring-2 focus:ring-[#141513]/15 cursor-pointer"
              >
                <option value="all">Semua Dompet</option>
                {walletNames.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
              <CaretDown
                size={11}
                weight="bold"
                className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5F605A]"
              />
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Filter periode"
            className="bg-[#F7F6F2] p-[3px] rounded-full flex items-center gap-[2px]"
          >
            {PERIOD_OPTIONS.map((p) => {
              const active = period === p.value
              return (
                <button
                  key={p.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setPeriod(p.value)
                    setPage(1)
                  }}
                  className={`px-[10px] py-[5px] rounded-full text-[11.5px] whitespace-nowrap cursor-pointer transition-all ${
                    active
                      ? 'bg-white text-[#141513] font-bold shadow-[0_1px_2px_rgba(20,21,19,0.06)]'
                      : 'text-[#5F605A] hover:text-[#141513] font-medium'
                  }`}
                >
                  {p.label}
                </button>
              )
            })}
          </div>
        </div>

        {period === 'custom' && (
          <div className="flex items-center gap-2 pt-1 border-t border-[#F0EFE9]">
            <span className="text-[11.5px] font-medium text-[#8F9089]">Rentang tanggal:</span>
            <input
              type="date"
              aria-label="Tanggal mulai"
              value={customStart}
              onChange={(e) => {
                setCustomStart(e.target.value)
                setPage(1)
              }}
              className="px-3 py-1.5 text-[12px] bg-[#F7F6F2] border border-[#E6E4DD] rounded-xl text-[#141513] focus:outline-none focus:ring-2 focus:ring-[#141513]/15"
            />
            <span className="text-xs text-[#8F9089]">–</span>
            <input
              type="date"
              aria-label="Tanggal selesai"
              value={customEnd}
              onChange={(e) => {
                setCustomEnd(e.target.value)
                setPage(1)
              }}
              className="px-3 py-1.5 text-[12px] bg-[#F7F6F2] border border-[#E6E4DD] rounded-xl text-[#141513] focus:outline-none focus:ring-2 focus:ring-[#141513]/15"
            />
          </div>
        )}
      </section>

      {/* Mobile Search, Filter & Type Chips (24:526 - 24:534) */}
      {isMobile && (
        <div className="md:hidden space-y-[10px]">
          <div className="flex items-center gap-[8px]">
            <div className="flex-1 min-w-0 bg-white border border-[#E6E4DD] rounded-full px-[12px] py-[9px] flex items-center gap-[8px]">
              <MagnifyingGlass size={14} className="text-[#8F9089] shrink-0" />
              <input
                type="text"
                placeholder="Cari catatan, kategori..."
                aria-label="Cari catatan, kategori"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
                className="flex-1 min-w-0 bg-transparent text-[12px] text-[#141513] placeholder:text-[#8F9089] focus:outline-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('')
                    setPage(1)
                  }}
                  aria-label="Hapus pencarian"
                  className="text-[#8F9089] hover:text-[#141513] cursor-pointer"
                >
                  <X size={12} weight="bold" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              aria-expanded={showFilters}
              className={`px-[12px] py-[9px] rounded-full border text-[12px] font-semibold flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer ${
                showFilters || hasExtraFilters
                  ? 'bg-[#141513] border-[#141513] text-[#FAFAF7]'
                  : 'bg-white border-[#E6E4DD] text-[#141513]'
              }`}
            >
              <Funnel size={13} weight="bold" />
              <span>Filter</span>
            </button>
          </div>

          {showFilters && (
            <div className="bg-white border border-[#E6E4DD] rounded-[18px] p-3.5 space-y-3 shadow-[0_1px_2px_rgba(20,21,19,0.04)]">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10.5px] font-semibold text-[#8F9089] mb-1 block">Kategori</label>
                  <select
                    value={filterCategory}
                    onChange={(e) => {
                      setFilterCategory(e.target.value)
                      setPage(1)
                    }}
                    aria-label="Filter kategori"
                    className="w-full min-w-0 truncate px-3 py-2 text-[12px] bg-[#F7F6F2] border border-[#E6E4DD] rounded-xl text-[#141513] focus:outline-none"
                  >
                    <option value="all">Semua Kategori</option>
                    {allCategories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10.5px] font-semibold text-[#8F9089] mb-1 block">Dompet</label>
                  <select
                    value={filterWallet}
                    onChange={(e) => {
                      setFilterWallet(e.target.value)
                      setPage(1)
                    }}
                    aria-label="Filter dompet"
                    className="w-full min-w-0 truncate px-3 py-2 text-[12px] bg-[#F7F6F2] border border-[#E6E4DD] rounded-xl text-[#141513] focus:outline-none"
                  >
                    <option value="all">Semua Dompet</option>
                    {walletNames.map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[10.5px] font-semibold text-[#8F9089] mb-1 block">Periode</label>
                <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter periode">
                  {PERIOD_OPTIONS.map((p) => {
                    const active = period === p.value
                    return (
                      <button
                        key={p.value}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => {
                          setPeriod(p.value)
                          setPage(1)
                        }}
                        className={`px-2.5 py-1.5 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#141513] text-[#FAFAF7]'
                            : 'bg-[#F7F6F2] text-[#5F605A]'
                        }`}
                      >
                        {p.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              {period === 'custom' && (
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="date"
                    aria-label="Tanggal mulai"
                    value={customStart}
                    onChange={(e) => {
                      setCustomStart(e.target.value)
                      setPage(1)
                    }}
                    className="w-full min-w-0 px-2.5 py-1.5 text-[12px] bg-[#F7F6F2] border border-[#E6E4DD] rounded-xl"
                  />
                  <input
                    type="date"
                    aria-label="Tanggal selesai"
                    value={customEnd}
                    onChange={(e) => {
                      setCustomEnd(e.target.value)
                      setPage(1)
                    }}
                    className="w-full min-w-0 px-2.5 py-1.5 text-[12px] bg-[#F7F6F2] border border-[#E6E4DD] rounded-xl"
                  />
                </div>
              )}

              <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#F0EFE9]">
                <button
                  type="button"
                  onClick={handleExportCSV}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F7F6F2] border border-[#E6E4DD] text-[11.5px] font-semibold text-[#141513] cursor-pointer"
                >
                  <ArrowDown size={12} weight="bold" />
                  <span>Ekspor CSV</span>
                </button>
                {(hasExtraFilters || search || filterType !== 'all') && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="text-[11.5px] font-semibold text-[#F14E23] cursor-pointer"
                  >
                    Reset filter
                  </button>
                )}
              </div>
            </div>
          )}

          <div
            role="tablist"
            aria-label="Filter tipe transaksi"
            className="flex items-center gap-[6px] overflow-x-auto pb-0.5"
          >
            {MOBILE_TYPE_OPTIONS.map((opt) => {
              const active = filterType === opt.value
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setFilterType(opt.value)
                    setPage(1)
                  }}
                  className={`px-[12px] py-[6px] rounded-full text-[11.5px] whitespace-nowrap cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#141513] text-[#FAFAF7] font-semibold'
                      : 'bg-white border border-[#E6E4DD] text-[#5F605A] font-medium'
                  }`}
                >
                  {opt.label}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Transaction List: Mobile Grouped Cards OR Desktop Table */}
      {isMobile ? (
        <div className="space-y-3">
          {mobileGroups.map((group) => (
            <div key={group.date} className="space-y-[10px]">
              <p className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-[#8F9089] pt-0.5">
                {group.label}
              </p>
              {group.items.map((t) => {
                const badgeStyle =
                  t.type === 'income'
                    ? 'bg-[#EEF9D9] text-[#356000]'
                    : t.type === 'expense'
                      ? 'bg-[#FFF0EB] text-[#F14E23]'
                      : 'bg-[#EDF3FF] text-[#3568E8]'
                const amountColor =
                  t.type === 'income'
                    ? 'text-[#356000]'
                    : t.type === 'expense'
                      ? 'text-[#F14E23]'
                      : 'text-[#3568E8]'
                const subtitle =
                  t.type === 'transfer'
                    ? `Transfer${t.memo ? ` · ${t.memo}` : ''}`
                    : `${t.category || ''}${t.subcategory ? ` · ${t.subcategory}` : ''}${t.memo ? ` · ${t.memo}` : ''}`

                return (
                  <div
                    key={t.id}
                    className="bg-white border border-[#E6E4DD] rounded-[22px] px-[14px] pt-[14px] pb-[12px] shadow-[0_1px_1px_rgba(20,21,19,0.04),0_8px_12px_rgba(20,21,19,0.04)] flex flex-col gap-[10px]"
                  >
                    <div className="flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-[10px] min-w-0 flex-1">
                        <span
                          className={`w-[36px] h-[36px] rounded-full flex items-center justify-center shrink-0 ${badgeStyle}`}
                        >
                          {t.type === 'income' ? (
                            <ArrowUp size={15} weight="bold" />
                          ) : t.type === 'expense' ? (
                            <ArrowDown size={15} weight="bold" />
                          ) : (
                            <ArrowsLeftRight size={15} weight="bold" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-[13.5px] font-semibold text-[#141513] truncate">
                            {t.note || t.category || 'Transaksi'}
                          </p>
                          <p className="text-[11.5px] text-[#8F9089] truncate">{subtitle}</p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className={`font-mono-num text-[13.5px] font-bold ${amountColor}`}>
                          {t.type === 'income' ? '+' : t.type === 'expense' ? '-' : ''}
                          {formatRp(t.amount)}
                        </p>
                        <p className="text-[11px] text-[#8F9089] mt-0.5">{formatDate(t.date)}</p>
                      </div>
                    </div>

                    <div className="border-t border-[#F0EFE9] pt-[8px] flex items-center justify-between gap-2">
                      <p className="text-[11.5px] font-medium text-[#5F605A] truncate min-w-0">
                        {t.wallet}
                        {t.transferWallet ? ` → ${t.transferWallet}` : ''}
                      </p>
                      <div className="flex items-center gap-[4px] shrink-0">
                        <button
                          type="button"
                          onClick={() => openEdit(t)}
                          aria-label={`Edit ${t.note || 'transaksi'}`}
                          className="p-1.5 rounded-[8px] text-[#8F9089] hover:text-[#141513] hover:bg-[#F7F6F2] transition-colors cursor-pointer"
                        >
                          <PencilSimple size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteId(t.id)}
                          aria-label={`Hapus ${t.note || 'transaksi'}`}
                          className="p-1.5 rounded-[8px] text-[#8F9089] hover:text-[#F14E23] hover:bg-[#FFF0EB] transition-colors cursor-pointer"
                        >
                          <Trash size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          ))}

          {paged.length === 0 && (
            <div className="bg-white border border-[#E6E4DD] rounded-[22px] p-8 text-center space-y-2.5">
              <p className="text-[13.5px] font-semibold text-[#141513]">Tidak ada transaksi</p>
              <p className="text-[12px] text-[#8F9089]">
                {transactions.length === 0
                  ? 'Belum ada catatan transaksi. Mulai catat pengeluaran atau pemasukan Anda.'
                  : 'Tidak ada transaksi yang cocok dengan filter saat ini.'}
              </p>
              {transactions.length > 0 ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-4 py-2 rounded-full bg-[#F7F6F2] border border-[#E6E4DD] text-[12px] font-semibold text-[#141513] cursor-pointer"
                >
                  Reset filter
                </button>
              ) : (
                <Button variant="primary" onClick={openAdd}>
                  <Plus size={14} weight="bold" />
                  <span>Catat transaksi</span>
                </Button>
              )}
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-center overflow-x-auto py-1">
              <Pagination
                count={totalPages}
                page={safePage}
                onPageChange={(p) => setPage(p)}
                label="Paginasi transaksi"
              />
            </div>
          )}
        </div>
      ) : (
        /* Desktop Table Card (24:339) */
        <div className="fm-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[680px]">
              <thead>
                <tr className="bg-[#F7F6F2] border-b border-[#E6E4DD]">
                  <th
                    onClick={() => toggleSort('date')}
                    className="text-left px-[18px] py-[12px] w-[124px] text-[10.5px] font-bold text-[#8F9089] uppercase tracking-[0.07em] cursor-pointer hover:text-[#141513] select-none"
                  >
                    Tanggal <SortIcon field="date" />
                  </th>
                  <th
                    onClick={() => toggleSort('note')}
                    className="text-left px-[12px] py-[12px] text-[10.5px] font-bold text-[#8F9089] uppercase tracking-[0.07em] cursor-pointer hover:text-[#141513] select-none"
                  >
                    Catatan <SortIcon field="note" />
                  </th>
                  <th
                    onClick={() => toggleSort('category')}
                    className="text-left px-[12px] py-[12px] w-[200px] text-[10.5px] font-bold text-[#8F9089] uppercase tracking-[0.07em] cursor-pointer hover:text-[#141513] select-none"
                  >
                    Kategori <SortIcon field="category" />
                  </th>
                  <th className="text-left px-[12px] py-[12px] w-[160px] text-[10.5px] font-bold text-[#8F9089] uppercase tracking-[0.07em]">
                    Dompet
                  </th>
                  <th
                    onClick={() => toggleSort('amount')}
                    className="text-right px-[12px] py-[12px] w-[150px] text-[10.5px] font-bold text-[#8F9089] uppercase tracking-[0.07em] cursor-pointer hover:text-[#141513] select-none"
                  >
                    Jumlah <SortIcon field="amount" />
                  </th>
                  <th className="text-right px-[18px] py-[12px] w-[84px] text-[10.5px] font-bold text-[#8F9089] uppercase tracking-[0.07em]">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EFE9]">
                {paged.map((t) => (
                  <tr key={t.id} className="bg-white hover:bg-[#F7F6F2]/60 transition-colors">
                    <td className="px-[18px] py-[12px] text-[12px] text-[#5F605A] whitespace-nowrap">
                      {formatDate(t.date)}
                    </td>
                    <td className="px-[12px] py-[12px] min-w-0">
                      <div className="text-[13px] font-semibold text-[#141513] leading-snug">
                        {t.note || t.category || 'Transaksi'}
                      </div>
                      {t.memo && (
                        <div className="text-[11px] text-[#8F9089] mt-0.5 leading-snug">{t.memo}</div>
                      )}
                    </td>
                    <td className="px-[12px] py-[12px]">
                      {t.type === 'transfer' ? (
                        <span className="inline-flex items-center px-[9px] py-[3px] rounded-full bg-[#EDF3FF] text-[#3568E8] text-[11.5px] font-medium whitespace-nowrap">
                          Transfer
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-[9px] py-[3px] rounded-full bg-[#F7F6F2] text-[#5F605A] text-[11.5px] font-medium whitespace-nowrap">
                          {t.category || 'Lainnya'}
                          {t.subcategory ? ` · ${t.subcategory}` : ''}
                        </span>
                      )}
                    </td>
                    <td className="px-[12px] py-[12px] text-[12.5px] font-medium text-[#5F605A] whitespace-nowrap">
                      <span>{t.wallet}</span>
                      {t.transferWallet && (
                        <span className="text-[#8F9089]"> → {t.transferWallet}</span>
                      )}
                    </td>
                    <td
                      className={`px-[12px] py-[12px] font-mono-num text-[13px] font-bold text-right whitespace-nowrap ${
                        t.type === 'income'
                          ? 'text-[#356000]'
                          : t.type === 'expense'
                            ? 'text-[#F14E23]'
                            : 'text-[#3568E8]'
                      }`}
                    >
                      {t.type === 'income' ? '+' : t.type === 'expense' ? '-' : ''}
                      {formatRp(t.amount)}
                    </td>
                    <td className="px-[18px] py-[12px] text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-[4px]">
                        <button
                          type="button"
                          onClick={() => openEdit(t)}
                          aria-label={`Edit ${t.note || 'transaksi'}`}
                          className="w-7 h-7 rounded-[8px] inline-flex items-center justify-center text-[#8F9089] hover:text-[#141513] hover:bg-[#F7F6F2] transition-colors cursor-pointer"
                        >
                          <PencilSimple size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteId(t.id)}
                          aria-label={`Hapus ${t.note || 'transaksi'}`}
                          className="w-7 h-7 rounded-[8px] inline-flex items-center justify-center text-[#8F9089] hover:text-[#F14E23] hover:bg-[#FFF0EB] transition-colors cursor-pointer"
                        >
                          <Trash size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {paged.length === 0 && (
            <div className="py-12 px-6 text-center space-y-2.5">
              <p className="text-sm font-semibold text-[#141513]">Tidak ada transaksi</p>
              <p className="text-xs text-[#8F9089]">
                {transactions.length === 0
                  ? 'Belum ada catatan transaksi yang tersimpan.'
                  : 'Coba ubah kata kunci pencarian atau filter periode Anda.'}
              </p>
              {transactions.length > 0 && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-4 py-1.5 rounded-full bg-[#F7F6F2] border border-[#E6E4DD] text-xs font-semibold text-[#141513] hover:bg-[#ECEAE4] cursor-pointer"
                >
                  Reset filter
                </button>
              )}
            </div>
          )}

          {/* Table Footer (24:483) */}
          <div className="bg-white border-t border-[#E6E4DD] px-[18px] py-[12px] flex flex-wrap items-center justify-between gap-3">
            <p className="text-[12px] text-[#8F9089]">
              {filtered.length > 0
                ? `Menampilkan ${rangeStart}–${rangeEnd} dari ${filtered.length} transaksi`
                : 'Menampilkan 0 transaksi'}
            </p>
            {totalPages > 1 && (
              <Pagination
                count={totalPages}
                page={safePage}
                onPageChange={(p) => setPage(p)}
                label="Paginasi transaksi"
              />
            )}
          </div>
        </div>
      )}

      {/* Add/Edit Transaction ModalSheet (Desktop Modal + Mobile Bottom Sheet 24:647) */}
      <ModalSheet
        open={showModal}
        onClose={() => setShowModal(false)}
        title={editId ? 'Edit Transaksi' : 'Tambah Transaksi'}
        maxWidth="max-w-lg"
      >
        <form onSubmit={save} className="space-y-3">
          {/* Type Switcher (24:659) */}
          <div className="bg-white border border-[#E6E4DD] rounded-full p-[4px] flex gap-[4px]">
            {[
              { key: 'expense', label: 'Pengeluaran' },
              { key: 'income', label: 'Pemasukan' },
              { key: 'transfer', label: 'Transfer' },
            ].map((t) => {
              const active = form.type === t.key
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => onTypeChange(t.key)}
                  className={`flex-1 min-w-0 py-[8px] px-2 rounded-full text-[12px] transition-all truncate cursor-pointer ${
                    active
                      ? 'bg-[#F14E23] text-white font-bold shadow-[0_2px_8px_rgba(241,78,35,0.28)]'
                      : 'text-[#5F605A] hover:text-[#141513] font-medium'
                  }`}
                >
                  {t.label}
                </button>
              )
            })}
          </div>

          {/* Jumlah (Rp) */}
          <div>
            <label htmlFor="tx-amount" className="text-[11.5px] font-semibold text-[#5F605A] mb-[5px] block">
              Jumlah (Rp)
            </label>
            <div className="bg-white border border-[#E6E4DD] rounded-[14px] px-[12px] py-[10px] flex items-center gap-2 focus-within:ring-2 focus-within:ring-[#141513]/15">
              <span className="font-mono-num text-[18px] md:text-[20px] font-bold text-[#8F9089] select-none">
                Rp
              </span>
              <input
                id="tx-amount"
                type="number"
                placeholder="0"
                value={form.amount}
                onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                className="w-full min-w-0 bg-transparent font-mono-num text-[22px] font-bold text-[#141513] focus:outline-none"
              />
            </div>
          </div>

          {/* Tanggal & Dompet */}
          <div className="grid grid-cols-2 gap-[10px]">
            <div>
              <label htmlFor="tx-date" className="text-[11.5px] font-semibold text-[#5F605A] mb-[5px] block">
                Tanggal
              </label>
              <input
                id="tx-date"
                type="date"
                value={form.date}
                onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                className="w-full min-w-0 px-[12px] py-[10px] text-[13px] font-medium text-[#141513] bg-white border border-[#E6E4DD] rounded-[14px] focus:outline-none focus:ring-2 focus:ring-[#141513]/15"
              />
            </div>

            <div>
              <label htmlFor="tx-wallet" className="text-[11.5px] font-semibold text-[#5F605A] mb-[5px] block">
                Dompet
              </label>
              <div className="relative">
                <select
                  id="tx-wallet"
                  value={form.wallet}
                  onChange={(e) => setForm((f) => ({ ...f, wallet: e.target.value }))}
                  className="w-full appearance-none pl-[12px] pr-[28px] py-[10px] text-[13px] font-medium text-[#141513] bg-white border border-[#E6E4DD] rounded-[14px] focus:outline-none focus:ring-2 focus:ring-[#141513]/15"
                >
                  {walletNames.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
                <CaretDown
                  size={12}
                  weight="bold"
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#8F9089]"
                />
              </div>
            </div>
          </div>

          {/* Kategori + Subkategori OR Dompet Tujuan */}
          {form.type !== 'transfer' ? (
            <div className="grid grid-cols-2 gap-[10px]">
              <div>
                <label htmlFor="tx-category" className="text-[11.5px] font-semibold text-[#5F605A] mb-[5px] block">
                  Kategori
                </label>
                <div className="relative">
                  <select
                    id="tx-category"
                    value={form.category}
                    onChange={(e) => {
                      const newCat = e.target.value
                      const catObj = categories.find((c) => c.name === newCat && c.type === form.type)
                      const validSubs = catObj?.subcategories || []
                      setForm((f) => ({
                        ...f,
                        category: newCat,
                        subcategory: validSubs.includes(f.subcategory) ? f.subcategory : '',
                      }))
                    }}
                    className="w-full appearance-none pl-[12px] pr-[28px] py-[10px] text-[13px] font-medium text-[#141513] bg-white border border-[#E6E4DD] rounded-[14px] focus:outline-none focus:ring-2 focus:ring-[#141513]/15"
                  >
                    {categoryOptions.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <CaretDown
                    size={12}
                    weight="bold"
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#8F9089]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="tx-subcategory" className="text-[11.5px] font-semibold text-[#5F605A] mb-[5px] block">
                  Subkategori
                </label>
                <div className="relative">
                  <select
                    id="tx-subcategory"
                    value={form.subcategory}
                    onChange={(e) => setForm((f) => ({ ...f, subcategory: e.target.value }))}
                    className="w-full appearance-none pl-[12px] pr-[28px] py-[10px] text-[13px] font-medium text-[#141513] bg-white border border-[#E6E4DD] rounded-[14px] focus:outline-none focus:ring-2 focus:ring-[#141513]/15"
                  >
                    <option value="">Tidak ada</option>
                    {subcategoryList.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <CaretDown
                    size={12}
                    weight="bold"
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#8F9089]"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div>
              <label htmlFor="tx-transfer-wallet" className="text-[11.5px] font-semibold text-[#5F605A] mb-[5px] block">
                Dompet Tujuan
              </label>
              <div className="relative">
                <select
                  id="tx-transfer-wallet"
                  value={form.transferWallet}
                  onChange={(e) => setForm((f) => ({ ...f, transferWallet: e.target.value }))}
                  className="w-full appearance-none pl-[12px] pr-[28px] py-[10px] text-[13px] font-medium text-[#141513] bg-white border border-[#E6E4DD] rounded-[14px] focus:outline-none focus:ring-2 focus:ring-[#141513]/15"
                >
                  {form.transferWallet === '' && <option value="">— Pilih Dompet Tujuan —</option>}
                  {walletNames
                    .filter((w) => w !== form.wallet)
                    .map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                </select>
                <CaretDown
                  size={12}
                  weight="bold"
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#8F9089]"
                />
              </div>
            </div>
          )}

          {/* Catatan */}
          <div>
            <label htmlFor="tx-note" className="text-[11.5px] font-semibold text-[#5F605A] mb-[5px] block">
              Catatan
            </label>
            <input
              id="tx-note"
              type="text"
              placeholder="Contoh: Makan Siang"
              value={form.note}
              onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
              className="w-full px-[12px] py-[10px] text-[13px] font-medium text-[#141513] bg-white border border-[#E6E4DD] rounded-[14px] focus:outline-none focus:ring-2 focus:ring-[#141513]/15"
            />
          </div>

          {/* Memo */}
          <div>
            <label htmlFor="tx-memo" className="text-[11.5px] font-semibold text-[#5F605A] mb-[5px] block">
              Memo <span className="text-[#8F9089] font-normal">(opsional)</span>
            </label>
            <input
              id="tx-memo"
              type="text"
              placeholder="Catatan tambahan"
              value={form.memo}
              onChange={(e) => setForm((f) => ({ ...f, memo: e.target.value }))}
              className="w-full px-[12px] py-[10px] text-[13px] font-medium text-[#141513] bg-white border border-[#E6E4DD] rounded-[14px] focus:outline-none focus:ring-2 focus:ring-[#141513]/15"
            />
          </div>

          {formError && (
            <div
              role="alert"
              className="px-3.5 py-2.5 rounded-[12px] bg-[#FFF0EB] border border-[#F14E23]/25 text-[12px] font-medium text-[#F14E23]"
            >
              {formError}
            </div>
          )}

          {/* Actions (24:699) */}
          <div className="flex gap-[10px] pt-[6px]">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              disabled={saving}
              className="flex-1 py-[12px] text-[13px] font-semibold text-[#141513] bg-white border border-[#E6E4DD] rounded-full hover:bg-[#F7F6F2] transition-colors disabled:opacity-50 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-[12px] text-[13px] font-bold rounded-full fm-cta-vermilion transition-all disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Menyimpan...' : isMobile && !editId ? 'Simpan Transaksi' : 'Simpan'}
            </button>
          </div>
        </form>
      </ModalSheet>

      {/* Delete Confirmation ModalSheet */}
      <ModalSheet
        open={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        title="Hapus Transaksi?"
        subtitle="Data yang sudah dihapus tidak dapat dikembalikan."
        maxWidth="max-w-sm"
      >
        <div className="flex gap-[10px] pt-2">
          <button
            type="button"
            onClick={() => setDeleteId(null)}
            className="flex-1 py-[11px] text-[13px] font-semibold text-[#141513] bg-white border border-[#E6E4DD] rounded-full hover:bg-[#F7F6F2] transition-colors cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={confirmDelete}
            className="flex-1 py-[11px] text-[13px] font-bold rounded-full fm-cta-vermilion transition-all cursor-pointer"
          >
            Hapus
          </button>
        </div>
      </ModalSheet>
    </div>
  )
}
