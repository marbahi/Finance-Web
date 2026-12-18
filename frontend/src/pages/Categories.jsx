import { useState } from 'react'
import { Plus, PencilSimple, Trash, X, CaretDown, CaretRight, MagnifyingGlass } from '@phosphor-icons/react'
import { useDummy } from '../data/DummyContext'

export default function Categories() {
  const { loading, categories, createCategory, updateCategory, deleteCategory } = useDummy()
  const [showModal, setShowModal] = useState(false)
  const [editId, setEditId] = useState(null)
  const [deleteId, setDeleteId] = useState(null)
  const [search, setSearch] = useState('')
  const [filterType, setFilterType] = useState('all')
  const [expanded, setExpanded] = useState({})

  const [form, setForm] = useState({
    name: '', type: 'expense', color: '#3568E8', subcategories: '',
  })

  const filtered = categories.filter(c => {
    if (filterType !== 'all' && c.type !== filterType) return false
    if (search && !c.name.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  const incomeCount = categories.filter(c => c.type === 'income').length
  const expenseCount = categories.filter(c => c.type === 'expense').length

  function openAdd() {
    setEditId(null)
    setForm({ name: '', type: 'expense', color: '#3568E8', subcategories: '' })
    setShowModal(true)
  }

  function openEdit(c) {
    setEditId(c.id)
    setForm({
      name: c.name, type: c.type, color: c.color,
      subcategories: (c.subcategories || []).join(', '),
    })
    setShowModal(true)
  }

  async function save() {
    const data = {
      name: form.name,
      type: form.type,
      color: form.color,
      subcategories: form.subcategories.split(',').map(s => s.trim()).filter(Boolean),
    }
    try {
      if (editId) {
        await updateCategory(editId, data)
      } else {
        await createCategory(data)
      }
      setShowModal(false)
    } catch (e) {
      alert('Gagal menyimpan: ' + e.message)
    }
  }

  async function confirmDelete() {
    try {
      await deleteCategory(deleteId)
      setDeleteId(null)
    } catch (e) {
      alert('Gagal menghapus: ' + e.message)
    }
  }

  function toggleExpand(id) {
    setExpanded(prev => ({ ...prev, [id]: !prev[id] }))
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
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9E9C93]">Klasifikasi Transaksi</p>
          <h1 className="text-2xl md:text-[28px] font-bold text-[#141513] tracking-tight mt-0.5">Kategori</h1>
          <p className="text-xs sm:text-sm text-[#6B6961] mt-0.5">{incomeCount} pemasukan · {expenseCount} pengeluaran</p>
        </div>
        <button
          onClick={openAdd}
          className="hidden md:flex items-center gap-2 text-xs font-semibold px-4 py-2.5 rounded-full fm-cta-vermilion transition-all"
        >
          <Plus size={15} weight="bold" />
          Tambah Kategori
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative max-w-xs w-full">
          <MagnifyingGlass size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9E9C93]" />
          <input
            type="text"
            placeholder="Cari kategori..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm bg-white border border-[#E6E4DD] rounded-full focus:outline-none focus:ring-2 focus:ring-[#141513]/15"
          />
        </div>
        <div className="flex gap-1 bg-white border border-[#E6E4DD] rounded-full p-1 w-fit">
          {[
            { key: 'all', label: 'Semua' },
            { key: 'income', label: 'Pemasukan' },
            { key: 'expense', label: 'Pengeluaran' },
          ].map(f => (
            <button
              key={f.key}
              onClick={() => setFilterType(f.key)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-full transition-colors ${
                filterType === f.key ? 'bg-[#141513] text-white' : 'text-[#6B6961] hover:text-[#141513]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Category List */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((c) => {
          const isExpense = c.type === 'expense'
          return (
            <div key={c.id} className="fm-card overflow-hidden">
              {/* Header */}
              <div className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: c.color + '18' }}>
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: c.color }} />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-[#141513]">{c.name}</div>
                    <div className={`text-[11px] font-semibold mt-0.5 ${
                      isExpense ? 'text-[#F14E23]' : 'text-[#356000]'
                    }`}>
                      {isExpense ? 'Pengeluaran' : 'Pemasukan'}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => toggleExpand(c.id)}
                    className="p-2 rounded-lg text-[#9E9C93] hover:text-[#141513] hover:bg-[#ECEAE4] transition-colors"
                  >
                    {expanded[c.id] ? <CaretDown size={14} /> : <CaretRight size={14} />}
                  </button>
                  <button
                    onClick={e => { e.stopPropagation(); openEdit(c) }}
                    className="p-2 rounded-lg text-[#9E9C93] hover:text-[#141513] hover:bg-[#ECEAE4] transition-colors"
                  >
                    <PencilSimple size={14} />
                  </button>
                  <button
                    onClick={e => { e.stopPropagation(); setDeleteId(c.id) }}
                    className="p-2 rounded-lg text-[#9E9C93] hover:text-[#F14E23] hover:bg-[#FDECE7] transition-colors"
                  >
                    <Trash size={14} />
                  </button>
                </div>
              </div>

              {/* Subcategories */}
              {expanded[c.id] && c.subcategories.length > 0 && (
                <div className="px-4 pb-4 border-t border-[#ECEAE4] pt-3">
                  <div className="text-[10px] text-[#9E9C93] mb-2 font-semibold uppercase tracking-wider">Subkategori</div>
                  <div className="flex flex-wrap gap-1.5">
                    {c.subcategories.map((s, i) => (
                      <span key={i} className="text-xs px-2.5 py-1 bg-[#F4F3EF] border border-[#E6E4DD] text-[#6B6961] rounded-full">{s}</span>
                    ))}
                  </div>
                </div>
              )}

              {expanded[c.id] && c.subcategories.length === 0 && (
                <div className="px-4 pb-4 border-t border-[#ECEAE4] pt-3">
                  <p className="text-xs text-[#9E9C93]">Tidak ada subkategori</p>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12">
          <p className="text-sm text-[#9E9C93]">Tidak ada kategori ditemukan</p>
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
              <h2 className="text-lg font-bold text-[#141513]">{editId ? 'Edit Kategori' : 'Tambah Kategori'}</h2>
              <button onClick={() => setShowModal(false)} className="w-8 h-8 rounded-full bg-white border border-[#E6E4DD] flex items-center justify-center text-[#6B6961] hover:text-[#141513]">
                <X size={16} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Nama Kategori</label>
                <input type="text" placeholder="Contoh: Makanan, Gaji" value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/20" />
              </div>

              <div>
                <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Tipe</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { key: 'income', label: 'Pemasukan' },
                    { key: 'expense', label: 'Pengeluaran' },
                  ].map(t => (
                    <button
                      key={t.key}
                      onClick={() => setForm(f => ({ ...f, type: t.key }))}
                      className={`px-3 py-2.5 text-sm rounded-xl border transition-colors ${
                        form.type === t.key
                          ? 'border-[#141513] bg-[#141513] text-white font-semibold'
                          : 'border-[#E6E4DD] bg-white text-[#6B6961] hover:border-[#D0CEC6]'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Warna</label>
                <div className="flex gap-2 flex-wrap">
                  {['#356000', '#0891b2', '#7c3aed', '#E8A422', '#F14E23', '#ea580c', '#db2777', '#3568E8', '#be123c', '#4f46e5', '#0d9488', '#78716c'].map(c => (
                    <button
                      key={c}
                      onClick={() => setForm(f => ({ ...f, color: c }))}
                      className={`w-8 h-8 rounded-full transition-all ${form.color === c ? 'ring-2 ring-offset-2 ring-[#141513]' : ''}`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">
                  Subkategori <span className="text-[#9E9C93] font-normal">(pisahkan dengan koma)</span>
                </label>
                <input type="text" placeholder="Makan Siang, Makan Malam, Cemilan" value={form.subcategories}
                  onChange={e => setForm(f => ({ ...f, subcategories: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/20" />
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
            <h3 className="text-lg font-bold text-[#141513] mb-2">Hapus Kategori?</h3>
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
