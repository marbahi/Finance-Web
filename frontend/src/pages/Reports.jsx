import { useState, useMemo } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, AreaChart, Area,
} from 'recharts'
import { CaretLeft, CaretRight, Download } from '@phosphor-icons/react'
import { useDummy } from '../data/DummyContext'
import { categoryColors } from '../data/initialData'
import { buildReportCSV, downloadCSV } from '../utils/reportCsv'

function formatRp(n) {
  return 'Rp ' + n.toLocaleString('id-ID')
}

function formatAxis(v) {
  const abs = Math.abs(v)
  if (abs >= 1000000) return 'Rp' + trimNum(v / 1000000) + 'jt'
  if (abs >= 1000) return 'Rp' + trimNum(v / 1000) + 'rb'
  return 'Rp' + v
}

function trimNum(n) {
  return String(Number(n.toFixed(1)))
}

function isoDay(y, m, d) {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

function sumBy(list, type) {
  return list.filter(t => t.type === type).reduce((s, t) => s + t.amount, 0)
}

const COLORS = ['#356000', '#0891b2', '#7c3aed', '#E8A422', '#F14E23', '#ea580c', '#db2777', '#3568E8']
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-[#141513] text-white rounded-xl shadow-lg px-3.5 py-2.5 text-xs border border-white/10">
        <p className="text-[#9E9C93] mb-1 font-medium">{label}</p>
        {payload.map((p, i) => (
          <p key={i} style={{ color: p.color }} className="font-mono-num font-medium">{p.name}: {formatRp(p.value)}</p>
        ))}
      </div>
    )
  }
  return null
}

export default function Reports() {
  const { transactions, wallets } = useDummy()
  const [year, setYear] = useState(new Date().getFullYear())
  const [activeTab, setActiveTab] = useState('overview')
  const [preset, setPreset] = useState('year')

  const tabs = [
    { key: 'overview', label: 'Ringkasan' },
    { key: 'income', label: 'Pemasukan' },
    { key: 'expense', label: 'Pengeluaran' },
    { key: 'networth', label: 'Kekayaan' },
  ]

  const presets = [
    { key: 'month', label: 'Bulan Ini' },
    { key: 'last3', label: '3 Bulan' },
    { key: 'last6', label: '6 Bulan' },
    { key: 'year', label: 'Tahun Ini' },
  ]

  const now = new Date()

  const range = useMemo(() => {
    const y = now.getFullYear()
    const m = now.getMonth()
    if (preset === 'year') return { start: `${year}-01-01`, end: `${year}-12-31` }
    if (preset === 'month') return { start: isoDay(y, m, 1), end: isoDay(y, m, now.getDate()) }
    const n = preset === 'last3' ? 3 : 6
    const d = new Date(y, m - (n - 1), 1)
    return { start: isoDay(d.getFullYear(), d.getMonth(), 1), end: isoDay(y, m, now.getDate()) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preset, year])

  const periodLabel = preset === 'year'
    ? `Tahun ${year}`
    : preset === 'month'
      ? now.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })
      : `${preset === 'last3' ? '3' : '6'} bulan terakhir`

  const periodTrans = useMemo(() =>
    transactions.filter(t => t.date >= range.start && t.date <= range.end),
    [transactions, range]
  )

  const buckets = useMemo(() => {
    if (preset === 'month') {
      const y = now.getFullYear()
      const m = now.getMonth()
      return Array.from({ length: now.getDate() }, (_, i) => {
        const day = isoDay(y, m, i + 1)
        const dt = periodTrans.filter(t => t.date === day)
        return {
          label: String(i + 1),
          income: sumBy(dt, 'income'),
          expense: sumBy(dt, 'expense'),
          transfer: sumBy(dt, 'transfer'),
        }
      })
    }
    const list = []
    if (preset === 'year') {
      for (let i = 0; i < 12; i++) {
        const prefix = `${year}-${String(i + 1).padStart(2, '0')}`
        const mt = periodTrans.filter(t => t.date.startsWith(prefix))
        list.push({
          label: MONTH_SHORT[i],
          income: sumBy(mt, 'income'),
          expense: sumBy(mt, 'expense'),
          transfer: sumBy(mt, 'transfer'),
        })
      }
    } else {
      const n = preset === 'last3' ? 3 : 6
      for (let k = n - 1; k >= 0; k--) {
        const d = new Date(now.getFullYear(), now.getMonth() - k, 1)
        const prefix = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
        const mt = periodTrans.filter(t => t.date.startsWith(prefix))
        list.push({
          label: MONTH_SHORT[d.getMonth()],
          income: sumBy(mt, 'income'),
          expense: sumBy(mt, 'expense'),
          transfer: sumBy(mt, 'transfer'),
        })
      }
    }
    return list
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [periodTrans, preset, year])

  const totalIncome = sumBy(periodTrans, 'income')
  const totalExpense = sumBy(periodTrans, 'expense')
  const totalTransfer = sumBy(periodTrans, 'transfer')
  const diff = totalIncome - totalExpense

  const categoryData = useMemo(() => {
    const map = {}
    periodTrans.filter(t => t.type === 'expense').forEach(t => {
      map[t.category] = (map[t.category] || 0) + t.amount
    })
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .map(([name, value]) => ({ name, value, color: categoryColors[name] || '#78716c' }))
  }, [periodTrans])

  const incomeBreakdown = useMemo(() => {
    const map = {}
    periodTrans.filter(t => t.type === 'income').forEach(t => {
      map[t.category] = (map[t.category] || 0) + t.amount
    })
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .map(([name, value], i) => ({ name, value, color: COLORS[i % COLORS.length] }))
  }, [periodTrans])

  const totalAssets = wallets.filter(w => w.type !== 'credit').reduce((s, w) => s + w.balance, 0)
  const totalDebts = wallets.filter(w => w.type === 'credit').reduce((s, w) => s + Math.abs(w.balance), 0)
  const walletNet = totalAssets - totalDebts

  const recordedNet = useMemo(() =>
    transactions.reduce((s, t) => s + (t.type === 'income' ? t.amount : t.type === 'expense' ? -t.amount : 0), 0),
    [transactions]
  )
  const openingWorth = walletNet - recordedNet

  const netWorthData = useMemo(() => {
    let cumulative = openingWorth
    return buckets.map(b => {
      cumulative += b.income - b.expense
      return { label: b.label, worth: cumulative }
    })
  }, [buckets, openingWorth])

  const currentWorth = netWorthData.length > 0 ? netWorthData[netWorthData.length - 1].worth : openingWorth

  const walletBalanceData = wallets.map(w => ({
    name: w.name,
    balance: w.balance,
    color: w.color,
  }))

  function handleExport() {
    const csv = buildReportCSV(activeTab, { buckets, incomeBreakdown, categoryData, netWorth: netWorthData })
    const suffix = preset === 'year' ? String(year) : preset
    downloadCSV(`laporan-${activeTab}-${suffix}.csv`, csv)
  }

  return (
    <div className="p-4 sm:p-6 md:p-8 font-sans space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9E9C93]">Analisis Keuangan · {periodLabel}</p>
          <h1 className="text-2xl md:text-[28px] font-bold text-[#141513] tracking-tight mt-0.5">Laporan</h1>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {preset === 'year' && (
            <div className="flex items-center gap-1 bg-white border border-[#E6E4DD] rounded-full px-2 py-1">
              <button onClick={() => setYear(y => y - 1)} className="p-1.5 rounded-full text-[#6B6961] hover:text-[#141513] hover:bg-[#ECEAE4] transition-colors">
                <CaretLeft size={14} />
              </button>
              <span className="font-mono-num text-xs sm:text-sm font-semibold text-[#141513] min-w-[46px] text-center">{year}</span>
              <button onClick={() => setYear(y => y + 1)} className="p-1.5 rounded-full text-[#6B6961] hover:text-[#141513] hover:bg-[#ECEAE4] transition-colors">
                <CaretRight size={14} />
              </button>
            </div>
          )}
          <button
            onClick={handleExport}
            className="flex items-center gap-2 text-xs font-semibold px-3.5 py-2.5 rounded-full fm-cta-vermilion transition-all"
          >
            <Download size={15} />
            <span className="hidden sm:inline">Ekspor CSV</span>
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="grid grid-cols-4 sm:flex gap-1 bg-white border border-[#E6E4DD] rounded-full p-1 sm:w-fit">
          {tabs.map(t => (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key)}
              className={`min-w-0 px-2 sm:px-4 py-1.5 text-xs font-semibold rounded-full transition-colors text-center truncate ${
                activeTab === t.key ? 'bg-[#141513] text-white' : 'text-[#6B6961] hover:text-[#141513]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-4 sm:flex gap-1 bg-white border border-[#E6E4DD] rounded-full p-1 sm:w-fit">
          {presets.map(p => (
            <button
              key={p.key}
              onClick={() => setPreset(p.key)}
              className={`min-w-0 px-1.5 sm:px-3.5 py-1.5 text-xs font-semibold rounded-full transition-colors text-center truncate ${
                preset === p.key ? 'bg-[#141513] text-white' : 'text-[#6B6961] hover:text-[#141513]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3.5">
            <div className="fm-hero p-4 sm:p-5">
              <span className="text-[11px] text-[#9E9C93] font-semibold uppercase tracking-wider">Kekayaan Bersih</span>
              <div className="font-mono-num text-xl font-medium text-white mt-1.5">{formatRp(currentWorth)}</div>
            </div>
            <div className="fm-card p-4 sm:p-5">
              <span className="text-[11px] text-[#6B6961] font-semibold uppercase tracking-wider">Total Pemasukan</span>
              <div className="font-mono-num text-xl font-medium text-[#356000] mt-1.5">{formatRp(totalIncome)}</div>
            </div>
            <div className="fm-card p-4 sm:p-5">
              <span className="text-[11px] text-[#6B6961] font-semibold uppercase tracking-wider">Total Pengeluaran</span>
              <div className="font-mono-num text-xl font-medium text-[#F14E23] mt-1.5">{formatRp(totalExpense)}</div>
            </div>
            <div className="fm-card p-4 sm:p-5">
              <span className="text-[11px] text-[#6B6961] font-semibold uppercase tracking-wider">Total Transfer</span>
              <div className="font-mono-num text-xl font-medium text-[#3568E8] mt-1.5">{formatRp(totalTransfer)}</div>
            </div>
            <div className="fm-card p-4 sm:p-5">
              <span className="text-[11px] text-[#6B6961] font-semibold uppercase tracking-wider">Selisih</span>
              <div className={`font-mono-num text-xl font-medium mt-1.5 ${diff >= 0 ? 'text-[#141513]' : 'text-[#F14E23]'}`}>{formatRp(diff)}</div>
            </div>
          </div>

          <div className="fm-card p-5">
            <h3 className="text-sm font-semibold text-[#141513] mb-4">Arus Kas · {periodLabel}</h3>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={buckets}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECEAE4" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#9E9C93' }} axisLine={false} tickLine={false} interval="preserveStartEnd" minTickGap={20} />
                <YAxis tick={{ fontSize: 11, fill: '#9E9C93' }} axisLine={false} tickLine={false} tickFormatter={formatAxis} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="income" name="Pemasukan" fill="#A7E344" radius={[4, 4, 0, 0]} />
                <Bar dataKey="expense" name="Pengeluaran" fill="#F14E23" radius={[4, 4, 0, 0]} />
                <Bar dataKey="transfer" name="Transfer" fill="#3568E8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="fm-card p-5">
              <h3 className="text-sm font-semibold text-[#141513] mb-4">Pengeluaran per Kategori</h3>
              {categoryData.length > 0 ? (
                <>
                  <ResponsiveContainer width="100%" height={240}>
                    <PieChart>
                      <Pie data={categoryData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={52} outerRadius={90} paddingAngle={3}>
                        {categoryData.map((entry, i) => (
                          <Cell key={i} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip content={<CustomTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="grid grid-cols-2 gap-2 mt-3">
                    {categoryData.map(c => (
                      <div key={c.name} className="flex items-center gap-2 text-xs">
                        <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                        <span className="text-[#6B6961]">{c.name}</span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <p className="text-sm text-[#9E9C93] text-center py-10">Belum ada data</p>
              )}
            </div>
            <div className="fm-card p-5">
              <h3 className="text-sm font-semibold text-[#141513] mb-4">Kekayaan Bersih</h3>
              <ResponsiveContainer width="100%" height={240}>
                <AreaChart data={netWorthData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ECEAE4" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#9E9C93' }} axisLine={false} tickLine={false} interval="preserveStartEnd" minTickGap={20} />
                  <YAxis tick={{ fontSize: 11, fill: '#9E9C93' }} axisLine={false} tickLine={false} tickFormatter={formatAxis} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area type="monotone" dataKey="worth" name="Kekayaan" stroke="#3568E8" fill="#3568E8" fillOpacity={0.12} strokeWidth={2.2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Income Tab */}
      {activeTab === 'income' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="fm-card p-5">
            <h3 className="text-sm font-semibold text-[#141513] mb-4">Sumber Pemasukan</h3>
            {incomeBreakdown.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie data={incomeBreakdown} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={52} outerRadius={90} paddingAngle={3}>
                      {incomeBreakdown.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-2 mt-3">
                  {incomeBreakdown.map(c => (
                    <div key={c.name} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                        <span className="text-[#6B6961]">{c.name}</span>
                      </div>
                      <span className="font-mono-num font-medium text-[#141513]">{formatRp(c.value)}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-sm text-[#9E9C93] text-center py-10">Belum ada data</p>
            )}
          </div>
          <div className="fm-card p-5">
            <h3 className="text-sm font-semibold text-[#141513] mb-4">Tren Pemasukan</h3>
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={buckets}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECEAE4" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#9E9C93' }} axisLine={false} tickLine={false} interval="preserveStartEnd" minTickGap={20} />
                <YAxis tick={{ fontSize: 11, fill: '#9E9C93' }} axisLine={false} tickLine={false} tickFormatter={formatAxis} />
                <Tooltip content={<CustomTooltip />} />
                <Line type="monotone" dataKey="income" name="Pemasukan" stroke="#356000" strokeWidth={2.2} dot={{ fill: '#A7E344', stroke: '#356000', r: 3.5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Expense Tab */}
      {activeTab === 'expense' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="fm-card p-5">
            <h3 className="text-sm font-semibold text-[#141513] mb-4">Pengeluaran per Kategori</h3>
            {categoryData.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie data={categoryData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={52} outerRadius={90} paddingAngle={3}>
                      {categoryData.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-2 mt-3">
                  {categoryData.map(c => (
                    <div key={c.name} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                        <span className="text-[#6B6961]">{c.name}</span>
                      </div>
                      <span className="font-mono-num font-medium text-[#141513]">{formatRp(c.value)}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-sm text-[#9E9C93] text-center py-10">Belum ada data</p>
            )}
          </div>
          <div className="fm-card p-5">
            <h3 className="text-sm font-semibold text-[#141513] mb-4">Tren Pengeluaran</h3>
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={buckets}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECEAE4" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#9E9C93' }} axisLine={false} tickLine={false} interval="preserveStartEnd" minTickGap={20} />
                <YAxis tick={{ fontSize: 11, fill: '#9E9C93' }} axisLine={false} tickLine={false} tickFormatter={formatAxis} />
                <Tooltip content={<CustomTooltip />} />
                <Line type="monotone" dataKey="expense" name="Pengeluaran" stroke="#F14E23" strokeWidth={2.2} dot={{ fill: '#F14E23', r: 3.5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Net Worth Tab */}
      {activeTab === 'networth' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="fm-card p-5">
              <span className="text-[11px] text-[#9E9C93] font-semibold uppercase tracking-wider">Saldo Dompet</span>
              <div className="space-y-2.5 mt-3">
                {walletBalanceData.map(w => (
                  <div key={w.name} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: w.color }} />
                      <span className="text-[#6B6961]">{w.name}</span>
                    </div>
                    <span className={`font-mono-num font-medium ${w.balance >= 0 ? 'text-[#141513]' : 'text-[#F14E23]'}`}>
                      {w.balance >= 0 ? '' : '-'}{formatRp(Math.abs(w.balance))}
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div className="fm-card p-5">
              <span className="text-[11px] text-[#9E9C93] font-semibold uppercase tracking-wider">Ringkasan</span>
              <div className="space-y-3 mt-3">
                <div className="flex justify-between text-sm">
                  <span className="text-[#6B6961]">Total Aset</span>
                  <span className="font-mono-num font-medium text-[#356000]">{formatRp(totalAssets)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-[#6B6961]">Total Hutang</span>
                  <span className="font-mono-num font-medium text-[#F14E23]">{formatRp(totalDebts)}</span>
                </div>
                <div className="border-t border-[#ECEAE4] pt-3 flex justify-between text-sm">
                  <span className="text-[#141513] font-semibold">Kekayaan Bersih</span>
                  <span className="font-mono-num font-semibold text-[#141513]">{formatRp(walletNet)}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="fm-card p-5">
            <h3 className="text-sm font-semibold text-[#141513] mb-4">Tren Kekayaan Bersih · {periodLabel}</h3>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={netWorthData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECEAE4" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#9E9C93' }} axisLine={false} tickLine={false} interval="preserveStartEnd" minTickGap={20} />
                <YAxis tick={{ fontSize: 11, fill: '#9E9C93' }} axisLine={false} tickLine={false} tickFormatter={formatAxis} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="worth" name="Kekayaan" stroke="#3568E8" fill="#3568E8" fillOpacity={0.12} strokeWidth={2.2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  )
}
