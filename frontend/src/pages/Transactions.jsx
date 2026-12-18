import { useState, useMemo, useEffect } from 'react'
import { Plus, Funnel, PencilSimple, Trash, X, CaretUp, CaretDown, MagnifyingGlass, TrendUp, TrendDown, ArrowsLeftRight } from '@phosphor-icons/react'
import { useDummy } from '../data/DummyContext'
import { Pagination } from '../components/ui/pagination'

const today = new Date()
const todayStr = today.toISOString().slice(0, 10)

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
  return 'Rp ' + n.toLocaleString('id-ID')
}

function formatDate(d) {
  const date = new Date(d)
  return date.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
}

export default function Transactions() {
  const { loading, transactions, categories, wallets, createTransaction, updateTransaction, deleteTransaction } = useDummy()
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
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 767px)').matches : false
  )
  const [showModal, setShowModal] = useState(false)
  const [editId, setEditId] = useState(null)
  const [deleteId, setDeleteId] = useState(null)
  const [showFilters, setShowFilters] = useState(false)
  const [saving, setSaving] = useState(false)

  const allCategories = useMemo(() => categories.map(c => c.name), [categories])
  const walletNames = useMemo(() => wallets.map(w => w.name), [wallets])
  const firstExpenseCat = useMemo(() => categories.find(c => c.type === 'expense')?.name || allCategories[0] || '', [categories, allCategories])
  const firstWallet = walletNames[0] || ''
  const secondWallet = walletNames[1] || walletNames[0] || ''

  const [form, setForm] = useState({
    date: todayStr, type: 'expense', note: '', memo: '', category: firstExpenseCat,
    subcategory: '', amount: '', wallet: firstWallet, transferWallet: secondWallet,
  })

  const subcategoryList = useMemo(() => {
    if (!form.category) return []
    const cat = categories.find(c => c.name === form.category && c.type === form.type)
    return cat?.subcategories || []
  }, [categories, form.category, form.type])

  const categoryOptions = useMemo(
    () => categories.filter(c => c.type === form.type).map(c => c.name),
    [categories, form.type]
  )

  useEffect(() => {
    if (firstExpenseCat && firstWallet) {
      setForm(f => ({
        ...f,
        category: f.category === '' ? firstExpenseCat : f.category,
        wallet: f.wallet === '' ? firstWallet : f.wallet,
        transferWallet: f.transferWallet === '' ? secondWallet : f.transferWallet,
      }))
    }
  }, [firstExpenseCat, firstWallet, secondWallet])

  useEffect(() => {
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
    let result = [...transactions]

    if (search) {
      const q = search.toLowerCase()
      result = result.filter(t => t.note.toLowerCase().includes(q) || t.category.toLowerCase().includes(q))
    }
    if (filterType !== 'all') result = result.filter(t => t.type === filterType)
    if (filterCategory !== 'all') result = result.filter(t => t.category === filterCategory)
    if (filterWallet !== 'all') result = result.filter(t => t.wallet === filterWallet || t.transferWallet === filterWallet)

    if (period === 'today') {
      result = result.filter(t => t.date === todayStr)
    } else if (period === 'month') {
      const { start, end } = getMonthRange(today)
      result = result.filter(t => t.date >= start && t.date <= end)
    } else if (period === 'year') {
      const { start, end } = getYearRange(today)
      result = result.filter(t => t.date >= start && t.date <= end)
    } else if (period === 'custom' && customStart && customEnd) {
      result = result.filter(t => t.date >= customStart && t.date <= customEnd)
    }

    result.sort((a, b) => {
      let cmp
      if (sortField === 'date') cmp = a.date.localeCompare(b.date)
      else if (sortField === 'amount') cmp = a.amount - b.amount
      else if (sortField === 'note') cmp = a.note.localeCompare(b.note)
      else if (sortField === 'category') cmp = a.category.localeCompare(b.category)
      else cmp = 0
      return sortDir === 'asc' ? cmp : -cmp
    })

    return result
  }, [transactions, search, filterType, filterCategory, filterWallet, period, customStart, customEnd, sortField, sortDir])

  const totalPages = Math.ceil(filtered.length / perPage)
  const paged = filtered.slice((page - 1) * perPage, page * perPage)

  function toggleSort(field) {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortField(field); setSortDir('asc') }
  }

  function onTypeChange(newType) {
    if (newType === 'transfer') {
      setForm(f => ({
        ...f,
        type: newType,
        category: '',
        subcategory: '',
      }))
      return
    }
    const validCats = categories.filter(c => c.type === newType)
    const validNames = validCats.map(c => c.name)
    const nextCat = validNames.includes(form.category) ? form.category : (validNames[0] || '')
    const catObj = validCats.find(c => c.name === nextCat)
    const validSubs = catObj?.subcategories || []
    setForm(f => ({
      ...f,
      type: newType,
      category: nextCat,
      subcategory: validSubs.includes(f.subcategory) ? f.subcategory : '',
    }))
  }

  function openAdd() {
    setEditId(null)
    const validCats = categories.filter(c => c.type === 'expense')
    const firstCat = validCats[0]?.name || firstExpenseCat || ''
    setForm({
      date: todayStr, type: 'expense', note: '', memo: '',
      category: firstCat,
      subcategory: '', amount: '',
      wallet: firstWallet || '',
      transferWallet: secondWallet || '',
    })
    setShowModal(true)
  }

  function openEdit(t) {
    setEditId(t.id)
    setForm({
      date: t.date, type: t.type, note: t.note, memo: t.memo || '',
      category: t.category, subcategory: t.subcategory || '',
      amount: String(t.amount), wallet: t.wallet,
      transferWallet: t.transferWallet || '',
    })
    setShowModal(true)
  }

  async function save() {
    if (saving) return
    const amountNum = parseInt(form.amount) || 0
    if (!form.wallet || !walletNames.includes(form.wallet)) {
      alert('Pilih dompet yang valid terlebih dahulu.')
      return
    }
    if (form.type !== 'transfer' && !form.category) {
      alert('Pilih kategori terlebih dahulu.')
      return
    }
    if (!amountNum || amountNum <= 0) {
      alert('Jumlah harus lebih dari 0.')
      return
    }
    const data = {
      date: form.date, type: form.type, note: form.note, memo: form.memo,
      category: form.type === 'transfer' ? '' : form.category,
      subcategory: form.type === 'transfer' ? '' : form.subcategory,
      amount: amountNum, wallet: form.wallet,
      transferWallet: form.type === 'transfer' ? form.transferWallet : '',
    }
    if (form.type === 'transfer') {
      if (!data.transferWallet) {
        alert('Pilih dompet tujuan transfer terlebih dahulu.')
        return
      }
      if (data.transferWallet === data.wallet) {
        alert('Dompet tujuan harus berbeda dari dompet asal.')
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
    } catch (e) {
      alert('Gagal menyimpan: ' + e.message)
    } finally {
      setSaving(false)
    }
  }

  async function confirmDelete() {
    try {
      await deleteTransaction(deleteId)
      setDeleteId(null)
    } catch (e) {
      alert('Gagal menghapus: ' + e.message)
    }
  }

  const SortIcon = ({ field }) => {
    if (sortField !== field) return null
    return sortDir === 'asc' ? <CaretUp size={12} className="inline ml-0.5" /> : <CaretDown size={12} className="inline ml-0.5" />
  }

  if (loading) {
    return (
      <div className="p-5 md:p-8 font-sans flex items-center justify-center min-h-[60vh]">
        <div className="text-sm text-[#9E9C93]">Memuat data...</div>
      </div>
    )
  }

  return (
    <div className="p-4 sm:p-6 md:p-8 font-sans space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9E9C93]">Buku Kas</p>
          <h1 className="text-2xl md:text-[28px] font-bold text-[#141513] tracking-tight mt-0.5">Transaksi</h1>
          <p className="text-xs sm:text-sm text-[#6B6961] mt-0.5">{transactions.length} total transaksi</p>
        </div>
        <button
          onClick={openAdd}
          className="hidden md:flex items-center gap-2 text-xs font-semibold px-4 py-2.5 rounded-full fm-cta-vermilion transition-all"
        >
          <Plus size={15} weight="bold" />
          Tambah Transaksi
        </button>
      </div>

      {/* Filter Bar */}
      <div className="space-y-3">
        <div className="space-y-2 sm:space-y-0 sm:flex sm:items-center sm:gap-2.5 sm:flex-wrap">
          <div className="relative w-full sm:flex-1 sm:min-w-[220px]">
            <MagnifyingGlass size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9E9C93]" />
            <input
              type="text"
              placeholder="Cari..."
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1) }}
              className="w-full pl-9 pr-4 py-2 text-sm bg-white border border-[#E6E4DD] rounded-full focus:outline-none focus:ring-2 focus:ring-[#141513]/15"
            />
          </div>
          <div className="grid grid-cols-2 gap-2 sm:contents">
            <select
              value={filterType}
              onChange={e => { setFilterType(e.target.value); setPage(1) }}
              className="w-full min-w-0 truncate px-3.5 py-2 text-sm bg-white border border-[#E6E4DD] rounded-full focus:outline-none focus:ring-2 focus:ring-[#141513]/15"
            >
              <option value="all">Semua Tipe</option>
              <option value="expense">Pengeluaran</option>
              <option value="income">Pemasukan</option>
              <option value="transfer">Transfer</option>
            </select>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center justify-center gap-2 px-4 py-2 text-sm rounded-full border transition-colors ${
                showFilters ? 'border-[#141513] bg-[#141513] text-white' : 'border-[#E6E4DD] bg-white text-[#6B6961] hover:text-[#141513]'
              }`}
            >
              <Funnel size={14} />
              Filter
            </button>
          </div>
        </div>

        {showFilters && (
          <div className="grid grid-cols-2 gap-2">
            <select
              value={filterCategory}
              onChange={e => { setFilterCategory(e.target.value); setPage(1) }}
              className="w-full min-w-0 truncate px-3.5 py-2 text-sm bg-white border border-[#E6E4DD] rounded-full focus:outline-none focus:ring-2 focus:ring-[#141513]/15"
            >
              <option value="all">Semua Kategori</option>
              {allCategories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <select
              value={filterWallet}
              onChange={e => { setFilterWallet(e.target.value); setPage(1) }}
              className="w-full min-w-0 truncate px-3.5 py-2 text-sm bg-white border border-[#E6E4DD] rounded-full focus:outline-none focus:ring-2 focus:ring-[#141513]/15"
            >
              <option value="all">Semua Dompet</option>
              {walletNames.map(w => <option key={w} value={w}>{w}</option>)}
            </select>
          </div>
        )}

        {/* Period Buttons */}
        <div className="flex gap-1 bg-white border border-[#E6E4DD] rounded-full p-1 w-full overflow-x-auto max-w-full">
          {[
            { key: 'all', label: 'Semua' },
            { key: 'today', label: 'Hari Ini' },
            { key: 'month', label: 'Bulan Ini' },
            { key: 'year', label: 'Tahun Ini' },
            { key: 'custom', label: 'Kustom' },
          ].map(p => (
            <button
              key={p.key}
              onClick={() => { setPeriod(p.key); setPage(1) }}
              className={`flex-1 min-w-0 whitespace-nowrap px-2.5 py-1.5 text-xs font-semibold rounded-full transition-colors text-center ${
                period === p.key ? 'bg-[#141513] text-white' : 'text-[#6B6961] hover:text-[#141513]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        {period === 'custom' && (
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-2">
            <input type="date" value={customStart} onChange={e => { setCustomStart(e.target.value); setPage(1) }}
              className="w-full min-w-0 px-3 py-2 text-sm bg-white border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/15" />
            <span className="text-sm text-[#9E9C93] text-center shrink-0 hidden sm:inline">–</span>
            <input type="date" value={customEnd} onChange={e => { setCustomEnd(e.target.value); setPage(1) }}
              className="w-full min-w-0 px-3 py-2 text-sm bg-white border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/15" />
          </div>
        )}
      </div>

      {/* Mobile card list */}
      {isMobile ? (
        <div className="space-y-2.5">
          {paged.map(t => (
            <div key={t.id} className="fm-card p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    t.type === 'income' ? 'bg-[#EEF8D8]' :
                    t.type === 'expense' ? 'bg-[#FDECE7]' :
                    'bg-[#EAF0FD]'
                  }`}>
                    {t.type === 'income' ? <TrendUp size={15} className="text-[#356000]" /> :
                     t.type === 'expense' ? <TrendDown size={15} className="text-[#F14E23]" /> :
                     <ArrowsLeftRight size={15} className="text-[#3568E8]" />}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#141513] truncate">{t.note}</p>
                    <p className="text-xs text-[#9E9C93] truncate">
                      {t.category || (t.type === 'transfer' ? 'Transfer' : '')}{t.subcategory ? ` — ${t.subcategory}` : ''}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className={`font-mono-num text-sm font-medium ${
                    t.type === 'income' ? 'text-[#356000]' :
                    t.type === 'expense' ? 'text-[#F14E23]' :
                    'text-[#3568E8]'
                  }`}>
                    {t.type === 'income' ? '+' : t.type === 'expense' ? '-' : ''}{formatRp(t.amount)}
                  </p>
                  <p className="text-[11px] text-[#9E9C93] mt-0.5">{formatDate(t.date)}</p>
                </div>
              </div>
              <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-[#ECEAE4] gap-2">
                <p className="text-xs text-[#6B6961] truncate min-w-0">{t.wallet}{t.transferWallet ? ` → ${t.transferWallet}` : ''}</p>
                <div className="flex gap-1 shrink-0">
                  <button onClick={() => openEdit(t)} className="p-2 rounded-lg text-[#9E9C93] hover:text-[#141513] hover:bg-[#ECEAE4] transition-colors">
                    <PencilSimple size={14} />
                  </button>
                  <button onClick={() => setDeleteId(t.id)} className="p-2 rounded-lg text-[#9E9C93] hover:text-[#F14E23] hover:bg-[#FDECE7] transition-colors">
                    <Trash size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
          {paged.length === 0 && (
            <p className="text-sm text-[#9E9C93] text-center py-8">Tidak ada transaksi</p>
          )}
        </div>
      ) : (
        /* Desktop table */
        <div className="fm-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[640px]">
              <thead>
                <tr className="border-b border-[#E6E4DD] bg-[#F4F3EF]/60">
                  <th onClick={() => toggleSort('date')} className="text-left px-4 py-3 text-[11px] font-semibold text-[#9E9C93] uppercase tracking-wider cursor-pointer hover:text-[#141513]">
                    Tanggal <SortIcon field="date" />
                  </th>
                  <th onClick={() => toggleSort('note')} className="text-left px-4 py-3 text-[11px] font-semibold text-[#9E9C93] uppercase tracking-wider cursor-pointer hover:text-[#141513]">
                    Catatan <SortIcon field="note" />
                  </th>
                  <th onClick={() => toggleSort('category')} className="text-left px-4 py-3 text-[11px] font-semibold text-[#9E9C93] uppercase tracking-wider cursor-pointer hover:text-[#141513]">
                    Kategori <SortIcon field="category" />
                  </th>
                  <th className="text-left px-4 py-3 text-[11px] font-semibold text-[#9E9C93] uppercase tracking-wider">Dompet</th>
                  <th onClick={() => toggleSort('amount')} className="text-right px-4 py-3 text-[11px] font-semibold text-[#9E9C93] uppercase tracking-wider cursor-pointer hover:text-[#141513]">
                    Jumlah <SortIcon field="amount" />
                  </th>
                  <th className="text-right px-4 py-3 text-[11px] font-semibold text-[#9E9C93] uppercase tracking-wider">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEAE4]">
                {paged.map(t => (
                  <tr key={t.id} className="hover:bg-[#F4F3EF]/40 transition-colors">
                    <td className="px-4 py-3 text-xs text-[#6B6961]">{formatDate(t.date)}</td>
                    <td className="px-4 py-3">
                      <div className="text-sm font-medium text-[#141513]">{t.note}</div>
                      {t.memo && <div className="text-xs text-[#9E9C93]">{t.memo}</div>}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#6B6961]">{t.category || (t.type === 'transfer' ? 'Transfer' : '')}{t.subcategory ? ` — ${t.subcategory}` : ''}</td>
                    <td className="px-4 py-3 text-xs">
                      <span className="text-[#6B6961]">{t.wallet}</span>
                      {t.transferWallet && <span className="text-[#9E9C93]"> → {t.transferWallet}</span>}
                    </td>
                    <td className={`px-4 py-3 font-mono-num text-sm font-medium text-right ${
                      t.type === 'income' ? 'text-[#356000]' : t.type === 'expense' ? 'text-[#F14E23]' : 'text-[#3568E8]'
                    }`}>
                      {t.type === 'income' ? '+' : t.type === 'expense' ? '-' : ''}{formatRp(t.amount)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => openEdit(t)} className="p-2 rounded-lg text-[#9E9C93] hover:text-[#141513] hover:bg-[#ECEAE4] transition-colors">
                        <PencilSimple size={14} />
                      </button>
                      <button onClick={() => setDeleteId(t.id)} className="p-2 rounded-lg text-[#9E9C93] hover:text-[#F14E23] hover:bg-[#FDECE7] transition-colors">
                        <Trash size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {paged.length === 0 && <p className="text-sm text-[#9E9C93] text-center py-8">Tidak ada transaksi</p>}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center overflow-x-auto py-1">
          <Pagination
            count={totalPages}
            page={page}
            onPageChange={(p) => setPage(p)}
            label="Paginasi transaksi"
          />
        </div>
      )}

      {/* Mobile FAB */}
      <button
        onClick={openAdd}
        className="md:hidden fixed bottom-20 right-4 z-30 w-13 h-13 rounded-full fm-cta-vermilion flex items-center justify-center transition-all"
      >
        <Plus size={22} weight="bold" />
      </button>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#141513]/45 backdrop-blur-[2px]" onClick={() => setShowModal(false)}>
          <div className="bg-[#F4F3EF] rounded-t-3xl sm:rounded-2xl border border-[#E6E4DD] w-full max-w-lg sm:mx-4 p-6 max-h-[90vh] overflow-y-auto shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-[#141513]">{editId ? 'Edit Transaksi' : 'Tambah Transaksi'}</h2>
              <button onClick={() => setShowModal(false)} className="w-8 h-8 rounded-full bg-white border border-[#E6E4DD] flex items-center justify-center text-[#6B6961] hover:text-[#141513]">
                <X size={16} />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Tanggal</label>
                <input type="date" value={form.date}
                  onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/20" />
              </div>
              <div>
                <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Tipe</label>
                <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                  {[
                    { key: 'expense', short: 'Keluar', label: 'Pengeluaran' },
                    { key: 'income', short: 'Masuk', label: 'Pemasukan' },
                    { key: 'transfer', short: 'Transfer', label: 'Transfer' },
                  ].map(t => (
                    <button key={t.key} onClick={() => onTypeChange(t.key)}
                      className={`min-w-0 px-2 sm:px-3 py-2 text-[13px] sm:text-sm rounded-xl border transition-colors truncate ${
                        form.type === t.key ? 'border-[#141513] bg-[#141513] text-white font-semibold'
                          : 'border-[#E6E4DD] bg-white text-[#6B6961] hover:border-[#D0CEC6]'
                      }`}>
                      <span className="sm:hidden">{t.short}</span>
                      <span className="hidden sm:inline">{t.label}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Catatan</label>
                <input type="text" placeholder="Contoh: Makan Siang" value={form.note}
                  onChange={e => setForm(f => ({ ...f, note: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/20" />
              </div>
              <div>
                <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Memo <span className="text-[#9E9C93] font-normal">(opsional)</span></label>
                <input type="text" placeholder="Catatan tambahan" value={form.memo}
                  onChange={e => setForm(f => ({ ...f, memo: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/20" />
              </div>
              {form.type !== 'transfer' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Kategori</label>
                  <select value={form.category} onChange={e => {
                    const newCat = e.target.value
                    const catObj = categories.find(c => c.name === newCat && c.type === form.type)
                    const validSubs = catObj?.subcategories || []
                    setForm(f => ({
                      ...f,
                      category: newCat,
                      subcategory: validSubs.includes(f.subcategory) ? f.subcategory : '',
                    }))
                  }}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/20">
                    {categoryOptions.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Subkategori</label>
                  <select value={form.subcategory} onChange={e => setForm(f => ({ ...f, subcategory: e.target.value }))}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/20">
                    <option value="">Tidak ada</option>
                    {subcategoryList.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              )}
              <div>
                <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Jumlah</label>
                <input type="number" placeholder="0" value={form.amount}
                  onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm font-mono-num bg-white border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/20" />
              </div>
              <div>
                <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Dompet</label>
                <select value={form.wallet} onChange={e => setForm(f => ({ ...f, wallet: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/20">
                  {walletNames.map(w => <option key={w} value={w}>{w}</option>)}
                </select>
              </div>
              {form.type === 'transfer' && (
                <div>
                  <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Dompet Tujuan</label>
                  <select value={form.transferWallet} onChange={e => setForm(f => ({ ...f, transferWallet: e.target.value }))}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/20">
                    {form.transferWallet === '' && <option value="">— Pilih Dompet Tujuan —</option>}
                    {walletNames.filter(w => w !== form.wallet).map(w => <option key={w} value={w}>{w}</option>)}
                  </select>
                </div>
              )}
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setShowModal(false)} disabled={saving} className="px-4 py-2.5 text-sm font-medium text-[#6B6961] bg-white border border-[#E6E4DD] rounded-full hover:bg-[#ECEAE4] transition-colors disabled:opacity-50">Batal</button>
              <button onClick={save} disabled={saving} className="px-5 py-2.5 text-sm font-semibold rounded-full fm-cta-vermilion transition-all disabled:opacity-50">{saving ? 'Menyimpan...' : 'Simpan'}</button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141513]/45 backdrop-blur-[2px]" onClick={() => setDeleteId(null)}>
          <div className="bg-[#F4F3EF] rounded-2xl border border-[#E6E4DD] w-full max-w-sm mx-4 p-6 shadow-2xl" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-[#141513] mb-2">Hapus Transaksi?</h3>
            <p className="text-sm text-[#6B6961]">Data yang sudah dihapus tidak dapat dikembalikan.</p>
            <div className="flex justify-end gap-3 mt-5">
              <button onClick={() => setDeleteId(null)} className="px-4 py-2 text-sm font-medium text-[#6B6961] bg-white border border-[#E6E4DD] rounded-full hover:bg-[#ECEAE4] transition-colors">Batal</button>
              <button onClick={confirmDelete} className="px-4 py-2 text-sm font-semibold rounded-full fm-cta-vermilion transition-all">Hapus</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
