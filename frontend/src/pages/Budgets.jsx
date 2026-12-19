import { useState, useMemo } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  Plus,
  PencilSimple,
  Trash,
  CaretLeft,
  CaretRight,
  List,
  Target,
} from '@phosphor-icons/react'
import { useDummy } from '../data/DummyContext'
import { useAuth } from '../context/AuthContext'
import ModalSheet from '../components/ui/ModalSheet'
import { Button } from '../components/ui/StatusPill'

const EMPTY_LIST = []

const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
]

const FULL_MONTHS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
]

const DEFAULT_EXPENSE_CATEGORIES = [
  'Makanan',
  'Transportasi',
  'Belanja',
  'Hiburan',
  'Kesehatan',
  'Tagihan',
  'Pendidikan',
  'Lain-lain',
]

const CATEGORY_COLORS = {
  Makanan: '#F14E23',
  Transportasi: '#E8A422',
  Belanja: '#db2777',
  Hiburan: '#3568E8',
  Kesehatan: '#be123c',
  Tagihan: '#4f46e5',
  Pendidikan: '#0d9488',
  'Lain-lain': '#78716c',
  Gaji: '#356000',
  Investasi: '#7c3aed',
  Freelance: '#0891b4',
}

function formatRp(n) {
  const num = Math.abs(Math.round(Number(n) || 0))
  return 'Rp ' + num.toLocaleString('id-ID')
}

function formatSignedRp(n) {
  const num = Math.round(Number(n) || 0)
  if (num < 0) return `-Rp ${Math.abs(num).toLocaleString('id-ID')}`
  return `Rp ${num.toLocaleString('id-ID')}`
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

export default function Budgets() {
  const dummy = useDummy() || {}
  const loading = Boolean(dummy.loading)
  const budgets = dummy.budgets ?? EMPTY_LIST
  const transactions = dummy.transactions ?? EMPTY_LIST
  const categories = dummy.categories ?? EMPTY_LIST
  const { createBudget, updateBudget, deleteBudget } = dummy

  let auth = null
  try {
    auth = useAuth()
  } catch {
    auth = null
  }

  const outletContext = useOutletContext() || {}
  const { openMobileMenu } = outletContext

  const today = new Date()
  const [month, setMonth] = useState(today.getMonth())
  const [year, setYear] = useState(today.getFullYear())
  const [showModal, setShowModal] = useState(false)
  const [editId, setEditId] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [deleteError, setDeleteError] = useState('')

  const [form, setForm] = useState({
    category: '',
    amount: '',
    month: today.getMonth(),
    year: today.getFullYear(),
  })

  const displayName = auth?.user?.username || 'Pengguna'
  const initials = getInitials(displayName)

  const categoryColorMap = useMemo(() => {
    const map = { ...CATEGORY_COLORS }
    categories.forEach((c) => {
      if (c?.name && c?.color) {
        map[c.name] = c.color
      }
    })
    return map
  }, [categories])

  const filtered = useMemo(
    () => budgets.filter((b) => b.month === month && b.year === year),
    [budgets, month, year]
  )

  const spentByCategory = useMemo(() => {
    const map = {}
    const monthStr = `${year}-${String(month + 1).padStart(2, '0')}`
    transactions.forEach((t) => {
      if (t.type !== 'expense') return
      if (!String(t.date || '').startsWith(monthStr)) return
      map[t.category] = (map[t.category] || 0) + (Number(t.amount) || 0)
    })
    return map
  }, [transactions, month, year])

  const enriched = useMemo(() => {
    return filtered
      .map((b) => {
        const amount = Number(b.amount) || 0
        const spent = spentByCategory[b.category] || 0
        const pctRaw = amount > 0 ? (spent / amount) * 100 : spent > 0 ? 100 : 0
        return {
          ...b,
          amount,
          spent,
          pctRaw,
          pctClamped: Math.min(pctRaw, 100),
          pctRounded: Math.round(pctRaw),
          overBudget: spent > amount,
          nearLimit: spent <= amount && pctRaw >= 80,
        }
      })
      .sort((a, b) => b.pctRaw - a.pctRaw || String(a.category).localeCompare(String(b.category), 'id-ID'))
  }, [filtered, spentByCategory])

  const expenseCategories = useMemo(() => {
    const names = categories.filter((c) => c.type === 'expense').map((c) => c.name)
    return names.length > 0 ? names : DEFAULT_EXPENSE_CATEGORIES
  }, [categories])

  const totalBudget = useMemo(
    () => enriched.reduce((sum, b) => sum + b.amount, 0),
    [enriched]
  )
  const totalSpent = useMemo(
    () => enriched.reduce((sum, b) => sum + b.spent, 0),
    [enriched]
  )
  const remaining = totalBudget - totalSpent
  const overallPct = totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0
  const overallPctClamped = Math.min(overallPct, 100)

  const monthPace = useMemo(() => {
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    const currentYear = today.getFullYear()
    const currentMonth = today.getMonth()
    const isCurrentMonth = year === currentYear && month === currentMonth
    const isPastMonth = year < currentYear || (year === currentYear && month < currentMonth)

    if (isCurrentMonth) {
      const currentDay = Math.min(today.getDate(), daysInMonth)
      const pct = Math.round((currentDay / daysInMonth) * 100)
      return {
        pct,
        showMarker: pct > 0 && pct < 100,
        subtitle: `Hari ke-${currentDay} dari ${daysInMonth} (${pct}% bulan berjalan)`,
      }
    }
    if (isPastMonth) {
      return {
        pct: 100,
        showMarker: false,
        subtitle: `Periode selesai (${daysInMonth} hari)`,
      }
    }
    return {
      pct: 0,
      showMarker: false,
      subtitle: `Bulan mendatang (${daysInMonth} hari)`,
    }
  }, [month, year])

  const overBudgetSummary = useMemo(() => {
    const overList = enriched.filter((b) => b.overBudget)
    if (overList.length === 0) {
      return enriched.length > 0
        ? 'Semua kategori dalam batas aman'
        : 'Belum ada anggaran pada periode ini'
    }
    const previewNames = overList.slice(0, 2).map((b) => b.category).join(', ')
    const suffix = overList.length > 2 ? ', dll.' : ''
    return `${overList.length} kategori melebihi batas (${previewNames}${suffix})`
  }, [enriched])

  const periodOptions = useMemo(() => {
    const baseYear = year
    const options = []
    for (let y = baseYear - 1; y <= baseYear + 1; y += 1) {
      for (let m = 0; m < 12; m += 1) {
        options.push({
          value: `${y}-${m}`,
          month: m,
          year: y,
          label: `${FULL_MONTHS[m]} ${y}`,
        })
      }
    }
    const formKey = `${form.year}-${form.month}`
    if (!options.some((opt) => opt.value === formKey)) {
      options.unshift({
        value: formKey,
        month: form.month,
        year: form.year,
        label: `${FULL_MONTHS[form.month] || ''} ${form.year}`.trim(),
      })
    }
    return options
  }, [year, form.month, form.year])

  function isCategoryTaken(categoryName, targetMonth, targetYear, excludeId = null) {
    return budgets.some(
      (b) =>
        b.category === categoryName &&
        b.month === targetMonth &&
        b.year === targetYear &&
        b.id !== excludeId
    )
  }

  function openAdd() {
    setEditId(null)
    setFormError('')
    const firstAvailable =
      expenseCategories.find((cat) => !isCategoryTaken(cat, month, year)) ||
      expenseCategories[0] ||
      ''
    setForm({
      category: firstAvailable,
      amount: '',
      month,
      year,
    })
    setShowModal(true)
  }

  function openEdit(b) {
    setEditId(b.id)
    setFormError('')
    setForm({
      category: b.category,
      amount: String(b.amount),
      month: b.month ?? month,
      year: b.year ?? year,
    })
    setShowModal(true)
  }

  async function save(e) {
    if (e) e.preventDefault()
    const parsedAmount = parseInt(form.amount, 10) || 0
    if (!form.category) {
      setFormError('Pilih kategori pengeluaran terlebih dahulu.')
      return
    }
    if (parsedAmount <= 0) {
      setFormError('Jumlah anggaran harus lebih dari Rp 0.')
      return
    }
    if (isCategoryTaken(form.category, form.month, form.year, editId)) {
      setFormError('Kategori ini sudah memiliki anggaran pada periode tersebut.')
      return
    }

    const data = {
      category: form.category,
      amount: parsedAmount,
      month: form.month,
      year: form.year,
    }

    setSaving(true)
    setFormError('')
    try {
      if (editId) {
        await updateBudget?.(editId, data)
      } else {
        await createBudget?.(data)
      }
      setMonth(form.month)
      setYear(form.year)
      setShowModal(false)
    } catch (err) {
      setFormError(err?.message || 'Gagal menyimpan anggaran.')
    } finally {
      setSaving(false)
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return
    setSaving(true)
    setDeleteError('')
    try {
      await deleteBudget?.(deleteTarget.id)
      setDeleteTarget(null)
    } catch (err) {
      setDeleteError(err?.message || 'Gagal menghapus anggaran.')
    } finally {
      setSaving(false)
    }
  }

  function prevMonth() {
    if (month === 0) {
      setMonth(11)
      setYear((y) => y - 1)
    } else {
      setMonth((m) => m - 1)
    }
  }

  function nextMonth() {
    if (month === 11) {
      setMonth(0)
      setYear((y) => y + 1)
    } else {
      setMonth((m) => m + 1)
    }
  }

  if (loading) {
    return (
      <div className="p-5 md:p-8 font-sans flex items-center justify-center min-h-[60vh]">
        <div className="text-sm text-[#8F9089]">Memuat data...</div>
      </div>
    )
  }

  return (
    <div className="px-4 pt-[18px] pb-8 md:px-[30px] md:pt-[24px] md:pb-8 font-sans space-y-3 md:space-y-[18px]">
      {/* Mobile Header (32:829) */}
      <header className="flex md:hidden items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-[11px] bg-[#141513] flex items-center justify-center shrink-0">
            <span className="text-[12px] font-bold text-[#A7E344] leading-none">{initials}</span>
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#8F9089] leading-tight">
              {FULL_MONTHS[month].toUpperCase()} {year}
            </p>
            <h1 className="text-[18px] font-bold text-[#141513] tracking-[-0.015em] leading-tight">
              Anggaran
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
            <List size={16} weight="bold" />
          </button>
          <button
            type="button"
            onClick={openAdd}
            aria-label="Tambah anggaran"
            className="w-9 h-9 rounded-full bg-[#F14E23] text-white shadow-[0_6px_16px_rgba(241,78,35,0.24)] flex items-center justify-center hover:bg-[#DC4118] transition-colors cursor-pointer"
          >
            <Plus size={16} weight="bold" />
          </button>
        </div>
      </header>

      {/* Mobile Month Selector Pill (32:843) */}
      <div className="flex md:hidden items-center justify-between bg-white border border-[#E6E4DD] rounded-full px-[14px] py-[8px]">
        <button
          type="button"
          onClick={prevMonth}
          aria-label="Bulan sebelumnya mobile"
          className="p-1 rounded-full text-[#5F605A] hover:text-[#141513] hover:bg-[#F7F6F2] transition-colors cursor-pointer"
        >
          <CaretLeft size={14} weight="bold" />
        </button>
        <span className="text-[12.5px] font-bold text-[#141513]">
          {FULL_MONTHS[month]} {year}
        </span>
        <button
          type="button"
          onClick={nextMonth}
          aria-label="Bulan berikutnya mobile"
          className="p-1 rounded-full text-[#5F605A] hover:text-[#141513] hover:bg-[#F7F6F2] transition-colors cursor-pointer"
        >
          <CaretRight size={14} weight="bold" />
        </button>
      </div>

      {/* Desktop Header (32:636) */}
      <header className="hidden md:flex items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8F9089]">
            BATAS PENGELUARAN
          </p>
          <h1 className="text-[27px] font-bold text-[#141513] tracking-[-0.02em] leading-tight mt-[3px]">
            Anggaran
          </h1>
        </div>
        <div className="flex items-center gap-[10px] shrink-0">
          <div className="flex items-center gap-[10px] bg-white border border-[#E6E4DD] rounded-full px-3 py-[7px]">
            <button
              type="button"
              onClick={prevMonth}
              aria-label="Bulan sebelumnya"
              className="p-0.5 rounded-full text-[#5F605A] hover:text-[#141513] hover:bg-[#F7F6F2] transition-colors cursor-pointer"
            >
              <CaretLeft size={14} weight="bold" />
            </button>
            <span className="text-[12.5px] font-bold text-[#141513] min-w-[64px] text-center">
              {SHORT_MONTHS[month]} {year}
            </span>
            <button
              type="button"
              onClick={nextMonth}
              aria-label="Bulan berikutnya"
              className="p-0.5 rounded-full text-[#5F605A] hover:text-[#141513] hover:bg-[#F7F6F2] transition-colors cursor-pointer"
            >
              <CaretRight size={14} weight="bold" />
            </button>
          </div>
          <Button variant="primary" onClick={openAdd}>
            <Plus size={14} weight="bold" />
            <span>Tambah anggaran</span>
          </Button>
        </div>
      </header>

      {/* Mobile Obsidian Hero Card (32:847) */}
      <section className="md:hidden bg-[#141513] rounded-[22px] px-[18px] py-4 flex flex-col gap-2.5 text-[#FAFAF7]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11.5px] text-[#9B9D96]">
            Total anggaran · {enriched.length} kategori
          </span>
          <span
            className={`text-[11px] font-bold ${
              overallPct > 100 ? 'text-[#FF7E5C]' : 'text-[#A7E344]'
            }`}
          >
            {overallPct}% terpakai
          </span>
        </div>
        <div className="font-mono-num text-[26px] font-bold text-[#FAFAF7] tracking-[-0.02em] leading-tight">
          {formatRp(totalBudget)}
        </div>
        <div className="w-full h-[6px] rounded-full bg-white/15 overflow-hidden">
          <div
            className={`h-full rounded-full transition-[width,background-color] duration-300 ${
              overallPct > 100 ? 'bg-[#F14E23]' : 'bg-[#A7E344]'
            }`}
            style={{ width: `${overallPctClamped}%` }}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 pt-0.5">
          <div className="min-w-0">
            <p className="text-[10.5px] text-[#9B9D96]">Terpakai</p>
            <p className="font-mono-num text-[13px] font-bold text-[#FAFAF7] mt-0.5 truncate">
              {formatRp(totalSpent)}
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-[10.5px] text-[#9B9D96]">Sisa Anggaran</p>
            <p
              className={`font-mono-num text-[13px] font-bold mt-0.5 truncate ${
                remaining >= 0 ? 'text-[#A7E344]' : 'text-[#FF7E5C]'
              }`}
            >
              {formatSignedRp(remaining)}
            </p>
          </div>
        </div>
      </section>

      {/* Desktop Summary Cards (32:647) */}
      <section className="hidden md:grid md:grid-cols-3 gap-4">
        <div className="bg-[#141513] rounded-[20px] px-5 py-[18px] flex flex-col gap-2 text-[#FAFAF7]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] text-[#9B9D96]">
              Total anggaran · {SHORT_MONTHS[month]} {year}
            </span>
            <span
              className={`text-[11.5px] font-bold ${
                overallPct > 100 ? 'text-[#FF7E5C]' : 'text-[#A7E344]'
              }`}
            >
              {overallPct}% terpakai
            </span>
          </div>
          <div className="font-mono-num text-[26px] font-bold text-[#FAFAF7] tracking-[-0.02em] leading-tight">
            {formatRp(totalBudget)}
          </div>
          <div className="w-full h-[6px] rounded-full bg-white/15 overflow-hidden">
            <div
              className={`h-full rounded-full transition-[width,background-color] duration-300 ${
                overallPct > 100 ? 'bg-[#F14E23]' : 'bg-[#A7E344]'
              }`}
              style={{ width: `${overallPctClamped}%` }}
            />
          </div>
        </div>

        <div className="fm-card !rounded-[20px] px-5 py-[18px] flex flex-col gap-[6px]">
          <span className="text-[12px] text-[#8F9089]">Sudah Terpakai</span>
          <div className="font-mono-num text-[26px] font-bold text-[#141513] tracking-[-0.02em] leading-tight">
            {formatRp(totalSpent)}
          </div>
          <p className="text-[11px] text-[#5F605A] truncate">{monthPace.subtitle}</p>
        </div>

        <div className="fm-card !rounded-[20px] px-5 py-[18px] flex flex-col gap-[6px]">
          <span className="text-[12px] text-[#8F9089]">Sisa Anggaran</span>
          <div
            className={`font-mono-num text-[26px] font-bold tracking-[-0.02em] leading-tight ${
              remaining >= 0 ? 'text-[#356000]' : 'text-[#F14E23]'
            }`}
          >
            {formatSignedRp(remaining)}
          </div>
          <p className="text-[11px] text-[#5F605A] truncate">{overBudgetSummary}</p>
        </div>
      </section>

      {/* Budget Cards Grid (32:663 / 32:861) */}
      {enriched.length > 0 ? (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
          {enriched.map((b) => {
            const dotColor = categoryColorMap[b.category] || '#78716c'
            const barColor = b.overBudget
              ? 'bg-[#F14E23]'
              : b.nearLimit
              ? 'bg-[#E8A422]'
              : 'bg-[#141513]'
            const statusTextClass = b.overBudget
              ? 'text-[#F14E23] font-semibold'
              : b.nearLimit
              ? 'text-[#B77709] font-normal'
              : 'text-[#8F9089] font-normal'

            return (
              <article
                key={b.id}
                className={`bg-white rounded-[22px] px-[18px] py-4 flex flex-col gap-[11px] shadow-[0_1px_2px_rgba(20,21,19,0.04),0_8px_24px_rgba(20,21,19,0.04)] ${
                  b.overBudget
                    ? 'border-[1.4px] border-[#F14E23]'
                    : 'border border-[#E6E4DD]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-[10px] min-w-0">
                    <span
                      className="w-[10px] h-[10px] rounded-full shrink-0"
                      style={{ backgroundColor: dotColor }}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <h2 className="text-[14px] font-bold text-[#141513] leading-tight truncate">
                        {b.category}
                      </h2>
                      <p className="text-[11.5px] text-[#8F9089] leading-tight mt-[2px]">
                        Batas {formatRp(b.amount)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <div
                        className={`font-mono-num text-[14px] font-bold leading-tight ${
                          b.overBudget ? 'text-[#F14E23]' : 'text-[#141513]'
                        }`}
                      >
                        {formatRp(b.spent)}
                      </div>
                      <div className={`text-[11px] leading-tight mt-[2px] ${statusTextClass}`}>
                        {b.overBudget
                          ? `${formatRp(b.spent - b.amount)} kelebihan · ${b.pctRounded}%`
                          : `Sisa ${formatRp(b.amount - b.spent)} · ${b.pctRounded}%`}
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(b)}
                        aria-label={`Edit anggaran ${b.category}`}
                        className="p-1.5 rounded-lg text-[#8F9089] hover:text-[#141513] hover:bg-[#F7F6F2] transition-colors cursor-pointer"
                      >
                        <PencilSimple size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteError('')
                          setDeleteTarget(b)
                        }}
                        aria-label={`Hapus anggaran ${b.category}`}
                        className="p-1.5 rounded-lg text-[#8F9089] hover:text-[#F14E23] hover:bg-[#FFF0EB] transition-colors cursor-pointer"
                      >
                        <Trash size={14} />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Progress Bar + Month Pace Marker (32:680) */}
                <div className="relative h-[12px] w-full flex items-center">
                  <div className="w-full h-[7px] rounded-full bg-[#EAE8E1] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-[width,background-color] duration-300 ${barColor}`}
                      style={{ width: `${b.pctClamped}%` }}
                    />
                  </div>
                  {monthPace.showMarker && (
                    <span
                      aria-hidden="true"
                      title={`Laju bulan berjalan: ${monthPace.pct}%`}
                      className="absolute top-0 h-[12px] w-[2px] rounded-[1px] bg-[#5F605A] pointer-events-none"
                      style={{ left: `calc(${monthPace.pct}% - 1px)` }}
                    />
                  )}
                </div>
              </article>
            )
          })}
        </section>
      ) : (
        <section className="fm-card !rounded-[22px] py-12 px-6 text-center flex flex-col items-center gap-3">
          <div className="w-11 h-11 rounded-[14px] bg-[#F7F6F2] border border-[#E6E4DD] flex items-center justify-center text-[#8F9089]">
            <Target size={22} />
          </div>
          <div>
            <p className="text-[14px] font-bold text-[#141513]">
              Belum ada anggaran untuk bulan ini
            </p>
            <p className="text-[12px] text-[#8F9089] mt-0.5">
              Tambahkan batas pengeluaran per kategori untuk periode {FULL_MONTHS[month]} {year}.
            </p>
          </div>
          <Button variant="primary" onClick={openAdd} className="mt-1">
            <Plus size={14} weight="bold" />
            <span>Tambah anggaran</span>
          </Button>
        </section>
      )}

      {/* Add / Edit ModalSheet (32:973) */}
      <ModalSheet
        open={showModal}
        onClose={() => setShowModal(false)}
        title={editId ? 'Edit Anggaran' : 'Tambah Anggaran'}
        maxWidth="max-w-md"
      >
        <form onSubmit={save} className="space-y-3">
          {formError && (
            <div className="px-3.5 py-2.5 rounded-[12px] bg-[#FFF0EB] border border-[#F14E23]/25 text-[12px] font-medium text-[#F14E23]">
              {formError}
            </div>
          )}

          <div>
            <label
              htmlFor="budget-category"
              className="text-[11.5px] font-semibold text-[#5F605A] mb-[5px] block"
            >
              Kategori Pengeluaran
            </label>
            <select
              id="budget-category"
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              className="w-full px-3 py-2.5 text-[13px] font-medium text-[#141513] bg-white border border-[#E6E4DD] rounded-[14px] focus:outline-none focus:ring-2 focus:ring-[#141513]/15"
            >
              {expenseCategories.map((c) => {
                const taken = isCategoryTaken(c, form.month, form.year, editId)
                return (
                  <option key={c} value={c} disabled={taken}>
                    {c} {taken ? '(sudah ada)' : ''}
                  </option>
                )
              })}
            </select>
          </div>

          <div>
            <label
              htmlFor="budget-amount"
              className="text-[11.5px] font-semibold text-[#5F605A] mb-[5px] block"
            >
              Jumlah Anggaran (Rp)
            </label>
            <div className="bg-white border border-[#E6E4DD] rounded-[14px] px-3 py-2.5 flex items-center gap-1.5 focus-within:ring-2 focus-within:ring-[#141513]/15">
              <span className="text-[22px] font-bold text-[#141513] select-none leading-none">
                Rp
              </span>
              <input
                id="budget-amount"
                type="number"
                min="0"
                placeholder="0"
                value={form.amount}
                onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                className="w-full text-[22px] font-bold font-mono-num text-[#141513] bg-transparent leading-none focus:outline-none placeholder:text-[#8F9089]/50"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="budget-period"
              className="text-[11.5px] font-semibold text-[#5F605A] mb-[5px] block"
            >
              Periode Bulan
            </label>
            <select
              id="budget-period"
              value={`${form.year}-${form.month}`}
              onChange={(e) => {
                const [yStr, mStr] = e.target.value.split('-')
                setForm((f) => ({
                  ...f,
                  year: Number(yStr),
                  month: Number(mStr),
                }))
              }}
              className="w-full px-3 py-2.5 text-[13px] font-medium text-[#141513] bg-white border border-[#E6E4DD] rounded-[14px] focus:outline-none focus:ring-2 focus:ring-[#141513]/15"
            >
              {periodOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-2.5 pt-1.5">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="flex-1 py-3 rounded-full bg-white border border-[#E6E4DD] text-[13px] font-semibold text-[#141513] hover:bg-[#F7F6F2] transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-3 rounded-full fm-cta-vermilion text-[13px] font-bold text-white cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Menyimpan...' : 'Simpan Anggaran'}
            </button>
          </div>
        </form>
      </ModalSheet>

      {/* Delete Confirmation ModalSheet */}
      <ModalSheet
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Hapus Anggaran?"
        maxWidth="max-w-sm"
      >
        <div className="space-y-4">
          {deleteError && (
            <div className="px-3.5 py-2.5 rounded-[12px] bg-[#FFF0EB] border border-[#F14E23]/25 text-[12px] font-medium text-[#F14E23]">
              {deleteError}
            </div>
          )}
          <p className="text-[13px] text-[#5F605A] leading-relaxed">
            Anggaran kategori{' '}
            <span className="font-semibold text-[#141513]">{deleteTarget?.category}</span>{' '}
            untuk {FULL_MONTHS[month]} {year} akan dihapus permanen.
          </p>
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="flex-1 py-2.5 rounded-full bg-white border border-[#E6E4DD] text-[13px] font-semibold text-[#141513] hover:bg-[#F7F6F2] transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={confirmDelete}
              disabled={saving}
              className="flex-1 py-2.5 rounded-full fm-cta-vermilion text-[13px] font-bold text-white cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Menghapus...' : 'Hapus'}
            </button>
          </div>
        </div>
      </ModalSheet>
    </div>
  )
}
