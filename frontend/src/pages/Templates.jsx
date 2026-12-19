import { useState, useMemo } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  Plus,
  PencilSimple,
  Trash,
  Copy,
  FileText,
  MagnifyingGlass,
  CaretDown,
} from '@phosphor-icons/react'
import { useDummy } from '../data/DummyContext'
import { useAuth } from '../context/AuthContext'
import ModalSheet from '../components/ui/ModalSheet'
import SegmentedControl from '../components/ui/SegmentedControl'

const EMPTY_LIST = []

function formatRp(n) {
  const num = Math.abs(Math.round(Number(n) || 0))
  return 'Rp ' + num.toLocaleString('id-ID')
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

export default function Templates() {
  const dummy = useDummy() || {}
  const loading = Boolean(dummy.loading)
  const templates = dummy.templates ?? EMPTY_LIST
  const categories = dummy.categories ?? EMPTY_LIST
  const wallets = dummy.wallets ?? EMPTY_LIST
  const {
    createTemplate,
    updateTemplate,
    deleteTemplate,
    createTransaction,
  } = dummy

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
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [usingId, setUsingId] = useState(null)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [formError, setFormError] = useState('')
  const [actionError, setActionError] = useState('')
  const [deleteError, setDeleteError] = useState('')

  const [form, setForm] = useState({
    name: '',
    type: 'expense',
    amount: '',
    category: '',
    subcategory: '',
    wallet: '',
    memo: '',
  })

  const displayName = auth?.user?.username || 'Pengguna'
  const initials = getInitials(displayName)

  const categoryList = useMemo(
    () => categories.filter((c) => c.type === form.type).map((c) => c.name),
    [categories, form.type]
  )
  const subcategoryList = useMemo(() => {
    if (!form.category) return []
    const cat = categories.find((c) => c.name === form.category && c.type === form.type)
    return cat?.subcategories || []
  }, [categories, form.category, form.type])
  const walletList = useMemo(() => wallets.map((w) => w.name), [wallets])

  const counts = useMemo(() => {
    let expense = 0
    let income = 0
    for (const t of templates) {
      if (t.type === 'income') income += 1
      else expense += 1
    }
    return { total: templates.length, expense, income }
  }, [templates])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return templates.filter((t) => {
      if (typeFilter === 'expense' && t.type === 'income') return false
      if (typeFilter === 'income' && t.type !== 'income') return false
      if (!q) return true
      return (
        String(t.name || '').toLowerCase().includes(q) ||
        String(t.category || '').toLowerCase().includes(q) ||
        String(t.subcategory || '').toLowerCase().includes(q) ||
        String(t.wallet || '').toLowerCase().includes(q) ||
        String(t.memo || '').toLowerCase().includes(q)
      )
    })
  }, [templates, typeFilter, search])

  function openAdd() {
    const defaultType = 'expense'
    const validCats = categories.filter((c) => c.type === defaultType).map((c) => c.name)
    setEditId(null)
    setFormError('')
    setForm({
      name: '',
      type: defaultType,
      amount: '',
      category: validCats[0] || '',
      subcategory: '',
      wallet: walletList[0] || '',
      memo: '',
    })
    setShowModal(true)
  }

  function openEdit(t) {
    setEditId(t.id)
    setFormError('')
    setForm({
      name: t.name || '',
      type: t.type === 'income' ? 'income' : 'expense',
      amount: String(t.amount ?? ''),
      category: t.category || '',
      subcategory: t.subcategory || '',
      wallet: t.wallet || walletList[0] || '',
      memo: t.memo || '',
    })
    setShowModal(true)
  }

  function handleTypeChange(nextType) {
    const validCats = categories.filter((c) => c.type === nextType)
    const validNames = validCats.map((c) => c.name)
    const nextCat = validNames.includes(form.category) ? form.category : validNames[0] || ''
    const catObj = validCats.find((c) => c.name === nextCat)
    const validSubs = catObj?.subcategories || []
    setForm((f) => ({
      ...f,
      type: nextType,
      category: nextCat,
      subcategory: validSubs.includes(f.subcategory) ? f.subcategory : '',
    }))
  }

  async function save(e) {
    e?.preventDefault()
    if (saving) return
    setFormError('')

    const trimmedName = form.name.trim()
    if (!trimmedName) {
      setFormError('Nama template wajib diisi.')
      return
    }
    const parsedAmount = parseInt(form.amount, 10)
    if (!parsedAmount || parsedAmount <= 0) {
      setFormError('Jumlah harus lebih dari 0.')
      return
    }

    const data = {
      name: trimmedName,
      type: form.type,
      amount: parsedAmount,
      category: form.category,
      subcategory: form.subcategory,
      wallet: form.wallet,
      memo: form.memo.trim(),
    }

    setSaving(true)
    try {
      if (editId) {
        await updateTemplate(editId, data)
      } else {
        await createTemplate(data)
      }
      setShowModal(false)
    } catch (err) {
      setFormError('Gagal menyimpan: ' + (err?.message || 'Terjadi kesalahan'))
    } finally {
      setSaving(false)
    }
  }

  async function confirmDelete() {
    if (!deleteTarget || deleting) return
    setDeleting(true)
    setDeleteError('')
    try {
      await deleteTemplate(deleteTarget.id)
      setDeleteTarget(null)
    } catch (err) {
      setDeleteError('Gagal menghapus: ' + (err?.message || 'Terjadi kesalahan'))
    } finally {
      setDeleting(false)
    }
  }

  async function applyTemplate(t) {
    if (usingId) return
    setActionError('')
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
    } catch (err) {
      setActionError('Gagal memakai template: ' + (err?.message || 'Terjadi kesalahan'))
    } finally {
      setUsingId(null)
    }
  }

  if (loading) {
    return (
      <div className="px-4 pt-5 pb-8 md:px-9 md:pt-7 md:pb-9 font-sans flex items-center justify-center min-h-[60vh]">
        <div className="text-sm text-[#8F9089]">Memuat data...</div>
      </div>
    )
  }

  const filterTabs = [
    { key: 'all', desktopLabel: `Semua (${counts.total})`, mobileLabel: `Semua (${counts.total})` },
    { key: 'expense', desktopLabel: `Pengeluaran (${counts.expense})`, mobileLabel: `Keluar (${counts.expense})` },
    { key: 'income', desktopLabel: `Pemasukan (${counts.income})`, mobileLabel: `Masuk (${counts.income})` },
  ]

  return (
    <div className="px-4 pt-[18px] pb-6 md:px-9 md:pt-7 md:pb-9 font-sans flex flex-col gap-[12px] md:gap-[22px]">
      {/* Desktop Header (46:814) */}
      <div className="hidden md:flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.8px] text-[#8F9089]">
            INPUT CEPAT TRANSAKSI
          </p>
          <h1 className="text-[28px] font-bold text-[#141513] tracking-[-0.02em] leading-tight mt-[4px]">
            Template Transaksi
          </h1>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="h-[40px] px-[18px] text-[13px] font-semibold fm-cta-vermilion inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
        >
          <Plus size={15} weight="bold" />
          <span>Tambah Template</span>
        </button>
      </div>

      {/* Mobile Header (46:969) */}
      <div className="flex md:hidden items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-[38px] h-[38px] rounded-full bg-[#141513] flex items-center justify-center shrink-0">
            <span className="text-[12px] font-bold text-[#A7E344] leading-none">
              {initials}
            </span>
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.6px] text-[#8F9089] truncate">
              {counts.total} TEMPLATE TERSIMPAN
            </p>
            <h1 className="text-[18px] font-bold text-[#141513] leading-tight truncate mt-[2px]">
              Template Transaksi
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
            <span className="flex flex-col gap-[3px] items-start w-[14px]" aria-hidden="true">
              <span className="w-[14px] h-[1.5px] rounded-[1px] bg-[#141513]" />
              <span className="w-[10px] h-[1.5px] rounded-[1px] bg-[#141513]" />
              <span className="w-[14px] h-[1.5px] rounded-[1px] bg-[#141513]" />
            </span>
          </button>
          <button
            type="button"
            onClick={openAdd}
            aria-label="Tambah Template"
            className="w-9 h-9 rounded-full fm-cta-vermilion flex items-center justify-center cursor-pointer"
          >
            <Plus size={16} weight="bold" />
          </button>
        </div>
      </div>

      {/* Search & Filter Row (desktop: single row, mobile: Search -> Obsidian Banner -> Filter Pills) */}
      <div className="contents md:flex md:items-center md:justify-between md:gap-4">
        {/* Search Input (46:821 / 46:985) */}
        <div className="order-1 md:order-none relative w-full md:w-[320px] shrink-0">
          <MagnifyingGlass
            size={14}
            className="absolute left-[14px] top-1/2 -translate-y-1/2 text-[#8F9089] pointer-events-none"
          />
          <input
            type="text"
            placeholder="Cari template atau kategori..."
            aria-label="Cari template atau kategori"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-[40px] pl-9 pr-4 text-[12px] md:text-[13px] bg-white border border-[#E6E4DD] rounded-full text-[#141513] placeholder:text-[#8F9089] focus:outline-none focus:ring-2 focus:ring-[#141513]/15"
          />
        </div>

        {/* Filter Pills (46:825 / 46:992) */}
        <div
          className="order-3 md:order-none flex items-center gap-2 flex-wrap"
          role="tablist"
          aria-label="Filter tipe template"
        >
          {filterTabs.map((tab) => {
            const active = typeFilter === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={tab.desktopLabel}
                onClick={() => setTypeFilter(tab.key)}
                className={`h-[30px] md:h-[34px] px-3 md:px-[14px] rounded-full text-[11px] md:text-[12px] inline-flex items-center justify-center transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#141513] text-white font-semibold'
                    : 'bg-white border border-[#E6E4DD] text-[#5F605A] hover:text-[#141513] font-medium'
                }`}
              >
                <span className="md:hidden" aria-hidden="true">{tab.mobileLabel}</span>
                <span className="hidden md:inline">{tab.desktopLabel}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Mobile Obsidian Quick Summary Banner (46:989) */}
      <div className="md:hidden order-2 bg-[#141513] rounded-[16px] px-4 py-3 flex items-center justify-between gap-3">
        <span className="text-[12px] font-medium text-white">
          Input cepat sekali ketuk
        </span>
        <span className="text-[11px] font-semibold text-[#A7E344] whitespace-nowrap">
          {counts.expense} Keluar · {counts.income} Masuk
        </span>
      </div>

      {actionError && (
        <div className="order-4 md:order-none px-4 py-2.5 rounded-[12px] bg-[#FFF0EB] border border-[#F14E23]/25 text-xs font-medium text-[#F14E23]">
          {actionError}
        </div>
      )}

      {/* Template Grid (46:832 / 46:999) */}
      {filtered.length > 0 ? (
        <div className="order-4 md:order-none grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 md:gap-4">
          {filtered.map((t) => {
            const isIncome = t.type === 'income'
            const isUsing = usingId === t.id

            return (
              <div
                key={t.id}
                className="bg-white border border-[#E6E4DD] rounded-[16px] md:rounded-[18px] shadow-[0_1px_2px_rgba(20,21,19,0.04),0_8px_24px_rgba(20,21,19,0.04)] px-[14px] py-[12px] md:px-[20px] md:py-[18px] flex flex-col justify-between gap-[10px] md:gap-[14px]"
              >
                {/* Card Header */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-[10px] md:gap-[12px] min-w-0">
                    <div
                      className={`w-[34px] h-[34px] md:w-[40px] md:h-[40px] rounded-[10px] md:rounded-[12px] flex items-center justify-center shrink-0 ${
                        isIncome
                          ? 'bg-[#EEF8D8] text-[#356000]'
                          : 'bg-[#FDECE7] text-[#F14E23]'
                      }`}
                    >
                      <FileText size={17} weight="regular" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[13px] md:text-[14px] font-semibold text-[#141513] leading-snug truncate">
                        {t.name}
                      </div>
                      {/* Desktop type subtitle */}
                      <div
                        className={`hidden md:block text-[11px] font-medium mt-[2px] ${
                          isIncome ? 'text-[#356000]' : 'text-[#F14E23]'
                        }`}
                      >
                        {isIncome ? 'Pemasukan' : 'Pengeluaran'}
                      </div>
                      {/* Mobile category · wallet subtitle */}
                      <div className="md:hidden text-[11px] text-[#8F9089] truncate mt-[2px]">
                        {t.category || 'Umum'}
                        {t.subcategory ? ` — ${t.subcategory}` : ''} · {t.wallet || '-'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 md:gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(t)}
                      aria-label={`Edit ${t.name}`}
                      title="Edit"
                      className="p-1.5 rounded-[8px] text-[#8F9089] hover:text-[#141513] hover:bg-[#F7F6F2] transition-colors cursor-pointer"
                    >
                      <PencilSimple size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteError('')
                        setDeleteTarget(t)
                      }}
                      aria-label={`Hapus ${t.name}`}
                      title="Hapus"
                      className="p-1.5 rounded-[8px] text-[#8F9089] hover:text-[#F14E23] hover:bg-[#FFF0EB] transition-colors cursor-pointer"
                    >
                      <Trash size={15} />
                    </button>
                  </div>
                </div>

                {/* Card Body & CTA (Mobile: 1 row amount + obsidian pill; Desktop: amount -> meta -> full-width button) */}
                <div className="flex flex-row items-center justify-between gap-2 md:flex-col md:items-stretch md:gap-[14px]">
                  <div
                    className={`font-mono-num text-[16px] md:text-[20px] font-medium leading-tight ${
                      isIncome ? 'text-[#356000]' : 'text-[#F14E23]'
                    }`}
                  >
                    {isIncome ? '+' : '-'}
                    {formatRp(t.amount)}
                  </div>

                  {/* Desktop Metadata */}
                  <div className="hidden md:flex flex-col gap-[4px] text-[12px] min-w-0">
                    <div className="text-[#5F605A] truncate">
                      Kategori: {t.category || 'Umum'}
                      {t.subcategory ? ` — ${t.subcategory}` : ''}
                    </div>
                    <div className="text-[#8F9089] truncate">
                      Dompet: {t.wallet || '-'}
                      {t.memo ? ` · Memo: ${t.memo}` : ''}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => applyTemplate(t)}
                    disabled={isUsing}
                    aria-label={isUsing ? 'Memakai...' : 'Gunakan Template'}
                    className="h-[28px] px-3 rounded-full bg-[#141513] text-white text-[11px] font-semibold inline-flex items-center justify-center gap-[5px] md:gap-[6px] shrink-0 md:w-full md:h-[36px] md:rounded-[10px] md:bg-[#F4F3EF] md:border md:border-[#E6E4DD] md:text-[#141513] md:hover:bg-[#ECEAE4] md:text-[12px] transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    <Copy size={13} className="text-[#A7E344] md:text-[#141513] shrink-0" />
                    {isUsing ? (
                      <span>Memakai...</span>
                    ) : (
                      <>
                        <span className="md:hidden" aria-hidden="true">Gunakan</span>
                        <span className="hidden md:inline">Gunakan Template</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="order-4 md:order-none fm-card px-5 py-12 text-center flex flex-col items-center gap-2.5">
          <div className="w-11 h-11 rounded-[14px] bg-[#F7F6F2] border border-[#E6E4DD] flex items-center justify-center text-[#8F9089]">
            <FileText size={20} weight="regular" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[#141513]">
              {search.trim() || typeFilter !== 'all'
                ? 'Tidak ada template ditemukan'
                : 'Belum ada template tersimpan'}
            </p>
            <p className="text-xs text-[#8F9089] mt-0.5">
              {search.trim() || typeFilter !== 'all'
                ? 'Coba ubah kata kunci pencarian atau filter tipe.'
                : 'Simpan template transaksi rutin untuk mencatat lebih cepat.'}
            </p>
          </div>
          {!search.trim() && typeFilter === 'all' && (
            <button
              type="button"
              onClick={openAdd}
              className="mt-1 px-4 py-2 text-xs font-semibold fm-cta-vermilion inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus size={14} weight="bold" />
              <span>Tambah Template</span>
            </button>
          )}
        </div>
      )}

      {/* Add / Edit ModalSheet (46:1111) */}
      <ModalSheet
        open={showModal}
        onClose={() => !saving && setShowModal(false)}
        title={editId ? 'Edit Template' : 'Tambah Template'}
        maxWidth="max-w-[460px]"
      >
        <form onSubmit={save} className="space-y-3">
          {formError && (
            <div className="px-3.5 py-2.5 rounded-[12px] bg-[#FFF0EB] border border-[#F14E23]/25 text-xs font-medium text-[#F14E23]">
              {formError}
            </div>
          )}

          <div>
            <label
              htmlFor="template-name"
              className="text-[12px] font-medium text-[#5F605A] mb-[5px] block"
            >
              Nama Template
            </label>
            <input
              id="template-name"
              type="text"
              placeholder="Contoh: Makan Siang"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="w-full h-[42px] px-[14px] text-[13px] bg-white border border-[#E6E4DD] rounded-[14px] text-[#141513] placeholder:text-[#8F9089] focus:outline-none focus:ring-2 focus:ring-[#141513]/15"
            />
          </div>

          <div>
            <label className="text-[12px] font-medium text-[#5F605A] mb-[5px] block">
              Tipe
            </label>
            <SegmentedControl
              variant="vermilion"
              fullWidth
              ariaLabel="Tipe template"
              value={form.type}
              onChange={handleTypeChange}
              options={[
                { value: 'expense', label: 'Pengeluaran' },
                { value: 'income', label: 'Pemasukan' },
              ]}
            />
          </div>

          <div>
            <label
              htmlFor="template-amount"
              className="text-[12px] font-medium text-[#5F605A] mb-[5px] block"
            >
              Jumlah (Rp)
            </label>
            <div className="flex items-center gap-2 h-[46px] px-[14px] bg-white border border-[#E6E4DD] rounded-[14px] focus-within:ring-2 focus-within:ring-[#141513]/15">
              <span className="font-mono-num text-[15px] font-medium text-[#8F9089] select-none">
                Rp
              </span>
              <input
                id="template-amount"
                type="number"
                min="0"
                placeholder="0"
                value={form.amount}
                onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                className="w-full text-[16px] font-mono-num font-medium text-[#141513] placeholder:text-[#8F9089] bg-transparent focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-[10px]">
            <div>
              <label
                htmlFor="template-category"
                className="text-[12px] font-medium text-[#5F605A] mb-[5px] block"
              >
                Kategori
              </label>
              <div className="relative">
                <select
                  id="template-category"
                  value={form.category}
                  onChange={(e) => {
                    const newCat = e.target.value
                    const targetCat = categories.find(
                      (c) => c.name === newCat && c.type === form.type
                    )
                    const validSubs = targetCat?.subcategories || []
                    setForm((f) => ({
                      ...f,
                      category: newCat,
                      subcategory: validSubs.includes(f.subcategory) ? f.subcategory : '',
                    }))
                  }}
                  className="w-full h-[42px] pl-[14px] pr-8 text-[13px] bg-white border border-[#E6E4DD] rounded-[14px] text-[#141513] appearance-none focus:outline-none focus:ring-2 focus:ring-[#141513]/15"
                >
                  {categoryList.length === 0 && <option value="">Pilih kategori</option>}
                  {categoryList.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <CaretDown
                  size={14}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#5F605A]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="template-subcategory"
                className="text-[12px] font-medium text-[#5F605A] mb-[5px] block"
              >
                Subkategori
              </label>
              <div className="relative">
                <select
                  id="template-subcategory"
                  value={form.subcategory}
                  onChange={(e) => setForm((f) => ({ ...f, subcategory: e.target.value }))}
                  className="w-full h-[42px] pl-[14px] pr-8 text-[13px] bg-white border border-[#E6E4DD] rounded-[14px] text-[#141513] appearance-none focus:outline-none focus:ring-2 focus:ring-[#141513]/15"
                >
                  <option value="">Tidak ada</option>
                  {subcategoryList.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <CaretDown
                  size={14}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#5F605A]"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-[10px]">
            <div>
              <label
                htmlFor="template-wallet"
                className="text-[12px] font-medium text-[#5F605A] mb-[5px] block"
              >
                Dompet
              </label>
              <div className="relative">
                <select
                  id="template-wallet"
                  value={form.wallet}
                  onChange={(e) => setForm((f) => ({ ...f, wallet: e.target.value }))}
                  className="w-full h-[42px] pl-[14px] pr-8 text-[13px] bg-white border border-[#E6E4DD] rounded-[14px] text-[#141513] appearance-none focus:outline-none focus:ring-2 focus:ring-[#141513]/15"
                >
                  {walletList.length === 0 && <option value="">Pilih dompet</option>}
                  {walletList.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
                <CaretDown
                  size={14}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#5F605A]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="template-memo"
                className="text-[12px] font-medium text-[#5F605A] mb-[5px] block"
              >
                Memo (opsional)
              </label>
              <input
                id="template-memo"
                type="text"
                placeholder="Catatan tambahan"
                value={form.memo}
                onChange={(e) => setForm((f) => ({ ...f, memo: e.target.value }))}
                className="w-full h-[42px] px-[14px] text-[13px] bg-white border border-[#E6E4DD] rounded-[14px] text-[#141513] placeholder:text-[#8F9089] focus:outline-none focus:ring-2 focus:ring-[#141513]/15"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-[10px] pt-2">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              disabled={saving}
              className="h-[42px] rounded-full bg-white border border-[#E6E4DD] text-[13px] font-medium text-[#141513] hover:bg-[#F7F6F2] transition-colors cursor-pointer disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-[42px] rounded-full fm-cta-vermilion text-[13px] font-semibold text-[#FAFAF7] cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Menyimpan...' : 'Simpan Template'}
            </button>
          </div>
        </form>
      </ModalSheet>

      {/* Delete Confirmation ModalSheet */}
      <ModalSheet
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Hapus Template?"
        maxWidth="max-w-sm"
      >
        <div className="space-y-4">
          {deleteError && (
            <div className="px-3.5 py-2.5 rounded-[12px] bg-[#FFF0EB] border border-[#F14E23]/25 text-xs font-medium text-[#F14E23]">
              {deleteError}
            </div>
          )}
          <p className="text-sm text-[#5F605A]">
            Template <span className="font-semibold text-[#141513]">{deleteTarget?.name}</span> akan dihapus. Data yang sudah dihapus tidak dapat dikembalikan.
          </p>
          <div className="grid grid-cols-2 gap-[10px]">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
              className="h-[40px] rounded-full bg-white border border-[#E6E4DD] text-[13px] font-medium text-[#141513] hover:bg-[#F7F6F2] transition-colors cursor-pointer disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={confirmDelete}
              disabled={deleting}
              className="h-[40px] rounded-full fm-cta-vermilion text-[13px] font-semibold text-[#FAFAF7] cursor-pointer disabled:opacity-50"
            >
              {deleting ? 'Menghapus...' : 'Hapus'}
            </button>
          </div>
        </div>
      </ModalSheet>
    </div>
  )
}
