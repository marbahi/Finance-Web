import { useState, useMemo } from 'react'
import { Plus, PencilSimple, Trash, X, PiggyBank, House, AirplaneTilt, GraduationCap, Car, Heart, Star, Coin } from '@phosphor-icons/react'
import { useDummy } from '../data/DummyContext'

const goalIcons = [
  { key: 'piggy', icon: PiggyBank, label: 'Tabungan' },
  { key: 'house', icon: House, label: 'Rumah' },
  { key: 'plane', icon: AirplaneTilt, label: 'Liburan' },
  { key: 'education', icon: GraduationCap, label: 'Pendidikan' },
  { key: 'car', icon: Car, label: 'Kendaraan' },
  { key: 'heart', icon: Heart, label: 'Kesehatan' },
  { key: 'star', icon: Star, label: 'Lainnya' },
]

function formatRp(n) {
  return 'Rp ' + n.toLocaleString('id-ID')
}

export default function Goals() {
  const { loading, goals, wallets, createGoal, updateGoal, deleteGoal, addGoalFund } = useDummy()
  const [showModal, setShowModal] = useState(false)
  const [editId, setEditId] = useState(null)
  const [deleteId, setDeleteId] = useState(null)
  const [fundModal, setFundModal] = useState(null)

  const walletNames = useMemo(() => wallets.map(w => w.name), [wallets])

  const [form, setForm] = useState({
    name: '', icon: 'piggy', target: '', current: '', deadline: '', color: '#3568E8', note: '',
  })

  const [fundForm, setFundForm] = useState({
    amount: '', wallet: walletNames[0] || '', date: new Date().toISOString().slice(0, 10),
  })

  const totalTarget = goals.reduce((s, g) => s + g.target, 0)
  const totalCurrent = goals.reduce((s, g) => s + g.current, 0)

  function openAdd() {
    setEditId(null)
    setForm({ name: '', icon: 'piggy', target: '', current: '0', deadline: '', color: '#3568E8', note: '' })
    setShowModal(true)
  }

  function openEdit(g) {
    setEditId(g.id)
    setForm({
      name: g.name, icon: g.icon, target: String(g.target), current: String(g.current),
      deadline: g.deadline, color: g.color, note: g.note || '',
    })
    setShowModal(true)
  }

  async function save() {
    const data = {
      name: form.name, icon: form.icon, target: parseInt(form.target) || 0,
      current: parseInt(form.current) || 0, deadline: form.deadline,
      color: form.color, note: form.note,
    }
    try {
      if (editId) {
        await updateGoal(editId, data)
      } else {
        await createGoal(data)
      }
      setShowModal(false)
    } catch (e) {
      alert('Gagal menyimpan: ' + e.message)
    }
  }

  async function confirmDelete() {
    try {
      await deleteGoal(deleteId)
      setDeleteId(null)
    } catch (e) {
      alert('Gagal menghapus: ' + e.message)
    }
  }

  function openFund(g) {
    setFundModal(g)
    setFundForm({
      amount: String(g.target - g.current),
      wallet: walletNames[0] || '',
      date: new Date().toISOString().slice(0, 10),
    })
  }

  async function confirmFund() {
    if (!fundModal) return
    const amount = parseInt(fundForm.amount)
    if (!amount || amount <= 0) return
    try {
      await addGoalFund(fundModal.id, fundForm.wallet, amount, fundForm.date)
      setFundModal(null)
    } catch (e) {
      alert('Gagal menambah dana: ' + e.message)
    }
  }

  function getIcon(iconKey) {
    const found = goalIcons.find(i => i.key === iconKey)
    return found ? found.icon : PiggyBank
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
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9E9C93]">Perencanaan Tabungan</p>
          <h1 className="text-2xl md:text-[28px] font-bold text-[#141513] tracking-tight mt-0.5">Target</h1>
          <p className="text-xs sm:text-sm text-[#6B6961] mt-0.5">Pantau progres target keuanganmu</p>
        </div>
        <button
          onClick={openAdd}
          className="hidden md:flex items-center gap-2 text-xs font-semibold px-4 py-2.5 rounded-full fm-cta-vermilion transition-all"
        >
          <Plus size={15} weight="bold" />
          Tambah Target
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="fm-hero p-5">
          <span className="text-[11px] text-[#9E9C93] font-semibold uppercase tracking-wider">Total Target</span>
          <div className="font-mono-num text-2xl font-medium text-white mt-1.5">{formatRp(totalTarget)}</div>
        </div>
        <div className="fm-card p-5">
          <span className="text-[11px] text-[#6B6961] font-semibold uppercase tracking-wider">Terkumpul</span>
          <div className="font-mono-num text-2xl font-medium text-[#356000] mt-1.5">{formatRp(totalCurrent)}</div>
        </div>
        <div className="fm-card p-5">
          <span className="text-[11px] text-[#6B6961] font-semibold uppercase tracking-wider">Sisa</span>
          <div className="font-mono-num text-2xl font-medium text-[#141513] mt-1.5">{formatRp(totalTarget - totalCurrent)}</div>
        </div>
      </div>

      {/* Goal Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {goals.map((g) => {
          const Icon = getIcon(g.icon)
          const pct = Math.min((g.current / g.target) * 100, 100)
          const achieved = g.current >= g.target
          const remaining = Math.max(g.target - g.current, 0)
          return (
            <div key={g.id} className={`fm-card transition-all overflow-hidden ${
              achieved ? 'border-[#A7E344]' : ''
            }`}>
              <div className="p-5">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: g.color + '18' }}>
                      <Icon size={20} style={{ color: g.color }} weight="fill" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-[#141513]">{g.name}</span>
                        {achieved && <span className="text-[10px] text-[#356000] bg-[#EEF8D8] px-2 py-0.5 rounded-full font-semibold">Tercapai</span>}
                      </div>
                      <div className="text-xs text-[#9E9C93] mt-0.5">
                        {g.deadline ? new Date(g.deadline).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Tanpa deadline'}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => openEdit(g)} className="p-2 rounded-lg text-[#9E9C93] hover:text-[#141513] hover:bg-[#ECEAE4] transition-colors">
                      <PencilSimple size={14} />
                    </button>
                    <button onClick={() => setDeleteId(g.id)} className="p-2 rounded-lg text-[#9E9C93] hover:text-[#F14E23] hover:bg-[#FDECE7] transition-colors">
                      <Trash size={14} />
                    </button>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="flex justify-between items-end mb-2">
                    <div>
                      <div className={`font-mono-num text-lg font-medium ${achieved ? 'text-[#356000]' : 'text-[#141513]'}`}>{formatRp(g.current)}</div>
                      <div className="text-xs text-[#9E9C93]">dari {formatRp(g.target)}</div>
                    </div>
                    <div className="text-right">
                      <div className={`font-mono-num text-sm font-medium ${achieved ? 'text-[#356000]' : 'text-[#141513]'}`}>{Math.round(pct)}%</div>
                      {!achieved && <div className="text-xs text-[#9E9C93]">Sisa {formatRp(remaining)}</div>}
                    </div>
                  </div>
                  <div className="h-2 bg-[#ECEAE4] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: pct + '%', backgroundColor: achieved ? '#A7E344' : g.color }}
                    />
                  </div>
                </div>

                {!achieved && (
                  <button
                    onClick={() => openFund(g)}
                    className="mt-4 w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-[#141513] bg-[#F4F3EF] border border-[#E6E4DD] rounded-xl hover:bg-[#ECEAE4] transition-colors"
                  >
                    <Coin size={14} />
                    Tambah Dana
                  </button>
                )}

                {g.note && <div className="text-xs text-[#9E9C93] mt-3 italic">{g.note}</div>}
              </div>
            </div>
          )
        })}
      </div>

      {goals.length === 0 && (
        <div className="text-center py-12">
          <p className="text-sm text-[#9E9C93]">Belum ada target keuangan</p>
        </div>
      )}

      {/* Mobile FAB */}
      <button
        onClick={openAdd}
        className="md:hidden fixed bottom-20 right-4 z-30 w-13 h-13 rounded-full fm-cta-vermilion flex items-center justify-center transition-all"
      >
        <Plus size={22} weight="bold" />
      </button>

      {/* Fund Modal */}
      {fundModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#141513]/45 backdrop-blur-[2px]" onClick={() => setFundModal(null)}>
          <div className="bg-[#F4F3EF] rounded-t-3xl sm:rounded-2xl border border-[#E6E4DD] w-full max-w-md sm:mx-4 p-6 shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-[#141513]">Tambah Dana — {fundModal.name}</h2>
              <button onClick={() => setFundModal(null)} className="w-8 h-8 rounded-full bg-white border border-[#E6E4DD] flex items-center justify-center text-[#6B6961] hover:text-[#141513]">
                <X size={16} />
              </button>
            </div>
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-3.5 bg-white border border-[#E6E4DD] rounded-xl">
                <PiggyBank size={18} className="text-[#3568E8]" />
                <div className="text-sm text-[#6B6961]">
                  Sisa target: <span className="font-mono-num font-semibold text-[#141513]">{formatRp(fundModal.target - fundModal.current)}</span>
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Jumlah</label>
                <input type="number" placeholder="0" value={fundForm.amount}
                  onChange={e => setFundForm(f => ({ ...f, amount: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm font-mono-num bg-white border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/20" />
              </div>
              <div>
                <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Dompet Sumber</label>
                <select value={fundForm.wallet} onChange={e => setFundForm(f => ({ ...f, wallet: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/20">
                  {walletNames.map(w => (
                    <option key={w} value={w}>{w} ({formatRp(wallets.find(x => x.name === w)?.balance || 0)})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Tanggal</label>
                <input type="date" value={fundForm.date}
                  onChange={e => setFundForm(f => ({ ...f, date: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/20" />
              </div>
              <div className="text-xs text-[#8A5A00] bg-[#FDF4E3] border border-[#E8A422]/60 rounded-xl px-3.5 py-2.5">
                Dana akan berkurang dari dompet {fundForm.wallet} dan dicatat sebagai pengeluaran.
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setFundModal(null)} className="px-4 py-2.5 text-sm font-medium text-[#6B6961] bg-white border border-[#E6E4DD] rounded-full hover:bg-[#ECEAE4] transition-colors">Batal</button>
              <button onClick={confirmFund} className="px-5 py-2.5 text-sm font-semibold rounded-full fm-cta-vermilion transition-all">Simpan</button>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#141513]/45 backdrop-blur-[2px]" onClick={() => setShowModal(false)}>
          <div className="bg-[#F4F3EF] rounded-t-3xl sm:rounded-2xl border border-[#E6E4DD] w-full max-w-lg sm:mx-4 p-6 max-h-[90vh] overflow-y-auto shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-[#141513]">{editId ? 'Edit Target' : 'Tambah Target'}</h2>
              <button onClick={() => setShowModal(false)} className="w-8 h-8 rounded-full bg-white border border-[#E6E4DD] flex items-center justify-center text-[#6B6961] hover:text-[#141513]">
                <X size={16} />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Nama Target</label>
                <input type="text" placeholder="Contoh: DP Rumah, Liburan" value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/20" />
              </div>
              <div>
                <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Ikon</label>
                <div className="flex gap-2 flex-wrap">
                  {goalIcons.map(i => {
                    const Icon = i.icon
                    return (
                      <button key={i.key} onClick={() => setForm(f => ({ ...f, icon: i.key }))}
                        className={`flex items-center gap-1.5 px-3 py-2 text-xs rounded-xl border transition-colors ${
                          form.icon === i.key ? 'border-[#141513] bg-[#141513] text-white font-semibold' : 'border-[#E6E4DD] bg-white text-[#6B6961] hover:border-[#D0CEC6]'
                        }`}>
                        <Icon size={15} /> {i.label}
                      </button>
                    )
                  })}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Target</label>
                  <input type="number" placeholder="0" value={form.target}
                    onChange={e => setForm(f => ({ ...f, target: e.target.value }))}
                    className="w-full px-3.5 py-2.5 text-sm font-mono-num bg-white border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/20" />
                </div>
                <div>
                  <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Terkumpul</label>
                  <input type="number" placeholder="0" value={form.current}
                    onChange={e => setForm(f => ({ ...f, current: e.target.value }))}
                    className="w-full px-3.5 py-2.5 text-sm font-mono-num bg-white border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/20" />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Deadline <span className="text-[#9E9C93] font-normal">(opsional)</span></label>
                <input type="date" value={form.deadline}
                  onChange={e => setForm(f => ({ ...f, deadline: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/20" />
              </div>
              <div>
                <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">Warna</label>
                <div className="flex gap-2 flex-wrap">
                  {['#3568E8', '#0891b2', '#356000', '#F14E23', '#7c3aed', '#db2777', '#E8A422', '#dc2626'].map(c => (
                    <button key={c} onClick={() => setForm(f => ({ ...f, color: c }))}
                      className={`w-8 h-8 rounded-full transition-all ${form.color === c ? 'ring-2 ring-offset-2 ring-[#141513]' : ''}`}
                      style={{ backgroundColor: c }} />
                  ))}
                </div>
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
            <h3 className="text-lg font-bold text-[#141513] mb-2">Hapus Target?</h3>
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
