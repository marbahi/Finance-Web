import { useState, useMemo } from 'react'
import { Plus, PencilSimple, Trash, X, ArrowRight, CurrencyDollar } from '@phosphor-icons/react'
import { useDummy } from '../data/DummyContext'

function formatRp(n) {
  return 'Rp ' + n.toLocaleString('id-ID')
}

export default function Debts() {
  const { loading, debts, wallets, createDebt, updateDebt, deleteDebt, addDebtPayment } = useDummy()
  const [showModal, setShowModal] = useState(false)
  const [editId, setEditId] = useState(null)
  const [deleteId, setDeleteId] = useState(null)
  const [payModal, setPayModal] = useState(null)
  const [filterStatus, setFilterStatus] = useState('all')

  const walletNames = useMemo(() => wallets.map(w => w.name), [wallets])

  const [form, setForm] = useState({
    name: '', type: 'debt', person: '', amount: '', paid: '', dueDate: '', note: '', status: 'active',
  })

  const [payForm, setPayForm] = useState({
    amount: '', wallet: walletNames[0] || '', date: new Date().toISOString().slice(0, 10), note: '',
  })

  const filtered = debts.filter(d => {
    if (filterStatus === 'active') return d.status === 'active'
    if (filterStatus === 'paid') return d.status === 'paid'
    return true
  })

  const activeDebts = debts.filter(d => d.type === 'debt' && d.status === 'active')
  const activeReceivables = debts.filter(d => d.type === 'receivable' && d.status === 'active')
  const totalDebt = activeDebts.reduce((s, d) => s + (d.amount - d.paid), 0)
  const totalReceivable = activeReceivables.reduce((s, d) => s + (d.amount - d.paid), 0)

  function openAdd() {
    setEditId(null)
    setForm({ name: '', type: 'debt', person: '', amount: '', paid: '0', dueDate: '', note: '', status: 'active' })
    setShowModal(true)
  }

  function openEdit(d) {
    setEditId(d.id)
    setForm({
      name: d.name, type: d.type, person: d.person, amount: String(d.amount),
      paid: String(d.paid), dueDate: d.dueDate, note: d.note || '', status: d.status,
    })
    setShowModal(true)
  }

  async function save() {
    const data = {
      name: form.name, type: form.type, person: form.person,
      amount: parseInt(form.amount) || 0, paid: parseInt(form.paid) || 0,
      dueDate: form.dueDate, note: form.note, status: form.status,
    }
    try {
      if (editId) {
        await updateDebt(editId, data)
      } else {
        await createDebt(data)
      }
      setShowModal(false)
    } catch (e) {
      alert('Gagal menyimpan: ' + e.message)
    }
  }

  async function confirmDelete() {
    try {
      await deleteDebt(deleteId)
      setDeleteId(null)
    } catch (e) {
      alert('Gagal menghapus: ' + e.message)
    }
  }

  async function toggleStatus(id) {
    const debt = debts.find(d => d.id === id)
    if (!debt) return
    try {
      await updateDebt(id, { status: debt.status === 'active' ? 'paid' : 'active' })
    } catch (e) {
      alert('Gagal mengubah status: ' + e.message)
    }
  }

  if (loading) {
    return (
      <div className="p-5 md:p-8 font-sans flex items-center justify-center min-h-[60vh]">
        <div className="text-sm text-[#9E9C93]">Memuat data...</div>
      </div>
    )
  }

  function openPay(d) {
    setPayModal(d)
    const remaining = d.amount - d.paid
    setPayForm({
      amount: String(remaining),
      wallet: walletNames[0] || '',
      date: new Date().toISOString().slice(0, 10),
      note: '',
    })
  }

  async function confirmPay() {
    if (!payModal) return
    const amount = parseInt(payForm.amount)
    if (!amount || amount <= 0) return
    const remaining = payModal.amount - payModal.paid
    const payAmount = Math.min(amount, remaining)
    try {
      await addDebtPayment(payModal.id, payForm.wallet, payAmount, payForm.date, payForm.note)
      setPayModal(null)
    } catch (e) {
      alert('Gagal memproses pembayaran: ' + e.message)
    }
  }

  return (
    <div className="p-4 sm:p-6 md:p-8 font-sans space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9E9C93]">Kewajiban & Pinjaman</p>
          <h1 className="text-2xl md:text-[28px] font-bold text-[#141513] tracking-tight mt-0.5">Hutang / Piutang</h1>
          <p className="text-xs sm:text-sm text-[#6B6961] mt-0.5">Catat pinjaman dan piutang</p>
        </div>
        <button
          onClick={openAdd}
          className="hidden md:flex items-center gap-2 text-xs font-semibold px-4 py-2.5 rounded-full fm-cta-vermilion transition-all"
        >
          <Plus size={15} weight="bold" />
          Tambah
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="fm-card p-5">
          <span className="text-[11px] text-[#6B6961] font-semibold uppercase tracking-wider">Sisa Hutang Aktif</span>
          <div className="font-mono-num text-2xl font-medium text-[#F14E23] mt-1.5">{formatRp(totalDebt)}</div>
          <div className="text-xs text-[#9E9C93] mt-1">{activeDebts.length} hutang aktif</div>
        </div>
        <div className="fm-card p-5">
          <span className="text-[11px] text-[#6B6961] font-semibold uppercase tracking-wider">Sisa Piutang Aktif</span>
          <div className="font-mono-num text-2xl font-medium text-[#356000] mt-1.5">{formatRp(totalReceivable)}</div>
          <div className="text-xs text-[#9E9C93] mt-1">{activeReceivables.length} piutang aktif</div>
        </div>
      </div>

      {/* Filter */}
      <div className="flex gap-1 bg-white border border-[#E6E4DD] rounded-full p-1 w-fit">
        {[
          { key: 'all', label: 'Semua' },
          { key: 'active', label: 'Aktif' },
          { key: 'paid', label: 'Lunas' },
        ].map(f => (
          <button
            key={f.key}
            onClick={() => setFilterStatus(f.key)}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-full transition-colors ${
              filterStatus === f.key ? 'bg-[#141513] text-white' : 'text-[#6B6961] hover:text-[#141513]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Debt List */}
      <div className="space-y-3">
        {filtered.map((d) => {
          const remaining = d.amount - d.paid
          const pct = (d.paid / d.amount) * 100
          const overdue = d.status === 'active' && new Date(d.dueDate) < new Date()
          const isActive = d.status === 'active'
          return (
            <div key={d.id} className={`fm-card p-5 transition-all ${
              d.status === 'paid' ? 'border-[#A7E344]/60 opacity-65' : overdue ? 'border-[#F14E23]/60' : ''
            }`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    d.type === 'debt' ? 'bg-[#FDECE7]' : 'bg-[#EEF8D8]'
                  }`}>
                    <ArrowRight size={18} className={d.type === 'debt' ? 'text-[#F14E23]' : 'text-[#356000]'} weight="bold" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-[#141513] truncate">{d.name}</span>
                      {d.status === 'paid' && <span className="text-[10px] text-[#356000] bg-[#EEF8D8] px-2 py-0.5 rounded-full font-semibold shrink-0">Lunas</span>}
                      {overdue && <span className="text-[10px] text-[#F14E23] bg-[#FDECE7] px-2 py-0.5 rounded-full font-semibold shrink-0">Terlambat</span>}
                    </div>
                    <div className="text-xs text-[#9E9C93] mt-0.5 truncate">{d.person}</div>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {isActive && (
                    <button
                      onClick={() => openPay(d)}
                      className="p-2 rounded-lg text-[#9E9C93] hover:text-[#356000] hover:bg-[#EEF8D8] transition-colors"
                      title={d.type === 'debt' ? 'Bayar' : 'Terima'}
                    >
                      <CurrencyDollar size={14} />
                    </button>
                  )}
                  <button
                    onClick={() => toggleStatus(d.id)}
                    className={`p-2 rounded-lg transition-colors ${
                      d.status === 'active' ? 'text-[#9E9C93] hover:text-[#356000] hover:bg-[#EEF8D8]' : 'text-[#9E9C93] hover:text-[#141513] hover:bg-[#ECEAE4]'
                    }`}
                    title={d.status === 'active' ? 'Tandai Lunas' : 'Aktifkan kembali'}
                  >
                    <span className={`w-3 h-3 rounded-full block ${d.status === 'paid' ? 'bg-[#A7E344]' : 'bg-[#D0CEC6]'}`} />
                  </button>
                  <button onClick={() => openEdit(d)} className="p-2 rounded-lg text-[#9E9C93] hover:text-[#141513] hover:bg-[#ECEAE4] transition-colors">
                    <PencilSimple size={14} />
                  </button>
                  <button onClick={() => setDeleteId(d.id)} className="p-2 rounded-lg text-[#9E9C93] hover:text-[#F14E23] hover:bg-[#FDECE7] transition-colors">
                    <Trash size={14} />
                  </button>
                </div>
              </div>

              {/* Amount + Progress */}
              <div className="mt-3">
                <div className={`font-mono-num text-base font-medium ${d.type === 'debt' ? 'text-[#F14E23]' : 'text-[#356000]'}`}>
                  {formatRp(remaining)}
                </div>
                <div className="text-xs text-[#9E9C93] mt-0.5">{d.type === 'debt' ? 'Hutang' : 'Piutang'}</div>
                <div className="flex justify-between text-xs text-[#6B6961] mt-3 mb-1.5">
                  <span>Terkumpul {formatRp(d.paid)}</span>
                  <span>Target {formatRp(d.amount)}</span>
                </div>
                <div className="h-2 bg-[#ECEAE4] rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${d.type === 'debt' ? 'bg-[#F14E23]' : 'bg-[#A7E344]'}`}
                    style={{ width: pct + '%' }}
                  />
                </div>
              </div>

              {d.dueDate && (
                <div className="text-xs text-[#9E9C93] mt-2.5">
                  Jatuh tempo: {new Date(d.dueDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                </div>
              )}
              {d.note && <div className="text-xs text-[#9E9C93] mt-1 italic">{d.note}</div>}
            </div>
          )
        })}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12">
          <p className="text-sm text-[#9E9C93]">Tidak ada data</p>
        </div>
      )}

      {/* Mobile FAB */}
      <button
        onClick={openAdd}
        className="md:hidden fixed bottom-20 right-4 z-30 w-13 h-13 rounded-full fm-cta-vermilion flex items-center justify-center transition-all"
      >
        <Plus size={22} weight="bold" />
      </button>

      {/* Pay Modal */}
      {payModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#141513]/45 backdrop-blur-[2px]" onClick={() => setPayModal(null)}>
          <div className="bg-[#F4F3EF] rounded-t-3xl sm:rounded-2xl border border-[#E6E4DD] w-full max-w-md sm:mx-4 p-6 shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-[#141513]">
                {payModal.type === 'debt' ? 'Bayar Hutang' : 'Terima Piutang'}
              </h2>
              <button onClick={() => setPayModal(null)} className="w-8 h-8 rounded-full bg-white border border-[#E6E4DD] flex items-center justify-center text-[#6B6961] hover:text-[#141513]">
                <X size={16} />
              </button>
            </div>
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-3.5 bg-white border border-[#E6E4DD] rounded-xl">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${payModal.type === 'debt' ? 'bg-[#FDECE7]' : 'bg-[#EEF8D8]'}`}>
                  <ArrowRight size={16} className={payModal.type === 'debt' ? 'text-[#F14E23]' : 'text-[#356000]'} />
                </div>
                <div>
                  <div className="text-sm font-semibold text-[#141513]">{payModal.name}</div>
                  <div className="text-xs text-[#6B6961]">Sisa: {formatRp(payModal.amount - payModal.paid)}</div>
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Jumlah</label>
                <input type="number" placeholder="0" value={payForm.amount}
                  onChange={e => setPayForm(f => ({ ...f, amount: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm font-mono-num bg-white border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/20" />
              </div>
              <div>
                <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">
                  {payModal.type === 'debt' ? 'Dompet Asal' : 'Dompet Tujuan'}
                </label>
                <select value={payForm.wallet} onChange={e => setPayForm(f => ({ ...f, wallet: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/20">
                  {walletNames.map(w => (
                    <option key={w} value={w}>{w} ({formatRp(wallets.find(x => x.name === w)?.balance || 0)})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Tanggal</label>
                <input type="date" value={payForm.date}
                  onChange={e => setPayForm(f => ({ ...f, date: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/20" />
              </div>
              <div>
                <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Catatan <span className="text-[#9E9C93] font-normal">(opsional)</span></label>
                <input type="text" placeholder="Catatan" value={payForm.note}
                  onChange={e => setPayForm(f => ({ ...f, note: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/20" />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setPayModal(null)} className="px-4 py-2.5 text-sm font-medium text-[#6B6961] bg-white border border-[#E6E4DD] rounded-full hover:bg-[#ECEAE4] transition-colors">Batal</button>
              <button onClick={confirmPay} className="px-5 py-2.5 text-sm font-semibold rounded-full fm-cta-vermilion transition-all">
                {payModal.type === 'debt' ? 'Bayar' : 'Terima'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#141513]/45 backdrop-blur-[2px]" onClick={() => setShowModal(false)}>
          <div className="bg-[#F4F3EF] rounded-t-3xl sm:rounded-2xl border border-[#E6E4DD] w-full max-w-lg sm:mx-4 p-6 max-h-[90vh] overflow-y-auto shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-[#141513]">{editId ? 'Edit' : 'Tambah'} Hutang / Piutang</h2>
              <button onClick={() => setShowModal(false)} className="w-8 h-8 rounded-full bg-white border border-[#E6E4DD] flex items-center justify-center text-[#6B6961] hover:text-[#141513]">
                <X size={16} />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Nama</label>
                <input type="text" placeholder="Contoh: Pinjaman Budi" value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/20" />
              </div>
              <div>
                <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Tipe</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { key: 'debt', label: 'Hutang (saya berhutang)' },
                    { key: 'receivable', label: 'Piutang (orang berhutang)' },
                  ].map(t => (
                    <button key={t.key} onClick={() => setForm(f => ({ ...f, type: t.key }))}
                      className={`px-3 py-2.5 text-xs sm:text-sm rounded-xl border transition-colors ${
                        form.type === t.key ? 'border-[#141513] bg-[#141513] text-white font-semibold'
                          : 'border-[#E6E4DD] bg-white text-[#6B6961] hover:border-[#D0CEC6]'
                      }`}>{t.label}</button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Nama Orang / Institusi</label>
                <input type="text" placeholder="Contoh: Budi Santoso, BCA" value={form.person}
                  onChange={e => setForm(f => ({ ...f, person: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/20" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Jumlah Total</label>
                  <input type="number" placeholder="0" value={form.amount}
                    onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
                    className="w-full px-3.5 py-2.5 text-sm font-mono-num bg-white border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/20" />
                </div>
                <div>
                  <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Sudah Dibayar</label>
                  <input type="number" placeholder="0" value={form.paid}
                    onChange={e => setForm(f => ({ ...f, paid: e.target.value }))}
                    className="w-full px-3.5 py-2.5 text-sm font-mono-num bg-white border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/20" />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Jatuh Tempo</label>
                <input type="date" value={form.dueDate}
                  onChange={e => setForm(f => ({ ...f, dueDate: e.target.value }))}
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
            <h3 className="text-lg font-bold text-[#141513] mb-2">Hapus Data?</h3>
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
