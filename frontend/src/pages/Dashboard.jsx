import { useNavigate } from 'react-router-dom'
import { useMemo } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
} from 'recharts'
import {
  Wallet, TrendUp, TrendDown, CurrencyDollar, ArrowRight,
} from '@phosphor-icons/react'
import { useDummy } from '../data/DummyContext'
import { categoryColors } from '../data/initialData'

function formatRp(n) {
  return 'Rp ' + n.toLocaleString('id-ID')
}

function formatDate(d) {
  const date = new Date(d)
  return date.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
}

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-[#141513] text-white rounded-xl shadow-lg px-3.5 py-2.5 text-xs border border-white/10">
        <p className="text-[#9E9C93] font-medium mb-1">{label}</p>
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

export default function Dashboard() {
  const navigate = useNavigate()
  const { loading, transactions, wallets, budgets, debts, goals } = useDummy()

  const now = new Date()
  const monthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`

  const monthTransactions = useMemo(() =>
    transactions.filter(t => t.date.startsWith(monthStr)),
    [transactions, monthStr]
  )

  const barData = useMemo(() => {
    const months = []
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const prefix = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      const mTrans = transactions.filter(t => t.date.startsWith(prefix))
      months.push({
        month: d.toLocaleDateString('id-ID', { month: 'short' }),
        income: mTrans.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0),
        expense: mTrans.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0),
      })
    }
    return months
  }, [transactions, now])

  const pieData = useMemo(() => {
    const map = {}
    monthTransactions.filter(t => t.type === 'expense').forEach(t => {
      map[t.category] = (map[t.category] || 0) + t.amount
    })
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, value]) => ({ name, value, color: categoryColors[name] || '#78716c' }))
  }, [monthTransactions])

  const recentTrans = useMemo(() =>
    [...transactions].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5),
    [transactions]
  )

  const activeBudgets = useMemo(() => {
    const fb = budgets.filter(b => b.month === now.getMonth() && b.year === now.getFullYear())
    const mm = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
    return fb.map(b => ({
      ...b,
      spent: transactions.filter(t => t.type === 'expense' && t.category === b.category && t.date.startsWith(mm))
        .reduce((s, t) => s + t.amount, 0),
    }))
  }, [budgets, transactions, now])

  if (loading) {
    return (
      <div className="p-5 md:p-8 font-sans flex items-center justify-center min-h-[60vh]">
        <div className="text-sm text-[#9E9C93]">Memuat data...</div>
      </div>
    )
  }

  const income = monthTransactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0)
  const expense = monthTransactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0)

  const includedWallets = wallets.filter(w => !w.exclude)
  const totalBalance = includedWallets.reduce((s, w) => s + w.balance, 0)

  const activeDebts = debts.filter(d => d.status === 'active')
  const activeGoals = goals.filter(g => g.current < g.target).slice(0, 3)

  return (
    <div className="p-4 sm:p-6 md:p-8 font-sans space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9E9C93]">
            Ringkasan Keuangan · {new Date().toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}
          </p>
          <h1 className="text-2xl md:text-[28px] font-bold text-[#141513] tracking-tight mt-0.5">Dashboard</h1>
        </div>
        <button
          onClick={() => navigate('/transactions')}
          className="hidden sm:inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold fm-cta-vermilion transition-all"
        >
          <span>+ Catat Transaksi</span>
        </button>
      </div>

      {/* Summary Cards (Obsidian Hero + 3 Crisp Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="fm-hero p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] text-[#9E9C93] font-semibold uppercase tracking-wider">Saldo Total</span>
            <span className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center">
              <Wallet size={15} className="text-[#A7E344]" />
            </span>
          </div>
          <div className="font-mono-num text-2xl font-medium text-white">{formatRp(totalBalance)}</div>
          <div className="text-[11px] text-[#A7E344] mt-1.5 font-medium">
            {includedWallets.length} dompet aktif
          </div>
        </div>

        <div className="fm-card p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] text-[#6B6961] font-semibold uppercase tracking-wider">Pemasukan</span>
            <span className="w-7 h-7 rounded-full bg-[#EEF8D8] flex items-center justify-center">
              <TrendUp size={15} className="text-[#356000]" />
            </span>
          </div>
          <div className="font-mono-num text-2xl font-medium text-[#356000]">{formatRp(income)}</div>
          <div className="text-[11px] text-[#9E9C93] mt-1.5">Bulan ini</div>
        </div>

        <div className="fm-card p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] text-[#6B6961] font-semibold uppercase tracking-wider">Pengeluaran</span>
            <span className="w-7 h-7 rounded-full bg-[#FDECE7] flex items-center justify-center">
              <TrendDown size={15} className="text-[#F14E23]" />
            </span>
          </div>
          <div className="font-mono-num text-2xl font-medium text-[#F14E23]">{formatRp(expense)}</div>
          <div className="text-[11px] text-[#9E9C93] mt-1.5">Bulan ini</div>
        </div>

        <div className="fm-card p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] text-[#6B6961] font-semibold uppercase tracking-wider">Selisih</span>
            <span className="w-7 h-7 rounded-full bg-[#ECEAE4] flex items-center justify-center">
              <CurrencyDollar size={15} className="text-[#141513]" />
            </span>
          </div>
          <div className={`font-mono-num text-2xl font-medium ${income - expense >= 0 ? 'text-[#141513]' : 'text-[#F14E23]'}`}>
            {formatRp(income - expense)}
          </div>
          <div className="text-[11px] text-[#9E9C93] mt-1.5">Arus kas bersih</div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 fm-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-[#141513]">Pemasukan vs Pengeluaran (6 bulan)</h3>
            <div className="flex items-center gap-3 text-[11px] text-[#6B6961]">
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#A7E344]" />Masuk</span>
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#F14E23]" />Keluar</span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={barData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ECEAE4" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#9E9C93' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#9E9C93' }} axisLine={false} tickLine={false} tickFormatter={(v) => 'Rp' + (v / 1000000).toFixed(0) + 'jt'} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="income" name="Pemasukan" fill="#A7E344" radius={[5, 5, 0, 0]} />
              <Bar dataKey="expense" name="Pengeluaran" fill="#F14E23" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="fm-card p-5">
          <h3 className="text-sm font-semibold text-[#141513] mb-4">Top Kategori</h3>
          {pieData.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={42} outerRadius={70} paddingAngle={3}>
                    {pieData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2 mt-2">
                {pieData.map(c => (
                  <div key={c.name} className="flex items-center justify-between text-xs">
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
            <p className="text-sm text-[#9E9C93] text-center py-8">Belum ada data pengeluaran bulan ini</p>
          )}
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="fm-card p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-[#141513]">Transaksi Terbaru</h3>
          <button
            type="button"
            onClick={() => navigate('/transactions')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#6B6961] hover:text-[#141513] transition-colors cursor-pointer"
          >
            <span>Lihat semua</span>
            <ArrowRight size={13} />
          </button>
        </div>
        <div className="divide-y divide-[#ECEAE4]">
          {recentTrans.map(t => (
            <div key={t.id} className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  t.type === 'income' ? 'bg-[#EEF8D8]' : t.type === 'expense' ? 'bg-[#FDECE7]' : 'bg-[#EAF0FD]'
                }`}>
                  {t.type === 'income' ? <TrendUp size={15} className="text-[#356000]" /> :
                   t.type === 'expense' ? <TrendDown size={15} className="text-[#F14E23]" /> :
                   <CurrencyDollar size={15} className="text-[#3568E8]" />}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-medium text-[#141513] truncate">{t.note}</div>
                  <div className="text-xs text-[#9E9C93]">{t.category} · {formatDate(t.date)}</div>
                </div>
              </div>
              <div className={`font-mono-num text-sm font-medium shrink-0 ml-3 ${
                t.type === 'income' ? 'text-[#356000]' : t.type === 'expense' ? 'text-[#F14E23]' : 'text-[#3568E8]'
              }`}>
                {t.type === 'income' ? '+' : t.type === 'expense' ? '-' : ''}{formatRp(t.amount)}
              </div>
            </div>
          ))}
          {recentTrans.length === 0 && (
            <p className="text-sm text-[#9E9C93] text-center py-4">Belum ada transaksi</p>
          )}
        </div>
      </div>

      {/* Bottom Widgets */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="fm-card p-5">
          <h3 className="text-sm font-semibold text-[#141513] mb-3">Anggaran Bulan Ini</h3>
          {activeBudgets.length > 0 ? (
            <div className="space-y-3">
              {activeBudgets.slice(0, 4).map(b => {
                const pct = Math.min((b.spent / b.amount) * 100, 100)
                const over = b.spent > b.amount
                return (
                  <div key={b.id}>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-[#6B6961] font-medium">{b.category}</span>
                      <span className={`font-mono-num font-medium ${over ? 'text-[#F14E23]' : 'text-[#141513]'}`}>
                        {formatRp(b.spent)} / {formatRp(b.amount)}
                      </span>
                    </div>
                    <div className="h-1.5 bg-[#ECEAE4] rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${over ? 'bg-[#F14E23]' : 'bg-[#141513]'}`}
                        style={{ width: pct + '%' }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <p className="text-sm text-[#9E9C93]">Belum ada anggaran</p>
          )}
        </div>

        <div className="fm-card p-5">
          <h3 className="text-sm font-semibold text-[#141513] mb-3">Hutang / Piutang Aktif</h3>
          {activeDebts.length > 0 ? (
            <div className="space-y-3">
              {activeDebts.slice(0, 4).map(d => {
                const pct = (d.paid / d.amount) * 100
                return (
                  <div key={d.id}>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-[#6B6961] font-medium">{d.name}</span>
                      <span className={`font-mono-num font-medium ${d.type === 'debt' ? 'text-[#F14E23]' : 'text-[#356000]'}`}>
                        {formatRp(d.amount - d.paid)}
                      </span>
                    </div>
                    <div className="h-1.5 bg-[#ECEAE4] rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${d.type === 'debt' ? 'bg-[#F14E23]' : 'bg-[#A7E344]'}`}
                        style={{ width: pct + '%' }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <p className="text-sm text-[#9E9C93]">Tidak ada hutang/piutang aktif</p>
          )}
        </div>

        <div className="fm-card p-5">
          <h3 className="text-sm font-semibold text-[#141513] mb-3">Target Keuangan</h3>
          {activeGoals.length > 0 ? (
            <div className="space-y-3">
              {activeGoals.map(g => {
                const pct = (g.current / g.target) * 100
                return (
                  <div key={g.id}>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-[#6B6961] font-medium">{g.name}</span>
                      <span className="font-mono-num font-medium text-[#141513]">{Math.round(pct)}%</span>
                    </div>
                    <div className="h-1.5 bg-[#ECEAE4] rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#3568E8]"
                        style={{ width: pct + '%' }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <p className="text-sm text-[#9E9C93]">Belum ada target</p>
          )}
        </div>
      </div>
    </div>
  )
}
