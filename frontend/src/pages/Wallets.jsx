import { useState } from 'react'
import { Plus, PencilSimple, Trash, X, Wallet as WalletIcon, Bank, CreditCard, PiggyBank } from '@phosphor-icons/react'
import { useDummy } from '../data/DummyContext'

const walletTypes = [
  { key: 'cash', label: 'Tunai', icon: WalletIcon },
  { key: 'bank', label: 'Rekening Bank', icon: Bank },
  { key: 'credit', label: 'Kartu Kredit', icon: CreditCard },
  { key: 'ewallet', label: 'E-Wallet', icon: PiggyBank },
]

function formatRp(n) {
  return 'Rp ' + Math.abs(n).toLocaleString('id-ID')
}

export default function Wallets() {
  const { loading, wallets, createWallet, updateWallet, deleteWallet } = useDummy()
  const [showModal, setShowModal] = useState(false)
  const [editId, setEditId] = useState(null)
  const [deleteId, setDeleteId] = useState(null)
  const [selectedWallet, setSelectedWallet] = useState(null)

  const [form, setForm] = useState({
    name: '', type: 'cash', balance: '', color: '#3568E8',
    active: true, exclude: false, limit: '', dueDate: '', statementDate: '',
  })

  const included = wallets.filter(w => !w.exclude)
  const totalBalance = included.reduce((sum, w) => sum + w.balance, 0)
  const totalAssets = included.filter(w => w.type !== 'credit').reduce((sum, w) => sum + w.balance, 0)
  const totalCredit = included.filter(w => w.type === 'credit').reduce((sum, w) => sum + Math.abs(w.balance), 0)

  function openAdd() {
    setEditId(null)
    setForm({ name: '', type: 'cash', balance: '', color: '#3568E8', active: true, exclude: false, limit: '', dueDate: '', statementDate: '' })
    setShowModal(true)
  }

  function openEdit(w) {
    setEditId(w.id)
    setForm({
      name: w.name, type: w.type, balance: String(w.balance),
      color: w.color, active: w.active, exclude: w.exclude, limit: String(w.limit || ''),
      dueDate: w.dueDate || '', statementDate: w.statementDate || '',
    })
    setShowModal(true)
  }

  async function save() {
    const data = {
      name: form.name, type: form.type, balance: parseInt(form.balance) || 0,
      initial: 0, color: form.color, active: form.active, exclude: form.exclude,
      limit: form.type === 'credit' ? parseInt(form.limit) || 0 : undefined,
      dueDate: form.type === 'credit' ? form.dueDate : undefined,
      statementDate: form.type === 'credit' ? form.statementDate : undefined,
    }
    try {
      if (editId) {
        await updateWallet(editId, data)
      } else {
        await createWallet(data)
      }
      setShowModal(false)
    } catch (e) {
      alert('Gagal menyimpan: ' + e.message)
    }
  }

  async function confirmDelete() {
    try {
      await deleteWallet(deleteId)
      setDeleteId(null)
    } catch (e) {
      alert('Gagal menghapus: ' + e.message)
    }
  }

  const typeIcon = (type) => {
    const t = walletTypes.find(w => w.key === type)
    return t ? t.icon : WalletIcon
  }

  const typeLabel = (type) => {
    const t = walletTypes.find(w => w.key === type)
    return t ? t.label : type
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
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9E9C93]">Rekening & Kas</p>
          <h1 className="text-2xl md:text-[28px] font-bold text-[#141513] tracking-tight mt-0.5">Dompet</h1>
          <p className="text-xs sm:text-sm text-[#6B6961] mt-0.5">Kelola rekening, tunai, kartu kredit, dan e-wallet</p>
        </div>
        <button
          onClick={openAdd}
          className="hidden md:flex items-center gap-2 text-xs font-semibold px-4 py-2.5 rounded-full fm-cta-vermilion transition-all"
        >
          <Plus size={15} weight="bold" />
          Tambah Dompet
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="fm-hero p-5">
          <span className="text-[11px] text-[#9E9C93] font-semibold uppercase tracking-wider">
            Total Saldo {wallets.filter(w => w.exclude).length > 0 && <span className="text-[#E8A422]">({wallets.length - included.length} dikecualikan)</span>}
          </span>
          <div className="font-mono-num text-2xl font-medium text-white mt-1.5">{formatRp(totalBalance)}</div>
        </div>
        <div className="fm-card p-5">
          <span className="text-[11px] text-[#6B6961] font-semibold uppercase tracking-wider">Total Aset</span>
          <div className="font-mono-num text-2xl font-medium text-[#356000] mt-1.5">{formatRp(totalAssets)}</div>
        </div>
        <div className="fm-card p-5">
          <span className="text-[11px] text-[#6B6961] font-semibold uppercase tracking-wider">Total Hutang</span>
          <div className="font-mono-num text-2xl font-medium text-[#F14E23] mt-1.5">{formatRp(totalCredit)}</div>
        </div>
      </div>

      {/* Wallet List */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {wallets.map((w) => {
          const Icon = typeIcon(w.type)
          const remaining = w.type === 'credit' ? (w.limit - Math.abs(w.balance)) : null
          return (
            <div
              key={w.id}
              onClick={() => setSelectedWallet(selectedWallet?.id === w.id ? null : w)}
              className={`fm-card transition-all cursor-pointer ${
                selectedWallet?.id === w.id ? 'border-[#141513] ring-1 ring-[#141513]' : 'hover:border-[#D0CEC6]'
              }`}
            >
              {/* Card Header */}
              <div className="p-5 pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: w.color + '18' }}>
                      <Icon size={20} style={{ color: w.color }} weight="fill" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <div className="text-sm font-semibold text-[#141513]">{w.name}</div>
                        {w.exclude && (
                          <span className="text-[10px] text-[#8A5A00] bg-[#FDF4E3] border border-[#E8A422]/40 px-2 py-0.5 rounded-full font-semibold">
                            Disembunyikan
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#9E9C93]">{typeLabel(w.type)}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={e => { e.stopPropagation(); openEdit(w) }}
                      className="p-2 rounded-lg text-[#9E9C93] hover:text-[#141513] hover:bg-[#ECEAE4] transition-colors"
                    >
                      <PencilSimple size={14} />
                    </button>
                    <button
                      onClick={e => { e.stopPropagation(); setDeleteId(w.id) }}
                      className="p-2 rounded-lg text-[#9E9C93] hover:text-[#F14E23] hover:bg-[#FDECE7] transition-colors"
                    >
                      <Trash size={14} />
                    </button>
                  </div>
                </div>
              </div>

              {/* Balance */}
              <div className="px-5 pb-4">
                <div className={`font-mono-num text-xl font-medium ${w.balance >= 0 ? 'text-[#141513]' : 'text-[#F14E23]'}`}>
                  {w.balance < 0 && '-'}{formatRp(w.balance)}
                </div>
                <div className="text-xs text-[#9E9C93] mt-0.5">Saldo saat ini</div>
              </div>

              {/* Credit Card Details */}
              {w.type === 'credit' && (
                <div className="px-5 pb-4 space-y-2 border-t border-[#ECEAE4] pt-3">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#9E9C93]">Limit</span>
                    <span className="font-mono-num text-[#141513] font-medium">{formatRp(w.limit)}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-[#9E9C93]">Sisa Limit</span>
                    <span className={`font-mono-num font-medium ${remaining > 0 ? 'text-[#356000]' : 'text-[#F14E23]'}`}>{formatRp(remaining)}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-[#9E9C93]">Tagihan</span>
                    <span className="font-mono-num text-[#141513] font-medium">{formatRp(Math.abs(w.balance))}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-[#9E9C93]">Jatuh Tempo</span>
                    <span className="text-[#141513]">{w.dueDate}</span>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Detail Panel */}
      {selectedWallet && (
        <div className="fm-card p-5">
          <h2 className="text-base font-semibold text-[#141513] mb-2">
            Transaksi — {selectedWallet.name}
          </h2>
          <p className="text-sm text-[#9E9C93]">(Data transaksi akan diintegrasikan dari API)</p>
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
              <h2 className="text-lg font-bold text-[#141513]">{editId ? 'Edit Dompet' : 'Tambah Dompet'}</h2>
              <button onClick={() => setShowModal(false)} className="w-8 h-8 rounded-full bg-white border border-[#E6E4DD] flex items-center justify-center text-[#6B6961] hover:text-[#141513]">
                <X size={16} />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Nama Dompet</label>
                <input type="text" placeholder="Contoh: BCA, Tunai, GoPay" value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/20" />
              </div>
              <div>
                <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Tipe</label>
                <div className="grid grid-cols-2 gap-2">
                  {walletTypes.map(t => {
                    const Icon = t.icon
                    return (
                      <button key={t.key} onClick={() => setForm(f => ({ ...f, type: t.key }))}
                        className={`flex items-center gap-2 px-3 py-2.5 text-sm rounded-xl border transition-colors ${
                          form.type === t.key ? 'border-[#141513] bg-[#141513] text-white font-medium' : 'border-[#E6E4DD] bg-white text-[#6B6961] hover:border-[#D0CEC6]'
                        }`}>
                        <Icon size={16} /> {t.label}
                      </button>
                    )
                  })}
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Saldo Saat Ini</label>
                <input type="number" placeholder="0" value={form.balance}
                  onChange={e => setForm(f => ({ ...f, balance: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm font-mono-num bg-white border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/20" />
              </div>
              <div>
                <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Warna</label>
                <div className="flex gap-2 flex-wrap">
                  {['#3568E8', '#db2777', '#356000', '#F14E23', '#0891b2', '#E8A422', '#7c3aed', '#ea580c'].map(c => (
                    <button key={c} onClick={() => setForm(f => ({ ...f, color: c }))}
                      className={`w-8 h-8 rounded-full transition-all ${form.color === c ? 'ring-2 ring-offset-2 ring-[#141513]' : ''}`}
                      style={{ backgroundColor: c }} />
                  ))}
                </div>
              </div>
              {form.type === 'credit' && (
                <>
                  <div>
                    <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Limit Kredit</label>
                    <input type="number" placeholder="0" value={form.limit}
                      onChange={e => setForm(f => ({ ...f, limit: e.target.value }))}
                      className="w-full px-3.5 py-2.5 text-sm font-mono-num bg-white border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/20" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Tanggal Tagihan</label>
                      <input type="date" value={form.statementDate}
                        onChange={e => setForm(f => ({ ...f, statementDate: e.target.value }))}
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/20" />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Jatuh Tempo</label>
                      <input type="date" value={form.dueDate}
                        onChange={e => setForm(f => ({ ...f, dueDate: e.target.value }))}
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/20" />
                    </div>
                  </div>
                </>
              )}
              <label className="flex items-center gap-3 py-2 cursor-pointer">
                <div onClick={() => setForm(f => ({ ...f, exclude: !f.exclude }))}
                  className={`w-10 h-5 rounded-full transition-colors relative ${form.exclude ? 'bg-[#D0CEC6]' : 'bg-[#141513]'}`}>
                  <div className={`w-3.5 h-3.5 bg-[#A7E344] rounded-full absolute top-0.5 transition-transform ${form.exclude ? 'translate-x-5 bg-white' : 'translate-x-1'}`} />
                </div>
                <span className="text-xs text-[#6B6961]">Kecualikan dari dashboard (tidak dijumlah di ringkasan)</span>
              </label>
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
            <h3 className="text-lg font-bold text-[#141513] mb-2">Hapus Dompet?</h3>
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
