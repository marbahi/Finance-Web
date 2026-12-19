import { useState, useMemo } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  AreaChart,
  Area,
} from 'recharts'
import {
  CaretLeft,
  CaretRight,
  CaretDown,
  DownloadSimple,
} from '@phosphor-icons/react'
import { useDummy } from '../data/DummyContext'
import { useAuth } from '../context/AuthContext'
import { categoryColors } from '../data/initialData'
import { buildReportCSV, downloadCSV } from '../utils/reportCsv'
import ModalSheet from '../components/ui/ModalSheet'

const EMPTY_LIST = []
const COLORS = ['#356000', '#0891b2', '#7c3aed', '#E8A422', '#F14E23', '#ea580c', '#db2777', '#3568E8']
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']

function formatRp(n) {
  const num = Math.round(Number(n) || 0)
  const prefix = num < 0 ? '-Rp ' : 'Rp '
  return prefix + Math.abs(num).toLocaleString('id-ID')
}

function formatSignedRp(n, forcePlus = false) {
  const num = Math.round(Number(n) || 0)
  if (num < 0) return `-Rp ${Math.abs(num).toLocaleString('id-ID')}`
  if (forcePlus && num > 0) return `+Rp ${num.toLocaleString('id-ID')}`
  return `Rp ${num.toLocaleString('id-ID')}`
}

function formatCompactRp(n, withSign = false) {
  const num = Number(n) || 0
  const abs = Math.abs(num)
  const sign = num < 0 ? '-' : withSign && num > 0 ? '+' : ''
  if (abs >= 1_000_000_000) {
    const val = (abs / 1_000_000_000).toFixed(2).replace(/\.?0+$/, '').replace('.', ',')
    return `${sign}Rp ${val}M`
  }
  if (abs >= 1_000_000) {
    const val = (abs / 1_000_000).toFixed(2).replace(/\.?0+$/, '').replace('.', ',')
    return `${sign}Rp ${val}jt`
  }
  if (abs >= 1_000) {
    return `${sign}Rp ${Math.round(abs / 1_000)}rb`
  }
  return `${sign}Rp ${Math.round(abs).toLocaleString('id-ID')}`
}

function formatAxis(v) {
  const num = Number(v) || 0
  const abs = Math.abs(num)
  const sign = num < 0 ? '-' : ''
  if (abs === 0) return 'Rp 0'
  if (abs >= 1_000_000) {
    const val = (abs / 1_000_000).toFixed(1).replace(/\.0$/, '').replace('.', ',')
    return `${sign}Rp ${val}jt`
  }
  if (abs >= 1_000) {
    return `${sign}Rp ${Math.round(abs / 1_000)}rb`
  }
  return `${sign}Rp ${Math.round(abs)}`
}

function isoDay(y, m, d) {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

function sumBy(list, type) {
  return list
    .filter((t) => t.type === type)
    .reduce((s, t) => s + (Number(t.amount) || 0), 0)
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

function computeRange(presetKey, yearVal, refDate = new Date()) {
  const y = refDate.getFullYear()
  const m = refDate.getMonth()
  if (presetKey === 'year') return { start: `${yearVal}-01-01`, end: `${yearVal}-12-31` }
  if (presetKey === 'month') return { start: isoDay(y, m, 1), end: isoDay(y, m, refDate.getDate()) }
  const n = presetKey === 'last3' ? 3 : 6
  const d = new Date(y, m - (n - 1), 1)
  return { start: isoDay(d.getFullYear(), d.getMonth(), 1), end: isoDay(y, m, refDate.getDate()) }
}

function computeBuckets(periodTrans, presetKey, yearVal, refDate = new Date()) {
  if (presetKey === 'month') {
    const y = refDate.getFullYear()
    const m = refDate.getMonth()
    return Array.from({ length: refDate.getDate() }, (_, i) => {
      const day = isoDay(y, m, i + 1)
      const dt = periodTrans.filter((t) => t.date === day)
      return {
        label: String(i + 1),
        income: sumBy(dt, 'income'),
        expense: sumBy(dt, 'expense'),
        transfer: sumBy(dt, 'transfer'),
      }
    })
  }
  const list = []
  if (presetKey === 'year') {
    for (let i = 0; i < 12; i++) {
      const prefix = `${yearVal}-${String(i + 1).padStart(2, '0')}`
      const mt = periodTrans.filter((t) => String(t.date || '').startsWith(prefix))
      list.push({
        label: MONTH_SHORT[i],
        income: sumBy(mt, 'income'),
        expense: sumBy(mt, 'expense'),
        transfer: sumBy(mt, 'transfer'),
      })
    }
  } else {
    const n = presetKey === 'last3' ? 3 : 6
    for (let k = n - 1; k >= 0; k--) {
      const d = new Date(refDate.getFullYear(), refDate.getMonth() - k, 1)
      const prefix = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      const mt = periodTrans.filter((t) => String(t.date || '').startsWith(prefix))
      list.push({
        label: MONTH_SHORT[d.getMonth()],
        income: sumBy(mt, 'income'),
        expense: sumBy(mt, 'expense'),
        transfer: sumBy(mt, 'transfer'),
      })
    }
  }
  return list
}

function getPeriodLabel(presetKey, yearVal, refDate = new Date()) {
  if (presetKey === 'year') return `Tahun ${yearVal}`
  if (presetKey === 'month') return refDate.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })
  return `${presetKey === 'last3' ? '3' : '6'} Bulan Terakhir`
}

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-[#141513] text-[#FAFAF7] rounded-[10px] shadow-lg px-3 py-2 text-[11px] border border-white/10">
        <p className="text-[#9E9C93] mb-1 font-semibold">{label}</p>
        {payload.map((p, i) => (
          <p key={i} style={{ color: p.color }} className="font-mono-num font-medium">
            {p.name}: {formatRp(p.value)}
          </p>
        ))}
      </div>
    )
  }
  return null
}

const EXPORT_OPTIONS = [
  {
    key: 'overview',
    title: 'Ringkasan Arus Kas',
    subtitle: 'Pemasukan, pengeluaran & transfer per bulan',
  },
  {
    key: 'expense',
    title: 'Pengeluaran per Kategori',
    subtitle: 'Proporsi belanja tiap kategori',
  },
  {
    key: 'networth',
    title: 'Tren Kekayaan Bersih',
    subtitle: 'Pertumbuhan saldo bersih kumulatif',
  },
]

export default function Reports() {
  const dummy = useDummy() || {}
  const loading = Boolean(dummy.loading)
  const transactions = dummy.transactions ?? EMPTY_LIST
  const wallets = dummy.wallets ?? EMPTY_LIST
  const categories = dummy.categories ?? EMPTY_LIST

  let auth = null
  try {
    auth = useAuth()
  } catch {
    auth = null
  }

  const outletContext = useOutletContext() || {}
  const { openMobileMenu } = outletContext

  const [year, setYear] = useState(new Date().getFullYear())
  const [activeTab, setActiveTab] = useState('overview')
  const [preset, setPreset] = useState('year')

  const [exportSheetOpen, setExportSheetOpen] = useState(false)
  const [exportTab, setExportTab] = useState('overview')
  const [exportPreset, setExportPreset] = useState('year')

  const displayName = auth?.user?.username || 'Pengguna'
  const initials = getInitials(displayName)

  const tabs = [
    { key: 'overview', label: 'Ringkasan', mobileLabel: 'Ringkasan' },
    { key: 'income', label: 'Pemasukan', mobileLabel: 'Masuk' },
    { key: 'expense', label: 'Pengeluaran', mobileLabel: 'Keluar' },
    { key: 'networth', label: 'Kekayaan', mobileLabel: 'Kekayaan' },
  ]

  const presets = [
    { key: 'month', label: 'Bulan Ini', mobileLabel: 'Bulan Ini' },
    { key: 'last3', label: '3 Bulan', mobileLabel: '3 Bln' },
    { key: 'last6', label: '6 Bulan', mobileLabel: '6 Bln' },
    { key: 'year', label: 'Tahun Ini', mobileLabel: `Tahun ${year}` },
  ]

  const now = new Date()

  const categoryColorMap = useMemo(() => {
    const map = { ...categoryColors }
    categories.forEach((c) => {
      if (c?.name && c?.color) {
        map[c.name] = c.color
      }
    })
    return map
  }, [categories])

  const range = useMemo(() => computeRange(preset, year, now), [preset, year]) // eslint-disable-line react-hooks/exhaustive-deps
  const periodLabel = getPeriodLabel(preset, year, now)
  const activeTabMeta = tabs.find((t) => t.key === activeTab) || tabs[0]

  const periodTrans = useMemo(
    () => transactions.filter((t) => t.date >= range.start && t.date <= range.end),
    [transactions, range]
  )

  const buckets = useMemo(() => computeBuckets(periodTrans, preset, year, now), [periodTrans, preset, year]) // eslint-disable-line react-hooks/exhaustive-deps

  const peakIncomeIdx = useMemo(() => {
    let bestIdx = -1
    let bestVal = 0
    buckets.forEach((b, idx) => {
      if (b.income > bestVal) {
        bestVal = b.income
        bestIdx = idx
      }
    })
    return bestIdx
  }, [buckets])

  const totalIncome = sumBy(periodTrans, 'income')
  const totalExpense = sumBy(periodTrans, 'expense')
  const totalTransfer = sumBy(periodTrans, 'transfer')
  const diff = totalIncome - totalExpense

  const categoryData = useMemo(() => {
    const map = {}
    periodTrans
      .filter((t) => t.type === 'expense')
      .forEach((t) => {
        const cat = t.category || 'Lainnya'
        map[cat] = (map[cat] || 0) + (Number(t.amount) || 0)
      })
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .map(([name, value], i) => ({
        name,
        value,
        color: categoryColorMap[name] || COLORS[i % COLORS.length],
      }))
  }, [periodTrans, categoryColorMap])

  const incomeBreakdown = useMemo(() => {
    const map = {}
    periodTrans
      .filter((t) => t.type === 'income')
      .forEach((t) => {
        const cat = t.category || 'Lainnya'
        map[cat] = (map[cat] || 0) + (Number(t.amount) || 0)
      })
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .map(([name, value], i) => ({
        name,
        value,
        color: categoryColorMap[name] || COLORS[i % COLORS.length],
      }))
  }, [periodTrans, categoryColorMap])

  const totalAssets = wallets.filter((w) => w.type !== 'credit').reduce((s, w) => s + (Number(w.balance) || 0), 0)
  const totalDebts = wallets.filter((w) => w.type === 'credit').reduce((s, w) => s + Math.abs(Number(w.balance) || 0), 0)
  const walletNet = totalAssets - totalDebts

  const recordedNet = useMemo(
    () =>
      transactions.reduce(
        (s, t) => s + (t.type === 'income' ? Number(t.amount) || 0 : t.type === 'expense' ? -(Number(t.amount) || 0) : 0),
        0
      ),
    [transactions]
  )
  const openingWorth = walletNet - recordedNet

  const netWorthData = useMemo(() => {
    let cumulative = openingWorth
    return buckets.map((b) => {
      cumulative += b.income - b.expense
      return { label: b.label, worth: cumulative }
    })
  }, [buckets, openingWorth])

  const currentWorth = netWorthData.length > 0 ? netWorthData[netWorthData.length - 1].worth : openingWorth

  const walletBalanceData = wallets.map((w) => ({
    name: w.name,
    balance: Number(w.balance) || 0,
    color: w.color || '#3568E8',
  }))

  function handleExport() {
    const csv = buildReportCSV(activeTab, { buckets, incomeBreakdown, categoryData, netWorth: netWorthData })
    const suffix = preset === 'year' ? String(year) : preset
    downloadCSV(`laporan-${activeTab}-${suffix}.csv`, csv)
  }

  function openExportSheet() {
    setExportTab(activeTab === 'income' ? 'overview' : activeTab)
    setExportPreset(preset)
    setExportSheetOpen(true)
  }

  function handleSheetExport() {
    const expRange = computeRange(exportPreset, year, now)
    const expTrans = transactions.filter((t) => t.date >= expRange.start && t.date <= expRange.end)
    const expBuckets = computeBuckets(expTrans, exportPreset, year, now)

    const expCatMap = {}
    expTrans
      .filter((t) => t.type === 'expense')
      .forEach((t) => {
        const cat = t.category || 'Lainnya'
        expCatMap[cat] = (expCatMap[cat] || 0) + (Number(t.amount) || 0)
      })
    const expCategoryData = Object.entries(expCatMap)
      .sort((a, b) => b[1] - a[1])
      .map(([name, value], i) => ({
        name,
        value,
        color: categoryColorMap[name] || COLORS[i % COLORS.length],
      }))

    let cumulative = openingWorth
    const expNetWorth = expBuckets.map((b) => {
      cumulative += b.income - b.expense
      return { label: b.label, worth: cumulative }
    })

    const csv = buildReportCSV(exportTab, {
      buckets: expBuckets,
      incomeBreakdown,
      categoryData: expCategoryData,
      netWorth: expNetWorth,
    })
    const suffix = exportPreset === 'year' ? String(year) : exportPreset
    downloadCSV(`laporan-${exportTab}-${suffix}.csv`, csv)
    setExportSheetOpen(false)
  }

  function renderCategoryLegend(items, totalVal) {
    return (
      <div className="flex-1 min-w-0 flex flex-col gap-2 md:gap-[10px]">
        {items.map((c) => {
          const pct = totalVal > 0 ? Math.round((c.value / totalVal) * 100) : 0
          return (
            <div key={c.name} className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-[7px] h-[7px] md:w-2 md:h-2 rounded-full shrink-0"
                  style={{ backgroundColor: c.color }}
                  aria-hidden="true"
                />
                <span className="text-[11px] md:text-[12px] font-medium text-[#141513] truncate">
                  {c.name}
                </span>
              </div>
              <span className="hidden md:inline font-mono-num text-[11px] text-[#5F605A] whitespace-nowrap shrink-0">
                {formatRp(c.value)} ({pct}%)
              </span>
              <span className="md:hidden font-mono-num text-[11px] font-medium text-[#5F605A] whitespace-nowrap shrink-0">
                {pct}%
              </span>
            </div>
          )
        })}
      </div>
    )
  }

  if (loading) {
    return (
      <div className="p-5 md:p-8 font-sans flex items-center justify-center min-h-[60vh]">
        <div className="text-sm text-[#8F9089]">Memuat data...</div>
      </div>
    )
  }

  return (
    <div className="px-4 pt-[18px] pb-8 md:px-9 md:pt-7 md:pb-9 font-sans space-y-3 md:space-y-5">
      {/* Mobile Header (52:1042) */}
      <header className="flex md:hidden items-center justify-between gap-2">
        <div className="flex items-center gap-[10px] min-w-0">
          <div className="w-[38px] h-[38px] rounded-full bg-[#141513] flex items-center justify-center shrink-0">
            <span className="text-[12px] font-bold text-[#A7E344] leading-none">{initials}</span>
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.6px] text-[#8F9089] leading-tight truncate">
              {periodLabel.toUpperCase()} · {activeTabMeta.label.toUpperCase()}
            </p>
            <h1 className="text-[20px] font-bold text-[#141513] tracking-[-0.015em] leading-tight mt-0.5">
              Laporan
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
            <span className="flex flex-col gap-[3px] w-[14px]" aria-hidden="true">
              <span className="h-[1.5px] w-[14px] bg-[#141513] rounded-full" />
              <span className="h-[1.5px] w-[10px] bg-[#141513] rounded-full" />
              <span className="h-[1.5px] w-[14px] bg-[#141513] rounded-full" />
            </span>
          </button>
          <button
            type="button"
            onClick={openExportSheet}
            aria-label="Unduh laporan CSV"
            className="w-9 h-9 rounded-full bg-[#F14E23] text-white shadow-[0_6px_16px_rgba(241,78,35,0.24)] flex items-center justify-center hover:bg-[#DC4118] transition-colors cursor-pointer"
          >
            <DownloadSimple size={16} weight="bold" />
          </button>
        </div>
      </header>

      {/* Desktop Header (52:862) */}
      <header className="hidden md:flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.8px] text-[#8F9089]">
            ANALISIS KEUANGAN · {periodLabel.toUpperCase()}
          </p>
          <h1 className="text-[28px] font-bold text-[#141513] tracking-[-0.02em] leading-tight mt-1">
            Laporan
          </h1>
        </div>
        <div className="flex items-center gap-[10px] shrink-0">
          {preset === 'year' && (
            <div className="flex items-center gap-[10px] h-[40px] bg-white border border-[#E6E4DD] rounded-full px-[10px]">
              <button
                type="button"
                onClick={() => setYear((y) => y - 1)}
                aria-label="Tahun sebelumnya"
                className="p-1 rounded-full text-[#5F605A] hover:text-[#141513] hover:bg-[#ECEAE4] transition-colors cursor-pointer"
              >
                <CaretLeft size={14} weight="bold" />
              </button>
              <span className="font-mono-num text-[13px] font-medium text-[#141513] min-w-[38px] text-center">
                {year}
              </span>
              <button
                type="button"
                onClick={() => setYear((y) => y + 1)}
                aria-label="Tahun berikutnya"
                className="p-1 rounded-full text-[#5F605A] hover:text-[#141513] hover:bg-[#ECEAE4] transition-colors cursor-pointer"
              >
                <CaretRight size={14} weight="bold" />
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={handleExport}
            className="fm-cta-vermilion h-[40px] px-4 flex items-center gap-1.5 text-[13px] font-semibold text-[#FAFAF7] cursor-pointer"
          >
            <DownloadSimple size={14} weight="bold" />
            <span>Ekspor CSV</span>
          </button>
        </div>
      </header>

      {/* Controls: Report Tabs & Period Presets (52:877 / 52:1058) */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2.5">
        <div className="flex items-center gap-[6px] overflow-x-auto no-scrollbar" role="tablist" aria-label="Jenis laporan">
          {tabs.map((t) => {
            const isActive = activeTab === t.key
            return (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={t.label}
                onClick={() => setActiveTab(t.key)}
                className={`h-[30px] md:h-[34px] px-3 md:px-[14px] rounded-full text-[11px] md:text-[12px] whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                  isActive
                    ? 'bg-[#141513] text-white font-semibold'
                    : 'bg-white border border-[#E6E4DD] text-[#5F605A] hover:text-[#141513] font-medium'
                }`}
              >
                {t.label === t.mobileLabel ? (
                  t.label
                ) : (
                  <>
                    <span className="hidden md:inline">{t.label}</span>
                    <span className="md:hidden">{t.mobileLabel}</span>
                  </>
                )}
              </button>
            )
          })}
        </div>

        <div className="flex items-center gap-[6px] overflow-x-auto no-scrollbar" aria-label="Rentang periode">
          {presets.map((p) => {
            const isActive = preset === p.key
            return (
              <button
                key={p.key}
                type="button"
                aria-pressed={isActive}
                aria-label={p.label}
                onClick={() => setPreset(p.key)}
                className={`h-[28px] md:h-[34px] px-2.5 md:px-[14px] rounded-full text-[11px] md:text-[12px] whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                  isActive
                    ? 'bg-[#141513] text-white font-semibold'
                    : 'bg-white border border-[#E6E4DD] text-[#5F605A] hover:text-[#141513] font-medium'
                }`}
              >
                {p.label === p.mobileLabel ? (
                  p.label
                ) : (
                  <>
                    <span className="hidden md:inline">{p.label}</span>
                    <span className="md:hidden">{p.mobileLabel}</span>
                  </>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="space-y-3 md:space-y-5">
          {/* Mobile Obsidian Hero Summary Card (52:1076) */}
          <div className="md:hidden bg-[#141513] rounded-[20px] p-[18px] flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <span className="text-[12px] font-medium text-[#9E9C93]">
                Kekayaan Bersih · {periodLabel}
              </span>
              <div className="font-mono-num text-[26px] font-medium text-white leading-tight">
                {formatSignedRp(currentWorth)}
              </div>
            </div>
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-col gap-0.5">
                <span className="text-[11px] text-[#9E9C93]">Pemasukan</span>
                <span className="font-mono-num text-[13px] font-medium text-[#A7E344]">
                  {formatCompactRp(totalIncome, true)}
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-[11px] text-[#9E9C93]">Pengeluaran</span>
                <span className="font-mono-num text-[13px] font-medium text-[#F14E23]">
                  -{formatCompactRp(totalExpense)}
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-[11px] text-[#9E9C93]">Transfer</span>
                <span className="font-mono-num text-[13px] font-medium text-white">
                  {formatCompactRp(totalTransfer)}
                </span>
              </div>
            </div>
          </div>

          {/* Desktop 5-Card KPI Strip (52:896) */}
          <div className="hidden md:grid md:grid-cols-2 xl:grid-cols-5 gap-3">
            <div className="bg-[#141513] rounded-[16px] p-4 flex flex-col gap-1.5">
              <span className="text-[11px] text-[#9E9C93] font-medium">Kekayaan Bersih</span>
              <div className="font-mono-num text-[17px] font-medium text-[#FAFAF7]">
                {formatSignedRp(currentWorth)}
              </div>
            </div>
            <div className="fm-card !rounded-[16px] p-4 flex flex-col gap-1.5">
              <span className="text-[11px] text-[#6B6961] font-medium">Total Pemasukan</span>
              <div className="font-mono-num text-[17px] font-medium text-[#356000]">
                {formatSignedRp(totalIncome, true)}
              </div>
            </div>
            <div className="fm-card !rounded-[16px] p-4 flex flex-col gap-1.5">
              <span className="text-[11px] text-[#6B6961] font-medium">Total Pengeluaran</span>
              <div className="font-mono-num text-[17px] font-medium text-[#F14E23]">
                {totalExpense > 0 ? `-${formatRp(totalExpense)}` : formatRp(0)}
              </div>
            </div>
            <div className="fm-card !rounded-[16px] p-4 flex flex-col gap-1.5">
              <span className="text-[11px] text-[#6B6961] font-medium">Total Transfer</span>
              <div className="font-mono-num text-[17px] font-medium text-[#3568E8]">
                {formatRp(totalTransfer)}
              </div>
            </div>
            <div className="fm-card !rounded-[16px] p-4 flex flex-col gap-1.5">
              <span className="text-[11px] text-[#6B6961] font-medium">Selisih Bersih</span>
              <div
                className={`font-mono-num text-[17px] font-medium ${
                  diff >= 0 ? 'text-[#141513]' : 'text-[#F14E23]'
                }`}
              >
                {formatSignedRp(diff, true)}
              </div>
            </div>
          </div>

          {/* Arus Kas Card (52:912 / 52:1090) */}
          <div className="fm-card !rounded-[18px] p-4 md:px-[22px] md:py-[20px]">
            <div className="flex items-center justify-between gap-2 mb-3 md:mb-4">
              <h3 className="text-[14px] md:text-[15px] font-semibold text-[#141513]">
                Arus Kas · {periodLabel}
              </h3>
              <div className="hidden md:flex items-center gap-4">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#A7E344]" aria-hidden="true" />
                  <span className="text-[12px] font-medium text-[#5F605A]">Pemasukan</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#F14E23]" aria-hidden="true" />
                  <span className="text-[12px] font-medium text-[#5F605A]">Pengeluaran</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#3568E8]" aria-hidden="true" />
                  <span className="text-[12px] font-medium text-[#5F605A]">Transfer</span>
                </div>
              </div>
              <span className="md:hidden text-[11px] text-[#8F9089]">Masuk vs Keluar</span>
            </div>
            <div className="h-[160px] md:h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={buckets} margin={{ top: 6, right: 4, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ECEAE4" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: '#9E9C93' }}
                    axisLine={false}
                    tickLine={false}
                    interval="preserveStartEnd"
                    minTickGap={16}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: '#8F9089' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={formatAxis}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="income" name="Pemasukan" radius={[4, 4, 0, 0]} maxBarSize={14}>
                    {buckets.map((_, idx) => (
                      <Cell key={idx} fill={idx === peakIncomeIdx ? '#356000' : '#A7E344'} />
                    ))}
                  </Bar>
                  <Bar dataKey="expense" name="Pengeluaran" fill="#F14E23" radius={[4, 4, 0, 0]} maxBarSize={14} />
                  <Bar dataKey="transfer" name="Transfer" fill="#3568E8" radius={[3, 3, 0, 0]} maxBarSize={10} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Bottom Row: Expense Donut & Net Worth Area (52:985) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 md:gap-4">
            <div className="fm-card !rounded-[18px] p-4 md:px-[22px] md:py-[20px]">
              <h3 className="text-[14px] md:text-[15px] font-semibold text-[#141513] mb-3 md:mb-4">
                Pengeluaran per Kategori
              </h3>
              {categoryData.length > 0 ? (
                <div className="flex items-center gap-4 md:gap-[22px]">
                  <div className="relative w-[114px] h-[114px] md:w-[152px] md:h-[152px] shrink-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={categoryData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius="62%"
                          outerRadius="92%"
                          paddingAngle={3}
                          stroke="none"
                        >
                          {categoryData.map((entry, i) => (
                            <Cell key={i} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip content={<CustomTooltip />} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-2">
                      <span className="hidden md:block text-[10.5px] text-[#8F9089] leading-tight">
                        Total
                      </span>
                      <span className="font-mono-num text-[11.5px] md:text-[13.5px] font-medium text-[#141513] leading-tight mt-0.5">
                        {formatCompactRp(totalExpense)}
                      </span>
                    </div>
                  </div>
                  {renderCategoryLegend(categoryData, totalExpense)}
                </div>
              ) : (
                <p className="text-sm text-[#8F9089] text-center py-10">
                  Belum ada data pengeluaran pada periode ini
                </p>
              )}
            </div>

            <div className="fm-card !rounded-[18px] p-4 md:px-[22px] md:py-[20px]">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="text-[14px] md:text-[15px] font-semibold text-[#141513]">
                  Tren Kekayaan Bersih
                </h3>
                <span className="font-mono-num text-[13px] font-medium text-[#3568E8]">
                  {formatCompactRp(currentWorth, true)}
                </span>
              </div>
              <div className="h-[155px] md:h-[168px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={netWorthData} margin={{ top: 8, right: 6, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ECEAE4" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 10, fill: '#8F9089' }}
                      axisLine={false}
                      tickLine={false}
                      interval="preserveStartEnd"
                      minTickGap={20}
                    />
                    <YAxis
                      tick={{ fontSize: 10, fill: '#8F9089' }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={formatAxis}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="worth"
                      name="Kekayaan"
                      stroke="#3568E8"
                      fill="#3568E8"
                      fillOpacity={0.12}
                      strokeWidth={2.2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Income Tab */}
      {activeTab === 'income' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 md:gap-4">
          <div className="fm-card !rounded-[18px] p-4 md:px-[22px] md:py-[20px]">
            <div className="flex items-center justify-between gap-2 mb-3 md:mb-4">
              <h3 className="text-[14px] md:text-[15px] font-semibold text-[#141513]">
                Sumber Pemasukan
              </h3>
              <span className="font-mono-num text-[13px] font-medium text-[#356000]">
                {formatSignedRp(totalIncome, true)}
              </span>
            </div>
            {incomeBreakdown.length > 0 ? (
              <div className="space-y-4">
                <div className="h-[210px] md:h-[230px] w-full relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={incomeBreakdown}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={86}
                        paddingAngle={3}
                        stroke="none"
                      >
                        {incomeBreakdown.map((entry, i) => (
                          <Cell key={i} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip content={<CustomTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                    <span className="text-[10.5px] text-[#8F9089]">Total</span>
                    <span className="font-mono-num text-[13px] font-medium text-[#141513]">
                      {formatCompactRp(totalIncome)}
                    </span>
                  </div>
                </div>
                <div className="space-y-2">
                  {incomeBreakdown.map((c) => {
                    const pct = totalIncome > 0 ? Math.round((c.value / totalIncome) * 100) : 0
                    return (
                      <div key={c.name} className="flex items-center justify-between text-[12.5px]">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: c.color }}
                            aria-hidden="true"
                          />
                          <span className="text-[#5F605A] truncate">{c.name}</span>
                        </div>
                        <span className="font-mono-num font-medium text-[#141513] whitespace-nowrap">
                          {formatRp(c.value)} ({pct}%)
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            ) : (
              <p className="text-sm text-[#8F9089] text-center py-10">
                Belum ada data pemasukan pada periode ini
              </p>
            )}
          </div>

          <div className="fm-card !rounded-[18px] p-4 md:px-[22px] md:py-[20px]">
            <h3 className="text-[14px] md:text-[15px] font-semibold text-[#141513] mb-3 md:mb-4">
              Tren Pemasukan · {periodLabel}
            </h3>
            <div className="h-[240px] md:h-[270px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={buckets} margin={{ top: 8, right: 6, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ECEAE4" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: '#8F9089' }}
                    axisLine={false}
                    tickLine={false}
                    interval="preserveStartEnd"
                    minTickGap={20}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: '#8F9089' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={formatAxis}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Line
                    type="monotone"
                    dataKey="income"
                    name="Pemasukan"
                    stroke="#356000"
                    strokeWidth={2.2}
                    dot={{ fill: '#A7E344', stroke: '#356000', r: 3.5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Expense Tab */}
      {activeTab === 'expense' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 md:gap-4">
          <div className="fm-card !rounded-[18px] p-4 md:px-[22px] md:py-[20px]">
            <div className="flex items-center justify-between gap-2 mb-3 md:mb-4">
              <h3 className="text-[14px] md:text-[15px] font-semibold text-[#141513]">
                Pengeluaran per Kategori
              </h3>
              <span className="font-mono-num text-[13px] font-medium text-[#F14E23]">
                {totalExpense > 0 ? `-${formatRp(totalExpense)}` : formatRp(0)}
              </span>
            </div>
            {categoryData.length > 0 ? (
              <div className="space-y-4">
                <div className="h-[210px] md:h-[230px] w-full relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={86}
                        paddingAngle={3}
                        stroke="none"
                      >
                        {categoryData.map((entry, i) => (
                          <Cell key={i} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip content={<CustomTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                    <span className="text-[10.5px] text-[#8F9089]">Total</span>
                    <span className="font-mono-num text-[13px] font-medium text-[#141513]">
                      {formatCompactRp(totalExpense)}
                    </span>
                  </div>
                </div>
                <div className="space-y-2">
                  {categoryData.map((c) => {
                    const pct = totalExpense > 0 ? Math.round((c.value / totalExpense) * 100) : 0
                    return (
                      <div key={c.name} className="flex items-center justify-between text-[12.5px]">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: c.color }}
                            aria-hidden="true"
                          />
                          <span className="text-[#5F605A] truncate">{c.name}</span>
                        </div>
                        <span className="font-mono-num font-medium text-[#141513] whitespace-nowrap">
                          {formatRp(c.value)} ({pct}%)
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            ) : (
              <p className="text-sm text-[#8F9089] text-center py-10">
                Belum ada data pengeluaran pada periode ini
              </p>
            )}
          </div>

          <div className="fm-card !rounded-[18px] p-4 md:px-[22px] md:py-[20px]">
            <h3 className="text-[14px] md:text-[15px] font-semibold text-[#141513] mb-3 md:mb-4">
              Tren Pengeluaran · {periodLabel}
            </h3>
            <div className="h-[240px] md:h-[270px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={buckets} margin={{ top: 8, right: 6, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ECEAE4" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: '#8F9089' }}
                    axisLine={false}
                    tickLine={false}
                    interval="preserveStartEnd"
                    minTickGap={20}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: '#8F9089' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={formatAxis}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Line
                    type="monotone"
                    dataKey="expense"
                    name="Pengeluaran"
                    stroke="#F14E23"
                    strokeWidth={2.2}
                    dot={{ fill: '#F14E23', r: 3.5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Net Worth Tab */}
      {activeTab === 'networth' && (
        <div className="space-y-3 md:space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4">
            <div className="fm-card !rounded-[18px] p-4 md:px-[22px] md:py-[20px]">
              <span className="text-[11px] text-[#8F9089] font-semibold uppercase tracking-[0.06em]">
                Saldo Dompet
              </span>
              {walletBalanceData.length > 0 ? (
                <div className="space-y-2.5 mt-3">
                  {walletBalanceData.map((w) => (
                    <div key={w.name} className="flex items-center justify-between text-[13px]">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: w.color }}
                          aria-hidden="true"
                        />
                        <span className="text-[#5F605A] truncate">{w.name}</span>
                      </div>
                      <span
                        className={`font-mono-num font-medium whitespace-nowrap ${
                          w.balance >= 0 ? 'text-[#141513]' : 'text-[#F14E23]'
                        }`}
                      >
                        {formatSignedRp(w.balance)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[#8F9089] py-6 text-center">Belum ada dompet</p>
              )}
            </div>

            <div className="fm-card !rounded-[18px] p-4 md:px-[22px] md:py-[20px]">
              <span className="text-[11px] text-[#8F9089] font-semibold uppercase tracking-[0.06em]">
                Ringkasan
              </span>
              <div className="space-y-3 mt-3">
                <div className="flex justify-between text-[13px]">
                  <span className="text-[#5F605A]">Total Aset</span>
                  <span className="font-mono-num font-medium text-[#356000]">{formatRp(totalAssets)}</span>
                </div>
                <div className="flex justify-between text-[13px]">
                  <span className="text-[#5F605A]">Total Hutang</span>
                  <span className="font-mono-num font-medium text-[#F14E23]">{formatRp(totalDebts)}</span>
                </div>
                <div className="border-t border-[#ECEAE4] pt-3 flex justify-between text-[13.5px]">
                  <span className="text-[#141513] font-semibold">Kekayaan Bersih</span>
                  <span className="font-mono-num font-semibold text-[#141513]">{formatSignedRp(walletNet)}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="fm-card !rounded-[18px] p-4 md:px-[22px] md:py-[20px]">
            <div className="flex items-center justify-between gap-2 mb-3 md:mb-4">
              <h3 className="text-[14px] md:text-[15px] font-semibold text-[#141513]">
                Tren Kekayaan Bersih · {periodLabel}
              </h3>
              <span className="font-mono-num text-[13px] font-medium text-[#3568E8]">
                {formatCompactRp(currentWorth, true)}
              </span>
            </div>
            <div className="h-[240px] md:h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={netWorthData} margin={{ top: 8, right: 6, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ECEAE4" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: '#8F9089' }}
                    axisLine={false}
                    tickLine={false}
                    interval="preserveStartEnd"
                    minTickGap={20}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: '#8F9089' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={formatAxis}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="worth"
                    name="Kekayaan"
                    stroke="#3568E8"
                    fill="#3568E8"
                    fillOpacity={0.12}
                    strokeWidth={2.2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Ekspor Laporan Sheet (52:1159) */}
      <ModalSheet
        open={exportSheetOpen}
        onClose={() => setExportSheetOpen(false)}
        title="Ekspor Laporan CSV"
        maxWidth="max-w-md"
      >
        <div className="flex flex-col gap-3">
          <p className="text-[12px] font-medium text-[#5F605A]">Pilih Data Laporan</p>

          <div className="flex flex-col gap-2.5" role="radiogroup" aria-label="Pilih Data Laporan">
            {EXPORT_OPTIONS.map((opt) => {
              const selected = exportTab === opt.key
              return (
                <button
                  key={opt.key}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setExportTab(opt.key)}
                  className={`w-full text-left px-[14px] py-3 rounded-[14px] flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#141513] text-white'
                      : 'bg-white border border-[#E6E4DD] text-[#141513] hover:bg-[#F7F6F2]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className={`text-[13px] font-semibold leading-snug ${selected ? 'text-white' : 'text-[#141513]'}`}>
                      {opt.title}
                    </p>
                    <p className={`text-[11px] leading-snug mt-0.5 ${selected ? 'text-[#9E9C93]' : 'text-[#6B6961]'}`}>
                      {opt.subtitle}
                    </p>
                  </div>
                  <span
                    className={`w-4 h-4 rounded-full shrink-0 flex items-center justify-center ${
                      selected ? 'bg-[#A7E344]' : 'border-[1.5px] border-[#D0CEC6] bg-transparent'
                    }`}
                    aria-hidden="true"
                  />
                </button>
              )
            })}
          </div>

          <div className="relative bg-white border border-[#E6E4DD] rounded-[14px] h-[42px] px-[14px] flex items-center justify-between">
            <label htmlFor="export-period-select" className="text-[12px] font-medium text-[#141513] pointer-events-none">
              Periode:{' '}
              {exportPreset === 'year'
                ? `Tahun ${year} (Jan – Des)`
                : getPeriodLabel(exportPreset, year, now)}
            </label>
            <CaretDown size={14} weight="bold" className="text-[#5F605A] shrink-0 pointer-events-none" />
            <select
              id="export-period-select"
              aria-label="Periode ekspor"
              value={exportPreset}
              onChange={(e) => setExportPreset(e.target.value)}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            >
              <option value="month">Bulan Ini</option>
              <option value="last3">3 Bulan Terakhir</option>
              <option value="last6">6 Bulan Terakhir</option>
              <option value="year">Tahun {year} (Jan – Des)</option>
            </select>
          </div>

          <div className="flex items-center gap-[10px] pt-1">
            <button
              type="button"
              onClick={() => setExportSheetOpen(false)}
              className="flex-1 h-[42px] rounded-full bg-white border border-[#E6E4DD] text-[13px] font-medium text-[#141513] hover:bg-[#F7F6F2] transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleSheetExport}
              className="flex-1 h-[42px] fm-cta-vermilion text-[13px] font-semibold text-[#FAFAF7] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <DownloadSimple size={14} weight="bold" />
              <span>Unduh CSV</span>
            </button>
          </div>
        </div>
      </ModalSheet>
    </div>
  )
}
