import { useState, useMemo, useEffect, useRef } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import {
  ReducedMotionConfig,
  scale,
  spring,
  useShouldReduceMotion,
  useTempoTransition,
} from '@animate-ui/react/utils/motion'
import {
  MagnifyingGlass,
  Bell,
  ArrowsLeftRight,
  Plus,
  List,
  Check,
  Warning,
  Clock,
  ArrowRight,
  Wallet,
  Receipt,
  ChartPieSlice,
  HandCoins,
} from '@phosphor-icons/react'
import { useDummy } from '../data/DummyContext'
import { useAuth } from '../context/AuthContext'
import ModalSheet from '../components/ui/ModalSheet'
import SegmentedControl from '../components/ui/SegmentedControl'
import StatusPill, { Button } from '../components/ui/StatusPill'

const EMPTY_LIST = []

function formatRp(n) {
  const num = Number(n) || 0
  const prefix = num < 0 ? '-Rp ' : 'Rp '
  return prefix + Math.abs(Math.round(num)).toLocaleString('id-ID')
}

function formatCompactRp(n) {
  const num = Number(n) || 0
  const abs = Math.abs(num)
  const sign = num < 0 ? '-' : ''
  if (abs >= 1_000_000_000) {
    const val = (abs / 1_000_000_000).toFixed(2).replace(/\.?0+$/, '').replace('.', ',')
    return `${sign}Rp ${val}M`
  }
  if (abs >= 1_000_000) {
    const val = (abs / 1_000_000).toFixed(2).replace(/\.?0+$/, '').replace('.', ',')
    return `${sign}Rp ${val}jt`
  }
  if (abs >= 1_000) {
    const val = Math.round(abs / 1_000)
    return `${sign}Rp ${val}rb`
  }
  return `${sign}Rp ${Math.round(abs).toLocaleString('id-ID')}`
}

function formatAxisRp(n) {
  const num = Number(n) || 0
  if (num === 0) return 'Rp 0'
  if (num >= 1_000_000) {
    const val = (num / 1_000_000).toFixed(1).replace(/\.0$/, '').replace('.', ',')
    return `Rp ${val}jt`
  }
  if (num >= 1_000) {
    return `Rp ${Math.round(num / 1_000)}rb`
  }
  return `Rp ${Math.round(num)}`
}

function getGreeting(date = new Date()) {
  const hour = date.getHours()
  if (hour < 11) return 'Selamat pagi'
  if (hour < 15) return 'Selamat siang'
  if (hour < 18) return 'Selamat sore'
  return 'Selamat malam'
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

function getFirstName(name) {
  const cleaned = String(name || '').trim()
  if (!cleaned) return 'Pengguna'
  const first = cleaned.split(/\s+/)[0]
  return first.charAt(0).toUpperCase() + first.slice(1)
}

function getDaysDiff(dateStr, fromDate = new Date()) {
  if (!dateStr) return null
  const target = new Date(dateStr)
  if (Number.isNaN(target.getTime())) return null
  const startOfToday = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate())
  const startOfTarget = new Date(target.getFullYear(), target.getMonth(), target.getDate())
  return Math.round((startOfTarget - startOfToday) / (1000 * 60 * 60 * 24))
}

function formatShortDayMonth(dateStr) {
  if (!dateStr) return '-'
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return dateStr
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
}

function walletSubtitle(w) {
  if (w.type === 'credit') {
    return w.limit ? `Limit ${formatCompactRp(w.limit)}` : 'Kartu kredit'
  }
  if (w.type === 'bank') return 'Rekening bank'
  if (w.type === 'cash') return 'Kas harian'
  if (w.type === 'ewallet') return 'E-Wallet'
  return 'Dompet'
}

function buildSparklineGeometry(values, width = 560, height = 46) {
  const padX = 4
  const padY = 6
  const innerW = width - padX * 2
  const innerH = height - padY * 2
  const pts = values.length >= 2 ? values : [0, 0, 0, 0, 0, 0]
  const min = Math.min(...pts)
  const max = Math.max(...pts)
  const span = max - min

  const coords = pts.map((v, idx) => {
    const x = padX + (idx / (pts.length - 1)) * innerW
    const ratio = span === 0 ? 0.5 : (v - min) / span
    const y = padY + (1 - ratio) * innerH
    return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) }
  })

  const linePath = coords
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
    .join(' ')

  const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${height} L ${coords[0].x} ${height} Z`
  const last = coords[coords.length - 1]
  return { linePath, areaPath, last }
}

function HeroSparkline({ values, heightClass = 'h-[46px]', gradientId = 'fm-spark-grad' }) {
  const { linePath, areaPath, last } = useMemo(
    () => buildSparklineGeometry(values, 560, 46),
    [values]
  )

  return (
    <svg
      viewBox="0 0 560 46"
      preserveAspectRatio="none"
      className={`w-full ${heightClass} overflow-visible`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#A7E344" stopOpacity="0.26" />
          <stop offset="100%" stopColor="#A7E344" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradientId})`} />
      <path
        d={linePath}
        fill="none"
        stroke="#A7E344"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={last.x} cy={last.y} r="3.5" fill="#A7E344" />
    </svg>
  )
}

function NotifPopover({ attentionItems, renderAttentionIcon, handleAttentionAction }) {
  const reduce = useShouldReduceMotion()
  const popTransition = useTempoTransition(spring.pop)
  const hidden = { opacity: 0, scale: reduce ? 1 : scale.popover }

  return (
    <motion.div
      role="dialog"
      aria-label="Ringkasan notifikasi"
      initial={hidden}
      animate={{ opacity: 1, scale: 1, transition: popTransition }}
      exit={{ ...hidden, transition: popTransition }}
      style={{ transformOrigin: 'top right' }}
      className="hidden md:block absolute right-0 mt-2 w-[340px] bg-white border border-[#E6E4DD] rounded-[20px] shadow-[0_12px_32px_rgba(20,21,19,0.16)] p-4 z-40"
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-[13.5px] font-bold text-[#141513]">Notifikasi &amp; Pengingat</span>
        <span className="text-[11px] font-mono-num text-[#8F9089]">
          {attentionItems.length} aktif
        </span>
      </div>
      {attentionItems.length > 0 ? (
        <div className="flex flex-col gap-2 max-h-[280px] overflow-y-auto">
          {attentionItems.map((item) => (
            <div
              key={item.id}
              className="bg-[#F7F6F2] rounded-[12px] p-2.5 flex items-center justify-between gap-2.5"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {renderAttentionIcon(item.tone)}
                <div className="min-w-0">
                  <p className="text-[12.5px] font-semibold text-[#141513] truncate">
                    {item.title}
                  </p>
                  <p className="text-[11px] text-[#8F9089] truncate">{item.subtitle}</p>
                </div>
              </div>
              <Button
                variant="pill"
                onClick={() => handleAttentionAction(item)}
                className="shrink-0"
              >
                {item.actionLabel}
              </Button>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-[12px] text-[#8F9089] py-4 text-center">
          Semua beres! Tidak ada pengingat mendesak saat ini.
        </p>
      )}
    </motion.div>
  )
}

export default function Dashboard() {
  const navigate = useNavigate()
  const outletContext = useOutletContext() || {}
  const { openMobileMenu } = outletContext

  const dummy = useDummy() || {}
  const loading = dummy.loading ?? false
  const transactions = dummy.transactions ?? EMPTY_LIST
  const wallets = dummy.wallets ?? EMPTY_LIST
  const categories = dummy.categories ?? EMPTY_LIST
  const budgets = dummy.budgets ?? EMPTY_LIST
  const debts = dummy.debts ?? EMPTY_LIST
  const goals = dummy.goals ?? EMPTY_LIST
  const recurring = dummy.recurring ?? EMPTY_LIST
  const createTransaction = dummy.createTransaction
  const addDebtPayment = dummy.addDebtPayment

  let auth = null
  try {
    auth = useAuth()
  } catch {
    auth = null
  }

  const now = useMemo(() => new Date(), [])
  const todayStr = useMemo(() => {
    const y = now.getFullYear()
    const m = String(now.getMonth() + 1).padStart(2, '0')
    const d = String(now.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  }, [now])

  const displayName = auth?.user?.username || 'Pengguna'
  const firstName = getFirstName(displayName)
  const initials = getInitials(displayName)
  const greeting = getGreeting(now)

  const desktopDateLabel = now
    .toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
    .toUpperCase()

  const mobileDateLabel = now
    .toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'short',
    })
    .toUpperCase()

  const shortMonthRaw = now.toLocaleDateString('id-ID', { month: 'short' })
  const shortMonth = shortMonthRaw.charAt(0).toUpperCase() + shortMonthRaw.slice(1)
  const fullMonthRaw = now.toLocaleDateString('id-ID', { month: 'long' })
  const fullMonth = fullMonthRaw.charAt(0).toUpperCase() + fullMonthRaw.slice(1)

  const monthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
  const dayOfMonth = now.getDate()
  const monthPacePct = Math.round((dayOfMonth / daysInMonth) * 100)

  // Interactive UI state
  const [cashflowMonths, setCashflowMonths] = useState(6)
  const [selectedCashflowIdx, setSelectedCashflowIdx] = useState(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [notifOpen, setNotifOpen] = useState(false)
  const [txModalOpen, setTxModalOpen] = useState(false)
  const [transferModalOpen, setTransferModalOpen] = useState(false)
  const [payDebtTarget, setPayDebtTarget] = useState(null)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 767px)').matches : false
  )

  const notifRef = useRef(null)
  const searchInputRef = useRef(null)

  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    const mq = window.matchMedia('(max-width: 767px)')
    setIsMobile(mq.matches)
    const handler = (e) => setIsMobile(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  const defaultExpenseCat = useMemo(
    () => categories.find((c) => c.type === 'expense')?.name || categories[0]?.name || 'Lainnya',
    [categories]
  )
  const defaultIncomeCat = useMemo(
    () => categories.find((c) => c.type === 'income')?.name || categories[0]?.name || 'Gaji',
    [categories]
  )

  const [txForm, setTxForm] = useState({
    type: 'expense',
    amount: '',
    category: '',
    subcategory: '',
    wallet: '',
    date: todayStr,
    note: '',
    memo: '',
  })

  const [transferForm, setTransferForm] = useState({
    wallet: '',
    transferWallet: '',
    amount: '',
    date: todayStr,
    note: '',
  })

  const [payForm, setPayForm] = useState({
    amount: '',
    wallet: '',
    date: todayStr,
    note: '',
  })

  // Keyboard shortcuts: Cmd/Ctrl+K for quick search, Escape for notification popover
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setNotifOpen(false)
        setSearchOpen((prev) => !prev)
      } else if (e.key === 'Escape' && notifOpen) {
        setNotifOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [notifOpen])

  useEffect(() => {
    if (!notifOpen) return undefined
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [notifOpen])

  useEffect(() => {
    if (searchOpen) {
      const id = window.setTimeout(() => {
        searchInputRef.current?.focus()
      }, 20)
      return () => window.clearTimeout(id)
    }
    return undefined
  }, [searchOpen])

  // Core derived data
  const monthTransactions = useMemo(
    () => transactions.filter((t) => String(t.date || '').startsWith(monthStr)),
    [transactions, monthStr]
  )

  const income = useMemo(
    () => monthTransactions.filter((t) => t.type === 'income').reduce((s, t) => s + (Number(t.amount) || 0), 0),
    [monthTransactions]
  )

  const expense = useMemo(
    () => monthTransactions.filter((t) => t.type === 'expense').reduce((s, t) => s + (Number(t.amount) || 0), 0),
    [monthTransactions]
  )

  const netCashflow = income - expense

  const activeWallets = useMemo(
    () => wallets.filter((w) => w.active !== false),
    [wallets]
  )
  const includedWallets = useMemo(
    () => wallets.filter((w) => !w.exclude),
    [wallets]
  )
  const totalBalance = useMemo(
    () => includedWallets.reduce((s, w) => s + (Number(w.balance) || 0), 0),
    [includedWallets]
  )

  const walletCounts = useMemo(() => {
    const creditCount = activeWallets.filter((w) => w.type === 'credit').length
    const nonCreditCount = activeWallets.length - creditCount
    return { nonCreditCount, creditCount }
  }, [activeWallets])

  const activeDebtsOnly = useMemo(
    () => debts.filter((d) => d.type === 'debt' && d.status === 'active'),
    [debts]
  )
  const activeReceivables = useMemo(
    () => debts.filter((d) => d.type === 'receivable' && d.status === 'active'),
    [debts]
  )
  const totalActiveDebt = useMemo(
    () => activeDebtsOnly.reduce((s, d) => s + Math.max(0, (Number(d.amount) || 0) - (Number(d.paid) || 0)), 0),
    [activeDebtsOnly]
  )

  // Cashflow data for N months (3, 6, 12)
  const cashflowSeries = useMemo(() => {
    const list = []
    for (let i = cashflowMonths - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const prefix = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      const mTrans = transactions.filter((t) => String(t.date || '').startsWith(prefix))
      const mIncome = mTrans.filter((t) => t.type === 'income').reduce((s, t) => s + (Number(t.amount) || 0), 0)
      const mExpense = mTrans.filter((t) => t.type === 'expense').reduce((s, t) => s + (Number(t.amount) || 0), 0)
      const label = d.toLocaleDateString('id-ID', { month: 'short' })
      const fullLabel = d.toLocaleDateString('id-ID', { month: 'short', year: 'numeric' })
      list.push({
        key: prefix,
        label: label.charAt(0).toUpperCase() + label.slice(1),
        fullLabel,
        income: mIncome,
        expense: mExpense,
        net: mIncome - mExpense,
      })
    }
    return list
  }, [transactions, cashflowMonths, now])

  const sixMonthExpenses = useMemo(() => {
    const list = []
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const prefix = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      const mExpense = transactions
        .filter((t) => t.type === 'expense' && String(t.date || '').startsWith(prefix))
        .reduce((s, t) => s + (Number(t.amount) || 0), 0)
      const label = d.toLocaleDateString('id-ID', { month: 'short' })
      list.push({
        key: prefix,
        label: label.charAt(0).toUpperCase() + label.slice(1),
        expense: mExpense,
        isCurrent: i === 0,
      })
    }
    return list
  }, [transactions, now])

  const sparklineValues = useMemo(() => {
    const basePoints = []
    let running = totalBalance
    const sixMonthsNet = []
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const prefix = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      const mTrans = transactions.filter((t) => String(t.date || '').startsWith(prefix))
      const mNet = mTrans.reduce((s, t) => {
        if (t.type === 'income') return s + (Number(t.amount) || 0)
        if (t.type === 'expense') return s - (Number(t.amount) || 0)
        return s
      }, 0)
      sixMonthsNet.push(mNet)
    }
    // Reconstruct historical balance trajectory leading up to current totalBalance
    const points = new Array(6).fill(totalBalance)
    for (let i = 4; i >= 0; i--) {
      running -= sixMonthsNet[i + 1] || 0
      points[i] = running
    }
    basePoints.push(...points)
    return basePoints
  }, [transactions, totalBalance, now])

  // Active budgets for current month (supports dated & undated budgets)
  const activeBudgets = useMemo(() => {
    const hasDated = budgets.some((b) => b.month !== undefined && b.year !== undefined)
    const filtered = hasDated
      ? budgets.filter((b) => b.month === now.getMonth() && b.year === now.getFullYear())
      : budgets
    return filtered
      .map((b) => {
        const txSpent = monthTransactions
          .filter((t) => t.type === 'expense' && t.category === b.category)
          .reduce((s, t) => s + (Number(t.amount) || 0), 0)
        const spent = transactions.length > 0 ? txSpent : Number(b.spent) || 0
        const amount = Number(b.amount) || 0
        const pct = amount > 0 ? Math.round((spent / amount) * 100) : 0
        return { ...b, amount, spent, pct }
      })
      .sort((a, b) => b.pct - a.pct)
  }, [budgets, monthTransactions, transactions.length, now])

  const totalBudgetAmount = useMemo(
    () => activeBudgets.reduce((s, b) => s + b.amount, 0),
    [activeBudgets]
  )
  const totalBudgetSpent = useMemo(
    () => activeBudgets.reduce((s, b) => s + b.spent, 0),
    [activeBudgets]
  )
  const overallBudgetPct = totalBudgetAmount > 0
    ? Math.min(100, Math.round((totalBudgetSpent / totalBudgetAmount) * 100))
    : 0

  // Perlu perhatian (real due debts, high budgets >=80%, active receivables)
  const attentionItems = useMemo(() => {
    const items = []

    const sortedDebts = [...activeDebtsOnly].sort((a, b) =>
      String(a.dueDate || '9999-12-31').localeCompare(String(b.dueDate || '9999-12-31'))
    )
    sortedDebts.forEach((d) => {
      const remaining = Math.max(0, (Number(d.amount) || 0) - (Number(d.paid) || 0))
      if (remaining <= 0) return
      const diff = getDaysDiff(d.dueDate, now)
      let dueText = d.dueDate ? `jatuh tempo ${formatShortDayMonth(d.dueDate)}` : 'cicilan aktif'
      if (diff !== null) {
        if (diff < 0) dueText = `terlambat ${Math.abs(diff)} hari`
        else if (diff === 0) dueText = 'jatuh tempo hari ini'
        else if (diff <= 30) dueText = `jatuh tempo ${diff} hari lagi`
      }
      items.push({
        id: `debt-${d.id}`,
        kind: 'debt',
        tone: 'cobalt',
        title: d.name,
        subtitle: `${formatRp(remaining)} · ${dueText}`,
        actionLabel: 'Bayar',
        debt: d,
        priority: diff !== null && diff <= 7 ? 0 : 2,
      })
    })

    activeBudgets
      .filter((b) => b.pct >= 80)
      .forEach((b) => {
        items.push({
          id: `budget-${b.id}`,
          kind: 'budget',
          tone: 'amber',
          title: `Anggaran ${b.category} ${b.pct}%`,
          subtitle: `${formatCompactRp(b.spent)} dari batas ${formatCompactRp(b.amount)}`,
          actionLabel: 'Cek',
          priority: b.pct >= 100 ? 0 : 1,
        })
      })

    activeReceivables.forEach((r) => {
      const remaining = Math.max(0, (Number(r.amount) || 0) - (Number(r.paid) || 0))
      if (remaining <= 0) return
      const paidNote = (Number(r.paid) || 0) === 0
        ? 'belum ada pelunasan'
        : `terbayar ${Math.round(((Number(r.paid) || 0) / (Number(r.amount) || 1)) * 100)}%`
      items.push({
        id: `rec-${r.id}`,
        kind: 'receivable',
        tone: 'vermilion',
        title: r.name || `Piutang ${r.person || ''}`.trim(),
        subtitle: `${formatRp(remaining)} · ${paidNote}`,
        actionLabel: 'Ingatkan',
        debt: r,
        priority: 3,
      })
    })

    return items.sort((a, b) => a.priority - b.priority)
  }, [activeDebtsOnly, activeBudgets, activeReceivables, now])

  // Tagihan & cicilan terdekat (active debts + active expense recurring)
  const upcomingBills = useMemo(() => {
    const bills = []
    activeDebtsOnly.forEach((d) => {
      const remaining = Math.max(0, (Number(d.amount) || 0) - (Number(d.paid) || 0))
      if (remaining <= 0) return
      const diff = getDaysDiff(d.dueDate, now)
      bills.push({
        id: `bill-debt-${d.id}`,
        monogram: getInitials(d.name),
        title: d.name,
        subtitle: `Hutang · ${formatShortDayMonth(d.dueDate)}`,
        amount: remaining,
        sortDate: d.dueDate || '9999-12-31',
        status: diff !== null && diff <= 7 ? 'due' : 'scheduled',
        statusLabel: diff !== null && diff <= 7 ? 'Perlu bayar' : 'Terjadwal',
        debt: d,
      })
    })

    recurring
      .filter((r) => r.type === 'expense' && r.status === 'active')
      .forEach((r) => {
        const diff = getDaysDiff(r.nextDate, now)
        const isSoon = diff !== null && diff <= 7
        bills.push({
          id: `bill-rec-${r.id}`,
          monogram: getInitials(r.name),
          title: r.name,
          subtitle: `${r.category || 'Tagihan'} · ${formatShortDayMonth(r.nextDate)}`,
          amount: Number(r.amount) || 0,
          sortDate: r.nextDate || '9999-12-31',
          status: isSoon ? 'scheduled' : 'auto',
          statusLabel: isSoon ? 'Terjadwal' : 'Auto-pay',
          recurring: r,
        })
      })

    return bills.sort((a, b) => String(a.sortDate).localeCompare(String(b.sortDate)))
  }, [activeDebtsOnly, recurring, now])

  const upcomingDueTotal = useMemo(
    () => upcomingBills.slice(0, 4).reduce((s, b) => s + b.amount, 0),
    [upcomingBills]
  )

  const recentTrans = useMemo(
    () => [...transactions].sort((a, b) => String(b.date || '').localeCompare(String(a.date || ''))).slice(0, 4),
    [transactions]
  )

  // Quick Search results
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) {
      return {
        transactions: recentTrans.slice(0, 4),
        wallets: activeWallets.slice(0, 4),
        debts: debts.filter((d) => d.status === 'active').slice(0, 3),
        goals: goals.slice(0, 2),
      }
    }
    return {
      transactions: transactions
        .filter(
          (t) =>
            String(t.note || '').toLowerCase().includes(q) ||
            String(t.category || '').toLowerCase().includes(q) ||
            String(t.wallet || '').toLowerCase().includes(q)
        )
        .slice(0, 5),
      wallets: wallets
        .filter((w) => String(w.name || '').toLowerCase().includes(q))
        .slice(0, 4),
      debts: debts
        .filter(
          (d) =>
            String(d.name || '').toLowerCase().includes(q) ||
            String(d.person || '').toLowerCase().includes(q)
        )
        .slice(0, 4),
      goals: goals
        .filter((g) => String(g.name || '').toLowerCase().includes(q))
        .slice(0, 3),
    }
  }, [searchQuery, transactions, recentTrans, wallets, activeWallets, debts, goals])

  // Cashflow bar chart metrics
  const cashflowMax = useMemo(() => {
    const rawMax = cashflowSeries.reduce(
      (max, item) => Math.max(max, item.income, item.expense),
      0
    )
    if (rawMax <= 0) return 12_000_000
    const step = rawMax >= 10_000_000 ? 4_000_000 : rawMax >= 2_000_000 ? 1_000_000 : 250_000
    return Math.ceil(rawMax / step) * step
  }, [cashflowSeries])

  const activeCashflowIndex =
    selectedCashflowIdx !== null && selectedCashflowIdx < cashflowSeries.length
      ? selectedCashflowIdx
      : Math.max(0, cashflowSeries.length - 1)
  const activeCashflowItem = cashflowSeries[activeCashflowIndex] || null

  // Mobile 6-month spending comparison
  const prevMonthExpense = sixMonthExpenses[sixMonthExpenses.length - 2]?.expense || 0
  const expenseDeltaPct = prevMonthExpense > 0
    ? Math.round(((expense - prevMonthExpense) / prevMonthExpense) * 100)
    : null
  const mobileBarMax = useMemo(() => {
    const maxVal = sixMonthExpenses.reduce((m, x) => Math.max(m, x.expense), totalBudgetAmount)
    return maxVal > 0 ? maxVal : 1
  }, [sixMonthExpenses, totalBudgetAmount])

  // Segment bar proportions (MobileSegmentSummary)
  const segmentWidths = useMemo(() => {
    const netPart = Math.max(0, netCashflow)
    const budgetPart = totalBudgetSpent
    const duePart = upcomingDueTotal
    const sum = netPart + budgetPart + duePart
    if (sum <= 0) return { net: 34, budget: 33, due: 33 }
    const net = Math.max(12, Math.round((netPart / sum) * 100))
    const budget = Math.max(12, Math.round((budgetPart / sum) * 100))
    const due = Math.max(12, 100 - net - budget)
    return { net, budget, due }
  }, [netCashflow, totalBudgetSpent, upcomingDueTotal])

  // Modal openers
  function openQuickTx(defaultType = 'expense') {
    setFormError('')
    setTxForm({
      type: defaultType,
      amount: '',
      category: defaultType === 'income' ? defaultIncomeCat : defaultExpenseCat,
      subcategory: '',
      wallet: wallets[0]?.name || '',
      date: todayStr,
      note: '',
      memo: '',
    })
    setTxModalOpen(true)
  }

  function openQuickTransfer() {
    setFormError('')
    setTransferForm({
      wallet: wallets[0]?.name || '',
      transferWallet: wallets[1]?.name || wallets[0]?.name || '',
      amount: '',
      date: todayStr,
      note: 'Transfer antar dompet',
    })
    setTransferModalOpen(true)
  }

  function openPayDebtModal(debt) {
    setFormError('')
    const remaining = Math.max(0, (Number(debt.amount) || 0) - (Number(debt.paid) || 0))
    setPayDebtTarget(debt)
    setPayForm({
      amount: String(remaining),
      wallet: wallets[0]?.name || '',
      date: todayStr,
      note: debt.type === 'receivable' ? `Pelunasan ${debt.name}` : `Bayar ${debt.name}`,
    })
  }

  function handleAttentionAction(item) {
    setNotifOpen(false)
    if (item.kind === 'budget') {
      navigate('/budgets')
      return
    }
    if (item.debt) {
      openPayDebtModal(item.debt)
      return
    }
    navigate('/debts')
  }

  async function submitQuickTx(e) {
    e.preventDefault()
    const amount = parseInt(txForm.amount, 10) || 0
    if (amount <= 0) {
      setFormError('Masukkan nominal lebih dari Rp 0.')
      return
    }
    if (!txForm.wallet) {
      setFormError('Pilih dompet terlebih dahulu.')
      return
    }
    if (!createTransaction) return
    setSaving(true)
    setFormError('')
    try {
      await createTransaction({
        date: txForm.date || todayStr,
        type: txForm.type,
        note: txForm.note.trim() || txForm.category || 'Transaksi',
        memo: txForm.memo.trim(),
        category: txForm.category || (txForm.type === 'income' ? defaultIncomeCat : defaultExpenseCat),
        subcategory: txForm.subcategory || '',
        amount,
        wallet: txForm.wallet,
        transferWallet: '',
      })
      setTxModalOpen(false)
    } catch (err) {
      setFormError(err?.message || 'Gagal menyimpan transaksi')
    } finally {
      setSaving(false)
    }
  }

  async function submitTransfer(e) {
    e.preventDefault()
    const amount = parseInt(transferForm.amount, 10) || 0
    if (amount <= 0) {
      setFormError('Masukkan nominal transfer lebih dari Rp 0.')
      return
    }
    if (!transferForm.wallet || !transferForm.transferWallet) {
      setFormError('Pilih dompet asal dan tujuan.')
      return
    }
    if (transferForm.wallet === transferForm.transferWallet) {
      setFormError('Dompet asal dan tujuan tidak boleh sama.')
      return
    }
    if (!createTransaction) return
    setSaving(true)
    setFormError('')
    try {
      await createTransaction({
        date: transferForm.date || todayStr,
        type: 'transfer',
        note: transferForm.note.trim() || `Transfer ${transferForm.wallet} ke ${transferForm.transferWallet}`,
        memo: '',
        category: 'Transfer',
        subcategory: '',
        amount,
        wallet: transferForm.wallet,
        transferWallet: transferForm.transferWallet,
      })
      setTransferModalOpen(false)
    } catch (err) {
      setFormError(err?.message || 'Gagal melakukan transfer')
    } finally {
      setSaving(false)
    }
  }

  async function submitDebtPayment(e) {
    e.preventDefault()
    if (!payDebtTarget || !addDebtPayment) return
    const amount = parseInt(payForm.amount, 10) || 0
    if (amount <= 0) {
      setFormError('Masukkan nominal pembayaran yang valid.')
      return
    }
    if (!payForm.wallet) {
      setFormError('Pilih dompet untuk pembayaran.')
      return
    }
    const remaining = Math.max(0, (Number(payDebtTarget.amount) || 0) - (Number(payDebtTarget.paid) || 0))
    const payAmount = Math.min(amount, remaining)
    setSaving(true)
    setFormError('')
    try {
      await addDebtPayment(payDebtTarget.id, payForm.wallet, payAmount, payForm.date || todayStr, payForm.note)
      setPayDebtTarget(null)
    } catch (err) {
      setFormError(err?.message || 'Gagal memproses pembayaran')
    } finally {
      setSaving(false)
    }
  }

  const txCategories = useMemo(
    () => categories.filter((c) => c.type === txForm.type),
    [categories, txForm.type]
  )

  const txSubcategories = useMemo(() => {
    const found = categories.find((c) => c.name === txForm.category && c.type === txForm.type)
    return found?.subcategories || []
  }, [categories, txForm.category, txForm.type])

  if (loading) {
    return (
      <div className="p-5 md:p-8 font-sans flex items-center justify-center min-h-[60vh]">
        <div className="text-sm text-[#8F9089]">Memuat data...</div>
      </div>
    )
  }

  const renderAttentionIcon = (tone) => {
    if (tone === 'amber') {
      return (
        <div className="w-8 h-8 rounded-[10px] bg-[#FEF6E4] text-[#B77709] flex items-center justify-center shrink-0">
          <Warning size={15} weight="bold" />
        </div>
      )
    }
    if (tone === 'vermilion') {
      return (
        <div className="w-8 h-8 rounded-[10px] bg-[#FFF0EB] text-[#F14E23] flex items-center justify-center shrink-0">
          <Clock size={15} weight="bold" />
        </div>
      )
    }
    return (
      <div className="w-8 h-8 rounded-[10px] bg-[#EDF3FF] text-[#3568E8] flex items-center justify-center shrink-0">
        <Check size={15} weight="bold" />
      </div>
    )
  }

  return (
    <div className="px-4 md:px-[30px] pt-[18px] md:pt-[24px] pb-7 font-sans flex flex-col gap-[14px] md:gap-[18px]">
      {/* Mobile Header (10:153) */}
      <header className="flex md:hidden items-center justify-between gap-2 w-full">
        <div className="flex items-center gap-[10px] min-w-0">
          <div className="w-9 h-9 rounded-[11px] bg-[#141513] flex items-center justify-center shrink-0">
            <span className="text-[12px] font-bold text-[#A7E344] leading-none">{initials}</span>
          </div>
          <div className="min-w-0">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#8F9089] truncate">
              {mobileDateLabel}
            </p>
            <h1 className="text-[16px] font-bold text-[#141513] tracking-[-0.015em] leading-tight truncate">
              {greeting}, {firstName}
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => openMobileMenu?.()}
            aria-label="Buka menu navigasi"
            className="w-9 h-9 rounded-full bg-white border border-[#E6E4DD] flex items-center justify-center text-[#141513] hover:bg-[#F7F6F2] transition-colors cursor-pointer"
          >
            <List size={17} weight="bold" />
          </button>
          <button
            type="button"
            onClick={() => setNotifOpen(true)}
            aria-label="Buka notifikasi"
            className="relative w-9 h-9 rounded-full bg-white border border-[#E6E4DD] flex items-center justify-center text-[#141513] hover:bg-[#F7F6F2] transition-colors cursor-pointer"
          >
            <Bell size={17} weight="bold" />
            {attentionItems.length > 0 && (
              <span
                className="absolute top-[7px] right-[7px] w-[7px] h-[7px] rounded-full bg-[#F14E23] ring-2 ring-white"
                aria-hidden="true"
              />
            )}
          </button>
        </div>
      </header>

      {/* Desktop Topbar (6:84) */}
      <header className="hidden md:flex items-end justify-between gap-4 w-full">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8F9089]">
            {desktopDateLabel}
          </p>
          <h1 className="text-[27px] font-bold text-[#141513] tracking-[-0.02em] leading-tight mt-[3px]">
            {greeting}, {firstName}
          </h1>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Cari transaksi, dompet, atau tagihan"
            className="bg-white border border-[#E6E4DD] rounded-full px-[13px] py-[8px] w-[220px] xl:w-[240px] flex items-center gap-2 hover:border-[#141513]/25 transition-colors cursor-pointer"
          >
            <MagnifyingGlass size={14} className="text-[#8F9089] shrink-0" />
            <span className="flex-1 text-left text-[12.5px] text-[#8F9089] truncate">
              Cari transaksi, dompet...
            </span>
            <kbd className="bg-[#F7F6F2] px-[5px] py-[2px] rounded-[5px] font-mono-num text-[10px] font-medium text-[#8F9089] leading-none shrink-0">
              ⌘K
            </kbd>
          </button>

          {/* Desktop Notification Bell Popover */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-label="Notifikasi"
              aria-expanded={notifOpen}
              className="relative w-[38px] h-[38px] rounded-full bg-white border border-[#E6E4DD] flex items-center justify-center text-[#141513] hover:bg-[#F7F6F2] transition-colors cursor-pointer"
            >
              <Bell size={17} weight="bold" />
              {attentionItems.length > 0 && (
                <span
                  className="absolute top-[7px] right-[8px] w-[7px] h-[7px] rounded-full bg-[#F14E23] ring-2 ring-white"
                  aria-hidden="true"
                />
              )}
            </button>

            <ReducedMotionConfig>
              <AnimatePresence>
                {notifOpen && (
                  <NotifPopover
                    key="notif-popover"
                    attentionItems={attentionItems}
                    renderAttentionIcon={renderAttentionIcon}
                    handleAttentionAction={handleAttentionAction}
                  />
                )}
              </AnimatePresence>
            </ReducedMotionConfig>
          </div>

          <Button variant="secondary" onClick={openQuickTransfer}>
            <ArrowsLeftRight size={14} weight="bold" />
            <span>Transfer</span>
          </Button>

          <Button variant="primary" onClick={() => openQuickTx('expense')}>
            <Plus size={14} weight="bold" />
            <span>Catat transaksi</span>
          </Button>
        </div>
      </header>

      {/* Bento Row 1: Hero Obsidian Card + Perlu Perhatian */}
      <div className="flex flex-col lg:flex-row gap-[14px] md:gap-[16px] items-stretch">
        {/* Hero Card Obsidian (Desktop 8:49 & Mobile 10:168) */}
        <section
          aria-label="Ringkasan saldo bersih"
          className="bg-[#141513] border border-white/[0.08] rounded-[24px] md:rounded-[22px] p-[18px] md:p-[22px] flex-1 min-w-0 flex flex-col justify-between gap-[12px] md:gap-[14px] shadow-[0_12px_28px_-8px_rgba(20,21,19,0.22)]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11.5px] md:text-[12.5px] text-[#9B9D96]">
              Total saldo bersih · {includedWallets.length} dompet
            </span>
            <span className="bg-white/[0.08] px-[9px] md:px-[10px] py-[3px] md:py-[4px] rounded-full inline-flex items-center gap-[5px] md:gap-[6px] shrink-0">
              <span className="w-[5px] h-[5px] md:w-[6px] md:h-[6px] rounded-full bg-[#A7E344]" aria-hidden="true" />
              <span className="text-[10.5px] md:text-[11px] font-medium text-[#C7CABF]">
                <span className="md:hidden">Tersinkron</span>
                <span className="hidden md:inline">Tersinkron baru saja</span>
              </span>
            </span>
          </div>

          <div className="flex items-baseline gap-[2px] flex-wrap">
            <span className="font-mono-num text-[29px] md:text-[36px] xl:text-[40px] font-bold text-[#FAFAF7] tracking-[-0.025em] leading-none">
              {formatRp(totalBalance)}
            </span>
            <span className="font-mono-num text-[16px] md:text-[22px] font-medium text-[#9B9D96] leading-none">
              ,00
            </span>
          </div>

          {/* Mobile Sparkline sits above metrics */}
          <div className="md:hidden">
            <HeroSparkline values={sparklineValues} heightClass="h-[32px]" gradientId="fm-spark-mobile" />
          </div>

          {/* Metrics Row */}
          <div className="grid grid-cols-3 gap-2 md:gap-[14px]">
            <div className="min-w-0">
              <p className="text-[10.5px] md:text-[11.5px] text-[#9B9D96] truncate">
                <span className="md:hidden">Masuk · {shortMonth}</span>
                <span className="hidden md:inline">Pemasukan · {shortMonth}</span>
              </p>
              <p className="font-mono-num text-[13px] md:text-[16px] font-bold text-[#A7E344] tracking-[-0.01em] mt-0.5 truncate">
                <span className="md:hidden">+{formatCompactRp(income)}</span>
                <span className="hidden md:inline">+{formatRp(income)}</span>
              </p>
            </div>

            <div className="min-w-0">
              <p className="text-[10.5px] md:text-[11.5px] text-[#9B9D96] truncate">
                <span className="md:hidden">Keluar · {shortMonth}</span>
                <span className="hidden md:inline">Pengeluaran · {shortMonth}</span>
              </p>
              <p className="font-mono-num text-[13px] md:text-[16px] font-bold text-[#FF7E5C] tracking-[-0.01em] mt-0.5 truncate">
                <span className="md:hidden">-{formatCompactRp(expense)}</span>
                <span className="hidden md:inline">-{formatRp(expense)}</span>
              </p>
            </div>

            <div className="min-w-0">
              <p className="text-[10.5px] md:text-[11.5px] text-[#9B9D96] truncate">
                <span className="md:hidden">Hutang aktif</span>
                <span className="hidden md:inline">Sisa hutang aktif</span>
              </p>
              <p className="font-mono-num text-[13px] md:text-[16px] font-bold text-[#FAFAF7] tracking-[-0.01em] mt-0.5 truncate">
                <span className="md:hidden">{formatCompactRp(totalActiveDebt)}</span>
                <span className="hidden md:inline">{formatRp(totalActiveDebt)}</span>
              </p>
            </div>
          </div>

          {/* Desktop Sparkline sits below metrics */}
          <div className="hidden md:block">
            <HeroSparkline values={sparklineValues} heightClass="h-[46px]" gradientId="fm-spark-desktop" />
          </div>

          {/* Mobile Hero Actions */}
          <div className="flex md:hidden gap-2 pt-0.5">
            <button
              type="button"
              onClick={openQuickTransfer}
              className="flex-1 py-2.5 px-3 rounded-full bg-white/10 hover:bg-white/15 text-white text-[12px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <ArrowsLeftRight size={13} weight="bold" />
              <span>Transfer</span>
            </button>
            <button
              type="button"
              onClick={() => openQuickTx('expense')}
              className="flex-1 py-2.5 px-3 rounded-full bg-[#F14E23] hover:bg-[#DC4118] text-white text-[12px] font-bold shadow-[0_6px_16px_rgba(241,78,35,0.24)] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus size={13} weight="bold" />
              <span>Catat transaksi</span>
            </button>
          </div>
        </section>

        {/* Desktop Perlu Perhatian Card (8:71) */}
        <section
          aria-label="Perlu perhatian"
          className="hidden md:flex fm-card p-[20px] w-full lg:w-[410px] xl:w-[466px] shrink-0 flex-col gap-[14px]"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[15px] font-bold text-[#141513] tracking-[-0.01em]">
              Perlu perhatian
            </h2>
            <span className="text-[12px] text-[#8F9089]">
              {attentionItems.length > 0
                ? `${attentionItems.length} item · ~${Math.max(1, attentionItems.length)} mnt`
                : '0 item'}
            </span>
          </div>

          {attentionItems.length > 0 ? (
            <div className="flex flex-col gap-[10px]">
              {attentionItems.slice(0, 3).map((item) => (
                <div
                  key={item.id}
                  className="bg-[#F7F6F2] rounded-[14px] px-[11px] py-[10px] flex items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-[10px] min-w-0">
                    {renderAttentionIcon(item.tone)}
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-[#141513] truncate">
                        {item.title}
                      </p>
                      <p className="text-[11.5px] text-[#8F9089] truncate">{item.subtitle}</p>
                    </div>
                  </div>
                  <Button
                    variant="pill"
                    onClick={() => handleAttentionAction(item)}
                    className="shrink-0"
                  >
                    {item.actionLabel}
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center bg-[#F7F6F2] rounded-[14px] p-5">
              <p className="text-[13px] font-semibold text-[#141513]">Semua terkendali</p>
              <p className="text-[11.5px] text-[#8F9089] mt-1">
                Tidak ada tagihan jatuh tempo atau anggaran di atas 80%.
              </p>
            </div>
          )}
        </section>
      </div>

      {/* Mobile Only: 3-Segment Summary Card (10:195) */}
      <section
        aria-label="Cicilan dan arus bulan ini"
        className="flex md:hidden fm-card p-4 flex-col gap-[10px]"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[13px] font-bold text-[#141513]">Cicilan &amp; arus bulan ini</h2>
          <span className="bg-[#F7F6F2] border border-[#E6E4DD] rounded-full px-[9px] py-1 text-[10.5px] font-semibold text-[#5F605A]">
            {shortMonth} {now.getFullYear()}
          </span>
        </div>

        <p className="text-[11.5px] font-medium text-[#5F605A]">
          Progres anggaran terpakai {overallBudgetPct}% ·{' '}
          {activeDebtsOnly.length > 0
            ? `${activeDebtsOnly.length} tagihan aktif`
            : 'tidak ada tagihan jatuh tempo'}
        </p>

        <div className="flex gap-1 w-full" aria-hidden="true">
          <div
            className="h-[10px] rounded-full bg-[#A7E344] transition-[width] duration-300"
            style={{ width: `${segmentWidths.net}%` }}
          />
          <div
            className="h-[10px] rounded-full bg-[#E8A422] transition-[width] duration-300"
            style={{ width: `${segmentWidths.budget}%` }}
          />
          <div
            className="h-[10px] rounded-full bg-[#F14E23] transition-[width] duration-300"
            style={{ width: `${segmentWidths.due}%` }}
          />
        </div>

        <div className="grid grid-cols-3 gap-2 pt-0.5">
          <div className="min-w-0">
            <div className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#A7E344] shrink-0" aria-hidden="true" />
              <span className="text-[10.5px] text-[#8F9089] truncate">Arus bersih</span>
            </div>
            <p className="font-mono-num text-[12.5px] font-bold text-[#141513] mt-0.5 truncate">
              {netCashflow >= 0 ? '+' : ''}
              {formatCompactRp(netCashflow)}
            </p>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#E8A422] shrink-0" aria-hidden="true" />
              <span className="text-[10.5px] text-[#8F9089] truncate">Anggaran</span>
            </div>
            <p className="font-mono-num text-[12.5px] font-bold text-[#141513] mt-0.5 truncate">
              {overallBudgetPct}% terpakai
            </p>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#F14E23] shrink-0" aria-hidden="true" />
              <span className="text-[10.5px] text-[#8F9089] truncate">Jatuh tempo</span>
            </div>
            <p className="font-mono-num text-[12.5px] font-bold text-[#141513] mt-0.5 truncate">
              {formatCompactRp(upcomingDueTotal)}
            </p>
          </div>
        </div>
      </section>

      {/* Mobile Only: Hatched Monthly Spending Chart (10:221) */}
      <section
        aria-label="Pengeluaran tiap bulan"
        className="flex md:hidden fm-card p-4 flex-col gap-[10px]"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[13px] font-bold text-[#141513]">Pengeluaran tiap bulan</h2>
          <span className="bg-[#F7F6F2] border border-[#E6E4DD] rounded-full px-[9px] py-1 text-[10.5px] font-semibold text-[#5F605A]">
            6 bulan
          </span>
        </div>

        <div className="flex items-baseline justify-between gap-2">
          <p className="font-mono-num text-[24px] font-bold text-[#141513] tracking-[-0.02em]">
            {formatRp(expense)}
          </p>
          <p className="text-[11px] font-semibold text-[#5F605A] shrink-0">
            {expenseDeltaPct === null
              ? 'Bulan ini'
              : `${expenseDeltaPct <= 0 ? '↓' : '↑'} ${Math.abs(expenseDeltaPct)}% vs ${
                  sixMonthExpenses[sixMonthExpenses.length - 2]?.label || 'bln lalu'
                }`}
          </p>
        </div>

        <div className="relative pt-7 pb-1">
          {totalBudgetAmount > 0 && (
            <div
              className="absolute left-0 right-0 border-t border-dashed border-[#D2CFC6] pointer-events-none"
              style={{
                bottom: `${Math.min(88, Math.max(18, Math.round((totalBudgetAmount / mobileBarMax) * 90)) + 22)}px`,
              }}
            >
              <span className="inline-block bg-white pr-1.5 -translate-y-2.5 text-[10px] font-semibold text-[#8F9089]">
                Batas {formatCompactRp(totalBudgetAmount)}
              </span>
            </div>
          )}

          <div className="grid grid-cols-6 gap-2 items-end h-[112px]">
            {sixMonthExpenses.map((m) => {
              const barH = Math.max(14, Math.round((m.expense / mobileBarMax) * 84))
              return (
                <div key={m.key} className="flex flex-col items-center justify-end gap-1.5 h-full">
                  <div className="relative flex flex-col items-center w-full">
                    {m.isCurrent && (
                      <span className="mb-1 px-1.5 py-0.5 rounded-full bg-[#141513] text-white text-[9.5px] font-mono-num font-bold whitespace-nowrap">
                        {formatCompactRp(m.expense)}
                      </span>
                    )}
                    <div
                      className={`w-full max-w-[38px] rounded-[9px] border transition-[height,background-color,border-color] duration-200 ${
                        m.isCurrent
                          ? 'bg-[#F14E23] border-[#F14E23]'
                          : 'fm-hatched border-[#DEDCD4]'
                      }`}
                      style={{ height: `${barH}px` }}
                    />
                  </div>
                  <span
                    className={`text-[10.5px] ${
                      m.isCurrent ? 'font-bold text-[#141513]' : 'font-medium text-[#8F9089]'
                    }`}
                  >
                    {m.label}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Mobile Only: Perlu perhatian & transaksi (10:335) */}
      <section
        aria-label="Perlu perhatian dan transaksi terakhir"
        className="flex md:hidden fm-card p-4 flex-col gap-[10px]"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[13px] font-bold text-[#141513]">Perlu perhatian &amp; transaksi</h2>
          <button
            type="button"
            onClick={() => openMobileMenu?.()}
            className="text-[11.5px] font-semibold text-[#F14E23] hover:underline cursor-pointer"
          >
            Semua fitur →
          </button>
        </div>

        {attentionItems[0] && (
          <div className="bg-[#F7F6F2] rounded-[14px] px-[11px] py-[10px] flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              {renderAttentionIcon(attentionItems[0].tone)}
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-[#141513] truncate">
                  {attentionItems[0].title}
                </p>
                <p className="text-[11.5px] text-[#8F9089] truncate">
                  {attentionItems[0].subtitle}
                </p>
              </div>
            </div>
            <Button
              variant="pill"
              onClick={() => handleAttentionAction(attentionItems[0])}
              className="shrink-0"
            >
              {attentionItems[0].actionLabel}
            </Button>
          </div>
        )}

        <div className="divide-y divide-[#F0EFE9]">
          {recentTrans.slice(0, 3).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => navigate('/transactions')}
              className="w-full flex items-center justify-between py-2 text-left text-[12.5px] cursor-pointer"
            >
              <span className="font-semibold text-[#141513] truncate pr-2">
                {t.note || t.category} · {t.wallet}
              </span>
              <span
                className={`font-mono-num font-bold shrink-0 ${
                  t.type === 'income'
                    ? 'text-[#356000]'
                    : t.type === 'transfer'
                    ? 'text-[#3568E8]'
                    : 'text-[#141513]'
                }`}
              >
                {t.type === 'income' ? '+' : t.type === 'expense' ? '-' : ''}
                {formatCompactRp(t.amount)}
              </span>
            </button>
          ))}
          {recentTrans.length === 0 && (
            <p className="text-[12px] text-[#8F9089] py-3 text-center">Belum ada transaksi</p>
          )}
        </div>
      </section>

      {/* Desktop Row 2: Arus Kas + Tagihan & Cicilan Terdekat */}
      <div className="hidden md:flex flex-col lg:flex-row gap-[16px] items-stretch">
        {/* Arus Kas Card (8:105) */}
        <section
          aria-label="Grafik arus kas"
          className="fm-card p-[20px] flex-1 min-w-0 flex flex-col gap-[14px]"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[15px] font-bold text-[#141513] tracking-[-0.01em]">
                Arus kas
              </h2>
              <p className="text-[12px] text-[#8F9089]">
                Bulanan · {cashflowMonths} bulan terakhir
              </p>
            </div>

            <div className="flex items-center gap-[14px]">
              <div className="flex items-center gap-2.5 text-[11.5px] font-medium text-[#5F605A]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-[7px] h-[7px] rounded-full bg-[#141513]" aria-hidden="true" />
                  Masuk
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-[7px] h-[7px] rounded-full bg-[#F14E23]" aria-hidden="true" />
                  Keluar (aktif)
                </span>
              </div>

              <div
                role="tablist"
                aria-label="Rentang bulan arus kas"
                className="bg-[#F7F6F2] border border-[#E6E4DD] rounded-full p-[3px] flex items-center gap-0.5"
              >
                {[3, 6, 12].map((m) => {
                  const active = cashflowMonths === m
                  return (
                    <button
                      key={m}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        setCashflowMonths(m)
                        setSelectedCashflowIdx(null)
                      }}
                      className={`px-[10px] py-[4px] rounded-full text-[11px] transition-colors cursor-pointer ${
                        active
                          ? 'bg-white text-[#141513] font-bold shadow-[0_1px_2px_rgba(20,21,19,0.06)]'
                          : 'text-[#5F605A] font-semibold hover:text-[#141513]'
                      }`}
                    >
                      {m}B
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Interactive Bar Chart */}
          <div className="relative h-[196px] pt-6 flex flex-col justify-end">
            {/* Active Tooltip */}
            {activeCashflowItem && (
              <div className="self-end mb-2 bg-[#141513] rounded-[10px] px-[11px] py-[6px] shadow-[0_12px_32px_rgba(20,21,19,0.16)]">
                <p className="text-[10.5px] font-medium text-[#9B9D96] leading-tight">
                  {activeCashflowItem.fullLabel}
                </p>
                <p className="text-[11.5px] font-semibold text-white leading-tight mt-0.5 font-mono-num">
                  Masuk {formatCompactRp(activeCashflowItem.income)} · Keluar{' '}
                  {formatCompactRp(activeCashflowItem.expense)}
                </p>
              </div>
            )}

            <div className="relative flex-1 flex items-end gap-3">
              {/* Y-Axis Labels */}
              <div className="flex flex-col justify-between h-[132px] pb-5 pr-1 text-[11px] font-mono-num text-[#8F9089] shrink-0">
                <span>{formatAxisRp(cashflowMax)}</span>
                <span>{formatAxisRp(Math.round((cashflowMax * 2) / 3))}</span>
                <span>{formatAxisRp(Math.round(cashflowMax / 3))}</span>
                <span>Rp 0</span>
              </div>

              {/* Gridlines + Bars */}
              <div className="relative flex-1 h-[132px] flex flex-col justify-end">
                <div className="absolute inset-x-0 top-0 bottom-5 flex flex-col justify-between pointer-events-none">
                  <div className="border-t border-dashed border-[#E6E4DD]" />
                  <div className="border-t border-dashed border-[#E6E4DD]" />
                  <div className="border-t border-dashed border-[#E6E4DD]" />
                  <div className="border-t border-[#E6E4DD]" />
                </div>

                <div className="relative z-10 flex items-end justify-between gap-1 px-2 h-full">
                  {cashflowSeries.map((item, idx) => {
                    const isActive = idx === activeCashflowIndex
                    const inH = item.income > 0 ? Math.max(6, Math.round((item.income / cashflowMax) * 108)) : 4
                    const outH = item.expense > 0 ? Math.max(6, Math.round((item.expense / cashflowMax) * 108)) : 4
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => setSelectedCashflowIdx(idx)}
                        onMouseEnter={() => setSelectedCashflowIdx(idx)}
                        aria-label={`${item.fullLabel}: Masuk ${formatRp(item.income)}, Keluar ${formatRp(item.expense)}`}
                        className="flex-1 flex flex-col items-center gap-1.5 group cursor-pointer focus:outline-none"
                      >
                        <div className="flex items-end gap-[3px] md:gap-[4px] h-[112px]">
                          <div
                            className="w-[10px] xl:w-[12px] rounded-t-[5px] rounded-b-[2px] bg-[#141513] transition-[height] duration-200"
                            style={{ height: `${inH}px` }}
                          />
                          <div
                            className={`w-[10px] xl:w-[12px] rounded-t-[5px] rounded-b-[2px] transition-[height,background-color] duration-200 ${
                              isActive
                                ? 'bg-[#F14E23]'
                                : 'bg-[#C5C4BD] group-hover:bg-[#9E9C93]'
                            }`}
                            style={{ height: `${outH}px` }}
                          />
                        </div>
                        <span
                          className={`text-[11px] ${
                            isActive ? 'font-bold text-[#141513]' : 'font-medium text-[#8F9089]'
                          }`}
                        >
                          {item.label}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Tagihan & Cicilan Terdekat Card (8:168) */}
        <section
          aria-label="Tagihan dan cicilan terdekat"
          className="fm-card p-[20px] w-full lg:w-[410px] xl:w-[466px] shrink-0 flex flex-col gap-[10px]"
        >
          <div className="flex items-center justify-between gap-2 pb-1">
            <h2 className="text-[15px] font-bold text-[#141513] tracking-[-0.01em]">
              Tagihan &amp; cicilan terdekat
            </h2>
            <span className="text-[12px] text-[#8F9089]">
              {upcomingBills.length > 0
                ? `${upcomingBills.slice(0, 4).length} tagihan · ${formatCompactRp(upcomingDueTotal)}`
                : 'Tidak ada tagihan'}
            </span>
          </div>

          {upcomingBills.length > 0 ? (
            <div className="divide-y divide-[#F0EFE9]">
              {upcomingBills.slice(0, 4).map((bill) => (
                <div
                  key={bill.id}
                  onClick={() => (bill.debt ? openPayDebtModal(bill.debt) : navigate('/recurring'))}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      if (bill.debt) openPayDebtModal(bill.debt)
                      else navigate('/recurring')
                    }
                  }}
                  className="py-[10px] first:pt-1 last:pb-0 flex items-center justify-between gap-3 hover:bg-[#F7F6F2]/60 rounded-xl px-1.5 -mx-1.5 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-[10px] min-w-0">
                    <div className="w-[34px] h-[34px] rounded-[10px] bg-[#F7F6F2] flex items-center justify-center shrink-0 text-[11.5px] font-bold text-[#5F605A]">
                      {bill.monogram}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-[#141513] truncate">
                        {bill.title}
                      </p>
                      <p className="text-[11.5px] text-[#8F9089] truncate">{bill.subtitle}</p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-[3px] shrink-0">
                    <span className="font-mono-num text-[13.5px] font-bold text-[#141513]">
                      {formatRp(bill.amount)}
                    </span>
                    <StatusPill status={bill.status} label={bill.statusLabel} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center bg-[#F7F6F2] rounded-[14px] p-5">
              <p className="text-[13px] font-semibold text-[#141513]">Belum ada tagihan terjadwal</p>
              <p className="text-[11.5px] text-[#8F9089] mt-1">
                Tambahkan cicilan atau transaksi berulang untuk memantau jatuh tempo.
              </p>
            </div>
          )}
        </section>
      </div>

      {/* Desktop Row 3: Pengeluaran vs Anggaran Strip (9:119) */}
      <section
        aria-label="Pengeluaran versus anggaran bulan ini"
        className="hidden md:flex fm-card p-[20px] flex-col gap-[14px]"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[15px] font-bold text-[#141513] tracking-[-0.01em]">
            Pengeluaran vs anggaran · {fullMonth}
          </h2>
          <span className="text-[12px] text-[#8F9089]">
            Hari ke-{dayOfMonth} dari {daysInMonth} · {monthPacePct}% bulan berjalan
          </span>
        </div>

        {activeBudgets.length > 0 ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-[18px]">
            {activeBudgets.slice(0, 4).map((b) => {
              const clampedPct = Math.min(100, b.pct)
              const overPace = b.pct - monthPacePct
              const barColor =
                b.pct > 100
                  ? 'bg-[#F14E23]'
                  : b.pct >= 80
                  ? 'bg-[#E8A422]'
                  : 'bg-[#141513]'
              const pctColor =
                b.pct > 100
                  ? 'text-[#F14E23]'
                  : b.pct >= 80
                  ? 'text-[#C27408]'
                  : 'text-[#5F605A]'

              return (
                <div
                  key={b.id}
                  onClick={() => navigate('/budgets')}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      navigate('/budgets')
                    }
                  }}
                  className="flex flex-col gap-[7px] min-w-0 cursor-pointer group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12.5px] font-semibold text-[#141513] group-hover:underline truncate">
                      {b.category}
                    </span>
                    <span className={`font-mono-num text-[12px] font-bold shrink-0 ${pctColor}`}>
                      {b.pct}%
                    </span>
                  </div>

                  {/* Track + Month Pace Marker */}
                  <div className="relative h-[12px] flex items-center">
                    <div className="w-full h-[6px] rounded-full bg-[#EAE8E1] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-[width,background-color] duration-300 ${barColor}`}
                        style={{ width: `${clampedPct}%` }}
                      />
                    </div>
                    <div
                      title={`Ritme bulan berjalan: ${monthPacePct}%`}
                      className="absolute top-0 w-[2px] h-[12px] rounded-[1px] bg-[#5F605A]"
                      style={{ left: `calc(${monthPacePct}% - 1px)` }}
                    />
                  </div>

                  <p className="text-[11px] text-[#8F9089] truncate">
                    {formatCompactRp(b.spent)} dari {formatCompactRp(b.amount)}
                    {overPace > 0 ? ` · ${overPace}% di atas ritme` : ''}
                  </p>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="flex items-center justify-between bg-[#F7F6F2] rounded-[14px] px-4 py-3">
            <p className="text-[12.5px] text-[#5F605A]">
              Belum ada anggaran untuk bulan {fullMonth}.
            </p>
            <Button variant="pill" onClick={() => navigate('/budgets')}>
              Atur anggaran
            </Button>
          </div>
        )}
      </section>

      {/* Desktop Row 4: Dompet Aktif + Transaksi Terakhir */}
      <div className="hidden md:flex flex-col lg:flex-row gap-[16px] items-stretch">
        {/* Dompet Aktif Card (9:161) */}
        <section
          aria-label="Dompet aktif"
          className="fm-card p-[20px] flex-1 min-w-0 flex flex-col gap-[14px]"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[15px] font-bold text-[#141513] tracking-[-0.01em]">
              Dompet aktif
            </h2>
            <span className="text-[12px] text-[#8F9089]">
              {walletCounts.nonCreditCount} tabungan · {walletCounts.creditCount} kartu kredit
            </span>
          </div>

          {activeWallets.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-[10px]">
              {activeWallets.slice(0, 4).map((w) => {
                const bal = Number(w.balance) || 0
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => navigate('/wallets')}
                    className="bg-[#F7F6F2] hover:bg-[#EFECE4] rounded-[14px] px-[12px] py-[11px] flex items-center justify-between gap-2 text-left transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-[9px] min-w-0">
                      <span
                        className="w-[9px] h-[9px] rounded-full shrink-0"
                        style={{ backgroundColor: w.color || '#3568E8' }}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="text-[12.5px] font-semibold text-[#141513] truncate">
                          {w.name}
                        </p>
                        <p className="text-[11px] text-[#8F9089] truncate">{walletSubtitle(w)}</p>
                      </div>
                    </div>
                    <span
                      className={`font-mono-num text-[13px] font-bold shrink-0 ${
                        bal < 0 ? 'text-[#F14E23]' : 'text-[#141513]'
                      }`}
                    >
                      {formatCompactRp(bal)}
                    </span>
                  </button>
                )
              })}
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-between bg-[#F7F6F2] rounded-[14px] px-4 py-4">
              <p className="text-[12.5px] text-[#5F605A]">Belum ada dompet aktif.</p>
              <Button variant="pill" onClick={() => navigate('/wallets')}>
                Tambah dompet
              </Button>
            </div>
          )}
        </section>

        {/* Transaksi Terakhir Card (9:195) */}
        <section
          aria-label="Transaksi terakhir"
          className="fm-card p-[20px] w-full lg:w-[410px] xl:w-[466px] shrink-0 flex flex-col gap-[8px]"
        >
          <div className="flex items-center justify-between gap-2 pb-1">
            <h2 className="text-[15px] font-bold text-[#141513] tracking-[-0.01em]">
              Transaksi terakhir
            </h2>
            <button
              type="button"
              onClick={() => navigate('/transactions')}
              className="inline-flex items-center gap-1 text-[12px] text-[#8F9089] hover:text-[#141513] transition-colors cursor-pointer"
            >
              <span>
                {fullMonth} {now.getFullYear()}
              </span>
              <ArrowRight size={12} />
            </button>
          </div>

          {recentTrans.length > 0 ? (
            <div className="divide-y divide-[#F0EFE9]">
              {recentTrans.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => navigate('/transactions')}
                  className="w-full flex items-center justify-between py-[7px] first:pt-0 last:pb-0 text-[12.5px] text-left hover:bg-[#F7F6F2]/70 rounded-lg px-1 -mx-1 transition-colors cursor-pointer"
                >
                  <span className="font-semibold text-[#141513] truncate pr-3">
                    {t.note || t.category}  ·  {t.wallet}
                  </span>
                  <span
                    className={`font-mono-num font-bold shrink-0 ${
                      t.type === 'income'
                        ? 'text-[#356000]'
                        : t.type === 'transfer'
                        ? 'text-[#3568E8]'
                        : 'text-[#141513]'
                    }`}
                  >
                    {t.type === 'income' ? '+' : t.type === 'expense' ? '-' : ''}
                    {formatRp(t.amount)}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center bg-[#F7F6F2] rounded-[14px] p-4">
              <p className="text-[12.5px] text-[#8F9089]">Belum ada transaksi bulan ini.</p>
            </div>
          )}
        </section>
      </div>

      {/* Quick Search ModalSheet (Ctrl/Cmd+K) */}
      <ModalSheet
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        title="Pencarian Cepat"
        subtitle="Cari transaksi, dompet, hutang, atau target (⌘K)"
        maxWidth="max-w-lg"
        variant="palette"
      >
        <div className="flex flex-col gap-3">
          <div className="relative">
            <MagnifyingGlass
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8F9089]"
            />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Ketik nama transaksi, kategori, atau dompet..."
              aria-label="Kata kunci pencarian"
              className="w-full pl-9 pr-3 py-2.5 bg-white border border-[#E6E4DD] rounded-[14px] text-[13px] text-[#141513] placeholder:text-[#8F9089] focus:outline-none focus:border-[#141513]"
            />
          </div>

          <div className="flex flex-col gap-3 max-h-[52vh] overflow-y-auto">
            {searchResults.transactions.length > 0 && (
              <div>
                <p className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#8F9089] mb-1.5">
                  Transaksi
                </p>
                <div className="bg-white border border-[#E6E4DD] rounded-[14px] divide-y divide-[#F0EFE9]">
                  {searchResults.transactions.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false)
                        navigate('/transactions')
                      }}
                      className="w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-[#F7F6F2] transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <Receipt size={14} className="text-[#8F9089] shrink-0" />
                        <span className="text-[12.5px] font-semibold text-[#141513] truncate">
                          {t.note || t.category} · {t.wallet}
                        </span>
                      </span>
                      <span
                        className={`font-mono-num text-[12px] font-bold shrink-0 ${
                          t.type === 'income' ? 'text-[#356000]' : 'text-[#141513]'
                        }`}
                      >
                        {t.type === 'income' ? '+' : t.type === 'expense' ? '-' : ''}
                        {formatRp(t.amount)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {searchResults.wallets.length > 0 && (
              <div>
                <p className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#8F9089] mb-1.5">
                  Dompet
                </p>
                <div className="bg-white border border-[#E6E4DD] rounded-[14px] divide-y divide-[#F0EFE9]">
                  {searchResults.wallets.map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false)
                        navigate('/wallets')
                      }}
                      className="w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-[#F7F6F2] transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <Wallet size={14} className="text-[#8F9089] shrink-0" />
                        <span className="text-[12.5px] font-semibold text-[#141513] truncate">
                          {w.name}
                        </span>
                      </span>
                      <span className="font-mono-num text-[12px] font-bold text-[#141513] shrink-0">
                        {formatRp(w.balance)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {searchResults.debts.length > 0 && (
              <div>
                <p className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#8F9089] mb-1.5">
                  Hutang &amp; Piutang
                </p>
                <div className="bg-white border border-[#E6E4DD] rounded-[14px] divide-y divide-[#F0EFE9]">
                  {searchResults.debts.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false)
                        navigate('/debts')
                      }}
                      className="w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-[#F7F6F2] transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <HandCoins size={14} className="text-[#8F9089] shrink-0" />
                        <span className="text-[12.5px] font-semibold text-[#141513] truncate">
                          {d.name}
                        </span>
                      </span>
                      <span className="font-mono-num text-[12px] font-bold text-[#F14E23] shrink-0">
                        {formatRp((Number(d.amount) || 0) - (Number(d.paid) || 0))}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {searchResults.goals.length > 0 && (
              <div>
                <p className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#8F9089] mb-1.5">
                  Target Keuangan
                </p>
                <div className="bg-white border border-[#E6E4DD] rounded-[14px] divide-y divide-[#F0EFE9]">
                  {searchResults.goals.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false)
                        navigate('/goals')
                      }}
                      className="w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-[#F7F6F2] transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <ChartPieSlice size={14} className="text-[#8F9089] shrink-0" />
                        <span className="text-[12.5px] font-semibold text-[#141513] truncate">
                          {g.name}
                        </span>
                      </span>
                      <span className="font-mono-num text-[12px] font-bold text-[#3568E8] shrink-0">
                        {Math.round(((Number(g.current) || 0) / (Number(g.target) || 1)) * 100)}%
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {searchResults.transactions.length === 0 &&
              searchResults.wallets.length === 0 &&
              searchResults.debts.length === 0 &&
              searchResults.goals.length === 0 && (
                <p className="text-[12.5px] text-[#8F9089] text-center py-6">
                  Tidak ditemukan hasil untuk &ldquo;{searchQuery}&rdquo;.
                </p>
              )}
          </div>
        </div>
      </ModalSheet>

      {/* Mobile Notification ModalSheet */}
      <ModalSheet
        open={notifOpen && isMobile}
        onClose={() => setNotifOpen(false)}
        title="Notifikasi & Pengingat"
        subtitle={`${attentionItems.length} item perlu ditindaklanjuti`}
        maxWidth="max-w-md"
      >
        {attentionItems.length > 0 ? (
          <div className="flex flex-col gap-2.5">
            {attentionItems.map((item) => (
              <div
                key={item.id}
                className="bg-white border border-[#E6E4DD] rounded-[14px] p-3 flex items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {renderAttentionIcon(item.tone)}
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-[#141513] truncate">{item.title}</p>
                    <p className="text-[11.5px] text-[#8F9089] truncate">{item.subtitle}</p>
                  </div>
                </div>
                <Button variant="pill" onClick={() => handleAttentionAction(item)} className="shrink-0">
                  {item.actionLabel}
                </Button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-[12.5px] text-[#8F9089] py-6 text-center">
            Semua beres! Tidak ada pengingat mendesak.
          </p>
        )}
      </ModalSheet>

      {/* Quick Add Transaction ModalSheet */}
      <ModalSheet
        open={txModalOpen}
        onClose={() => setTxModalOpen(false)}
        title="Catat Transaksi"
        subtitle="Tambahkan pemasukan atau pengeluaran baru"
        maxWidth="max-w-md"
      >
        <form onSubmit={submitQuickTx} className="flex flex-col gap-3.5">
          <SegmentedControl
            fullWidth
            ariaLabel="Jenis transaksi"
            value={txForm.type}
            onChange={(val) => {
              const firstCat = categories.find((c) => c.type === val)?.name || ''
              setTxForm((f) => ({ ...f, type: val, category: firstCat, subcategory: '' }))
            }}
            options={[
              { value: 'expense', label: 'Pengeluaran' },
              { value: 'income', label: 'Pemasukan' },
            ]}
          />

          {formError && (
            <p className="text-[12px] text-[#F14E23] bg-[#FFF0EB] px-3 py-2 rounded-[10px]">
              {formError}
            </p>
          )}

          <div>
            <label className="block text-[11.5px] font-semibold text-[#5F605A] mb-1">
              Nominal (Rp)
            </label>
            <input
              type="number"
              min="1"
              required
              value={txForm.amount}
              onChange={(e) => setTxForm((f) => ({ ...f, amount: e.target.value }))}
              placeholder="Contoh: 50000"
              className="w-full px-3.5 py-2.5 bg-white border border-[#E6E4DD] rounded-[12px] text-[13px] font-mono-num text-[#141513] focus:outline-none focus:border-[#141513]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11.5px] font-semibold text-[#5F605A] mb-1">
                Kategori
              </label>
              <select
                value={txForm.category}
                onChange={(e) =>
                  setTxForm((f) => ({ ...f, category: e.target.value, subcategory: '' }))
                }
                className="w-full px-3 py-2.5 bg-white border border-[#E6E4DD] rounded-[12px] text-[13px] text-[#141513] focus:outline-none focus:border-[#141513]"
              >
                {txCategories.length > 0 ? (
                  txCategories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))
                ) : (
                  <option value={txForm.type === 'income' ? 'Gaji' : 'Lainnya'}>
                    {txForm.type === 'income' ? 'Gaji' : 'Lainnya'}
                  </option>
                )}
              </select>
            </div>

            <div>
              <label className="block text-[11.5px] font-semibold text-[#5F605A] mb-1">
                Dompet
              </label>
              <select
                value={txForm.wallet}
                onChange={(e) => setTxForm((f) => ({ ...f, wallet: e.target.value }))}
                className="w-full px-3 py-2.5 bg-white border border-[#E6E4DD] rounded-[12px] text-[13px] text-[#141513] focus:outline-none focus:border-[#141513]"
              >
                {wallets.map((w) => (
                  <option key={w.id} value={w.name}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {txSubcategories.length > 0 && (
            <div>
              <label className="block text-[11.5px] font-semibold text-[#5F605A] mb-1">
                Subkategori
              </label>
              <select
                value={txForm.subcategory}
                onChange={(e) => setTxForm((f) => ({ ...f, subcategory: e.target.value }))}
                className="w-full px-3 py-2.5 bg-white border border-[#E6E4DD] rounded-[12px] text-[13px] text-[#141513] focus:outline-none focus:border-[#141513]"
              >
                <option value="">Pilih subkategori (opsional)</option>
                {txSubcategories.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11.5px] font-semibold text-[#5F605A] mb-1">
                Tanggal
              </label>
              <input
                type="date"
                value={txForm.date}
                onChange={(e) => setTxForm((f) => ({ ...f, date: e.target.value }))}
                className="w-full px-3 py-2.5 bg-white border border-[#E6E4DD] rounded-[12px] text-[13px] text-[#141513] focus:outline-none focus:border-[#141513]"
              />
            </div>
            <div>
              <label className="block text-[11.5px] font-semibold text-[#5F605A] mb-1">
                Catatan
              </label>
              <input
                type="text"
                value={txForm.note}
                onChange={(e) => setTxForm((f) => ({ ...f, note: e.target.value }))}
                placeholder="Misal: Makan siang"
                className="w-full px-3 py-2.5 bg-white border border-[#E6E4DD] rounded-[12px] text-[13px] text-[#141513] focus:outline-none focus:border-[#141513]"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <Button variant="secondary" onClick={() => setTxModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? 'Menyimpan...' : 'Simpan transaksi'}
            </Button>
          </div>
        </form>
      </ModalSheet>

      {/* Quick Transfer ModalSheet */}
      <ModalSheet
        open={transferModalOpen}
        onClose={() => setTransferModalOpen(false)}
        title="Transfer Antar Dompet"
        subtitle="Pindahkan saldo antar rekening atau kas"
        maxWidth="max-w-md"
      >
        <form onSubmit={submitTransfer} className="flex flex-col gap-3.5">
          {formError && (
            <p className="text-[12px] text-[#F14E23] bg-[#FFF0EB] px-3 py-2 rounded-[10px]">
              {formError}
            </p>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11.5px] font-semibold text-[#5F605A] mb-1">
                Dari dompet
              </label>
              <select
                value={transferForm.wallet}
                onChange={(e) => setTransferForm((f) => ({ ...f, wallet: e.target.value }))}
                className="w-full px-3 py-2.5 bg-white border border-[#E6E4DD] rounded-[12px] text-[13px] text-[#141513] focus:outline-none focus:border-[#141513]"
              >
                {wallets.map((w) => (
                  <option key={w.id} value={w.name}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11.5px] font-semibold text-[#5F605A] mb-1">
                Ke dompet
              </label>
              <select
                value={transferForm.transferWallet}
                onChange={(e) =>
                  setTransferForm((f) => ({ ...f, transferWallet: e.target.value }))
                }
                className="w-full px-3 py-2.5 bg-white border border-[#E6E4DD] rounded-[12px] text-[13px] text-[#141513] focus:outline-none focus:border-[#141513]"
              >
                {wallets.map((w) => (
                  <option key={w.id} value={w.name}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11.5px] font-semibold text-[#5F605A] mb-1">
                Nominal (Rp)
              </label>
              <input
                type="number"
                min="1"
                required
                value={transferForm.amount}
                onChange={(e) => setTransferForm((f) => ({ ...f, amount: e.target.value }))}
                placeholder="500000"
                className="w-full px-3 py-2.5 bg-white border border-[#E6E4DD] rounded-[12px] text-[13px] font-mono-num text-[#141513] focus:outline-none focus:border-[#141513]"
              />
            </div>
            <div>
              <label className="block text-[11.5px] font-semibold text-[#5F605A] mb-1">
                Tanggal
              </label>
              <input
                type="date"
                value={transferForm.date}
                onChange={(e) => setTransferForm((f) => ({ ...f, date: e.target.value }))}
                className="w-full px-3 py-2.5 bg-white border border-[#E6E4DD] rounded-[12px] text-[13px] text-[#141513] focus:outline-none focus:border-[#141513]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11.5px] font-semibold text-[#5F605A] mb-1">
              Catatan
            </label>
            <input
              type="text"
              value={transferForm.note}
              onChange={(e) => setTransferForm((f) => ({ ...f, note: e.target.value }))}
              placeholder="Transfer antar dompet"
              className="w-full px-3.5 py-2.5 bg-white border border-[#E6E4DD] rounded-[12px] text-[13px] text-[#141513] focus:outline-none focus:border-[#141513]"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <Button variant="secondary" onClick={() => setTransferModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? 'Memproses...' : 'Kirim transfer'}
            </Button>
          </div>
        </form>
      </ModalSheet>

      {/* Quick Debt / Receivable Payment ModalSheet */}
      <ModalSheet
        open={Boolean(payDebtTarget)}
        onClose={() => setPayDebtTarget(null)}
        title={
          payDebtTarget?.type === 'receivable' ? 'Catat Pelunasan Piutang' : 'Bayar Cicilan / Hutang'
        }
        subtitle={
          payDebtTarget
            ? `${payDebtTarget.name} · Sisa ${formatRp(
                Math.max(0, (Number(payDebtTarget.amount) || 0) - (Number(payDebtTarget.paid) || 0))
              )}`
            : ''
        }
        maxWidth="max-w-md"
      >
        <form onSubmit={submitDebtPayment} className="flex flex-col gap-3.5">
          {formError && (
            <p className="text-[12px] text-[#F14E23] bg-[#FFF0EB] px-3 py-2 rounded-[10px]">
              {formError}
            </p>
          )}

          <div>
            <label className="block text-[11.5px] font-semibold text-[#5F605A] mb-1">
              Nominal (Rp)
            </label>
            <input
              type="number"
              min="1"
              required
              value={payForm.amount}
              onChange={(e) => setPayForm((f) => ({ ...f, amount: e.target.value }))}
              className="w-full px-3.5 py-2.5 bg-white border border-[#E6E4DD] rounded-[12px] text-[13px] font-mono-num text-[#141513] focus:outline-none focus:border-[#141513]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11.5px] font-semibold text-[#5F605A] mb-1">
                Dompet
              </label>
              <select
                value={payForm.wallet}
                onChange={(e) => setPayForm((f) => ({ ...f, wallet: e.target.value }))}
                className="w-full px-3 py-2.5 bg-white border border-[#E6E4DD] rounded-[12px] text-[13px] text-[#141513] focus:outline-none focus:border-[#141513]"
              >
                {wallets.map((w) => (
                  <option key={w.id} value={w.name}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11.5px] font-semibold text-[#5F605A] mb-1">
                Tanggal
              </label>
              <input
                type="date"
                value={payForm.date}
                onChange={(e) => setPayForm((f) => ({ ...f, date: e.target.value }))}
                className="w-full px-3 py-2.5 bg-white border border-[#E6E4DD] rounded-[12px] text-[13px] text-[#141513] focus:outline-none focus:border-[#141513]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11.5px] font-semibold text-[#5F605A] mb-1">
              Catatan
            </label>
            <input
              type="text"
              value={payForm.note}
              onChange={(e) => setPayForm((f) => ({ ...f, note: e.target.value }))}
              className="w-full px-3.5 py-2.5 bg-white border border-[#E6E4DD] rounded-[12px] text-[13px] text-[#141513] focus:outline-none focus:border-[#141513]"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <Button variant="secondary" onClick={() => setPayDebtTarget(null)}>
              Batal
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? 'Memproses...' : 'Konfirmasi'}
            </Button>
          </div>
        </form>
      </ModalSheet>
    </div>
  )
}
