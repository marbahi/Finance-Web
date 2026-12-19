import { useState, useMemo } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  Plus,
  PencilSimple,
  Trash,
  PiggyBank,
  House,
  AirplaneTilt,
  GraduationCap,
  Car,
  Heart,
  Star,
  List,
} from '@phosphor-icons/react'
import { useDummy } from '../data/DummyContext'
import { useAuth } from '../context/AuthContext'
import ModalSheet from '../components/ui/ModalSheet'

const EMPTY_LIST = []

const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
]

const GOAL_ICONS = [
  { key: 'house', icon: House, label: 'Rumah' },
  { key: 'piggy', icon: PiggyBank, label: 'Tabungan' },
  { key: 'plane', icon: AirplaneTilt, label: 'Liburan' },
  { key: 'car', icon: Car, label: 'Mobil' },
  { key: 'education', icon: GraduationCap, label: 'Pendidikan' },
  { key: 'heart', icon: Heart, label: 'Kesehatan' },
  { key: 'star', icon: Star, label: 'Lainnya' },
]

const GOAL_COLORS = [
  '#3568E8',
  '#0891B2',
  '#356000',
  '#F14E23',
  '#7C3AED',
  '#E8A422',
]

const COLOR_TINT_MAP = {
  '#3568e8': '#EAF0FD',
  '#2563eb': '#EAF0FD',
  '#0891b2': '#E6F6FA',
  '#356000': '#EEF8D8',
  '#059669': '#EEF8D8',
  '#f14e23': '#FDECE7',
  '#ea580c': '#FDECE7',
  '#7c3aed': '#F1EBFE',
  '#e8a422': '#FEF6E4',
  '#db2777': '#FCE7F3',
  '#dc2626': '#FDECE7',
}

function formatRp(n) {
  const num = Math.abs(Math.round(Number(n) || 0))
  return 'Rp ' + num.toLocaleString('id-ID')
}

function formatCompactRp(n) {
  const abs = Math.abs(Number(n) || 0)
  if (abs >= 1_000_000_000) {
    const val = (abs / 1_000_000_000).toFixed(2).replace('.', ',')
    return `Rp ${val}M`
  }
  if (abs >= 1_000_000) {
    const raw = (abs / 1_000_000).toFixed(2)
    const trimmed = raw.endsWith('0') && !raw.endsWith('.00') ? raw.slice(0, -1) : raw
    return `Rp ${trimmed.replace('.', ',')}jt`
  }
  if (abs >= 1_000) {
    return `Rp ${Math.round(abs / 1_000)}rb`
  }
  return `Rp ${Math.round(abs).toLocaleString('id-ID')}`
}

function formatShortDate(dateStr) {
  if (!dateStr) return ''
  const parts = String(dateStr).slice(0, 10).split('-')
  if (parts.length === 3) {
    const year = Number(parts[0])
    const monthIdx = Number(parts[1]) - 1
    const day = Number(parts[2])
    if (!Number.isNaN(year) && monthIdx >= 0 && monthIdx < 12 && !Number.isNaN(day)) {
      return `${day} ${SHORT_MONTHS[monthIdx]} ${year}`
    }
  }
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return String(dateStr)
  return `${d.getDate()} ${SHORT_MONTHS[d.getMonth()]} ${d.getFullYear()}`
}

function getInitials(name) {
  const cleaned = String(name || '').trim()
  if (!cleaned) return 'PG'
  const parts = cleaned.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase()
  }
  return cleaned.slice(0, 2).toUpperCase()
}

function getTodayStr() {
  return new Date().toISOString().slice(0, 10)
}

function getGoalIcon(iconKey) {
  const normalized = String(iconKey || '').toLowerCase()
  const found = GOAL_ICONS.find((i) => i.key === normalized)
  return found ? found.icon : PiggyBank
}

function getTintBg(color) {
  if (!color) return '#EAF0FD'
  return COLOR_TINT_MAP[String(color).toLowerCase()] || `${color}1A`
}

export default function Goals() {
  const dummy = useDummy() || {}
  const loading = Boolean(dummy.loading)
  const goals = dummy.goals ?? EMPTY_LIST
  const wallets = dummy.wallets ?? EMPTY_LIST
  const { createGoal, updateGoal, deleteGoal, addGoalFund } = dummy

  let auth = null
  try {
    auth = useAuth()
  } catch {
    auth = null
  }

  const outletContext = useOutletContext() || {}
  const { openMobileMenu } = outletContext

  const [showModal, setShowModal] = useState(false)
  const [editId, setEditId] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [fundModal, setFundModal] = useState(null)

  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [fundError, setFundError] = useState('')
  const [deleteError, setDeleteError] = useState('')

  const walletNames = useMemo(() => wallets.map((w) => w.name), [wallets])

  const [form, setForm] = useState({
    name: '',
    icon: 'house',
    target: '',
    current: '',
    deadline: '',
    color: '#3568E8',
    note: '',
  })

  const [fundForm, setFundForm] = useState({
    amount: '',
    wallet: walletNames[0] || '',
    date: getTodayStr(),
  })

  const displayName = auth?.user?.username || 'Pengguna'
  const initials = getInitials(displayName)

  const summary = useMemo(() => {
    const totalTarget = goals.reduce((s, g) => s + (Number(g.target) || 0), 0)
    const totalCurrent = goals.reduce((s, g) => s + (Number(g.current) || 0), 0)
    const totalRemaining = Math.max(totalTarget - totalCurrent, 0)
    const overallPct =
      totalTarget > 0 ? Math.min(Math.round((totalCurrent / totalTarget) * 100), 100) : 0

    const achievedGoals = goals.filter((g) => (Number(g.target) || 0) > 0 && (Number(g.current) || 0) >= (Number(g.target) || 0))
    const achievedCount = achievedGoals.length
    const activeCount = Math.max(goals.length - achievedCount, 0)

    let achievedSubtitle = 'Belum ada target tercapai'
    if (achievedCount === 1) {
      achievedSubtitle = `1 target tercapai · ${achievedGoals[0].name}`
    } else if (achievedCount > 1) {
      achievedSubtitle = `${achievedCount} target tercapai · ${achievedGoals[0].name}, dll.`
    }

    let remainingSubtitle = 'Belum ada target'
    if (goals.length > 0) {
      remainingSubtitle =
        activeCount > 0 ? `${activeCount} target aktif berjalan` : 'Semua target tercapai'
    }

    return {
      totalTarget,
      totalCurrent,
      totalRemaining,
      overallPct,
      achievedCount,
      activeCount,
      achievedSubtitle,
      remainingSubtitle,
    }
  }, [goals])

  function openAdd() {
    setEditId(null)
    setFormError('')
    setForm({
      name: '',
      icon: 'house',
      target: '',
      current: '0',
      deadline: '',
      color: '#3568E8',
      note: '',
    })
    setShowModal(true)
  }

  function openEdit(g) {
    setEditId(g.id)
    setFormError('')
    setForm({
      name: g.name || '',
      icon: String(g.icon || 'piggy').toLowerCase(),
      target: String(g.target ?? ''),
      current: String(g.current ?? '0'),
      deadline: g.deadline || '',
      color: g.color || '#3568E8',
      note: g.note || '',
    })
    setShowModal(true)
  }

  async function save(e) {
    if (e) e.preventDefault()
    const trimmedName = form.name.trim()
    const targetVal = parseInt(form.target, 10) || 0
    const currentVal = Math.max(parseInt(form.current, 10) || 0, 0)

    if (!trimmedName) {
      setFormError('Nama target wajib diisi.')
      return
    }
    if (targetVal <= 0) {
      setFormError('Nominal target harus lebih dari Rp 0.')
      return
    }

    const data = {
      name: trimmedName,
      icon: form.icon,
      target: targetVal,
      current: currentVal,
      deadline: form.deadline,
      color: form.color,
      note: form.note.trim(),
    }

    setSaving(true)
    setFormError('')
    try {
      if (editId) {
        await updateGoal?.(editId, data)
      } else {
        await createGoal?.(data)
      }
      setShowModal(false)
    } catch (err) {
      setFormError(err?.message || 'Gagal menyimpan target.')
    } finally {
      setSaving(false)
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return
    setSaving(true)
    setDeleteError('')
    try {
      await deleteGoal?.(deleteTarget.id)
      setDeleteTarget(null)
    } catch (err) {
      setDeleteError(err?.message || 'Gagal menghapus target.')
    } finally {
      setSaving(false)
    }
  }

  function openFund(g) {
    setFundModal(g)
    setFundError('')
    const remaining = Math.max((Number(g.target) || 0) - (Number(g.current) || 0), 0)
    setFundForm({
      amount: remaining > 0 ? String(remaining) : '',
      wallet: walletNames[0] || '',
      date: getTodayStr(),
    })
  }

  async function confirmFund(e) {
    if (e) e.preventDefault()
    if (!fundModal) return
    const amount = parseInt(fundForm.amount, 10) || 0
    if (!fundForm.wallet) {
      setFundError('Pilih dompet sumber terlebih dahulu.')
      return
    }
    if (amount <= 0) {
      setFundError('Jumlah dana harus lebih dari Rp 0.')
      return
    }

    setSaving(true)
    setFundError('')
    try {
      await addGoalFund?.(fundModal.id, fundForm.wallet, amount, fundForm.date)
      setFundModal(null)
    } catch (err) {
      setFundError(err?.message || 'Gagal menambah dana.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="p-5 md:p-8 font-sans flex items-center justify-center min-h-[60vh]">
        <div className="text-sm text-[#8F9089]">Memuat data...</div>
      </div>
    )
  }

  return (
    <div className="px-4 pt-[18px] pb-8 md:px-9 md:pt-7 md:pb-9 font-sans space-y-3.5 md:space-y-[22px]">
      {/* Mobile Header (39:895) */}
      <header className="flex md:hidden items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-[38px] h-[38px] rounded-full bg-[#141513] flex items-center justify-center shrink-0">
            <span className="text-[12px] font-bold text-[#A7E344] leading-none">{initials}</span>
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#8F9089] leading-tight">
              {goals.length} TARGET · {summary.overallPct}% TERCAPAI
            </p>
            <h1 className="text-[20px] font-bold text-[#141513] tracking-[-0.015em] leading-tight">
              Target
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => openMobileMenu?.()}
            aria-label="Buka menu"
            className="w-9 h-9 rounded-full bg-white border border-[#E6E4DD] flex items-center justify-center text-[#141513] hover:bg-[#F7F6F2] transition-colors cursor-pointer"
          >
            <List size={16} weight="bold" />
          </button>
          <button
            type="button"
            onClick={openAdd}
            aria-label="Tambah target"
            className="w-9 h-9 rounded-full bg-[#F14E23] text-white shadow-[0_6px_16px_rgba(241,78,35,0.24)] flex items-center justify-center hover:bg-[#DC4118] transition-colors cursor-pointer"
          >
            <Plus size={16} weight="bold" />
          </button>
        </div>
      </header>

      {/* Desktop Header (39:718) */}
      <header className="hidden md:flex items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8F9089]">
            PERENCANAAN TABUNGAN
          </p>
          <h1 className="text-[28px] font-bold text-[#141513] tracking-[-0.02em] leading-tight mt-0.5">
            Target
          </h1>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="h-[40px] px-[18px] fm-cta-vermilion inline-flex items-center gap-1.5 text-[13px] font-semibold cursor-pointer"
        >
          <Plus size={15} weight="bold" />
          <span>Tambah Target</span>
        </button>
      </header>

      {/* Mobile Hero Goal Summary (39:911) */}
      <section
        aria-label="Ringkasan target mobile"
        className="md:hidden bg-[#141513] rounded-[20px] p-[18px] flex flex-col gap-3 shadow-[0_12px_28px_-8px_rgba(20,21,19,0.22)]"
      >
        <div className="flex flex-col gap-1">
          <p className="text-[12px] font-medium text-[#9E9C93]">
            Total terkumpul · {goals.length} target
          </p>
          <p className="font-mono-num text-[26px] font-medium text-white leading-tight">
            {formatRp(summary.totalCurrent)}
          </p>
        </div>

        <div className="w-full h-[6px] rounded-full bg-[#2C2E29] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#A7E344] transition-[width] duration-300"
            style={{ width: `${summary.overallPct}%` }}
          />
        </div>

        <div className="flex items-start justify-between gap-2 pt-0.5">
          <div className="flex flex-col gap-0.5 min-w-0">
            <span className="text-[11px] text-[#9E9C93]">Total Target</span>
            <span className="font-mono-num text-[14px] font-medium text-white truncate">
              {formatCompactRp(summary.totalTarget)}
            </span>
          </div>
          <div className="flex flex-col gap-0.5 min-w-0">
            <span className="text-[11px] text-[#9E9C93]">Sisa Target</span>
            <span className="font-mono-num text-[14px] font-medium text-[#A7E344] truncate">
              {formatCompactRp(summary.totalRemaining)}
            </span>
          </div>
          <div className="flex flex-col gap-0.5 shrink-0">
            <span className="text-[11px] text-[#9E9C93]">Tercapai</span>
            <span className="font-mono-num text-[14px] font-medium text-white">
              {summary.achievedCount} / {goals.length}
            </span>
          </div>
        </div>
      </section>

      {/* Desktop Summary KPI Row (39:724) */}
      <section
        aria-label="Ringkasan target"
        className="hidden md:grid md:grid-cols-3 gap-4"
      >
        <div className="bg-[#141513] rounded-[18px] px-[20px] py-[18px] flex flex-col gap-[6px] shadow-[0_12px_28px_-8px_rgba(20,21,19,0.22)]">
          <span className="text-[12px] font-medium text-[#9E9C93]">Total Target</span>
          <div className="font-mono-num text-[26px] font-medium text-[#FAFAF7] leading-tight">
            {formatRp(summary.totalTarget)}
          </div>
          <span className="text-[12px] font-medium text-[#A7E344]">
            {goals.length} target · {summary.overallPct}% tercapai
          </span>
        </div>

        <div className="bg-white border border-[#E6E4DD] rounded-[18px] px-[20px] py-[18px] flex flex-col gap-[6px] shadow-[0_1px_2px_rgba(20,21,19,0.04),0_8px_24px_rgba(20,21,19,0.04)]">
          <span className="text-[12px] font-medium text-[#6B6961]">Terkumpul</span>
          <div className="font-mono-num text-[26px] font-medium text-[#356000] leading-tight">
            {formatRp(summary.totalCurrent)}
          </div>
          <span className="text-[12px] font-medium text-[#6B6961] truncate">
            {summary.achievedSubtitle}
          </span>
        </div>

        <div className="bg-white border border-[#E6E4DD] rounded-[18px] px-[20px] py-[18px] flex flex-col gap-[6px] shadow-[0_1px_2px_rgba(20,21,19,0.04),0_8px_24px_rgba(20,21,19,0.04)]">
          <span className="text-[12px] font-medium text-[#6B6961]">Sisa Target</span>
          <div className="font-mono-num text-[26px] font-medium text-[#141513] leading-tight">
            {formatRp(summary.totalRemaining)}
          </div>
          <span className="text-[12px] font-medium text-[#6B6961]">
            {summary.remainingSubtitle}
          </span>
        </div>
      </section>

      {/* Goals Grid (Responsive Mobile + Desktop) */}
      <section aria-label="Daftar target" className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5 md:gap-4">
        {goals.map((g) => {
          const Icon = getGoalIcon(g.icon)
          const targetAmt = Number(g.target) || 0
          const currentAmt = Number(g.current) || 0
          const pct = targetAmt > 0 ? Math.min((currentAmt / targetAmt) * 100, 100) : 0
          const pctRounded = Math.round(pct)
          const achieved = targetAmt > 0 && currentAmt >= targetAmt
          const remaining = Math.max(targetAmt - currentAmt, 0)
          const cardColor = achieved ? '#356000' : g.color || '#3568E8'
          const iconBg = achieved ? '#EEF8D8' : getTintBg(g.color)
          const formattedDate = g.deadline ? formatShortDate(g.deadline) : ''

          return (
            <article
              key={g.id}
              className={`bg-white rounded-[16px] md:rounded-[18px] px-4 py-3.5 md:px-[20px] md:py-[18px] flex flex-col justify-between gap-2.5 md:gap-[14px] shadow-[0_1px_2px_rgba(20,21,19,0.04),0_8px_24px_rgba(20,21,19,0.04)] transition-[border-color,box-shadow] ${
                achieved
                  ? 'border-[1.5px] border-[#A7E344]'
                  : 'border border-[#E6E4DD]'
              }`}
            >
              {/* Card Header */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 md:gap-3 min-w-0">
                  <div
                    className="w-9 h-9 md:w-10 md:h-10 rounded-[10px] md:rounded-[12px] flex items-center justify-center shrink-0"
                    style={{ backgroundColor: iconBg }}
                  >
                    <Icon size={18} style={{ color: cardColor }} weight="fill" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h2 className="text-[13px] md:text-[14px] font-semibold text-[#141513] leading-snug truncate">
                        {g.name}
                      </h2>
                      {achieved && (
                        <span className="bg-[#EEF8D8] text-[#356000] text-[10px] font-semibold px-[7px] py-[2px] rounded-full leading-none shrink-0">
                          Tercapai
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#8F9089] leading-snug mt-0.5 truncate">
                      {formattedDate ? (
                        <>
                          <span className="hidden md:inline">Target </span>
                          {formattedDate}
                        </>
                      ) : (
                        'Tanpa deadline'
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 md:gap-1.5 shrink-0">
                  {!achieved && (
                    <button
                      type="button"
                      onClick={() => openFund(g)}
                      aria-label={`Tambah dana ${g.name}`}
                      className="md:hidden h-[26px] px-2.5 rounded-full bg-[#141513] text-white text-[11px] font-semibold whitespace-nowrap hover:bg-[#232521] transition-colors cursor-pointer"
                    >
                      + Dana
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openEdit(g)}
                    aria-label={`Edit ${g.name}`}
                    className="p-1.5 md:p-2 rounded-lg text-[#8F9089] hover:text-[#141513] hover:bg-[#F7F6F2] transition-colors cursor-pointer"
                  >
                    <PencilSimple size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDeleteError('')
                      setDeleteTarget(g)
                    }}
                    aria-label={`Hapus ${g.name}`}
                    className="p-1.5 md:p-2 rounded-lg text-[#8F9089] hover:text-[#F14E23] hover:bg-[#FFF0EB] transition-colors cursor-pointer"
                  >
                    <Trash size={15} />
                  </button>
                </div>
              </div>

              {/* Amount & Progress */}
              <div className="flex flex-col gap-2">
                {/* Mobile Single-Line Amount Row (39:944) */}
                <div className="flex md:hidden items-center justify-between gap-2">
                  <span
                    className={`font-mono-num text-[16px] font-medium leading-tight ${
                      achieved ? 'text-[#356000]' : 'text-[#141513]'
                    }`}
                  >
                    {formatRp(currentAmt)}
                  </span>
                  <span className="text-[11px] font-medium text-[#5F605A] whitespace-nowrap">
                    {achieved
                      ? '100% · Lunas'
                      : `${pctRounded}% · Sisa ${formatCompactRp(remaining)}`}
                  </span>
                </div>

                {/* Desktop Dual-Stack Amount Row (39:755) */}
                <div className="hidden md:flex items-end justify-between gap-2">
                  <div className="min-w-0">
                    <div
                      className={`font-mono-num text-[18px] font-medium leading-tight ${
                        achieved ? 'text-[#356000]' : 'text-[#141513]'
                      }`}
                    >
                      {formatRp(currentAmt)}
                    </div>
                    <div className="text-[11px] text-[#8F9089] mt-0.5">
                      dari {formatRp(targetAmt)}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div
                      className={`font-mono-num text-[14px] font-medium leading-tight ${
                        achieved ? 'text-[#356000]' : 'text-[#141513]'
                      }`}
                    >
                      {pctRounded}%
                    </div>
                    <div className="text-[11px] text-[#5F605A] mt-0.5">
                      {achieved ? 'Target penuh' : `Sisa ${formatRp(remaining)}`}
                    </div>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="h-[6px] md:h-[7px] w-full bg-[#F7F6F2] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-[width,background-color] duration-300"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: achieved ? '#A7E344' : cardColor,
                    }}
                  />
                </div>
              </div>

              {/* Desktop Note & Footer CTA */}
              <div className="hidden md:flex flex-col gap-2.5 mt-auto">
                {g.note && (
                  <p className="text-[11px] text-[#8F9089] truncate" title={g.note}>
                    {g.note}
                  </p>
                )}
                {achieved ? (
                  <div className="h-[34px] px-4 rounded-[10px] bg-[#EEF8D8] flex items-center justify-center text-[12px] font-semibold text-[#356000]">
                    Target tercapai &amp; siap digunakan
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => openFund(g)}
                    className="w-full h-[34px] px-4 rounded-[10px] bg-[#F4F3EF] border border-[#E6E4DD] text-[12px] font-medium text-[#141513] hover:bg-[#ECEAE4] transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    + Tambah Dana
                  </button>
                )}
              </div>
            </article>
          )
        })}

        {/* Desktop Dashed "Buat Target Baru" Card (39:887) */}
        <button
          type="button"
          onClick={openAdd}
          className="hidden md:flex bg-white/45 hover:bg-white/80 border-[1.5px] border-dashed border-[#E6E4DD] hover:border-[#141513]/30 rounded-[18px] px-5 py-7 flex-col items-center justify-center gap-2.5 text-center transition-colors cursor-pointer min-h-[196px]"
        >
          <span className="w-[44px] h-[44px] rounded-full bg-[#FDECE7] text-[#F14E23] flex items-center justify-center">
            <Plus size={18} weight="bold" />
          </span>
          <span className="text-[14px] font-semibold text-[#141513]">Buat Target Baru</span>
          <span className="text-[12px] text-[#8F9089]">
            Rencanakan dana tabungan &amp; deadline
          </span>
        </button>
      </section>

      {goals.length === 0 && (
        <div className="md:hidden bg-white border border-[#E6E4DD] rounded-[16px] p-6 text-center space-y-2">
          <p className="text-[13px] font-semibold text-[#141513]">Belum ada target keuangan</p>
          <p className="text-[12px] text-[#8F9089]">
            Mulai rencanakan target tabungan dan deadline pertamamu.
          </p>
          <button
            type="button"
            onClick={openAdd}
            className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 text-[12px] font-semibold fm-cta-vermilion cursor-pointer"
          >
            <Plus size={14} weight="bold" />
            <span>Buat Target Baru</span>
          </button>
        </div>
      )}

      {/* Sheet Tambah Dana Target (39:1027) */}
      <ModalSheet
        open={Boolean(fundModal)}
        onClose={() => setFundModal(null)}
        title="Tambah Dana Target"
        maxWidth="max-w-md"
      >
        {fundModal && (
          <form onSubmit={confirmFund} className="space-y-3">
            {/* Goal Summary Box */}
            <div className="bg-white border border-[#E6E4DD] rounded-[14px] px-[14px] py-[12px] flex items-center gap-3">
              {(() => {
                const FundIcon = getGoalIcon(fundModal.icon)
                const fundColor = fundModal.color || '#3568E8'
                return (
                  <div
                    className="w-[34px] h-[34px] rounded-[10px] flex items-center justify-center shrink-0"
                    style={{ backgroundColor: getTintBg(fundColor) }}
                  >
                    <FundIcon size={16} style={{ color: fundColor }} weight="fill" />
                  </div>
                )
              })()}
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-[#141513] leading-snug truncate">
                  {fundModal.name}
                </p>
                <p className="text-[12px] text-[#5F605A] leading-snug">
                  Sisa target{' '}
                  <span className="font-mono-num font-medium text-[#141513]">
                    {formatRp(Math.max((Number(fundModal.target) || 0) - (Number(fundModal.current) || 0), 0))}
                  </span>
                </p>
              </div>
            </div>

            <div>
              <label
                htmlFor="fund-amount"
                className="block text-[12px] font-medium text-[#5F605A] mb-1.5"
              >
                Jumlah Dana (Rp)
              </label>
              <div className="bg-white border border-[#E6E4DD] rounded-[14px] h-[52px] px-[14px] flex items-center gap-2 focus-within:ring-2 focus-within:ring-[#141513]/15">
                <span className="font-mono-num text-[18px] font-medium text-[#8F9089] select-none">
                  Rp
                </span>
                <input
                  id="fund-amount"
                  type="number"
                  min="1"
                  placeholder="0"
                  value={fundForm.amount}
                  onChange={(e) => setFundForm((f) => ({ ...f, amount: e.target.value }))}
                  className="w-full bg-transparent font-mono-num text-[18px] font-medium text-[#141513] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="fund-wallet"
                className="block text-[12px] font-medium text-[#5F605A] mb-1.5"
              >
                Dompet Sumber
              </label>
              <select
                id="fund-wallet"
                value={fundForm.wallet}
                onChange={(e) => setFundForm((f) => ({ ...f, wallet: e.target.value }))}
                className="w-full h-[44px] px-[14px] text-[13px] text-[#141513] bg-white border border-[#E6E4DD] rounded-[14px] focus:outline-none focus:ring-2 focus:ring-[#141513]/15"
              >
                {wallets.length === 0 ? (
                  <option value="">Belum ada dompet</option>
                ) : (
                  wallets.map((w) => (
                    <option key={w.id ?? w.name} value={w.name}>
                      {w.name} ({formatRp(w.balance || 0)})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label
                htmlFor="fund-date"
                className="block text-[12px] font-medium text-[#5F605A] mb-1.5"
              >
                Tanggal
              </label>
              <input
                id="fund-date"
                type="date"
                value={fundForm.date}
                onChange={(e) => setFundForm((f) => ({ ...f, date: e.target.value }))}
                className="w-full h-[44px] px-[14px] text-[13px] text-[#141513] bg-white border border-[#E6E4DD] rounded-[14px] focus:outline-none focus:ring-2 focus:ring-[#141513]/15"
              />
            </div>

            <div className="bg-[#FEF6E4] border border-[#E8A422] rounded-[12px] px-3 py-2.5 text-[11px] font-medium text-[#8A5A00]">
              Dana berkurang dari {fundForm.wallet || 'dompet sumber'} &amp; dicatat sebagai pengeluaran.
            </div>

            {fundError && (
              <div
                role="alert"
                className="bg-[#FFF0EB] border border-[#F14E23]/30 text-[#F14E23] text-[12px] font-medium rounded-[12px] px-3 py-2"
              >
                {fundError}
              </div>
            )}

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setFundModal(null)}
                className="flex-1 h-[42px] rounded-full bg-white border border-[#E6E4DD] text-[13px] font-medium text-[#141513] hover:bg-[#F7F6F2] transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 h-[42px] rounded-full fm-cta-vermilion text-[13px] font-semibold cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Menyimpan...' : 'Simpan Dana'}
              </button>
            </div>
          </form>
        )}
      </ModalSheet>

      {/* Sheet Tambah / Edit Target (39:1067) */}
      <ModalSheet
        open={showModal}
        onClose={() => setShowModal(false)}
        title={editId ? 'Edit Target' : 'Tambah Target'}
        maxWidth="max-w-lg"
      >
        <form onSubmit={save} className="space-y-3">
          <div>
            <label
              htmlFor="goal-name"
              className="block text-[12px] font-medium text-[#5F605A] mb-1.5"
            >
              Nama Target
            </label>
            <input
              id="goal-name"
              type="text"
              placeholder="Contoh: DP Rumah, Liburan"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="w-full h-[44px] px-[14px] text-[13px] text-[#141513] bg-white border border-[#E6E4DD] rounded-[14px] focus:outline-none focus:ring-2 focus:ring-[#141513]/15"
            />
          </div>

          <div>
            <span className="block text-[12px] font-medium text-[#5F605A] mb-1.5">
              Ikon
            </span>
            <div className="flex gap-2 flex-wrap">
              {GOAL_ICONS.map((item) => {
                const IconComp = item.icon
                const isSelected = form.icon === item.key
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, icon: item.key }))}
                    aria-pressed={isSelected}
                    className={`h-[34px] px-2.5 rounded-[10px] inline-flex items-center gap-1.5 text-[11px] border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#141513] border-[#141513] text-white font-semibold'
                        : 'bg-white border-[#E6E4DD] text-[#5F605A] font-medium hover:border-[#141513]/30'
                    }`}
                  >
                    <IconComp
                      size={13}
                      weight="fill"
                      className={isSelected ? 'text-[#A7E344]' : 'text-[#8F9089]'}
                    />
                    <span>{item.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="goal-target"
                className="block text-[12px] font-medium text-[#5F605A] mb-1.5"
              >
                Target (Rp)
              </label>
              <div className="bg-white border border-[#E6E4DD] rounded-[14px] h-[44px] px-[14px] flex items-center gap-1.5 focus-within:ring-2 focus-within:ring-[#141513]/15">
                <span className="font-mono-num text-[13px] font-medium text-[#8F9089] select-none">
                  Rp
                </span>
                <input
                  id="goal-target"
                  type="number"
                  min="1"
                  placeholder="0"
                  value={form.target}
                  onChange={(e) => setForm((f) => ({ ...f, target: e.target.value }))}
                  className="w-full bg-transparent font-mono-num text-[13px] font-medium text-[#141513] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="goal-current"
                className="block text-[12px] font-medium text-[#5F605A] mb-1.5"
              >
                Terkumpul
              </label>
              <div className="bg-white border border-[#E6E4DD] rounded-[14px] h-[44px] px-[14px] flex items-center gap-1.5 focus-within:ring-2 focus-within:ring-[#141513]/15">
                <span className="font-mono-num text-[13px] font-medium text-[#8F9089] select-none">
                  Rp
                </span>
                <input
                  id="goal-current"
                  type="number"
                  min="0"
                  placeholder="0"
                  value={form.current}
                  onChange={(e) => setForm((f) => ({ ...f, current: e.target.value }))}
                  className="w-full bg-transparent font-mono-num text-[13px] font-medium text-[#141513] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="goal-deadline"
              className="block text-[12px] font-medium text-[#5F605A] mb-1.5"
            >
              Deadline (opsional)
            </label>
            <input
              id="goal-deadline"
              type="date"
              value={form.deadline}
              onChange={(e) => setForm((f) => ({ ...f, deadline: e.target.value }))}
              className="w-full h-[44px] px-[14px] text-[13px] text-[#141513] bg-white border border-[#E6E4DD] rounded-[14px] focus:outline-none focus:ring-2 focus:ring-[#141513]/15"
            />
          </div>

          <div>
            <span className="block text-[12px] font-medium text-[#5F605A] mb-1.5">
              Warna
            </span>
            <div className="flex gap-2.5 flex-wrap">
              {GOAL_COLORS.map((c) => {
                const selected = form.color?.toLowerCase() === c.toLowerCase()
                return (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Pilih warna ${c}`}
                    aria-pressed={selected}
                    onClick={() => setForm((f) => ({ ...f, color: c }))}
                    className={`w-[28px] h-[28px] rounded-full transition-shadow cursor-pointer ${
                      selected ? 'ring-2 ring-offset-2 ring-[#141513]' : 'hover:ring-2 hover:ring-offset-1 hover:ring-[#141513]/30'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                )
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="goal-note"
              className="block text-[12px] font-medium text-[#5F605A] mb-1.5"
            >
              Catatan <span className="text-[#8F9089] font-normal">(opsional)</span>
            </label>
            <input
              id="goal-note"
              type="text"
              placeholder="Catatan tambahan"
              value={form.note}
              onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
              className="w-full h-[44px] px-[14px] text-[13px] text-[#141513] bg-white border border-[#E6E4DD] rounded-[14px] focus:outline-none focus:ring-2 focus:ring-[#141513]/15"
            />
          </div>

          {formError && (
            <div
              role="alert"
              className="bg-[#FFF0EB] border border-[#F14E23]/30 text-[#F14E23] text-[12px] font-medium rounded-[12px] px-3 py-2"
            >
              {formError}
            </div>
          )}

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="flex-1 h-[42px] rounded-full bg-white border border-[#E6E4DD] text-[13px] font-medium text-[#141513] hover:bg-[#F7F6F2] transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 h-[42px] rounded-full fm-cta-vermilion text-[13px] font-semibold cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Menyimpan...' : 'Simpan Target'}
            </button>
          </div>
        </form>
      </ModalSheet>

      {/* Delete Confirmation */}
      <ModalSheet
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Hapus Target?"
        maxWidth="max-w-sm"
      >
        <div className="space-y-4">
          <p className="text-[13px] text-[#5F605A] leading-relaxed">
            Target <span className="font-semibold text-[#141513]">{deleteTarget?.name}</span> akan
            dihapus permanen dan data yang sudah dihapus tidak dapat dikembalikan.
          </p>

          {deleteError && (
            <div
              role="alert"
              className="bg-[#FFF0EB] border border-[#F14E23]/30 text-[#F14E23] text-[12px] font-medium rounded-[12px] px-3 py-2"
            >
              {deleteError}
            </div>
          )}

          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="flex-1 h-[42px] rounded-full bg-white border border-[#E6E4DD] text-[13px] font-medium text-[#141513] hover:bg-[#F7F6F2] transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={confirmDelete}
              disabled={saving}
              className="flex-1 h-[42px] rounded-full fm-cta-vermilion text-[13px] font-semibold cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Menghapus...' : 'Hapus'}
            </button>
          </div>
        </div>
      </ModalSheet>
    </div>
  )
}
