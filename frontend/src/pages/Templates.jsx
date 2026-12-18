import { useState, useMemo } from 'react'
import { Plus, PencilSimple, Trash, X, Copy, FileText, MagnifyingGlass } from '@phosphor-icons/react'
import { useDummy } from '../data/DummyContext'

function formatRp(n) {
  return 'Rp ' + n.toLocaleString('id-ID')
}

export default function Templates() {
  const { loading, templates, categories, wallets, createTemplate, updateTemplate, deleteTemplate, createTransaction } = useDummy()
  const [showModal, setShowModal] = useState(false)
  const [editId, setEditId] = useState(null)
  const [deleteId, setDeleteId] = useState(null)
  const [search, setSearch] = useState('')
  const [usingId, setUsingId] = useState(null)

  const [form, setForm] = useState({
    name: '', type: 'expense', amount: '', category: '',
    subcategory: '', wallet: '', memo: '',
  })

  const categoryList = useMemo(() => categories.filter(c => c.type === form.type).map(c => c.name), [categories, form.type])
  const subcategoryList = useMemo(() => {
    if (!form.category) return []
    const cat = categories.find(c => c.name === form.category && c.type === form.type)
    return cat?.subcategories || []
  }, [categories, form.category, form.type])
  const walletList = useMemo(() => wallets.map(w => w.name), [wallets])

  const filtered = templates.filter(t =>
    !search || t.name.toLowerCase().includes(search.toLowerCase()) || (t.category || '').toLowerCase().includes(search.toLowerCase())
  )

  function openAdd() {
    setEditId(null)
    setForm({ name: '', type: 'expense', amount: '', category: categoryList[0] || '', subcategory: '', wallet: walletList[0] || '', memo: '' })
    setShowModal(true)
  }

  function openEdit(t) {
    setEditId(t.id)
    setForm({
      name: t.name, type: t.type, amount: String(t.amount), category: t.category,
      subcategory: t.subcategory || '', wallet: t.wallet, memo: t.memo || '',
    })
    setShowModal(true)
  }

  async function save() {
    const data = {
      name: form.name, type: form.type, amount: parseInt(form.amount) || 0,
      category: form.category, subcategory: form.subcategory,
      wallet: form.wallet, memo: form.memo,
    }
    try {
      if (editId) {
        await updateTemplate(editId, data)
      } else {
        await createTemplate(data)
      }
      setShowModal(false)
    } catch (e) {
      alert('Gagal menyimpan: ' + e.message)
    }
  }

  async function confirmDelete() {
    try {
      await deleteTemplate(deleteId)
      setDeleteId(null)
    } catch (e) {
      alert('Gagal menghapus: ' + e.message)
    }
  }

  async function applyTemplate(t) {
    if (usingId) return
    setUsingId(t.id)
    try {
      await createTransaction({
        date: new Date().toISOString().slice(0, 10),
        type: t.type,
        note: t.name,
        memo: t.memo || '',
        category: t.category || '',
        subcategory: t.subcategory || '',
        amount: t.amount,
        wallet: t.wallet,
        transferWallet: '',
      })
    } catch (e) {
      alert('Gagal memakai template: ' + e.message)
    } finally {
      setUsingId(null)
    }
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
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9E9C93]">Input Cepat Transaksi</p>
          <h1 className="text-2xl md:text-[28px] font-bold text-[#141513] tracking-tight mt-0.5">Template Transaksi</h1>
          <p className="text-xs sm:text-sm text-[#6B6961] mt-0.5">Simpan template untuk input transaksi cepat</p>
        </div>
        <button
          onClick={openAdd}
          className="hidden md:flex items-center gap-2 text-xs font-semibold px-4 py-2.5 rounded-full fm-cta-vermilion transition-all"
        >
          <Plus size={15} weight="bold" />
          Tambah Template
        </button>
      </div>

      {/* Search */}
      <div className="relative max-w-xs w-full">
        <MagnifyingGlass size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9E9C93]" />
        <input
          type="text"
          placeholder="Cari template..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full pl-9 pr-4 py-2 text-sm bg-white border border-[#E6E4DD] rounded-full focus:outline-none focus:ring-2 focus:ring-[#141513]/15"
        />
      </div>

      {/* Template Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((t) => (
          <div key={t.id} className="fm-card p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    t.type === 'income' ? 'bg-[#EEF8D8]' : 'bg-[#FDECE7]'
                  }`}>
                    <FileText size={18} className={t.type === 'income' ? 'text-[#356000]' : 'text-[#F14E23]'} weight="fill" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-[#141513]">{t.name}</div>
                    <div className={`text-xs font-semibold mt-0.5 ${t.type === 'income' ? 'text-[#356000]' : 'text-[#F14E23]'}`}>
                      {t.type === 'income' ? 'Pemasukan' : 'Pengeluaran'}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => openEdit(t)} className="p-2 rounded-lg text-[#9E9C93] hover:text-[#141513] hover:bg-[#ECEAE4] transition-colors">
                    <PencilSimple size={14} />
                  </button>
                  <button onClick={() => setDeleteId(t.id)} className="p-2 rounded-lg text-[#9E9C93] hover:text-[#F14E23] hover:bg-[#FDECE7] transition-colors">
                    <Trash size={14} />
                  </button>
                </div>
              </div>

              <div className={`font-mono-num text-xl font-medium mb-3 ${t.type === 'income' ? 'text-[#356000]' : 'text-[#F14E23]'}`}>
                {t.type === 'income' ? '+' : '-'}{formatRp(t.amount)}
              </div>

              <div className="space-y-1 text-xs text-[#6B6961]">
                <div><span className="text-[#9E9C93]">Kategori:</span> {t.category}{t.subcategory ? ` — ${t.subcategory}` : ''}</div>
                <div><span className="text-[#9E9C93]">Dompet:</span> {t.wallet}</div>
                {t.memo && <div><span className="text-[#9E9C93]">Memo:</span> {t.memo}</div>}
              </div>
            </div>

            <button
              onClick={() => applyTemplate(t)}
              disabled={usingId === t.id}
              className="mt-4 w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-[#141513] bg-[#F4F3EF] border border-[#E6E4DD] rounded-xl hover:bg-[#ECEAE4] transition-colors disabled:opacity-50"
            >
              <Copy size={14} />
              {usingId === t.id ? 'Memakai...' : 'Gunakan Template'}
            </button>
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12">
          <p className="text-sm text-[#9E9C93]">Tidak ada template ditemukan</p>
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
              <h2 className="text-lg font-bold text-[#141513]">{editId ? 'Edit Template' : 'Tambah Template'}</h2>
              <button onClick={() => setShowModal(false)} className="w-8 h-8 rounded-full bg-white border border-[#E6E4DD] flex items-center justify-center text-[#6B6961] hover:text-[#141513]">
                <X size={16} />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Nama Template</label>
                <input type="text" placeholder="Contoh: Makan Siang" value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/20" />
              </div>
              <div>
                <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Tipe</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { key: 'expense', label: 'Pengeluaran' },
                    { key: 'income', label: 'Pemasukan' },
                  ].map(t => (
                    <button key={t.key} onClick={() => {
                      const validCats = categories.filter(c => c.type === t.key)
                      const validNames = validCats.map(c => c.name)
                      const nextCat = validNames.includes(form.category) ? form.category : (validNames[0] || '')
                      const catObj = validCats.find(c => c.name === nextCat)
                      const validSubs = catObj?.subcategories || []
                      setForm(f => ({
                        ...f,
                        type: t.key,
                        category: nextCat,
                        subcategory: validSubs.includes(f.subcategory) ? f.subcategory : '',
                      }))
                    }}
                      className={`px-3 py-2.5 text-sm rounded-xl border transition-colors ${
                        form.type === t.key ? 'border-[#141513] bg-[#141513] text-white font-semibold'
                          : 'border-[#E6E4DD] bg-white text-[#6B6961] hover:border-[#D0CEC6]'
                      }`}>{t.label}</button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Jumlah</label>
                <input type="number" placeholder="0" value={form.amount}
                  onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm font-mono-num bg-white border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/20" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Kategori</label>
                  <select value={form.category} onChange={e => {
                    const newCat = e.target.value
                    const targetCat = categories.find(c => c.name === newCat && c.type === form.type)
                    const validSubs = targetCat?.subcategories || []
                    setForm(f => ({
                      ...f,
                      category: newCat,
                      subcategory: validSubs.includes(f.subcategory) ? f.subcategory : '',
                    }))
                  }}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/20">
                    {categoryList.map(c => <option key={c} value={c}>{c}</option>)}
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
              <div>
                <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Dompet</label>
                <select value={form.wallet} onChange={e => setForm(f => ({ ...f, wallet: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/20">
                  {walletList.map(w => <option key={w} value={w}>{w}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Memo <span className="text-[#9E9C93] font-normal">(opsional)</span></label>
                <input type="text" placeholder="Catatan tambahan" value={form.memo}
                  onChange={e => setForm(f => ({ ...f, memo: e.target.value }))}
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

      {/* Delete */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141513]/45 backdrop-blur-[2px]" onClick={() => setDeleteId(null)}>
          <div className="bg-[#F4F3EF] rounded-2xl border border-[#E6E4DD] w-full max-w-sm mx-4 p-6 shadow-2xl" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-[#141513] mb-2">Hapus Template?</h3>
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
