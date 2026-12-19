import { useState, useMemo } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  Plus,
  PencilSimple,
  Trash,
  ArrowUpRight,
  ArrowDownLeft,
  ClockCounterClockwise,
  CheckCircle,
  List,
} from '@phosphor-icons/react'
import { useDummy } from '../data/DummyContext'
import { useAuth } from '../context/AuthContext'
import { debtsApi } from '../services/api'
import ModalSheet from '../components/ui/ModalSheet'
import SegmentedControl from '../components/ui/SegmentedControl'
import StatusPill, { Button } from '../components/ui/StatusPill'

const EMPTY_LIST = []

const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
]

function formatRp(n) {
  const num = Math.abs(Math.round(Number(n) || 0))
  return 'Rp ' + num.toLocaleString('id-ID')
}

function formatSignedRp(n) {
  const num = Math.round(Number(n) || 0)
  if (num < 0) return `-Rp ${Math.abs(num).toLocaleString('id-ID')}`
  return `Rp ${num.toLocaleString('id-ID')}`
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
  if (!dateStr) return ''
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

function getTodayStr() {
  return new Date().toISOString().slice(0, 10)
}

export default function Debts() {
  const dummy = useDummy() || {}
  const loading = Boolean(dummy.loading)
  const debts = dummy.debts ?? EMPTY_LIST
  const wallets = dummy.wallets ?? EMPTY_LIST
  const { createDebt, updateDebt, deleteDebt, addDebtPayment } = dummy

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
  const [payModal, setPayModal] = useState(null)
  const [filterStatus, setFilterStatus] = useState('all')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [payError, setPayError] = useState('')
  const [deleteError, setDeleteError] = useState('')

  const [expandedHistoryId, setExpandedHistoryId] = useState(null)
  const [paymentsByDebt, setPaymentsByDebt] = useState({})
  const [loadingHistoryId, setLoadingHistoryId] = useState(null)

  const walletNames = useMemo(() => wallets.map((w) => w.name), [wallets])

  const [form, setForm] = useState({
    name: '',
    type: 'debt',
    person: '',
    amount: '',
    paid: '',
    dueDate: '',
    note: '',
    status: 'active',
  })

  const [payForm, setPayForm] = useState({
    amount: '',
    wallet: '',
    date: getTodayStr(),
    note: '',
  })

  const displayName = auth?.user?.username || 'Pengguna'
  const initials = getInitials(displayName)

  const activeDebts = useMemo(
    () => debts.filter((d) => d.type === 'debt' && d.status === 'active'),
    [debts]
  )
  const activeReceivables = useMemo(
    () => debts.filter((d) => d.type === 'receivable' && d.status === 'active'),
    [debts]
  )
  const activeCount = activeDebts.length + activeReceivables.length
  const paidCount = useMemo(
    () => debts.filter((d) => d.status === 'paid').length,
    [debts]
  )

  const totalDebt = useMemo(
    () => activeDebts.reduce((s, d) => s + Math.max(0, (Number(d.amount) || 0) - (Number(d.paid) || 0)), 0),
    [activeDebts]
  )
  const totalReceivable = useMemo(
    () => activeReceivables.reduce((s, d) => s + Math.max(0, (Number(d.amount) || 0) - (Number(d.paid) || 0)), 0),
    [activeReceivables]
  )
  const netPosition = totalReceivable - totalDebt

  const debtSourcesLabel = useMemo(() => {
    if (activeDebts.length === 0) return 'Tidak ada hutang aktif'
    return activeDebts.map((d) => d.person || d.name).filter(Boolean).join(', ')
  }, [activeDebts])

  const receivableSourcesLabel = useMemo(() => {
    if (activeReceivables.length === 0) return 'Tidak ada piutang aktif'
    const names = activeReceivables.map((d) => d.person || d.name).filter(Boolean).join(', ')
    return `${names} · menanti bayar`
  }, [activeReceivables])

  const filtered = useMemo(() => {
    return debts.filter((d) => {
      if (filterStatus === 'active') return d.status === 'active'
      if (filterStatus === 'paid') return d.status === 'paid'
      return true
    })
  }, [debts, filterStatus])

  const filterTabs = useMemo(
    () => [
      { key: 'all', label: `Semua (${debts.length})` },
      { key: 'active', label: `Aktif (${activeCount})` },
      { key: 'paid', label: `Lunas (${paidCount})` },
    ],
    [debts.length, activeCount, paidCount]
  )

  function openAdd() {
    setEditId(null)
    setFormError('')
    setForm({
      name: '',
      type: 'debt',
      person: '',
      amount: '',
      paid: '0',
      dueDate: '',
      note: '',
      status: 'active',
    })
    setShowModal(true)
  }

  function openEdit(d) {
    setEditId(d.id)
    setFormError('')
    setForm({
      name: d.name || '',
      type: d.type || 'debt',
      person: d.person || '',
      amount: String(d.amount ?? ''),
      paid: String(d.paid ?? 0),
      dueDate: d.dueDate || '',
      note: d.note && d.note !== d.name ? d.note : '',
      status: d.status || 'active',
    })
    setShowModal(true)
  }

  async function save(e) {
    if (e) e.preventDefault()
    const trimmedName = form.name.trim()
    const parsedAmount = parseInt(form.amount, 10) || 0
    const parsedPaid = Math.max(0, parseInt(form.paid, 10) || 0)

    if (!trimmedName) {
      setFormError('Nama catatan harus diisi.')
      return
    }
    if (parsedAmount <= 0) {
      setFormError('Jumlah total harus lebih dari Rp 0.')
      return
    }

    const data = {
      name: trimmedName,
      type: form.type,
      person: form.person.trim(),
      amount: parsedAmount,
      paid: parsedPaid,
      dueDate: form.dueDate,
      note: form.note.trim() || trimmedName,
      status: form.status,
    }

    setSaving(true)
    setFormError('')
    try {
      if (editId) {
        await updateDebt?.(editId, data)
      } else {
        await createDebt?.(data)
      }
      setShowModal(false)
    } catch (err) {
      setFormError(err?.message || 'Gagal menyimpan catatan.')
    } finally {
      setSaving(false)
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return
    setSaving(true)
    setDeleteError('')
    try {
      await deleteDebt?.(deleteTarget.id)
      setDeleteTarget(null)
    } catch (err) {
      setDeleteError(err?.message || 'Gagal menghapus catatan.')
    } finally {
      setSaving(false)
    }
  }

  async function toggleStatus(d) {
    if (!d) return
    try {
      await updateDebt?.(d.id, { status: d.status === 'active' ? 'paid' : 'active' })
    } catch (err) {
      setFormError(err?.message || 'Gagal mengubah status.')
    }
  }

  function openPay(d) {
    setPayModal(d)
    setPayError('')
    const remaining = Math.max(0, (Number(d.amount) || 0) - (Number(d.paid) || 0))
    setPayForm({
      amount: String(remaining),
      wallet: walletNames[0] || '',
      date: getTodayStr(),
      note: '',
    })
  }

  async function confirmPay(e) {
    if (e) e.preventDefault()
    if (!payModal) return
    const amount = parseInt(payForm.amount, 10) || 0
    if (amount <= 0) {
      setPayError('Jumlah pembayaran harus lebih dari Rp 0.')
      return
    }
    if (!payForm.wallet) {
      setPayError('Pilih dompet terlebih dahulu.')
      return
    }
    const remaining = Math.max(0, (Number(payModal.amount) || 0) - (Number(payModal.paid) || 0))
    const payAmount = remaining > 0 ? Math.min(amount, remaining) : amount

    setSaving(true)
    setPayError('')
    try {
      await addDebtPayment?.(payModal.id, payForm.wallet, payAmount, payForm.date, payForm.note)
      if (expandedHistoryId === payModal.id) {
        loadPayments(payModal.id)
      }
      setPayModal(null)
    } catch (err) {
      setPayError(err?.message || 'Gagal memproses pembayaran.')
    } finally {
      setSaving(false)
    }
  }

  async function loadPayments(debtId) {
    setLoadingHistoryId(debtId)
    try {
      const list = await debtsApi.payments(debtId)
      setPaymentsByDebt((prev) => ({
        ...prev,
        [debtId]: Array.isArray(list) ? list : [],
      }))
    } catch {
      const fallback = debts.find((d) => d.id === debtId)?.payments
      setPaymentsByDebt((prev) => ({
        ...prev,
        [debtId]: Array.isArray(fallback) ? fallback : [],
      }))
    } finally {
      setLoadingHistoryId(null)
    }
  }

  function toggleHistory(debtId) {
    if (expandedHistoryId === debtId) {
      setExpandedHistoryId(null)
      return
    }
    setExpandedHistoryId(debtId)
    loadPayments(debtId)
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
      {/* Mobile Header (34:823) */}
      <header className="flex md:hidden items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-[11px] bg-[#141513] flex items-center justify-center shrink-0">
            <span className="text-[12px] font-bold text-[#A7E344] leading-none">{initials}</span>
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#8F9089] leading-tight">
              {activeCount} CATATAN AKTIF
            </p>
            <h1 className="text-[17.5px] font-bold text-[#141513] tracking-[-0.015em] leading-tight">
              Hutang / Piutang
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
            aria-label="Tambah catatan"
            className="w-9 h-9 rounded-full bg-[#F14E23] text-white shadow-[0_6px_16px_rgba(241,78,35,0.24)] flex items-center justify-center hover:bg-[#DC4118] transition-colors cursor-pointer"
          >
            <Plus size={16} weight="bold" />
          </button>
        </div>
      </header>

      {/* Desktop Header (34:681) */}
      <header className="hidden md:flex items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8F9089]">
            KEWAJIBAN &amp; PINJAMAN
          </p>
          <h1 className="text-[27px] font-bold text-[#141513] tracking-[-0.02em] leading-tight mt-[3px]">
            Hutang / Piutang
          </h1>
        </div>
        <Button variant="primary" onClick={openAdd}>
          <Plus size={14} weight="bold" />
          <span>Tambah catatan</span>
        </Button>
      </header>

      {/* Mobile Obsidian Hero Summary (34:837) */}
      <section className="md:hidden bg-[#141513] rounded-[22px] px-[18px] py-4 flex flex-col gap-2.5 text-[#FAFAF7]">
        <p className="text-[11.5px] text-[#9B9D96]">
          Posisi bersih pinjaman · {activeCount} aktif
        </p>
        <div className="font-mono-num text-[25px] font-bold text-[#FAFAF7] tracking-[-0.02em] leading-tight">
          {formatSignedRp(netPosition)}
        </div>
        <div className="grid grid-cols-2 gap-3 pt-0.5">
          <div className="min-w-0">
            <p className="text-[10.5px] text-[#9B9D96]">Sisa Hutang</p>
            <p className="font-mono-num text-[13.5px] font-bold text-[#FF7E5C] mt-0.5 truncate">
              {formatCompactRp(totalDebt)}
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-[10.5px] text-[#9B9D96]">Sisa Piutang</p>
            <p className="font-mono-num text-[13.5px] font-bold text-[#A7E344] mt-0.5 truncate">
              {formatCompactRp(totalReceivable)}
            </p>
          </div>
        </div>
      </section>

      {/* Desktop 3 Summary Cards (34:687) */}
      <section className="hidden md:grid grid-cols-3 gap-4">
        <div className="bg-[#141513] rounded-[20px] px-[20px] py-[18px] flex flex-col gap-[5px] text-[#FAFAF7]">
          <span className="text-[12px] text-[#9B9D96]">Posisi bersih pinjaman</span>
          <div className="font-mono-num text-[26px] font-bold text-[#FAFAF7] tracking-[-0.02em] leading-tight">
            {formatSignedRp(netPosition)}
          </div>
          <span className="text-[11px] text-[#A7E344]">
            {activeDebts.length} hutang aktif · {activeReceivables.length} piutang aktif · {paidCount} lunas
          </span>
        </div>

        <div className="fm-card rounded-[20px] px-[20px] py-[18px] flex flex-col gap-[5px] min-w-0">
          <span className="text-[12px] text-[#8F9089]">Sisa Hutang Aktif</span>
          <div className="font-mono-num text-[26px] font-bold text-[#F14E23] tracking-[-0.02em] leading-tight">
            {formatRp(totalDebt)}
          </div>
          <span className="text-[11px] text-[#5F605A] truncate">{debtSourcesLabel}</span>
        </div>

        <div className="fm-card rounded-[20px] px-[20px] py-[18px] flex flex-col gap-[5px] min-w-0">
          <span className="text-[12px] text-[#8F9089]">Sisa Piutang Aktif</span>
          <div className="font-mono-num text-[26px] font-bold text-[#356000] tracking-[-0.02em] leading-tight">
            {formatRp(totalReceivable)}
          </div>
          <span className="text-[11px] text-[#5F605A] truncate">{receivableSourcesLabel}</span>
        </div>
      </section>

      {/* Filter Bar & Helper Hint (34:700 & 34:847) */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div
          role="tablist"
          aria-label="Filter status hutang piutang"
          className="flex items-center gap-[6px] md:gap-1 md:bg-white md:border md:border-[#E6E4DD] md:rounded-full md:p-1"
        >
          {filterTabs.map((tab) => {
            const isActive = filterStatus === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setFilterStatus(tab.key)}
                className={`px-3 md:px-3.5 py-1.5 text-[11.5px] md:text-[12px] rounded-full transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-[#141513] text-[#FAFAF7] font-semibold'
                    : 'bg-white border border-[#E6E4DD] md:border-transparent md:bg-transparent text-[#5F605A] hover:text-[#141513] font-medium'
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        <p className="hidden md:block text-[12px] text-[#8F9089]">
          Klik Bayar / Terima untuk mencatat pelunasan ke dompet
        </p>
      </div>

      {/* Debt List */}
      <div className="space-y-2.5 md:space-y-3">
        {filtered.map((d) => {
          const amount = Number(d.amount) || 0
          const paid = Number(d.paid) || 0
          const remaining = Math.max(0, amount - paid)
          const pctRaw = amount > 0 ? (paid / amount) * 100 : 0
          const isPaid = d.status === 'paid'
          const pctClamped = isPaid ? 100 : Math.min(100, Math.max(0, pctRaw))
          const pctRounded = Math.round(pctClamped)
          const isActive = d.status === 'active'
          const overdue = isActive && Boolean(d.dueDate) && new Date(d.dueDate) < new Date()
          const isDebt = d.type === 'debt'
          const isExpanded = expandedHistoryId === d.id
          const historyItems = paymentsByDebt[d.id] || []
          const dueLabel = formatShortDate(d.dueDate)

          return (
            <article
              key={d.id}
              className={`fm-card px-[18px] py-[14px] md:py-[16px] flex flex-col gap-[10px] md:gap-[12px] transition-[opacity,border-color] ${
                overdue
                  ? 'border-[1.4px]! border-[#F14E23]!'
                  : isPaid
                    ? 'opacity-72'
                    : ''
              }`}
            >
              {/* Card Top Row */}
              <div className="flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div
                    className={`w-[38px] h-[38px] rounded-[11px] flex items-center justify-center shrink-0 ${
                      isDebt ? 'bg-[#FFF0EB] text-[#F14E23]' : 'bg-[#EEF9DA] text-[#356000]'
                    }`}
                  >
                    {isDebt ? (
                      <ArrowUpRight size={16} weight="bold" />
                    ) : (
                      <ArrowDownLeft size={16} weight="bold" />
                    )}
                  </div>
                  <div className="min-w-0 flex flex-col gap-[2px]">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[14px] font-bold text-[#141513] truncate">
                        {d.name}
                      </span>
                      {isPaid && (
                        <StatusPill status="success" label="Lunas" dot={false} />
                      )}
                      {overdue && (
                        <span className="hidden md:inline-flex">
                          <StatusPill status="due" label="Terlambat" dot={false} />
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap text-[11.5px] text-[#8F9089]">
                      <span className="truncate">
                        {d.person || '-'} · {isDebt ? 'Hutang' : 'Piutang'}
                        {dueLabel && (
                          <span className="hidden md:inline"> · Jatuh tempo {dueLabel}</span>
                        )}
                      </span>
                      {overdue && (
                        <span className="inline-flex md:hidden">
                          <StatusPill status="due" label="Terlambat" dot={false} />
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 md:gap-2 shrink-0">
                  {isActive && (
                    <button
                      type="button"
                      onClick={() => openPay(d)}
                      className={`px-3 py-[6px] rounded-full text-[11.5px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        isDebt
                          ? 'bg-[#141513] text-[#FAFAF7] hover:bg-[#232521]'
                          : 'bg-[#EEF9DA] text-[#356000] hover:bg-[#E2F4C3]'
                      }`}
                    >
                      {isDebt ? 'Bayar' : 'Terima'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => toggleHistory(d.id)}
                    aria-label={`Riwayat ${d.name}`}
                    title="Riwayat pembayaran"
                    className={`hidden md:inline-flex p-1.5 rounded-lg transition-colors cursor-pointer ${
                      isExpanded
                        ? 'text-[#141513] bg-[#F7F6F2]'
                        : 'text-[#8F9089] hover:text-[#141513] hover:bg-[#F7F6F2]'
                    }`}
                  >
                    <ClockCounterClockwise size={14} weight="bold" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleStatus(d)}
                    aria-label={isActive ? `Tandai lunas ${d.name}` : `Aktifkan kembali ${d.name}`}
                    title={isActive ? 'Tandai Lunas' : 'Aktifkan kembali'}
                    className={`hidden md:inline-flex p-1.5 rounded-lg transition-colors cursor-pointer ${
                      isPaid
                        ? 'text-[#356000] bg-[#EEF9DA]/70 hover:bg-[#EEF9DA]'
                        : 'text-[#8F9089] hover:text-[#356000] hover:bg-[#EEF9DA]'
                    }`}
                  >
                    <CheckCircle size={14} weight={isPaid ? 'fill' : 'regular'} />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(d)}
                    aria-label={`Edit ${d.name}`}
                    title="Edit catatan"
                    className="p-1.5 rounded-lg text-[#8F9089] hover:text-[#141513] hover:bg-[#F7F6F2] transition-colors cursor-pointer"
                  >
                    <PencilSimple size={14} weight="bold" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDeleteError('')
                      setDeleteTarget(d)
                    }}
                    aria-label={`Hapus ${d.name}`}
                    title="Hapus catatan"
                    className="p-1.5 rounded-lg text-[#8F9089] hover:text-[#F14E23] hover:bg-[#FFF0EB] transition-colors cursor-pointer"
                  >
                    <Trash size={14} weight="bold" />
                  </button>
                </div>
              </div>

              {/* Amount & Progress Summary */}
              <div className="flex flex-col gap-1 md:flex-row md:items-baseline md:justify-between">
                <div
                  className={`font-mono-num text-[18px] font-bold tracking-[-0.01em] ${
                    isPaid
                      ? 'text-[#356000]'
                      : isDebt
                        ? 'text-[#F14E23]'
                        : 'text-[#356000]'
                  }`}
                >
                  {isPaid ? 'Rp 0 (Lunas)' : formatRp(remaining)}
                </div>
                <button
                  type="button"
                  onClick={() => toggleHistory(d.id)}
                  className="text-left text-[11.5px] font-medium text-[#8F9089] hover:text-[#141513] transition-colors cursor-pointer"
                  title="Klik untuk melihat riwayat pembayaran"
                >
                  Terbayar {formatRp(paid)} dari {formatRp(amount)} ({pctRounded}%)
                </button>
              </div>

              {/* Progress Bar */}
              <div className="w-full h-[6px] bg-[#EAE8E1] rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-[width,background-color] duration-300 ${
                    isDebt && !isPaid ? 'bg-[#F14E23]' : 'bg-[#A7E344]'
                  }`}
                  style={{ width: pctClamped > 0 ? `${pctClamped}%` : '6px' }}
                />
              </div>

              {/* Optional Custom Note */}
              {d.note && d.note !== d.name && (
                <p className="text-[11.5px] text-[#8F9089] italic leading-snug">{d.note}</p>
              )}

              {/* Expandable Payment History */}
              {isExpanded && (
                <div className="pt-2.5 mt-0.5 border-t border-[#E6E4DD] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#8F9089]">
                      Riwayat Pembayaran
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleStatus(d)}
                      className="text-[11.5px] font-semibold text-[#5F605A] hover:text-[#141513] cursor-pointer"
                    >
                      {isActive ? 'Tandai Lunas' : 'Aktifkan kembali'}
                    </button>
                  </div>

                  {loadingHistoryId === d.id ? (
                    <p className="text-[12px] text-[#8F9089] py-1">Memuat riwayat...</p>
                  ) : historyItems.length === 0 ? (
                    <p className="text-[12px] text-[#8F9089] py-1">
                      Belum ada riwayat pembayaran tercatat.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {historyItems.map((p, idx) => (
                        <div
                          key={p.id ?? idx}
                          className="flex items-center justify-between gap-3 px-3 py-2 rounded-[12px] bg-[#F7F6F2] border border-[#E6E4DD]/70 text-[12px]"
                        >
                          <div className="min-w-0">
                            <p className="font-medium text-[#141513] truncate">
                              {p.note || (isDebt ? 'Pembayaran cicilan' : 'Penerimaan piutang')}
                            </p>
                            <p className="text-[11px] text-[#8F9089]">
                              {formatShortDate(p.date) || '-'}
                            </p>
                          </div>
                          <span
                            className={`font-mono-num font-bold shrink-0 ${
                              isDebt ? 'text-[#F14E23]' : 'text-[#356000]'
                            }`}
                          >
                            {formatRp(p.amount)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </article>
          )
        })}
      </div>

      {filtered.length === 0 && (
        <div className="fm-card px-6 py-12 text-center space-y-3">
          <p className="text-sm font-medium text-[#8F9089]">
            {filterStatus === 'paid'
              ? 'Belum ada catatan yang lunas'
              : filterStatus === 'active'
                ? 'Tidak ada hutang atau piutang aktif'
                : 'Belum ada catatan hutang atau piutang'}
          </p>
          <Button variant="primary" onClick={openAdd}>
            <Plus size={14} weight="bold" />
            <span>Tambah catatan</span>
          </Button>
        </div>
      )}

      {/* Bayar Hutang / Terima Piutang ModalSheet (34:956) */}
      <ModalSheet
        open={Boolean(payModal)}
        onClose={() => setPayModal(null)}
        title={payModal?.type === 'debt' ? 'Bayar Hutang' : 'Terima Piutang'}
        maxWidth="max-w-md"
      >
        {payModal && (
          <form onSubmit={confirmPay} className="space-y-3">
            {payError && (
              <div className="px-3.5 py-2.5 rounded-[12px] bg-[#FFF0EB] border border-[#F14E23]/25 text-[12px] font-medium text-[#F14E23]">
                {payError}
              </div>
            )}

            {/* Target Summary Row */}
            <div className="bg-white border border-[#E6E4DD] rounded-[14px] px-3 py-2.5 flex items-center gap-2.5">
              <div
                className={`w-8 h-8 rounded-[10px] flex items-center justify-center shrink-0 ${
                  payModal.type === 'debt'
                    ? 'bg-[#FFF0EB] text-[#F14E23]'
                    : 'bg-[#EEF9DA] text-[#356000]'
                }`}
              >
                {payModal.type === 'debt' ? (
                  <ArrowUpRight size={15} weight="bold" />
                ) : (
                  <ArrowDownLeft size={15} weight="bold" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-[13px] font-bold text-[#141513] truncate">{payModal.name}</p>
                <p className="text-[11.5px] text-[#8F9089]">
                  {payModal.type === 'debt' ? 'Sisa tagihan' : 'Sisa piutang'}{' '}
                  {formatRp(Math.max(0, (Number(payModal.amount) || 0) - (Number(payModal.paid) || 0)))}
                </p>
              </div>
            </div>

            {/* Amount */}
            <div>
              <label
                htmlFor="debt-pay-amount"
                className="text-[11.5px] font-semibold text-[#5F605A] mb-[5px] block"
              >
                Jumlah Pembayaran (Rp)
              </label>
              <div className="bg-white border border-[#E6E4DD] rounded-[14px] px-3 py-3 flex items-center gap-1.5 focus-within:ring-2 focus-within:ring-[#141513]/15">
                <span className="text-[22px] font-bold text-[#141513] select-none leading-none">
                  Rp
                </span>
                <input
                  id="debt-pay-amount"
                  type="number"
                  min="1"
                  placeholder="0"
                  value={payForm.amount}
                  onChange={(e) => setPayForm((f) => ({ ...f, amount: e.target.value }))}
                  className="w-full text-[22px] font-bold font-mono-num text-[#141513] bg-transparent leading-none focus:outline-none placeholder:text-[#8F9089]/50"
                />
              </div>
            </div>

            {/* Wallet */}
            <div>
              <label
                htmlFor="debt-pay-wallet"
                className="text-[11.5px] font-semibold text-[#5F605A] mb-[5px] block"
              >
                {payModal.type === 'debt' ? 'Dompet Asal' : 'Dompet Tujuan'}
              </label>
              <select
                id="debt-pay-wallet"
                value={payForm.wallet}
                onChange={(e) => setPayForm((f) => ({ ...f, wallet: e.target.value }))}
                className="w-full px-3 py-2.5 text-[13px] font-medium text-[#141513] bg-white border border-[#E6E4DD] rounded-[14px] focus:outline-none focus:ring-2 focus:ring-[#141513]/15"
              >
                {wallets.length === 0 ? (
                  <option value="">Belum ada dompet</option>
                ) : (
                  wallets.map((w) => (
                    <option key={w.id ?? w.name} value={w.name}>
                      {w.name} ({formatRp(w.balance || 0)})
                    </option>
                  ))
                )}
              </select>
            </div>

            {/* Date */}
            <div>
              <label
                htmlFor="debt-pay-date"
                className="text-[11.5px] font-semibold text-[#5F605A] mb-[5px] block"
              >
                Tanggal Pembayaran
              </label>
              <input
                id="debt-pay-date"
                type="date"
                value={payForm.date}
                onChange={(e) => setPayForm((f) => ({ ...f, date: e.target.value }))}
                className="w-full px-3 py-2.5 text-[13px] font-medium text-[#141513] bg-white border border-[#E6E4DD] rounded-[14px] focus:outline-none focus:ring-2 focus:ring-[#141513]/15"
              />
            </div>

            {/* Note */}
            <div>
              <label
                htmlFor="debt-pay-note"
                className="text-[11.5px] font-semibold text-[#5F605A] mb-[5px] block"
              >
                Catatan <span className="text-[#8F9089] font-normal">(opsional)</span>
              </label>
              <input
                id="debt-pay-note"
                type="text"
                placeholder="Catatan pembayaran"
                value={payForm.note}
                onChange={(e) => setPayForm((f) => ({ ...f, note: e.target.value }))}
                className="w-full px-3 py-2.5 text-[13px] font-medium text-[#141513] bg-white border border-[#E6E4DD] rounded-[14px] focus:outline-none focus:ring-2 focus:ring-[#141513]/15 placeholder:text-[#8F9089]"
              />
            </div>

            <div className="flex gap-2.5 pt-1.5">
              <button
                type="button"
                onClick={() => setPayModal(null)}
                className="flex-1 py-3 rounded-full bg-white border border-[#E6E4DD] text-[13px] font-semibold text-[#141513] hover:bg-[#F7F6F2] transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 py-3 rounded-full fm-cta-vermilion text-[13px] font-bold text-white cursor-pointer disabled:opacity-50"
              >
                {saving
                  ? 'Memproses...'
                  : payModal.type === 'debt'
                    ? 'Konfirmasi Bayar'
                    : 'Konfirmasi Terima'}
              </button>
            </div>
          </form>
        )}
      </ModalSheet>

      {/* Tambah / Edit Hutang / Piutang ModalSheet (34:993) */}
      <ModalSheet
        open={showModal}
        onClose={() => setShowModal(false)}
        title={editId ? 'Edit Hutang / Piutang' : 'Tambah Hutang / Piutang'}
        maxWidth="max-w-md"
      >
        <form onSubmit={save} className="space-y-3">
          {formError && (
            <div className="px-3.5 py-2.5 rounded-[12px] bg-[#FFF0EB] border border-[#F14E23]/25 text-[12px] font-medium text-[#F14E23]">
              {formError}
            </div>
          )}

          {/* Type Switcher */}
          <SegmentedControl
            options={[
              { value: 'debt', label: 'Hutang' },
              { value: 'receivable', label: 'Piutang' },
            ]}
            value={form.type}
            onChange={(val) => setForm((f) => ({ ...f, type: val }))}
            variant="vermilion"
            fullWidth
            ariaLabel="Tipe catatan"
          />

          <div>
            <label
              htmlFor="debt-name"
              className="text-[11.5px] font-semibold text-[#5F605A] mb-[5px] block"
            >
              Nama Catatan
            </label>
            <input
              id="debt-name"
              type="text"
              placeholder="Contoh: Cicilan Laptop"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="w-full px-3 py-2.5 text-[13px] font-medium text-[#141513] bg-white border border-[#E6E4DD] rounded-[14px] focus:outline-none focus:ring-2 focus:ring-[#141513]/15 placeholder:text-[#8F9089]"
            />
          </div>

          <div>
            <label
              htmlFor="debt-person"
              className="text-[11.5px] font-semibold text-[#5F605A] mb-[5px] block"
            >
              Nama Orang / Institusi
            </label>
            <input
              id="debt-person"
              type="text"
              placeholder="Contoh: Budi Santoso, Bank Mandiri"
              value={form.person}
              onChange={(e) => setForm((f) => ({ ...f, person: e.target.value }))}
              className="w-full px-3 py-2.5 text-[13px] font-medium text-[#141513] bg-white border border-[#E6E4DD] rounded-[14px] focus:outline-none focus:ring-2 focus:ring-[#141513]/15 placeholder:text-[#8F9089]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="debt-amount"
                className="text-[11.5px] font-semibold text-[#5F605A] mb-[5px] block"
              >
                Jumlah Total
              </label>
              <div className="bg-white border border-[#E6E4DD] rounded-[14px] px-3 py-2.5 flex items-center gap-1 focus-within:ring-2 focus-within:ring-[#141513]/15">
                <span className="text-[13px] font-semibold text-[#8F9089] select-none">Rp</span>
                <input
                  id="debt-amount"
                  type="number"
                  min="0"
                  placeholder="0"
                  value={form.amount}
                  onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                  className="w-full text-[13px] font-medium font-mono-num text-[#141513] bg-transparent focus:outline-none placeholder:text-[#8F9089]/50"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="debt-paid"
                className="text-[11.5px] font-semibold text-[#5F605A] mb-[5px] block"
              >
                Sudah Dibayar
              </label>
              <div className="bg-white border border-[#E6E4DD] rounded-[14px] px-3 py-2.5 flex items-center gap-1 focus-within:ring-2 focus-within:ring-[#141513]/15">
                <span className="text-[13px] font-semibold text-[#8F9089] select-none">Rp</span>
                <input
                  id="debt-paid"
                  type="number"
                  min="0"
                  placeholder="0"
                  value={form.paid}
                  onChange={(e) => setForm((f) => ({ ...f, paid: e.target.value }))}
                  className="w-full text-[13px] font-medium font-mono-num text-[#141513] bg-transparent focus:outline-none placeholder:text-[#8F9089]/50"
                />
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="debt-due-date"
              className="text-[11.5px] font-semibold text-[#5F605A] mb-[5px] block"
            >
              Jatuh Tempo
            </label>
            <input
              id="debt-due-date"
              type="date"
              value={form.dueDate}
              onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))}
              className="w-full px-3 py-2.5 text-[13px] font-medium text-[#141513] bg-white border border-[#E6E4DD] rounded-[14px] focus:outline-none focus:ring-2 focus:ring-[#141513]/15"
            />
          </div>

          {editId && (
            <div>
              <span className="text-[11.5px] font-semibold text-[#5F605A] mb-[5px] block">
                Status
              </span>
              <SegmentedControl
                options={[
                  { value: 'active', label: 'Aktif' },
                  { value: 'paid', label: 'Lunas' },
                ]}
                value={form.status}
                onChange={(val) => setForm((f) => ({ ...f, status: val }))}
                size="sm"
                fullWidth
                ariaLabel="Status catatan"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="debt-note"
              className="text-[11.5px] font-semibold text-[#5F605A] mb-[5px] block"
            >
              Catatan <span className="text-[#8F9089] font-normal">(opsional)</span>
            </label>
            <input
              id="debt-note"
              type="text"
              placeholder="Catatan tambahan"
              value={form.note}
              onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
              className="w-full px-3 py-2.5 text-[13px] font-medium text-[#141513] bg-white border border-[#E6E4DD] rounded-[14px] focus:outline-none focus:ring-2 focus:ring-[#141513]/15 placeholder:text-[#8F9089]"
            />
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
              {saving ? 'Menyimpan...' : 'Simpan Catatan'}
            </button>
          </div>
        </form>
      </ModalSheet>

      {/* Delete Confirmation ModalSheet */}
      <ModalSheet
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Hapus Data?"
        maxWidth="max-w-sm"
      >
        <div className="space-y-4">
          {deleteError && (
            <div className="px-3.5 py-2.5 rounded-[12px] bg-[#FFF0EB] border border-[#F14E23]/25 text-[12px] font-medium text-[#F14E23]">
              {deleteError}
            </div>
          )}
          <p className="text-[13px] text-[#5F605A] leading-relaxed">
            Catatan{' '}
            <span className="font-semibold text-[#141513]">{deleteTarget?.name}</span>{' '}
            yang sudah dihapus tidak dapat dikembalikan.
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
