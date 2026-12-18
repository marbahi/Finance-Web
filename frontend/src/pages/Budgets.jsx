import { useState, useMemo } from 'react'
import { Plus, PencilSimple, Trash, X, CaretLeft, CaretRight } from '@phosphor-icons/react'
import { useDummy } from '../data/DummyContext'

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
const today = new Date()

function formatRp(n) {
  return 'Rp ' + n.toLocaleString('id-ID')
}

const categoryColors = {
  'Makanan': '#F14E23', 'Transportasi': '#E8A422', 'Belanja': '#db2777',
  'Hiburan': '#3568E8', 'Kesehatan': '#be123c', 'Tagihan': '#4f46e5',
  'Pendidikan': '#0d9488', 'Lain-lain': '#78716c', 'Gaji': '#356000',
  'Investasi': '#7c3aed', 'Freelance': '#0891b4',
}

export default function Budgets() {
  const { loading, budgets, transactions, categories, createBudget, updateBudget, deleteBudget } = useDummy()
  const [month, setMonth] = useState(today.getMonth())
  const [year, setYear] = useState(today.getFullYear())
  const [showModal, setShowModal] = useState(false)
  const [editId, setEditId] = useState(null)
  const [deleteId, setDeleteId] = useState(null)

  const [form, setForm] = useState({
    category: '', amount: '',
  })

  const filtered = budgets.filter(b => b.month === month && b.year === year)

  const spentByCategory = useMemo(() => {
    const map = {}
    const monthStr = `${year}-${String(month + 1).padStart(2, '0')}`
    transactions.forEach(t => {
      if (t.type !== 'expense') return
      if (!t.date.startsWith(monthStr)) return
      map[t.category] = (map[t.category] || 0) + t.amount
    })
    return map
  }, [transactions, month, year])

  const enriched = filtered.map(b => ({
    ...b,
    spent: spentByCategory[b.category] || 0,
  }))

  const expenseCategoryNames = useMemo(() => categories.filter(c => c.type === 'expense').map(c => c.name), [categories])
  const expenseCategories = expenseCategoryNames.length > 0 ? expenseCategoryNames : ['Makanan', 'Transportasi', 'Belanja', 'Hiburan', 'Kesehatan', 'Tagihan', 'Pendidikan', 'Lain-lain']

  const totalBudget = enriched.reduce((s, b) => s + b.amount, 0)
  const totalSpent = enriched.reduce((s, b) => s + b.spent, 0)

  function openAdd() {
    setEditId(null)
    setForm({ category: expenseCategories[0], amount: '' })
    setShowModal(true)
  }

  function openEdit(b) {
    setEditId(b.id)
    setForm({ category: b.category, amount: String(b.amount) })
    setShowModal(true)
  }

  async function save() {
    const data = {
      category: form.category,
      amount: parseInt(form.amount) || 0,
      month, year,
    }
    try {
      if (editId) {
        await updateBudget(editId, data)
      } else {
        if (budgets.some(b => b.category === data.category && b.month === month && b.year === year)) return
        await createBudget(data)
      }
      setShowModal(false)
    } catch (e) {
      alert('Gagal menyimpan: ' + e.message)
    }
  }

  async function confirmDelete() {
    try {
      await deleteBudget(deleteId)
      setDeleteId(null)
    } catch (e) {
      alert('Gagal menghapus: ' + e.message)
    }
  }

  function prevMonth() {
    if (month === 0) { setMonth(11); setYear(y => y - 1) }
    else setMonth(m => m - 1)
  }

  function nextMonth() {
    if (month === 11) { setMonth(0); setYear(y => y + 1) }
    else setMonth(m => m + 1)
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9E9C93]">Batas Pengeluaran</p>
          <h1 className="text-2xl md:text-[28px] font-bold text-[#141513] tracking-tight mt-0.5">Anggaran</h1>
          <p className="text-xs sm:text-sm text-[#6B6961] mt-0.5">Kelola batas pengeluaran per kategori</p>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1 bg-white border border-[#E6E4DD] rounded-full px-2 py-1">
            <button onClick={prevMonth} className="p-1.5 rounded-full text-[#6B6961] hover:text-[#141513] hover:bg-[#ECEAE4] transition-colors">
              <CaretLeft size={14} />
            </button>
            <span className="text-xs sm:text-sm font-semibold text-[#141513] min-w-[96px] text-center">
              {months[month]} {year}
            </span>
            <button onClick={nextMonth} className="p-1.5 rounded-full text-[#6B6961] hover:text-[#141513] hover:bg-[#ECEAE4] transition-colors">
              <CaretRight size={14} />
            </button>
          </div>
          <button
            onClick={openAdd}
            className="hidden md:flex items-center gap-2 text-xs font-semibold px-4 py-2.5 rounded-full fm-cta-vermilion transition-all"
          >
            <Plus size={15} weight="bold" />
            Tambah Anggaran
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="fm-hero p-5">
          <div className="text-[11px] text-[#9E9C93] font-semibold uppercase tracking-wider">Anggaran</div>
          <div className="font-mono-num text-2xl font-medium text-white mt-1.5">{formatRp(totalBudget)}</div>
        </div>
        <div className="fm-card p-5">
          <div className="text-[11px] text-[#6B6961] font-semibold uppercase tracking-wider">Terpakai</div>
          <div className="font-mono-num text-2xl font-medium text-[#141513] mt-1.5">{formatRp(totalSpent)}</div>
        </div>
        <div className="fm-card p-5">
          <div className="text-[11px] text-[#6B6961] font-semibold uppercase tracking-wider">Sisa</div>
          <div className={`font-mono-num text-2xl font-medium mt-1.5 ${totalBudget - totalSpent >= 0 ? 'text-[#356000]' : 'text-[#F14E23]'}`}>
            {formatRp(totalBudget - totalSpent)}
          </div>
        </div>
      </div>

      {/* Budget List */}
      <div className="space-y-3">
        {enriched.map((b) => {
          const pct = Math.min((b.spent / b.amount) * 100, 100)
          const color = categoryColors[b.category] || '#78716c'
          const overBudget = b.spent > b.amount
          return (
            <div key={b.id} className={`fm-card p-5 ${overBudget ? 'border-[#F14E23]/50' : ''}`}>
              <div className="flex items-center justify-between mb-3 gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: color }} />
                  <div className="min-w-0">
                    <span className="text-sm font-semibold text-[#141513]">{b.category}</span>
                    <span className="text-xs text-[#9E9C93] ml-2">Anggaran {formatRp(b.amount)}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-right">
                    <div className="font-mono-num text-sm font-medium text-[#141513]">{formatRp(b.spent)}</div>
                    <div className={`text-xs ${overBudget ? 'text-[#F14E23] font-medium' : 'text-[#9E9C93]'}`}>
                      {overBudget ? `${formatRp(b.spent - b.amount)} kelebihan` : `Sisa ${formatRp(b.amount - b.spent)}`}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 ml-1">
                    <button onClick={() => openEdit(b)} className="p-2 rounded-lg text-[#9E9C93] hover:text-[#141513] hover:bg-[#ECEAE4] transition-colors">
                      <PencilSimple size={14} />
                    </button>
                    <button onClick={() => setDeleteId(b.id)} className="p-2 rounded-lg text-[#9E9C93] hover:text-[#F14E23] hover:bg-[#FDECE7] transition-colors">
                      <Trash size={14} />
                    </button>
                  </div>
                </div>
              </div>
              <div className="h-2 bg-[#ECEAE4] rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${overBudget ? 'bg-[#F14E23]' : 'bg-[#A7E344]'}`}
                  style={{ width: pct + '%' }}
                />
              </div>
            </div>
          )
        })}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12">
          <p className="text-sm text-[#9E9C93]">Belum ada anggaran untuk bulan ini</p>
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
          <div className="bg-[#F4F3EF] rounded-t-3xl sm:rounded-2xl border border-[#E6E4DD] w-full max-w-md sm:mx-4 p-6 shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-[#141513]">{editId ? 'Edit Anggaran' : 'Tambah Anggaran'}</h2>
              <button onClick={() => setShowModal(false)} className="w-8 h-8 rounded-full bg-white border border-[#E6E4DD] flex items-center justify-center text-[#6B6961] hover:text-[#141513]">
                <X size={16} />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Kategori</label>
                <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/20">
                  {expenseCategories.map(c => (
                    <option key={c} value={c} disabled={budgets.some(b => b.category === c && b.month === month && b.year === year && b.id !== editId)}>
                      {c} {budgets.some(b => b.category === c && b.month === month && b.year === year && b.id !== editId) ? '(sudah ada)' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Jumlah Anggaran</label>
                <input type="number" placeholder="0" value={form.amount}
                  onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm font-mono-num bg-white border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/20" />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setShowModal(false)} className="px-4 py-2.5 text-sm font-medium text-[#6B6961] bg-white border border-[#E6E4DD] rounded-full hover:bg-[#ECEAE4] transition-colors">Batal</button>
              <button onClick={save} className="px-5 py-2.5 text-sm font-semibold rounded-full fm-cta-vermilion transition-all">Simpan</button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141513]/45 backdrop-blur-[2px]" onClick={() => setDeleteId(null)}>
          <div className="bg-[#F4F3EF] rounded-2xl border border-[#E6E4DD] w-full max-w-sm mx-4 p-6 shadow-2xl" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-[#141513] mb-2">Hapus Anggaran?</h3>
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
