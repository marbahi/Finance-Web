import { useState, useMemo, useEffect } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  Plus,
  PencilSimple,
  Trash,
  Wallet as WalletIcon,
  Bank,
  CreditCard,
  DeviceMobile,
  ArrowsLeftRight,
  List,
} from '@phosphor-icons/react'
import { useDummy } from '../data/DummyContext'
import { useAuth } from '../context/AuthContext'
import ModalSheet from '../components/ui/ModalSheet'
import StatusPill, { Button } from '../components/ui/StatusPill'

const EMPTY_LIST = []

const WALLET_TYPES = [
  { key: 'cash', label: 'Tunai', icon: WalletIcon },
  { key: 'bank', label: 'Rekening Bank', icon: Bank },
  { key: 'credit', label: 'Kartu Kredit', icon: CreditCard },
  { key: 'ewallet', label: 'E-Wallet', icon: DeviceMobile },
]

const COLOR_SWATCHES = [
  '#3568E8',
  '#A7E344',
  '#F14E23',
  '#E8A422',
  '#0891B2',
  '#7C3AED',
  '#DB2777',
]

const ICON_BADGE_STYLES = {
  '#3568E8': { bg: '#EDF3FF', fg: '#3568E8' },
  '#2563eb': { bg: '#EDF3FF', fg: '#3568E8' },
  '#A7E344': { bg: '#EEF9DA', fg: '#356000' },
  '#356000': { bg: '#EEF9DA', fg: '#356000' },
  '#F14E23': { bg: '#FFF0EB', fg: '#F14E23' },
  '#dc2626': { bg: '#FFF0EB', fg: '#F14E23' },
  '#E8A422': { bg: '#FEF6E4', fg: '#B87A00' },
  '#0891B2': { bg: '#E6F7FA', fg: '#0891B2' },
  '#0891b2': { bg: '#E6F7FA', fg: '#0891B2' },
  '#7C3AED': { bg: '#F3EEFF', fg: '#7C3AED' },
  '#7c3aed': { bg: '#F3EEFF', fg: '#7C3AED' },
  '#DB2777': { bg: '#FCEEF5', fg: '#DB2777' },
  '#db2777': { bg: '#FCEEF5', fg: '#DB2777' },
}

function getIconBadgeStyle(color) {
  if (!color) return { bg: '#EDF3FF', fg: '#3568E8' }
  const preset = ICON_BADGE_STYLES[color] || ICON_BADGE_STYLES[color.toUpperCase()]
  if (preset) return preset
  return { bg: `${color}1A`, fg: color }
}

function formatRp(n) {
  const num = Math.abs(Math.round(Number(n) || 0))
  return 'Rp ' + num.toLocaleString('id-ID')
}

function formatSignedRp(n) {
  const num = Math.round(Number(n) || 0)
  if (num < 0) return `-Rp ${Math.abs(num).toLocaleString('id-ID')}`
  return `Rp ${num.toLocaleString('id-ID')}`
}

function formatCompactRp(n) {
  const abs = Math.abs(Number(n) || 0)
  if (abs >= 1_000_000_000) {
    const val = (abs / 1_000_000_000).toFixed(2).replace(/\.?0+$/, '').replace('.', ',')
    return `Rp ${val}M`
  }
  if (abs >= 1_000_000) {
    const val = (abs / 1_000_000).toFixed(2).replace(/\.?0+$/, '').replace('.', ',')
    return `Rp ${val}jt`
  }
  if (abs >= 1_000) {
    return `Rp ${Math.round(abs / 1_000)}rb`
  }
  return `Rp ${Math.round(abs).toLocaleString('id-ID')}`
}

function formatShortDate(dateStr) {
  if (!dateStr) return '-'
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return String(dateStr)
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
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

export default function Wallets() {
  const dummy = useDummy() || {}
  const loading = Boolean(dummy.loading)
  const wallets = dummy.wallets ?? EMPTY_LIST
  const transactions = dummy.transactions ?? EMPTY_LIST
  const { createWallet, updateWallet, deleteWallet, createTransaction } = dummy

  const auth = useAuth()
  const outletContext = useOutletContext() || {}
  const { openMobileMenu } = outletContext

  const [showModal, setShowModal] = useState(false)
  const [editId, setEditId] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [selectedWalletId, setSelectedWalletId] = useState(null)
  const [showTransferModal, setShowTransferModal] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [transferError, setTransferError] = useState('')

  const [form, setForm] = useState({
    name: '',
    type: 'cash',
    balance: '',
    color: '#3568E8',
    active: true,
    exclude: false,
    limit: '',
    dueDate: '',
    statementDate: '',
  })

  const [transferForm, setTransferForm] = useState({
    wallet: '',
    transferWallet: '',
    amount: '',
    date: getTodayStr(),
    note: '',
  })

  // Auto-select the first wallet on initial load so desktop matches Figma's active card + mutasi panel
  useEffect(() => {
    if (wallets.length > 0 && selectedWalletId === null) {
      setSelectedWalletId(wallets[0].id)
    } else if (selectedWalletId !== null && !wallets.some((w) => w.id === selectedWalletId)) {
      setSelectedWalletId(wallets[0]?.id ?? null)
    }
  }, [wallets, selectedWalletId])

  const selectedWallet = useMemo(
    () => wallets.find((w) => w.id === selectedWalletId) || null,
    [wallets, selectedWalletId]
  )

  const displayName = auth?.user?.username || 'Pengguna'
  const initials = getInitials(displayName)

  const included = useMemo(() => wallets.filter((w) => !w.exclude), [wallets])
  const excludedCount = wallets.length - included.length
  const activeCount = useMemo(() => wallets.filter((w) => w.active !== false).length, [wallets])

  const totalBalance = useMemo(
    () => included.reduce((sum, w) => sum + (Number(w.balance) || 0), 0),
    [included]
  )
  const totalAssets = useMemo(
    () => included.filter((w) => w.type !== 'credit').reduce((sum, w) => sum + (Number(w.balance) || 0), 0),
    [included]
  )
  const totalCredit = useMemo(
    () =>
      included
        .filter((w) => w.type === 'credit')
        .reduce((sum, w) => sum + Math.abs(Number(w.balance) || 0), 0),
    [included]
  )
  const totalCreditAvailable = useMemo(
    () =>
      included
        .filter((w) => w.type === 'credit')
        .reduce((sum, w) => sum + Math.max(0, (Number(w.limit) || 0) - Math.abs(Number(w.balance) || 0)), 0),
    [included]
  )
  const creditWalletCount = useMemo(
    () => included.filter((w) => w.type === 'credit').length,
    [included]
  )

  const assetBreakdownLabel = useMemo(() => {
    const nonCredit = included.filter((w) => w.type !== 'credit')
    if (nonCredit.length === 0) return 'Belum ada dompet aset'
    const counts = {
      bank: nonCredit.filter((w) => w.type === 'bank').length,
      cash: nonCredit.filter((w) => w.type === 'cash').length,
      ewallet: nonCredit.filter((w) => w.type === 'ewallet').length,
    }
    const parts = []
    if (counts.bank > 0) parts.push(`${counts.bank} Bank`)
    if (counts.cash > 0) parts.push(`${counts.cash} Tunai`)
    if (counts.ewallet > 0) parts.push(`${counts.ewallet} E-Wallet`)
    return parts.join(' · ') || `${nonCredit.length} Dompet`
  }, [included])

  const selectedWalletTransactions = useMemo(() => {
    if (!selectedWallet) return EMPTY_LIST
    return transactions
      .filter((t) => t.wallet === selectedWallet.name || t.transferWallet === selectedWallet.name)
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
  }, [transactions, selectedWallet])

  const recentWalletMutations = useMemo(
    () => selectedWalletTransactions.slice(0, 5),
    [selectedWalletTransactions]
  )

  function openAdd() {
    setEditId(null)
    setFormError('')
    setForm({
      name: '',
      type: 'cash',
      balance: '',
      color: '#3568E8',
      active: true,
      exclude: false,
      limit: '',
      dueDate: '',
      statementDate: '',
    })
    setShowModal(true)
  }

  function openEdit(w) {
    setEditId(w.id)
    setFormError('')
    setForm({
      name: w.name || '',
      type: w.type || 'cash',
      balance: String(w.balance ?? ''),
      color: w.color || '#3568E8',
      active: w.active !== false,
      exclude: Boolean(w.exclude),
      limit: w.limit !== undefined && w.limit !== null ? String(w.limit) : '',
      dueDate: w.dueDate || '',
      statementDate: w.statementDate || '',
    })
    setShowModal(true)
  }

  function openTransfer() {
    setTransferError('')
    const first = wallets[0]?.name || ''
    const second = wallets[1]?.name || wallets[0]?.name || ''
    setTransferForm({
      wallet: first,
      transferWallet: second,
      amount: '',
      date: getTodayStr(),
      note: '',
    })
    setShowTransferModal(true)
  }

  async function save(e) {
    if (e) e.preventDefault()
    if (!form.name.trim()) {
      setFormError('Nama dompet wajib diisi.')
      return
    }
    const data = {
      name: form.name.trim(),
      type: form.type,
      balance: parseInt(form.balance, 10) || 0,
      initial: 0,
      color: form.color,
      active: form.active,
      exclude: form.exclude,
      limit: form.type === 'credit' ? parseInt(form.limit, 10) || 0 : undefined,
      dueDate: form.type === 'credit' ? form.dueDate : undefined,
      statementDate: form.type === 'credit' ? form.statementDate : undefined,
    }
    setSaving(true)
    setFormError('')
    try {
      if (editId) {
        await updateWallet?.(editId, data)
      } else {
        await createWallet?.(data)
      }
      setShowModal(false)
    } catch (err) {
      setFormError(err?.message || 'Gagal menyimpan dompet.')
    } finally {
      setSaving(false)
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return
    setSaving(true)
    try {
      await deleteWallet?.(deleteTarget.id)
      if (selectedWalletId === deleteTarget.id) {
        setSelectedWalletId(null)
      }
      setDeleteTarget(null)
    } catch (err) {
      setFormError(err?.message || 'Gagal menghapus dompet.')
    } finally {
      setSaving(false)
    }
  }

  async function submitTransfer(e) {
    e.preventDefault()
    const amount = parseInt(transferForm.amount, 10) || 0
    if (amount <= 0) {
      setTransferError('Masukkan nominal transfer lebih dari Rp 0.')
      return
    }
    if (!transferForm.wallet || !transferForm.transferWallet) {
      setTransferError('Pilih dompet asal dan tujuan.')
      return
    }
    if (transferForm.wallet === transferForm.transferWallet) {
      setTransferError('Dompet asal dan tujuan tidak boleh sama.')
      return
    }
    if (!createTransaction) return
    setSaving(true)
    setTransferError('')
    try {
      await createTransaction({
        date: transferForm.date || getTodayStr(),
        type: 'transfer',
        note:
          transferForm.note.trim() ||
          `Transfer ${transferForm.wallet} ke ${transferForm.transferWallet}`,
        memo: '',
        category: 'Transfer',
        subcategory: '',
        amount,
        wallet: transferForm.wallet,
        transferWallet: transferForm.transferWallet,
      })
      setShowTransferModal(false)
    } catch (err) {
      setTransferError(err?.message || 'Gagal melakukan transfer.')
    } finally {
      setSaving(false)
    }
  }

  const getTypeInfo = (type) => {
    return WALLET_TYPES.find((w) => w.key === type) || WALLET_TYPES[0]
  }

  if (loading) {
    return (
      <div className="p-5 md:p-8 font-sans flex items-center justify-center min-h-[60vh]">
        <div className="text-sm text-[#8F9089]">Memuat data...</div>
      </div>
    )
  }

  return (
    <div className="px-4 pt-[18px] pb-8 md:px-[30px] md:pt-[24px] md:pb-8 font-sans space-y-3 md:space-y-[18px]">
      {/* Mobile Header (25:682) */}
      <header className="flex md:hidden items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-[11px] bg-[#141513] flex items-center justify-center shrink-0">
            <span className="text-[12px] font-bold text-[#A7E344] leading-none">{initials}</span>
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#8F9089] leading-tight">
              {activeCount} DOMPET AKTIF
            </p>
            <h1 className="text-[18px] font-bold text-[#141513] tracking-[-0.015em] leading-tight">
              Dompet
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
            aria-label="Tambah dompet"
            className="w-9 h-9 rounded-full bg-[#F14E23] text-white shadow-[0_6px_16px_rgba(241,78,35,0.24)] flex items-center justify-center hover:bg-[#DC4118] transition-colors cursor-pointer"
          >
            <Plus size={16} weight="bold" />
          </button>
        </div>
      </header>

      {/* Desktop Header (25:539) */}
      <header className="hidden md:flex items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8F9089]">
            REKENING &amp; KAS
          </p>
          <h1 className="text-[27px] font-bold text-[#141513] tracking-[-0.02em] leading-tight mt-0.5">
            Dompet
          </h1>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="secondary"
            onClick={openTransfer}
            disabled={wallets.length < 2}
          >
            <ArrowsLeftRight size={14} weight="bold" />
            <span>Transfer antar dompet</span>
          </Button>
          <Button variant="primary" onClick={openAdd}>
            <Plus size={14} weight="bold" />
            <span>Tambah dompet</span>
          </Button>
        </div>
      </header>

      {/* Mobile Summary Hero Card (25:696) */}
      <section className="md:hidden bg-[#141513] rounded-[22px] px-[18px] py-4 flex flex-col gap-2.5 text-[#FAFAF7]">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11.5px] text-[#9B9D96]">
            Total saldo bersih · {wallets.length} dompet
          </p>
          {excludedCount > 0 && (
            <span className="text-[10px] font-semibold text-[#E8A422] bg-white/10 px-2 py-0.5 rounded-full">
              {excludedCount} dikecualikan
            </span>
          )}
        </div>
        <div className="font-mono-num text-[26px] font-bold tracking-[-0.02em] leading-tight text-[#FAFAF7]">
          {formatSignedRp(totalBalance)}
        </div>
        <div className="grid grid-cols-2 gap-3 pt-0.5">
          <div className="min-w-0">
            <p className="text-[10.5px] text-[#9B9D96]">Total Aset</p>
            <p className="font-mono-num text-[13.5px] font-bold text-[#A7E344] mt-0.5 truncate">
              {totalAssets > 0 ? `+${formatCompactRp(totalAssets)}` : formatCompactRp(totalAssets)}
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-[10.5px] text-[#9B9D96]">Kartu Kredit</p>
            <p className="font-mono-num text-[13.5px] font-bold text-[#FF7E5C] mt-0.5 truncate">
              {totalCredit > 0 ? `-${formatCompactRp(totalCredit)}` : formatCompactRp(0)}
            </p>
          </div>
        </div>
      </section>

      {/* Desktop Summary Cards (25:548) */}
      <section className="hidden md:grid md:grid-cols-3 gap-4">
        <div className="bg-[#141513] rounded-[20px] px-5 py-[18px] flex flex-col gap-[5px] text-[#FAFAF7]">
          <span className="text-[12px] text-[#9B9D96]">
            Total saldo bersih · {wallets.length} dompet
          </span>
          <div className="font-mono-num text-[26px] font-bold text-[#FAFAF7] tracking-[-0.02em] leading-tight">
            {formatSignedRp(totalBalance)}
          </div>
          <p className={`text-[11px] ${excludedCount > 0 ? 'text-[#E8A422]' : 'text-[#A7E344]'}`}>
            {excludedCount > 0
              ? `${excludedCount} dompet dikecualikan dari ringkasan`
              : 'Semua dompet aktif termasuk dalam ringkasan'}
          </p>
        </div>

        <div className="bg-white border border-[#E6E4DD] rounded-[20px] px-5 py-[18px] flex flex-col gap-[5px] shadow-[0_1px_2px_rgba(20,21,19,0.04),0_8px_24px_rgba(20,21,19,0.04)]">
          <span className="text-[12px] text-[#8F9089]">Total Aset</span>
          <div className="font-mono-num text-[26px] font-bold text-[#356000] tracking-[-0.02em] leading-tight">
            {totalAssets > 0 ? `+${formatRp(totalAssets)}` : formatRp(totalAssets)}
          </div>
          <p className="text-[11px] text-[#5F605A]">{assetBreakdownLabel}</p>
        </div>

        <div className="bg-white border border-[#E6E4DD] rounded-[20px] px-5 py-[18px] flex flex-col gap-[5px] shadow-[0_1px_2px_rgba(20,21,19,0.04),0_8px_24px_rgba(20,21,19,0.04)]">
          <span className="text-[12px] text-[#8F9089]">Total Hutang Kartu Kredit</span>
          <div className="font-mono-num text-[26px] font-bold text-[#F14E23] tracking-[-0.02em] leading-tight">
            {totalCredit > 0 ? `-${formatRp(totalCredit)}` : formatRp(0)}
          </div>
          <p className="text-[11px] text-[#5F605A]">
            {creditWalletCount > 0
              ? `Limit tersedia ${formatRp(totalCreditAvailable)}`
              : 'Belum ada kartu kredit aktif'}
          </p>
        </div>
      </section>

      {/* Wallet Cards Grid */}
      {wallets.length === 0 ? (
        <div className="bg-white border border-[#E6E4DD] rounded-[22px] p-8 text-center shadow-[0_1px_2px_rgba(20,21,19,0.04),0_8px_24px_rgba(20,21,19,0.04)]">
          <p className="text-[14px] font-bold text-[#141513]">Belum ada dompet</p>
          <p className="text-[12px] text-[#8F9089] mt-1 mb-4">
            Tambahkan rekening bank, tunai, e-wallet, atau kartu kredit pertama Anda.
          </p>
          <Button variant="primary" onClick={openAdd}>
            <Plus size={14} weight="bold" />
            <span>Tambah dompet</span>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 md:gap-4">
          {wallets.map((w) => {
            const typeInfo = getTypeInfo(w.type)
            const Icon = typeInfo.icon
            const badgeStyle = getIconBadgeStyle(w.color)
            const isSelected = selectedWallet?.id === w.id
            const isCredit = w.type === 'credit'
            const limit = Number(w.limit) || 0
            const absBalance = Math.abs(Number(w.balance) || 0)
            const remaining = isCredit ? limit - absBalance : null
            const usedPct = isCredit && limit > 0 ? Math.min(100, (absBalance / limit) * 100) : 0
            const isNegativeOrCreditDebt = (Number(w.balance) || 0) < 0 || (isCredit && absBalance > 0)

            return (
              <div
                key={w.id}
                role="button"
                tabIndex={0}
                onClick={() => setSelectedWalletId((prev) => (prev === w.id ? null : w.id))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    setSelectedWalletId((prev) => (prev === w.id ? null : w.id))
                  }
                }}
                className={`bg-white rounded-[22px] p-[18px] flex flex-col gap-3 transition-[border-color,box-shadow] cursor-pointer shadow-[0_1px_2px_rgba(20,21,19,0.04),0_8px_24px_rgba(20,21,19,0.04)] ${
                  isSelected
                    ? 'border-[1.5px] border-[#141513]'
                    : 'border border-[#E6E4DD] hover:border-[#CFCDC4]'
                }`}
              >
                {/* Card Header */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-[38px] h-[38px] rounded-[11px] flex items-center justify-center shrink-0"
                      style={{ backgroundColor: badgeStyle.bg }}
                    >
                      <Icon size={18} style={{ color: badgeStyle.fg }} weight="regular" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[14px] font-bold text-[#141513] leading-snug truncate">
                          {w.name}
                        </span>
                        {w.exclude && (
                          <StatusPill status="warning" dot={false}>
                            Disembunyikan
                          </StatusPill>
                        )}
                      </div>
                      <div className="text-[11.5px] text-[#8F9089] leading-snug truncate">
                        {isCredit && limit > 0
                          ? `Kartu Kredit · Limit ${formatCompactRp(limit)}`
                          : typeInfo.label}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      aria-label={`Edit ${w.name}`}
                      onClick={(e) => {
                        e.stopPropagation()
                        openEdit(w)
                      }}
                      className="p-1.5 rounded-lg text-[#8F9089] hover:text-[#141513] hover:bg-[#F7F6F2] transition-colors cursor-pointer"
                    >
                      <PencilSimple size={14} />
                    </button>
                    <button
                      type="button"
                      aria-label={`Hapus ${w.name}`}
                      onClick={(e) => {
                        e.stopPropagation()
                        setDeleteTarget(w)
                      }}
                      className="p-1.5 rounded-lg text-[#8F9089] hover:text-[#F14E23] hover:bg-[#FFF0EB] transition-colors cursor-pointer"
                    >
                      <Trash size={14} />
                    </button>
                  </div>
                </div>

                {/* Balance */}
                <div>
                  <div
                    className={`font-mono-num text-[21px] font-bold tracking-[-0.015em] leading-tight ${
                      isNegativeOrCreditDebt ? 'text-[#F14E23]' : 'text-[#141513]'
                    }`}
                  >
                    {isNegativeOrCreditDebt
                      ? `-${formatRp(absBalance)}`
                      : formatRp(w.balance)}
                  </div>
                  <div className="text-[11px] text-[#8F9089] mt-0.5">
                    {isCredit
                      ? `Tagihan berjalan (${usedPct.toLocaleString('id-ID', {
                          maximumFractionDigits: 1,
                        })}%)`
                      : 'Saldo saat ini'}
                  </div>
                </div>

                {/* Credit Card Details */}
                {isCredit && (
                  <div className="border-t border-[#F0EFE9] pt-2.5 flex flex-col gap-1.5">
                    <div className="h-[5px] w-full rounded-full bg-[#EAE8E1] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#F14E23] transition-[width] duration-300"
                        style={{ width: `${usedPct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11.5px]">
                      <span className="text-[#8F9089]">Limit Kredit</span>
                      <span className="font-mono-num font-semibold text-[#5F605A]">
                        {formatRp(limit)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11.5px]">
                      <span className="text-[#8F9089]">Sisa Limit</span>
                      <span
                        className={`font-mono-num font-semibold ${
                          remaining > 0 ? 'text-[#356000]' : 'text-[#F14E23]'
                        }`}
                      >
                        {remaining < 0 ? `-${formatRp(remaining)}` : formatRp(remaining)}
                      </span>
                    </div>
                    {w.statementDate && (
                      <div className="flex items-center justify-between text-[11.5px]">
                        <span className="text-[#8F9089]">Tanggal Tagihan</span>
                        <span className="font-semibold text-[#5F605A]">
                          {formatShortDate(w.statementDate)}
                        </span>
                      </div>
                    )}
                    <div className="flex items-center justify-between text-[11.5px]">
                      <span className="text-[#8F9089]">Jatuh Tempo</span>
                      <span className="font-semibold text-[#5F605A]">
                        {formatShortDate(w.dueDate)}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )
          })}

          {/* Desktop AddWalletSlot (25:662) */}
          <button
            type="button"
            onClick={openAdd}
            className="hidden md:flex flex-col items-center justify-center gap-2 bg-[#F7F6F2] border-[1.5px] border-dashed border-[#E6E4DD] hover:border-[#141513]/30 hover:bg-[#F0EFE9]/70 rounded-[22px] px-5 py-6 text-center transition-colors cursor-pointer min-h-[140px]"
          >
            <div className="w-10 h-10 rounded-full bg-white border border-[#E6E4DD] flex items-center justify-center text-[#141513]">
              <Plus size={18} weight="bold" />
            </div>
            <span className="text-[13.5px] font-bold text-[#141513]">
              Tambah dompet baru
            </span>
            <span className="text-[11.5px] text-[#8F9089]">
              Bank, tunai, e-wallet, atau kartu kredit
            </span>
          </button>
        </div>
      )}

      {/* Selected Wallet Detail Panel (25:667) */}
      {selectedWallet && (
        <section className="bg-white border border-[#E6E4DD] rounded-[22px] px-5 py-[18px] shadow-[0_1px_2px_rgba(20,21,19,0.04),0_8px_24px_rgba(20,21,19,0.04)]">
          <div className="flex items-center justify-between gap-3 mb-2.5 flex-wrap">
            <h2 className="text-[15px] font-bold text-[#141513] tracking-[-0.01em]">
              Transaksi — {selectedWallet.name}
            </h2>
            <span className="text-[12px] text-[#8F9089]">
              Dompet terpilih · {selectedWalletTransactions.length} mutasi
            </span>
          </div>

          {recentWalletMutations.length === 0 ? (
            <p className="text-[12.5px] text-[#8F9089] py-2">
              Belum ada mutasi transaksi untuk dompet ini.
            </p>
          ) : (
            <div className="divide-y divide-[#F0EFE9]">
              {recentWalletMutations.map((tx) => {
                const isIncoming =
                  tx.type === 'income' ||
                  (tx.type === 'transfer' && tx.transferWallet === selectedWallet.name)
                const label =
                  tx.note ||
                  (tx.type === 'transfer'
                    ? `Transfer ${tx.wallet} → ${tx.transferWallet}`
                    : tx.category || 'Transaksi')

                return (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between gap-3 py-2 text-[12.5px]"
                  >
                    <span className="font-semibold text-[#141513] truncate">
                      {label}
                      <span className="font-normal text-[#8F9089]">
                        {' '}
                        · {formatShortDate(tx.date)}
                      </span>
                    </span>
                    <span
                      className={`font-mono-num font-bold whitespace-nowrap shrink-0 ${
                        isIncoming ? 'text-[#356000]' : 'text-[#F14E23]'
                      }`}
                    >
                      {isIncoming ? '+' : '-'}
                      {formatRp(tx.amount)}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      )}

      {/* Add / Edit Wallet ModalSheet (25:817) */}
      <ModalSheet
        open={showModal}
        onClose={() => setShowModal(false)}
        title={editId ? 'Edit Dompet' : 'Tambah Dompet'}
        maxWidth="max-w-lg"
      >
        <form onSubmit={save} className="space-y-3.5">
          {formError && (
            <p className="text-[12px] text-[#F14E23] bg-[#FFF0EB] px-3 py-2 rounded-[12px]">
              {formError}
            </p>
          )}

          <div>
            <label
              htmlFor="wallet-name-input"
              className="block text-[11.5px] font-semibold text-[#5F605A] mb-1.5"
            >
              Nama Dompet
            </label>
            <input
              id="wallet-name-input"
              type="text"
              placeholder="Contoh: BCA, Tunai, GoPay"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="w-full px-3 py-2.5 text-[13px] font-medium text-[#141513] bg-white border border-[#E6E4DD] rounded-[14px] focus:outline-none focus:border-[#141513]"
            />
          </div>

          <div>
            <span className="block text-[11.5px] font-semibold text-[#5F605A] mb-1.5">
              Tipe Dompet
            </span>
            <div className="grid grid-cols-2 gap-2">
              {WALLET_TYPES.map((t) => {
                const isActive = form.type === t.key
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, type: t.key }))}
                    className={`flex items-center justify-center gap-2 py-2.5 px-3 text-[12.5px] rounded-[14px] border transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#141513] border-[#141513] text-[#FAFAF7] font-bold'
                        : 'bg-white border-[#E6E4DD] text-[#5F605A] font-medium hover:border-[#D0CEC6]'
                    }`}
                  >
                    <span>{t.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="wallet-balance-input"
              className="block text-[11.5px] font-semibold text-[#5F605A] mb-1.5"
            >
              Saldo Saat Ini
            </label>
            <div className="flex items-center gap-2 bg-white border border-[#E6E4DD] rounded-[14px] px-3 py-2.5 focus-within:border-[#141513]">
              <span className="font-mono-num text-[15px] font-bold text-[#8F9089]">Rp</span>
              <input
                id="wallet-balance-input"
                type="number"
                placeholder="0"
                value={form.balance}
                onChange={(e) => setForm((f) => ({ ...f, balance: e.target.value }))}
                className="w-full text-[18px] font-bold font-mono-num text-[#141513] bg-transparent focus:outline-none"
              />
            </div>
          </div>

          <div>
            <span className="block text-[11.5px] font-semibold text-[#5F605A] mb-1.5">
              Warna Identitas
            </span>
            <div className="flex items-center gap-2 flex-wrap">
              {COLOR_SWATCHES.map((c) => {
                const selected = form.color.toLowerCase() === c.toLowerCase()
                return (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Pilih warna ${c}`}
                    aria-pressed={selected}
                    onClick={() => setForm((f) => ({ ...f, color: c }))}
                    className={`w-[30px] h-[30px] rounded-[10px] transition-[border-color,box-shadow] cursor-pointer ${
                      selected ? 'border-2 border-[#141513] ring-1 ring-[#141513]/20' : ''
                    }`}
                    style={{ backgroundColor: c }}
                  />
                )
              })}
            </div>
          </div>

          {form.type === 'credit' && (
            <div className="space-y-3 pt-1">
              <div>
                <label
                  htmlFor="wallet-limit-input"
                  className="block text-[11.5px] font-semibold text-[#5F605A] mb-1.5"
                >
                  Limit Kredit
                </label>
                <input
                  id="wallet-limit-input"
                  type="number"
                  placeholder="0"
                  value={form.limit}
                  onChange={(e) => setForm((f) => ({ ...f, limit: e.target.value }))}
                  className="w-full px-3 py-2.5 text-[13px] font-mono-num text-[#141513] bg-white border border-[#E6E4DD] rounded-[14px] focus:outline-none focus:border-[#141513]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="wallet-statement-input"
                    className="block text-[11.5px] font-semibold text-[#5F605A] mb-1.5"
                  >
                    Tanggal Tagihan
                  </label>
                  <input
                    id="wallet-statement-input"
                    type="date"
                    value={form.statementDate}
                    onChange={(e) => setForm((f) => ({ ...f, statementDate: e.target.value }))}
                    className="w-full px-3 py-2.5 text-[13px] text-[#141513] bg-white border border-[#E6E4DD] rounded-[14px] focus:outline-none focus:border-[#141513]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="wallet-due-input"
                    className="block text-[11.5px] font-semibold text-[#5F605A] mb-1.5"
                  >
                    Jatuh Tempo
                  </label>
                  <input
                    id="wallet-due-input"
                    type="date"
                    value={form.dueDate}
                    onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))}
                    className="w-full px-3 py-2.5 text-[13px] text-[#141513] bg-white border border-[#E6E4DD] rounded-[14px] focus:outline-none focus:border-[#141513]"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              role="switch"
              aria-checked={form.exclude}
              aria-label="Kecualikan dari ringkasan dashboard"
              onClick={() => setForm((f) => ({ ...f, exclude: !f.exclude }))}
              className={`w-[38px] h-[20px] rounded-full transition-colors relative shrink-0 cursor-pointer ${
                form.exclude ? 'bg-[#141513]' : 'bg-[#D0CEC6]'
              }`}
            >
              <span
                className={`w-[15px] h-[15px] rounded-full absolute top-[2.5px] transition-transform ${
                  form.exclude
                    ? 'translate-x-[20px] bg-[#A7E344]'
                    : 'translate-x-[2.5px] bg-white'
                }`}
              />
            </button>
            <span
              onClick={() => setForm((f) => ({ ...f, exclude: !f.exclude }))}
              className="text-[12px] font-medium text-[#5F605A] cursor-pointer select-none"
            >
              Kecualikan dari ringkasan dashboard
            </span>
          </div>

          <div className="flex items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="flex-1 py-3 px-4 rounded-full bg-white border border-[#E6E4DD] text-[13px] font-semibold text-[#141513] hover:bg-[#F7F6F2] transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-3 px-4 rounded-full fm-cta-vermilion text-[13px] font-bold cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Menyimpan...' : 'Simpan Dompet'}
            </button>
          </div>
        </form>
      </ModalSheet>

      {/* Transfer Antar Dompet ModalSheet */}
      <ModalSheet
        open={showTransferModal}
        onClose={() => setShowTransferModal(false)}
        title="Transfer Antar Dompet"
        subtitle="Catat pemindahan dana antar dompet Anda"
        maxWidth="max-w-md"
      >
        <form onSubmit={submitTransfer} className="space-y-3">
          {transferError && (
            <p className="text-[12px] text-[#F14E23] bg-[#FFF0EB] px-3 py-2 rounded-[12px]">
              {transferError}
            </p>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="transfer-from"
                className="block text-[11.5px] font-semibold text-[#5F605A] mb-1"
              >
                Dari dompet
              </label>
              <select
                id="transfer-from"
                value={transferForm.wallet}
                onChange={(e) => setTransferForm((f) => ({ ...f, wallet: e.target.value }))}
                className="w-full px-3 py-2.5 bg-white border border-[#E6E4DD] rounded-[12px] text-[13px] text-[#141513] focus:outline-none focus:border-[#141513]"
              >
                {wallets.map((w) => (
                  <option key={w.id} value={w.name}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="transfer-to"
                className="block text-[11.5px] font-semibold text-[#5F605A] mb-1"
              >
                Ke dompet
              </label>
              <select
                id="transfer-to"
                value={transferForm.transferWallet}
                onChange={(e) =>
                  setTransferForm((f) => ({ ...f, transferWallet: e.target.value }))
                }
                className="w-full px-3 py-2.5 bg-white border border-[#E6E4DD] rounded-[12px] text-[13px] text-[#141513] focus:outline-none focus:border-[#141513]"
              >
                {wallets.map((w) => (
                  <option key={w.id} value={w.name}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="transfer-amount"
                className="block text-[11.5px] font-semibold text-[#5F605A] mb-1"
              >
                Nominal (Rp)
              </label>
              <input
                id="transfer-amount"
                type="number"
                min="1"
                required
                value={transferForm.amount}
                onChange={(e) => setTransferForm((f) => ({ ...f, amount: e.target.value }))}
                placeholder="500000"
                className="w-full px-3 py-2.5 bg-white border border-[#E6E4DD] rounded-[12px] text-[13px] font-mono-num text-[#141513] focus:outline-none focus:border-[#141513]"
              />
            </div>
            <div>
              <label
                htmlFor="transfer-date"
                className="block text-[11.5px] font-semibold text-[#5F605A] mb-1"
              >
                Tanggal
              </label>
              <input
                id="transfer-date"
                type="date"
                value={transferForm.date}
                onChange={(e) => setTransferForm((f) => ({ ...f, date: e.target.value }))}
                className="w-full px-3 py-2.5 bg-white border border-[#E6E4DD] rounded-[12px] text-[13px] text-[#141513] focus:outline-none focus:border-[#141513]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="transfer-note"
              className="block text-[11.5px] font-semibold text-[#5F605A] mb-1"
            >
              Catatan
            </label>
            <input
              id="transfer-note"
              type="text"
              value={transferForm.note}
              onChange={(e) => setTransferForm((f) => ({ ...f, note: e.target.value }))}
              placeholder="Transfer antar dompet"
              className="w-full px-3.5 py-2.5 bg-white border border-[#E6E4DD] rounded-[12px] text-[13px] text-[#141513] focus:outline-none focus:border-[#141513]"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setShowTransferModal(false)}>
              Batal
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? 'Memproses...' : 'Kirim transfer'}
            </Button>
          </div>
        </form>
      </ModalSheet>

      {/* Delete Confirmation ModalSheet */}
      <ModalSheet
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Hapus Dompet?"
        maxWidth="max-w-sm"
      >
        <p className="text-[13px] text-[#5F605A] leading-relaxed">
          Dompet <span className="font-semibold text-[#141513]">{deleteTarget?.name}</span> akan
          dihapus. Data yang sudah dihapus tidak dapat dikembalikan.
        </p>
        <div className="flex items-center justify-end gap-2.5 mt-5">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
            Batal
          </Button>
          <Button variant="primary" onClick={confirmDelete} disabled={saving}>
            {saving ? 'Menghapus...' : 'Hapus'}
          </Button>
        </div>
      </ModalSheet>
    </div>
  )
}
