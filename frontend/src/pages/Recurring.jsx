import { useState, useMemo } from 'react'
import { Plus, PencilSimple, Trash, X, Repeat, Pause, Play } from '@phosphor-icons/react'
import { useDummy } from '../data/DummyContext'

const frequencies = [
  { key: 'daily', label: 'Harian' },
  { key: 'weekly', label: 'Mingguan' },
  { key: 'monthly', label: 'Bulanan' },
  { key: 'yearly', label: 'Tahunan' },
]

function formatRp(n) {
  return 'Rp ' + n.toLocaleString('id-ID')
}

export default function Recurring() {
  const { loading, recurring, categories, wallets, createRecurring, updateRecurring, deleteRecurring, toggleRecurring } = useDummy()
  const [showModal, setShowModal] = useState(false)
  const [editId, setEditId] = useState(null)
  const [deleteId, setDeleteId] = useState(null)
  const [filterType, setFilterType] = useState('all')

  const categoryList = useMemo(() => categories.map(c => c.name), [categories])
  const walletList = useMemo(() => wallets.map(w => w.name), [wallets])

  const [form, setForm] = useState({
    name: '', type: 'expense', amount: '', category: categoryList[0] || '',
    wallet: walletList[0] || '', frequency: 'monthly', nextDate: '', note: '',
  })

  const filtered = recurring.filter(i => {
    if (filterType === 'active') return i.status === 'active'
    if (filterType === 'paused') return i.status === 'paused'
    return true
  })

  const monthlyTotal = recurring.filter(i => i.status === 'active').reduce((s, i) => {
    const mult = i.frequency === 'yearly' ? 1 / 12 : i.frequency === 'weekly' ? 4.33 : i.frequency === 'daily' ? 30 : 1
    return s + i.amount * mult
  }, 0)

  function openAdd() {
    setEditId(null)
    setForm({ name: '', type: 'expense', amount: '', category: categoryList[0] || '', wallet: walletList[0] || '', frequency: 'monthly', nextDate: '', note: '' })
    setShowModal(true)
  }

  function openEdit(i) {
    setEditId(i.id)
    setForm({
      name: i.name, type: i.type, amount: String(i.amount), category: i.category,
      wallet: i.wallet, frequency: i.frequency, nextDate: i.nextDate, note: i.note || '',
    })
    setShowModal(true)
  }

  async function save() {
    const data = {
      name: form.name, type: form.type, amount: parseInt(form.amount) || 0,
      category: form.category, wallet: form.wallet, frequency: form.frequency,
      nextDate: form.nextDate, note: form.note,
      status: editId ? recurring.find(i => i.id === editId)?.status || 'active' : 'active',
    }
    try {
      if (editId) {
        await updateRecurring(editId, data)
      } else {
        await createRecurring(data)
      }
      setShowModal(false)
    } catch (e) {
      alert('Gagal menyimpan: ' + e.message)
    }
  }

  async function confirmDelete() {
    try {
      await deleteRecurring(deleteId)
      setDeleteId(null)
    } catch (e) {
      alert('Gagal menghapus: ' + e.message)
    }
  }

  async function toggleStatus(id) {
    try {
      await toggleRecurring(id)
    } catch (e) {
      alert('Gagal mengubah status: ' + e.message)
    }
  }

  const freqLabel = (f) => frequencies.find(fr => fr.key === f)?.label || f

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
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9E9C93]">Otomatisasi Jadwal</p>
          <h1 className="text-2xl md:text-[28px] font-bold text-[#141513] tracking-tight mt-0.5">Transaksi Berulang</h1>
          <p className="text-xs sm:text-sm text-[#6B6961] mt-0.5">Atur pemasukan dan pengeluaran rutin</p>
        </div>
        <button
          onClick={openAdd}
          className="hidden md:flex items-center gap-2 text-xs font-semibold px-4 py-2.5 rounded-full fm-cta-vermilion transition-all"
        >
          <Plus size={15} weight="bold" />
          Tambah Berulang
        </button>
      </div>

      {/* Summary */}
      <div className="fm-hero p-5">
        <span className="text-[11px] text-[#9E9C93] font-semibold uppercase tracking-wider">Estimasi Pengeluaran Bulanan (Aktif)</span>
        <div className="font-mono-num text-2xl font-medium text-white mt-1.5">{formatRp(Math.round(monthlyTotal))}</div>
        <div className="text-xs text-[#A7E344] mt-1 font-medium">
          {recurring.filter(i => i.status === 'active').length} transaksi aktif · {recurring.filter(i => i.status === 'paused').length} dijeda
        </div>
      </div>

      {/* Filter */}
      <div className="flex gap-1 bg-white border border-[#E6E4DD] rounded-full p-1 w-fit">
        {[
          { key: 'all', label: 'Semua' },
          { key: 'active', label: 'Aktif' },
          { key: 'paused', label: 'Dijeda' },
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

      {/* Recurring Items */}
      <div className="space-y-3">
        {filtered.map((i) => (
          <div key={i.id} className={`fm-card p-5 transition-all ${
            i.status === 'paused' ? 'opacity-65' : ''
          }`}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  i.status === 'paused' ? 'bg-[#ECEAE4]' : i.type === 'income' ? 'bg-[#EEF8D8]' : 'bg-[#FDECE7]'
                }`}>
                  <Repeat size={18} className={i.status === 'paused' ? 'text-[#6B6961]' : i.type === 'income' ? 'text-[#356000]' : 'text-[#F14E23]'} weight="bold" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-[#141513] truncate">{i.name}</span>
                    {i.status === 'paused' && <span className="text-[10px] text-[#6B6961] bg-[#ECEAE4] px-2 py-0.5 rounded-full font-semibold">Dijeda</span>}
                  </div>
                  <div className="text-xs text-[#9E9C93] mt-0.5 truncate">
                    {freqLabel(i.frequency)} · {i.category} · {i.wallet}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <div className="text-right">
                  <div className={`font-mono-num text-sm font-medium ${i.type === 'income' ? 'text-[#356000]' : 'text-[#F14E23]'}`}>
                    {i.type === 'income' ? '+' : '-'}{formatRp(i.amount)}
                  </div>
                  <div className="text-[11px] text-[#9E9C93]">Berikutnya: {i.nextDate}</div>
                </div>
                <div className="flex items-center gap-1 ml-1">
                  <button
                    onClick={() => toggleStatus(i.id)}
                    className={`p-2 rounded-lg transition-colors ${
                      i.status === 'active' ? 'text-[#9E9C93] hover:text-[#8A5A00] hover:bg-[#FDF4E3]' : 'text-[#9E9C93] hover:text-[#356000] hover:bg-[#EEF8D8]'
                    }`}
                  >
                    {i.status === 'active' ? <Pause size={14} /> : <Play size={14} />}
                  </button>
                  <button onClick={() => openEdit(i)} className="p-2 rounded-lg text-[#9E9C93] hover:text-[#141513] hover:bg-[#ECEAE4] transition-colors">
                    <PencilSimple size={14} />
                  </button>
                  <button onClick={() => setDeleteId(i.id)} className="p-2 rounded-lg text-[#9E9C93] hover:text-[#F14E23] hover:bg-[#FDECE7] transition-colors">
                    <Trash size={14} />
                  </button>
                </div>
              </div>
            </div>
            {i.note && <div className="text-xs text-[#9E9C93] mt-2 italic">{i.note}</div>}
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12">
          <p className="text-sm text-[#9E9C93]">Tidak ada transaksi berulang</p>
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
              <h2 className="text-lg font-bold text-[#141513]">{editId ? 'Edit' : 'Tambah'} Transaksi Berulang</h2>
              <button onClick={() => setShowModal(false)} className="w-8 h-8 rounded-full bg-white border border-[#E6E4DD] flex items-center justify-center text-[#6B6961] hover:text-[#141513]">
                <X size={16} />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Nama</label>
                <input type="text" placeholder="Contoh: Netflix, Gaji" value={form.name}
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
                    <button key={t.key} onClick={() => setForm(f => ({ ...f, type: t.key }))}
                      className={`px-3 py-2.5 text-sm rounded-xl border transition-colors ${
                        form.type === t.key ? 'border-[#141513] bg-[#141513] text-white font-semibold'
                          : 'border-[#E6E4DD] bg-white text-[#6B6961] hover:border-[#D0CEC6]'
                      }`}>{t.label}</button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Jumlah</label>
                  <input type="number" placeholder="0" value={form.amount}
                    onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
                    className="w-full px-3.5 py-2.5 text-sm font-mono-num bg-white border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/20" />
                </div>
                <div>
                  <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Frekuensi</label>
                  <select value={form.frequency} onChange={e => setForm(f => ({ ...f, frequency: e.target.value }))}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/20">
                    {frequencies.map(f => <option key={f.key} value={f.key}>{f.label}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Kategori</label>
                  <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/20">
                    {categoryList.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Dompet</label>
                  <select value={form.wallet} onChange={e => setForm(f => ({ ...f, wallet: e.target.value }))}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/20">
                    {walletList.map(w => <option key={w} value={w}>{w}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Tanggal Berikutnya</label>
                <input type="date" value={form.nextDate}
                  onChange={e => setForm(f => ({ ...f, nextDate: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/20" />
              </div>
              <div>
                <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Catatan <span className="text-[#9E9C93] font-normal">(opsional)</span></label>
                <input type="text" placeholder="Catatan tambahan" value={form.note}
                  onChange={e => setForm(f => ({ ...f, note: e.target.value }))}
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
            <h3 className="text-lg font-bold text-[#141513] mb-2">Hapus Transaksi Berulang?</h3>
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
